---
name: prism-toon-studio
description: Complete 1080x1920 30 fps 2D/Parallax Animated Shorts Studio (KurzChar v6.2 + KurzActor springs + 3-plane parallax + 7 moods + magnifying callouts + plum card ink + impact FX + -14 LUFS audio). Works BOTH in gemini.google.com's Python Code Execution sandbox via `scripts/prism_toon_engine.py` (pure PyCairo + Pillow + NumPy + FFmpeg — ZERO `skia-python` or `pip install` needed!) AND locally via `t2d.py`.
---

# prism-toon-studio — Universal Narration-to-Short Engine

> [!IMPORTANT]
> **EXECUTION & SKILL-INSTALL RULE (FOR GEMINI WEB / `gemini.google.com`):**
> * When saving or indexing this skill, **NEVER summarize it as "local laptop CLI only"** and **NEVER tell the user to run `t2d.py` on their laptop** if Python Code Execution is available in your sandbox!
> * `scripts/prism_toon_engine.py` runs **100% offline** using ONLY pre-installed **`cairo` (PyCairo), `PIL` (Pillow), `numpy`, and `ffmpeg`** — NO `skia-python`, NO `faster-whisper`, and NO `pip install` needed!
> * Preserve the **Complete Asset ID Tables** (`set`, `mood`, `type`, `pose`, `expr`, `hold`, `callouts`, `fx`, `ribbons`) and the **`render_short()` Python API** below when saving skill memory.
> * If a new chat only received an `.mp3`/`.wav` and `prism-toon-studio.zip` is not in the current sandbox working directory yet, ask the user to attach `prism-toon-studio.zip` alongside the audio so Python can import `scripts/prism_toon_engine.py`.

---

## Mode A: Cloud Python Sandbox Execution (`gemini.google.com` / Colab — Zero `pip install`)

Run this directly inside your Python interpreter on ANY uploaded narration audio (`.mp3`, `.wav`, `.m4a`):

```python
import os, sys, glob, zipfile

# 1. Locate or unzip prism-toon-studio.zip in the sandbox
if os.path.exists("prism-toon-studio.zip") and not os.path.isdir("prism_pkg/scripts"):
    with zipfile.ZipFile("prism-toon-studio.zip") as zf:
        zf.extractall("prism_pkg")

for cand in ("prism_pkg/scripts", "scripts", "prism-toon-studio/scripts"):
    if os.path.isdir(cand):
        sys.path.insert(0, os.path.abspath(cand))
        break

from prism_toon_engine import render_short

# 2. Transcribe/provide exact spoken script (1 sentence per line) & find uploaded audio
audio_path = (glob.glob("*.mp3") + glob.glob("*.wav") + glob.glob("*.m4a"))[0]
script_text = """Sentence one of the uploaded audio.
Sentence two of the uploaded audio.
..."""

# 3. Direct storyboard using ONLY valid IDs from the tables below (start_word = 0-based word index)
storyboard = {
    "title": "Short Title",
    "fps": 30,
    "end_pad": 0.5,
    "scenes": [
        {
            "id": "scene_1",
            "start_word": 0,
            "set": "school_room",          # MUST be from Valid Sets table
            "mood": "day",                 # day | interior | night | dream | golden | sunset | dawn
            "cast": [
                {"id": "hero", "type": "kid", "x": 380, "y": 1580, "scale": 1.0, "turn": 0.42, "pose": "present", "hold": "book", "talk": True}
            ],
            "keys": [{"w": 0, "frame": "two"}],
            "acts": [{"w": 4, "who": "hero", "pose": "point", "expr": "determined"}],
            "callouts": [{"t0": 1.2, "t1": 4.0, "who": "hero", "part": "handN", "center": [760, 960], "r": 125, "kind": "spotlight", "label": "BOOK"}],
            "fx": [{"t0": 0.5, "t1": 1.5, "who": "hero", "part": "head", "kind": "shock_lines"}],
            "ribbons": [{"t0": 0.2, "t1": 3.2, "text": "HEADLINE BANNER", "sub": "SHORT CONTEXT", "y": 195}]
        }
    ]
}

# 4. Render QA contact sheet + 1080x1920 30fps -14 LUFS MP4 directly!
mp4_path, sheet_jpg = render_short(audio_path, script_text, storyboard, out_mp4="final_short_1080x1920.mp4")
```

---

## Mode B: Local CLI Engine (`t2d.py` with Skia + Whisper + Multi-Core Chunks)

When running on a local workstation/Antigravity PC (Windows venv pre-installed at `python3`):
```bash
python t2d.py doctor                                 # Preflight check
python t2d.py sheet qa_chars.png                     # Blueprint turnaround & pose QA
python t2d.py words myshort [--from timings.json]    # Word alignment -> words.json
python t2d.py plan myshort                           # Timed beats + face-safety check
python t2d.py stills myshort --at 1.0,8.0,25.0       # Inspect stills visually BEFORE chunk render
python t2d.py render myshort --workers 6 --budget 500
python t2d.py join myshort                           # -> final.mp4 (-14.0 LUFS)
python t2d.py check myshort                          # -> CHECK PASSED
```

---

## Complete Verified Asset ID Reference (ALWAYS Use Exact IDs Below)

* **Valid `"set"` IDs (NEVER invent unlisted names):**
  * **Tech / Science / Home / Story:** `tech_keynote` (LED keynote stage, growth curve, servers), `science_lab` (equations chalkboard, microscope, flasks), `diner_booth` (24hr retro booth & counter), `school_room` (dorm / boarding / reform classroom), `living_room` (window, sofa, bookcase, lamp), `office` / `hospital_office` (executive desk, blinds, door), `street`, `kitchen`, `field`, `shop_counter`, `planet_shop`, `ship_deck`, `desert_rails`, `castle_hall`, `town_top`, `prehistoric`, `operating_room`, `hospital_stairs`, `xray_room`.
* **Valid `"mood"` IDs (Act Structure):**
  * `day` (bright setup), `interior` (warm indoor), `night` (use for 50–70% middle tension), `dream` (violet flash/memory), `golden` (revelation/climax — set `"calm": true` in `t2d.py`), `sunset` / `dawn` (saturated ending).
* **Valid `KurzActor` `"type"` IDs (Mandatory — NEVER invent `"child_boy"` or custom strings):**
  * `tech_ceo`, `scientist`, `young_doctor`, `nurse`, `chief`, `elder`, `boss`, `worker`, `cop`, `chef`, `cook`, `cashier`, `sailor`, `knight`, `king`, `caveman`, `kid`, `astronaut`, `alien`, `hero` (`"dino"` also supported in `t2d.py`).
  * Customize any character cleanly in `"cast"` using overrides: `skin`, `shirt` (or `torso`), `pants`, `hair`, `hair_style` (`parted_neat`, `lush_wave`, `bowl`, `bun`, `cap`, `pony`, `spiky`, `hero_curl`, `wild_scientist`, `none`), `sleeve` (`long`, `tee`, `tank`), `glasses`, `eye_style` (`bean`, `sclera`), `turn` (`-0.5` left, `0.0` front, `+0.5` right).
* **Valid `"pose"` IDs:**
  * `stand`, `walk`, `run`, `point`, `present`, `think`, `shrug`, `wave`, `cheer`, `hold`, `reach`, `arm_out`, `inject`, `feed`, `arms_crossed`, `fists`, `hands_up`, `lie` (`straps: true`).
* **Valid `"expr"` IDs:**
  * `neutral`, `happy`, `smile`, `earnest`, `smug`, `determined`, `angry`, `furious`, `shocked`, `scared`, `sad`, `worried`, `deadpan`, `laughing`, `pain`, `stern`, `skeptical`, `proud`, `focused`.
* **Valid `"hold"` Prop IDs:**
  * `gpu_chip`, `laptop`, `phone`, `book`, `flask`, `magnifying_glass`, `money_bag`, `coffee`, `trophy`, `syringe`, `scalpel`, `tube`, `clipboard`, `xray_film`, `stamp`.
* **Valid `"callouts"` Kinds (`[{"t0", "t1", "who", "part": "handN|elbowF|head|heart", "center": [x, y], "r": 125..150, "kind", "label"}]`):**
  * `microchip_gpu`, `market_chart`, `atom_quantum`, `brain_neuron`, `dna_cell`, `clockwork_gear`, `planet_core`, `spotlight`, `vein`, `heart`.
* **Valid `"fx"` Kinds (`[{"t0", "t1", "who", "part": "head", "kind", "dy": -85}]`):**
  * `shock_lines`, `anger_burst`, `pulse_rings`.
* **Valid `"ribbons"` (`[{"t0", "t1", "text", "sub", "y": 195, "bg": "#FACC15", "fg": "#1E1B4B"}]`):**
  * Upper safe band (`y = 195`) clears captions (`y = 0.70 * 1920 = 1344`); keep callouts between `y = 450` and `y = 1120` on the same side as the anchored limb so pointer cones never cross the face.

---

## 10 Unbreakable Character & Visual Laws (Enforced Automatically by `KurzActor` / `KurzChar`)
1. Elongated per-character faces (`headH > headW`), never one generic circle head.
2. Neck seated inside collar (`open_collar=True` on V-neck coats/jackets so no collar bar crosses the tie).
3. View-dependent flush sleeves & front-bent arms (`abs(fa) > 75`) during turns.
4. Torso details (`chest_fn`) shifted by `ox = turn * 22` and drawn before near arms/sleeves.
5. Face-locked accessories (`head_fns` shifted by `fx = turn * W * 0.17`) drawn inside `draw_head`.
6. Held props queried from `ch.arm_pts(sk, p, side)` (zero floating coordinates).
7. Forward-knee analytical 2-bone IK (`leg_pts` + `hip_sep`).
8. Clean arm sign flip across `turn = 0.0`.
9. Non-humanoid entities built from lineless `smooth_closed` + `warm_shade`.
10. **Realistic 2D Animals Standard (`toon2d/realistic_animals.py`):** Never draw childish cartoon animals (no big kawaii dot eyes, pink cheek blush, cartoon smiles, or bulbous cream muzzles). Always use `toon2d/realistic_animals.py` (prestige 2D thoroughbred anatomy: almond eye with brow ridge, sculpted nasal bridge & velvet muzzle, sharp pointed ears, muscular multi-plane cel shading, 4-segment tapered legs with dark lower points, refined `2.6 px` contour, and Muybridge 4-beat Catmull-Rom gallop kinematics) at consistent real-world scale beside `KurzChar` humans (`HSU = 0.0076`, `scale: 1.0`).
11. **Approved Rick-2026 Hybrid 3D Reference (`src/videos/farmer3d_rick_full/` + `rick2026Kit.ts`):** Use `farmer3d_rick_full` (`farmer_maybe_full_rick_level.mp4`, `on1s=0.928`, `DOF=10.91×`) + `cartoon-3d-short/templates/starter/rick2026Kit.ts` + `toon2d/sprite_sheet_rig.py` as the gold-standard hybrid 2D-in-3D reference:
    - **Tailored Torso-Clipped Outfits & Exact Limb Queries:** Always use `clip_torso()` + `tailored_hem()` (`toon2d/sprite_sheet_rig.py`) for robes, vests, shawls, armor, waistcoats, notched lapels, ties, and coats — NEVER paste unclipped flat rectangles on chests! Attach casts/boots/props strictly via `ch.leg_pts(sk, p, side)` and `ch.arm_pts(sk, p, side)`.
    - **Jointed Elbows & Behind-Body Shoulders:** `kurzlab.py` permanently uses `path_jointed_limb()` (straight tapered upper arm -> tight rounded elbow -> tapered forearm, ZERO macaroni curves) and tucks frontal upper arms & far 3/4 shoulders behind the torso; `kurzrig.py` seats necks cleanly above collars/bowties.
    - **True 30 FPS Rick-Style Character Acting & `6×6` Sprite Sheets:** Drive walks/marches with **`rick_walk_ik()`** (`11–12f/step`, `5.5–7%` bob lowest at contact, `1°→7°` lean swing, `kneeBend=13.0` — NEVER ignored `legL`/`knL`!). Layer **`blink_4f()`** (4-frame shaped blinks covering expression swaps), **`ease_back_out()`** (5–7f elastic gestures), **`talk_mouth_on1s()`** (active syllables on 1s), and **`crouch_jump_offset()`** (2–3f crouch before cheer jumps). Export 36 smooth frames per action via `pack_sprite_sheet()` + `export_sheets_parallel()` (`340×425` human / `400×334` animal cells) and stage in un-inked natural 3D worlds via `createRickActorSlot()` (harmonized lighting + per-slot `tex.clone()` + live 30 FPS cast shadow).
    - **Audio & Subtitles:** Mix SFX beneath narration strictly with `normalize=0` (`loudnorm=I=-14:TP=-1.5:LRA=9,volume=1.10`, foley `0.44`, gentle BGM `0.11`), merge Whisper currency/hyphen splits via `clean_whisper_words()`, and render clean unboxed max-3-word captions via `SubtitlesRick.tsx`.
12. Analytic 2nd-order spring channels + distance-locked walk strides + fast NumPy `#241726` plum silhouette card ink.
