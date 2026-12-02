// ============================================================================
// Rick-Authentic 30 FPS Micro-Acting, Spring Physics & Choreography Engine
// Forensically distilled from 10 recent @RicksClips3000 Shorts (V01–V10 @ 30 FPS)
// 100% deterministic at any frame index `f` (safe for parallel Remotion rendering!)
// ============================================================================

export const RICK_FPS = 30;

export const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth01 = (u: number) => {
  const c = clamp(u, 0, 1);
  return c * c * (3 - 2 * c);
};

// ---------------- 1. ANALYTIC SPRING PHYSICS & SQUASH/STRETCH ----------------

export interface SpringOpts {
  omega?: number;      // natural angular frequency (20..28 gives snappy 6–10f Rick settle)
  zeta?: number;       // damping ratio (0.42..0.58 => crisp 12–22% overshoot!)
  anticFrames?: number;// optional 2–3f anticipation dip right before f0
  anticAmp?: number;   // dip amplitude (default 0.14)
}

/**
 * Deterministic under-damped spring step from 0 -> 1 triggered at frame `f0`.
 * Matches Rick's iconic 2f anticipation -> 2f snap -> 15% overshoot -> 6f settle!
 */
export function springStep(frame: number, f0: number, opts: SpringOpts = {}): number {
  const { omega = 24, zeta = 0.48, anticFrames = 0, anticAmp = 0.14 } = opts;
  const df = frame - f0;
  if (anticFrames > 0 && df >= -anticFrames && df < 0) {
    const u = (df + anticFrames) / anticFrames;
    return -anticAmp * Math.sin(Math.PI * u);
  }
  if (df <= 0) return 0;
  const t = df / RICK_FPS;
  const z = clamp(zeta, 0.08, 0.99);
  const s = Math.sqrt(1 - z * z);
  const wd = omega * s;
  const env = Math.exp(-z * omega * t);
  return 1 - env * (Math.cos(wd * t) + (z / s) * Math.sin(wd * t));
}

/**
 * Analytic damped impulse bump (0 -> peak -> rebound -> 0) for landings,
 * heavy prop drops (V03 bomb), startled hops, and expression-snap head kicks!
 */
export function springImpulse(frame: number, f0: number, omega = 28, zeta = 0.45): number {
  if (frame < f0) return 0;
  const t = (frame - f0) / RICK_FPS;
  const z = clamp(zeta, 0.1, 0.98);
  const wd = omega * Math.sqrt(1 - z * z);
  return Math.exp(-z * omega * t) * Math.sin(wd * t) * 1.65;
}

/** Volume-preserving 2D squash & stretch anchored at shoe soles (`y = 0`). */
export function volumeSquash(stretch: number): [number, number] {
  const sy = clamp(1 + stretch, 0.82, 1.20);
  const sx = 1 / Math.sqrt(sy);
  return [sx, sy];
}

// ---------------- 2. ORGANIC BREATHING, 2D SACCADES & SMART BLINKS ----------------

/**
 * Asymmetric organic breath (0..1): 1.1s smooth inhale -> 0.4s subtle top hold -> 1.5s relaxed exhale.
 * Apply subtly (1.0–1.5% torso rise) — NEVER continuous 5px metronomic bobbing!
 */
export function breathWave(t: number, period = 3.1, phaseOff = 0): number {
  const u = ((((t + phaseOff) / period) % 1) + 1) % 1;
  if (u < 0.36) return 0.5 - 0.5 * Math.cos(Math.PI * (u / 0.36));
  if (u < 0.50) return 1.0;
  return 0.5 + 0.5 * Math.cos(Math.PI * ((u - 0.50) / 0.50));
}

export interface GazeKey {
  f: number;
  x: number; // -1..+1 (screen-left to screen-right)
  y: number; // -1..+1 (screen-up to screen-down)
}

/** Crisp 2-frame (66ms) biological eye saccade — darts sharply onto props/partners, holds rock-steady! */
export function saccade2D(frame: number, keys: ReadonlyArray<GazeKey>): [number, number] {
  if (!keys.length) return [0, 0];
  let cx = keys[0].x;
  let cy = keys[0].y;
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (frame < k.f) break;
    const e = smooth01((frame - k.f) / 2.0);
    cx = lerp(cx, k.x, e);
    cy = lerp(cy, k.y, e);
  }
  return [clamp(cx, -1, 1), clamp(cy, -1, 1)];
}

/**
 * Asymmetric 5-frame biological blink (fast shut 1.5f, slower open 2.5f).
 * Fires on explicit `eventFrames` (turns, gaze darts, deadpan double-blinks) + irregular organic idles!
 */
export function smartBlink(frame: number, seed: number, eventFrames: ReadonlyArray<number> = []): number {
  const curve = [0.72, 1.0, 1.0, 0.55, 0.18];
  for (const ef of eventFrames) {
    const df = frame - ef;
    if (df >= 0 && df < 5) return curve[df];
  }
  const bucket = Math.floor((frame + seed * 17) / 84);
  const jitter = Math.floor(Math.abs(Math.sin(bucket * 127.1 + seed * 311.7) * 43758.5453) % 34);
  const df = frame + seed * 17 - (bucket * 84 + jitter);
  return df >= 0 && df < 5 ? curve[df] : 0;
}

/** 3-frame snappy front <-> side / mirror turnaround smear-squeeze + overshoot! */
export function turnFlipTransform(frame: number, turnFrame: number): { sx: number; sy: number; flipped: boolean; blink: number } {
  const df = frame - turnFrame;
  if (df === -1) return { sx: 0.72, sy: 1.02, flipped: false, blink: 0.8 };
  if (df === 0) return { sx: 0.42, sy: 1.06, flipped: true, blink: 1.0 };
  if (df === 1) return { sx: 1.08, sy: 0.96, flipped: true, blink: 0.3 };
  return { sx: 1.0, sy: 1.0, flipped: df >= 0, blink: 0 };
}

/** Decoupled vehicle/cockpit suspension micro-jolt + 1-frame lagged head inertia (V04 B2, V08 B2). */
export function vehicleJolt(frame: number, speed = 1.0, seed = 7): { dy: number; rotZ: number; headLagDeg: number } {
  const t = frame / RICK_FPS;
  const dy = (Math.sin(t * 21 * speed + seed) * 0.012 + Math.sin(t * 37 * speed + seed * 2) * 0.008) * speed;
  const rotZ = Math.sin(t * 14 * speed + seed) * 0.012 * speed;
  const tLag = (frame - 1.5) / RICK_FPS;
  const headLagDeg = Math.sin(tLag * 14 * speed + seed) * 2.2 * speed;
  return { dy, rotZ, headLagDeg };
}

/** Zero-foot-sliding stride phase locked directly to world distance traveled! */
export function displacementPhase(worldDistMeters: number, strideMeters = 0.82): number {
  return worldDistMeters / Math.max(0.25, strideMeters);
}

// ---------------- 3. MULTI-BEAT ACTING TIMELINE & REACTION CHOREOGRAPHY ----------------

export type RickExprV2 =
  | "neutral"
  | "smug"
  | "deadpan"
  | "skeptical"
  | "stern"
  | "glare_calc"
  | "unimpressed"
  | "grin"
  | "blissful"
  | "laugh"
  | "shock"
  | "panic"
  | "manic_glee"
  | "nervous"
  | "pleading"
  | "agony_cry"
  | "sneaky_peek"
  | "scheme"
  | "rage"
  | "relief";

export type ArmGestureV2 =
  | "relaxed"
  | "hips"
  | "clasp_belly"
  | "folded"
  | "point_out"
  | "point_up"
  | "prop_cheek"
  | "prop_chest"
  | "prop_cradle"
  | "tada_wide"
  | "shrug_open"
  | "clutch_chest"
  | "grip_wheel"
  | "cane_plant"
  | "hand_extend"
  | "fist_pump"
  | "wave_high"
  | "wipe_brow";

export interface ActingBeat {
  atFrame: number;
  delayFrames?: number;        // 4–9f natural human reaction latency on listener tracks!
  expr?: RickExprV2;           // snaps immediately on trigger frame!
  armL?: ArmGestureV2;
  armR?: ArmGestureV2;
  leanDeg?: number;            // torso bend/lean angle (e.g. +40° inspect -> 0° upright!)
  headTiltDeg?: number;        // target head tilt (lags 2f behind spine!)
  turn?: number;               // -1..+1 smooth 3/4 turn
  stretchPulse?: number;       // impulse squash/stretch on beat arrival
  hopY?: number;               // startled jump height in meters (0.10..0.18m)
  stepOffset?: [number, number]; // [dx, dz] eased step-in or recoil in meters
  look?: [number, number];     // explicit 2D saccade [lookX, lookY]
  lookTarget?: string;         // symbolic partner/prop key (resolved by LiveRickActorV2)
  blink?: boolean;             // fire 5-frame asymmetric blink right on beat!
  spring?: SpringOpts;
}

export interface EvaluatedActorState {
  expr: RickExprV2;
  armL: ArmGestureV2;
  armLFrom: ArmGestureV2;
  armLBlend: number;
  armR: ArmGestureV2;
  armRFrom: ArmGestureV2;
  armRBlend: number;
  leanDeg: number;
  headTiltDeg: number;
  turn: number;
  stretch: number;
  hopY: number;
  dx: number;
  dz: number;
  lookX: number;
  lookY: number;
  lookTarget?: string;
  blinkEvents: number[];
}

/**
 * Evaluates a multi-beat micro-acting track deterministically at `frame`.
 * Implements Rick's exact successive-joint overlap:
 *   - Expression snaps on `fTrig` (+ subtle head-kick impulse)
 *   - Arms snap at `fTrig + 1` with under-damped spring overshoot
 *   - Head rotation lags at `fTrig + 2` behind torso lean!
 *   - Eye gaze darts in 2 frames (`66ms`)!
 */
export function evaluateActorTimeline(
  frame: number,
  base: {
    expr?: RickExprV2;
    armL?: ArmGestureV2;
    armR?: ArmGestureV2;
    leanDeg?: number;
    headTiltDeg?: number;
    turn?: number;
    look?: [number, number];
    lookTarget?: string;
  },
  beats: ReadonlyArray<ActingBeat>
): EvaluatedActorState {
  let expr: RickExprV2 = base.expr ?? "neutral";
  let armL: ArmGestureV2 = base.armL ?? "relaxed";
  let armLFrom: ArmGestureV2 = armL;
  let armLBlend = 1;
  let armR: ArmGestureV2 = base.armR ?? "relaxed";
  let armRFrom: ArmGestureV2 = armR;
  let armRBlend = 1;
  let leanDeg = base.leanDeg ?? 0;
  let headTiltDeg = base.headTiltDeg ?? 0;
  let turn = base.turn ?? 0;
  let stretch = 0;
  let hopY = 0;
  let dx = 0;
  let dz = 0;
  let lookX = base.look?.[0] ?? 0;
  let lookY = base.look?.[1] ?? 0;
  let lookTarget = base.lookTarget;
  const blinkEvents: number[] = [];

  const sorted = [...beats].sort((a, b) => (a.atFrame + (a.delayFrames ?? 0)) - (b.atFrame + (b.delayFrames ?? 0)));

  for (const b of sorted) {
    const f0 = b.atFrame + (b.delayFrames ?? 0);
    const sp = b.spring ?? { omega: 24, zeta: 0.48 };
    if (b.blink) blinkEvents.push(f0);

    // Pre-anticipation window allows lean/arm springs to start dipping 2–3f before f0
    const pre = sp.anticFrames ?? 0;
    if (frame < f0 - pre) continue;

    if (b.leanDeg !== undefined) {
      const u = springStep(frame, f0, sp);
      leanDeg = lerp(leanDeg, b.leanDeg, u);
    }
    if (b.turn !== undefined) {
      const u = springStep(frame, f0, { omega: 22, zeta: 0.58 });
      turn = lerp(turn, b.turn, u);
    }
    if (b.armL !== undefined && b.armL !== armL) {
      armLFrom = armL;
      armL = b.armL;
      armLBlend = springStep(frame, f0 + 1, { omega: 26, zeta: 0.44, anticFrames: sp.anticFrames });
    }
    if (b.armR !== undefined && b.armR !== armR) {
      armRFrom = armR;
      armR = b.armR;
      armRBlend = springStep(frame, f0 + 1, { omega: 26, zeta: 0.44, anticFrames: sp.anticFrames });
    }

    if (frame < f0) continue;

    // 1-frame snap on expression + subtle organic head-kick impulse!
    if (b.expr !== undefined && b.expr !== expr) {
      expr = b.expr;
      const imp = springImpulse(frame, f0, 30, 0.48);
      headTiltDeg += imp * 3.2;
      stretch += imp * 0.035;
    }
    if (b.headTiltDeg !== undefined) {
      // 2-frame successive-joint neck lag (V10 B1!)
      const uH = springStep(frame, f0 + 2, { omega: 22, zeta: 0.48 });
      headTiltDeg = lerp(headTiltDeg, b.headTiltDeg, uH);
    }
    if (b.stretchPulse) {
      stretch += springImpulse(frame, f0, 28, 0.46) * b.stretchPulse;
    }
    if (b.hopY) {
      const df = (frame - f0) / RICK_FPS;
      if (df >= 0 && df < 0.45) {
        hopY += Math.max(0, b.hopY * Math.sin(Math.min(df * 14.5, Math.PI)) * Math.exp(-df * 2.4));
      }
    }
    if (b.stepOffset) {
      const uS = smooth01((frame - f0) / 11);
      dx += b.stepOffset[0] * uS;
      dz += b.stepOffset[1] * uS;
    }
    if (b.look) {
      const uG = smooth01((frame - f0) / 2.0); // 2-frame biological saccade!
      lookX = lerp(lookX, b.look[0], uG);
      lookY = lerp(lookY, b.look[1], uG);
    }
    if (b.lookTarget !== undefined) {
      lookTarget = b.lookTarget;
    }
  }

  return {
    expr,
    armL,
    armLFrom,
    armLBlend,
    armR,
    armRFrom,
    armRBlend,
    leanDeg,
    headTiltDeg,
    turn: clamp(turn, -1, 1),
    stretch: clamp(stretch, -0.16, 0.18),
    hopY,
    dx,
    dz,
    lookX: clamp(lookX, -1, 1),
    lookY: clamp(lookY, -1, 1),
    lookTarget,
    blinkEvents,
  };
}

// ---------------- 4. REUSABLE RICK REACTION & 9:16 STAGING HELPERS ----------------

/** Classic Rick delayed triple-take: prop -> hero -> prop (+recoil) -> deadpan camera break! */
export function makeDoubleTake(
  t0Frame: number,
  propTarget: string,
  heroTarget: string,
  endExpr: RickExprV2 = "shock",
  recoilX = 0.16
): ActingBeat[] {
  return [
    { atFrame: t0Frame, expr: "shock", lookTarget: propTarget, stretchPulse: 0.08, hopY: 0.08, blink: true },
    { atFrame: t0Frame + 8, expr: "skeptical", lookTarget: heroTarget, headTiltDeg: -6, blink: true },
    { atFrame: t0Frame + 17, expr: endExpr, lookTarget: propTarget, leanDeg: -10, stepOffset: [recoilX, -0.14], armL: "shrug_open", armR: "shrug_open", stretchPulse: 0.07 },
    { atFrame: t0Frame + 28, expr: endExpr, lookTarget: "camera", headTiltDeg: 3, blink: true },
  ];
}

/** Startled witness flinch with authentic 4–6f human latency, hop, lean recoil & arm raise! */
export function makeStartleFlinch(
  impactFrame: number,
  recoilDirX: -1 | 1 = 1,
  latencyFrames = 5,
  settleExpr: RickExprV2 = "nervous"
): ActingBeat[] {
  return [
    {
      atFrame: impactFrame,
      delayFrames: latencyFrames,
      expr: "shock",
      hopY: 0.14,
      leanDeg: -12 * recoilDirX,
      stepOffset: [0.20 * recoilDirX, -0.12],
      armL: "clutch_chest",
      armR: "clutch_chest",
      stretchPulse: 0.10,
      blink: true,
    },
    {
      atFrame: impactFrame + latencyFrames + 18,
      expr: settleExpr,
      leanDeg: -3 * recoilDirX,
      armL: "relaxed",
      armR: "hips",
    },
  ];
}

/** Active listener micro-choreography (subtle nod + periodic prop glance while speaker acts!). */
export function makeActiveListener(
  startFrame: number,
  partnerTarget: string,
  propTarget: string | null,
  seed = 1
): ActingBeat[] {
  const beats: ActingBeat[] = [
    { atFrame: startFrame, lookTarget: partnerTarget, leanDeg: 4, headTiltDeg: 2 },
    { atFrame: startFrame + 24 + (seed % 9), headTiltDeg: -3, blink: true },
  ];
  if (propTarget) {
    beats.push({ atFrame: startFrame + 42 + (seed % 11), lookTarget: propTarget, headTiltDeg: 4 });
    beats.push({ atFrame: startFrame + 66 + (seed % 7), lookTarget: partnerTarget, headTiltDeg: -1, blink: true });
  }
  return beats;
}

export interface StagedSlot {
  x: number;
  y: number;
  z: number;
  scale: number;
  view: "front" | "back_3q";
  depthDim: number;
  turn: number;
}

/**
 * 9:16 Diagonal Depth-Triangle Two-Shot Stager (BANS flat X-axis mugshot lineups!).
 * Guarantees 1.2m–2.2m Z-parallax, clean 9:16 margin clearance, and clear power hierarchy.
 */
export function stageTwoShot(
  origin: [number, number, number],
  mode: "diagonal" | "ots_back3q" | "authority" = "diagonal"
): { hero: StagedSlot; foil: StagedSlot } {
  const [ox, oy, oz] = origin;
  if (mode === "ots_back3q") {
    return {
      hero: { x: ox - 0.62, y: oy, z: oz + 1.05, scale: 1.08, view: "back_3q", depthDim: 0.94, turn: 0.65 },
      foil: { x: ox + 0.30, y: oy, z: oz - 0.85, scale: 0.92, view: "front", depthDim: 1.0, turn: -0.55 },
    };
  }
  if (mode === "authority") {
    return {
      hero: { x: ox + 0.42, y: oy, z: oz + 0.35, scale: 1.14, view: "front", depthDim: 1.0, turn: -0.60 },
      foil: { x: ox - 0.56, y: oy, z: oz - 0.95, scale: 0.82, view: "front", depthDim: 0.88, turn: 0.65 },
    };
  }
  return {
    hero: { x: ox - 0.50, y: oy, z: oz + 0.25, scale: 0.98, view: "front", depthDim: 1.0, turn: 0.55 },
    foil: { x: ox + 0.54, y: oy, z: oz - 1.05, scale: 0.88, view: "front", depthDim: 0.88, turn: -0.55 },
  };
}

/** Fans 3–5 actors into a clean receding V-triangle so outer faces NEVER clip 9:16 borders! */
export function stageGroupTriangle(origin: [number, number, number], count: number): StagedSlot[] {
  const [ox, oy, oz] = origin;
  const presets: StagedSlot[] = [
    { x: ox - 0.10, y: oy, z: oz + 0.30, scale: 1.00, view: "front", depthDim: 1.00, turn: 0.15 },
    { x: ox + 0.72, y: oy, z: oz - 0.95, scale: 0.90, view: "front", depthDim: 0.90, turn: -0.60 },
    { x: ox - 0.88, y: oy, z: oz - 1.25, scale: 0.88, view: "front", depthDim: 0.86, turn: 0.62 },
    { x: ox + 0.15, y: oy, z: oz - 2.35, scale: 0.82, view: "front", depthDim: 0.78, turn: 0.0 },
    { x: ox - 0.65, y: oy, z: oz - 2.65, scale: 0.78, view: "front", depthDim: 0.74, turn: 0.35 },
  ];
  return presets.slice(0, Math.min(count, presets.length));
}
