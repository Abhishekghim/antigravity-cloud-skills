#!/usr/bin/env python3
"""
"You're Glowing Right Now" — Full 1080x1920 V5 Curve-Deformation Animation Production Engine
=============================================================================================
Generalizes the Prism Vector Studio + V5 Hybrid Curve-Deformation Rig (`DaveCurveRigV5`) to produce
the complete 49.1624-second (1,475 frames @ 30 FPS, 1080x1920 vertical 9:16) educational Short:
"You're Glowing Right Now" (Ultraweak Spontaneous Photon Emission / Human Biophotons).

Scientific Grounding:
  - Kobayashi M, Kikuchi D, Okamura H (2009), "Imaging of Ultraweak Spontaneous Photon Emission
    from Human Body Displaying Diurnal Rhythm," PLOS ONE 4(7): e6256.
    https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0006256
    https://pmc.ncbi.nlm.nih.gov/articles/PMC2707605/
"""

import os
import sys
import json
import math
import wave
import subprocess
import cairo
import numpy as np
from scipy.interpolate import CubicSpline
from PIL import Image, ImageDraw, ImageFont

OUT_DIR = "/working_dir/c_0ee08a815c6db713/artifacts/file_generation/ttl=63d/output"
INT_DIR = "/working_dir/c_0ee08a815c6db713/artifacts/file_generation/ttl=63d/intermediate/glowing_prod"
os.makedirs(OUT_DIR, exist_ok=True)
os.makedirs(INT_DIR, exist_ok=True)

sys.path.insert(0, OUT_DIR)
import dave_rig_engine_v5 as v5_base
import dave_curve_rig_v5 as v5_curve

hex_rgb = v5_base.hex_rgb
lerp = v5_base.lerp
lerp_rgb = v5_base.lerp_rgb
seg = v5_base.seg
ease_out_cubic = v5_base.ease_out_cubic
rounded_rect = v5_base.rounded_rect
draw_capsule_bone = v5_base.draw_capsule_bone
draw_curved_cel_limb = v5_curve.draw_curved_cel_limb
compute_curved_limb_geometry = v5_curve.compute_curved_limb_geometry

W, H = 1080, 1920
FPS = 30
TOTAL_FRAMES = 1475  # 49.1624s * 30 = 1474.87 -> 1475 frames

NARRATION_MP3 = "/working_dir/c_0ee08a815c6db713/user_uploaded_files/ttl=63d/user_uploaded/ElevenLabs_2026-11-13T20_21_11_Soothing Narrator_pvc_s50_sim75_v4.mp3"


def ease_in_out_cubic(t):
    t = max(0.0, min(1.0, float(t)))
    return 4.0 * t * t * t if t < 0.5 else 1.0 - ((-2.0 * t + 2.0) ** 3) / 2.0


def smooth_pulse(f, f_start, f_peak, f_end):
    if f <= f_start or f >= f_end:
        return 0.0
    if f <= f_peak:
        return ease_in_out_cubic((f - f_start) / max(1e-4, f_peak - f_start))
    return 1.0 - ease_in_out_cubic((f - f_peak) / max(1e-4, f_end - f_peak))


# ---------------------------------------------------------------------------
# 1. EXTENDED V5 HYBRID CURVE-DEFORMATION RIG (`DaveGlowRigV5`)
# ---------------------------------------------------------------------------
class DaveGlowRigV5(v5_curve.DaveCurveRigV5):
    """
    Extends `DaveCurveRigV5` with:
      - Optional backpack visibility (`show_backpack=False` for indoor/lab scenes, `True` for outdoor walk)
      - Optional wristwatch on left or right wrist (for Scene 6 4:00 PM check)
      - Optional false-color biophoton emission overlay on face & upper body (for Scene 4 & Scene 6)
    """

    def __init__(self, scale=1.0, ground_y=1520.0, show_backpack=False, show_watch=False):
        super().__init__(scale=scale, ground_y=ground_y)
        self.show_backpack = show_backpack
        self.show_watch = show_watch

    def _draw_torso_custom(self, ctx, p0, p1, p2, torso_sx=1.0, torso_sy=1.0):
        torso_params = self.deform_params["torso"]
        params = {
            "r_root": torso_params["r_pelvis"] * torso_sx,
            "r_mid": torso_params["r_waist"] * torso_sx,
            "r_tip": torso_params["r_chest"] * torso_sx,
            "bend_curvature": torso_params.get("bend_curvature", 0.82),
            "tangent_strength": torso_params.get("tangent_strength", 0.58),
            "joint_sharpness": torso_params.get("joint_sharpness", 0.15),
            "outer_elbow_swell": 0.06,
            "shadow_width_ratio": torso_params.get("shadow_width_ratio", 0.45),
            "rim_highlight_alpha": torso_params.get("rim_highlight_alpha", 0.16),
        }
        geom = draw_curved_cel_limb(ctx, p0, p1, p2, params, "#00B49D", "#008573", cuff_col=None)
        spine_pts = geom["spine_pts"]
        normals = geom["normals"]

        # Curved dark-teal hoodie collar at chest top (P2)
        n_end = normals[-1]
        tx_e, ty_e = n_end[1], -n_end[0]
        ang_end = math.atan2(ty_e, tx_e)
        ctx.save()
        ctx.translate(p2[0] + tx_e * 4.0, p2[1] + ty_e * 4.0)
        ctx.rotate(ang_end)
        ctx.scale(torso_sy, torso_sx)
        ctx.arc(0, 0, 32.0, -math.pi / 2.0, math.pi / 2.0)
        ctx.set_source_rgb(*hex_rgb("#008573"))
        ctx.fill()
        ctx.restore()

        if self.show_backpack:
            s_top = spine_pts[int(len(spine_pts) * 0.94)]
            n_top = normals[int(len(normals) * 0.94)]
            s_mid = spine_pts[int(len(spine_pts) * 0.62)]
            n_mid = normals[int(len(normals) * 0.62)]
            s_bot = spine_pts[int(len(spine_pts) * 0.34)]
            n_bot = normals[int(len(normals) * 0.34)]

            strap_p0 = (s_top[0] - n_top[0] * (24.0 * torso_sx), s_top[1] - n_top[1] * (24.0 * torso_sx))
            strap_p1 = (s_mid[0] + n_mid[0] * (8.0 * torso_sx), s_mid[1] + n_mid[1] * (8.0 * torso_sx))
            strap_p2 = (s_mid[0] + n_mid[0] * (5.0 * torso_sx), s_mid[1] + n_mid[1] * (5.0 * torso_sx))
            strap_p3 = (s_bot[0] - n_bot[0] * (22.0 * torso_sx), s_bot[1] - n_bot[1] * (22.0 * torso_sx))

            ctx.save()
            ctx.move_to(strap_p0[0], strap_p0[1])
            ctx.curve_to(strap_p1[0], strap_p1[1], strap_p2[0], strap_p2[1], strap_p3[0], strap_p3[1])
            ctx.set_line_width(15.0 * torso_sx)
            ctx.set_line_cap(cairo.LINE_CAP_ROUND)
            ctx.set_source_rgb(*hex_rgb("#1E293B"))
            ctx.stroke()
            ctx.restore()

        return geom

    def render(self, ctx, channels, show_skeleton_overlay=False, draw_shadow=True):
        ch = dict(self.DEFAULT_CHANNELS)
        ch.update(channels)
        L = self.BONE_LENGTHS
        joints_world = {}
        self.last_limb_geoms = {}

        def rec_joint(name):
            mx, my = ctx.user_to_device(0, 0)
            joints_world[name] = (mx, my)

        ctx.save()
        ctx.translate(ch["pelvis_x"], ch["pelvis_y"])
        ctx.scale(self.scale, self.scale)

        ground_dist = 228.0
        if draw_shadow:
            shd_w = 105.0
            ctx.save()
            ctx.translate(4.0, ground_dist)
            ctx.scale(1.0, 0.15)
            ctx.arc(0, 0, shd_w, 0, 2 * math.pi)
            ctx.set_source_rgba(0, 0, 0, 0.36)
            ctx.fill()
            ctx.restore()

        char_root_matrix = ctx.get_matrix()

        def dist_to_ground_char(lx, ly):
            dx, dy = ctx.user_to_device(lx, ly)
            inv_m = cairo.Matrix(*char_root_matrix)
            inv_m.invert()
            cx, cy = inv_m.transform_point(dx, dy)
            return ground_dist - cy

        ctx.rotate(math.radians(ch["pelvis_rot"]))
        rec_joint("root_pelvis")

        # 1. BACK ARM (Left Arm)
        ctx.save()
        ctx.rotate(math.radians(ch["spine_lower_rot"] - 90.0))
        ctx.translate(L["spine_lower"] * ch["torso_sy"], 0)
        ctx.rotate(math.radians(ch["spine_upper_rot"]))
        ctx.translate(L["spine_upper"] * 0.82 * ch["torso_sy"], -12.0)
        ctx.rotate(math.radians(90.0 - ch["spine_lower_rot"] - ch["spine_upper_rot"] - ch["pelvis_rot"]))
        ctx.rotate(math.radians(ch["pelvis_rot"] + ch["uarm_L_rot"]))
        rec_joint("shoulder_L")

        rad_farm_L = math.radians(ch["farm_L_rot"])
        p0_aL = (0.0, 0.0)
        p1_aL = (L["upper_arm"], 0.0)
        p2_aL = (L["upper_arm"] + L["forearm"] * math.cos(rad_farm_L), L["forearm"] * math.sin(rad_farm_L))
        d_elbow_L = dist_to_ground_char(p1_aL[0], p1_aL[1])
        params_aL = self._effective_limb_params("arm_L", d_elbow_L, ctx)
        self.last_limb_geoms["arm_L"] = draw_curved_cel_limb(
            ctx, p0_aL, p1_aL, p2_aL, params_aL, "#008B78", "#00695B", cuff_col=None
        )

        ctx.translate(L["upper_arm"], 0)
        ctx.rotate(rad_farm_L)
        rec_joint("elbow_L")
        ctx.translate(L["forearm"], 0)
        ctx.rotate(math.radians(ch["hand_L_rot"]))
        rec_joint("wrist_L")
        self._draw_rigged_hand(ctx, ch["fingers_L_splay"], 0.0, is_back=True)
        ctx.restore()

        # 2. BACK LEG (Left Leg)
        ctx.save()
        ctx.translate(-10.0, 6.0)
        ctx.rotate(math.radians(ch["thigh_L_rot"]))
        rec_joint("hip_L")

        rad_shin_L = math.radians(ch["shin_L_rot"])
        p0_lL = (0.0, 0.0)
        p1_lL = (L["thigh"], 0.0)
        p2_lL = (L["thigh"] + L["shin"] * math.cos(rad_shin_L), L["shin"] * math.sin(rad_shin_L))
        d_knee_L = dist_to_ground_char(p1_lL[0], p1_lL[1])
        params_lL = self._effective_limb_params("leg_L", d_knee_L, ctx)
        self.last_limb_geoms["leg_L"] = draw_curved_cel_limb(
            ctx, p0_lL, p1_lL, p2_lL, params_lL, "#1E293B", "#0F172A", cuff_col=None
        )

        ctx.translate(L["thigh"], 0)
        ctx.rotate(rad_shin_L)
        rec_joint("knee_L")
        ctx.translate(L["shin"], 0)
        ctx.rotate(math.radians(ch["foot_L_rot"]))
        rec_joint("ankle_L")
        self._draw_rigged_foot(ctx, L["foot"], ch["toe_L_rot"], is_back=True)
        ctx.restore()

        # 3. FRONT LEG (Right Leg)
        ctx.save()
        ctx.translate(12.0, 6.0)
        ctx.rotate(math.radians(ch["thigh_R_rot"]))
        rec_joint("hip_R")

        rad_shin_R = math.radians(ch["shin_R_rot"])
        p0_lR = (0.0, 0.0)
        p1_lR = (L["thigh"], 0.0)
        p2_lR = (L["thigh"] + L["shin"] * math.cos(rad_shin_R), L["shin"] * math.sin(rad_shin_R))
        d_knee_R = dist_to_ground_char(p1_lR[0], p1_lR[1])
        params_lR = self._effective_limb_params("leg_R", d_knee_R, ctx)
        self.last_limb_geoms["leg_R"] = draw_curved_cel_limb(
            ctx, p0_lR, p1_lR, p2_lR, params_lR, "#293B56", "#1E293B", cuff_col=None
        )

        ctx.translate(L["thigh"], 0)
        ctx.rotate(rad_shin_R)
        rec_joint("knee_R")
        ctx.translate(L["shin"], 0)
        ctx.rotate(math.radians(ch["foot_R_rot"]))
        rec_joint("ankle_R")
        self._draw_rigged_foot(ctx, L["foot"], ch["toe_R_rot"], is_back=False)
        ctx.restore()

        # 4. SPINE CHAIN, OPTIONAL BACKPACK & HEAD
        ctx.save()
        ctx.rotate(math.radians(ch["spine_lower_rot"] - 90.0))
        rec_joint("spine_lower")

        if self.show_backpack:
            ctx.save()
            ctx.translate(L["spine_lower"] * 0.35 + ch["backpack_dy"], -32.0 + ch["backpack_dx"])
            ctx.rotate(math.radians(ch["backpack_rot"]))
            rounded_rect(ctx, -10, -48, 138, 72, 28)
            ctx.set_source_rgb(*hex_rgb("#1E293B"))
            ctx.fill()
            rounded_rect(ctx, 5, -42, 108, 22, 10)
            ctx.set_source_rgb(*hex_rgb("#334155"))
            ctx.fill()
            ctx.restore()

        L_low = L["spine_lower"] * ch["torso_sy"]
        L_up = L["spine_upper"] * ch["torso_sy"]
        rad_su = math.radians(ch["spine_upper_rot"])
        p0_sp = (0.0, 0.0)
        p1_sp = (L_low, 0.0)
        p2_sp = (L_low + L_up * math.cos(rad_su), L_up * math.sin(rad_su))
        self.last_limb_geoms["torso"] = self._draw_torso_custom(
            ctx, p0_sp, p1_sp, p2_sp, torso_sx=ch["torso_sx"], torso_sy=ch["torso_sy"]
        )

        ctx.translate(L_low, 0)
        ctx.rotate(rad_su)
        rec_joint("spine_upper")

        ctx.translate(L_up, 0)
        ctx.rotate(math.radians(ch["neck_rot"]))
        rec_joint("neck")
        draw_capsule_bone(ctx, L["neck"], 18, 16, "#D97356", "#B8563B")

        ctx.translate(L["neck"], 0)
        ctx.rotate(math.radians(90.0 - ch["spine_lower_rot"] - ch["spine_upper_rot"] - ch["neck_rot"] + ch["head_rot"]))
        rec_joint("head")
        self._draw_rigged_head(ctx, ch)
        ctx.restore()

        # 5. FRONT ARM (Right Arm)
        ctx.save()
        ctx.rotate(math.radians(ch["spine_lower_rot"] - 90.0))
        ctx.translate(L["spine_lower"] * ch["torso_sy"], 0)
        ctx.rotate(math.radians(ch["spine_upper_rot"]))
        ctx.translate(L["spine_upper"] * 0.78 * ch["torso_sy"], 10.0)
        ctx.rotate(math.radians(90.0 - ch["spine_lower_rot"] - ch["spine_upper_rot"] - ch["pelvis_rot"]))
        ctx.rotate(math.radians(ch["pelvis_rot"] + ch["uarm_R_rot"]))
        rec_joint("shoulder_R")

        rad_farm_R = math.radians(ch["farm_R_rot"])
        p0_aR = (0.0, 0.0)
        p1_aR = (L["upper_arm"], 0.0)
        p2_aR = (L["upper_arm"] + L["forearm"] * math.cos(rad_farm_R), L["forearm"] * math.sin(rad_farm_R))
        d_elbow_R = dist_to_ground_char(p1_aR[0], p1_aR[1])
        params_aR = self._effective_limb_params("arm_R", d_elbow_R, ctx)
        self.last_limb_geoms["arm_R"] = draw_curved_cel_limb(
            ctx, p0_aR, p1_aR, p2_aR, params_aR, "#00C4AB", "#009682", cuff_col=None
        )

        ctx.translate(L["upper_arm"], 0)
        ctx.rotate(rad_farm_R)
        rec_joint("elbow_R")
        ctx.translate(L["forearm"], 0)
        if self.show_watch:
            rounded_rect(ctx, -14, -18, 12, 36, 4)
            ctx.set_source_rgb(*hex_rgb("#1E293B"))
            ctx.fill()
            ctx.arc(-8, 0, 8.5, 0, 2 * math.pi)
            ctx.set_source_rgb(*hex_rgb("#38BDF8"))
            ctx.fill()
        ctx.rotate(math.radians(ch["hand_R_rot"]))
        rec_joint("wrist_R")
        self._draw_rigged_hand(ctx, ch["fingers_R_splay"], ch["finger_R_twitch"], is_back=False)
        ctx.restore()

        ctx.restore()
        return joints_world


# ---------------------------------------------------------------------------
# 2. REUSABLE SCIENTIFIC & ENVIRONMENTAL VECTOR ASSETS
# ---------------------------------------------------------------------------
def draw_photon_wave_packet(ctx, x, y, angle_rad, scale=1.0, color_hex="#34D399", alpha=1.0, phase=0.0):
    """
    Draws an animated quantum photon wave-packet (h*nu): a localized Gaussian-modulated
    sinusoidal electromagnetic oscillation with a soft luminous core and directional arrow tip.
    """
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(angle_rad)
    ctx.scale(scale, scale)

    r, g, b = hex_rgb(color_hex)

    # Outer soft glow halo
    grad = cairo.RadialGradient(0, 0, 2.0, 0, 0, 32.0)
    grad.add_color_stop_rgba(0.0, r, g, b, 0.55 * alpha)
    grad.add_color_stop_rgba(0.5, r, g, b, 0.18 * alpha)
    grad.add_color_stop_rgba(1.0, r, g, b, 0.0)
    ctx.arc(0, 0, 32.0, 0, 2 * math.pi)
    ctx.set_source(grad)
    ctx.fill()

    # Gaussian-enveloped sinusoidal wave packet
    ctx.new_path()
    steps = 36
    span = 46.0
    for i in range(steps + 1):
        u = (i / float(steps)) * 2.0 - 1.0  # -1..+1
        px = u * (span * 0.5)
        env = math.exp(-3.2 * u * u)
        py = math.sin(u * 3.5 * math.pi - phase) * 11.5 * env
        if i == 0:
            ctx.move_to(px, py)
        else:
            ctx.line_to(px, py)
    ctx.set_line_width(3.4)
    ctx.set_line_cap(cairo.LINE_CAP_ROUND)
    ctx.set_source_rgba(r, g, b, 0.95 * alpha)
    ctx.stroke()

    # Bright white-gold core dot
    ctx.arc(0, 0, 4.2, 0, 2 * math.pi)
    ctx.set_source_rgba(1.0, 1.0, 0.92, 0.95 * alpha)
    ctx.fill()
    ctx.restore()


def draw_scientific_badge(ctx, x, y, w, h, title, subtitle, accent_hex="#38BDF8", bg_alpha=0.88):
    """Draws a crisp, clean scientific context callout banner (no permanent dashboard clutter)."""
    ctx.save()
    rounded_rect(ctx, x, y, w, h, 14)
    ctx.set_source_rgba(0.04, 0.07, 0.14, bg_alpha)
    ctx.fill_preserve()
    ctx.set_line_width(2.0)
    ctx.set_source_rgba(*hex_rgb(accent_hex), 0.75)
    ctx.stroke()

    rounded_rect(ctx, x, y, 10, h, 4)
    ctx.set_source_rgb(*hex_rgb(accent_hex))
    ctx.fill()

    ctx.select_font_face("DejaVu Sans", cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD)
    ctx.set_font_size(22)
    ctx.set_source_rgb(*hex_rgb(accent_hex))
    ctx.move_to(x + 26, y + 34)
    ctx.show_text(title)

    if subtitle:
        ctx.select_font_face("DejaVu Sans", cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_NORMAL)
        ctx.set_font_size(17.5)
        ctx.set_source_rgb(0.86, 0.91, 0.97)
        ctx.move_to(x + 26, y + 62)
        ctx.show_text(subtitle)
    ctx.restore()


def draw_cryo_ccd_camera(ctx, x, y, scale=1.0, aperture_open=1.0, scan_phase=0.0):
    """
    Draws the Kobayashi et al. (2009) cryogenic -120C cooled CCD camera system on an optical tripod/rail
    with frosted liquid-nitrogen cooling lines, multi-element glass objective lens, and status LEDs.
    """
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(scale, scale)

    # Heavy optical tripod & vertical pillar
    ctx.set_line_width(14.0)
    ctx.set_line_cap(cairo.LINE_CAP_ROUND)
    ctx.set_source_rgb(*hex_rgb("#1E293B"))
    ctx.move_to(-20, 60); ctx.line_to(-85, 290); ctx.stroke()
    ctx.move_to(10, 60);  ctx.line_to(65, 290);  ctx.stroke()
    ctx.move_to(-5, 50);  ctx.line_to(-5, 290);  ctx.stroke()

    # Cryogenic Dewar cylinder (-120 C cooling unit at rear)
    rounded_rect(ctx, -155, -85, 92, 145, 16)
    ctx.set_source_rgb(*hex_rgb("#0F172A"))
    ctx.fill_preserve()
    ctx.set_line_width(3.0)
    ctx.set_source_rgb(*hex_rgb("#38BDF8"))
    ctx.stroke()

    # Frosted cryo cooling pipes
    ctx.set_line_width(8.0)
    ctx.set_source_rgb(*hex_rgb("#67E8F9"))
    ctx.move_to(-65, -45); ctx.curve_to(-45, -75, -20, -75, -5, -48); ctx.stroke()
    ctx.move_to(-65, 25);  ctx.curve_to(-45, 52,  -20, 52,  -5, 28);  ctx.stroke()

    # Main CCD Detector Housing
    rounded_rect(ctx, -70, -68, 148, 122, 14)
    ctx.set_source_rgb(*hex_rgb("#1E293B"))
    ctx.fill_preserve()
    ctx.set_line_width(3.0)
    ctx.set_source_rgb(*hex_rgb("#475569"))
    ctx.stroke()

    # "-120°C CRYO-CCD" badge on camera body
    rounded_rect(ctx, -58, -50, 122, 34, 6)
    ctx.set_source_rgb(*hex_rgb("#090D16"))
    ctx.fill()
    ctx.select_font_face("DejaVu Sans", cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD)
    ctx.set_font_size(14.0)
    ctx.set_source_rgb(*hex_rgb("#38BDF8"))
    ctx.move_to(-50, -28)
    ctx.show_text("-120°C CCD")

    # High-throughput multi-element objective barrel pointing right (+x)
    rounded_rect(ctx, 74, -52, 68, 90, 8)
    ctx.set_source_rgb(*hex_rgb("#0F172A"))
    ctx.fill()
    rounded_rect(ctx, 134, -62, 32, 110, 8)
    ctx.set_source_rgb(*hex_rgb("#334155"))
    ctx.fill()

    # Glowing objective lens element
    ctx.save()
    ctx.translate(166, -7)
    ctx.scale(0.38, 1.0)
    ctx.arc(0, 0, 48.0, 0, 2 * math.pi)
    ctx.set_source_rgb(*hex_rgb("#0EA5E9"))
    ctx.fill()
    ctx.arc(0, 0, 34.0 * max(0.15, aperture_open), 0, 2 * math.pi)
    ctx.set_source_rgb(*hex_rgb("#A5F3FC"))
    ctx.fill()
    ctx.restore()

    # Single-photon collection cone scanning toward subject
    if aperture_open > 0.2:
        cone_grad = cairo.LinearGradient(166, 0, 520, 0)
        cone_grad.add_color_stop_rgba(0.0, 0.06, 0.72, 0.83, 0.30 * aperture_open)
        cone_grad.add_color_stop_rgba(0.6, 0.20, 0.83, 0.60, 0.12 * aperture_open)
        cone_grad.add_color_stop_rgba(1.0, 0.20, 0.83, 0.60, 0.0)
        ctx.move_to(166, -42)
        ctx.line_to(540, -230)
        ctx.line_to(540, 220)
        ctx.line_to(166, 28)
        ctx.close_path()
        ctx.set_source(cone_grad)
        ctx.fill()

        # Vertical scanning laser/readout line inside collection cone
        scan_x = lerp(210.0, 510.0, (math.sin(scan_phase) * 0.5 + 0.5))
        half_h = lerp(45.0, 210.0, (scan_x - 166.0) / 374.0)
        ctx.move_to(scan_x, -half_h)
        ctx.line_to(scan_x, half_h)
        ctx.set_line_width(2.5)
        ctx.set_source_rgba(0.20, 0.95, 0.75, 0.55 * aperture_open)
        ctx.stroke()

    ctx.restore()


# ---------------------------------------------------------------------------
# 3. KEYFRAME TABLES FOR CHARACTER SCENES (S01-S02, S04, S06, S07)
# ---------------------------------------------------------------------------
# Scene 1 & 2 (F0000..F0268): Living Room -> Switch Click (F0086) -> Pitch Darkness Inspection
S01_S02_KEYFRAMES = [
    # F0000: Warm living room calm standing, looking down at hands ("You're glowing right now.")
    {"frame": 0,   "pelvis_x": 560.0, "pelvis_y": 1185.0, "pelvis_rot": 1.0, "spine_lower_rot": 3.0, "spine_upper_rot": 4.0, "torso_sx": 1.0, "torso_sy": 1.0,
     "neck_rot": 5.0, "head_rot": 8.0, "head_sx": 1.0, "head_sy": 1.0, "hair_lag_rot": 0.0, "hair_curl_overlap": 0.0,
     "thigh_L_rot": 96.0, "shin_L_rot": 6.0, "foot_L_rot": -94.0, "toe_L_rot": 0.0, "thigh_R_rot": 84.0, "shin_R_rot": 6.0, "foot_R_rot": -90.0, "toe_R_rot": 0.0,
     "uarm_L_rot": 82.0, "farm_L_rot": -55.0, "hand_L_rot": -8.0, "fingers_L_splay": 0.3, "uarm_R_rot": 58.0, "farm_R_rot": -78.0, "hand_R_rot": -12.0, "fingers_R_splay": 0.4, "finger_R_twitch": 0.0,
     "brow_raise": 0.25, "brow_tilt": 2.0, "eye_open": 1.05, "eye_squeeze": 0.0, "eye_chevron": 0.0, "pupil_x": 0.25, "pupil_y": 0.35, "pupil_scale": 1.0,
     "mouth_open": 0.15, "mouth_width": 1.0, "mouth_smile": 0.85, "teeth_clench": 0.0, "sweat_alpha": 0.0, "sweat_y": 0.0},

    # F0028: Lifts both palms slightly, turning them over curiously ("...glowing right now.")
    {"frame": 28,  "pelvis_x": 556.0, "pelvis_y": 1182.0, "pelvis_rot": 0.0, "spine_lower_rot": 4.0, "spine_upper_rot": 5.0, "torso_sx": 1.0, "torso_sy": 1.0,
     "neck_rot": 7.0, "head_rot": 10.0, "head_sx": 1.0, "head_sy": 1.0, "hair_lag_rot": 3.0, "hair_curl_overlap": 5.0,
     "thigh_L_rot": 96.0, "shin_L_rot": 6.0, "foot_L_rot": -94.0, "toe_L_rot": 0.0, "thigh_R_rot": 84.0, "shin_R_rot": 6.0, "foot_R_rot": -90.0, "toe_R_rot": 0.0,
     "uarm_L_rot": 65.0, "farm_L_rot": -78.0, "hand_L_rot": -15.0, "fingers_L_splay": 0.75, "uarm_R_rot": 44.0, "farm_R_rot": -96.0, "hand_R_rot": -18.0, "fingers_R_splay": 0.85, "finger_R_twitch": 0.0,
     "brow_raise": 0.55, "brow_tilt": 4.0, "eye_open": 1.15, "eye_squeeze": 0.0, "eye_chevron": 0.0, "pupil_x": 0.35, "pupil_y": 0.45, "pupil_scale": 0.95,
     "mouth_open": 0.28, "mouth_width": 0.96, "mouth_smile": 0.65, "teeth_clench": 0.0, "sweat_alpha": 0.0, "sweat_y": 0.0},

    # F0058: Playful double-take & eyebrow raise on "Literally."
    {"frame": 58,  "pelvis_x": 545.0, "pelvis_y": 1180.0, "pelvis_rot": -2.0, "spine_lower_rot": -2.0, "spine_upper_rot": -3.0, "torso_sx": 0.98, "torso_sy": 1.02,
     "neck_rot": -4.0, "head_rot": -5.0, "head_sx": 0.98, "head_sy": 1.02, "hair_lag_rot": -6.0, "hair_curl_overlap": -10.0,
     "thigh_L_rot": 99.0, "shin_L_rot": 8.0, "foot_L_rot": -95.0, "toe_L_rot": 0.0, "thigh_R_rot": 82.0, "shin_R_rot": 7.0, "foot_R_rot": -89.0, "toe_R_rot": 0.0,
     "uarm_L_rot": 78.0, "farm_L_rot": -62.0, "hand_L_rot": -5.0, "fingers_L_splay": 0.5, "uarm_R_rot": 62.0, "farm_R_rot": -115.0, "hand_R_rot": -22.0, "fingers_R_splay": 0.3, "finger_R_twitch": 0.0,
     "brow_raise": 0.92, "brow_tilt": 8.0, "eye_open": 1.28, "eye_squeeze": 0.0, "eye_chevron": 0.0, "pupil_x": 0.05, "pupil_y": 0.0, "pupil_scale": 0.90,
     "mouth_open": 0.42, "mouth_width": 1.02, "mouth_smile": 0.75, "teeth_clench": 0.0, "sweat_alpha": 0.0, "sweat_y": 0.0},

    # F0085: Left arm reaches back/left to flip wall light switch OFF ("Even in complete darkness...")
    {"frame": 85,  "pelvis_x": 492.0, "pelvis_y": 1192.0, "pelvis_rot": -4.0, "spine_lower_rot": -6.0, "spine_upper_rot": -8.0, "torso_sx": 1.0, "torso_sy": 1.0,
     "neck_rot": 4.0, "head_rot": -12.0, "head_sx": 1.0, "head_sy": 1.0, "hair_lag_rot": -8.0, "hair_curl_overlap": -12.0,
     "thigh_L_rot": 106.0, "shin_L_rot": 12.0, "foot_L_rot": -98.0, "toe_L_rot": 4.0, "thigh_R_rot": 78.0, "shin_R_rot": 10.0, "foot_R_rot": -88.0, "toe_R_rot": 0.0,
     "uarm_L_rot": 178.0, "farm_L_rot": 8.0, "hand_L_rot": 0.0, "fingers_L_splay": 0.85, "uarm_R_rot": 68.0, "farm_R_rot": -72.0, "hand_R_rot": -10.0, "fingers_R_splay": 0.4, "finger_R_twitch": 0.0,
     "brow_raise": 0.45, "brow_tilt": 0.0, "eye_open": 1.15, "eye_squeeze": 0.0, "eye_chevron": 0.0, "pupil_x": -0.35, "pupil_y": 0.0, "pupil_scale": 0.95,
     "mouth_open": 0.10, "mouth_width": 0.98, "mouth_smile": 0.55, "teeth_clench": 0.0, "sweat_alpha": 0.0, "sweat_y": 0.0},

    # F0102: Pitch black blink & dark adaptation start
    {"frame": 102, "pelvis_x": 530.0, "pelvis_y": 1186.0, "pelvis_rot": 0.0, "spine_lower_rot": 2.0, "spine_upper_rot": 3.0, "torso_sx": 1.0, "torso_sy": 1.0,
     "neck_rot": 2.0, "head_rot": 2.0, "head_sx": 1.0, "head_sy": 1.0, "hair_lag_rot": 4.0, "hair_curl_overlap": 6.0,
     "thigh_L_rot": 98.0, "shin_L_rot": 8.0, "foot_L_rot": -95.0, "toe_L_rot": 0.0, "thigh_R_rot": 82.0, "shin_R_rot": 8.0, "foot_R_rot": -90.0, "toe_R_rot": 0.0,
     "uarm_L_rot": 96.0, "farm_L_rot": -48.0, "hand_L_rot": -6.0, "fingers_L_splay": 0.4, "uarm_R_rot": 52.0, "farm_R_rot": -88.0, "hand_R_rot": -14.0, "fingers_R_splay": 0.6, "finger_R_twitch": 0.0,
     "brow_raise": 0.65, "brow_tilt": 4.0, "eye_open": 0.18, "eye_squeeze": 0.0, "eye_chevron": 0.0, "pupil_x": 0.20, "pupil_y": 0.15, "pupil_scale": 1.15,
     "mouth_open": 0.15, "mouth_width": 0.95, "mouth_smile": 0.2, "teeth_clench": 0.0, "sweat_alpha": 0.0, "sweat_y": 0.0},

    # F0155: Inspecting glowing discrete photons drifting off forearm/hand ("...your body gives off tiny amounts of visible light.")
    {"frame": 155, "pelvis_x": 542.0, "pelvis_y": 1184.0, "pelvis_rot": 2.0, "spine_lower_rot": 5.0, "spine_upper_rot": 6.0, "torso_sx": 1.0, "torso_sy": 1.0,
     "neck_rot": 6.0, "head_rot": 8.0, "head_sx": 1.0, "head_sy": 1.0, "hair_lag_rot": 2.0, "hair_curl_overlap": 3.0,
     "thigh_L_rot": 96.0, "shin_L_rot": 7.0, "foot_L_rot": -94.0, "toe_L_rot": 0.0, "thigh_R_rot": 84.0, "shin_R_rot": 7.0, "foot_R_rot": -90.0, "toe_R_rot": 0.0,
     "uarm_L_rot": 68.0, "farm_L_rot": -74.0, "hand_L_rot": -12.0, "fingers_L_splay": 0.75, "uarm_R_rot": 36.0, "farm_R_rot": -98.0, "hand_R_rot": -18.0, "fingers_R_splay": 0.90, "finger_R_twitch": 0.0,
     "brow_raise": 0.70, "brow_tilt": 6.0, "eye_open": 1.25, "eye_squeeze": 0.0, "eye_chevron": 0.0, "pupil_x": 0.35, "pupil_y": 0.30, "pupil_scale": 1.18,
     "mouth_open": 0.32, "mouth_width": 0.92, "mouth_smile": 0.35, "teeth_clench": 0.0, "sweat_alpha": 0.0, "sweat_y": 0.0},

    # F0210: Holds hand closer, looking intently as photons fade
    {"frame": 210, "pelvis_x": 545.0, "pelvis_y": 1184.0, "pelvis_rot": 3.0, "spine_lower_rot": 7.0, "spine_upper_rot": 8.0, "torso_sx": 1.0, "torso_sy": 1.0,
     "neck_rot": 8.0, "head_rot": 10.0, "head_sx": 1.0, "head_sy": 1.0, "hair_lag_rot": 4.0, "hair_curl_overlap": 6.0,
     "thigh_L_rot": 96.0, "shin_L_rot": 7.0, "foot_L_rot": -94.0, "toe_L_rot": 0.0, "thigh_R_rot": 84.0, "shin_R_rot": 7.0, "foot_R_rot": -90.0, "toe_R_rot": 0.0,
     "uarm_L_rot": 58.0, "farm_L_rot": -85.0, "hand_L_rot": -15.0, "fingers_L_splay": 0.85, "uarm_R_rot": 28.0, "farm_R_rot": -108.0, "hand_R_rot": -22.0, "fingers_R_splay": 0.95, "finger_R_twitch": 0.0,
     "brow_raise": 0.35, "brow_tilt": 8.0, "eye_open": 1.15, "eye_squeeze": 0.1, "eye_chevron": 0.0, "pupil_x": 0.40, "pupil_y": 0.25, "pupil_scale": 1.15,
     "mouth_open": 0.20, "mouth_width": 0.90, "mouth_smile": 0.1, "teeth_clench": 0.0, "sweat_alpha": 0.0, "sweat_y": 0.0},

    # F0245: Squints hard at palm in puzzlement ("So why can't you see it?")
    {"frame": 245, "pelvis_x": 548.0, "pelvis_y": 1190.0, "pelvis_rot": 5.0, "spine_lower_rot": 11.0, "spine_upper_rot": 13.0, "torso_sx": 1.02, "torso_sy": 0.98,
     "neck_rot": 12.0, "head_rot": -12.0, "head_sx": 1.02, "head_sy": 0.98, "hair_lag_rot": 8.0, "hair_curl_overlap": 12.0,
     "thigh_L_rot": 98.0, "shin_L_rot": 10.0, "foot_L_rot": -96.0, "toe_L_rot": 0.0, "thigh_R_rot": 80.0, "shin_R_rot": 12.0, "foot_R_rot": -90.0, "toe_R_rot": 0.0,
     "uarm_L_rot": 42.0, "farm_L_rot": -96.0, "hand_L_rot": -10.0, "fingers_L_splay": 0.95, "uarm_R_rot": 18.0, "farm_R_rot": -118.0, "hand_R_rot": -25.0, "fingers_R_splay": 1.0, "finger_R_twitch": 0.0,
     "brow_raise": -0.55, "brow_tilt": 14.0, "eye_open": 0.52, "eye_squeeze": 0.58, "eye_chevron": 0.0, "pupil_x": 0.45, "pupil_y": 0.20, "pupil_scale": 1.05,
     "mouth_open": 0.25, "mouth_width": 0.88, "mouth_smile": -0.45, "teeth_clench": 0.0, "sweat_alpha": 0.0, "sweat_y": 0.0},

    # F0268: Hold squint into optical transition
    {"frame": 268, "pelvis_x": 548.0, "pelvis_y": 1190.0, "pelvis_rot": 5.0, "spine_lower_rot": 11.0, "spine_upper_rot": 13.0, "torso_sx": 1.02, "torso_sy": 0.98,
     "neck_rot": 12.0, "head_rot": -10.0, "head_sx": 1.02, "head_sy": 0.98, "hair_lag_rot": 6.0, "hair_curl_overlap": 8.0,
     "thigh_L_rot": 98.0, "shin_L_rot": 10.0, "foot_L_rot": -96.0, "toe_L_rot": 0.0, "thigh_R_rot": 80.0, "shin_R_rot": 12.0, "foot_R_rot": -90.0, "toe_R_rot": 0.0,
     "uarm_L_rot": 45.0, "farm_L_rot": -92.0, "hand_L_rot": -10.0, "fingers_L_splay": 0.90, "uarm_R_rot": 22.0, "farm_R_rot": -114.0, "hand_R_rot": -22.0, "fingers_R_splay": 0.95, "finger_R_twitch": 0.0,
     "brow_raise": -0.45, "brow_tilt": 12.0, "eye_open": 0.58, "eye_squeeze": 0.50, "eye_chevron": 0.0, "pupil_x": 0.42, "pupil_y": 0.20, "pupil_scale": 1.05,
     "mouth_open": 0.20, "mouth_width": 0.90, "mouth_smile": -0.40, "teeth_clench": 0.0, "sweat_alpha": 0.0, "sweat_y": 0.0},
]

# Scene 4 (F0420..F0735): Darkroom Cryo-CCD Scan & Facial Glow Astonishment
S04_KEYFRAMES = [
    # F0420: Seated/standing still in darkroom facing cryo-CCD camera ("But scientists managed to photograph it...")
    {"frame": 420, "pelvis_x": 775.0, "pelvis_y": 1320.0, "pelvis_rot": 0.0, "spine_lower_rot": 2.0, "spine_upper_rot": 2.0, "torso_sx": 1.0, "torso_sy": 1.0,
     "neck_rot": -2.0, "head_rot": -4.0, "head_sx": 1.0, "head_sy": 1.0, "hair_lag_rot": 0.0, "hair_curl_overlap": 0.0,
     "thigh_L_rot": 94.0, "shin_L_rot": 8.0, "foot_L_rot": -92.0, "toe_L_rot": 0.0, "thigh_R_rot": 84.0, "shin_R_rot": 8.0, "foot_R_rot": -90.0, "toe_R_rot": 0.0,
     "uarm_L_rot": 92.0, "farm_L_rot": -28.0, "hand_L_rot": 0.0, "fingers_L_splay": 0.2, "uarm_R_rot": 78.0, "farm_R_rot": -38.0, "hand_R_rot": -5.0, "fingers_R_splay": 0.2, "finger_R_twitch": 0.0,
     "brow_raise": 0.20, "brow_tilt": 0.0, "eye_open": 1.05, "eye_squeeze": 0.0, "eye_chevron": 0.0, "pupil_x": -0.35, "pupil_y": 0.0, "pupil_scale": 1.0,
     "mouth_open": 0.05, "mouth_width": 0.95, "mouth_smile": 0.35, "teeth_clench": 0.0, "sweat_alpha": 0.0, "sweat_y": 0.0},

    # F0555: "and they discovered something strange." — Leans toward monitor in intrigue
    {"frame": 555, "pelvis_x": 770.0, "pelvis_y": 1322.0, "pelvis_rot": -3.0, "spine_lower_rot": -4.0, "spine_upper_rot": -5.0, "torso_sx": 1.0, "torso_sy": 1.0,
     "neck_rot": -6.0, "head_rot": -10.0, "head_sx": 1.0, "head_sy": 1.0, "hair_lag_rot": -4.0, "hair_curl_overlap": -6.0,
     "thigh_L_rot": 96.0, "shin_L_rot": 8.0, "foot_L_rot": -94.0, "toe_L_rot": 0.0, "thigh_R_rot": 82.0, "shin_R_rot": 8.0, "foot_R_rot": -88.0, "toe_R_rot": 0.0,
     "uarm_L_rot": 74.0, "farm_L_rot": -58.0, "hand_L_rot": -8.0, "fingers_L_splay": 0.5, "uarm_R_rot": 58.0, "farm_R_rot": -78.0, "hand_R_rot": -12.0, "fingers_R_splay": 0.6, "finger_R_twitch": 0.0,
     "brow_raise": 0.78, "brow_tilt": 8.0, "eye_open": 1.25, "eye_squeeze": 0.0, "eye_chevron": 0.0, "pupil_x": -0.42, "pupil_y": -0.25, "pupil_scale": 0.92,
     "mouth_open": 0.38, "mouth_width": 0.92, "mouth_smile": 0.1, "teeth_clench": 0.0, "sweat_alpha": 0.0, "sweat_y": 0.0},

    # F0645: "Your face actually emits more of this light than much of the rest of your body." — Touches cheeks in amazement!
    {"frame": 645, "pelvis_x": 768.0, "pelvis_y": 1318.0, "pelvis_rot": 2.0, "spine_lower_rot": 4.0, "spine_upper_rot": 5.0, "torso_sx": 0.98, "torso_sy": 1.02,
     "neck_rot": -3.0, "head_rot": 4.0, "head_sx": 0.97, "head_sy": 1.03, "hair_lag_rot": 6.0, "hair_curl_overlap": 10.0,
     "thigh_L_rot": 95.0, "shin_L_rot": 7.0, "foot_L_rot": -93.0, "toe_L_rot": 0.0, "thigh_R_rot": 83.0, "shin_R_rot": 7.0, "foot_R_rot": -89.0, "toe_R_rot": 0.0,
     "uarm_L_rot": 24.0, "farm_L_rot": -118.0, "hand_L_rot": -15.0, "fingers_L_splay": 0.85, "uarm_R_rot": 18.0, "farm_R_rot": -124.0, "hand_R_rot": -18.0, "fingers_R_splay": 0.90, "finger_R_twitch": 0.0,
     "brow_raise": 0.95, "brow_tilt": 10.0, "eye_open": 1.32, "eye_squeeze": 0.0, "eye_chevron": 0.0, "pupil_x": -0.25, "pupil_y": -0.15, "pupil_scale": 0.88,
     "mouth_open": 0.65, "mouth_width": 1.04, "mouth_smile": 0.65, "teeth_clench": 0.0, "sweat_alpha": 0.0, "sweat_y": 0.0},

    # F0735: Hold amazed cheek touch into cellular zoom
    {"frame": 735, "pelvis_x": 768.0, "pelvis_y": 1318.0, "pelvis_rot": 2.0, "spine_lower_rot": 4.0, "spine_upper_rot": 5.0, "torso_sx": 1.0, "torso_sy": 1.0,
     "neck_rot": -2.0, "head_rot": 5.0, "head_sx": 1.0, "head_sy": 1.0, "hair_lag_rot": 4.0, "hair_curl_overlap": 6.0,
     "thigh_L_rot": 95.0, "shin_L_rot": 7.0, "foot_L_rot": -93.0, "toe_L_rot": 0.0, "thigh_R_rot": 83.0, "shin_R_rot": 7.0, "foot_R_rot": -89.0, "toe_R_rot": 0.0,
     "uarm_L_rot": 28.0, "farm_L_rot": -114.0, "hand_L_rot": -12.0, "fingers_L_splay": 0.80, "uarm_R_rot": 22.0, "farm_R_rot": -120.0, "hand_R_rot": -15.0, "fingers_R_splay": 0.85, "finger_R_twitch": 0.0,
     "brow_raise": 0.85, "brow_tilt": 6.0, "eye_open": 1.25, "eye_squeeze": 0.0, "eye_chevron": 0.0, "pupil_x": -0.20, "pupil_y": -0.10, "pupil_scale": 0.92,
     "mouth_open": 0.45, "mouth_width": 1.0, "mouth_smile": 0.75, "teeth_clench": 0.0, "sweat_alpha": 0.0, "sweat_y": 0.0},
]

# Scene 7 (F1329..F1474): Twilight Park Walk -> Detector Reticle -> Knowing Smile & Wink
S07_KEYFRAMES = [
    # F1329: Stride step 1 into twilight park ("So you've been carrying around...")
    {"frame": 1329, "pelvis_x": 420.0, "pelvis_y": 1220.0, "pelvis_rot": 2.0, "spine_lower_rot": 4.0, "spine_upper_rot": 4.0, "torso_sx": 1.0, "torso_sy": 1.0,
     "backpack_rot": -2.0, "backpack_dx": 0.0, "backpack_dy": 0.0, "neck_rot": -2.0, "head_rot": 0.0, "head_sx": 1.0, "head_sy": 1.0, "hair_lag_rot": -4.0, "hair_curl_overlap": -6.0,
     "thigh_L_rot": 112.0, "shin_L_rot": 18.0, "foot_L_rot": -96.0, "toe_L_rot": 14.0, "thigh_R_rot": 68.0, "shin_R_rot": 20.0, "foot_R_rot": -85.0, "toe_R_rot": -6.0,
     "uarm_L_rot": 68.0, "farm_L_rot": -45.0, "hand_L_rot": -5.0, "fingers_L_splay": 0.3, "uarm_R_rot": 106.0, "farm_R_rot": -32.0, "hand_R_rot": 0.0, "fingers_R_splay": 0.3, "finger_R_twitch": 0.0,
     "brow_raise": 0.25, "brow_tilt": 0.0, "eye_open": 1.05, "eye_squeeze": 0.0, "eye_chevron": 0.0, "pupil_x": 0.25, "pupil_y": 0.0, "pupil_scale": 1.0,
     "mouth_open": 0.10, "mouth_width": 1.0, "mouth_smile": 0.85, "teeth_clench": 0.0, "sweat_alpha": 0.0, "sweat_y": 0.0},

    # F1358: Stride step 2 passing mid-stage ("...your own invisible light show,")
    {"frame": 1358, "pelvis_x": 485.0, "pelvis_y": 1212.0, "pelvis_rot": 3.0, "spine_lower_rot": 3.0, "spine_upper_rot": 3.0, "torso_sx": 1.0, "torso_sy": 1.0,
     "backpack_rot": 3.0, "backpack_dx": 2.0, "backpack_dy": -3.0, "neck_rot": -3.0, "head_rot": 2.0, "head_sx": 1.0, "head_sy": 1.0, "hair_lag_rot": 3.0, "hair_curl_overlap": 5.0,
     "thigh_L_rot": 72.0, "shin_L_rot": 16.0, "foot_L_rot": -86.0, "toe_L_rot": -4.0, "thigh_R_rot": 108.0, "shin_R_rot": 16.0, "foot_R_rot": -96.0, "toe_R_rot": 12.0,
     "uarm_L_rot": 104.0, "farm_L_rot": -30.0, "hand_L_rot": 0.0, "fingers_L_splay": 0.3, "uarm_R_rot": 64.0, "farm_R_rot": -52.0, "hand_R_rot": -8.0, "fingers_R_splay": 0.4, "finger_R_twitch": 0.0,
     "brow_raise": 0.35, "brow_tilt": 0.0, "eye_open": 1.08, "eye_squeeze": 0.0, "eye_chevron": 0.0, "pupil_x": 0.25, "pupil_y": 0.05, "pupil_scale": 1.0,
     "mouth_open": 0.18, "mouth_width": 1.0, "mouth_smile": 0.90, "teeth_clench": 0.0, "sweat_alpha": 0.0, "sweat_y": 0.0},

    # F1395: Stops at center stage, opens both palms to admire the detector-revealed light show
    {"frame": 1395, "pelvis_x": 535.0, "pelvis_y": 1218.0, "pelvis_rot": 1.0, "spine_lower_rot": 3.0, "spine_upper_rot": 4.0, "torso_sx": 1.0, "torso_sy": 1.0,
     "backpack_rot": 0.0, "backpack_dx": 0.0, "backpack_dy": 0.0, "neck_rot": 4.0, "head_rot": 6.0, "head_sx": 1.0, "head_sy": 1.0, "hair_lag_rot": 2.0, "hair_curl_overlap": 4.0,
     "thigh_L_rot": 96.0, "shin_L_rot": 7.0, "foot_L_rot": -94.0, "toe_L_rot": 0.0, "thigh_R_rot": 84.0, "shin_R_rot": 7.0, "foot_R_rot": -90.0, "toe_R_rot": 0.0,
     "uarm_L_rot": 64.0, "farm_L_rot": -76.0, "hand_L_rot": -12.0, "fingers_L_splay": 0.85, "uarm_R_rot": 42.0, "farm_R_rot": -92.0, "hand_R_rot": -16.0, "fingers_R_splay": 0.90, "finger_R_twitch": 0.0,
     "brow_raise": 0.55, "brow_tilt": 2.0, "eye_open": 1.15, "eye_squeeze": 0.0, "eye_chevron": 0.0, "pupil_x": 0.30, "pupil_y": 0.25, "pupil_scale": 1.0,
     "mouth_open": 0.28, "mouth_width": 1.02, "mouth_smile": 0.95, "teeth_clench": 0.0, "sweat_alpha": 0.0, "sweat_y": 0.0},

    # F1446: "and you never even knew it." — Confident warm smile & subtle wink at camera
    {"frame": 1446, "pelvis_x": 538.0, "pelvis_y": 1216.0, "pelvis_rot": 0.0, "spine_lower_rot": 2.0, "spine_upper_rot": 2.0, "torso_sx": 1.0, "torso_sy": 1.0,
     "backpack_rot": 0.0, "backpack_dx": 0.0, "backpack_dy": 0.0, "neck_rot": -2.0, "head_rot": -2.0, "head_sx": 1.0, "head_sy": 1.0, "hair_lag_rot": 0.0, "hair_curl_overlap": 0.0,
     "thigh_L_rot": 96.0, "shin_L_rot": 7.0, "foot_L_rot": -94.0, "toe_L_rot": 0.0, "thigh_R_rot": 84.0, "shin_R_rot": 7.0, "foot_R_rot": -90.0, "toe_R_rot": 0.0,
     "uarm_L_rot": 72.0, "farm_L_rot": -65.0, "hand_L_rot": -8.0, "fingers_L_splay": 0.65, "uarm_R_rot": 52.0, "farm_R_rot": -82.0, "hand_R_rot": -10.0, "fingers_R_splay": 0.70, "finger_R_twitch": 0.0,
     "brow_raise": 0.45, "brow_tilt": 4.0, "eye_open": 0.22, "eye_squeeze": 0.25, "eye_chevron": 0.0, "pupil_x": 0.05, "pupil_y": 0.0, "pupil_scale": 1.0,
     "mouth_open": 0.35, "mouth_width": 1.08, "mouth_smile": 1.0, "teeth_clench": 0.0, "sweat_alpha": 0.0, "sweat_y": 0.0},

    # F1474: Final settled warm grin
    {"frame": 1474, "pelvis_x": 538.0, "pelvis_y": 1216.0, "pelvis_rot": 0.0, "spine_lower_rot": 2.0, "spine_upper_rot": 2.0, "torso_sx": 1.0, "torso_sy": 1.0,
     "backpack_rot": 0.0, "backpack_dx": 0.0, "backpack_dy": 0.0, "neck_rot": -2.0, "head_rot": -2.0, "head_sx": 1.0, "head_sy": 1.0, "hair_lag_rot": 0.0, "hair_curl_overlap": 0.0,
     "thigh_L_rot": 96.0, "shin_L_rot": 7.0, "foot_L_rot": -94.0, "toe_L_rot": 0.0, "thigh_R_rot": 84.0, "shin_R_rot": 7.0, "foot_R_rot": -90.0, "toe_R_rot": 0.0,
     "uarm_L_rot": 74.0, "farm_L_rot": -62.0, "hand_L_rot": -8.0, "fingers_L_splay": 0.60, "uarm_R_rot": 54.0, "farm_R_rot": -80.0, "hand_R_rot": -10.0, "fingers_R_splay": 0.65, "finger_R_twitch": 0.0,
     "brow_raise": 0.35, "brow_tilt": 2.0, "eye_open": 1.08, "eye_squeeze": 0.0, "eye_chevron": 0.0, "pupil_x": 0.05, "pupil_y": 0.0, "pupil_scale": 1.0,
     "mouth_open": 0.25, "mouth_width": 1.06, "mouth_smile": 1.0, "teeth_clench": 0.0, "sweat_alpha": 0.0, "sweat_y": 0.0},
]

EVAL_S01_S02 = v5_base.make_spline_eval(S01_S02_KEYFRAMES)
EVAL_S04 = v5_base.make_spline_eval(S04_KEYFRAMES)
EVAL_S07 = v5_base.make_spline_eval(S07_KEYFRAMES)

RIG_INDOOR = DaveGlowRigV5(scale=1.18, ground_y=1510.0, show_backpack=False, show_watch=False)
RIG_LAB = DaveGlowRigV5(scale=1.02, ground_y=1610.0, show_backpack=False, show_watch=False)
RIG_CLOCK = DaveGlowRigV5(scale=0.92, ground_y=1680.0, show_backpack=False, show_watch=True)
RIG_OUTDOOR = DaveGlowRigV5(scale=1.15, ground_y=1550.0, show_backpack=True, show_watch=False)


# ---------------------------------------------------------------------------
# 4. SCENE RENDERERS (S01 TO S07)
# ---------------------------------------------------------------------------
def render_s01_s02_living_room_and_darkness(ctx, f):
    """
    S01 (F0000..F0085): Warm Evening Living Room ("You're glowing right now. Literally.")
    S02 (F0086..F0268): Click Into Pitch Darkness & Exaggerated Single Photons ("Even in complete darkness...")
    """
    is_dark = (f >= 86)
    dark_u = ease_out_cubic(seg(f, 86, 94)) if is_dark else 0.0

    # Camera push-in on "So why can't you see it?" (F0218..F0268)
    cam_zoom = lerp(1.0, 1.30, ease_in_out_cubic(seg(f, 215, 255)))
    cam_cx = lerp(540.0, 585.0, ease_in_out_cubic(seg(f, 215, 255)))
    cam_cy = lerp(960.0, 980.0, ease_in_out_cubic(seg(f, 215, 255)))

    ctx.save()
    ctx.translate(W / 2.0, H / 2.0)
    ctx.scale(cam_zoom, cam_zoom)
    ctx.translate(-cam_cx, -cam_cy)

    # 1. Living Room Wall & Floor Background
    wall_top = lerp_rgb("#1E2640", "#03050A", dark_u)
    wall_bot = lerp_rgb("#2B3556", "#070B14", dark_u)
    pat_wall = cairo.LinearGradient(0, 0, 0, 1460)
    pat_wall.add_color_stop_rgb(0.0, *wall_top)
    pat_wall.add_color_stop_rgb(1.0, *wall_bot)
    ctx.rectangle(0, 0, W, 1460)
    ctx.set_source(pat_wall)
    ctx.fill()

    # Wainscoting & Hardwood Floor
    ctx.rectangle(0, 1440, W, 24)
    ctx.set_source_rgb(*lerp_rgb("#475569", "#0F172A", dark_u))
    ctx.fill()
    ctx.rectangle(0, 1464, W, 456)
    ctx.set_source_rgb(*lerp_rgb("#3B2820", "#050811", dark_u))
    ctx.fill()

    # Window with blinds on left-center wall (x=80..320, y=320..820)
    rounded_rect(ctx, 85, 310, 220, 490, 10)
    ctx.set_source_rgb(*lerp_rgb("#0F172A", "#020408", dark_u))
    ctx.fill_preserve()
    ctx.set_line_width(8.0)
    ctx.set_source_rgb(*lerp_rgb("#334155", "#0F172A", dark_u))
    ctx.stroke()
    for slat_y in range(340, 780, 36):
        ctx.rectangle(98, slat_y, 194, 14)
        ctx.set_source_rgb(*lerp_rgb("#475569", "#0B1324", dark_u))
        ctx.fill()

    # Bookshelf on right wall (x=790..1010, y=480..1440)
    rounded_rect(ctx, 795, 520, 215, 920, 8)
    ctx.set_source_rgb(*lerp_rgb("#291D18", "#070A12", dark_u))
    ctx.fill()
    for sh_y in (720, 940, 1160):
        ctx.rectangle(810, sh_y, 185, 18)
        ctx.set_source_rgb(*lerp_rgb("#4A352B", "#0F172A", dark_u))
        ctx.fill()
    # Books on shelf
    for bx, by, bw, bh, bcol in [
        (825, 620, 28, 100, "#E11D48"),
        (856, 635, 32, 85, "#0284C7"),
        (892, 610, 26, 110, "#10B981"),
        (835, 835, 34, 105, "#F59E0B"),
        (874, 850, 28, 90, "#8B5CF6"),
    ]:
        rounded_rect(ctx, bx, by, bw, bh, 4)
        ctx.set_source_rgb(*lerp_rgb(bcol, "#0E1628", dark_u * 0.92))
        ctx.fill()

    # Brass Floor Lamp on right-center (x=880, y=420..1480)
    ctx.set_line_width(12.0)
    ctx.set_source_rgb(*lerp_rgb("#D97706", "#1E293B", dark_u))
    ctx.move_to(890, 520); ctx.line_to(890, 1490); ctx.stroke()
    ctx.arc(890, 1490, 55, math.pi, 2 * math.pi)
    ctx.fill()

    # Warm lamp light cone when light is ON (f < 86)
    if not is_dark:
        lamp_grad = cairo.RadialGradient(890, 520, 20, 720, 920, 680)
        lamp_grad.add_color_stop_rgba(0.0, 1.0, 0.85, 0.45, 0.42)
        lamp_grad.add_color_stop_rgba(0.55, 0.98, 0.72, 0.25, 0.16)
        lamp_grad.add_color_stop_rgba(1.0, 0.98, 0.72, 0.25, 0.0)
        ctx.rectangle(0, 0, W, H)
        ctx.set_source(lamp_grad)
        ctx.fill()

    # Lamp shade
    ctx.move_to(835, 430); ctx.line_to(945, 430); ctx.line_to(975, 535); ctx.line_to(805, 535); ctx.close_path()
    ctx.set_source_rgb(*lerp_rgb("#FDE68A", "#1E293B", dark_u))
    ctx.fill()

    # Wall Light Switch Plate on left (x=255, y=945) where Dave left hand touches at F0085
    rounded_rect(ctx, 245, 920, 44, 72, 6)
    ctx.set_source_rgb(*lerp_rgb("#E2E8F0", "#1E293B", dark_u * 0.75))
    ctx.fill()
    sw_y = 940 if not is_dark else 964
    rounded_rect(ctx, 260, sw_y, 14, 20, 3)
    ctx.set_source_rgb(*hex_rgb("#F59E0B" if not is_dark else "#EF4444"))
    ctx.fill()

    if 85 <= f <= 93:
        sp_a = 1.0 - seg(f, 86, 93)
        ctx.set_source_rgba(*hex_rgb("#38BDF8"), sp_a)
        ctx.set_line_width(4.0)
        for ang in (-2.4, -1.6, -0.8, 0.4, 1.2):
            ctx.move_to(267 + math.cos(ang) * 24, 956 + math.sin(ang) * 24)
            ctx.line_to(267 + math.cos(ang) * 46, 956 + math.sin(ang) * 46)
            ctx.stroke()

    # 2. Render Dave (`RIG_INDOOR`)
    ch = EVAL_S01_S02(f)
    if not is_dark:
        joints = RIG_INDOOR.render(ctx, ch, draw_shadow=True)
    else:
        # In pitch darkness (S02): render Dave darkened by 72% with a subtle dark-adapted slate rim
        ctx.push_group()
        joints = RIG_INDOOR.render(ctx, ch, draw_shadow=False)
        ctx.set_operator(cairo.OPERATOR_SOURCE)
        ctx.pop_group_to_source()
        ctx.paint()

        # Overlay pitch-darkness room tint over character (leaving eyes & discrete photons crisp)
        # First draw a dark multiply/alpha veil over the scene, then re-draw Dave's expressive eyes!
        dark_veil = lerp(0.84, 0.64, ease_out_cubic(seg(f, 92, 138)))
        ctx.rectangle(0, 0, W, H)
        ctx.set_source_rgba(0.02, 0.04, 0.09, dark_veil)
        ctx.fill()

        # Re-render Dave at 38% dark-adapted visibility so his curved silhouette & hand gesture read clearly
        ctx.push_group()
        joints = RIG_INDOOR.render(ctx, ch, draw_shadow=False)
        ctx.pop_group_to_source()
        ctx.paint_with_alpha(lerp(0.22, 0.48, ease_out_cubic(seg(f, 95, 140))))

        # Exaggerated Single Visible Photons (F0118..F0222: "your body gives off tiny amounts of visible light")
        if 115 <= f <= 230:
            ph_env = smooth_pulse(f, 115, 165, 230)
            wx, wy = ctx.device_to_user(*joints["wrist_R"])
            hx, hy = ctx.device_to_user(*joints["head"])
            lx, ly = ctx.device_to_user(*joints["wrist_L"])

            photon_specs = [
                (wx + 12, wy - 18, -1.1, "#34D399", 0.0),
                (wx - 22, wy - 48, -1.35, "#38BDF8", 1.2),
                (hx + 34, hy + 8,  -0.75, "#FACC15", 2.4),
                (lx + 18, ly - 28, -1.25, "#34D399", 3.6),
                (hx + 18, hy - 34, -0.95, "#38BDF8", 4.8),
            ]
            for idx_p, (px0, py0, pang, pcol, p_off) in enumerate(photon_specs):
                cyc = ((f - 115 + idx_p * 11) % 45) / 45.0
                drift_x = px0 + math.cos(pang) * (cyc * 95.0)
                drift_y = py0 + math.sin(pang) * (cyc * 95.0)
                p_alpha = ph_env * math.sin(cyc * math.pi)
                draw_photon_wave_packet(
                    ctx, drift_x, drift_y, pang, scale=1.05, color_hex=pcol, alpha=p_alpha, phase=f * 0.45 + p_off
                )

    # Question mark / optical squint lines during "So why can't you see it?" (F0223..F0268)
    if 223 <= f <= 268:
        q_a = smooth_pulse(f, 223, 240, 268)
        hx, hy = ctx.device_to_user(*joints["head"])
        wx, wy = ctx.device_to_user(*joints["wrist_R"])
        # Dotted line of sight from squinting eyes to palm showing "0 DETECTED"
        ctx.save()
        ctx.set_dash([10.0, 10.0], (f * 2.0) % 20.0)
        ctx.set_line_width(3.2)
        ctx.set_source_rgba(0.98, 0.80, 0.08, 0.80 * q_a)
        ctx.move_to(hx + 28, hy - 8)
        ctx.line_to(wx, wy)
        ctx.stroke()
        ctx.restore()

    ctx.restore()

    # Scientific Context Banners (Screen-space)
    if f < 86:
        draw_scientific_badge(
            ctx, 48, 64, 984, 86,
            "HUMAN BIOLUMINESCENCE (ULTRAWEAK PHOTON EMISSION)",
            "Spontaneous visible light (400–700 nm) emitted continuously by living tissue",
            accent_hex="#F59E0B"
        )
    elif 86 <= f <= 222:
        draw_scientific_badge(
            ctx, 48, 64, 984, 86,
            "EXAGGERATED VISUALIZATION: SINGLE VISIBLE PHOTONS (hν)",
            "Real emission is ~10 to 3,000 photons/s·cm² — not a bright supernatural aura",
            accent_hex="#34D399"
        )
    else:
        draw_scientific_badge(
            ctx, 48, 64, 984, 86,
            "WHY CAN'T WE SEE IT IN PITCH DARKNESS?",
            "Comparing human biophoton flux against naked-eye rod photoreceptor sensitivity",
            accent_hex="#FACC15"
        )


def render_s03_eye_threshold_scale(ctx, f):
    """
    S03 (F0269..F0420, 8.95s..14.00s):
    "Because the glow is roughly a thousand times too faint for your eyes to detect."
    """
    u_scene = seg(f, 269, 420)
    log_progress = ease_in_out_cubic(seg(f, 282, 385))
    current_factor = int(round(10.0 ** (log_progress * 3.0)))  # 1x -> 10x -> 100x -> 1000x

    # Deep optical sapphire background
    pat = cairo.LinearGradient(0, 0, 0, H)
    pat.add_color_stop_rgb(0.0, *hex_rgb("#040D1A"))
    pat.add_color_stop_rgb(0.55, *hex_rgb("#081C34"))
    pat.add_color_stop_rgb(1.0, *hex_rgb("#051020"))
    ctx.rectangle(0, 0, W, H)
    ctx.set_source(pat)
    ctx.fill()

    # Subtle optical grid lines
    ctx.set_line_width(1.0)
    ctx.set_source_rgba(0.22, 0.74, 0.97, 0.08)
    for gx in range(90, W, 90):
        ctx.move_to(gx, 160); ctx.line_to(gx, H - 80); ctx.stroke()
    for gy in range(200, H - 80, 90):
        ctx.move_to(60, gy); ctx.line_to(W - 60, gy); ctx.stroke()

    draw_scientific_badge(
        ctx, 48, 64, 984, 86,
        "OPTICAL DETECTION THRESHOLD: NAKED EYE vs. BIOPHOTONS",
        "Kobayashi et al. (2009), PLOS ONE 4(7): e6256 — 1/1,000th naked-eye sensitivity",
        accent_hex="#38BDF8"
    )

    # TOP PANEL (y=190..860): Anatomical Eye & Rod Photoreceptor Activation Gate
    rounded_rect(ctx, 56, 190, 968, 650, 20)
    ctx.set_source_rgba(0.05, 0.11, 0.22, 0.90)
    ctx.fill_preserve()
    ctx.set_line_width(2.5)
    ctx.set_source_rgba(*hex_rgb("#38BDF8"), 0.55)
    ctx.stroke()

    # Illustrated Cross-Section of Human Eye on Right (cx=760, cy=515)
    ctx.save()
    ctx.translate(760, 515)
    # Sclera outer globe
    ctx.arc(0, 0, 165, 0, 2 * math.pi)
    ctx.set_source_rgb(*hex_rgb("#1E293B"))
    ctx.fill_preserve()
    ctx.set_line_width(8.0)
    ctx.set_source_rgb(*hex_rgb("#94A3B8"))
    ctx.stroke()
    # Cornea bulge on left (-x)
    ctx.arc(-135, 0, 78, math.pi * 0.62, math.pi * 1.38)
    ctx.set_source_rgba(0.56, 0.85, 0.98, 0.35)
    ctx.fill_preserve()
    ctx.set_line_width(5.0)
    ctx.set_source_rgb(*hex_rgb("#38BDF8"))
    ctx.stroke()
    # Iris & Pupil
    ctx.save()
    ctx.translate(-142, 0)
    ctx.scale(0.35, 1.0)
    ctx.arc(0, 0, 68, 0, 2 * math.pi)
    ctx.set_source_rgb(*hex_rgb("#0284C7"))
    ctx.fill()
    ctx.arc(0, 0, 36, 0, 2 * math.pi)
    ctx.set_source_rgb(*hex_rgb("#020617"))
    ctx.fill()
    ctx.restore()
    # Retina lining at back of eye (+x arc)
    ctx.arc(0, 0, 148, -math.pi * 0.42, math.pi * 0.42)
    ctx.set_line_width(14.0)
    ctx.set_source_rgb(*hex_rgb("#F43F5E"))
    ctx.stroke()

    # Label "RETINA ROD CELLS (MINIMUM THRESHOLD = 1x)"
    ctx.select_font_face("DejaVu Sans", cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD)
    ctx.set_font_size(18)
    ctx.set_source_rgb(*hex_rgb("#F43F5E"))
    ctx.move_to(-115, 215)
    ctx.show_text("RETINA ROD THRESHOLD (1×)")
    ctx.restore()

    # Incoming Tiny Biophoton Stream from Left (x=120 -> x=560) hitting the Threshold Barrier at x=545
    barrier_x = 545.0
    ctx.save()
    ctx.set_line_width(5.0)
    ctx.set_dash([14.0, 10.0], 0)
    ctx.set_source_rgb(*hex_rgb("#38BDF8"))
    ctx.move_to(barrier_x, 250)
    ctx.line_to(barrier_x, 780)
    ctx.stroke()
    ctx.restore()

    ctx.select_font_face("DejaVu Sans", cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD)
    ctx.set_font_size(19)
    ctx.set_source_rgb(*hex_rgb("#38BDF8"))
    ctx.move_to(105, 245)
    ctx.show_text("HUMAN BODY PHOTON FLUX (~1/1,000th REQUIRED INTENSITY)")

    # Animated tiny photons traveling from x=130 toward barrier_x=545 and fizzling out before crossing
    for p_idx in range(3):
        u_p = ((f * 0.028 + p_idx * 0.33) % 1.0)
        px = lerp(135.0, barrier_x - 24.0, u_p)
        py = 440.0 + (p_idx - 1) * 75.0 + math.sin(u_p * 6.0 + p_idx) * 14.0
        p_al = 1.0 - max(0.0, (u_p - 0.72) / 0.28)
        draw_photon_wave_packet(ctx, px, py, 0.0, scale=1.15, color_hex="#34D399", alpha=p_al, phase=f * 0.5 + p_idx)

    # Impact fizzle rings on barrier
    ctx.arc(barrier_x - 8, 515, 18.0 + math.sin(f * 0.4) * 6.0, 0, 2 * math.pi)
    ctx.set_line_width(2.5)
    ctx.set_source_rgba(*hex_rgb("#FACC15"), 0.65)
    ctx.stroke()

    # BOTTOM PANEL (y=880..1830): Logarithmic 1,000x Scale Bar + Dave Reacting
    rounded_rect(ctx, 56, 880, 968, 950, 20)
    ctx.set_source_rgba(0.04, 0.09, 0.18, 0.92)
    ctx.fill_preserve()
    ctx.set_line_width(2.5)
    ctx.set_source_rgba(*hex_rgb("#34D399"), 0.55)
    ctx.stroke()

    # Logarithmic vertical comparison pillars on left half (x=110..560)
    ctx.select_font_face("DejaVu Sans", cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD)
    ctx.set_font_size(24)
    ctx.set_source_rgb(*hex_rgb("#FACC15"))
    ctx.move_to(96, 942)
    ctx.show_text(f"SENSITIVITY GAP: {current_factor:,}× TOO FAINT")

    # Bar 1: Naked-Eye Minimum Detection Threshold (1,000 units tall -> 640 px)
    bx1, by_bot, bar_h_max = 140, 1710, 640
    rounded_rect(ctx, bx1, by_bot - bar_h_max, 145, bar_h_max, 12)
    pat_b1 = cairo.LinearGradient(bx1, by_bot - bar_h_max, bx1, by_bot)
    pat_b1.add_color_stop_rgb(0.0, *hex_rgb("#38BDF8"))
    pat_b1.add_color_stop_rgb(1.0, *hex_rgb("#0284C7"))
    ctx.set_source(pat_b1)
    ctx.fill()

    ctx.set_font_size(18)
    ctx.set_source_rgb(1, 1, 1)
    ctx.move_to(bx1 + 12, by_bot - bar_h_max - 16)
    ctx.show_text("EYE THRESHOLD (1,000×)")

    # Bar 2: Human Biophoton Glow (scales down from 640px to 3.5px as log_progress goes 0 -> 1!)
    bx2 = 365
    cur_h = max(4.0, bar_h_max / float(max(1, current_factor)))
    rounded_rect(ctx, bx2, by_bot - cur_h, 145, cur_h, 4)
    ctx.set_source_rgb(*hex_rgb("#34D399"))
    ctx.fill()

    # Callout zoom ring around the tiny 1x sliver at the bottom of Bar 2
    ctx.arc(bx2 + 72, by_bot - cur_h * 0.5, 42 + math.sin(f * 0.3) * 5, 0, 2 * math.pi)
    ctx.set_line_width(3.0)
    ctx.set_source_rgb(*hex_rgb("#FACC15"))
    ctx.stroke()

    ctx.set_font_size(18)
    ctx.set_source_rgb(*hex_rgb("#34D399"))
    ctx.move_to(bx2 - 10, by_bot - cur_h - 56)
    ctx.show_text("YOUR BODY'S GLOW (1×)")

    # Render Dave (`RIG_INDOOR`) on the right half of the bottom card (x=770, y=1480) shrugging expressively
    shrug_u = math.sin(u_scene * math.pi * 2.0) * 0.5 + 0.5
    ch_s03 = dict(EVAL_S01_S02(245))
    ch_s03.update({
        "pelvis_x": 785.0,
        "pelvis_y": 1495.0,
        "pelvis_rot": 0.0,
        "spine_lower_rot": 2.0,
        "spine_upper_rot": 2.0,
        "head_rot": -6.0 + 4.0 * shrug_u,
        "uarm_L_rot": 68.0 - 18.0 * shrug_u,
        "farm_L_rot": -88.0 - 14.0 * shrug_u,
        "uarm_R_rot": 48.0 - 16.0 * shrug_u,
        "farm_R_rot": -95.0 - 14.0 * shrug_u,
        "fingers_L_splay": 0.9,
        "fingers_R_splay": 0.9,
        "brow_raise": 0.65,
        "brow_tilt": 8.0,
        "eye_open": 1.12,
        "eye_squeeze": 0.0,
        "mouth_open": 0.15,
        "mouth_smile": 0.4,
    })
    RIG_INDOOR.scale = 0.96
    RIG_INDOOR.ground_y = 1745.0
    RIG_INDOOR.render(ctx, ch_s03, draw_shadow=True)
    RIG_INDOOR.scale = 1.18
    RIG_INDOOR.ground_y = 1510.0


def render_s04_cryo_ccd_and_facial_map(ctx, f):
    """
    S04 (F0420..F0735, 14.00s..24.50s):
    "But scientists managed to photograph it using an ultra-sensitive camera,
     and they discovered something strange. Your face actually emits more of this light
     than much of the rest of your body."
    """
    # Camera zooms slightly toward the dual monitors & facial emission discovery after F0580
    z_u = ease_in_out_cubic(seg(f, 585, 635))
    cam_zoom = lerp(1.0, 1.14, z_u)
    cam_cx = lerp(540.0, 575.0, z_u)
    cam_cy = lerp(960.0, 910.0, z_u)

    ctx.save()
    ctx.translate(W / 2.0, H / 2.0)
    ctx.scale(cam_zoom, cam_zoom)
    ctx.translate(-cam_cx, -cam_cy)

    # Darkroom Chamber Environment
    pat = cairo.LinearGradient(0, 0, 0, H)
    pat.add_color_stop_rgb(0.0, *hex_rgb("#050811"))
    pat.add_color_stop_rgb(0.65, *hex_rgb("#0B1222"))
    pat.add_color_stop_rgb(1.0, *hex_rgb("#070B14"))
    ctx.rectangle(0, 0, W, H)
    ctx.set_source(pat)
    ctx.fill()

    # Light-tight acoustic/optical chamber wall panels
    for px in range(60, W - 60, 160):
        rounded_rect(ctx, px, 200, 140, 1340, 8)
        ctx.set_source_rgba(0.08, 0.13, 0.24, 0.45)
        ctx.fill()

    # Lab chamber floor (y=1560..1920)
    ctx.rectangle(0, 1560, W, 360)
    ctx.set_source_rgb(*hex_rgb("#0F172A"))
    ctx.fill()
    ctx.rectangle(0, 1560, W, 10)
    ctx.set_source_rgb(*hex_rgb("#1E293B"))
    ctx.fill()

    # 1. Left Side: Cryogenic -120°C Cooled CCD Camera System (x=235, y=1320)
    ap_open = ease_out_cubic(seg(f, 425, 455))
    draw_cryo_ccd_camera(ctx, 235, 1315, scale=1.08, aperture_open=ap_open, scan_phase=(f - 420) * 0.12)

    # 2. Right Side: Dave (`RIG_LAB`) being scanned in the darkroom chamber
    ch_s04 = EVAL_S04(f)
    joints = RIG_LAB.render(ctx, ch_s04, draw_shadow=True)

    # False-Color Biophoton Heatmap Overlay on Dave's Face & Upper Body (appears as scan completes F0510..F0735)
    if f >= 500:
        map_a = ease_out_cubic(seg(f, 500, 560))
        hx, hy = ctx.device_to_user(*joints["head"])
        sx, sy = ctx.device_to_user(*joints["spine_upper"])

        # Torso weak blue-teal emission (~600-1200 photons/s*cm^2)
        t_grad = cairo.RadialGradient(sx, sy + 20, 10, sx, sy + 20, 115)
        t_grad.add_color_stop_rgba(0.0, 0.06, 0.65, 0.91, 0.34 * map_a)
        t_grad.add_color_stop_rgba(0.65, 0.02, 0.35, 0.75, 0.18 * map_a)
        t_grad.add_color_stop_rgba(1.0, 0.02, 0.35, 0.75, 0.0)
        ctx.arc(sx, sy + 20, 115, 0, 2 * math.pi)
        ctx.set_source(t_grad)
        ctx.fill()

        # Face / Cheeks / Forehead HIGH emission (~3,000 photons/s*cm^2 — yellow-gold/emerald peak!)
        pulse_f = 1.0 + 0.08 * math.sin(f * 0.25)
        f_grad = cairo.RadialGradient(hx + 8, hy + 6, 6, hx + 8, hy + 6, 78 * pulse_f)
        f_grad.add_color_stop_rgba(0.0, 1.0, 0.92, 0.18, 0.72 * map_a)
        f_grad.add_color_stop_rgba(0.45, 0.06, 0.85, 0.55, 0.45 * map_a)
        f_grad.add_color_stop_rgba(0.80, 0.05, 0.65, 0.90, 0.18 * map_a)
        f_grad.add_color_stop_rgba(1.0, 0.05, 0.65, 0.90, 0.0)
        ctx.arc(hx + 8, hy + 6, 78 * pulse_f, 0, 2 * math.pi)
        ctx.set_source(f_grad)
        ctx.fill()

    # 3. Upper Dual Diagnostic Monitors (F0460..F0735):
    #    Explicitly distinguishes Thermal Infrared (Left) vs. Ultraweak Visible Biophotons (Right)!
    mon_u = ease_out_cubic(seg(f, 455, 495))
    if mon_u > 0.01:
        ctx.save()
        ctx.translate(0, (1.0 - mon_u) * -120.0)

        # LEFT MONITOR: Thermal Infrared Thermography (~9,000 nm Body Heat != UPE)
        mx1, my1, mw, mh = 64, 210, 452, 620
        rounded_rect(ctx, mx1, my1, mw, mh, 16)
        ctx.set_source_rgba(0.05, 0.08, 0.16, 0.94)
        ctx.fill_preserve()
        ctx.set_line_width(2.5)
        ctx.set_source_rgb(*hex_rgb("#F87171"))
        ctx.stroke()

        ctx.select_font_face("DejaVu Sans", cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD)
        ctx.set_font_size(19)
        ctx.set_source_rgb(*hex_rgb("#F87171"))
        ctx.move_to(mx1 + 22, my1 + 36)
        ctx.show_text("THERMAL INFRARED (~9,000 nm)")
        ctx.set_font_size(15)
        ctx.set_source_rgb(0.85, 0.88, 0.94)
        ctx.move_to(mx1 + 22, my1 + 60)
        ctx.show_text("Surface Body Heat (Fig. 1I) — NOT Biophotons")

        # Silhouette inside Left Monitor showing uniform red/orange body heat peaking at lower neck/chest
        cx_m1, cy_m1 = mx1 + mw * 0.5, my1 + 345
        # Torso & shoulders silhouette
        rounded_rect(ctx, cx_m1 - 95, cy_m1 - 20, 190, 210, 48)
        ctx.set_source_rgb(*hex_rgb("#DC2626"))
        ctx.fill()
        # Neck hot-spot (supraclavicular region per Kobayashi et al. 2009)
        ctx.arc(cx_m1, cy_m1 - 30, 48, 0, 2 * math.pi)
        ctx.set_source_rgb(*hex_rgb("#FACC15"))
        ctx.fill()
        # Head silhouette (cooler orange than supraclavicular neck)
        ctx.arc(cx_m1, cy_m1 - 115, 66, 0, 2 * math.pi)
        ctx.set_source_rgb(*hex_rgb("#EA580C"))
        ctx.fill()

        # Badge at bottom of Left Monitor
        rounded_rect(ctx, mx1 + 24, my1 + mh - 74, mw - 48, 52, 10)
        ctx.set_source_rgb(*hex_rgb("#450A0A"))
        ctx.fill()
        ctx.set_font_size(16)
        ctx.set_source_rgb(*hex_rgb("#FCA5A5"))
        ctx.move_to(mx1 + 42, my1 + mh - 42)
        ctx.show_text("≠ NO CORRELATION WITH PHOTON RHYTHM")

        # RIGHT MONITOR: Cryo-CCD Visible Photon Map (400-700 nm, Exaggerated False-Color)
        mx2, my2 = 564, 210
        rounded_rect(ctx, mx2, my2, mw, mh, 16)
        ctx.set_source_rgba(0.04, 0.10, 0.18, 0.94)
        ctx.fill_preserve()
        ctx.set_line_width(3.0)
        ctx.set_source_rgb(*hex_rgb("#34D399"))
        ctx.stroke()

        ctx.set_font_size(19)
        ctx.set_source_rgb(*hex_rgb("#34D399"))
        ctx.move_to(mx2 + 22, my2 + 36)
        ctx.show_text("VISIBLE PHOTONS (400–700 nm)")
        ctx.set_font_size(15)
        ctx.set_source_rgb(0.85, 0.92, 0.96)
        ctx.move_to(mx2 + 22, my2 + 60)
        ctx.show_text("Exaggerated False-Color CCD Map (20-min exp.)")

        # Silhouette inside Right Monitor showing dim blue torso + bright emerald/gold cheeks & forehead!
        cx_m2, cy_m2 = mx2 + mw * 0.5, my2 + 345
        rounded_rect(ctx, cx_m2 - 95, cy_m2 - 20, 190, 210, 48)
        ctx.set_source_rgb(*hex_rgb("#0369A1"))
        ctx.fill()
        ctx.arc(cx_m2, cy_m2 - 30, 32, 0, 2 * math.pi)
        ctx.set_source_rgb(*hex_rgb("#0D9488"))
        ctx.fill()
        # Head base (emerald)
        ctx.arc(cx_m2, cy_m2 - 115, 66, 0, 2 * math.pi)
        ctx.set_source_rgb(*hex_rgb("#10B981"))
        ctx.fill()
        # Bright gold cheeks, mouth & forehead emission hotspots (~3,000 photons/s*cm^2)
        for hx_off, hy_off, hr in [(-28, -108, 24), (28, -108, 24), (0, -142, 26), (0, -82, 18)]:
            ctx.arc(cx_m2 + hx_off, cy_m2 + hy_off, hr, 0, 2 * math.pi)
            ctx.set_source_rgb(*hex_rgb("#FACC15"))
            ctx.fill()

        # Calibration scale bar on right edge of Monitor 2
        cal_grad = cairo.LinearGradient(mx2 + mw - 42, my2 + 160, mx2 + mw - 42, my2 + 480)
        cal_grad.add_color_stop_rgb(0.0, *hex_rgb("#FACC15"))
        cal_grad.add_color_stop_rgb(0.5, *hex_rgb("#10B981"))
        cal_grad.add_color_stop_rgb(1.0, *hex_rgb("#0369A1"))
        rounded_rect(ctx, mx2 + mw - 48, my2 + 160, 18, 320, 4)
        ctx.set_source(cal_grad)
        ctx.fill()
        ctx.set_font_size(13)
        ctx.set_source_rgb(*hex_rgb("#FACC15"))
        ctx.move_to(mx2 + mw - 92, my2 + 152)
        ctx.show_text("3,000")
        ctx.set_source_rgb(*hex_rgb("#38BDF8"))
        ctx.move_to(mx2 + mw - 65, my2 + 500)
        ctx.show_text("0")

        # Highlight callout ring when narrator says "Your face actually emits more of this light..." (F0607..F0735)
        if f >= 605:
            ring_u = ease_out_cubic(seg(f, 605, 630))
            ctx.arc(cx_m2, cy_m2 - 115, 82 + math.sin(f * 0.3) * 4, 0, 2 * math.pi)
            ctx.set_line_width(4.0)
            ctx.set_source_rgba(*hex_rgb("#FACC15"), ring_u)
            ctx.stroke()

        rounded_rect(ctx, mx2 + 24, my2 + mh - 74, mw - 48, 52, 10)
        ctx.set_source_rgb(*hex_rgb("#064E3B"))
        ctx.fill()
        ctx.set_font_size(16)
        ctx.set_source_rgb(*hex_rgb("#A7F3D0"))
        ctx.move_to(mx2 + 36, my2 + mh - 42)
        ctx.show_text("FACE PEAK: ~3,000 photons/s·cm²")
        ctx.restore()

    ctx.restore()

    draw_scientific_badge(
        ctx, 48, 64, 984, 86,
        "SINGLE-PHOTON CRYO-CCD IMAGING (KOBAYASHI ET AL., 2009)",
        "Cooled to -120°C in a light-tight room; cheeks & forehead emit highest visible photon flux",
        accent_hex="#34D399"
    )


def render_s05_cellular_metabolism_and_photons(ctx, f):
    """
    S05 (F0735..F1075, 24.50s..35.85s):
    "Deep inside your cells, chemical reactions involved in metabolism can leave molecules
     in excited states. When that energy is released, some escapes as tiny packets of light called photons."
    """
    # Macro-to-micro zoom-in during "Deep inside your cells" (F0735..F0778)
    zoom_in = ease_out_cubic(seg(f, 735, 778))
    cam_scale = lerp(0.72, 1.0, zoom_in)

    # Rich deep cellular cytoplasm gradient
    pat = cairo.LinearGradient(0, 0, 0, H)
    pat.add_color_stop_rgb(0.0, *hex_rgb("#03131A"))
    pat.add_color_stop_rgb(0.5, *hex_rgb("#062635"))
    pat.add_color_stop_rgb(1.0, *hex_rgb("#041824"))
    ctx.rectangle(0, 0, W, H)
    ctx.set_source(pat)
    ctx.fill()

    ctx.save()
    ctx.translate(W / 2.0, H / 2.0)
    ctx.scale(cam_scale, cam_scale)
    ctx.translate(-W / 2.0, -H / 2.0)

    # 1. Phospholipid Bilayer Cell Membrane Arc across top (y=230..310) & bottom (y=1720..1800)
    for mem_y in (250, 1750):
        ctx.set_line_width(36.0)
        ctx.set_source_rgba(0.05, 0.58, 0.53, 0.25)
        ctx.move_to(-50, mem_y)
        ctx.curve_to(360, mem_y - 45, 720, mem_y + 45, W + 50, mem_y)
        ctx.stroke()
        for mx in range(30, W, 38):
            off_y = math.sin(mx * 0.0058) * 18.0
            ctx.arc(mx, mem_y + off_y - 14, 8.0, 0, 2 * math.pi)
            ctx.arc(mx, mem_y + off_y + 14, 8.0, 0, 2 * math.pi)
            ctx.set_source_rgba(*hex_rgb("#2DD4BF"), 0.55)
            ctx.fill()

    # 2. Detailed Double-Membrane Mitochondrion on Left-Bottom (cx=330, cy=1360)
    ctx.save()
    ctx.translate(330, 1360)
    ctx.rotate(-0.22)
    # Outer membrane
    rounded_rect(ctx, -230, -145, 460, 290, 135)
    ctx.set_source_rgb(*hex_rgb("#0F766E"))
    ctx.fill_preserve()
    ctx.set_line_width(8.0)
    ctx.set_source_rgb(*hex_rgb("#14B8A6"))
    ctx.stroke()
    # Inner matrix & cristae folds
    rounded_rect(ctx, -205, -120, 410, 240, 115)
    ctx.set_source_rgb(*hex_rgb("#115E59"))
    ctx.fill()
    ctx.set_line_width(14.0)
    ctx.set_line_cap(cairo.LINE_CAP_ROUND)
    ctx.set_source_rgb(*hex_rgb("#F59E0B"))
    for cr_x in (-130, -55, 20, 95):
        ctx.move_to(cr_x, -115); ctx.line_to(cr_x, -25); ctx.stroke()
        ctx.move_to(cr_x + 35, 115); ctx.line_to(cr_x + 35, 20); ctx.stroke()

    ctx.select_font_face("DejaVu Sans", cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD)
    ctx.set_font_size(21)
    ctx.set_source_rgb(*hex_rgb("#FEF08A"))
    ctx.move_to(-165, 8)
    ctx.show_text("MITOCHONDRION (ATP + ROS)")
    ctx.restore()

    # 3. Three Target Fluorophore / Lipid Carbonyl Molecules in Cytoplasm
    #    - F0783..F0925 ("chemical reactions involved in metabolism can leave molecules in excited states"):
    #      ROS energy sparks travel from mitochondrion to excite the 3 molecules (E0 -> E* excited state!)
    #    - F0926..F1075 ("When that energy is released, some escapes as tiny packets of light called photons"):
    #      Each molecule relaxes (E* -> E0) and fires a bright photon wave-packet (h*nu)!
    mol_specs = [
        {"cx": 310.0, "cy": 720.0, "excite_f": 800, "release_f": 942, "name": "LIPID CARBONYL A"},
        {"cx": 740.0, "cy": 660.0, "excite_f": 835, "release_f": 984, "name": "FLAVIN FLUOROPHORE B"},
        {"cx": 755.0, "cy": 1160.0, "excite_f": 868, "release_f": 1022, "name": "EXCITED MELANIN / ROS C"},
    ]

    for idx_m, m in enumerate(mol_specs):
        mcx, mcy = m["cx"], m["cy"]
        ef, rf = m["excite_f"], m["release_f"]

        # Incoming metabolic ROS spark from mitochondrion (330, 1360) -> (mcx, mcy) during ef-28..ef
        if ef - 30 <= f <= ef:
            u_sp = seg(f, ef - 30, ef)
            sx = lerp(350.0, mcx, ease_out_cubic(u_sp))
            sy = lerp(1260.0, mcy, ease_out_cubic(u_sp))
            ctx.arc(sx, sy, 14.0, 0, 2 * math.pi)
            ctx.set_source_rgb(*hex_rgb("#FACC15"))
            ctx.fill()
            ctx.arc(sx, sy, 26.0, 0, 2 * math.pi)
            ctx.set_source_rgba(*hex_rgb("#F59E0B"), 0.45)
            ctx.fill()

        # Excitation level e_lvl in [0, 1]: rises at ef, drops at rf when photon escapes
        if f < ef:
            e_lvl = 0.0
        elif f < rf:
            e_lvl = ease_out_cubic(seg(f, ef, ef + 18))
        else:
            e_lvl = 1.0 - ease_out_cubic(seg(f, rf, rf + 14))

        # Elastic squash/stretch at excitation impact and photon emission rebound
        rebound = 0.0
        if rf <= f <= rf + 18:
            dt = (f - rf) / 18.0
            rebound = 0.24 * math.exp(-4.0 * dt) * math.cos(dt * 3.0 * math.pi)

        vib_x = math.sin(f * 1.3 + idx_m * 2.0) * 6.5 * e_lvl
        vib_y = math.cos(f * 1.5 + idx_m * 2.0) * 6.5 * e_lvl

        ctx.save()
        ctx.translate(mcx + vib_x, mcy + vib_y)
        ctx.scale(1.0 + rebound - 0.06 * e_lvl, 1.0 - rebound + 0.06 * e_lvl)

        # Outer excited electron orbital halo (expands when excited E*)
        orb_r = lerp(92.0, 142.0, e_lvl)
        if e_lvl > 0.02:
            grad_m = cairo.RadialGradient(0, 0, 18.0, 0, 0, orb_r + 35.0)
            grad_m.add_color_stop_rgba(0.0, 0.96, 0.25, 0.58, 0.52 * e_lvl)
            grad_m.add_color_stop_rgba(0.55, 0.98, 0.80, 0.08, 0.25 * e_lvl)
            grad_m.add_color_stop_rgba(1.0, 0.98, 0.80, 0.08, 0.0)
            ctx.arc(0, 0, orb_r + 35.0, 0, 2 * math.pi)
            ctx.set_source(grad_m)
            ctx.fill()

        # Dashed orbital shell ring
        ctx.save()
        ctx.set_dash([12.0, 10.0], f * 2.5)
        ctx.arc(0, 0, orb_r, 0, 2 * math.pi)
        ctx.set_line_width(3.0)
        ctx.set_source_rgb(*lerp_rgb("#38BDF8", "#FACC15", e_lvl))
        ctx.stroke()
        ctx.restore()

        # 2 Orbiting valence electrons on the shell
        for el_i in range(2):
            ang_e = f * (0.08 + 0.16 * e_lvl) + el_i * math.pi + idx_m
            ex, ey = math.cos(ang_e) * orb_r, math.sin(ang_e) * orb_r
            ctx.arc(ex, ey, lerp(8.0, 12.5, e_lvl), 0, 2 * math.pi)
            ctx.set_source_rgb(*lerp_rgb("#38BDF8", "#FEF08A", e_lvl))
            ctx.fill()

        # Hexagonal aromatic molecular ring core
        ctx.new_path()
        for k in range(6):
            ak = k * math.pi / 3.0
            rx, ry = math.cos(ak) * 52.0, math.sin(ak) * 52.0
            if k == 0:
                ctx.move_to(rx, ry)
            else:
                ctx.line_to(rx, ry)
        ctx.close_path()
        ctx.set_source_rgb(*lerp_rgb("#0D9488", "#EC4899", e_lvl))
        ctx.fill_preserve()
        ctx.set_line_width(6.0)
        ctx.set_source_rgb(*lerp_rgb("#5EEAD4", "#FACC15", e_lvl))
        ctx.stroke()

        # Carbon/Oxygen vertex atoms
        for k in range(6):
            ak = k * math.pi / 3.0
            rx, ry = math.cos(ak) * 52.0, math.sin(ak) * 52.0
            ctx.arc(rx, ry, 11.0, 0, 2 * math.pi)
            ctx.set_source_rgb(*lerp_rgb("#14B8A6", "#FDE047", e_lvl))
            ctx.fill()

        # State label inside molecule ("E0" vs "E* EXCITED!")
        ctx.select_font_face("DejaVu Sans", cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD)
        ctx.set_font_size(20)
        ctx.set_source_rgb(1, 1, 1)
        state_txt = "E* EXCITED" if e_lvl > 0.45 else "E₀ GROUND"
        ctx.move_to(-56 if e_lvl > 0.45 else -52, 8)
        ctx.show_text(state_txt)
        ctx.restore()

        # Emitted Visible Photon Wave-Packet (h*nu) when f >= rf!
        if f >= rf:
            u_ph = (f - rf) / 65.0
            if u_ph <= 1.25:
                ang_out = -0.95 - idx_m * 0.22
                px = mcx + math.cos(ang_out) * (u_ph * 420.0)
                py = mcy + math.sin(ang_out) * (u_ph * 420.0)
                al_p = max(0.0, min(1.0, 1.25 - u_ph))

                # Expanding emission shock ring at molecule
                if u_ph < 0.45:
                    ctx.arc(mcx, mcy, 55.0 + u_ph * 220.0, 0, 2 * math.pi)
                    ctx.set_line_width(3.5)
                    ctx.set_source_rgba(*hex_rgb("#34D399"), (0.45 - u_ph) * 2.0)
                    ctx.stroke()

                draw_photon_wave_packet(
                    ctx, px, py, ang_out, scale=1.55, color_hex="#34D399", alpha=al_p, phase=f * 0.6
                )
                ctx.select_font_face("DejaVu Sans", cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD)
                ctx.set_font_size(19)
                ctx.set_source_rgba(*hex_rgb("#A7F3D0"), al_p)
                ctx.move_to(px + 28, py - 18)
                ctx.show_text("PHOTON (hν)")

    ctx.restore()

    if f < 922:
        draw_scientific_badge(
            ctx, 48, 64, 984, 86,
            "CELLULAR METABOLISM & EXCITED MOLECULAR STATES (E*)",
            "Mitochondrial respiration produces reactive oxygen species (ROS) that excite fluorophores",
            accent_hex="#EC4899"
        )
    else:
        draw_scientific_badge(
            ctx, 48, 64, 984, 86,
            "SPONTANEOUS ULTRAWEAK PHOTON EMISSION (E* → E₀ + hν)",
            "As excited molecules relax to ground state, energy escapes as visible light packets",
            accent_hex="#34D399"
        )


def render_s06_diurnal_rhythm_experiment(ctx, f):
    """
    S06 (F1075..F1329, 35.85s..44.30s):
    "But here's the weirdest part. In one experiment, the glow wasn't constant.
     It increased throughout the day and peaked around four in the afternoon."
    """
    # Time sweep across the experimental 10:00 -> 22:00 window during F1205..F1325
    sweep_u = ease_in_out_cubic(seg(f, 1205, 1315))
    # Map sweep_u to hours: 10.0 (10 AM) -> 16.0 (4 PM at u=0.58) -> 22.0 (10 PM at u=1.0)
    hour_val = lerp(10.0, 19.5, sweep_u)
    # Peak intensity factor peaks sharply at 16:00 (4:00 PM)
    peak_glow = math.exp(-((hour_val - 16.0) / 2.8) ** 2)

    # Dynamic Circadian Sky Background shifting with hour_val
    c_top = lerp_rgb("#0F172A", "#451A03", peak_glow * 0.75)
    c_bot = lerp_rgb("#1E293B", "#78350F", peak_glow * 0.65)
    pat = cairo.LinearGradient(0, 0, 0, H)
    pat.add_color_stop_rgb(0.0, *c_top)
    pat.add_color_stop_rgb(1.0, *c_bot)
    ctx.rectangle(0, 0, W, H)
    ctx.set_source(pat)
    ctx.fill()

    # Mandatory Scientific Scope Guardrail Badge (explicitly citing n=5 experiment, not universal law!)
    draw_scientific_badge(
        ctx, 48, 64, 984, 86,
        "2009 DARKROOM STUDY: DIURNAL RHYTHM (n = 5 VOLUNTEERS)",
        "Kobayashi et al. (2009) imaged 5 healthy males every 3 hours (10:00–22:00) over 3 days",
        accent_hex="#FACC15"
    )

    # 1. Circadian Sun Arc Panel (y=185..470)
    rounded_rect(ctx, 56, 185, 968, 275, 18)
    ctx.set_source_rgba(0.04, 0.08, 0.16, 0.88)
    ctx.fill_preserve()
    ctx.set_line_width(2.0)
    ctx.set_source_rgba(*hex_rgb("#F59E0B"), 0.55)
    ctx.stroke()

    # Dashed sun path arc across panel
    ctx.save()
    ctx.set_dash([10.0, 8.0], 0)
    ctx.set_line_width(2.5)
    ctx.set_source_rgba(0.98, 0.80, 0.08, 0.45)
    ctx.move_to(130, 410)
    ctx.curve_to(380, 210, 700, 210, 950, 410)
    ctx.stroke()
    ctx.restore()

    # Sun position along the arc
    u_sun = (hour_val - 10.0) / 12.0
    u_sun = max(0.0, min(1.0, u_sun))
    sun_x = lerp(150.0, 930.0, u_sun)
    sun_y = 400.0 - math.sin(u_sun * math.pi) * 145.0
    ctx.arc(sun_x, sun_y, 34.0, 0, 2 * math.pi)
    ctx.set_source_rgb(*lerp_rgb("#38BDF8", "#FACC15", peak_glow))
    ctx.fill()

    for tx, t_lbl in [(150, "10:00 AM"), (395, "1:00 PM"), (640, "4:00 PM PEAK"), (910, "10:00 PM")]:
        ctx.select_font_face("DejaVu Sans", cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD)
        ctx.set_font_size(18)
        ctx.set_source_rgb(*hex_rgb("#FACC15" if "4:00" in t_lbl else "#94A3B8"))
        ctx.move_to(tx - 45, 440)
        ctx.show_text(t_lbl)

    # 2. Empirical Diurnal Photon Emission Chart (y=490..1120) — Figure 1H of Kobayashi et al. (2009)
    gx, gy, gw, gh = 56, 490, 968, 620
    rounded_rect(ctx, gx, gy, gw, gh, 18)
    ctx.set_source_rgba(0.04, 0.07, 0.14, 0.92)
    ctx.fill_preserve()
    ctx.set_line_width(2.5)
    ctx.set_source_rgba(*hex_rgb("#34D399"), 0.65)
    ctx.stroke()

    ctx.select_font_face("DejaVu Sans", cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD)
    ctx.set_font_size(21)
    ctx.set_source_rgb(*hex_rgb("#34D399"))
    ctx.move_to(gx + 30, gy + 42)
    ctx.show_text("FACIAL PHOTON EMISSION INTENSITY (photons / s · cm²)")

    # Axes & Grid
    ax_x0, ax_y0, ax_w, ax_h = gx + 115, gy + 530, 800, 410
    ctx.set_line_width(1.5)
    ctx.set_source_rgba(0.58, 0.64, 0.72, 0.25)
    for y_val, y_lbl in [(1500, "1,500"), (2250, "2,250"), (3000, "3,000")]:
        yy = ax_y0 - ((y_val - 1000.0) / 2300.0) * ax_h
        ctx.move_to(ax_x0, yy); ctx.line_to(ax_x0 + ax_w, yy); ctx.stroke()
        ctx.set_font_size(16)
        ctx.set_source_rgb(0.75, 0.82, 0.90)
        ctx.move_to(gx + 28, yy + 6)
        ctx.show_text(y_lbl)

    # Rejected flat "constant" hypothesis line during F1160..F1225 ("the glow wasn't constant")
    if f >= 1160:
        flat_y = ax_y0 - ((1800.0 - 1000.0) / 2300.0) * ax_h
        ctx.save()
        ctx.set_dash([12.0, 10.0], 0)
        ctx.set_line_width(3.0)
        ctx.set_source_rgba(*hex_rgb("#EF4444"), 0.65)
        ctx.move_to(ax_x0, flat_y)
        ctx.line_to(ax_x0 + ax_w, flat_y)
        ctx.stroke()
        ctx.restore()
        ctx.set_font_size(16)
        ctx.set_source_rgb(*hex_rgb("#F87171"))
        ctx.move_to(ax_x0 + 20, flat_y - 12)
        ctx.show_text("× NOT CONSTANT (VARIES WITH CIRCADIAN METABOLISM)")

    # Empirical 5-volunteer data points (10:10, 13:10, 16:10, 19:10, 22:10)
    data_pts = [
        (10.0, 1520.0, "10:00 AM"),
        (13.0, 2180.0, "1:00 PM"),
        (16.0, 3000.0, "4:00 PM (PEAK)"),
        (19.0, 2380.0, "7:00 PM"),
        (22.0, 1790.0, "10:00 PM"),
    ]
    hrs_arr = np.array([d[0] for d in data_pts])
    val_arr = np.array([d[1] for d in data_pts])
    spl_data = CubicSpline(hrs_arr, val_arr, bc_type="natural")

    def pt_to_screen(h_v):
        px = ax_x0 + ((h_v - 10.0) / 12.0) * ax_w
        v_v = float(spl_data(h_v))
        py = ax_y0 - ((v_v - 1000.0) / 2300.0) * ax_h
        return px, py, v_v

    # Trace curve up to current animated time
    max_h_draw = lerp(10.0, 22.0, ease_out_cubic(seg(f, 1185, 1320)))
    if max_h_draw > 10.05:
        ctx.new_path()
        steps_c = 60
        for i in range(steps_c + 1):
            hh = lerp(10.0, max_h_draw, i / float(steps_c))
            px, py, _ = pt_to_screen(hh)
            if i == 0:
                ctx.move_to(px, py)
            else:
                ctx.line_to(px, py)
        ctx.set_line_width(6.0)
        ctx.set_source_rgb(*hex_rgb("#34D399"))
        ctx.stroke()

    # Draw error bars & data nodes
    for dh, dv, dlbl in data_pts:
        px, py, _ = pt_to_screen(dh)
        # X-axis label
        ctx.set_font_size(16)
        ctx.set_source_rgb(*hex_rgb("#FACC15" if dh == 16.0 else "#CBD5E1"))
        ctx.move_to(px - 42, ax_y0 + 36)
        ctx.show_text(dlbl)

        if dh <= max_h_draw + 0.2:
            # SD error bar (n=5 volunteers)
            ctx.set_line_width(2.5)
            ctx.set_source_rgba(0.94, 0.96, 0.98, 0.65)
            ctx.move_to(px, py - 28); ctx.line_to(px, py + 28); ctx.stroke()
            ctx.arc(px, py, 10.0 if dh != 16.0 else 15.0, 0, 2 * math.pi)
            ctx.set_source_rgb(*hex_rgb("#FACC15" if dh == 16.0 else "#38BDF8"))
            ctx.fill()

    # Highlight 4:00 PM Peak Badge when curve reaches 16:00 (F1245+)
    if max_h_draw >= 15.8:
        px16, py16, _ = pt_to_screen(16.0)
        rounded_rect(ctx, px16 - 145, py16 - 78, 290, 52, 10)
        ctx.set_source_rgb(*hex_rgb("#78350F"))
        ctx.fill_preserve()
        ctx.set_line_width(2.5)
        ctx.set_source_rgb(*hex_rgb("#FACC15"))
        ctx.stroke()
        ctx.set_font_size(17)
        ctx.set_source_rgb(*hex_rgb("#FEF08A"))
        ctx.move_to(px16 - 128, py16 - 46)
        ctx.show_text("4:00 PM PEAK (~2× 10 AM)")

    # 3. Bottom Stage (y=1140..1850): Dave checking his wristwatch as false-color scan peaks at 4:00 PM
    ch_s06 = dict(EVAL_S01_S02(28))
    watch_lift = smooth_pulse(f, 1215, 1275, 1329)
    ch_s06.update({
        "pelvis_x": 540.0,
        "pelvis_y": 1485.0,
        "head_rot": lerp(2.0, 12.0, watch_lift),
        "uarm_R_rot": lerp(58.0, 28.0, watch_lift),
        "farm_R_rot": lerp(-78.0, -112.0, watch_lift),
        "brow_raise": lerp(0.35, 0.85, peak_glow),
        "eye_open": lerp(1.05, 1.25, peak_glow),
        "mouth_open": lerp(0.15, 0.42, peak_glow),
        "mouth_smile": 0.75,
    })
    joints = RIG_CLOCK.render(ctx, ch_s06, draw_shadow=True)

    # False-color facial emission halo modulated by `peak_glow`
    hx, hy = ctx.device_to_user(*joints["head"])
    f_grad = cairo.RadialGradient(hx + 6, hy + 4, 8, hx + 6, hy + 4, 85.0 * (0.65 + 0.55 * peak_glow))
    f_grad.add_color_stop_rgba(0.0, 1.0, 0.90, 0.15, 0.25 + 0.55 * peak_glow)
    f_grad.add_color_stop_rgba(0.55, 0.06, 0.85, 0.55, 0.15 + 0.35 * peak_glow)
    f_grad.add_color_stop_rgba(1.0, 0.06, 0.85, 0.55, 0.0)
    ctx.arc(hx + 6, hy + 4, 85.0 * (0.65 + 0.55 * peak_glow), 0, 2 * math.pi)
    ctx.set_source(f_grad)
    ctx.fill()


def render_s07_final_revelation(ctx, f):
    """
    S07 (F1329..F1474, 44.30s..49.1624s):
    "So you've been carrying around your own invisible light show, and you never even knew it."
    """
    cam_zoom = lerp(1.0, 1.20, ease_in_out_cubic(seg(f, 1410, 1465)))
    cam_cx = lerp(540.0, 548.0, ease_in_out_cubic(seg(f, 1410, 1465)))
    cam_cy = lerp(960.0, 910.0, ease_in_out_cubic(seg(f, 1410, 1465)))

    ctx.save()
    ctx.translate(W / 2.0, H / 2.0)
    ctx.scale(cam_zoom, cam_zoom)
    ctx.translate(-cam_cx, -cam_cy)

    # Twilight Park Overlook Sky
    pat = cairo.LinearGradient(0, 0, 0, 1520)
    pat.add_color_stop_rgb(0.0, *hex_rgb("#060916"))
    pat.add_color_stop_rgb(0.55, *hex_rgb("#111A3A"))
    pat.add_color_stop_rgb(1.0, *hex_rgb("#262354"))
    ctx.rectangle(0, 0, W, 1520)
    ctx.set_source(pat)
    ctx.fill()

    # Distant city skyline silhouettes & warm window lights
    for bx, by, bw, bh in [(65, 860, 155, 660), (245, 940, 130, 580), (710, 820, 175, 700), (905, 910, 140, 610)]:
        rounded_rect(ctx, bx, by, bw, bh, 6)
        ctx.set_source_rgb(*hex_rgb("#0B1024"))
        ctx.fill()
        for wy in range(by + 45, 1420, 75):
            for wx in (bx + 28, bx + bw - 58):
                rounded_rect(ctx, wx, wy, 26, 38, 4)
                ctx.set_source_rgba(*hex_rgb("#F59E0B"), 0.55)
                ctx.fill()

    # Park pathway & balustrade (y=1520..1920)
    ctx.rectangle(0, 1520, W, 400)
    ctx.set_source_rgb(*hex_rgb("#0F172A"))
    ctx.fill()
    ctx.rectangle(0, 1512, W, 14)
    ctx.set_source_rgb(*hex_rgb("#334155"))
    ctx.fill()

    # Render Dave (`RIG_OUTDOOR`) walking in and turning to viewer with a warm smile & wink
    ch_s07 = EVAL_S07(f)
    joints = RIG_OUTDOOR.render(ctx, ch_s07, draw_shadow=True)

    # Sliding Scientific Detector Lens ("EXAGGERATED DETECTOR VIEW — 1,000x AMPLIFIED")
    # Only inside this circular detector lens are the discrete photon wave-packets visible!
    hx, hy = ctx.device_to_user(*joints["head"])
    wx_r, wy_r = ctx.device_to_user(*joints["wrist_R"])
    wx_l, wy_l = ctx.device_to_user(*joints["wrist_L"])

    lens_cx = lerp(wx_r, hx + 10, ease_in_out_cubic(seg(f, 1355, 1435)))
    lens_cy = lerp(wy_r - 20, hy + 35, ease_in_out_cubic(seg(f, 1355, 1435)))
    lens_r = 215.0

    ctx.save()
    ctx.arc(lens_cx, lens_cy, lens_r, 0, 2 * math.pi)
    ctx.clip()

    # Detector night-vision tint inside lens
    ctx.arc(lens_cx, lens_cy, lens_r, 0, 2 * math.pi)
    ctx.set_source_rgba(0.02, 0.28, 0.36, 0.32)
    ctx.fill()

    # Soft cheek/hand biophoton glow inside detector lens
    g_face = cairo.RadialGradient(hx + 6, hy + 4, 8, hx + 6, hy + 4, 88)
    g_face.add_color_stop_rgba(0.0, 1.0, 0.92, 0.22, 0.58)
    g_face.add_color_stop_rgba(0.55, 0.20, 0.83, 0.60, 0.30)
    g_face.add_color_stop_rgba(1.0, 0.20, 0.83, 0.60, 0.0)
    ctx.arc(hx + 6, hy + 4, 88, 0, 2 * math.pi)
    ctx.set_source(g_face)
    ctx.fill()

    # Discrete photon wave-packets rising inside the detector lens
    for p_i, (ox, oy, ang_p, col_p) in enumerate([
        (hx + 28, hy + 10, -0.85, "#FACC15"),
        (hx - 24, hy - 12, -1.20, "#34D399"),
        (wx_r + 10, wy_r - 15, -1.05, "#38BDF8"),
        (wx_l - 8, wy_l - 15, -1.30, "#34D399"),
        (hx + 8, hy - 42, -0.95, "#FACC15"),
    ]):
        cyc = ((f - 1329 + p_i * 9) % 36) / 36.0
        px = ox + math.cos(ang_p) * (cyc * 110.0)
        py = oy + math.sin(ang_p) * (cyc * 110.0)
        draw_photon_wave_packet(
            ctx, px, py, ang_p, scale=1.18, color_hex=col_p, alpha=math.sin(cyc * math.pi), phase=f * 0.5 + p_i
        )
    ctx.restore()

    # Detector Reticle Frame & Label
    ctx.arc(lens_cx, lens_cy, lens_r, 0, 2 * math.pi)
    ctx.set_line_width(4.5)
    ctx.set_source_rgb(*hex_rgb("#34D399"))
    ctx.stroke()

    rounded_rect(ctx, lens_cx - 175, lens_cy + lens_r - 22, 350, 42, 10)
    ctx.set_source_rgb(*hex_rgb("#064E3B"))
    ctx.fill_preserve()
    ctx.set_line_width(2.0)
    ctx.set_source_rgb(*hex_rgb("#34D399"))
    ctx.stroke()
    ctx.select_font_face("DejaVu Sans", cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD)
    ctx.set_font_size(15.5)
    ctx.set_source_rgb(*hex_rgb("#A7F3D0"))
    ctx.move_to(lens_cx - 156, lens_cy + lens_r + 5)
    ctx.show_text("1,000× SINGLE-PHOTON DETECTOR VIEW")

    ctx.restore()

    draw_scientific_badge(
        ctx, 48, 64, 984, 86,
        "YOUR INVISIBLE METABOLIC LIGHT SHOW",
        "Continuous ultraweak visible photon emission (400–700 nm) — 1,000× below naked-eye vision",
        accent_hex="#34D399"
    )


def render_master_frame(ctx, f):
    """Master dispatcher across all 7 scenes (F0000..F1474) with smooth 8-frame cross-dissolves at cuts."""
    boundaries = [
        (86, render_s01_s02_living_room_and_darkness, render_s01_s02_living_room_and_darkness),
        (269, render_s01_s02_living_room_and_darkness, render_s03_eye_threshold_scale),
        (420, render_s03_eye_threshold_scale, render_s04_cryo_ccd_and_facial_map),
        (735, render_s04_cryo_ccd_and_facial_map, render_s05_cellular_metabolism_and_photons),
        (1075, render_s05_cellular_metabolism_and_photons, render_s06_diurnal_rhythm_experiment),
        (1329, render_s06_diurnal_rhythm_experiment, render_s07_final_revelation),
    ]

    # Check if we are in a 6-frame cross-dissolve window around a scene transition (excluding F0086 instant switch cut!)
    for b_frame, fn_prev, fn_next in boundaries:
        if b_frame != 86 and (b_frame - 4 <= f <= b_frame + 4):
            alpha_next = ease_in_out_cubic((f - (b_frame - 4)) / 8.0)
            fn_prev(ctx, f)
            ctx.push_group()
            fn_next(ctx, f)
            ctx.pop_group_to_source()
            ctx.paint_with_alpha(alpha_next)
            return

    if f < 269:
        render_s01_s02_living_room_and_darkness(ctx, f)
    elif f < 420:
        render_s03_eye_threshold_scale(ctx, f)
    elif f < 735:
        render_s04_cryo_ccd_and_facial_map(ctx, f)
    elif f < 1075:
        render_s05_cellular_metabolism_and_photons(ctx, f)
    elif f < 1329:
        render_s06_diurnal_rhythm_experiment(ctx, f)
    else:
        render_s07_final_revelation(ctx, f)


# ---------------------------------------------------------------------------
# 5. SOUND DESIGN MIXER (MASTER NARRATION + SUBTLE SYNCHRONIZED SFX)
# ---------------------------------------------------------------------------
def build_master_audio_with_sfx():
    nar_wav = os.path.join(INT_DIR, "narration_44k.wav")
    if not os.path.exists(nar_wav):
        subprocess.run(
            ["ffmpeg", "-y", "-i", NARRATION_MP3, "-ac", "1", "-ar", "44100", nar_wav],
            check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE
        )

    with wave.open(nar_wav, "rb") as wf:
        sr = wf.getframerate()
        n_samples = wf.getnframes()
        nar = np.frombuffer(wf.readframes(n_samples), dtype=np.int16).astype(np.float32) / 32768.0

    sfx = np.zeros_like(nar)

    def add_tone(t_sec, dur_sec, f0, f1=None, amp=0.08):
        i0 = int(t_sec * sr)
        length = int(dur_sec * sr)
        if i0 < 0 or i0 + length >= len(sfx):
            return
        t = np.linspace(0.0, dur_sec, length, endpoint=False)
        freq = f0 if f1 is None else np.linspace(f0, f1, length)
        phase = 2.0 * np.pi * np.cumsum(freq) / sr
        env = np.exp(-t / (dur_sec * 0.35)) * np.sin(np.pi * t / dur_sec)
        sfx[i0:i0 + length] += (amp * np.sin(phase) * env).astype(np.float32)

    # 1. Light switch mechanical click at 2.86s (F0086)
    add_tone(2.86, 0.045, 1400.0, 420.0, amp=0.14)
    # 2. Delicate single-photon crystal pings in pitch darkness (5.15s, 5.80s, 6.45s)
    for tp, fp in [(5.15, 1320.0), (5.80, 1560.0), (6.45, 1760.0)]:
        add_tone(tp, 0.22, fp, fp * 1.02, amp=0.045)
    # 3. Cryo-CCD camera aperture scan whir at 14.20s (F0426) & facial map chime at 20.25s (F0608)
    add_tone(14.20, 0.35, 380.0, 620.0, amp=0.05)
    add_tone(20.25, 0.40, 880.0, 1320.0, amp=0.055)
    # 4. Cellular zoom whoosh at 24.65s (F0740)
    add_tone(24.65, 0.55, 280.0, 140.0, amp=0.065)
    # 5. Quantum photon release pings at F0942 (31.40s), F0984 (32.80s), F1022 (34.07s)
    for tp, fp in [(31.40, 1180.0), (32.80, 1480.0), (34.07, 1760.0)]:
        add_tone(tp, 0.28, fp, fp * 1.08, amp=0.055)
    # 6. 4:00 PM peak chime at 41.80s (F1254) & closing wink twinkle at 48.20s (F1446)
    add_tone(41.80, 0.45, 987.7, 1480.0, amp=0.055)
    add_tone(48.20, 0.35, 1567.9, 2093.0, amp=0.05)

    mixed = np.clip(nar + sfx, -0.98, 0.98)
    out_wav = os.path.join(INT_DIR, "master_narration_plus_sfx.wav")
    with wave.open(out_wav, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        wf.writeframes((mixed * 32767.0).astype(np.int16).tobytes())
    return out_wav


# ---------------------------------------------------------------------------
# 6. FULL 1080x1920 MP4 RENDER, SCENE CONTACT SHEET & ASSET LIBRARY SHEET
# ---------------------------------------------------------------------------
def render_full_production():
    audio_wav = build_master_audio_with_sfx()
    mp4_out = os.path.join(OUT_DIR, "youre_glowing_right_now_1080x1920.mp4")

    # Representative frames to capture during the render for the 16-frame Visual QA Contact Sheet
    sample_specs = [
        (18,   "S01 (0.60s) | Warm Living Room"),
        (62,   "S01 (2.07s) | 'Literally' Double-Take"),
        (85,   "S01 (2.83s) | Light Switch Contact"),
        (110,  "S02 (3.67s) | Pitch-Black Room Cut"),
        (165,  "S02 (5.50s) | Single Visible Photons"),
        (245,  "S02 (8.17s) | Squinting In Darkness"),
        (305,  "S03 (10.17s) | Retina Threshold Gate"),
        (395,  "S03 (13.17s) | 1,000x Sensitivity Gap"),
        (465,  "S04 (15.50s) | -120°C Cryo-CCD Scan"),
        (565,  "S04 (18.83s) | Thermal IR vs Biophotons"),
        (665,  "S04 (22.17s) | Facial Photon Peak Map"),
        (855,  "S05 (28.50s) | Excited Molecules (E*)"),
        (1005, "S05 (33.50s) | Photon Packet Release"),
        (1185, "S06 (39.50s) | n=5 Study: Not Constant"),
        (1285, "S06 (42.83s) | 4:00 PM Diurnal Peak"),
        (1446, "S07 (48.20s) | Detector Lens & Wink"),
    ]
    sample_dict = {f_idx: lbl for f_idx, lbl in sample_specs}
    captured_samples = []

    cmd = [
        "ffmpeg", "-y",
        "-f", "rawvideo",
        "-vcodec", "rawvideo",
        "-pix_fmt", "bgr0",
        "-s", f"{W}x{H}",
        "-r", str(FPS),
        "-i", "-",
        "-i", audio_wav,
        "-c:v", "libx264",
        "-preset", "fast",
        "-crf", "17",
        "-pix_fmt", "yuv420p",
        "-c:a", "aac",
        "-b:a", "192k",
        "-shortest",
        mp4_out,
    ]

    surf = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H)
    ctx = cairo.Context(surf)

    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    for f in range(TOTAL_FRAMES):
        ctx.save()
        render_master_frame(ctx, f)
        ctx.restore()
        surf.flush()
        raw_bytes = surf.get_data()
        proc.stdin.write(raw_bytes)

        if f in sample_dict:
            buf = np.frombuffer(raw_bytes, dtype=np.uint8).reshape((H, W, 4))
            rgb = buf[:, :, [2, 1, 0]].copy()
            captured_samples.append((f, sample_dict[f], Image.fromarray(rgb)))

    proc.stdin.close()
    ret = proc.wait()
    if ret != 0:
        raise RuntimeError(f"FFmpeg exited with code {ret}")
    print("Rendered full 1080x1920 MP4:", mp4_out)

    # Build 16-Frame Scene Contact Sheet (`youre_glowing_scene_contact_sheet.png`: 4 cols x 4 rows)
    cols, rows = 4, 4
    tw, th = 315, 560
    cell_w, cell_h = tw + 28, th + 46
    header_h = 74
    sheet_w = cols * cell_w + 24
    sheet_h = rows * cell_h + header_h + 18

    sheet = Image.new("RGB", (sheet_w, sheet_h), (10, 14, 24))
    draw = ImageDraw.Draw(sheet)
    try:
        f_title = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 24)
        f_lbl = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 13)
    except Exception:
        f_title = f_lbl = ImageFont.load_default()

    draw.text(
        (24, 20),
        "YOU'RE GLOWING RIGHT NOW — 16-FRAME PRODUCTION CONTACT SHEET (1080×1920 @ 30 FPS, 49.16s)",
        fill=(250, 204, 21),
        font=f_title,
    )

    for idx, (f_idx, lbl, im_pil) in enumerate(captured_samples):
        r = idx // cols
        c = idx % cols
        x0 = 18 + c * cell_w
        y0 = header_h + r * cell_h
        thumb = im_pil.resize((tw, th), Image.Resampling.LANCZOS)
        sheet.paste(thumb, (x0, y0))
        draw.rectangle([x0 - 1, y0 - 1, x0 + tw + 1, y0 + th + 1], outline=(56, 189, 248), width=2)
        draw.text((x0 + 4, y0 + th + 8), lbl, fill=(226, 232, 240), font=f_lbl)

    sheet_path = os.path.join(OUT_DIR, "youre_glowing_scene_contact_sheet.png")
    sheet.save(sheet_path)
    print("Saved 16-frame scene contact sheet:", sheet_path)

    # Build Reusable Asset & Rig Library Showcase Sheet (`youre_glowing_asset_library_sheet.png`)
    build_asset_library_sheet()


def build_asset_library_sheet():
    W_a, H_a = 1600, 1020
    surf = cairo.ImageSurface(cairo.FORMAT_ARGB32, W_a, H_a)
    ctx = cairo.Context(surf)

    ctx.rectangle(0, 0, W_a, H_a)
    ctx.set_source_rgb(*hex_rgb("#0B0F19"))
    ctx.fill()

    cards = [
        (30, 80, 365, 890, "#34D399", "1. V5 Curved-Limb Character Rig"),
        (420, 80, 365, 890, "#38BDF8", "2. -120°C Cryo-CCD Camera Asset"),
        (810, 80, 365, 890, "#EC4899", "3. Mitochondrion & E* Fluorophore"),
        (1200, 80, 365, 890, "#FACC15", "4. Quantum Photon Wave-Packets"),
    ]

    for cx, cy, cw, ch_box, bcol, _ in cards:
        rounded_rect(ctx, cx, cy, cw, ch_box, 14)
        ctx.set_source_rgb(*hex_rgb("#111827"))
        ctx.fill_preserve()
        ctx.set_line_width(2.0)
        ctx.set_source_rgb(*hex_rgb(bcol))
        ctx.stroke()

    # Card 1: DaveGlowRigV5 in curious hand-inspection pose
    ctx.save()
    rounded_rect(ctx, 30, 80, 365, 890, 14)
    ctx.clip()
    rig_preview = DaveGlowRigV5(scale=0.92, ground_y=860.0, show_backpack=False, show_watch=True)
    pose_p = dict(EVAL_S01_S02(155))
    pose_p["pelvis_x"] = 212.0
    pose_p["pelvis_y"] = 620.0
    rig_preview.render(ctx, pose_p, draw_shadow=True)
    ctx.restore()

    # Card 2: Cryo-CCD Camera Asset
    ctx.save()
    rounded_rect(ctx, 420, 80, 365, 890, 14)
    ctx.clip()
    draw_cryo_ccd_camera(ctx, 585, 510, scale=0.95, aperture_open=1.0, scan_phase=1.2)
    ctx.restore()

    # Card 3: Mitochondrion & Excited Molecule
    ctx.save()
    rounded_rect(ctx, 810, 80, 365, 890, 14)
    ctx.clip()
    ctx.save()
    ctx.translate(992, 330)
    ctx.scale(0.68, 0.68)
    rounded_rect(ctx, -230, -145, 460, 290, 135)
    ctx.set_source_rgb(*hex_rgb("#0F766E")); ctx.fill_preserve()
    ctx.set_line_width(8.0); ctx.set_source_rgb(*hex_rgb("#14B8A6")); ctx.stroke()
    rounded_rect(ctx, -205, -120, 410, 240, 115)
    ctx.set_source_rgb(*hex_rgb("#115E59")); ctx.fill()
    ctx.set_line_width(14.0); ctx.set_source_rgb(*hex_rgb("#F59E0B"))
    for cr_x in (-130, -55, 20, 95):
        ctx.move_to(cr_x, -115); ctx.line_to(cr_x, -25); ctx.stroke()
        ctx.move_to(cr_x + 35, 115); ctx.line_to(cr_x + 35, 20); ctx.stroke()
    ctx.restore()

    # Excited fluorophore below mitochondrion
    ctx.save()
    ctx.translate(992, 695)
    ctx.arc(0, 0, 115, 0, 2 * math.pi)
    ctx.set_line_width(3.0); ctx.set_source_rgb(*hex_rgb("#FACC15")); ctx.stroke()
    ctx.new_path()
    for k in range(6):
        ak = k * math.pi / 3.0
        rx, ry = math.cos(ak) * 52.0, math.sin(ak) * 52.0
        if k == 0:
            ctx.move_to(rx, ry)
        else:
            ctx.line_to(rx, ry)
    ctx.close_path()
    ctx.set_source_rgb(*hex_rgb("#EC4899")); ctx.fill_preserve()
    ctx.set_line_width(5.0); ctx.set_source_rgb(*hex_rgb("#FACC15")); ctx.stroke()
    ctx.restore()
    ctx.restore()

    # Card 4: Quantum Photon Wave-Packets across Visible Spectrum (450 nm, 530 nm, 590 nm)
    ctx.save()
    rounded_rect(ctx, 1200, 80, 365, 890, 14)
    ctx.clip()
    for idx_w, (wy, wcol, wlbl) in enumerate([
        (290, "#38BDF8", "λ ≈ 470 nm (Blue-Cyan Biophoton)"),
        (510, "#34D399", "λ ≈ 530 nm (Green-Emerald Peak)"),
        (730, "#FACC15", "λ ≈ 590 nm (Amber-Gold Emission)"),
    ]):
        draw_photon_wave_packet(ctx, 1382, wy, 0.0, scale=2.2, color_hex=wcol, alpha=1.0, phase=idx_w * 1.1)
        ctx.select_font_face("DejaVu Sans", cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD)
        ctx.set_font_size(16)
        ctx.set_source_rgb(*hex_rgb(wcol))
        ctx.move_to(1235, wy + 78)
        ctx.show_text(wlbl)
    ctx.restore()

    buf = np.frombuffer(surf.get_data(), dtype=np.uint8).reshape((H_a, W_a, 4))
    rgb = buf[:, :, [2, 1, 0]].copy()
    im = Image.fromarray(rgb)
    draw = ImageDraw.Draw(im)
    try:
        f_h1 = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 24)
        f_sub = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 16)
    except Exception:
        f_h1 = f_sub = ImageFont.load_default()

    draw.text(
        (30, 22),
        "YOU'RE GLOWING RIGHT NOW — ORIGINAL REUSABLE VECTOR ASSET & V5 CURVE-RIG LIBRARY",
        fill=(250, 204, 21),
        font=f_h1,
    )
    for cx, cy, cw, ch_box, bcol, title in cards:
        rgb_c = tuple(int(v * 255) for v in hex_rgb(bcol))
        draw.text((cx + 18, cy + ch_box - 38), title, fill=rgb_c, font=f_sub)

    asset_path = os.path.join(OUT_DIR, "youre_glowing_asset_library_sheet.png")
    im.save(asset_path)
    print("Saved reusable asset library sheet:", asset_path)


if __name__ == "__main__":
    render_full_production()
