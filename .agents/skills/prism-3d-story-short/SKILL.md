---
name: prism-3d-story-short
description: >-
  Complete all-in-one Multi-Director production studio for 9:16 vertical animated story Shorts
  (1080x1920 @ 30 FPS) powered by the 13-Director Creative Room (8 Environment/Cinematography
  Directors + 5 Character/Acting Specialist Directors), rough storyboard sketching, emotional
  non-orange color science, Prism-Toon KurzChar v6.3 2D-in-3D characters, reusable non-Minecraft
  Grand Town & sculpted cliff kits, Three.js / shot-director / still-to-film / watch /
  webapp-testing skill integration, -14 LUFS audio mastering, and an 8-Director live-MP4 audit gate.
  Use whenever the user asks to create an animated story Short in the "Wall Called Fear" / Prism-3D /
  Kurz-in-3D style from a narration audio file or story prompt, or says "use prism-3d-story-short".
---

# Prism-3D Story Short Studio v2 (Multi-Director Production Skill)

Build broadcast-grade **1080×1920 @ 30 FPS** vertical animated story Shorts using a **full 13-Director Virtual Studio** (all **8 World/Cinematography Directors** from `RICK_8DIRECTOR_ANALYSIS.md` + all **5 Character/Acting/Story Specialist Agents**), working collaboratively from **narration analysis & rough storyboard sketches** all the way through **emotional color scripting, 3D worldbuilding, 30 FPS acting, watching the rendered video, and passing 8/8 Directors**:

- **Prism-Toon KurzChar v6.3 Characters** (`templates/lib/kurzRickRig.ts`) with sculpted boots hiding leg ends, outward-elbow IK anatomy, human walk swings, 3/4 & back climbing rigs (`climb_side`, `climb_back`) with 3D explorer backpacks, scene-matched directional rim lighting (`rimLightDir`), and live 30 FPS pose-matched cast shadows on BOTH ground (`castPivot`) and vertical walls/cliffs (`wallShadow`).
- **Real 3D PBR Lighting & Emotional Color Science** (`createLit3DCardMat()`, `RICK_CARD_LIGHT_UNIFORMS`, 14 emotional atmosphere presets in `diegeticVisualKit.ts` — exploring crisp **bright daylight**, azure alpine skies, cool overcast tension, moonlit mystery, emerald forest, clinical white, and crisis contrast; **NEVER defaulting the whole film to orange sunset!**).
- **Grand Reusable Parametric 3D Town & Alpine Cliff Kit** (`templates/lib/reusableTownKit.ts` + `reusableSideCast.ts`) — 4 non-Minecraft architectural house archetypes (`~165` buildings), Gothic Clocktower Town Hall with Roman dials, ashlar masonry, roof-tile shingles, shimmering canal + bridges, spinning windmill, 5 instant themes, and sunlit ridge-displaced granite cliffs.
- **Full Installed Skill Ecosystem Integration:** Actively leverages `shot-director`, `still-to-film`, all 13 `threejs-*` skills, `watch` (watching the rendered MP4 to critique the live movie!), `webapp-testing` (Playwright WebGL/Remotion Studio testing), and optional Stage-0 `rea-video` (ONLY when reverse-engineering a user-supplied reference clip).

> **Self-Contained Rule:** Every engine library, audit script, audio master template, and gold-standard reference composition (`example_wall_of_fear`) is bundled inside this skill folder. Copy `./templates/lib/*` into your Remotion workspace (`src/lib/`) for new projects, or reuse `./gravity-short`.

---

## Mandatory 6-Stage Multi-Director Studio Pipeline

Read the full 13-Director playbook and 17-skill lookup table in [MULTI_DIRECTOR_WORKFLOW.md](./references/MULTI_DIRECTOR_WORKFLOW.md). Unless the user explicitly asks to skip approval gates, pause cleanly for review and **inspect every render via `read_file` before presenting**:

### Stage 0 — Optional Reference Study (`rea-video` — Learning Only)
- **ONLY** if the user supplies an external reference video to reverse-engineer pacing/look/transitions before starting, run `rea-video`. Never force `rea-video` into normal creation when there is no reference clip.

### Stage 1 — Narration Analysis, Screenplay & Rough Storyboard Sketch (Gate 1)
1. **Audio Alignment & Emotional Arc:** Transcribe/align uploaded narration audio into word-level timestamps (`words_full.json`, cleaning `$50,000`, `7,000`, `multi-million`) and map the exact emotional intensity curve across every beat.
2. **Screenplay & 6-Layer Shot Plan:** **Visual Storytelling Director (C2) + Script/Retention Director (C1)** consult **`shot-director`** (`SKILL.md`, `references/foundations.md`, `references/time-and-space.md`) to plan **4–6 distinct 3D zones** (authored shot median `2.0–3.5s`), literal beat-matched storytelling, age-appropriate flashbacks (`"YEARS AGO..."`), and grounded voice-memory cuts (never floating mid-air ghosts!).
3. **Rough Storyboard / Animation Sketch:** Generate a rough visual storyboard sketch sheet (schematic drawn/rendered blocking frames showing 9:16 composition, Frame-0 poster thumbnail, character silhouettes, camera/action arrows, and proposed **Emotional Color Swatches**) so the animation plan is verified visually BEFORE heavy 3D building!

### Stage 2 — 3D Worldbuilding & Assets Matched to Storyboard (Gate 2)
1. **D1 (Worldbuilding & Terrain) + D3 (Materiality & Shaders) + D7 (Props & FX)** build the 3D environments and hero props to match the approved storyboard.
2. **Smart Reuse vs Bespoke Builds:** Reuse and restyle existing studio assets (`reusableTownKit.ts`, `reusableSideCast.ts`) when they genuinely fit the story — **and build bespoke 3D sets/props from scratch whenever needed** (never cut corners or compromise quality!).
3. **Three.js & Depth-Parallax Skills:** Consult the installed `threejs-*` skills (`threejs-fundamentals`, `threejs-geometry`, `threejs-materials`, `threejs-textures`, `threejs-shaders`, `threejs-loaders`, `threejs-asset-pipeline`, `threejs-performance`) when crafting custom terrain, PBR surfaces, GLSL water/skies, or optimizing draw calls. Use **`still-to-film`** depth-parallax techniques when turning painted scenic mattes (`image-generator`, `fog: false`) into rich 2.5D moving vistas.

### Stage 3 — Character Design & 5-Agent Character/Acting Direction (Gate 3)
1. Author bespoke leads in `cast.ts` + age variants + everyday side cast (`reusableSideCast.ts`).
2. Run all **5 Character, Story & Acting Specialist Directors** (in parallel via subagents or structured role passes):
   - **C1 (Viral Script & Retention)**, **C2 (Visual Storytelling & Blocking)**, **C3 (Character Design & Anatomy)**, **C4 (30 FPS Acting & Micro-Motion)**, **C5 (NPC, Crowd & Prop Interaction)**.
3. Render & audit a **Cast & Action Proof Sheet** (`WallOfFearCastSheet.tsx` pattern: Front, 3/4 Walk Stride, Outward Cane/Prop Elbow, Flashback Age Variant, Action/Climb Rig) via `read_file`.

### Stage 4 — All 8 Directors Plan & Update the Storyboard Blueprint
Before coding final `story.ts` & `world.ts`, **each of the 8 Directors** reads the storyboard + sets + cast and enriches their respective field:
- **D6 (Camera & Cinematography Director):** Reads **`shot-director`** (`references/moves.md`, `cheat-sheets.md`, `instructions.md`, `time-and-space.md`) to plan exact sealed `start → end` camera moves (22 moves, 180° screen direction, scale rulers, vertical 9:16 cranes/tilts, `ΔRGB/f ≥ 5.5`) + **`threejs-postprocessing`** optical DOF/bokeh/bloom.
- **D2 (Color & Lighting Director):** Reads [COLOR_AND_LIGHTING_BIBLE.md](./references/COLOR_AND_LIGHTING_BIBLE.md) + **`threejs-lighting`** to design an **Emotional Color Script** — exploring crisp **bright daylight (`bright_noon_day`, `morning_meadow_fresh`, `arctic_alpine`)**, lush `emerald_canopy`, `clinical_sterile`, `overcast_dread`, `cyber_teal_mystery`, `crimson_crisis`, `rain_storm`, and reserving `golden` ONLY when emotion genuinely calls for warmth/nostalgia! Syncs painted sky mattes and 2D card `rimLightDir` to each act's actual light color.
- **D1, D3, D4, D5, D7, D8:** Lock sculpted terrain/clutter, PBR `MeshStandardMaterial`/GLSL shaders (`threejs-materials`, `threejs-shaders`), foreground 3D occlusion + bold cast/`wallShadow` shadows, true 30 FPS zero-freeze character acting (`loopF`/`beatF`, `threejs-animation`), 3D physical weather/impact FX synced to `kickAt()`, and `-14 LUFS` sound cues.

### Stage 5 — Scene Assembly, Color-Script Look-Dev & Preview (Gate 4)
1. Assemble `story.ts`, `world.ts`, and `<Short>.tsx` (following `threejs-react-three-fiber` + `threejs-performance`).
2. Render a **Multi-Act Color & Environment Contact Sheet** (`--sequence` to a relative project folder, NEVER `.gemini`), inspect full-res frames via `read_file`, and verify:
   - Bright daylight looks cleanly bright daylight (zero unintended orange sunset cast!).
   - Emotional intensity visibly shifts color palette and contrast across acts.
   - Zero clipping, table phasing, floating actors, or narrow cropped 16:9 framing.
3. Render a 10–20s preview (when requested or on new series) before full render.

### Stage 6 — Full Render, Audio Mastering & Complete Multi-Tool Verification (Gate 5)
1. Mix open-license SFX + subtle score underneath `-14 LUFS` narration (`normalize=0`, `0` clipping) via `./scripts/audio_master_template.py`.
2. Render Remotion video (`--muted --gl=angle --concurrency=2`) and mux mastered audio via `ffmpeg -c:v copy -c:a aac -b:a 192k -shortest` to `./output/<slug>.mp4`.
3. **Test, Watch & Recheck EVERYTHING (4-Layer Gate — Zero Blind Delivery):**
   - **Layer 1 — Automated 8-Director Audit:** Run `./scripts/audit_8director_mp4.py` AND visually inspect BOTH `audit_8frames_live.jpg` and `audit_30fps_strip.jpg` via `read_file` (**must score 8/8 PASS, `EXIT 0`**).
   - **Layer 2 — Watch the Actual Rendered Video (`watch` skill):** Run `.agents/skills/watch/scripts/watch.py "./output/<slug>.mp4" --question "..."` to watch the rendered movie end-to-end with frames + audio/transcript (or Gemini video model) and critique story readability, acting sync, camera flow, and color shifts like a real viewer!
   - **Layer 3 — Color Script & Shot-Director Sequence Review:** Cross-check `shot-director/references/review.md` (180° line, geography, scale rulers, Frame-0 thumbnail) and [COLOR_AND_LIGHTING_BIBLE.md](./references/COLOR_AND_LIGHTING_BIBLE.md) (no orange-wash bias).
   - **Layer 4 — Optional Browser/WebGL Diagnostics (`webapp-testing`):** Use Playwright (`webapp-testing`) whenever testing Remotion Studio preview, live WebGL console errors, or automated multi-frame browser screenshots.
   - Loop back and polish any failing act using fast `--frames=START-END` hard-cut `ffmpeg` splicing until **every check passes cleanly**.

---

## Non-Negotiable Visual & Technical Laws

### 1. Character Anatomy, Depth & World Blending
Read full details in [CHARACTER_AND_ACTING_BIBLE.md](./references/CHARACTER_AND_ACTING_BIBLE.md).
- **Boots Hide Leg Ends:** `kurzRickRig.ts` pulls trouser ends deep inside boot collars (`pullUp >= max(legW1*0.66, (shoeH+6)*0.88)`) — never let leg semicircles poke below flat soles.
- **Universal Outward Elbow Law:** Same-side gestures (`cane_plant`, `hips`, `prop_chest`, `relaxed`, `shrug_open`) MUST bend outward away from the ribcage — never inward across the chest.
- **Zero Throat-Crossing Arms:** On `climb_side`, near arm alternates cleanly between low rib pull (`+72`) and forward-up reach (`-62`) with gravity-down elbow; always render the 3D side-profile backpack on climbers for front-to-back depth.
- **3D Volume on 2D Characters:** Always use `createLit3DCardMat()` + `receiveShadow = true`, bold ground cast shadows (`opacity: 0.56–0.60`), **live pose-matched vertical cliff/wall shadows (`wallShadow`)** on climbing shots, and scene-matched directional rim shading (`rimLightDir: -1 | 1`).
- **True 30 FPS Acting (Zero Freezes, Zero Sliding):** Drive all walks via `displacementPhase()`, all reactions via `evaluateActorTimeline()` / `springStep()` / `smartBlink()`, and live organic idle breathing/sway (`loopF`/`beatF` speed ≥ 0.90).

### 2. Worldbuilding, Emotional Color & 9:16 Vertical Framing
Read full details in [WORLDBUILDING_AND_CAMERA_BIBLE.md](./references/WORLDBUILDING_AND_CAMERA_BIBLE.md) and [COLOR_AND_LIGHTING_BIBLE.md](./references/COLOR_AND_LIGHTING_BIBLE.md).
- **Emotional Palette Diversity (NO Default Orange Sunset!):** Use `bright_noon_day` / `morning_meadow_fresh` / `arctic_alpine` for bright day, `overcast_dread` / `rain_storm` / `cyber_teal_mystery` / `crimson_crisis` for tension & intensity, and reserve `golden` strictly for nostalgic/sunset/warmth beats.
- **Zero Minecraft Towns:** Use `buildReusableTown()` (4 multi-part house archetypes, roof-tile shingles, ashlar masonry, 4-sided glowing windows, Gothic Clocktower with Roman-numeral dials, shimmering canal + bridges, spinning windmill, multi-cluster oak & cypress trees, sealed rocky cliff perimeter).
- **Zero Floating Pebbles / Concrete Stairs / Black Crack Lines on Cliffs:** Use painterly granite strata (`makeRockyCliffTex`), ridge-displaced sculpted mountain cliff geometry (`buildSculptedRockyCliffWall(..., { flatSpineHalfW })`), and organic deformed mountain crags (`makeSculptedMountainCragGeo`).
- **Zoomed-Out 9:16 Vertical Cinema (Never Cropped 16:9):** Keep wide establishing and action/climb cameras at `5.0m–9.0m` (`fov 48–54`) along oblique grazing angles so sky, horizon/enclosing canyon, foreground bokeh, and deep ground scale breathe cleanly.
- **Zero Floating Mid-Air Ghosts / Table Phasing / Impossible Continuity:** Ground memory voices in warm solid-ground flashbacks; place seated/indoor characters `>= 0.55m` behind tabletop back edges; preserve continuous 360° perimeter walls inside walled towns.

### 3. Audio, Windows Render Reliability & 8-Director Verification
Read full details in [AUDIO_AND_RENDER_PIPELINE.md](./references/AUDIO_AND_RENDER_PIPELINE.md) and [8DIRECTOR_STANDARDS.md](./references/8DIRECTOR_STANDARDS.md).
- **EffectComposer Rule:** Always use `<EffectComposer multisampling={4}>` with `LensBlur` and `gl={{ antialias: false, stencil: false }}` (NEVER `multisampling={0}` with `LensBlur`!).
- **Audio Mix Rule:** Always mix narration loud on top via `ffmpeg amix=inputs=2:duration=first:normalize=0` with `[0:a]loudnorm=I=-14:TP=-1.5:LRA=9,volume=1.10[v0]` and `[1:a]volume=0.48..0.52[v1]`.
- **Fast Single-Act Iteration:** Render ONLY `--frames=START-END` and splice at exact authored hard-cut boundaries via `ffmpeg trim + concat` (`-crf 16`) when polishing one act.
- **Automated Gate Command:**
  ```powershell
  python3 `
    .agents/skills/prism-3d-story-short/scripts/audit_8director_mp4.py `
    "./output/<slug>.mp4" `
    --world "<abs>\world.ts" --story "<abs>\story.ts" --out-dir "<abs>\audit_out"
  ```
  Targets: `mean_sat 0.28..0.56`, `near_black=0`, `MeshStandardMaterial=YES`, `bold_shadow=YES`, `frozen=0`, `on1s>=0.91`, `ΔRGB/f>=5.5`, `pct_static<=1.5%`, `DOF>=2.4x`, `median<=3.6s`, `0` audio clipping.

---

## Bundled Files & References
- **13-Director Studio Workflow & 17-Skill Matrix:** [references/MULTI_DIRECTOR_WORKFLOW.md](./references/MULTI_DIRECTOR_WORKFLOW.md)
- **Emotional Color Science & Lighting Bible:** [references/COLOR_AND_LIGHTING_BIBLE.md](./references/COLOR_AND_LIGHTING_BIBLE.md)
- **Character Rigging & Acting Bible:** [references/CHARACTER_AND_ACTING_BIBLE.md](./references/CHARACTER_AND_ACTING_BIBLE.md)
- **Worldbuilding, Cliffs & 9:16 Cameras Bible:** [references/WORLDBUILDING_AND_CAMERA_BIBLE.md](./references/WORLDBUILDING_AND_CAMERA_BIBLE.md)
- **Audio, Windows Render & Splicing Pipeline:** [references/AUDIO_AND_RENDER_PIPELINE.md](./references/AUDIO_AND_RENDER_PIPELINE.md)
- **8-Director Benchmark Standard:** [references/8DIRECTOR_STANDARDS.md](./references/8DIRECTOR_STANDARDS.md)
- **Automated 8-Director Auditor:** [scripts/audit_8director_mp4.py](./scripts/audit_8director_mp4.py)
- **Audio Mastering Template:** [scripts/audio_master_template.py](./scripts/audio_master_template.py)
- **Engine Libraries (`src/lib/`):** `templates/lib/` (`kurzRickRig.ts`, `rickAuthenticRig.ts`, `rickActingEngine.ts`, `rickCrowdEngine.ts`, `rick2026Kit.ts`, `diegeticVisualKit.ts`, `reusableTownKit.ts`, `reusableSideCast.ts`, `SubtitlesRick.tsx`, `lensblur.ts`, `toon.ts`)
- **Gold-Standard Reference Composition:** `templates/example_wall_of_fear/` (`cast.ts`, `story.ts`, `world.ts`, `WallOfFearShort.tsx`, `WallOfFearCastSheet.tsx`, `GrandTownShowcase.tsx`, `words_full.json`)
