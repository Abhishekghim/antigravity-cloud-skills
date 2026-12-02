"""KurzLab v6 characters (the owner's trained character model) as live actors inside the toon2d engine.

* Bridge: KurzChar draws with PyCairo straight at DEVICE resolution (the canvas' total matrix is handed to cairo),
  only the on-screen part is rasterised, then the bitmap is composited on the skia frame. Close-ups stay crisp.
* Motion: every continuous channel is a SUM OF ANALYTIC 2nd-ORDER SPRING STEP RESPONSES (same frequencies/damping
  as kurzlab.Timeline). Stateless -> chunked, multi-process rendering stays deterministic.
* Walks are phase-locked to the distance actually travelled (no foot sliding), arms mirror cleanly across a turn
  (law 8), blinks are seeded and fire on big turns, mouths follow the voice envelope when `talk` is on.
* Colours are mood-graded per character (toon2d light), accessories obey the layering laws:
  chest_fn (coat skirt, lapels, apron) after torso / before near arm, head accessories inside draw_head.
"""
import functools
import math
import wave

import cairo
import numpy as np
import skia

from .kurzlab import (KurzChar, DEFAULT_POSE, CHANNEL_GROUPS, PARAM_GROUP, hx, v2, capsule, ellipse,
                      smooth_closed, shaded_fill, warm_shade, dirv, rot, mix, path_noodle)
from .light import MOODS, grade_color

KBASE = 0.85                    # kurz units -> toon2d units (head centre lands 375*scale above the feet)
OUTLINE = 2.4                   # plum silhouette line, plane px (cartoon-3d card ink); 0 = lineless Kurz look
PLUM_SK = skia.Color(0x24, 0x17, 0x26)
W_SCR, H_SCR = 1080, 1920


def _sstep(e0, e1, x):
    u = max(0.0, min(1.0, (x - e0) / max(1e-6, e1 - e0)))
    return u * u * (3 - 2 * u)


def _ease(u):
    u = max(0.0, min(1.0, u))
    return 4 * u ** 3 if u < 0.5 else 1 - (-2 * u + 2) ** 3 / 2


def _dease(u):
    u = max(0.0, min(1.0, u))
    return 12 * u * u if u < 0.5 else 3 * (-2 * u + 2) ** 2


@functools.lru_cache(maxsize=64)
def _spring_consts(f, z):
    w = 2 * math.pi * f
    if z < 1:
        wd = w * math.sqrt(1 - z * z)
        return w, wd, z / math.sqrt(1 - z * z)
    return w, 0.0, 0.0


def step(tau, f, z):
    """Unit step response of a damped spring (overshoots a little when z < 1)."""
    if tau <= 0:
        return 0.0
    w, wd, k = _spring_consts(f, z)
    if wd == 0.0:
        return 1 - math.exp(-w * tau) * (1 + w * tau)
    return 1 - math.exp(-z * w * tau) * (math.cos(wd * tau) + k * math.sin(wd * tau))


GROUP_EXTRA = {'n_ua': 'uarm', 'f_ua': 'uarm', 'n_fa': 'farm', 'f_fa': 'farm', 'n_wr': 'wrist', 'f_wr': 'wrist',
               'n_foot': 'legs', 'f_foot': 'legs', 'n_lift': 'legs', 'f_lift': 'legs', 'rot': 'body',
               'stance': 'legs'}


def group_of(k):
    g = GROUP_EXTRA.get(k) or PARAM_GROUP.get(k, 'body')
    return CHANNEL_GROUPS[g]


# ============================================================================ poses (facing-RIGHT convention)
# n_* = near arm (towards camera), f_* = far arm. +angles = forward (towards the facing side); mirrored
# automatically when the character faces left. ua: 0 = hanging down; fa: bend relative to the upper arm.
BASE = dict(n_ua=-8.0, n_fa=12.0, n_wr=0.0, f_ua=10.0, f_fa=14.0, f_wr=0.0, stance=26.0,
            lean=0.0, bend=0.0, crouch=0.0, kneeBend=0.0, tilt=0.0, neck=0.0, rot=0.0, jump=0.0)
POSES = {
    'stand':  dict(),
    'point':  dict(n_ua=82, n_fa=6, n_hand='open', lean=-2, tilt=-2),
    'think':  dict(n_ua=24, n_fa=146, n_hand='fist', tilt=6, f_ua=14, f_fa=70, f_hand='fist'),
    'shrug':  dict(n_ua=-28, n_fa=-78, n_hand='open', f_ua=28, f_fa=78, f_hand='open', tilt=7, neck=-3),
    'wave':   dict(n_ua=150, n_fa=24, n_hand='open', _wave=True),
    'cheer':  dict(n_ua=-155, n_fa=-12, n_hand='fist', f_ua=160, f_fa=10, f_hand='fist', jump=6),
    'hold':   dict(n_ua=26, n_fa=78, n_hand='grip'),
    'present': dict(n_ua=58, n_fa=34, n_hand='open', tilt=-3),
    'reach':  dict(n_ua=58, n_fa=22, n_hand='open', f_ua=52, f_fa=26, f_hand='open', lean=12, bend=10, kneeBend=8),
    'arm_out': dict(f_ua=78, f_fa=8, f_hand='open', n_ua=-6, n_fa=14),
    'inject': dict(f_ua=72, f_fa=10, f_hand='open', n_ua=44, n_fa=62, n_hand='grip', tilt=10, neck=6, lean=4),
    'feed':   dict(f_ua=72, f_fa=10, f_hand='open', n_ua=50, n_fa=44, n_hand='grip', tilt=12, neck=6, lean=6),
    'arms_crossed': dict(n_ua=14, n_fa=112, n_hand='fist', f_ua=-6, f_fa=104, f_hand='fist', tilt=-3),
    'fists':  dict(n_ua=-18, n_fa=40, n_hand='fist', f_ua=18, f_fa=40, f_hand='fist', lean=6, crouch=6),
    'hands_up': dict(n_ua=-130, n_fa=-30, n_hand='open', f_ua=130, f_fa=30, f_hand='open'),
    'lie':    dict(rot=-90.0, n_ua=-2, n_fa=0, f_ua=2, f_fa=0, stance=12),
    'walk':   dict(),
    'run':    dict(),
}
EXPR = {
    'neutral':    dict(),
    'happy':      dict(mSmile=0.8, browL=0.3, browR=0.3, cheek=0.3),
    'smile':      dict(mSmile=0.55),
    'smug':       dict(mSmile=0.45, lid=0.68, browL=0.35, browR=-0.1),
    'determined': dict(mSmile=-0.05, browTilt=-0.7, lid=0.82),
    'angry':      dict(mSmile=-0.6, browTilt=-1.3, browL=-0.3, browR=-0.3, lid=0.9),
    'furious':    dict(mSmile=-0.7, browTilt=-1.6, browL=-0.4, browR=-0.4, mOpen=0.32, mWide=1.25),
    'shocked':    dict(mOpen=0.6, mSmile=0.0, browL=1.3, browR=1.3, _eyes='sclera'),
    'scared':     dict(mOpen=0.22, mWide=0.7, browTilt=1.0, browL=0.6, browR=0.6, _eyes='sclera'),
    'sad':        dict(mSmile=-0.55, browTilt=1.1, lookY=0.4, lid=0.85),
    'worried':    dict(mSmile=-0.25, browTilt=0.9),
    'deadpan':    dict(lid=0.52, mSmile=0.0),
    'laughing':   dict(mOpen=0.5, mSmile=0.95, lid=0.32, browL=0.4, browR=0.4),
    'pain':       dict(lid=0.25, browTilt=1.1, mSmile=-0.65, mWide=1.25, mOpen=0.12),
    'stern':      dict(browTilt=-0.8, mSmile=-0.35, lid=0.8),
    'skeptical':  dict(browL=0.8, browR=-0.35, mSmile=-0.15, lid=0.85),
    'proud':      dict(mSmile=0.65, lid=0.78, tilt=-5),
    'focused':    dict(lid=0.72, browTilt=-0.4, mSmile=0.0, lookY=0.5),
}
HANDS = ('relax', 'open', 'fist', 'grip')


# ============================================================================ accessories
def _turn(p):
    return p['turn'] + p['body_turn'] * 0.5


def chest_coat_skirt(col, length=0.86, split=True):
    """Lab coat / dress skirt from waist to knee, wraps the legs (drawn after legs + torso, before near arm)."""
    def f(ctx, ch, sk, p, pal):
        s, sp, hw = ch.s, sk['spine'], sk['hw']
        _, kL, _ = ch.leg_pts(sk, p, 'L')
        _, kR, _ = ch.leg_pts(sk, p, 'R')
        hem = sk['pel'][1] + s['thigh'] * length
        left = min(kL[0], kR[0], sk['pel'][0] - hw * 0.58) - 24
        right = max(kL[0], kR[0], sk['pel'][0] + hw * 0.58) + 24
        a, b = sp(-hw * 0.56, 0.22), sp(hw * 0.56, 0.22)
        pts = [tuple(a), tuple(b), (right, hem - 4), ((left + right) / 2, hem + 6), (left, hem - 4)]
        c = pal[col]
        shaded_fill(ctx, lambda: smooth_closed(ctx, pts, 0.06), c, warm_shade(c, 0.14), light_off=(-8, -4))
        if split:
            ox = _turn(p) * 22.0
            t0 = sp(ox, 0.2)
            ctx.set_source_rgb(*warm_shade(c, 0.24)); ctx.set_line_width(3.0)
            ctx.move_to(t0[0], t0[1]); ctx.line_to(t0[0] + (right + left) * 0.0 + ox * 0.6, hem); ctx.stroke()
    return f


def chest_lapels(coat, shirt, tie=None, buttons=True):
    def f(ctx, ch, sk, p, pal):
        sp = sk['spine']
        ox = _turn(p) * 22.0
        V = [sp(ox - 26, 1.0), sp(ox + 26, 1.0), sp(ox + 2, 0.5)]
        smooth_closed(ctx, [tuple(q) for q in V], 0.02); ctx.set_source_rgb(*pal[shirt]); ctx.fill()
        if tie:
            tp = [sp(ox - 7, 0.95), sp(ox + 7, 0.95), sp(ox + 10, 0.62), sp(ox + 1, 0.54), sp(ox - 8, 0.62)]
            smooth_closed(ctx, [tuple(q) for q in tp], 0.05); ctx.set_source_rgb(*pal[tie]); ctx.fill()
            k = sp(ox, 0.96); ellipse(ctx, k[0], k[1], 8, 6); ctx.set_source_rgb(*warm_shade(pal[tie], 0.2)); ctx.fill()
        cs = warm_shade(pal[coat], 0.12)
        for sg in (-1, 1):
            L = [sp(ox + sg * 26, 1.0), sp(ox + sg * 46, 0.84), sp(ox + sg * 4, 0.5), sp(ox + sg * 14, 0.8)]
            smooth_closed(ctx, [tuple(q) for q in L], 0.04); ctx.set_source_rgb(*cs); ctx.fill()
        if buttons:
            for fr in (0.42, 0.28):
                b = sp(ox + 10, fr); ctx.arc(b[0], b[1], 4.2, 0, 2 * math.pi)
                ctx.set_source_rgb(*warm_shade(pal[coat], 0.38)); ctx.fill()
    return f


def chest_pen(col='#2563EB'):
    def f(ctx, ch, sk, p, pal):
        sp = sk['spine']; ox = _turn(p) * 22.0
        a = sp(ox - 40, 0.82); b = sp(ox - 40, 0.68)
        capsule(ctx, a, b, 3.2); ctx.set_source_rgb(*pal[col]); ctx.fill()
        pk = sp(ox - 40, 0.66)
        ctx.rectangle(pk[0] - 15, pk[1] - 2, 30, 3); ctx.set_source_rgb(*warm_shade(pal['coat'] if 'coat' in pal else (0.8, 0.8, 0.85), 0.2)); ctx.fill()
    return f


def chest_stethoscope(col='#3A3F4B'):
    def f(ctx, ch, sk, p, pal):
        sp = sk['spine']; ox = _turn(p) * 22.0
        c = pal[col]
        ctx.set_source_rgb(*c); ctx.set_line_width(5.0); ctx.set_line_cap(cairo.LINE_CAP_ROUND)
        a, m, b = sp(ox - 30, 0.98), sp(ox - 34, 0.74), sp(ox - 18, 0.6)
        ctx.move_to(*a); ctx.curve_to(m[0], m[1], m[0], m[1], b[0], b[1]); ctx.stroke()
        a2, m2 = sp(ox + 30, 0.98), sp(ox + 26, 0.8)
        ctx.move_to(*a2); ctx.curve_to(m2[0], m2[1], b[0] + 10, b[1] - 10, b[0], b[1]); ctx.stroke()
        ctx.arc(b[0], b[1] + 6, 9, 0, 2 * math.pi); ctx.set_source_rgb(0.78, 0.8, 0.84); ctx.fill()
    return f


def chest_apron(col='#F8FAFC', cross='#DC2626', skirt_len=0.78):
    def f(ctx, ch, sk, p, pal):
        s, sp, hw = ch.s, sk['spine'], sk['hw']
        ox = _turn(p) * 22.0
        c = pal[col]
        bib = [sp(ox - 30, 0.84), sp(ox + 30, 0.84), sp(ox + 36, 0.2), sp(ox - 36, 0.2)]
        smooth_closed(ctx, [tuple(q) for q in bib], 0.04); ctx.set_source_rgb(*c); ctx.fill()
        hem = sk['pel'][1] + s['thigh'] * skirt_len
        a, b = sp(ox - hw * 0.5, 0.22), sp(ox + hw * 0.5, 0.22)
        pts = [tuple(a), tuple(b), (b[0] + 14, hem), (a[0] - 14, hem)]
        shaded_fill(ctx, lambda: smooth_closed(ctx, pts, 0.05), c, warm_shade(c, 0.12))
        for sg in (-1, 1):
            capsule(ctx, sp(ox + sg * 26, 0.84), sp(ox + sg * 40, 0.99), 4.5); ctx.set_source_rgb(*c); ctx.fill()
        w = sp(ox, 0.22)
        ctx.rectangle(w[0] - hw * 0.55, w[1] - 5, hw * 1.1, 10); ctx.set_source_rgb(*warm_shade(c, 0.1)); ctx.fill()
        cc = sp(ox, 0.62)
        ctx.set_source_rgb(*pal[cross])
        ctx.rectangle(cc[0] - 4, cc[1] - 12, 8, 24); ctx.fill(); ctx.rectangle(cc[0] - 12, cc[1] - 4, 24, 8); ctx.fill()
    return f


def head_mustache(col, style='walrus'):
    def f(ctx, ch, sk, p, pal):
        W, H = ch.s['headW'], ch.s['headH']
        turn = max(-1.0, min(1.0, p['turn']))
        mx = turn * W * 0.17 + turn * W * 0.05
        ctx.set_source_rgb(*pal[col])
        big = 1.25 if style == 'walrus' else 0.85
        for sg in (-1, 1):
            k = 1.0 - 0.35 * max(0.0, sg * turn)
            ellipse(ctx, mx + sg * W * 0.105 * k, H * 0.205, W * 0.12 * k * big, H * 0.05 * big, sg * 0.28)
            ctx.fill()
    return f


def head_goatee(col):
    def f(ctx, ch, sk, p, pal):
        W, H = ch.s['headW'], ch.s['headH']
        turn = max(-1.0, min(1.0, p['turn']))
        mx = turn * W * 0.2
        ctx.set_source_rgb(*pal[col])
        ctx.move_to(mx - W * 0.17, H * 0.33)
        ctx.curve_to(mx - W * 0.16, H * 0.55, mx + W * 0.16, H * 0.55, mx + W * 0.17, H * 0.33)
        ctx.curve_to(mx + W * 0.06, H * 0.38, mx - W * 0.06, H * 0.38, mx - W * 0.17, H * 0.33)
        ctx.fill()
    return f


def head_fringe(col):
    """Side hair for a bald head (above and behind the ears)."""
    def f(ctx, ch, sk, p, pal):
        W, H = ch.s['headW'], ch.s['headH']
        turn = max(-1.0, min(1.0, p['turn']))
        ctx.set_source_rgb(*pal[col])
        for side in (-1, 1):
            vis = 1.0 - max(0.0, side * turn) * 1.6
            if vis <= 0.1:
                continue
            ex = side * W * 0.44 - turn * W * 0.12
            ellipse(ctx, ex, -H * 0.08, W * 0.11 * min(1.0, vis + 0.2), H * 0.17, side * 0.2)
            ctx.fill()
    return f


def head_mirror():
    """1920s doctor's head mirror: band + round reflector on the forehead."""
    def f(ctx, ch, sk, p, pal):
        W, H = ch.s['headW'], ch.s['headH']
        turn = max(-1.0, min(1.0, p['turn']))
        fx = turn * W * 0.2
        ctx.set_source_rgb(0.2, 0.2, 0.26); ctx.set_line_width(6)
        ctx.arc(0, H * 0.05, W * 0.53, math.pi * 1.12, math.pi * 1.88); ctx.stroke()
        ellipse(ctx, fx, -H * 0.33, W * 0.15 * (1 - 0.3 * abs(turn)), W * 0.15); ctx.set_source_rgb(0.25, 0.25, 0.3); ctx.fill()
        ellipse(ctx, fx, -H * 0.33, W * 0.12 * (1 - 0.3 * abs(turn)), W * 0.12); ctx.set_source_rgb(0.86, 0.9, 0.95); ctx.fill()
        ellipse(ctx, fx - W * 0.04, -H * 0.36, W * 0.035, W * 0.025); ctx.set_source_rgb(1, 1, 1); ctx.fill()
    return f


def head_nurse_cap(col='#F8FAFC', cross='#DC2626'):
    def f(ctx, ch, sk, p, pal):
        W, H = ch.s['headW'], ch.s['headH']
        turn = max(-1.0, min(1.0, p['turn']))
        fx = turn * W * 0.12
        c = pal[col]
        pts = [(fx - W * 0.42, -H * 0.36), (fx + W * 0.42, -H * 0.36), (fx + W * 0.34, -H * 0.66), (fx - W * 0.34, -H * 0.66)]
        shaded_fill(ctx, lambda: smooth_closed(ctx, pts, 0.08), c, warm_shade(c, 0.12))
        ctx.rectangle(fx - W * 0.43, -H * 0.40, W * 0.86, H * 0.07); ctx.set_source_rgb(*warm_shade(c, 0.1)); ctx.fill()
        ctx.set_source_rgb(*pal[cross])
        ctx.rectangle(fx - 3.5, -H * 0.6, 7, 20); ctx.fill(); ctx.rectangle(fx - 10, -H * 0.6 + 6.5, 20, 7); ctx.fill()
    return f


def head_chef_toque(col='#F8FAFC'):
    def f(ctx, ch, sk, p, pal):
        W, H = ch.s['headW'], ch.s['headH']
        turn = max(-1.0, min(1.0, p['turn']))
        fx = turn * W * 0.12
        c = pal[col]
        pts = [(fx - W * 0.38, -H * 0.42), (fx + W * 0.38, -H * 0.42), (fx + W * 0.36, -H * 0.82), (fx - W * 0.36, -H * 0.82)]
        shaded_fill(ctx, lambda: smooth_closed(ctx, pts, 0.10), c, warm_shade(c, 0.12))
        for ox, oy, r in [(-W * 0.24, -H * 0.88, W * 0.24), (0, -H * 0.96, W * 0.28), (W * 0.24, -H * 0.88, W * 0.24)]:
            ctx.arc(fx + ox, oy, r, 0, 2 * math.pi); ctx.set_source_rgb(*c); ctx.fill()
        ctx.rectangle(fx - W * 0.40, -H * 0.46, W * 0.80, H * 0.09); ctx.set_source_rgb(*warm_shade(c, 0.12)); ctx.fill()
    return f


def head_crown(col='#F59E0B', gem='#DC2626'):
    def f(ctx, ch, sk, p, pal):
        W, H = ch.s['headW'], ch.s['headH']
        fx = max(-1.0, min(1.0, p['turn'])) * W * 0.12
        pts = [(fx - W * 0.40, -H * 0.40), (fx + W * 0.40, -H * 0.40), (fx + W * 0.44, -H * 0.74),
               (fx + W * 0.20, -H * 0.54), (fx, -H * 0.80), (fx - W * 0.20, -H * 0.54), (fx - W * 0.44, -H * 0.74)]
        c = pal[col]
        shaded_fill(ctx, lambda: smooth_closed(ctx, pts, 0.04), c, warm_shade(c, 0.16))
        ctx.arc(fx, -H * 0.50, 7, 0, 2 * math.pi); ctx.set_source_rgb(*pal[gem]); ctx.fill()
    return f


# ---------------------------------------------------------------------------- held props & overlays
def prop_draw(ctx, ch, sk, p, name, pal, t):
    near = p['_near']
    sh, el, wr, ha, sg = ch.arm_pts(sk, p, near)
    face = 1.0 if p['_sgn'] > 0 else -1.0
    if name == 'syringe':
        ctx.save(); ctx.translate(wr[0], wr[1]); ctx.rotate(ha - math.pi / 2)
        ctx.rectangle(-18, -3, 16, 6); ctx.set_source_rgb(0.28, 0.34, 0.42); ctx.fill()
        ctx.rectangle(-24, -9, 6, 18); ctx.set_source_rgb(0.28, 0.34, 0.42); ctx.fill()
        ctx.rectangle(-4, -9, 46, 18); ctx.set_source_rgb(0.82, 0.94, 0.99); ctx.fill_preserve()
        ctx.set_source_rgb(0.18, 0.22, 0.30); ctx.set_line_width(2.2); ctx.stroke()
        ctx.rectangle(4, -6, 26, 12); ctx.set_source_rgb(0.96, 0.72, 0.16); ctx.fill()
        ctx.set_source_rgb(0.24, 0.28, 0.36); ctx.set_line_width(2.6); ctx.move_to(42, 0); ctx.line_to(72, 0); ctx.stroke()
        ctx.restore()
    elif name == 'scalpel':
        ctx.save(); ctx.translate(wr[0], wr[1]); ctx.rotate(ha - math.pi / 2)
        capsule(ctx, v2(-8, 0), v2(32, 0), 4.5); ctx.set_source_rgb(0.28, 0.36, 0.48); ctx.fill()
        ctx.move_to(32, -4.5); ctx.line_to(56, 0); ctx.line_to(32, 5.5); ctx.close_path()
        ctx.set_source_rgb(0.92, 0.96, 1.0); ctx.fill_preserve()
        ctx.set_source_rgb(0.18, 0.22, 0.30); ctx.set_line_width(1.8); ctx.stroke()
        ctx.restore()
    elif name == 'tube':
        # coiled catheter in the hand, end fed towards the far elbow
        _, elf, _, _, _ = ch.arm_pts(sk, p, p['_far'])
        ctx.set_source_rgb(*pal['#C98B5A']); ctx.set_line_width(4.5); ctx.set_line_cap(cairo.LINE_CAP_ROUND)
        ctx.move_to(wr[0], wr[1]); ctx.curve_to(wr[0] + 10 * face, wr[1] - 30, elf[0] - 20 * face, elf[1] - 26, elf[0], elf[1]); ctx.stroke()
        for k in range(3):
            ctx.arc(wr[0] - 6 * face, wr[1] + 14 + k * 3, 18 - k * 2, 0, 2 * math.pi); ctx.stroke()
    elif name == 'clipboard':
        ctx.save(); ctx.translate(wr[0], wr[1]); ctx.rotate(-0.15 * face)
        ctx.rectangle(-30, -70, 60, 84); ctx.set_source_rgb(0.62, 0.42, 0.26); ctx.fill()
        ctx.rectangle(-24, -62, 48, 70); ctx.set_source_rgb(0.97, 0.96, 0.92); ctx.fill()
        ctx.set_source_rgb(0.5, 0.5, 0.56); ctx.set_line_width(2)
        for k in range(5):
            ctx.move_to(-18, -50 + k * 12); ctx.line_to(14 - (k % 2) * 10, -50 + k * 12); ctx.stroke()
        ctx.restore()
    elif name == 'xray_film':
        ctx.save(); ctx.translate(wr[0], wr[1] - 40); ctx.rotate(-0.1 * face)
        ctx.rectangle(-40, -55, 80, 100); ctx.set_source_rgb(0.12, 0.16, 0.24); ctx.fill()
        ctx.set_source_rgba(0.85, 0.92, 1, 0.8); ctx.set_line_width(3)
        for k in range(4):
            ctx.move_to(-26, -30 + k * 16); ctx.curve_to(-8, -38 + k * 16, 8, -38 + k * 16, 26, -30 + k * 16); ctx.stroke()
        ctx.restore()
    elif name == 'stamp':
        ctx.save(); ctx.translate(wr[0], wr[1])
        capsule(ctx, v2(0, -40), v2(0, -6), 9); ctx.set_source_rgb(0.5, 0.32, 0.2); ctx.fill()
        ctx.rectangle(-20, -2, 40, 16); ctx.set_source_rgb(0.75, 0.15, 0.15); ctx.fill()
        ctx.restore()
    elif name == 'gpu_chip':
        ctx.save(); ctx.translate(wr[0] + 10 * face, wr[1] - 28); ctx.rotate(-0.12 * face)
        ctx.rectangle(-38, -28, 76, 56); ctx.set_source_rgb(0.10, 0.45, 0.28); ctx.fill_preserve()
        ctx.set_source_rgb(0.95, 0.78, 0.15); ctx.set_line_width(3.0); ctx.stroke()
        ctx.rectangle(-20, -16, 40, 32); ctx.set_source_rgb(0.14, 0.17, 0.24); ctx.fill()
        ctx.set_source_rgb(0.95, 0.78, 0.15); ctx.set_line_width(2.0)
        for k in range(-3, 4):
            ctx.move_to(k * 9, -28); ctx.line_to(k * 9, -18); ctx.move_to(k * 9, 18); ctx.line_to(k * 9, 28)
        ctx.stroke()
        ctx.restore()
    elif name == 'laptop':
        ctx.save(); ctx.translate(wr[0] + 18 * face, wr[1] - 12); ctx.rotate(-0.08 * face)
        ctx.rectangle(-42, -46, 84, 50); ctx.set_source_rgb(0.22, 0.26, 0.34); ctx.fill()
        ctx.rectangle(-36, -40, 72, 38); ctx.set_source_rgb(0.35, 0.76, 0.96); ctx.fill()
        ctx.rectangle(-46, 2, 92, 10); ctx.set_source_rgb(0.55, 0.60, 0.68); ctx.fill()
        ctx.restore()
    elif name == 'phone':
        ctx.save(); ctx.translate(wr[0], wr[1] - 24); ctx.rotate(-0.15 * face)
        ctx.rectangle(-16, -30, 32, 60); ctx.set_source_rgb(0.12, 0.14, 0.20); ctx.fill()
        ctx.rectangle(-13, -24, 26, 46); ctx.set_source_rgb(0.38, 0.78, 0.98); ctx.fill()
        ctx.restore()
    elif name == 'book':
        ctx.save(); ctx.translate(wr[0], wr[1] - 18); ctx.rotate(-0.18 * face)
        ctx.rectangle(-26, -34, 52, 68); ctx.set_source_rgb(0.18, 0.38, 0.72); ctx.fill()
        ctx.rectangle(-22, -28, 44, 56); ctx.set_source_rgb(0.96, 0.94, 0.86); ctx.fill()
        ctx.rectangle(-26, -34, 8, 68); ctx.set_source_rgb(0.12, 0.24, 0.50); ctx.fill()
        ctx.restore()
    elif name == 'flask':
        ctx.save(); ctx.translate(wr[0], wr[1] - 22)
        ctx.rectangle(-7, -34, 14, 24); ctx.set_source_rgba(0.84, 0.96, 1.0, 0.9); ctx.fill()
        ctx.move_to(-7, -10); ctx.line_to(-22, 22); ctx.line_to(22, 22); ctx.line_to(7, -10); ctx.close_path()
        ctx.set_source_rgba(0.84, 0.96, 1.0, 0.9); ctx.fill_preserve()
        ctx.set_source_rgb(0.18, 0.26, 0.36); ctx.set_line_width(2.2); ctx.stroke()
        ctx.move_to(-15, 6); ctx.line_to(-20, 20); ctx.line_to(20, 20); ctx.line_to(15, 6); ctx.close_path()
        ctx.set_source_rgb(0.20, 0.84, 0.62); ctx.fill()
        ctx.restore()
    elif name == 'magnifying_glass':
        ctx.save(); ctx.translate(wr[0] + 12 * face, wr[1] - 22)
        capsule(ctx, v2(0, 0), v2(0, 24), 5.0); ctx.set_source_rgb(0.48, 0.30, 0.18); ctx.fill()
        ctx.arc(0, -24, 22, 0, 2 * math.pi); ctx.set_source_rgba(0.75, 0.92, 1.0, 0.55); ctx.fill_preserve()
        ctx.set_source_rgb(0.24, 0.28, 0.36); ctx.set_line_width(5.0); ctx.stroke()
        ctx.restore()
    elif name == 'money_bag':
        ctx.save(); ctx.translate(wr[0], wr[1] + 20)
        ellipse(ctx, 0, 12, 24, 26); ctx.set_source_rgb(0.76, 0.62, 0.36); ctx.fill()
        ctx.rectangle(-10, -14, 20, 8); ctx.set_source_rgb(0.86, 0.18, 0.22); ctx.fill()
        ctx.set_source_rgb(0.12, 0.52, 0.24); ctx.select_font_face('Segoe UI', 0, 1); ctx.set_font_size(24)
        ctx.move_to(-7, 20); ctx.show_text('$')
        ctx.restore()
    elif name == 'coffee':
        ctx.save(); ctx.translate(wr[0], wr[1] - 12)
        ctx.rectangle(-14, -18, 28, 32); ctx.set_source_rgb(0.95, 0.94, 0.90); ctx.fill_preserve()
        ctx.set_source_rgb(0.25, 0.20, 0.24); ctx.set_line_width(2.0); ctx.stroke()
        ctx.rectangle(-15, -18, 30, 7); ctx.set_source_rgb(0.45, 0.28, 0.18); ctx.fill()
        ctx.restore()
    elif name == 'trophy':
        ctx.save(); ctx.translate(wr[0], wr[1] - 26)
        ctx.move_to(-22, -28); ctx.line_to(22, -28); ctx.line_to(12, 4); ctx.line_to(-12, 4); ctx.close_path()
        ctx.set_source_rgb(0.96, 0.78, 0.16); ctx.fill()
        ctx.rectangle(-5, 4, 10, 16); ctx.fill(); ctx.rectangle(-14, 18, 28, 8); ctx.set_source_rgb(0.45, 0.30, 0.18); ctx.fill()
        ctx.restore()
    ch.draw_hand(ctx, wr, ha, 'grip', ch.s['skin'], sg)


def overlay_catheter(ctx, ch, sk, p, side, pal, t):
    """Bandage at the elbow + rubber tube hanging from it, swinging on a spring-like sway."""
    sh, el, wr, ha, sg = ch.arm_pts(sk, p, side)
    ellipse(ctx, el[0], el[1], 15, 11); ctx.set_source_rgb(0.97, 0.95, 0.9); ctx.fill()
    sway = math.sin(t * 5.1) * 14 + math.sin(t * 2.3 + 1) * 8
    ctx.set_source_rgb(*pal['#C98B5A']); ctx.set_line_width(4.5); ctx.set_line_cap(cairo.LINE_CAP_ROUND)
    ctx.move_to(el[0], el[1]); ctx.curve_to(el[0] + sway * 0.3, el[1] + 60, el[0] + sway, el[1] + 90, el[0] + sway * 1.4, el[1] + 140)
    ctx.stroke()


def overlay_straps(ctx, ch, sk, p, pal):
    sp = sk['spine']
    _, kL, _ = ch.leg_pts(sk, p, 'L')
    ys = [sp(0, 0.66)[1], sk['pel'][1] - 4, kL[1]]
    for y in ys:
        ctx.rectangle(-95, y - 11, 190, 22); ctx.set_source_rgb(*pal['#6B3F22']); ctx.fill()
        ctx.rectangle(-12, y - 9, 24, 18); ctx.set_source_rgb(*pal['#D9B45A']); ctx.fill()


# ============================================================================ character library
def _sp(**kw):
    return kw


LIB = {
    'young_doctor': dict(
        spec=_sp(skin='#F2A27E', skin_sh='#D8805C', nose_col='#C4643E', hair='#2E2119', hair_sh='#1C130E', hair_hi='#4A3628',
                 brow='#2E2119', shirt='#F4F7FA', shirt_sh='#C9D3DF', pants='#3A4458', pants_sh='#272E3D',
                 shoes='#2B1E18', shoes_sh='#1A120E', sleeve='long', hair_style='parted_neat', eye_style='bean',
                 headW=94, headH=112, head_n=2.7, jaw_taper=0.14, cheek_bulge=0.02, torso=160, shW=122, waistW=104,
                 hipW=104, blush='#E8805E', open_collar=True),
        chest=[chest_coat_skirt('#F4F7FA'), chest_lapels('#F4F7FA', '#A9C3E0', '#8A2E3A'), chest_stethoscope(), chest_pen()],
        head=[], desc='young 1929 doctor: slick parted dark hair, long white lab coat, blue shirt, maroon tie, stethoscope'),
    'nurse': dict(
        spec=_sp(skin='#F6B394', skin_sh='#DE9070', nose_col='#CF7356', hair='#7A4A2A', hair_sh='#55311A', hair_hi='#9A6A44',
                 brow='#5A3420', shirt='#7FA7D6', shirt_sh='#5E86B8', sleeve_col='#F4F7FA', pants='#EEF0F3', pants_sh='#C9CED6',
                 shoes='#2A2230', shoes_sh='#1A1420', sleeve='tee', hair_style='bun', eye_style='bean', lips='#C0384E',
                 headW=92, headH=104, head_n=2.6, jaw_taper=0.13, torso=148, shW=112, waistW=88, hipW=100, thigh=116,
                 shin=112, legW0=46, legW1=32, blush='#EE8070'),
        chest=[chest_coat_skirt('#7FA7D6', length=0.92, split=False), chest_apron()],
        head=[head_nurse_cap()], desc='1929 nurse: brown bun, white cap with red cross, blue dress, white apron'),
    'chief': dict(
        spec=_sp(skin='#EBA88A', skin_sh='#D08566', nose_col='#C26A4A', hair='#E8E8EC', hair_sh='#C8C8D0', brow='#D8D8DE',
                 shirt='#3B4252', shirt_sh='#2A303C', pants='#2E3440', pants_sh='#20252E', shoes='#1B1B22', shoes_sh='#101015',
                 sleeve='long', hair_style='none', eye_style='bean', glasses='#2A2230',
                 headW=104, headH=116, head_n=2.4, cheek_bulge=0.07, jaw_taper=0.05, torso=168, shW=134, waistW=128,
                 hipW=104 if False else 114, blush=None, open_collar=True),
        chest=[chest_coat_skirt('#3B4252', length=0.5, split=True), chest_lapels('#3B4252', '#F4F4F0', '#8A1F2C')],
        head=[head_fringe('#E8E8EC'), head_mustache('#F2F2F4', 'walrus'), head_mirror()],
        desc='old chief surgeon: bald with white side hair, walrus moustache, round glasses, head mirror, dark suit'),
    'elder': dict(
        spec=_sp(skin='#E9A47F', skin_sh='#CC8160', nose_col='#BE6646', hair='#B8BCC6', hair_sh='#8E939E', brow='#9A9EA8',
                 shirt='#6B4F3A', shirt_sh='#4E3828', pants='#4A3A2E', pants_sh='#33281F', shoes='#22181A', shoes_sh='#140E10',
                 sleeve='long', hair_style='parted_neat', eye_style='bean', glasses='#3A2A20',
                 headW=96, headH=118, head_n=2.5, jaw_taper=0.10, torso=160, shW=120, waistW=110, hipW=106, blush=None,
                 hunch=0.08, open_collar=True),
        chest=[chest_coat_skirt('#6B4F3A', length=0.5), chest_lapels('#6B4F3A', '#EFE8D8', '#2F4A3A')],
        head=[head_goatee('#D8DBE2'), head_mustache('#D8DBE2', 'thin')],
        desc='elderly professor: grey parted hair, grey goatee, glasses, brown three-piece suit, slight hunch'),
    'hero': dict(
        spec=_sp(skin='#F48454', skin_sh='#DC6437', hair='#3B1E10', hair_sh='#26130A', shirt='#2EC4B6', shirt_sh='#1F9E93',
                 pants='#2E1075', pants_sh='#1E0852', hair_style='hero_curl', headW=98, headH=110),
        chest=[], head=[], desc='generic explainer: teal tee, navy trousers, curly hair'),
    'chef': dict(
        spec=_sp(skin='#F49D78', skin_sh='#D97E59', hair='#3F2E21', hair_sh='#271B12', shirt='#F8FAFC', shirt_sh='#CBD5E1',
                 sleeve_col='#E2E8F0', pants='#1E293B', pants_sh='#0F172A', shoes='#6D28D9', hair_style='parted_neat',
                 headW=96, headH=110, head_n=2.8, cheek_bulge=0.05, jaw_taper=0.10, open_collar=True),
        chest=[chest_lapels('#F8FAFC', '#F8FAFC', '#EF4444', buttons=True)], head=[head_chef_toque(), head_mustache('#3F2E21', 'thin')],
        desc='chef: white jacket, red neckerchief, toque hat, moustache'),
    'cook': dict(
        spec=_sp(skin='#F49D78', skin_sh='#D97E59', hair='#3F2E21', hair_sh='#271B12', shirt='#F8FAFC', shirt_sh='#CBD5E1',
                 sleeve_col='#E2E8F0', pants='#1E293B', pants_sh='#0F172A', shoes='#6D28D9', hair_style='parted_neat',
                 headW=96, headH=110, head_n=2.8, cheek_bulge=0.05, jaw_taper=0.10, open_collar=True),
        chest=[chest_lapels('#F8FAFC', '#F8FAFC', '#EF4444', buttons=True)], head=[head_chef_toque(), head_mustache('#3F2E21', 'thin')],
        desc='cook: white chef jacket, red neckerchief, toque hat, moustache'),
    'scientist': dict(
        spec=_sp(skin='#F2A27E', skin_sh='#D8805C', hair='#E8E8EC', hair_sh='#C8C8D0', brow='#D1D5DB',
                 shirt='#F4F7FA', shirt_sh='#C9D3DF', pants='#475569', pants_sh='#334155', sleeve='long',
                 hair_style='wild_scientist', glasses='#2A2230', headW=98, headH=112, open_collar=True),
        chest=[chest_coat_skirt('#F4F7FA'), chest_lapels('#F4F7FA', '#93C5FD', '#2563EB'), chest_pen('#2563EB')],
        head=[], desc='scientist: wild white hair, glasses, white lab coat, blue shirt & pen'),
    'boss': dict(
        spec=_sp(skin='#EBA88A', skin_sh='#D08566', hair='#9CA3AF', hair_sh='#6B7280', brow='#6B7280',
                 shirt='#2F4F3A', shirt_sh='#1F3627', pants='#1F2937', pants_sh='#111827', sleeve='long',
                 hair_style='parted_neat', headW=106, headH=114, shW=136, waistW=126, open_collar=True),
        chest=[chest_coat_skirt('#2F4F3A', length=0.5), chest_lapels('#2F4F3A', '#FEF3C7', '#D97706')],
        head=[head_mustache('#4B5563', 'walrus')], desc='boss: dark green suit, gold tie, walrus moustache'),
    'worker': dict(
        spec=_sp(skin='#F48454', skin_sh='#DC6437', hair='#5C3A21', hair_sh='#3F2512',
                 shirt='#C8642E', shirt_sh='#9E4B1E', sleeve_col='#A85224', pants='#3D4E7A', pants_sh='#283454',
                 sleeve='tee', hair_style='parted_neat', headW=98, headH=110),
        chest=[chest_apron('#3D4E7A', '#FACC15', skirt_len=0.32)], head=[], desc='worker: orange tee, denim overalls'),
    'cop': dict(
        spec=_sp(skin='#F2A27E', skin_sh='#D8805C', hair='#2E2119', hair_sh='#1C130E',
                 shirt='#253B6E', shirt_sh='#18284D', pants='#1B2848', pants_sh='#10182E', sleeve='long',
                 hair_style='parted_neat', headW=96, headH=112, open_collar=True),
        chest=[chest_lapels('#253B6E', '#93C5FD', '#1E293B')], head=[], desc='cop: navy uniform jacket, blue shirt & tie'),
    'knight': dict(
        spec=_sp(skin='#F2A27E', skin_sh='#D8805C', hair='#4A2C18', hair_sh='#2D190C',
                 shirt='#64748B', shirt_sh='#475569', pants='#334155', pants_sh='#1E293B', sleeve='long',
                 hair_style='hero_curl', headW=98, headH=112, shW=130),
        chest=[chest_apron('#E2E8F0', '#DC2626', skirt_len=0.65)], head=[], desc='knight: steel armour & red-cross tabard'),
    'king': dict(
        spec=_sp(skin='#EBA88A', skin_sh='#D08566', hair='#E5E7EB', hair_sh='#9CA3AF', brow='#D1D5DB',
                 shirt='#991B1B', shirt_sh='#7F1D1D', pants='#7F1D1D', pants_sh='#450A0A', sleeve='long',
                 hair_style='parted_neat', headW=102, headH=114, shW=132, open_collar=True),
        chest=[chest_coat_skirt('#991B1B', length=0.88), chest_lapels('#991B1B', '#FEF3C7', '#F59E0B')],
        head=[head_crown(), head_goatee('#F3F4F6'), head_mustache('#F3F4F6', 'walrus')], desc='king: crimson robe, crown, white beard'),
    'cashier': dict(
        spec=_sp(skin='#F6B394', skin_sh='#DE9070', hair='#7A4A2A', hair_sh='#55311A',
                 shirt='#2563EB', shirt_sh='#1D4ED8', pants='#334155', pants_sh='#1E293B', sleeve='tee',
                 hair_style='bun', headW=94, headH=108),
        chest=[chest_apron('#16A34A', '#FACC15')], head=[], desc='cashier: blue polo, green apron, bun hair'),
    'sailor': dict(
        spec=_sp(skin='#F2A27E', skin_sh='#D8805C', hair='#3F2E21', hair_sh='#271B12',
                 shirt='#F8FAFC', shirt_sh='#CBD5E1', pants='#1E3A8A', pants_sh='#172554', sleeve='long',
                 hair_style='parted_neat', headW=96, headH=110, open_collar=True),
        chest=[chest_lapels('#F8FAFC', '#1E3A8A', '#DC2626')], head=[], desc='sailor: white jumper, navy collar, red kerchief'),
    'caveman': dict(
        spec=_sp(skin='#DE8E63', skin_sh='#B86D45', hair='#1F1918', hair_sh='#110D0C', brow='#1F1918',
                 shirt='#B45309', shirt_sh='#92400E', pants='#92400E', pants_sh='#78350F', sleeve='tee',
                 hair_style='spiky', headW=102, headH=114, shW=132),
        chest=[], head=[head_goatee('#1F1918')], desc='caveman: amber fur tunic, spiky black hair, beard'),
    'kid': dict(
        spec=_sp(skin='#F6B394', skin_sh='#DE9070', hair='#7A4A2A', hair_sh='#55311A',
                 shirt='#FACC15', shirt_sh='#EAB308', sleeve_col='#FDE047', pants='#2563EB', pants_sh='#1D4ED8',
                 sleeve='tee', hair_style='spiky', pants_style='shorts',
                 headW=94, headH=104, torso=132, shW=106, waistW=88, hipW=90, thigh=96, shin=94),
        chest=[], head=[], desc='kid: yellow tee, shorts, spiky brown hair'),
    'alien': dict(
        spec=_sp(skin='#86EFAC', skin_sh='#4ADE80', nose_col='#22C55E', blush='#4ADE80', hair='#6D28D9', hair_sh='#4C1D95',
                 shirt='#6D28D9', shirt_sh='#4C1D95', pants='#4C1D95', pants_sh='#2E1065', sleeve='long',
                 hair_style='none', eye_style='sclera', headW=92, headH=118, jaw_taper=0.22),
        chest=[], head=[], desc='alien: green elongated head, big sclera eyes, purple suit'),
    'tech_ceo': dict(
        spec=_sp(skin='#F2A27E', skin_sh='#D8805C', hair='#E5E7EB', hair_sh='#9CA3AF', brow='#9CA3AF',
                 shirt='#1E222B', shirt_sh='#11141B', pants='#1F2937', pants_sh='#111827', sleeve='long',
                 hair_style='parted_neat', glasses='#111827', headW=96, headH=114, open_collar=True),
        chest=[chest_lapels('#1E222B', '#11141B')], head=[], desc='tech founder/CEO: dark leather jacket, black tee, silver hair, glasses'),
    'astronaut': dict(
        spec=_sp(skin='#F49D78', skin_sh='#D97E59', hair='#3F2E21', hair_sh='#271B12',
                 shirt='#F1F5F9', shirt_sh='#CBD5E1', pants='#E2E8F0', pants_sh='#94A3B8', shoes='#334155', shoes_sh='#1E293B',
                 sleeve='long', hair_style='parted_neat', headW=96, headH=110, shW=134),
        chest=[chest_pen('#DC2626')], head=[], desc='astronaut: white pressure suit & chest control badge'),
}
COLOR_KEYS = ('skin', 'skin_sh', 'nose_col', 'hair', 'hair_sh', 'hair_hi', 'shirt', 'shirt_sh', 'sleeve_col', 'pants',
              'pants_sh', 'shoes', 'shoes_sh', 'eye', 'brow', 'lips', 'blush', 'glasses')


class _Pal(dict):
    """Mood-graded palette: pal['#RRGGBB'] -> graded cairo rgb, computed on demand."""
    def __init__(self, mood):
        super().__init__()
        self.m = MOODS[mood]

    def __missing__(self, k):
        r, g, b = grade_color(k, self.m, char=True)
        v = (r / 255.0, g / 255.0, b / 255.0)
        self[k] = v
        return v


def _hexs(rgb):
    return '#%02x%02x%02x' % rgb


class Kurz(KurzChar):
    """KurzChar + head accessories inside draw_head, clean open V-collars, and natural dark suit sleeves."""
    def __init__(self, spec, head_fns, pal):
        super().__init__(spec)
        self.head_fns, self.pal = head_fns, pal

    def draw_neck(self, ctx, sk, p):
        s = self.s
        yaw = p.get('yaw', None)
        if yaw is not None:
            rad = math.radians(float(yaw))
            cy, sy = math.cos(rad), math.sin(rad)
            # Short clean neck seated INSIDE the collar (never dangling down onto chest/back!)
            a = sk['chest'] + rot(v2(0, 1.5), sk['neck_ang'])
            b = sk['neck_top'] + rot(v2(0, -10), sk['neck_ang'])
            capsule(ctx, a, b, s['headW'] * s['neckW'])
            ctx.set_source_rgb(*s['skin_sh'])
            ctx.fill()
            # Chin-on-neck cast shadow
            ctx.save()
            capsule(ctx, a, b, s['headW'] * s['neckW'])
            ctx.clip()
            ellipse(ctx, b[0] + 2, b[1] + 8, s['headW'] * s['neckW'] * 1.35, 13.0)
            ctx.set_source_rgba(0.14, 0.05, 0.16, 0.34)
            ctx.fill()
            ctx.restore()
            # Clean curved jacket/tee collar rim wrapping OVER the base of the neck (front & back!)
            sp = sk['spine']
            c = sp(sy * 4.0, 0.99)
            rx = s['headW'] * s['neckW'] * 1.48
            ctx.save()
            ctx.translate(c[0], c[1] + 1.0)
            ctx.rotate(sk['spine_ang'])
            if cy < 0.0:
                # Back view: teal jacket collar wraps cleanly across nape of neck!
                ctx.move_to(-rx * 1.15, 0)
                ctx.curve_to(-rx * 0.5, 9, rx * 0.5, 9, rx * 1.15, 0)
                ctx.line_to(rx * 1.25, 22); ctx.line_to(-rx * 1.25, 22); ctx.close_path()
                ctx.set_source_rgb(*s['shirt'])
                ctx.fill()
            elif not s.get('open_collar'):
                # Closed-collar front view: crisp curved shirt collar lip!
                ctx.move_to(-rx * 1.08, 2)
                ctx.curve_to(-rx * 0.48, 12, rx * 0.48, 12, rx * 1.08, 2)
                ctx.line_to(rx * 1.12, 17); ctx.line_to(-rx * 1.12, 17); ctx.close_path()
                ctx.set_source_rgb(*s['shirt'])
                ctx.fill()
            ctx.restore()
            return
        a = sk['chest'] + rot(v2(0, 2.0), sk['neck_ang'])
        b = sk['neck_top'] + rot(v2(0, -10), sk['neck_ang'])
        capsule(ctx, a, b, s['headW'] * s['neckW'])
        ctx.set_source_rgb(*s['skin_sh'])
        ctx.fill()
        # Subtle chin-on-neck shadow
        ctx.save()
        capsule(ctx, a, b, s['headW'] * s['neckW'])
        ctx.clip()
        ellipse(ctx, b[0] + 2, b[1] + 8, s['headW'] * s['neckW'] * 1.35, 13.0)
        ctx.set_source_rgba(0.14, 0.05, 0.16, 0.30)
        ctx.fill()
        ctx.restore()
        if not s.get('open_collar') and s['sleeve'] != 'tank':
            sp = sk['spine']
            c = sp(p['body_turn'] * 6 + p['turn'] * 3, 0.96)
            rx = s['headW'] * s['neckW'] * 1.52
            ctx.save(); ctx.translate(c[0], c[1] + 2); ctx.rotate(sk['spine_ang'])
            ctx.move_to(-rx, 0); ctx.curve_to(-rx * 0.5, 13, rx * 0.5, 13, rx, 0)
            ctx.line_to(rx * 1.15, 22); ctx.line_to(-rx * 1.15, 22); ctx.close_path()
            ctx.set_source_rgb(*s['shirt']); ctx.fill(); ctx.restore()

    def draw_arm_limb(self, ctx, sk, p, side, back=False, part='all', shade_k=None):
        s = self.s
        if s['sleeve'] == 'long':
            sh, el, wr, hand_ang, sg = self.arm_pts(sk, p, side)
            sk_k = (1.0 if back else 0.0) if shade_k is None else max(0.0, min(1.0, float(shade_k)))
            skin = mix(s['skin'], s['skin_sh'], sk_k)
            w0, w1 = s['armW0'], s['armW1']
            yaw = p.get('yaw', None)
            if yaw is not None:
                rad = math.radians(float(yaw))
                z_s = math.sin(rad) if side == 'L' else -math.sin(rad)
                persp = 1.0 + 0.08 * z_s
                w0 *= persp
                w1 *= persp
            arm_lit = mix(s['shirt'], (1.0, 1.0, 1.0), 0.12 if (yaw is not None and not back) else 0.06)
            arm_col = mix(arm_lit, s['shirt_sh'], sk_k)
            w_mid = (w0 * 1.15 + w1 * 1.12) * 0.5
            if part == 'upper':
                mid = (sh + el) * 0.5
                shaded_fill(ctx, lambda: path_noodle(ctx, sh, mid, el, w0 * 1.15, w_mid), arm_col, s['shirt_sh'], light_off=(-5, -5))
                return
            if part == 'forearm':
                mid = (el + wr) * 0.5
                shaded_fill(ctx, lambda: path_noodle(ctx, el, mid, wr, w_mid, w1 * 1.12), arm_col, s['shirt_sh'], light_off=(-5, -5))
                self.draw_hand(ctx, wr, hand_ang, p['hand' + side], skin, sg)
                return
            shaded_fill(ctx, lambda: path_noodle(ctx, sh, el, wr, w0 * 1.15, w1 * 1.12), arm_col, s['shirt_sh'], light_off=(-5, -5))
            if yaw is not None and not back and abs(math.sin(math.radians(float(yaw)))) > 0.14:
                # Crisp 2D internal overlap ink outline ONLY when near arm overlaps in front of torso!
                ctx.save()
                path_noodle(ctx, sh, el, wr, w0 * 1.15, w1 * 1.12)
                ctx.set_source_rgba(*hx('#1A0D28'), 0.88)
                ctx.set_line_width(2.6)
                ctx.stroke()
                ctx.restore()
            self.draw_hand(ctx, wr, hand_ang, p['hand' + side], skin, sg)
        else:
            super().draw_arm_limb(ctx, sk, p, side, back=back, part=part, shade_k=shade_k)

    def draw_head(self, ctx, sk, p):
        super().draw_head(ctx, sk, p)
        if self.head_fns:
            c = sk['head_c']
            ctx.save(); ctx.translate(c[0], c[1]); ctx.rotate(sk['head_ang'])
            for fn in self.head_fns:
                fn(ctx, self, sk, p, self.pal)
            ctx.restore()


@functools.lru_cache(maxsize=64)
def make_char(type_, mood, overrides=()):
    lib = LIB[type_]
    spec = dict(lib['spec'])
    spec.update(dict(overrides))
    m = MOODS[mood]
    pal = _Pal(mood)
    for k in COLOR_KEYS:
        if spec.get(k):
            spec[k] = _hexs(grade_color(spec[k], m, char=True))
    ch = Kurz(spec, lib.get('head', []), pal)
    chest = lib.get('chest', [])

    def chest_fn(ctx, sk, p):
        for fn in chest:
            fn(ctx, ch, sk, p, pal)
    return ch, chest_fn


# ============================================================================ voice envelope (lip sync)
@functools.lru_cache(maxsize=4)
def voice_env(path, fps=30):
    try:
        wf = wave.open(path)
        sr, n, ch, sw = wf.getframerate(), wf.getnframes(), wf.getnchannels(), wf.getsampwidth()
        raw = wf.readframes(n)
        a = np.frombuffer(raw, np.int16 if sw == 2 else np.int32).astype(np.float32)
        if ch > 1:
            a = a.reshape(-1, ch).mean(axis=1)
        hop = sr // fps
        k = len(a) // hop
        rms = np.sqrt((a[:k * hop].reshape(k, hop) ** 2).mean(axis=1) + 1e-9)
        db = 20 * np.log10(rms / (np.abs(a).max() + 1e-9) + 1e-9)
        e = np.clip((db + 38) / 30, 0, 1)
        return tuple(float(v) for v in e)
    except Exception:
        return ()


# ============================================================================ the actor
class KurzActor:
    def __init__(self, cast, acts, words, env=(), fps=30):
        self.c = dict(cast)
        self.id = cast['id']
        self.type = cast['type']
        self.env, self.fps = env, fps
        self.seed = sum(ord(ch) for ch in self.id) * 7 + 3
        mine = sorted([a for a in acts if a.get('who') == self.id],
                      key=lambda a: (words[max(0, min(len(words) - 1, a['w']))]['s'] + a.get('delay', 0.0)))
        base_ovr = {k: cast[k] for k in ('skin', 'shirt', 'pants', 'hair', 'hair_style', 'sleeve', 'glasses', 'eye_style') if k in cast}
        if isinstance(cast.get('torso'), str):
            base_ovr['shirt'] = cast['torso']
        st = dict(pose=cast.get('pose', 'stand'), expr=cast.get('expr', 'neutral'),
                  turn=float(cast.get('turn', 0.4 * cast.get('dir', 1))), look=cast.get('look'),
                  hold=cast.get('hold'), talk=cast.get('talk', False), p=dict(cast.get('p', {})),
                  attach=cast.get('attach'), sleeve=cast.get('sleeve'), ovr=base_ovr)
        self.states = [(-100.0, dict(st))]
        self.moves = []
        x, y = float(cast['x']), float(cast['y'])
        for a in mine:
            ta = words[max(0, min(len(words) - 1, a['w']))]['s'] + a.get('delay', 0.0) - 0.06
            for k in ('pose', 'expr', 'turn', 'look', 'hold', 'talk', 'attach', 'sleeve'):
                if k in a:
                    st[k] = a[k]
            if 'p' in a:
                st['p'] = dict(st['p']); st['p'].update(a['p'])
            if 'x' in a or 'y' in a:
                nx, ny = float(a.get('x', x)), float(a.get('y', y))
                self.moves.append((ta, float(a.get('dur', 0.8)), x, y, nx, ny, a.get('pose') == 'run'))
                x, y = nx, ny
            self.states.append((ta, dict(st)))
        self.targets = [(t, self._targets(s)) for t, s in self.states]
        self.blinks = self._blinks()

    # -- targets ---------------------------------------------------------------------------------------------
    def _targets(self, s):
        d = {k: float(v) for k, v in DEFAULT_POSE.items() if k not in ('uaL', 'uaR', 'faL', 'faR', 'wrL', 'wrR',
                                                                     'footL', 'footR', 'liftL', 'liftR', 'x')}
        d.update(BASE)
        for k, v in POSES.get(s['pose'], {}).items():
            if not k.startswith('_') and isinstance(v, (int, float)):
                d[k] = float(v)
        for k, v in EXPR.get(s['expr'], {}).items():
            if not k.startswith('_'):
                d[k] = float(v)
        d['turn'] = float(s['turn'])
        if s.get('look'):
            d['lookX'], d['lookY'] = float(s['look'][0]), float(s['look'][1])
        else:
            d['lookX'] = 0.35 if s['turn'] >= 0 else -0.35
        for k, v in (s.get('p') or {}).items():
            d[k] = float(v)
        return d

    def _blinks(self):
        r = np.random.RandomState(self.seed % 100000)
        t, out = r.uniform(0.6, 1.8), []
        while t < 400:
            out.append(t)
            t += r.uniform(2.2, 3.6)
        for i in range(1, len(self.targets)):
            if abs(self.targets[i][1]['turn'] - self.targets[i - 1][1]['turn']) > 0.3:
                out.append(self.targets[i][0] + 0.05)
        return sorted(out)

    def state_at(self, t):
        cur = self.states[0][1]
        for ts, s in self.states:
            if t >= ts + 0.1:
                cur = s
        return cur

    def cont_at(self, t):
        out = dict(self.targets[0][1])
        for i in range(1, len(self.targets)):
            ti, tg = self.targets[i]
            if t <= ti:
                break
            prev = self.targets[i - 1][1]
            for k, v in tg.items():
                dv = v - prev.get(k, v)
                if dv:
                    f, z = group_of(k)
                    out[k] += dv * step(t - ti, f, z)
        return out

    # -- motion --------------------------------------------------------------------------------------------
    def motion_at(self, t):
        """-> x, y, distance travelled (plane px), walk weight 0..1, direction (+1/-1), running."""
        x, y = float(self.c['x']), float(self.c['y'])
        dist, w, mdir, run = 0.0, 0.0, 0, False
        for (t0, dur, x0, y0, x1, y1, rn) in self.moves:
            L = math.hypot(x1 - x0, y1 - y0)
            if t < t0:
                break
            u = (t - t0) / dur
            if u >= 1:
                x, y = x1, y1
                dist += L
                continue
            e = _ease(u)
            x, y = x0 + (x1 - x0) * e, y0 + (y1 - y0) * e
            dist += L * e
            if L > 20:
                w = _sstep(0.0, 0.1, u) * (1 - _sstep(0.9, 1.0, u))
                mdir = 1 if x1 >= x0 else -1
                run = rn or (L / dur > 520)
        return x, y, dist, w, mdir, run

    # -- full pose -----------------------------------------------------------------------------------------
    def pose_at(self, t):
        s = self.state_at(t)
        P = self.cont_at(t)
        x, y, dist, w, mdir, run = self.motion_at(t)
        scale = self.c.get('scale', 1.0)
        turn = P['turn']
        body_turn = 0.0
        if w > 0:
            wt = 0.42 * mdir
            turn = turn + (wt - turn) * min(1.0, w * 1.6)
            body_turn = 0.85 * turn * w
        sgn = 1.0 if turn >= 0 else -1.0
        near, far = ('L', 'R') if sgn > 0 else ('R', 'L')
        pose = POSES.get(s['pose'], {})
        hand_n = pose.get('n_hand', 'relax'); hand_f = pose.get('f_hand', 'relax')
        n_ua, n_fa, f_ua, f_fa = P['n_ua'], P['n_fa'], P['f_ua'], P['f_fa']
        if pose.get('_wave'):
            n_fa += 22 * math.sin(t * 9.0)
        stance = P['stance']
        footN, footF, liftN, liftF, shN, shF = -stance, stance, 0.0, 0.0, 0.0, 0.0
        crouch, lean, tilt = P['crouch'], P['lean'], P['tilt']
        if w > 0:
            stride = 74.0 if run else 50.0
            units = dist / (KBASE * scale)
            ph = units / (4 * stride) * 2 * math.pi + 0.6

            def leg(th):
                si, co = math.sin(th), math.cos(th)
                lift = (co ** 0.75) * (52.0 if run else 32.0) if co > 0 else 0.0
                sa = (-16.0 * (1.0 - si) * 0.5 + 14.0 * max(0.0, si)) if co > 0 else (0.0 if si > -0.65 else -14.0 * ((-si - 0.65) / 0.35))
                return si * stride, lift, -sa
            wfN, wlN, wsN = leg(ph)
            wfF, wlF, wsF = leg(ph + math.pi)
            sN, sF = math.sin(ph), math.sin(ph + math.pi)
            swing = 44.0 if run else 26.0
            footN += (wfN - footN) * w; footF += (wfF - footF) * w
            liftN, liftF, shN, shF = wlN * w, wlF * w, wsN * w, wsF * w
            busy_n = s['pose'] not in ('stand', 'walk', 'run') or bool(s.get('hold'))
            if not busy_n:
                n_ua += (sF * swing + 8 - n_ua) * w; n_fa += (36 + max(0.0, sF) * 16 - n_fa) * w
            f_ua += (sN * swing + 8 - f_ua) * w; f_fa += (36 + max(0.0, sN) * 16 - f_fa) * w
            crouch += (math.sin(ph) ** 2) * (9.0 if run else 5.0) * w
            lean += (14.0 if run else 7.0) * w + math.sin(ph * 2) * 1.2 * w
            tilt += math.sin(ph * 2) * 1.8 * w
        p = dict(P)
        p.update(turn=turn, body_turn=body_turn, crouch=crouch, lean=lean, tilt=tilt, x=0.0,
                 **{'ua' + near: n_ua * sgn, 'fa' + near: n_fa * sgn, 'wr' + near: P['n_wr'] * sgn,
                    'ua' + far: f_ua * sgn, 'fa' + far: f_fa * sgn, 'wr' + far: P['f_wr'] * sgn,
                    'foot' + near: footN * sgn, 'foot' + far: footF * sgn, 'lift' + near: liftN, 'lift' + far: liftF,
                    'shoe_ang' + near: shN, 'shoe_ang' + far: shF,
                    'hand' + near: hand_n if hand_n in HANDS else 'relax', 'hand' + far: hand_f if hand_f in HANDS else 'relax'})
        expr = EXPR.get(s['expr'], {})
        p['eyes'] = expr.get('_eyes')
        p['mouthShape'] = None; p['prop'] = None; p['tears'] = False; p['xray_arm'] = None; p['chest_glow'] = 0.0
        # blink, breath, sway, head velocity
        b = 1.0
        for bt in self.blinks:
            d = int(round((t - bt) * self.fps))
            if 0 <= d < 5:
                b = [0.40, 0.04, 0.04, 0.50, 0.90][d]
        p['blink'] = b
        ph0 = self.seed * 0.37
        p['breath'] = math.sin(2 * math.pi * t / 3.2 + ph0)
        p['sway'] = (math.sin(2 * math.pi * t / 4.8 + ph0) * 0.55 + math.sin(2 * math.pi * t / 2.6 + 1.1 + ph0) * 0.25) * (1 - w)
        P2 = self.cont_at(t - 1.0 / self.fps)
        p['head_vel'] = (P['tilt'] - P2['tilt']) + (P['lean'] - P2['lean']) * 0.8
        p['time_s'] = t
        p['frame'] = int(t * self.fps)
        # talk: mouth follows the voice envelope
        if s.get('talk') and self.env:
            f = int(t * self.fps)
            e = self.env[f] if 0 <= f < len(self.env) else 0.0
            p['mOpen'] = max(p['mOpen'], 0.08 + 0.5 * e) if e > 0.08 else p['mOpen']
            p['mWide'] = p['mWide'] * (1.0 - 0.15 * e)
        p['_near'], p['_far'], p['_sgn'] = near, far, sgn
        return p, s, (x, y, scale, P['rot'])

    # -- geometry ------------------------------------------------------------------------------------------
    def local_matrix(self, x, y, scale, rot):
        m = skia.Matrix()
        m.setTranslate(x, y)
        k = KBASE * scale
        m.preScale(k, k)
        if abs(rot) > 0.01:
            m.preTranslate(0, -260)
            m.preRotate(rot * (1 if self.c.get('dir', 1) > 0 else -1))
            m.preTranslate(0, 260)
        return m

    def anchor(self, t, part):
        p, s, (x, y, scale, rot) = self.pose_at(t)
        ch, _ = make_char(self.type, 'day', self._ovr(s))
        sk = ch.skeleton(p)
        side = p['_near'] if part.endswith('N') else p['_far']
        if part.startswith('elbow') or part.startswith('hand'):
            sh, el, wr, ha, sg = ch.arm_pts(sk, p, side)
            pt = el if part.startswith('elbow') else wr
        elif part == 'head':
            pt = sk['head_c']
        elif part == 'heart':
            pt = sk['spine'](-8 * p['_sgn'], 0.7)
        else:
            pt = sk['spine'](0, 0.6)
        q = self.local_matrix(x, y, scale, rot).mapXY(float(pt[0]), float(pt[1]))
        return q.x(), q.y()

    def _ovr(self, s):
        o = list((s.get('ovr') or {}).items())
        if s.get('sleeve'):
            o = [kv for kv in o if kv[0] != 'sleeve'] + [('sleeve', s['sleeve'])]
        return tuple(sorted(o))

    # -- drawing -------------------------------------------------------------------------------------------
    def draw(self, cv, t, mood, outline=OUTLINE):
        from .light import cast_shadow
        p, s, (x, y, scale, rot) = self.pose_at(t)
        if abs(rot) < 30 and self.c.get('shadow', True):
            cast_shadow(cv, x, y + 4 * scale, 150 * scale, 34 * scale, MOODS[mood], a=0.5)
        ch, chest_fn = make_char(self.type, mood, self._ovr(s))
        M = cv.getTotalMatrix()
        full = skia.Matrix()
        full.setConcat(M, self.local_matrix(x, y, scale, rot))
        dev = full.mapRect(skia.Rect.MakeLTRB(-340, -860, 340, 100))
        x0, y0 = max(0, int(math.floor(dev.left())) - 4), max(0, int(math.floor(dev.top())) - 4)
        x1, y1 = min(W_SCR, int(math.ceil(dev.right())) + 4), min(H_SCR, int(math.ceil(dev.bottom())) + 4)
        if x1 - x0 < 2 or y1 - y0 < 2:
            return
        w, h = x1 - x0, y1 - y0
        surf = cairo.ImageSurface(cairo.FORMAT_ARGB32, w, h)
        ctx = cairo.Context(surf)
        ctx.set_matrix(cairo.Matrix(full.getScaleX(), full.getSkewY(), full.getSkewX(), full.getScaleY(),
                                    full.getTranslateX() - x0, full.getTranslateY() - y0))
        ch.draw(ctx, p, chest_fn=chest_fn, ground_shadow=False)
        sk = ch.skeleton(p)
        if s.get('attach') == 'catheter':
            overlay_catheter(ctx, ch, sk, p, p['_far'], ch.pal, t)
        if s.get('pose') == 'lie' and self.c.get('straps'):
            overlay_straps(ctx, ch, sk, p, ch.pal)
        if s.get('hold'):
            prop_draw(ctx, ch, sk, p, s['hold'], ch.pal, t)
        surf.flush()
        buf = surf.get_data()
        arr = np.ndarray((h, surf.get_stride() // 4, 4), np.uint8, buf)[:, :w]
        if outline > 0:
            k = math.sqrt(abs(M.getScaleX() * M.getScaleY() - M.getSkewX() * M.getSkewY())) * scale
            r = max(1, min(8, int(round(outline * k))))
            a = arr[..., 3]
            d = np.pad(a, r, mode='constant')
            mx = d[:, r:r + w].copy()
            for dx in range(-r, r + 1):
                if dx != 0:
                    np.maximum(mx, d[:, r + dx:r + dx + w], out=mx)
            my = mx[r:r + h, :].copy()
            for dy in range(-r, r + 1):
                if dy != 0:
                    np.maximum(my, mx[r + dy:r + dy + h, :], out=my)
            ba = (my.astype(np.uint16) * (255 - a).astype(np.uint16)) >> 8
            out = arr.copy()
            out[..., 0] = np.clip(out[..., 0].astype(np.uint16) + ((0x26 * ba) >> 8), 0, 255)
            out[..., 1] = np.clip(out[..., 1].astype(np.uint16) + ((0x17 * ba) >> 8), 0, 255)
            out[..., 2] = np.clip(out[..., 2].astype(np.uint16) + ((0x24 * ba) >> 8), 0, 255)
            out[..., 3] = np.clip(a.astype(np.uint16) + ba, 0, 255)
            arr = out
        img = skia.Image.fromarray(np.ascontiguousarray(arr), colorType=skia.kBGRA_8888_ColorType,
                                   alphaType=skia.kPremul_AlphaType)
        cv.save()
        cv.resetMatrix()
        cv.drawImage(img, x0, y0)
        cv.restore()


# ============================================================================ turnaround / pose sheet (QA)
def sheet(types, out_png, poses=('stand', 'point', 'think', 'shrug', 'hold', 'inject', 'arms_crossed'),
          turns=(-0.5, -0.25, 0.0, 0.25, 0.5), mood='day'):
    """Character Blueprint QA: every type at LEFT..FRONT..RIGHT plus the pose set, before any video render."""
    cw, chh = 300, 470
    cols = max(len(turns), len(poses))
    rows = len(types) * 2
    S = cairo.ImageSurface(cairo.FORMAT_ARGB32, cw * cols, chh * rows)
    ctx = cairo.Context(S)
    ctx.set_source_rgb(0.93, 0.9, 0.84); ctx.paint()
    words = [dict(s=0.0, e=0.1, w='x')]
    for ti, ty in enumerate(types):
        for row, items in enumerate((turns, poses)):
            for i, it in enumerate(items):
                cast = dict(id=ty, type=ty, x=0, y=0, turn=it if row == 0 else 0.45, pose='stand' if row == 0 else it,
                            expr='neutral' if row == 0 else ('focused' if it in ('inject', 'think') else 'smile'))
                a = KurzActor(cast, [], words)
                p, s, _ = a.pose_at(2.0)
                ch, chest_fn = make_char(ty, mood, ())
                ctx.save()
                ctx.translate(i * cw + cw / 2, (ti * 2 + row) * chh + chh - 30)
                ctx.scale(0.68, 0.68)
                ellipse(ctx, 0, 4, 120, 16); ctx.set_source_rgba(0.1, 0.05, 0.2, 0.25); ctx.fill()
                ch.draw(ctx, p, chest_fn=chest_fn, ground_shadow=False)
                sk = ch.skeleton(p)
                if row == 1 and it in ('inject', 'hold'):
                    prop_draw(ctx, ch, sk, p, 'syringe' if it == 'inject' else 'clipboard', ch.pal, 0)
                ctx.restore()
                ctx.set_source_rgb(0.2, 0.15, 0.25); ctx.select_font_face('Segoe UI', 0, 1); ctx.set_font_size(18)
                ctx.move_to(i * cw + 10, (ti * 2 + row) * chh + 24)
                ctx.show_text('%s  %s' % (ty, ('turn %+.2f' % it) if row == 0 else it))
    S.write_to_png(out_png)
    return out_png
