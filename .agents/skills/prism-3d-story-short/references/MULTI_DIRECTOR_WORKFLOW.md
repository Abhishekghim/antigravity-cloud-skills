# Multi-Director Creative Studio Workflow & 17-Skill Integration Matrix

> **Core Philosophy:** Never treat the 8 Directors or 5 Character Specialists as a late rubber stamp after rendering. Run them as an **active creative room from Stage 1 through Stage 6**, letting every specialist plan, enrich, and update the storyboard in their exact craft domain BEFORE production — and verify the finished movie afterward!

---

## 1. The 13-Director Creative & Audit Roster

### Group A — The 5 Character, Story & Acting Specialist Directors (Parallel Subagents)
Spawn these 5 parallel specialist agents (via `invoke_subagent` / `define_subagent` or structured role passes) during **Stage 1 (Screenplay)** and **Stage 3 (Character Design & 30 FPS Acting)**:

| # | Specialist Role | Domain & Deliverables |
|---|---|---|
| **C1** | **Viral Script & Retention Director** | Analyzes narration hooks, open loops, emotional escalation curve, twist beats, and ensures zero dead air or filler shots. |
| **C2** | **Visual Storytelling & Blocking Director** | Designs 3-layer depth staging (`foreground / midground / background`), 180° screen direction, scale rulers, non-cliché visual metaphors, and Frame-0 thumbnail composition. |
| **C3** | **Character Design & Anatomy Director** | Designs KurzChar v6.3 leads + age variants (flashbacks!) + custom/reusable side cast; enforces boot-hiding legs, outward elbow IK, backpacks/props, and instant silhouette readability. |
| **C4** | **30 FPS Acting & Micro-Motion Director** | Choreographs beat-matched facial arcs, 4-frame blinks (`smartBlink`), eye saccades, spring anticipation/overshoot (`springStep`), stride-locked `displacementPhase()`, and emotion-synced gestures (zero unrelated/random hands!). |
| **C5** | **NPC, Crowd & Prop Interaction Director** | Plans natural everyday crowd behavior (never artificial wall-staring clusters), physical prop/table/cliff contact, foreground 3D occlusion, and crowd reaction ripples. |

### Group B — The 8 World, Cinematography & Production Directors (`8DIRECTOR_STANDARDS.md`)
Each of the 8 Directors BOTH **reads & updates the master storyboard in Stage 4** AND **enforces Pass/Fail quality in Stage 6**:

| Director | Creative Planning Role (Pre-Production) | Paired Installed Skills |
|---|---|---|
| **D1 — Worldbuilding & Terrain** | Designs multi-zone 3D geography, sculpted terrain/cliffs, architecture, interiors, and decides reuse (`reusableTownKit.ts`) vs bespoke builds. | `threejs-fundamentals`, `threejs-geometry`, `threejs-textures`, `threejs-loaders`, `threejs-asset-pipeline`, `threejs-performance` |
| **D2 — Lighting, Color Science & Mood** | Authors the **Emotional Color Script** (exploring crisp bright daylight, cool slate tension, moonlit indigo, emerald forest, clinical white — NEVER defaulting the whole film to orange sunset!). | `threejs-lighting`, [COLOR_AND_LIGHTING_BIBLE.md](./COLOR_AND_LIGHTING_BIBLE.md), `shot-director/references/time-and-space.md` |
| **D3 — Materiality, Shading & Shaders** | Calibrates PBR `MeshStandardMaterial` / `MeshPhysicalMaterial` (`roughness`/`metalness`), zero world ink borders, custom GLSL water/sky/weather shaders. | `threejs-materials`, `threejs-textures`, `threejs-shaders` |
| **D4 — 2D-in-3D Integration & Shadows** | Locks `createLit3DCardMat()`, foreground 3D leg occlusion, bold ground cast shadows (`0.56–0.60`), vertical `wallShadow`, and scene-matched `rimLightDir` tint. | `threejs-lighting` (shadow maps), `kurzRickRig.ts`, `rickCrowdEngine.ts` |
| **D5 — 30 FPS Character Acting Lead** | Integrates all 5 Character Specialists' choreography into `world.ts` (`loopF`/`beatF` ≥ 0.90 speed, zero `Math.min(35,...)` freezes, zero sliding). | `kurzRickRig.ts`, `rickActingEngine.ts`, `threejs-animation` |
| **D6 — Camera & Cinematography** | Rewrites every shot with sealed executable camera instructions (22 moves, Nolan scale & time, 180° rule, vertical 9:16 cranes/tilts, optical DOF/bokeh, `ΔRGB/f ≥ 5.5`). | **`shot-director`**, **`threejs-postprocessing`**, **`still-to-film`** (for 2.5D depth-parallax painted plates), `threejs-react-three-fiber` |
| **D7 — 3D Prop Interaction & Living FX** | Designs physical shockwaves, wind/rain/snow/debris/lightning/smoke synced to `kickAt()`, plus interactive 3D world kinetics. | `threejs-animation`, `threejs-shaders`, `threejs-geometry`, `threejs-interaction` |
| **D8 — Pacing, Typography & Audio** | Locks shot median `2.0–3.5s`, clean 1–3 word `SubtitlesRick.tsx` captions, beat-synced sound cuts, open-license SFX + `-14 LUFS` narration-on-top mix. | `shot-director` (beat grid & sound cuts), `audio_master_template.py` |

---

## 2. Exact 6-Stage Studio Production Sequence

### Stage 0 — Optional Pre-Production Reference Study (ONLY If User Provides a Reference Video)
- **`rea-video` (Reverse-Engineering Only):** If the user shares an external reference video asking *"match this pacing / look / edit style"*, run `rea-video` (`survey` / `decompose` / `summary`) to extract shot timing, lighting, audio cues, and visual structure BEFORE starting Stage 1.
- **Rule:** Do NOT invoke `rea-video` during normal creation when there is no reference clip to reverse-engineer.

### Stage 1 — Narration Analysis, Screenplay & Rough Storyboard Sketch (Gate 1)
1. **Transcribe & Time-Map Narration:** Generate word-level `words_full.json` (clean split numbers/currency) and map the story's **emotional intensity curve** beat by beat (`curiosity -> calm -> unease -> terror -> revelation -> awe`).
2. **Screenplay & Shot List:** **Visual Storytelling Director (C2) + Script/Retention Director (C1)** read `shot-director` (`SKILL.md`, `references/foundations.md`, `references/time-and-space.md`) and draft the screenplay + 6-layer shot table:
   `| # | In (tc) | Beat/Purpose | Size · Angle · Lens | Subject Action | Move (type, dir, speed) | Start → End Frame | Holds & Scale Ruler | Emotional Palette | Sound/Cut Cue | Dur |`
3. **Rough Visual Storyboard / Animation Sketch (Mandatory Before Heavy 3D!):**
   - Generate a **Rough Storyboard Sketch Sheet** (either clean schematic/drawn 2D panels via Python/Pillow/Canvas or `image-generator` rough ink-and-wash storyboard contact panels) showing for every key beat:
     - Frame composition & 9:16 safe zones (including **Frame 0 thumbnail poster check!**)
     - Character blocking silhouettes, gaze direction, and motion arrows (camera arrow vs subject arrow)
     - Proposed **Emotional Color Swatch** strip under each panel (verifying color variety BEFORE building 3D!)
   - Visually inspect via `read_file` and pause for user sign-off on story flow & animation plan!

### Stage 2 — 3D Worldbuilding & Assets Matched to Storyboard (Gate 2)
1. **Asset Audit (Reuse vs Build From Scratch):**
   - Check existing reusable kits (`reusableTownKit.ts`, `reusableSideCast.ts`, `diegeticVisualKit.ts`). Reuse & customize (layout seed, architecture theme, weather, palette) ONLY when they fit the story seamlessly; **build bespoke 3D sets & hero props from scratch whenever the story needs something fresh** — never compromise quality to save work.
2. **Build 3D Worlds Using `threejs-*` Best Practices:**
   - Read the relevant `threejs-*` skill(s) before writing complex Three.js code:
     - `threejs-fundamentals` + `threejs-react-three-fiber` — scene graph, camera setup, cleanup, R3F frame loop.
     - `threejs-geometry` — sculpted terrain/cliffs, merged static geometry (`mergeGeometries`), `InstancedMesh` foliage/buildings.
     - `threejs-materials` + `threejs-textures` — sRGB colorSpace on albedo maps, linear roughness/bump/normal maps, PBR `MeshStandardMaterial` / `MeshPhysicalMaterial`.
     - `threejs-shaders` — custom GLSL skies, animated water ripples, volumetric light shafts, shockwaves, weather.
     - `threejs-loaders` + `threejs-asset-pipeline` — if importing external `.glb`/`.gltf` assets (Draco/meshopt/KTX2 optimization).
     - `threejs-performance` — keep draw calls low (~35–80), zero per-frame allocations, crisp shadow frustums.
   - For painted scenic sky/horizon/establishing plates that need rich 2.5D depth parallax instead of flat backdrops, consult **`still-to-film`** (`references/depth-renderer.md` + `scripts/prep_plate.py` depth parallax patterns) alongside `image-generator`.

### Stage 3 — Character Design & 5-Agent Character/Acting Direction (Gate 3)
1. Author bespoke leads in `cast.ts` + age/costume variants + everyday side cast (`reusableSideCast.ts`).
2. Run all **5 Character & Acting Specialist Directors (C1–C5)** to review & upgrade:
   - Anatomy, outfits, boots, outward elbow IK, backpacks/props (`C3`).
   - Exact beat-by-beat expressions, gesture choreography, eye saccades, 4-frame blinks, stride-locked walks (`C4`).
   - Natural crowd layouts, table/wall/cliff contact, foreground occlusion (`C5`).
   - Silhouette staging, 180° screen direction, emotional visual beats (`C1`, `C2`).
3. Render & inspect the **Cast & Action Proof Sheet** (`WallOfFearCastSheet` pattern) via `read_file` before animating.

### Stage 4 — Full 8-Director Storyboard Enrichment Pass
Before writing final `story.ts` & `world.ts`, ALL 8 Directors review the storyboard + sets + cast and lock their updates into the blueprint:
1. **D6 (Camera & Cinematography):** Reads `shot-director` (`references/moves.md`, `cheat-sheets.md`, `instructions.md`, `review.md`) and seals every shot with one primary move (max two with trigger), exact `start → end` coordinates, scale rulers, 9:16 vertical depth/crane framing, `kickAt()` impacts, and `threejs-postprocessing` DOF/focus distances.
2. **D2 (Color & Lighting Director):** Reads [COLOR_AND_LIGHTING_BIBLE.md](./COLOR_AND_LIGHTING_BIBLE.md) + `threejs-lighting` and locks an **Emotional Color Script** across all acts — explicitly verifying **bright daylight looks crisp & bright (NOT sunset orange!)** and every emotional turn shifts temperature, saturation, light direction, and 2D card `rimLightDir` intentionally.
3. **D1, D3, D4, D5, D7, D8:** Lock sculpted clutter, PBR textures/shaders, bold cast + vertical wall shadows, zero-freeze 30 FPS acting (`loopF`/`beatF`), 3D physical weather/impact FX (`threejs-animation` + `threejs-shaders`), and `-14 LUFS` sound design cues.

### Stage 5 — Scene Assembly, Multi-Palette Look-Dev & Preview (Gate 4)
1. Assemble `story.ts`, `world.ts`, `<Short>.tsx`.
2. Render a **Multi-Act Color & Environment Contact Sheet** (covering every zone & lighting mood) and inspect via `read_file`:
   - Confirm bright daylight scenes look cleanly daylight (blue sky, crisp highlights, neutral whites — zero unintended orange tint!).
   - Confirm emotional intensity shifts visibly in color & lighting across acts.
   - Confirm zero table phasing, clipping, floating characters, or cramped 16:9-crop framing.
3. Render a 10–20s preview (if requested or multi-scene debut) for pacing & motion sign-off.

### Stage 6 — Full Render, Audio Mastering & Multi-Tool Recheck Gate (Gate 5)
1. Mix open-license SFX + score under `-14 LUFS` narration (`scripts/audio_master_template.py`, `normalize=0`).
2. Render 1080×1920 @ 30 FPS (`--muted --gl=angle --concurrency=2`) and mux with `ffmpeg`.
3. **Recheck EVERYTHING with 4 Independent Verification Layers before delivery:**
   - **Check 1 — Automated 8-Director Gate (`scripts/audit_8director_mp4.py`):** Must exit `0` (**8/8 Directors PASS**) + inspect `audit_8frames_live.jpg` and `audit_30fps_strip.jpg` via `read_file`.
   - **Check 2 — Watch the Finished Video (`watch` skill):** Run:
     ```powershell
     <python_exe> ".agents/skills/watch/scripts/watch.py" "./output/<slug>.mp4" --question "Audit visual storytelling, character acting sync with narration, camera motion smoothness, lighting and color palette variety across acts, and any visual artifacts or awkward poses with exact timestamps."
     ```
     Review every returned frame / Gemini video critique so we verify the **actual moving film with narration**, not just static snapshots!
   - **Check 3 — Shot-Director & Color-Script Review:** Verify against `shot-director/references/review.md` (geography, 180° line, scale rulers, Frame-0 thumbnail, rhythm) and confirm zero accidental orange-wash across bright day scenes.
   - **Check 4 — Optional Browser/WebGL UI Verification (`webapp-testing`):** Whenever debugging Remotion Studio live preview, testing WebGL shader output, or capturing automated Playwright screenshots/console logs across frames, invoke `webapp-testing` (`scripts/with_server.py` + `sync_playwright`).
4. **Fix & Fast-Splice Loop:** If ANY check catches a flaw, fix only the affected act, re-render `--frames=START-END`, splice cleanly via `ffmpeg`, and re-verify until every check passes cleanly!

---

## 3. Complete Installed Skills Lookup Matrix

| Installed Skill | Path | Exactly When Used in `prism-3d-story-short` |
|---|---|---|
| `shot-director` | `.agents/skills/shot-director/SKILL.md` | Stage 1 (Screenplay/6-layer shot list), Stage 4 (D6 Camera choreography, 22 moves, Nolan time & space), Stage 6 (Sequence review). |
| `still-to-film` | `.agents/skills/still-to-film/SKILL.md` | Stage 2 & 4 whenever painted mattes / AI stills need true 2.5D WebGL depth-parallax camera moves (`prep_plate.py`, depth masks, film finish, `flash_check.py`). |
| `threejs-fundamentals` | `.agents/skills/threejs-fundamentals/SKILL.md` | Stage 2 & 5 scene setup, camera projection, fog, renderer tone mapping, disposal. |
| `threejs-geometry` | `.agents/skills/threejs-geometry/SKILL.md` | Stage 2 sculpted cliffs/terrain, custom vertex buffers, `mergeGeometries`, `InstancedMesh` towns & foliage. |
| `threejs-materials` | `.agents/skills/threejs-materials/SKILL.md` | Stage 2 & 4 (D3) PBR `MeshStandardMaterial`/`MeshPhysicalMaterial`, blending, environment response. |
| `threejs-textures` | `.agents/skills/threejs-textures/SKILL.md` | Stage 2 & 4 (D3) procedural CanvasTextures, sRGB vs linear color spaces, crisp UV tiling, alpha sprite sheets. |
| `threejs-lighting` | `.agents/skills/threejs-lighting/SKILL.md` | Stage 4 (D2 & D4) physical light units, directional sun/moon/studio rigs, shadow map bias/acne fixes, HDR/IBL bounce. |
| `threejs-shaders` | `.agents/skills/threejs-shaders/SKILL.md` | Stage 2, 4 & 5 (D3 & D7) custom GLSL water, animated skies, volumetric rays, shockwaves, custom card lighting shaders. |
| `threejs-postprocessing` | `.agents/skills/threejs-postprocessing/SKILL.md` | Stage 4 & 5 (D2 & D6) `<EffectComposer multisampling={4}>`, `LensBlur` DOF, selective bloom, color grading, grain. |
| `threejs-animation` | `.agents/skills/threejs-animation/SKILL.md` | Stage 4 & 5 (D5 & D7) procedural 30 FPS motion, glTF/skeletal prop animation, wind/cloth/particles, clip blending. |
| `threejs-react-three-fiber` | `.agents/skills/threejs-react-three-fiber/SKILL.md` | Stage 5 Remotion `<ThreeCanvas>` + R3F hooks, deterministic frame updates, zero runtime flicker. |
| `threejs-performance` | `.agents/skills/threejs-performance/SKILL.md` | Stage 2 & 5 draw-call budgets, merging/instancing/LOD, fast Windows Angle rendering without OOM. |
| `threejs-loaders` | `.agents/skills/threejs-loaders/SKILL.md` | Stage 2 loading external `.glb`/`.gltf` hero props, HDR environments, deterministic `THREE.LoadingManager` + `delayRender()`. |
| `threejs-asset-pipeline` | `.agents/skills/threejs-asset-pipeline/SKILL.md` | Stage 2 compressing/optimizing any external glTF/KTX2 models before adding them to the scene. |
| `threejs-interaction` | `.agents/skills/threejs-interaction/SKILL.md` | Optional Stage 2/5 raycasting/surface-snapping helpers (e.g., snapping props/characters onto uneven 3D terrain meshes!). |
| `watch` | `.agents/skills/watch/SKILL.md` | **Stage 6 Mandatory Recheck** — watch the rendered preview/final MP4 with frames + audio/transcript (or Gemini video model) to critique the real finished movie! |
| `webapp-testing` | `.agents/skills/webapp-testing/SKILL.md` | Stage 5/6 optional Playwright browser test for Remotion Studio / WebGL canvas console errors & multi-frame visual inspection. |
| `rea-video` | `.agents/skills/rea-video/SKILL.md` | **Stage 0 Optional ONLY** — reverse-engineer a user-provided reference video before production (learning/analysis only, not used during video creation). |
