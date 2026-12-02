import glob
import os
import subprocess
import wave
import numpy as np

SR = 48000
DUR = 66.50
N = int(SR * DUR)
rng = np.random.default_rng(20261201)

LIB_DIR = r"./sfx_cc0_library"
OUT_DIR = r"./output"

# Clean filenames & convert downloaded open-license clips into 48 kHz float64 stereo arrays
def load_cc_clip(prefix):
    matches = sorted(glob.glob(os.path.join(LIB_DIR, prefix + "*")))
    if not matches:
        return None
    src = matches[0]
    wav_clean = os.path.join(LIB_DIR, prefix + "_48k.wav")
    if not os.path.exists(wav_clean):
        subprocess.run(
            ["ffmpeg", "-y", "-i", src, "-ar", str(SR), "-ac", "2", "-c:a", "pcm_s16le", wav_clean],
            check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL
        )
    with wave.open(wav_clean, "rb") as wf:
        raw = np.frombuffer(wf.readframes(wf.getnframes()), dtype=np.int16).astype(np.float64) / 32768.0
    stereo = raw.reshape(-1, 2)
    peak = max(1e-6, float(np.max(np.abs(stereo))))
    return stereo / peak

def lowpass_1pole(x, cutoff_hz):
    dt = 1.0 / SR
    rc = 1.0 / (2.0 * np.pi * cutoff_hz)
    a = dt / (rc + dt)
    out = np.empty_like(x)
    y = 0.0
    for i in range(len(x)):
        y += a * (x[i] - y)
        out[i] = y
    return out

def bandpass_simple(x, lo_hz, hi_hz):
    return lowpass_1pole(x, hi_hz) - lowpass_1pole(x, lo_hz)

def overlay_clip(L, R, clip, t_start, t_end, src_offset_s=0.0, amp=0.14, fade_in=0.4, fade_out=0.6):
    if clip is None:
        return
    i0 = max(0, int(t_start * SR))
    i1 = min(N, int(t_end * SR))
    ln = i1 - i0
    if ln <= 0:
        return
    s0 = int(src_offset_s * SR) % len(clip)
    idx = (s0 + np.arange(ln)) % len(clip)
    seg_l = clip[idx, 0]
    seg_r = clip[idx, 1]
    env = np.ones(ln, dtype=np.float64)
    fi = min(ln // 2, max(1, int(fade_in * SR)))
    fo = min(ln // 2, max(1, int(fade_out * SR)))
    env[:fi] = np.sin(np.linspace(0, np.pi * 0.5, fi)) ** 2
    env[-fo:] = np.cos(np.linspace(0, np.pi * 0.5, fo)) ** 2
    L[i0:i1] += seg_l * env * amp
    R[i0:i1] += seg_r * env * amp

def add_env_chord(buf_l, buf_r, t0, t1, freqs, amp=0.06, attack=0.6, release=1.2):
    i0 = max(0, int(t0 * SR))
    i1 = min(N, int(t1 * SR))
    if i1 <= i0:
        return
    t = np.arange(i1 - i0, dtype=np.float64) / SR
    env = np.ones_like(t)
    atk_n = max(1, int(attack * SR))
    rel_n = max(1, int(release * SR))
    if atk_n < len(t):
        env[:atk_n] = np.sin(np.linspace(0, np.pi * 0.5, atk_n)) ** 2
    if rel_n < len(t):
        env[-rel_n:] = np.cos(np.linspace(0, np.pi * 0.5, rel_n)) ** 2
    sig_l = np.zeros_like(t)
    sig_r = np.zeros_like(t)
    for k, f in enumerate(freqs):
        det = 1.0 + (k - len(freqs) * 0.5) * 0.0018
        ph = 2.0 * np.pi * f * t
        sig_l += np.sin(ph) + 0.22 * np.sin(2 * ph) * np.exp(-t * 0.14)
        sig_r += np.sin(ph * det + 0.35) + 0.20 * np.sin(2 * ph * det)
    norm = amp / max(1, len(freqs))
    buf_l[i0:i1] += sig_l * env * norm
    buf_r[i0:i1] += sig_r * env * norm

def add_whoosh(L, R, t_mid, dur=1.2, lo=140.0, hi=950.0, amp=0.14):
    i0 = max(0, int((t_mid - dur * 0.5) * SR))
    n_s = min(N - i0, int(dur * SR))
    if n_s <= 0:
        return
    t = np.arange(n_s, dtype=np.float64) / SR
    env = np.sin(np.pi * t / dur) ** 2.0
    w = bandpass_simple(rng.standard_normal(n_s), lo, hi)
    L[i0:i0 + n_s] += w * env * amp
    R[i0:i0 + n_s] += w * env * amp * 0.96

def add_chime_swell(L, R, t0, dur=2.8, amp=0.085, notes=(523.25, 659.25, 783.99, 1046.5)):
    i0 = max(0, int(t0 * SR))
    n_s = min(N - i0, int(dur * SR))
    if n_s <= 0:
        return
    t = np.arange(n_s, dtype=np.float64) / SR
    env = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 1.3
    sig = np.zeros_like(t)
    for idx, f in enumerate(notes):
        d = idx * 0.14
        m = np.maximum(0.0, t - d)
        sig += np.sin(2 * np.pi * f * m) * np.exp(-m * 1.5) * (t >= d)
    L[i0:i0 + n_s] += sig * env * amp
    R[i0:i0 + n_s] += sig * env * amp * 0.94

def add_cup_clink(L, R, t_hit, amp=0.075):
    i0 = max(0, int(t_hit * SR))
    n_s = min(N - i0, int(0.32 * SR))
    if n_s <= 0:
        return
    t = np.arange(n_s, dtype=np.float64) / SR
    s = (np.sin(2 * np.pi * 2420 * t) + 0.65 * np.sin(2 * np.pi * 4180 * t)) * np.exp(-t * 16.0) * amp
    L[i0:i0 + n_s] += s * 0.9
    R[i0:i0 + n_s] += s * 1.1

def add_impact_thud(L, R, t_hit, f_start=112.0, f_end=34.0, dur=0.65, amp=0.38):
    i0 = max(0, int(t_hit * SR))
    n_s = min(N - i0, int(dur * SR))
    if n_s <= 0:
        return
    t = np.arange(n_s, dtype=np.float64) / SR
    freq = f_end + (f_start - f_end) * np.exp(-t * 13.0)
    phase = 2.0 * np.pi * np.cumsum(freq) / SR
    env = np.exp(-t * 7.0) * np.minimum(1.0, t / 0.006)
    body = np.sin(phase) * env * amp
    L[i0:i0 + n_s] += body
    R[i0:i0 + n_s] += body

def add_rock_crack(L, R, t_hit, amp=0.34):
    i0 = max(0, int(t_hit * SR))
    n_s = min(N - i0, int(1.6 * SR))
    if n_s <= 0:
        return
    t = np.arange(n_s, dtype=np.float64) / SR
    snap = bandpass_simple(rng.standard_normal(n_s), 750.0, 4200.0) * np.exp(-t * 28.0) * amp
    L[i0:i0 + n_s] += snap
    R[i0:i0 + n_s] += snap * 0.92

def write_wav_stereo(path, l, r):
    peak = max(1e-6, float(np.max(np.abs(np.concatenate([l, r])))))
    scale = min(1.0, 0.88 / peak)
    inter = np.empty(len(l) * 2, dtype=np.int16)
    inter[0::2] = np.clip(l * scale * 32767.0, -32767, 32767).astype(np.int16)
    inter[1::2] = np.clip(r * scale * 32767.0, -32767, 32767).astype(np.int16)
    with wave.open(path, "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(inter.tobytes())

print("Loading verified open-license CC0/CC-BY field recordings...")
clip_birds = load_cc_clip("morning_birds_cc")
clip_wind  = load_cc_clip("wind_mountain_cc")
clip_rocks = load_cc_clip("rock_gravel_pd")
print("Loaded:", "birds" if clip_birds is not None else "-", "wind" if clip_wind is not None else "-", "rocks" if clip_rocks is not None else "-")

L = np.zeros(N, dtype=np.float64)
R = np.zeros(N, dtype=np.float64)

# --- SCENE-BY-SCENE OPEN-LICENSE AMBIENCE & FOLEY LAYER ---
# S01 Aerial Grand Town (0.0–2.5s) + S02 Quiet Street (2.5–3.4s): Peaceful morning birdsong + gentle aerial breeze!
overlay_clip(L, R, clip_birds, 0.0, 3.6, src_offset_s=2.0, amp=0.11, fade_in=0.3, fade_out=0.8)
overlay_clip(L, R, clip_wind,  0.0, 2.5, src_offset_s=1.0, amp=0.06, fade_in=0.2, fade_out=0.4)
# S02 24m Rocket Vertical Crane into Clouds (3.2–5.4s): Dramatic upward camera rush + high wind!
add_whoosh(L, R, 3.9, dur=1.6, lo=160, hi=1200, amp=0.16)
overlay_clip(L, R, clip_wind,  3.1, 5.4, src_offset_s=4.0, amp=0.13, fade_in=0.3, fade_out=0.3)
# S03 Cozy Sunlit Cafe (5.4–7.7s): Warm quiet room tone + realistic porcelain coffee mug clinks!
add_cup_clink(L, R, 5.75, amp=0.07)
add_cup_clink(L, R, 6.95, amp=0.05)
# S04 Rooftop Balcony Soar Over Wall (7.7–11.4s): Breeze rising + sweeping crane whoosh into Dreamscape!
overlay_clip(L, R, clip_wind,  7.7, 11.4, src_offset_s=7.0, amp=0.09, fade_in=0.5, fade_out=0.3)
add_whoosh(L, R, 10.6, dur=1.3, lo=180, hi=1400, amp=0.14)
# S05A/B/C Golden Dreamscape (11.4–15.8s): Word-synced shimmering golden chimes on Dreams / Confidence / Best Version!
add_chime_swell(L, R, 11.45, dur=2.2, amp=0.09, notes=(523.25, 659.25, 783.99, 1046.5))
add_chime_swell(L, R, 12.85, dur=1.9, amp=0.08, notes=(587.33, 739.99, 880.0, 1174.6))
add_chime_swell(L, R, 14.05, dur=2.4, amp=0.095, notes=(659.25, 783.99, 987.77, 1318.5))
# S06 Cold Reality Empty Wall Base (15.8–17.9s): Reality snap + real Public Domain gravel footsteps walking away!
add_impact_thud(L, R, 15.85, f_start=88, f_end=38, dur=0.45, amp=0.20)
overlay_clip(L, R, clip_rocks, 16.5, 17.9, src_offset_s=1.2, amp=0.13, fade_in=0.15, fade_out=0.25)
# S07–S09 Grandfather Arthur Return & Whole Town (17.9–29.9s): Real gravel footsteps + peaceful birds!
overlay_clip(L, R, clip_rocks, 18.0, 21.6, src_offset_s=3.5, amp=0.10, fade_in=0.2, fade_out=0.3)
overlay_clip(L, R, clip_birds, 18.2, 26.5, src_offset_s=10.0, amp=0.08, fade_in=0.6, fade_out=0.8)
# S10–S11 Hard Fall Slam (30.26s) + Real Public Domain cascading rocks & gravel!
add_impact_thud(L, R, 30.26, amp=0.40)
overlay_clip(L, R, clip_rocks, 30.20, 32.4, src_offset_s=6.0, amp=0.26, fade_in=0.04, fade_out=0.5)
# S12–S16 Sheer Vertical Cliff Climb (35.0–49.4s): Real howling high-altitude mountain wind + scraping stone holds + grip slip crack!
overlay_clip(L, R, clip_wind,  35.0, 49.6, src_offset_s=0.5, amp=0.22, fade_in=0.5, fade_out=0.7)
overlay_clip(L, R, clip_rocks, 35.4, 38.0, src_offset_s=10.5, amp=0.12, fade_in=0.2, fade_out=0.2)
add_rock_crack(L, R, 38.26, amp=0.36)
overlay_clip(L, R, clip_rocks, 38.22, 40.6, src_offset_s=14.0, amp=0.28, fade_in=0.03, fade_out=0.6)
add_chime_swell(L, R, 42.9, dur=2.8, amp=0.068, notes=(440.0, 523.25, 659.25, 880.0))
overlay_clip(L, R, clip_rocks, 45.6, 48.8, src_offset_s=18.0, amp=0.14, fade_in=0.2, fade_out=0.3)
# S17–S22 Golden Summit, Open Valley & Carved 'F E A R' Reveal (49.4–66.5s): Real peaceful valley birdsong + warm breeze + final resonant boom!
overlay_clip(L, R, clip_birds, 49.5, 66.3, src_offset_s=16.0, amp=0.11, fade_in=0.9, fade_out=1.2)
overlay_clip(L, R, clip_wind,  49.5, 66.3, src_offset_s=9.0, amp=0.06, fade_in=0.8, fade_out=1.4)
add_chime_swell(L, R, 49.6, dur=3.8, amp=0.075, notes=(523.25, 659.25, 783.99, 1046.5))
add_impact_thud(L, R, 64.4, f_start=72.0, f_end=35.0, dur=1.5, amp=0.24)

# --- SUBTLE EMOTIONAL HARMONIC UNDERSCORE (NEVER COMPETING WITH VOICE!) ---
add_env_chord(L, R, 0.0,  11.4, [146.83, 220.00, 261.63, 329.63], amp=0.060, attack=1.0, release=1.2)
add_env_chord(L, R, 11.3, 15.9, [174.61, 220.00, 261.63, 329.63, 392.00], amp=0.072, attack=0.4, release=0.5)
add_env_chord(L, R, 15.8, 18.2, [130.81, 196.00, 246.94], amp=0.052, attack=0.3, release=0.6)
add_env_chord(L, R, 18.0, 30.0, [196.00, 246.94, 293.66, 369.99], amp=0.068, attack=0.8, release=1.0)
add_env_chord(L, R, 30.2, 35.1, [110.00, 164.81, 220.00], amp=0.060, attack=0.3, release=0.7)
add_env_chord(L, R, 35.0, 42.8, [116.54, 174.61, 220.00, 293.66], amp=0.068, attack=0.5, release=0.7)
add_env_chord(L, R, 42.7, 49.6, [174.61, 220.00, 261.63, 349.23, 440.00], amp=0.082, attack=0.6, release=0.9)
add_env_chord(L, R, 49.4, 66.4, [130.81, 196.00, 261.63, 329.63, 392.00, 493.88], amp=0.088, attack=1.2, release=2.2)

sfx_path = os.path.join(OUT_DIR, "wall_sfx_full_v2.wav")
write_wav_stereo(sfx_path, L, R)
print("Wrote rich SFX v2:", sfx_path)

voice_path = os.path.join(OUT_DIR, "voice_raw.wav")
master_full = os.path.join(OUT_DIR, "wall_master_full_v2.wav")

# Mandatory Narration-on-Top Mix (`normalize=0`, loudnorm I=-14 + volume=1.10 on voice, volume=0.40 on open-license SFX!)
subprocess.run([
    "ffmpeg", "-y",
    "-i", voice_path,
    "-i", sfx_path,
    "-filter_complex",
    "[0:a]apad=whole_dur=66.50,loudnorm=I=-14:TP=-1.5:LRA=9,volume=1.10[v0];"
    "[1:a]volume=0.40[v1];"
    "[v0][v1]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.95[out]",
    "-map", "[out]", "-ar", "48000", "-ac", "2",
    master_full
], check=True)
print("MASTERED FULL v2:", master_full)
