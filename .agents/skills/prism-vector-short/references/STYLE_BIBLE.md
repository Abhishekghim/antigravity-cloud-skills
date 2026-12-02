# Prism Vector Studio — Style Bible (`v3.0.0` — 20-Short Forensic + 8-Director Unified Standard)

## 1. Illustration & Shape System
- **Contrast of Iconic Characters & Rich 4-Plane Worlds (Art Director Core Law):** Keep characters graphically iconic and expressive (`UniversalCharacterRigV7`: 3/4 squoval-bean heads, 5-mode `Video Project 5` eyelids with zero anime catchlights, sculpted 2D drop-shoulder torsos with `-x` cel shading, low-elbow arm gestures, and separated 52 px pelvis/legs) while placing them inside **richly illustrated, multi-layered 4-plane environments** with architectural trim, recessed windows, props, and atmospheric depth.
- **Unified `-x` Light & Cel-Shading Law:** Across characters, props, and architectural columns, maintain a consistent light source (`+x` right side lit, `-x` left side shaded with a clean 2-tone cel split).
- **Lineless High-Chroma Silhouette Separation:** Separate foreground subjects from background planes via high-contrast value and hue shifts (`mean HSV saturation 0.72–0.86`, `luminance std-dev >= 0.21`), never thin black wireframe outlines.

## 2. Scene-Driven Chromatic Palettes (`HSV S >= 0.70`)
Never use dull charcoal/grey (`#1C252C`) backgrounds, and never allow a character's shadow leg (`pants_shd`) or torso (`top_shd`) to fall within `ΔLuma < 18` of the background plane:
- **Palette A — Daylight Urban & Coastal Life:** Sky Cerulean (`#00B4D8` → `#CAF0F8`), Warm Terracotta (`#E76F51`, `#F4A261`), Lush Emerald Foliage (`#1B4332` → `#52B788`).
- **Palette B — High-Stress / Clinical / Historical Drama:** Deep Royal Plum (`#240046` → `#3B0764`), Surgical Teal (`#083344` → `#06D6A0`), Arterial Crimson (`#E11D48`), Warm Ivory (`#FDE6C4`).
- **Palette C — Internal Biophysical / X-Ray Cutaway:** Deep Bio-Indigo (`#0A0628`), Translucent Cyan Tissue (`#00F5D4`, `#00BBF9`), Arterial Crimson (`#FF0A54`), Bone Ivory (`#E0FBFC`).
- **Palette D — Neurological / Cellular / Cosmic Space:** Deep Violet (`#240046` → `#7B2CBF`), Neon Mint (`#00F5D4`), Lavender Glow (`#E0AAFF`), Gold Spark (`#FFD166`).

## 3. Cinematography: Continuous Intra-Scene Camera Zooms & Virtual Lenses (`24mm–200mm`)
1. **Unbroken Intra-Scene Camera Flow (DP Director Law):**
   - **Never use jarring mid-sentence jump cuts inside the same location.** Keep a continuous unbroken camera shot within each scene that smoothly dollies/zooms (`e.g., 1.00× Wide → 1.55× Medium → 2.15× Macro Close-Up`) across the 4 parallax planes (`0.15x`, `0.45x`, `1.00x`, `1.35x`), cutting ONLY on true scene/act location changes or deliberate 1-frame biological shock switches.
2. **Virtual Focal Lengths & `LOD 0–3` Character Scaling:**
   - `24mm Wide (LOD 0, scale 0.55–0.75)`: Full environment + full-body character blocking.
   - `50mm Medium (LOD 1, scale 0.85–1.05)`: Knees/hips-up character storytelling and prop interaction.
   - `85mm Bust (LOD 2, scale 1.25–1.55)`: Chest-up emotional reaction or anatomical X-ray cutaway.
   - `200mm Macro Close-Up (LOD 3, scale 2.00–2.40)`: Extreme close-up on `hooded_sclera` eye darts, brow tilt, or cellular/molecular zoom.

## 4. Silent-First Visual Storytelling & Subtle Micro-Typography
- **Silent-First Visual Storytelling Law ("Animation Must Speak Without Audio"):**
  - Never clutter scenes with dashboard boxes, text tables, or bold data callouts that do not directly correlate to the spoken narration at that exact second.
  - Every scene must visually enact the spoken line across the full `9:16` canvas (`70%+` visual weight on physical action) so a viewer watching on **MUTE** immediately understands the story.
  - Extra scientific measurements (`e.g., 557.7 nm`, `65 cm`, `120 km`, `¹S → ¹D`) are welcome **only** as subtle, low-opacity (`25–38% alpha`), secondary micro-labels (`16–20 pt`) tucked into the background/instrument layer.
- **Dual Mode Support (`Character-Driven` vs. `Without Character`):**
  - Default to **Character-Driven Mode** (`UniversalCharacterRigV7` cast) for human/historical/medical stories; switch cleanly to **Character-Free / Pure Phenomenon Mode** whenever the user requests *"without character"* or when depicting pure astrophysical/quantum phenomena.
- **In-Place Anatomical & Physical Overlays:** Show internal mechanisms (e.g., heart catheter path, bone piezoelectricity, viral capsid) **inside the character silhouette** (`xray_overlay`) or via a smooth camera zoom into the organ — never trap the Short inside a static 4-box dashboard layout.
- **Tilted Top Ribbon Banners + Bottom Context Pills:**
  - When introducing a major historical date or location that directly anchors the spoken narration, use a bold, slightly tilted (`-1.5°`) top ribbon banner with a dark drop-shadow plate (`e.g., "EBERSWALDE, GERMANY — 1929"`) paired with a clean bottom context pill (`rounded_rect`) for key takeaways.
- **Pacing & Readability Hold Discipline (20-Short Empirical Standard):**
  - Target `5.61%` mean active motion area so the viewer's eye is guided to a single primary focal point per beat.
  - Maintain **`~32%` purposeful readability holds** after complex reveals while keeping micro-life active (`4–6 frame` blinks, breathing, subtle floating particles).
