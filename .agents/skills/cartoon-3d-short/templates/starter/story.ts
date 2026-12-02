// Clean Multi-Set RicksClips3000 Story & Camera Timeline Template (Gemini Argon Starter)
// Edit SHOTS, CAMS, DOF, and KICKS for your video's script and word timestamps (voice/words.json).
//
// MULTI-SET ZONE COORDINATE CONVENTION (see references/THREEJS_ENV_SKILL.md):
//   ZONE_A = [0, 0, 0]     -> Set 1 (e.g. Town Street / Exterior)
//   ZONE_B = [200, 0, 0]   -> Set 2 (e.g. Office / Tavern / Room Interior, open +Z wall)
//   ZONE_C = [-200, 0, 0]  -> Set 3 (e.g. Monument Plaza / Ship / Landscape)
// Keeping sets 200 m apart in X ensures zero geometry/shadow bleed between locations!

export const FPS = 30;
export const TOTAL = 900; // 30s default starter; set to Math.ceil((lastWordEnd + 0.8) * FPS)
export type V3 = [number, number, number];

export const ZONE_A: V3 = [0, 0, 0];
export const ZONE_B: V3 = [200, 0, 0];
export const ZONE_C: V3 = [-200, 0, 0];

/** Helper to offset local set coordinates [dx, dy, dz] relative to a Zone origin */
export const inZone = (zone: V3, dx: number, dy: number, dz: number): V3 => [
  zone[0] + dx,
  zone[1] + dy,
  zone[2] + dz,
];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => {
  const u = clamp01(x);
  return u * u * (3 - 2 * u);
};
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
export const lin = (pts: [number, number][], x: number) => {
  if (x <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) {
    if (x <= pts[i][0]) {
      const [x0, y0] = pts[i - 1],
        [x1, y1] = pts[i];
      return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
    }
  }
  return pts[pts.length - 1][1];
};

// ---------------- shots ----------------
export type Light = "day" | "golden";
export type ShotDef = {
  id: number;
  a: number;
  b: number;
  light: Light;
  zone: "A" | "B" | "C";
};

export const SHOTS: ShotDef[] = [
  // Shot 1 (Hook in Zone A - Street): 0.0s - 4.5s
  { id: 1, a: 0, b: 135, light: "day", zone: "A" },
  // Shot 2 (Establishing / Action in Zone A - Street): 4.5s - 10.0s
  { id: 2, a: 135, b: 300, light: "day", zone: "A" },
  // Shot 3 (Cut/Crossfade to Zone B - Interior Room with Window Light Shaft): 10.0s - 16.0s
  { id: 3, a: 300, b: 480, light: "day", zone: "B" },
  // Shot 4 (Close reaction inside Zone B - Interior Room): 16.0s - 21.0s
  { id: 4, a: 480, b: 630, light: "day", zone: "B" },
  // Shot 5 (Crossfade to Zone C - Golden Hour Plaza / Pedestal): 21.0s - 26.0s
  { id: 5, a: 630, b: 780, light: "golden", zone: "C" },
  // Shot 6 (Final Punchline & Pull-back in Zone C): 26.0s - 30.0s
  { id: 6, a: 780, b: TOTAL, light: "golden", zone: "C" },
];

/** Crossfades (in frames) at major location or time-of-day transitions; 4-frame white flash after the hook */
export const XFADE: Record<number, number> = { 3: 8, 5: 8 };
export const FLASH_AT = 135; // set to -999 to disable hook flash, or the end frame of Shot 1

export const shotAt = (f: number) =>
  SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];

/** Layers to draw at frame f: base shot, plus the next shot fading in during a crossfade */
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) {
      return [
        { id: s.id - 1, alpha: 1 },
        { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) },
      ];
    }
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

// ---------------- camera grammar ----------------
// Reference camera rules (motion.md):
// - Every hold has a slow continuous push-in (0.15-0.35 %/f via pushK).
// - Every within-shot move is a symmetric smootherstep glide of 18-40 frames.
// - Large reframes (>50% frame width or >40% zoom) use `cut: true`.
// - Eye level for standing characters (2.16 m tall) is y + 1.6 m.
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
export type Shot = Partial<Cam> & { pos: V3; look: V3 };
export type Key = { f: number; dur?: number; cut?: boolean; s: (f: number) => Shot };

export const glide = (u: number) => {
  const x = clamp01(u);
  return x * x * x * (x * (6 * x - 15) + 10);
};

const mix = (a: Cam, b: Cam, k: number): Cam => ({
  pos: a.pos.map((v, i) => v + (b.pos[i] - v) * k) as V3,
  look: a.look.map((v, i) => v + (b.look[i] - v) * k) as V3,
  fov: a.fov + (b.fov - a.fov) * k,
  roll: a.roll + (b.roll - a.roll) * k,
});

const full = (c: Shot): Cam => ({ fov: 40, roll: 0, ...c });

const run = (keys: Key[], f: number) => {
  let cur = full(keys[0].s(f));
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (f < k.f) break;
    cur = k.cut ? full(k.s(f)) : mix(cur, full(k.s(f)), glide((f - k.f) / (k.dur ?? 24)));
  }
  return cur;
};

export const T = (f: number) => f / FPS;

/** Push-in factor since frame f0: subject grows ~rate per frame; `punch` boosts rate for n frames */
export const pushK = (f: number, f0: number, rate: number, punch = 0, n = 35) => {
  const x = Math.max(0, f - f0);
  let s = rate * x;
  if (punch > rate) {
    for (let i = 0; i < Math.min(x, n); i++) {
      s += (punch - rate) * Math.max(0, Math.min(1, (i + 0.5) / 8, (n - i - 0.5) / 8));
    }
  }
  return Math.exp(-s);
};

/** Dolly push: camera slides toward the look point by factor k */
export const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot => ({
  pos: [
    look[0] + (pos[0] - look[0]) * k,
    look[1] + (pos[1] - look[1]) * k,
    look[2] + (pos[2] - look[2]) * k,
  ],
  look,
  ...rest,
});

/** Zoom push (camera stays put, safe near walls/props): tan(fov/2) shrinks by k */
export const zoom = (pos: V3, look: V3, fov: number, k: number, rest: Partial<Cam> = {}): Shot => ({
  pos,
  look,
  fov: (360 / Math.PI) * Math.atan(Math.tan((fov * Math.PI) / 360) * k),
  ...rest,
});

/** Roll-only move on top of an existing framing */
export const rolled = (s: (f: number) => Shot, roll: number) => (f: number): Shot => ({
  ...s(f),
  roll,
});

// ---- Shot Camera Keyframes ----
// Zone A ([0,0,0]): Street Set (road along Z, buildings at X = +-9.5)
const S1a = (f: number) =>
  dolly(inZone(ZONE_A, 1.8, 1.8, 7.5), inZone(ZONE_A, 0, 1.55, 0), pushK(f, 0, 0.0025), { fov: 40 });
const S1b = (f: number) =>
  dolly(inZone(ZONE_A, -0.8, 1.65, 4.2), inZone(ZONE_A, 0, 1.6, 0), pushK(f, 60, 0.003), {
    fov: 36,
    roll: -0.04,
  });

const S2a = (f: number) =>
  dolly(inZone(ZONE_A, 4.5, 3.2, 13.0), inZone(ZONE_A, 0, 1.8, -2.0), pushK(f, 135, 0.002), { fov: 42 });
const S2b = (f: number) =>
  dolly(inZone(ZONE_A, -2.2, 1.7, 5.8), inZone(ZONE_A, -0.5, 1.55, 0), pushK(f, 215, 0.0025, 0.005, 30), {
    fov: 38,
    roll: 0.035,
  });

// Zone B ([200,0,0]): Interior Room Set (open +Z wall, back wall at z = -4.5, table at z = -0.8)
// IMPORTANT: Keep camera at z > 1.5 looking toward -Z so it never clips walls!
const S3a = (f: number) =>
  zoom(inZone(ZONE_B, 1.6, 2.1, 4.8), inZone(ZONE_B, 0, 1.45, -1.0), 40, pushK(f, 300, 0.002));
const S3b = (f: number) =>
  zoom(inZone(ZONE_B, -1.2, 1.75, 3.8), inZone(ZONE_B, -0.4, 1.5, -0.8), 38, pushK(f, 390, 0.0025), {
    roll: -0.03,
  });

const S4a = (f: number) =>
  zoom(inZone(ZONE_B, 0.7, 1.65, 2.9), inZone(ZONE_B, 0.8, 1.55, -0.6), 35, pushK(f, 480, 0.0025));
const S4b = (f: number) =>
  zoom(inZone(ZONE_B, -0.6, 1.65, 2.7), inZone(ZONE_B, -0.8, 1.55, -0.6), 34, pushK(f, 555, 0.003), {
    roll: 0.04,
  });

// Zone C ([-200,0,0]): Plaza Set (pedestal button at [0,0,0], benches & trees around)
const S5a = (f: number) =>
  dolly(inZone(ZONE_C, 3.5, 2.4, 8.5), inZone(ZONE_C, 0, 1.4, 0), pushK(f, 630, 0.002), { fov: 42 });
const S5b = (f: number) =>
  dolly(inZone(ZONE_C, -1.1, 1.55, 3.6), inZone(ZONE_C, 0, 1.25, 0), pushK(f, 705, 0.0028, 0.005, 30), {
    fov: 36,
  });

const S6a = (f: number) =>
  dolly(inZone(ZONE_C, 0.8, 1.65, 4.2), inZone(ZONE_C, -1.2, 1.55, 0.4), pushK(f, 780, 0.0025), {
    fov: 38,
    roll: -0.035,
  });
const S6b = (f: number) =>
  dolly(inZone(ZONE_C, 0, 4.2, 11.5), inZone(ZONE_C, 0, 1.5, -1.0), pushK(f, 835, 0.0015), { fov: 44 });

const CAMS: Record<number, Key[]> = {
  1: [
    { f: 0, s: S1a },
    { f: 60, dur: 26, s: S1b },
  ],
  2: [
    { f: 135, s: S2a },
    { f: 215, dur: 28, s: S2b },
  ],
  3: [
    { f: 300, s: S3a },
    { f: 390, dur: 24, s: S3b },
  ],
  4: [
    { f: 480, s: S4a },
    { f: 555, cut: true, s: S4b },
  ],
  5: [
    { f: 630, s: S5a },
    { f: 705, dur: 26, s: S5b },
  ],
  6: [
    { f: 780, s: S6a },
    { f: 835, dur: 36, s: S6b },
  ],
};

/** Impact kicks: [timeInSeconds, strength]. Decays in 7 frames, alternating sign every frame. */
const KICKS: [number, number][] = [
  [2.2, 0.9],
  [18.5, 1.1],
  [24.0, 1.2],
];

export const kickAt = (t: number) => {
  let a = 0;
  for (const [t0, g] of KICKS) {
    const n = Math.floor((t - t0) * FPS + 1e-6);
    if (n >= 0 && n < 7) a += g * (n % 2 ? -1 : 1) * (1 - n / 7) ** 1.5;
  }
  return a;
};

export const camAt = (id: number, f: number): Cam => {
  const keys = CAMS[id] ?? CAMS[1];
  const c = run(keys, f),
    a = kickAt(T(f));
  if (!a) return c;
  const d: V3 = [c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]];
  const L = Math.hypot(...d),
    h = Math.hypot(d[0], d[2]) || 1;
  const m = (3 / 640) * Math.tan((c.fov * Math.PI) / 360) * L * a;
  return {
    ...c,
    look: [c.look[0] - (d[2] / h) * m, c.look[1] + 0.6 * m, c.look[2] + (d[0] / h) * m],
    roll: c.roll + a * 0.004,
  };
};

export const keyEnd = (id: number, f: number) => {
  let e = 0;
  const keys = CAMS[id] ?? CAMS[1];
  for (const k of keys) if (f >= k.f) e = k.f + (k.cut ? 0 : k.dur ?? 24);
  return Math.max(f, e);
};

// ---------------- lens: depth of field ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };

export const DOF: Dof[] = [
  { f: 0, cInf: 12, focus: () => inZone(ZONE_A, 0, 1.6, 0) },
  { f: 135, cInf: 0 }, // Wide establishing stays sharp
  { f: 215, dur: 28, cInf: 10, focus: () => inZone(ZONE_A, -0.5, 1.6, 0) },
  { f: 300, cInf: 6 }, // Interior wide mild DOF
  { f: 480, cInf: 14 }, // Interior close reactions
  { f: 630, cInf: 0 }, // Plaza wide sharp
  { f: 705, dur: 26, cInf: 12, focus: () => inZone(ZONE_C, 0, 1.25, 0) },
  { f: 835, dur: 36, cInf: 0 },
];

export const dofAt = (f: number) => {
  let i = 0;
  while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i],
    p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};

export const focusAt = (id: number, f: number): V3 => {
  const d = dofAt(f);
  return d.focus ? d.focus(f) : camAt(id, f).look;
};

