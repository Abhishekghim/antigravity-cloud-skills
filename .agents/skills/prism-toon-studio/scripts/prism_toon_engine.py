"""
Prism-Toon-Studio — Sandbox-Ready Unified 2D/Parallax Animated Shorts Engine
===========================================================================
Zero GPU, zero browser, zero `skia-python`, zero internet downloads required.
Runs anywhere Python 3 has ONLY `pycairo` (`cairo`), `Pillow` (`PIL`), `numpy`, and `ffmpeg`
(including the `gemini.google.com` cloud Python sandbox AND local PCs).

Combines:
  * KurzChar v6.2 + KurzActor (analytic 2nd-order spring channels, distance-locked walk cycles,
    open V-neck collars, face-locked accessories inside draw_head, 20 archetypes, 15 held props)
  * Toon2D 3-plane pinhole parallax sets + 7 story-act lighting moods + bloom + plum vignette +
    offline syllable/pause aligner + word-indexed beat director + face-safety solver +
    Poppins-ExtraBold 1-2 word captions + -14 LUFS ffmpeg loudness mix
  * Prism-Vector in-world magnifying callouts (10 lenses anchored to joints) + tilted ribbons
  * Cartoon-3D fast separable NumPy `#241726` plum card silhouette ink + radial comic impact FX
"""
import difflib
import functools
import json
import math
import os
import re
import shutil
import subprocess
import sys
import tempfile

import cairo
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)

import kurzlab as kl
from kurzlab import (
    CHANNEL_GROUPS, DEFAULT_POSE, PARAM_GROUP, KurzChar, capsule, dirv, ellipse,
    hx, rot, shaded_fill, smooth_closed, v2, warm_shade,
)

W, H = 1080, 1920
CX, CY = W / 2.0, H / 2.0
MX, MY = 320, 420
OUTLINE = 2.4
KBASE = 0.85

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
FONT_PATH = os.path.join(ROOT, "toon2d", "fonts", "Poppins-ExtraBold.ttf")


def ffmpeg_exe():
    for cand in (
        os.environ.get("TOON2D_FFMPEG"),
        shutil.which("ffmpeg"),
        getattr(kl, "FFMPEG", None),
    ):
        if cand and os.path.exists(cand):
            return cand
    try:
        import imageio_ffmpeg
        return imageio_ffmpeg.get_ffmpeg_exe()
    except Exception:
        return "ffmpeg"


# ============================================================================ COLOR / MOOD LIGHTING
PLUM = (0x2F, 0x23, 0x2E)
INK = (0x1B, 0x12, 0x20)

MOODS = {
    "day": dict(amb=(1.02, 1.0, 0.97), camb=(1.0, 0.99, 0.97), shadow=(0x5A, 0x3A, 0x6E), warm=(0.06, 0.04, -0.02),
                sat=1.12, lift=0.9, con=1.22, shw=0.6, key=(255, 236, 200), fog=(196, 214, 236), shadow_cast=(0x5A, 0x4A, 0x8A)),
    "interior": dict(amb=(0.98, 0.92, 0.84), camb=(1.02, 0.98, 0.92), shadow=(0x5E, 0x36, 0x58), warm=(0.07, 0.04, -0.03),
                     sat=1.06, lift=0.9, con=1.20, shw=0.6, key=(255, 228, 180), fog=(236, 222, 200), shadow_cast=(0x5E, 0x40, 0x6A)),
    "night": dict(amb=(0.36, 0.42, 0.96), camb=(0.76, 0.79, 1.0), shadow=(0x27, 0x23, 0x55), warm=(0.0, 0.0, 0.0),
                  sat=1.15, lift=1.0, con=1.15, shw=0.6, key=(255, 190, 110), fog=(70, 84, 170), shadow_cast=(0x1C, 0x18, 0x48)),
    "dream": dict(amb=(1.06, 0.74, 1.04), camb=(1.02, 0.84, 1.0), shadow=(0x5A, 0x22, 0x6E), warm=(0.08, 0.0, 0.05),
                  sat=1.30, lift=1.0, con=1.15, shw=0.6, key=(255, 200, 240), fog=(230, 150, 210), shadow_cast=(0x5A, 0x22, 0x7E)),
    "golden": dict(amb=(1.04, 0.84, 0.60), camb=(1.06, 0.92, 0.72), shadow=(0x4A, 0x2E, 0x5A), warm=(0.10, 0.06, -0.04),
                   sat=1.00, lift=0.95, con=1.20, shw=0.7, key=(255, 214, 120), fog=(240, 190, 120), shadow_cast=(0x6A, 0x30, 0x40)),
    "sunset": dict(amb=(1.0, 0.74, 0.80), camb=(0.90, 0.74, 0.80), shadow=(0x42, 0x22, 0x66), warm=(0.10, 0.04, -0.02),
                   sat=1.00, lift=1.0, con=1.20, shw=0.8, key=(255, 190, 120), fog=(236, 160, 150), shadow_cast=(0x4A, 0x28, 0x70)),
    "dawn": dict(amb=(1.02, 0.86, 0.96), camb=(1.02, 0.92, 0.98), shadow=(0x52, 0x34, 0x72), warm=(0.06, 0.03, 0.02),
                 sat=1.10, lift=1.0, con=1.15, shw=0.6, key=(255, 214, 200), fog=(236, 200, 220), shadow_cast=(0x5A, 0x3E, 0x86)),
}


def _rgb(c):
    if isinstance(c, str):
        c = c.lstrip("#")
        return (int(c[0:2], 16), int(c[2:4], 16), int(c[4:6], 16))
    if max(c[:3]) <= 1.0 and isinstance(c[0], float):
        return tuple(int(round(v * 255)) for v in c[:3])
    return tuple(int(v) for v in c[:3])


def _grade_arr(x, m, amb):
    lum = x[..., 0] * 0.3 + x[..., 1] * 0.59 + x[..., 2] * 0.11
    y = x * np.array(amb, np.float32)
    l2 = (y[..., 0] * 0.3 + y[..., 1] * 0.59 + y[..., 2] * 0.11)[..., None]
    y = l2 + (y - l2) * m["sat"]
    con = m.get("con", 1.15)
    l3 = (y[..., 0] * 0.3 + y[..., 1] * 0.59 + y[..., 2] * 0.11)[..., None]
    y = y + (np.clip(0.5 + (l3 - 0.5) * con, 0, 1.2) - l3)
    sh = np.array(m["shadow"], np.float32) / 255.0
    w = np.clip((0.45 - lum) / 0.45, 0, 1)[..., None] ** 1.2 * m.get("shw", 0.6)
    y = y + (sh * np.clip(lum[..., None] * 1.6 + 0.35, 0, 1) - y) * w
    hw = np.clip((lum - 0.62) / 0.38, 0, 1)[..., None]
    y = y + np.array(m["warm"], np.float32) * hw
    plum = np.array(PLUM, np.float32) / 255.0 * m["lift"] * 0.55
    y = plum + np.clip(y, 0, 1) * (1 - plum)
    return np.clip(y, 0, 1)


def grade_color(c, mood_name, char=True):
    m = MOODS[mood_name]
    x = np.array(_rgb(c), np.float32)[None, :] / 255.0
    y = _grade_arr(x, m, m["camb"] if char else m["amb"])[0]
    return tuple(int(v * 255 + 0.5) for v in y)


def grade_surface(surf, mood_name, blur_r=0.0):
    m = MOODS[mood_name]
    surf.flush()
    h, w = surf.get_height(), surf.get_width()
    arr = np.ndarray((h, surf.get_stride() // 4, 4), np.uint8, surf.get_data())[:, :w].copy()
    rgb_pm = arr[..., 2::-1].astype(np.float32) / 255.0  # BGR -> RGB
    a = arr[..., 3:4].astype(np.float32) / 255.0
    unp = np.where(a > 1e-3, rgb_pm / np.maximum(a, 1e-3), 0.0)
    graded = _grade_arr(np.clip(unp, 0, 1), m, m["amb"]) * a
    out = np.empty_like(arr)
    out[..., 2], out[..., 1], out[..., 0] = (graded[..., 0] * 255).clip(0, 255), (graded[..., 1] * 255).clip(0, 255), (graded[..., 2] * 255).clip(0, 255)
    out[..., 3] = arr[..., 3]
    if blur_r > 0.2:
        pil = Image.fromarray(out[..., [2, 1, 0, 3]], "RGBA").filter(ImageFilter.GaussianBlur(blur_r))
        rgba = np.asarray(pil)
        out = np.ascontiguousarray(rgba[..., [2, 1, 0, 3]])
    return cairo.ImageSurface.create_for_data(np.ascontiguousarray(out), cairo.FORMAT_ARGB32, w, h)


# ============================================================================ AUDIO & OFFLINE ALIGNER
SENT_END = re.compile(r'[.!?]["”’)]*$|\.\.\.$|…$')
CLAUSE_END = re.compile(r'[,;:—–-]["”’)]*$')


def _norm(w):
    return re.sub(r"[^a-z0-9']", "", w.lower().replace("’", "'"))


def load_16k(path):
    raw = subprocess.run([ffmpeg_exe(), "-v", "error", "-i", path, "-ac", "1", "-ar", "16000", "-f", "f32le", "-"],
                         stdout=subprocess.PIPE, check=True).stdout
    return np.frombuffer(raw, np.float32).copy()


def _syllables(word):
    w = _norm(word)
    if not w:
        return 0.5
    if w.isdigit():
        return 1.6 * len(w)
    w = w.replace("'", "")
    n = max(1, len(re.findall(r"[aeiouy]+", w)))
    return n + 0.08 * len(re.sub(r"[aeiouy]", "", w))


def _speech_runs(x, sr=16000, hop=0.01):
    n = int(sr * hop)
    m = len(x) // n
    if m == 0:
        return [], []
    fr = x[:m * n].reshape(m, n)
    db = 10 * np.log10(np.mean(fr * fr, axis=1) + 1e-10)
    db = np.convolve(db, np.ones(5) / 5.0, mode="same")
    lo, hi = np.percentile(db, 8), np.percentile(db, 95)
    on = max(hi - 24.0, lo + 0.5 * (hi - lo))
    off = max(hi - 30.0, lo + 0.4 * (hi - lo))
    sp = np.zeros(m, bool)
    st = False
    for i in range(m):
        st = db[i] > (off if st else on)
        sp[i] = st
    runs, i = [], 0
    while i < m:
        if sp[i]:
            j = i
            while j < m and sp[j]:
                j += 1
            runs.append([i * hop, j * hop])
            i = j
        else:
            i += 1
    merged = []
    for r in runs:
        if merged and r[0] - merged[-1][1] < 0.09:
            merged[-1][1] = r[1]
        else:
            merged.append(r)
    runs = [r for r in merged if r[1] - r[0] >= 0.05]
    gaps = [(runs[k][1], runs[k + 1][0]) for k in range(len(runs) - 1)]
    return [tuple(r) for r in runs], gaps


def analyze_and_align_audio(audio_path, script_text, fps=30):
    """Pure ffmpeg+numpy audio RMS envelope + offline syllable/pause aligner (zero whisper download)."""
    x = load_16k(audio_path)
    duration_s = len(x) / 16000.0
    hop = max(1, 16000 // fps)
    k = len(x) // hop
    if k > 0:
        rms = np.sqrt((x[:k * hop].reshape(k, hop) ** 2).mean(axis=1) + 1e-9)
        db = 20 * np.log10(rms / (np.abs(x).max() + 1e-9) + 1e-9)
        env = tuple(float(v) for v in np.clip((db + 38.0) / 30.0, 0.0, 1.0))
    else:
        env = ()

    script = []
    sent = 0
    for line in script_text.replace("\r", "").split("\n"):
        for tok in line.split():
            script.append(dict(w=tok, sent=sent))
            if SENT_END.search(tok):
                sent += 1

    runs, gaps = _speech_runs(x)
    if not runs:
        runs, gaps = [(0.0, duration_s)], []
    acc, cum = 0.0, []
    for r in runs:
        cum.append(acc)
        acc += r[1] - r[0]
    T = acc

    def to_real(p):
        p = min(max(p, 0.0), T)
        for r, c in zip(runs, cum):
            if p <= c + (r[1] - r[0]) + 1e-9:
                return r[0] + (p - c)
        return runs[-1][1]

    n = len(script)
    syl = [_syllables(w["w"]) + (1.5 if (i == n - 1 or script[i + 1]["sent"] != w["sent"] or CLAUSE_END.search(w["w"])) else 0.0)
           for i, w in enumerate(script)]
    S = sum(syl) or 1.0
    pos = [0.0]
    for s in syl:
        pos.append(pos[-1] + T * s / S)

    bounds = [(i, "sent" if script[i + 1]["sent"] != script[i]["sent"] else "clause")
              for i in range(n - 1) if script[i + 1]["sent"] != script[i]["sent"] or CLAUSE_END.search(script[i]["w"])]
    gap_pos = [cum[g + 1] for g in range(len(gaps))]
    gap_len = [g[1] - g[0] for g in gaps]
    snapped = {}
    sents = [b for b in bounds if b[1] == "sent"]
    if sents and gaps:
        G = len(gaps)
        states = {-1: (0.0, ())}
        for bi in range(len(sents)):
            nxt = {}
            for last, (cst, asg) in states.items():
                cand = [(cst + 1.2, last, asg + (None,))]
                for g in range(last + 1, G):
                    unused = sum(min(gap_len[m], 0.5) for m in range(last + 1, g)) * 0.5
                    c = abs(gap_pos[g] - pos[sents[bi][0] + 1]) - 0.8 * min(gap_len[g], 0.7)
                    cand.append((cst + c + unused, g, asg + (g,)))
                for cc, key, a in cand:
                    if key not in nxt or cc < nxt[key][0]:
                        nxt[key] = (cc, a)
            states = nxt
        best = min(states.values(), key=lambda v: v[0])
        for (i, _), g in zip(sents, best[1]):
            if g is not None:
                snapped[i] = g
    anchors = [(0, 0.0)] + sorted((i + 1, gap_pos[g]) for i, g in snapped.items()) + [(n, T)]
    wpos = [0.0] * (n + 1)
    for (i0, p0), (i1, p1) in zip(anchors, anchors[1:]):
        tot = sum(syl[i0:i1]) or 1.0
        a = p0
        for m in range(i0, i1):
            wpos[m] = a
            a += (p1 - p0) * syl[m] / tot
        wpos[i1] = p1
    words = []
    snap_nxt = {i + 1 for i in snapped}
    for k_, sw in enumerate(script):
        s = to_real(wpos[k_] + (1e-6 if k_ in snap_nxt else 0.0))
        e = to_real(wpos[k_ + 1] - 1e-6)
        if words:
            s = max(s, words[-1]["s"] + 0.04)
        e = max(e, s + 0.05)
        words.append(dict(w=sw["w"], s=round(s, 3), e=round(e, 3), sent=sw["sent"]))
    return words, env, duration_s


# ============================================================================ KURZ ACTOR + 20 ARCHETYPES + 15 PROPS
def _sstep(e0, e1, x):
    u = max(0.0, min(1.0, (x - e0) / max(1e-6, e1 - e0)))
    return u * u * (3 - 2 * u)


def _ease(u):
    u = max(0.0, min(1.0, u))
    return 4 * u ** 3 if u < 0.5 else 1 - (-2 * u + 2) ** 3 / 2


def _ease_out_back(t, s=1.45):
    t = max(0.0, min(1.0, t)) - 1.0
    return 1.0 + t * t * ((s + 1.0) * t + s)


@functools.lru_cache(maxsize=64)
def _spring_consts(f, z):
    w = 2 * math.pi * f
    if z < 1:
        wd = w * math.sqrt(1 - z * z)
        return w, wd, z / math.sqrt(1 - z * z)
    return w, 0.0, 0.0


def _step(tau, f, z):
    if tau <= 0:
        return 0.0
    w, wd, k = _spring_consts(f, z)
    if wd == 0.0:
        return 1 - math.exp(-w * tau) * (1 + w * tau)
    return 1 - math.exp(-z * w * tau) * (math.cos(wd * tau) + k * math.sin(wd * tau))


GROUP_EXTRA = {"n_ua": "uarm", "f_ua": "uarm", "n_fa": "farm", "f_fa": "farm", "n_wr": "wrist", "f_wr": "wrist",
               "rot": "body", "stance": "legs"}

BASE = dict(n_ua=-8.0, n_fa=12.0, n_wr=0.0, f_ua=10.0, f_fa=14.0, f_wr=0.0, stance=26.0,
            lean=0.0, bend=0.0, crouch=0.0, kneeBend=0.0, tilt=0.0, neck=0.0, rot=0.0, jump=0.0)
POSES = {
    "stand": dict(),
    "point": dict(n_ua=82, n_fa=6, n_hand="open", lean=-2, tilt=-2),
    "think": dict(n_ua=24, n_fa=146, n_hand="fist", tilt=6, f_ua=14, f_fa=70, f_hand="fist"),
    "shrug": dict(n_ua=-28, n_fa=-78, n_hand="open", f_ua=28, f_fa=78, f_hand="open", tilt=7, neck=-3),
    "wave": dict(n_ua=150, n_fa=24, n_hand="open", _wave=True),
    "cheer": dict(n_ua=-155, n_fa=-12, n_hand="fist", f_ua=160, f_fa=10, f_hand="fist", jump=6),
    "hold": dict(n_ua=26, n_fa=78, n_hand="grip"),
    "present": dict(n_ua=58, n_fa=34, n_hand="open", tilt=-3),
    "reach": dict(n_ua=58, n_fa=22, n_hand="open", f_ua=52, f_fa=26, f_hand="open", lean=12, bend=10, kneeBend=8),
    "arm_out": dict(f_ua=78, f_fa=8, f_hand="open", n_ua=-6, n_fa=14),
    "inject": dict(f_ua=72, f_fa=10, f_hand="open", n_ua=44, n_fa=62, n_hand="grip", tilt=10, neck=6, lean=4),
    "feed": dict(f_ua=72, f_fa=10, f_hand="open", n_ua=50, n_fa=44, n_hand="grip", tilt=12, neck=6, lean=6),
    "arms_crossed": dict(n_ua=14, n_fa=112, n_hand="fist", f_ua=-6, f_fa=104, f_hand="fist", tilt=-3),
    "fists": dict(n_ua=-18, n_fa=40, n_hand="fist", f_ua=18, f_fa=40, f_hand="fist", lean=6, crouch=6),
    "hands_up": dict(n_ua=-130, n_fa=-30, n_hand="open", f_ua=130, f_fa=30, f_hand="open"),
    "lie": dict(rot=-90.0, n_ua=-2, n_fa=0, f_ua=2, f_fa=0, stance=12),
    "walk": dict(),
    "run": dict(),
}
EXPR = {
    "neutral": dict(),
    "happy": dict(mSmile=0.8, browL=0.3, browR=0.3, cheek=0.3),
    "smile": dict(mSmile=0.55),
    "earnest": dict(mSmile=0.25, browL=0.2, browR=0.2),
    "smug": dict(mSmile=0.45, lid=0.68, browL=0.35, browR=-0.1),
    "determined": dict(mSmile=-0.05, browTilt=-0.7, lid=0.82),
    "angry": dict(mSmile=-0.6, browTilt=-1.3, browL=-0.3, browR=-0.3, lid=0.9),
    "furious": dict(mSmile=-0.7, browTilt=-1.6, browL=-0.4, browR=-0.4, mOpen=0.32, mWide=1.25),
    "shocked": dict(mOpen=0.6, mSmile=0.0, browL=1.3, browR=1.3, _eyes="sclera"),
    "scared": dict(mOpen=0.22, mWide=0.7, browTilt=1.0, browL=0.6, browR=0.6, _eyes="sclera"),
    "sad": dict(mSmile=-0.55, browTilt=1.1, lookY=0.4, lid=0.85),
    "worried": dict(mSmile=-0.25, browTilt=0.9),
    "deadpan": dict(lid=0.52, mSmile=0.0),
    "laughing": dict(mOpen=0.5, mSmile=0.95, lid=0.32, browL=0.4, browR=0.4),
    "pain": dict(lid=0.25, browTilt=1.1, mSmile=-0.65, mWide=1.25, mOpen=0.12),
    "stern": dict(browTilt=-0.8, mSmile=-0.35, lid=0.8),
    "skeptical": dict(browL=0.8, browR=-0.35, mSmile=-0.15, lid=0.85),
    "proud": dict(mSmile=0.65, lid=0.78, tilt=-5),
    "focused": dict(lid=0.72, browTilt=-0.4, mSmile=0.0, lookY=0.5),
}
HANDS = ("relax", "open", "fist", "grip")


def _turn(p):
    return p["turn"] + p["body_turn"] * 0.5


def chest_coat_skirt(col, length=0.86, split=True):
    def f(ctx, ch, sk, p, pal):
        s, sp, hw = ch.s, sk["spine"], sk["hw"]
        _, kL, _ = ch.leg_pts(sk, p, "L")
        _, kR, _ = ch.leg_pts(sk, p, "R")
        hem = sk["pel"][1] + s["thigh"] * length
        left = min(kL[0], kR[0], sk["pel"][0] - hw * 0.58) - 24
        right = max(kL[0], kR[0], sk["pel"][0] + hw * 0.58) + 24
        a, b = sp(-hw * 0.56, 0.22), sp(hw * 0.56, 0.22)
        pts = [tuple(a), tuple(b), (right, hem - 4), ((left + right) / 2, hem + 6), (left, hem - 4)]
        c = pal[col]
        shaded_fill(ctx, lambda: smooth_closed(ctx, pts, 0.06), c, warm_shade(c, 0.14), light_off=(-8, -4))
        if split:
            ox = _turn(p) * 22.0
            t0 = sp(ox, 0.2)
            ctx.set_source_rgb(*warm_shade(c, 0.24)); ctx.set_line_width(3.0)
            ctx.move_to(t0[0], t0[1]); ctx.line_to(t0[0] + ox * 0.6, hem); ctx.stroke()
    return f


def chest_lapels(coat, shirt, tie=None, buttons=True):
    def f(ctx, ch, sk, p, pal):
        sp = sk["spine"]; ox = _turn(p) * 22.0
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


def chest_pen(col="#2563EB"):
    def f(ctx, ch, sk, p, pal):
        sp = sk["spine"]; ox = _turn(p) * 22.0
        a, b = sp(ox - 40, 0.82), sp(ox - 40, 0.68)
        capsule(ctx, a, b, 3.2); ctx.set_source_rgb(*pal[col]); ctx.fill()
    return f


def chest_stethoscope(col="#3A3F4B"):
    def f(ctx, ch, sk, p, pal):
        sp = sk["spine"]; ox = _turn(p) * 22.0
        ctx.set_source_rgb(*pal[col]); ctx.set_line_width(5.0); ctx.set_line_cap(cairo.LINE_CAP_ROUND)
        a, m, b = sp(ox - 30, 0.98), sp(ox - 34, 0.74), sp(ox - 18, 0.6)
        ctx.move_to(*a); ctx.curve_to(m[0], m[1], m[0], m[1], b[0], b[1]); ctx.stroke()
        a2, m2 = sp(ox + 30, 0.98), sp(ox + 26, 0.8)
        ctx.move_to(*a2); ctx.curve_to(m2[0], m2[1], b[0] + 10, b[1] - 10, b[0], b[1]); ctx.stroke()
        ctx.arc(b[0], b[1] + 6, 9, 0, 2 * math.pi); ctx.set_source_rgb(0.78, 0.8, 0.84); ctx.fill()
    return f


def chest_apron(col="#F8FAFC", cross="#DC2626", skirt_len=0.78):
    def f(ctx, ch, sk, p, pal):
        s, sp, hw = ch.s, sk["spine"], sk["hw"]
        ox = _turn(p) * 22.0
        c = pal[col]
        bib = [sp(ox - 30, 0.84), sp(ox + 30, 0.84), sp(ox + 36, 0.2), sp(ox - 36, 0.2)]
        smooth_closed(ctx, [tuple(q) for q in bib], 0.04); ctx.set_source_rgb(*c); ctx.fill()
        hem = sk["pel"][1] + s["thigh"] * skirt_len
        a, b = sp(ox - hw * 0.5, 0.22), sp(ox + hw * 0.5, 0.22)
        pts = [tuple(a), tuple(b), (b[0] + 14, hem), (a[0] - 14, hem)]
        shaded_fill(ctx, lambda: smooth_closed(ctx, pts, 0.05), c, warm_shade(c, 0.12))
        cc = sp(ox, 0.62)
        ctx.set_source_rgb(*pal[cross])
        ctx.rectangle(cc[0] - 4, cc[1] - 12, 8, 24); ctx.fill(); ctx.rectangle(cc[0] - 12, cc[1] - 4, 24, 8); ctx.fill()
    return f


def head_mustache(col, style="walrus"):
    def f(ctx, ch, sk, p, pal):
        W_, H_ = ch.s["headW"], ch.s["headH"]
        turn = max(-1.0, min(1.0, p["turn"]))
        mx = turn * W_ * 0.17 + turn * W_ * 0.05
        ctx.set_source_rgb(*pal[col])
        big = 1.25 if style == "walrus" else 0.85
        for sg in (-1, 1):
            k = 1.0 - 0.35 * max(0.0, sg * turn)
            ellipse(ctx, mx + sg * W_ * 0.105 * k, H_ * 0.205, W_ * 0.12 * k * big, H_ * 0.05 * big, sg * 0.28)
            ctx.fill()
    return f


def head_goatee(col):
    def f(ctx, ch, sk, p, pal):
        W_, H_ = ch.s["headW"], ch.s["headH"]
        mx = max(-1.0, min(1.0, p["turn"])) * W_ * 0.2
        ctx.set_source_rgb(*pal[col])
        ctx.move_to(mx - W_ * 0.17, H_ * 0.33)
        ctx.curve_to(mx - W_ * 0.16, H_ * 0.55, mx + W_ * 0.16, H_ * 0.55, mx + W_ * 0.17, H_ * 0.33)
        ctx.close_path(); ctx.fill()
    return f


def head_fringe(col):
    def f(ctx, ch, sk, p, pal):
        W_, H_ = ch.s["headW"], ch.s["headH"]
        turn = max(-1.0, min(1.0, p["turn"]))
        ctx.set_source_rgb(*pal[col])
        for side in (-1, 1):
            vis = 1.0 - max(0.0, side * turn) * 1.6
            if vis <= 0.1:
                continue
            ex = side * W_ * 0.44 - turn * W_ * 0.12
            ellipse(ctx, ex, -H_ * 0.08, W_ * 0.11 * min(1.0, vis + 0.2), H_ * 0.17, side * 0.2); ctx.fill()
    return f


def head_mirror():
    def f(ctx, ch, sk, p, pal):
        W_, H_ = ch.s["headW"], ch.s["headH"]
        turn = max(-1.0, min(1.0, p["turn"]))
        fx = turn * W_ * 0.2
        ctx.set_source_rgb(0.2, 0.2, 0.26); ctx.set_line_width(6)
        ctx.arc(0, H_ * 0.05, W_ * 0.53, math.pi * 1.12, math.pi * 1.88); ctx.stroke()
        ellipse(ctx, fx, -H_ * 0.33, W_ * 0.15 * (1 - 0.3 * abs(turn)), W_ * 0.15); ctx.set_source_rgb(0.25, 0.25, 0.3); ctx.fill()
        ellipse(ctx, fx, -H_ * 0.33, W_ * 0.12 * (1 - 0.3 * abs(turn)), W_ * 0.12); ctx.set_source_rgb(0.86, 0.9, 0.95); ctx.fill()
    return f


def head_nurse_cap(col="#F8FAFC", cross="#DC2626"):
    def f(ctx, ch, sk, p, pal):
        W_, H_ = ch.s["headW"], ch.s["headH"]
        fx = max(-1.0, min(1.0, p["turn"])) * W_ * 0.12
        c = pal[col]
        pts = [(fx - W_ * 0.42, -H_ * 0.36), (fx + W_ * 0.42, -H_ * 0.36), (fx + W_ * 0.34, -H_ * 0.66), (fx - W_ * 0.34, -H_ * 0.66)]
        shaded_fill(ctx, lambda: smooth_closed(ctx, pts, 0.08), c, warm_shade(c, 0.12))
        ctx.set_source_rgb(*pal[cross])
        ctx.rectangle(fx - 3.5, -H_ * 0.6, 7, 20); ctx.fill(); ctx.rectangle(fx - 10, -H_ * 0.6 + 6.5, 20, 7); ctx.fill()
    return f


def head_chef_toque(col="#F8FAFC"):
    def f(ctx, ch, sk, p, pal):
        W_, H_ = ch.s["headW"], ch.s["headH"]
        fx = max(-1.0, min(1.0, p["turn"])) * W_ * 0.12
        c = pal[col]
        pts = [(fx - W_ * 0.38, -H_ * 0.42), (fx + W_ * 0.38, -H_ * 0.42), (fx + W_ * 0.36, -H_ * 0.82), (fx - W_ * 0.36, -H_ * 0.82)]
        shaded_fill(ctx, lambda: smooth_closed(ctx, pts, 0.10), c, warm_shade(c, 0.12))
        for ox, oy, r in [(-W_ * 0.24, -H_ * 0.88, W_ * 0.24), (0, -H_ * 0.96, W_ * 0.28), (W_ * 0.24, -H_ * 0.88, W_ * 0.24)]:
            ctx.arc(fx + ox, oy, r, 0, 2 * math.pi); ctx.set_source_rgb(*c); ctx.fill()
    return f


def head_crown(col="#F59E0B", gem="#DC2626"):
    def f(ctx, ch, sk, p, pal):
        W_, H_ = ch.s["headW"], ch.s["headH"]
        fx = max(-1.0, min(1.0, p["turn"])) * W_ * 0.12
        pts = [(fx - W_ * 0.40, -H_ * 0.40), (fx + W_ * 0.40, -H_ * 0.40), (fx + W_ * 0.44, -H_ * 0.74),
               (fx + W_ * 0.20, -H_ * 0.54), (fx, -H_ * 0.80), (fx - W_ * 0.20, -H_ * 0.54), (fx - W_ * 0.44, -H_ * 0.74)]
        c = pal[col]
        shaded_fill(ctx, lambda: smooth_closed(ctx, pts, 0.04), c, warm_shade(c, 0.16))
        ctx.arc(fx, -H_ * 0.50, 7, 0, 2 * math.pi); ctx.set_source_rgb(*pal[gem]); ctx.fill()
    return f


def _sp(**kw):
    return kw


LIB = {
    "young_doctor": dict(spec=_sp(skin="#F2A27E", skin_sh="#D8805C", nose_col="#C4643E", hair="#2E2119", hair_sh="#1C130E",
                                  shirt="#F4F7FA", shirt_sh="#C9D3DF", pants="#3A4458", pants_sh="#272E3D", sleeve="long",
                                  hair_style="parted_neat", headW=94, headH=112, torso=160, shW=122, open_collar=True),
                         chest=[chest_coat_skirt("#F4F7FA"), chest_lapels("#F4F7FA", "#A9C3E0", "#8A2E3A"), chest_stethoscope(), chest_pen()], head=[]),
    "nurse": dict(spec=_sp(skin="#F6B394", skin_sh="#DE9070", nose_col="#CF7356", hair="#7A4A2A", hair_sh="#55311A",
                           shirt="#7FA7D6", shirt_sh="#5E86B8", sleeve_col="#F4F7FA", pants="#EEF0F3", pants_sh="#C9CED6",
                           sleeve="tee", hair_style="bun", headW=92, headH=104, torso=148, shW=112, waistW=88, hipW=100, thigh=116, shin=112),
                  chest=[chest_coat_skirt("#7FA7D6", length=0.92, split=False), chest_apron()], head=[head_nurse_cap()]),
    "chief": dict(spec=_sp(skin="#EBA88A", skin_sh="#D08566", nose_col="#C26A4A", hair="#E8E8EC", hair_sh="#C8C8D0", brow="#D8D8DE",
                           shirt="#3B4252", shirt_sh="#2A303C", pants="#2E3440", pants_sh="#20252E", sleeve="long",
                           hair_style="none", glasses="#2A2230", headW=104, headH=116, shW=134, waistW=128, hipW=114, blush=None, open_collar=True),
                  chest=[chest_coat_skirt("#3B4252", length=0.5), chest_lapels("#3B4252", "#F4F4F0", "#8A1F2C")],
                  head=[head_fringe("#E8E8EC"), head_mustache("#F2F2F4", "walrus"), head_mirror()]),
    "elder": dict(spec=_sp(skin="#E9A47F", skin_sh="#CC8160", hair="#B8BCC6", hair_sh="#8E939E", brow="#9A9EA8",
                           shirt="#6B4F3A", shirt_sh="#4E3828", pants="#4A3A2E", pants_sh="#33281F", sleeve="long",
                           hair_style="parted_neat", glasses="#3A2A20", headW=96, headH=118, hunch=0.08, blush=None, open_collar=True),
                  chest=[chest_coat_skirt("#6B4F3A", length=0.5), chest_lapels("#6B4F3A", "#EFE8D8", "#2F4A3A")],
                  head=[head_goatee("#D8DBE2"), head_mustache("#D8DBE2", "thin")]),
    "hero": dict(spec=_sp(skin="#F48454", skin_sh="#DC6437", hair="#3B1E10", hair_sh="#26130A", shirt="#2EC4B6", shirt_sh="#1F9E93",
                          pants="#2E1075", pants_sh="#1E0852", hair_style="hero_curl", headW=98, headH=110), chest=[], head=[]),
    "chef": dict(spec=_sp(skin="#F49D78", skin_sh="#D97E59", hair="#3F2E21", hair_sh="#271B12", shirt="#F8FAFC", shirt_sh="#CBD5E1",
                          pants="#1E293B", pants_sh="#0F172A", hair_style="parted_neat", headW=96, headH=110, open_collar=True),
                 chest=[chest_lapels("#F8FAFC", "#F8FAFC", "#EF4444")], head=[head_chef_toque(), head_mustache("#3F2E21", "thin")]),
    "cook": dict(spec=_sp(skin="#F49D78", skin_sh="#D97E59", hair="#3F2E21", hair_sh="#271B12", shirt="#F8FAFC", shirt_sh="#CBD5E1",
                          pants="#1E293B", pants_sh="#0F172A", hair_style="parted_neat", headW=96, headH=110, open_collar=True),
                 chest=[chest_lapels("#F8FAFC", "#F8FAFC", "#EF4444")], head=[head_chef_toque(), head_mustache("#3F2E21", "thin")]),
    "scientist": dict(spec=_sp(skin="#F2A27E", skin_sh="#D8805C", hair="#E8E8EC", hair_sh="#C8C8D0", brow="#D1D5DB",
                               shirt="#F4F7FA", shirt_sh="#C9D3DF", pants="#475569", pants_sh="#334155", sleeve="long",
                               hair_style="wild_scientist", glasses="#2A2230", headW=98, headH=112, open_collar=True),
                      chest=[chest_coat_skirt("#F4F7FA"), chest_lapels("#F4F7FA", "#93C5FD", "#2563EB"), chest_pen("#2563EB")], head=[]),
    "boss": dict(spec=_sp(skin="#EBA88A", skin_sh="#D08566", hair="#9CA3AF", hair_sh="#6B7280", brow="#6B7280",
                          shirt="#2F4F3A", shirt_sh="#1F3627", pants="#1F2937", pants_sh="#111827", sleeve="long",
                          hair_style="parted_neat", headW=106, headH=114, shW=136, waistW=126, open_collar=True),
                 chest=[chest_coat_skirt("#2F4F3A", length=0.5), chest_lapels("#2F4F3A", "#FEF3C7", "#D97706")],
                 head=[head_mustache("#4B5563", "walrus")]),
    "worker": dict(spec=_sp(skin="#F48454", skin_sh="#DC6437", hair="#5C3A21", hair_sh="#3F2512", shirt="#C8642E", shirt_sh="#9E4B1E",
                            sleeve_col="#A85224", pants="#3D4E7A", pants_sh="#283454", sleeve="tee", hair_style="parted_neat", headW=98, headH=110),
                   chest=[chest_apron("#3D4E7A", "#FACC15", skirt_len=0.32)], head=[]),
    "cop": dict(spec=_sp(skin="#F2A27E", skin_sh="#D8805C", hair="#2E2119", hair_sh="#1C130E", shirt="#253B6E", shirt_sh="#18284D",
                         pants="#1B2848", pants_sh="#10182E", sleeve="long", hair_style="parted_neat", headW=96, headH=112, open_collar=True),
                chest=[chest_lapels("#253B6E", "#93C5FD", "#1E293B")], head=[]),
    "knight": dict(spec=_sp(skin="#F2A27E", skin_sh="#D8805C", hair="#4A2C18", hair_sh="#2D190C", shirt="#64748B", shirt_sh="#475569",
                            pants="#334155", pants_sh="#1E293B", sleeve="long", hair_style="hero_curl", headW=98, headH=112, shW=130),
                   chest=[chest_apron("#E2E8F0", "#DC2626", skirt_len=0.65)], head=[]),
    "king": dict(spec=_sp(skin="#EBA88A", skin_sh="#D08566", hair="#E5E7EB", hair_sh="#9CA3AF", brow="#D1D5DB", shirt="#991B1B", shirt_sh="#7F1D1D",
                          pants="#7F1D1D", pants_sh="#450A0A", sleeve="long", hair_style="parted_neat", headW=102, headH=114, shW=132, open_collar=True),
                 chest=[chest_coat_skirt("#991B1B", length=0.88), chest_lapels("#991B1B", "#FEF3C7", "#F59E0B")],
                 head=[head_crown(), head_goatee("#F3F4F6"), head_mustache("#F3F4F6", "walrus")]),
    "cashier": dict(spec=_sp(skin="#F6B394", skin_sh="#DE9070", hair="#7A4A2A", hair_sh="#55311A", shirt="#2563EB", shirt_sh="#1D4ED8",
                             pants="#334155", pants_sh="#1E293B", sleeve="tee", hair_style="bun", headW=94, headH=108),
                    chest=[chest_apron("#16A34A", "#FACC15")], head=[]),
    "sailor": dict(spec=_sp(skin="#F2A27E", skin_sh="#D8805C", hair="#3F2E21", hair_sh="#271B12", shirt="#F8FAFC", shirt_sh="#CBD5E1",
                            pants="#1E3A8A", pants_sh="#172554", sleeve="long", hair_style="parted_neat", headW=96, headH=110, open_collar=True),
                   chest=[chest_lapels("#F8FAFC", "#1E3A8A", "#DC2626")], head=[]),
    "caveman": dict(spec=_sp(skin="#DE8E63", skin_sh="#B86D45", hair="#1F1918", hair_sh="#110D0C", brow="#1F1918", shirt="#B45309", shirt_sh="#92400E",
                             pants="#92400E", pants_sh="#78350F", sleeve="tee", hair_style="spiky", headW=102, headH=114, shW=132),
                    chest=[], head=[head_goatee("#1F1918")]),
    "kid": dict(spec=_sp(skin="#F6B394", skin_sh="#DE9070", hair="#7A4A2A", hair_sh="#55311A", shirt="#FACC15", shirt_sh="#EAB308",
                         sleeve_col="#FDE047", pants="#2563EB", pants_sh="#1D4ED8", sleeve="tee", hair_style="spiky", pants_style="shorts",
                         headW=94, headH=104, torso=132, shW=106, waistW=88, hipW=90, thigh=96, shin=94), chest=[], head=[]),
    "alien": dict(spec=_sp(skin="#86EFAC", skin_sh="#4ADE80", nose_col="#22C55E", blush="#4ADE80", hair="#6D28D9", hair_sh="#4C1D95",
                           shirt="#6D28D9", shirt_sh="#4C1D95", pants="#4C1D95", pants_sh="#2E1065", sleeve="long", hair_style="none",
                           eye_style="sclera", headW=92, headH=118, jaw_taper=0.22), chest=[], head=[]),
    "tech_ceo": dict(spec=_sp(skin="#F2A27E", skin_sh="#D8805C", hair="#E5E7EB", hair_sh="#9CA3AF", brow="#9CA3AF", shirt="#1E222B", shirt_sh="#11141B",
                              pants="#1F2937", pants_sh="#111827", sleeve="long", hair_style="parted_neat", glasses="#111827", headW=96, headH=114, open_collar=True),
                     chest=[chest_lapels("#1E222B", "#11141B")], head=[]),
    "astronaut": dict(spec=_sp(skin="#F49D78", skin_sh="#D97E59", hair="#3F2E21", hair_sh="#271B12", shirt="#F1F5F9", shirt_sh="#CBD5E1",
                               pants="#E2E8F0", pants_sh="#94A3B8", shoes="#334155", shoes_sh="#1E293B", sleeve="long",
                               hair_style="parted_neat", headW=96, headH=110, shW=134),
                      chest=[chest_pen("#DC2626")], head=[]),
}
COLOR_KEYS = ("skin", "skin_sh", "nose_col", "hair", "hair_sh", "hair_hi", "shirt", "shirt_sh", "sleeve_col", "pants",
              "pants_sh", "shoes", "shoes_sh", "eye", "brow", "lips", "blush", "glasses")


class _Pal(dict):
    def __init__(self, mood):
        super().__init__()
        self.mood = mood

    def __missing__(self, k):
        r, g, b = grade_color(k, self.mood, char=True)
        v = (r / 255.0, g / 255.0, b / 255.0)
        self[k] = v
        return v


class Kurz(KurzChar):
    def __init__(self, spec, head_fns, pal):
        super().__init__(spec)
        self.head_fns, self.pal = head_fns, pal

    def draw_neck(self, ctx, sk, p):
        s = self.s
        a = sk["chest"] + rot(v2(0, 12), sk["neck_ang"])
        b = sk["neck_top"] + rot(v2(0, -10), sk["neck_ang"])
        capsule(ctx, a, b, s["headW"] * s["neckW"])
        ctx.set_source_rgb(*s["skin_sh"]); ctx.fill()
        if not s.get("open_collar") and s["sleeve"] != "tank":
            sp = sk["spine"]; c = sp(p["body_turn"] * 6 + p["turn"] * 3, 0.96)
            rx = s["headW"] * s["neckW"] * 1.52
            ctx.save(); ctx.translate(c[0], c[1] + 2); ctx.rotate(sk["spine_ang"])
            ctx.move_to(-rx, 0); ctx.curve_to(-rx * 0.5, 13, rx * 0.5, 13, rx, 0)
            ctx.line_to(rx * 1.15, 22); ctx.line_to(-rx * 1.15, 22); ctx.close_path()
            ctx.set_source_rgb(*s["shirt"]); ctx.fill(); ctx.restore()

    def draw_arm_limb(self, ctx, sk, p, side, back=False, part="all"):
        s = self.s
        if s["sleeve"] == "long":
            sh, el, wr, hand_ang, sg = self.arm_pts(sk, p, side)
            skin = s["skin_sh"] if back else s["skin"]
            w0, w1 = s["armW0"], s["armW1"]
            arm_col = s["shirt_sh"] if back else kl.mix(s["shirt"], (1.0, 1.0, 1.0), 0.06)
            shaded_fill(ctx, lambda: kl.path_noodle(ctx, sh, el, wr, w0 * 1.15, w1 * 1.12), arm_col, s["shirt_sh"], light_off=(-5, -5))
            self.draw_hand(ctx, wr, hand_ang, p["hand" + side], skin, sg)
        else:
            super().draw_arm_limb(ctx, sk, p, side, back=back, part=part)

    def draw_head(self, ctx, sk, p):
        super().draw_head(ctx, sk, p)
        if self.head_fns:
            c = sk["head_c"]
            ctx.save(); ctx.translate(c[0], c[1]); ctx.rotate(sk["head_ang"])
            for fn in self.head_fns:
                fn(ctx, self, sk, p, self.pal)
            ctx.restore()


@functools.lru_cache(maxsize=64)
def make_char(type_, mood, overrides=()):
    lib = LIB[type_]
    spec = dict(lib["spec"]); spec.update(dict(overrides))
    pal = _Pal(mood)
    for k in COLOR_KEYS:
        if spec.get(k):
            spec[k] = "#%02x%02x%02x" % grade_color(spec[k], mood, char=True)
    ch = Kurz(spec, lib.get("head", []), pal)
    chest = lib.get("chest", [])
    return ch, (lambda ctx, sk, p: [fn(ctx, ch, sk, p, pal) for fn in chest])


def prop_draw(ctx, ch, sk, p, name, pal, t):
    _, _, wr, ha, sg = ch.arm_pts(sk, p, p["_near"])
    face = 1.0 if p["_sgn"] > 0 else -1.0
    if name == "syringe":
        ctx.save(); ctx.translate(wr[0], wr[1]); ctx.rotate(ha - math.pi / 2)
        ctx.rectangle(-18, -3, 16, 6); ctx.set_source_rgb(0.28, 0.34, 0.42); ctx.fill()
        ctx.rectangle(-4, -9, 46, 18); ctx.set_source_rgb(0.82, 0.94, 0.99); ctx.fill_preserve()
        ctx.set_source_rgb(0.18, 0.22, 0.30); ctx.set_line_width(2.2); ctx.stroke()
        ctx.rectangle(4, -6, 26, 12); ctx.set_source_rgb(0.96, 0.72, 0.16); ctx.fill()
        ctx.set_source_rgb(0.24, 0.28, 0.36); ctx.set_line_width(2.6); ctx.move_to(42, 0); ctx.line_to(72, 0); ctx.stroke(); ctx.restore()
    elif name == "scalpel":
        ctx.save(); ctx.translate(wr[0], wr[1]); ctx.rotate(ha - math.pi / 2)
        capsule(ctx, v2(-8, 0), v2(32, 0), 4.5); ctx.set_source_rgb(0.28, 0.36, 0.48); ctx.fill()
        ctx.move_to(32, -4.5); ctx.line_to(56, 0); ctx.line_to(32, 5.5); ctx.close_path()
        ctx.set_source_rgb(0.92, 0.96, 1.0); ctx.fill_preserve(); ctx.set_source_rgb(0.18, 0.22, 0.30); ctx.set_line_width(1.8); ctx.stroke(); ctx.restore()
    elif name == "tube":
        _, elf, _, _, _ = ch.arm_pts(sk, p, p["_far"])
        ctx.set_source_rgb(*pal["#C98B5A"]); ctx.set_line_width(4.5); ctx.set_line_cap(cairo.LINE_CAP_ROUND)
        ctx.move_to(wr[0], wr[1]); ctx.curve_to(wr[0] + 10 * face, wr[1] - 30, elf[0] - 20 * face, elf[1] - 26, elf[0], elf[1]); ctx.stroke()
        for k in range(3):
            ctx.arc(wr[0] - 6 * face, wr[1] + 14 + k * 3, 18 - k * 2, 0, 2 * math.pi); ctx.stroke()
    elif name == "clipboard":
        ctx.save(); ctx.translate(wr[0], wr[1]); ctx.rotate(-0.15 * face)
        ctx.rectangle(-30, -70, 60, 84); ctx.set_source_rgb(0.62, 0.42, 0.26); ctx.fill()
        ctx.rectangle(-24, -62, 48, 70); ctx.set_source_rgb(0.97, 0.96, 0.92); ctx.fill()
        ctx.set_source_rgb(0.5, 0.5, 0.56); ctx.set_line_width(2)
        for k in range(5):
            ctx.move_to(-18, -50 + k * 12); ctx.line_to(14 - (k % 2) * 10, -50 + k * 12); ctx.stroke()
        ctx.restore()
    elif name == "xray_film":
        ctx.save(); ctx.translate(wr[0], wr[1] - 40); ctx.rotate(-0.1 * face)
        ctx.rectangle(-40, -55, 80, 100); ctx.set_source_rgb(0.12, 0.16, 0.24); ctx.fill()
        ctx.set_source_rgba(0.85, 0.92, 1, 0.8); ctx.set_line_width(3)
        for k in range(4):
            ctx.move_to(-26, -30 + k * 16); ctx.curve_to(-8, -38 + k * 16, 8, -38 + k * 16, 26, -30 + k * 16); ctx.stroke()
        ctx.restore()
    elif name == "stamp":
        ctx.save(); ctx.translate(wr[0], wr[1])
        capsule(ctx, v2(0, -40), v2(0, -6), 9); ctx.set_source_rgb(0.5, 0.32, 0.2); ctx.fill()
        ctx.rectangle(-20, -2, 40, 16); ctx.set_source_rgb(0.75, 0.15, 0.15); ctx.fill(); ctx.restore()
    elif name == "gpu_chip":
        ctx.save(); ctx.translate(wr[0] + 10 * face, wr[1] - 28); ctx.rotate(-0.12 * face)
        ctx.rectangle(-38, -28, 76, 56); ctx.set_source_rgb(0.10, 0.45, 0.28); ctx.fill_preserve()
        ctx.set_source_rgb(0.95, 0.78, 0.15); ctx.set_line_width(3.0); ctx.stroke()
        ctx.rectangle(-20, -16, 40, 32); ctx.set_source_rgb(0.14, 0.17, 0.24); ctx.fill(); ctx.restore()
    elif name == "laptop":
        ctx.save(); ctx.translate(wr[0] + 18 * face, wr[1] - 12); ctx.rotate(-0.08 * face)
        ctx.rectangle(-42, -46, 84, 50); ctx.set_source_rgb(0.22, 0.26, 0.34); ctx.fill()
        ctx.rectangle(-36, -40, 72, 38); ctx.set_source_rgb(0.35, 0.76, 0.96); ctx.fill()
        ctx.rectangle(-46, 2, 92, 10); ctx.set_source_rgb(0.55, 0.60, 0.68); ctx.fill(); ctx.restore()
    elif name == "phone":
        ctx.save(); ctx.translate(wr[0], wr[1] - 24); ctx.rotate(-0.15 * face)
        ctx.rectangle(-16, -30, 32, 60); ctx.set_source_rgb(0.12, 0.14, 0.20); ctx.fill()
        ctx.rectangle(-13, -24, 26, 46); ctx.set_source_rgb(0.38, 0.78, 0.98); ctx.fill(); ctx.restore()
    elif name == "book":
        ctx.save(); ctx.translate(wr[0], wr[1] - 18); ctx.rotate(-0.18 * face)
        ctx.rectangle(-26, -34, 52, 68); ctx.set_source_rgb(0.18, 0.38, 0.72); ctx.fill()
        ctx.rectangle(-22, -28, 44, 56); ctx.set_source_rgb(0.96, 0.94, 0.86); ctx.fill(); ctx.restore()
    elif name == "flask":
        ctx.save(); ctx.translate(wr[0], wr[1] - 22)
        ctx.rectangle(-7, -34, 14, 24); ctx.set_source_rgba(0.84, 0.96, 1.0, 0.9); ctx.fill()
        ctx.move_to(-7, -10); ctx.line_to(-22, 22); ctx.line_to(22, 22); ctx.line_to(7, -10); ctx.close_path()
        ctx.set_source_rgba(0.84, 0.96, 1.0, 0.9); ctx.fill_preserve()
        ctx.set_source_rgb(0.18, 0.26, 0.36); ctx.set_line_width(2.2); ctx.stroke()
        ctx.move_to(-15, 6); ctx.line_to(-20, 20); ctx.line_to(20, 20); ctx.line_to(15, 6); ctx.close_path()
        ctx.set_source_rgb(0.20, 0.84, 0.62); ctx.fill(); ctx.restore()
    elif name == "magnifying_glass":
        ctx.save(); ctx.translate(wr[0] + 12 * face, wr[1] - 22)
        capsule(ctx, v2(0, 0), v2(0, 24), 5.0); ctx.set_source_rgb(0.48, 0.30, 0.18); ctx.fill()
        ctx.arc(0, -24, 22, 0, 2 * math.pi); ctx.set_source_rgba(0.75, 0.92, 1.0, 0.55); ctx.fill_preserve()
        ctx.set_source_rgb(0.24, 0.28, 0.36); ctx.set_line_width(5.0); ctx.stroke(); ctx.restore()
    elif name == "money_bag":
        ctx.save(); ctx.translate(wr[0], wr[1] + 20)
        ellipse(ctx, 0, 12, 24, 26); ctx.set_source_rgb(0.76, 0.62, 0.36); ctx.fill()
        ctx.rectangle(-10, -14, 20, 8); ctx.set_source_rgb(0.86, 0.18, 0.22); ctx.fill(); ctx.restore()
    elif name == "coffee":
        ctx.save(); ctx.translate(wr[0], wr[1] - 12)
        ctx.rectangle(-14, -18, 28, 32); ctx.set_source_rgb(0.95, 0.94, 0.90); ctx.fill()
        ctx.rectangle(-15, -18, 30, 7); ctx.set_source_rgb(0.45, 0.28, 0.18); ctx.fill(); ctx.restore()
    elif name == "trophy":
        ctx.save(); ctx.translate(wr[0], wr[1] - 26)
        ctx.move_to(-22, -28); ctx.line_to(22, -28); ctx.line_to(12, 4); ctx.line_to(-12, 4); ctx.close_path()
        ctx.set_source_rgb(0.96, 0.78, 0.16); ctx.fill(); ctx.restore()
    ch.draw_hand(ctx, wr, ha, "grip", ch.s["skin"], sg)


class KurzActor:
    def __init__(self, cast, acts, words, env=(), fps=30):
        self.c = dict(cast)
        self.id = cast["id"]
        self.type = cast["type"] if cast["type"] in LIB else "hero"
        self.env, self.fps = env, fps
        self.seed = sum(ord(ch) for ch in self.id) * 7 + 3
        mine = sorted([a for a in acts if a.get("who") == self.id],
                      key=lambda a: (words[max(0, min(len(words) - 1, a["w"]))]["s"] + a.get("delay", 0.0)))
        ovr = {k: cast[k] for k in ("skin", "shirt", "pants", "hair", "hair_style", "sleeve", "glasses", "eye_style") if k in cast}
        if isinstance(cast.get("torso"), str):
            ovr["shirt"] = cast["torso"]
        st = dict(pose=cast.get("pose", "stand"), expr=cast.get("expr", "neutral"),
                  turn=float(cast.get("turn", 0.4 * cast.get("dir", 1))), look=cast.get("look"),
                  hold=cast.get("hold"), talk=cast.get("talk", False), p=dict(cast.get("p", {})),
                  attach=cast.get("attach"), sleeve=cast.get("sleeve"), ovr=ovr)
        self.states = [(-100.0, dict(st))]
        self.moves = []
        x, y = float(cast["x"]), float(cast["y"])
        for a in mine:
            ta = words[max(0, min(len(words) - 1, a["w"]))]["s"] + a.get("delay", 0.0) - 0.06
            for k in ("pose", "expr", "turn", "look", "hold", "talk", "attach", "sleeve"):
                if k in a:
                    st[k] = a[k]
            if "p" in a:
                st["p"] = dict(st["p"]); st["p"].update(a["p"])
            if "x" in a or "y" in a:
                nx, ny = float(a.get("x", x)), float(a.get("y", y))
                self.moves.append((ta, float(a.get("dur", 0.8)), x, y, nx, ny, a.get("pose") == "run"))
                x, y = nx, ny
            self.states.append((ta, dict(st)))
        self.targets = [(t, self._targets(s)) for t, s in self.states]
        r = np.random.RandomState(self.seed % 100000)
        bt, self.blinks = r.uniform(0.6, 1.8), []
        while bt < 400:
            self.blinks.append(bt); bt += r.uniform(2.2, 3.6)

    def _targets(self, s):
        d = {k: float(v) for k, v in DEFAULT_POSE.items() if k not in ("uaL", "uaR", "faL", "faR", "wrL", "wrR", "footL", "footR", "liftL", "liftR", "x")}
        d.update(BASE)
        for k, v in POSES.get(s["pose"], {}).items():
            if not k.startswith("_") and isinstance(v, (int, float)):
                d[k] = float(v)
        for k, v in EXPR.get(s["expr"], {}).items():
            if not k.startswith("_"):
                d[k] = float(v)
        d["turn"] = float(s["turn"])
        d["lookX"], d["lookY"] = (float(s["look"][0]), float(s["look"][1])) if s.get("look") else (0.35 if s["turn"] >= 0 else -0.35, 0.0)
        for k, v in (s.get("p") or {}).items():
            d[k] = float(v)
        return d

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
                    g = GROUP_EXTRA.get(k) or PARAM_GROUP.get(k, "body")
                    f, z = CHANNEL_GROUPS[g]
                    out[k] += dv * _step(t - ti, f, z)
        return out

    def pose_at(self, t):
        s, P = self.state_at(t), self.cont_at(t)
        x, y = float(self.c["x"]), float(self.c["y"])
        dist, w, mdir, run = 0.0, 0.0, 0, False
        for (t0, dur, x0, y0, x1, y1, rn) in self.moves:
            L = math.hypot(x1 - x0, y1 - y0)
            if t < t0:
                break
            u = (t - t0) / max(1e-4, dur)
            if u >= 1:
                x, y = x1, y1; dist += L
            else:
                e = _ease(u); x, y = x0 + (x1 - x0) * e, y0 + (y1 - y0) * e; dist += L * e
                if L > 20:
                    w = _sstep(0.0, 0.1, u) * (1 - _sstep(0.9, 1.0, u))
                    mdir = 1 if x1 >= x0 else -1
                    run = rn or (L / dur > 520)
        scale = self.c.get("scale", 1.0)
        turn = P["turn"]; body_turn = 0.0
        if w > 0:
            turn = turn + (0.42 * mdir - turn) * min(1.0, w * 1.6)
            body_turn = 0.85 * turn * w
        sgn = 1.0 if turn >= 0 else -1.0
        near, far = ("L", "R") if sgn > 0 else ("R", "L")
        pose = POSES.get(s["pose"], {})
        n_ua, n_fa, f_ua, f_fa = P["n_ua"], P["n_fa"], P["f_ua"], P["f_fa"]
        if pose.get("_wave"):
            n_fa += 22 * math.sin(t * 9.0)
        stance = P["stance"]
        footN, footF, liftN, liftF, shN, shF = -stance, stance, 0.0, 0.0, 0.0, 0.0
        crouch, lean, tilt = P["crouch"], P["lean"], P["tilt"]
        if w > 0:
            stride = 74.0 if run else 50.0
            ph = (dist / (KBASE * scale)) / (4 * stride) * 2 * math.pi + 0.6
            def leg(th):
                si, co = math.sin(th), math.cos(th)
                lf = (co ** 0.75) * (52.0 if run else 32.0) if co > 0 else 0.0
                sa = (-16.0 * (1 - si) * 0.5 + 14 * max(0.0, si)) if co > 0 else 0.0
                return si * stride, lf, -sa
            wfN, wlN, wsN = leg(ph); wfF, wlF, wsF = leg(ph + math.pi)
            footN += (wfN - footN) * w; footF += (wfF - footF) * w
            liftN, liftF, shN, shF = wlN * w, wlF * w, wsN * w, wsF * w
            sN, sF = math.sin(ph), math.sin(ph + math.pi); sw = 44.0 if run else 26.0
            if s["pose"] in ("stand", "walk", "run") and not s.get("hold"):
                n_ua += (sF * sw + 8 - n_ua) * w; n_fa += (36 + max(0.0, sF) * 16 - n_fa) * w
            f_ua += (sN * sw + 8 - f_ua) * w; f_fa += (36 + max(0.0, sN) * 16 - f_fa) * w
            crouch += (math.sin(ph) ** 2) * 5.0 * w; lean += (14.0 if run else 7.0) * w
        p = dict(P)
        p.update(turn=turn, body_turn=body_turn, crouch=crouch, lean=lean, tilt=tilt, x=0.0,
                 **{"ua" + near: n_ua * sgn, "fa" + near: n_fa * sgn, "wr" + near: P["n_wr"] * sgn,
                    "ua" + far: f_ua * sgn, "fa" + far: f_fa * sgn, "wr" + far: P["f_wr"] * sgn,
                    "foot" + near: footN * sgn, "foot" + far: footF * sgn, "lift" + near: liftN, "lift" + far: liftF,
                    "shoe_ang" + near: shN, "shoe_ang" + far: shF,
                    "hand" + near: pose.get("n_hand", "relax") if pose.get("n_hand", "relax") in HANDS else "relax",
                    "hand" + far: pose.get("f_hand", "relax") if pose.get("f_hand", "relax") in HANDS else "relax"})
        expr = EXPR.get(s["expr"], {})
        p["eyes"] = expr.get("_eyes"); p["mouthShape"] = None; p["prop"] = None; p["tears"] = False; p["xray_arm"] = None; p["chest_glow"] = 0.0
        b = 1.0
        for bt in self.blinks:
            d = int(round((t - bt) * self.fps))
            if 0 <= d < 5:
                b = [0.40, 0.04, 0.04, 0.50, 0.90][d]
        p["blink"] = b; ph0 = self.seed * 0.37
        p["breath"] = math.sin(2 * math.pi * t / 3.2 + ph0)
        p["sway"] = (math.sin(2 * math.pi * t / 4.8 + ph0) * 0.55) * (1 - w)
        P2 = self.cont_at(t - 1.0 / self.fps)
        p["head_vel"] = (P["tilt"] - P2["tilt"]) + (P["lean"] - P2["lean"]) * 0.8
        p["time_s"] = t; p["frame"] = int(t * self.fps)
        if s.get("talk") and self.env:
            f = int(t * self.fps); e = self.env[f] if 0 <= f < len(self.env) else 0.0
            p["mOpen"] = max(p["mOpen"], 0.08 + 0.5 * e) if e > 0.08 else p["mOpen"]
        p["_near"], p["_far"], p["_sgn"] = near, far, sgn
        return p, s, (x, y, scale, P["rot"])

    def anchor(self, t, part):
        p, s, (x, y, scale, rot_deg) = self.pose_at(t)
        ch, _ = make_char(self.type, "day", tuple(sorted((s.get("ovr") or {}).items())))
        sk = ch.skeleton(p)
        side = p["_near"] if part.endswith("N") else p["_far"]
        if part.startswith("elbow") or part.startswith("hand"):
            _, el, wr, _, _ = ch.arm_pts(sk, p, side)
            pt = el if part.startswith("elbow") else wr
        elif part == "head":
            pt = sk["head_c"]
        elif part == "heart":
            pt = sk["spine"](-8 * p["_sgn"], 0.7)
        else:
            pt = sk["spine"](0, 0.6)
        k = KBASE * scale
        lx, ly = float(pt[0]), float(pt[1])
        if abs(rot_deg) > 0.01:
            rad = math.radians(rot_deg)
            rx, ry = lx, ly + 260
            lx, ly = rx * math.cos(rad) - ry * math.sin(rad), rx * math.sin(rad) + ry * math.cos(rad) - 260
        return x + lx * k, y + ly * k

    def draw_on_main(self, main_ctx, plane_s, plane_tx, plane_ty, t, mood):
        p, s, (x, y, scale, rot_deg) = self.pose_at(t)
        if abs(rot_deg) < 30 and self.c.get("shadow", True):
            sx, sy = x * plane_s + plane_tx, (y + 4 * scale) * plane_s + plane_ty
            ellipse(main_ctx, sx, sy, 130 * scale * plane_s, 26 * scale * plane_s)
            shc = MOODS[mood]["shadow_cast"]
            main_ctx.set_source_rgba(shc[0] / 255.0, shc[1] / 255.0, shc[2] / 255.0, 0.45); main_ctx.fill()
        ovr = tuple(sorted((s.get("ovr") or {}).items()))
        ch, chest_fn = make_char(self.type, mood, ovr)
        k = KBASE * scale * plane_s
        cx_dev = x * plane_s + plane_tx
        cy_dev = y * plane_s + plane_ty
        # Tight device-space bounding box for fast separable NumPy plum card outline
        lx0, lx1, ly0, ly1 = (-360, 360, -860, 120) if abs(rot_deg) < 30 else (-620, 620, -640, 200)
        x0 = max(0, int(math.floor(cx_dev + lx0 * k)) - 8)
        y0 = max(0, int(math.floor(cy_dev + ly0 * k)) - 8)
        x1 = min(W, int(math.ceil(cx_dev + lx1 * k)) + 8)
        y1 = min(H, int(math.ceil(cy_dev + ly1 * k)) + 8)
        if x1 - x0 < 4 or y1 - y0 < 4:
            return
        w, h = x1 - x0, y1 - y0
        surf = cairo.ImageSurface(cairo.FORMAT_ARGB32, w, h)
        ctx = cairo.Context(surf)
        ctx.translate(cx_dev - x0, cy_dev - y0)
        ctx.scale(k, k)
        if abs(rot_deg) > 0.01:
            ctx.translate(0, -260); ctx.rotate(math.radians(rot_deg)); ctx.translate(0, 260)
        ch.draw(ctx, p, chest_fn=chest_fn, ground_shadow=False)
        sk = ch.skeleton(p)
        if s.get("attach") == "catheter":
            _, el, _, _, _ = ch.arm_pts(sk, p, p["_far"])
            ellipse(ctx, el[0], el[1], 15, 11); ctx.set_source_rgb(0.97, 0.95, 0.9); ctx.fill()
            sway = math.sin(t * 5.1) * 14 + math.sin(t * 2.3 + 1) * 8
            ctx.set_source_rgb(*ch.pal["#C98B5A"]); ctx.set_line_width(4.5); ctx.set_line_cap(cairo.LINE_CAP_ROUND)
            ctx.move_to(el[0], el[1]); ctx.curve_to(el[0] + sway * 0.3, el[1] + 60, el[0] + sway, el[1] + 90, el[0] + sway * 1.4, el[1] + 140); ctx.stroke()
        if s.get("pose") == "lie" and self.c.get("straps"):
            sp = sk["spine"]; _, kL, _ = ch.leg_pts(sk, p, "L")
            for yy in [sp(0, 0.66)[1], sk["pel"][1] - 4, kL[1]]:
                ctx.rectangle(-95, yy - 11, 190, 22); ctx.set_source_rgb(*ch.pal["#6B3F22"]); ctx.fill()
                ctx.rectangle(-12, yy - 9, 24, 18); ctx.set_source_rgb(*ch.pal["#D9B45A"]); ctx.fill()
        if s.get("hold"):
            prop_draw(ctx, ch, sk, p, s["hold"], ch.pal, t)
        surf.flush()
        arr = np.ndarray((h, surf.get_stride() // 4, 4), np.uint8, surf.get_data())[:, :w].copy()
        if OUTLINE > 0:
            r = max(1, min(7, int(round(OUTLINE * scale * plane_s))))
            a = arr[..., 3]
            d = np.pad(a, r, mode="constant")
            mx = d[:, r:r + w].copy()
            for dx in range(-r, r + 1):
                if dx != 0:
                    np.maximum(mx, d[:, r + dx:r + dx + w], out=mx)
            my = mx[r:r + h, :].copy()
            for dy in range(-r, r + 1):
                if dy != 0:
                    np.maximum(my, mx[r + dy:r + dy + h, :], out=my)
            ba = (my.astype(np.uint16) * (255 - a).astype(np.uint16)) >> 8
            arr[..., 0] = np.clip(arr[..., 0].astype(np.uint16) + ((0x26 * ba) >> 8), 0, 255)
            arr[..., 1] = np.clip(arr[..., 1].astype(np.uint16) + ((0x17 * ba) >> 8), 0, 255)
            arr[..., 2] = np.clip(arr[..., 2].astype(np.uint16) + ((0x24 * ba) >> 8), 0, 255)
            arr[..., 3] = np.clip(a.astype(np.uint16) + ba, 0, 255)
        char_img = cairo.ImageSurface.create_for_data(np.ascontiguousarray(arr), cairo.FORMAT_ARGB32, w, h)
        main_ctx.set_source_surface(char_img, x0, y0); main_ctx.paint()


# ============================================================================ PURE CAIRO MULTI-PLANE TOPIC SETS
def _rr(ctx, x, y, w, h, r):
    r = min(r, abs(w) / 2, abs(h) / 2)
    ctx.new_sub_path()
    ctx.arc(x + w - r, y + r, r, -math.pi / 2, 0)
    ctx.arc(x + w - r, y + h - r, r, 0, math.pi / 2)
    ctx.arc(x + r, y + h - r, r, math.pi / 2, math.pi)
    ctx.arc(x + r, y + r, r, math.pi, 1.5 * math.pi)
    ctx.close_path()


def _fill_ink(ctx, col, ink_w=3.8):
    ctx.set_source_rgb(*hx(col)); ctx.fill_preserve()
    ctx.set_source_rgb(0.11, 0.07, 0.13); ctx.set_line_width(ink_w); ctx.stroke()


def _room_shell(ctx, wall_col, wall2_col, floor1, floor2, split_y=1280):
    lg = cairo.LinearGradient(0, -MY, 0, split_y)
    lg.add_color_stop_rgb(0, *hx(wall2_col)); lg.add_color_stop_rgb(1, *hx(wall_col))
    ctx.set_source(lg); ctx.rectangle(-MX, -MY, W + 2 * MX, split_y + MY); ctx.fill()
    # Floor checkerboard
    ctx.set_source_rgb(*hx(floor1)); ctx.rectangle(-MX, split_y, W + 2 * MX, H + 2 * MY - split_y); ctx.fill()
    ctx.set_source_rgb(*hx(floor2))
    sz = 120
    for r_i, yy in enumerate(range(split_y, H + MY, sz)):
        for c_i, xx in enumerate(range(-MX, W + MX, sz)):
            if (r_i + c_i) % 2 == 0:
                ctx.rectangle(xx, yy, sz, sz); ctx.fill()
    ctx.set_source_rgb(0.11, 0.07, 0.13); ctx.set_line_width(5); ctx.move_to(-MX, split_y); ctx.line_to(W + MX, split_y); ctx.stroke()


def _make_set_surfaces(set_name, mood_name):
    def new_plane():
        s = cairo.ImageSurface(cairo.FORMAT_ARGB32, W + 2 * MX, H + 2 * MY)
        c = cairo.Context(s); c.translate(MX, MY)
        return s, c

    s_wall, cw = new_plane()
    s_mid, cm = new_plane()
    s_near, cn = new_plane()

    if set_name == "operating_room":
        _room_shell(cw, "#dce3cf", "#eef0e3", "#dfe6da", "#98b1a6")
        cw.set_source_rgb(*hx("#8eb3a2")); cw.rectangle(-MX, 760, W + 2 * MX, 520); cw.fill()
        _rr(cw, 75, 330, 290, 400, 8); _fill_ink(cw, "#b6d7eb", 5)
        _rr(cw, 435, 370, 290, 470, 12); _fill_ink(cw, "#e5eef0", 4)
        for j, col in enumerate(("#4a90b8", "#c85042", "#e8c468", "#5fa88a")):
            _rr(cw, 470 + j * 58, 430, 32, 82, 5); _fill_ink(cw, col, 2.5)
        _rr(cw, 790, 470, 210, 260, 8); _fill_ink(cw, "#f5efe0", 3.5)
        _rr(cm, 95, 1320, 425, 42, 12); _fill_ink(cm, "#8ea0ad", 4)
        _rr(cm, 105, 1285, 405, 40, 14); _fill_ink(cm, "#f7f7f2", 4)
        _rr(cm, 245, 1360, 125, 250, 10); _fill_ink(cm, "#4a5662", 4)
        _rr(cm, 750, 1300, 250, 28, 8); _fill_ink(cm, "#c8d4dc", 3.5)
        cm.set_source_rgb(*hx("#6b7a87")); cm.set_line_width(12); cm.move_to(875, 1328); cm.line_to(875, 1600); cm.stroke()
        cm.arc(895, 1286, 30, 0, 2 * math.pi); cm.set_source_rgb(*hx("#c98b5a")); cm.set_line_width(6); cm.stroke()
        cn.set_source_rgb(*hx("#7c8b96")); cn.set_line_width(22); cn.move_to(-55, 700); cn.line_to(-55, 2100); cn.stroke()
    elif set_name == "hospital_stairs":
        _room_shell(cw, "#7e9c8f", "#b5bfa8", "#d7ddd4", "#7a8e87", split_y=1580)
        _rr(cw, 100, 310, 220, 380, 8); _fill_ink(cw, "#9cc0d9", 4)
        _rr(cw, 580, 440, 380, 96, 12); _fill_ink(cw, "#1f3a36", 4)
        cw.set_source_rgb(*hx("#facc15")); cw.select_font_face("Sans", 0, 1); cw.set_font_size(34)
        cw.move_to(625, 500); cw.show_text("X-RAY ROOM ->")
        for k in range(8):
            _rr(cm, -80 + k * 145, 1230 + k * 64, 185, 68, 4); _fill_ink(cm, "#cfd5cc", 3.6)
        cm.set_source_rgb(*hx("#3b2d26")); cm.set_line_width(16); cm.move_to(-40, 1020); cm.line_to(1140, 1345); cm.stroke()
        cn.set_source_rgb(*hx("#4d635b")); cn.rectangle(-110, -200, 160, 2400); cn.fill()
    elif set_name == "xray_room":
        _room_shell(cw, "#3d4a66", "#4f5e80", "#485266", "#2c3344")
        _rr(cw, 75, 460, 215, 360, 12); _fill_ink(cw, "#2b3242", 4)
        _rr(cw, 755, 410, 245, 290, 8); _fill_ink(cw, "#efe6cf", 4)
        _rr(cm, 395, 810, 318, 330, 16); _fill_ink(cm, "#293344", 4.5)
        _rr(cm, 415, 834, 278, 282, 10); _fill_ink(cm, "#133840", 3)
        cm.set_source_rgb(*hx("#7ae8dc")); cm.set_line_width(8)
        for k in range(4):
            yy = 890 + k * 36; cm.move_to(470, yy); cm.line_to(638, yy); cm.stroke()
        cm.arc(560, 965, 36, 0, 2 * math.pi); cm.set_source_rgb(*hx("#e11d48")); cm.fill()
        cm.set_source_rgb(*hx("#fde047")); cm.set_line_width(6); cm.move_to(645, 920); cm.line_to(564, 968); cm.stroke()
        cn.set_source_rgb(*hx("#202636")); _rr(cn, -90, 1080, 190, 260, 28); cn.fill()
    elif set_name in ("hospital_office", "office"):
        _room_shell(cw, "#7e5438", "#926444", "#6f2a33", "#5c2028", split_y=1260)
        _rr(cw, 40, 420, 300, 390, 8); _fill_ink(cw, "#9ec2e0", 4)
        _rr(cw, 620, 480, 210, 770, 8); _fill_ink(cw, "#5a3524", 4)
        _rr(cm, -100, 1340, 1280, 340, 8); _fill_ink(cm, "#8c5532", 4)
        _rr(cm, 445, 1270, 190, 96, 8); _fill_ink(cm, "#f7f2e4", 3)
        cm.set_source_rgb(*hx("#dc2626")); cm.select_font_face("Sans", 0, 1); cm.set_font_size(34); cm.move_to(490, 1330); cm.show_text("FIRED")
        cn.set_source_rgb(*hx("#4a2e20")); cn.set_line_width(22); cn.move_to(18, 520); cn.line_to(18, 2200); cn.stroke()
    elif set_name == "tech_keynote":
        _room_shell(cw, "#141b2d", "#0f1524", "#1f2937", "#111827", split_y=1320)
        _rr(cw, 110, 260, 860, 500, 20); _fill_ink(cw, "#090d16", 6)
        cw.set_source_rgb(*hx("#38bdf8")); cw.set_line_width(6); _rr(cw, 110, 260, 860, 500, 20); cw.stroke()
        cw.set_source_rgb(*hx("#22c55e")); cw.set_line_width(10)
        cw.move_to(180, 620); cw.line_to(420, 530); cw.line_to(650, 420); cw.line_to(890, 320); cw.stroke()
        _rr(cm, 720, 1260, 190, 380, 12); _fill_ink(cm, "#1e293b", 4)
        cn.set_source_rgb(*hx("#0f172a")); ellipse(cn, -30, 1960, 210, 140); cn.fill()
    elif set_name == "science_lab":
        _room_shell(cw, "#dce5ea", "#cfd9df", "#e2e8f0", "#94a3b8", split_y=1280)
        _rr(cw, 75, 360, 560, 340, 12); _fill_ink(cw, "#1e3a34", 5)
        cw.set_source_rgb(*hx("#e2e8f0")); cw.select_font_face("Sans", 0, 1); cw.set_font_size(34); cw.move_to(150, 445); cw.show_text("E = mc^2   dN/dt")
        _rr(cm, 580, 1300, 480, 340, 12); _fill_ink(cm, "#475569", 4)
        ellipse(cm, 840, 1250, 36, 48); _fill_ink(cm, "#34d399", 3)
        cn.set_source_rgb(*hx("#1e293b")); ellipse(cn, -30, 1960, 210, 140); cn.fill()
    elif set_name == "diner_booth":
        _room_shell(cw, "#f6e3c2", "#edd1a3", "#f8fafc", "#1e293b", split_y=1280)
        _rr(cw, 90, 380, 420, 380, 10); _fill_ink(cw, "#7dd3fc", 5)
        _rr(cw, 580, 420, 380, 110, 12); _fill_ink(cw, "#dc2626", 4)
        cw.set_source_rgb(*hx("#facc15")); cw.select_font_face("Sans", 0, 1); cw.set_font_size(36); cw.move_to(655, 490); cw.show_text("24HR DINER")
        _rr(cm, 120, 1240, 220, 380, 22); _fill_ink(cm, "#dc2626", 4)
        _rr(cm, 740, 1240, 220, 380, 22); _fill_ink(cm, "#dc2626", 4)
        _rr(cm, 310, 1320, 460, 42, 8); _fill_ink(cm, "#f8fafc", 4)
        cn.set_source_rgb(*hx("#7f1d1d")); ellipse(cn, -40, 1980, 220, 140); cn.fill()
    elif set_name == "school_room":
        _room_shell(cw, "#d9cfbe", "#c8bca8", "#a87948", "#8d6238", split_y=1290)
        _rr(cw, 110, 350, 340, 420, 8); _fill_ink(cw, "#94a3b8", 5)
        _rr(cw, 520, 360, 460, 320, 10); _fill_ink(cw, "#334155", 4)
        _rr(cm, 110, 1340, 340, 260, 10); _fill_ink(cm, "#92400e", 4)
        _rr(cm, 670, 1340, 280, 260, 10); _fill_ink(cm, "#475569", 4)
        cn.set_source_rgb(*hx("#334155")); ellipse(cn, -40, 1980, 220, 140); cn.fill()
    else:  # living_room / field / street fallback
        _room_shell(cw, "#ebd9b7", "#dec89f", "#9e663d", "#875430", split_y=1290)
        _rr(cw, 90, 360, 320, 420, 8); _fill_ink(cw, "#7cb5dc", 5)
        _rr(cw, 710, 620, 290, 660, 10); _fill_ink(cw, "#7c4a2b", 4)
        _rr(cm, 160, 1260, 480, 240, 28); _fill_ink(cm, "#2b6cb0", 4)
        cn.set_source_rgb(*hx("#5c3a21")); ellipse(cn, -40, 1980, 210, 140); cn.fill()

    return [
        ("wall", 1.55, grade_surface(s_wall, mood_name, blur_r=0.5)),
        ("mid", 1.0, grade_surface(s_mid, mood_name, blur_r=0.0)),
        ("near", 0.58, grade_surface(s_near, mood_name, blur_r=9.0)),
    ]


@functools.lru_cache(maxsize=24)
def _cached_set(set_name, mood_name):
    return _make_set_surfaces(set_name, mood_name)


# ============================================================================ CALLOUTS, FX, RIBBONS, CAPTIONS, POST
def draw_callout(ctx, t, spec, actors):
    t0, t1 = spec["t0"], spec["t1"]
    if t < t0 or t > t1:
        return
    pop = _ease_out_back(max(0.0, min(1.0, (t - t0) / 0.35)), s=1.25) * (1.0 - _sstep(t1 - 0.25, t1, t))
    if pop <= 0.03:
        return
    ax, ay = actors[spec["who"]].anchor(t, spec.get("part", "elbowF")) if (spec.get("who") in actors) else spec.get("anchor", (540.0, 1100.0))
    bx, by = spec["center"]
    rad = spec.get("r", 150.0) * pop
    bcol = hx(spec.get("border", "#FACC15"))
    vx, vy = bx - ax, by - ay
    L = math.hypot(vx, vy) or 1.0
    nx, ny = -vy / L, vx / L
    ctx.move_to(ax, ay); ctx.line_to(bx + nx * rad * 0.52, by + ny * rad * 0.52); ctx.line_to(bx - nx * rad * 0.52, by - ny * rad * 0.52); ctx.close_path()
    ctx.set_source_rgba(bcol[0], bcol[1], bcol[2], 0.35 * pop); ctx.fill()
    ctx.save(); ctx.arc(bx, by, rad, 0, 2 * math.pi); ctx.set_source_rgb(*hx("#141028")); ctx.fill_preserve(); ctx.clip()
    kind = spec.get("kind", "spotlight")
    lbl = spec.get("label", kind.upper().replace("_", " "))
    if kind == "vein":
        ctx.set_source_rgb(*hx("#991b1b")); ctx.set_line_width(rad * 0.44)
        ctx.move_to(bx - rad * 0.85, by + rad * 0.65); ctx.line_to(bx + rad * 0.85, by - rad * 0.65); ctx.stroke()
        prog = max(0.0, min(1.0, (t - t0 - 0.8) / max(0.5, t1 - t0 - 1.2)))
        ctx.set_source_rgb(*hx("#f59e0b")); ctx.set_line_width(9)
        tx = bx - rad * 0.75 + (1.5 * rad) * (0.15 + 0.75 * prog)
        ty = by + rad * 0.58 - (1.16 * rad) * (0.15 + 0.75 * prog)
        ctx.move_to(bx - rad * 0.75, by + rad * 0.58); ctx.line_to(tx, ty); ctx.stroke()
        ctx.arc(tx, ty, 9, 0, 2 * math.pi); ctx.set_source_rgb(*hx("#fef08a")); ctx.fill()
    elif kind == "heart":
        beat = 1.0 + 0.08 * math.sin(t * 9.5)
        ctx.save(); ctx.translate(bx, by); ctx.scale(beat, beat)
        ctx.arc(-rad * 0.16, -rad * 0.12, rad * 0.28, 0, 2 * math.pi); ctx.arc(rad * 0.16, -rad * 0.12, rad * 0.28, 0, 2 * math.pi)
        ctx.move_to(-rad * 0.42, -rad * 0.02); ctx.line_to(0, rad * 0.48); ctx.line_to(rad * 0.42, -rad * 0.02); ctx.close_path()
        ctx.set_source_rgb(*hx("#e11d48")); ctx.fill()
        ctx.set_source_rgb(*hx("#fde047")); ctx.set_line_width(7); ctx.move_to(rad * 0.55, -rad * 0.45); ctx.line_to(rad * 0.1, rad * 0.08); ctx.stroke()
        ctx.restore()
    elif kind == "market_chart":
        pts = [(bx - rad * 0.65, by + rad * 0.35), (bx - rad * 0.25, by + rad * 0.1), (bx + rad * 0.15, by + rad * 0.2), (bx + rad * 0.6, by - rad * 0.45)]
        ctx.set_source_rgb(*hx("#22c55e")); ctx.set_line_width(8)
        ctx.move_to(*pts[0]); [ctx.line_to(*q) for q in pts[1:]]; ctx.stroke()
        ctx.arc(pts[-1][0], pts[-1][1], 10, 0, 2 * math.pi); ctx.set_source_rgb(*hx("#facc15")); ctx.fill()
    elif kind == "microchip_gpu":
        d = rad * 0.40
        ctx.set_source_rgb(*hx("#f59e0b")); ctx.set_line_width(4)
        for k in range(-2, 3):
            ctx.move_to(bx - rad * 0.8, by + k * rad * 0.16); ctx.line_to(bx + rad * 0.8, by + k * rad * 0.16)
            ctx.move_to(bx + k * rad * 0.16, by - rad * 0.8); ctx.line_to(bx + k * rad * 0.16, by + rad * 0.8)
        ctx.stroke()
        ctx.rectangle(bx - d, by - d, 2 * d, 2 * d); ctx.set_source_rgb(*hx("#1e293b")); ctx.fill_preserve()
        ctx.set_source_rgb(*hx("#34d399")); ctx.set_line_width(5); ctx.stroke()
    else:
        for k in range(3):
            ru = (t * 1.1 + k / 3.0) % 1.0
            ctx.arc(bx, by, rad * (0.25 + 0.55 * ru), 0, 2 * math.pi)
            ctx.set_source_rgba(bcol[0], bcol[1], bcol[2], (1 - ru) * 0.7); ctx.set_line_width(4); ctx.stroke()
    ctx.set_source_rgb(*hx("#f8fafc")); ctx.select_font_face("Sans", 0, 1); ctx.set_font_size(20)
    ext = ctx.text_extents(lbl); ctx.move_to(bx - ext.width / 2, by + rad * 0.68); ctx.show_text(lbl)
    ctx.restore()
    ctx.new_path(); ctx.arc(bx, by, rad, 0, 2 * math.pi); ctx.set_source_rgb(*bcol); ctx.set_line_width(7.5 * pop); ctx.stroke()


def draw_fx(ctx, t, spec, actors):
    t0, t1 = spec["t0"], spec["t1"]
    if t < t0 or t > t1:
        return
    u = max(0.0, min(1.0, (t - t0) / max(0.05, t1 - t0)))
    fade = 1.0 - _sstep(0.72, 1.0, u)
    if spec.get("who") in actors:
        cx, cy = actors[spec["who"]].anchor(t, spec.get("part", "head"))
        cx += spec.get("dx", 0.0); cy += spec.get("dy", -95.0)
    else:
        cx, cy = spec.get("pos", (540.0, 960.0))
    kind = spec.get("kind", "shock_lines")
    if kind == "anger_burst":
        for k in range(8):
            a = k * math.pi / 4.0 + 0.2 * math.sin(t * 9)
            ctx.set_source_rgba(0.94, 0.27, 0.27, 0.9 * fade); ctx.set_line_width(8)
            ctx.move_to(cx + math.cos(a) * 34, cy + math.sin(a) * 34); ctx.line_to(cx + math.cos(a) * 74, cy + math.sin(a) * 74); ctx.stroke()
    elif kind == "shock_lines":
        for k in range(7):
            a = math.radians(-195 + k * 35)
            ctx.set_source_rgba(0.98, 0.80, 0.08, 0.95 * fade); ctx.set_line_width(7.5)
            ctx.move_to(cx + math.cos(a) * 90, cy + math.sin(a) * 90); ctx.line_to(cx + math.cos(a) * 140, cy + math.sin(a) * 140); ctx.stroke()
    elif kind == "pulse_rings":
        for k in range(3):
            ru = (u * 2.4 + k / 3.0) % 1.0
            ctx.set_source_rgba(0.20, 0.83, 0.60, (1 - ru) * 0.8 * fade); ctx.set_line_width(6)
            ctx.arc(cx, cy, 30 + ru * 170, 0, 2 * math.pi); ctx.stroke()


def draw_ribbon(ctx, t, spec):
    t0, t1 = spec["t0"], spec["t1"]
    if t < t0 or t > t1:
        return
    sc = _ease_out_back(max(0.0, min(1.0, (t - t0) / 0.28)), s=1.5) * (1.0 - _sstep(t1 - 0.22, t1, t))
    if sc <= 0.03:
        return
    txt, sub = spec["text"], spec.get("sub")
    cx, cy, tilt = spec.get("x", 540.0), spec.get("y", 195.0), math.radians(spec.get("tilt", -3.5))
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(tilt); ctx.scale(sc, sc)
    ctx.select_font_face("Sans", 0, 1); ctx.set_font_size(36 if sub else 42)
    tw = ctx.text_extents(txt).width
    bw = max(460.0, tw + 90.0); bh = 114.0 if sub else 88.0
    _rr(ctx, -bw / 2 + 7, -bh / 2 + 9, bw, bh, 22); ctx.set_source_rgba(0.11, 0.07, 0.13, 0.45); ctx.fill()
    _rr(ctx, -bw / 2, -bh / 2, bw, bh, 22); ctx.set_source_rgb(*hx(spec.get("bg", "#FACC15"))); ctx.fill_preserve()
    ctx.set_source_rgb(1, 1, 1); ctx.set_line_width(6); ctx.stroke()
    fg = hx(spec.get("fg", "#1E1B4B"))
    ctx.set_source_rgb(*fg); ctx.move_to(-tw / 2, -10 if sub else 14); ctx.show_text(txt)
    if sub:
        ctx.set_font_size(22); sw = ctx.text_extents(sub).width; ctx.move_to(-sw / 2, 30); ctx.show_text(sub)
    ctx.restore()


# ============================================================================ DIRECTOR + CAPTIONS + RENDER
def _plan_story(story, words, total):
    fps = story.get("fps", 30)
    end_t = (total if total else words[-1]["e"]) + story.get("end_pad", 0.68)
    scenes = story["scenes"]
    out = []
    for si, sc in enumerate(scenes):
        t0 = 0.0 if si == 0 else words[max(0, min(len(words) - 1, sc["start_word"]))]["s"]
        t1 = end_t if si == len(scenes) - 1 else words[max(0, min(len(words) - 1, scenes[si + 1]["start_word"]))]["s"]
        cast = sc.get("cast", [])
        def res(fr):
            if isinstance(fr, (list, tuple)):
                return (float(fr[0]), float(fr[1]), max(800.0, float(fr[2])))
            if fr == "wide":
                return (540.0, 960.0, 1920.0)
            if fr in ("two", "all") or not fr:
                xs = [c["x"] for c in cast] + [co["center"][0] for co in sc.get("callouts", [])] or [540]
                return (max(460.0, min(620.0, (max(xs) + min(xs)) / 2)), 1220.0, max(1450.0, (max(xs) - min(xs) + 520) * 16 / 9))
            for c in cast:
                if fr == c["id"]:
                    return (float(c["x"]), float(c["y"] - 330 * c.get("scale", 1)), 1250.0)
                if fr.startswith(c["id"] + ":"):
                    return (float(c["x"]), float(c["y"] - 360 * c.get("scale", 1)), 860.0)
            return (540.0, 1180.0, 1600.0)
        kf = []
        for k in sorted(sc.get("keys", []), key=lambda k: k["w"]):
            tw = t0 if (si == 0 and k["w"] == sc["start_word"]) else words[max(0, min(len(words) - 1, k["w"]))]["s"]
            kf.append((tw, res(k.get("frame"))))
        if not kf:
            kf = [(t0, res("two" if cast else "wide"))]
        # Keep head inside safe vertical bounds
        safe_kf = []
        for tw, (cx, cy, h) in kf:
            if cast:
                ys = [c["y"] - 375 * c.get("scale", 1) for c in cast if c.get("pose") != "lie"]
                if ys:
                    cy = max(min(cy, min(ys) + h * 0.36), max(ys) - h * 0.36)
            safe_kf.append(dict(t=tw, frame=[cx, cy, h]))
        out.append(dict(id=sc.get("id", str(si)), t0=t0, t1=t1, set=sc["set"], mood=sc["mood"], cast=cast,
                        acts=sc.get("acts", []), callouts=sc.get("callouts", []), fx=sc.get("fx", []),
                        ribbons=sc.get("ribbons", []), beats=safe_kf))

    # Caption chunks (1-2 words)
    SMALL = {"a", "an", "the", "of", "to", "in", "on", "at", "and", "or", "but", "is", "it", "for", "with"}
    caps, i = [], 0
    while i < len(words):
        w = words[i]
        take = 1
        if i + 1 < len(words) and words[i + 1]["sent"] == w["sent"]:
            if not re.search(r"[.!?,;:]$", w["w"]) and (w["w"].lower() in SMALL or len(w["w"]) + len(words[i + 1]["w"]) <= 12):
                take = 2
        nxt_s = words[i + take]["s"] if i + take < len(words) else end_t
        caps.append(dict(words=[words[k]["w"] for k in range(i, i + take)], s=w["s"], e=min(words[i + take - 1]["e"] + 0.15, nxt_s)))
        i += take
    return dict(fps=fps, duration=end_t, scenes=out, captions=caps)


def _frame_at(scene, t):
    beats = scene["beats"]
    cx, cy, h = beats[0]["frame"]
    t_last = beats[0]["t"]
    for b in beats[1:]:
        ms = b["t"] - 0.22
        if t < ms:
            break
        d = max(0.0, ms - t_last)
        h *= (0.965 ** d)
        u = (t - ms) / 0.63
        if u < 1.0:
            e = _ease(u); tx, ty, th = b["frame"]
            return (cx + (tx - cx) * e, cy + (ty - cy) * e, h + (th - h) * e)
        cx, cy, h = b["frame"]; t_last = ms + 0.63
    d = max(0.0, t - t_last)
    return (cx + d * 5.0, cy, h * (0.965 ** d))


@functools.lru_cache(maxsize=2)
def _cap_font(sz=84):
    if os.path.exists(FONT_PATH):
        return ImageFont.truetype(FONT_PATH, sz)
    for sysf in ("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", r"C:\Windows\Fonts\segoeuib.ttf"):
        if os.path.exists(sysf):
            return ImageFont.truetype(sysf, sz)
    return ImageFont.load_default()


def render_short(audio_path, script_text, storyboard, out_mp4="final.mp4", preview_sheet_jpg="qa_stills_sheet.jpg", fps=30):
    """All-in-one entry point inside any Python sandbox: aligns audio, builds QA sheet, renders MP4 + -14 LUFS audio."""
    words, env, dur = analyze_and_align_audio(audio_path, script_text, fps=fps)
    plan = _plan_story(storyboard, words, dur)
    n_frames = int(math.ceil(plan["duration"] * fps))
    actors_by_scene = [{c["id"]: KurzActor(c, sc["acts"], words, env, fps) for c in sc["cast"]} for sc in plan["scenes"]]

    def draw_frame(f):
        t = f / fps
        si = 0
        for idx, sc in enumerate(plan["scenes"]):
            if t >= sc["t0"]:
                si = idx
        sc = plan["scenes"][si]
        actors = actors_by_scene[si]
        cx, cy, fh = _frame_at(sc, t)
        cam_x, cam_y, cam_z = cx - CX, cy - CY, 1.0 - fh / H
        surf = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H)
        ctx = cairo.Context(surf)
        ctx.set_source_rgb(0x2F / 255.0, 0x23 / 255.0, 0x2E / 255.0); ctx.paint()

        layers = _cached_set(sc["set"], sc["mood"])
        z_wall, pl_wall, _ = ("wall", 1.55, None)
        # Draw wall + mid + actors + callouts/fx + near with true pinhole parallax
        for lname, lz, lsurf in layers[:2]:
            s = lz / max(0.08, lz - cam_z)
            tx = CX - s * (CX + cam_x / lz)
            ty = CY - s * (CY + cam_y / lz)
            ctx.save(); ctx.translate(tx, ty); ctx.scale(s, s)
            ctx.set_source_surface(lsurf, -MX, -MY); ctx.paint()
            ctx.restore()
            if lname == "mid":
                s1 = 1.0 / max(0.08, 1.0 - cam_z)
                tx1, ty1 = CX - s1 * (CX + cam_x), CY - s1 * (CY + cam_y)
                for cid, act in actors.items():
                    act.draw_on_main(ctx, s1, tx1, ty1, t, sc["mood"])
                ctx.save(); ctx.translate(tx1, ty1); ctx.scale(s1, s1)
                for fx in sc.get("fx", []):
                    draw_fx(ctx, t, fx, actors)
                for co in sc.get("callouts", []):
                    draw_callout(ctx, t, co, actors)
                ctx.restore()
        # Near blurred foreground layer
        _, nz, nsurf = layers[2]
        ns = nz / max(0.08, nz - cam_z)
        if ns < 2.2:
            ctx.save(); ctx.translate(CX - ns * (CX + cam_x / nz), CY - ns * (CY + cam_y / nz)); ctx.scale(ns, ns)
            ctx.set_source_surface(nsurf, -MX, -MY); ctx.paint(); ctx.restore()

        for r in sc.get("ribbons", []):
            draw_ribbon(ctx, t, r)

        surf.flush()
        bgra = np.ndarray((H, surf.get_stride() // 4, 4), np.uint8, surf.get_data())[:, :W]
        rgb = np.ascontiguousarray(bgra[..., [2, 1, 0]])
        pil = Image.fromarray(rgb, "RGB")

        # Captions (1-2 word Poppins-ExtraBold at 70% height)
        for cap in plan["captions"]:
            if cap["s"] <= t <= cap["e"]:
                txt = " ".join(w.lower() for w in cap["words"])
                d = ImageDraw.Draw(pil); fnt = _cap_font(84)
                bb = d.textbbox((0, 0), txt, font=fnt)
                tw = bb[2] - bb[0]
                d.text((W / 2 - tw / 2, H * 0.70 - 42), txt, font=fnt, fill=(255, 255, 255), stroke_width=8, stroke_fill=(27, 18, 32))
                break
        return pil

    # Save 6-panel visual QA sheet first!
    if preview_sheet_jpg:
        times = [sc["t0"] + 0.45 * (sc["t1"] - sc["t0"]) for sc in plan["scenes"][:8]]
        cols = min(4, max(1, len(times)))
        rows = (len(times) + cols - 1) // cols
        sh = Image.new("RGB", (cols * 360, rows * 640), (28, 22, 34))
        for i, tm in enumerate(times):
            im = draw_frame(int(tm * fps)).resize((348, 616), Image.Resampling.LANCZOS)
            r_, c_ = divmod(i, cols)
            sh.paste(im, (c_ * 360 + 6, r_ * 640 + 18))
        sh.save(preview_sheet_jpg, quality=92)

    tmp_vid = out_mp4 + ".raw.mp4"
    cmd = [ffmpeg_exe(), "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(fps),
           "-i", "-", "-c:v", "libx264", "-preset", "veryfast", "-crf", "18", "-pix_fmt", "yuv420p", tmp_vid]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    for f in range(n_frames):
        proc.stdin.write(draw_frame(f).tobytes())
    proc.stdin.close()
    if proc.wait() != 0:
        raise RuntimeError("ffmpeg rawvideo encode failed")

    # Normalize audio to -14 LUFS & mux
    norm_wav = out_mp4 + ".norm.wav"
    subprocess.run([ffmpeg_exe(), "-v", "error", "-y", "-i", audio_path, "-af", "loudnorm=I=-14:TP=-1.5:LRA=11", "-ar", "48000", norm_wav], check=True)
    subprocess.run([ffmpeg_exe(), "-v", "error", "-y", "-i", tmp_vid, "-i", norm_wav, "-map", "0:v:0", "-map", "1:a:0",
                    "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-t", f"{plan['duration']:.3f}", "-movflags", "+faststart", out_mp4], check=True)
    for p in (tmp_vid, norm_wav):
        if os.path.exists(p):
            os.remove(p)
    return out_mp4, preview_sheet_jpg
