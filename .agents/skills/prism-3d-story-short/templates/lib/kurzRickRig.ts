// ============================================================================
// Prism-Toon KurzChar v6.2 — Animated by Rick-Authentic v2 Acting Engine!
// Drop-in visual replacement for `drawRickAuthentic()` preserving 100% of:
//   - All 20 Rick-v2 expressions, 4-mode eye grammar (dots, D-lids, happy arcs, asymmetric shock_ring)
//   - 2D (lookX, lookY) world-space eye saccades, smart blinks, independent L/R eyebrows
//   - All 18 dual-arm 2-bone IK gestures + spring blending + held props anchored to wrist
//   - Stand, sit, clamped cycloid walk-IK, sneak, 3/4-front sprint, and true back_3q OTS view
//   - Sweat drop, tremor, leanDeg, headTiltDeg, organic breathing
// While rendering authentic Prism-Toon / KurzChar v6.2 characters:
//   - Warm hue-shifted 2-tone cel shading (`warmShade`), rosy cheeks, subtle Kurz oval nose
//   - Short sturdy neck seated inside recessed collar + front collar lip
//   - Real jointed tapered sleeved arms (`pathJointedLimb`) + rounded mitten hands & gloves (ZERO stick lines!)
//   - Real tapered trousers/pants & rounded Kurz boots/shoes (ZERO stick legs!)
//   - Flowing S-curved hero capes & bespoke costumes (Doom, Toddler Franklin, Thor, Sentry, Dr. Strange + NPCs)
//   - Signature Prism-Toon `#211522` uniform plum outer silhouette (`stampPlumSilhouette`)!
// Design space: 600 x 1000 units, soles grounded at y = 975.
// ============================================================================
import { mix } from "./toon";
import { ArmGestureV2, RickExprV2, breathWave, clamp, lerp } from "./rickActingEngine";
import { RickCharSpec, RickDrawOpts, RickPropV2 } from "./rickAuthenticRig";

type P2 = [number, number];

export const KURZ_PLUM_INK = "#211522";
const KURZ_EYE_INK = "#241030";
const KURZ_MOUTH_DARK = "#5a1a28";
const KURZ_TONGUE = "#ee6b7a";
const KURZ_SWEAT = "#4cc9ff";

const rad = (d: number) => (d * Math.PI) / 180;
const vAdd = (a: P2, b: P2): P2 => [a[0] + b[0], a[1] + b[1]];
const vSub = (a: P2, b: P2): P2 => [a[0] - b[0], a[1] - b[1]];
const vMul = (a: P2, k: number): P2 => [a[0] * k, a[1] * k];
const vLen = (a: P2): number => Math.hypot(a[0], a[1]) || 1;
const vNorm = (a: P2): P2 => {
  const l = vLen(a);
  return [a[0] / l, a[1] / l];
};

function parseHex(h: string): [number, number, number] {
  const c = h.replace("#", "");
  const n = parseInt(c.length === 3 ? c.split("").map((x) => x + x).join("") : c, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function toHex(r: number, g: number, b: number): string {
  const f = (x: number) => clamp(Math.round(x), 0, 255).toString(16).padStart(2, "0");
  return `#${f(r)}${f(g)}${f(b)}`;
}
/** Authentic KurzLab warm hue-shifted cel shadow (never muddy grey!). */
export function warmShade(hex: string, k = 0.22): string {
  const [r, g, b] = parseHex(hex);
  const tr = r * 0.72;
  const tg = g * 0.50;
  const tb = Math.min(255, b * 0.78 + 12);
  return toHex(lerp(r, tr, k), lerp(g, tg, k), lerp(b, tb, k));
}
function lightTint(hex: string, k = 0.22): string {
  const [r, g, b] = parseHex(hex);
  return toHex(lerp(r, 255, k), lerp(g, 255, k), lerp(b, 255, k));
}
function desatColor(hex: string, sat: number): string {
  return sat < 0.99 ? mix("#838690", hex, sat) : hex;
}

/** Exact 2-bone planar IK solver for jointed Kurz elbows & knees. */
function ik2(a: P2, b: P2, l1: number, l2: number, bend: 1 | -1): P2 {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const d = clamp(Math.hypot(dx, dy), Math.abs(l1 - l2) + 0.5, l1 + l2 - 0.5);
  const cosA = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1);
  const ang = Math.atan2(dy, dx) + bend * Math.acos(cosA);
  return [a[0] + Math.cos(ang) * l1, a[1] + Math.sin(ang) * l1];
}

// ---------------- CANVAS2D PRISM-TOON PRIMITIVES (SMOOTH CLOSED, SHADED FILL, JOINTED LIMB) ----------------

function smoothClosed(g: CanvasRenderingContext2D, pts: P2[], t = 1 / 6) {
  const n = pts.length;
  g.beginPath();
  g.moveTo(pts[0][0], pts[0][1]);
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const p3 = pts[(i + 2) % n];
    const c1x = p1[0] + (p2[0] - p0[0]) * t;
    const c1y = p1[1] + (p2[1] - p0[1]) * t;
    const c2x = p2[0] - (p3[0] - p1[0]) * t;
    const c2y = p2[1] - (p3[1] - p1[1]) * t;
    g.bezierCurveTo(c1x, c1y, c2x, c2y, p2[0], p2[1]);
  }
  g.closePath();
}

function shadedFill(
  g: CanvasRenderingContext2D,
  pathFn: () => void,
  base: string,
  shd?: string,
  lightOff: P2 = [-10, -8]
) {
  const shadowCol = shd ?? warmShade(base, 0.24);
  g.save();
  pathFn();
  g.clip();
  pathFn();
  g.fillStyle = shadowCol;
  g.fill();
  g.save();
  g.translate(lightOff[0], lightOff[1]);
  pathFn();
  g.fillStyle = base;
  g.fill();
  g.restore();
  g.restore();
}

function ellipsePath(g: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number, ang = 0) {
  g.beginPath();
  g.ellipse(cx, cy, Math.max(0.5, rx), Math.max(0.5, ry), ang, 0, Math.PI * 2);
  g.closePath();
}

function capsulePath(g: CanvasRenderingContext2D, a: P2, b: P2, r: number) {
  const d = vSub(b, a);
  const L = Math.hypot(d[0], d[1]);
  const ang = Math.atan2(d[1], d[0]);
  g.save();
  g.translate(a[0], a[1]);
  g.rotate(ang);
  g.beginPath();
  g.arc(0, 0, r, Math.PI / 2, (3 * Math.PI) / 2);
  g.arc(L, 0, r, -Math.PI / 2, Math.PI / 2);
  g.closePath();
  g.restore();
}

/** Exact port of `kurzlab.py:path_jointed_limb()` — straight upper arm -> tight rounded elbow -> straight forearm! */
function pathJointedLimb(g: CanvasRenderingContext2D, p0: P2, p1: P2, p2: P2, w0: number, w1: number, fillet = 22) {
  const d1 = vSub(p1, p0);
  const d2 = vSub(p2, p1);
  const L1 = Math.hypot(d1[0], d1[1]);
  const L2 = Math.hypot(d2[0], d2[1]);
  if (L1 < 2 || L2 < 2) {
    capsulePath(g, p0, p2, (w0 + w1) * 0.25);
    return;
  }
  const u1 = vNorm(d1);
  const u2 = vNorm(d2);
  const rMin = Math.max(w0, w1) * 0.54;
  const rf = Math.min(Math.max(rMin, Math.min(fillet, L1 * 0.42, L2 * 0.42)), L1 * 0.46, L2 * 0.46);
  const a = vSub(p1, vMul(u1, rf));
  const b = vAdd(p1, vMul(u2, rf));

  const pts: P2[] = [];
  const tangs: P2[] = [];
  const ts: number[] = [];
  const tot = Math.max(1, L1 - rf + 2 * rf + (L2 - rf));

  for (let i = 0; i < 5; i++) {
    const f = i / 5;
    pts.push([lerp(p0[0], a[0], f), lerp(p0[1], a[1], f)]);
    tangs.push(u1);
    ts.push(((L1 - rf) * f) / tot);
  }
  const nArc = 8;
  for (let i = 0; i <= nArc; i++) {
    const f = i / nArc;
    const s = 1 - f;
    const px = s * s * a[0] + 2 * s * f * p1[0] + f * f * b[0];
    const py = s * s * a[1] + 2 * s * f * p1[1] + f * f * b[1];
    const dpx = 2 * s * (p1[0] - a[0]) + 2 * f * (b[0] - p1[0]);
    const dpy = 2 * s * (p1[1] - a[1]) + 2 * f * (b[1] - p1[1]);
    pts.push([px, py]);
    tangs.push(vNorm([dpx, dpy]));
    ts.push((L1 - rf + 2 * rf * f) / tot);
  }
  for (let i = 1; i <= 5; i++) {
    const f = i / 5;
    pts.push([lerp(b[0], p2[0], f), lerp(b[1], p2[1], f)]);
    tangs.push(u2);
    ts.push((L1 - rf + 2 * rf + (L2 - rf) * f) / tot);
  }

  const left: P2[] = [];
  const right: P2[] = [];
  for (let i = 0; i < pts.length; i++) {
    const nrm: P2 = [-tangs[i][1], tangs[i][0]];
    const hw = (w0 + (w1 - w0) * Math.pow(ts[i], 0.85)) * 0.5;
    left.push([pts[i][0] + nrm[0] * hw, pts[i][1] + nrm[1] * hw]);
    right.push([pts[i][0] - nrm[0] * hw, pts[i][1] - nrm[1] * hw]);
  }

  g.beginPath();
  g.moveTo(left[0][0], left[0][1]);
  for (let i = 1; i < left.length; i++) g.lineTo(left[i][0], left[i][1]);
  const lastN: P2 = [-tangs[tangs.length - 1][1], tangs[tangs.length - 1][0]];
  const lastT = tangs[tangs.length - 1];
  const lastP = pts[pts.length - 1];
  for (let k = 1; k < 8; k++) {
    const ang = (Math.PI * k) / 8;
    const vx = lastN[0] * Math.cos(ang) + lastT[0] * Math.sin(ang);
    const vy = lastN[1] * Math.cos(ang) + lastT[1] * Math.sin(ang);
    g.lineTo(lastP[0] + vx * (w1 * 0.5), lastP[1] + vy * (w1 * 0.5));
  }
  for (let i = right.length - 1; i >= 0; i--) g.lineTo(right[i][0], right[i][1]);
  const firstN: P2 = [-tangs[0][1], tangs[0][0]];
  const firstT = tangs[0];
  const firstP = pts[0];
  for (let k = 1; k < 8; k++) {
    const ang = (Math.PI * k) / 8;
    const vx = -firstN[0] * Math.cos(ang) - firstT[0] * Math.sin(ang);
    const vy = -firstN[1] * Math.cos(ang) - firstT[1] * Math.sin(ang);
    g.lineTo(firstP[0] + vx * (w0 * 0.5), firstP[1] + vy * (w0 * 0.5));
  }
  g.closePath();
}

// ---------------- SIGNATURE PRISM-TOON PLUM OUTER SILHOUETTE STAMPER ----------------

let _silCanvas: HTMLCanvasElement | null = null;
let _silCtx: CanvasRenderingContext2D | null = null;

/**
 * Stamps crisp `#211522` Prism-Toon outer plum silhouette outline around an already-drawn
 * lineless cel-shaded character canvas (mirrors `add_plum_outline()` in `cast_models.py`!).
 */
export function stampPlumSilhouette(
  targetCtx: CanvasRenderingContext2D,
  srcCanvas: HTMLCanvasElement,
  outlinePx = 4.2,
  inkHex = KURZ_PLUM_INK
) {
  const w = srcCanvas.width;
  const h = srcCanvas.height;
  if (!_silCanvas || _silCanvas.width !== w || _silCanvas.height !== h) {
    _silCanvas = document.createElement("canvas");
    _silCanvas.width = w;
    _silCanvas.height = h;
    _silCtx = _silCanvas.getContext("2d")!;
  }
  const sc = _silCtx!;
  sc.clearRect(0, 0, w, h);
  sc.globalCompositeOperation = "source-over";
  sc.drawImage(srcCanvas, 0, 0);
  sc.globalCompositeOperation = "source-in";
  sc.fillStyle = inkHex;
  sc.fillRect(0, 0, w, h);
  sc.globalCompositeOperation = "source-over";

  targetCtx.clearRect(0, 0, w, h);
  // 12-direction ring dilation -> buttery smooth round plum silhouette contour!
  const steps = 12;
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    targetCtx.drawImage(_silCanvas, Math.cos(a) * outlinePx, Math.sin(a) * outlinePx);
  }
  // Inner crisp pass to seal any tiny thin gaps
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    targetCtx.drawImage(_silCanvas, Math.cos(a) * outlinePx * 0.55, Math.sin(a) * outlinePx * 0.55);
  }
  targetCtx.drawImage(srcCanvas, 0, 0);
}

// ---------------- KURZ PALETTE & HERO IDENTITY PROFILES ----------------

interface KurzVisualProfile {
  heroKind: "doom" | "franklin" | "thor" | "sentry" | "strange" | "civilian";
  skin: string;
  skinSh: string;
  blush: string;
  shirt: string;
  shirtSh: string;
  sleeveCol: string;
  gloveCol: string | null;
  pants: string;
  pantsSh: string;
  shoes: string;
  shoesSh: string;
  hair: string;
  hairSh: string;
  capeCol: string | null;
  capeSh: string | null;
  capeCollarH: number;
  capeTrim: string | null;
  headW: number;
  headH: number;
  torsoH: number;
  shW: number;
  waistW: number;
  hipW: number;
  legsH: number;
  armW0: number;
  armW1: number;
  legW0: number;
  legW1: number;
  shoeL: number;
  shoeH: number;
  neckH: number;
}

const CIV_SKINS: Array<[string, string, string]> = [
  ["#FAD0B0", "#E3A77E", "#EA7B73"],
  ["#F4BE94", "#D49368", "#DF6F63"],
  ["#DDA076", "#B6784F", "#C45D4E"],
  ["#FCE0C8", "#DFB391", "#EE867E"],
  ["#B97D56", "#8F5A38", "#A55243"],
];

function resolveKurzProfile(spec: RickCharSpec, desat: number): KurzVisualProfile {
  const id = spec.id.toLowerCase();
  const c = (hex: string) => desatColor(hex, desat);

  if (id === "doom" || spec.headwear === "doom_hood") {
    return {
      heroKind: "doom",
      skin: "#CBD5E1", skinSh: "#64748B", blush: "#94A3B8",
      shirt: c("#15803D"), shirtSh: c("#0F4C28"),
      sleeveCol: c("#94A3B8"), gloveCol: c("#475569"),
      pants: c("#64748B"), pantsSh: c("#475569"),
      shoes: c("#14532D"), shoesSh: c("#052E16"),
      hair: "#15803D", hairSh: "#0F4C28",
      capeCol: c("#15803D"), capeSh: c("#0D4A26"), capeCollarH: 0, capeTrim: null,
      headW: 196, headH: 214, torsoH: 248, shW: 206, waistW: 168, hipW: 170, legsH: 256,
      armW0: 48, armW1: 36, legW0: 68, legW1: 50, shoeL: 64, shoeH: 28, neckH: 18,
    };
  }
  if (id === "franklin" || spec.headwear === "blonde_tuft") {
    return {
      heroKind: "franklin",
      skin: "#FAD2B4", skinSh: "#E4A87E", blush: "#EE8278",
      shirt: c("#2277D4"), shirtSh: c("#16529A"),
      sleeveCol: c("#2277D4"), gloveCol: null,
      pants: c("#1D62B5"), pantsSh: c("#144583"),
      shoes: c("#F1F5F9"), shoesSh: c("#CBD5E1"),
      hair: "#F6C945", hairSh: "#D4A11E",
      capeCol: null, capeSh: null, capeCollarH: 0, capeTrim: null,
      headW: 204, headH: 208, torsoH: 176, shW: 166, waistW: 150, hipW: 152, legsH: 178,
      armW0: 40, armW1: 30, legW0: 54, legW1: 42, shoeL: 54, shoeH: 24, neckH: 14,
    };
  }
  if (id === "thor" || spec.headwear === "winged_helm") {
    return {
      heroKind: "thor",
      skin: "#F5C59D", skinSh: "#D89A6E", blush: "#E57A6B",
      shirt: c("#263244"), shirtSh: c("#141B26"),
      sleeveCol: c("#94A3B8"), gloveCol: null,
      pants: c("#1E293B"), pantsSh: c("#0F172A"),
      shoes: c("#475569"), shoesSh: c("#1E293B"),
      hair: "#EAB308", hairSh: "#B47B09",
      capeCol: c("#C81E2B"), capeSh: c("#8A121C"), capeCollarH: 0, capeTrim: null,
      headW: 196, headH: 212, torsoH: 244, shW: 216, waistW: 174, hipW: 174, legsH: 252,
      armW0: 50, armW1: 38, legW0: 70, legW1: 52, shoeL: 64, shoeH: 28, neckH: 18,
    };
  }
  if (id === "sentry" || spec.badgeText === "S") {
    return {
      heroKind: "sentry",
      skin: "#F8CAA4", skinSh: "#DC9E74", blush: "#EA7E72",
      shirt: c("#FACC15"), shirtSh: c("#CA8A04"),
      sleeveCol: c("#FACC15"), gloveCol: c("#1D4ED8"),
      pants: c("#EAB308"), pantsSh: c("#A16207"),
      shoes: c("#1D4ED8"), shoesSh: c("#1E3A8A"),
      hair: "#FACC15", hairSh: "#CA8A04",
      capeCol: c("#2563EB"), capeSh: c("#1E3A8A"), capeCollarH: 0, capeTrim: null,
      headW: 190, headH: 210, torsoH: 242, shW: 202, waistW: 162, hipW: 164, legsH: 256,
      armW0: 46, armW1: 35, legW0: 66, legW1: 48, shoeL: 62, shoeH: 27, neckH: 18,
    };
  }
  if (id === "strange") {
    return {
      heroKind: "strange",
      skin: "#F4C29E", skinSh: "#D6976E", blush: "#E0786C",
      shirt: c("#1E3A5F"), shirtSh: c("#11233B"),
      sleeveCol: c("#1E3A5F"), gloveCol: null,
      pants: c("#1E293B"), pantsSh: c("#0F172A"),
      shoes: c("#334155"), shoesSh: c("#1E293B"),
      hair: "#271B15", hairSh: "#140D09",
      capeCol: c("#C81E2B"), capeSh: c("#88131D"), capeCollarH: 56, capeTrim: c("#F59E0B"),
      headW: 184, headH: 212, torsoH: 244, shW: 188, waistW: 152, hipW: 156, legsH: 258,
      armW0: 44, armW1: 32, legW0: 62, legW1: 46, shoeL: 60, shoeH: 26, neckH: 20,
    };
  }

  // Universal Prism-Toon KurzChar (ANY random cast character or GPU crowd NPC across all 5 archetypes!)
  const sk = CIV_SKINS[Math.abs(spec.seed) % CIV_SKINS.length];
  const shirt = c(spec.torsoColor);
  const pantsBase = c(spec.torsoStyle === "guard_uniform" ? "#1e293b" : spec.torsoStyle === "lab_coat" ? "#334155" : "#2f3d52");
  const shoesBase = c(spec.torsoStyle === "lab_coat" ? "#3b2c26" : spec.torsoStyle === "guard_uniform" ? "#1e222b" : "#4b362b");
  const arch = spec.archetype ?? "standard";
  const isKid = arch === "kid";
  const isStout = arch === "stout";
  const isSlim = arch === "slim";
  const isGiant = arch === "giant";
  return {
    heroKind: "civilian",
    skin: c(sk[0]), skinSh: c(sk[1]), blush: c(sk[2]),
    shirt, shirtSh: warmShade(shirt, 0.25),
    sleeveCol: shirt, gloveCol: null,
    pants: pantsBase, pantsSh: warmShade(pantsBase, 0.26),
    shoes: shoesBase, shoesSh: warmShade(shoesBase, 0.30),
    hair: c(spec.hairColor ?? "#3a2820"), hairSh: warmShade(c(spec.hairColor ?? "#3a2820"), 0.28),
    capeCol: null, capeSh: null, capeCollarH: 0, capeTrim: null,
    headW: isKid ? 202 : isStout ? 196 : isSlim ? 178 : isGiant ? 186 : 186,
    headH: isKid ? 206 : isSlim ? 212 : 206,
    torsoH: isKid ? 174 : isGiant ? 276 : isSlim ? 244 : 234,
    shW: isKid ? 164 : isGiant ? 240 : isStout ? 208 : isSlim ? 174 : 188,
    waistW: isKid ? 148 : isGiant ? 212 : isStout ? 178 : isSlim ? 142 : 154,
    hipW: isKid ? 150 : isGiant ? 210 : isStout ? 180 : isSlim ? 146 : 158,
    legsH: isKid ? 176 : isSlim ? 260 : 246,
    armW0: isKid ? 40 : isGiant ? 54 : isStout ? 48 : 44,
    armW1: isKid ? 30 : isGiant ? 42 : isStout ? 36 : 32,
    legW0: isKid ? 52 : isGiant ? 74 : isStout ? 68 : 62,
    legW1: isKid ? 40 : isGiant ? 56 : isStout ? 50 : 46,
    shoeL: isKid ? 52 : isGiant ? 68 : 58,
    shoeH: isKid ? 24 : 26,
    neckH: isKid ? 14 : 18,
  };
}

// ---------------- EXACT 1-TO-1 RICK EXPRESSION & 18-GESTURE TABLES ----------------

type RickEyeKind = "dot" | "lid_flat" | "lid_smug" | "lid_skeptic" | "happy_arc" | "squeeze" | "blink_dash" | "shock_ring";
type RickMouthKind = "deadpan_pill" | "smirk" | "smile" | "d_grin" | "d_laugh" | "clench_grid" | "scheme_grin" | "scream_tall" | "tiny_o" | "frown" | "wavy";

interface FacePreset {
  eyeL: RickEyeKind;
  eyeR: RickEyeKind;
  browL: [number, number];
  browR: [number, number];
  mouth: RickMouthKind;
  shockAsym?: boolean;
}

const RICK_FACES: Record<RickExprV2, FacePreset> = {
  neutral:     { eyeL: "dot",         eyeR: "dot",         browL: [0, -1],     browR: [0, -1],     mouth: "deadpan_pill" },
  smug:        { eyeL: "lid_smug",    eyeR: "lid_smug",    browL: [-2, 1],     browR: [-5, -2],    mouth: "smirk" },
  deadpan:     { eyeL: "lid_flat",    eyeR: "lid_flat",    browL: [0, 0],      browR: [0, 0],      mouth: "deadpan_pill" },
  skeptical:   { eyeL: "lid_flat",    eyeR: "dot",         browL: [2.5, -1],   browR: [-5, -3],    mouth: "deadpan_pill" },
  stern:       { eyeL: "lid_flat",    eyeR: "lid_flat",    browL: [4.5, -2],   browR: [4.5, -2],   mouth: "frown" },
  glare_calc:  { eyeL: "lid_flat",    eyeR: "lid_flat",    browL: [5.5, -2.5], browR: [5.5, -2.5], mouth: "deadpan_pill" },
  unimpressed: { eyeL: "lid_flat",    eyeR: "lid_flat",    browL: [1.5, 0],    browR: [1.5, 0],    mouth: "frown" },
  grin:        { eyeL: "dot",         eyeR: "dot",         browL: [-3, -3],    browR: [-3, -3],    mouth: "d_grin" },
  blissful:    { eyeL: "happy_arc",   eyeR: "happy_arc",   browL: [-4, -2],    browR: [-4, -2],    mouth: "smile" },
  laugh:       { eyeL: "squeeze",     eyeR: "squeeze",     browL: [-4, -3],    browR: [-4, -3],    mouth: "d_laugh" },
  shock:       { eyeL: "shock_ring",  eyeR: "shock_ring",  browL: [-7, -5],    browR: [-7, -5],    mouth: "tiny_o",      shockAsym: true },
  panic:       { eyeL: "shock_ring",  eyeR: "shock_ring",  browL: [-6, 1],     browR: [-6, 1],     mouth: "scream_tall", shockAsym: true },
  manic_glee:  { eyeL: "shock_ring",  eyeR: "shock_ring",  browL: [-5, -4],    browR: [-5, -4],    mouth: "d_grin",      shockAsym: true },
  nervous:     { eyeL: "dot",         eyeR: "dot",         browL: [-4, 2.5],   browR: [-4, 2.5],   mouth: "wavy" },
  pleading:    { eyeL: "dot",         eyeR: "dot",         browL: [-5.5, 3.5], browR: [-5.5, 3.5], mouth: "frown" },
  agony_cry:   { eyeL: "squeeze",     eyeR: "squeeze",     browL: [-3, 3],     browR: [-3, 3],     mouth: "scream_tall" },
  sneaky_peek: { eyeL: "lid_flat",    eyeR: "lid_flat",    browL: [-3, 1.5],   browR: [-4.5, 0],   mouth: "smirk" },
  scheme:      { eyeL: "lid_smug",    eyeR: "lid_smug",    browL: [4, -3],     browR: [4, -3],     mouth: "scheme_grin" },
  rage:        { eyeL: "shock_ring",  eyeR: "shock_ring",  browL: [6.5, -3],   browR: [6.5, -3],   mouth: "clench_grid", shockAsym: true },
  relief:      { eyeL: "happy_arc",   eyeR: "happy_arc",   browL: [-3, 1.5],   browR: [-3, 1.5],   mouth: "d_grin" },
};

interface HandGoal {
  dx: number;
  dy: number;
  bend: 1 | -1;
  inFront: boolean;
}

const ARM_GOALS: Record<ArmGestureV2, HandGoal> = {
  relaxed:      { dx: 24,  dy: 146, bend: -1, inFront: false }, // Full natural human hanging arm down beside thigh!
  hips:         { dx: -14, dy: 70,  bend: -1, inFront: true  }, // True outward akimbo < >
  clasp_belly:  { dx: -40, dy: 72,  bend: -1, inFront: true  },
  folded:       { dx: -48, dy: 46,  bend: -1, inFront: true  },
  point_out:    { dx: 96,  dy: 14,  bend: 1,  inFront: true  }, // Natural downward-hanging elbow pointing outward!
  point_up:     { dx: 54,  dy: -62, bend: 1,  inFront: true  },
  prop_cheek:   { dx: 64,  dy: -24, bend: 1,  inFront: true  }, // Open graceful ~100° hold (zero origami fold!)
  prop_chest:   { dx: 48,  dy: 38,  bend: 1,  inFront: true  }, // Open comfortable chest-side hold (zero hairpin kink!)
  prop_cradle:  { dx: -12, dy: 44,  bend: -1, inFront: true  },
  tada_wide:    { dx: 84,  dy: -46, bend: 1,  inFront: true  },
  shrug_open:   { dx: 66,  dy: 26,  bend: 1,  inFront: true  },
  clutch_chest: { dx: -24, dy: 24,  bend: -1, inFront: true  },
  grip_wheel:   { dx: -14, dy: 30,  bend: -1, inFront: true  },
  cane_plant:   { dx: 42,  dy: 108, bend: -1, inFront: true  },
  hand_extend:  { dx: 80,  dy: 30,  bend: 1,  inFront: true  },
  fist_pump:    { dx: 52,  dy: -58, bend: 1,  inFront: true  },
  wave_high:    { dx: 72,  dy: -54, bend: 1,  inFront: true  },
  wipe_brow:    { dx: -18, dy: -54, bend: 1,  inFront: true  },
};

// ---------------- RICK-ACTED KURZCHAR FACIAL EXPRESSIONS ----------------

function drawKurzRickEye(
  g: CanvasRenderingContext2D,
  kind: RickEyeKind,
  x: number,
  ey: number,
  u: number,
  side: -1 | 1,
  lookX: number,
  lookY: number,
  blink: number,
  xScale: number,
  asymScale: number
) {
  let k = kind;
  if (blink >= 0.85 && k !== "happy_arc" && k !== "squeeze") k = "blink_dash";
  else if (blink > 0.30 && k === "dot") k = "lid_flat";

  const px = x + lookX * 7.2 * u * xScale;
  const py = ey + lookY * 5.8 * u;

  g.save();
  g.lineCap = "round";
  g.lineJoin = "round";
  switch (k) {
    case "dot": {
      // Kurz bean-dot eye with subtle crisp catchlight specular dot!
      ellipsePath(g, px, py, 8.2 * u * xScale, 11.2 * u);
      g.fillStyle = KURZ_EYE_INK;
      g.fill();
      ellipsePath(g, px - 2.4 * u * xScale, py - 3.6 * u, 2.5 * u * xScale, 2.8 * u);
      g.fillStyle = "rgba(255,255,255,0.88)";
      g.fill();
      break;
    }
    case "lid_flat":
    case "lid_smug": {
      const drop = lookY > 0.35 ? 2.5 * u : 0;
      const tilt = k === "lid_smug" ? side * 0.14 : 0;
      g.save();
      g.translate(px, py - 1.0 * u + drop);
      g.rotate(tilt);
      g.beginPath();
      g.ellipse(0, 0, 11.4 * u * xScale, 9.6 * u, 0, 0, Math.PI);
      g.closePath();
      g.fillStyle = KURZ_EYE_INK;
      g.fill();
      // Subtle catchlight inside lidded eye
      ellipsePath(g, -2.5 * u * xScale, 3.0 * u, 2.0 * u * xScale, 2.0 * u);
      g.fillStyle = "rgba(255,255,255,0.72)";
      g.fill();
      g.restore();

      const dx = 14.2 * u * xScale;
      const dy = Math.sin(tilt) * dx;
      g.beginPath();
      g.moveTo(x - dx, ey - 1.2 * u + drop - dy);
      g.lineTo(x + dx, ey - 1.2 * u + drop + dy);
      g.lineWidth = 5.4 * u;
      g.strokeStyle = KURZ_EYE_INK;
      g.stroke();
      break;
    }
    case "lid_skeptic": {
      ellipsePath(g, px, py, 8.4 * u * xScale, 9.2 * u);
      g.fillStyle = KURZ_EYE_INK;
      g.fill();
      break;
    }
    case "happy_arc": {
      g.beginPath();
      g.ellipse(x, ey + 3.6 * u, 13.0 * u * xScale, 10.6 * u, 0, rad(200), rad(340));
      g.lineWidth = 5.6 * u;
      g.strokeStyle = KURZ_EYE_INK;
      g.stroke();
      break;
    }
    case "squeeze": {
      g.beginPath();
      g.moveTo(x - side * 11.5 * u * xScale, ey - 8.0 * u);
      g.lineTo(x + side * 9.5 * u * xScale, ey);
      g.lineTo(x - side * 11.5 * u * xScale, ey + 8.0 * u);
      g.lineWidth = 5.6 * u;
      g.strokeStyle = KURZ_EYE_INK;
      g.stroke();
      break;
    }
    case "blink_dash": {
      g.beginPath();
      g.moveTo(x - 12.5 * u * xScale, ey + 1.4 * u);
      g.lineTo(x + 12.5 * u * xScale, ey + 1.4 * u);
      g.lineWidth = 5.2 * u;
      g.strokeStyle = KURZ_EYE_INK;
      g.stroke();
      break;
    }
    case "shock_ring": {
      const r = 19.5 * u * asymScale;
      ellipsePath(g, x, ey, r * xScale, r);
      g.fillStyle = "#ffffff";
      g.fill();
      g.lineWidth = 4.6 * u;
      g.strokeStyle = KURZ_EYE_INK;
      g.stroke();
      ellipsePath(g, x + lookX * 6.4 * u * xScale, ey + lookY * 5.2 * u, 4.2 * u * xScale, 4.2 * u);
      g.fillStyle = KURZ_EYE_INK;
      g.fill();
      break;
    }
  }
  g.restore();
}

function drawKurzRickMouth(g: CanvasRenderingContext2D, kind: RickMouthKind, mx: number, my: number, u: number, turn: number) {
  const s = turn >= 0 ? 1 : -1;
  const wS = 1 - 0.14 * Math.abs(turn);
  g.save();
  g.lineCap = "round";
  g.lineJoin = "round";

  switch (kind) {
    case "deadpan_pill": {
      g.beginPath();
      g.moveTo(mx - 10.5 * u * wS, my + 2.5 * u);
      g.lineTo(mx + 11.5 * u * wS, my + 2.5 * u);
      g.lineWidth = 5.2 * u;
      g.strokeStyle = KURZ_EYE_INK;
      g.stroke();
      break;
    }
    case "smirk": {
      g.beginPath();
      g.moveTo(mx - 13.5 * u * wS, my + 3.0 * u);
      g.quadraticCurveTo(mx + s * 3.5 * u, my + 6.0 * u, mx + 16.5 * u * wS, my - 4.2 * u);
      g.lineWidth = 5.0 * u;
      g.strokeStyle = KURZ_EYE_INK;
      g.stroke();
      break;
    }
    case "smile": {
      g.beginPath();
      g.ellipse(mx, my - 3.2 * u, 17.5 * u * wS, 11.8 * u, 0, rad(18), rad(162));
      g.lineWidth = 5.0 * u;
      g.strokeStyle = KURZ_EYE_INK;
      g.stroke();
      break;
    }
    case "d_grin":
    case "d_laugh": {
      const rw = (kind === "d_laugh" ? 24.5 : 20.5) * u * wS;
      const rh = (kind === "d_laugh" ? 24.5 : 18.5) * u;
      const y0 = my - 4.0 * u;
      g.save();
      g.beginPath();
      g.moveTo(mx - rw, y0);
      g.ellipse(mx, y0, rw, rh, 0, 0, Math.PI);
      g.closePath();
      g.fillStyle = KURZ_MOUTH_DARK;
      g.fill();
      g.save();
      g.clip();
      g.fillStyle = "#ffffff";
      g.fillRect(mx - rw, y0 - u, rw * 2, 6.2 * u);
      ellipsePath(g, mx, y0 + rh * 0.88, rw * 0.62, rh * 0.42);
      g.fillStyle = KURZ_TONGUE;
      g.fill();
      g.restore();
      g.lineWidth = 4.2 * u;
      g.strokeStyle = KURZ_EYE_INK;
      g.stroke();
      g.restore();
      break;
    }
    case "scheme_grin": {
      const rw = 24.0 * u * wS;
      const rh = 14.5 * u;
      const y0 = my - 3.0 * u;
      g.save();
      g.beginPath();
      g.moveTo(mx - rw, y0);
      g.quadraticCurveTo(mx, y0 + 5 * u, mx + rw, y0);
      g.quadraticCurveTo(mx, y0 + rh + 6 * u, mx - rw, y0);
      g.closePath();
      g.fillStyle = "#ffffff";
      g.fill();
      g.save();
      g.clip();
      g.lineWidth = 2.6 * u;
      g.strokeStyle = KURZ_EYE_INK;
      for (const f of [-0.5, 0, 0.5]) {
        g.beginPath();
        g.moveTo(mx + f * rw, y0 - u);
        g.lineTo(mx + f * rw, y0 + rh + 5 * u);
        g.stroke();
      }
      g.restore();
      g.lineWidth = 4.0 * u;
      g.strokeStyle = KURZ_EYE_INK;
      g.stroke();
      g.restore();
      break;
    }
    case "clench_grid": {
      const rw = 22.0 * u * wS;
      const rh = 10.5 * u;
      const y0 = my + 3.0 * u;
      g.save();
      g.beginPath();
      g.roundRect(mx - rw, y0 - rh, rw * 2, rh * 2, 7 * u);
      g.fillStyle = "#ffffff";
      g.fill();
      g.save();
      g.clip();
      g.lineWidth = 3.0 * u;
      g.strokeStyle = KURZ_EYE_INK;
      g.beginPath();
      g.moveTo(mx - rw, y0);
      g.lineTo(mx + rw, y0);
      for (const f of [-0.5, 0, 0.5]) {
        g.moveTo(mx + f * rw, y0 - rh);
        g.lineTo(mx + f * rw, y0 + rh);
      }
      g.stroke();
      g.restore();
      g.lineWidth = 4.2 * u;
      g.strokeStyle = KURZ_EYE_INK;
      g.stroke();
      g.restore();
      break;
    }
    case "scream_tall": {
      const rw = 14.5 * u * wS;
      const rh = 18.5 * u;
      const y0 = my + 5.5 * u;
      g.save();
      ellipsePath(g, mx, y0, rw, rh);
      g.fillStyle = KURZ_MOUTH_DARK;
      g.fill();
      g.save();
      g.clip();
      g.fillStyle = "#ffffff";
      g.fillRect(mx - rw, y0 - rh, rw * 2, 6.0 * u);
      ellipsePath(g, mx, y0 + rh * 0.58, rw * 0.65, rh * 0.36);
      g.fillStyle = KURZ_TONGUE;
      g.fill();
      g.restore();
      g.lineWidth = 4.2 * u;
      g.strokeStyle = KURZ_EYE_INK;
      g.stroke();
      g.restore();
      break;
    }
    case "tiny_o": {
      ellipsePath(g, mx, my + 4.5 * u, 8.0 * u * wS, 10.2 * u);
      g.fillStyle = KURZ_MOUTH_DARK;
      g.fill();
      g.lineWidth = 4.0 * u;
      g.strokeStyle = KURZ_EYE_INK;
      g.stroke();
      break;
    }
    case "frown": {
      g.beginPath();
      g.ellipse(mx, my + 13.5 * u, 15.5 * u * wS, 9.8 * u, 0, rad(206), rad(334));
      g.lineWidth = 5.0 * u;
      g.strokeStyle = KURZ_EYE_INK;
      g.stroke();
      break;
    }
    case "wavy": {
      g.beginPath();
      for (let i = 0; i <= 14; i++) {
        const f = i / 14;
        const x = mx + (f - 0.5) * 30 * u * wS;
        const y = my + 3.5 * u + Math.sin(f * Math.PI * 3.0) * 3.4 * u;
        if (i === 0) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
      g.lineWidth = 4.6 * u;
      g.strokeStyle = KURZ_EYE_INK;
      g.stroke();
      break;
    }
  }
  g.restore();
}

// ---------------- BESPOKE HERO COSTUMES, CAPES, HAIR & PROPS ----------------

function drawKurzProp(g: CanvasRenderingContext2D, prop: RickPropV2 | undefined, hand: P2, side: -1 | 1, u: number) {
  if (!prop) return;
  const [hx, hy] = hand;
  g.save();
  g.lineJoin = "round";
  g.lineCap = "round";
  if (prop === "dollars") {
    const bw = 34 * u;
    const bh = 18 * u;
    g.fillStyle = "#34d399";
    g.strokeStyle = KURZ_PLUM_INK;
    g.lineWidth = 4.2 * u;
    g.beginPath();
    g.roundRect(hx - bw, hy - bh, bw * 2, bh * 2, 5 * u);
    g.fill();
    g.stroke();
    g.fillStyle = "#fef08a";
    g.fillRect(hx - 10 * u, hy - bh + 2 * u, 20 * u, bh * 2 - 4 * u);
    g.strokeRect(hx - 10 * u, hy - bh + 2 * u, 20 * u, bh * 2 - 4 * u);
  } else if (prop === "mug" || prop === "coffee") {
    g.fillStyle = prop === "mug" ? "#e5a328" : "#d96b38";
    g.strokeStyle = KURZ_PLUM_INK;
    g.lineWidth = 4.0 * u;
    g.beginPath();
    g.roundRect(hx - 18 * u, hy - 28 * u, 36 * u, 50 * u, 6 * u);
    g.fill();
    g.stroke();
  } else if (prop === "clipboard") {
    g.fillStyle = "#a16b3b";
    g.strokeStyle = KURZ_PLUM_INK;
    g.lineWidth = 4.0 * u;
    g.beginPath();
    g.roundRect(hx - 24 * u, hy - 32 * u, 48 * u, 60 * u, 5 * u);
    g.fill();
    g.stroke();
    g.fillStyle = "#ffffff";
    g.fillRect(hx - 17 * u, hy - 23 * u, 34 * u, 45 * u);
  } else if (prop === "cane") {
    g.strokeStyle = "#6b4423";
    g.lineWidth = 10 * u;
    g.beginPath();
    g.moveTo(hx, hy);
    g.lineTo(hx + side * 8 * u, 975);
    g.stroke();
    g.strokeStyle = "#eab308";
    g.lineWidth = 9 * u;
    g.beginPath();
    g.arc(hx - side * 12 * u, hy + 4 * u, 14 * u, Math.PI, Math.PI * 2);
    g.stroke();
  } else if (prop === "balloon") {
    g.strokeStyle = KURZ_PLUM_INK;
    g.lineWidth = 3.2 * u;
    g.beginPath();
    g.moveTo(hx, hy);
    g.lineTo(hx + side * 14 * u, hy - 82 * u);
    g.stroke();
    ellipsePath(g, hx + side * 16 * u, hy - 116 * u, 32 * u, 40 * u);
    g.fillStyle = "#ef4444";
    g.fill();
  }
  g.restore();
}

function drawF4Emblem(g: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  g.save();
  ellipsePath(g, cx, cy, r, r);
  g.fillStyle = "#FFFFFF";
  g.fill();
  g.strokeStyle = "#1E40AF";
  g.lineWidth = Math.max(3.2, r * 0.14);
  g.stroke();

  const s = r * 0.56;
  g.strokeStyle = "#1D6FBF";
  g.lineWidth = Math.max(4.5, r * 0.25);
  g.lineCap = "round";
  g.lineJoin = "round";
  g.beginPath();
  g.moveTo(cx + s * 0.26, cy + s * 0.84);
  g.lineTo(cx + s * 0.26, cy - s * 0.78);
  g.lineTo(cx - s * 0.72, cy + s * 0.22);
  g.lineTo(cx + s * 0.72, cy + s * 0.22);
  g.stroke();
  g.restore();
}

function drawCapeBehind(
  g: CanvasRenderingContext2D,
  cx: number,
  shY: number,
  hipY: number,
  shW: number,
  colMain: string,
  colSh: string,
  tSec: number,
  turn: number,
  collarH = 0,
  trimCol: string | null = null
) {
  const billow = Math.sin(tSec * 3.4) * 14 - turn * 32;
  const topY = shY - 14;
  const botY = hipY + 230;
  const midY = (topY + botY) * 0.52;
  const wTop = shW * 0.56;
  const wMid = wTop + 26;
  const wBot = wTop + 48;

  const pts: P2[] = [
    [cx - wTop, topY],
    [cx + wTop, topY],
    [cx + wMid + billow * 0.45, midY],
    [cx + wBot + billow, botY - 12],
    [cx + wBot * 0.35 + billow * 0.85, botY + 8],
    [cx - wBot * 0.35 + billow * 0.65, botY + 6],
    [cx - wBot + billow * 0.40, botY - 14],
    [cx - wMid + billow * 0.20, midY],
  ];
  shadedFill(g, () => smoothClosed(g, pts, 0.14), colMain, colSh, [-14, -8]);

  g.save();
  smoothClosed(g, pts, 0.14);
  g.clip();
  g.strokeStyle = colSh;
  g.globalAlpha = 0.45;
  g.lineWidth = 8;
  for (const k of [-0.42, 0.42]) {
    g.beginPath();
    g.moveTo(cx + wTop * k, topY + 12);
    g.bezierCurveTo(
      cx + wMid * k + billow * 0.3, midY,
      cx + wBot * k + billow * 0.7, botY - 40,
      cx + wBot * k + billow * 0.8, botY + 10
    );
    g.stroke();
  }
  if (trimCol) {
    g.globalAlpha = 1;
    g.strokeStyle = trimCol;
    g.lineWidth = 10;
    g.beginPath();
    g.moveTo(cx - wBot - 16 + billow * 0.4, botY - 8);
    g.bezierCurveTo(cx - 20 + billow * 0.6, botY + 6, cx + 20 + billow * 0.8, botY + 6, cx + wBot + 16 + billow, botY - 8);
    g.stroke();
  }
  g.restore();

  // Tall popped Cloak of Levitation collar for Doctor Strange!
  if (collarH > 0) {
    const ny = topY - 4;
    const cpts: P2[] = [
      [cx - wTop * 0.85, topY + 20],
      [cx - wTop * 1.12, ny - collarH],
      [cx - wTop * 0.34, ny - collarH * 0.66],
      [cx + wTop * 0.34, ny - collarH * 0.66],
      [cx + wTop * 1.12, ny - collarH],
      [cx + wTop * 0.85, topY + 20],
    ];
    shadedFill(g, () => smoothClosed(g, cpts, 0.08), colMain, colSh, [-8, -6]);
    if (trimCol) {
      g.save();
      smoothClosed(g, cpts, 0.08);
      g.strokeStyle = trimCol;
      g.lineWidth = 5.5;
      g.stroke();
      g.restore();
    }
  }
}

function drawBackHair(g: CanvasRenderingContext2D, prof: KurzVisualProfile, spec: RickCharSpec, cx: number, cy: number, turn: number) {
  const W = prof.headW;
  const H = prof.headH;
  if (prof.heroKind === "thor") {
    const pts: P2[] = [
      [cx - W * 0.56, cy - H * 0.24], [cx + W * 0.56, cy - H * 0.24],
      [cx + W * 0.68, cy + H * 0.28], [cx + W * 0.58, cy + H * 0.64], [cx + W * 0.30, cy + H * 0.56],
      [cx, cy + H * 0.64], [cx - W * 0.30, cy + H * 0.56], [cx - W * 0.58, cy + H * 0.64], [cx - W * 0.68, cy + H * 0.28],
    ];
    shadedFill(g, () => smoothClosed(g, pts, 0.12), prof.hair, prof.hairSh, [-10, -8]);
  } else if (prof.heroKind === "sentry") {
    const pts: P2[] = [
      [cx - W * 0.56, cy - H * 0.32], [cx - W * 0.18, cy - H * 0.66], [cx + W * 0.22, cy - H * 0.66], [cx + W * 0.56, cy - H * 0.32],
      [cx + W * 0.68, cy + H * 0.14], [cx + W * 0.72, cy + H * 0.44], [cx + W * 0.44, cy + H * 0.36],
      [cx + W * 0.28, cy + H * 0.50], [cx, cy + H * 0.44], [cx - W * 0.28, cy + H * 0.50],
      [cx - W * 0.44, cy + H * 0.36], [cx - W * 0.72, cy + H * 0.44], [cx - W * 0.68, cy + H * 0.14],
    ];
    shadedFill(g, () => smoothClosed(g, pts, 0.10), prof.hair, prof.hairSh, [-10, -8]);
  } else if (spec.headwear === "bun") {
    const dir = turn >= 0 ? -1 : 1;
    shadedFill(g, () => ellipsePath(g, cx + dir * W * 0.48, cy - H * 0.42, 34, 30), prof.hair, prof.hairSh, [-6, -6]);
  }
}

function drawTorsoCostume(
  g: CanvasRenderingContext2D,
  prof: KurzVisualProfile,
  spec: RickCharSpec,
  torsoPts: P2[],
  cx: number,
  topY: number,
  botY: number,
  turn: number,
  isBack: boolean
) {
  const fx = cx + turn * 22;
  g.save();
  smoothClosed(g, torsoPts, 0.16);
  g.clip();

  if (prof.heroKind === "franklin") {
    // Classic Fantastic Four white shoulder yoke + white belt + circular "4" emblem!
    g.fillStyle = "#F8FAFC";
    g.fillRect(cx - 140, topY - 20, 280, 44);
    g.fillStyle = "#F1F5F9";
    g.fillRect(cx - 140, botY - 30, 280, 22);
    g.fillStyle = "#CBD5E1";
    g.fillRect(fx - 16, botY - 32, 32, 26);
    if (!isBack) drawF4Emblem(g, fx, (topY + botY) * 0.50 + 4, 29);
  } else if (prof.heroKind === "doom") {
    // Brushed split-tone metallic chest plate + emerald side tunic + brown belt + gold buckle!
    g.fillStyle = "#94A3B8";
    g.fillRect(fx - 44, topY - 12, 88, botY - topY + 24);
    g.fillStyle = "#64748B";
    g.fillRect(fx, topY - 12, 44, botY - topY + 24);
    g.strokeStyle = "#334155";
    g.lineWidth = 4;
    for (const dy of [42, 78, 114]) {
      g.beginPath();
      g.moveTo(fx - 44, topY + dy);
      g.lineTo(fx + 44, topY + dy);
      g.stroke();
    }
    g.fillStyle = prof.shirt;
    g.fillRect(cx - 150, topY - 12, fx - 42 - (cx - 150), botY - topY + 30);
    g.fillRect(fx + 42, topY - 12, cx + 150 - (fx + 42), botY - topY + 30);
    // Leather belt + gold square buckle
    g.fillStyle = "#78350F";
    g.fillRect(cx - 150, botY - 36, 300, 26);
    if (!isBack) {
      g.fillStyle = "#F59E0B";
      g.fillRect(fx - 24, botY - 39, 48, 32);
      g.fillStyle = "#78350F";
      g.fillRect(fx - 12, botY - 30, 24, 14);
    }
  } else if (prof.heroKind === "thor") {
    // 6 Iconic silver Asgardian chest armor discs + crimson waist belt & silver buckle!
    g.strokeStyle = "#475569";
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(fx, topY);
    g.lineTo(fx, botY);
    g.stroke();
    if (!isBack) {
      for (const [dy, spread] of [[44, 44], [94, 40], [142, 34]]) {
        for (const sg of [-1, 1]) {
          ellipsePath(g, fx + sg * spread, topY + dy, 18, 18);
          g.fillStyle = "#E2E8F0";
          g.fill();
          g.strokeStyle = "#475569";
          g.lineWidth = 3.5;
          g.stroke();
        }
      }
    }
    g.fillStyle = "#B91C1C";
    g.fillRect(cx - 150, botY - 34, 300, 22);
    if (!isBack) {
      g.fillStyle = "#CBD5E1";
      g.fillRect(fx - 20, botY - 37, 40, 28);
    }
  } else if (prof.heroKind === "sentry") {
    // Royal blue upper collar yoke + subtle golden chest seam + blue belt with golden "S" crest!
    g.fillStyle = "#1E3A8A";
    g.beginPath();
    g.moveTo(cx - 140, topY - 16);
    g.lineTo(cx + 140, topY - 16);
    g.lineTo(fx + 78, topY + 52);
    g.lineTo(fx, topY + 34);
    g.lineTo(fx - 78, topY + 52);
    g.closePath();
    g.fill();
    g.strokeStyle = "rgba(161,98,7,0.52)";
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(fx - 54, topY + 62);
    g.lineTo(fx, topY + 96);
    g.lineTo(fx + 54, topY + 62);
    g.stroke();
    g.fillStyle = "#1E3A8A";
    g.fillRect(cx - 150, botY - 38, 300, 28);
    if (!isBack) {
      ellipsePath(g, fx, botY - 24, 24, 24);
      g.fillStyle = "#FACC15";
      g.fill();
      g.strokeStyle = "#1E3A8A";
      g.lineWidth = 4.2;
      g.stroke();
      g.fillStyle = "#1E3A8A";
      g.font = "900 32px 'Segoe UI', Arial, sans-serif";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText("S", fx, botY - 22);
    }
  } else if (prof.heroKind === "strange") {
    // Deep indigo robes + crossed navy X-sashes + golden Eye of Agamotto emerald medallion!
    g.strokeStyle = "#0F172A";
    g.lineWidth = 20;
    g.beginPath();
    g.moveTo(fx - 82, topY);
    g.lineTo(fx + 62, botY);
    g.moveTo(fx + 82, topY);
    g.lineTo(fx - 62, botY);
    g.stroke();
    g.fillStyle = "#334155";
    g.fillRect(cx - 150, botY - 36, 300, 28);
    if (!isBack) {
      g.strokeStyle = "#B45309";
      g.lineWidth = 5.5;
      g.beginPath();
      g.moveTo(fx - 34, topY - 4);
      g.lineTo(fx, topY + 50);
      g.lineTo(fx + 34, topY - 4);
      g.stroke();
      ellipsePath(g, fx, topY + 56, 25, 17);
      g.fillStyle = "#F59E0B";
      g.fill();
      g.strokeStyle = "#78350F";
      g.lineWidth = 3.5;
      g.stroke();
      ellipsePath(g, fx, topY + 56, 11, 8);
      g.fillStyle = "#22C55E";
      g.fill();
    }
  } else {
    // Universal Prism-Toon tailored torso costumes (`lab_coat`, `guard_uniform`, `suit_tie`, `apron`, `vest_chain`, `overalls`, `badgeText`)!
    const style = spec.torsoStyle ?? "solid";
    const accent = spec.accentColor ?? "#dc2626";
    const innerShirt = spec.shirtColor ?? "#f8fafc";
    if (style === "lab_coat" && !isBack) {
      // Crisp white scientist lab coat with open teal/accent under-shirt, dark tie, & chest pocket!
      g.fillStyle = accent;
      g.fillRect(fx - 26, topY - 12, 52, botY - topY + 26);
      g.fillStyle = innerShirt;
      g.beginPath();
      g.moveTo(fx - 26, topY - 6);
      g.lineTo(fx + 26, topY - 6);
      g.lineTo(fx, topY + 46);
      g.closePath();
      g.fill();
      g.fillStyle = "#dc2626";
      g.beginPath();
      g.moveTo(fx - 7, topY + 12);
      g.lineTo(fx + 7, topY + 12);
      g.lineTo(fx + 10, topY + 84);
      g.lineTo(fx, topY + 102);
      g.lineTo(fx - 10, topY + 84);
      g.closePath();
      g.fill();
      // Left breast pocket + colorful pens
      g.fillStyle = "#e2e8f0";
      g.fillRect(fx + 32, topY + 48, 34, 28);
      g.fillStyle = "#2563eb";
      g.fillRect(fx + 38, topY + 34, 6, 16);
      g.fillStyle = "#ef4444";
      g.fillRect(fx + 48, topY + 36, 6, 14);
    } else if (style === "guard_uniform") {
      // Security/Guard uniform + diagonal Sam Browne leather strap + gold star badge!
      g.strokeStyle = "#181a22";
      g.lineWidth = 18;
      g.beginPath();
      g.moveTo(cx - 105, topY - 10);
      g.lineTo(cx + 95, botY - 18);
      g.stroke();
      if (!isBack) {
        ellipsePath(g, fx + 36, topY + 54, 16, 16);
        g.fillStyle = "#facc15";
        g.fill();
        g.strokeStyle = "#92400e";
        g.lineWidth = 3;
        g.stroke();
      }
    } else if (style === "suit_tie" && !isBack) {
      g.fillStyle = innerShirt;
      g.beginPath();
      g.moveTo(fx - 34, topY - 8);
      g.lineTo(fx + 34, topY - 8);
      g.lineTo(fx, topY + 82);
      g.closePath();
      g.fill();
      g.fillStyle = accent;
      g.beginPath();
      g.moveTo(fx - 9, topY + 12);
      g.lineTo(fx + 9, topY + 12);
      g.lineTo(fx + 12, topY + 96);
      g.lineTo(fx, topY + 116);
      g.lineTo(fx - 12, topY + 96);
      g.closePath();
      g.fill();
    } else if (style === "apron") {
      g.fillStyle = innerShirt;
      g.fillRect(cx - 82, topY + 26, 164, botY - topY);
      g.strokeStyle = warmShade(innerShirt, 0.16);
      g.lineWidth = 10;
      g.beginPath();
      g.moveTo(fx - 42, topY - 8); g.lineTo(fx - 42, topY + 32);
      g.moveTo(fx + 42, topY - 8); g.lineTo(fx + 42, topY + 32);
      g.stroke();
      if (!isBack) {
        g.fillStyle = warmShade(innerShirt, 0.12);
        g.fillRect(fx - 38, botY - 68, 76, 36);
      }
    } else if (style === "overalls") {
      g.fillStyle = accent;
      g.fillRect(cx - 120, topY + 76, 240, botY - topY);
      for (const sx of [-42, 42]) {
        g.fillStyle = accent;
        g.fillRect(fx + sx - 12, topY - 8, 24, 92);
        if (!isBack) {
          ellipsePath(g, fx + sx, topY + 76, 7, 7);
          g.fillStyle = "#facc15";
          g.fill();
        }
      }
    } else if (style === "vest_chain" && !isBack) {
      g.fillStyle = innerShirt;
      g.beginPath();
      g.moveTo(fx - 36, topY - 8); g.lineTo(fx + 36, topY - 8); g.lineTo(fx, topY + 72); g.closePath(); g.fill();
      g.strokeStyle = "#facc15"; g.lineWidth = 4.5;
      g.beginPath(); g.arc(fx + 28, botY - 58, 30, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke();
    } else if (style === "bomber_shearling") {
      // Cozy climbing parka / adventure jacket with warm fleece collar, front zip & subtle backpack straps!
      g.strokeStyle = warmShade(prof.shirt, 0.45);
      g.lineWidth = 5;
      g.beginPath(); g.moveTo(fx, topY + 28); g.lineTo(fx, botY); g.stroke();
      // Backpack straps cleanly clipped to torso
      g.fillStyle = "#5c3d28";
      g.fillRect(fx - 54, topY - 6, 18, botY - topY);
      g.fillRect(fx + 36, topY - 6, 18, botY - topY);
      if (!isBack) {
        // Warm shearling fleece collar halves
        ellipsePath(g, fx - 26, topY + 18, 32, 18); g.fillStyle = "#f5ebd6"; g.fill();
        ellipsePath(g, fx + 26, topY + 18, 32, 18); g.fillStyle = "#f5ebd6"; g.fill();
      }
    } else if (style === "plaid_suspenders") {
      g.strokeStyle = warmShade(prof.shirt, 0.28);
      g.lineWidth = 5;
      for (let gx = -110; gx <= 110; gx += 32) {
        g.beginPath(); g.moveTo(cx + gx, topY - 6); g.lineTo(cx + gx, botY + 8); g.stroke();
      }
      for (let gy = topY; gy <= botY; gy += 34) {
        g.beginPath(); g.moveTo(cx - 120, gy); g.lineTo(cx + 120, gy); g.stroke();
      }
      g.fillStyle = accent;
      g.fillRect(fx - 46, topY - 8, 14, botY - topY + 12);
      g.fillRect(fx + 32, topY - 8, 14, botY - topY + 12);
    }

    if (spec.beltColor) {
      g.fillStyle = spec.beltColor;
      g.fillRect(cx - 140, botY - 30, 280, 20);
      if (!isBack) {
        g.fillStyle = "#eab308";
        g.fillRect(fx - 16, botY - 32, 32, 24);
      }
    }
    if (spec.badgeText && !isBack) {
      const bx = fx;
      const by = topY + 62;
      const bw = Math.max(58, spec.badgeText.length * 14);
      g.fillStyle = "#ffffff";
      g.fillRect(bx - bw / 2, by - 16, bw, 32);
      g.strokeStyle = KURZ_PLUM_INK;
      g.lineWidth = 3;
      g.strokeRect(bx - bw / 2, by - 16, bw, 32);
      g.fillStyle = KURZ_PLUM_INK;
      g.font = "900 19px 'Segoe UI', Arial, sans-serif";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(spec.badgeText, bx, by + 1);
    }
  }
  g.restore();

  // Doom's twin iconic gold cape clasps & connecting chain outside torso clip!
  if (prof.heroKind === "doom" && !isBack) {
    const cL: P2 = [fx - 52, topY + 26];
    const cR: P2 = [fx + 52, topY + 26];
    g.save();
    g.strokeStyle = "#D97706";
    g.lineWidth = 6.5;
    g.beginPath();
    g.moveTo(cL[0], cL[1]);
    g.bezierCurveTo(fx - 18, topY + 48, fx + 18, topY + 48, cR[0], cR[1]);
    g.stroke();
    for (const [px, py] of [cL, cR]) {
      ellipsePath(g, px, py, 16, 16);
      g.fillStyle = "#FBBF24";
      g.fill();
      g.strokeStyle = "#92400E";
      g.lineWidth = 3.5;
      g.stroke();
    }
    g.restore();
  }
}

/** Special Doctor Doom Iron Mask + Emerald Hood WITH FULL RICK-V2 EXPRESSIVE ACTING! */
function drawDoomKurzHead(
  g: CanvasRenderingContext2D,
  prof: KurzVisualProfile,
  cx: number,
  cy: number,
  turn: number,
  opts: RickDrawOpts,
  isBack: boolean
) {
  const W = prof.headW;
  const H = prof.headH;
  const fx = cx + turn * W * 0.16;
  const u = W / 200;

  // 1. Sculpted emerald Latverian hood outer shell
  const hoodPts: P2[] = [
    [cx - W * 0.72, cy + H * 0.44],
    [cx - W * 0.78, cy - H * 0.14],
    [cx - W * 0.58, cy - H * 0.68],
    [cx, cy - H * 0.84],
    [cx + W * 0.58, cy - H * 0.68],
    [cx + W * 0.78, cy - H * 0.14],
    [cx + W * 0.72, cy + H * 0.44],
    [cx + W * 0.40, cy + H * 0.58],
    [cx - W * 0.40, cy + H * 0.58],
  ];
  shadedFill(g, () => smoothClosed(g, hoodPts, 0.12), prof.shirt, prof.shirtSh, [-16, -12]);

  if (isBack) return;

  // 2. Deep shadow cowl interior
  const innerPts: P2[] = [
    [fx - W * 0.54, cy + H * 0.40],
    [fx - W * 0.58, cy - H * 0.14],
    [fx - W * 0.38, cy - H * 0.56],
    [fx, cy - H * 0.64],
    [fx + W * 0.38, cy - H * 0.56],
    [fx + W * 0.58, cy - H * 0.14],
    [fx + W * 0.54, cy + H * 0.40],
    [fx, cy + H * 0.50],
  ];
  smoothClosed(g, innerPts, 0.10);
  g.fillStyle = "#082214";
  g.fill();

  // 3. Brushed split-tone metallic iron faceplate
  const maskPts: P2[] = [
    [fx - W * 0.45, cy - H * 0.38],
    [fx, cy - H * 0.50],
    [fx + W * 0.45, cy - H * 0.38],
    [fx + W * 0.47, cy + H * 0.06],
    [fx + W * 0.36, cy + H * 0.36],
    [fx, cy + H * 0.48],
    [fx - W * 0.36, cy + H * 0.36],
    [fx - W * 0.47, cy + H * 0.06],
  ];
  shadedFill(g, () => smoothClosed(g, maskPts, 0.08), "#DCE3EC", "#8898AC", [-18, -14]);

  g.save();
  smoothClosed(g, maskPts, 0.08);
  g.clip();
  // Half-tone metallic steel shading split + specular nose ridge gleam
  g.fillStyle = "rgba(51,65,85,0.28)";
  g.fillRect(fx, cy - H * 0.60, W * 0.65, H * 1.2);
  g.fillStyle = "rgba(255,255,255,0.44)";
  g.beginPath();
  g.moveTo(fx - 6, cy - H * 0.48);
  g.lineTo(fx + 3, cy - H * 0.48);
  g.lineTo(fx - 2, cy + H * 0.06);
  g.lineTo(fx - 10, cy + H * 0.06);
  g.closePath();
  g.fill();
  g.strokeStyle = "rgba(30,41,59,0.45)";
  g.lineWidth = 3.5;
  for (const sg of [-1, 1]) {
    g.beginPath();
    g.moveTo(fx + sg * W * 0.44, cy - H * 0.02);
    g.lineTo(fx + sg * W * 0.25, cy + H * 0.14);
    g.lineTo(fx + sg * W * 0.30, cy + H * 0.38);
    g.stroke();
  }
  g.restore();

  smoothClosed(g, maskPts, 0.08);
  g.strokeStyle = "#1E293B";
  g.lineWidth = 3.6;
  g.stroke();

  // 4. RICK-ACTED EYES & INDEPENDENT BROWS INSIDE DOOM'S IRON MASK!
  const face = RICK_FACES[opts.expr ?? "glare_calc"];
  const lx = clamp(opts.lookX ?? 0, -1, 1);
  const ly = clamp(opts.lookY ?? 0, -1, 1);
  const blink = clamp(opts.blink ?? 0, 0, 1);
  const ey = cy - H * 0.08;
  const exL = fx - W * 0.21;
  const exR = fx + W * 0.21;

  if (face.eyeL === "shock_ring") {
    // Rick Panic / Shock: HUGE asymmetric bulging white eyes popping straight out of Doom's mask!
    drawKurzRickEye(g, "shock_ring", exL, ey, u * 0.92, -1, lx, ly, blink, 1.0, 1.15);
    drawKurzRickEye(g, "shock_ring", exR, ey, u * 0.92, 1, lx, ly, blink, 1.0, 0.90);
  } else {
    // Fierce dark iron sockets with glowing expressive Rick-directed eyes & dynamic lid/brow attitude!
    for (const [sg, ex, kind, brow] of [
      [-1, exL, face.eyeL, opts.browL ?? face.browL],
      [1, exR, face.eyeR, opts.browR ?? face.browR],
    ] as Array<[-1 | 1, number, RickEyeKind, [number, number]]>) {
      const tilt = ((brow[0] - brow[1]) * 0.055) * sg;
      const openH = blink > 0.75 ? 3.5 : kind === "lid_flat" || kind === "lid_smug" ? 13.5 : 17.5;
      g.save();
      g.translate(ex, ey);
      g.rotate(tilt);
      const sock: P2[] = [[-22, -openH * 0.72], [22, -openH * 0.52], [18, openH * 0.85], [-19, openH * 0.78]];
      smoothClosed(g, sock, 0.10);
      g.fillStyle = "#0B1018";
      g.fill();
      if (blink < 0.78) {
        const px = lx * 7.5;
        const py = ly * 4.5;
        ellipsePath(g, px, py, 9.5, 9.5);
        g.fillStyle = "rgba(74,222,128,0.52)";
        g.fill();
        ellipsePath(g, px, py, 6.2, 6.2);
        g.fillStyle = "#F8FAFC";
        g.fill();
        ellipsePath(g, px + lx * 1.4, py + ly * 1.2, 2.4, 2.4);
        g.fillStyle = "#0F172A";
        g.fill();
      }
      g.restore();
    }
  }

  // Expressive sculpted brow lines over Doom's iron eye sockets (gives skeptical single-brow raise + glare!)
  const bL = opts.browL ?? face.browL;
  const bR = opts.browR ?? face.browR;
  const by0 = ey - 22 * u;
  g.save();
  g.lineCap = "round";
  g.lineWidth = 6.2 * u;
  g.strokeStyle = "#1E293B";
  g.beginPath();
  g.moveTo(exL - 18 * u, by0 + bL[1] * 1.65 * u);
  g.lineTo(exL + 16 * u, by0 + bL[0] * 1.65 * u);
  g.moveTo(exR - 16 * u, by0 + bR[0] * 1.65 * u);
  g.lineTo(exR + 18 * u, by0 + bR[1] * 1.65 * u);
  g.stroke();
  g.restore();

  // 5. Iconic steel mouth grille (widens dramatically on panic/scream & grins upward on scheme!)
  const isPanic = face.mouth === "scream_tall" || face.mouth === "tiny_o";
  const isScheme = face.mouth === "scheme_grin" || face.mouth === "d_grin";
  const gw = W * (isScheme ? 0.48 : 0.44);
  const gh = H * (isPanic ? 0.24 : 0.17);
  const gx = fx - gw * 0.5;
  const gy = cy + H * (isPanic ? 0.14 : 0.17);
  g.fillStyle = isPanic ? "#3a101b" : "#0F172A";
  g.fillRect(gx, gy, gw, gh);
  g.fillStyle = isScheme ? "#E2E8F0" : "#94A3B8";
  for (let bi = 0; bi < 5; bi++) {
    const bx = gx + (bi + 0.5) * (gw / 5) - 2.6;
    g.fillRect(bx, gy + 2, 5.2, gh - 4);
  }
  g.strokeStyle = "#1E293B";
  g.lineWidth = 3.2;
  g.strokeRect(gx, gy, gw, gh);

  // Corner mask rivets
  g.fillStyle = "#475569";
  for (const [rx, ry] of [[-W * 0.35, -H * 0.26], [W * 0.35, -H * 0.26], [-W * 0.28, H * 0.32], [W * 0.28, H * 0.32]]) {
    ellipsePath(g, fx + rx, cy + ry, 3.8, 3.8);
    g.fill();
  }

  // Comic sweat drop on Doom's steel cheek!
  if (opts.sweatDrop) {
    const sx = fx + W * 0.36;
    const sy = cy - H * 0.20;
    g.save();
    g.beginPath();
    g.moveTo(sx, sy - 20);
    g.bezierCurveTo(sx + 12, sy, sx + 11, sy + 14, sx, sy + 14);
    g.bezierCurveTo(sx - 11, sy + 14, sx - 12, sy, sx, sy - 20);
    g.closePath();
    g.fillStyle = KURZ_SWEAT;
    g.fill();
    g.strokeStyle = KURZ_PLUM_INK;
    g.lineWidth = 3.0;
    g.stroke();
    g.restore();
  }

  // Hood chin trim rim
  g.save();
  g.strokeStyle = "#166534";
  g.lineWidth = 8.5;
  g.lineCap = "round";
  g.beginPath();
  g.moveTo(cx - W * 0.62, cy + H * 0.44);
  g.bezierCurveTo(cx - W * 0.26, cy + H * 0.60, cx + W * 0.26, cy + H * 0.60, cx + W * 0.62, cy + H * 0.44);
  g.stroke();
  g.restore();
}

function drawHeroHeadgearAndHair(
  g: CanvasRenderingContext2D,
  prof: KurzVisualProfile,
  spec: RickCharSpec,
  cx: number,
  cy: number,
  turn: number,
  isBack: boolean
) {
  const W = prof.headW;
  const H = prof.headH;
  const fx = cx + turn * W * 0.16;

  if (prof.heroKind === "franklin") {
    // Sunny sculpted blonde toddler hair dome + lively curls (matching cast_sheet_1_leads!)
    const domePts: P2[] = [
      [cx - W * 0.52, cy - H * 0.08],
      [cx - W * 0.56, cy - H * 0.44],
      [cx - W * 0.22, cy - H * 0.64],
      [cx + W * 0.22, cy - H * 0.64],
      [cx + W * 0.56, cy - H * 0.44],
      [cx + W * 0.52, cy - H * 0.08],
      [cx + W * 0.36, cy - H * 0.32],
      [fx, cy - H * 0.38],
      [cx - W * 0.36, cy - H * 0.32],
    ];
    shadedFill(g, () => smoothClosed(g, domePts, 0.16), prof.hair, prof.hairSh, [-10, -10]);
    const tuft: P2[] = [
      [fx - 26, cy - H * 0.44], [fx - 10, cy - H * 0.72], [fx + 18, cy - H * 0.62],
      [fx + 38, cy - H * 0.72], [fx + 32, cy - H * 0.42], [fx + 4, cy - H * 0.34],
    ];
    smoothClosed(g, tuft, 0.18);
    g.fillStyle = prof.hair;
    g.fill();
    g.save();
    g.strokeStyle = "rgba(254,240,138,0.72)";
    g.lineWidth = 6;
    g.lineCap = "round";
    g.beginPath();
    g.moveTo(fx - 26, cy - H * 0.48);
    g.bezierCurveTo(fx, cy - H * 0.58, fx + 18, cy - H * 0.56, fx + 30, cy - H * 0.46);
    g.stroke();
    g.restore();
  } else if (prof.heroKind === "thor") {
    // Sculpted Asgardian winged silver helmet!
    const hpts: P2[] = [
      [cx - W * 0.56, cy - H * 0.22], [cx - W * 0.52, cy - H * 0.68], [cx, cy - H * 0.80],
      [cx + W * 0.52, cy - H * 0.68], [cx + W * 0.56, cy - H * 0.22], [cx, cy - H * 0.18],
    ];
    shadedFill(g, () => smoothClosed(g, hpts, 0.10), "#E2E8F0", "#94A3B8", [-14, -12]);
    if (!isBack) {
      g.fillStyle = "#64748B";
      g.fillRect(fx - 7, cy - H * 0.46, 14, H * 0.28);
    }
    for (const sg of [-1, 1]) {
      const wpts: P2[] = [
        [cx + sg * W * 0.46, cy - H * 0.26],
        [cx + sg * W * 0.92, cy - H * 0.68],
        [cx + sg * W * 0.82, cy - H * 0.36],
        [cx + sg * W * 0.64, cy - H * 0.18],
      ];
      shadedFill(g, () => smoothClosed(g, wpts, 0.08), "#F8FAFC", "#94A3B8", [-6, -6]);
      smoothClosed(g, wpts, 0.08);
      g.strokeStyle = "#475569";
      g.lineWidth = 3.0;
      g.stroke();
    }
  } else if (prof.heroKind === "sentry") {
    // Heroic jagged golden bangs swept back from forehead!
    const pts: P2[] = [
      [cx - W * 0.54, cy - H * 0.04], [cx - W * 0.60, cy - H * 0.46], [cx - W * 0.22, cy - H * 0.72],
      [cx + W * 0.24, cy - H * 0.74], [cx + W * 0.60, cy - H * 0.44], [cx + W * 0.54, cy - H * 0.04],
      [cx + W * 0.40, cy - H * 0.28], [fx + W * 0.14, cy - H * 0.38], [fx + 3, cy - H * 0.22],
      [fx - W * 0.12, cy - H * 0.38], [cx - W * 0.40, cy - H * 0.28],
    ];
    shadedFill(g, () => smoothClosed(g, pts, 0.10), prof.hair, prof.hairSh, [-10, -10]);
  } else if (prof.heroKind === "strange") {
    // Sleek dark hair cap + iconic silver temple streaks!
    const cap: P2[] = [
      [cx - W * 0.53, cy - H * 0.06], [cx - W * 0.56, cy - H * 0.46], [cx - W * 0.20, cy - H * 0.66],
      [cx + W * 0.22, cy - H * 0.66], [cx + W * 0.56, cy - H * 0.46], [cx + W * 0.53, cy - H * 0.06],
      [cx + W * 0.38, cy - H * 0.32], [fx, cy - H * 0.36], [cx - W * 0.38, cy - H * 0.32],
    ];
    shadedFill(g, () => smoothClosed(g, cap, 0.14), prof.hair, prof.hairSh, [-8, -8]);
    if (!isBack) {
      g.fillStyle = "#CBD5E1";
      for (const sg of [-1, 1]) {
        const sx = cx + sg * W * 0.46 - turn * W * 0.04;
        const st: P2[] = [
          [sx - sg * 7, cy - H * 0.26],
          [sx + sg * 7, cy - H * 0.18],
          [sx + sg * 5, cy + H * 0.02],
          [sx - sg * 4, cy - H * 0.04],
        ];
        smoothClosed(g, st, 0.14);
        g.fill();
      }
    }
  } else {
    // Universal Prism-Toon Kurz headwear & hairstyles!
    const hw = spec.headwear ?? "side_part";
    const hatC = desatColor(spec.hatColor ?? "#364152", 1.0);
    const bandC = spec.hatBandColor ?? "#dc2626";
    const dir = turn >= 0 ? 1 : -1;
    if (hw === "cap" || hw === "guard_cap") {
      const crown: P2[] = [
        [cx - W * 0.56, cy - H * 0.22], [cx - W * 0.56, cy - H * 0.64], [cx, cy - H * 0.76],
        [cx + W * 0.56, cy - H * 0.64], [cx + W * 0.56, cy - H * 0.22],
      ];
      shadedFill(g, () => smoothClosed(g, crown, 0.14), hatC, warmShade(hatC, 0.28), [-10, -8]);
      if (hw === "guard_cap" && !isBack) {
        ellipsePath(g, fx, cy - H * 0.48, 16, 16);
        g.fillStyle = "#facc15";
        g.fill();
        g.strokeStyle = "#92400e";
        g.lineWidth = 3;
        g.stroke();
      }
      const bx = cx + (Math.abs(turn) < 0.15 ? 10 : dir * 32);
      shadedFill(g, () => ellipsePath(g, bx, cy - H * 0.22, W * 0.58, 16), hw === "guard_cap" ? "#111827" : warmShade(hatC, 0.30), "#0b0f19", [-6, -4]);
    } else if (hw === "bowler" || hw === "fedora" || hw === "tophat") {
      const crownH = hw === "tophat" ? H * 0.58 : H * 0.48;
      const crown: P2[] = [
        [cx - W * 0.50, cy - H * 0.26], [cx - W * 0.46, cy - H * 0.26 - crownH], [cx, cy - H * 0.32 - crownH],
        [cx + W * 0.46, cy - H * 0.26 - crownH], [cx + W * 0.50, cy - H * 0.26],
      ];
      shadedFill(g, () => smoothClosed(g, crown, 0.14), hatC, warmShade(hatC, 0.28), [-10, -8]);
      g.fillStyle = bandC;
      g.fillRect(cx - W * 0.48, cy - H * 0.36, W * 0.96, 16);
      shadedFill(g, () => ellipsePath(g, cx, cy - H * 0.24, W * 0.72, 16), hatC, warmShade(hatC, 0.35), [-6, -4]);
    } else if (hw === "afro") {
      // Fluffy wild Kurz scientist / curly cloud hair!
      const puffs: Array<[number, number, number]> = [
        [cx - W * 0.48, cy - H * 0.34, 46],
        [cx + W * 0.48, cy - H * 0.34, 46],
        [cx - W * 0.24, cy - H * 0.56, 52],
        [cx + W * 0.24, cy - H * 0.56, 52],
        [cx, cy - H * 0.62, 50],
      ];
      for (const [px, py, pr] of puffs) {
        shadedFill(g, () => ellipsePath(g, px, py, pr, pr * 0.90), prof.hair, prof.hairSh, [-8, -8]);
      }
    } else if (hw === "pompadour") {
      const pts: P2[] = [
        [cx - W * 0.54, cy - H * 0.10], [cx - W * 0.58, cy - H * 0.54], [cx + dir * 24, cy - H * 0.78],
        [cx + W * 0.58, cy - H * 0.48], [cx + W * 0.52, cy - H * 0.10],
        [cx + W * 0.36, cy - H * 0.32], [fx, cy - H * 0.38], [cx - W * 0.36, cy - H * 0.32],
      ];
      shadedFill(g, () => smoothClosed(g, pts, 0.15), prof.hair, prof.hairSh, [-10, -10]);
    } else if (hw === "headband") {
      const cap: P2[] = [
        [cx - W * 0.52, cy - H * 0.12], [cx - W * 0.54, cy - H * 0.48], [cx, cy - H * 0.64],
        [cx + W * 0.54, cy - H * 0.48], [cx + W * 0.52, cy - H * 0.12],
        [cx + W * 0.36, cy - H * 0.32], [fx, cy - H * 0.36], [cx - W * 0.36, cy - H * 0.32],
      ];
      shadedFill(g, () => smoothClosed(g, cap, 0.14), prof.hair, prof.hairSh, [-8, -8]);
      g.fillStyle = bandC;
      g.fillRect(cx - W * 0.53, cy - H * 0.34, W * 1.06, 18);
    } else {
      const cap: P2[] = [
        [cx - W * 0.52, cy - H * 0.10], [cx - W * 0.54, cy - H * 0.48], [cx, cy - H * 0.64],
        [cx + W * 0.54, cy - H * 0.48], [cx + W * 0.52, cy - H * 0.10],
        [cx + W * 0.36, cy - H * 0.32], [fx, cy - H * 0.38], [cx - W * 0.36, cy - H * 0.32],
      ];
      shadedFill(g, () => smoothClosed(g, cap, 0.14), prof.hair, prof.hairSh, [-8, -8]);
    }
  }
}

// ---------------- MASTER UNIFIED PRISM-TOON KURZCHAR RICK-ACTED DRAW FUNCTION ----------------

/**
 * Draws a true Prism-Toon / KurzChar v6.2 character in `600x1000` design space (soles at `y = 975`),
 * driven 1-to-1 by the exact same `RickCharSpec` + `RickDrawOpts` as `drawRickAuthentic()`.
 * Caller stamps the crisp `#211522` outer plum silhouette via `stampPlumSilhouette()`!
 */
export function drawKurzRick(g: CanvasRenderingContext2D, spec: RickCharSpec, opts: RickDrawOpts = {}) {
  const SOLE = 975;
  const desat = opts.desaturate ?? 1.0;
  const prof = resolveKurzProfile(spec, desat);
  const mode = opts.mode ?? "stand";
  const isClimbBack = mode === "climb_back";
  const isClimbSide = mode === "climb_side";
  const climbLook = opts.climbLook ?? "up_wall";
  const climbSlip = clamp(opts.climbSlip ?? 0, 0, 1);
  const isBack = opts.view === "back_3q" || isClimbBack;
  // On `climb_back`, show face ONLY when craning up toward a top-down camera (`look_up_cam`) or glancing over shoulder (`glance_down`)!
  const isBackHead = opts.view === "back_3q" || (isClimbBack && climbLook === "up_wall");
  const turn = clamp(opts.turn ?? (isClimbBack && climbLook === "glance_down" ? 0.72 : 0), -1, 1);
  const phase = opts.phase ?? 0;
  const tSec = opts.tSec ?? 0;

  const breath = breathWave(tSec, 2.75, (spec.seed * 0.618) % 1);
  const idleSway = mode === "stand" ? Math.sin(tSec * 1.65 + spec.seed * 0.7) : 0;
  const idleHeadWave = mode === "stand" ? Math.sin(tSec * 1.35 + spec.seed * 1.3) * 2.6 : 0;
  const tremorX = opts.tremorAmp ? Math.sin(tSec * 72 + spec.seed) * 5.8 * opts.tremorAmp : 0;
  const tremorTilt = opts.tremorAmp ? Math.cos(tSec * 64 + spec.seed) * 2.8 * opts.tremorAmp : 0;

  const legsH = mode === "sit" ? prof.legsH * 0.44 : prof.legsH;
  const torsoH = prof.torsoH * (1 + 0.022 * breath);
  const narrow34 = 1 - 0.14 * Math.abs(turn);
  const shW = prof.shW * narrow34;
  const waistW = prof.waistW * narrow34;
  const hipW = prof.hipW * narrow34;

  const cx = 300 + tremorX + idleSway * 5.5;
  const walkBounce =
    mode === "sprint" ? -18 * Math.abs(Math.sin(phase * Math.PI * 2)) :
    mode === "walk" ? -9 * Math.abs(Math.sin(phase * Math.PI * 2)) :
    mode === "sneak" ? 14 - 5 * Math.abs(Math.sin(phase * Math.PI * 2)) :
    -breath * 5.0;

  const hipY = SOLE - legsH + walkBounce;
  const topY = hipY - torsoH;
  const shY = topY + torsoH * 0.18 - breath * 3.5;
  const neckTopY = topY - prof.neckH;
  const cy = neckTopY - prof.headH * 0.44 - breath * 4.5;
  const u = prof.headW / 186;

  // Human-proportioned Kurz boot/shoe — wraps cleanly OVER trouser hem with flat grounded sole at `ank[1]`!
  const drawKurzShoe = (ank: P2, faceDir: number, pitchRad: number, col: string, colSh: string) => {
    const L = prof.shoeL + 8;
    const H = prof.shoeH + 6;
    g.save();
    // Seat bottom sole cleanly at `y = ank[1]` (= SOLE = 975)!
    g.translate(ank[0], ank[1] - H * 0.50);
    g.scale(faceDir, 1);
    g.rotate(pitchRad);
    // Boot/shoe upper silhouette with rounded ankle cuff wrapping over trouser end
    const pts: P2[] = [
      [-28, H * 0.44], [-30, -H * 0.18], [-22, -H * 0.62],
      [16, -H * 0.62], [L * 0.56, -H * 0.36], [L - 4, -2],
      [L - 4, H * 0.44], [0, H * 0.48],
    ];
    shadedFill(g, () => smoothClosed(g, pts, 0.14), col, colSh, [-5, -6]);
    // Crisp dark flat rubber sole strip along very bottom (`+H * 0.34 .. +H * 0.50`)
    g.save();
    smoothClosed(g, pts, 0.14);
    g.clip();
    g.fillStyle = warmShade(colSh, 0.55);
    g.fillRect(-36, H * 0.30, L + 40, H * 0.28);
    g.restore();
    // Subtle inner collar rim separating shoe upper cleanly from trouser cuff
    g.save();
    smoothClosed(g, pts, 0.14);
    g.strokeStyle = "rgba(33,21,34,0.44)";
    g.lineWidth = 2.8;
    g.stroke();
    g.restore();
    g.restore();
  };

  // ---------------- 0. BACK FLOWING HERO CAPE (Doom / Thor / Sentry / Dr. Strange) ----------------
  const leanRad = rad((opts.leanDeg ?? 0) + idleSway * 2.4 + (mode === "sneak" ? (turn >= 0 ? 14 : -14) : 0));
  if (prof.capeCol && prof.capeSh) {
    g.save();
    g.translate(cx, hipY);
    g.rotate(leanRad);
    g.translate(-cx, -hipY);
    drawCapeBehind(g, cx, shY, hipY, shW, prof.capeCol, prof.capeSh, tSec, turn, prof.capeCollarH, prof.capeTrim);
    g.restore();
  }

  // ---------------- A. REAL TAPERED LEGS & HUMAN KURZ BOOTS (TROUSER ENDS DEEP INSIDE BOOT UPPER!) ----------------
  const hipHalf = clamp(hipW * 0.28, 28, 56);
  const drawLegLimb = (hip: P2, knee: P2, ank: P2, faceDir: number, pitchRad: number, isFar: boolean) => {
    const pCol = isFar ? prof.pantsSh : prof.pants;
    const pSh = warmShade(pCol, 0.24);
    const sCol = isFar ? prof.shoesSh : prof.shoes;
    const sSh = warmShade(sCol, 0.24);
    // SHOE-ANKLE GROUNDING LAW: Terminate trouser shaft DEEP inside boot ankle collar (`pullUp >= legW1*0.66`)
    // so the semicircular leg end-cap is 100% hidden inside the boot — NEVER poking below the flat sole!
    const shinDir = vNorm(vSub(ank, knee));
    const pullUp = Math.max(prof.legW1 * 0.66, (prof.shoeH + 6) * 0.88);
    const ankShaft: P2 = [ank[0] - shinDir[0] * pullUp, ank[1] - shinDir[1] * pullUp];
    shadedFill(g, () => pathJointedLimb(g, hip, knee, ankShaft, prof.legW0, prof.legW1, 20), pCol, pSh, [-7, -5]);
    drawKurzShoe(ank, faceDir, pitchRad, sCol, sSh);
  };

  if (mode === "walk" || mode === "sneak") {
    const travelDir = turn >= 0 ? 1 : -1;
    const stride = mode === "sneak" ? 132 : 188;
    const liftH = mode === "sneak" ? 34 : 44;
    const L1 = legsH * 0.54;
    const L2 = legsH * 0.54;
    for (const [phOff, isFar] of [[0.5, true], [0.0, false]] as Array<[number, boolean]>) {
      const ph = (((phase + phOff) % 1) + 1) % 1;
      let fx: number, fy: number, pitch: number;
      if (ph < 0.5) {
        const s = ph / 0.5;
        fx = cx + travelDir * lerp(stride * 0.5, -stride * 0.5, s);
        fy = SOLE;
        pitch = 0;
      } else {
        const s = (ph - 0.5) / 0.5;
        fx = cx + travelDir * lerp(-stride * 0.5, stride * 0.5, s);
        fy = SOLE - liftH * Math.sin(Math.PI * s);
        pitch = rad(clamp(Math.sin(Math.PI * s) * 14 - 3, -8, 18));
      }
      const hip: P2 = [cx + (isFar ? -travelDir * 12 : travelDir * 12), hipY - 12];
      const foot: P2 = [fx, fy];
      const knee = ik2(hip, foot, L1, L2, travelDir > 0 ? -1 : 1);
      drawLegLimb(hip, knee, foot, travelDir, pitch, isFar);
    }
  } else if (mode === "sprint") {
    for (const [side, phOff] of [[-1, 0], [1, 0.5]] as Array<[-1 | 1, number]>) {
      const lift = Math.max(0, Math.sin((phase + phOff) * Math.PI * 2));
      const hip: P2 = [cx + side * hipHalf * 0.85, hipY - 10];
      const knee: P2 = [cx + side * (hipHalf + 14 * lift), hipY + legsH * (0.48 - 0.24 * lift)];
      const foot: P2 = [cx + side * (hipHalf + 18 * lift), SOLE - lift * 60];
      drawLegLimb(hip, knee, foot, side, rad(lift * 14), false);
    }
  } else if (mode === "climb" || mode === "climb_back") {
    // Authentic rock-climbing frog-leg kinematics: feet braced wide on rocky crags!
    // When `climbSlip > 0`, boots slip off holds & kick/dangle helplessly into open abyss!
    for (const [side, phOff] of [[-1, 0], [1, 0.5]] as Array<[-1 | 1, number]>) {
      const cyc = 0.5 + 0.5 * Math.sin((phase + phOff) * Math.PI * 2);
      const hip: P2 = [cx + side * hipHalf * 0.90, hipY - 10];
      if (climbSlip > 0.15) {
        const kick = Math.sin(tSec * 22 + side * 1.9) * 32 * climbSlip;
        const footX = cx + side * (hipHalf + 18) + kick;
        const footY = SOLE + 24 - (side > 0 ? 38 * climbSlip : 8 * climbSlip);
        const kneeX = cx + side * (hipHalf + 34) + kick * 0.5;
        const kneeY = hipY + (footY - hipY) * 0.48;
        drawLegLimb(hip, [kneeX, kneeY], [footX, footY], -side, rad(26 * climbSlip), false);
      } else {
        const footY = SOLE - 12 - cyc * 124;
        const footX = cx + side * (hipHalf + 26 + cyc * 24);
        const kneeX = cx + side * (hipHalf + 74 + cyc * 34);
        const kneeY = hipY + (footY - hipY) * 0.34 - cyc * 32;
        // On `climb_back`, toes point slightly inward toward rock ledges!
        drawLegLimb(hip, [kneeX, kneeY], [footX, footY], isClimbBack ? -side : side, rad(-18 * cyc), false);
      }
    }
  } else if (mode === "climb_side") {
    // True 3/4 profile cliff-hugging climbing legs facing INTO the rock face (`cliffDir`)!
    const cliffDir = turn >= 0 ? 1 : -1;
    for (const [phOff, isFar] of [[0.5, true], [0.0, false]] as Array<[number, boolean]>) {
      const cyc = 0.5 + 0.5 * Math.sin((phase + phOff) * Math.PI * 2);
      const hip: P2 = [cx + (isFar ? cliffDir * 10 : -cliffDir * 10), hipY - 10];
      if (climbSlip > 0.15) {
        // Hanging desperately in mid-air: legs kicked backward/downward off the cliff face!
        const kick = Math.sin(tSec * 24 + (isFar ? 0 : 2.3)) * 28 * climbSlip;
        const footX = cx - cliffDir * (14 + (isFar ? 26 : 4) * climbSlip) + kick;
        const footY = SOLE + 16 - (isFar ? 44 : 10) * climbSlip;
        const kneeX = cx + cliffDir * (isFar ? 22 : 34) * (1 - climbSlip * 0.5);
        const kneeY = hipY + (footY - hipY) * 0.46;
        drawLegLimb(hip, [kneeX, kneeY], [footX, footY], cliffDir, rad(30 * climbSlip), isFar);
      } else {
        // One boot braced high on rock protrusion forward, opposing boot pushing off below!
        const footX = cx + cliffDir * (44 + cyc * 42);
        const footY = SOLE - 14 - cyc * 122;
        const kneeX = cx + cliffDir * (74 + cyc * 44);
        const kneeY = hipY + (footY - hipY) * 0.34 - cyc * 24;
        drawLegLimb(hip, [kneeX, kneeY], [footX, footY], cliffDir, rad(-20 * cyc), isFar);
      }
    }
  } else if (mode === "sit") {
    // Toddler Franklin sitting cross-forward cleanly on Baxter rug!
    for (const side of [-1, 1] as Array<-1 | 1>) {
      const hip: P2 = [cx + side * hipHalf * 0.82, hipY - 6];
      const knee: P2 = [cx + side * (hipHalf + 26), hipY + 36];
      const foot: P2 = [cx + side * (hipHalf + 34), SOLE - 4];
      drawLegLimb(hip, knee, foot, side, 0, false);
    }
  } else {
    const legOrder: Array<-1 | 1> = turn > 0 ? [1, -1] : [-1, 1];
    for (const side of legOrder) {
      const isFar = (turn > 0.20 && side === 1) || (turn < -0.20 && side === -1);
      const hip: P2 = [cx + side * hipHalf * 0.84, hipY - 14];
      const foot: P2 = [cx + side * (hipHalf + 12), SOLE];
      const mid: P2 = [(hip[0] + foot[0]) * 0.5 + side * 4, (hip[1] + foot[1]) * 0.5];
      const faceDir = Math.abs(turn) > 0.22 ? (turn > 0 ? 1 : -1) : side;
      drawLegLimb(hip, mid, foot, faceDir, 0, isFar);
    }
  }

  // Pelvis bridge so trousers join cleanly at hips
  const pelPts: P2[] = [
    [cx - hipW * 0.48, hipY - 22], [cx + hipW * 0.48, hipY - 22],
    [cx + hipW * 0.46, hipY + 14], [cx, hipY + 24], [cx - hipW * 0.46, hipY + 14],
  ];
  smoothClosed(g, pelPts, 0.16);
  g.fillStyle = prof.pants;
  g.fill();

  // ---------------- APPLY SPINE LEAN AROUND HIPS ----------------
  g.save();
  if (leanRad !== 0) {
    g.translate(cx, hipY);
    g.rotate(leanRad);
    g.translate(-cx, -hipY);
  }

  // ---------------- B. SOLVE ALL 18 RICK DUAL-ARM 2-BONE IK GESTURES (NATURAL HUMAN ARMS & OUTWARD ELBOW LAW!) ----------------
  const upperL = torsoH * 0.35;
  const foreL = torsoH * 0.33;
  const OUTWARD_GESTURES = new Set<ArmGestureV2>([
    "relaxed", "hips", "folded", "clasp_belly", "clutch_chest", "grip_wheel", "cane_plant", "prop_chest",
  ]);
  const lFar = !isClimbBack && turn < -0.25;
  const rFar = !isClimbBack && turn > 0.25;
  const solveArm = (side: -1 | 1, gTo: ArmGestureV2, gFrom?: ArmGestureV2, blend = 1) => {
    const isFar = side < 0 ? lFar : rFar;
    const sh: P2 = [cx + side * (shW * (isFar ? 0.38 : 0.44)), shY];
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

    const isWalkSwing = (mode === "walk" || mode === "sprint" || mode === "sneak") && gTo === "relaxed";
    let hx: number;
    let hy: number;
    let inFront = goal.inFront;

    if (isWalkSwing) {
      const travelDir = turn >= 0 ? 1 : -1;
      const ampX = mode === "sprint" ? 84 : mode === "sneak" ? 36 : 58;
      const w = Math.sin(phase * Math.PI * 2 + (isFar ? 0 : Math.PI));
      const baseOffX = isFar ? travelDir * 16 : -travelDir * 6;
      hx = sh[0] + (baseOffX + travelDir * w * ampX) * u;
      hy = sh[1] + ((mode === "sprint" ? 124 : 146) - Math.max(0, w) * (mode === "sprint" ? 38 : 18) - Math.max(0, -w) * 10) * u;
      inFront = !isFar;
    } else if (isClimbBack) {
      // FACING INTO ROCK CLIFF: Both arms tuck BEHIND torso (`inFront = false`) reaching UP & OUT to grip 3D rock holds!
      const cyc = 0.5 + 0.5 * Math.sin((phase + (side > 0 ? 0.5 : 0)) * Math.PI * 2);
      if (climbSlip > 0.15) {
        // Right hand tears loose flailing wildly, left hand stretches STRAIGHT UP gripping for dear life!
        if (side > 0) {
          hx = sh[0] + (108 + Math.sin(tSec * 26) * 18) * u;
          hy = sh[1] + (28 + Math.cos(tSec * 24) * 20) * u;
        } else {
          hx = sh[0] - 28 * u;
          hy = sh[1] - 166 * u;
        }
      } else {
        hx = sh[0] + side * lerp(66, 40, cyc) * u;
        hy = sh[1] + lerp(-28, -162, cyc) * u;
      }
      inFront = false; // Arms reach FORWARD into the cliff (behind our back-view torso)!
    } else if (isClimbSide) {
      // 3/4 SIDE PROFILE HUGGING ROCK CLIFF (`cliffDir`):
      //   - Far arm reaches HIGH UP & FORWARD onto upper granite ledge (behind torso)
      //   - Near arm sweeps cleanly between LOW RIB PULL (`+72`) and FORWARD-UP REACH (`-68`) with elbow hanging DOWN -> ZERO throat-crossing bar!
      const cliffDir = turn >= 0 ? 1 : -1;
      const cyc = 0.5 + 0.5 * Math.sin((phase + (isFar ? 0.5 : 0)) * Math.PI * 2);
      if (climbSlip > 0.15) {
        // Far hand stretches straight UP clinging for dear life; near hand flings DOWN & BACK into open canyon air!
        if (isFar) {
          hx = sh[0] + cliffDir * 68 * u;
          hy = sh[1] - 156 * u;
        } else {
          hx = sh[0] - cliffDir * (64 + Math.sin(tSec * 24) * 14) * u;
          hy = sh[1] + (58 + Math.cos(tSec * 22) * 14) * u;
        }
      } else if (isFar) {
        hx = sh[0] + cliffDir * lerp(74, 96, cyc) * u;
        hy = sh[1] + lerp(-52, -148, cyc) * u;
      } else {
        hx = sh[0] + cliffDir * lerp(104, 128, cyc) * u;
        hy = sh[1] + lerp(72, -62, cyc) * u;
      }
      inFront = !isFar;
    } else {
      let swingDx = 0;
      let swingDy = 0;
      if (mode === "climb" && gTo === "relaxed") {
        const cyc = 0.5 + 0.5 * Math.sin((phase + (side > 0 ? 0.5 : 0)) * Math.PI * 2);
        goal = { dx: lerp(46, 26, cyc), dy: lerp(-4, -148, cyc), bend: 1, inFront: true };
        inFront = true;
      } else if (mode === "stand") {
        const ph = tSec * 2.1 + spec.seed * 0.9 + (side > 0 ? 0 : 1.7);
        const isActiveGest = gTo === "point_up" || gTo === "point_out" || gTo === "wave_high" || gTo === "shrug_open" || gTo === "tada_wide" || gTo === "fist_pump";
        swingDx = Math.sin(ph) * (isActiveGest ? 7.5 : 3.0);
        swingDy = Math.cos(ph * 1.15) * (isActiveGest ? 9.0 : 3.5) - breath * 3.0;
      }
      hx = sh[0] + side * (goal.dx + swingDx) * u * 1.12;
      hy = sh[1] + (goal.dy + swingDy) * u * 1.12;
    }

    // Clamp minimum reach so arms NEVER collapse into hairpin origami loops when holding props!
    const minDist = (upperL + foreL) * 0.48;
    const rawD = Math.hypot(hx - sh[0], hy - sh[1]);
    if (rawD < minDist && rawD > 1) {
      const k = minDist / rawD;
      hx = sh[0] + (hx - sh[0]) * k;
      hy = sh[1] + (hy - sh[1]) * k;
    }
    const hand: P2 = [hx, hy];
    const ePos = ik2(sh, hand, upperL, foreL, 1);
    const eNeg = ik2(sh, hand, upperL, foreL, -1);
    let elbow: P2;
    if (isWalkSwing) {
      const travelDir = turn >= 0 ? 1 : -1;
      elbow = ePos[0] * -travelDir >= eNeg[0] * -travelDir ? ePos : eNeg;
    } else if (isClimbBack) {
      // Climbing elbows bow naturally OUTWARD away from spine!
      elbow = side > 0 ? (ePos[0] >= eNeg[0] ? ePos : eNeg) : (ePos[0] <= eNeg[0] ? ePos : eNeg);
    } else if (isClimbSide) {
      // Side climbing elbows hang naturally DOWNWARD (gravity-aligned, zero awkward upward chicken-wings!)
      elbow = ePos[1] >= eNeg[1] ? ePos : eNeg;
    } else if (OUTWARD_GESTURES.has(gTo) && (hand[1] > sh[1] + 18)) {
      elbow = side > 0 ? (ePos[0] >= eNeg[0] ? ePos : eNeg) : (ePos[0] <= eNeg[0] ? ePos : eNeg);
    } else {
      elbow = ePos[1] >= eNeg[1] ? ePos : eNeg;
    }

    // UNIVERSAL ANTI-INWARD-ELBOW ANATOMY LAW:
    // Whenever a hand sits on its own side of the body (not crossing the chest), NEVER bend the elbow
    // inward into the ribcage/torso if the opposite IK solution stays cleanly outward!
    if (!isWalkSwing && !isClimbSide) {
      const handSameSide = side * (hand[0] - sh[0]) >= -10;
      if (handSameSide) {
        const curInward = side * (elbow[0] - sh[0]) < -5;
        const alt = elbow === ePos ? eNeg : ePos;
        const altOutward = side * (alt[0] - sh[0]) >= -5;
        if (curInward && altOutward) elbow = alt;
      }
    }
    return { sh, elbow, hand, inFront };
  };

  const armLState = solveArm(-1, opts.armL ?? "relaxed", opts.armLFrom, opts.armLBlend ?? 1);
  const armRState = solveArm(1, opts.armR ?? "relaxed", opts.armRFrom, opts.armRBlend ?? 1);

  const drawKurzArm = (st: ReturnType<typeof solveArm>, side: -1 | 1, prop: RickPropV2 | undefined, isFar: boolean, isFrontOverlay: boolean) => {
    const slCol = isFar ? warmShade(prof.sleeveCol, 0.24) : prof.sleeveCol;
    const slSh = warmShade(slCol, 0.25);
    const handBase = prof.gloveCol ?? prof.skin;
    const hCol = isFar ? warmShade(handBase, 0.22) : handBase;
    const hSh = warmShade(hCol, 0.24);

    // Jointed sleeved arm (`pathJointedLimb`)!
    shadedFill(g, () => pathJointedLimb(g, st.sh, st.elbow, st.hand, prof.armW0, prof.armW1, 20), slCol, slSh, [-6, -5]);

    // Optional gauntlet / glove cuff on Doom & Sentry!
    if (prof.gloveCol) {
      const g0: P2 = [lerp(st.elbow[0], st.hand[0], 0.58), lerp(st.elbow[1], st.hand[1], 0.58)];
      shadedFill(g, () => capsulePath(g, g0, st.hand, prof.armW1 * 0.56), hCol, hSh, [-4, -4]);
    }

    // Crisp internal separation contour when arm crosses cleanly across chest so sleeves & gauntlets read vividly!
    if (isFrontOverlay) {
      g.save();
      pathJointedLimb(g, st.sh, st.elbow, st.hand, prof.armW0, prof.armW1, 20);
      g.strokeStyle = "rgba(33,21,34,0.62)";
      g.lineWidth = 3.8;
      g.stroke();
      g.restore();
    }

    // Rounded Prism-Toon mitten hand + cute thumb nub!
    const dir = vNorm(vSub(st.hand, st.elbow));
    const handAng = Math.atan2(dir[1], dir[0]);
    const hRx = prof.armW1 * 0.64;
    const hRy = prof.armW1 * 0.54;
    shadedFill(g, () => ellipsePath(g, st.hand[0] + dir[0] * 6, st.hand[1] + dir[1] * 6, hRx, hRy, handAng), hCol, hSh, [-4, -4]);
    const perp: P2 = [-dir[1] * side, dir[0] * side];
    ellipsePath(g, st.hand[0] + perp[0] * hRy * 0.72 + dir[0] * 4, st.hand[1] + perp[1] * hRy * 0.72 + dir[1] * 4, hRx * 0.42, hRy * 0.34, handAng);
    g.fillStyle = hCol;
    g.fill();

    // Held prop anchored strictly at wrist/hand!
    drawKurzProp(g, prop, st.hand, side, u * 1.18);
  };

  // Side-profile 3D explorer backpack + coiled rope + chalk pouch strapped to climber's BACK on `climb_side`!
  if (isClimbSide && spec.torsoStyle === "bomber_shearling") {
    const cliffDir = turn >= 0 ? 1 : -1;
    const bw = shW * 0.44;
    const bh = torsoH * 0.68;
    const bx = cliffDir > 0 ? cx - shW * 0.44 - bw * 0.85 : cx + shW * 0.44 - bw * 0.15;
    const by = topY + torsoH * 0.14;
    g.save();
    shadedFill(
      g,
      () => {
        g.beginPath();
        g.roundRect(bx, by, bw, bh, 18);
      },
      "#6b4426",
      "#472a16",
      [-8, -6]
    );
    g.fillStyle = "#52321b";
    g.beginPath();
    g.roundRect(bx - 3, by - 3, bw + 6, bh * 0.30, 12);
    g.fill();
    g.fillStyle = "#eab308";
    g.fillRect(bx + bw * 0.35, by + bh * 0.24, 14, 16);
    g.strokeStyle = "#e7d5b0";
    g.lineWidth = 9;
    g.beginPath();
    g.ellipse(bx + bw * 0.5, by - 6, bw * 0.42, 10, 0, 0, Math.PI * 2);
    g.stroke();
    shadedFill(g, () => ellipsePath(g, bx + bw * 0.48, by + bh + 6, 16, 19), "#f1f5f9", "#cbd5e1", [-4, -4]);
    g.restore();
  }

  // Behind-torso arms first (far shoulder & non-front relaxed arms ALWAYS tuck cleanly behind torso!)
  if (!armLState.inFront || lFar) drawKurzArm(armLState, -1, opts.propL, lFar, false);
  if (!armRState.inFront || rFar) drawKurzArm(armRState, 1, opts.propR, rFar, false);

  // ---------------- C. ORGANIC TAPERED KURZ TORSO + BESPOKE TAILORED COSTUME ----------------
  const torsoPts: P2[] = [
    [cx - hipW * 0.50, hipY + 4],
    [cx - waistW * 0.53, (hipY + topY) * 0.54],
    [cx - shW * 0.50, topY + torsoH * 0.20],
    [cx - shW * 0.34, topY + 4],
    [cx, topY - 6],
    [cx + shW * 0.34, topY + 4],
    [cx + shW * 0.50, topY + torsoH * 0.20],
    [cx + waistW * 0.53, (hipY + topY) * 0.54],
    [cx + hipW * 0.50, hipY + 4],
    [cx, hipY + 12],
  ];
  shadedFill(g, () => smoothClosed(g, torsoPts, 0.16), prof.shirt, prof.shirtSh, [-14, -10]);
  drawTorsoCostume(g, prof, spec, torsoPts, cx, topY, hipY, turn, isBack);

  // Explorer climbing backpack + coiled climbing rope + chalk bag when viewed from behind (`climb_back` or `back_3q` on climber!)
  if (isClimbBack || (isBack && spec.torsoStyle === "bomber_shearling")) {
    const bw = shW * 0.64;
    const bh = torsoH * 0.72;
    const bx = cx - bw * 0.5;
    const by = topY + torsoH * 0.14;
    g.save();
    // Main rugged leather-tan explorer pack
    shadedFill(
      g,
      () => {
        g.beginPath();
        g.roundRect(bx, by, bw, bh, 22);
      },
      "#6b4426",
      "#472a16",
      [-10, -8]
    );
    // Top pack flap + twin brass buckles
    g.fillStyle = "#52321b";
    g.beginPath();
    g.roundRect(bx - 4, by - 4, bw + 8, bh * 0.34, 16);
    g.fill();
    g.fillStyle = "#eab308";
    g.fillRect(cx - bw * 0.28, by + bh * 0.24, 14, 18);
    g.fillRect(cx + bw * 0.28 - 14, by + bh * 0.24, 14, 18);
    // Coiled hemp climbing rope strapped cleanly across top of pack!
    g.strokeStyle = "#e7d5b0";
    g.lineWidth = 10;
    for (const ry of [-12, -2]) {
      g.beginPath();
      g.ellipse(cx, by + ry, bw * 0.44, 11, 0, 0, Math.PI * 2);
      g.stroke();
    }
    // White climber's chalk pouch hanging at lower waist!
    shadedFill(g, () => ellipsePath(g, cx + bw * 0.26, by + bh + 6, 18, 22), "#f1f5f9", "#cbd5e1", [-4, -4]);
    g.fillStyle = "#334155";
    g.fillRect(cx + bw * 0.26 - 14, by + bh - 14, 28, 7);
    g.restore();
  }

  // Recessed collar hole + sturdy short Kurz neck + front neckline lip!
  if (prof.heroKind !== "doom") {
    const neckR = prof.headW * 0.16;
    ellipsePath(g, cx + turn * 8, topY + 2, neckR * 1.45, 13);
    g.fillStyle = prof.shirtSh;
    g.fill();
    capsulePath(g, [cx + turn * 6, topY + 8], [cx + turn * 6, neckTopY - 10], neckR);
    g.fillStyle = prof.skinSh;
    g.fill();
    // Front shirt collar lip overlapping lower neck cleanly (SKIP on open/shearling/apron collars so no floating bar cuts across!)
    const openCollar =
      spec.torsoStyle === "lab_coat" ||
      spec.torsoStyle === "suit_tie" ||
      spec.torsoStyle === "vest_chain" ||
      spec.torsoStyle === "bomber_shearling" ||
      spec.torsoStyle === "apron";
    if (!openCollar) {
      g.save();
      g.beginPath();
      g.moveTo(cx + turn * 8 - neckR * 1.5, topY + 4);
      g.quadraticCurveTo(cx + turn * 8, topY + 20, cx + turn * 8 + neckR * 1.5, topY + 4);
      g.lineTo(cx + turn * 8 + neckR * 1.6, topY + 26);
      g.lineTo(cx + turn * 8 - neckR * 1.6, topY + 26);
      g.closePath();
      g.fillStyle = prof.heroKind === "franklin" ? "#F8FAFC" : prof.heroKind === "sentry" ? "#1E3A8A" : prof.shirt;
      g.fill();
      g.restore();
    }
  }

  // Front-layer expressive Rick arms cleanly overlapping torso!
  if (armLState.inFront && !lFar) drawKurzArm(armLState, -1, opts.propL, false, true);
  if (armRState.inFront && !rFar) drawKurzArm(armRState, 1, opts.propR, false, true);

  // ---------------- D. ELONGATED SCULPTED KURZ HEAD + RICK EXPRESSIONS + BESPOKE HEADGEAR ----------------
  const headTiltRad = rad((opts.headTiltDeg ?? 0) + idleHeadWave + tremorTilt);
  g.save();
  if (headTiltRad !== 0) {
    g.translate(cx, neckTopY);
    g.rotate(headTiltRad);
    g.translate(-cx, -neckTopY);
  }

  if (prof.heroKind === "doom") {
    drawDoomKurzHead(g, prof, cx, cy, turn, opts, isBack);
  } else {
    // 1. Back hair behind head & ears
    drawBackHair(g, prof, spec, cx, cy, turn);

    // 2. Cute Kurz rounded side ears!
    const W = prof.headW;
    const H = prof.headH;
    for (const sg of [-1, 1]) {
      const earX = cx + sg * W * 0.49;
      shadedFill(g, () => ellipsePath(g, earX, cy + H * 0.04, 15, 21), prof.skin, prof.skinSh, [-4, -4]);
    }

    // 3. Sculpted elongated Kurz head (`headH > headW`, subtle jaw taper + warm cel shadow crescent + comic rage tint!)
    const headPts: P2[] = [
      [cx, cy - H * 0.54],
      [cx + W * 0.42, cy - H * 0.44],
      [cx + W * 0.52, cy - H * 0.06],
      [cx + W * 0.46, cy + H * 0.28],
      [cx + W * 0.26, cy + H * 0.48],
      [cx, cy + H * 0.53],
      [cx - W * 0.26, cy + H * 0.48],
      [cx - W * 0.46, cy + H * 0.28],
      [cx - W * 0.52, cy - H * 0.06],
      [cx - W * 0.42, cy - H * 0.44],
    ];
    const headBaseCol = opts.light?.headTintOverride ? mix(prof.skin, opts.light.headTintOverride, 0.52) : prof.skin;
    const headShCol = opts.light?.headTintOverride ? warmShade(headBaseCol, 0.26) : prof.skinSh;
    shadedFill(g, () => smoothClosed(g, headPts, 0.16), headBaseCol, headShCol, [-14, -10]);

    // Optional Rick comic ear-steam puffs shooting out from BOTH Kurz ears on rage!
    if (opts.earSteamU && opts.earSteamU > 0.02) {
      const su = opts.earSteamU;
      for (const sx of [-1, 1]) {
        for (let k = 0; k < 3; k++) {
          const dist = 26 + k * 24 + su * 34;
          const r = (13 + k * 6) * (1 - su * 0.25);
          ellipsePath(g, cx + sx * (W * 0.52 + dist * 0.6), cy - 4 - k * 7, r, r * 0.84);
          g.fillStyle = "rgba(248,250,252,0.88)";
          g.fill();
        }
      }
    }

    // 4. RICK-ACTED FACE (Or full natural back-of-head hair crown on `back_3q` / `climb_back` looking into wall!)
    if (isBackHead) {
      if (String(spec.headwear ?? "") !== "bald") {
        // Fill upper 82% of back cranium cleanly with character's hair + cel shadow (leaves subtle skin nape above collar!)
        g.save();
        smoothClosed(g, headPts, 0.16);
        g.clip();
        const backHairPts: P2[] = [
          [cx - W * 0.62, cy - H * 0.62],
          [cx + W * 0.62, cy - H * 0.62],
          [cx + W * 0.58, cy + H * 0.24],
          [cx + W * 0.28, cy + H * 0.34],
          [cx, cy + H * 0.30],
          [cx - W * 0.28, cy + H * 0.34],
          [cx - W * 0.58, cy + H * 0.24],
        ];
        shadedFill(g, () => smoothClosed(g, backHairPts, 0.14), prof.hair, prof.hairSh, [-16, -12]);
        g.restore();
      }
    } else {
      const face = RICK_FACES[opts.expr ?? "neutral"];
      const fx = cx + turn * W * 0.18;
      const ey = cy - H * 0.03;
      const exL = fx - W * 0.20 * (1 - (turn > 0 ? 0.26 : 0.05) * Math.abs(turn));
      const exR = fx + W * 0.20 * (1 - (turn < 0 ? 0.26 : 0.05) * Math.abs(turn));
      const xScL = 1 - (turn > 0 ? 0.20 : 0.04) * Math.abs(turn);
      const xScR = 1 - (turn < 0 ? 0.20 : 0.04) * Math.abs(turn);
      const lx = clamp(opts.lookX ?? 0, -1, 1);
      const ly = clamp(opts.lookY ?? 0, -1, 1);
      const blink = clamp(opts.blink ?? 0, 0, 1);

      // Soft warm Kurz cheek blush!
      g.save();
      g.globalAlpha = 0.28;
      g.fillStyle = prof.blush;
      ellipsePath(g, exL - 12 * u, ey + 24 * u, 16 * u * xScL, 10 * u);
      g.fill();
      ellipsePath(g, exR + 12 * u, ey + 24 * u, 16 * u * xScR, 10 * u);
      g.fill();
      g.restore();

      // Thor sculpted jaw beard & mustache (leaves mouth cleanly legible!)
      if (prof.heroKind === "thor") {
        const bpts: P2[] = [
          [fx - W * 0.38, cy + H * 0.10], [fx - W * 0.26, cy + H * 0.32],
          [fx, cy + H * 0.34], [fx + W * 0.26, cy + H * 0.32], [fx + W * 0.38, cy + H * 0.10],
          [fx + W * 0.34, cy + H * 0.44], [fx, cy + H * 0.56], [fx - W * 0.34, cy + H * 0.44],
        ];
        smoothClosed(g, bpts, 0.12);
        g.fillStyle = "#D99B26";
        g.fill();
        g.beginPath();
        g.moveTo(fx - W * 0.24, cy + H * 0.19);
        g.bezierCurveTo(fx - W * 0.08, cy + H * 0.12, fx + W * 0.08, cy + H * 0.12, fx + W * 0.24, cy + H * 0.19);
        g.bezierCurveTo(fx + W * 0.08, cy + H * 0.19, fx - W * 0.08, cy + H * 0.19, fx - W * 0.24, cy + H * 0.19);
        g.closePath();
        g.fillStyle = "#CA8A04";
        g.fill();
      } else if (prof.heroKind === "strange") {
        // Sharp Sorcerer Supreme mustache & goatee!
        g.fillStyle = "#241712";
        g.beginPath();
        g.moveTo(fx - 26, cy + H * 0.20);
        g.bezierCurveTo(fx - 8, cy + H * 0.15, fx + 8, cy + H * 0.15, fx + 26, cy + H * 0.20);
        g.lineTo(fx + 20, cy + H * 0.25);
        g.bezierCurveTo(fx, cy + H * 0.20, fx, cy + H * 0.20, fx - 20, cy + H * 0.25);
        g.closePath();
        g.fill();
        g.beginPath();
        g.moveTo(fx - 17, cy + H * 0.37);
        g.bezierCurveTo(fx - 13, cy + H * 0.51, fx + 13, cy + H * 0.51, fx + 17, cy + H * 0.37);
        g.closePath();
        g.fill();
      }

      // Subtle warm Kurz oval nose!
      ellipsePath(g, fx + turn * 4, cy + H * 0.09, 7.5 * u, 5.2 * u);
      g.fillStyle = warmShade(prof.skinSh, 0.28);
      g.fill();

      // Exact Rick-v2 eyes (saccades, blinks, D-lids, happy arcs, asymmetric shock rings!)
      drawKurzRickEye(g, face.eyeL, exL, ey, u * 0.88, -1, lx, ly, blink, xScL, face.shockAsym ? 1.12 : 1.0);
      drawKurzRickEye(g, face.eyeR, exR, ey, u * 0.88, 1, lx, ly, blink, xScR, face.shockAsym ? 0.92 : 1.0);

      // Optional crisp round Prism-Toon eyeglasses (`spec.glasses`)!
      if (spec.glasses) {
        g.save();
        g.strokeStyle = KURZ_PLUM_INK;
        g.lineWidth = 5.2 * u;
        g.fillStyle = "rgba(224,242,254,0.24)";
        ellipsePath(g, exL, ey, 22 * u * xScL, 22 * u);
        g.fill(); g.stroke();
        ellipsePath(g, exR, ey, 22 * u * xScR, 22 * u);
        g.fill(); g.stroke();
        g.beginPath();
        g.moveTo(exL + 22 * u * xScL, ey);
        g.lineTo(exR - 22 * u * xScR, ey);
        g.stroke();
        g.restore();
      }

      // General civilian facial hair (`handlebar`, `walrus`, `beard`)
      if (prof.heroKind === "civilian" && spec.facialHair && spec.facialHair !== "none") {
        const fh = spec.facialHair;
        g.save();
        g.fillStyle = prof.hair;
        g.strokeStyle = prof.hair;
        if (fh === "handlebar") {
          g.lineWidth = 8 * u; g.lineCap = "round";
          for (const sx of [-1, 1]) {
            g.beginPath();
            g.moveTo(fx, cy + H * 0.20);
            g.quadraticCurveTo(fx + sx * 22 * u, cy + H * 0.23, fx + sx * 36 * u, cy + H * 0.14);
            g.stroke();
          }
        } else if (fh === "walrus") {
          ellipsePath(g, fx - 14 * u, cy + H * 0.20, 18 * u, 10 * u); g.fill();
          ellipsePath(g, fx + 14 * u, cy + H * 0.20, 18 * u, 10 * u); g.fill();
        } else if (fh === "beard") {
          const bp: P2[] = [
            [fx - W * 0.36, cy + H * 0.16], [fx, cy + H * 0.34], [fx + W * 0.36, cy + H * 0.16],
            [fx + W * 0.30, cy + H * 0.48], [fx, cy + H * 0.56], [fx - W * 0.30, cy + H * 0.48],
          ];
          smoothClosed(g, bp, 0.12); g.fill();
        }
        g.restore();
      }

      // Expressive colored Kurz eyebrows driven by Rick's independent [browL, browR]!
      const bL = opts.browL ?? face.browL;
      const bR = opts.browR ?? face.browR;
      const by0 = ey - 20 * u;
      const browCol = prof.heroKind === "franklin" || prof.heroKind === "sentry" || prof.heroKind === "thor" ? "#A16207" : KURZ_EYE_INK;
      g.save();
      g.lineCap = "round";
      g.lineWidth = 6.2 * u;
      g.strokeStyle = browCol;
      g.beginPath();
      g.moveTo(exL - 14 * u * xScL, by0 + bL[1] * 1.5 * u);
      g.lineTo(exL + 13 * u * xScL, by0 + bL[0] * 1.5 * u);
      g.moveTo(exR - 13 * u * xScR, by0 + bR[0] * 1.5 * u);
      g.lineTo(exR + 14 * u * xScR, by0 + bR[1] * 1.5 * u);
      g.stroke();
      g.restore();

      // Exact Rick-v2 mouth!
      const my = cy + H * 0.24;
      drawKurzRickMouth(g, face.mouth, fx, my, u * 0.85, turn);

      // Comic anxiety sweat drop & rage vein!
      if (opts.sweatDrop) {
        const sx = cx + (turn >= 0 ? -1 : 1) * W * 0.42;
        const sy = cy - H * 0.22;
        g.beginPath();
        g.moveTo(sx, sy - 18);
        g.bezierCurveTo(sx + 11, sy, sx + 10, sy + 13, sx, sy + 13);
        g.bezierCurveTo(sx - 10, sy + 13, sx - 11, sy, sx, sy - 18);
        g.closePath();
        g.fillStyle = KURZ_SWEAT;
        g.fill();
        g.strokeStyle = KURZ_PLUM_INK;
        g.lineWidth = 2.6;
        g.stroke();
      }
      if (opts.angerVein) {
        const vx = fx + 34 * u;
        const vy = cy - H * 0.24;
        g.save();
        g.strokeStyle = "#dc2626"; g.lineWidth = 4.5 * u; g.lineCap = "round";
        g.beginPath();
        g.moveTo(vx - 11 * u, vy - 3 * u); g.lineTo(vx - 3 * u, vy - 3 * u); g.lineTo(vx - 3 * u, vy - 11 * u);
        g.moveTo(vx + 11 * u, vy + 3 * u); g.lineTo(vx + 3 * u, vy + 3 * u); g.lineTo(vx + 3 * u, vy + 11 * u);
        g.stroke();
        g.restore();
      }
    }

    // 5. Front Hair / Helm / Hat drawn cleanly over crown!
    drawHeroHeadgearAndHair(g, prof, spec, cx, cy, turn, isBackHead);
  }

  g.restore(); // end headTilt
  g.restore(); // end leanRad

  // Optional 3D directional sky-vs-cliff volume lighting & rim shading (`opts.rimLightDir`)!
  // Clipped cleanly to character pixels via `source-atop` so 2D climber fuses into 3D sunlit cliff world!
  if (opts.rimLightDir) {
    g.save();
    g.globalCompositeOperation = "source-atop";
    const xLit = opts.rimLightDir < 0 ? 150 : 450;
    const xSh = opts.rimLightDir < 0 ? 450 : 150;
    const grad = g.createLinearGradient(xLit, 0, xSh, 0);
    grad.addColorStop(0.0, "rgba(255, 244, 212, 0.28)");
    grad.addColorStop(0.28, "rgba(255, 240, 200, 0.06)");
    grad.addColorStop(0.62, "rgba(20, 32, 52, 0.04)");
    grad.addColorStop(1.0, "rgba(16, 26, 46, 0.36)");
    g.fillStyle = grad;
    g.fillRect(0, 0, 600, 1000);
    g.restore();
  }
}

/** Subtle rim highlight helper export (unused warning guard) */
export const KURZ_LIGHT_TINT = lightTint;
