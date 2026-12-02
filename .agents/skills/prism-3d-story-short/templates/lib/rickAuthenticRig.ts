// ============================================================================
// Rick-Authentic v2 Cartoon-3D Character Rig (2026 @RicksClips3000 Standard)
// Forensically calibrated across V01–V10 (95.5M combined views @ 30 FPS):
//   - Pure crisp white marshmallow heads (#fcfcfd, W/H=1.14, ZERO neck/nose/ears!)
//   - Chunky ~3.0-head proportions (legsRatio 0.88..1.04) + 5 archetypes (standard/slim/stout/giant/kid)
//   - Sturdy pill-rectangle torsos + 2-tier bold uniform ink (7.0u outer k=0.14 / 3.0u inner)
//   - 4-mode Rick Eye Grammar (solid black dots & D-lids default; hollow asymmetric shock_ring ONLY for panic/shock!)
//   - 2D (lookX, lookY) eye saccades + independent asymmetric [browL, browR] + 12 authentic mouths (clench_grid, scheme_grin!)
//   - Unified dark-ink stick limbs with CLEAN ROUND-CAPPED ENDS (ZERO lollipop hand balls!)
//   - 18 dual-arm 2-bone IK gestures + unified 3/4 Turn Walk-IK + 3/4-Front Sprint + true back_3q OTS view!
// Design space: 600 x 1000 units, soles grounded at y = 975 (u = 6px).
// ============================================================================
import { Blob, Pen, blobPts, mix, thickAngle } from "./toon";
import { ArmGestureV2, RickExprV2, breathWave, clamp, lerp } from "./rickActingEngine";

export type P2 = [number, number];

export const RICK_INK = "#1a171f";
export const RICK_INK_FAR = "#2a2631";
export const RICK_HEAD_WHITE = "#fcfcfd";
export const RICK_MOUTH_DARK = "#4d1924";
export const RICK_TONGUE = "#e86a78";
export const RICK_SWEAT = "#8ad4ff";

const rad = (d: number) => (d * Math.PI) / 180;
const rnd = (seed: number, k: number) => {
  const x = Math.sin(seed * 127.1 + k * 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const lerp2 = (a: P2, b: P2, t: number): P2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const curve = (a: P2, k: P2, b: P2, n = 10): P2[] => {
  const c: P2 = [2 * k[0] - (a[0] + b[0]) / 2, 2 * k[1] - (a[1] + b[1]) / 2];
  const out: P2[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const s = 1 - t;
    out.push([s * s * a[0] + 2 * s * t * c[0] + t * t * b[0], s * s * a[1] + 2 * s * t * c[1] + t * t * b[1]]);
  }
  return out;
};

/** Exact 2-bone planar IK solver for crisp jointed elbows & knees (bend = +1 or -1). */
function ik2(a: P2, b: P2, l1: number, l2: number, bend: 1 | -1): P2 {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const d = clamp(Math.hypot(dx, dy), Math.abs(l1 - l2) + 0.5, l1 + l2 - 0.5);
  const cosA = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1);
  const ang = Math.atan2(dy, dx) + bend * Math.acos(cosA);
  return [a[0] + Math.cos(ang) * l1, a[1] + Math.sin(ang) * l1];
}

// ---------------- 1. ARCHETYPES & PROPORTIONS (~3.0 HEADS TALL!) ----------------

export type RickArchetype = "standard" | "slim" | "stout" | "giant" | "kid";

export interface RickBuildMetrics {
  aHead: number;
  headAspect: number;
  torsoRatio: number;
  legsRatio: number;
  torsoW: number;
  torsoNTop: number;
  torsoNBot: number;
  torsoEgg: number;
  limbW: number;
  outerInk: number;
  innerInk: number;
}

export const RICK_BUILDS: Record<RickArchetype, RickBuildMetrics> = {
  standard: { aHead: 134, headAspect: 0.87, torsoRatio: 1.00, legsRatio: 0.96, torsoW: 0.78, torsoNTop: 2.8, torsoNBot: 3.2, torsoEgg: 0.05, limbW: 6.6, outerInk: 7.0, innerInk: 3.0 },
  slim:     { aHead: 130, headAspect: 0.88, torsoRatio: 1.06, legsRatio: 1.04, torsoW: 0.68, torsoNTop: 2.7, torsoNBot: 3.1, torsoEgg: 0.03, limbW: 6.2, outerInk: 6.8, innerInk: 2.9 },
  stout:    { aHead: 136, headAspect: 0.86, torsoRatio: 1.04, legsRatio: 0.90, torsoW: 0.90, torsoNTop: 2.5, torsoNBot: 3.0, torsoEgg: 0.12, limbW: 6.8, outerInk: 7.2, innerInk: 3.0 },
  giant:    { aHead: 122, headAspect: 0.88, torsoRatio: 1.38, legsRatio: 0.94, torsoW: 1.44, torsoNTop: 2.4, torsoNBot: 2.9, torsoEgg: 0.16, limbW: 8.6, outerInk: 7.8, innerInk: 3.4 },
  kid:      { aHead: 132, headAspect: 0.85, torsoRatio: 0.78, legsRatio: 0.72, torsoW: 0.70, torsoNTop: 2.6, torsoNBot: 3.2, torsoEgg: 0.10, limbW: 6.2, outerInk: 7.0, innerInk: 3.0 },
};

// ---------------- 2. CHARACTER SPEC & COSTUME LANGUAGE ----------------

export type RickHeadwear =
  | "none"
  | "pompadour"
  | "side_part"
  | "blonde_tuft"
  | "afro"
  | "bun"
  | "fedora"
  | "cap"
  | "engineer_cap"
  | "tophat"
  | "bowler"
  | "guard_cap"
  | "helmet_plume"
  | "winged_helm"
  | "doom_hood"
  | "headband"
  | "slouch_lamp"
  | "headset";

export type RickFacialHair = "none" | "handlebar" | "walrus" | "beard" | "stubble";

export type RickTorsoStyle =
  | "solid"
  | "suit_tie"
  | "vest_chain"
  | "overalls"
  | "plaid_suspenders"
  | "jumpsuit"
  | "guard_uniform"
  | "armor_rivets"
  | "lab_coat"
  | "apron"
  | "tank_tattoo"
  | "bomber_shearling";

export interface RickCharSpec {
  id: string;
  seed: number;
  archetype?: RickArchetype;
  heightScale?: number; // extra relative height multiplier (0.72..1.35)
  torsoColor: string;
  accentColor?: string;
  shirtColor?: string;
  beltColor?: string | null;
  torsoStyle?: RickTorsoStyle;
  headwear?: RickHeadwear;
  hatColor?: string;
  hatBandColor?: string;
  hairColor?: string;
  facialHair?: RickFacialHair;
  glasses?: boolean;
  badgeText?: string; // diegetic label e.g. "NEW GUY", "4417", "39 FT"
}

export type RickPropV2 =
  | null
  | "mug"
  | "cocktail"
  | "dollars"
  | "stopwatch"
  | "gavel"
  | "clipboard"
  | "swatch"
  | "coffee"
  | "cane"
  | "dynamite"
  | "flashlight"
  | "balloon"
  | "scarf"
  | "yoke";

export interface SceneLightSpec {
  lightAngle?: number;      // default rad(-122)
  ambientTint?: string;     // scene bounce color on white head (#cfd7e3 daylight, #e8bed6 pink cell, #ddc7b0 warm)
  ambientStrength?: number; // 0.14..0.28
  headTintOverride?: string;// comic tint override e.g. "#7c39a8" purple rage (V10 #05)!
}

export interface RickDrawOpts {
  view?: "front" | "back_3q";
  mode?: "stand" | "sit" | "walk" | "sneak" | "sprint" | "climb" | "climb_back" | "climb_side";
  /** For `climb_back`: "up_wall" (full back of head looking up rock), "look_up_cam" (tilting head up to top-down camera), or "glance_down" (over-shoulder terrified glance). */
  climbLook?: "up_wall" | "look_up_cam" | "glance_down";
  /** 0..1: cliff slip intensity — 1.0 = one hand tears free & legs dangle into abyss! */
  climbSlip?: number;
  /** Optional directional sunlit rim (-1 = bright open sky on left / cliff shadow on right, +1 = right sky). Gives 2D climber real 3D lighting volume! */
  rimLightDir?: -1 | 1;
  turn?: number;          // -1..+1 continuous 3/4 turn (BOTH eyes stay visible — ZERO 1-eye profile!)
  phase?: number;         // stride phase (displacement-locked for walks/sprints!)
  tSec?: number;          // seconds for organic asymmetric breathWave (NOT 5px bounce!)
  expr?: RickExprV2;
  lookX?: number;         // -1..+1 2D eye saccade X
  lookY?: number;         // -1..+1 2D eye saccade Y
  blink?: number;         // 0..1 asymmetric blink lid closure
  browL?: [number, number]; // optional independent left brow [innerY, outerY] in u
  browR?: [number, number]; // optional independent right brow [innerY, outerY] in u
  armL?: ArmGestureV2;
  armLFrom?: ArmGestureV2;
  armLBlend?: number;
  armR?: ArmGestureV2;
  armRFrom?: ArmGestureV2;
  armRBlend?: number;
  propL?: RickPropV2;
  propR?: RickPropV2;
  propSwatchHex?: string; // color for "swatch" prop (e.g. P-618 pink!)
  propSwatchLabel?: string;
  leanDeg?: number;       // torso forward/side bend (-45..+45°)
  headTiltDeg?: number;   // independent lagged head tilt
  /** Only pass > 0 for literal direct character quotes — NEVER during 3rd-person narrator VO! */
  quoteOpen?: number;
  sweatDrop?: boolean;
  angerVein?: boolean;
  bullseyeEyes?: boolean; // V04 hypnotic glowing red target pupils!
  earSteamU?: number;     // 0..1 twin cartoon ear steam jets (V10 purple rage!)
  tearBurstU?: number;    // 0..1 outward-bursting agony tears (V07 B2!)
  tremorAmp?: number;     // 0..1 high-freq panic/cry shiver
  light?: SceneLightSpec;
  /** Desaturation/dimming factor (0.65..1.0) used for background/NPC atlas baking */
  desaturate?: number;
}

// ---------------- 3. AUTHENTIC 4-MODE RICK FACIAL ENGINE ----------------

type RickEyeKind =
  | "dot"
  | "lid_flat"
  | "lid_smug"
  | "lid_skeptic"
  | "happy_arc"
  | "squeeze"
  | "blink_dash"
  | "shock_ring";

type RickMouthKind =
  | "deadpan_pill"
  | "smirk"
  | "smile"
  | "d_grin"
  | "d_laugh"
  | "clench_grid"
  | "scheme_grin"
  | "scream_tall"
  | "tiny_o"
  | "frown"
  | "wavy";

interface FacePreset {
  eyeL: RickEyeKind;
  eyeR: RickEyeKind;
  browL: [number, number]; // [innerY, outerY] in u (+down, -up)
  browR: [number, number];
  mouth: RickMouthKind;
  shockAsym?: boolean;
}

const RICK_FACES_V2: Record<RickExprV2, FacePreset> = {
  neutral:     { eyeL: "dot",         eyeR: "dot",         browL: [0, -1],    browR: [0, -1],    mouth: "deadpan_pill" },
  smug:        { eyeL: "lid_smug",    eyeR: "lid_smug",    browL: [-2, 1],    browR: [-5, -2],   mouth: "smirk" },
  deadpan:     { eyeL: "lid_flat",    eyeR: "lid_flat",    browL: [0, 0],     browR: [0, 0],     mouth: "deadpan_pill" },
  skeptical:   { eyeL: "lid_flat",    eyeR: "dot",         browL: [2.5, -1],  browR: [-5, -3],   mouth: "deadpan_pill" },
  stern:       { eyeL: "lid_flat",    eyeR: "lid_flat",    browL: [4.5, -2],  browR: [4.5, -2],  mouth: "frown" },
  glare_calc:  { eyeL: "lid_flat",    eyeR: "lid_flat",    browL: [5.5, -2.5],browR: [5.5, -2.5],mouth: "deadpan_pill" },
  unimpressed: { eyeL: "lid_flat",    eyeR: "lid_flat",    browL: [1.5, 0],   browR: [1.5, 0],   mouth: "frown" },
  grin:        { eyeL: "dot",         eyeR: "dot",         browL: [-3, -3],   browR: [-3, -3],   mouth: "d_grin" },
  blissful:    { eyeL: "happy_arc",   eyeR: "happy_arc",   browL: [-4, -2],   browR: [-4, -2],   mouth: "smile" },
  laugh:       { eyeL: "squeeze",     eyeR: "squeeze",     browL: [-4, -3],   browR: [-4, -3],   mouth: "d_laugh" },
  shock:       { eyeL: "shock_ring",  eyeR: "shock_ring",  browL: [-7, -5],   browR: [-7, -5],   mouth: "tiny_o",      shockAsym: true },
  panic:       { eyeL: "shock_ring",  eyeR: "shock_ring",  browL: [-6, 1],    browR: [-6, 1],    mouth: "scream_tall", shockAsym: true },
  manic_glee:  { eyeL: "shock_ring",  eyeR: "shock_ring",  browL: [-5, -4],   browR: [-5, -4],   mouth: "d_grin",      shockAsym: true },
  nervous:     { eyeL: "dot",         eyeR: "dot",         browL: [-4, 2.5],  browR: [-4, 2.5],  mouth: "wavy" },
  pleading:    { eyeL: "dot",         eyeR: "dot",         browL: [-5.5, 3.5],browR: [-5.5, 3.5],mouth: "frown" },
  agony_cry:   { eyeL: "squeeze",     eyeR: "squeeze",     browL: [-3, 3],    browR: [-3, 3],    mouth: "scream_tall" },
  sneaky_peek: { eyeL: "lid_flat",    eyeR: "lid_flat",    browL: [-3, 1.5],  browR: [-4.5, 0],  mouth: "smirk" },
  scheme:      { eyeL: "lid_smug",    eyeR: "lid_smug",    browL: [4, -3],    browR: [4, -3],    mouth: "scheme_grin" },
  rage:        { eyeL: "shock_ring",  eyeR: "shock_ring",  browL: [6.5, -3],  browR: [6.5, -3],  mouth: "clench_grid", shockAsym: true },
  relief:      { eyeL: "happy_arc",   eyeR: "happy_arc",   browL: [-3, 1.5],  browR: [-3, 1.5],  mouth: "d_grin" },
};

function drawRickEyeV2(
  p: Pen,
  kind: RickEyeKind,
  x: number,
  ey: number,
  u: number,
  side: -1 | 1,
  lookX: number,
  lookY: number,
  blink: number,
  xScale: number,
  asymScale: number,
  bullseye = false
) {
  let k = kind;
  if (blink >= 0.85 && k !== "happy_arc" && k !== "squeeze") k = "blink_dash";
  else if (blink > 0.30 && k === "dot") k = "lid_flat";

  // u = aHead / 100 (head half-width = 100u, head width = 200u!)
  const px = x + lookX * 7.8 * u * xScale;
  const py = ey + lookY * 6.2 * u;
  const lw = 5.4 * u;

  if (bullseye) {
    // V04 hypnotic red target fixation eyes!
    const r = 20.5 * u;
    p.ell(x, ey, r * xScale, r, "#ffffff", 5.0 * u);
    p.ell(px, py, r * 0.68 * xScale, r * 0.68, "#ef4444", 0);
    p.ell(px, py, r * 0.42 * xScale, r * 0.42, "#ffffff", 0);
    p.ell(px, py, r * 0.22 * xScale, r * 0.22, "#ef4444", 0);
    return;
  }

  switch (k) {
    case "dot": {
      // Classic clean solid black oval dot — ZERO white sclera ring!
      p.ell(px, py, 7.6 * u * xScale, 10.6 * u, RICK_INK, 0);
      break;
    }
    case "lid_flat":
    case "lid_smug": {
      // Solid black flat-top / angled D-dome + thick overhanging lid bar (ZERO sclera outline!)
      const drop = lookY > 0.35 ? 2.8 * u : 0;
      const tilt = k === "lid_smug" ? side * 0.14 : 0;
      p.ell(px, py - 1.0 * u + drop, 11.4 * u * xScale, 9.6 * u, RICK_INK, 0, 0, 180, (tilt * 180) / Math.PI);
      const dx = 14.5 * u * xScale;
      const dy = Math.sin(tilt) * dx;
      p.stroke(
        [
          [x - dx, ey - 1.4 * u + drop - dy],
          [x + dx, ey - 1.4 * u + drop + dy],
        ],
        lw,
        RICK_INK
      );
      break;
    }
    case "lid_skeptic": {
      p.ell(px, py, 8.4 * u * xScale, 9.2 * u, RICK_INK, 0);
      break;
    }
    case "happy_arc": {
      p.arc(x, ey + 3.8 * u, 13.5 * u * xScale, 11.2 * u, 200, 340, 5.8 * u, RICK_INK);
      break;
    }
    case "squeeze": {
      const s = side;
      p.stroke(
        [
          [x - s * 12.2 * u * xScale, ey - 8.6 * u],
          [x + s * 9.8 * u * xScale, ey],
          [x - s * 12.2 * u * xScale, ey + 8.6 * u],
        ],
        5.8 * u,
        RICK_INK
      );
      break;
    }
    case "blink_dash": {
      p.stroke(
        [
          [x - 13.0 * u * xScale, ey + 1.4 * u],
          [x + 13.0 * u * xScale, ey + 1.4 * u],
        ],
        5.4 * u,
        RICK_INK
      );
      break;
    }
    case "shock_ring": {
      // Reserved STRICTLY for panic/shock/rage/manic_glee! Large hollow white globe + tiny pinpoint pupil!
      const r = 20.5 * u * asymScale;
      p.ell(x, ey, r * xScale, r, "#ffffff", 5.2 * u);
      p.ell(x + lookX * 6.8 * u * xScale, ey + lookY * 5.8 * u, 4.4 * u * xScale, 4.4 * u, RICK_INK, 0);
      break;
    }
  }
}

function drawRickMouthV2(p: Pen, kind: RickMouthKind, mx: number, my: number, u: number, turn: number, quoteOpen = 0) {
  const s = turn >= 0 ? 1 : -1;
  const wS = 1 - 0.14 * Math.abs(turn);
  const lw = 5.2 * u;

  // Optional literal-quote stepped viseme (ONLY when quoteOpen > 0.15!)
  if (quoteOpen > 0.15) {
    const rw = (12.0 + quoteOpen * 9.5) * u * wS;
    const rh = (7.5 + quoteOpen * 12.5) * u;
    p.ell(mx, my + 4.0 * u, rw, rh, RICK_MOUTH_DARK, 4.6 * u);
    if (quoteOpen > 0.45) {
      p.ell(mx, my + 4.0 * u + rh * 0.42, rw * 0.62, rh * 0.34, RICK_TONGUE, 0);
    }
    return;
  }

  switch (kind) {
    case "deadpan_pill": {
      p.stroke([[mx - 9.5 * u * wS, my + 2.5 * u], [mx + 10.5 * u * wS, my + 2.5 * u]], 5.6 * u, RICK_INK);
      break;
    }
    case "smirk": {
      p.stroke(curve([mx - 13.5 * u * wS, my + 3.0 * u], [mx + s * 3.0 * u, my + 5.5 * u], [mx + 16.5 * u * wS, my - 4.5 * u]), lw, RICK_INK);
      break;
    }
    case "smile": {
      p.arc(mx, my - 3.5 * u, 18.5 * u * wS, 12.5 * u, 18, 162, lw, RICK_INK);
      break;
    }
    case "d_grin":
    case "d_laugh": {
      const rw = (kind === "d_laugh" ? 26.0 : 21.5) * u * wS;
      const rh = (kind === "d_laugh" ? 26.5 : 19.5) * u;
      const y0 = my - 4.0 * u;
      const pts: P2[] = [[mx - rw, y0]];
      for (let i = 0; i <= 18; i++) {
        const a = (i / 18) * Math.PI;
        pts.push([mx - rw * Math.cos(a), y0 + rh * Math.sin(a)]);
      }
      p.poly(pts, RICK_MOUTH_DARK, 0);
      p.clip(pts, () => {
        p.poly([[mx - rw, y0 - u], [mx + rw, y0 - u], [mx + rw, y0 + 6.5 * u], [mx - rw, y0 + 6.5 * u]], "#ffffff", 0);
        p.ell(mx, y0 + rh * 0.88, rw * 0.62, rh * 0.42, RICK_TONGUE, 0);
      });
      p.poly(pts, null, 4.8 * u);
      break;
    }
    case "clench_grid": {
      // Iconic V01/V07/V09 rage/strain clenched white teeth pill with horizontal bite seam & vertical tooth lines!
      const rw = 23.0 * u * wS;
      const rh = 11.2 * u;
      const y0 = my + 3.5 * u;
      const box = blobPts(mx, y0, { a: rw, b: rh, nTop: 3.0, nBot: 3.0, egg: 0, asym: 0, rot: 0, noise: 0, seed: 1 }, 36);
      p.poly(box, "#ffffff", 0);
      p.clip(box, () => {
        p.stroke([[mx - rw, y0], [mx + rw, y0]], 3.4 * u, RICK_INK);
        for (const f of [-0.52, 0.0, 0.52]) {
          p.stroke([[mx + f * rw, y0 - rh], [mx + f * rw, y0 + rh]], 3.2 * u, RICK_INK);
        }
      });
      p.poly(box, null, 4.8 * u);
      break;
    }
    case "scheme_grin": {
      // Iconic V08/V09 mischievous curved white toothed crescent!
      const rw = 27.5 * u * wS;
      const rh = 16.0 * u;
      const y0 = my - 3.5 * u;
      const pts: P2[] = [];
      for (let i = 0; i <= 14; i++) {
        const t = -1 + (2 * i) / 14;
        pts.push([mx + t * rw, y0 + (1 - t * t) * 4.0 * u]);
      }
      for (let i = 14; i >= 0; i--) {
        const t = -1 + (2 * i) / 14;
        pts.push([mx + t * rw, y0 + (1 - t * t) * rh + 2.5 * u]);
      }
      p.poly(pts, "#ffffff", 0);
      p.clip(pts, () => {
        for (const f of [-0.55, -0.18, 0.18, 0.55]) {
          p.stroke([[mx + f * rw, y0 - u], [mx + f * rw, y0 + rh + 3 * u]], 3.0 * u, RICK_INK);
        }
      });
      p.poly(pts, null, 4.6 * u);
      break;
    }
    case "scream_tall": {
      const rw = 15.0 * u * wS;
      const rh = 19.5 * u;
      const y0 = my + 5.5 * u;
      const pts = blobPts(mx, y0, { a: rw, b: rh, nTop: 2.3, nBot: 2.4, egg: 0.06, asym: 0, rot: 0, noise: 0, seed: 2 }, 36);
      p.poly(pts, RICK_MOUTH_DARK, 0);
      p.clip(pts, () => {
        p.poly([[mx - rw, y0 - rh], [mx + rw, y0 - rh], [mx + rw, y0 - rh + 6.5 * u], [mx - rw, y0 - rh + 6.5 * u]], "#ffffff", 0);
        p.ell(mx, y0 + rh * 0.58, rw * 0.65, rh * 0.36, RICK_TONGUE, 0);
      });
      p.poly(pts, null, 4.8 * u);
      break;
    }
    case "tiny_o": {
      p.ell(mx, my + 5.0 * u, 8.2 * u * wS, 10.8 * u, RICK_MOUTH_DARK, 4.6 * u);
      break;
    }
    case "frown": {
      p.arc(mx, my + 14.5 * u, 16.5 * u * wS, 10.5 * u, 206, 334, lw, RICK_INK);
      break;
    }
    case "wavy": {
      const pts: P2[] = [];
      for (let i = 0; i <= 16; i++) {
        const t = i / 16;
        pts.push([mx + (t - 0.5) * 32 * u * wS, my + 4.0 * u + Math.sin(t * Math.PI * 3.2) * 3.8 * u]);
      }
      p.stroke(pts, 4.8 * u, RICK_INK);
      break;
    }
  }
}

// ---------------- 4. HEADWEAR, FACIAL HAIR & TORSO COSTUMES ----------------

function hasBrimShadow(hw?: RickHeadwear): boolean {
  return Boolean(hw && hw !== "none" && hw !== "bun" && hw !== "headset");
}

function drawHeadwear(
  p: Pen,
  spec: RickCharSpec,
  cx: number,
  cy: number,
  H: Blob,
  u: number,
  turn: number,
  ow: number,
  iw: number,
  isBack = false
) {
  const hw = spec.headwear ?? "none";
  const hc = spec.hairColor ?? "#3a2820";
  const hatC = spec.hatColor ?? "#424a56";
  const bandC = spec.hatBandColor ?? "#c83834";
  const dir = turn >= 0 ? 1 : -1;
  const topY = cy - H.b;

  if (hw === "pompadour") {
    const pts = [
      ...curve([cx - H.a * 0.96, cy - H.b * 0.14], [cx - H.a * 0.72, topY - 12 * u], [cx + dir * 24 * u, topY - 18 * u], 12),
      ...curve([cx + dir * 24 * u, topY - 18 * u], [cx + H.a * 0.92, topY - 4 * u], [cx + H.a * 0.96, cy - H.b * 0.16], 10),
      ...curve([cx + H.a * 0.96, cy - H.b * 0.16], [cx, cy - H.b * 0.42], [cx - H.a * 0.96, cy - H.b * 0.14], 12),
    ];
    p.poly(pts, hc, ow * 0.88);
  } else if (hw === "side_part") {
    const pts = [
      ...curve([cx - H.a * 0.96, cy - H.b * 0.12], [cx - H.a * 0.35, topY - 7 * u], [cx + H.a * 0.94, cy - H.b * 0.14], 14),
      ...curve([cx + H.a * 0.94, cy - H.b * 0.14], [cx + 8 * u, cy - H.b * 0.48], [cx - H.a * 0.96, cy - H.b * 0.12], 14),
    ];
    p.poly(pts, hc, ow * 0.85);
  } else if (hw === "blonde_tuft") {
    // Cute toddler tousled blonde swoosh tuft (Franklin Richards!)
    const pts = [
      ...curve([cx - H.a * 0.72, topY + 26 * u], [cx - H.a * 0.12, topY - 22 * u], [cx + H.a * 0.76, topY + 18 * u], 14),
      ...curve([cx + H.a * 0.76, topY + 18 * u], [cx + H.a * 0.18, topY + 4 * u], [cx - H.a * 0.72, topY + 26 * u], 12),
    ];
    p.poly(pts, hc, ow * 0.85);
  } else if (hw === "doom_hood") {
    // Iconic Doctor Doom emerald hood draping cleanly around head + subtle riveted iron faceplate trim!
    const hoodOuter = [
      ...curve([cx - H.a * 1.18, cy + H.b * 0.88], [cx - H.a * 1.24, topY - 6 * u], [cx, topY - 28 * u], 14),
      ...curve([cx, topY - 28 * u], [cx + H.a * 1.24, topY - 6 * u], [cx + H.a * 1.18, cy + H.b * 0.88], 14),
      ...curve([cx + H.a * 1.18, cy + H.b * 0.88], [cx + H.a * 0.92, cy + H.b * 0.45], [cx + H.a * 0.96, topY + 20 * u], 10),
      ...curve([cx + H.a * 0.96, topY + 20 * u], [cx, topY - 4 * u], [cx - H.a * 0.96, topY + 20 * u], 10),
      ...curve([cx - H.a * 0.96, topY + 20 * u], [cx - H.a * 0.92, cy + H.b * 0.45], [cx - H.a * 1.18, cy + H.b * 0.88], 10),
    ];
    p.poly(hoodOuter, hatC, ow * 0.95);
    if (!isBack) {
      // Metallic brow rim & small side rivets on Doom's iron mask
      p.stroke([[cx - H.a * 0.78, topY + 24 * u], [cx + H.a * 0.78, topY + 24 * u]], iw * 1.1, RICK_INK);
      for (const sx of [-0.72, 0.72]) {
        p.dot(cx + sx * H.a, cy + 28 * u, 3.6 * u, "#64748b");
      }
    }
  } else if (hw === "winged_helm") {
    // Iconic Thor silver Asgardian dome helmet + twin white wings!
    const brimY = topY + 26 * u;
    for (const sx of [-1, 1]) {
      const wing: P2[] = [
        [cx + sx * H.a * 0.92, brimY - 12 * u],
        [cx + sx * (H.a * 1.48), brimY - 58 * u],
        [cx + sx * (H.a * 1.38), brimY - 22 * u],
        [cx + sx * (H.a * 1.24), brimY - 2 * u],
      ];
      p.poly(wing, "#f8fafc", ow * 0.78);
    }
    const dome = blobPts(cx, brimY - 14 * u, { a: H.a * 1.04, b: 50 * u, nTop: 2.0, nBot: 3.4, egg: 0, asym: 0, rot: 0, noise: 0, seed: spec.seed }, 38);
    p.poly(dome, "#94a3b8", ow * 0.92);
    p.ell(cx, brimY + 2 * u, H.a * 1.08, 9 * u, "#cbd5e1", iw);
  } else if (hw === "afro") {
    // V09 fluffy ginger/brown prisoner afro!
    const centers: Array<[number, number, number]> = [
      [cx - H.a * 0.62, topY + 14 * u, 42 * u],
      [cx + H.a * 0.62, topY + 14 * u, 42 * u],
      [cx - H.a * 0.28, topY - 8 * u, 46 * u],
      [cx + H.a * 0.28, topY - 8 * u, 46 * u],
      [cx, topY - 14 * u, 44 * u],
    ];
    for (const [bx, by, r] of centers) p.ell(bx, by, r, r * 0.88, hc, ow * 0.8);
    for (const [bx, by, r] of centers) p.ell(bx, by, r * 0.92, r * 0.80, hc, 0);
  } else if (hw === "bun") {
    p.ell(cx - dir * H.a * 0.55, topY - 8 * u, 28 * u, 24 * u, hc, ow * 0.85);
    const cap = [
      ...curve([cx - H.a * 0.94, cy - H.b * 0.18], [cx, topY - 6 * u], [cx + H.a * 0.94, cy - H.b * 0.18], 12),
      ...curve([cx + H.a * 0.94, cy - H.b * 0.18], [cx, cy - H.b * 0.56], [cx - H.a * 0.94, cy - H.b * 0.18], 12),
    ];
    p.poly(cap, hc, ow * 0.85);
  } else if (hw === "fedora" || hw === "bowler" || hw === "tophat" || hw === "slouch_lamp") {
    const brimY = topY + 18 * u;
    const brimW = hw === "slouch_lamp" ? H.a * 1.48 : hw === "bowler" ? H.a * 1.24 : H.a * 1.38;
    const crownH = hw === "tophat" ? 96 * u : hw === "bowler" ? 56 * u : 62 * u;
    const crownW = hw === "tophat" ? H.a * 0.78 : H.a * 0.90;
    // Crown
    const crown = hw === "bowler"
      ? blobPts(cx, brimY - 14 * u, { a: crownW, b: crownH * 0.85, nTop: 2.0, nBot: 3.4, egg: 0, asym: 0, rot: 0, noise: 0, seed: spec.seed }, 40)
      : [
          [cx - crownW, brimY + 2 * u] as P2,
          [cx - crownW * (hw === "tophat" ? 1.06 : 0.86), brimY - crownH] as P2,
          [cx + crownW * (hw === "tophat" ? 1.06 : 0.86), brimY - crownH] as P2,
          [cx + crownW, brimY + 2 * u] as P2,
        ];
    p.poly(crown, hatC, ow * 0.92);
    // Ribbon band
    p.poly(
      [[cx - crownW * 0.96, brimY - 15 * u], [cx + crownW * 0.96, brimY - 15 * u], [cx + crownW * 0.98, brimY + 2 * u], [cx - crownW * 0.98, brimY + 2 * u]],
      bandC,
      iw
    );
    // Curved brim
    p.ell(cx, brimY + 3 * u, brimW, 13 * u, hatC, ow * 0.90);
    // Miner brass headlamp (V05!)
    if (hw === "slouch_lamp" && !isBack) {
      p.ell(cx + turn * 26 * u, brimY - 22 * u, 16 * u, 15 * u, "#d4a438", iw);
      p.ell(cx + turn * 28 * u, brimY - 22 * u, 9 * u, 9 * u, "#fef08a", iw * 0.7);
    }
  } else if (hw === "cap" || hw === "engineer_cap" || hw === "guard_cap") {
    const brimY = topY + 20 * u;
    const crown = blobPts(cx, brimY - 12 * u, { a: H.a * 0.98, b: 44 * u, nTop: 2.2, nBot: 3.4, egg: 0, asym: 0, rot: 0, noise: 0, seed: spec.seed }, 36);
    p.poly(crown, hatC, ow * 0.92);
    if (hw === "engineer_cap") {
      p.clip(crown, () => {
        for (let sx = -H.a; sx <= H.a; sx += 16 * u) {
          p.stroke([[cx + sx, brimY - 58 * u], [cx + sx, brimY + 4 * u]], 4.2 * u, "#f8fafc");
        }
      });
      p.poly(crown, null, ow * 0.92);
    }
    if (hw === "guard_cap" && !isBack) {
      p.ell(cx + turn * 20 * u, brimY - 24 * u, 12 * u, 12 * u, "#eab308", iw);
    }
    // Visor bill extending toward facing direction!
    const billX = cx + (Math.abs(turn) < 0.15 ? 10 * u : dir * 32 * u);
    p.ell(billX, brimY + 4 * u, H.a * 0.88, 12 * u, hw === "guard_cap" ? "#1e222b" : mix(hatC, RICK_INK, 0.25), ow * 0.88);
  } else if (hw === "helmet_plume") {
    // V06 Ancient General domed iron helmet + tall red crest plume!
    const brimY = topY + 22 * u;
    const plume = curve([cx - 8 * u, topY - 46 * u], [cx + 20 * u, topY - 64 * u], [cx - 32 * u, topY - 10 * u], 12);
    p.poly([...plume, [cx - 4 * u, topY - 8 * u]], bandC, ow * 0.85);
    const dome = blobPts(cx, brimY - 14 * u, { a: H.a * 1.06, b: 56 * u, nTop: 1.9, nBot: 3.5, egg: 0, asym: 0, rot: 0, noise: 0, seed: spec.seed }, 40);
    p.poly(dome, "#8e99a8", ow * 0.94);
    p.ell(cx, brimY + 2 * u, H.a * 1.18, 10 * u, "#6b7685", ow * 0.85);
  } else if (hw === "headband") {
    // V03/V06 warrior / worker cloth headband
    const by = topY + 26 * u;
    p.poly([[cx - H.a * 0.98, by - 9 * u], [cx + H.a * 0.98, by - 9 * u], [cx + H.a * 0.98, by + 9 * u], [cx - H.a * 0.98, by + 9 * u]], bandC, iw);
  } else if (hw === "headset") {
    // V01 Houston Mission Control comm headset!
    p.arc(cx, cy - 4 * u, H.a + 10 * u, H.b + 10 * u, 185, 355, 5.5 * u, "#232833");
    for (const sx of [-1, 1]) {
      p.ell(cx + sx * (H.a + 4 * u), cy + 6 * u, 11 * u, 22 * u, "#2d3542", iw);
    }
    if (!isBack) {
      p.stroke([[cx + (H.a + 4 * u), cy + 16 * u], [cx + 22 * u, cy + 36 * u]], 3.5 * u, "#1f242d");
      p.dot(cx + 20 * u, cy + 36 * u, 5 * u, "#1f242d");
    }
  }
}

function drawTorsoDetails(
  p: Pen,
  spec: RickCharSpec,
  cx: number,
  ty: number,
  T: Blob,
  tp: P2[],
  u: number,
  iw: number,
  turn: number,
  isBack = false
) {
  const style = spec.torsoStyle ?? "solid";
  const accent = spec.accentColor ?? "#d9423a";
  const shirt = spec.shirtColor ?? "#f8fafc";
  const fx = cx + turn * 20 * u;

  p.clip(tp, () => {
    if (style === "suit_tie" && !isBack) {
      // Crisp white V-shirt + bold tie + lapels (V01, V08, V09!)
      p.poly([[fx - 26 * u, ty - T.b], [fx + 26 * u, ty - T.b], [fx, ty - T.b + 64 * u]], shirt, iw);
      p.poly([[fx - 7 * u, ty - T.b + 12 * u], [fx + 7 * u, ty - T.b + 12 * u], [fx + 10 * u, ty + 28 * u], [fx, ty + 44 * u], [fx - 10 * u, ty + 28 * u]], accent, iw);
    } else if (style === "vest_chain" && !isBack) {
      // V05 / V10 rich tycoon / railroad boss waistcoat + gold pocket watch chain!
      p.poly([[fx - 28 * u, ty - T.b], [fx + 28 * u, ty - T.b], [fx, ty - T.b + 54 * u]], shirt, iw);
      p.stroke([[fx, ty - T.b + 48 * u], [fx, ty + T.b]], iw, RICK_INK);
      for (let i = 0; i < 3; i++) p.dot(fx - 12 * u, ty - 14 * u + i * 24 * u, 3.8 * u, RICK_INK);
      p.arc(fx + 24 * u, ty + 18 * u, 28 * u, 16 * u, 10, 170, 3.0 * u, "#eab308");
    } else if (style === "overalls") {
      // V10 railroad worker teal overalls + red bandana!
      p.poly([[cx - T.a, ty - 14 * u], [cx + T.a, ty - 14 * u], [cx + T.a, ty + T.b], [cx - T.a, ty + T.b]], accent, iw);
      for (const sx of [-28 * u, 28 * u]) {
        p.poly([[fx + sx - 8 * u, ty - T.b], [fx + sx + 8 * u, ty - T.b], [fx + sx + 8 * u, ty - 10 * u], [fx + sx - 8 * u, ty - 10 * u]], accent, iw);
        if (!isBack) p.dot(fx + sx, ty - 12 * u, 4.2 * u, "#eab308");
      }
      if (!isBack) {
        p.poly([[fx - 34 * u, ty - T.b], [fx + 34 * u, ty - T.b], [fx, ty - T.b + 38 * u]], "#dc2626", iw);
      }
    } else if (style === "plaid_suspenders") {
      // V05 miner plaid flannel + suspenders!
      for (let gx = -T.a; gx <= T.a; gx += 26 * u) p.stroke([[cx + gx, ty - T.b], [cx + gx, ty + T.b]], 4.0 * u, mix(spec.torsoColor, RICK_INK, 0.25));
      for (let gy = -T.b; gy <= T.b; gy += 28 * u) p.stroke([[cx - T.a, ty + gy], [cx + T.a, ty + gy]], 4.0 * u, mix(spec.torsoColor, RICK_INK, 0.25));
      for (const sx of [-26 * u, 26 * u]) {
        p.poly([[fx + sx - 6 * u, ty - T.b], [fx + sx + 6 * u, ty - T.b], [fx + sx + 6 * u, ty + T.b], [fx + sx - 6 * u, ty + T.b]], accent, iw);
      }
    } else if (style === "guard_uniform") {
      // V02 / V09 dark navy guard + gold star badge + diagonal Sam Browne strap!
      p.stroke([[cx - T.a * 0.75, ty - T.b], [cx + T.a * 0.75, ty + T.b * 0.55]], 11 * u, "#181a22");
      if (!isBack) p.ell(fx + 26 * u, ty - 28 * u, 11 * u, 11 * u, "#eab308", iw);
    } else if (style === "armor_rivets") {
      // V03 / V06 samurai / ancient brigandine laced armor bands + gold/red dot rivets!
      for (let row = 0; row < 4; row++) {
        const ry = ty - T.b * 0.55 + row * 34 * u;
        p.stroke([[cx - T.a, ry], [cx + T.a, ry]], iw, RICK_INK);
        for (let col = -3; col <= 3; col++) {
          p.dot(cx + col * 20 * u, ry + 16 * u, 3.6 * u, accent);
        }
      }
    } else if (style === "lab_coat" && !isBack) {
      p.poly([[fx - 20 * u, ty - T.b], [fx + 20 * u, ty - T.b], [fx + 14 * u, ty + T.b], [fx - 14 * u, ty + T.b]], accent, iw);
      p.poly([[fx - 10 * u, ty - T.b], [fx + 10 * u, ty - T.b], [fx, ty - T.b + 42 * u]], shirt, iw);
    } else if (style === "apron") {
      p.poly([[cx - T.a * 0.85, ty - 8 * u], [cx + T.a * 0.85, ty - 8 * u], [cx + T.a * 0.85, ty + T.b], [cx - T.a * 0.85, ty + T.b]], shirt, iw);
      if (!isBack) {
        p.poly([[fx - 16 * u, ty - T.b + 10 * u], [fx, ty - T.b + 18 * u], [fx - 16 * u, ty - T.b + 26 * u]], accent, iw * 0.8);
        p.poly([[fx + 16 * u, ty - T.b + 10 * u], [fx, ty - T.b + 18 * u], [fx + 16 * u, ty - T.b + 26 * u]], accent, iw * 0.8);
      }
    } else if (style === "bomber_shearling") {
      p.stroke([[fx, ty - T.b + 24 * u], [fx, ty + T.b]], iw, RICK_INK);
      p.ell(fx - 22 * u, ty - T.b + 14 * u, 24 * u, 15 * u, "#f3ebd8", iw);
      p.ell(fx + 22 * u, ty - T.b + 14 * u, 24 * u, 15 * u, "#f3ebd8", iw);
    } else if (style === "tank_tattoo" && !isBack) {
      // V09 hulking inmate white tank + anchor chest emblem
      p.ell(fx, ty - T.b + 12 * u, 30 * u, 26 * u, RICK_HEAD_WHITE, iw);
      p.stroke([[fx + 28 * u, ty - 8 * u], [fx + 28 * u, ty + 18 * u]], 3.2 * u, "#2b4257");
      p.arc(fx + 28 * u, ty + 8 * u, 11 * u, 10 * u, 15, 165, 3.2 * u, "#2b4257");
    }

    // Optional waist belt
    if (spec.beltColor) {
      const by = ty + T.b * 0.56;
      p.poly([[cx - T.a, by - 9 * u], [cx + T.a, by - 9 * u], [cx + T.a, by + 9 * u], [cx - T.a, by + 9 * u]], spec.beltColor, iw);
      if (!isBack) p.poly([[fx - 12 * u, by - 10 * u], [fx + 12 * u, by - 10 * u], [fx + 12 * u, by + 10 * u], [fx - 12 * u, by + 10 * u]], "#eab308", iw);
    }

    // Diegetic chest label badge (V01 "NEW GUY", V09 "4417"!)
    if (spec.badgeText && !isBack) {
      const bx = fx + 18 * u;
      const by = ty - 22 * u;
      const bw = Math.max(46 * u, spec.badgeText.length * 10.5 * u);
      p.poly([[bx - bw / 2, by - 14 * u], [bx + bw / 2, by - 14 * u], [bx + bw / 2, by + 14 * u], [bx - bw / 2, by + 14 * u]], "#ffffff", iw * 0.85);
      const [tx, tyText] = p.P(bx, by + 4 * u);
      p.g.save();
      p.g.fillStyle = RICK_INK;
      p.g.font = `900 ${Math.round(14 * u)}px 'Segoe UI', Arial, sans-serif`;
      p.g.textAlign = "center";
      p.g.fillText(spec.badgeText, tx, tyText);
      p.g.restore();
    }
  });
}

// ---------------- 5. 18 DUAL-ARM 2-BONE IK GESTURES (ZERO LOLLIPOP BALLS!) ----------------

interface HandGoal {
  dx: number;       // offset from shoulder in u (multiplied by side -1/+1)
  dy: number;       // vertical offset from shoulder in u
  bend: 1 | -1;     // elbow bend sign (multiplied by side)
  inFront: boolean;
}

const ARM_GOALS: Record<ArmGestureV2, HandGoal> = {
  relaxed:      { dx: 12,  dy: 94,  bend: 1,  inFront: false },
  hips:         { dx: -4,  dy: 66,  bend: 1,  inFront: true  }, // Classic Rick akimbo < > !
  clasp_belly:  { dx: -46, dy: 72,  bend: 1,  inFront: true  }, // Polite / smug hands clasped over belly!
  folded:       { dx: -56, dy: 44,  bend: 1,  inFront: true  }, // Crossed chest authority!
  point_out:    { dx: 96,  dy: 8,   bend: 1,  inFront: true  }, // Crisp jabbing point outward!
  point_up:     { dx: 48,  dy: -72, bend: 1,  inFront: true  }, // Eureka / finger raised!
  prop_cheek:   { dx: 56,  dy: -38, bend: 1,  inFront: true  }, // V09 Warden U/J-hook showcase beside cheek!
  prop_chest:   { dx: 24,  dy: 22,  bend: 1,  inFront: true  }, // Holding coffee / mug / clipboard at chest!
  prop_cradle:  { dx: -16, dy: 28,  bend: 1,  inFront: true  }, // V03 two-hand heavy prop cradle!
  tada_wide:    { dx: 84,  dy: -54, bend: 1,  inFront: true  }, // V05 showman wide V-reveal!
  shrug_open:   { dx: 64,  dy: 22,  bend: 1,  inFront: true  }, // "What can ya do?" open palms!
  clutch_chest: { dx: -32, dy: 16,  bend: 1,  inFront: true  }, // V07 startled / agony chest clutch!
  grip_wheel:   { dx: -18, dy: 18,  bend: 1,  inFront: true  }, // V04/V08 cockpit steering wheel / lap bar!
  cane_plant:   { dx: 42,  dy: 78,  bend: 1,  inFront: true  }, // V10 boss planting walking cane!
  hand_extend:  { dx: 76,  dy: 32,  bend: 1,  inFront: true  }, // Handing over cash / briefcase!
  fist_pump:    { dx: 44,  dy: -68, bend: 1,  inFront: true  }, // Celebratory punch!
  wave_high:    { dx: 72,  dy: -66, bend: 1,  inFront: true  }, // Frantic or friendly wave!
  wipe_brow:    { dx: -26, dy: -66, bend: 1,  inFront: true  }, // Relief / nervous brow wipe!
};

function drawRickPropV2(
  p: Pen,
  prop: RickPropV2,
  hand: P2,
  side: -1 | 1,
  u: number,
  iw: number,
  swatchHex = "#f48fb1",
  swatchLabel = "P-618"
) {
  if (!prop) return;
  const [hx, hy] = hand;
  if (prop === "mug" || prop === "coffee") {
    const col = prop === "mug" ? "#e5a328" : "#d96b38";
    p.poly([[hx - 14 * u, hy - 22 * u], [hx + 14 * u, hy - 22 * u], [hx + 12 * u, hy + 18 * u], [hx - 12 * u, hy + 18 * u]], col, iw);
    if (prop === "mug") p.ell(hx, hy - 23 * u, 16 * u, 7 * u, "#fffaf0", iw * 0.85);
    else p.poly([[hx - 16 * u, hy - 26 * u], [hx + 16 * u, hy - 26 * u], [hx + 15 * u, hy - 20 * u], [hx - 15 * u, hy - 20 * u]], "#f8fafc", iw * 0.8);
  } else if (prop === "cocktail") {
    p.stroke([[hx, hy + 10 * u], [hx, hy - 14 * u]], 3.2 * u, "#e2e8f0");
    p.stroke([[hx - 11 * u, hy + 10 * u], [hx + 11 * u, hy + 10 * u]], 3.2 * u, "#e2e8f0");
    p.poly([[hx - 18 * u, hy - 34 * u], [hx + 18 * u, hy - 34 * u], [hx, hy - 12 * u]], "#f5b832", iw);
    p.dot(hx + 4 * u, hy - 32 * u, 4.5 * u, "#dc2626");
  } else if (prop === "dollars") {
    p.poly([[hx - 22 * u, hy - 11 * u], [hx + 22 * u, hy - 11 * u], [hx + 22 * u, hy + 11 * u], [hx - 22 * u, hy + 11 * u]], "#4ade80", iw);
    p.poly([[hx - 7 * u, hy - 11 * u], [hx + 7 * u, hy - 11 * u], [hx + 7 * u, hy + 11 * u], [hx - 7 * u, hy + 11 * u]], "#fef08a", iw * 0.7);
  } else if (prop === "stopwatch") {
    // V09 crisp stopwatch held beside cheek!
    p.ell(hx, hy - 18 * u, 18 * u, 18 * u, "#e2e8f0", iw);
    p.ell(hx, hy - 18 * u, 13 * u, 13 * u, "#ffffff", iw * 0.7);
    p.stroke([[hx, hy - 18 * u], [hx + 7 * u, hy - 24 * u]], 2.6 * u, "#dc2626");
    p.poly([[hx - 5 * u, hy - 41 * u], [hx + 5 * u, hy - 41 * u], [hx + 5 * u, hy - 35 * u], [hx - 5 * u, hy - 35 * u]], "#94a3b8", iw * 0.7);
  } else if (prop === "gavel") {
    p.stroke([[hx, hy], [hx + side * 34 * u, hy - 22 * u]], 4.4 * u, "#7c4a26");
    const gx = hx + side * 34 * u;
    const gy = hy - 22 * u;
    p.poly([[gx - 10 * u, gy - 16 * u], [gx + 10 * u, gy - 16 * u], [gx + 10 * u, gy + 16 * u], [gx - 10 * u, gy + 16 * u]], "#5c3318", iw);
  } else if (prop === "clipboard") {
    p.poly([[hx - 18 * u, hy - 24 * u], [hx + 18 * u, hy - 24 * u], [hx + 18 * u, hy + 22 * u], [hx - 18 * u, hy + 22 * u]], "#a16b3b", iw);
    p.poly([[hx - 13 * u, hy - 18 * u], [hx + 13 * u, hy - 18 * u], [hx + 13 * u, hy + 17 * u], [hx - 13 * u, hy + 17 * u]], "#ffffff", iw * 0.65);
  } else if (prop === "swatch") {
    // V09 P-618 Pantone swatch card!
    p.poly([[hx - 24 * u, hy - 34 * u], [hx + 24 * u, hy - 34 * u], [hx + 24 * u, hy + 20 * u], [hx - 24 * u, hy + 20 * u]], "#ffffff", iw);
    p.poly([[hx - 20 * u, hy - 30 * u], [hx + 20 * u, hy - 30 * u], [hx + 20 * u, hy + 2 * u], [hx - 20 * u, hy + 2 * u]], swatchHex, iw * 0.6);
    const [tx, ty] = p.P(hx, hy + 14 * u);
    p.g.save();
    p.g.fillStyle = RICK_INK;
    p.g.font = `900 ${Math.round(11 * u)}px 'Segoe UI', sans-serif`;
    p.g.textAlign = "center";
    p.g.fillText(swatchLabel, tx, ty);
    p.g.restore();
  } else if (prop === "cane") {
    p.stroke([[hx, hy], [hx + side * 6 * u, 975]], 5.0 * u, "#6b4423");
    p.arc(hx - side * 8 * u, hy + 2 * u, 10 * u, 10 * u, 180, 360, 5.0 * u, "#eab308");
  } else if (prop === "dynamite") {
    for (const dx of [-8 * u, 0, 8 * u]) {
      p.poly([[hx + dx - 4 * u, hy - 26 * u], [hx + dx + 4 * u, hy - 26 * u], [hx + dx + 4 * u, hy + 18 * u], [hx + dx - 4 * u, hy + 18 * u]], "#dc2626", iw * 0.75);
    }
    p.stroke([[hx, hy - 26 * u], [hx + side * 12 * u, hy - 40 * u]], 2.6 * u, "#d4b886");
    p.dot(hx + side * 13 * u, hy - 41 * u, 5.2 * u, "#fde047");
  } else if (prop === "balloon") {
    p.stroke([[hx, hy], [hx + side * 12 * u, hy - 72 * u]], 2.2 * u, RICK_INK);
    p.ell(hx + side * 14 * u, hy - 104 * u, 28 * u, 34 * u, "#ef4444", iw);
    p.ell(hx + side * 6 * u, hy - 114 * u, 6 * u, 10 * u, "rgba(255,255,255,0.45)", 0);
  }
}

// ---------------- 6. MASTER UNIFIED DRAW FUNCTION (FRONT, 3/4 TURN, BACK_3Q, WALK, SPRINT) ----------------

/**
 * Renders an authentic 2026 `@RicksClips3000` character into 600x1000 design space (soles at y = 975).
 * Supports continuous 3/4 turning, 5 body archetypes, 4-mode eyes, 18 dual-arm 2-bone IK gestures,
 * clamped cycloid walk-IK, 3/4-front sprint, and true back_3q over-the-shoulder view!
 */
export function drawRickAuthentic(p: Pen, spec: RickCharSpec, opts: RickDrawOpts = {}) {
  const SOLE = 975;
  const B = RICK_BUILDS[spec.archetype ?? "standard"];
  const u = B.aHead / 100; // head half-width = 100u (~1.34px per u on 600x1000 canvas!)
  const isBack = opts.view === "back_3q";
  const mode = opts.mode ?? "stand";
  const turn = clamp(opts.turn ?? 0, -1, 1);
  const phase = opts.phase ?? 0;
  const tSec = opts.tSec ?? 0;
  const lightAngle = opts.light?.lightAngle ?? rad(-122);
  const ow = B.outerInk * u;
  const iw = B.innerInk * u;
  const lw = B.limbW * u;

  // Subtle organic breathing (0.8..1.4% chest rise — ZERO 5px metronomic bounce!)
  const breath = breathWave(tSec, 3.1, (spec.seed * 0.618) % 1);
  const tremorX = opts.tremorAmp ? Math.sin(tSec * 72 + spec.seed) * 4.5 * u * opts.tremorAmp : 0;
  const tremorTilt = opts.tremorAmp ? Math.cos(tSec * 64 + spec.seed) * 2.8 * opts.tremorAmp : 0;

  // Marshmallow Head & Pill-Rectangle Torso metrics
  const H: Blob = {
    a: B.aHead,
    b: B.aHead * (B.headAspect + 0.025 * (rnd(spec.seed, 1) - 0.5)),
    nTop: 2.10, // plush rounded dome — NEVER pointed!
    nBot: 2.22,
    egg: -0.02,
    asym: 0.025 * turn,
    rot: rad(2.0 * (rnd(spec.seed, 7) - 0.5)),
    noise: 0.003,
    seed: spec.seed,
  };
  const headH = 2 * H.b;
  const torsoH = headH * B.torsoRatio * (1 + 0.012 * breath);
  const legsH = mode === "sit" ? headH * 0.42 : headH * B.legsRatio;
  const narrow34 = 1 - 0.14 * Math.abs(turn);
  const T: Blob = {
    a: H.a * B.torsoW * narrow34,
    b: torsoH * 0.5,
    nTop: B.torsoNTop,
    nBot: B.torsoNBot,
    egg: B.torsoEgg,
    asym: 0,
    rot: 0,
    noise: 0.003,
    seed: spec.seed + 5,
  };

  // Vertical stack grounded cleanly at SOLE = 975
  const cx = 300 + tremorX;
  const walkBounce =
    mode === "sprint"
      ? -18 * Math.abs(Math.sin(phase * Math.PI * 2))
      : mode === "walk"
      ? -9 * Math.abs(Math.sin(phase * Math.PI * 2))
      : mode === "sneak"
      ? 14 - 5 * Math.abs(Math.sin(phase * Math.PI * 2))
      : 0;
  const hipY = SOLE - legsH + walkBounce;
  const ty = hipY - T.b + 10;
  // ZERO neck — chin tucks 4% cleanly onto top of torso!
  const cy = ty - T.b - H.b + 12 - breath * 1.8 * u;

  // Compact Rick ink foot hook helper
  const drawFoot = (ankle: P2, dirX: number, pitchRad: number, col: string) => {
    const len = 1.55 * lw;
    const heel = 0.28 * lw;
    const c = Math.cos(pitchRad);
    const s = Math.sin(pitchRad);
    p.stroke(
      [
        [ankle[0] - dirX * heel * c, ankle[1] - dirX * heel * s],
        [ankle[0] + dirX * len * c, ankle[1] + dirX * len * s],
      ],
      lw * 1.08,
      col
    );
  };

  // ---------------- A. LEGS (STAND / SIT / CLAMPED 2-BONE WALK-IK / 3/4 FRONT SPRINT) ----------------
  const hipHalf = clamp(T.a * 0.40, 26, 62);
  if (mode === "walk" || mode === "sneak") {
    const travelDir = turn >= 0 ? 1 : -1;
    const stride = (mode === "sneak" ? 138 : 200) * (B.legsRatio / 0.96);
    const liftH = mode === "sneak" ? 36 : 46;
    const L1 = legsH * 0.54;
    const L2 = legsH * 0.54;

    const drawWalkLeg = (phOff: number, isFar: boolean) => {
      const ph = (((phase + phOff) % 1) + 1) % 1;
      let fx: number;
      let fy: number;
      let pitch: number;
      if (ph < 0.5) {
        // Stance phase: foot planted solidly on ground moving backward relative to hip!
        const s = ph / 0.5;
        fx = cx + travelDir * lerp(stride * 0.5, -stride * 0.5, s);
        fy = SOLE;
        pitch = 0;
      } else {
        // Swing phase: smooth cycloid lift with clamped natural ankle pitch (NEVER breaks backward!)
        const s = (ph - 0.5) / 0.5;
        fx = cx + travelDir * lerp(-stride * 0.5, stride * 0.5, s);
        fy = SOLE - liftH * Math.sin(Math.PI * s);
        pitch = rad(clamp(Math.sin(Math.PI * s) * 16 - 4, -10, 20));
      }
      const hip: P2 = [cx + (isFar ? -travelDir * 10 : travelDir * 10), hipY - 10];
      const foot: P2 = [fx, fy];
      // Forward knee bend matching travel direction!
      const knee = ik2(hip, foot, L1, L2, travelDir > 0 ? -1 : 1);
      const col = isFar ? RICK_INK_FAR : RICK_INK;
      p.stroke([hip, knee, foot], lw, col);
      drawFoot(foot, travelDir, pitch, col);
    };
    drawWalkLeg(0.5, true);
    drawWalkLeg(0.0, false);
  } else if (mode === "sprint") {
    // Authentic V05 B2 3/4-Front Sprint toward camera with alternating high lifted knees!
    for (const [side, phOff] of [[-1, 0], [1, 0.5]] as Array<[-1 | 1, number]>) {
      const s = Math.sin((phase + phOff) * Math.PI * 2);
      const lift = Math.max(0, s);
      const hip: P2 = [cx + side * hipHalf * 0.85, hipY - 8];
      const knee: P2 = [cx + side * (hipHalf + 14 * lift), hipY + legsH * (0.48 - 0.24 * lift)];
      const foot: P2 = [cx + side * (hipHalf + 18 * lift), SOLE - lift * 62];
      p.stroke([hip, knee, foot], lw, RICK_INK);
      drawFoot(foot, side, rad(lift * 14), RICK_INK);
    }
  } else if (mode === "sit") {
    // Crisp seated legs dangling / resting cleanly forward!
    for (const side of [-1, 1] as Array<-1 | 1>) {
      const hip: P2 = [cx + side * hipHalf * 0.85, hipY - 6];
      const knee: P2 = [cx + side * (hipHalf + 18), hipY + 34];
      const foot: P2 = [cx + side * (hipHalf + 24), SOLE - 4];
      p.stroke([hip, knee, foot], lw, RICK_INK);
      drawFoot(foot, side, 0, RICK_INK);
    }
  } else {
    // Relaxed Rick A-stance!
    for (const side of [-1, 1] as Array<-1 | 1>) {
      const hip: P2 = [cx + side * hipHalf * 0.82, hipY - 12];
      const foot: P2 = [cx + side * (hipHalf + 18), SOLE];
      p.stroke([hip, foot], lw, RICK_INK);
      drawFoot(foot, side, 0, RICK_INK);
    }
  }

  // Apply torso spine lean around hips (V10 40° forward bend!)
  const leanRad = rad((opts.leanDeg ?? 0) + (mode === "sneak" ? (turn >= 0 ? 14 : -14) : 0));
  p.rot = leanRad !== 0 ? [leanRad, cx, hipY] : null;

  // ---------------- B. SOLVE DUAL 2-BONE ARMS (BACK LAYER FIRST, FRONT LAYER AFTER TORSO!) ----------------
  const upperL = torsoH * 0.34;
  const foreL = torsoH * 0.34;

  const solveArm = (side: -1 | 1, gTo: ArmGestureV2, gFrom?: ArmGestureV2, blend = 1) => {
    const sh: P2 = [cx + side * (T.a * 0.90), ty - T.b * 0.56];
    let goal = ARM_GOALS[gTo] ?? ARM_GOALS.relaxed;
    if (gFrom && gFrom !== gTo && blend < 0.999) {
      const gf = ARM_GOALS[gFrom] ?? ARM_GOALS.relaxed;
      goal = {
        dx: lerp(gf.dx, goal.dx, blend),
        dy: lerp(gf.dy, goal.dy, blend),
        bend: goal.bend,
        inFront: goal.inFront || gf.inFront,
      };
    }
    // Walk/sprint natural opposing arm swing when gesture is "relaxed"!
    let swingDx = 0;
    let swingDy = 0;
    if ((mode === "walk" || mode === "sprint" || mode === "sneak") && gTo === "relaxed") {
      const amp = mode === "sprint" ? 56 : 36;
      const w = Math.sin(phase * Math.PI * 2 + (side > 0 ? 0 : Math.PI));
      swingDx = w * amp * (turn >= 0 ? 1 : -1) * side;
      swingDy = -Math.abs(w) * (mode === "sprint" ? 28 : 12);
    }
    const hand: P2 = [sh[0] + side * (goal.dx + swingDx) * u * 1.15, sh[1] + (goal.dy + swingDy) * u * 1.15];
    const elbow = ik2(sh, hand, upperL, foreL, (side * goal.bend) > 0 ? 1 : -1);
    return { sh, elbow, hand, inFront: goal.inFront };
  };

  const armLState = solveArm(-1, opts.armL ?? "relaxed", opts.armLFrom, opts.armLBlend ?? 1);
  const armRState = solveArm(1, opts.armR ?? "relaxed", opts.armRFrom, opts.armRBlend ?? 1);

  const drawSolvedArm = (st: ReturnType<typeof solveArm>, side: -1 | 1, prop: RickPropV2 | undefined, isFar: boolean) => {
    const col = isFar ? RICK_INK_FAR : RICK_INK;
    // Clean round-capped dark-ink stroke — ZERO black lollipop ball at hand!
    p.stroke([st.sh, st.elbow, st.hand], lw, col);
    drawRickPropV2(p, prop ?? null, st.hand, side, u * 1.45, iw, opts.propSwatchHex, opts.propSwatchLabel);
  };

  // Far-side & behind-body arms first
  if (!armLState.inFront) drawSolvedArm(armLState, -1, opts.propL, turn > 0.35);
  if (!armRState.inFront) drawSolvedArm(armRState, 1, opts.propR, turn < -0.35);

  // ---------------- C. STURDY PILL-RECTANGLE TORSO ----------------
  const tp = blobPts(cx, ty, T, 64);
  const desat = opts.desaturate ?? 1.0;
  const torsoBase = desat < 0.99 ? mix("#82858c", spec.torsoColor, desat) : spec.torsoColor;
  const torsoShadow = mix(torsoBase, "#1f2433", 0.30);
  p.gradFill(tp, torsoBase, torsoShadow, lightAngle, 0.25);
  drawTorsoDetails(p, spec, cx, ty, T, tp, u, iw, turn, isBack);
  // Bold uniform outer contour (k = 0.14 — NEVER wispy lit side!)
  p.inkRing(tp, ow, thickAngle(lightAngle), 0.14, RICK_INK);

  // Front-layer arms & held props cleanly overlapping torso!
  if (armLState.inFront) drawSolvedArm(armLState, -1, opts.propL, false);
  if (armRState.inFront) drawSolvedArm(armRState, 1, opts.propR, false);

  // ---------------- D. PURE WHITE MARSHMALLOW HEAD + BRIM SHADOW + 4-MODE FACE ----------------
  const headTiltRad = rad((opts.headTiltDeg ?? 0) + tremorTilt);
  if (headTiltRad !== 0) {
    // Combine spine lean + lagged head tilt cleanly about chin/neck pivot!
    const chinPivot: P2 = p.P(cx, cy + H.b * 0.85);
    p.rot = [leanRad + headTiltRad, chinPivot[0], chinPivot[1], chinPivot[0] - cx, chinPivot[1] - (cy + H.b * 0.85)];
  }

  const hp = blobPts(cx, cy, H, 72);
  const headBase = opts.light?.headTintOverride ?? RICK_HEAD_WHITE;
  const ambTint = opts.light?.ambientTint ?? "#cfd7e3";
  const headShadow = mix(headBase, ambTint, opts.light?.ambientStrength ?? 0.22);
  p.shadedFill(hp, headBase, headShadow, lightAngle, H.a, 0.42, 0.94, 1.24);

  // Mandatory curved forehead cast shadow under hats & bangs!
  if (hasBrimShadow(spec.headwear)) {
    p.clip(hp, () => {
      p.ell(cx, cy - H.b + 24 * u, H.a * 1.15, 12 * u, "rgba(22,18,34,0.18)", 0);
    });
  }

  // Bold uniform head contour (k = 0.14)
  p.inkRing(hp, ow, thickAngle(lightAngle), 0.14, RICK_INK);

  // Comic V10 ear steam puffs shooting sideways on purple rage!
  if (opts.earSteamU && opts.earSteamU > 0.02) {
    const su = opts.earSteamU;
    for (const sx of [-1, 1]) {
      for (let k = 0; k < 3; k++) {
        const d = (18 + k * 22 + su * 36) * u;
        const r = (10 + k * 5) * u * (1 - su * 0.35);
        p.ell(cx + sx * (H.a + d * 0.35), cy - 4 * u - k * 4 * u, r, r * 0.85, "rgba(248,250,252,0.86)", iw * 0.65);
      }
    }
  }

  // Face (omitted on back_3q!) — Unified 3/4 Turn keeps BOTH eyes visible, ZERO nose, ZERO ears!
  if (!isBack) {
    const face = RICK_FACES_V2[opts.expr ?? "neutral"];
    const fx = cx + 34 * u * turn;
    const ey = cy - 4 * u;
    const exL = fx - 27.5 * u * (1 - (turn > 0 ? 0.34 : 0.08) * Math.abs(turn));
    const exR = fx + 27.5 * u * (1 - (turn < 0 ? 0.34 : 0.08) * Math.abs(turn));
    const xScL = 1 - (turn > 0 ? 0.22 : 0.04) * Math.abs(turn);
    const xScR = 1 - (turn < 0 ? 0.22 : 0.04) * Math.abs(turn);
    const lx = clamp(opts.lookX ?? 0, -1, 1);
    const ly = clamp(opts.lookY ?? 0, -1, 1);
    const blink = clamp(opts.blink ?? 0, 0, 1);

    drawRickEyeV2(p, face.eyeL, exL, ey, u, -1, lx, ly, blink, xScL, face.shockAsym ? 1.12 : 1.0, opts.bullseyeEyes);
    drawRickEyeV2(p, face.eyeR, exR, ey, u, 1, lx, ly, blink, xScR, face.shockAsym ? 0.92 : 1.0, opts.bullseyeEyes);

    // Optional clean circular glasses (V05 Assay Expert!)
    if (spec.glasses) {
      p.ell(exL, ey, 21.0 * u * xScL, 21.0 * u, "rgba(255,255,255,0.20)", 4.4 * u);
      p.ell(exR, ey, 21.0 * u * xScR, 21.0 * u, "rgba(255,255,255,0.20)", 4.4 * u);
      p.stroke([[exL + 21.0 * u * xScL, ey], [exR - 21.0 * u * xScR, ey]], 4.4 * u, RICK_INK);
    }

    // Thick bold round-capped independent L/R eyebrows (`6.8u`, tight above eyes!)
    const bL = opts.browL ?? face.browL;
    const bR = opts.browR ?? face.browR;
    const by0 = ey - 22.0 * u;
    p.stroke([[exL - 15.0 * u * xScL, by0 + bL[1] * 1.55 * u], [exL + 13.5 * u * xScL, by0 + bL[0] * 1.55 * u]], 6.8 * u, RICK_INK);
    p.stroke([[exR - 13.5 * u * xScR, by0 + bR[0] * 1.55 * u], [exR + 15.0 * u * xScR, by0 + bR[1] * 1.55 * u]], 6.8 * u, RICK_INK);

    // Facial hair (moustache / beard)
    const fh = spec.facialHair ?? "none";
    const fhc = spec.hairColor ?? "#3a2820";
    const my = cy + 28 * u;
    if (fh === "beard") {
      p.clip(hp, () => {
        p.ell(fx, cy + H.b * 0.65, H.a * 0.92, H.b * 0.62, fhc, iw);
      });
      p.inkRing(hp, ow, thickAngle(lightAngle), 0.14, RICK_INK);
    }
    drawRickMouthV2(p, face.mouth, fx, my, u, turn, opts.quoteOpen ?? 0);

    if (fh === "handlebar") {
      for (const sx of [-1, 1]) {
        p.stroke(curve([fx, my - 6 * u], [fx + sx * 22 * u, my - 2 * u], [fx + sx * 38 * u, my - 15 * u]), 7.6 * u, fhc);
      }
    } else if (fh === "walrus") {
      p.ell(fx - 15 * u, my - 4 * u, 19 * u, 11 * u, fhc, iw * 0.75);
      p.ell(fx + 15 * u, my - 4 * u, 19 * u, 11 * u, fhc, iw * 0.75);
    }

    // Comic anxiety sweat drop & V07 outward-bursting tears!
    if (opts.sweatDrop) {
      const sx = cx + (turn >= 0 ? -1 : 1) * (H.a * 0.68);
      const sy = cy - H.b * 0.38;
      p.poly([[sx, sy - 18 * u], [sx + 11 * u, sy + 4 * u], [sx, sy + 14 * u], [sx - 11 * u, sy + 4 * u]], RICK_SWEAT, iw * 0.8);
    }
    if (opts.tearBurstU && opts.tearBurstU > 0.02) {
      const tu = opts.tearBurstU;
      for (const sx of [-1, 1]) {
        for (let k = 0; k < 2; k++) {
          const d = (24 + k * 24 + tu * 44) * u;
          p.ell(fx + sx * (28 * u + d * 0.6), ey + 6 * u + k * 10 * u + tu * 16 * u, 9.2 * u, 5.6 * u, RICK_SWEAT, iw * 0.7, 0, 360, sx * 22);
        }
      }
    }
    if (opts.angerVein) {
      const vx = fx + 36 * u;
      const vy = cy - 42 * u;
      p.stroke([[vx - 11 * u, vy - 3 * u], [vx - 3 * u, vy - 3 * u], [vx - 3 * u, vy - 11 * u]], 4.0 * u, "#dc2626");
      p.stroke([[vx + 11 * u, vy + 3 * u], [vx + 3 * u, vy + 3 * u], [vx + 3 * u, vy + 11 * u]], 4.0 * u, "#dc2626");
    }
  }

  // Headwear drawn LAST over crown cleanly!
  drawHeadwear(p, spec, cx, cy, H, u, turn, ow, iw, isBack);
  p.rot = null;
}
