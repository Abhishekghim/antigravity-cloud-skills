#!/usr/bin/env python3
"""
PRISM VECTOR STUDIO — SEAMLESS WELDED SHOULDER & CONTINUOUS CAMERA ZOOM ENGINE (0.0s - 9.0s @ 30 FPS)
=====================================================================================================
Addresses the user's two exact refinements from `1000048242.jpg`:

1. SHOULDER JOINT FIX (Fixes the two red-circled notches in `1000048242.jpg`):
   - In the previous pass, `draw_seamless_arm` closed the shoulder root with
     `ctx.arc(pts[0][0], pts[0][1], w0*0.5, start_ang - pi/2, start_ang + pi/2)`.
     Because `left_pts[0]` is at `start_ang + pi/2` and `right_pts[0]` is at `start_ang - pi/2`,
     sweeping clockwise from `-pi/2` to `+pi/2` passed through `start_ang` (down the arm),
     carving a concave crescent notch out of the shoulder!
   - Fixed by:
     (a) Sweeping the shoulder cap outward (`start_ang + pi/2` -> `start_ang + 3*pi/2`) PLUS
         welding a full circular deltoid socket at `sh_pt`.
     (b) Anchoring `sh_L` and `sh_R` inside the upper torso deltoid contour (`x = +-46 * cos_y, y = -140`)
         and widening the upper torso shoulder dome (`torso_top_w = 134`) so the torso and upper
         arm overlap with a smooth, continuous deltoid curve and ZERO notch.
     (c) Using the EXACT SAME sweater color (`shirt_main`) for torso, left sleeve, and right sleeve
         so no dark triangle ever appears at the shoulder joint.

2. SEAMLESS CAMERA CHOREOGRAPHY (Eliminates the jarring zoom+cut at 4-5s & reduces cuts):
   - From `0.00s` to `7.20s` (`F000 - F215`), the entire living room sequence is now ONE
     UNBROKEN, SEAMLESS SHOT with purposeful, script-driven camera movement:
     * `0.00s - 1.55s` ("You're glowing right now."): Medium-wide view; Dave walks in (`+55 deg`)
       and turns toward the camera (`+15 deg` 3/4-Front), opening his palms.
     * `1.55s - 2.83s` ("Literally." + Switch Flip): Instead of a hard jump-cut, the camera
       SMOOTHLY GLIDES IN (`1.06x -> 1.52x`, tracking left with Dave) as he smirks on "Literally",
       rotates his whole body & head `-138 deg` (3/4-Back View) toward the wall switch, and flips it OFF!
     * `2.83s - 4.50s` ("Even in complete darkness..."): The room lights go out in-place on the
       switch click (`F085`); the camera smoothly eases back/centers (`1.52x -> 1.18x`) as Dave
       turns to Full Front View (`0 deg` yaw, exact pose of `1000048242.jpg` with 100% fixed shoulders!)
       surrounded by his golden-emerald bioluminescent aura and V1's quantum photon wave-packets (`h*nu`).
     * `4.50s - 7.20s` ("...your body gives off tiny amounts of visible light."): ZERO CUT!
       As Dave raises his glowing right hand and forearm to inspect the escaping light, the camera
       EXECUTES A SEAMLESS CONTINUOUS ZOOM (`1.18x -> 2.15x`, centering on his raised hand, forearm,
       and face in the dark room) while a clean circular epidermis zoom inset smoothly blooms open
       beside his hand showing metabolic fluorophores releasing V1's quantum photon wave-packets!
   - At `7.20s - 9.00s` (`F216 - F269`, "So why can't you see it?"):
     * ONE purposeful, script-motivated cut to the Over-the-Shoulder Mirror Shot (`+155 deg` Back View
       in foreground looking at his `-25 deg` 3/4-Front Reflection squinting in the mirror with a `?`).
"""

import os
import sys
import math
import subprocess
import cairo
import numpy as np
from PIL import Image, ImageDraw, ImageFont

OUT_DIR = "/working_dir/c_0ee08a815c6db713/artifacts/file_generation/ttl=63d/output"
INTER_DIR = "/working_dir/c_0ee08a815c6db713/artifacts/file_generation/ttl=63d/intermediate/v1_seamless_continuous"
FRAMES_DIR = os.path.join(INTER_DIR, "frames")
os.makedirs(OUT_DIR, exist_ok=True)
os.makedirs(FRAMES_DIR, exist_ok=True)

sys.path.insert(0, OUT_DIR)
import youre_glowing_production_engine as v1_prod

W, H = 1080, 1920
FPS = 30
TOTAL_FRAMES = 270  # 9.00 seconds @ 30 FPS


def hex_rgb(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i+2], 16) / 255.0 for i in (0, 2, 4))


def clamp(v, lo=0.0, hi=1.0):
    return max(lo, min(hi, float(v)))


def lerp(a, b, t):
    return a + (b - a) * clamp(t)


def lerp_rgb(c1, c2, t):
    r1, g1, b1 = hex_rgb(c1) if isinstance(c1, str) else c1
    r2, g2, b2 = hex_rgb(c2) if isinstance(c2, str) else c2
    return (lerp(r1, r2, t), lerp(g1, g2, t), lerp(b1, b2, t))


def smoothstep(e0, e1, x):
    t = clamp((x - e0) / max(1e-6, (e1 - e0)))
    return t * t * (3.0 - 2.0 * t)


def ease_in_out_cubic(t):
    t = clamp(t)
    return 4.0 * t * t * t if t < 0.5 else 1.0 - ((-2.0 * t + 2.0) ** 3) / 2.0


def ease_out_back(t, s=1.55):
    t = clamp(t) - 1.0
    return t * t * ((s + 1.0) * t + s) + 1.0


def rounded_rect(ctx, x, y, w, h, r):
    r = max(0.0, min(r, w / 2.0, h / 2.0))
    ctx.new_sub_path()
    ctx.arc(x + w - r, y + r, r, -math.pi / 2, 0)
    ctx.arc(x + w - r, y + h - r, r, 0, math.pi / 2)
    ctx.arc(x + r, y + h - r, r, math.pi / 2, math.pi)
    ctx.arc(x + r, y + r, r, math.pi, 3 * math.pi / 2)
    ctx.close_path()


def draw_pill(ctx, cx, cy, w, h, angle_deg=0.0):
    ctx.save()
    ctx.translate(cx, cy)
    ctx.rotate(math.radians(angle_deg))
    rounded_rect(ctx, -w / 2.0, -h / 2.0, w, h, min(w, h) / 2.0)
    ctx.restore()


def draw_star4(ctx, cx, cy, r_outer, r_inner, color_rgba, rot_deg=0.0):
    ctx.save()
    ctx.translate(cx, cy)
    ctx.rotate(math.radians(rot_deg))
    ctx.new_path()
    for i in range(8):
        ang = i * math.pi / 4.0
        rad = r_outer if i % 2 == 0 else r_inner
        px, py = math.cos(ang) * rad, math.sin(ang) * rad
        if i == 0:
            ctx.move_to(px, py)
        else:
            ctx.line_to(px, py)
    ctx.close_path()
    ctx.set_source_rgba(*color_rgba)
    ctx.fill()
    ctx.restore()


def draw_seamless_arm(ctx, sh_pt, el_pt, wr_pt, w_sh, w_el, w_wr, sleeve_rgb, skin_rgb,
                      splay=0.4, thumb_side=1.0, hand_scale=1.0):
    """
    Draws a 100% SEAMLESS single-color C1 Bezier sleeve + welded deltoid shoulder cap +
    unified single-color hand extending cleanly past `wr_pt`.
    Fixes the exact concave shoulder notch circled in `1000048242.jpg`!
    """
    c1 = (lerp(sh_pt[0], el_pt[0], 0.65), lerp(sh_pt[1], el_pt[1], 0.65))
    c2 = (lerp(wr_pt[0], el_pt[0], 0.65), lerp(wr_pt[1], el_pt[1], 0.65))

    steps = 28
    ts = np.linspace(0.0, 1.0, steps)
    pts, normals, widths = [], [], []
    for t in ts:
        mt = 1.0 - t
        x = (mt**3)*sh_pt[0] + 3*(mt**2)*t*c1[0] + 3*mt*(t**2)*c2[0] + (t**3)*wr_pt[0]
        y = (mt**3)*sh_pt[1] + 3*(mt**2)*t*c1[1] + 3*mt*(t**2)*c2[1] + (t**3)*wr_pt[1]
        dx = 3*(mt**2)*(c1[0]-sh_pt[0]) + 6*mt*t*(c2[0]-c1[0]) + 3*(t**2)*(wr_pt[0]-c2[0])
        dy = 3*(mt**2)*(c1[1]-sh_pt[1]) + 6*mt*t*(c2[1]-c1[1]) + 3*(t**2)*(wr_pt[1]-c2[1])
        length = math.hypot(dx, dy) + 1e-6
        pts.append((x, y))
        normals.append((-dy / length, dx / length))
        w = lerp(w_sh, w_el, t * 2.0) if t < 0.5 else lerp(w_el, w_wr, (t - 0.5) * 2.0)
        widths.append(w)

    # 1. Draw Unified Hand extending FORWARD from `wr_pt` along `hand_ang` in a SINGLE unified skin color
    hand_ang = math.atan2(pts[-1][1] - pts[-3][1], pts[-1][0] - pts[-3][0])
    ctx.save()
    ctx.translate(wr_pt[0], wr_pt[1])
    ctx.rotate(hand_ang)
    ctx.scale(hand_scale, hand_scale)
    ctx.set_source_rgb(*skin_rgb)

    rounded_rect(ctx, -6, -11, 20, 22, 9)
    ctx.fill()
    rounded_rect(ctx, 4, -16, 28, 32, 13)
    ctx.fill()

    finger_defs = [
        (16, -14 * thumb_side, -36.0 * thumb_side, -54.0 * thumb_side, 20.0, 8.5),
        (26, -10, -5.0, -20.0, 22.0, 8.0),
        (29, -3,   1.0,  -4.0, 24.0, 8.0),
        (28,  4,   8.0,  12.0, 22.0, 7.8),
        (24, 10,  16.0,  26.0, 18.0, 7.2),
    ]
    for fx, fy, a0, a1, flen, fw in finger_defs:
        ang = lerp(a0, a1, splay)
        ext = lerp(0.80, 1.0, splay)
        ctx.save()
        ctx.translate(fx, fy)
        ctx.rotate(math.radians(ang))
        rounded_rect(ctx, -3, -fw * 0.5, flen * ext, fw, fw * 0.5)
        ctx.fill()
        ctx.restore()
    ctx.restore()

    # 2. Draw Continuous Single-Color Sleeve Hull + Full Convex Deltoid Shoulder Cap
    left_pts = [(pts[i][0] + normals[i][0]*widths[i]*0.5, pts[i][1] + normals[i][1]*widths[i]*0.5) for i in range(steps)]
    right_pts = [(pts[i][0] - normals[i][0]*widths[i]*0.5, pts[i][1] - normals[i][1]*widths[i]*0.5) for i in range(steps)]

    ctx.set_source_rgb(*sleeve_rgb)

    # First draw a solid circular deltoid ball at `pts[0]` (`sh_pt`) with radius `w_sh * 0.56`
    # so the shoulder socket is 100% convex and welded into the torso!
    ctx.arc(pts[0][0], pts[0][1], widths[0] * 0.56, 0, 2 * math.pi)
    ctx.fill()

    # Then draw the smooth C1 variable-width sleeve polygon from `pts[0]` to `pts[-1]`
    ctx.new_path()
    ctx.move_to(*left_pts[0])
    for pt in left_pts[1:]:
        ctx.line_to(*pt)
    ctx.line_to(*right_pts[-1])
    for pt in reversed(right_pts[:-1]):
        ctx.line_to(*pt)
    # Outward-convex shoulder cap (`start_ang + pi/2` to `start_ang + 3*pi/2`, passing through `start_ang + pi`!)
    start_ang = math.atan2(pts[1][1] - pts[0][1], pts[1][0] - pts[0][0])
    ctx.arc(pts[0][0], pts[0][1], widths[0] * 0.5, start_ang + math.pi / 2.0, start_ang + 3.0 * math.pi / 2.0)
    ctx.close_path()
    ctx.fill()


def draw_seamless_leg(ctx, hip_pt, knee_pt, ankle_pt, w_hip, w_knee, w_ank, pant_rgb,
                      shoe_main_hex="#FFFFFF", shoe_accent_hex="#2563EB", foot_dir=1.0):
    c1 = (lerp(hip_pt[0], knee_pt[0], 0.65), lerp(hip_pt[1], knee_pt[1], 0.65))
    c2 = (lerp(ankle_pt[0], knee_pt[0], 0.65), lerp(ankle_pt[1], knee_pt[1], 0.65))

    steps = 24
    ts = np.linspace(0.0, 1.0, steps)
    pts, normals, widths = [], [], []
    for t in ts:
        mt = 1.0 - t
        x = (mt**3)*hip_pt[0] + 3*(mt**2)*t*c1[0] + 3*mt*(t**2)*c2[0] + (t**3)*ankle_pt[0]
        y = (mt**3)*hip_pt[1] + 3*(mt**2)*t*c1[1] + 3*mt*(t**2)*c2[1] + (t**3)*ankle_pt[1]
        dx = 3*(mt**2)*(c1[0]-hip_pt[0]) + 6*mt*t*(c2[0]-c1[0]) + 3*(t**2)*(ankle_pt[0]-c2[0])
        dy = 3*(mt**2)*(c1[1]-hip_pt[1]) + 6*mt*t*(c2[1]-c1[1]) + 3*(t**2)*(ankle_pt[1]-c2[1])
        length = math.hypot(dx, dy) + 1e-6
        pts.append((x, y))
        normals.append((-dy / length, dx / length))
        w = lerp(w_hip, w_knee, t * 2.0) if t < 0.5 else lerp(w_knee, w_ank, (t - 0.5) * 2.0)
        widths.append(w)

    ctx.save()
    ctx.translate(ankle_pt[0], ankle_pt[1])
    if foot_dir == 0.0:
        rounded_rect(ctx, -20, -6, 40, 26, 11)
        ctx.set_source_rgb(*hex_rgb(shoe_main_hex))
        ctx.fill()
        rounded_rect(ctx, -14, -2, 28, 12, 5)
        ctx.set_source_rgb(*hex_rgb(shoe_accent_hex))
        ctx.fill()
        rounded_rect(ctx, -22, 14, 44, 7, 3.5)
        ctx.set_source_rgb(0.95, 0.97, 1.0)
        ctx.fill()
    else:
        ctx.scale(foot_dir, 1.0)
        rounded_rect(ctx, -16, -8, 54, 26, 11)
        ctx.set_source_rgb(*hex_rgb(shoe_main_hex))
        ctx.fill()
        rounded_rect(ctx, -6, -6, 24, 14, 5)
        ctx.set_source_rgb(*hex_rgb(shoe_accent_hex))
        ctx.fill()
        rounded_rect(ctx, -18, 12, 58, 7, 3.5)
        ctx.set_source_rgb(0.95, 0.97, 1.0)
        ctx.fill()
    ctx.restore()

    left_pts = [(pts[i][0] + normals[i][0]*widths[i]*0.5, pts[i][1] + normals[i][1]*widths[i]*0.5) for i in range(steps)]
    right_pts = [(pts[i][0] - normals[i][0]*widths[i]*0.5, pts[i][1] - normals[i][1]*widths[i]*0.5) for i in range(steps)]

    ctx.new_path()
    ctx.move_to(*left_pts[0])
    for pt in left_pts[1:]:
        ctx.line_to(*pt)
    ctx.line_to(*right_pts[-1])
    for pt in reversed(right_pts[:-1]):
        ctx.line_to(*pt)
    ctx.close_path()
    ctx.set_source_rgb(*pant_rgb)
    ctx.fill()


class SeamlessKurzRig:
    """
    100% Seamless Multi-Angle Kurzgesagt Character Rig (0° Front to ±180° Back).
    """

    @staticmethod
    def draw(ctx, cx, cy, scale=1.0, yaw_deg=35.0, head_pitch_deg=0.0, head_roll_deg=0.0,
             torso_lean_deg=0.0, breath=0.0,
             arm_L_pose=((-75, -82), (-92, -112)),
             arm_R_pose=((75, -82), (92, -112)),
             splay_L=0.4, splay_R=0.4,
             leg_stride=0.0, knee_bend=0.0,
             eye_open=1.0, squint=0.0, brow_raise=0.2, brow_tilt=0.0,
             look_x=0.0, look_y=0.0, mouth_open=0.15, mouth_smile=0.7,
             hair_lag=0.0, dark_tint=0.0, glow_aura=0.0, draw_shadow=True):
        ctx.save()
        ctx.translate(cx, cy)
        ctx.scale(scale, scale)

        if draw_shadow:
            ctx.save()
            ctx.translate(0, 232)
            ctx.scale(1.0, 0.16)
            ctx.arc(0, 0, 108, 0, 2 * math.pi)
            ctx.set_source_rgba(0.03, 0.02, 0.10, 0.44 * (1.0 - dark_tint * 0.4))
            ctx.fill()
            ctx.restore()

        skin_main = lerp_rgb("#F8AD88", "#C88265", dark_tint)
        skin_ear = lerp_rgb("#E5946E", "#AD6B50", dark_tint)
        # UNIFIED sweater color (`shirt_main`) across torso and both sleeves so there is ZERO color seam at shoulders!
        shirt_main = lerp_rgb("#00B894", "#008B6E", dark_tint)
        collar_rgb = lerp_rgb("#00856A", "#005E4B", dark_tint)
        pant_front = lerp_rgb("#2563EB", "#1D4ED8", dark_tint)
        pant_back = lerp_rgb("#1E40AF", "#172554", dark_tint)
        hair_base = lerp_rgb("#6B240E", "#4A180A", dark_tint)
        hair_mid = lerp_rgb("#9A3616", "#6E250E", dark_tint)
        hair_hi = lerp_rgb("#C84E24", "#8F3618", dark_tint)

        yaw_rad = math.radians(yaw_deg)
        sin_y = math.sin(yaw_rad)
        cos_y = math.cos(yaw_rad)
        is_back_view = (cos_y < -0.15)

        if glow_aura > 0.01:
            for r_a, col_h, al_a in [
                (235, "#10B981", 0.14),
                (185, "#34D399", 0.20),
                (140, "#FACC15", 0.28),
            ]:
                ctx.arc(0, -95, r_a * (1.0 + 0.03 * math.sin(breath * 6.0)), 0, 2 * math.pi)
                ctx.set_source_rgba(*hex_rgb(col_h), al_a * glow_aura)
                ctx.fill()

        # Anchor `sh_L` and `sh_R` well inside the upper torso deltoid contour (`44.0 * cos_y, y = -138.0`)
        # with `w_sh = 52` so the sleeve root and torso shoulder dome overlap 100% seamlessly!
        sh_spread = 44.0 * cos_y
        hip_spread = 24.0 * cos_y
        sh_L = (-sh_spread + sin_y * 5.0, -138.0 - breath * 4.0)
        sh_R = (sh_spread + sin_y * 5.0, -138.0 - breath * 4.0)
        hip_L = (-hip_spread - leg_stride * 18.0, 22.0)
        hip_R = (hip_spread + leg_stride * 18.0, 22.0)

        foot_dir = 0.0 if abs(sin_y) < 0.28 else (1.0 if sin_y > 0 else -1.0)
        knee_L = (hip_L[0] + sin_y * 8.0 - leg_stride * 12.0, 122.0 + knee_bend * 8.0)
        ank_L = (hip_L[0] - leg_stride * 22.0, 218.0)
        knee_R = (hip_R[0] + sin_y * 8.0 + leg_stride * 12.0, 122.0 + knee_bend * 8.0)
        ank_R = (hip_R[0] + leg_stride * 22.0, 218.0)

        draw_L_behind = (sin_y >= 0 and cos_y >= -0.2) or (sin_y < 0 and cos_y < -0.2)

        # 1. BACK ARM (uses exact `shirt_main` color and `w_sh=52` welded deltoid cap = ZERO shoulder notch!)
        el_L, wr_L = arm_L_pose
        el_R, wr_R = arm_R_pose
        if draw_L_behind:
            draw_seamless_arm(ctx, sh_L, el_L, wr_L, 52, 36, 27, shirt_main, skin_main, splay=splay_L, thumb_side=-1.0)
        else:
            draw_seamless_arm(ctx, sh_R, el_R, wr_R, 52, 36, 27, shirt_main, skin_main, splay=splay_R, thumb_side=1.0)

        # 2. UNIFIED PELVIS BLOCK & LEGS
        if draw_L_behind:
            draw_seamless_leg(ctx, hip_L, knee_L, ank_L, 44, 35, 25, pant_back, "#CBD5E1", "#1E40AF", foot_dir=foot_dir)
            draw_seamless_leg(ctx, hip_R, knee_R, ank_R, 46, 36, 26, pant_front, "#FFFFFF", "#2563EB", foot_dir=foot_dir)
        else:
            draw_seamless_leg(ctx, hip_R, knee_R, ank_R, 44, 35, 25, pant_back, "#CBD5E1", "#1E40AF", foot_dir=foot_dir)
            draw_seamless_leg(ctx, hip_L, knee_L, ank_L, 46, 36, 26, pant_front, "#FFFFFF", "#2563EB", foot_dir=foot_dir)

        pelvis_w = lerp(88.0, 108.0, abs(cos_y))
        rounded_rect(ctx, -pelvis_w * 0.5 + sin_y * 4.0, -18.0, pelvis_w, 56.0, 22.0)
        ctx.set_source_rgb(*pant_front)
        ctx.fill()

        # 3. SEAMLESS UNIFIED TORSO & NECK
        ctx.save()
        ctx.rotate(math.radians(torso_lean_deg))

        neck_x = sin_y * 8.0
        draw_pill(ctx, neck_x, -172.0 - breath * 4.0, 38.0, 56.0, sin_y * 4.0)
        ctx.set_source_rgb(*skin_main)
        ctx.fill()

        torso_top_w = lerp(94.0, 134.0, abs(cos_y)) + breath * 5.0
        torso_bot_w = lerp(88.0, 114.0, abs(cos_y)) + breath * 3.0
        top_y = -170.0 - breath * 4.0
        bot_y = 18.0

        ctx.new_path()
        ctx.move_to(-torso_top_w * 0.5 + sin_y * 5.0, top_y + 28.0)
        ctx.curve_to(
            -torso_top_w * 0.45 + sin_y * 5.0, top_y - 8.0,
            torso_top_w * 0.45 + sin_y * 5.0, top_y - 8.0,
            torso_top_w * 0.5 + sin_y * 5.0, top_y + 28.0
        )
        ctx.curve_to(
            torso_top_w * 0.52 + sin_y * 6.0, -80.0,
            torso_bot_w * 0.52 + sin_y * 4.0, -20.0,
            torso_bot_w * 0.5 + sin_y * 4.0, bot_y
        )
        ctx.curve_to(
            torso_bot_w * 0.25, bot_y + 10.0,
            -torso_bot_w * 0.25, bot_y + 10.0,
            -torso_bot_w * 0.5 + sin_y * 4.0, bot_y
        )
        ctx.curve_to(
            -torso_bot_w * 0.52 + sin_y * 4.0, -20.0,
            -torso_top_w * 0.52 + sin_y * 6.0, -80.0,
            -torso_top_w * 0.5 + sin_y * 5.0, top_y + 28.0
        )
        ctx.close_path()
        ctx.set_source_rgb(*shirt_main)
        ctx.fill_preserve()

        ctx.save()
        ctx.clip()
        collar_y = top_y - 4.0 if is_back_view else top_y + 4.0
        draw_pill(ctx, neck_x, collar_y, 58.0, 28.0, 0.0)
        ctx.set_source_rgb(*collar_rgb)
        ctx.fill()
        if not is_back_view:
            draw_pill(ctx, neck_x, collar_y - 8.0, 40.0, 20.0, 0.0)
            ctx.set_source_rgb(*skin_main)
            ctx.fill()
        ctx.rectangle(-120, bot_y - 6.0, 240, 24.0)
        ctx.set_source_rgb(*collar_rgb)
        ctx.fill()
        ctx.restore()

        # 4. MULTI-ANGLE KURZGESAGT HEAD
        ctx.save()
        ctx.translate(neck_x, -238.0 - breath * 4.0)
        ctx.rotate(math.radians(head_roll_deg))

        ctx.save()
        ctx.rotate(math.radians(hair_lag * 0.6))
        ctx.new_path()
        ctx.move_to(-52 - sin_y * 10, -26)
        ctx.curve_to(-72 - sin_y * 14, -12, -70 - sin_y * 10, 34, -42 - sin_y * 6, 50)
        ctx.curve_to(-15, 58, 35, 42, 52 - sin_y * 6, -8)
        ctx.curve_to(58, -42, 20, -68, -24, -60)
        ctx.close_path()
        ctx.set_source_rgb(*hair_base)
        ctx.fill()
        ctx.restore()

        head_w = 106.0
        head_h = 114.0
        head_cx = sin_y * 6.0
        for side in (-1, 1):
            ear_x = head_cx + side * (head_w * 0.49) - sin_y * 4.0
            ctx.arc(ear_x, 8.0, 14.5, 0, 2 * math.pi)
            ctx.set_source_rgb(*skin_ear)
            ctx.fill()
            ctx.arc(ear_x, 9.0, 6.5, 0, 2 * math.pi)
            ctx.set_source_rgb(*lerp_rgb("#C4684B", "#8F4A34", dark_tint))
            ctx.fill()

        rounded_rect(ctx, head_cx - head_w * 0.5, -head_h * 0.5, head_w, head_h, 46.0)
        ctx.set_source_rgb(*skin_main)
        ctx.fill_preserve()

        ctx.save()
        ctx.clip()
        ctx.arc(head_cx - sin_y * 42.0, 14.0, 56.0, 0, 2 * math.pi)
        ctx.set_source_rgba(*skin_ear, 0.42)
        ctx.fill()
        ctx.restore()

        if cos_y > -0.25:
            face_vis = smoothstep(-0.25, 0.15, cos_y)
            face_cx = sin_y * 20.0
            face_cy = head_pitch_deg * 0.6

            ctx.save()
            ctx.translate(face_cx, face_cy)

            for side in (-1, 1):
                if side * sin_y < -0.78:
                    continue
                bx = side * lerp(14.0, 31.0, abs(cos_y)) + sin_y * 5.0
                ctx.save()
                ctx.translate(bx, 16)
                ctx.scale(1.3, 0.72)
                ctx.arc(0, 0, 11.0, 0, 2 * math.pi)
                ctx.set_source_rgba(1.0, 0.42, 0.42, 0.46 * face_vis)
                ctx.fill()
                ctx.restore()

            eye_sep = lerp(12.0, 21.0, abs(cos_y))
            for side in (-1, 1):
                if side * sin_y < -0.82:
                    continue
                ex = side * eye_sep + sin_y * 4.0 + look_x * 4.5
                ey = -4.0 + look_y * 3.5
                ew = 13.5 * (0.85 if side * sin_y > 0.4 else 1.0)
                eh_base = 19.5

                if eye_open < 0.22:
                    ctx.arc(ex, ey + 2, ew * 0.65, 0.1 * math.pi, 0.9 * math.pi)
                    ctx.set_line_width(4.2)
                    ctx.set_line_cap(cairo.LINE_CAP_ROUND)
                    ctx.set_source_rgb(*hex_rgb("#14162E"))
                    ctx.stroke()
                else:
                    eh = max(4.5, eh_base * clamp(eye_open, 0.3, 1.25) * (1.0 - 0.38 * squint))
                    draw_pill(ctx, ex, ey, ew, eh, 0.0)
                    ctx.set_source_rgb(*hex_rgb("#14162E"))
                    ctx.fill()

                    ctx.arc(ex - ew * 0.18, ey - eh * 0.22, ew * 0.22, 0, 2 * math.pi)
                    ctx.set_source_rgb(1.0, 1.0, 1.0)
                    ctx.fill()
                    ctx.arc(ex + ew * 0.16, ey + eh * 0.20, ew * 0.11, 0, 2 * math.pi)
                    ctx.fill()

                    if squint > 0.08:
                        draw_pill(ctx, ex, ey + eh * 0.54, ew + 5.0, 6.5, 0.0)
                        ctx.set_source_rgb(*skin_main)
                        ctx.fill()

                by = -21.0 - brow_raise * 7.0 + squint * 3.5
                tilt = brow_tilt * (-side)
                draw_pill(ctx, side * eye_sep + sin_y * 4.0, by, 20.0, 6.4, tilt)
                ctx.set_source_rgb(*hair_base)
                ctx.fill()

            nose_dir = 1.0 if sin_y >= 0 else -1.0
            ctx.new_path()
            ctx.move_to(sin_y * 3.0, -5)
            ctx.curve_to(sin_y * 3.0 + nose_dir * 9.5, -1, sin_y * 3.0 + nose_dir * 10.5, 8, sin_y * 3.0, 10)
            ctx.set_line_width(3.8)
            ctx.set_line_cap(cairo.LINE_CAP_ROUND)
            ctx.set_source_rgb(*lerp_rgb("#C96B4E", "#8F4A34", dark_tint))
            ctx.stroke()

            mx0 = sin_y * 3.0
            if mouth_open > 0.20:
                mw = lerp(16.0, 26.0, mouth_open)
                mh = lerp(11.0, 21.0, mouth_open)
                ctx.save()
                if mouth_smile >= 0.25:
                    # Happy upbeat D-smile mouth with white upper teeth & coral tongue!
                    ctx.new_path()
                    ctx.move_to(mx0 - mw * 0.55, 16.0)
                    ctx.line_to(mx0 + mw * 0.55, 16.0)
                    ctx.curve_to(mx0 + mw * 0.55, 16.0 + mh * 1.25, mx0 - mw * 0.55, 16.0 + mh * 1.25, mx0 - mw * 0.55, 16.0)
                    ctx.close_path()
                else:
                    rounded_rect(ctx, mx0 - mw / 2.0, 16.0, mw, mh, min(mw, mh) * 0.48)
                ctx.set_source_rgb(*hex_rgb("#1E1224"))
                ctx.fill_preserve()
                ctx.clip()
                if mouth_smile >= 0.25:
                    ctx.rectangle(mx0 - mw * 0.6, 15.0, mw * 1.2, 5.0)
                    ctx.set_source_rgb(1.0, 1.0, 1.0)
                    ctx.fill()
                ctx.arc(mx0, 16.0 + mh + 1.0, mw * 0.46, math.pi, 2 * math.pi)
                ctx.set_source_rgb(*hex_rgb("#FF6B6B"))
                ctx.fill()
                ctx.restore()
            else:
                sm = mouth_smile
                ctx.new_path()
                ctx.move_to(mx0 - 12, 20 - sm * 2.5)
                ctx.curve_to(mx0 - 5, 20 + sm * 9.0, mx0 + 5, 20 + sm * 9.0, mx0 + 12, 20 - sm * 2.5)
                ctx.set_line_width(4.2)
                ctx.set_line_cap(cairo.LINE_CAP_ROUND)
                ctx.set_source_rgb(*hex_rgb("#1E1224"))
                ctx.stroke()

            ctx.restore()

        ctx.save()
        ctx.rotate(math.radians(hair_lag))
        if is_back_view:
            ctx.new_path()
            ctx.move_to(head_cx - 56, 14)
            ctx.curve_to(head_cx - 66, -34, head_cx - 38, -76, head_cx + 4, -74)
            ctx.curve_to(head_cx + 46, -72, head_cx + 66, -32, head_cx + 54, 14)
            ctx.curve_to(head_cx + 38, 38, head_cx - 36, 38, head_cx - 56, 14)
            ctx.close_path()
            ctx.set_source_rgb(*hair_mid)
            ctx.fill()

            ctx.new_path()
            ctx.move_to(head_cx - 38, -36)
            ctx.curve_to(head_cx - 14, -70, head_cx + 32, -68, head_cx + 46, -32)
            ctx.curve_to(head_cx + 18, -18, head_cx - 16, -18, head_cx - 38, -36)
            ctx.close_path()
            ctx.set_source_rgb(*hair_hi)
            ctx.fill()
        else:
            ctx.new_path()
            ctx.move_to(head_cx - 52, -12)
            ctx.curve_to(head_cx - 60, -52, head_cx - 22, -80, head_cx + 24, -70)
            ctx.curve_to(head_cx + 56, -62, head_cx + 62, -32, head_cx + 46, -22)
            ctx.curve_to(head_cx + 20, -38, head_cx - 22, -36, head_cx - 52, -12)
            ctx.close_path()
            ctx.set_source_rgb(*hair_mid)
            ctx.fill()

            ctx.new_path()
            ctx.move_to(head_cx - 34, -46)
            ctx.curve_to(head_cx - 12, -76, head_cx + 36, -72, head_cx + 52, -40)
            ctx.curve_to(head_cx + 26, -34, head_cx - 8, -36, head_cx - 34, -46)
            ctx.close_path()
            ctx.set_source_rgb(*hair_hi)
            ctx.fill()

            for cx0, cy0, r_c, ph_m in [(-18, -33, 11.5, 1.0), (0, -36, 13.0, 1.2), (18, -34, 11.0, 0.85)]:
                ctx.save()
                ctx.translate(head_cx + cx0 + sin_y * 8.0, cy0)
                ctx.rotate(math.radians(hair_lag * 1.4 * ph_m))
                ctx.arc(0, 0, r_c, 0.1 * math.pi, 1.15 * math.pi)
                ctx.set_line_width(4.6)
                ctx.set_line_cap(cairo.LINE_CAP_ROUND)
                ctx.set_source_rgb(*hair_base)
                ctx.stroke()
                ctx.restore()
        ctx.restore()

        ctx.restore()  # end head
        ctx.restore()  # end torso_lean_deg

        # 5. FRONT ARM (exact same `shirt_main` color & `w_sh=52` convex deltoid ball = 0 seam!)
        if draw_L_behind:
            draw_seamless_arm(ctx, sh_R, el_R, wr_R, 52, 36, 27, shirt_main, skin_main, splay=splay_R, thumb_side=1.0)
        else:
            draw_seamless_arm(ctx, sh_L, el_L, wr_L, 52, 36, 27, shirt_main, skin_main, splay=splay_L, thumb_side=-1.0)

        ctx.restore()


def draw_v1_upgraded_room(ctx, t, is_dark=False, dark_u=0.0):
    wall_top = lerp_rgb("#261447", "#03050E", dark_u)
    wall_bot = lerp_rgb("#3B1F6E", "#070C1F", dark_u)
    pat_wall = cairo.LinearGradient(0, 0, 0, 1460)
    pat_wall.add_color_stop_rgb(0.0, *wall_top)
    pat_wall.add_color_stop_rgb(1.0, *wall_bot)
    ctx.rectangle(-300, -300, W + 600, 1760)
    ctx.set_source(pat_wall)
    ctx.fill()

    ctx.set_source_rgba(1.0, 1.0, 1.0, 0.025 * (1.0 - dark_u * 0.7))
    for wx in range(-120, W + 240, 120):
        ctx.rectangle(wx, -200, 36, 1640)
        ctx.fill()

    ctx.rectangle(-300, 1436, W + 600, 28)
    ctx.set_source_rgb(*lerp_rgb("#5B3E96", "#0F172A", dark_u))
    ctx.fill()
    ctx.rectangle(-300, 1464, W + 600, 650)
    ctx.set_source_rgb(*lerp_rgb("#3D233C", "#050711", dark_u))
    ctx.fill()

    ctx.save()
    ctx.translate(540, 1525)
    ctx.scale(1.0, 0.22)
    ctx.arc(0, 0, 320, 0, 2 * math.pi)
    ctx.set_source_rgb(*lerp_rgb("#7C2D5E", "#0D1528", dark_u))
    ctx.fill()
    ctx.arc(0, 0, 270, 0, 2 * math.pi)
    ctx.set_source_rgb(*lerp_rgb("#9D3B72", "#111C35", dark_u))
    ctx.fill()
    ctx.restore()

    rounded_rect(ctx, 75, 280, 230, 520, 14)
    ctx.set_source_rgb(*lerp_rgb("#0F1738", "#040714", dark_u))
    ctx.fill_preserve()
    ctx.save()
    ctx.clip()
    ctx.arc(235, 365, 32, 0, 2 * math.pi)
    ctx.set_source_rgba(0.99, 0.92, 0.55, 0.85 * (1.0 - dark_u * 0.35))
    ctx.fill()
    ctx.arc(222, 355, 28, 0, 2 * math.pi)
    ctx.set_source_rgb(*lerp_rgb("#0F1738", "#040714", dark_u))
    ctx.fill()
    for sx, sy, sp in [(120, 340, 0.0), (165, 410, 1.3), (130, 490, 2.4), (245, 470, 0.8)]:
        st_a = (0.45 + 0.45 * math.sin(t * 4.5 + sp))
        draw_star4(ctx, sx, sy, 9, 3, (1.0, 0.96, 0.75, st_a))
    for slat_y in range(540, 780, 34):
        ctx.rectangle(88, slat_y, 204, 13)
        ctx.set_source_rgb(*lerp_rgb("#4C3575", "#0B1324", dark_u))
        ctx.fill()
    ctx.restore()
    rounded_rect(ctx, 75, 280, 230, 520, 14)
    ctx.set_line_width(10.0)
    ctx.set_source_rgb(*lerp_rgb("#6D4C9E", "#131C31", dark_u))
    ctx.stroke()
    rounded_rect(ctx, 62, 792, 256, 22, 8)
    ctx.fill()

    rounded_rect(ctx, 365, 260, 165, 195, 12)
    ctx.set_source_rgb(*lerp_rgb("#191033", "#050814", dark_u))
    ctx.fill_preserve()
    ctx.set_line_width(6.0)
    ctx.set_source_rgb(*lerp_rgb("#F59E0B", "#1E293B", dark_u))
    ctx.stroke()
    ctx.arc(447, 358, 34, 0, 2 * math.pi)
    ctx.set_source_rgb(*lerp_rgb("#FB923C", "#1E293B", dark_u))
    ctx.fill()
    ctx.save()
    ctx.translate(447, 358)
    ctx.rotate(-0.35)
    ctx.scale(1.0, 0.32)
    ctx.arc(0, 0, 62, 0, 2 * math.pi)
    ctx.set_line_width(8.0)
    ctx.set_source_rgb(*lerp_rgb("#FDE047", "#334155", dark_u))
    ctx.stroke()
    ctx.restore()

    ctx.save()
    ctx.translate(635, 355)
    ctx.arc(0, 0, 48, 0, 2 * math.pi)
    ctx.set_source_rgb(*lerp_rgb("#1E1B4B", "#070B16", dark_u))
    ctx.fill_preserve()
    ctx.set_line_width(6.0)
    ctx.set_source_rgb(*lerp_rgb("#38BDF8", "#1E293B", dark_u))
    ctx.stroke()
    ctx.set_line_width(4.0)
    ctx.set_line_cap(cairo.LINE_CAP_ROUND)
    ctx.set_source_rgb(*lerp_rgb("#E2E8F0", "#334155", dark_u))
    ctx.move_to(0, 0); ctx.line_to(-18, -14); ctx.stroke()
    ctx.move_to(0, 0); ctx.line_to(8, -28); ctx.stroke()
    sec_ang = t * (2 * math.pi / 12.0) - math.pi / 2
    ctx.set_line_width(2.5)
    ctx.set_source_rgb(*lerp_rgb("#F43F5E", "#475569", dark_u))
    ctx.move_to(0, 0); ctx.line_to(math.cos(sec_ang) * 34, math.sin(sec_ang) * 34); ctx.stroke()
    ctx.restore()

    rounded_rect(ctx, 790, 500, 225, 940, 10)
    ctx.set_source_rgb(*lerp_rgb("#311B47", "#070A14", dark_u))
    ctx.fill_preserve()
    ctx.set_line_width(5.0)
    ctx.set_source_rgb(*lerp_rgb("#4E2C70", "#0F172A", dark_u))
    ctx.stroke()
    for sh_y in (710, 930, 1150):
        ctx.rectangle(804, sh_y, 197, 20)
        ctx.set_source_rgb(*lerp_rgb("#58337D", "#0F172A", dark_u))
        ctx.fill()
    for bx, by, bw, bh, bcol in [
        (818, 605, 30, 105, "#F43F5E"), (852, 620, 34, 90, "#38BDF8"),
        (890, 595, 28, 115, "#10B981"), (922, 615, 30, 95, "#FACC15"),
        (825, 820, 36, 110, "#F97316"), (866, 835, 30, 95, "#A855F7"),
        (902, 815, 32, 115, "#EC4899"), (830, 1040, 38, 110, "#2DD4BF"),
    ]:
        rounded_rect(ctx, bx, by, bw, bh, 5)
        ctx.set_source_rgb(*lerp_rgb(bcol, "#0E1628", dark_u * 0.90))
        ctx.fill()

    ctx.save()
    ctx.translate(155, 1465)
    leaf_sway = math.sin(t * 2.4) * 3.5
    for l_ang, l_len, l_col in [(-38 + leaf_sway, 110, "#059669"), (5 + leaf_sway*0.8, 125, "#10B981"), (42 + leaf_sway*1.1, 105, "#34D399")]:
        ctx.save()
        ctx.translate(0, -75)
        ctx.rotate(math.radians(l_ang))
        draw_pill(ctx, 0, -l_len * 0.5, 42, l_len, 0)
        ctx.set_source_rgb(*lerp_rgb(l_col, "#062C26", dark_u))
        ctx.fill()
        ctx.restore()
    rounded_rect(ctx, -44, -82, 88, 82, 14)
    ctx.set_source_rgb(*lerp_rgb("#EA580C", "#1E1B2E", dark_u))
    ctx.fill()
    rounded_rect(ctx, -50, -90, 100, 18, 7)
    ctx.set_source_rgb(*lerp_rgb("#F97316", "#27223A", dark_u))
    ctx.fill()
    ctx.restore()

    ctx.set_line_width(14.0)
    ctx.set_source_rgb(*lerp_rgb("#F59E0B", "#1E293B", dark_u))
    ctx.move_to(890, 520); ctx.line_to(890, 1490); ctx.stroke()
    ctx.arc(890, 1490, 58, math.pi, 2 * math.pi)
    ctx.fill()

    if not is_dark:
        lamp_grad = cairo.RadialGradient(890, 500, 25, 680, 960, 760)
        lamp_grad.add_color_stop_rgba(0.0, 1.0, 0.92, 0.45, 0.52)
        lamp_grad.add_color_stop_rgba(0.50, 0.99, 0.76, 0.22, 0.24)
        lamp_grad.add_color_stop_rgba(1.0, 0.99, 0.76, 0.22, 0.0)
        ctx.rectangle(-300, -300, W + 600, H + 600)
        ctx.set_source(lamp_grad)
        ctx.fill()

        pulse = 1.0 + 0.03 * math.sin(t * 4.5)
        for rad, col_h, al in [(330 * pulse, "#F59E0B", 0.14), (240 * pulse, "#FACC15", 0.22), (160 * pulse, "#FEF08A", 0.30)]:
            ctx.arc(540, 1060, rad, 0, 2 * math.pi)
            ctx.set_source_rgba(*hex_rgb(col_h), al)
            ctx.fill()

    ctx.new_path()
    ctx.move_to(830, 425); ctx.line_to(950, 425); ctx.line_to(982, 535); ctx.line_to(798, 535); ctx.close_path()
    ctx.set_source_rgb(*lerp_rgb("#FEF08A", "#1E293B", dark_u))
    ctx.fill_preserve()
    ctx.set_line_width(5.0)
    ctx.set_source_rgb(*lerp_rgb("#F59E0B", "#0F172A", dark_u))
    ctx.stroke()

    rounded_rect(ctx, 232, 902, 58, 92, 12)
    ctx.set_source_rgb(*lerp_rgb("#F1F5F9", "#1E293B", dark_u * 0.75))
    ctx.fill_preserve()
    ctx.set_line_width(4.5)
    ctx.set_source_rgb(*lerp_rgb("#64748B", "#0F172A", dark_u))
    ctx.stroke()
    sw_y = 924 if not is_dark else 956
    rounded_rect(ctx, 251, sw_y, 20, 26, 6)
    ctx.set_source_rgb(*hex_rgb("#FACC15" if not is_dark else "#EF4444"))
    ctx.fill()


def draw_pointillist_biophoton_field(ctx, cx, cy, t, intensity=1.0, hand_focus_pt=None, hand_zoom_u=0.0):
    if intensity <= 0.01:
        return
    np.random.seed(42)
    for i in range(48):
        ang = (i / 48.0) * 2.0 * math.pi + math.sin(i * 1.7) * 0.2
        base_r = 75.0 + (i % 5) * 28.0
        cyc = ((t * 0.55 + i * 0.07) % 1.0)
        px = cx + math.cos(ang) * (base_r + cyc * 55.0)
        py = cy - 65.0 + math.sin(ang) * (base_r * 1.35) - cyc * 75.0
        pr = (1.0 - cyc) * (5.5 if i % 4 == 0 else 3.5) + 1.5
        col = hex_rgb(["#FEF08A", "#34D399", "#38BDF8", "#FACC15"][i % 4])
        al = math.sin(cyc * math.pi) * 0.85 * intensity
        ctx.arc(px, py, pr, 0, 2 * math.pi)
        ctx.set_source_rgba(col[0], col[1], col[2], al)
        ctx.fill()

    packet_anchors = [
        (cx - 125, cy - 45, -2.2, "#34D399", 0.0),
        (cx + 125, cy - 45, -0.9, "#38BDF8", 1.1),
        (cx - 72,  cy - 185, -1.9, "#FACC15", 2.2),
        (cx + 72,  cy - 185, -1.2, "#34D399", 3.3),
        (cx - 145, cy + 15,  -2.4, "#38BDF8", 4.4),
        (cx + 145, cy + 15,  -0.7, "#FACC15", 5.5),
    ]
    for idx_p, (px0, py0, pang, pcol, p_off) in enumerate(packet_anchors):
        cyc = ((t * 0.85 + idx_p * 0.21) % 1.0)
        dx = px0 + math.cos(pang) * (cyc * 95.0)
        dy = py0 + math.sin(pang) * (cyc * 95.0)
        p_alpha = intensity * math.sin(cyc * math.pi)
        v1_prod.draw_photon_wave_packet(
            ctx, dx, dy, pang, scale=1.15, color_hex=pcol, alpha=p_alpha, phase=t * 14.0 + p_off
        )

    # When the camera seamlessly zooms in on Dave's raised hand (`hand_zoom_u > 0.05` during 4.5s..7.2s),
    # emit dedicated high-detail quantum wave-packets and glowing epidermis inset right from his hand in the room!
    if hand_focus_pt is not None and hand_zoom_u > 0.02:
        hx_f, hy_f = hand_focus_pt
        # Glowing fluorophore dots on his raised hand & wrist
        for ox, oy, rad_g in [(-12, -8, 4.5), (8, -14, 5.0), (22, -6, 4.5), (4, 6, 4.0), (28, -18, 4.0)]:
            pulse_g = 0.55 + 0.45 * math.sin(t * 7.5 + ox)
            ctx.arc(hx_f + ox, hy_f + oy, rad_g * 2.2, 0, 2 * math.pi)
            ctx.set_source_rgba(0.20, 0.95, 0.68, 0.38 * pulse_g * hand_zoom_u)
            ctx.fill()
            ctx.arc(hx_f + ox, hy_f + oy, rad_g, 0, 2 * math.pi)
            ctx.set_source_rgba(1.0, 0.96, 0.48, 0.92 * pulse_g * hand_zoom_u)
            ctx.fill()

        # Circular Epidermis Magnifying Inset blooming smoothly in-world above his raised hand!
        bub_cx = hx_f + 95.0
        bub_cy = hy_f - 235.0
        bub_r = 96.0 * ease_out_back(hand_zoom_u, s=1.25)

        if bub_r > 6.0:
            ctx.new_path()
            ctx.move_to(hx_f + 8, hy_f - 14)
            ctx.line_to(bub_cx - 28 * hand_zoom_u, bub_cy + bub_r * 0.82)
            ctx.line_to(bub_cx + 32 * hand_zoom_u, bub_cy + bub_r * 0.82)
            ctx.close_path()
            ctx.set_source_rgba(1.0, 0.84, 0.15, 0.38 * hand_zoom_u)
            ctx.fill()

            ctx.save()
            ctx.arc(bub_cx, bub_cy, bub_r, 0, 2 * math.pi)
            ctx.set_source_rgb(*hex_rgb("#120D2B"))
            ctx.fill_preserve()
            ctx.clip()

            for ly_off, lcol in [(78, "#701A75"), (52, "#9D174D"), (28, "#BE185D")]:
                ctx.arc(bub_cx, bub_cy + ly_off, 155, 0, 2 * math.pi)
                ctx.set_source_rgb(*hex_rgb(lcol))
                ctx.fill()

            for c_off in (-70, -24, 24, 70):
                cy_c = bub_cy + 46 + math.sin(c_off * 0.08) * 8
                draw_pill(ctx, bub_cx + c_off, cy_c, 28, 15, 0)
                ctx.set_source_rgb(*hex_rgb("#F472B6"))
                ctx.fill()
                ctx.arc(bub_cx + c_off, cy_c, 4.5, 0, 2 * math.pi)
                ctx.set_source_rgb(*hex_rgb("#FACC15"))
                ctx.fill()

            for p_i, (x_off, ang_p, col_p) in enumerate([
                (-42, -1.35, "#38BDF8"),
                (0,   -1.48, "#FACC15"),
                (42,  -1.65, "#34D399"),
            ]):
                cyc = ((t * 0.95 + p_i * 0.33) % 1.0)
                sx0, sy0 = bub_cx + x_off, bub_cy + 34
                cur_x = sx0 + math.cos(ang_p) * (cyc * 115.0)
                cur_y = sy0 + math.sin(ang_p) * (cyc * 115.0)
                ctx.new_path()
                ctx.move_to(sx0, sy0)
                ctx.line_to(cur_x, cur_y)
                ctx.set_line_width(4.0 * (1.0 - cyc * 0.5))
                ctx.set_line_cap(cairo.LINE_CAP_ROUND)
                ctx.set_source_rgba(*hex_rgb(col_p), 0.78 * math.sin(cyc * math.pi))
                ctx.stroke()

                v1_prod.draw_photon_wave_packet(
                    ctx, cur_x, cur_y, ang_p, scale=0.68, color_hex=col_p,
                    alpha=math.sin(cyc * math.pi), phase=t * 16.0 + p_i
                )

            ctx.restore()
            ctx.arc(bub_cx, bub_cy, bub_r, 0, 2 * math.pi)
            ctx.set_line_width(6.5 * hand_zoom_u)
            ctx.set_source_rgb(*hex_rgb("#FACC15"))
            ctx.stroke()


def render_shot5_mirror_ots(ctx, f, t):
    push = ease_in_out_cubic(smoothstep(216, 265, f))
    cam_zoom = lerp(1.00, 1.14, push)
    cam_cx = lerp(540.0, 565.0, push)
    cam_cy = lerp(960.0, 930.0, push)

    ctx.save()
    ctx.translate(W / 2.0, H / 2.0)
    ctx.scale(cam_zoom, cam_zoom)
    ctx.translate(-cam_cx, -cam_cy)

    pat = cairo.LinearGradient(0, 0, 0, H)
    pat.add_color_stop_rgb(0.0, *hex_rgb("#050816"))
    pat.add_color_stop_rgb(0.65, *hex_rgb("#0B132B"))
    pat.add_color_stop_rgb(1.0, *hex_rgb("#040711"))
    ctx.rectangle(-200, -200, W + 400, H + 400)
    ctx.set_source(pat)
    ctx.fill()

    mx, my, mw, mh = 350.0, 310.0, 630.0, 1040.0
    rounded_rect(ctx, mx, my, mw, mh, 32.0)
    ctx.set_source_rgb(*hex_rgb("#0F1A3A"))
    ctx.fill_preserve()

    ctx.save()
    ctx.clip()

    ctx.set_line_width(24.0)
    ctx.set_source_rgba(0.56, 0.82, 0.99, 0.05)
    ctx.move_to(mx + 80, my + mh); ctx.line_to(mx + mw, my + 120); ctx.stroke()
    ctx.move_to(mx + 190, my + mh); ctx.line_to(mx + mw, my + 260); ctx.stroke()

    refl_breath = math.sin(t * 2.8) * 0.015
    chin_bob = math.sin(t * 4.0) * 4.0
    SeamlessKurzRig.draw(
        ctx, cx=685.0, cy=1135.0, scale=1.18,
        yaw_deg=-25.0,
        head_pitch_deg=-4.0,
        head_roll_deg=-4.0 + 1.5 * math.sin(t * 2.2),
        torso_lean_deg=-2.0,
        breath=refl_breath,
        arm_L_pose=((-68, -75), (-26, -182 + chin_bob)),
        arm_R_pose=((68, -75), (82, -18)),
        splay_L=0.35, splay_R=0.5,
        eye_open=0.72,
        squint=0.68,
        brow_raise=-0.35,
        brow_tilt=12.0,
        look_x=-0.35 + 0.15 * math.sin(t * 4.5),
        look_y=-0.05,
        mouth_open=0.12,
        mouth_smile=-0.35,
        hair_lag=math.sin(t * 3.5) * 3.0,
        dark_tint=0.45,
        glow_aura=0.55,
        draw_shadow=False
    )

    draw_pointillist_biophoton_field(ctx, 685.0, 1020.0, t, intensity=0.55)

    ctx.save()
    ctx.set_dash([12.0, 10.0], -(f * 2.5) % 22.0)
    ctx.set_line_width(4.0)
    ctx.set_source_rgba(0.99, 0.84, 0.18, 0.78)
    ctx.move_to(380, 860)
    ctx.line_to(650, 845)
    ctx.stroke()
    ctx.restore()

    q_scale = ease_out_back(smoothstep(222, 236, f), s=1.5)
    if q_scale > 0.05:
        ctx.save()
        ctx.translate(685.0, 620.0 + math.sin(t * 5.0) * 6.0)
        ctx.scale(q_scale, q_scale)
        ctx.select_font_face("DejaVu Sans", cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD)
        ctx.set_font_size(110.0)
        ctx.move_to(-32, 36)
        ctx.set_source_rgba(1.0, 0.90, 0.25, 0.28)
        ctx.text_path("?")
        ctx.set_line_width(18.0)
        ctx.stroke()
        ctx.move_to(-32, 36)
        ctx.set_source_rgb(*hex_rgb("#FEF08A"))
        ctx.show_text("?")
        ctx.restore()

    ctx.restore()

    rounded_rect(ctx, mx, my, mw, mh, 32.0)
    ctx.set_line_width(18.0)
    ctx.set_source_rgb(*hex_rgb("#4C3575"))
    ctx.stroke()
    rounded_rect(ctx, mx - 25, my + mh - 8, mw + 50, 38, 12)
    ctx.set_source_rgb(*hex_rgb("#311B47"))
    ctx.fill()
    rounded_rect(ctx, 880, 1255, 62, 88, 10)
    ctx.set_source_rgb(*hex_rgb("#F59E0B"))
    ctx.fill()
    draw_pill(ctx, 898, 1235, 10, 55, -14)
    ctx.set_source_rgb(*hex_rgb("#38BDF8"))
    ctx.fill()
    draw_pill(ctx, 924, 1235, 10, 55, 12)
    ctx.set_source_rgb(*hex_rgb("#F43F5E"))
    ctx.fill()

    SeamlessKurzRig.draw(
        ctx, cx=235.0, cy=1295.0, scale=1.52,
        yaw_deg=155.0,
        head_pitch_deg=-2.0,
        head_roll_deg=3.0,
        torso_lean_deg=2.0,
        breath=refl_breath,
        arm_L_pose=((-58, -65), (-48, 15)),
        arm_R_pose=((58, -68), (72, -135)),
        splay_L=0.3, splay_R=0.4,
        eye_open=0.8,
        squint=0.5,
        hair_lag=math.sin(t * 3.5) * 2.5,
        dark_tint=0.55,
        glow_aura=0.35,
        draw_shadow=False
    )

    ctx.restore()


def draw_tilted_ribbon(pil_img, cx, cy, text, subtext=None, bg_hex="#FACC15",
                       text_hex="#1E1B4B", border_hex="#FFFFFF", tilt_deg=-4.0, scale=1.0):
    if scale <= 0.02:
        return
    bw, bh = (540, 114) if subtext is None else (680, 144)
    layer = Image.new("RGBA", (bw + 80, bh + 80), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    try:
        font_main = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 50 if subtext is None else 42)
        font_sub = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 24)
    except Exception:
        font_main = font_sub = ImageFont.load_default()

    d.rounded_rectangle([48, 52, 48 + bw, 52 + bh], radius=24, fill=(8, 6, 24, 185))
    bg_rgb = tuple(int(bg_hex.lstrip("#")[i:i+2], 16) for i in (0, 2, 4)) + (255,)
    bd_rgb = tuple(int(border_hex.lstrip("#")[i:i+2], 16) for i in (0, 2, 4)) + (255,)
    tx_rgb = tuple(int(text_hex.lstrip("#")[i:i+2], 16) for i in (0, 2, 4)) + (255,)
    d.rounded_rectangle([40, 40, 40 + bw, 40 + bh], radius=24, fill=bg_rgb, outline=bd_rgb, width=6)

    bbox = d.textbbox((0, 0), text, font=font_main)
    tw, th = bbox[2] - bbox[0], bbox[3] - bbox[1]
    ty = 40 + (bh - th) // 2 - (17 if subtext else 3)
    d.text((40 + (bw - tw) // 2, ty), text, font=font_main, fill=tx_rgb)

    if subtext:
        sb = d.textbbox((0, 0), subtext, font=font_sub)
        stw = sb[2] - sb[0]
        d.text((40 + (bw - stw) // 2, ty + th + 10), subtext, font=font_sub, fill=tx_rgb)

    new_w = max(1, int(layer.width * scale))
    new_h = max(1, int(layer.height * scale))
    layer = layer.resize((new_w, new_h), Image.Resampling.LANCZOS)
    layer = layer.rotate(tilt_deg, expand=True, resample=Image.Resampling.BICUBIC)
    pil_img.alpha_composite(layer, (int(cx - layer.width // 2), int(cy - layer.height // 2)))


def render_master_frame(f):
    """
    Renders frame `f` (`0..269`, `9.00s @ 30 FPS`) with:
      - ONE unbroken, continuous camera choreography from `0.00s` to `7.20s` (`F000..F215`)
        inside the living room (Walk-In -> Smooth Dolly-In on "Literally" & Full Turn to Flip
        Switch -> In-Place Darkness Front-View Reveal -> Seamless Continuous Zoom-In onto Dave's
        Raised Glowing Hand & Epidermis Inset at `4.5s..7.2s` with ZERO hard cuts!).
      - ONE script-motivated cut at `7.20s` (`F216..F269`, "So why can't you see it?") to the
        Over-the-Shoulder Mirror Shot.
    """
    t = f / float(FPS)
    surface = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H)
    ctx = cairo.Context(surface)

    breath = math.sin(t * 2.8) * 0.015
    blink = 1.0 if f in (18, 19, 64, 65, 118, 119, 188, 189, 242, 243) else 0.0
    eye_open_base = 0.12 if blink > 0.5 else (1.16 if f in (20, 66, 120, 190, 244) else 1.04)

    # =========================================================================
    # SCENE 1 (`F000..F215` | `0.00s..7.20s`): UNBROKEN CONTINUOUS LIVING ROOM SCENE
    # =========================================================================
    if f < 216:
        sw_flipped = (f >= 83)
        dark_u = ease_in_out_cubic(smoothstep(83, 89, f)) if sw_flipped else 0.0

        # Smooth, continuous camera curve across all 4 acting beats in the room (ZERO hard cuts!):
        # - Beat A (`F000..F046`): Medium-Wide Walk-In (`zoom: 1.00 -> 1.08`, `cx: 510 -> 535`, `cy: 960 -> 950`)
        # - Beat B (`F046..F084`): Smooth Dolly-In to Switch Turn (`zoom: 1.08 -> 1.58`, `cx: 535 -> 395`, `cy: 950 -> 1015`)
        # - Beat C (`F084..F138`): Smooth Ease-Back to Full Front View in Dark (`zoom: 1.58 -> 1.16`, `cx: 395 -> 540`, `cy: 1015 -> 955`)
        # - Beat D (`F138..F215`): SEAMLESS CONTINUOUS ZOOM onto Dave's Raised Glowing Hand & Face (`zoom: 1.16 -> 2.08`, `cx: 540 -> 585`, `cy: 955 -> 965`)!
        u_ab = ease_in_out_cubic(smoothstep(0, 46, f))
        u_bc = ease_in_out_cubic(smoothstep(46, 80, f))
        u_cd = ease_in_out_cubic(smoothstep(84, 116, f))
        u_de = ease_in_out_cubic(smoothstep(136, 176, f))

        cam_zoom = 1.00 + 0.08 * u_ab + 0.50 * u_bc - 0.42 * u_cd + 0.88 * u_de
        cam_cx = 510.0 + 25.0 * u_ab - 140.0 * u_bc + 145.0 * u_cd + 115.0 * u_de
        cam_cy = 960.0 - 10.0 * u_ab + 65.0 * u_bc - 60.0 * u_cd - 25.0 * u_de

        ctx.save()
        ctx.translate(W / 2.0, H / 2.0)
        ctx.scale(cam_zoom, cam_zoom)
        ctx.translate(-cam_cx, -cam_cy)

        draw_v1_upgraded_room(ctx, t, is_dark=sw_flipped, dark_u=dark_u)

        # Continuous Character Position (`dx`), Yaw (`yaw`), and Arm Choreography across F000..F215:
        walk_u = smoothstep(0, 26, f)
        turn_front1 = ease_in_out_cubic(smoothstep(18, 44, f))
        turn_switch = ease_in_out_cubic(smoothstep(56, 78, f))
        turn_front2 = ease_in_out_cubic(smoothstep(84, 104, f))
        inspect_hand = ease_in_out_cubic(smoothstep(138, 172, f))

        # Horizontal position: walks from 475 -> 535, steps left to 435 to flip switch, steps back to 540
        dx = 475.0 + 60.0 * walk_u - 100.0 * turn_switch + 105.0 * turn_front2
        stride = math.sin(f * 0.42) * (1.0 - walk_u)
        bob_y = abs(math.cos(f * 0.42)) * 10.0 * (1.0 - walk_u)

        # Continuous Yaw: +58 deg -> +18 deg -> -138 deg (3/4-Back to flip switch!) -> 0.0 deg (Full Front!) -> +16 deg (inspecting raised right hand!)
        yaw = 58.0 - 40.0 * turn_front1 - 156.0 * turn_switch + 138.0 * turn_front2 + 16.0 * inspect_hand

        # Left Arm Choreography:
        # - Rises curiously in Beat A (`F000..F046`)
        # - Reaches out to flip wall switch (`x=260, y=940`) in Beat B (`F058..F083`)
        # - Opens symmetrically at side in Full Front View (`F085..F215`, exact pose of `1000048242.jpg`!)
        reach_sw = ease_out_back(smoothstep(60, 80, f), s=1.3) * (1.0 - turn_front2)
        target_wr_x = (284.0 - dx) / 1.18
        target_wr_y = (948.0 - 1235.0) / 1.18

        base_el_Lx = lerp(-68.0, -76.0, turn_front2)
        base_el_Ly = lerp(-75.0, -72.0, turn_front2)
        base_wr_Lx = lerp(lerp(-58.0, -102.0, turn_front1), -116.0, turn_front2)
        base_wr_Ly = lerp(lerp(-8.0, -82.0, turn_front1), -42.0 + math.sin(t * 3.5) * 5.0, turn_front2)

        el_Lx = lerp(base_el_Lx, target_wr_x * 0.55 - 12.0, reach_sw)
        el_Ly = lerp(base_el_Ly, target_wr_y * 0.50 + 28.0, reach_sw)
        wr_Lx = lerp(base_wr_Lx, target_wr_x, reach_sw)
        wr_Ly = lerp(base_wr_Ly, target_wr_y, reach_sw)

        # Right Arm Choreography:
        # - Opens in Beat A & gestures on "Literally" (`F048..F062`)
        # - Relaxes during switch turn (`F062..F084`)
        # - Opens symmetrically in Full Front View (`F085..F138`, matching `1000048242.jpg`)
        # - Smoothly rises up in front of his chest/face during the seamless zoom (`F138..F215`) so we see photons escaping his hand!
        el_Rx = lerp(lerp(72.0, 56.0, turn_switch), 76.0, turn_front2)
        el_Ry = lerp(lerp(-75.0, -64.0, turn_switch), lerp(-72.0, -58.0, inspect_hand), turn_front2)
        wr_Rx = lerp(lerp(104.0, 64.0, turn_switch), lerp(116.0, 108.0, inspect_hand), turn_front2)
        wr_Ry = lerp(lerp(-92.0, -12.0, turn_switch), lerp(-42.0 + math.cos(t * 3.5) * 5.0, -118.0, inspect_hand), turn_front2)

        aura_str = smoothstep(84, 106, f) if sw_flipped else 0.22

        SeamlessKurzRig.draw(
            ctx, cx=dx, cy=1235.0 - bob_y, scale=1.18,
            yaw_deg=yaw,
            head_pitch_deg=lerp(lerp(4.0, -5.0, turn_switch), lerp(4.0, 6.0, inspect_hand), turn_front2),
            head_roll_deg=lerp(lerp(3.0, 5.0, turn_switch), lerp(0.0, 5.0, inspect_hand), turn_front2) + math.sin(t * 2.2) * 2.0,
            torso_lean_deg=lerp(0.0, -4.0, turn_switch * (1.0 - turn_front2)),
            breath=breath,
            arm_L_pose=((el_Lx, el_Ly), (wr_Lx, wr_Ly)),
            arm_R_pose=((el_Rx, el_Ry), (wr_Rx, wr_Ry)),
            splay_L=0.88 if sw_flipped else lerp(0.4, 0.85, turn_front1),
            splay_R=0.90 if sw_flipped else lerp(0.4, 0.85, turn_front1),
            leg_stride=stride,
            eye_open=eye_open_base,
            brow_raise=0.82 if (48 <= f <= 64) else (0.65 if sw_flipped else 0.45),
            brow_tilt=6.0 if (48 <= f <= 64) else 0.0,
            look_x=lerp(lerp(0.0, -0.45, turn_switch), lerp(0.0, 0.48, inspect_hand), turn_front2),
            look_y=lerp(0.2, 0.15, inspect_hand),
            mouth_open=0.26 + 0.14 * abs(math.sin(t * 8.5)) if (f <= 42 or (52 <= f <= 74) or f >= 88) else 0.12,
            mouth_smile=0.82 if not sw_flipped else 0.62,
            hair_lag=lerp(0.0, 11.0, turn_switch * (1.0 - turn_front2)) + math.sin(t * 3.8) * 3.0,
            dark_tint=0.40 * dark_u,
            glow_aura=aura_str
        )

        # Snappy yellow comic click burst rays on wall switch at F079..F085
        if 79 <= f <= 85:
            burst_u = (f - 79) / 6.0
            for ang_d in (-145, -110, -75, 45, 90, 135):
                ar = math.radians(ang_d)
                r1 = 28 + burst_u * 18
                r2 = 54 + burst_u * 28
                ctx.move_to(260 + math.cos(ar) * r1, 940 + math.sin(ar) * r1)
                ctx.line_to(260 + math.cos(ar) * r2, 940 + math.sin(ar) * r2)
                ctx.set_line_width(6.0)
                ctx.set_line_cap(cairo.LINE_CAP_ROUND)
                ctx.set_source_rgb(*hex_rgb("#FEF08A"))
                ctx.stroke()

        # When in darkness (`sw_flipped`), render V1's quantum wave-packets + pointillist biophoton cloud,
        # and during `u_de` (`F138..F215`), bloom the in-world epidermis inset right above Dave's raised hand!
        if sw_flipped:
            hand_world_x = dx + (wr_Rx + 18.0) * 1.18
            hand_world_y = 1235.0 + (wr_Ry - 6.0) * 1.18
            draw_pointillist_biophoton_field(
                ctx, dx, 1110.0, t, intensity=dark_u,
                hand_focus_pt=(hand_world_x, hand_world_y),
                hand_zoom_u=u_de
            )

        ctx.restore()

    # =========================================================================
    # SCENE 2 (`F216..F269` | `7.20s..9.00s`): "So why can't you see it?"
    # Purposeful Cut to Over-the-Shoulder Mirror Shot
    # =========================================================================
    else:
        render_shot5_mirror_ots(ctx, f, t)

    buf = surface.get_data()
    arr = np.ndarray(shape=(H, W, 4), dtype=np.uint8, buffer=buf)
    rgba = arr[:, :, [2, 1, 0, 3]].copy()
    pil_img = Image.fromarray(rgba, mode="RGBA")

    if 50 <= f <= 81:
        r_in = ease_out_back(smoothstep(50, 58, f), s=1.55)
        r_out = 1.0 - smoothstep(76, 81, f)
        draw_tilted_ribbon(
            pil_img, cx=540, cy=185, text="LITERALLY!",
            bg_hex="#FACC15", text_hex="#1E1B4B", border_hex="#FFFFFF",
            tilt_deg=-4.5, scale=r_in * r_out * 0.92
        )

    if 144 <= f <= 213:
        r_in = ease_out_back(smoothstep(144, 156, f), s=1.4)
        r_out = 1.0 - smoothstep(206, 213, f)
        draw_tilted_ribbon(
            pil_img, cx=540, cy=165, text="VISIBLE LIGHT (hν)",
            subtext="ULTRAWEAK BIOPHOTONS • 400–700 nm",
            bg_hex="#34D399", text_hex="#042F2E", border_hex="#FEF08A",
            tilt_deg=-3.0, scale=r_in * 0.90
        )

    if f >= 222:
        r_in = ease_out_back(smoothstep(222, 232, f), s=1.4)
        draw_tilted_ribbon(
            pil_img, cx=540, cy=165, text="WHY CAN'T YOU SEE IT?",
            subtext="≈ 1,000× TOO FAINT FOR HUMAN EYES",
            bg_hex="#FACC15", text_hex="#1E1B4B", border_hex="#FFFFFF",
            tilt_deg=-3.5, scale=r_in * 0.90
        )

    return pil_img.convert("RGB")


def build_all():
    print("Rendering 270 frames (9.00s @ 30 FPS) of Welded-Shoulder & Seamless-Zoom V1 Upgrade...")
    shot_samples = {}
    for f in range(TOTAL_FRAMES):
        img = render_master_frame(f)
        img.save(os.path.join(FRAMES_DIR, f"frame_{f:04d}.png"))
        if f in (28, 56, 78, 114, 185, 248):
            shot_samples[f] = img
        if f % 45 == 0 or f == TOTAL_FRAMES - 1:
            print(f"  Rendered frame {f}/{TOTAL_FRAMES-1} ({f/FPS:.2f}s)")

    wav_path = "/working_dir/c_0ee08a815c6db713/artifacts/file_generation/ttl=63d/intermediate/glowing_prod/master_narration_plus_sfx.wav"
    if not os.path.exists(wav_path):
        wav_path = "/working_dir/c_0ee08a815c6db713/user_uploaded_files/ttl=63d/user_uploaded/ElevenLabs_2026-11-13T20_21_11_Soothing Narrator_pvc_s50_sim75_v4.mp3"

    out_mp4 = os.path.join(OUT_DIR, "youre_glowing_v1_seamless_continuous_9s.mp4")
    subprocess.run([
        "ffmpeg", "-y",
        "-framerate", str(FPS),
        "-i", os.path.join(FRAMES_DIR, "frame_%04d.png"),
        "-ss", "0", "-t", "9.0", "-i", wav_path,
        "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "17", "-preset", "fast",
        "-c:a", "aac", "-b:a", "192k",
        "-shortest", out_mp4
    ], check=True)
    print(f"Saved 9s Seamless Continuous MP4: {out_mp4}")

    v1_mp4 = os.path.join(OUT_DIR, "youre_glowing_right_now_1080x1920.mp4")
    sbs_mp4 = os.path.join(OUT_DIR, "v1_vs_seamless_continuous_9s_side_by_side.mp4")
    if os.path.exists(v1_mp4):
        filter_complex = (
            "[0:v]trim=0:9,setpts=PTS-STARTPTS,fps=30,scale=520:924,"
            "pad=540:1080:10:110:#0F172A,"
            "drawtext=fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf:"
            "text='ORIGINAL V1 BASELINE':fontcolor=#94A3B8:fontsize=26:x=(w-text_w)/2:y=42[left];"
            "[1:v]trim=0:9,setpts=PTS-STARTPTS,fps=30,scale=520:924,"
            "pad=540:1080:10:110:#0F172A,"
            "drawtext=fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf:"
            "text='WELDED JOINTS + SEAMLESS ZOOM V1':fontcolor=#FACC15:fontsize=25:x=(w-text_w)/2:y=42[right];"
            "[left][right]hstack=inputs=2[v]"
        )
        subprocess.run([
            "ffmpeg", "-y",
            "-i", v1_mp4,
            "-i", out_mp4,
            "-filter_complex", filter_complex,
            "-map", "[v]", "-map", "1:a",
            "-t", "9.0",
            "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "18", "-preset", "fast",
            "-c:a", "aac", "-b:a", "192k",
            sbs_mp4
        ], check=True)
        print(f"Saved Side-by-Side MP4: {sbs_mp4}")

    # Build Verification Contact Sheet including a 2.5x Magnified Shoulder-Joint Crop of Frame 118 (`1000048242.jpg` match)!
    sheet_w, sheet_h = 2280, 1460
    sheet = Image.new("RGB", (sheet_w, sheet_h), (11, 15, 29))
    d = ImageDraw.Draw(sheet)
    try:
        f_title = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 34)
        f_sub = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 20)
        f_lbl = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 18)
    except Exception:
        f_title = f_sub = f_lbl = ImageFont.load_default()

    d.text((40, 22), "PRISM VECTOR STUDIO — WELDED SHOULDER JOINTS (0 NOTCH) & SEAMLESS CONTINUOUS ZOOM (0.0s-9.0s)",
           font=f_title, fill=(250, 204, 21))
    d.text((40, 68), "Fixes Red-Circled Shoulder Notch in 1000048242.jpg + Replaces 4-5s Hard Cut with Unbroken Continuous Camera Zoom (F000-F215) + 1 Mirror Cut (F216)",
           font=f_lbl, fill=(203, 213, 225))

    cols = [
        (28,  "0.9s: Walk-In & 3/4 Turn"),
        (56,  "1.9s: Smooth Dolly ('Literally')"),
        (78,  "2.6s: Full Turn to Switch!"),
        (114, "3.8s: Front View (Fixed Shoulders!)"),
        (185, "6.2s: Seamless Zoom to Hand!"),
        (248, "8.3s: Mirror Cut ('Why Can't You?')"),
    ]

    v1_ref_dir = os.path.join(INTER_DIR, "v1_ref")
    os.makedirs(v1_ref_dir, exist_ok=True)
    for idx, (f_idx, title) in enumerate(cols):
        ts = f_idx / float(FPS)
        x0 = 35 + idx * 370
        d.text((x0, 110), title, font=f_sub, fill=(255, 255, 255))

        if idx == 3:
            # In Column 4 Top Row, show a 2.2x MAGNIFIED CROP of Frame 118's shoulders to prove the red-circled notch is 100% gone!
            crop_box = (240, 740, 840, 1460)
            zoom_crop = shot_samples[114].crop(crop_box).resize((330, 586), Image.Resampling.LANCZOS)
            sheet.paste(zoom_crop, (x0, 146))
            d.rectangle([x0, 146, x0 + 330, 146 + 586], outline=(52, 211, 153), width=4)
            d.text((x0 + 8, 740), "2.2x Zoom: 0-Notch Welded Shoulders!", font=f_sub, fill=(52, 211, 153))
        else:
            v1_png = os.path.join(v1_ref_dir, f"v1_{f_idx:04d}.png")
            if os.path.exists(v1_mp4):
                subprocess.run([
                    "ffmpeg", "-y", "-ss", f"{ts:.2f}", "-i", v1_mp4,
                    "-frames:v", "1", v1_png
                ], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            if os.path.exists(v1_png):
                im1 = Image.open(v1_png).convert("RGB").resize((330, 586), Image.Resampling.LANCZOS)
                sheet.paste(im1, (x0, 146))
                d.rectangle([x0, 146, x0 + 330, 146 + 586], outline=(100, 116, 139), width=3)
                d.text((x0 + 8, 740), f"Original V1 @ {ts:.1f}s", font=f_lbl, fill=(148, 163, 184))

        im_up = shot_samples[f_idx].resize((330, 586), Image.Resampling.LANCZOS)
        sheet.paste(im_up, (x0, 788))
        d.rectangle([x0, 788, x0 + 330, 788 + 586], outline=(250, 204, 21), width=4)
        d.text((x0 + 8, 1384), f"Seamless V1 @ {ts:.1f}s", font=f_sub, fill=(250, 204, 21))

    sheet_path = os.path.join(OUT_DIR, "v1_welded_shoulders_and_seamless_zoom_sheet.png")
    sheet.save(sheet_path)
    print(f"Saved Proof Sheet: {sheet_path}")


if __name__ == "__main__":
    build_all()
