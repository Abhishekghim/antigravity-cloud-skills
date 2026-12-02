# Prism Vector Studio — Complete Compendium of Forensic Analyses, Error Fixes & Universal Topic Adaptation Guide

This reference manual consolidates all forensic analyses, mathematical bug fixes, and universal scene-adaptation rules proven on **`youre_glowing_v1_seamless_continuous_9s.mp4`** so that **any future chat** can generate a video of identical quality on **any topic** from an uploaded narration audio file.

---

## Part 1: Universal Topic Adaptation Matrix (How to Stage Any Narration Topic)

When the user uploads a narration audio file on a new topic, map the script's sentences into **unbroken continuous scenes (`6s–12s` each)** using this pattern library:

| Topic Category | Opening Hook & Multi-Prop Environment (`Beat A`) | Physical Turn & In-Place Environment Interaction (`Beat B`) | In-Place State Reveal (`Beat C`) | Seamless Continuous Zoom + In-World Magnifying Callout (`Beat D`) | Purposeful Scene-Switch Cut (`Next Scene`) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **1. Human Body / Biology / Medicine** | Character (`protagonist_teal` or `doctor_scrubs`) walks into a warm room or clinic (`1.00x -> 1.08x`) with window, clock, bookshelf/cabinet, lamp, and anatomical poster. | Smooth dolly-in (`1.08x -> 1.58x`) as character turns `-138°` (3/4-Back) to flip a switch, unlock a cabinet, or pick up a medical instrument. | Camera eases back (`1.58x -> 1.16x`) as character turns to `0°` Front View with an in-place body aura or vascular/organ highlight. | Unbroken zoom (`1.16x -> 2.08x`) onto the character's raised hand, arm, or chest while `draw_magnifying_callout_bubble` blooms open showing cells, veins, or molecules! | Cut to Over-the-Shoulder (`+155°` Back View) mirror, X-ray screen, or microscope reveal. |
| **2. Brain / Psychology / Sleep / Memory** | Character walks into a cozy bedroom or study at night (`1.00x -> 1.08x`) with crescent-moon window, desk lamp, bookshelf, and wall clock. | Smooth dolly-in (`1.08x -> 1.55x`) as character turns `-138°` to turn off the desk lamp or touch a glowing brain model on the shelf. | Camera eases back (`1.55x -> 1.18x`) as character faces front (`0°`) with a glowing neural halo around their head. | Unbroken zoom (`1.18x -> 2.10x`) toward the character's temple while `draw_magnifying_callout_bubble` blooms open showing firing synapses, neurotransmitters, or proteins! | Cut to a split or Over-the-Shoulder dream/memory reflection scene. |
| **3. Physics / Space / Quantum / "What If..."** | Character (`protagonist_teal` or `scientist_white`) walks into a rich observatory/living room or city street (`1.00x -> 1.08x`) with telescope/Saturn poster, clock, and lamp. | Smooth dolly-in (`1.08x -> 1.58x`) as character turns `-138°` to pull a gravity/quantum dial or flip a lab switch on the wall. | Camera eases back (`1.58x -> 1.16x`) as the room/street transforms in-place (gravity shift, quantum wave field, or temperature change). | Unbroken zoom (`1.16x -> 2.08x`) onto the held object or hand while `draw_magnifying_callout_bubble` shows atomic lattices, photons, or wave-packets tunneling! | Cut to a wide planetary/street consequence or Over-the-Shoulder observation window. |
| **4. History / True Stories / Inventions** | Historical protagonist (`explorer_amber` or `specialist_indigo`) walks into a period study, hall, or workshop (`1.00x -> 1.08x`) with arched window, period clock, shelves, and lantern. | Smooth dolly-in (`1.08x -> 1.58x`) as protagonist turns `-138°` to lock a heavy door, unroll a map, or crank an invention on the workbench. | Camera eases back (`1.58x -> 1.16x`) as protagonist turns to `0°` Front View holding the key artifact or document. | Unbroken zoom (`1.16x -> 2.08x`) onto the artifact/mechanism in their hand while `draw_magnifying_callout_bubble` reveals the internal gears, seal, or map route! | Cut to Over-the-Shoulder crowd/tribunal reaction or aftermath scene. |

---

## Part 2: The 4 Joint & Anatomical Fixes (`1000048242.jpg` Red-Circle Diagnosis)

### 2.1 The Concave Shoulder Notch Bug & Exact Fix
* **Symptom in `1000048242.jpg`**: When a character stood in `0°` Front View with both arms open, a concave crescent notch appeared at the top of both shoulders where the sleeves met the torso, and the back sleeve showed a dark wedge against the chest.
* **Root Causes**:
  1. Closing the proximal shoulder root with `ctx.arc(..., start_ang - pi/2, start_ang + pi/2)` swept clockwise through `start_ang` (into the arm interior) instead of outward around `start_ang + pi`.
  2. Placing `sh_L` and `sh_R` too far outside the upper torso contour and coloring the back sleeve darker than `shirt_main`.
* **Exact Mathematical Fix (Built Into `SeamlessKurzRig` in `scripts/prism_universal_engine.py`)**:
  1. Pre-fill a solid circular deltoid socket ball at `pts[0]` (`sh_pt`) with radius `widths[0] * 0.56` (`w_sh = 52`).
  2. Sweep the shoulder cap outward from `start_ang + math.pi / 2.0` to `start_ang + 3.0 * math.pi / 2.0`.
  3. Anchor `sh_L` and `sh_R` at `x = ±44.0 * cos_y, y = -138.0 - breath * 4.0` inside a widened upper torso shoulder dome (`torso_top_w = lerp(94.0, 134.0, abs(cos_y))`).
  4. Use the **exact same unified `shirt_main` color** for the torso, left sleeve, and right sleeve.

### 2.2 Clipped Crew-Neck Collar, Unified Pelvis Block & Single-Color Hands
* **Clipped Collar & Hem**: Fill the torso Bezier path with `ctx.fill_preserve()`, call `ctx.clip()`, and draw the darker crew-neck collar pill (`collar_rgb`) and horizontal bottom sweater hem inside the clip mask.
* **Unified Pelvis Block**: Draw `rounded_rect(ctx, -pelvis_w * 0.5 + sin_y * 4.0, -18.0, pelvis_w, 56.0, 22.0)` in `pant_front` across both hip roots (`hip_L`, `hip_R`) before drawing the torso.
* **Single-Color Hands**: Render the wrist bridge, palm, and all 5 articulated fingers in a **single unified `skin_rgb`** prior to drawing the overlapping sleeve cuff (`w_wr = 27`).

---

## Part 3: Unbroken Intra-Scene Continuous Camera Zoom vs. Jarring Cuts

* **Core Rule**: Never perform a camera zoom and then immediately cut to a different framing inside the same room or sentence.
* **Implementation via `ContinuousCameraCurve` (`scripts/prism_universal_engine.py`)**:
  ```python
  cam = ContinuousCameraCurve(base_zoom=1.00, base_cx=510.0, base_cy=960.0)
  cam.add_beat(0, 46,   1.08, 535.0, 950.0)   # Beat A: Walk-In & 3/4 Turn
  cam.add_beat(46, 80,  1.58, 395.0, 1015.0)  # Beat B: Smooth Dolly-In as Character Turns to Prop
  cam.add_beat(84, 116, 1.16, 540.0, 955.0)   # Beat C: Smooth Ease-Back on In-Place Room Change
  cam.add_beat(136, 176, 2.04, 655.0, 930.0)  # Beat D: Unbroken Zoom onto Hand & Magnifying Inset
  cam.apply(ctx, f)
  ```
* Reserve hard cuts **strictly** for complete scene switches (such as cutting at `F216` / `7.20s` to the Over-the-Shoulder Mirror Scene).
