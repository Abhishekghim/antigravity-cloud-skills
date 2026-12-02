#!/usr/bin/env python3
"""
Mandatory 8-Director Back-and-Forth Gatechecker for Cartoon-3D + Prism-Toon Shorts.
Audits BOTH the rendered MP4 (30 FPS motion, static %, on-1s score, optical DOF,
saturation, near-black sanity, audio volumedetect) AND the world/story TypeScript source
(catching sub-30 FPS slow-mo sprite stepping & static-frame freezes that camera drift masks!).

Usage:
  python audit_8director_mp4.py <video.mp4> [--world path/to/world.ts] [--story path/to/story.ts] [--out-dir path/to/out]

Exits 0 ONLY when ALL automated 8-Director gates PASS; exits 2 if ANY gate fails so the
agent loops back, fixes the failing Director(s), and re-audits before delivering!
"""
import argparse
import json
import re
import subprocess
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont


def run_ffprobe(path: Path):
    cmd = [
        "ffprobe", "-v", "error",
        "-select_streams", "v:0",
        "-show_entries", "stream=width,height,avg_frame_rate,duration",
        "-show_entries", "format=duration,size",
        "-of", "json", str(path),
    ]
    data = json.loads(subprocess.check_output(cmd, text=True))
    s = data["streams"][0]
    f = data["format"]
    dur = float(s.get("duration") or f.get("duration") or 0.0)
    num, den = s.get("avg_frame_rate", "30/1").split("/")
    fps = float(num) / float(den) if float(den) else 30.0
    return {
        "width": int(s["width"]),
        "height": int(s["height"]),
        "fps": round(fps, 3),
        "duration": round(dur, 3),
        "size_mb": round(int(f.get("size", 0)) / (1024 * 1024), 2),
    }


def decode_30fps_rgb(path: Path, target_w=180, target_h=320):
    cmd = [
        "ffmpeg", "-v", "error", "-i", str(path),
        "-vf", f"fps=30,scale={target_w}:{target_h}:flags=bilinear",
        "-f", "rawvideo", "-pix_fmt", "rgb24", "-",
    ]
    raw = subprocess.check_output(cmd)
    fb = target_w * target_h * 3
    n = len(raw) // fb
    return np.frombuffer(raw[: n * fb], dtype=np.uint8).reshape((n, target_h, target_w, 3))


def extract_frames(path: Path, frame_indices, out_w=360, out_h=640):
    uniq = sorted(set(int(i) for i in frame_indices if i >= 0))
    if not uniq:
        return {}
    expr = "+".join(f"eq(n\\,{i})" for i in uniq)
    cmd = [
        "ffmpeg", "-v", "error", "-i", str(path),
        "-vf", f"fps=30,select='{expr}',scale={out_w}:{out_h}:flags=lanczos",
        "-fps_mode", "vfr", "-f", "rawvideo", "-pix_fmt", "rgb24", "-",
    ]
    raw = subprocess.check_output(cmd)
    fb = out_w * out_h * 3
    n = len(raw) // fb
    arr = np.frombuffer(raw[: n * fb], dtype=np.uint8).reshape((n, out_h, out_w, 3))
    return {uniq[i]: Image.fromarray(arr[i]) for i in range(min(n, len(uniq)))}


def laplacian_var(gray: np.ndarray) -> float:
    g = gray.astype(np.float32)
    lap = -4.0 * g[1:-1, 1:-1] + g[:-2, 1:-1] + g[2:, 1:-1] + g[1:-1, :-2] + g[1:-1, 2:]
    return float(np.var(lap))


def analyze_mp4(path: Path):
    probe = run_ffprobe(path)
    frames = decode_30fps_rgb(path, 180, 320)
    n = len(frames)
    diffs = np.abs(frames[1:].astype(np.float32) - frames[:-1].astype(np.float32)).mean(axis=(1, 2, 3))

    # Histogram cuts
    hists = []
    for f in frames:
        h = np.concatenate([
            np.histogram(f[:, :, c], bins=16, range=(0, 256))[0] for c in range(3)
        ]).astype(np.float32)
        h /= (h.sum() + 1e-6)
        hists.append(h)
    hists = np.stack(hists, axis=0)
    hdiffs = np.abs(hists[1:] - hists[:-1]).sum(axis=1)

    cuts = [0]
    for i in range(len(diffs)):
        if (hdiffs[i] > 0.42 and diffs[i] > 14.0) or (diffs[i] > 28.0 and hdiffs[i] > 0.25):
            if (i + 1) - cuts[-1] >= 10:
                cuts.append(i + 1)
    cuts.append(n)

    cut_set = set(cuts)
    intra = np.array([float(diffs[i]) for i in range(len(diffs)) if (i + 1) not in cut_set], dtype=np.float32)
    pct_static = float((intra < 0.35).mean() * 100.0) if len(intra) else 0.0
    intra_mean = float(intra.mean()) if len(intra) else 0.0
    intra_p90 = float(np.percentile(intra, 90)) if len(intra) else 0.0

    ratios = []
    for i in range(1, len(diffs)):
        if i not in cut_set and (i + 1) not in cut_set:
            d0, d1 = float(diffs[i - 1]), float(diffs[i])
            if max(d0, d1) > 1.0:
                ratios.append(min(d0, d1) / (max(d0, d1) + 1e-5))
    on1s = float(np.median(ratios)) if ratios else 0.0

    # Color, luma sanity & optical DOF (mid vs top sharpness)
    luma_frames = (0.2126 * frames[:, :, :, 0] + 0.7152 * frames[:, :, :, 1] + 0.0722 * frames[:, :, :, 2]).mean(axis=(1, 2))
    near_black = int((luma_frames < 8.0).sum())

    lumas, sats, dofs = [], [], []
    step_s = max(1, n // 24)
    for idx in range(step_s // 2, n, step_s):
        rgb = frames[idx].astype(np.float32) / 255.0
        cmax, cmin = rgb.max(axis=2), rgb.min(axis=2)
        sat = np.where(cmax > 1e-5, (cmax - cmin) / np.maximum(cmax, 1e-5), 0.0)
        gray = 0.2126 * rgb[:, :, 0] + 0.7152 * rgb[:, :, 1] + 0.0722 * rgb[:, :, 2]
        lumas.append(float(gray.mean()))
        sats.append(float(sat.mean()))
        H = gray.shape[0]
        s_top = laplacian_var(gray[: int(H * 0.28), :])
        s_mid = laplacian_var(gray[int(H * 0.35) : int(H * 0.72), :])
        dofs.append(s_mid / max(s_top, 1e-6))

    # Audio loudness
    vd = subprocess.run(["ffmpeg", "-i", str(path), "-af", "volumedetect", "-f", "null", "-"], capture_output=True, text=True)
    mean_db, max_db = None, None
    for line in vd.stderr.splitlines():
        if "mean_volume:" in line:
            mean_db = float(line.split("mean_volume:")[1].split("dB")[0].strip())
        if "max_volume:" in line:
            max_db = float(line.split("max_volume:")[1].split("dB")[0].strip())

    # Pick highest-action smooth window for +0f..+5f proof strip
    best_start = min(20, max(0, n - 7))
    best_score = -1.0
    for i in range(10, max(11, n - 8)):
        if any((i + k) in cut_set for k in range(7)):
            continue
        sc = float(diffs[i : i + 5].mean())
        if sc > best_score:
            best_score = sc
            best_start = i

    return {
        "probe": probe,
        "frames_30fps": n,
        "intra_diff_mean": round(intra_mean, 2),
        "intra_diff_p90": round(intra_p90, 2),
        "pct_static": round(pct_static, 2),
        "smooth_on1s_score": round(on1s, 3),
        "mean_luma": round(float(np.mean(lumas)), 3),
        "mean_sat": round(float(np.mean(sats)), 3),
        "dof_ratio_median": round(float(np.median(dofs)), 2),
        "near_black_frames": near_black,
        "audio_mean_db": mean_db,
        "audio_max_db": max_db,
        "best_strip_start": best_start,
    }


def audit_world_source(world_path: Path):
    """Static code scan of world.ts to catch Director 3/4/5 traps masked by camera drift!"""
    txt = world_path.read_text(encoding="utf-8", errors="ignore")
    findings = {"slow_step": [], "frozen_clamp": [], "constant_frame": [], "has_pbr": False, "has_bold_shadow": False}

    # Check for PBR MeshStandardMaterial usage
    findings["has_pbr"] = "MeshStandardMaterial" in txt
    # Check for bold cast shadow opacity (>= 0.48) or upgraded rick2026Kit defaults
    op_matches = re.findall(r"castMat\.opacity\s*=\s*.*?([0-9]+\.[0-9]+)", txt)
    if op_matches:
        findings["has_bold_shadow"] = any(float(v) >= 0.48 for v in op_matches)
    else:
        findings["has_bold_shadow"] = (
            ("createRickActorSlot" in txt)
            or ("LiveRickActorSlot" in txt)
            or ("LiveRickActorV2" in txt)
        )

    for lineno, line in enumerate(txt.splitlines(), 1):
        s = line.strip()
        if s.startswith("//"):
            continue
        # 1. Catch Math.min(35, ...) or Math.min(20, ...) inside put(...) calls (static tail freezes!)
        if re.search(r"put\s*\([^)]*Math\.min\s*\(\s*\d+", s) or re.search(r"const\s+\w+F\s*=.*Math\.min\s*\(\s*\d+", s):
            findings["frozen_clamp"].append(f"L{lineno}: {s[:110]}")
        # 2. Catch literal numeric static frame poses: put("name", 2, ...) or put("name", 18, ...)
        if re.search(r'put\s*\(\s*"[^"]+"\s*,\s*\d+\s*,', s):
            findings["constant_frame"].append(f"L{lineno}: {s[:110]}")
        # 3. Catch slow-mo sprite stepping multipliers (< 0.85) on localF/frame
        for m in re.finditer(r"(?:localF|rf|sf|frame\s*-\s*\d+)\s*\*\s*(0?\.\d+)", s):
            mult = float(m.group(1))
            if mult < 0.85:
                findings["slow_step"].append(f"L{lineno} (mult={mult}): {s[:110]}")
    return findings


def audit_story_source(story_path: Path, total_dur_s: float):
    txt = story_path.read_text(encoding="utf-8", errors="ignore")
    shots = re.findall(r"start\s*:\s*(\d+)\s*,\s*end\s*:\s*(\d+)", txt)
    if not shots:
        return {"authored_shots": 0, "authored_median_s": None}
    durs = [(int(e) - int(s)) / 30.0 for s, e in shots]
    return {
        "authored_shots": len(durs),
        "authored_median_s": round(float(np.median(durs)), 2),
        "authored_max_s": round(float(np.max(durs)), 2),
    }


def save_visual_sheets(mp4: Path, out_dir: Path, metrics: dict):
    out_dir.mkdir(parents=True, exist_ok=True)
    n = metrics["frames_30fps"]
    try:
        ft = ImageFont.truetype(r"C:\Windows\Fonts\segoeuib.ttf", 20)
        fl = ImageFont.truetype(r"C:\Windows\Fonts\segoeuib.ttf", 16)
    except Exception:
        ft = fl = ImageFont.load_default()

    # 1. Consecutive +0f..+5f 30 FPS proof strip (2 rows: opening action + peak action)
    r1_start = min(18, max(0, n - 7))
    r2_start = metrics["best_strip_start"]
    if abs(r2_start - r1_start) < 12 and n > 60:
        r2_start = n // 2
    row1 = [r1_start + k for k in range(6)]
    row2 = [r2_start + k for k in range(6)]
    imgs = extract_frames(mp4, row1 + row2, out_w=270, out_h=480)

    tw, th, pad, hdr = 270, 480, 10, 30
    strip = Image.new("RGB", (6 * tw + 7 * pad, 2 * (th + hdr) + 3 * pad + 34), (18, 20, 28))
    dr = ImageDraw.Draw(strip)
    dr.text((pad, 8), f"8-DIRECTOR 30 FPS (+0f..+5f) PROOF STRIP — {mp4.name}", fill=(255, 232, 140), font=ft)
    for r_idx, (row, title) in enumerate([(row1, f"Opening Motion (f={r1_start}..{r1_start+5})"), (row2, f"Peak Action (f={r2_start}..{r2_start+5})")]):
        y0 = 40 + pad + r_idx * (th + hdr + pad)
        dr.text((pad, y0), title, fill=(230, 240, 255), font=fl)
        for c_idx, fi in enumerate(row):
            x0 = pad + c_idx * (tw + pad)
            if fi in imgs:
                strip.paste(imgs[fi], (x0, y0 + hdr - 4))
            dr.text((x0 + 6, y0 + hdr + 2), f"f={fi} (+{c_idx}f)", fill=(255, 255, 255), font=fl)
    strip_path = out_dir / "audit_30fps_strip.jpg"
    strip.save(strip_path, quality=92)

    # 2. 8-frame full-duration live overview
    sample_f = [int(round((i + 0.5) * n / 8.0)) for i in range(8)]
    s_imgs = extract_frames(mp4, sample_f, out_w=360, out_h=640)
    cw, ch = 360, 640
    ov = Image.new("RGB", (4 * cw + 5 * pad, 2 * (ch + hdr) + 3 * pad), (18, 20, 28))
    dro = ImageDraw.Draw(ov)
    for idx, fi in enumerate(sample_f):
        r, c = divmod(idx, 4)
        x = pad + c * (cw + pad)
        y = pad + r * (ch + hdr + pad)
        dro.text((x + 6, y + 4), f"t={fi/30.0:.1f}s (f={fi})", fill=(250, 240, 180), font=fl)
        if fi in s_imgs:
            ov.paste(s_imgs[fi], (x, y + hdr))
    ov_path = out_dir / "audit_8frames_live.jpg"
    ov.save(ov_path, quality=92)
    return strip_path, ov_path


def main():
    ap = argparse.ArgumentParser(description="8-Director Back-and-Forth Gatechecker for Cartoon-3D Shorts")
    ap.add_argument("mp4", type=Path, help="Path to rendered final or preview MP4")
    ap.add_argument("--world", type=Path, default=None, help="Path to world*.ts for static 30fps freeze/PBR audit")
    ap.add_argument("--story", type=Path, default=None, help="Path to story*.ts for authored shot pacing check")
    ap.add_argument("--out-dir", type=Path, default=None, help="Output folder for live 30fps strip + 8-frame sheet")
    ap.add_argument("--min-motion", type=float, default=5.5, help="Minimum intra_diff_mean ΔRGB/f (default 5.5)")
    args = ap.parse_args()

    if not args.mp4.exists():
        print(f"ERROR: MP4 not found: {args.mp4}", file=sys.stderr)
        sys.exit(1)

    m = analyze_mp4(args.mp4)
    w_audit = audit_world_source(args.world) if args.world and args.world.exists() else None
    s_audit = audit_story_source(args.story, m["probe"]["duration"]) if args.story and args.story.exists() else None

    gates = []
    def check(director, passed, detail):
        gates.append((director, passed, detail))

    check("D2 Color & Saturation", 0.28 <= m["mean_sat"] <= 0.56 and m["near_black_frames"] == 0,
          f"mean_sat={m['mean_sat']} (target 0.28..0.56), near_black={m['near_black_frames']}")
    if w_audit:
        check("D3 PBR Materiality", w_audit["has_pbr"], f"MeshStandardMaterial={'YES' if w_audit['has_pbr'] else 'NO (flat Lambert!)'}")
        check("D4 Bold Cast Shadows", w_audit["has_bold_shadow"], f"bold_shadow={'YES' if w_audit['has_bold_shadow'] else 'NO'}")
        d5_code_ok = (len(w_audit["frozen_clamp"]) == 0 and len(w_audit["constant_frame"]) == 0 and len(w_audit["slow_step"]) == 0)
        check("D5 Code 30FPS Zero-Freeze", d5_code_ok,
              f"frozen_clamps={len(w_audit['frozen_clamp'])}, static_consts={len(w_audit['constant_frame'])}, slow_steps(<0.85)={len(w_audit['slow_step'])}")
    check("D5/D6 True On-1s Smoothness", m["smooth_on1s_score"] >= 0.91,
          f"on1s={m['smooth_on1s_score']} (target >= 0.91)")
    check("D6 Kinetic Camera Energy", m["intra_diff_mean"] >= args.min_motion and m["pct_static"] <= 1.5,
          f"ΔRGB/f={m['intra_diff_mean']} (p90={m['intra_diff_p90']}, target >= {args.min_motion}), pct_static={m['pct_static']}% (target <= 1.5%)")
    check("D6 Optical Thin-Lens DOF", m["dof_ratio_median"] >= 2.4,
          f"mid/top sharpness={m['dof_ratio_median']}x (target >= 2.4x)")
    if s_audit and s_audit["authored_median_s"] is not None:
        check("D8 Authored Shot Pacing", s_audit["authored_median_s"] <= 3.6,
              f"{s_audit['authored_shots']} shots, median={s_audit['authored_median_s']}s (target <= 3.6s)")
    audio_ok = (m["audio_mean_db"] is not None and -20.0 <= m["audio_mean_db"] <= -12.0 and (m["audio_max_db"] or 0) <= 0.0)
    check("D8 Audio Loudness & Peak", audio_ok,
          f"mean={m['audio_mean_db']} dB, max={m['audio_max_db']} dB")

    print("\n================ 8-DIRECTOR BACK-AND-FORTH SCORECARD ================")
    print(f"Video: {args.mp4} ({m['probe']['width']}x{m['probe']['height']} @ {m['probe']['fps']}fps, {m['probe']['duration']}s, {m['probe']['size_mb']} MB)")
    all_pass = True
    for name, ok, detail in gates:
        tag = "PASS" if ok else "FAIL"
        if not ok:
            all_pass = False
        print(f"  [{tag}] {name:28s} | {detail}")
    if w_audit and not all_pass:
        for k in ("frozen_clamp", "constant_frame", "slow_step"):
            if w_audit[k]:
                print(f"\n  Offending {k} lines (showing up to 5):")
                for line in w_audit[k][:5]:
                    print(f"    - {line}")

    if args.out_dir:
        sp, ov = save_visual_sheets(args.mp4, args.out_dir, m)
        print(f"\nSaved visual proofs (MUST inspect via read_file):")
        print(f"  - 30 FPS strip: {sp}")
        print(f"  - 8-frame live: {ov}")

    print(f"\nOVERALL AUTOMATED GATE: {'PASS (proceed to visual read_file audit!)' if all_pass else 'FAIL — FIX FAILING DIRECTORS & RE-AUDIT!'}")
    sys.exit(0 if all_pass else 2)


if __name__ == "__main__":
    main()
