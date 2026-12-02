#!/usr/bin/env python3
"""
KurzLab Character & Animation Engine (v3.0)
===========================================
Directly engineered from 30 FPS frame-by-frame forensics of `Video Project 5.mp4`.
Key v3 Upgrades over v2:
 1. True 3/4 Near-Shoulder vs. Far-Shoulder Layering:
    - Facing Right (`turn > 0.15`): Left (`-x`) is the NEAR shoulder (renders in front of torso
      with its tee sleeve over the torso); Right (`+x`) is the FAR shoulder (renders behind torso).
    - Facing Left (`turn < -0.15`): Right (`+x`) is the NEAR shoulder (renders in front of torso);
      Left (`-x`) is the FAR shoulder (renders behind torso).
    - Frontal (`abs(turn) <= 0.15`): Symmetric drop-shoulder tee sleeves behind torso front seam.
 2. Signed Arm Angles (`uaL_deg`, `faL_deg`, `uaR_deg`, `faR_deg`) where `0°` = straight down (`+y`),
    `+deg` = swing toward `+x` (right), `-deg` = swing toward `-x` (left). Intuitive & unambiguous!
 3. Exact `Video Project 5` Hair, Silhouette, Prop, and Bone X-Ray Geometry for all 5 archetypes.
"""
import os
import math
import random
import subprocess
import cairo
import numpy as np

FFMPEG = "ffmpeg"


def hx(h):
    if isinstance(h, (tuple, list)):
        return tuple(h)
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) / 255.0 for i in (0, 2, 4))


def mix(a, b, t):
    return tuple(a[i] + (b[i] - a[i]) * t for i in range(3))


def warm_shade(c, k=0.18):
    target = (c[0] * 0.72, c[1] * 0.48, min(1.0, c[2] * 0.78 + 0.04))
    return mix(c, target, k)


def light(c, k=0.22):
    return mix(c, (1.0, 1.0, 1.0), k)


def v2(x, y):
    return np.array([float(x), float(y)], dtype=float)


def rot(v, a):
    c, s = math.cos(a), math.sin(a)
    return v2(v[0] * c - v[1] * s, v[0] * s + v[1] * c)


def dirv(theta):
    """Angle in radians from straight down (+y): +theta swings toward +x (right), -theta toward -x (left)."""
    return v2(math.sin(theta), math.cos(theta))


def smooth_closed(ctx, pts, t=1 / 6.0):
    n = len(pts)
    ctx.new_sub_path()
    ctx.move_to(*pts[0])
    for i in range(n):
        p0, p1, p2, p3 = pts[i - 1], pts[i], pts[(i + 1) % n], pts[(i + 2) % n]
        c1 = (p1[0] + (p2[0] - p0[0]) * t, p1[1] + (p2[1] - p0[1]) * t)
        c2 = (p2[0] - (p3[0] - p1[0]) * t, p2[1] - (p3[1] - p1[1]) * t)
        ctx.curve_to(c1[0], c1[1], c2[0], c2[1], p2[0], p2[1])
    ctx.close_path()


def ellipse(ctx, cx, cy, rx, ry, ang=0.0):
    ctx.save()
    ctx.translate(cx, cy)
    ctx.rotate(ang)
    ctx.scale(max(rx, 0.01), max(ry, 0.01))
    ctx.new_sub_path()
    ctx.arc(0, 0, 1.0, 0, 2 * math.pi)
    ctx.close_path()
    ctx.restore()


def capsule(ctx, a, b, r):
    d = b - a
    L = float(np.hypot(*d))
    ang = math.atan2(d[1], d[0])
    ctx.save()
    ctx.translate(a[0], a[1])
    ctx.rotate(ang)
    ctx.new_sub_path()
    ctx.arc(0, 0, r, math.pi / 2, 3 * math.pi / 2)
    ctx.arc(L, 0, r, -math.pi / 2, math.pi / 2)
    ctx.close_path()
    ctx.restore()


def path_noodle(ctx, p0, p1, p2, w0, w1, n=24):
    c = 2.0 * p1 - 0.5 * (p0 + p2)
    pts, tangs, nrm = [], [], []
    for i in range(n + 1):
        t = i / n
        p = (1 - t) ** 2 * p0 + 2 * (1 - t) * t * c + t ** 2 * p2
        d = 2 * (1 - t) * (c - p0) + 2 * t * (p2 - c)
        L = float(np.hypot(*d)) or 1.0
        u = v2(d[0] / L, d[1] / L)
        tangs.append(u)
        nrm.append(v2(-u[1], u[0]))
        pts.append(p)

    left, right = [], []
    for i, (p, nv) in enumerate(zip(pts, nrm)):
        t = i / n
        w = (w0 + (w1 - w0) * (t ** 0.85)) * 0.5
        left.append(p + nv * w)
        right.append(p - nv * w)

    ctx.new_sub_path()
    ctx.move_to(*left[0])
    for p in left[1:]:
        ctx.line_to(*p)
    for k in range(1, 10):
        ang = math.pi * k / 10.0
        v_cap = nrm[-1] * math.cos(ang) + tangs[-1] * math.sin(ang)
        ctx.line_to(*(pts[-1] + v_cap * (w1 * 0.5)))
    for p in reversed(right):
        ctx.line_to(*p)
    for k in range(1, 10):
        ang = math.pi * k / 10.0
        v_cap = -nrm[0] * math.cos(ang) - tangs[0] * math.sin(ang)
        ctx.line_to(*(pts[0] + v_cap * (w0 * 0.5)))
    ctx.close_path()


def shaded_fill(ctx, path_fn, base, shd=None, light_off=(-6.0, -5.0)):
    if shd is None:
        shd = warm_shade(base, 0.22)
    ctx.save()
    ctx.new_path()
    path_fn()
    ctx.clip()
    ctx.new_path()
    path_fn()
    ctx.set_source_rgb(*shd)
    ctx.fill()
    ctx.save()
    ctx.translate(*light_off)
    ctx.new_path()
    path_fn()
    ctx.set_source_rgb(*base)
    ctx.fill()
    ctx.restore()
    ctx.restore()
    ctx.new_path()


def draw_star4(ctx, cx, cy, r, col=(1, 1, 1), alpha=0.95):
    ctx.save()
    ctx.translate(cx, cy)
    ctx.new_sub_path()
    ctx.move_to(0, -r)
    ctx.curve_to(r * 0.18, -r * 0.18, r * 0.18, -r * 0.18, r, 0)
    ctx.curve_to(r * 0.18, r * 0.18, r * 0.18, r * 0.18, 0, r)
    ctx.curve_to(-r * 0.18, r * 0.18, -r * 0.18, r * 0.18, -r, 0)
    ctx.curve_to(-r * 0.18, -r * 0.18, -r * 0.18, -r * 0.18, 0, -r)
    ctx.close_path()
    ctx.set_source_rgba(col[0], col[1], col[2], alpha)
    ctx.fill()
    ctx.restore()


# ----------------------------------------------------------------------------
# Spring-Driven 30 FPS Animation Channels
# ----------------------------------------------------------------------------
CHANNEL_GROUPS = {
    "body": (1.45, 0.84),
    "head": (1.85, 0.74),
    "turn": (1.65, 0.80),
    "uarm": (1.90, 0.72),
    "farm": (1.55, 0.66),
    "wrist": (1.30, 0.62),
    "face": (3.80, 0.86),
    "eyes": (6.20, 0.92),
    "legs": (1.65, 0.84),
}

PARAM_GROUP = {
    "x": "body", "lean": "body", "bend": "body", "hip": "body", "crouch": "body",
    "jump": "body", "squash": "body",
    "neck": "head", "tilt": "head", "headX": "head", "headY": "head",
    "turn": "turn", "body_turn": "turn",
    "uaL": "uarm", "uaR": "uarm", "faL": "farm", "faR": "farm", "wrL": "wrist", "wrR": "wrist",
    "browL": "face", "browR": "face", "browTilt": "face",
    "mOpen": "face", "mSmile": "face", "mWide": "face", "lid": "face", "cheek": "face",
    "lookX": "eyes", "lookY": "eyes",
    "footL": "legs", "footR": "legs", "liftL": "legs", "liftR": "legs", "kneeBend": "legs",
}

DEFAULT_POSE = dict(
    x=0.0, lean=0.0, bend=0.0, hip=0.0, crouch=0.0, jump=0.0, squash=0.0,
    neck=0.0, tilt=0.0, headX=0.0, headY=0.0, turn=0.0, body_turn=0.0,
    uaL=-16.0, uaR=16.0, faL=0.0, faR=0.0, wrL=0.0, wrR=0.0,
    browL=0.0, browR=0.0, browTilt=0.0, mOpen=0.0, mSmile=0.20, mWide=1.0, lid=1.0, cheek=0.0,
    lookX=0.0, lookY=0.0,
    footL=-26.0, footR=26.0, liftL=0.0, liftR=0.0, kneeBend=0.0,
)

DISCRETE_DEFAULT = dict(
    handL="relax", handR="relax", eyes=None, mouthShape=None, prop=None,
    tears=False, xray_arm=None, chest_glow=0.0
)


class Timeline:
    def __init__(self, n_frames, keys, fps=30, seed=1, blinks=None, overrides=None):
        self.n = n_frames
        self.fps = fps
        keys = sorted(keys, key=lambda k: k[0])
        cont = {k: np.zeros(n_frames) for k in DEFAULT_POSE}
        disc = {k: [DISCRETE_DEFAULT[k]] * n_frames for k in DISCRETE_DEFAULT}
        cur = dict(DEFAULT_POSE)
        curd = dict(DISCRETE_DEFAULT)
        ki = 0
        for f in range(n_frames):
            while ki < len(keys) and keys[ki][0] <= f:
                for p, v in keys[ki][1].items():
                    if p in cur:
                        cur[p] = float(v)
                    elif p in curd:
                        curd[p] = v
                    else:
                        raise KeyError(f"Unknown pose parameter: {p}")
                ki += 1
            for p in cur:
                cont[p][f] = cur[p]
            for p in curd:
                disc[p][f] = curd[p]

        self.vals = {}
        dt = 1.0 / fps
        overrides = overrides or {}
        for p, tgt in cont.items():
            fr, z = overrides.get(p, CHANNEL_GROUPS[PARAM_GROUP[p]])
            w = 2 * math.pi * fr
            x = tgt[0]
            v = 0.0
            out = np.zeros(n_frames)
            for f in range(n_frames):
                for _ in range(4):
                    h = dt / 4.0
                    a = w * w * (tgt[f] - x) - 2.0 * z * w * v
                    v += a * h
                    x += v * h
                out[f] = x
            self.vals[p] = out
        self.disc = disc

        rng = random.Random(seed)
        bl = set(blinks or [])
        t = rng.randint(24, 52)
        while t < n_frames:
            bl.add(t)
            t += rng.randint(68, 108)
        for f in range(2, n_frames):
            if abs(cont["turn"][f] - cont["turn"][f - 1]) > 0.35:
                bl.add(f)
        self.blink_frames = sorted(bl)

    def pose(self, f):
        p = {k: float(v[f]) for k, v in self.vals.items()}
        for k, v in self.disc.items():
            p[k] = v[f]
        b = 1.0
        for bf in self.blink_frames:
            d = f - bf
            if 0 <= d < 5:
                b = [0.40, 0.04, 0.04, 0.50, 0.90][d]
        p["blink"] = b
        t = f / self.fps
        p["frame"] = f
        p["time_s"] = t
        p["breath"] = math.sin(2 * math.pi * t / 3.2)
        p["sway"] = math.sin(2 * math.pi * t / 4.8) * 0.55 + math.sin(2 * math.pi * t / 2.6 + 1.1) * 0.25
        if f > 0:
            p["head_vel"] = (
                (self.vals["tilt"][f] - self.vals["tilt"][f - 1])
                + (self.vals["lean"][f] - self.vals["lean"][f - 1]) * 0.8
                + (self.vals["x"][f] - self.vals["x"][f - 1]) * 0.15
            )
        else:
            p["head_vel"] = 0.0
        return p


class KurzChar:
    def __init__(self, spec):
        s = dict(
            skin="#F48454", skin_sh="#DC6437", nose_col="#C64526",
            hair="#6E11B0", hair_sh="#460878", hair_hi="#9B3CE0",
            shirt="#8CF0FA", shirt_sh="#5AD2E6", sleeve_col=None,
            pants="#2E1075", pants_sh="#1E0852", pants_grad_top=None,
            shoes="#6E11B0", shoes_sh="#4A097A",
            eye="#260A38", brow="#4A0A7C", lips="#B82544", blush="#E86246",
            sleeve="tee", hair_style="lush_wave", eye_style="bean",
            headW=112, headH=100, neck=11, neckW=0.175, torso=156, shW=126, waistW=102, hipW=104,
            thigh=122, shin=118, uarm=88, farm=84, armW0=34, armW1=24, legW0=52, legW1=36,
            shoeL=50, shoeH=22,
            glasses=None, accessory=None, earring=None, turtleneck=False,
            shirt_len=1.0, pants_style="straight", hunch=0.0,
            nose_style="oval", brow_w=0.028,
            head_n=2.55, cheek_bulge=0.0, jaw_taper=0.08, brow_taper=0.0,
        )
        s.update(spec)
        for k in ("skin", "skin_sh", "nose_col", "hair", "hair_sh", "hair_hi",
                  "shirt", "shirt_sh", "pants", "pants_sh", "shoes", "shoes_sh",
                  "eye", "brow", "lips"):
            s[k] = hx(s[k])
        s["sleeve_col"] = hx(s["sleeve_col"]) if s["sleeve_col"] else s["shirt_sh"]
        s["pants_grad_top"] = hx(s["pants_grad_top"]) if s["pants_grad_top"] else None
        s["blush"] = hx(s["blush"]) if s["blush"] else None
        self.s = s

    def skeleton(self, p):
        s = self.s
        legL = s["thigh"] + s["shin"]
        crouch = p["crouch"]
        pel_y = -(legL - 8.0) + crouch - p["jump"]
        pel = v2(p["x"] + p["hip"] + p["sway"] * 1.1, pel_y)
        lean = math.radians(p["lean"] + p["sway"] * 0.22)
        L = s["torso"] * (1.0 - 0.02 * p["squash"])
        bend = p["bend"] + s["hunch"]

        def spine(xl, frac):
            xo = xl + bend * L * 0.25 * (max(0.0, float(frac)) ** 1.8)
            yo = -L * frac
            return pel + rot(v2(xo, yo), lean)

        bt = p["body_turn"]
        breath = p["breath"]
        sw = s["shW"] * (1.0 - 0.15 * abs(bt)) * (1.0 + 0.012 * breath)
        chest = spine(0, 1.0)
        top_dir = spine(0, 1.0) - spine(0, 0.88)
        spine_ang = math.atan2(top_dir[0], -top_dir[1])
        sh_y_frac = 0.84 + 0.004 * breath
        # In 3/4 view, keep near shoulder on the near side (-sw * 0.36) and pull far shoulder behind chest!
        shL_x = (-sw * 0.36 if bt > 0.22 else (-sw * 0.14 if bt < -0.22 else -sw * 0.42)) + bt * 6
        shR_x = (sw * 0.36 if bt < -0.22 else (sw * 0.14 if bt > 0.22 else sw * 0.42)) + bt * 6
        shL = spine(shL_x, sh_y_frac)
        shR = spine(shR_x, sh_y_frac)
        hw = s["hipW"] * (1.0 - 0.14 * abs(bt))
        hip_sep = hw * 0.27 * (1.0 - 0.55 * abs(bt))
        hipL = pel + rot(v2(-hip_sep, 4), lean * 0.35)
        hipR = pel + rot(v2(hip_sep, 4), lean * 0.35)

        neck_ang = spine_ang + math.radians(p["neck"])
        neck_top = chest + rot(v2(p["headX"], -s["neck"] + p["headY"]), neck_ang)
        head_ang = neck_ang + math.radians(p["tilt"])
        head_c = neck_top + rot(v2(0, -s["headH"] * 0.42), head_ang)
        return dict(
            pel=pel, lean=lean, spine=spine, L=L, sw=sw, hw=hw, chest=chest,
            shL=shL, shR=shR, hipL=hipL, hipR=hipR, neck_top=neck_top,
            neck_ang=neck_ang, head_c=head_c, head_ang=head_ang, spine_ang=spine_ang
        )

    def arm_pts(self, sk, p, side):
        """
        Signed world/body-relative arm angles:
        - `ua`: 0° = straight down (+y), +deg = toward +x (right), -deg = toward -x (left).
        - `fa`: relative bend from upper arm (+deg = CCW/right, -deg = CW/left).
        """
        s = self.s
        sh = sk["shL"] if side == "L" else sk["shR"]
        ua = math.radians(p["ua" + side]) + sk["lean"] * 0.5
        fa = ua + math.radians(p["fa" + side])
        el = sh + dirv(ua) * s["uarm"]
        wr = el + dirv(fa) * s["farm"]
        hand_ang = fa + math.radians(p["wr" + side])
        sg = -1.0 if side == "L" else 1.0
        return sh, el, wr, hand_ang, sg

    def leg_pts(self, sk, p, side):
        s = self.s
        hip = sk["hipL"] if side == "L" else sk["hipR"]
        fx = p["foot" + side] + p["x"]
        lift = p["lift" + side]
        ank = v2(fx, -14.0 - lift - p["jump"] * 0.90)

        tL, sL = s["thigh"], s["shin"]
        d = ank - hip
        D = float(np.hypot(*d)) or 1.0
        u = d / D
        # `perp_right` points toward +x (since d[1] > 0 downward)
        perp_right = v2(u[1], -u[0])

        turn_tot = p["turn"] + p["body_turn"]
        if abs(turn_tot) > 0.15:
            knee_dir = 1.0 if turn_tot >= 0.0 else -1.0
        else:
            knee_dir = 0.25 if side == "R" else -0.25

        max_reach = tL + sL
        if D >= max_reach * 0.996:
            knee = hip + u * (D * (tL / max_reach))
        else:
            a = (tL * tL - sL * sL + D * D) / (2.0 * D)
            h_ik = math.sqrt(max(0.0, tL * tL - a * a))
            # Scale knee bend cleanly by lift/crouch/kneeBend so planted stance legs stay tall & straight!
            h_max = 5.0 + max(0.0, lift) * 0.95 + max(0.0, p["crouch"]) * 0.65 + p["kneeBend"] * 0.55
            h = min(h_ik, h_max)
            knee = hip + u * a + perp_right * (knee_dir * h)
        return hip, knee, ank

    def draw(self, ctx, p, chest_fn=None, ground_shadow=True):
        s = self.s
        sk = self.skeleton(p)
        turn = p["turn"] + p["body_turn"] * 0.5
        is_frontal = abs(turn) <= 0.14
        L_is_far = turn < -0.14
        R_is_far = turn > 0.14

        # Ground shadow ellipse
        if ground_shadow:
            ctx.save()
            cx = p["x"] + p["hip"] * 0.5
            sc = 1.0 / (1.0 + max(0.0, p["jump"]) / 260.0)
            ellipse(ctx, cx, 4, 128 * sc, 18 * sc)
            ctx.set_source_rgba(0.06, 0.02, 0.18, 0.28)
            ctx.fill()
            ctx.restore()

        # 1. Back hair mass
        self.draw_hair(ctx, sk, p, layer="back")

        # 2. Arms & Sleeves BEHIND torso:
        #    - Facing front/back (`is_frontal`): BOTH sleeves (and upper arms) go BEHIND torso!
        #    - Facing sideways (`L_is_far` / `R_is_far`): FAR arm & sleeve go BEHIND torso!
        if L_is_far or is_frontal:
            self.draw_arm_limb(ctx, sk, p, "L", back=L_is_far, part="upper" if (is_frontal and abs(p["faL"]) > 75) else "all")
            if s["sleeve"] == "tee":
                self.draw_tee_sleeve(ctx, sk, p, "L", is_near=False)
        if R_is_far or is_frontal:
            self.draw_arm_limb(ctx, sk, p, "R", back=R_is_far, part="upper" if (is_frontal and abs(p["faR"]) > 75) else "all")
            if s["sleeve"] == "tee":
                self.draw_tee_sleeve(ctx, sk, p, "R", is_near=False)

        # 3. Pelvis & Legs (Far leg first!)
        if s["pants_style"] != "shorts":
            self.draw_pelvis(ctx, sk, p)
        leg_order = ["R", "L"] if turn > 0.14 else (["L", "R"] if turn < -0.14 else ["L", "R"])
        for side in leg_order:
            is_back_leg = (side == leg_order[0] and abs(turn) > 0.14)
            self.draw_leg(ctx, sk, p, side, back=is_back_leg)

        # 4. Torso (+ Athletic Flared Skirt/Shorts on top of waist & upper thighs!)
        self.draw_torso(ctx, sk, p)
        if s["pants_style"] == "shorts":
            self.draw_pelvis(ctx, sk, p)
        if chest_fn:
            chest_fn(ctx, sk, p)

        # 5. Neck (sits INSIDE collar!) & Head
        self.draw_neck(ctx, sk, p)
        self.draw_head(ctx, sk, p)

        # 6. Forearms when raised across front chest in frontal pose, OR near arm + near sleeve in 3/4 sideways pose!
        if is_frontal:
            if abs(p["faL"]) > 75:
                self.draw_arm_limb(ctx, sk, p, "L", back=False, part="forearm")
            if abs(p["faR"]) > 75:
                self.draw_arm_limb(ctx, sk, p, "R", back=False, part="forearm")
        else:
            if not L_is_far:
                self.draw_arm_limb(ctx, sk, p, "L", back=False)
                if s["sleeve"] == "tee":
                    self.draw_tee_sleeve(ctx, sk, p, "L", is_near=True)
            if not R_is_far:
                self.draw_arm_limb(ctx, sk, p, "R", back=False)
                if s["sleeve"] == "tee":
                    self.draw_tee_sleeve(ctx, sk, p, "R", is_near=True)

        self.draw_prop(ctx, sk, p)

    def draw_leg(self, ctx, sk, p, side, back=False):
        s = self.s
        hip, knee, ank = self.leg_pts(sk, p, side)
        col = s["pants_sh"] if back else s["pants"]
        w0, w1 = s["legW0"], s["legW1"]

        turn_tot = p["turn"] + p["body_turn"]
        if abs(turn_tot) > 0.18:
            face = 1.0 if turn_tot > 0 else -1.0
        else:
            face = -1.0 if side == "L" else 1.0
        sc = s["shoes_sh"] if back else s["shoes"]
        L_sh = s["shoeL"]
        H_sh = s["shoeH"]

        if s["pants_style"] == "shorts":
            skin = s["skin_sh"] if back else s["skin"]
            shaded_fill(ctx, lambda: path_noodle(ctx, hip, knee, ank, w0 * 0.84, w1 * 0.90), skin, s["skin_sh"])
        elif s["pants_style"] == "cuffed":
            skin = s["skin_sh"] if back else s["skin"]
            capsule(ctx, ank + v2(0, -24), ank + v2(0, 2), 11)
            ctx.set_source_rgb(*skin)
            ctx.fill()
            end = ank + (knee - ank) * 0.18
            shaded_fill(ctx, lambda: path_noodle(ctx, hip, knee, end, w0, w1), col, s["pants_sh"])
        else:
            ctx.save()
            path_noodle(ctx, hip, knee, ank, w0, w1)
            if s["pants_grad_top"] is not None:
                g = cairo.LinearGradient(0, hip[1], 0, ank[1])
                g.add_color_stop_rgb(0.0, *s["pants_grad_top"])
                g.add_color_stop_rgb(0.45, *col)
                g.add_color_stop_rgb(1.0, *s["pants_sh"])
                ctx.set_source(g)
            else:
                ctx.set_source_rgb(*col)
            ctx.fill()
            ctx.restore()

        shoe_ang = float(p.get("shoe_ang" + side, 0.0))

        def shoe_path():
            ctx.save()
            ctx.translate(ank[0], ank[1] + 2)
            ctx.scale(face, 1.0)
            ctx.rotate(math.radians(shoe_ang))
            pts = [
                (-16, H_sh * 0.55), (-18, -2), (-10, -H_sh * 0.52),
                (L_sh * 0.45, -H_sh * 0.52), (L_sh - 10, -2),
                (L_sh - 8, H_sh * 0.55), (0, H_sh * 0.60)
            ]
            smooth_closed(ctx, pts, 0.18)
            ctx.restore()

        shaded_fill(ctx, shoe_path, sc, s["shoes_sh"], light_off=(-4, -4))

    def draw_pelvis(self, ctx, sk, p):
        s = self.s
        sp = sk["spine"]
        hw = sk["hw"]
        if s["pants_style"] == "shorts":
            pts = [
                sp(-hw * 0.44, 0.26), sp(hw * 0.44, 0.26),
                sp(hw * 0.72, -0.22), sp(-hw * 0.72, -0.22)
            ]
            ctx.save()
            smooth_closed(ctx, [tuple(q) for q in pts], 0.10)
            ctx.set_source_rgb(*s["pants"])
            ctx.fill_preserve()
            ctx.clip()
            pL = sp(-hw * 0.78, -0.12)
            pR = sp(hw * 0.78, -0.12)
            ctx.set_line_width(9.0)
            ctx.set_source_rgb(*hx("#FFB703"))
            ctx.move_to(pL[0], pL[1])
            ctx.line_to(pR[0], pR[1])
            ctx.stroke()
            pL2 = sp(-hw * 0.78, -0.19)
            pR2 = sp(hw * 0.78, -0.19)
            ctx.set_line_width(6.0)
            ctx.set_source_rgb(*hx("#E6152B"))
            ctx.move_to(pL2[0], pL2[1])
            ctx.line_to(pR2[0], pR2[1])
            ctx.stroke()
            ctx.restore()
            return

        pts = [
            sp(-hw * 0.50, 0.16), sp(hw * 0.50, 0.16),
            sp(hw * 0.50, -0.06), sp(0, -0.12), sp(-hw * 0.50, -0.06)
        ]
        smooth_closed(ctx, [tuple(q) for q in pts], 0.15)
        ctx.set_source_rgb(*s["pants"])
        ctx.fill()

    def torso_pts(self, sk, p):
        s = self.s
        sp = sk["spine"]
        sw = sk["sw"]
        hw = sk["hw"]
        ww = s["waistW"] * (1.0 - 0.10 * abs(p["body_turn"]))
        hem = -0.02
        bt = p["body_turn"] * 10.0
        hb = s["hunch"] * 95.0  # Dorsal hump bulge on the back when hunched (`2. Martha`)
        return [
            sp(-hw * 0.52 + bt, hem),
            sp(-ww * 0.53 + bt - hb * 0.35, 0.42),
            sp(-sw * 0.48 + bt - hb * 0.85, 0.80),
            sp(-sw * 0.32 + bt - hb * 0.55, 0.98),
            sp(0.0 + bt, 1.03),
            sp(sw * 0.32 + bt, 0.98),
            sp(sw * 0.48 + bt, 0.80),
            sp(ww * 0.53 + bt, 0.42),
            sp(hw * 0.52 + bt, hem),
            sp(0.0 + bt, hem - 0.04),
        ]

    def draw_torso(self, ctx, sk, p):
        s = self.s
        pts = [tuple(q) for q in self.torso_pts(sk, p)]

        if s["sleeve"] == "tank":
            shaded_fill(ctx, lambda: smooth_closed(ctx, pts, 0.15), s["skin"], s["skin_sh"], light_off=(-8, -6))
            ctx.save()
            smooth_closed(ctx, pts, 0.15)
            ctx.clip()
            sp = sk["spine"]
            c_top = sp(0, 1.05)
            c_mid = sp(0, 0.60)
            ctx.move_to(c_top[0] - 85, c_top[1] - 25)
            ctx.line_to(c_top[0] + 85, c_top[1] - 25)
            ctx.line_to(c_mid[0] + 85, c_mid[1] - 18)
            ctx.curve_to(c_mid[0] + 25, c_mid[1] + 26, c_mid[0] - 25, c_mid[1] + 26, c_mid[0] - 85, c_mid[1] - 18)
            ctx.close_path()
            ctx.set_source_rgb(*s["shirt"])
            ctx.fill()
            ctx.restore()
            return

        shaded_fill(ctx, lambda: smooth_closed(ctx, pts, 0.16), s["shirt"], s["shirt_sh"], light_off=(-10, -8))

        sp = sk["spine"]
        c = sp(p["body_turn"] * 6 + p["turn"] * 3, 0.99)
        neck_r = s["headW"] * s["neckW"]
        # Recessed dark collar opening (back wall behind neck)
        ellipse(ctx, c[0], c[1] + 1, neck_r * 1.42, 12, sk["spine_ang"])
        ctx.set_source_rgb(*s["shirt_sh"])
        ctx.fill()

    def draw_neck(self, ctx, sk, p):
        s = self.s
        a = sk["chest"] + rot(v2(0, 6), sk["neck_ang"])
        b = sk["neck_top"] + rot(v2(0, -10), sk["neck_ang"])
        capsule(ctx, a, b, s["headW"] * s["neckW"])
        ctx.set_source_rgb(*s["skin_sh"])
        ctx.fill()

        # Front shirt collar lip overlapping the lower neck so the neck sits INSIDE the shirt!
        if s["sleeve"] != "tank":
            sp = sk["spine"]
            c = sp(p["body_turn"] * 6 + p["turn"] * 3, 0.96)
            rx = s["headW"] * s["neckW"] * 1.52
            ctx.save()
            ctx.translate(c[0], c[1] + 2)
            ctx.rotate(sk["spine_ang"])
            ctx.move_to(-rx, 0)
            ctx.curve_to(-rx * 0.5, 13, rx * 0.5, 13, rx, 0)
            ctx.line_to(rx * 1.15, 22)
            ctx.line_to(-rx * 1.15, 22)
            ctx.close_path()
            ctx.set_source_rgb(*s["shirt"])
            ctx.fill()
            ctx.restore()

    def draw_tee_sleeve(self, ctx, sk, p, side, is_near=False):
        s = self.s
        sh, el, wr, hand_ang, sg = self.arm_pts(sk, p, side)
        d = el - sh
        L = float(np.hypot(*d)) or 1.0
        u = d / L
        n = v2(-u[1], u[0])
        # Long tapered rounded-rectangle sleeve: tucked smoothly inside shoulder top, NO corner bump!
        len_sl = s["uarm"] * 0.62
        r0 = s["armW0"] * 0.42
        r1 = s["armW0"] * 0.70
        p0 = sh + u * 6.0
        p1 = sh + u * len_sl
        pts = [
            p0 + u * 4.0 - n * (r0 * 0.85),
            p0 + u * (len_sl * 0.28) - n * (r0 * 1.10),
            p1 - u * 4.0 - n * r1,
            p1 + u * 5.0,
            p1 - u * 4.0 + n * r1,
            p0 + u * (len_sl * 0.28) + n * (r0 * 1.10),
            p0 + u * 4.0 + n * (r0 * 0.85),
            p0 - u * (r0 * 0.25),
        ]
        smooth_closed(ctx, [tuple(q) for q in pts], 0.22)
        ctx.set_source_rgb(*s["sleeve_col"])
        ctx.fill()

    def draw_arm_limb(self, ctx, sk, p, side, back=False, part="all"):
        s = self.s
        sh, el, wr, hand_ang, sg = self.arm_pts(sk, p, side)
        skin = s["skin_sh"] if back else s["skin"]
        w0, w1 = s["armW0"], s["armW1"]

        if s["sleeve"] == "long":
            arm_col = s["shirt_sh"] if back else light(s["shirt"], 0.22)
            shaded_fill(ctx, lambda: path_noodle(ctx, sh, el, wr, w0 * 1.15, w1 * 1.12), arm_col, s["shirt_sh"], light_off=(-5, -5))
            self.draw_hand(ctx, wr, hand_ang, p["hand" + side], skin, sg)
        else:
            p_root = sh + (el - sh) * 0.36 if s["sleeve"] == "tee" else sh
            w_root = w0 * 0.88 if s["sleeve"] == "tee" else w0
            if part == "upper":
                w_el = (w_root + w1) * 0.55
                shaded_fill(ctx, lambda: capsule(ctx, p_root, el, w_el * 0.5), skin, s["skin_sh"], light_off=(-5, -5))
                return
            if part == "forearm":
                w_el = (w_root + w1) * 0.55
                shaded_fill(ctx, lambda: capsule(ctx, el, wr, (w_el + w1) * 0.25), skin, s["skin_sh"], light_off=(-5, -5))
                self.draw_hand(ctx, wr, hand_ang, p["hand" + side], skin, sg)
                return
            shaded_fill(ctx, lambda: path_noodle(ctx, p_root, el, wr, w_root, w1), skin, s["skin_sh"], light_off=(-5, -5))

            if p.get("xray_arm") == side:
                self._draw_arm_bones(ctx, sh, el, wr)

            self.draw_hand(ctx, wr, hand_ang, p["hand" + side], skin, sg)

    def _draw_arm_bones(self, ctx, sh, el, wr):
        ctx.save()
        ctx.set_source_rgba(1.0, 0.96, 0.98, 0.94)
        for a, b in [(sh + (el - sh) * 0.16, el - (el - sh) * 0.12),
                     (el + (wr - el) * 0.14, wr - (wr - el) * 0.14)]:
            capsule(ctx, a, b, 4.2)
            ctx.fill()
            for ep in (a, b):
                for off in (-3.5, 3.5):
                    ctx.new_sub_path()
                    ctx.arc(ep[0] + off, ep[1] + off * 0.5, 4.6, 0, 2 * math.pi)
                    ctx.fill()
        ctx.restore()

    def draw_hand(self, ctx, wr, ang, pose, col, sg):
        a = math.atan2(math.cos(ang), math.sin(ang))
        ctx.save()
        ctx.translate(wr[0], wr[1])
        ctx.rotate(a)
        ctx.scale(1.0, -sg)
        dark = warm_shade(col, 0.28)

        def fingers(spec):
            for (x0, y0, angd, ln, w) in spec:
                aa = math.radians(angd)
                p0 = v2(x0, y0)
                p1 = p0 + v2(math.cos(aa), math.sin(aa)) * ln
                capsule(ctx, p0, p1, w / 2.0)

        ctx.new_path()
        ellipse(ctx, 9, 0, 13, 12)
        ctx.set_source_rgb(*col)
        ctx.fill()

        if pose == "open":
            for spec in [(14, -8, -28, 15, 7.5), (17, -3, -8, 17, 7.5), (17, 3, 8, 16, 7.5), (14, 8, 24, 13, 7.0), (6, -9, -68, 12, 8.0)]:
                ctx.new_path(); fingers([spec]); ctx.set_source_rgb(*col); ctx.fill()
        elif pose == "fist" or pose == "grip":
            ellipse(ctx, 12, 0, 13, 12.5)
            ctx.set_source_rgb(*col); ctx.fill()
            for yk in (-6, 0, 6):
                ctx.new_sub_path(); ctx.arc(20, yk, 4.8, 0, 2 * math.pi); ctx.fill()
            ctx.set_line_width(2.2); ctx.set_source_rgb(*dark)
            ctx.arc(10, -3, 6.5, 0.2 * math.pi, 1.1 * math.pi); ctx.stroke()
        elif pose == "pinch_fry":
            ctx.save()
            ctx.rotate(math.radians(38))
            capsule(ctx, v2(10, 0), v2(38, 14), 3.8)
            ctx.set_source_rgb(*hx("#FFD60A"))
            ctx.fill()
            ctx.restore()
            ellipse(ctx, 12, 0, 12.5, 11.5)
            ctx.set_source_rgb(*col); ctx.fill()
        else:
            for spec in [(14, -6, 2, 13, 7.5), (15, 0, 8, 14, 7.5), (14, 6, 14, 12, 7.2), (7, -8, -42, 10, 7.8)]:
                ctx.new_path(); fingers([spec]); ctx.set_source_rgb(*col); ctx.fill()

        ctx.restore()

    def head_path(self, ctx, W, H):
        s = self.s
        n = s["head_n"]
        cheek_b = s["cheek_bulge"]
        jaw_t = s["jaw_taper"]
        brow_t = s["brow_taper"]
        pts = []
        for i in range(44):
            t = 2 * math.pi * i / 44
            c, s_ = math.cos(t), math.sin(t)
            x = (W / 2.0) * math.copysign(abs(c) ** (2.0 / n), c)
            y = (H / 2.0) * math.copysign(abs(s_) ** (2.0 / n), s_)
            yn = y / (H / 2.0)
            if yn > 0:
                x *= 1.0 + cheek_b * math.sin(yn * math.pi) - jaw_t * (yn ** 2.1)
            else:
                x *= 1.0 - brow_t * ((-yn) ** 1.8)
            pts.append((x, y))
        smooth_closed(ctx, pts, 0.16)

    def draw_head(self, ctx, sk, p):
        s = self.s
        W, H = s["headW"], s["headH"]
        c = sk["head_c"]
        turn = max(-1.0, min(1.0, p["turn"]))
        ctx.save()
        ctx.translate(c[0], c[1])
        ctx.rotate(sk["head_ang"])
        fx = turn * W * 0.17

        # Head-local back hair for bowl bob (F1740 Mateo: close-fitting vertical sides + tall round crown!)
        if s["hair_style"] == "bowl":
            pts_back = [
                (-W * 0.50, H * 0.38), (-W * 0.52, -H * 0.25), (0, -H * 0.72),
                (W * 0.52, -H * 0.25), (W * 0.50, H * 0.38)
            ]
            smooth_closed(ctx, pts_back, 0.15)
            ctx.set_source_rgb(*s["hair_sh"])
            ctx.fill()

        for side in (-1, 1):
            vis = 1.0 - max(0.0, side * turn) * 1.8
            if vis <= 0.08:
                continue
            ex = side * W * 0.48 - turn * W * 0.08
            ellipse(ctx, ex, H * 0.07, W * 0.105 * min(1.0, vis + 0.3), W * 0.125)
            ctx.set_source_rgb(*s["skin_sh"]); ctx.fill()
            ellipse(ctx, ex - side * 1.5, H * 0.08, W * 0.048 * min(1.0, vis + 0.3), W * 0.062)
            ctx.set_source_rgb(*s["nose_col"]); ctx.fill()
            if s["earring"]:
                ctx.new_sub_path(); ctx.arc(ex, H * 0.07 + W * 0.13, 4.0, 0, 2 * math.pi)
                ctx.set_source_rgb(*hx(s["earring"])); ctx.fill()

        shaded_fill(ctx, lambda: self.head_path(ctx, W, H), s["skin"], s["skin_sh"],
                    light_off=(-9 + turn * 7, -7))

        if s["blush"] is not None:
            for side in (-1, 1):
                bx = fx + side * W * 0.26 * (1.0 - 0.28 * side * turn)
                ellipse(ctx, bx, H * 0.15, W * 0.088, W * 0.052)
                ctx.set_source_rgba(s["blush"][0], s["blush"][1], s["blush"][2], 0.68)
                ctx.fill()

        self.draw_eyes(ctx, p, W, H, fx, turn)

        nx = fx + turn * W * 0.07
        if s["nose_style"] == "tall":
            ellipse(ctx, nx, H * 0.13, W * 0.042, W * 0.068)
        else:
            ellipse(ctx, nx, H * 0.14, W * 0.065, W * 0.045)
        ctx.set_source_rgb(*s["nose_col"])
        ctx.fill()

        self.draw_mouth(ctx, p, W, H, fx + turn * W * 0.03)

        if s["glasses"]:
            ctx.set_line_width(3.6)
            ctx.set_source_rgb(*hx(s["glasses"]))
            for side in (-1, 1):
                ex = fx + side * W * 0.19 * (1.0 - 0.25 * side * turn)
                ellipse(ctx, ex, H * 0.01, W * 0.135, W * 0.105)
                ctx.stroke()
            ctx.move_to(fx - W * 0.05, -H * 0.01)
            ctx.line_to(fx + W * 0.05, -H * 0.01)
            ctx.stroke()

        self.draw_hair(ctx, sk, p, layer="front", local=True)
        ctx.restore()

    def draw_eyes(self, ctx, p, W, H, fx, turn):
        s = self.s
        open_ = max(0.0, min(1.0, p["lid"])) * p["blink"]
        style = p["eyes"] or s["eye_style"]
        lx, ly = p["lookX"], p["lookY"]

        for side in (-1, 1):
            sq = 1.0 - 0.30 * max(0.0, side * turn)
            ex = fx + side * W * 0.195 * (1.0 - 0.25 * side * turn)
            ey = H * 0.01
            brow_raise = p["browL"] if side < 0 else p["browR"]

            if style == "sclera":
                rx, ry = W * 0.088 * sq, W * 0.095
                ctx.save()
                ellipse(ctx, ex, ey, rx, ry)
                ctx.clip()
                ellipse(ctx, ex, ey, rx, ry)
                ctx.set_source_rgb(1, 1, 1)
                ctx.fill()
                ix = ex + lx * rx * 0.45
                iy = ey + ly * ry * 0.35 + ry * 0.06
                ellipse(ctx, ix, iy, W * 0.062 * sq, W * 0.070)
                ctx.set_source_rgb(*s["eye"])
                ctx.fill()
                lid_h = (1.0 - open_) * 2.0 * ry
                if lid_h > 0.5:
                    ctx.rectangle(ex - rx - 2, ey - ry - 2, 2 * rx + 4, lid_h + 2)
                    ctx.set_source_rgb(*s["skin_sh"])
                    ctx.fill()
                ctx.restore()
            else:
                rx, ry = W * 0.072 * sq, W * 0.052
                bx = ex + lx * 3.0
                by = ey + ly * 2.5
                if open_ < 0.28:
                    ctx.set_line_width(4.0)
                    ctx.set_line_cap(cairo.LINE_CAP_ROUND)
                    ctx.set_source_rgb(*s["eye"])
                    ctx.move_to(bx - rx, by)
                    ctx.curve_to(bx - rx * 0.3, by + 5, bx + rx * 0.3, by + 5, bx + rx, by)
                    ctx.stroke()
                else:
                    ctx.save()
                    ellipse(ctx, bx, by, rx, ry, ang=side * 0.10)
                    ctx.set_source_rgb(*s["eye"])
                    ctx.fill()
                    ctx.restore()
                    if p.get("tears"):
                        tx = bx + side * rx * 0.85
                        ty = by + ry * 0.65
                        ellipse(ctx, tx, ty, 3.4, 2.4, ang=side * 0.3)
                        ctx.set_source_rgb(1, 1, 1)
                        ctx.fill()

            bt = p["browTilt"]
            by0 = ey - W * 0.155 - brow_raise * 6.0
            inner = v2(ex - side * W * 0.080 * sq, by0 - bt * 6.0)
            outer = v2(ex + side * W * 0.080 * sq, by0 + bt * 3.0 + 1.0)
            capsule(ctx, inner, outer, W * s["brow_w"])
            ctx.set_source_rgb(*s["brow"])
            ctx.fill()

    def draw_mouth(self, ctx, p, W, H, mx):
        my = H * 0.27
        o = max(0.0, p["mOpen"])
        sm = p["mSmile"]
        w = W * 0.095 * p["mWide"]
        dark = hx("#6A1232")
        if o < 0.08:
            ctx.set_line_width(3.8)
            ctx.set_line_cap(cairo.LINE_CAP_ROUND)
            ctx.set_source_rgb(*dark)
            ctx.move_to(mx - w, my - sm * 3.0)
            ctx.curve_to(mx - w * 0.3, my + sm * 7.0, mx + w * 0.3, my + sm * 7.0, mx + w, my - sm * 3.0)
            ctx.stroke()
            return
        rx = w * 0.85
        ry = max(4.5, o * W * 0.11)
        ctx.save()
        ellipse(ctx, mx, my + 2, rx, ry)
        ctx.clip()
        ellipse(ctx, mx, my + 2, rx, ry)
        ctx.set_source_rgb(*dark)
        ctx.fill()
        ellipse(ctx, mx, my + 2 + ry * 0.65, rx * 0.75, ry * 0.55)
        ctx.set_source_rgb(*hx("#E63956"))
        ctx.fill()
        ctx.restore()

    def draw_hair(self, ctx, sk, p, layer="front", local=False):
        s = self.s
        st = s["hair_style"]
        W, H = s["headW"], s["headH"]
        turn = max(-1.0, min(1.0, p["turn"]))
        hc, hsh, hh = s["hair"], s["hair_sh"], s["hair_hi"]
        sway = -p["head_vel"] * 0.05
        if not local:
            c = sk["head_c"]
            ctx.save()
            ctx.translate(c[0], c[1])
            ctx.rotate(sk["head_ang"])
        sh = -turn * W * 0.06

        if layer == "back":
            if st == "lush_wave":
                # Sleek round top dome + wavy lower shoulder lobes (F0106 Aria!)
                ctx.save()
                ctx.rotate(sway)
                ellipse(ctx, 0, -H * 0.08, W * 0.56, H * 0.65)
                ctx.set_source_rgb(*hc)
                ctx.fill()
                pts_wave = [
                    (-W * 0.56, -H * 0.06), (W * 0.56, -H * 0.06),
                    (W * 0.76, H * 0.36), (W * 0.54, H * 0.66),
                    (-W * 0.54, H * 0.66), (-W * 0.76, H * 0.36)
                ]
                smooth_closed(ctx, pts_wave, 0.18)
                ctx.set_source_rgb(*hc)
                ctx.fill()
                pts_in = [
                    (-W * 0.50, H * 0.10), (W * 0.50, H * 0.10),
                    (W * 0.44, H * 0.62), (-W * 0.44, H * 0.62)
                ]
                smooth_closed(ctx, pts_in, 0.18)
                ctx.set_source_rgb(*hsh)
                ctx.fill()
                ctx.restore()
            elif st == "bun":
                ctx.new_sub_path()
                ctx.arc(sh - W * 0.22, -H * 0.58, W * 0.22, 0, 2 * math.pi)
                ctx.set_source_rgb(*hc)
                ctx.fill()
            elif st == "pony":
                pts = [
                    (-W * 0.54, -H * 0.10), (W * 0.52, -H * 0.10),
                    (W * 0.56, H * 0.48), (-W * 0.56, H * 0.48)
                ]
                smooth_closed(ctx, pts, 0.18)
                ctx.set_source_rgb(*hsh)
                ctx.fill()
            if not local:
                ctx.restore()
            return

        # ---------------- Front Hair (head-local) ----------------
        if st == "lush_wave":
            ctx.new_sub_path()
            ctx.arc(0, -H * 0.06, W * 0.54, math.pi, 2 * math.pi)
            ctx.line_to(W * 0.44, -H * 0.16)
            ctx.curve_to(W * 0.22, -H * 0.34, -W * 0.12, -H * 0.16, -W * 0.48, -H * 0.12)
            ctx.close_path()
            ctx.set_source_rgb(*hc)
            ctx.fill()
            if s["accessory"] == "clip":
                ctx.save()
                ctx.translate(W * 0.42, -H * 0.10)
                ctx.rotate(-0.35)
                capsule(ctx, v2(-9, 0), v2(9, 0), 4.2)
                ctx.set_source_rgb(*hx("#D946EF"))
                ctx.fill()
                ctx.restore()
        elif st == "bowl":
            ctx.new_sub_path()
            ctx.move_to(-W * 0.50, H * 0.04)
            ctx.curve_to(-W * 0.52, -H * 0.52, -W * 0.32, -H * 0.76, 0, -H * 0.76)
            ctx.curve_to(W * 0.32, -H * 0.76, W * 0.52, -H * 0.52, W * 0.50, H * 0.04)
            ctx.line_to(W * 0.40, -H * 0.18)
            ctx.line_to(W * 0.18, -H * 0.16)
            ctx.line_to(W * 0.14, -H * 0.28)
            ctx.line_to(W * 0.08, -H * 0.16)
            ctx.line_to(-W * 0.14, -H * 0.18)
            ctx.line_to(-W * 0.18, -H * 0.29)
            ctx.line_to(-W * 0.24, -H * 0.18)
            ctx.line_to(-W * 0.42, -H * 0.20)
            ctx.close_path()
            ctx.set_source_rgb(*hc)
            ctx.fill()
        elif st == "bun":
            pts = [
                (-W * 0.52, H * 0.02), (-W * 0.52, -H * 0.36), (-W * 0.15, -H * 0.58),
                (W * 0.28, -H * 0.54), (W * 0.50, -H * 0.26), (W * 0.46, -H * 0.08),
                (W * 0.22, -H * 0.34), (-W * 0.16, -H * 0.22), (-W * 0.38, -H * 0.10)
            ]
            smooth_closed(ctx, pts, 0.16)
            ctx.set_source_rgb(*hc)
            ctx.fill()
        elif st == "cap":
            bangs = [
                (-W * 0.46, -H * 0.10), (-W * 0.30, -H * 0.42), (W * 0.35, -H * 0.42),
                (W * 0.48, -H * 0.05), (W * 0.26, -H * 0.22), (0, -H * 0.18), (-W * 0.26, -H * 0.22)
            ]
            smooth_closed(ctx, bangs, 0.16)
            ctx.set_source_rgb(*hx("#6E24B8"))
            ctx.fill()
            dome = [
                (-W * 0.38, -H * 0.28), (-W * 0.18, -H * 0.66), (W * 0.38, -H * 0.60),
                (W * 0.58, -H * 0.16), (W * 0.20, -H * 0.24)
            ]
            smooth_closed(ctx, dome, 0.16)
            ctx.set_source_rgb(*hc)
            ctx.fill()
            capsule(ctx, v2(W * 0.28, -H * 0.24), v2(W * 0.66, H * 0.08), 8.0)
            ctx.set_source_rgb(*hsh)
            ctx.fill()
        elif st == "pony":
            ctx.new_sub_path()
            ctx.move_to(-W * 0.52, H * 0.04)
            ctx.curve_to(-W * 0.54, -H * 0.44, -W * 0.28, -H * 0.64, 0, -H * 0.64)
            ctx.curve_to(W * 0.30, -H * 0.64, W * 0.54, -H * 0.42, W * 0.52, H * 0.04)
            ctx.line_to(W * 0.36, -H * 0.18)
            ctx.line_to(W * 0.28, -H * 0.32)
            ctx.line_to(W * 0.20, -H * 0.18)
            ctx.line_to(-W * 0.18, -H * 0.18)
            ctx.line_to(-W * 0.26, -H * 0.32)
            ctx.line_to(-W * 0.34, -H * 0.18)
            ctx.close_path()
            ctx.set_source_rgb(*hc)
            ctx.fill()
            for cy_cl in (-H * 0.18, -H * 0.11):
                capsule(ctx, v2(-W * 0.44, cy_cl), v2(-W * 0.30, cy_cl), 3.0)
                ctx.set_source_rgb(*hx("#FFD166"))
                ctx.fill()
        elif st == "spiky":
            pts = [
                (-W * 0.54, H * 0.02), (-W * 0.72, -H * 0.22), (-W * 0.48, -H * 0.34),
                (-W * 0.64, -H * 0.62), (-W * 0.28, -H * 0.56), (-W * 0.18, -H * 0.86),
                (0.0, -H * 0.66), (W * 0.18, -H * 0.86), (W * 0.28, -H * 0.56),
                (W * 0.64, -H * 0.62), (W * 0.48, -H * 0.34), (W * 0.72, -H * 0.22),
                (W * 0.54, H * 0.02), (W * 0.36, -H * 0.20), (W * 0.16, -H * 0.12),
                (0.0, -H * 0.26), (-W * 0.16, -H * 0.12), (-W * 0.36, -H * 0.20)
            ]
            smooth_closed(ctx, pts, 0.06)
            ctx.set_source_rgb(*hc)
            ctx.fill()
        elif st == "hero_curl":
            pts = [
                (-W * 0.50, -H * 0.04), (-W * 0.54, -H * 0.42), (-W * 0.22, -H * 0.66),
                (W * 0.24, -H * 0.68), (W * 0.54, -H * 0.40), (W * 0.50, -H * 0.04),
                (W * 0.38, -H * 0.28), (W * 0.04, -H * 0.30), (-W * 0.06, -H * 0.06),
                (-W * 0.18, -H * 0.14), (-W * 0.14, -H * 0.32), (-W * 0.40, -H * 0.28)
            ]
            smooth_closed(ctx, pts, 0.14)
            ctx.set_source_rgb(*hc)
            ctx.fill()
        elif st == "wild_scientist":
            pts = [
                (-W * 0.54, H * 0.06), (-W * 0.78, -H * 0.06), (-W * 0.62, -H * 0.28),
                (-W * 0.76, -H * 0.54), (-W * 0.40, -H * 0.60), (-W * 0.22, -H * 0.80),
                (0.0, -H * 0.68), (W * 0.24, -H * 0.82), (W * 0.42, -H * 0.58),
                (W * 0.76, -H * 0.52), (W * 0.62, -H * 0.26), (W * 0.78, -H * 0.04),
                (W * 0.54, H * 0.06), (W * 0.44, -H * 0.26), (0.0, -H * 0.36), (-W * 0.44, -H * 0.26)
            ]
            smooth_closed(ctx, pts, 0.14)
            ctx.set_source_rgb(*hc)
            ctx.fill()
        elif st == "parted_neat":
            pts = [
                (-W * 0.48, -H * 0.02), (-W * 0.52, -H * 0.42), (-W * 0.18, -H * 0.64),
                (W * 0.24, -H * 0.62), (W * 0.52, -H * 0.38), (W * 0.48, -H * 0.02),
                (W * 0.34, -H * 0.30), (-W * 0.12, -H * 0.38), (-W * 0.38, -H * 0.22)
            ]
            smooth_closed(ctx, pts, 0.15)
            ctx.set_source_rgb(*hc)
            ctx.fill()

        if not local:
            ctx.restore()

    def draw_prop(self, ctx, sk, p):
        s = self.s
        prop = p.get("prop")

        # 1. Radiant Chest/Belly Glow & 4-Point Sparkles (F0106 Aria!)
        glow = float(p.get("chest_glow", 0.0))
        if glow > 0.05:
            sp = sk["spine"]
            gc = sp(0, 0.16)
            ctx.save()
            for k in range(12):
                ang = k * math.pi / 6.0 + p.get("time_s", 0.0) * 0.4
                ctx.save()
                ctx.translate(gc[0], gc[1])
                ctx.rotate(ang)
                ctx.move_to(0, -14)
                ctx.line_to(145 * glow, -28)
                ctx.line_to(145 * glow, 28)
                ctx.line_to(0, 14)
                ctx.close_path()
                rg_ray = cairo.LinearGradient(0, 0, 145 * glow, 0)
                rg_ray.add_color_stop_rgba(0, 1, 1, 1, 0.34 * glow)
                rg_ray.add_color_stop_rgba(1, 1, 1, 1, 0.0)
                ctx.set_source(rg_ray)
                ctx.fill()
                ctx.restore()
            rg = cairo.RadialGradient(gc[0], gc[1], 8, gc[0], gc[1], 120 * glow)
            rg.add_color_stop_rgba(0.0, 1.0, 1.0, 1.0, 0.96 * glow)
            rg.add_color_stop_rgba(0.45, 0.82, 0.98, 1.0, 0.58 * glow)
            rg.add_color_stop_rgba(1.0, 0.82, 0.98, 1.0, 0.0)
            ctx.arc(gc[0], gc[1], 120 * glow, 0, 2 * math.pi)
            ctx.set_source(rg)
            ctx.fill()
            for sx, sy, sr in [(-42, -32, 8), (38, -22, 9), (-28, 38, 7), (32, 44, 8), (0, -56, 7), (16, 18, 6)]:
                draw_star4(ctx, gc[0] + sx, gc[1] + sy, sr * glow)
            ctx.restore()

        # 2. Walking Cane (F1189 Martha!)
        if prop == "cane":
            sh, el, wr, ha, sg = self.arm_pts(sk, p, "R")
            top = wr + v2(10, 4)
            ctx.save()
            ctx.set_line_cap(cairo.LINE_CAP_ROUND)
            ctx.set_line_width(11.0)
            ctx.set_source_rgb(*hx("#C9184A"))
            ctx.move_to(top[0], top[1])
            ctx.line_to(top[0] - 14, -4)
            ctx.stroke()
            ctx.move_to(top[0] - 22, top[1] + 2)
            ctx.curve_to(top[0] - 18, top[1] - 16, top[0] + 10, top[1] - 16, top[0] + 10, top[1] + 2)
            ctx.stroke()
            ctx.restore()
            self.draw_hand(ctx, wr, ha, p["handR"], s["skin"], sg)

        # 3. French Fries Carton (F2404 Toby: held in near right hand `R`!)
        elif prop == "fries":
            sh, el, wr, ha, sg = self.arm_pts(sk, p, "R")
            ctx.save()
            ctx.translate(wr[0] - 12, wr[1] - 14)
            ctx.rotate(math.radians(-20))
            for fx_i, fh_i in [(-14, 24), (-7, 30), (0, 28), (7, 32), (14, 25)]:
                capsule(ctx, v2(fx_i, -8), v2(fx_i, -fh_i), 3.6)
                ctx.set_source_rgb(*hx("#FFD60A"))
                ctx.fill()
            pts_box = [(-18, -10), (18, -10), (14, 26), (-14, 26)]
            smooth_closed(ctx, pts_box, 0.08)
            ctx.set_source_rgb(*hx("#E63946"))
            ctx.fill()
            ctx.arc(0, 8, 9.5, 0, 2 * math.pi)
            ctx.set_source_rgb(1, 1, 1)
            ctx.fill()
            ctx.arc(-2.5, 7, 3.5, 0, 2 * math.pi)
            ctx.arc(2.5, 7, 3.5, 0, 2 * math.pi)
            ctx.set_source_rgb(*hx("#E63946"))
            ctx.fill()
            ctx.restore()
            self.draw_hand(ctx, wr, ha, p["handR"], s["skin"], sg)

        # 4. 3D Two-Tone Purple Dumbbell (F1944 Zara: held in near left hand `L`!)
        elif prop == "dumbbell":
            sh, el, wr, ha, sg = self.arm_pts(sk, p, "L")
            c = wr + dirv(ha) * 14
            ctx.save()
            ctx.translate(c[0], c[1])
            ctx.rotate(math.radians(-12))
            ellipse(ctx, 20, -4, 21, 18)
            ctx.set_source_rgb(*hx("#8338EC"))
            ctx.fill()
            capsule(ctx, v2(-16, 4), v2(20, -4), 6.5)
            ctx.set_source_rgb(*hx("#3B0764"))
            ctx.fill()
            self.draw_hand(ctx, v2(-2, 1), 0.0, "fist", s["skin"], sg)
            ellipse(ctx, -16, 4, 22, 19)
            ctx.set_source_rgb(*hx("#B565F8"))
            ctx.fill()
            ellipse(ctx, -16, 4, 9, 8)
            ctx.set_source_rgb(*hx("#3B0764"))
            ctx.fill()
            ctx.restore()


def render_clip(char, tl, out_path, bg=("#FFB000", "#FFE45C"), W=720, H=1280, ground=1120,
                cam=(1.0, 1.05), char_scale=1.0, char_x=360, label=None, frames=None):
    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    surf = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H)
    ctx = cairo.Context(surf)
    proc = None
    if out_path.endswith(".mp4"):
        proc = subprocess.Popen([
            FFMPEG, "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "bgra",
            "-s", f"{W}x{H}", "-r", "30", "-i", "-", "-c:v", "libx264", "-pix_fmt", "yuv420p",
            "-crf", "16", "-preset", "fast", out_path
        ], stdin=subprocess.PIPE)
    c0, c1 = hx(bg[0]), hx(bg[1])
    rng = frames if frames is not None else range(tl.n)
    stills = []
    for f in rng:
        p = tl.pose(f)
        ctx.save()
        g = cairo.LinearGradient(0, 0, 0, H)
        g.add_color_stop_rgb(0, *c0)
        g.add_color_stop_rgb(1, *c1)
        ctx.set_source(g)
        ctx.paint()

        k = cam[0] + (cam[1] - cam[0]) * (f / max(1, tl.n - 1))
        ctx.translate(W / 2.0, H * 0.58)
        ctx.scale(k, k)
        ctx.translate(-W / 2.0, -H * 0.58)
        ctx.translate(char_x, ground)
        ctx.scale(char_scale, char_scale)
        char.draw(ctx, p)
        ctx.restore()

        if label:
            ctx.select_font_face("Sans", cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD)
            ctx.set_font_size(24)
            ctx.set_source_rgba(1, 1, 1, 0.90)
            ctx.move_to(24, 46)
            ctx.show_text(label)
        surf.flush()
        if proc:
            proc.stdin.write(bytes(surf.get_data()))
        else:
            arr = np.frombuffer(surf.get_data(), np.uint8).reshape(H, W, 4)[:, :, :3].copy()
            stills.append(arr)
    if proc:
        proc.stdin.close()
        proc.wait()
    return stills
