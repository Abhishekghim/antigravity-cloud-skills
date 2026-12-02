#!/usr/bin/env python3
"""
Reusable 30 FPS Prism-Toon Sprite-Sheet, True Walk-IK & Rick-2026 Acting Helper (`toon2d/sprite_sheet_rig.py`)

Enforces the user-approved standards from Farmer Maybe (Rick-2026), Victor Lustig & Dr. Doom productions:
  1. `rick_walk_ik()` & `walk_ik()` use REAL KurzLab v6 analytical 2-bone IK params (`footL`, `footR`,
     `liftL`, `liftR`, `kneeBend`, `jump`, `lean`) — NEVER ignored `legL`/`knL` sliding sticks!
     - `rick_walk_ik()` delivers Rick-2026 bouncy planted walks (11-12f/step, 5.5-7% bob lowest at
       foot contact & highest at passing, 1deg->7deg forward lean swing, crisp high-knee bend=13).
  2. Rick-2026 30 FPS Acting Primitives:
     - `blink_4f()` — 4-frame shaped blink (half / shut / shut / half) covering expression swaps.
     - `ease_back_out()` & `smoothstep()` — snappy 5-7f elastic gesture pop curves.
     - `talk_mouth_on1s()` — active syllable-driven on-1s talking mouth modulation (`mOpen`).
     - `crouch_jump_offset()` — 2-3f anticipation crouch before joyful cheering jump arcs.
  3. `clip_torso()` & `tailored_hem()` keep waistcoats, robes, shawls, armor, lapels, coats, and ties
     cleanly contoured inside `torso_pts` — ZERO flat cardboard rectangles on chests!
     TIP: For leg casts, boots, or held props, always query exact joint points via
     `hip, knee, ankle = ch.leg_pts(sk, p, side)` and `ch.arm_pts(sk, p, side)` (NOT `sk["kR"]`!).
  4. `pack_sprite_sheet()` & `export_sheets_parallel()` pack 24-36 silky-smooth 30 FPS frames into
     compact 6x6 GPU-friendly sprite sheets (`320x400` or `340x425` cells) for 0.0001ms UV swaps in Three.js!
  5. `clean_whisper_words()` merges hyphen/comma splits (`$50,000`, `$5,000`, `7,000`, `multi-million`)
     so subtitles never break awkwardly across tokens.
"""
import concurrent.futures
import json
import math
import os
from PIL import Image

from .kurzlab import hx, smooth_closed


def smoothstep(a, b, x):
    """Smooth cubic Hermite interpolation clamped to [0, 1]."""
    t = max(0.0, min(1.0, (x - a) / max(b - a, 1e-6)))
    return t * t * (3.0 - 2.0 * t)


def ease_back_out(t):
    """Crisp elastic overshoot curve for Rick-style 5-7 frame acting gestures and head snaps."""
    t = max(0.0, min(1.0, t))
    c1 = 1.70158
    c3 = c1 + 1.0
    return 1.0 + c3 * ((t - 1.0) ** 3) + c1 * ((t - 1.0) ** 2)


def blink_4f(frame_idx, centers):
    """
    Rick-style 4-frame shaped blink: half -> shut -> shut -> half.
    Pass `centers` as a sequence of frame indices (e.g. `(6, 24)` inside a 36-frame sheet)
    to place natural blinks across long shots and specifically cover expression transitions.
    """
    for c in centers:
        if frame_idx in (c, c + 1):
            return 0.04
        if frame_idx in (c - 1, c + 2):
            return 0.46
    return 1.0


def talk_mouth_on1s(frame_idx, active_ranges, seed=1, min_open=0.14, max_open=0.78):
    """
    Lively syllable-paced `mOpen` modulation on 1s during active speaking frame ranges
    `[(start_f, end_f), ...]`. Returns 0.0 outside active speaking ranges.
    """
    for a, b in active_ranges:
        if a <= frame_idx <= b:
            u = (frame_idx - a) + seed * 3.7
            wave = 0.5 + 0.5 * math.sin(u * 1.15) * math.cos(u * 0.47)
            return min_open + (max_open - min_open) * wave
    return 0.0


def crouch_jump_offset(local_f, crouch_frames=3, peak_jump=42.0, airtime=12):
    """
    Returns `(crouch_px, jump_px)` for Rick-style celebratory hops:
    2-3 frames of snappy anticipation crouch followed by a parabolic airborne pop.
    """
    if local_f < 0:
        return 0.0, 0.0
    if local_f < crouch_frames:
        u = math.sin(((local_f + 1) / (crouch_frames + 1)) * math.pi)
        return 18.0 * u, 0.0
    air_f = local_f - crouch_frames
    if air_f < airtime:
        u = air_f / max(1.0, float(airtime - 1))
        return 0.0, math.sin(u * math.pi) * peak_jump
    return 0.0, 0.0


def rick_walk_ik(
    ph,
    stride_amp=34.0,
    lift_amp=26.0,
    facing_sign=1.0,
    bob_amp=16.5,
    lean_base=1.5,
    lean_amp=5.5,
    knee_bend=13.0,
):
    """
    True Rick-2026 bouncy planted walk / march cycle parameters for KurzChar v6.2:
      - Designed for 11-12 frames/step (~1.55-1.75 sprite frames per video frame on a 36f 2-stride loop)
      - Vertical bob (5.5-7% height): LOWEST at foot contact (|sin(ph)|=1), HIGHEST at passing (|cos(ph)|=1)
      - Forward lean swings dynamically from `lean_base` (passing) to `lean_base + lean_amp` (contact)
      - High crisp knee bend (`knee_bend=13.0`, `lift_amp=26.0`) for unmistakable lively leg drive!
    """
    st = math.sin(ph)
    passing = abs(math.cos(ph))
    contact = 1.0 - passing
    return dict(
        lean=(lean_base + lean_amp * contact) * facing_sign,
        jump=passing * bob_amp,
        footL=-16.0 + st * stride_amp * facing_sign,
        footR=16.0 - st * stride_amp * facing_sign,
        liftL=max(0.0, st * facing_sign) * lift_amp,
        liftR=max(0.0, -st * facing_sign) * lift_amp,
        kneeBend=knee_bend,
    )


def walk_ik(ph, stride_amp=34.0, lift_amp=22.0, facing_sign=1.0, lean_deg=5.0, jump_amp=7.0):
    """
    Classic stride-locked 2-bone forward-knee walk cycle parameters for KurzChar v6.2.
    For bouncy Rick-2026 energy (11-12f/step, dynamic lean swing), prefer `rick_walk_ik()`.
    """
    st = math.sin(ph)
    return dict(
        lean=lean_deg * facing_sign,
        jump=abs(math.cos(ph)) * jump_amp,
        footL=-16.0 + st * stride_amp * facing_sign,
        footR=16.0 - st * stride_amp * facing_sign,
        liftL=max(0.0, st * facing_sign) * lift_amp,
        liftR=max(0.0, -st * facing_sign) * lift_amp,
        kneeBend=8.0,
    )


def clip_torso(ctx, ch, sk, p):
    """Clip Cairo drawing cleanly inside the character's tapered torso silhouette (zero boxy overlays!)."""
    smooth_closed(ctx, [tuple(q) for q in ch.torso_pts(sk, p)], 0.16)
    ctx.clip()


def tailored_hem(ctx, sk, p, col_hex, drop=26.0, split=True, flare=5.0):
    """Contoured A-line suit-jacket / robe / armor / overcoat hem hugging the hips naturally."""
    pel = sk["pel"]
    hw = sk["hw"]
    cx = pel[0] + p.get("body_turn", 0.0) * 10.0
    y0 = pel[1] - 8.0
    y1 = pel[1] + drop
    w0 = hw * 0.50
    w1 = hw * 0.50 + flare
    pts = [
        (cx - w0, y0), (cx + w0, y0),
        (cx + w1, y1 - 6), (cx + w1 * 0.55, y1),
        (cx + 4, y1) if split else (cx, y1 + 2),
        (cx, y1 - 8) if split else (cx, y1 + 2),
        (cx - 4, y1) if split else (cx, y1 + 2),
        (cx - w1 * 0.55, y1), (cx - w1, y1 - 6),
    ]
    smooth_closed(ctx, pts, 0.10)
    ctx.set_source_rgb(*hx(col_hex))
    ctx.fill()


def pack_sprite_sheet(frames_pil, out_path, cols=6, rows=6, cell_w=320, cell_h=400):
    """Pack up to cols*rows (default 36) PIL RGBA frames into a single crisp GPU-friendly sprite sheet."""
    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    sheet = Image.new("RGBA", (cell_w * cols, cell_h * rows), (0, 0, 0, 0))
    for idx, im in enumerate(frames_pil[: cols * rows]):
        if im.size != (cell_w, cell_h):
            im = im.resize((cell_w, cell_h), Image.Resampling.LANCZOS)
        r, c = divmod(idx, cols)
        sheet.paste(im, (c * cell_w, r * cell_h))
    sheet.save(out_path, optimize=True)
    return out_path


def clean_whisper_words(words):
    """Merge comma/decimal/hyphen token splits (`$50` + `,000` -> `$50,000`, `multi` + `-million` -> `multi-million`)."""
    out = []
    for raw in words:
        w = dict(raw)
        tok = w["w"]
        if out and (tok.startswith(",") or tok.startswith(".") or tok.startswith("-")):
            out[-1]["w"] += tok
            out[-1]["e"] = w["e"]
        else:
            out.append(w)
    return out


def export_sheets_parallel(job_fn, names, max_workers=None):
    """Render all character sprite sheets in parallel across CPU cores."""
    workers = max_workers or min(8, os.cpu_count() or 4)
    results = []
    with concurrent.futures.ProcessPoolExecutor(max_workers=workers) as ex:
        for res in ex.map(job_fn, names):
            results.append(res)
    return results
