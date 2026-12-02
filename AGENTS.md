# Global Animated Video & Worldbuilding Production Rules (User-Approved Permanent Standards)

Whenever the user asks to create an animated YouTube Short / story video (especially combining **Cartoon-3D (`Three.js + Remotion`)** with **Prism-Toon (`KurzChar v6.2`)**), enforce EVERY rule below automatically on the very first pass — **never repeat the early draft mistakes documented here.**

## 1. Mandatory Staged Quality Gates (For Multi-Scene Stories)
Unless the user explicitly asks to skip approval gates, always work in stages and pause cleanly for approval at each gate:
1. **Gate 1 — Cast Design Sheets:** Design all bespoke characters (`Front`, `3/4 Turn`, `Signature Action/Prop`), self-audit 1:1 close-ups via `read_file`, fix every flaw, then present approval sheets.
2. **Gate 2 — Environment Snapshots:** Build all 3D sets + game-style painted matte backdrops, visually audit full-res renders across multiple polish passes until zero scale/lighting/seam/Z-fighting defects remain, then present environment sheets.
3. **Gate 3 — Short Preview (10–20s):** Render a silky-smooth 30 FPS preview with real walking IK, bold cast shadows, dynamic cameras, and narration-on-top SFX mix, pass the **8-Director Back-and-Forth Audit Gate** (Section 5), inspect storyboard & `+0f..+5f` motion strips via `read_file`, then pause for feedback.
4. **Gate 4 — Full Video:** Apply all feedback, render a multi-act audit contact sheet covering every environment & character, fix any micro-defects, render the full MP4 to `./output/`, and verify **8/8 Directors PASS** before delivery.

## 2. Worldbuilding & 3D Environment Rules (Learned from Early Rejections)
- **Game-Dev Matte + Real-Scale 3D Hybrid (`worldbuildingKit.ts`):**
  - *Never repeat:* Blank voids, low-effort blocky cube cities, or out-of-scale miniature landmarks dropped into foreground streets.
  - *Always do:* Generate stylized cel-shaded painted matte backdrops via `image-generator` (`createMatteBackdrop(..., fog: false)`) for distant cityscapes, skies, mountains, and bays. Pair them with real-world proportioned 3D foreground/midground sets (`chair seat 0.48m`, `bistro table 0.78m`, `humans 1.84m`, `streetlamps 3.6m`, true architectural aspect ratios like `2.42:1` curved-lattice landmarks).
- **Textures, Lighting & Depth:**
  - *Never repeat:* Hardcoded cream tiles inside dark night/prison/basement floors, harsh outdoor checkerboards, razor-sharp polygonal light cones, coplanar Z-fighting windows/posters, or flat color planes blocking open doorways.
  - *Always do:* Use `makeFlagstoneTex(base, grout)` (auto-derives stone shades from `base` via HSL), `makeOrganicGroundTex()` outdoors, `makeSoftBeamTex()` / `makeSoftRayPlaneTex()` for soft feathered volumetric light shafts, offset posters/windows `>= 0.06m` proud of frames, and build recessed 3D window embrasures & real interiors behind open doors.

## 3. Character Rigging, Anatomy & 30 FPS Motion Rules (Learned from Early Rejections)
- **Anatomy & Outfits (`kurzlab.py`, `kurzrig.py`, `toon2d/sprite_sheet_rig.py`):**
  - *Never repeat:* Curved rubber-hose macaroni arms, far shoulders pasted onto the collarbone/chest, long necks overlapping ties/bowties, or flat unclipped rectangular boxes pasted onto chests as vests.
  - *Always do:* Use `path_jointed_limb()` (straight tapered segments + tight elbow fillet), behind-body frontal upper arms & far 3/4 shoulders, shortened collar-seated necks, and `clip_torso()` + `tailored_hem()` so all waistcoats, notched lapels, ties, and coats hug `torso_pts` cleanly.
- **True Stride-Locked 30 FPS Walking & Acting (Zero Sliding, Zero Lag):**
  - *Never repeat:* Passing ignored `legL`/`knL` keys (causes straight-leg sliding!) or stepping 10–16 frames across 3–4 seconds (`3–4 FPS` choppy character animation against a 30 FPS camera).
  - *Always do:* Drive ALL walking/running via `walk_ik()` (`footL`, `footR`, `liftL`, `liftR`, `kneeBend`, `jump`, `lean`) and visually audit a 6-frame walk stride strip via `read_file`. Pack **24–36 unique smooth frames per action** into GPU-light `6×6` UV sprite sheets (`320×400` cells -> `1920×2400`, `generateMipmaps = false`) via `export_sheets_parallel()`.
- **Real Pose-Matched Ground Cast Shadows:**
  - *Never repeat:* Shadowless floating characters or faint invisible smudges (`opacity <= 0.36`).
  - *Always do:* Stage 2D characters in 3D via `createRickActorSlot()` / `createGroundedSpriteActor()` (`SOLE_Y_DES=975/1000` grounded at `y=0`), giving every character BOTH a crisp shoe-sole contact shadow (`opacity: 0.85–0.88`) AND a **live 30 FPS bold ground-projected directional silhouette cast shadow** sharing the character's animated UV sprite sheet (`opacity: 0.56–0.60`, stretched sun-aligned `scale.y = 0.78–0.80`).

## 4. Framing, Subtitles, Audio & Windows Render Reliability
- **9:16 Safe Framing:** Keep raised hands, hats, and held props comfortably inside frame edges; verify top HUD banners never overlap focal headers/landmarks; lift characters slightly behind tall desks so ties/props clear tabletops cleanly.
- **Clean Kinetic Subtitles:** Clean Whisper output with `clean_whisper_words()` (merges `$50,000`, `$5,000`, `7,000`, `multi-million`), and cap subtitle lines to **max 3 words per line** so words never crowd or touch.
- **Narration Always Loud on Top (`normalize=0`):** Always mix SFX beneath voice via `ffmpeg` `amix=inputs=2:duration=first:normalize=0` with `[0:a]loudnorm=I=-14:TP=-1.5:LRA=9,volume=1.10[v0]` and `[1:a]volume=0.48..0.52[v1]`. Never let SFX or music duck/drown the user's narration.
- **Fast Crash-Proof Remotion Renders on Windows:** Merge static multi-strut 3D landmarks via `mergeRickGeos()` / `mergeMaterialGeometries()`, use `shadows` + `<EffectComposer multisampling={4}>` (NEVER `multisampling={0}` with `LensBlur`!) + `antialias: false` + `delayRender()` + `THREE.LoadingManager`, render Remotion `--muted --gl=angle --concurrency=2` (or `3`), and mux mastered audio with `ffmpeg -c:v copy -c:a aac -b:a 192k -shortest` (avoids Remotion's Windows `preprocessAudioTrackUnlimited` temp crash). Always write `--sequence` outputs to a relative folder inside the project (never a path containing `.gemini`).
- **Relentless Visual Self-Audit:** Never deliver uninspected renders. Visually inspect every cast sheet, environment sheet, walk-IK strip, `+0f..+5f` 30 FPS motion strip, and multi-act still sheet via `read_file` and iterate until genuinely studio-grade.

## 5. Mandatory 8-Director Back-and-Forth Audit Gate (Never Skip Before Delivery)
Before delivering ANY animated preview or full Short to the user, you MUST audit BOTH the source code (`world*.ts`, `story*.ts`) AND the rendered MP4 back-and-forth against the canonical 8-Director Benchmark Analysis at `.agents/skills/cartoon-3d-short/references/RICK_8DIRECTOR_ANALYSIS.md` using `.agents/skills/cartoon-3d-short/scripts/audit_8director_mp4.py` — **looping back to fix and re-verify until ALL 8 Directors pass:**
1. **Director 1 (Worldbuilding & Terrain):** Non-flat sculpted terrain/craters, beveled furniture/clutter, real framed windows/interiors (zero bare sticker walls or flat empty floors).
2. **Director 2 (Lighting & Color Science):** Grounded natural saturation (`mean_sat ≈ 0.36–0.52`), controlled ambient fill (no washed-out haze), and practical/power colored point lights.
3. **Director 3 (Materiality & Zero World Ink):** Zero thick black `InkPass` borders on 3D geometry; use PBR `MeshStandardMaterial` (`roughness`/`metalness`) on hero 3D surfaces so plastic, stone, metal, and wood catch real light.
4. **Director 4 (2D-in-3D Integration, Occlusion & Shadows):** Mandatory foreground 3D occlusion rising in front of characters' legs/boots, bold directional silhouette cast shadows (`opacity ≥ 0.50–0.60`, stretched sun-aligned), and physical seating/prop contact where story fits.
5. **Director 5 (True 30 FPS Character Acting — ZERO Freezes, ZERO Masked Drift):** Audit `world*.ts` directly — EVERY sprite call MUST advance via `loopF()` or `beatF()` at `speed ≥ 0.90` (`27–33 FPS`). **NEVER** clamp to frozen tail frames (`Math.min(35, ...)`) or hardcode constant static frames (`put(..., 2, ...)`), and **NEVER** let gentle camera drift mask sub-30 FPS sprite stepping. Visually verify a live `+0f..+5f` consecutive 30 FPS MP4 strip via `read_file`.
6. **Director 6 (Kinetic Camera & Foreground DOF):** Target **`intra_diff_mean (ΔRGB/f) ≥ 5.5`**, **`pct_static ≤ 1.5%`**, **`smooth_on1s_score ≥ 0.91`**, and optical DOF (`mid/top ≥ 2.6×`) with blurred close-to-lens foreground 3D bokeh in ~40% of shots (sweeping lateral dollys, dynamic orbits, crane tilts — never repetitive slow eye-level creeps).
7. **Director 7 (3D Prop Interaction & Living Impact FX):** Build real 3D physical FX on story impacts (volumetric shockwaves/smoke, jagged 3D lightning bolts, parabolic shattering debris, floating ambient particles).
8. **Director 8 (Beat-Locked Pacing, Typography & Audio):** Authored shot median **`2.0–3.5s`** (unless intentional continuous multi-zone camera flight), unboxed clean 1–3 word captions (`SubtitlesRick.tsx`), and `-14 LUFS` narration strictly on top (`normalize=0`, `0` clipping, `0` near-black frames).

- **Hard Stop Rule:** If ANY of the 8 Directors scores FAIL on either code audit, quantitative metrics, or live-MP4 visual strip inspection, DO NOT deliver the video as finished. Fix the failing Director(s) and re-audit back-and-forth until **8/8 PASS**.
