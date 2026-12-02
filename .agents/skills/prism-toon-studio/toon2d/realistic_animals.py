#!/usr/bin/env python3
"""
Reusable Realistic 2D Stylized Animals Library (Prestige 2D / Spirit-Style Anatomy + Muybridge Biomechanics).
ZERO childish features (no kawaii dot eyes, no pink cheek blush, no cartoon smiles, no bulbous cream muzzles).
Supports:
  - Coats: "bay" (thoroughbred chestnut-bay with dark points), "palomino" (golden thoroughbred), "dapple" (silver-dapple thoroughbred)
  - Poses: stand, graze, rear/buck, and continuous 4-beat Muybridge transverse gallop (Catmull-Rom 8-keyframe spline)
"""
import math
import cairo
import numpy as np
from toon2d.kurzlab import hx, ellipse

INK_RGB = np.array([0x1B, 0x10, 0x16], dtype=np.float32)

HORSE_COATS = {
    "bay": {
        "base": "#8E3D1C", "mid_sh": "#6B2A11", "deep_sh": "#491908",
        "hi": "#BA6236", "sheen": "#D98A5C", "point": "#27140D",
        "mane": "#1B0E0A", "mane_hi": "#42241B",
        "hoof": "#1C181A", "hoof_hi": "#4A4347", "blaze": "#F4EDE4",
    },
    "palomino": {
        "base": "#C98D3A", "mid_sh": "#9E6A23", "deep_sh": "#734912",
        "hi": "#E4B263", "sheen": "#F5D293", "point": "#7A5220",
        "mane": "#F2E6CC", "mane_hi": "#FFF9EB",
        "hoof": "#3D3530", "hoof_hi": "#6E625A", "blaze": "#FFFDF7",
    },
    "dapple": {
        "base": "#9BA5B4", "mid_sh": "#737F91", "deep_sh": "#4D5766",
        "hi": "#C3CCD8", "sheen": "#E2E8F0", "point": "#374151",
        "mane": "#2D3748", "mane_hi": "#4A5568",
        "hoof": "#1F242B", "hoof_hi": "#4A525E", "blaze": "#F8FAFC",
    },
}

# 8-Keyframe Muybridge Foreleg Cycle: (a1_upper, a2_knee_always_neg, a3_pastern)
FORE_KEYS = [
    (0.66, -0.05, -0.18),
    (0.06, -0.02, -0.48),
    (-0.56, -0.12, 0.28),
    (-0.44, -1.28, -0.35),
    (0.14, -1.58, -0.25),
    (0.76, -1.12, -0.10),
    (0.98, -0.20, 0.06),
    (0.84, -0.06, -0.08),
]

# 8-Keyframe Muybridge Hindleg Cycle: (a1_thigh_to_hock, a2_hock_always_pos, a3_pastern)
HIND_KEYS = [
    (0.32, 0.26, -0.15),
    (-0.18, 0.40, -0.35),
    (-0.68, 0.20, 0.22),
    (-0.98, 0.06, 0.20),
    (-0.76, 0.56, -0.15),
    (-0.22, 0.86, -0.20),
    (0.36, 0.50, -0.12),
    (0.46, 0.22, -0.10),
]


def catmull_rom_periodic(keys, u):
    """Smooth C1 periodic Catmull-Rom interpolation across N tuple keyframes for u in [0, 1)."""
    n = len(keys)
    u = u % 1.0
    pos = u * n
    i1 = int(math.floor(pos)) % n
    t = pos - math.floor(pos)
    i0, i2, i3 = (i1 - 1) % n, (i1 + 1) % n, (i1 + 2) % n
    t2, t3 = t * t, t * t * t
    return tuple(
        0.5 * (
            (2.0 * keys[i1][c])
            + (-keys[i0][c] + keys[i2][c]) * t
            + (2.0 * keys[i0][c] - 5.0 * keys[i1][c] + 4.0 * keys[i2][c] - keys[i3][c]) * t2
            + (-keys[i0][c] + 3.0 * keys[i1][c] - 3.0 * keys[i2][c] + keys[i3][c]) * t3
        )
        for c in range(len(keys[0]))
    )


def add_refined_outline(arr_bgra_premul: np.ndarray, radius: float = 2.6) -> np.ndarray:
    """Refined editorial 2.6px dark espresso contour (sleek, never chunky coloring-book thick!)."""
    h, w, _ = arr_bgra_premul.shape
    a = arr_bgra_premul[..., 3].astype(np.float32) / 255.0
    rgb = np.zeros((h, w, 3), dtype=np.float32)
    nz = a > 1e-4
    inv_a = np.zeros_like(a)
    inv_a[nz] = 1.0 / a[nz]
    rgb[..., 0] = np.clip(arr_bgra_premul[..., 2].astype(np.float32) * inv_a, 0.0, 255.0)
    rgb[..., 1] = np.clip(arr_bgra_premul[..., 1].astype(np.float32) * inv_a, 0.0, 255.0)
    rgb[..., 2] = np.clip(arr_bgra_premul[..., 0].astype(np.float32) * inv_a, 0.0, 255.0)

    ir = int(math.ceil(radius)) + 1
    pad = np.pad(a, ir, mode="constant", constant_values=0.0)
    dil = a.copy()
    for dy in range(-ir, ir + 1):
        for dx in range(-ir, ir + 1):
            dist = math.hypot(dx, dy)
            if dist == 0.0 or dist > radius + 1.0:
                continue
            w_kern = 1.0 if dist <= radius else max(0.0, 1.0 - (dist - radius))
            shifted = pad[ir + dy : ir + dy + h, ir + dx : ir + dx + w]
            np.maximum(dil, shifted * w_kern if w_kern < 0.999 else shifted, out=dil)

    out_a = np.clip(a + dil * (1.0 - a), 0.0, 1.0)
    out_rgb = np.empty((h, w, 3), dtype=np.float32)
    out_rgb[:] = INK_RGB
    vis = out_a > 1e-4
    inv_oa = np.zeros_like(out_a)
    inv_oa[vis] = 1.0 / out_a[vis]
    for c in range(3):
        premul_c = rgb[..., c] * a + INK_RGB[c] * dil * (1.0 - a)
        out_rgb[..., c] = np.where(vis, np.clip(premul_c * inv_oa, 0.0, 255.0), INK_RGB[c])

    rgba = np.empty((h, w, 4), dtype=np.uint8)
    rgba[..., :3] = np.round(out_rgb).astype(np.uint8)
    rgba[..., 3] = np.round(out_a * 255.0).astype(np.uint8)
    return rgba


def _capsule(ctx, p0, p1, r0, r1, rgb):
    dx, dy = p1[0] - p0[0], p1[1] - p0[1]
    L = math.hypot(dx, dy) or 1.0
    nx, ny = -dy / L, dx / L
    ctx.set_source_rgb(*rgb)
    ctx.move_to(p0[0] + nx * r0, p0[1] + ny * r0)
    ctx.line_to(p1[0] + nx * r1, p1[1] + ny * r1)
    ctx.line_to(p1[0] - nx * r1, p1[1] - ny * r1)
    ctx.line_to(p0[0] - nx * r0, p0[1] - ny * r0)
    ctx.close_path(); ctx.fill()
    ctx.arc(p0[0], p0[1], r0, 0, 2 * math.pi); ctx.fill()
    ctx.arc(p1[0], p1[1], r1, 0, 2 * math.pi); ctx.fill()


def draw_realistic_leg(ctx, hip, a1, a2, a3, is_hind, upper_rgb, mid_rgb, point_rgb, hoof_rgb, hoof_hi_rgb, hi_rgb=None):
    L1 = 78.0 if is_hind else 70.0
    L2 = 70.0 if is_hind else 66.0
    L3 = 21.0
    r_top = 28.0 if is_hind else 21.0
    r_joint = 8.4 if is_hind else 7.8
    r_cannon, r_fetlock, r_pastern = 5.2, 6.2, 4.6

    k = (hip[0] + math.sin(a1) * L1, hip[1] + math.cos(a1) * L1)
    f = (k[0] + math.sin(a1 + a2) * L2, k[1] + math.cos(a1 + a2) * L2)
    h = (f[0] + math.sin(a1 + a2 + a3) * L3, f[1] + math.cos(a1 + a2 + a3) * L3)

    dx, dy = k[0] - hip[0], k[1] - hip[1]
    L = math.hypot(dx, dy) or 1.0
    nx, ny = -dy / L, dx / L
    ctx.set_source_rgb(*upper_rgb)
    ctx.move_to(hip[0] + nx * r_top, hip[1] + ny * r_top)
    ctx.curve_to(
        hip[0] + dx * 0.42 + nx * (r_top * 0.85), hip[1] + dy * 0.42 + ny * (r_top * 0.85),
        hip[0] + dx * 0.78 + nx * (r_joint * 1.15), hip[1] + dy * 0.78 + ny * (r_joint * 1.15),
        k[0] + nx * r_joint, k[1] + ny * r_joint,
    )
    ctx.line_to(k[0] - nx * (r_joint * (1.28 if is_hind else 0.95)), k[1] - ny * (r_joint * (1.28 if is_hind else 0.95)))
    ctx.curve_to(
        hip[0] + dx * 0.72 - nx * (r_joint * 1.05), hip[1] + dy * 0.72 - ny * (r_joint * 1.05),
        hip[0] + dx * 0.35 - nx * (r_top * (1.10 if is_hind else 0.88)), hip[1] + dy * 0.35 - ny * (r_top * (1.10 if is_hind else 0.88)),
        hip[0] - nx * r_top, hip[1] - ny * r_top,
    )
    ctx.close_path(); ctx.fill()
    ctx.arc(hip[0], hip[1], r_top * 0.96, 0, 2 * math.pi); ctx.fill()

    if hi_rgb is not None:
        ctx.set_source_rgba(*hi_rgb, 0.42)
        ctx.move_to(hip[0] + nx * (r_top * 0.65), hip[1] + ny * (r_top * 0.65))
        ctx.curve_to(
            hip[0] + dx * 0.40 + nx * (r_top * 0.55), hip[1] + dy * 0.40 + ny * (r_top * 0.55),
            hip[0] + dx * 0.72 + nx * (r_joint * 0.6), hip[1] + dy * 0.72 + ny * (r_joint * 0.6),
            k[0] + nx * (r_joint * 0.3), k[1] + ny * (r_joint * 0.3),
        )
        ctx.line_to(hip[0] + dx * 0.50, hip[1] + dy * 0.50); ctx.close_path(); ctx.fill()

    mid_pt = (k[0] + (f[0] - k[0]) * 0.38, k[1] + (f[1] - k[1]) * 0.38)
    _capsule(ctx, k, mid_pt, r_joint * 0.92, r_cannon * 1.08, mid_rgb)
    _capsule(ctx, mid_pt, f, r_cannon * 1.06, r_cannon, point_rgb)

    ctx.set_source_rgb(*point_rgb)
    ctx.arc(f[0], f[1], r_fetlock, 0, 2 * math.pi); ctx.fill()
    _capsule(ctx, f, h, r_pastern * 1.08, r_pastern, point_rgb)

    ctx.save()
    ctx.translate(h[0], h[1]); ctx.rotate(-(a1 + a2 + a3) * 0.75)
    ctx.set_source_rgb(*hoof_rgb)
    ctx.move_to(-5.5, -4.5); ctx.line_to(5.2, -4.5); ctx.line_to(11.0, 6.8)
    ctx.line_to(9.5, 9.2); ctx.line_to(-6.2, 9.2); ctx.line_to(-7.0, 5.5); ctx.close_path(); ctx.fill()
    ctx.set_source_rgba(*hoof_hi_rgb, 0.6)
    ctx.move_to(2.0, -3.5); ctx.line_to(5.0, -3.5); ctx.line_to(9.5, 6.5); ctx.line_to(6.2, 6.5); ctx.close_path(); ctx.fill()
    ctx.restore()
    return h


def draw_realistic_horse(ctx, mode="gallop", u=0.0, coat="bay"):
    """
    High-level entry point for Realistic 2D Thoroughbred Horse centered at ground (0, 0), facing +X.
    mode: "gallop" (Muybridge 4-beat cycle), "graze", "stand", "buck" (rearing)
    coat: "bay" | "palomino" | "dapple"
    """
    pal = HORSE_COATS[coat]
    c_base, c_mid, c_deep = hx(pal["base"]), hx(pal["mid_sh"]), hx(pal["deep_sh"])
    c_hi, c_sheen, c_pt = hx(pal["hi"]), hx(pal["sheen"]), hx(pal["point"])
    c_mane, c_mhi = hx(pal["mane"]), hx(pal["mane_hi"])
    c_hoof, c_hoof_hi = hx(pal["hoof"]), hx(pal["hoof_hi"])

    ph = (u % 1.0) * 2.0 * math.pi
    is_gallop = mode in ("gallop", "buck")

    if mode == "gallop":
        hl_far = catmull_rom_periodic(HIND_KEYS, u % 1.0)
        hl_near = catmull_rom_periodic(HIND_KEYS, (u - 0.16) % 1.0)
        fl_far = catmull_rom_periodic(FORE_KEYS, (u - 0.38) % 1.0)
        fl_near = catmull_rom_periodic(FORE_KEYS, (u - 0.54) % 1.0)
        y_off = -190.0 - 20.0 * math.sin(ph - 1.9) - 6.0 * math.cos(2.0 * ph - 0.5)
        pitch = -0.105 * math.sin(ph - 0.2) + 0.022 * math.sin(2.0 * ph)
        sx, sy = 1.0 + 0.040 * math.sin(ph - 0.75), 1.0 - 0.028 * math.sin(ph - 0.75)
        neck_ext = 0.22 + 0.13 * math.sin(ph - 0.55)
        head_nod = -0.11 - 0.11 * math.sin(ph - 1.15)
        ear_rot = 0.07 * math.sin(ph - 1.8)
        wave1, wave2 = math.sin(ph - 0.9), math.sin(ph - 2.1)
        back_flex = 6.0 * math.sin(ph - 1.9)
    elif mode == "graze":
        dip = 0.5 + 0.5 * math.sin(ph)
        hl_far, hl_near = (-0.14, 0.20, -0.05), (-0.34, 0.40, -0.06)
        fl_far, fl_near = (-0.18, 0.06, 0.05), (0.20, -0.06, 0.04)
        y_off, pitch = -170.0 + dip * 2.0, 0.09 + dip * 0.02
        sx, sy = 1.0, 1.0
        neck_ext, head_nod = 1.12 + dip * 0.12, 0.18 + dip * 0.08
        ear_rot, wave1, wave2, back_flex = 0.0, math.sin(ph) * 0.3, math.cos(ph) * 0.2, 0.0
    elif mode == "buck":
        rear = 0.5 + 0.5 * math.sin(ph)
        hl_far = (-0.08 + rear * 0.25, 0.22, -0.05)
        hl_near = (-0.24 + rear * 0.35, 0.30, -0.06)
        fl_far = (0.45 + rear * 0.35, -1.05 - rear * 0.25, -0.15)
        fl_near = (0.68 + rear * 0.42, -1.18 - rear * 0.25, -0.18)
        y_off, pitch = -182.0 - rear * 28.0, -0.20 - rear * 0.34
        sx, sy = 1.0, 1.0
        neck_ext, head_nod = 0.04, 0.16 + rear * 0.12
        ear_rot, wave1, wave2, back_flex = -0.15, math.sin(ph), math.cos(ph), 4.0
    else:  # stand
        hl_far, hl_near = (-0.16, 0.22, -0.05), (-0.36, 0.42, -0.06)
        fl_far, fl_near = (-0.12, 0.04, 0.05), (0.06, -0.04, 0.04)
        y_off, pitch, sx, sy = -174.0, 0.0, 1.0, 1.0
        neck_ext, head_nod, ear_rot = 0.02, 0.02, 0.0
        wave1, wave2, back_flex = math.sin(ph) * 0.2, 0.0, 0.0

    ctx.save()
    ctx.translate(0, y_off)
    ctx.rotate(pitch)
    ctx.scale(sx, sy)

    # 1. Lush Cohesive Flowing Tail
    tail_lift = 26.0 if is_gallop else -14.0
    ctx.set_source_rgb(*c_mane)
    ctx.move_to(-122, -26)
    ctx.curve_to(-162, -46 - tail_lift * 0.45 - wave1 * 14, -214, -30 - tail_lift * 0.7 - wave2 * 20, -258, 12 - tail_lift * 0.5 - wave2 * 24)
    ctx.curve_to(-238, 30 - tail_lift * 0.4 - wave2 * 20, -206, 36 - tail_lift * 0.3 - wave1 * 14, -174, 24 - tail_lift * 0.2 - wave1 * 10)
    ctx.curve_to(-148, 14 - wave1 * 6, -132, 2, -120, -6); ctx.close_path(); ctx.fill()
    ctx.move_to(-156, 12 - wave1 * 8)
    ctx.curve_to(-188, 28 - tail_lift * 0.3 - wave1 * 12, -218, 34 - tail_lift * 0.35 - wave2 * 18, -244, 34 - tail_lift * 0.35 - wave2 * 22)
    ctx.curve_to(-218, 44 - tail_lift * 0.25 - wave2 * 16, -180, 38 - tail_lift * 0.2 - wave1 * 10, -148, 16); ctx.close_path(); ctx.fill()
    ctx.set_source_rgba(*c_mhi, 0.72)
    ctx.move_to(-126, -22)
    ctx.curve_to(-168, -36 - tail_lift * 0.4 - wave1 * 12, -208, -22 - tail_lift * 0.65 - wave2 * 16, -244, 8 - tail_lift * 0.45 - wave2 * 18)
    ctx.curve_to(-208, -2 - tail_lift * 0.35 - wave1 * 10, -166, -12 - wave1 * 6, -126, -22); ctx.close_path(); ctx.fill()

    # 2. Far Legs
    draw_realistic_leg(ctx, (-84, 16), *hl_far, True, c_mid, c_deep, c_pt, c_hoof, c_hoof_hi, hi_rgb=None)
    draw_realistic_leg(ctx, (78, 22), *fl_far, False, c_mid, c_deep, c_pt, c_hoof, c_hoof_hi, hi_rgb=None)

    # 3. Athletic Thoroughbred Torso
    bf = back_flex
    ctx.set_source_rgb(*c_base)
    ctx.move_to(-126, -20)
    ctx.curve_to(-116, -64, -66, -68 - bf * 0.5, -26, -48 - bf)
    ctx.curve_to(14, -36 - bf, 52, -56, 84, -62)
    ctx.curve_to(118, -54, 136, -6, 114, 34)
    ctx.curve_to(84, 54, 24, 48 - bf * 0.4, -34, 42 - bf * 0.6)
    ctx.curve_to(-82, 38, -118, 28, -126, -20); ctx.close_path(); ctx.fill()

    ctx.set_source_rgba(*c_mid, 0.72)
    ctx.move_to(-108, 16)
    ctx.curve_to(-66, 36, 18, 44 - bf * 0.4, 98, 34)
    ctx.curve_to(114, 20, 122, 2, 116, -12)
    ctx.curve_to(102, 18, 42, 26 - bf * 0.4, -34, 22 - bf * 0.5)
    ctx.curve_to(-76, 20, -96, 10, -108, 16); ctx.close_path(); ctx.fill()

    ctx.set_source_rgba(*c_deep, 0.35)
    ctx.move_to(72, -46); ctx.curve_to(56, -20, 52, 8, 66, 24)
    ctx.curve_to(58, 4, 64, -22, 78, -42); ctx.close_path(); ctx.fill()
    ctx.move_to(-48, 34); ctx.curve_to(-62, 14, -64, -10, -52, -26)
    ctx.curve_to(-56, -6, -54, 14, -40, 32); ctx.close_path(); ctx.fill()

    ctx.set_source_rgba(*c_hi, 0.62)
    ctx.move_to(-112, -28)
    ctx.curve_to(-96, -58, -56, -60 - bf * 0.5, -20, -43 - bf * 0.9)
    ctx.curve_to(22, -32 - bf * 0.8, 54, -50, 82, -54)
    ctx.curve_to(94, -36, 62, -22, 16, -20)
    ctx.curve_to(-42, -18, -94, -14, -112, -28); ctx.close_path(); ctx.fill()

    ctx.set_source_rgba(*c_sheen, 0.45)
    ellipse(ctx, -78, -44, 28, 7, -0.18); ctx.fill()
    ellipse(ctx, 74, -42, 20, 6, 0.25); ctx.fill()

    # 4. Arched Muscular Neck & Continuous Wind-Swept Mane
    nb = neck_ext
    hx_pos, hy_pos = 166.0 + nb * 56.0, -150.0 + nb * 135.0
    c1x, c1y = 92.0 + nb * 52.0, -112.0 + nb * 42.0
    c2x, c2y = 124.0 + nb * 76.0, -162.0 + nb * 96.0
    t1x, t1y = 152.0 + nb * 30.0, -92.0 + nb * 84.0
    t2x, t2y = 132.0 + nb * 14.0, -24.0 + nb * 38.0

    ctx.set_source_rgb(*c_mane)
    m_off = 22.0 if is_gallop else 12.0
    ctx.move_to(64, -56)
    ctx.curve_to(c1x - m_off - wave1 * 5, c1y - 12, c2x - m_off - wave2 * 6, c2y - 12, hx_pos - 16, hy_pos - 16)
    ctx.line_to(hx_pos - 4, hy_pos + 4)
    ctx.curve_to(c2x + 2, c2y + 8, c1x + 2, c1y + 8, 82, -40); ctx.close_path(); ctx.fill()
    for idx_m, (tf, length, wid) in enumerate([(0.18, 46, 11), (0.42, 54, 12), (0.68, 48, 11), (0.88, 36, 9)]):
        uu = 1.0 - tf
        mx = uu**3 * 72 + 3*uu**2*tf*(c1x - 10) + 3*uu*tf**2*(c2x - 10) + tf**3*(hx_pos - 14)
        my = uu**3 * (-56) + 3*uu**2*tf*(c1y - 8) + 3*uu*tf**2*(c2y - 8) + tf**3*(hy_pos - 12)
        mw = (wave1 if idx_m % 2 == 0 else wave2) * (8.0 if is_gallop else 2.0)
        wx, wy = -(length if is_gallop else length * 0.40) - mw, (12.0 if is_gallop else 26.0) + mw * 0.4
        ctx.move_to(mx + 8, my + 2)
        ctx.curve_to(mx + wx * 0.45, my + wy * 0.25 - wid * 0.8, mx + wx * 0.82, my + wy * 0.75 - wid * 0.3, mx + wx, my + wy)
        ctx.curve_to(mx + wx * 0.55, my + wy * 0.85 + wid * 0.45, mx + wx * 0.20, my + wy * 0.50 + wid * 0.7, mx + 2, my + 16)
        ctx.close_path(); ctx.fill()

    ctx.set_source_rgb(*c_base)
    ctx.move_to(74, -56); ctx.curve_to(c1x, c1y, c2x, c2y, hx_pos - 12, hy_pos - 14)
    ctx.line_to(hx_pos + 10, hy_pos + 16); ctx.curve_to(t1x, t1y, t2x, t2y, 118, 22)
    ctx.curve_to(92, 20, 68, -6, 74, -56); ctx.close_path(); ctx.fill()

    ctx.set_source_rgba(*c_hi, 0.50)
    ctx.move_to(80, -52); ctx.curve_to(c1x + 4, c1y + 6, c2x + 4, c2y + 6, hx_pos - 12, hy_pos - 10)
    ctx.curve_to(c2x + 16, c2y + 22, c1x + 20, c1y + 28, 96, -24); ctx.close_path(); ctx.fill()

    ctx.set_source_rgba(*c_mid, 0.55)
    ctx.move_to(116, 18); ctx.curve_to(t2x - 2, t2y - 2, t1x - 4, t1y - 2, hx_pos + 8, hy_pos + 14)
    ctx.curve_to(t1x - 14, t1y - 6, t2x - 16, t2y - 6, 102, 12); ctx.close_path(); ctx.fill()

    # 5. Noble Realistic Equine Head
    ctx.save()
    ctx.translate(hx_pos, hy_pos)
    ctx.rotate(head_nod + nb * 0.62)

    ctx.save(); ctx.rotate(ear_rot)
    ctx.set_source_rgb(*c_mid)
    ctx.move_to(-6, -18); ctx.curve_to(-4, -38, 4, -52, 11, -55); ctx.curve_to(12, -40, 10, -24, 6, -16); ctx.close_path(); ctx.fill()
    ctx.restore()

    ctx.set_source_rgb(*c_base)
    ctx.move_to(-16, -20); ctx.curve_to(4, -24, 24, -14, 48, 0); ctx.line_to(84, 22)
    ctx.curve_to(94, 28, 94, 39, 86, 45); ctx.curve_to(78, 50, 68, 48, 62, 43); ctx.line_to(20, 30)
    ctx.curve_to(-14, 38, -36, 18, -28, -4); ctx.curve_to(-25, -14, -22, -18, -16, -20); ctx.close_path(); ctx.fill()

    ctx.set_source_rgba(*c_mid, 0.55)
    ctx.move_to(-26, 2); ctx.curve_to(-28, 24, -8, 36, 20, 29); ctx.line_to(62, 42)
    ctx.curve_to(42, 30, 12, 22, -8, 16); ctx.curve_to(-18, 12, -22, 6, -26, 2); ctx.close_path(); ctx.fill()

    ctx.set_source_rgb(*c_pt)
    ctx.move_to(70, 14); ctx.curve_to(86, 22, 94, 30, 86, 45); ctx.curve_to(76, 50, 66, 47, 60, 42)
    ctx.curve_to(64, 32, 66, 22, 70, 14); ctx.close_path(); ctx.fill()

    ctx.set_source_rgba(*hx(pal["blaze"]), 0.90)
    ctx.move_to(26, -12); ctx.line_to(72, 16); ctx.line_to(68, 21); ctx.line_to(22, -7); ctx.close_path(); ctx.fill()

    ctx.set_source_rgb(*hx("#0D0708")); ellipse(ctx, 78, 28, 5.2, 3.0, 0.55); ctx.fill()
    ctx.set_source_rgba(*c_deep, 0.85); ctx.set_line_width(2.0); ctx.set_line_cap(cairo.LINE_CAP_ROUND)
    ctx.move_to(64, 41); ctx.line_to(82, 42); ctx.stroke()

    ctx.set_source_rgba(*c_deep, 0.45); ellipse(ctx, 21, -2, 10.5, 5.8, 0.22); ctx.fill()
    ctx.set_source_rgb(*hx("#140B0C"))
    ctx.move_to(13, -3); ctx.curve_to(18, -8, 26, -7, 29, 0); ctx.curve_to(24, 4, 17, 3, 13, -3); ctx.close_path(); ctx.fill()
    ctx.set_source_rgba(*hx("#7C3A1D"), 0.75); ctx.arc(21.5, -2.0, 3.2, 0, 2 * math.pi); ctx.fill()
    ctx.set_source_rgb(*hx("#12090A")); ctx.arc(21.5, -2.0, 2.0, 0, 2 * math.pi); ctx.fill()
    ctx.set_source_rgb(1, 1, 1); ctx.arc(23.2, -3.4, 1.35, 0, 2 * math.pi); ctx.fill()

    ctx.set_source_rgb(*c_mane)
    ctx.move_to(-12, -20); ctx.curve_to(6, -32 - wave1 * 3, 28, -22 - wave1 * 4, 34, -10)
    ctx.curve_to(18, -14, 2, -14, -12, -20); ctx.close_path(); ctx.fill()

    ctx.save(); ctx.rotate(ear_rot * 1.1)
    ctx.set_source_rgb(*c_base)
    ctx.move_to(-19, -14); ctx.curve_to(-24, -36, -18, -52, -9, -56); ctx.curve_to(-4, -40, -3, -24, -6, -14); ctx.close_path(); ctx.fill()
    ctx.set_source_rgb(*c_deep)
    ctx.move_to(-15, -18); ctx.curve_to(-18, -32, -14, -44, -9, -48); ctx.curve_to(-7, -34, -7, -22, -10, -18); ctx.close_path(); ctx.fill()
    ctx.restore()
    ctx.restore()

    # 6. Near Legs
    draw_realistic_leg(ctx, (-72, 14), *hl_near, True, c_base, c_mid, c_pt, c_hoof, c_hoof_hi, hi_rgb=c_hi)
    draw_realistic_leg(ctx, (86, 20), *fl_near, False, c_base, c_mid, c_pt, c_hoof, c_hoof_hi, hi_rgb=c_hi)

    ctx.restore()
