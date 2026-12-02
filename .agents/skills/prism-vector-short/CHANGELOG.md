# Changelog — `prism-vector-short`

## v3.2.0 — 2026-11-16
- **18-Character Walk-Cycle IK, Chest-Behind-Arm Layering (`chest_fn`), & Prop Grip Refinements:**
  - Upgraded `scripts/kurzlab.py` (`KurzChar.draw(ctx, p, chest_fn=None)`) so chest emblems, ties, collars, belts, and open vests render right after `draw_torso` and **before** `draw_neck` and near arms/sleeves, preventing chest details from overlapping sleeves/arms.
  - Added **analytical 2-bone forward-knee walking IK** (`leg_pts` with `knee_dir` and `h_max` stance straightness clamp) and **3/4 hip foreshortening** (`hip_sep`), eliminating backward-bending knees and hip X-crossing during walk cycles.
  - Added 4 distinct stylized hairstyles (`spiky`, `hero_curl`, `wild_scientist`, `parted_neat`) and `sleeve="none"` support for sleeveless vests (e.g., Luffy) with seamless `armW1`-matched elastic limb extensions.
  - Documented chest-behind-arm `chest_fn` layering, `sp(turn * 18, 0.72)` 3/4 chest centering, forward-knee IK, and far-hand/near-grip prop separation in `references/RIG_SYSTEM.md` and `references/QA_CHECKLIST.md`.

## v3.1.0 — 2026-11-15
- **KurzLab `v6` Verified Character Design & 30 FPS Spring-Damper Animation System (Humanoid + Non-Humanoid):**
  - Added `scripts/kurzlab.py` (`KurzChar`, `Timeline`, `path_noodle`, `shaded_fill`, `warm_shade`, `smooth_closed`) directly verified side-by-side against `Video Project 5.mp4` across 5 archetypes (`Aria`, `Oma Martha`, `Mateo`, `Toby`, `Zara`) and 9-second 30 FPS animation clips.
  - Updated `references/RIG_SYSTEM.md` (`Section 4`) and `SKILL.md` with:
    1. **Elongated per-character face shapes** (`headH > headW`, `head_n`, `cheek_bulge`, `jaw_taper`, `brow_taper`).
    2. **Neck-inside-collar layering** (`shirt_sh` recessed collar hole + short sturdy neck + front `shirt` neckline lip).
    3. **View-dependent sleeve ordering & flush bell sleeves** (frontal/back sleeves behind torso; sideways near-arm before flush tapered rounded-rectangle sleeve with zero shoulder corner bumps).
    4. **Non-humanoid character design recipe** (birds, microbes, organs, robots, mascots) built from lineless `smooth_closed` / `path_noodle` volumes, `warm_shade` 2-tone cel shading, expressive `bean`/`sclera` faces, and `Timeline` 2nd-order spring-damper 30 FPS motion.

## v3.0.0 — 2026-11-15
- **Mandatory 8-Director Pre-Production Planning Gate + Universal Parameterized Character Asset Engine (`V7.1`) + Gemini Share (`BwhHJixdvyoO`) Synthesis:**
  - **Enforced Mandatory 8-Director Pre-Production Rule in `SKILL.md`, `QA_CHECKLIST.md`, and `templates/animation_spec.template.json`:** All 8 specialized Directors (`1. Film Director`, `2. Creative Director`, `3. Art Director`, `4. Animation Director`, `5. Cinematography/DP Director`, `6. Technical Director`, `7. Story Director`, `8. Character Director`) MUST first plan according to the narration (`specs/8_director_plan.md` & `specs/animation_spec.json`) before creating or rendering any assets or frames.
  - **Added `scripts/universal_character_engine.py` (`UniversalCharacterRigV7` + `CHARACTER_DNA_PRESETS`):**
    - Directly reverse-engineered from the 12 character archetypes in `Video Project 5.mp4` (`vp5_12_character_archetypes_hi_res.jpg`) and combined with Gemini Web's best turnaround/shoulder-weld lessons (`Turns 14–21`).
    - Replaced 1D vertical torso strokes and balloon shoulder caps with a **sculpted 2D drop-shoulder torso** and **split upper-sleeve / forearm layer order** (upper arms and flared drop-sleeve caps with 2-tone underside shadows render behind/welded into the torso shoulder slope; forearms and hands render in front of the torso).
    - Unified `-x` 2-tone cel shading across head, neck, torso, sleeves, pelvis, and legs, with mandatory `ΔLuma >= 18` limb-to-background contrast.
    - Implemented the **5-mode `Video Project 5` eye & upper-eyelid hood grammar** (`solid_bean`, `hooded_sclera`, `wide_sclera_split`, `droop_tired`, `happy_arc`) with **zero glossy anime catchlights** and **zero circular red clown-blush patches**.
    - Added **8 ready-to-use character presets** (`vp5_purple_woman`, `vp5_green_hoodie_guy`, `vp5_yellow_shirt_man`, `vp5_elderly_grandfather`, `vp5_redhead_athlete`, `vp5_cap_shopper`, `forssmann_doctor_1929`, `ditzen_nurse_1929`) plus universal `CharacterDNA` parameterization for creating any new character in future Shorts.
    - Added **parametric `yaw_deg` (`-180°..+180°`) 360° turnaround** (`0° Front`, `30° 3/4-Right`, `85°–90° Side Profile`, `180° Full Back` with cascading back hair) and **virtual focal-length `LOD 0–3` (`24mm–200mm`)** scaling.
  - **Upgraded `references/STYLE_BIBLE.md` (`v3.0.0`):** Added Continuous Intra-Scene Unbroken Camera Zoom rules (`24mm–200mm` dolly/zoom vs. jarring mid-sentence cuts) and Tilted Kurzgesagt Top Ribbon Banners + Bottom Context Pills.

## v2.0.0 — 2026-11-15
- **20-Short Kurzgesagt Directorial Audit (`43,007` frames @ 30 FPS) & `Video Project 5` Upgrade:**
  - Added executable reference rendering engine `scripts/prism_director_engine.py` (`DaveRigV6` + 4-plane urban environment + in-place X-ray vascular/skeletal overlay + diegetic `+100G` chevron HUD + procedural multi-layer foley).
  - Upgraded character anatomy in `references/RIG_SYSTEM.md`: wide squoval pebble head (`W:H = 1.15:1`), solid dark-plum vertical-capsule eyes (zero glossy anime catchlights; white sclera reserved for extreme shock), lineless vertical coral pill nose, thick `7.5 px` capsule brows, 2-layer Bezier cloud-lobe hair, single-path seamless rubber-hose limbs (zero elbow/knee joint discs), and chunky 4-digit cartoon hands.
  - Upgraded environmental & color rules in `references/STYLE_BIBLE.md` and `references/QA_CHECKLIST.md` (`HSV S >= 0.70`, 4-plane architectural/organic detail, `4–6 frame` blinks, `2–3 frame` eye-dart lead, `±1.5 px` strain tremor).
  - Removed temporary `Video Project 5.mp4` copy from the skill root directory to keep the skill package lightweight and clean.

## v1.0.0 — 2026-11-14
- Initial creation of the living `prism-vector-short` skill in `.agents/skills/prism-vector-short/`.
