// Clean Multi-Set RicksClips3000 Cast & 2D Card Engine (Gemini Argon Starter)
// Characters are yaw-only 2D bean-head billboards shaded by cardShade() on layer NOINK.
// Standing/sitting characters receive a ground contact shadow blob so they never float.
import * as THREE from "three";
import {
  Pen,
  bodyFront,
  bodySide,
  soldier,
  townsfolk,
  OFFICER,
  KID,
  PARENT,
  fxNote,
  fxBurst,
  fxSplash,
  fxStars,
  fxCreak,
  fxRing,
  fxShadow,
  fxContact,
  Outfit,
  Expr,
  FrontOpts,
  SideOpts,
} from "./toon";
import { FPS, SHOTS, V3, ZONE_A, ZONE_B, ZONE_C, inZone, clamp01 } from "./story";
import { NOINK } from "./ink";
import { cardShade, blobMaterial, CARD_K } from "./cardshade";

// ---------------- canvas pool ----------------
type Entry = { cv: HTMLCanvasElement; tex: THREE.CanvasTexture; w: number; h: number };
export type Req = { key: string; w: number; h: number; k: number; draw: (p: Pen) => void; tex?: THREE.CanvasTexture };
const makeEntry = (w: number, h: number): Entry => {
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return { cv, tex, w, h };
};
export class Pool {
  private live = new Map<string, Entry>();
  private free: Entry[] = [];
  private reqs: Req[] = [];
  req(key: string, w: number, h: number, k: number, draw: (p: Pen) => void) {
    const r: Req = { key: `${w}x${h}|${key}`, w, h, k, draw };
    this.reqs.push(r);
    return r;
  }
  flush() {
    const want = new Map<string, Req[]>();
    for (const r of this.reqs) {
      const l = want.get(r.key);
      if (l) l.push(r);
      else want.set(r.key, [r]);
    }
    for (const [key, e] of this.live) {
      if (!want.has(key)) {
        this.live.delete(key);
        this.free.push(e);
      }
    }
    for (const [key, rs] of want) {
      let e = this.live.get(key);
      if (!e) {
        const r = rs[0],
          i = this.free.findIndex((x) => x.w === r.w && x.h === r.h);
        e = i >= 0 ? this.free.splice(i, 1)[0] : makeEntry(r.w, r.h);
        const g = e.cv.getContext("2d")!;
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.clearRect(0, 0, e.w, e.h);
        g.setTransform(r.k, 0, 0, r.k, 0, 0);
        r.draw(new Pen(g));
        e.tex.needsUpdate = true;
        this.live.set(key, e);
      }
      for (const r of rs) r.tex = e.tex;
    }
    this.reqs = [];
  }
}

// ---------------- sprite meshes ----------------
const blank = (() => {
  const c = document.createElement("canvas");
  c.width = c.height = 2;
  return new THREE.CanvasTexture(c);
})();
export const SU = 0.00216; // metres per design unit: 1000 units = 2.16 m
export const SU_SWING = 2.3 / 1830;
const BODY = (() => {
  const g = new THREE.PlaneGeometry(600 * SU, 1000 * SU);
  g.translate(0, (975 - 500) * SU, 0);
  return g;
})();
const CARD = new THREE.PlaneGeometry(1, 1);
const ROOTS = new Set<THREE.Object3D>();

export class Actor {
  mesh: THREE.Mesh;
  mat: THREE.MeshLambertMaterial;
  dmat: THREE.MeshDepthMaterial;
  r: Req | null = null;
  constructor(parent: THREE.Object3D, geo: THREE.BufferGeometry = BODY) {
    this.mat = cardShade(new THREE.MeshLambertMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide }));
    this.mat.alphaToCoverage = false;
    this.dmat = new THREE.MeshDepthMaterial({
      depthPacking: THREE.RGBADepthPacking,
      map: blank,
      alphaTest: 0.5,
      side: THREE.DoubleSide,
    });
    this.mesh = new THREE.Mesh(geo, this.mat);
    this.mesh.customDepthMaterial = this.dmat;
    this.mesh.onBeforeRender = (r) => {
      const rt = r.getRenderTarget();
      CARD_K.uPx.value = (rt ? rt.height : r.domElement.height) / 1920;
    };
    this.mesh.castShadow = false;
    this.mesh.receiveShadow = true;
    this.mesh.visible = false;
    this.mesh.rotation.order = "YXZ";
    this.mesh.renderOrder = 1;
    this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
    ROOTS.add(parent);
  }
  bind() {
    const t = this.r?.tex;
    if (t) {
      this.mat.map = t;
      this.dmat.map = t;
    }
  }
}

export class Fx {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  soft: THREE.MeshBasicMaterial;
  blob: THREE.MeshBasicMaterial;
  r: Req | null = null;
  constructor(parent: THREE.Object3D) {
    this.mat = new THREE.MeshBasicMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mat.alphaToCoverage = false;
    this.soft = new THREE.MeshBasicMaterial({
      map: blank,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.blob = blobMaterial(blank);
    this.mesh = new THREE.Mesh(CARD, this.mat);
    this.mesh.visible = false;
    this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
  }
  use(soft: boolean) {
    this.mesh.material = soft ? this.soft : this.mat;
  }
  bind() {
    const t = this.r?.tex;
    if (!t) return;
    if (this.r!.key.includes("|blob|")) {
      if (t.generateMipmaps) {
        t.generateMipmaps = false;
        t.minFilter = THREE.LinearFilter;
        t.needsUpdate = true;
      }
      this.blob.map = t;
      this.mesh.material = this.blob;
      this.mesh.renderOrder = 0.5;
    } else {
      this.mat.map = t;
      this.soft.map = t;
      this.mesh.renderOrder = 0;
    }
  }
}

// ---------------- placements & helpers ----------------
export type Place = {
  key: string;
  draw: (p: Pen) => void;
  x: number;
  y: number;
  z: number;
  scale?: number;
  mirror?: boolean;
  yaw?: number;
  geo?: "body" | "swing";
  roll?: number;
  size?: [number, number, number];
};
export type FxPlace = {
  key: string;
  cw: number;
  ch: number;
  draw: (p: Pen) => void;
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  flat?: boolean;
  rot?: number;
  soft?: boolean;
};
export type CamInfo = { pos: THREE.Vector3; right: THREE.Vector3; sun?: THREE.Vector3 };
export type Stage = { places: Place[]; fx: FxPlace[] };

const hh = (i: number, s = 0) => {
  const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453;
  return v - Math.floor(v);
};
export const q = (v: number, n = 120) => Math.round(v * n) / n;
const seedOf = (i: number) => ((i * 5 + 3) % 7) + 1;
const tier = (d: number): [number, number, number] =>
  d < 3.2 ? [1800, 3000, 3.0] : d < 6.5 ? [1080, 1800, 1.8] : d < 16 ? [480, 800, 0.8] : [240, 400, 0.4];

// ---------------- light & blinks ----------------
const SUN = new THREE.Vector3(0.5, 0.75, -0.4).normalize();
const tmp = new THREE.Vector3();
let LNAME: "day" | "golden" = "day";
const sunOf = (root: THREE.Object3D) => {
  let s: THREE.DirectionalLight | null = null;
  root.traverse((o) => {
    if (!s && o instanceof THREE.DirectionalLight && o.castShadow) s = o;
  });
  return s as THREE.DirectionalLight | null;
};
const findSun = (cam: CamInfo, out: THREE.Vector3) => {
  if (cam.sun) return out.copy(cam.sun).normalize();
  let best: THREE.DirectionalLight | null = null,
    err = Infinity;
  for (const r of ROOTS) {
    if (!r.parent) continue;
    const s = sunOf(r);
    if (!s) continue;
    const d = tmp.copy(s.target.position).sub(cam.pos),
      e = Math.abs(d.dot(cam.right)) / (d.length() || 1);
    if (e < err) {
      err = e;
      best = s;
    }
  }
  return best ? out.copy(best.position).sub(best.target.position).normalize() : out;
};
const light2D = (cam: CamInfo, mirror: boolean) => {
  const sx = SUN.dot(cam.right) * (mirror ? -1 : 1),
    sy = -SUN.y;
  return Math.round(Math.atan2(sy, sx) / (Math.PI / 4)) * (Math.PI / 4);
};
export const viewOf = (cam: CamInfo, x: number, z: number, dx: number, dz: number) => {
  const tx = cam.pos.x - x,
    tz = cam.pos.z - z,
    tl = Math.hypot(tx, tz) || 1;
  const c = (tx * dx + tz * dz) / tl;
  return {
    side: c < 0.57,
    mirror: dx * cam.right.x + dz * cam.right.z < 0,
    fs: Math.round(Math.sqrt(Math.max(0, 1 - c * c)) * 20) / 20,
  };
};

const LEAD = 2 / FPS;
const LID = [0.5, 1, 1, 0.5];
export const lidAt = (t: number, i: number, swaps: number[] = []) => {
  const f = Math.round(t * FPS);
  for (const ts of swaps) {
    const k = f - Math.round((ts - LEAD) * FPS) + 1;
    if (k >= 0 && k < 4) return LID[k];
  }
  let s = Math.round(-60 * hh(i, 9));
  for (let n = 0; s <= f && n < 400; n++) {
    const k = f - s;
    if (k >= 0 && k < 4) return LID[k];
    s += Math.round(15 + 54 * hh(i * 31 + n, 13));
  }
  return 0;
};
const fkey = (o: object) => JSON.stringify(o, (_k, v) => (typeof v === "number" ? q(v) : v));

export type Who = { i: number; o: Outfit; okey: string };
export const person = (
  cam: CamInfo,
  who: Who,
  x: number,
  y: number,
  z: number,
  view: { side: boolean; mirror: boolean },
  fo: FrontOpts,
  so: SideOpts,
  scale = 1,
): Place & { tierKey: string } => {
  const d = cam.pos.distanceTo(tmp.set(x, y + 1.2, z)) / scale;
  const [w, h, k] = tier(d);
  const mirror = view.side && view.mirror,
    light = light2D(cam, mirror),
    seed = seedOf(who.i);
  const f2: FrontOpts = { ...fo, light, seed },
    s2: SideOpts = { ...so, light, seed };
  const key = view.side ? `S|${who.okey}|${fkey(s2)}` : `F|${who.okey}|${fkey(f2)}`;
  return {
    key,
    x,
    y,
    z,
    scale,
    mirror,
    tierKey: `${w}`,
    draw: (p) => (view.side ? bodySide(p, who.o, s2) : bodyFront(p, who.o, f2)),
    size: [w, h, k],
  };
};

const CONTACT: Record<"day" | "golden", [number, number, number]> = {
  day: [0.2, 0.21, 0.33],
  golden: [0.24, 0.2, 0.33],
};
const TAIL: [number, number, number] = [0.42, 0.44, 0.62];
const toSrgb = (v: number) => {
  const c = clamp01(v);
  return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055;
};
const hexOf = (c: [number, number, number], k: number) =>
  "#" + c.map((v) => Math.round(255 * toSrgb(1 - (1 - v) * k)).toString(16).padStart(2, "0")).join("");

export const blob = (out: Stage, x: number, y: number, z: number, sc = 1, k = 1) => {
  const hl = Math.hypot(SUN.x, SUN.z) || 1,
    ox = -SUN.x / hl,
    oz = -SUN.z / hl,
    rot = Math.atan2(-ox, -oz);
  if (LNAME === "day") {
    const el = Math.asin(Math.min(0.99, Math.max(0.1, SUN.y)));
    const len = Math.min(2.4, Math.max(0.5, 1.6 / Math.tan(el))) * sc,
      h = len + 0.55 * sc,
      c = 0.3 * h;
    const tc = hexOf(TAIL, k);
    out.fx.push({
      key: `blob|shadow|${tc}`,
      cw: 128,
      ch: 256,
      draw: (p) => fxShadow(p, tc),
      x: x + ox * c,
      y: y + 0.018,
      z: z + oz * c,
      w: 0.72 * sc,
      h,
      flat: true,
      rot,
    });
  }
  const cc = hexOf(CONTACT[LNAME], k);
  out.fx.push({
    key: `blob|contact|${cc}`,
    cw: 128,
    ch: 128,
    draw: (p) => fxContact(p, cc),
    x: x + ox * 0.03 * sc,
    y: y + 0.022,
    z: z + oz * 0.03 * sc,
    w: 0.52 * sc,
    h: 0.4 * sc,
    flat: true,
    rot,
  });
};

// ---------------- Ready-to-Use Cast Presets ----------------
export const CAST: Record<string, Who> = {
  hero: { i: 1, o: townsfolk(0), okey: "hero" },
  rival: { i: 2, o: OFFICER, okey: "rival" },
  scholar: { i: 3, o: townsfolk(1), okey: "scholar" },
  merchant: { i: 4, o: townsfolk(2), okey: "merchant" },
  guard: { i: 5, o: soldier(0), okey: "guard" },
  parent: { i: 6, o: PARENT, okey: "parent" },
  kid: { i: 7, o: KID, okey: "kid" },
};

/** Declarative helper to place a standing, marching, pointing, or sitting character at [x, y, z] */
export const stageActor = (
  cam: CamInfo,
  t: number,
  out: Stage,
  who: Who,
  pos: V3,
  opts: {
    expr?: Expr;
    look?: number;
    facing?: [number, number]; // [dx, dz] facing vector; omit to face camera (front view)
    mode?: "stand" | "march" | "fall" | "sit" | "point" | "push";
    phase?: number;
    prop?: "musket" | "flag" | "drum" | "mallet" | "cam";
    scale?: number;
    swaps?: number[];
    noBlob?: boolean;
  } = {},
) => {
  const [x, y, z] = pos;
  const sc = opts.scale ?? 1;
  const blink = lidAt(t, who.i, opts.swaps);
  const expr = opts.expr ?? "neutral";
  const look = opts.look ?? 0;
  const mode = opts.mode ?? "stand";
  const ph = q(opts.phase ?? (mode === "march" ? (t * 1.4) % 1 : 0), 24);
  const view = opts.facing
    ? viewOf(cam, x, z, opts.facing[0], opts.facing[1])
    : { side: false, mirror: false, fs: 0 };

  const fo: FrontOpts = {
    mode: mode === "point" || mode === "push" ? "stand" : mode,
    phase: ph,
    expr,
    look,
    blink,
    prop: opts.prop,
    pose: q((t * 1.8 + who.i * 0.3) % 1, 20),
    walk: view.fs,
  };
  const so: SideOpts = {
    mode: mode === "sit" || mode === "fall" ? "stand" : mode,
    phase: ph,
    expr,
    blink,
    prop: opts.prop === "flag" || opts.prop === "musket" || opts.prop === "mallet" ? opts.prop : undefined,
    pose: q((t * 1.8 + who.i * 0.3) % 1, 20),
  };

  out.places.push(person(cam, who, x, y, z, view, fo, so, sc));
  if (!opts.noBlob) blob(out, x, y, z, sc);
};

// ---------------- 2D Effect Card Helpers ----------------
export const burstFxAt = (t: number, t0: number, pos: V3, out: Stage, dur = 0.45, size = 1.4) => {
  if (t >= t0 && t < t0 + dur) {
    const u = q((t - t0) / dur, 30);
    out.fx.push({
      key: `burst|${u}`,
      cw: 500,
      ch: 500,
      draw: (p) => fxBurst(p, u),
      x: pos[0],
      y: pos[1],
      z: pos[2],
      w: size,
      h: size,
    });
  }
};

export const starsFxAt = (t: number, pos: V3, out: Stage, id = 0, size = 0.9) => {
  const u = q((t * 1.1 + id * 0.25) % 1, 30);
  out.fx.push({
    key: `stars|${u}`,
    cw: 420,
    ch: 240,
    draw: (p) => fxStars(p, u),
    x: pos[0],
    y: pos[1],
    z: pos[2],
    w: size,
    h: size * 0.57,
  });
};

export const noteFxAt = (t: number, pos: V3, out: Stage, id = 0, size = 0.55) => {
  const u = (t * 0.8 + id * 0.33) % 1;
  out.fx.push({
    key: `note|${id & 1}`,
    cw: 220,
    ch: 220,
    draw: (p) => fxNote(p, id & 1),
    x: pos[0] + Math.sin(u * 6) * 0.15,
    y: pos[1] + u * 0.8,
    z: pos[2],
    w: size,
    h: size,
  });
};

export const ringFxAt = (t: number, t0: number, pos: V3, out: Stage, dur = 0.5, size = 1.6) => {
  if (t >= t0 && t < t0 + dur) {
    const u = q((t - t0) / dur, 30);
    out.fx.push({
      key: `ring|${u}`,
      cw: 400,
      ch: 200,
      draw: (p) => fxRing(p, u),
      x: pos[0],
      y: pos[1] + 0.03,
      z: pos[2],
      w: size * (0.5 + u),
      h: size * (0.5 + u),
      flat: true,
    });
  }
};

// ---------------- Main Shot Staging ----------------
/** Populate characters and 2D effects for shot `id` at time `t` (seconds) */
export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1] ?? SHOTS[0];
  LNAME = s.light;
  findSun(cam, SUN);

  if (s.zone === "A") {
    // Zone A ([0,0,0]): Town Street
    const walkZ = id === 1 ? 1.5 - t * 0.35 : 0;
    stageActor(cam, t, out, CAST.hero, inZone(ZONE_A, -0.5, 0, walkZ), {
      mode: id === 1 ? "march" : "stand",
      expr: id === 1 ? (t < 2.2 ? "grin" : "shock") : "nervous",
      swaps: [2.2],
    });
    stageActor(cam, t, out, CAST.rival, inZone(ZONE_A, 0.9, 0, -0.4), {
      mode: "stand",
      expr: id === 1 ? "stern" : "laugh",
      look: -1,
    });
    stageActor(cam, t, out, CAST.merchant, inZone(ZONE_A, -3.2, 0, -3.5), {
      mode: "stand",
      expr: "smile",
      scale: 0.96,
    });
    burstFxAt(t, 2.2, inZone(ZONE_A, -0.5, 1.9, walkZ - 0.1), out);
  } else if (s.zone === "B") {
    // Zone B ([200,0,0]): Interior Room (table at [0, 0, -0.8])
    stageActor(cam, t, out, CAST.hero, inZone(ZONE_B, -0.85, 0, -0.6), {
      mode: "stand",
      expr: id === 3 ? "nervous" : t < 18.5 ? "shock" : "dazed",
      look: 1,
      swaps: [18.5],
    });
    stageActor(cam, t, out, CAST.scholar, inZone(ZONE_B, 0.85, 0, -0.6), {
      mode: "point",
      facing: [-1, 0.2],
      expr: id === 3 ? "stern" : "grin",
      look: -1,
    });
    if (id === 4 && t >= 18.5) {
      starsFxAt(t, inZone(ZONE_B, -0.85, 2.25, -0.5), out, 1);
    }
  } else {
    // Zone C ([-200,0,0]): Monument Plaza (pedestal button at [0, 0, 0])
    stageActor(cam, t, out, CAST.hero, inZone(ZONE_C, -1.25, 0, 0.35), {
      mode: "stand",
      expr: t < 24.0 ? "grin" : "relief_open",
      look: 1,
      swaps: [24.0],
    });
    stageActor(cam, t, out, CAST.rival, inZone(ZONE_C, 1.35, 0, 0.25), {
      mode: "stand",
      expr: t < 24.0 ? "nervous" : "shock",
      look: -1,
      swaps: [24.0],
    });
    burstFxAt(t, 24.0, inZone(ZONE_C, 0, 1.45, 0.15), out, 0.5, 1.5);
  }

  return out;
};

export { FPS };

