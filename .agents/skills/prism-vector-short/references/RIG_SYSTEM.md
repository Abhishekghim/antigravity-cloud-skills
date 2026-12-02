# Prism Vector Studio — Universal Parameterized Character Rig System (`v3.0.0` / `V7.1`)

Reference implementation: `scripts/universal_character_engine.py` (`UniversalCharacterRigV7` + `CHARACTER_DNA_PRESETS`).
Visual proof board: `evidence_universal_8_character_lineup.jpg` (12-tile asset & 360° turnaround verification board).

---

## 1. Universal `CharacterDNA` Parameter Schema

Any character in any future Short can be created either by selecting one of the 8 built-in `CHARACTER_DNA_PRESETS` or by passing a custom `CharacterDNA` dictionary to `UniversalCharacterRigV7(dna_dict, scale=1.0)`:

| Parameter Key | Type / Allowed Values | Purpose (`Video Project 5` Grounded) |
|---|---|---|
| `name` | `str` | Human-readable character name & role |
| `skin_lit`, `skin_shd`, `skin_deep` | Hex (`#RRGGBB`) | 3-tier warm skin palette: lit (`+x` side), lateral cel-shadow (`-x` side & back limbs), and deep crease/ear-canal/chin shadow |
| `nose_col`, `nose_style` | Hex, `"oval_button"` \| `"angled_3q"` \| `"bulbous_elder"` | Lineless filled coral/terracotta nose (`F0010` horizontal oval button, `F0885/F1165` angled 3/4 drop, `F1235` bulbous elder) |
| `eye_col`, `eyelid_col` | Hex (`#1E1035` default) | Dark-plum pupil/bean color and warm upper-eyelid hood color (`skin_shd` or plum) |
| `eye_mode` | `"solid_bean"` \| `"hooded_sclera"` \| `"wide_sclera_split"` \| `"droop_tired"` \| `"happy_arc"` | 5-mode `Video Project 5` eye & upper-eyelid grammar (**zero glossy anime catchlights**) |
| `hair_style` | `"flowing_waves_clip"` \| `"curly_cloud_bob"` \| `"short_textured_crop"` \| `"athletic_bangs_clips"` \| `"elder_silver_temples"` | Multi-archetype Bezier hair silhouettes (`F0010`, `F0885`, `F1165`, `F1865`, `F1235`) |
| `hair_main`, `hair_shd`, `hair_hi` | Hex (`#RRGGBB`) | Main hair fill, back-drape/eyebrow shadow shade, and highlight |
| `hair_clip`, `ear_stud`, `glasses`, `mustache`, `headwear` | Optional accessories | `"round_white"` glasses (`F1235`), `"fluffy_white_2lobe"` mustache (`F1235`), `"baseball_cap"` (`F2390`), `"nurse_cap"`, hair clips (`F0010, F1865`), ear stud (`F0885`) |
| `top_style` | `"drop_tee"` \| `"long_sweater"` \| `"athletic_tank"` \| `"lab_coat"` \| `"nurse_apron"` | Garment silhouette with sculpted drop-shoulder sleeves or cropped tank midriff (`F1865`) |
| `top_lit`, `top_shd`, `collar_col` | Hex (`#RRGGBB`) | Lit right shirt panel, `-x` diagonal cel-shadow panel & sleeve underside shadow, and scooped crew-neck rib collar |
| `pants_style` | `"full_pants"` \| `"cuffed_pants"` \| `"athletic_shorts"` | Full trousers, ankle-exposing cuffed trousers (`F1235`), or athletic shorts (`F1865`) |
| `pants_lit`, `pants_shd`, `shoe_col`, `sole_col` | Hex (`#RRGGBB`) | High-contrast lit/shadow leg colors and grounded flat-sole D-profile sneaker colors |
| `shoulder_w`, `waist_w`, `torso_h` | `float` (`150–168`, `102–122`, `142–150`) | Sculpted 2D torso width at shoulders, width at waist, and height |

---

## 2. The 8 Ready-to-Use Character Archetype Presets (`CHARACTER_DNA_PRESETS`)
1. `vp5_purple_woman` — **Maya (VP5 Purple-Hair Hero, `F0010`):** Flowing purple waves with pink hair clip, `solid_bean` eyes, cyan drop-shoulder tee, indigo trousers, magenta sneakers.
2. `vp5_green_hoodie_guy` — **Leo (VP5 Green-Sweater Patient, `F0885`):** Burgundy curly cloud bob with forehead curl strand, cyan ear stud, `hooded_sclera` eyes (42% terracotta upper eyelid hood over white sclera), emerald sweater, navy trousers.
3. `vp5_yellow_shirt_man` — **Marco (VP5 Cream-Tee 3/4 Man, `F1165`):** Navy textured crop, `solid_bean` eyes, warm cream drop-shoulder tee with tan diagonal cel-shadow & underside sleeve shadow, sky-blue jeans.
4. `vp5_elderly_grandfather` — **Arthur (VP5 Elderly Grandfather, `F1235`):** Bald crown with fluffy white side-tufts, round white glasses, 2-lobe white mustache, `hooded_sclera` eyes, purple sweater, teal `cuffed_pants` exposing ankles.
5. `vp5_redhead_athlete` — **Chloe (VP5 Redhead Weightlifter, `F1865`):** Crimson bangs with dual yellow hair clips, `wide_sclera_split` eyes, dark plum cropped `athletic_tank` with 2-tone exposed midriff, `athletic_shorts`, white/red sneakers.
6. `vp5_cap_shopper` — **Sam (VP5 Purple-Cap Shopper, `F2390`):** Purple `baseball_cap`, `droop_tired` heavy eyelids, vibrant green `drop_tee`, royal-blue trousers, cyan sneakers.
7. `forssmann_doctor_1929` — **Dr. Werner Forssmann (1929 Surgeon):** Auburn curly hair, `hooded_sclera` eyes, white `lab_coat` over teal V-neck scrubs with stethoscope, cobalt trousers.
8. `ditzen_nurse_1929` — **Nurse Gerda Ditzen (1929 RN):** Chestnut waves, white `nurse_cap` with red cross, royal-blue `nurse_apron` uniform, slate trousers.

---

## 3. Six Mandatory Anatomical & Rigging Laws (`V7.1`)

### Law 1 — Sculpted 2D Drop-Shoulder Torso & Split Upper-Sleeve / Forearm Layer Order (Zero Balloon Shoulders)
- **Never draw the torso as a 1D vertical line stroke**, and **never draw a round-capped front upper sleeve on top of the chest**.
- In `UniversalCharacterRigV7`:
  1. **Upper Arms & Drop-Sleeve Caps (`_draw_upper_arm_and_sleeve`)** are rendered **BEFORE** `_draw_sculpted_torso` at `sh_x = ±0.38 * sh_w, sh_y = -tr_h + 26`. Because the torso hull (`±0.46 * sh_w`) renders over the inner shoulder seam, the shoulder slope is **100% flush with zero circular balloon overlap on the chest**.
  2. **Short Sleeves (`drop_tee`)** are drawn as sculpted flared polygons with a clean angled bicep cuff and a **2-tone underside cel-shadow band (`top_shd`)** along the bottom 25% of the sleeve (matching `VP5 F1165` & `F1760`).
  3. **Front Forearm & Hand (`_draw_forearm_and_hand`)** are rendered **AFTER** `_draw_sculpted_torso`, allowing the character's forearm and hand to wave or hold props across the chest naturally.

### Law 2 — Unified `-x` 2-Tone Cel-Shading Direction & Background Contrast
- Every body part shares one consistent light source (`+x` right side lit, `-x` left side shaded):
  - Head: lateral `skin_shd` crescent along the left (`-x`) cheek and jawline.
  - Neck: `skin_shd` cylinder with a deep `skin_deep` chin-shadow semicircle underneath the jaw.
  - Torso: diagonal `top_shd` cel-shadow polygon along the left (`-x`) side of the shirt/midriff.
  - Pelvis & Legs: left hip/leg (`-26 px`) in `pants_shd`, right hip/leg (`+26 px`) in `pants_lit`.
- **Mandatory Contrast Gate:** Neither `pants_shd` nor `pants_lit` may ever be within `ΔLuma < 18` of the scene background color.

### Law 3 — Natural Low-Elbow `Video Project 5` Pose Grammar
- Never raise upper arms into stiff horizontal T-poses (`uarm_R_rot = 45°` pushing elbows off-screen).
- Keep upper arms hanging naturally down and slightly outward (`uarm_L_rot ≈ 100°..108°`, `uarm_R_rot ≈ 74°..80°`) so elbows sit near the waist/ribcage (`el_x ≈ ±78 px, el_y ≈ -60 px`), and pivot the forearm (`farm_R_rot ≈ -125°..-142°`) upward from that low elbow for expressive waves and gestures that stay 100% inside the frame.

### Law 4 — 3/4 Squoval-Bean Head (`W=112, H=96`) with Zero Clown Blush Circles & 5-Mode Eyelid Grammar
- **Zero Circular Red Cheek Blush Dots:** `Video Project 5` characters never use red circular clown blush patches on the cheeks.
- **Zero Glossy Anime Catchlights:** Never place dual white specular dots inside pupils. Use the 5 `Video Project 5` eye modes (`solid_bean`, `hooded_sclera`, `wide_sclera_split`, `droop_tired`, `happy_arc`).

### Law 5 — Separated 52 px Pelvis Bridge, Clean Trouser Cuffs & Flat-Sole D-Profile Sneakers
- Left and right legs attach at `x = -26 * yaw_width_factor` and `x = +26 * yaw_width_factor` across a unified pelvis block (`rounded_rect`).
- Trouser strokes use `LINE_CAP_BUTT` and stop at `cuff_stop = 0.84..0.91` above the ankle so pant strokes never poke out below the flat-soled D-profile sneaker (`_draw_vp5_shoe`).

### Law 6 — Parametric `yaw_deg` (`-180°..+180°`) Turnaround & Virtual Lens `LOD 0–3`
- `pose["yaw_deg"]` smoothly rotates any character across:
  - `0°`: Symmetric Front View (`face_shift = 0`)
  - `30°`: Signature `Video Project 5` 3/4 Right View (`face_shift = +9 px`)
  - `85°–90°`: Side Profile (`far eye hidden, nose silhouetted outward, torso foreshortened by 0.65x`)
  - `180°`: Full Back View (`ears peeking out on both sides, full 2-tone back hair cascade draping over the neck, back torso panel`)
- Scale `UniversalCharacterRigV7(preset, scale=...)` according to virtual camera focal length:
  - `LOD 0 (24mm Wide)`: `scale = 0.55..0.75`
  - `LOD 1 (50mm Medium)`: `scale = 0.85..1.05`
  - `LOD 2 (85mm Bust)`: `scale = 1.25..1.55`
  - `LOD 3 (200mm Macro Close-Up)`: `scale = 2.00..2.40` (focusing on `hooded_sclera` eye darts, brow tilt, and mouth micro-expressions).

---

## 4. KurzLab `v6` Character Design & 30 FPS Spring-Damper Standard (Humanoid **&** Non-Humanoid)

> **Reference Implementation:** `scripts/kurzlab.py` (`KurzChar`, `Timeline`, `path_noodle`, `shaded_fill`, `warm_shade`, `smooth_closed`, `CHANNEL_GROUPS`).

Use the `KurzLab v6` rules below whenever designing **any** new character — whether **humanoid** (humans, doctors, athletes, elders, kids) or **non-humanoid** (stylized birds, microbes, immune cells, organs, robots, planets, animals, or mascots):

### A. Humanoid `KurzChar` Anatomy & Layering (`v6` Verified)
1. **Elongated Per-Character Face Shapes (`headH > headW`, `~1.08–1.18×` taller than wide) & Distinct Hairstyles:**
   - Never give every character the same wide circle/oval head or identical hair. Tune `headW`, `headH`, `head_n`, `cheek_bulge`, `jaw_taper`, `brow_taper`, and `hair_style` (`flowing_waves_clip`, `lush_wave`, `curly_cloud`, `spiky`, `hero_curl`, `wild_scientist`, `parted_neat`, `cap`, `bun`, `none`) per character so every archetype and pop-culture hero has an unmistakable silhouette.
2. **Short, Sturdy Neck Seated *Inside* the Collar:**
   - Use short, sturdy neck proportions (`neck = 8–10`, `neckW = 0.175–0.19 * headW`).
   - Always render in 3 layers: (a) recessed dark collar interior (`shirt_sh`) on the torso top, (b) the neck anchored down into the collar hole, and (c) a **curved front shirt neckline lip (`shirt`) overlapping the bottom front edge of the neck** so it never looks glued in front of the shirt.
3. **View-Dependent Sleeve & Arm Ordering (`turn`) & Sleeveless Vests:**
   - **Facing Front or Back (`abs(turn) <= 0.14`):** Render **both sleeves & upper arms BEHIND the torso** (if forearms are bent across the chest, render only the forearms/hands in front).
   - **Facing Sideways (`abs(turn) > 0.14`):** Render the far arm + far sleeve behind the torso; for the **near/opposite arm**, render the **arm BEFORE the sleeve** so the arm emerges cleanly from *inside* the sleeve cuff.
   - **Flush Tapered Rounded-Rectangle Bell Sleeves:** Keep the sleeve top thin and tucked smoothly inside the shoulder slope (`r0 = 0.42 * armW0`, `p0` recessed inside torso shoulder) and widen gently to `r1 = 0.70 * armW0` — zero protruding shoulder corner bumps or puffy balloon balls.
   - **Sleeveless / Vest Characters (`sleeve="none"`):** Characters wearing sleeveless vests or tanks must set `sleeve="none"` so no t-shirt sleeve cap renders over bare upper arms. Elastic/stretching limbs must match `c.s["armW1"]` at the forearm seam so there is no elbow step.
4. **Torso-Behind-Arm Chest Hook (`chest_fn`):**
   - Any chest emblem, tie, open-vest chest, collar, belt, or trunks (e.g., S-shield, bat-emblem, tie, open vest + sash) **MUST** render via `c.draw(ctx, p, chest_fn=...)` immediately after `draw_torso()` (and `draw_pelvis()` for `shorts`) and **before** `draw_neck()`, `draw_head()`, and near arms/sleeves. Never stamp chest graphics *after* `c.draw()`, or they will paint over the near arm/sleeve.
   - Shift chest emblems horizontally toward `+turn * 18` (`sp(turn * 18, 0.72)`) so they sit centered on the visible 3/4 chest rather than the spine centerline.
5. **Analytical 2-Bone Forward-Knee Walking IK (`leg_pts` + `hip_sep`):**
   - Never drive walking knees with raw angle offsets that can hyperextend backward or X-cross at the hips.
   - `KurzChar.leg_pts()` uses analytical 2-bone IK with `knee_dir = +1.0 if turn >= 0 else -1.0` and clamps `h = min(h_ik, h_max)` (`h_max = 5.0 + max(0, lift)*0.95 + max(0, crouch)*0.65 + kneeBend*0.55`) so planted stance legs stay tall and straight while lifted stride legs bend naturally forward, with 3/4 hip foreshortening (`hip_sep = 22.0 - 11.0 * min(1.0, abs(turn))`).
6. **Natural Prop-to-Hand Separation & Grip Alignment:**
   - When walking sideways with two props, place flat secondary props (papers/clipboard) in the **far hand (`wrR`)** extended slightly forward, and align the primary held tool (pen/beaker/scepter) to the **near hand grip** (`wrL + dirv(haL) * 6`) rotated by `math.radians(haL)` so props never float across wrists or cover the near forearm.
7. **Continuous Tapered Noodle Limbs (`path_noodle`) & Layered Shorts/Skirts:**
   - Build limbs as a single continuous non-self-intersecting closed contour (`path_noodle`) so elbows and knees never show winding holes.
   - When `pants_style == "shorts"` (e.g., athletic flared skirt/shorts), draw `draw_pelvis()` **after** `draw_leg()` and `draw_torso()` so the shorts cleanly overlap the waist and upper thighs.

### B. Designing Non-Humanoid Characters (Birds, Microbes, Organs, Robots, Mascots) in `KurzLab v6` Style
You can design **any** non-humanoid character in the exact same Kurzgesagt-inspired aesthetic using the exact primitives in `scripts/kurzlab.py`:
1. **1–2 Bold Graphic Base Volumes (`smooth_closed` / `ellipse` / `capsule`):**
   - Construct the body from smooth, lineless organic blobs (`smooth_closed`), teardrops, beans, or rounded squovals (e.g., teardrop bird body + crest tuft; lobed amoeba/macrophage cell; bean-shaped heart/kidney with `path_noodle` vessels; rounded-squoval robot body with `capsule` antennae). **Zero black outlines** and **zero cluttered small surface greebles**.
2. **Warm Saturated 2-Tone Cel Shading (`shaded_fill` + `warm_shade`):**
   - Never shade with muddy grey (`#808080`). Always shift shadows toward a warmer, deeper saturated hue (`warm_shade(base_col, 0.22–0.28)`) with consistent upper-left lighting (`light_off=(-9, -7)`).
3. **Expressive Kurzgesagt Face Grammar on Any Creature/Object:**
   - Give non-humanoids instant personality by placing clean dark-plum oval `bean` eyes or white `sclera` eyes (no anime sparkle dots), thick `capsule` brows (`browTilt`, `browL/R`), and a simple expressive mouth/beak/visor directly on the primary body/head mass.
   - Include `4–5 frame` natural blinks (`[0.40, 0.04, 0.04, 0.50, 0.90]`) and `2–3 frame` `lookX`/`lookY` eye-dart leads before major turns or jumps.
4. **30 FPS Second-Order Spring Dynamics (`Timeline` + `CHANNEL_GROUPS`):**
   - Drive every pose parameter (humanoid limbs OR non-humanoid wings, antennae, flagella, tentacles, hop/squash, and body tilt) through `Timeline` 2nd-order damped springs (`loco: 3.4 Hz, ζ=0.78`; `core: 3.2 Hz, ζ=0.68`; `arm/appendage: 4.0 Hz, ζ=0.62`; `face: 6.0 Hz, ζ=0.80`) plus continuous `breath`, `sway`, and `head_vel` secondary lag so non-humanoids move with the exact same fast-impulse + organic-settle fluidity at 30 FPS.
