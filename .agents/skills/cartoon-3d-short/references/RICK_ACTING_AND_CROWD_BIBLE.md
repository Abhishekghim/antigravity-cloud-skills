# `@RicksClips3000` Character Design, 30 FPS Acting, NPC & Visual Representation Bible (v2)
*(Forensically measured across 10 recent Shorts V01–V10 at 30 FPS — implemented in `rickAuthenticRig.ts`, `rickActingEngine.ts`, `rickCrowdEngine.ts`, `diegeticVisualKit.ts`)*

## 1. Character Design & Anatomy Law (`rickAuthenticRig.ts`)
- **Pure White Marshmallow Head (`#fcfcfd`):** `W / H = 1.12–1.18` (`b = 0.87a`), smooth rounded dome (`nTop = 2.10`, NEVER pointed!), plush cheeks (`nBot = 2.22`), ZERO neck, ZERO nose, ZERO ears!
- **Chunky `~3.0`-Head Proportions:** `Head : Torso : Legs ≈ 1.0 : 1.0 : 0.96` (`legsRatio = 0.88–1.05` — NEVER `1.38` spindly stilts!).
- **5 Built-In Archetypes:** `standard`, `slim` (scientists/clerks), `stout` (bosses/barons), `giant` (`1.44×` torso width, hulking inmates/generals), `kid` (`0.60×` height).
- **Sturdy Pill-Rectangle Torso:** `nTop = 2.8, nBot = 3.2, egg = 0.05`.
- **2-Tier Bold Pro Ink (`#1a171f`):** Outer contour **`7.0u`** nearly uniform (`k = 0.14`, NEVER `0.45`!); inner seams/badges **`3.0u`**.
- **Unified Stick Limbs & Clean Ends:** 100% `#1a171f` ink (far limb `#2a2631`), **clean round-capped stroke ends — ZERO black lollipop balls!**, compact `1.55× legW` ink foot hooks.
- **Scene-Harmonized Shading + Brim Shadow:** `14–24%` ambient shadow crescent tinted by `sceneAmbient` + curved `rgba(22,18,34,0.18)` forehead cast shadow under hats & bangs.
- **4-Mode Eye Grammar:**
  1. `dot` — solid black vertical oval (`4.6×6.4u`, default open/alert/talking).
  2. `lid_flat` / `lid_smug` / `lid_skeptic` — solid black flat/tilted D-domes + overhanging lid bar (deadpan/stern/smug).
  3. `happy_arc` (`^ ^`) / `squeeze` (`> <`) / `blink_dash`.
  4. `shock_ring` — large hollow white circle (`r = 11.5u`) + tiny pinpoint pupil (`r = 2.4u`, subtly asymmetric `1.14× / 0.92×`), **STRICTLY reserved for peak panic/shock/mania!**
- **Signature Mouths:** `deadpan_pill`, `smirk`, `smile`, `d_grin`, `d_laugh`, `clench_grid` (rage/panic grid teeth!), `scheme_grin` (toothed crescent!), `scream_tall`, `tiny_o`, `frown`, `wavy`.
- **Unified 3/4 Turn View (`turn ∈ [-1, +1]`):** BOTH eyes stay visible (far eye foreshortened `0.85×`) + true `back_3q` over-the-shoulder view. ZERO 1-eye fish profiles or triangle noses!
- **Cast Hue Separation:** Never put two brown/grey leads next to each other; enforce 1 unique crown silhouette + 1 bold costume color + 1 diegetic badge/prop per character.

## 2. True 30 FPS Acting & Micro-Motion Law (`rickActingEngine.ts`)
- **ZERO Metronomic `Math.sin()` Bobbleheads:** Standing idles use `breathWave()` (`0.8–1.5%` subtle chest rise on asymmetric inhale/hold/exhale) — silhouettes stay rock-solid!
- **ZERO Puppet `talkWave()` Lip-Flapping During Third-Person Narration:** Characters perform **silent pantomime acting** with crisp held expressive mouths; only open mouths for sustained emotional shapes or literal character quotes!
- **Analytic Spring Physics (`springStep`, `springImpulse`):** Every major pose/gesture transition uses **2f anticipation -> 2f snap -> 12–20% under-damped overshoot -> 6f settle**, with **successive-joint overlap** (torso `f0`, arm `f0 + 1`, head `f0 + 2`) and sole-grounded volume-preserving squash & stretch (`sx = 1/sqrt(sy)`).
- **1–3 Frame Expression Snaps:** Emotional shifts snap in 1–3f (`33–100ms`) paired with a 3-frame head/brow settle impulse.
- **2D Biological Eye Saccades (`saccade2D`):** Pupils dart in **2 frames (`66ms`)** across both `lookX` and `lookY` toward props, partners, or danger; camera-look reserved strictly for comedic 4th-wall punchlines!
- **Independent Asymmetric Brows (`browL`, `browR`) + Event-Driven `smartBlink`** (5f asymmetric curve `[0.72, 1.0, 1.0, 0.55, 0.18]`, triggered on turns, gaze darts, and deadpan double-blinks).
- **15 Dual-Arm 2-Bone IK Gestures (ZERO Limp Left Arms!):** `hips`, `clasp_belly`, `folded`, `relaxed`, `point_out`, `point_up`, `prop_cheek`, `prop_chest`, `prop_cradle`, `tada_wide`, `shrug_open`, `clutch_chest`, `grip_wheel`, `cane_plant`, `fist_pump`, `wave_high`, `wipe_brow`.
- **Multi-Beat Shot Acting (`evaluateActorTimeline`):** Author 2–4 micro-beats inside every 2–4s shot + displacement-locked stride phase (`phase = dist / strideM`, zero foot sliding!) + 3/4-front `sprint` + 3-frame turnaround flip.

## 3. Multi-Character Interaction & NPC Crowd Law (`rickCrowdEngine.ts`)
- **9:16 Diagonal Depth Triangles (Ban Flat Lineups!):** Always stagger characters `1.2m–3.5m` in Z + use vertical Y/scale authority (`0.72×–1.35×`) and `back_3q` over-the-shoulder shots.
- **World-Space Eye-Line Locking:** Pass `lookTarget: THREE.Vector3 | actorId | "camera"` to `LiveRickActorV2` so characters automatically track each other & 3D props!
- **Active Listener Counterpoint:** Use `makeDoubleTake`, `makeStartleFlinch`, and `makeActiveListener` with 4–8f human reaction latency (prop-fidgeting, micro-nods, startled hops, delayed triple-takes).
- **GPU-Instanced Background Crowds (`RickCrowdLayer`):** Populate pubs, streets, galleries, and armies with **10–250+ desaturated NPCs** (`0.68–0.76×` saturation, `depthDim 0.72–0.88`, occluded behind 3D rails/booths/counters, desynchronized GPU phases, and radial shockwave reaction ripples on impacts) in just **2 draw calls**.

## 4. 9-Mode Visual Representation & 7-Axis Camera Law (`diegeticVisualKit.ts`)
- **Mandatory Step 2.5 Director's Shotlist:** Tag every narration clause with 1 of Rick's **9 Representation Modes**:
  1. In-Media-Res Kinetic Paradox Hook
  2. Architectural / Geological Cross-Section Cutaway
  3. Direct Emissive 3D Physics Highlight on Geometry (heat, force, trajectory)
  4. World-Swap Visual Analogy Cutaway
  5. 1st-Person Cockpit/Vehicle POV + Hypnotic Face Transform
  6. Diegetic In-World Screens, Calendars, Swatches, Scales & Dashcam/CCTV UIs
  7. Hyper-Literal Cartoon Exaggeration (purple rage + ear steam, radial concrete crack)
  8. Sharp A/B Contrast Cut (luxury vs rattle, cold blue vs neon pink)
  9. Extreme 5cm Macro Prop ECU
- **7-Axis Camera Rotation (Ban Windshield-Wiper Pans!):** Rotate across 90° Bird's-Eye, Worm's-Eye (`y=0.3m`), Cockpit POV, Vehicle-Mounted/Inverted, 5cm Macro ECU, OTS `back_3q`, and Sweeping Aerial Wide — building adjacent locations in **ONE unified 3D coordinate space** for unbroken `SplineCameraRig` multi-scale flights + live `lerpAtmosphere` weather shifts + `createWindowGoboLight`!
- **Authentic Rick Subtitles:** `SubtitlesRick` `mode="rick_authentic"` — **1–2 words**, uniform crisp pure white `#FFFFFF`, heavy `#0D0D10` black stroke, safe lower-third (`bottomPx = 560`), ZERO yellow color flashes!
