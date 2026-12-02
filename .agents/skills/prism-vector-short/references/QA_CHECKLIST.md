# Prism Vector Studio — Quality Assurance & 8-Director Acceptance Checklist (`v3.0.0`)

Run these checks before and after rendering **every** Short.

## 0. Mandatory Pre-Production Gate (All 8 Directors)
- [ ] **8-Director Narration Plan Completed First (`specs/8_director_plan.md`):** Confirm that all 8 Directors (`1. Film`, `2. Creative`, `3. Art`, `4. Animation`, `5. Cinematography/DP`, `6. Technical`, `7. Story`, `8. Character`) have written their narration-aligned pre-production plan **before** any scene or frame was rendered.

## 1. Character & Anatomy Gates (Director 8 — Character Director & Director 4 — Animation Director)
- [ ] **Built with `UniversalCharacterRigV7` (`scripts/universal_character_engine.py`):** Every human character uses a `CharacterDNA` preset or custom dictionary — zero legacy 1D spine strokes or stacked `x=0` limbs.
- [ ] **Zero Balloon Shoulders (Split Upper-Sleeve / Forearm Layer Order):** Upper arms and drop-sleeve caps render behind/welded into the torso shoulder slope (`sh_x = ±0.38 * sh_w`) with a 2-tone underside shadow band on short sleeves — zero circular sleeve caps overlapping the front of the chest.
- [ ] **Unified `-x` 2-Tone Cel Shading:** Head crescent, neck, torso shadow panel, pelvis, and shadow leg all share `-x` as the shadow side and `+x` as the lit side.
- [ ] **Natural Low-Elbow Poses (`uarm_R_rot ≈ 74°..80°`):** Elbows sit naturally near the waist/ribcage and forearms pivot upward from the low elbow, keeping hands 100% inside the frame.
- [ ] **5-Mode `Video Project 5` Eyes & Zero Clown Blush Dots:** Zero glossy white anime catchlights inside pupils and zero circular red clown-blush patches on cheeks; eyes use `solid_bean`, `hooded_sclera`, `wide_sclera_split`, `droop_tired`, or `happy_arc`.
- [ ] **Separated 52 px Pelvis Bridge & Grounded Flat-Sole Sneakers:** Legs are separated across a unified pelvis block, pant cuffs terminate cleanly above the ankle, and flat-soled D-profile sneakers sit flush on the floor shadow.
- [ ] **Chest-Behind-Arm Layering (`chest_fn`) & Forward-Knee Walking IK:** Chest emblems, ties, collars, and open vests render via `chest_fn` **before** near arms/sleeves (never stamped on top of sleeves); walking legs use analytical 2-bone forward-knee IK (`leg_pts`) with zero backward knee bend or X-crossed hips; props align cleanly to hand grips without covering forearms.
- [ ] **High Limb-to-Background Contrast (`ΔLuma >= 18`):** Neither `pants_shd` nor `pants_lit` blends into the background card/wall color.

## 2. Cinematography, Environment & Story Gates (Director 1, 2, 3, 5 & 7)
- [ ] **4-Plane Parallax Environments:** Every scene has Far Sky/Backdrop (`0.15x`), Mid Architecture/Walls (`0.45x`), Active Stage (`1.00x`), and Foreground Framing (`1.35x`).
- [ ] **Continuous Intra-Scene Camera Flow (`24mm–200mm`):** Within a single scene/location, camera movement uses smooth continuous dolly/zoom transitions (`LOD 0 → LOD 3`) rather than jarring mid-sentence jump cuts.
- [ ] **Tilted Top Ribbon Banner & Bottom Context Pill:** Key historical/scientific headers use clean tilted (`-1.5°`) ribbon cards with high-contrast legibility and zero overlap with characters' faces.

## 3. Technical & Audio Gates (Director 6 — Technical Director)
- [ ] **Visual Contact Sheet Verification via `read_file`:** Both the character cast sheet (`assets/character_cast_sheet.jpg`) and the full-video keyframe contact sheet have been visually inspected via `read_file`.
- [ ] **Frame-Locked Stereo Foley (`±2 frames`):** Multi-layer stereo WAV foley (`~2.0 hits/sec`) is mixed cleanly under the narration track (`H.264 High@L4.1`, `1080×1920`, `30 FPS`, `AAC 192 kbps`).
