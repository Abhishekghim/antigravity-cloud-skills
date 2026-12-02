# Emotional Color Science & Lighting Exploration Bible (Director 2)

> **Critical Rule — BREAK THE ORANGE SUNSET HABIT:**
> **NEVER** default an entire video (or normal daytime scenes) to orange/amber sunset or sunrise lighting! Warm golden-orange is an *emotional accent* reserved specifically for nostalgia, memories, hearths, warmth, or actual sunset/sunrise beats. **Every film MUST have an intentional Emotional Color Script** where lighting temperature, sky hue, contrast ratio, shadow depth, and 2D character rim lighting actively shift to express the **emotion and intensity** of each scene!

---

## 1. The Anti-Orange-Wash Law (Bright Day Must Actually Look Like Bright Day!)

When a scene happens during normal daytime, a cheerful everyday town, an open sky adventure, or objective reality:
- **Sun DirectionalLight:** Pure neutral daylight white `#ffffff` or ultra-subtle `#fcfef8` (`intensity: 3.05–3.35`) — **NOT `#ffbc70` / `#ffd090` orange!**
- **HemisphereLight Sky:** Crisp bright azure/cerulean sky blue (`#9ed4ff` to `#b9e2ff`, `intensity: 0.90–0.98`) so shaded sides of white plaster, stone, and characters pick up **clean cool sky bounce** (real outdoor physics!).
- **HemisphereLight Ground:** Natural earthy green/stone bounce (`#5d7d5e` over grass, `#6e7a85` over stone plazas) — NOT warm muddy brown-orange everywhere!
- **Distance Fog & Sky Matte:** Clean sky-blue atmospheric perspective (`#d8edff` / `#cae2f8`, `fogNear: 28..34, fogFar: 115..140`) — distant landmarks shift slightly **cooler and bluer**, never muddy tan!
- **2D Character Rim Light (`rimLightDir`):** Crisp sky-white / pale blue rim (`#e8f6ff`), matching the actual blue sky!

---

## 2. Emotional Color Script Palette Library (10 Distinct Moods)

During **Stage 1 (Storyboard)** and **Stage 4 (D2 Lighting & Color Pass)**, pick **at least 2–4 contrasting emotional palettes** across the story arc so the audience *feels* every turning point before a word is spoken! All core presets are built straight into `templates/lib/diegeticVisualKit.ts` (`RICK_ATMOS_PRESETS`):

| Emotion / Story Beat | Preset in `RICK_ATMOS_PRESETS` | Key Light (Sun / Source) | Sky / Bounce (`HemisphereLight`) | Fog / Backdrop | Practical Accent Light | When to Use |
|---|---|---|---|---|---|---|
| **1. Bright Open Clarity / Everyday Day** | `bright_noon_day` | `#ffffff` (`3.25`) | Sky `#9ed4ff` / Ground `#5d7d5e` (`0.96`) | `#d8edff` | None needed (clean daylight!) | Normal daytime towns, cheerful openings, open-air clarity, bright reveals. |
| **2. Fresh Lively Morning / Hope** | `morning_meadow_fresh` | `#fcfef8` (`3.05`) | Sky `#b9e2ff` / Ground `#557d55` (`0.92`) | `#d6eefc` | Soft sunlit sky bounce | Slice-of-life, fresh beginnings, optimistic walks, sunlit parks. |
| **3. High-Altitude Awe / Scale / Cold Clarity** | `arctic_alpine` | `#f2f8ff` (`3.15`) | Sky `#7ec4fb` / Ground `#8eaac7` (`0.94`) | `#cae2f8` | Crisp white rim (`#dbeeff`) | Mountain climbs, cliff overlooks, ocean horizons, vast scale reveals. |
| **4. Lush Nature / Wonder / Adventure** | `emerald_canopy` | `#f6fff2` (`2.85`) | Sky `#a7e3d4` / Ground `#335e47` (`0.86`) | `#90b8a6` | Dappled canopy shafts (`makeDappledCanopyShadowTex`) | Forests, jungles, secret gardens, wild discovery. |
| **5. Objective Truth / Science / Clinical** | `clinical_sterile` | `#f5f9ff` (`2.90`) | Sky `#e3efff` / Ground `#8b98a6` (`0.98`) | `#dce6f2` | Cool fluorescent `#e0f2fe` | Labs, hospitals, courtrooms, experiments, stark factual explanations. |
| **6. Creeping Doubt / Oppression / Unease** | `overcast_dread` | `#cad6e4` (`1.95`) | Sky `#8496ab` / Ground `#3b434d` (`0.72`) | `#637282` | Desaturated shadows, low key contrast | Anxiety, rumors, social pressure, grey conformity, rising worry. |
| **7. Secret Mystery / Nocturnal Discovery** | `cyber_teal_mystery` | `#8be9f8` (`2.25`) | Sky `#2a4a6b` / Ground `#182433` (`0.68`) | `#112336` | Cyan/teal point light (`#22d3ee`) + warm lamp contrast | Night investigations, hidden rooms, underground passages, secrets. |
| **8. Peak Danger / Betrayal / Climax** | `crimson_crisis` | `#dbe3f0` (`2.55`) | Sky `#4c3657` / Ground `#281b26` (`0.56`) | `#261928` | Crimson/coral accent (`#f43f5e`) or lightning flash (`#e0f2fe`) | Climactic confrontation, perilous slip, alarms, crisis turning point. |
| **9. Storm / Grief / Heavy Obstacle** | `rain_storm` | `#b4c4d8` (`1.55`) | Sky `#64768c` / Ground `#262c34` (`0.62`) | `#26303c` | Occasional cold blue lightning flash (`#bae6fd`) | Defeat, storm crossing, heartbreak, lowest emotional valley. |
| **10. Nostalgia / Memory / Earned Triumph** | `golden` *(Use Sparingly!)* | `#ffd8a4` (`2.95`) | Sky `#ffe2be` / Ground `#5e4a38` (`0.82`) | `#c99e76` | Warm lantern/hearth bounce (`#fbbf24`) | Past childhood flashbacks (`"YEARS AGO..."`), cozy interiors, earned summit payoff — **NEVER the default for non-sunset scenes!** |

---

## 3. Color Contrast & Emotional Intensity Curves (Storytelling Rules)

Borrow directly from Pixar Color Scripts + Roger Deakins + Christopher Nolan (`shot-director/references/time-and-space.md`):

1. **Colour Carries Point of View & Time:**
   - Use **one temperature family for the Present** (e.g., crisp `bright_noon_day` or cool `overcast_dread`) and a **contrasting family for Flashbacks/Memories** (e.g., desaturated `prison_noir` or warm `golden`) so the audience instantaneously recognizes a timeline jump on Frame 1 without needing text!
2. **Shift Intensity Dynamically Across the 3 Acts (Use `lerpAtmosphere()`!):**
   - Example 1 (Mystery Thriller): `bright_noon_day` (Act I normal life) → `overcast_dread` (Act II suspicion) → `cyber_teal_mystery` / `crimson_crisis` (Act III confrontation) → `morning_meadow_fresh` (Act IV truth revealed).
   - Example 2 (Historical/Science Story): `clinical_sterile` (Act I setup) → `emerald_canopy` or `arctic_alpine` (Act II field discovery) → `rain_storm` (Act III failure/disaster) → `bright_noon_day` (Act IV breakthrough).
   - Example 3 (Adventure/Courage Story): `overcast_dread` (Act I trapped inside) → `golden` (short 6s flashback ONLY) → `arctic_alpine` / `bright_noon_day` (Act III high-altitude climb under vivid blue sky!) → `morning_meadow_fresh` (Act IV vast sunlit world beyond).
3. **One Motivated Light Source (Deakins Principle):**
   - Every light in the frame must have a believable source (open sky, window gobo, streetlamp, campfire, computer monitor, lightning).
   - Keep `AmbientLight` controlled (`0.16–0.30`) so cast shadows stay rich and sculptural (zero flat washed-out scenes!).
4. **Sync 2D Characters to Scene Lighting (Zero Pasted-On Warm/Orange Look!):**
   - Always drive `RICK_CARD_LIGHT_UNIFORMS` + `createLit3DCardMat()` + `receiveShadow = true` from the scene's actual lights.
   - Match `kurzRickRig.ts` directional shading (`rimLightDir`) and `HueSaturationEffect` saturation (`mean_sat` target `0.30–0.54`) to the scene's emotional palette.
5. **Three.js Physical Lighting Precision (`threejs-lighting` & `threejs-postprocessing`):**
   - Read `.agents/skills/threejs-lighting/SKILL.md` for shadow map frustum fitting, bias/normalBias tuning (zero shadow acne or peter-panning!), and physical `PointLight`/`SpotLight` decay calibration.
   - Read `.agents/skills/threejs-postprocessing/SKILL.md` when adding selective `UnrealBloomPass` / `Bloom` on practical lights, subtle film grain, or per-act color grading passes while keeping `<EffectComposer multisampling={4}>` + `LensBlur` clean!

---

## 4. Mandatory Color & Lighting Self-Audit Checklist (Stage 5 & Stage 6)
Before approving Stage 5 look-dev stills or Stage 6 final MP4:
- [ ] **No Orange Default:** Inspect all daytime scenes via `read_file` — do whites read clean white/cool-sky instead of orange/peach?
- [ ] **Visible Emotional Contrast:** Place thumbnails of Act I, Act II, Act III, and Act IV side-by-side — can you tell the emotional shift purely from the color palette with the sound muted?
- [ ] **Sky Matte Matches 3D Lights:** Every `image-generator` painted sky matte explicitly specifies the exact time of day & palette (e.g., *"crisp bright midday cobalt-to-pale-cyan sky with luminous white cumulus clouds, ZERO sunset orange"* for daytime!).
- [ ] **Shadow Readability:** Cast shadows and character `wallShadow` / `castPivot` read boldly (`mean_sat 0.28..0.56`, `near_black = 0`).
