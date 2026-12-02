---
name: kurz-character-studio
description: >-
  Complete KurzLab v6 Character Design, Layering, Rigging & 30 FPS Animation Skill
  for creating ANY humanoid, stylized/pop-culture, or non-humanoid 2D vector character
  (and animating them in any direction, turnaround, prop interaction, walk, or stunt)
  in the Kurzgesagt / Video Project 5 aesthetic using Python + PyCairo.
---

# Kurz Character Studio (`kurzlab.py` v6.2)

Self-contained character creation and animation skill trained through iterative visual audits. Follow this exact **4-Step Workflow** and the **10 Unbreakable Laws** below before writing or delivering any character animation.

## Directory Layout
- `SKILL.md` — Core workflow, 10 Unbreakable Character & Layering Laws, and motion physics rules.
- `scripts/kurzlab.py` — Complete `KurzChar`, `Timeline`, `path_noodle`, `shaded_fill`, `warm_shade`, `smooth_closed`, and analytical 2-bone forward-knee IK engine.
- `references/CHARACTER_COOKBOOK.md` — Copy-pasteable recipes for Humanoid outfits, `chest_fn` emblems/buttons, hats/mustaches/beards, Non-Humanoid creatures/robots, prop-to-hand anchoring, and spring-damper / squash-stretch motion.

---

## Mandatory 4-Step Pre-Production & QA Workflow
Never jump straight from a prompt into a full video render. Always follow this order:
1. **Character Blueprint:** Define silhouette, proportions (`headH > headW`), hue-shifted 2-tone palette (`warm_shade`, never muddy grey), and unique features (hairstyle, hat, vest, beard, or non-humanoid body volumes).
2. **Layering & Attachment Check:** Map every accessory to its exact anchor (`chest_fn` for torso, `turn * 18` for face details, `arm_pts(sk, p, side)[2]` for held props, beard drawn *before* raised near arms).
3. **Zoomed-In Still & Turnaround Audit:** Render zoomed-in crops of `LEFT (-0.50)`, `FRONT (0.0)`, and `RIGHT (+0.50)` (and mid-turn frames) and inspect them visually via `read_file` **before** rendering video. Catch severed arms, off-center mustaches, floating props, or backward knees early.
4. **Motion & Physics Render:** Drive poses through 2nd-order damped springs (`spring_filter_series`), 2-frame overlapping forearm/head lag, volume-preserving squash & stretch (`sx = 1/sy`), and re-inspect key action frames via `read_file`.

---

## The 10 Unbreakable Character & Animation Laws

### 1. Elongated Per-Character Faces (`headH > headW`) & Distinct Silhouettes
- Never reuse one generic wide circle head. Tune `headW`, `headH` (`~1.08–1.22×` taller than wide), `head_n`, `cheek_bulge`, `jaw_taper`, and `hair_style` (`parted_neat`, `lush_wave`, `curly_cloud`, `spiky`, `hero_curl`, `wild_scientist`, `cap`, `bun`, `none`) per character.

### 2. Short Sturdy Neck Seated *Inside* the Collar
- Render in 3 layers: (a) recessed dark collar interior (`shirt_sh`), (b) neck anchored into the collar hole, and (c) front `shirt` neckline lip overlapping the bottom front edge of the neck.

### 3. View-Dependent Sleeve & Arm Ordering (`turn`) + Frontal Turn Rule
- **`abs(turn) <= 0.14` (Frontal/Back):** Both sleeves & upper arms render **behind** the torso; forearms raised across the chest (`abs(fa) > 75`) render **in front**.
  - *Turnaround Rule:* When a character holding a prop turns from side (`±0.50`) to front (`0.0`), bend `abs(fa) > 75` across the front torso so the forearm connects cleanly instead of looking severed behind the coat.
- **`abs(turn) > 0.14` (3/4 Sideways):** Far arm + sleeve render behind the torso; the **near arm renders BEFORE the flush tapered bell sleeve** (`r0 = 0.42 * armW0`, `r1 = 0.70 * armW0`) so the arm emerges from inside the cuff.
- **Sleeveless / Vests:** Set `sleeve="none"` (no t-shirt sleeve cap over bare skin) and match any elastic limb extension radius to `c.s["armW1"]`.

### 4. Torso-Behind-Arm Chest Hook (`chest_fn`)
- Chest emblems, ties, buttons, collars, belts, and open vests **MUST** render via `c.draw(ctx, p, chest_fn=...)` right after `draw_torso()` and **before** `draw_neck()`, `draw_head()`, and near arms/sleeves.
- Shift chest details horizontally by `ox = (p["turn"] + p["body_turn"] * 0.5) * 22.0` so they stay centered at `0` in `FRONT` and sit on the visible front chest in 3/4 views.

### 5. Face-Locked Accessories (`fx = turn * 18.0`) & Beards Behind Raised Arms
- Any mustache, scar, or face detail drawn in head space **MUST** offset horizontally by `fx = (p["turn"] + p["body_turn"] * 0.5) * 18.0` to stay directly under the nose and above the mouth across all `turn` angles.
- Long beards must render **before** raised near arms (`draw_arm_limb(..., back=False)` + `draw_tee_sleeve(..., is_near=True)` re-drawn after the beard if the arm raises across the chest).

### 6. Prop-to-Hand Anchoring (`arm_pts`)
- Never hardcode world `(x, y)` coordinates for held props (ropes, frying pans, staffs, pens, flasks). Always query `_, _, wr, ha, _ = char.arm_pts(sk, p, side)` and attach the prop directly to `wr` (and `wr + dirv(ha) * 6` for gripped tools). Place flat secondary props (papers/clipboards) in the far hand so they don't cover the near forearm.

### 7. Analytical 2-Bone Forward-Knee Walking IK (`leg_pts` + `hip_sep`)
- Use `KurzChar.leg_pts()` with `knee_dir = +1.0 if turn >= 0 else -1.0`, `h_max` stance straightness clamping, and `hip_sep = 22.0 - 11.0 * min(1.0, abs(turn))`. Zero backward-bending knees, zero hip X-crossing.

### 8. Symmetric Arm Orientation Across 180° Spins (`turn` Sign Flip)
- When spinning a character from `LEFT (-0.50)` through `FRONT (0.0)` to `RIGHT (+0.50)`, flip `uaL/uaR` cleanly across `0.0` (`arm_flip = -1.0 if turn < 0 else 1.0`) so arms never twist awkwardly mid-air.

### 9. Non-Humanoid & Creature Rigs (`smooth_closed` + `warm_shade`)
- Build any creature, robot, or mascot (birds, rats, spiders, frogs, robots, kaiju, molecules, orbs) from 1–2 bold lineless `smooth_closed` / `rrect` / `ellipse` volumes, `warm_shade` 2-tone cel shading (zero grey shadows), expressive `bean`/`sclera` faces, and spring-driven secondary parts (antennae, tails, wings).

### 10. Motion Physics: Springs, Overlapping Lag, Squash & Stretch, Grounded Shadows
- Filter keyframe channels through 2nd-order damped springs (`spring_filter_series` / `Timeline`), add `2–3 frame` overlapping lag on forearms (`faL/faR`) and head/brows, apply volume-preserving squash & stretch (`sx = 1.0 / sy`) on launches/impacts, and set `ground_shadow=(abs(body_rot) <= 1e-3)` during mid-air flips so the floor shadow stays on the ground.

### 11. Jointed Elbows (`path_jointed_limb`) & Behind-Body Shoulders (ZERO Macaroni Arms)
- Never use smooth quadratic macaroni arcs for human arms. `path_jointed_limb()` draws straight tapered upper arm -> tight rounded elbow fillet (`r >= w/2`) -> straight tapered forearm.
- In frontal views, BOTH upper arms & shoulders ALWAYS render behind the torso (only forearms with `abs(fa) > 75` cross in front). In 3/4 & side views, the FAR shoulder ALWAYS stays behind the torso (never pasted onto the front collarbone/neck).

### 12. Tailored Torso-Clipped Outfits (ZERO Flat Cardboard Chest Rectangles)
- Always clip vests, waistcoats, shirts, ties, bowties, and suit lapels inside `torso_pts` (`clip_torso()`) and use contoured A-line hems (`tailored_hem()`) below the pelvis — never draw unclipped `ctx.rectangle()` boxes over a torso. Keep neck base short (`rot(v2(0, 2.0))`) so ties and bowties sit 100% cleanly below the chin.

### 13. True 30 FPS Walk IK Parameters (`footL`, `footR`, `liftL`, `liftR`, `kneeBend`, `jump`)
- NEVER invent `legL`/`knL` keys (the rig ignores them, causing straight-leg sliding!). Always animate walking/running with `footL`, `footR`, `liftL`, `liftR`, `kneeBend`, `jump`, and `lean` (use `walk_ik()` from `toon2d/sprite_sheet_rig.py`) at **24–30 unique frames per stride** (packed into `6×6` UV sprite sheets for 3D compositing) and inspect a 6-frame walk strip via `read_file` before rendering video.
