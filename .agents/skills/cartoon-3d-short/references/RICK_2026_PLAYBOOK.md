# Rick-2026 3D Worldbuilding & 30 FPS Character Acting Playbook

Distilled from our 10-Short 30 FPS forensic study of `@RicksClips3000` (Nov 2026 uploads, 9.6M avg views), audited by 8 specialist directors, and validated end-to-end in `src/videos/farmer3d_rick_full/` -> `./output/farmer_maybe_full_rick_level.mp4` (`62.88s`, `1080×1920`, `30.0 FPS`, **`smooth_on1s_score = 0.928`**, **`pct_static = 0.1%`**, **`mean_sat = 0.487`**, **`DOF sharpness ratio = 10.91×`**).

> [!IMPORTANT]
> **The 2026 Paradigm Shift:** Modern `@RicksClips3000` Shorts **DO NOT** put thick black `5px InkPass` comic outlines on 3D world geometry! **ONLY the 2D cartoon characters carry bold dark plum ink outlines (`#211522` / `#241726`).** Pairing textured, naturally lit un-inked 3D worlds (`sat ≈ 0.36–0.46`) with crisp plum-inked 2D Prism-Toon characters + real 3D foliage occlusion is the defining studio signature.

---

## 1. The 8-Director Checklist (Enforce Automatically on Every New Short)

### 1. Worldbuilding & Terrain (`rick2026Kit.ts`)
- **Sculpted Non-Flat Terrain:** Never build outdoor scenes on a flat pancake plane. Displace a subdivided ground plane via a deterministic `terrainY(x, z)` function (gentle meadow undulation, carved creek channels, rising distant hills, flat masked plazas/cobble streets).
- **26,000+ GPU Wind-Swaying Fine 3D Grass Needles:** Call `buildWindInstancedGrass()` (single `InstancedMesh` draw call, 5 curved tapered blades per tuft, GPU vertex-shader sway driven by `uTime = frame / 30`, root-to-tip sunlit shading gradient). Use `excludeFn` to keep roads, bridges, and cobblestone streets clean while letting lush foreground blades rise up **in front of characters' shoes and wheels** for instant 2D-in-3D depth fusion.
- **Organic 3D Trees (Zero Lollipop Spheres):** Use `buildGnarledOak()` with `makeBarkTex()`, `makeOakLeafClusterTex()` (100+ crossed alpha-tested painted leaf silhouettes, `alphaTest: 0.32`), and `makeDappledCanopyShadowTex()`.
- **Seamless Sky-to-Horizon Panoramic Matte Domes:** Generate bespoke painted valley/city/sunset mattes via `image-generator`, wrap them through `makeSeamlessSkyMatte()` onto a back-side cylinder (`fog: false`) with a matching overhead zenith cap (`createRickAtmosphereRig`), and call `rig.followCamera(cam)` every frame — zero visible horizon/sky seam even during high crane sweeps.
- **Multi-Zone Worlds:** Separate 2–3 distinct environments spatially along `X` (e.g., Farmstead `x = -12..14`, River Bridge `x = 22..40`, Cobblestone Village `x = -58..-34`) so acts shift visually without loading flashes.

### 2. Lighting, Color Science & 3-Mode Atmosphere (`createRickAtmosphereRig`)
- **Grounded Natural Palette (`mean_sat ≈ 0.36–0.46` outdoors):** Use airy olive greens (`#768d4c`), weathered timber (`#a88867`), warm plaster (`#e7dcc8`), fieldstone (`#bcb4a4`), and natural sky-blue brooks (`#668ca0`). Avoid radioactive neon grass (`sat > 0.65`) or toy-red walls.
- **Act-Driven Lighting Moods:** Switch cleanly between `"day"` (bright airy sunshine), `"overcast"` (cool tension/conflict), and `"golden"` (luminous amber sunset key + twilight-violet fill + swapped `sunsetSkyTex`) via `atmosphere.apply(shot.light, scene)`.

### 3. Materiality & Zero 3D World Ink
- **Omit `InkPass` from `<EffectComposer>` in Rick-2026 Hybrid Mode.**
- Rely on crisp procedural canvas textures (`makeWeatheredWoodTex`, `makePlasterTex`, `makeShingleRoofTex`, `makeFieldstoneTex`, `makeCobbleTex`, `makeNaturalMeadowTex`), real `2048×2048` directional shadows (`shadows` enabled on `<ThreeCanvas>`), and dappled canopy shadows.
- Reserve bold `#211522` plum ink strictly for the 2D Prism-Toon cast & realistic 2D animals.

### 4. 2D-in-3D Character Grounding, Lighting Harmony & Cast Shadows (`createRickActorSlot`)
- **Scene-Harmonized 2D Cards (`createHarmonizedCardMat`):** Never render 2D characters as raw flat unlit white stickers. Inject directional warm-key/cool-shade side shading, subtle ground bounce near the shoes, and golden sunset crown rim light while preserving crisp dark ink outlines (`notInk` mask).
- **Per-Slot Texture Cloning (Crowd Bug Prevention):** `createRickActorSlot()` clones the `THREE.Texture` wrapper per slot (`tex.clone()`, sharing GPU image memory while keeping independent `.offset`). Multiple characters sharing one sprite key (e.g., 3 marching soldiers or 2 neighbors) animate cleanly at staggered phases with zero UV fighting.
- **Dual Ground Shadow System:** Every actor casts BOTH a soft olive-tinted shoe-sole contact shadow (`makeNaturalContactShadowTex()`, auto-shrinking during jumps/throws) AND a live 30 FPS pose-matched directional silhouette cast shadow (`castPivot`, auto-hiding when `liftY >= 0.35`).
- **True 3D Z-Occlusion:** Place foreground grass tufts, fence rails, bridge handrails, and props at higher `Z` than walking characters/horses so foreground 3D geometry naturally occludes their legs and hooves.

### 5. True 30 FPS Rick-Style Character Animation (`prism-toon-studio/toon2d/sprite_sheet_rig.py`)
Keep our bespoke **Prism-Toon `KurzChar v6.2` designs** and **Realistic 2D Animals (`realistic_animals.py`)**, animated with Rick's kinetic 30 FPS acting grammar:
- **Bouncy Planted Walks & Marches (`rick_walk_ik`):** Step at **11–12 frames/step** (`~1.55–1.75` sprite frames per video frame on a 36-frame 2-stride loop = `2.5–2.7 steps/sec`), with `5.5–7%` height bob (**lowest at foot contact, highest at passing**), rhythmic `1°→7°` forward lean cycle, high crisp knee bend (`kneeBend=13.0`), and opposite arm swing.
- **Frequent 4-Frame Shaped Blinks (`blink_4f`):** Half -> shut -> shut -> half (`0.46, 0.04, 0.04, 0.46`) every `~0.8–1.8s` and specifically covering expression transitions so faces feel alive.
- **Elastic Acting Beats & On-1s Talking (`ease_back_out`, `talk_mouth_on1s`, `crouch_jump_offset`):** Zero robotic idle loops. Land expressive head turns, palm shrugs, and dismissive waves `0–3 frames` ahead of trigger words using `ease_back_out(t)`; drive syllables on 1s via `talk_mouth_on1s()`; precede cheering jumps with a crisp 2–3 frame anticipation crouch (`crouch_jump_offset()`).
- **Tailored Clipped Outfits & Accurate Limb Queries:** Always clip vests, robes, shawls, armor, and belts inside `torso_pts` via `clip_torso()` + `tailored_hem()`. When attaching leg casts, boots, or held props, query exact joint coordinates via `hip, knee, ankle = ch.leg_pts(sk, p, side)` and `ch.arm_pts(sk, p, side)` (never invent non-existent `sk["kR"]` keys!).
- **Pack `6×6` (`36` frames) GPU-Light Sheets:** Export via `pack_sprite_sheet()` + `export_sheets_parallel()` (`340×425` human cells or `400×334` quadruped cells) with `loadCrispSheet(..., generateMipmaps=false)`.

### 6. Cinematography, Thin-Lens DOF & Mandatory `multisampling={4}` Post Chain
- **Never Static (`pct_static < 1%`):** Drive every camera glide with Rick's symmetric smootherstep `glide(t)` and continuous gentle push-ins/tracking dollies.
- **7-Frame `15 Hz` Impact Kicks:** Trigger `kickAt(frame, KICKS)` + `applyCameraKick()` on physical impacts (horse buck throws, falls, slams, explosions).
- **Mandatory Post-Processing Chain (CRITICAL WebGL Rule):**
  ```tsx
  <EffectComposer multisampling={4}>
    <primitive object={fx.lens.pre} dispose={null} />
    <primitive object={fx.lens.main} dispose={null} />
    <primitive object={fx.tone} dispose={null} />
  </EffectComposer>
  ```
  - **NEVER set `multisampling={0}`** when using `LensBlur` (`EffectAttribute.DEPTH`) — on Windows/ANGLE it causes a WebGL framebuffer feedback loop (`GL_INVALID_OPERATION`) that renders blank sky frames!
  - Set `fx.lens.focus = Math.max(1.2, distToHero)` and `fx.lens.cInf = 11..19` (`18–19` for intimate MCUs, `11–12` for medium wides, `8` for epic crane reveals) to hit Rick's `~10×` foreground-to-background optical DOF bokeh.

### 7. Clean Typography & Narration-First Audio (`SubtitlesRick.tsx`)
- **Zero Pill Boxes, Zero Top Banners:** Use `SubtitlesRick.tsx` (max 3 words / ≤16 chars per chunk, bold white sans-serif, tight `#121114` stroke, `#FFE27A` power-word highlight, oversized `92px` climax reveal, safe `bottom: 345px`).
- **Voice Always Loud on Top (`normalize=0`):** Mix via FFmpeg `amix=inputs=3:duration=first:normalize=0` with narration `[0:a]loudnorm=I=-14:TP=-1.5:LRA=9,volume=1.10[v0]`, bespoke diegetic foley `[1:a]volume=0.44[v1]`, and subtle folk/cinematic BGM `[2:a]volume=0.11[v2]`.

### 8. Multi-Act Visual Audit & Crash-Proof Windows Render Workflow
1. Always register a lightweight `<Comp>Audit` composition (`12–16` frames picking 1–2 peak frames from every shot) alongside the full composition in `src/Root.tsx`.
2. Render `<Comp>Audit` with `--sequence` to a relative folder inside `gravity-short` (never a `.gemini` path), stitch into `4×2` high-res audit sheets, inspect EVERY frame via `read_file`, fix all framing/margin/lighting micro-defects (Pass 1 -> Pass 2), and confirm 100% pass BEFORE launching the full 1,800+ frame render.
3. Render the full composition with `--muted --gl=angle --concurrency=2` and mux mastered WAV audio via `ffmpeg -y -i muted.mp4 -i master.wav -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -b:a 192k -shortest final.mp4`.
4. Extract a final 8-frame spot-check directly from the encoded H.264 MP4 + run `volumedetect` and inspect via `read_file` before delivery.

---

## 2. Verified Benchmark Metrics

| Metric | Old Comic-Outline Baseline (`farmer_maybe_full`) | Franklin V1 *(FAIL — Skipped Audit)* | `@RicksClips3000` (10-Short Avg) | **Outdoor Gold (`farmer_maybe_full_rick_level`)** | **Multi-Zone V2 Gold (`franklin_vs_doom_v2_rick_level`)** |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **30 FPS On-1s Smoothness** | `0.899` | `0.904` *(masked)* | `0.922` | **`0.928`** | **`0.941`** *(true 1.0× sprite step)* |
| **Static / Frozen Frames** | — | `7.9%` *(FAIL)* | `1.1%` | **`0.1%`** | **`0.0%`** |
| **Intra-Shot Motion (`ΔRGB/f` mean / p90)** | `3.45` | `1.79` *(5× too slow)* | `9.07` (`5.69–12.29`) | `4.60` / `10.50` | **`6.10` / `11.36`** |
| **Authored Shot Pacing (median)** | — | `5.13s` *(13 shots)* | `3.35s` (`2.0–3.2s`) | `4.20s` | **`2.50s` (`27` shots)** |
| **World Saturation (`mean_sat`)** | `0.593` | `0.444` | `0.426` | `0.441–0.487` | **`0.521`** |
| **Optical DOF (`mid/top sharpness`)** | Flat | `5.86×` | `2.6–16.1×` | **`10.91×`** | **`3.59×`** + foreground lens bokeh |
| **Audio Master Peak / Mean** | — | `-0.1 / -16.8 dB` | `-14 LUFS` | `-0.4 / -17.0 dB` | **`-0.1 / -16.8 dB` (`0` black)** |

---

## 3. Mandatory 8-Director Back-and-Forth Verification Loop & V2 Hard Gates

**NEVER deliver a preview or full Short based only on single-still inspection.** Always check back-and-forth against [RICK_8DIRECTOR_ANALYSIS.md](./RICK_8DIRECTOR_ANALYSIS.md) via `scripts/audit_8director_mp4.py` until **8/8 Directors PASS**:

1. **Zero-Freeze True 30 FPS Sprite Playback (`loopF()` & `beatF()` in `rick2026Kit.ts`):**
   - Always export seamless periodic 36-frame loops for ongoing actions (`sin/cos(ph)` wrapping `f=35 -> f=0`) and lively animated follow-through tails (`f=16..35`) for one-shot reveals/impacts.
   - Advance EVERY actor via `loopF(localF, speed >= 0.90)` or `beatF(localF, tailStart, speed >= 0.90)`. **NEVER** use `Math.min(35, ...)` tail freezes, hardcoded static frame constants (`put(..., 2, ...)`), or slow-mo `0.14..0.60` stepping!
2. **PBR Surface Materiality & High-Contrast Practical Lighting:**
   - Use **`THREE.MeshStandardMaterial`** (`roughness`/`metalness`) on hero 3D props, floors, vehicles, bricks, stone, and crystals — NOT flat `MeshLambertMaterial`.
   - Keep ambient fill restrained (`amb ≈ 0.26–0.36`, `hemi ≈ 0.85–1.05`) with strong directional key light (`2.65–3.55`) plus local colored practical point lights (`powerPt`) so real 3D shadows & specular highlights pop.
3. **Bold Ground Cast Shadows + Foreground 3D Leg Occlusion + Lens Bokeh:**
   - Default `createRickActorSlot()` cast shadows to **`opacity: 0.56–0.60`** (`polygonOffsetFactor: -3`, stretched `scale.y = 0.78–0.80`) and shoe contact shadows to **`opacity: 0.88`**.
   - Place foreground 3D objects (grass blades, rubble slabs, barricades, blocks, Lego rows, pillows, crystals) BOTH directly in front of characters' boots (leg occlusion) AND close to the camera lens (`z` near frustum edge) for cinema foreground DOF parallax in ~40% of shots.
4. **High Kinetic Energy & 3D Physical Impact FX:**
   - Target **`ΔRGB/f ≥ 5.5`**, **`pct_static ≤ 1.5%`**, **`on1s ≥ 0.91`**, and **`authored shot median ≤ 3.5s`** via sweeping lateral parallax dollys, dynamic orbits, crane tilts, and low-angle sweeps (never repetitive `z: 7 -> 6` creeps).
   - Build genuine 3D physical FX on story impacts (jagged 3D lightning bolts, parabolic shattering debris, volumetric shockwave rings & smoke puffs) synced with 7-frame `15 Hz` `kickAt()` camera shakes.
5. **Automated Gate Command (Run Before Every Delivery):**
   ```powershell
   & "python3" ".agents/skills/cartoon-3d-short/scripts/audit_8director_mp4.py" "<final.mp4>" --world "<path\to\world.ts>" --out-dir "<artifact_dir>"
   ```
   Inspect the printed 8-Director PASS/FAIL scorecard AND both generated proof sheets (`audit_30fps_strip.jpg` and `audit_8frames_live.jpg`) via `read_file`. If ANY Director fails, fix it and re-run until **8/8 PASS**!
