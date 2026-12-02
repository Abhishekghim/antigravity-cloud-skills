# `@RicksClips3000` — Canonical 10-Short 30 FPS Benchmark & 8-Director Audit Standard

> [!IMPORTANT]
> **Mandatory Back-and-Forth Gate:** Before delivering ANY animated preview or full Short, audit BOTH source code (`world*.ts`, `story*.ts`) AND the rendered MP4 against all 8 Directors below using `scripts/audit_8director_mp4.py`. Loop back to fix and re-audit until **all 8 Directors PASS**.

---

## 1. Dataset: 10 Most Recent `@RicksClips3000` Shorts (Decoded at True 30 FPS) + Our Verified Benchmarks

| # | Video ID & Title | Upload | Views | Dur | Shots | Median Shot | Mean Luma | Mean Sat | Intra-Motion (`ΔRGB/f`) | On-1s Score | Status |
|---|---|---|---|---:|---:|---:|---:|---:|---:|---:|---|
| 01 | *Why Astronauts Can't Flush in Space* (`NpRAk-5VKlo`) | 2026-11-22 | 0.78M | 61.2s | 13 | 2.13s | 0.240 | 0.543 | 8.65 | 0.923 | Ref |
| 02 | *The Prisoner Who Tunneled Into a Bank* (`7dGWuCeZ8Ic`) | 2026-11-20 | 1.11M | 55.3s | 5 | 11.23s* | 0.396 | 0.389 | 9.62 | 0.938 | Ref |
| 03 | *Why Samurai Feared The Flying Thunder* (`R-mWVMM-LAs`) | 2026-11-17 | 1.68M | 59.1s | 11 | 3.30s | 0.372 | 0.372 | 5.69 | 0.909 | Ref |
| 04 | *The Instinct That Makes You Crash* (`aD73kaL_PtY`) | 2026-11-15 | 12.29M | 59.4s | 19 | 2.77s | 0.407 | 0.296 | 8.51 | 0.901 | Ref |
| 05 | *How Mine Salting Worked* (`TRUkQ1wbV2E`) | 2026-11-13 | 7.41M | 61.1s | 20 | 2.15s | 0.350 | 0.544 | 9.34 | 0.899 | Ref |
| 06 | *How One Cart Stopped an Entire Army* (`i4hYq1oSXTg`) | 2026-11-11 | 10.04M | 66.8s | 2 | 33.41s* | 0.447 | 0.340 | 11.46 | 0.939 | Ref |
| 07 | *Why Drivers Started Filming The Road* (`e9NoHjAXYIY`) | 2026-11-08 | 5.29M | 62.2s | 11 | 3.13s | 0.437 | 0.420 | 6.70 | 0.916 | Ref |
| 08 | *This Shape Saved Roller Coasters* (`QlDPMzGmYac`) | 2026-11-06 | 13.88M | 63.2s | 4 | 16.15s* | 0.337 | 0.483 | 10.15 | 0.945 | Ref |
| 09 | *The Pink Prison Cell Experiment* (`HxqtHI62otM`) | 2026-11-04 | 11.86M | 65.2s | 9 | 3.40s | 0.563 | 0.378 | 8.25 | 0.913 | Ref |
| 10 | *Why Perfect Railroads Don't Work* (`7xS87iActkU`) | 2026-11-01 | 31.95M | 65.2s | 5 | 3.70s* | 0.459 | 0.497 | 12.29 | 0.939 | Ref |
| **AVG** | **Rick 10-Short Benchmark (2026)** | — | **9.6M avg** | **61.9s** | **9.9** | **3.35s** | **0.401** | **0.426** | **9.07** | **0.922** | **Target** |
| **FAIL** | `franklin_vs_doom_rick_level.mp4` (V1 lesson) | v1 | — | 70.8s | 13 | 5.13s | 0.473 | 0.444 | **1.79** | 0.904† | **FAIL (5/8)** |
| **PASS** | `farmer_maybe_full_rick_level.mp4` (Outdoor Gold) | v1-gold | — | 62.9s | 14 | 4.20s | 0.487 | 0.441 | 4.60 | **0.928** | **PASS** |
| **PASS** | **`franklin_vs_doom_v2_rick_level.mp4` (Multi-Zone V2 Gold)** | **v2-gold** | — | **70.8s** | **27** | **2.50s** | **0.443** | **0.521** | **6.10** *(p90 11.36)* | **0.941** | **PASS (8/8)** |

*\*Longer single-shot averages in Shorts #02, #06, #08, #10 are continuous 3D camera flights sweeping across multiple world zones inside one unified 3D environment.*
*†V1's `0.904` on-1s score was falsely masked by gentle camera drift while actual 2D sprites stepped at 4–17 FPS and froze for 2–5s via `Math.min(35, ...)`. NEVER trust global `on1s` without auditing `world*.ts` sprite stepping + a live `+0f..+5f` strip!*

---

## 2. The 8-Director Forensic Rubric & Pass/Fail Gates

### Director 1 — Worldbuilding & Terrain Architect
- **What Rick Does (2026):** Sculpted multi-tier terrain (never a flat pancake plane), dense 3D instanced grass fields or urban craters/rubble mounds, organic sculpted trees with painted alpha canopies, beveled furniture, framed 3D windows/shelves, and storytelling clutter grounding every square meter.
- **Anti-Pattern Caught in V1:** Flat ground planes with scattered rocks, sharp bare `BoxGeometry` sofas, bare plaster walls with flat sky pictures pasted on them.
- **Mandatory Pass Gate:** Sculpted terrain/craters, beveled furniture, real framed windows/trim, zero flat sticker backdrops on interior walls.

### Director 2 — Lighting, Color Science & Atmosphere
- **What Rick Does (2026):** Grounded natural palette (`mean_sat ≈ 0.296–0.52`), dappled canopy shadows, sunlit haze veils, and dramatic practical light bounce (warm lanterns, colored magic/energy lights) with controlled ambient fill so shadows actually read.
- **Anti-Pattern Caught in V1:** High washed-out ambient/hemi fill (`hemi 1.45 + amb 0.56`) flattening contrast and washing out shadows.
- **Mandatory Pass Gate:** `mean_sat` in `0.30–0.54`, controlled ambient (`amb ≤ 0.36`, `hemi ≤ 1.05`), strong key sun (`2.65–3.55`), and local colored practical point lights (`powerPt` / `fillPt`).

### Director 3 — Surface Materiality, Shading & World Ink
- **What Rick Does (2026) — THE BIGGEST PARADIGM SHIFT:** **ZERO thick black comic outlines (`5px InkPass`) on 3D world geometry.** Only the 2D cartoon characters carry bold dark plum ink outlines (`#211522`). Hero 3D surfaces use real PBR shading (`MeshStandardMaterial` with calibrated `roughness`/`metalness`) so plastic, wet cobbles, wood, brass, and stone catch light organically.
- **Anti-Pattern Caught in V1:** Using flat `MeshLambertMaterial` everywhere so plastic Legos, damp cobbles, and metal had zero specular response.
- **Mandatory Pass Gate:** Zero 3D `InkPass`, `MeshStandardMaterial` on hero 3D props/floors/landmarks, plum ink strictly on 2D cast.

### Director 4 — 2D-in-3D Character Integration, Grounding & Shadows
- **What Rick Does (2026):**
  - **Foreground 3D occlusion over legs/boots:** 3D grass blades, rubble slabs, barricades, toy blocks, Lego walls, or pillows rise up IN FRONT OF characters' legs and shoes.
  - **Bold directional ground-cast shadows + grounded contact AO:** Unmistakable directional silhouette cast shadow (`opacity = 0.56–0.60`, stretched `scale.y = 0.78–0.80`) + shoe contact shadow (`opacity = 0.88`) anchored to exact `groundY`.
  - **Physical 2D-on-3D interaction:** Characters sit on 3D rugs/chairs/beams, walk past real 3D props, and stand on grounded stepping-surfaces (never floating flat cutouts in open empty space).
- **Anti-Pattern Caught in V1:** Characters standing in empty open floors with washed-out `opacity: 0.36` shadows and floating mid-air mini heroes.
- **Mandatory Pass Gate:** Foreground 3D occlusion in every zone, bold `0.56–0.60` cast shadows, zero ungrounded sticker look.

### Director 5 — 30 FPS Character Animation, Acting & Motion Kinetics
- **What Rick Does (2026):** True 30 FPS `on 1s` character acting (`on1s ≥ 0.91`), bouncy planted strides (`rick_walk_ik()`), frequent 4-frame blinks (`blink_4f()`), snappy elastic beats (`ease_back_out()`), and continuous living follow-through.
- **Anti-Pattern Caught in V1 (CRITICAL):** Stepping sprites at `localF * 0.14..0.58` (4–17 FPS), clamping with `Math.min(35, ...)` to freeze characters for 2–5s, or hardcoding literal constant frames (`put("sue_revive", 2, ...)`).
- **Mandatory Pass Gate:**
  - Static code scan of `world*.ts`: **ZERO** `Math.min(35, ...)` tail freezes, **ZERO** constant numeric frame poses, **EVERY** sprite plays via `loopF()` or `beatF()` at `speed ≥ 0.90` (`27–33 FPS`).
  - Visual verification of a **live MP4 consecutive `+0f..+5f` 30 FPS strip** via `read_file` proving characters themselves move cleanly on 1s.

### Director 6 — Cinematography, Framing, Camera Glides & Thin-Lens DOF
- **What Rick Does (2026):** High kinetic camera energy (**`intra_diff_mean (ΔRGB/f) ≥ 5.5`**, Rick avg `9.07`, **`pct_static ≤ 1.5%`**): sweeping lateral parallax dollys, dynamic orbital arcs, low-angle hero sweeps, crane reveals, 7-frame `15 Hz` impact kicks (`kickAt()`), and **close-to-lens blurred foreground 3D DOF props** in ~40% of shots alongside clean background bokeh (`mid/top sharpness ≥ 2.6×`).
- **Anti-Pattern Caught in V1:** `ΔRGB/f = 1.79` (5× too static), `pct_static = 7.9%`, repetitive slow eye-level `z: 7.2 -> 6.2` creeps, zero close-to-lens foreground bokeh.
- **Mandatory Pass Gate:** `ΔRGB/f ≥ 5.5`, `pct_static ≤ 1.5%`, `on1s ≥ 0.91`, `DOF ≥ 2.6×`, varied heights/orbits + blurred foreground parallax props.

### Director 7 — 2D/3D Prop Interaction, Occlusion & Living World FX
- **What Rick Does (2026):** Physical Z-layering around 3D props + living world FX (swaying grass/cloth, drifting dust/ash, volumetric explosion fire/smoke puffs, jagged 3D lightning bolts, parabolic shattering debris, expanding shockwave rings).
- **Anti-Pattern Caught in V1:** Static worlds with only tiny dust motes and zero 3D physical impact/explosion FX.
- **Mandatory Pass Gate:** Every major story impact has true 3D animated FX synced with `kickAt()` camera shake + floating ambient life in every zone.

### Director 8 — Story Pacing, Typography & Audio Mix
- **What Rick Does (2026):** Beat-locked pacing (**authored shot median `2.0–3.5s`**, or continuous sweeping multi-zone camera flights), clean unboxed 1–3 word bold captions (`SubtitlesRick.tsx`, zero dark pill boxes/top banners), and crisp diegetic foley mixed beneath loud `-14 LUFS` narration (`normalize=0`, zero clipping, `0` near-black frames).
- **Anti-Pattern Caught in V1:** `13` sleepy shots (`5.13s` median, `8.2s` holds) over `71s`.
- **Mandatory Pass Gate:** Authored shot median `2.0–3.5s`, clean `SubtitlesRick` margins, `mean_volume` ~`-15 to -18 dB`, `max_volume ≤ 0.0 dB`, `0` near-black frames.
