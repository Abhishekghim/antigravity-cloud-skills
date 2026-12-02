# Audio Mastering, Windows Remotion Rendering, Fast Splicing & 8-Director Verification

Reference manual for `./scripts/audio_master_template.py` and `./scripts/audit_8director_mp4.py`.

---

## 1. Word Alignment & Kinetic Subtitles (`SubtitlesRick.tsx`)

1. Align uploaded narration MP3 via Whisper (`words_full.json`: `[{ w, s, e }]`) and merge split currency/numbers (`$50,000`, `7,000`, `multi-million`) so captions never split awkwardly.
2. Render unboxed pure-white 1–3 word kinetic captions with crisp dark drop-outline:
   ```tsx
   <SubtitlesRick frame={fullFrame} fps={30} words={wordsData.words} mode="rick_authentic" bottomPx={325} />
   ```
   Verify `bottomPx` sits cleanly above YouTube Shorts UI chrome and below primary faces.

---

## 2. Open-License SFX & `-14 LUFS` Narration-on-Top Audio Mastering

Use `./scripts/audio_master_template.py` as the starting point:
- Source verified Public Domain / CC0 / CC-BY sound beds (wind, gravel/rock crunch, birds, footsteps, ambient town) and layer subtle procedural impact thuds, rock cracks, chime swells, and emotional underscore chords locked to exact shot timestamps.
- **Mandatory Narration-on-Top Mix (`normalize=0` — NEVER let SFX or music duck voice!):**
  ```powershell
  ffmpeg -y -i "<narration.mp3>" -i "<sfx_and_score.wav>" `
    -filter_complex "[0:a]loudnorm=I=-14:TP=-1.5:LRA=9,volume=1.10[v0];[1:a]volume=0.48[v1];[v0][v1]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.95[out]" `
    -map "[out]" -ar 48000 -ac 2 -c:a pcm_s16le "<master_full.wav>"
  ```
- Verify zero clipping (`max_volume <= -1.0 dB`, `mean_volume ≈ -16..-19 dB`).

---

## 3. Crash-Proof Windows Remotion Rendering

### Required Post-Processing & Canvas Setup (`WallOfFearShort.tsx`)
- Always wrap `LensBlur` inside `<EffectComposer multisampling={4}>` (NEVER `multisampling={0}` — crashes/blacks out on Windows ANGLE with `LensBlur`!).
- Always configure `<ThreeCanvas width={1080} height={1920} shadows gl={{ antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 1.0 }} camera={{ fov: 44, near: 0.2, far: 350 }}>`.
- Preload all painted sky/horizon mattes inside `delayRender()` / `continueRender()`.
- Always write `--sequence` audit stills to a **relative directory inside the Remotion project** (e.g., `out_audit_stills`), NEVER a path containing `.gemini`.

### Full Render + Audio Mux Command (PowerShell 5.1)
```powershell
cd ./gravity-short
npx remotion render src/index.ts <FullCompId> out_muted.mp4 --muted --gl=angle --concurrency=2
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
New-Item -ItemType Directory -Force -Path "./output" | Out-Null
ffmpeg -y -i out_muted.mp4 -i "<master_full.wav>" `
  -c:v copy -c:a aac -b:a 192k -shortest "./output/<slug>.mp4"
```
*(Rendering `--muted` and muxing audio via `ffmpeg` completely eliminates Remotion's Windows `preprocessAudioTrackUnlimited` temp crash.)*

---

## 4. Fast Hard-Cut Partial Slice Splicing (Saves 40+ Minutes on Revisions!)

Whenever you revise only ONE act or specific shots (e.g., Act III `f=1052..1482`), **do NOT re-render all 2,000 frames!**
1. Render ONLY the changed range:
   ```powershell
   npx remotion render src/index.ts <FullCompId> out_patch.mp4 --frames=1052-1482 --muted --gl=angle --concurrency=2
   ```
2. Splice seamlessly at exact authored hard-cut boundaries (`trim` uses exclusive `end_frame`) from the original `out_muted.mp4` + `out_patch.mp4` + master WAV:
   ```powershell
   ffmpeg -y -i out_muted.mp4 -i out_patch.mp4 -i "<master_full.wav>" `
     -filter_complex "[0:v]trim=start_frame=0:end_frame=1052,setpts=PTS-STARTPTS[v0];[1:v]setpts=PTS-STARTPTS[v1];[0:v]trim=start_frame=1483:end_frame=1995,setpts=PTS-STARTPTS[v2];[v0][v1][v2]concat=n=3:v=1:a=0[vout]" `
     -map "[vout]" -map 2:a -c:v libx264 -crf 16 -preset medium -pix_fmt yuv420p -r 30 `
     -c:a aac -b:a 192k -shortest "./output/<slug>.mp4"
   ```
3. Confirm frame count matches `TOTAL_FRAMES` exactly.

---

## 5. Mandatory 8-Director Automated + Visual Audit Gate

Before delivering ANY preview or full Short, run:
```powershell
python3 `
  .agents/skills/prism-3d-story-short/scripts/audit_8director_mp4.py `
  "./output/<slug>.mp4" `
  --world "<abs>\world.ts" --story "<abs>\story.ts" --out-dir "<abs>\audit_out"
```
1. Must return **8/8 PASS (`EXIT 0`)**. If `D6 Kinetic Camera Energy` dips below `5.5`, profile per-shot `ΔRGB/f` via `ffmpeg rawvideo` + `numpy`, widen the camera orbit on the 1–2 lowest shots, and splice cleanly.
2. **ALWAYS inspect BOTH generated proof sheets via `read_file`:**
   - `<audit_out>\audit_8frames_live.jpg` (8 evenly spaced live MP4 frames)
   - `<audit_out>\audit_30fps_strip.jpg` (`+0f..+5f` consecutive 30 FPS motion strips)
   Never deliver an uninspected MP4.
