---
name: cartoon-3d-short
description: Make a ~56-64 s vertical cartoon story short in the authentic 2026 @RicksClips3000 style (pure-white marshmallow-headed Rick-Authentic v2 2D characters with 4-mode eyes, 18 dual-arm 2-bone IK gestures, analytic 30 FPS spring acting, 2D world-space eye saccades, 9:16 depth-triangle interactions, GPU-instanced background NPC crowds, unified PBR 3D worlds with emissive physics highlights, diegetic screens, window-bar gobos, spline camera flights, pure-white 1-2 word subtitles, and the 218 WPM Write-Like-Rick script system), rendered with Three.js inside Remotion. Compatible with Gemini Argon on Windows. Use when the user asks for a video "like RicksClips / @RicksClips3000", "in that cartoon 3D style", a viral history/science/psychology/comedy story short with 2D cartoon characters in 3D, or says "use the cartoon short skill".
---

# Cartoon 3D Story Short — Authentic 2026 `@RicksClips3000` v2 Engine

This skill produces vertical (`1080×1920`, `30 fps`) animated Shorts engineered directly from our 5-agent forensic dissection of **10 recent `@RicksClips3000` Shorts (`883K–32M` views, `95.5M` combined views)**.

## Primary Production Toolkit (`gravity-short/src/lib/`)
Always use the **Rick-Authentic v2 Engine** by default (only switch to `KurzChar` Prism-Toon if the user explicitly asks for Kurzgesagt/Prism-Toon characters, or legacy `Bridge.tsx`/`InkPass` only if explicitly asked for 2024 black-outlined 3D geometry):

1. **`src/lib/rickAuthenticRig.ts`** — **True 2026 Rick Character Design & Anatomy:**
   - Pure crisp white marshmallow heads (`#fcfcfd`, `W/H = 1.14`, `nTop = 2.10`, **ZERO neck, ZERO nose, ZERO ears**), **chunky `~3.0`-head proportions (`legsRatio = 0.88–1.04`)**, sturdy pill-rectangle torsos, **5 archetypes (`standard`, `slim`, `stout`, `giant`, `kid`)**, bold uniform `7.0u` outer ink (`k = 0.14`) / `3.0u` inner seams, forehead hat-brim/bangs cast shadow, and scene-tinted ambient shadow crescents.
   - **4-Mode Eye Grammar:** Solid black ovals (`dot`) & solid black flat/tilted D-domes (`lid_flat`, `lid_smug`) for 90% of acting; large hollow asymmetric white circles (`shock_ring`) reserved **strictly for panic/shock/rage/manic_glee**.
   - **18 Dual-Arm 2-Bone IK Gestures** (`hips`, `clasp_belly`, `folded`, `point_out`, `prop_cheek`, `prop_cradle`, `tada_wide`, `shrug_open`, `clutch_chest`, `grip_wheel`, `cane_plant`, etc.) with unified `#1a171f` stick limbs and **clean round-capped ends (ZERO black lollipop balls!)** + compact ink foot hooks.
   - **Unified 3/4 Turn (`turn ∈ [-1, +1]`, BOTH eyes visible — ZERO 1-eye profile + triangle nose!) + clamped 2-bone Walk-IK + 3/4-Front Sprint + true `back_3q` Over-the-Shoulder view** + comic face FX (`headTintOverride` purple rage, `earSteamU`, `bullseyeEyes`, `tearBurstU`, `sweatDrop`, `angerVein`, `clench_grid` & `scheme_grin` mouths).
2. **`src/lib/rickActingEngine.ts`** — **True 30 FPS Micro-Acting, Springs & 9:16 Staging:**
   - Deterministic Remotion-safe analytic springs (`springStep`, `springImpulse`, `volumeSquash`), asymmetric organic `breathWave` (`0.8–1.5%` subtle rise — **ZERO 5px metronomic `Math.sin()` bobbleheads!**), **2-frame (`66ms`) biological 2D eye saccades (`saccade2D`)**, irregular event-driven `smartBlink`, 3-frame `turnFlipTransform`, `vehicleJolt`, displacement-locked `displacementPhase` (zero foot sliding), and **`evaluateActorTimeline(frame, beats)`** multi-beat micro-acting with successive-joint overlap (torso `f0`, arms `f0 + 1`, head `f0 + 2`, 1f expression snaps).
   - **Silent Pantomime Default:** NEVER flap mechanical `talkWave()` puppet ovals during 3rd-person narrator VO — hold nuanced expressive mouths and use `quoteOpen` only on literal direct character quotes!
   - Reusable reaction helpers (`makeDoubleTake`, `makeStartleFlinch`, `makeActiveListener`) and 9:16 diagonal depth-triangle stagers (`stageTwoShot`, `stageGroupTriangle` — **BANS flat horizontal mugshot lineups!**).
3. **`src/lib/rickCrowdEngine.ts`** — **Live World-Space Actors + GPU NPC Crowds:**
   - `LiveRickActorV2` + `RickCastRegistry`: live `480×800` CanvasTexture (infinite zero-freeze 30 FPS), automatic world-space 3D `lookTarget` -> `(lookX, lookY)` + `autoFace`, sole-grounded `(scaleX, scaleY)` squash/stretch, `depthDim` (`0.72–1.0`) hero/background contrast separation, bold directional cast shadow (`0.58`) + crisp sole contact (`0.88`).
   - `RickCrowdLayer` + `buildCrowdRows`: startup `4×4` desaturated NPC atlas baker rendering **10–250+ living background NPCs in 2 GPU draw calls (`<0.4ms`, `0ms` Canvas2D/frame)** with desynchronized phases, inward-facing flips, 3D prop occlusion, and **propagating radial shockwave reaction ripples (`triggerWave`)**.
4. **`src/lib/diegeticVisualKit.ts`** — **9-Mode Visual Representation & Unified-World Camera:**
   - `createEmissiveTrack` (direct 3D thermal/force highlighting on rails/loops/trajectories), `createDiegeticScreen` (CCTV, X-ray, Dashcam, Mission Control, Calendar, Pantone Swatch, Newspaper), `createWindowGoboLight` (barred-window SpotLight gobos), `setShellFade` (X-ray mechanism cutaway), `createFirstPersonCockpitRig` (car/plane dashboard + gauges + wheel/yoke), `SplineCameraRig` (`CatmullRomCurve3` continuous multi-scale flights), and `lerpAtmosphere` (live mid-shot day -> rainstorm -> night transitions).
5. **`src/lib/rick2026Kit.ts` & `src/lib/worldbuildingKit.ts`** — Natural PBR canvas textures (`MeshStandardMaterial`, ZERO world `InkPass`), GPU wind-swaying 3D instanced grass (`buildWindInstancedGrass`), gnarled oak trees, painted panoramic sky mattes (`fog: false`), dust puffs, motes, `glide()`, `kickAt()`, `applyCameraKick()`.
6. **`src/lib/SubtitlesRick.tsx`** — Use **`mode="rick_authentic"`** by default: **1–2 word crisp pure WHITE (`#FFFFFF`)** with thick `#0D0D10` black stroke at safe lower-third (`bottomPx = 560`, ~30% from bottom) — **ZERO yellow color-flash gimmicks or dark pill boxes**.

## Canonical Reference Guides (`.agents/skills/cartoon-3d-short/references/`)
- **`RICK_WRITE_LIKE_RICK_SCRIPT_SYSTEM.md`** — **MUST READ BEFORE WRITING ANY SCRIPT.** 210–235 words @ `215–225 WPM` (`56–64s`), `0` dates / `0` real names / `0` cities, 9–11w kinetic paradox cold open (`He sawed...`), Past→Present tense snap at Sentence 2, Delayed Mechanism at `65–80%` via household simile, Accordion micro-sentences, and abrupt freeze-frame/mic-drop ending.
- **`RICK_ACTING_AND_CROWD_BIBLE.md`** — Complete pixel specs for character anatomy, 4-mode eyes, 18 dual-arm gestures, analytic springs, 9:16 depth triangles, GPU NPC crowds, and 9-Mode visual representation.
- **`RICK_8DIRECTOR_ANALYSIS.md`** & **`scripts/audit_8director_mp4.py`** — Mandatory quantitative + static-code + visual 8-Director Back-and-Forth Audit Gate.

---

## Step-by-Step Production Pipeline (Windows + Remotion + Three.js)

### Step 1: Write Script (`SCRIPT.md`) Following `RICK_WRITE_LIKE_RICK_SCRIPT_SYSTEM.md`
- Score topic against the 10M+ Virality Filter (everyday anchor + counterintuitive mechanism + 1-action paradox hook + built-in skeptic foil).
- Pass all 12 items on the Pre-Voiceover Checklist (`210–235 words`, `0` years/proper names, `215–225 WPM` VO pace -> `56–64s`, delayed mechanism past second `38`, zero trivia outro or CTA).
- Align narration (`voice_raw.wav` -> `words_full.json`) via `faster-whisper` (`word_timestamps=True`) and clean currency/number tokens (`clean_whisper_words`).

### Step 2 (MANDATORY — NEVER SKIP!): Visual Representation & Shot-Axis Shotlist (`storyboard.md`)
Before writing ANY 3D code, map every narration clause in `storyboard.md` to:
1. **Representation Mode (rotate >= 3 non-literal modes per 60s Short!):** In-Media-Res Paradox, Cross-Section Cutaway, Emissive 3D Physics Highlight, World-Swap Analogy, 1st-Person Cockpit POV, Diegetic Screen/Calendar/Swatch/Scale, Hyper-Literal Comic Exaggeration (purple rage/ear steam/bullseye eyes), Sharp A/B Contrast, or 5cm Macro Prop ECU.
2. **Camera Axis (rotate >= 4 axes; BAN 3+ consecutive eye-level horizontal pans!):** 90° Bird's-Eye, Worm's-Eye (`y=0.3m`), 1st-Person Cockpit POV, Vehicle-Mounted/Inverted, 5cm Macro ECU, OTS `back_3q`, or Sweeping Aerial Wide.
3. **Unified World Layout:** Whenever adjacent scenes are spatially connected (pub + street, fort + hillside army, cell + corridor + bank, coaster A + coaster B), build them in **ONE contiguous 3D coordinate space** so `SplineCameraRig` can fly seamlessly between them!

### Step 3: Gate 1 — Cast Design Sheet (Inspect via `read_file` & Pause for Approval)
- Define cast using `RickCharSpec` (`rickAuthenticRig.ts`): enforce **high-contrast hue separation** (never two muddy brown/grey leads together), unique crown silhouettes, archetype diversity (`standard`, `slim`, `stout`, `giant`, `kid`), and diegetic badges/props.
- Render Gate-1 Cast Sheet showing Front, 3/4 Turn Walk-IK, Key Expressions (`dot`, `lid_flat`, `shock_ring`, `clench_grid`), and Signature Dual-Arm Gestures -> visually inspect via `read_file`, fix any flaws, and get user approval.

### Step 4: Gate 2 — Unified PBR 3D Worlds + Mattes + Crowds (Inspect via `read_file` & Pause)
- Generate seamless stylized painted panoramic mattes via `image-generator` (`fog: false`), paired with real-scale PBR `MeshStandardMaterial` foreground/midground sets, **window-bar gobo SpotLights** (`createWindowGoboLight`), warm/cool practical pools (low indoor ambient `0.14–0.22`), `buildWindInstancedGrass`, diegetic screens/decals (at least 4 lived-in micro-storytelling details per set!), and `RickCrowdLayer` background NPCs behind 3D rails/booths.
- Render 8-frame `<Story>EnvAudit` (`--sequence --muted --gl=angle --concurrency=2` to a relative folder inside `gravity-short`, NEVER `.gemini`), inspect via `read_file`, polish Pass 2 until 0 scale/lighting/Z-fighting defects remain, and pause for approval.

### Step 5: Gate 3 — 15s 3-Act Preview + Mandatory 8-Director Audit Gate
- Master bespoke foley + subtle underscore under `-14 LUFS` voice using `ffmpeg` `amix=...:normalize=0,alimiter=limit=0.95` (voice strictly on top, `0` clipping).
- Stage actors with `LiveRickActorV2` + `RickCastRegistry` + `evaluateActorTimeline` (2–4 micro-beats per shot, world-space eye-line locks, 9:16 diagonal depth triangles, silent pantomime default, active listener reactions, `depthDim` on side cast).
- Render post-processing strictly with `<EffectComposer multisampling={4}>` + `LensBlur` (`pre` + `main`) + `ToneMappingEffect(NEUTRAL)` + display-space `HueSaturationEffect` (targeting filmic `mean_sat ≈ 0.36–0.50`) and `shadows` enabled (`antialias: false`, `delayRender` + `LoadingManager`). **NEVER set `multisampling={0}` with `LensBlur`!**
- Render 16-frame `<Story>FullAudit` -> inspect via `read_file` -> fix any micro-defects -> render 15s Preview MP4 (`--muted --gl=angle --concurrency=2` + `ffmpeg -c:v copy -c:a aac -b:a 192k -shortest`).
- Run `audit_8director_mp4.py <preview.mp4> --world <world.ts> --story <story.ts> --out-dir <dir>`, inspect BOTH `audit_30fps_strip.jpg` and `audit_8frames_live.jpg` via `read_file`, and loop back until **8/8 Directors PASS (`EXIT 0`)** before pausing for Gate 3 approval.

### Step 6: Gate 4 — Full Render (`./output/`) + Final 8-Director Verification
- Render full composition (`--muted --gl=angle --concurrency=2`, yielding cleanly with zero heavy tools while Chrome renders), mux full mastered WAV via `ffmpeg`, run `audit_8director_mp4.py` on the final MP4, visually inspect `audit_30fps_strip.jpg` & `audit_8frames_live.jpg` via `read_file`, verify **8/8 PASS**, and deliver!
