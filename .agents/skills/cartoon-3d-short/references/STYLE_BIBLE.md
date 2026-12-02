# the reference channel style bible (study of latest 20 shorts, 2026-10-30)
Private study only. Videos: vids/ (720p, original EN audio), transcripts: tx/, per-video measurements: measure/summary.json,
30 fps contact sheets: measure/<video>_sheets/ (each sheet = 2 s, 60 frames).

## Format
- Vertical 1080x1920, 30 fps, 31-78 s (median ~60 s), voice starts at frame 1-4 (no intro, no logo, no outro, no CTA).
- Voice: one male narrator, fast and steady: 3.5-4.1 words/s (median 3.7), almost no pauses (word gaps >0.25 s total <1 s per video).
- Loudness -14 LUFS integrated, LRA ~2.4 LU (heavily compressed). Music/SFX bed under voice only ~5-10 dB below speech.
- Captions: one word (sometimes 2-3) at a time, white bold sans, thin black outline, lower-middle, hard swaps on each word.
  (OUR RULE: no captions unless the user asks.)

## Script formula (20/20 follow it)
1. **Hook = paradox stated as fact, sentence 1, no setup.** A person did something that sounds dumb/impossible with stakes,
   or "If you X, you'd Y", or "X is illegal, yet ...". ~10-16 words.
2. **Setting in 1-2 lines**, present tense, concrete details (time of day, a named everyman, numbers).
3. **Escalation, 3-6 beats**: others laugh / doubt / mock (short in-character dialogue lines), stakes climb.
   1-2 exaggeration jokes per video (claim vs reality, "so slow X, and X was ...").
4. **Mystery beat**: a question or "Wait, ...?" (~1 per video).
5. **Pivot word "You see,"** (14 of 20 videos) → the real mechanism. Often an everyday analogy
   ("Ever ...?", "think about the last time ...", "picture your body as ...").
6. **Ironic payoff** in the last 1-2 sentences, short, lands the twist. Video ends on the last word.
- Two modes: story mode (third person "he", named everyman, present tense) and "Imagine you're..." second person.
- Sentences ~13.5 words median, plain spoken English, contractions, no jargon unless explained in the next clause.

## Picture
- 2D flat cartoon characters (simple outlined faces, thin black outline, flat colors) standing in **3D toon environments**.
- 3D environments: hand-painted textures, saturated colors, **thin black ink outlines on 3D geometry** (edges + creases),
  soft depth of field on backgrounds, warm key light + blue/purple shadows, light pools (window light) that also tint the characters.
- Characters receive scene light/shadow (they are lit, not pure emission), cast ground shadows.
- Color stats (per video median): lum mean 0.43-0.54, lum std 0.21-0.29, p2 0.03-0.11 (deep darks), p98 0.9-1.0,
  saturation 0.38-0.65 (very saturated). Lighting changes with story beats (noon -> sunset -> night-blue for the explanation).
- Every sentence is illustrated literally; props carry the joke (beers, frogs, milk cart).

## Camera / editing (measured)
- **Hard cuts almost never**: 0-1 per video in 12/20 videos; most "cuts" detected are 4-frame flash effects.
- Camera holds ~80% of frames (moves < 0.5 px/frame); moves are **ease-out bursts**: peak speed at the first frame of the move,
  decaying over ~8-10 frames (720p px/frame e.g. 6, 26, 12, 14, 6, 5, 2, 1).
- Transitions = continuous camera moves: follow an object (bullet, oil stream, ball) from one subject to the next,
  whip pans with motion blur, fly-through (window/porthole), or a 6-8 frame crossfade dissolve when changing place.
- Slow push-ins during holds; low camera heights; frequent dutch tilts for drama/falls.

## Effects
- Muzzle fire, glow/aura bursts, sparkles on impact, splash sprites, speed lines, dust puffs, music notes, stars,
  light shafts; all flat 2D cartoon sprites composited into the 3D scene.

---

## 2026 Evolution Addendum (Current Default — Verified on 10 Latest Nov 2026 Shorts)
See `references/RICK_2026_PLAYBOOK.md` and `templates/starter/rick2026Kit.ts` for the full implementation. Key shifts measured across Rick's 10 newest 30 FPS Shorts (`9.6M` avg views):
- **ZERO heavy black comic outlines on 3D geometry:** The 2026 look drops thick `InkPass` world borders and relies on textured natural PBR-shaded 3D geometry (`mean_sat = 0.36–0.46`) + dappled lighting so **only the bold plum-inked 2D characters** carry dark outlines.
- **Physical 3D foliage & terrain depth:** Sculpted terrain (`terrainY`), 26,000+ GPU wind-swaying 3D grass needles rising in front of shoes/wheels, painted alpha leaf-cluster trees (`makeOakLeafClusterTex`), and seamless panoramic sky matte domes (`makeSeamlessSkyMatte`).
- **Higher kinetic 30 FPS motion (`on1s = 0.922+`, `pct_static ≈ 0.1–1.1%`):** Continuous symmetric smootherstep `glide()` camera flights + `11–12f/step` bouncy walks (`rick_walk_ik`) + frequent 4-frame shaped blinks (`blink_4f`) + 7-frame `15 Hz` impact kicks (`kickAt`).
- **Clean unboxed captions (`SubtitlesRick.tsx`):** When captions are enabled, use max 3 words/line in crisp bold white with tight `#121114` outline and `#FFE27A` power-word emphasis — zero dark pill boxes.
