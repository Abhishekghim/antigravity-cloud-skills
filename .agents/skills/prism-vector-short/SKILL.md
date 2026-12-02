---
name: prism-vector-short
description: Direct and render 2D educational animated Shorts (1080x1920 vertical 9:16, 30 FPS) on ANY topic from ANY uploaded narration audio file using KurzLab v6 (`KurzChar` / `SeamlessKurzRig`) and Unbroken Continuous Camera Zooms.
---
# Prism Vector Short — Universal Narration-to-Short Engine (KurzLab v6)

> [!CAUTION]
> **MANDATORY CHARACTER ENGINE RULE:** For ALL human/humanoid characters, you **MUST** import `KurzChar` from `scripts/kurzlab.py` (or `SeamlessKurzRig` from `scripts/prism_universal_engine.py`, which wraps `KurzChar`). **NEVER** write custom round-head/stick-limb character rigs from scratch and **NEVER** use legacy `UniversalCharacterRigV7` or `DaveRig`. Read `references/CHARACTER_COOKBOOK.md` first.

A complete, topic-agnostic 2D vector animation production system in Python (`PyCairo` + `Pillow` + `NumPy` + `FFmpeg`) that turns **any uploaded voice-over narration audio on any topic** (science, biology, medicine, physics, space, history, psychology, or "What If..." explainers) into a `1080x1920` (`30 FPS`) vertical animated Short with the exact visual polish, welded character joints, and unbroken continuous camera choreography of `youre_glowing_v1_seamless_continuous_9s.mp4`.

## When to Use

- The user uploads or provides a narration audio file (`.mp3`, `.wav`, `.m4a`) on **any topic** and asks to animate a 2D educational Short.
- The user asks for a video in the style of `youre_glowing_v1_seamless_continuous_9s.mp4`, a Kurzgesagt-inspired Short, or a Prism Vector Studio production.

## Bundled Files in This Skill Package

- `SKILL.md`: Universal production workflow combining Continuous Camera/Multi-Prop Direction with the KurzLab v6 Character System.
- `scripts/kurzlab.py`: **Primary Character Engine (`KurzChar`, `Timeline`, `path_noodle`, `shaded_fill`, `warm_shade`, `smooth_closed`)** â€” elongated per-character faces (`headH > headW`), 9 distinct hairstyles, neck-inside-collar lip, view-dependent flush sleeves / `sleeve="none"`, `chest_fn` torso-behind-arm hook, `arm_pts` prop anchoring, and analytical 2-bone forward-knee IK (`leg_pts` + `hip_sep`).
- `scripts/prism_universal_engine.py`: The **Universal Topic-Agnostic Toolkit** (`analyze_narration_audio`, `ContinuousCameraCurve`, `SeamlessKurzRig` powered by `KurzChar`, `spring_filter_series`, `draw_magnifying_callout_bubble`, `draw_tilted_ribbon`, `draw_wave_packet`).
- `references/CHARACTER_COOKBOOK.md`: Copy-pasteable recipes for custom humanoid outfits, `chest_fn`, face-locked mustaches/beards (`fx = turn * 18`), prop-to-hand anchoring, non-humanoid rigs, and spring/squash-stretch physics.
- `references/forensic_analyses_and_fixes_compendium.md`: Continuous camera zooms, magnifying callouts, and the **Universal Topic Adaptation Matrix**.

## Step-by-Step Workflow for Any Uploaded Narration on Any Topic

### Step 1: Analyze the Uploaded Narration Audio & Group Into Continuous Scenes

1. Call `analyze_narration_audio(audio_path)` from `scripts/prism_universal_engine.py` to obtain:
   - `duration_s` and `total_frames` (`int(round(duration_s * 30))`).
   - `frame_env`: Normalized per-frame (`30 FPS`) vocal RMS energy envelope (`0.0..1.0`) to drive automatic syllable-accurate mouth opening (`mouth_open = 0.14 + 0.32 * frame_env[f]`).
   - `silences`: Exact `(start_s, end_s, dur_s)` phrase-boundary pauses (`>= 120ms` below `-36 dB`).
2. **Continuous Scene Grouping Rule (Eliminates Excessive Cuts)**:
   - Never cut every 2 seconds or cut in the middle of a zoom!
   - Group consecutive sentences that take place in the **same physical setting or stage** into **one unbroken continuous scene** (`6.0sâ€“12.0s` long) containing 3 to 4 internal acting & camera beats (`Beat A -> Beat B -> Beat C -> Beat D`).
   - Reserve hard cuts **strictly** for complete location changes or major narrative twists (e.g. switching from a living room/lab/street to a mirror, X-ray room, or outer space).

### Step 2: Adapt Environments, Characters & Visual Metaphors to the Topic

Use `SeamlessKurzRig`, `ContinuousCameraCurve`, `draw_magnifying_callout_bubble`, and `draw_tilted_ribbon` from `scripts/prism_universal_engine.py` to stage the specific topic of the narration:

1. **Choose or Customize Character Role Palettes (`SeamlessKurzRig`)**:
   - Pass `role="protagonist_teal"` (everyday/curious explainer), `"scientist_white"` (lab researcher/chemist), `"doctor_scrubs"` (medical/surgical topic), `"explorer_amber"` (history/geography/outdoor), `"specialist_indigo"` (authority/academic), or pass a custom `palette={...}` dict matching the characters in the script.
2. **Build Rich Multi-Prop Topic Environments (Never Use Flat Solid Backgrounds)**:
   - Every location must have a multi-stop wall/sky gradient, floor/ground plane with baseboard or horizon, and **5 to 7 topic-specific background/midground props** (e.g., for a home/psychology topic: window with moon/stars, Saturn poster, ticking clock, bookcase, swaying plant, floor lamp, wall switch; for a lab/medical topic: arched window, glass specimen cabinet, surgical lamp cone, instrument tray, bubbling flasks, wall chart; for a city/physics topic: skyline, suspension bridge, trees, streetlamp, sidewalk).
   - Make the character **physically interact** with the environment (walking in, turning `-138 deg` to flip a switch, pull a lever, unlock a cabinet, or pick up an instrument) so environmental state changes (`dark_u`, `state_u`) happen **in-place** without a camera cut!
3. **Show Microscopic / Internal Mechanisms via In-World Magnifying Callouts (`draw_magnifying_callout_bubble`)**:
   - Whenever the narration explains a hidden cellular, molecular, anatomical, or mechanical process (e.g., skin emitting biophotons, a virus entering a neuron, a catheter inside a vein, electrons tunneling through a barrier), do **not** cut away to a rectangular dashboard box.
   - Instead, have the character raise their hand or hold the object in the room, execute a **seamless continuous camera zoom** (`1.16x -> 2.08x`) onto the character's hand/body, and bloom a circular magnifying inset (`draw_magnifying_callout_bubble`) with a pointer cone right beside their hand!

### Step 3: Enforce the Character & Direction Laws (`kurzlab.py` + `ContinuousCameraCurve`)

1. **KurzLab v6 Character Model (`KurzChar` / `SeamlessKurzRig`):**
   - **Elongated Per-Character Faces (`headH > headW`) & Distinct Hairstyles:** Never use a single generic round head. Tune `headW`, `headH`, `head_n`, `cheek_bulge`, `jaw_taper`, and `hair_style` per character.
   - **Neck Seated Inside Collar & View-Dependent Flush Sleeves:** Neck renders inside the dark `shirt_sh` collar hole under a front `shirt` lip. Frontal/back (`abs(turn) <= 0.14`) keeps sleeves behind torso (if holding a prop in front, bend `abs(fa) > 75` across front so the forearm never looks severed); 3/4 sideways renders near arm before flush bell sleeve; sleeveless vests/tanks set `sleeve="none"`.
   - **Torso-Behind-Arm `chest_fn` & Face-Locked Accessories:** Chest emblems, ties, buttons, and open vests render via `chest_fn` shifted by `ox = turn * 22.0` **before** near arms; mustaches/scars shift by `fx = turn * 18.0`; beards render **before** raised near arms.
   - **Prop-to-Hand Anchoring (`arm_pts`) & Forward-Knee IK (`leg_pts`):** Anchor held props directly to `char.arm_pts(sk, p, side)[2]` (`wr`), and use `leg_pts` + `hip_sep` for walk/run cycles.
   - **Non-Humanoid Rigs (`smooth_closed` + `warm_shade`):** Build creatures, robots, and molecules from lineless `smooth_closed` volumes + `warm_shade` cel shading + `bean`/`sclera` faces.
   - **Springs, Overlapping Lag & Squash/Stretch:** Filter channels through `spring_filter_series`, add 2-frame lag on forearms/brows, and apply volume-preserving squash & stretch (`sx = 1/sy`) on launches/impacts.
2. **Pre-Render Zoomed-In QA (`LEFT / FRONT / RIGHT`):** Always inspect zoomed-in stills of key poses & turnarounds before rendering full video.
3. **Unbroken Intra-Scene Continuous Camera Curve (`ContinuousCameraCurve`):** Chain all camera moves (`Walk-In` -> `Dolly-In on Turn` -> `Ease-Back` -> `Seamless Zoom onto Hand & Magnifying Inset`) into one `ContinuousCameraCurve`.
4. **Elastic Tilted Ribbon Banners (`draw_tilted_ribbon`):** Highlight key narration punchlines with `-3.0 deg` to `-4.5 deg` tilted rounded ribbons using `ease_out_back`.

