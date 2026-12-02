// Declarative 3D Environment & Procedural Modelling Kit for Gemini Argon (RicksClips3000 style).
// Solves LLM 3D modelling errors by providing:
//   1. CompositeBuilder: local-coordinate Y-up primitive composer (bottom-anchored boxes, cylinders, cones, roofs)
//   2. 30+ ready-made procedural 3D props (furniture, street props, ship gear, story gadgets, cartoon nature)
//   3. 5 complete 1-call 3D Environment Set generators (Street, Interior Room, Circular Plaza, Ship Deck, Landscape/Track)
// Every mesh uses the two-tone Lambert/Phong shader (shade.ts) and HD Canvas2D painted textures (paint.ts) with zero external GLBs required.
import * as THREE from "three";
import { Batch, boxGeo, quad, tri, V, lam, house } from "./build";
import { ctex, rep, rng, planksHD, beamHD, stoneHD, cobbleHD, grassHD, roofHD, facadeHD, brick } from "./paint";
import { twoTone } from "./shade";
import { NOINK } from "./ink";

export type V3 = [number, number, number];

// ---------------- extra procedural textures & materials for sets/props ----------------
export const dirtHD = () => ctex("dirtHD", 1024, 1024, (g, r) => {
  g.fillStyle = "#c89658"; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 28; i++) {
    const x = r() * 1024, y = r() * 1024, rad = 90 + r() * 180;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, r() > 0.5 ? "rgba(230,185,120,0.22)" : "rgba(145,95,48,0.18)");
    gr.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  for (let i = 0; i < 180; i++) {
    const x = r() * 1024, y = r() * 1024, rx = 3 + r() * 7, ry = rx * (0.6 + r() * 0.4);
    g.fillStyle = r() > 0.4 ? "rgba(238,212,172,0.55)" : "rgba(120,82,45,0.45)";
    g.beginPath(); g.ellipse(x, y, rx, ry, r() * 3.14, 0, Math.PI * 2); g.fill();
  }
});

export const clapboardHD = (key: string, baseCol: string) => ctex("clap_" + key, 512, 512, (g) => {
  const c = new THREE.Color(baseCol);
  const dark = "#" + c.clone().offsetHSL(0, 0, -0.14).getHexString();
  const light = "#" + c.clone().offsetHSL(0, 0, 0.06).getHexString();
  g.fillStyle = baseCol; g.fillRect(0, 0, 512, 512);
  const N = 16, H = 512 / N;
  for (let i = 0; i < N; i++) {
    const y = i * H;
    g.fillStyle = light; g.fillRect(0, y, 512, 3);
    g.fillStyle = dark; g.fillRect(0, y + H - 4, 512, 4);
  }
});

export const wallpaperHD = (key: string, baseCol: string, stripeCol: string) => ctex("wallp_" + key, 512, 512, (g) => {
  g.fillStyle = baseCol; g.fillRect(0, 0, 512, 512);
  g.fillStyle = stripeCol;
  for (let x = 16; x < 512; x += 64) g.fillRect(x, 0, 14, 512);
  g.fillStyle = "rgba(30,15,20,0.12)";
  g.fillRect(0, 480, 512, 32);
});

export const signBannerTex = (text: string, bg = "#f4e7c8", fg = "#2a1e17", border = "#b8863b") =>
  ctex(`sign_${text}_${bg}`, 512, 160, (g) => {
    g.fillStyle = bg; g.fillRect(0, 0, 512, 160);
    g.strokeStyle = border; g.lineWidth = 14; g.strokeRect(10, 10, 492, 140);
    g.strokeStyle = fg; g.lineWidth = 3; g.strokeRect(22, 22, 468, 116);
    g.fillStyle = fg; g.font = "bold 64px Georgia, serif"; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText(text.toUpperCase(), 256, 84, 440);
  });

export const ENV_MATS = {
  woodLight: () => lam("env_woodLight", () => ({ map: rep(planksHD(), 1, 1) })),
  woodMed: () => lam("env_woodMed", () => ({ map: rep(beamHD(), 1, 1) })),
  woodDark: () => lam("env_woodDark", () => ({ color: "#684228" })),
  woodRed: () => lam("env_woodRed", () => ({ color: "#9e3b2b" })),
  woodGold: () => lam("env_woodGold", () => ({ color: "#d49b4b" })),
  stoneLight: () => lam("env_stoneLight", () => ({ map: stoneHD("env_stL", ["#e6dccd", "#ddd3c3", "#ece4d6", "#d6cbba"], "#aea293") })),
  stoneWarm: () => lam("env_stoneWarm", () => ({ map: stoneHD("env_stW") })),
  stoneDark: () => lam("env_stoneDark", () => ({ color: "#7a7478" })),
  cobble: () => lam("env_cobble", () => ({ map: cobbleHD() })),
  dirt: () => lam("env_dirt", () => ({ map: rep(dirtHD(), 60, 60) })),
  dirtTrack: () => lam("env_dirtTrack", () => ({ map: rep(dirtHD(), 8, 24) })),
  grass: () => lam("env_grass", () => ({ map: grassHD() })),
  sand: () => lam("env_sand", () => ({ color: "#e2c992" })),
  brick: () => lam("env_brick", () => ({ map: rep(brick(), 2, 2) })),
  iron: () => twoTone(new THREE.MeshPhongMaterial({ color: "#3d414c", specular: "#8a8a8a", shininess: 60 }), 0.15),
  steel: () => twoTone(new THREE.MeshPhongMaterial({ color: "#7d8088", specular: "#b0b0b0", shininess: 45 }), 0.15),
  brass: () => twoTone(new THREE.MeshPhongMaterial({ color: "#d9a84e", specular: "#ffe6a3", shininess: 65 }), 0.15),
  copper: () => twoTone(new THREE.MeshPhongMaterial({ color: "#c86d3b", specular: "#ffb88a", shininess: 55 }), 0.15),
  gold: () => twoTone(new THREE.MeshPhongMaterial({ color: "#e5b546", specular: "#fff0b8", shininess: 70 }), 0.15),
  redButton: () => twoTone(new THREE.MeshPhongMaterial({ color: "#e63939", specular: "#ffaaaa", shininess: 80 }), 0.2),
  clothWhite: () => lam("env_clothWhite", () => ({ color: "#f5efe2", side: THREE.DoubleSide })),
  clothRed: () => lam("env_clothRed", () => ({ color: "#c83e37", side: THREE.DoubleSide })),
  clothBlue: () => lam("env_clothBlue", () => ({ color: "#3b6fb5", side: THREE.DoubleSide })),
  clothGreen: () => lam("env_clothGreen", () => ({ color: "#3b8a5a", side: THREE.DoubleSide })),
  cushionPurple: () => lam("env_cushionPurple", () => ({ color: "#784b84" })),
  leavesA: () => lam("env_leavesA", () => ({ color: "#5aa83c" })),
  leavesB: () => lam("env_leavesB", () => ({ color: "#4c9a37" })),
  leavesC: () => lam("env_leavesC", () => ({ color: "#69b545" })),
  leavesPine: () => lam("env_leavesPine", () => ({ color: "#3f8f3c" })),
  rockWarm: () => lam("env_rockWarm", () => ({ color: "#b8a490" })),
  rockCool: () => lam("env_rockCool", () => ({ color: "#8e8c94" })),
  glowWarm: () => new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.7, 0.9), fog: false }),
  glass: () => new THREE.MeshBasicMaterial({ color: "#d8f0ff", transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide }),
};

// ---------------- 1. CompositeBuilder: Foolproof Local-Coordinate 3D Modeler ----------------
const UNIT_BOX = new THREE.BoxGeometry(1, 1, 1);
const UNIT_SPH = new THREE.SphereGeometry(1, 18, 12);

/**
 * Local-space Y-up 3D builder anchored at world (ox, oy, oz) rotated by `yaw` (radians around Y) and scaled by `scale`.
 * Every primitive method (`box`, `cyl`, `cone`, `gableRoof`) places the BASE of the shape at local `ly`,
 * so Gemini Argon never has to compute `y + h/2` offsets or world rotation matrices manually.
 */
export class CompositeBuilder {
  private rootM: THREE.Matrix4;
  constructor(
    public batch: Batch,
    ox = 0,
    oy = 0,
    oz = 0,
    yaw = 0,
    public scale = 1,
  ) {
    this.rootM = new THREE.Matrix4().compose(
      V(ox, oy, oz),
      new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), yaw),
      V(scale, scale, scale),
    );
  }

  private mat4(lx: number, ly: number, lz: number, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0): THREE.Matrix4 {
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, "YXZ"));
    const local = new THREE.Matrix4().compose(V(lx, ly, lz), q, V(sx, sy, sz));
    return this.rootM.clone().multiply(local);
  }

  /** Box with its bottom-center at local (lx, ly, lz), size (w, h, d). If tile > 0, generates UV-tiled boxGeo. */
  box(mat: THREE.Material, lx: number, ly: number, lz: number, w: number, h: number, d: number, tile = 0, rx = 0, ry = 0, rz = 0) {
    if (tile > 0) {
      const g = boxGeo(V(-w / 2, 0, -d / 2), V(w / 2, h, d / 2), tile, true);
      this.batch.add(g, mat, this.mat4(lx, ly, lz, 1, 1, 1, rx, ry, rz));
    } else {
      this.batch.add(UNIT_BOX, mat, this.mat4(lx, ly + h / 2, lz, w, h, d, rx, ry, rz));
    }
    return this;
  }

  /** Cylinder with its bottom-center at local (lx, ly, lz), radius rTop/rBot, height h. */
  cyl(mat: THREE.Material, lx: number, ly: number, lz: number, rTop: number, rBot: number, h: number, segs = 14, rx = 0, ry = 0, rz = 0) {
    const g = new THREE.CylinderGeometry(rTop, rBot, h, segs).translate(0, h / 2, 0);
    this.batch.add(g, mat, this.mat4(lx, ly, lz, 1, 1, 1, rx, ry, rz));
    return this;
  }

  /** Sphere/ellipsoid with its CENTER at local (lx, ly, lz) and radii (rx, ry, rz). */
  sphere(mat: THREE.Material, lx: number, ly: number, lz: number, rx: number, ry = rx, rz = rx) {
    this.batch.add(UNIT_SPH, mat, this.mat4(lx, ly, lz, rx, ry, rz));
    return this;
  }

  /** Cone / pyramid cap with its BASE at local (lx, ly, lz), radius r, height h. */
  cone(mat: THREE.Material, lx: number, ly: number, lz: number, r: number, h: number, segs = 12, ry = 0) {
    const g = new THREE.ConeGeometry(r, h, segs).translate(0, h / 2, 0);
    this.batch.add(g, mat, this.mat4(lx, ly, lz, 1, 1, 1, 0, ry, 0));
    return this;
  }

  /** Torus ring centered at local (lx, ly, lz). */
  torus(mat: THREE.Material, lx: number, ly: number, lz: number, r: number, tube: number, rx = 0, ry = 0, rz = 0) {
    const g = new THREE.TorusGeometry(r, tube, 10, 24);
    this.batch.add(g, mat, this.mat4(lx, ly, lz, 1, 1, 1, rx, ry, rz));
    return this;
  }

  /** Strut / beam connecting local point A to local point B with thickness `th`. */
  strut(mat: THREE.Material, a: V3, b: V3, th: number) {
    const va = V(...a), vb = V(...b), len = va.distanceTo(vb);
    if (len < 1e-4) return this;
    const mid = va.clone().add(vb).multiplyScalar(0.5);
    const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), vb.clone().sub(va).normalize());
    const local = new THREE.Matrix4().compose(mid, q, V(th, len, th));
    this.batch.add(UNIT_BOX, mat, this.rootM.clone().multiply(local));
    return this;
  }

  /** Gabled roof + gable end triangles sitting at local (lx, ly, lz) with width `w`, depth `d`, ridge height `rh`. */
  gableRoof(roofMat: THREE.Material, wallMat: THREE.Material, lx: number, ly: number, lz: number, w: number, d: number, rh: number, ov = 0.3) {
    const hw = w / 2, hd = d / 2, m = this.mat4(lx, ly, lz);
    const ru = (w + 2 * ov) / 4, rv = Math.hypot(hd + ov, rh) / 4;
    this.batch.add(quad(V(-hw - ov, -0.15, hd + ov), V(hw + ov, -0.15, hd + ov), V(hw + ov, rh, 0), V(-hw - ov, rh, 0), ru, rv), roofMat, m);
    this.batch.add(quad(V(hw + ov, -0.15, -hd - ov), V(-hw - ov, -0.15, -hd - ov), V(-hw - ov, rh, 0), V(hw + ov, rh, 0), ru, rv), roofMat, m);
    this.batch.add(tri(V(-hw, 0, -hd), V(-hw, 0, hd), V(-hw, rh, 0)), wallMat, m);
    this.batch.add(tri(V(hw, 0, hd), V(hw, 0, -hd), V(hw, rh, 0)), wallMat, m);
    return this;
  }
}

// ---------------- 2. Ready-Made Procedural 3D Props Library ----------------
export type PropKind =
  | "table_round" | "table_rect" | "chair" | "stool" | "counter" | "desk" | "bookshelf" | "bed"
  | "barrel" | "crate" | "chest" | "cannon" | "cauldron" | "pedestal_button" | "telescope"
  | "street_lamp" | "telegraph_pole" | "fence" | "bench" | "well" | "market_stall" | "archway" | "signboard"
  | "helm_wheel" | "ladder" | "anvil" | "trophy"
  | "tree_round" | "tree_pine" | "tree_tall" | "bush" | "hedge" | "rock";

export type PropOpts = {
  text?: string;
  color?: string;
  dome?: boolean;
  root?: THREE.Object3D; // required only when dome=true or lamp glow (adds transparent/NOINK child meshes)
};

export const addProp = (
  batch: Batch,
  kind: PropKind,
  x: number,
  y: number,
  z: number,
  yaw = 0,
  scale = 1,
  opts: PropOpts = {},
) => {
  const c = new CompositeBuilder(batch, x, y, z, yaw, scale);
  const M = ENV_MATS;
  switch (kind) {
    case "table_round": {
      c.cyl(M.woodDark(), 0, 0, 0, 0.42, 0.48, 0.08, 16)
       .cyl(M.woodDark(), 0, 0.08, 0, 0.1, 0.13, 0.72, 12)
       .cyl(M.woodMed(), 0, 0.8, 0, 0.95, 0.95, 0.09, 24)
       .torus(M.woodDark(), 0, 0.84, 0, 0.94, 0.035, Math.PI / 2);
      break;
    }
    case "table_rect": {
      c.box(M.woodMed(), 0, 0.78, 0, 1.8, 0.09, 1.05, 2)
       .box(M.woodDark(), 0, 0.70, 0, 1.6, 0.08, 0.88);
      for (const sx of [-0.75, 0.75]) for (const sz of [-0.42, 0.42]) {
        c.box(M.woodDark(), sx, 0, sz, 0.1, 0.78, 0.1);
      }
      break;
    }
    case "chair": {
      c.box(M.woodMed(), 0, 0.46, 0, 0.52, 0.06, 0.52);
      for (const sx of [-0.21, 0.21]) for (const sz of [-0.21, 0.21]) {
        c.box(M.woodDark(), sx, 0, sz, 0.06, 0.46, 0.06);
      }
      c.box(M.woodDark(), -0.21, 0.52, -0.21, 0.06, 0.52, 0.06)
       .box(M.woodDark(), 0.21, 0.52, -0.21, 0.06, 0.52, 0.06)
       .box(M.woodMed(), 0, 0.88, -0.21, 0.48, 0.12, 0.05)
       .box(M.woodMed(), 0, 0.68, -0.21, 0.46, 0.08, 0.04);
      break;
    }
    case "stool": {
      c.cyl(M.woodMed(), 0, 0.52, 0, 0.26, 0.26, 0.07, 16);
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2 + 0.4;
        c.strut(M.woodDark(), [Math.cos(a) * 0.22, 0, Math.sin(a) * 0.22], [Math.cos(a) * 0.14, 0.52, Math.sin(a) * 0.14], 0.05);
      }
      break;
    }
    case "counter": {
      c.box(M.woodDark(), 0, 0, 0, 3.6, 1.05, 0.85, 2)
       .box(M.woodMed(), 0, 1.05, 0.04, 3.8, 0.1, 0.98, 2)
       .box(M.woodLight(), 0, 0.12, 0.44, 3.3, 0.8, 0.04, 2)
       .cyl(M.brass(), 0, 0.14, 0.56, 0.03, 0.03, 3.5, 10, 0, 0, Math.PI / 2);
      break;
    }
    case "desk": {
      c.box(M.woodMed(), 0, 0.76, 0, 1.7, 0.08, 0.95, 2)
       .box(M.woodDark(), -0.52, 0, 0, 0.52, 0.76, 0.86, 2)
       .box(M.woodDark(), 0.52, 0, 0, 0.52, 0.76, 0.86, 2)
       .box(M.woodDark(), 0, 0.58, 0, 0.56, 0.18, 0.82);
      break;
    }
    case "bookshelf": {
      c.box(M.woodDark(), 0, 0, 0, 1.8, 2.4, 0.48, 2);
      const cols = [M.clothRed(), M.clothBlue(), M.clothGreen(), M.woodGold()];
      for (let sh = 0; sh < 4; sh++) {
        const sy = 0.15 + sh * 0.54;
        c.box(M.woodMed(), 0, sy, 0.04, 1.68, 0.05, 0.44);
        for (let b = 0; b < 7; b++) {
          c.box(cols[(sh + b) % 4], -0.68 + b * 0.22, sy + 0.05, 0.06, 0.16, 0.34 + ((b * 3 + sh) % 3) * 0.04, 0.32);
        }
      }
      break;
    }
    case "bed": {
      c.box(M.woodDark(), 0, 0.18, 0, 1.5, 0.28, 2.2, 2)
       .box(M.woodDark(), 0, 0, -1.06, 1.56, 1.35, 0.12, 2)
       .box(M.woodDark(), 0, 0, 1.06, 1.56, 0.75, 0.12, 2)
       .box(M.clothWhite(), 0, 0.46, 0, 1.42, 0.22, 2.04)
       .box(M.clothRed(), 0, 0.48, 0.25, 1.44, 0.23, 1.5)
       .box(M.clothWhite(), 0, 0.68, -0.76, 1.1, 0.14, 0.42);
      break;
    }
    case "barrel": {
      c.cyl(M.woodMed(), 0, 0, 0, 0.36, 0.34, 0.92, 14)
       .cyl(M.woodMed(), 0, 0.18, 0, 0.41, 0.41, 0.56, 14)
       .cyl(M.iron(), 0, 0.12, 0, 0.40, 0.39, 0.06, 14)
       .cyl(M.iron(), 0, 0.72, 0, 0.40, 0.39, 0.06, 14);
      break;
    }
    case "crate": {
      c.box(M.woodLight(), 0, 0, 0, 0.85, 0.85, 0.85, 1.5)
       .box(M.woodDark(), 0, 0, 0, 0.89, 0.1, 0.89)
       .box(M.woodDark(), 0, 0.75, 0, 0.89, 0.1, 0.89);
      for (const sx of [-0.39, 0.39]) for (const sz of [-0.39, 0.39]) {
        c.box(M.woodDark(), sx, 0.1, sz, 0.1, 0.65, 0.1);
      }
      break;
    }
    case "chest": {
      c.box(M.woodDark(), 0, 0, 0, 1.05, 0.52, 0.68, 1.5)
       .cyl(M.woodMed(), 0, 0.52, 0, 0.34, 0.34, 1.04, 14, 0, 0, Math.PI / 2)
       .box(M.brass(), -0.36, 0, 0, 0.08, 0.56, 0.72)
       .box(M.brass(), 0.36, 0, 0, 0.08, 0.56, 0.72)
       .box(M.gold(), 0, 0.38, 0.35, 0.16, 0.2, 0.06);
      break;
    }
    case "cannon": {
      c.box(M.woodDark(), 0, 0.18, 0, 0.72, 0.42, 1.35, 1.5);
      for (const sx of [-0.4, 0.4]) for (const sz of [-0.42, 0.42]) {
        c.cyl(M.woodRed(), sx, 0.24, sz, 0.24, 0.24, 0.1, 14, 0, 0, Math.PI / 2);
      }
      c.cyl(M.iron(), 0, 0.68, -0.1, 0.18, 0.28, 1.65, 16, Math.PI * 0.44, 0, 0)
       .sphere(M.iron(), 0, 0.58, -0.82, 0.24)
       .torus(M.iron(), 0, 0.76, 0.68, 0.19, 0.04);
      break;
    }
    case "cauldron": {
      c.sphere(M.copper(), 0, 0.52, 0, 0.54, 0.48, 0.54)
       .torus(M.brass(), 0, 0.82, 0, 0.46, 0.055, Math.PI / 2)
       .cyl(M.woodGold(), 0, 0.78, 0, 0.43, 0.43, 0.04, 16);
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI * 2) / 3;
        c.box(M.iron(), Math.cos(a) * 0.35, 0, Math.sin(a) * 0.35, 0.08, 0.22, 0.08);
      }
      break;
    }
    case "pedestal_button": {
      c.cyl(M.stoneLight(), 0, 0, 0, 0.95, 1.08, 0.22, 8)
       .cyl(M.stoneWarm(), 0, 0.22, 0, 0.68, 0.76, 0.78, 8)
       .cyl(M.brass(), 0, 1.0, 0, 0.74, 0.78, 0.14, 20)
       .cyl(M.redButton(), 0, 1.14, 0, 0.26, 0.30, 0.14, 20)
       .sphere(M.redButton(), 0, 1.26, 0, 0.26, 0.1, 0.26);
      if (opts.dome !== false && opts.root) {
        const domeG = new THREE.SphereGeometry(0.62 * scale, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.55);
        const domeM = new THREE.Mesh(domeG, M.glass());
        domeM.position.set(x, y + 1.12 * scale, z);
        domeM.layers.set(NOINK);
        opts.root.add(domeM);
      }
      break;
    }
    case "telescope": {
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI * 2) / 3;
        c.strut(M.woodDark(), [Math.cos(a) * 0.55, 0, Math.sin(a) * 0.55], [0, 1.28, 0], 0.06);
      }
      c.cyl(M.brass(), 0, 1.32, 0, 0.08, 0.14, 1.15, 16, Math.PI * 0.38, 0, 0)
       .torus(M.brass(), 0, 1.28, 0, 0.12, 0.025, 0, Math.PI / 2, 0);
      break;
    }
    case "street_lamp": {
      c.cyl(M.iron(), 0, 0, 0, 0.16, 0.22, 0.45, 10)
       .cyl(M.iron(), 0, 0.45, 0, 0.06, 0.09, 3.1, 10)
       .box(M.iron(), 0, 3.55, 0, 0.42, 0.06, 0.42)
       .cyl(M.glowWarm(), 0, 3.61, 0, 0.18, 0.13, 0.42, 8)
       .cone(M.iron(), 0, 4.03, 0, 0.26, 0.22, 8);
      break;
    }
    case "telegraph_pole": {
      c.cyl(M.woodDark(), 0, 0, 0, 0.13, 0.18, 7.2, 10)
       .box(M.woodMed(), 0, 6.1, 0, 1.8, 0.12, 0.12)
       .box(M.woodMed(), 0, 6.7, 0, 1.8, 0.12, 0.12);
      for (const sx of [-0.75, -0.28, 0.28, 0.75]) {
        c.cyl(M.clothWhite(), sx, 6.22, 0, 0.05, 0.05, 0.14, 8)
         .cyl(M.clothWhite(), sx, 6.82, 0, 0.05, 0.05, 0.14, 8);
      }
      break;
    }
    case "fence": {
      for (const sx of [-1.5, 0, 1.5]) c.box(M.woodMed(), sx, 0, 0, 0.14, 1.15, 0.14);
      c.box(M.woodLight(), 0, 0.35, 0.05, 3.1, 0.11, 0.05)
       .box(M.woodLight(), 0, 0.82, 0.05, 3.1, 0.11, 0.05);
      break;
    }
    case "bench": {
      c.box(M.woodMed(), 0, 0.44, 0, 1.7, 0.07, 0.52)
       .box(M.woodMed(), 0, 0.62, -0.22, 1.7, 0.32, 0.06);
      for (const sx of [-0.68, 0.68]) {
        c.box(M.iron(), sx, 0, 0.16, 0.08, 0.44, 0.08)
         .box(M.iron(), sx, 0, -0.20, 0.08, 0.94, 0.08);
      }
      break;
    }
    case "well": {
      c.cyl(M.stoneWarm(), 0, 0, 0, 0.95, 1.0, 0.85, 16)
       .cyl(M.stoneDark(), 0, 0.02, 0, 0.72, 0.72, 0.84, 16)
       .box(M.woodDark(), -0.82, 0.85, 0, 0.12, 1.45, 0.12)
       .box(M.woodDark(), 0.82, 0.85, 0, 0.12, 1.45, 0.12)
       .cyl(M.woodMed(), 0, 1.65, 0, 0.09, 0.09, 1.64, 10, 0, 0, Math.PI / 2)
       .gableRoof(lam("roofWell", () => ({ map: roofHD("#c9775a", false), side: THREE.DoubleSide })), M.woodMed(), 0, 2.25, 0, 2.0, 1.3, 0.65, 0.15);
      break;
    }
    case "market_stall": {
      c.box(M.woodMed(), 0, 0, 0, 2.4, 0.9, 1.2, 2);
      for (const sx of [-1.1, 1.1]) for (const sz of [-0.52, 0.52]) {
        c.box(M.woodDark(), sx, 0.9, sz, 0.1, 1.35, 0.1);
      }
      c.gableRoof(opts.color === "green" ? M.clothGreen() : M.clothRed(), M.clothWhite(), 0, 2.2, 0, 2.6, 1.5, 0.45, 0.2);
      break;
    }
    case "archway": {
      c.box(M.stoneWarm(), -1.5, 0, 0, 0.85, 3.6, 0.85, 2)
       .box(M.stoneWarm(), 1.5, 0, 0, 0.85, 3.6, 0.85, 2)
       .box(M.stoneLight(), 0, 3.55, 0, 4.1, 0.65, 1.0, 2)
       .box(M.stoneLight(), 0, 4.2, 0, 4.3, 0.22, 1.15, 2);
      break;
    }
    case "signboard": {
      const label = opts.text ?? "NOTICE";
      c.box(M.woodDark(), -0.62, 0, 0, 0.12, 2.2, 0.12)
       .box(M.woodDark(), 0.62, 0, 0, 0.12, 2.2, 0.12)
       .box(M.woodMed(), 0, 1.15, 0, 1.55, 0.95, 0.08)
       .box(lam("sb_" + label, () => ({ map: signBannerTex(label) })), 0, 1.2, 0.05, 1.42, 0.84, 0.02);
      break;
    }
    case "helm_wheel": {
      c.box(M.woodDark(), 0, 0, -0.18, 0.36, 1.15, 0.28)
       .torus(M.woodMed(), 0, 1.05, 0.08, 0.55, 0.045)
       .cyl(M.brass(), 0, 1.05, 0.04, 0.1, 0.1, 0.16, 12, Math.PI / 2, 0, 0);
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        c.strut(M.woodMed(), [0, 1.05, 0.08], [Math.cos(a) * 0.72, 1.05 + Math.sin(a) * 0.72, 0.08], 0.035);
      }
      break;
    }
    case "ladder": {
      c.box(M.woodMed(), -0.26, 0, 0, 0.06, 3.6, 0.06)
       .box(M.woodMed(), 0.26, 0, 0, 0.06, 3.6, 0.06);
      for (let y0 = 0.32; y0 < 3.4; y0 += 0.38) {
        c.box(M.woodLight(), 0, y0, 0, 0.52, 0.045, 0.045);
      }
      break;
    }
    case "anvil": {
      c.box(M.woodDark(), 0, 0, 0, 0.62, 0.55, 0.62)
       .box(M.iron(), 0, 0.55, 0, 0.48, 0.18, 0.32)
       .box(M.iron(), 0.05, 0.73, 0, 0.68, 0.22, 0.28)
       .cone(M.iron(), -0.42, 0.84, 0, 0.12, 0.36, 12);
      break;
    }
    case "trophy": {
      c.box(M.woodDark(), 0, 0, 0, 0.36, 0.18, 0.36)
       .cyl(M.gold(), 0, 0.18, 0, 0.06, 0.12, 0.18, 12)
       .cyl(M.gold(), 0, 0.36, 0, 0.22, 0.12, 0.38, 16)
       .torus(M.gold(), -0.2, 0.55, 0, 0.09, 0.022)
       .torus(M.gold(), 0.2, 0.55, 0, 0.09, 0.022);
      break;
    }
    case "tree_round": {
      const h = 6.5;
      c.cyl(M.woodDark(), 0, -0.1, 0, 0.24, 0.38, h * 0.46, 10)
       .sphere(M.leavesA(), 0, h * 0.64, 0, h * 0.28, h * 0.25, h * 0.28)
       .sphere(M.leavesB(), -h * 0.16, h * 0.56, h * 0.1, h * 0.21, h * 0.19, h * 0.21)
       .sphere(M.leavesC(), h * 0.17, h * 0.58, -h * 0.08, h * 0.2, h * 0.18, h * 0.2)
       .sphere(M.leavesA(), 0.05 * h, h * 0.8, 0.04 * h, h * 0.18, h * 0.16, h * 0.18);
      break;
    }
    case "tree_pine": {
      const h = 7.5;
      c.cyl(M.woodDark(), 0, -0.1, 0, 0.2, 0.34, h * 0.26, 10)
       .sphere(M.leavesPine(), 0, h * 0.34, 0, h * 0.26, h * 0.16, h * 0.26)
       .sphere(M.leavesPine(), 0, h * 0.52, 0, h * 0.2, h * 0.14, h * 0.2)
       .sphere(M.leavesPine(), 0, h * 0.69, 0, h * 0.14, h * 0.12, h * 0.14)
       .sphere(M.leavesPine(), 0, h * 0.84, 0, h * 0.08, h * 0.1, h * 0.08);
      break;
    }
    case "tree_tall": {
      const h = 8.5;
      c.cyl(M.woodDark(), 0, -0.1, 0, 0.18, 0.3, h * 0.34, 10)
       .sphere(M.leavesB(), 0, h * 0.48, 0, h * 0.16, h * 0.22, h * 0.16)
       .sphere(M.leavesA(), 0, h * 0.67, 0, h * 0.14, h * 0.2, h * 0.14)
       .sphere(M.leavesC(), 0, h * 0.83, 0, h * 0.10, h * 0.15, h * 0.10);
      break;
    }
    case "bush": {
      c.sphere(M.leavesA(), 0, 0.48, 0, 0.56, 0.48, 0.56)
       .sphere(M.leavesB(), -0.38, 0.34, 0.18, 0.38, 0.34, 0.38)
       .sphere(M.leavesC(), 0.36, 0.36, -0.15, 0.36, 0.32, 0.36);
      break;
    }
    case "hedge": {
      c.box(M.leavesB(), 0, 0, 0, 3.2, 1.35, 1.05);
      break;
    }
    case "rock": {
      c.sphere(M.rockWarm(), 0, 0.35, 0, 0.75, 0.48, 0.62)
       .sphere(M.rockCool(), 0.48, 0.24, 0.22, 0.45, 0.32, 0.42)
       .sphere(M.rockWarm(), -0.42, 0.2, -0.18, 0.38, 0.28, 0.35);
      break;
    }
  }
};

// ---------------- Western False-Front Storefront Helper ----------------
const WESTERN_PAL = [
  { wall: "#d69c5c", trim: "#f2e2c4", sign: "SALOON", signBg: "#5a2618", signFg: "#f7deb0" },
  { wall: "#a8c6c0", trim: "#f5ebd6", sign: "GENERAL STORE", signBg: "#f4e7c8", signFg: "#2a1e17" },
  { wall: "#c86852", trim: "#f2e2c4", sign: "SHERIFF", signBg: "#2b384e", signFg: "#f5e8c7" },
  { wall: "#d8b878", trim: "#5c3b24", sign: "BANK", signBg: "#243b2c", signFg: "#f2d27a" },
  { wall: "#b88456", trim: "#f0dfc0", sign: "TELEGRAPH", signBg: "#f4e7c8", signFg: "#2a1e17" },
  { wall: "#96788e", trim: "#f5ebd6", sign: "HOTEL", signBg: "#4a202a", signFg: "#f7deb0" },
];

export const westernBuilding = (
  batch: Batch,
  x: number,
  y: number,
  z: number,
  yaw: number,
  w: number,
  d: number,
  h: number,
  styleIdx: number,
  customSign?: string,
) => {
  const st = WESTERN_PAL[styleIdx % WESTERN_PAL.length];
  const signText = customSign ?? st.sign;
  const c = new CompositeBuilder(batch, x, y, z, yaw, 1);
  const clapM = lam("west_clap_" + st.wall, () => ({ map: rep(clapboardHD(st.wall, st.wall), 2, 2) }));
  const frontM = lam(`west_f_${styleIdx}_${w}_${h}`, () => ({ map: facadeHD(`west_f_${styleIdx}_${w}_${h}`, w, h, { wall: st.wall, shutter: "#3f5a6a", door: true }) }));
  const trimM = lam("west_trim_" + st.trim, () => ({ color: st.trim }));
  const porchM = ENV_MATS.woodMed();
  const darkM = ENV_MATS.woodDark();

  // Main body + false-front stepped parapet
  c.box(clapM, 0, 0, 0, w, h, d)
   .box(frontM, 0, 0, d / 2 + 0.02, w - 0.08, h, 0.04)
   .box(clapM, 0, h, d / 2 - 0.18, w + 0.2, 1.85, 0.36)
   .box(trimM, 0, h + 1.85, d / 2 - 0.18, w + 0.45, 0.24, 0.52)
   .box(trimM, 0, h - 0.12, d / 2 - 0.15, w + 0.35, 0.18, 0.46);

  // Signboard on the false front
  const signM = lam("west_sign_" + signText, () => ({ map: signBannerTex(signText, st.signBg, st.signFg, st.trim) }));
  c.box(signM, 0, h + 0.38, d / 2 + 0.03, Math.min(w * 0.78, 5.4), 1.05, 0.06);

  // Wooden boardwalk porch + awning + posts
  const porchD = 2.1;
  c.box(porchM, 0, 0, d / 2 + porchD / 2, w + 0.2, 0.28, porchD, 2)
   .box(darkM, 0, 3.15, d / 2 + porchD / 2, w + 0.3, 0.16, porchD + 0.2, 2);
  const nPosts = Math.max(2, Math.round(w / 2.8) + 1);
  for (let i = 0; i < nPosts; i++) {
    const px = -w / 2 + (w * i) / (nPosts - 1);
    c.box(trimM, px, 0.28, d / 2 + porchD - 0.12, 0.14, 2.9, 0.14);
  }
};

// ---------------- 3. Five Complete 1-Call 3D Set Generators ----------------

export type StreetSetOpts = {
  origin?: V3;
  length?: number;        // default 140 m along Z
  streetWidth?: number;   // default 12 m across X
  style?: "western" | "european" | "mixed";
  ground?: "dirt" | "cobble" | "grass";
  signs?: string[];       // optional custom storefront sign names
  hills?: boolean;        // default true
  seed?: number;
};

/**
 * 1. STREET / TOWN CORRIDOR SET:
 * Builds a complete road + sidewalks + left/right rows of 3D buildings + street lamps + barrels/crates + hills.
 * Camera corridor runs cleanly down X = [-streetWidth/2 + 1.5 .. streetWidth/2 - 1.5] along Z.
 */
export const buildStreetSet = (batch: Batch, opts: StreetSetOpts = {}) => {
  const [ox, oy, oz] = opts.origin ?? [0, 0, 0];
  const L = opts.length ?? 140, W = opts.streetWidth ?? 12;
  const style = opts.style ?? "european";
  const ground = opts.ground ?? (style === "western" ? "dirt" : "cobble");
  const r = rng(opts.seed ?? 42);
  const M = ENV_MATS;

  // Base terrain + main road + sidewalks
  const gMat = ground === "dirt" ? M.dirt() : ground === "grass" ? M.grass() : M.cobble();
  batch.add(boxGeo(V(ox - 500, oy - 0.4, oz - 500), V(ox + 500, oy, oz + 500), 8), style === "western" ? M.dirt() : M.grass());
  batch.add(boxGeo(V(ox - W / 2, oy - 0.05, oz - L / 2 - 20), V(ox + W / 2, oy + 0.02, oz + L / 2 + 20), 4), gMat);
  for (const side of [-1, 1]) {
    batch.add(boxGeo(V(ox + side * (W / 2 + 1.4) - 1.4, oy, oz - L / 2), V(ox + side * (W / 2 + 1.4) + 1.4, oy + 0.18, oz + L / 2), 3),
      style === "western" ? M.woodMed() : M.stoneLight());
  }

  // Buildings along both sides of the street
  let signIdx = 0;
  for (const side of [-1, 1]) {
    let z = -L / 2 + 6;
    const yaw = side < 0 ? Math.PI / 2 : -Math.PI / 2;
    while (z < L / 2 - 6) {
      const bw = 7.5 + Math.floor(r() * 3) * 1.2, bd = 8.0, bh = 6.8 + Math.floor(r() * 3) * 1.4;
      const bx = ox + side * (W / 2 + (style === "western" ? 2.1 : 0.8) + bd / 2);
      const bz = oz + z + bw / 2;
      const useWest = style === "western" || (style === "mixed" && r() < 0.5);
      if (useWest) {
        const customSign = opts.signs && signIdx < opts.signs.length ? opts.signs[signIdx++] : undefined;
        westernBuilding(batch, bx, oy, bz, yaw, bw, bd, bh, Math.floor(r() * 6), customSign);
      } else {
        house(batch, bx, bz, yaw, bw, bd, bh, Math.floor(r() * 8), oy);
      }
      // Street props between/in front of buildings
      if (r() < 0.55) {
        const px = ox + side * (W / 2 + 0.65);
        addProp(batch, style === "western" ? "telegraph_pole" : "street_lamp", px, oy + 0.18, bz + bw * 0.45, yaw);
      }
      if (r() < 0.45) {
        const px = ox + side * (W / 2 + 1.55);
        addProp(batch, r() < 0.5 ? "barrel" : "crate", px, oy + 0.18, bz - bw * 0.3, r() * 3.14, 0.85);
      }
      z += bw + (r() < 0.3 ? 2.2 : 0.4);
    }
  }

  // Surrounding valley hills
  if (opts.hills !== false) {
    const hill = new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2);
    const hm = style === "western"
      ? [lam("hillW1", () => ({ color: "#c98b52" })), lam("hillW2", () => ({ color: "#b87944" }))]
      : [lam("hillG1", () => ({ color: "#78b257" })), lam("hillG2", () => ({ color: "#6aa24e" }))];
    ([[-280, 220, 180, 48, 120], [180, 280, 210, 56, 130], [310, -140, 170, 44, 120], [-290, -180, 190, 50, 130]] as const)
      .forEach(([hx, hz, sx, sy, sz], i) => {
        batch.add(hill, hm[i % 2], new THREE.Matrix4().compose(V(ox + hx, oy - 2, oz + hz), new THREE.Quaternion(), V(sx, sy, sz)));
      });
  }
};

export type InteriorSetOpts = {
  origin?: V3;            // Place interior sets at e.g. [200, 0, 0] so they never overlap outdoor sets!
  width?: number;         // default 11 m (X)
  depth?: number;         // default 9 m (Z)
  height?: number;        // default 5.2 m (Y)
  theme?: "saloon" | "cabin" | "office" | "bedroom" | "lab" | "courtroom";
  windowStyle?: "porthole" | "arched" | "rect" | "none";
  lightShaft?: boolean;   // adds volumetric window sun/moon beam on NOINK layer
};

/**
 * 2. INTERIOR ROOM / DIORAMA BOX SET:
 * Builds a 3-walled stage room (open on +Z for the camera) with plank floor, wainscoted walls, ceiling beams,
 * window with volumetric light shaft, and automatic furniture layout for the chosen theme.
 */
export const buildInteriorSet = (batch: Batch, root: THREE.Object3D, opts: InteriorSetOpts = {}) => {
  const [ox, oy, oz] = opts.origin ?? [200, 0, 0];
  const W = opts.width ?? 11, D = opts.depth ?? 9, H = opts.height ?? 5.2;
  const theme = opts.theme ?? "saloon";
  const winStyle = opts.windowStyle ?? (theme === "cabin" ? "porthole" : "arched");
  const M = ENV_MATS;
  const c = new CompositeBuilder(batch, ox, oy, oz, 0, 1);

  const wallColors: Record<string, [string, string]> = {
    saloon: ["#8e2f3c", "#74222e"],
    cabin: ["#b87b42", "#9e6632"],
    office: ["#3d6e65", "#315b53"],
    bedroom: ["#566996", "#465780"],
    lab: ["#d6d2c4", "#c4bfb0"],
    courtroom: ["#8c6239", "#75502c"],
  };
  const [wc1, wc2] = wallColors[theme] ?? wallColors.saloon;
  const wallMat = lam("int_wall_" + theme, () => ({ map: rep(wallpaperHD(theme, wc1, wc2), 3, 1) }));

  // Floor planks + wainscot + 3 walls + ceiling + rafters
  c.box(M.woodLight(), 0, -0.15, 0, W, 0.15, D, 2)
   .box(wallMat, 0, 0, -D / 2, W, H, 0.25, 3)               // Back wall (-Z)
   .box(wallMat, -W / 2, 0, 0, 0.25, H, D, 3)               // Left wall (-X)
   .box(wallMat, W / 2, 0, 0, 0.25, H, D, 3)                // Right wall (+X)
   .box(M.woodDark(), 0, 0, -D / 2 + 0.14, W, 1.15, 0.06, 2) // Back wainscot
   .box(M.woodDark(), -W / 2 + 0.14, 0, 0, 0.06, 1.15, D, 2) // Left wainscot
   .box(M.woodDark(), W / 2 - 0.14, 0, 0, 0.06, 1.15, D, 2)  // Right wainscot
   .box(M.woodDark(), 0, H, 0, W + 0.4, 0.2, D + 0.4, 2);   // Ceiling

  for (let z = -D / 2 + 1.5; z < D / 2; z += 2.2) {
    c.box(M.woodMed(), 0, H - 0.24, z, W, 0.24, 0.22, 2);
  }

  // Framed Window on Back/Left Wall + Volumetric Light Shaft
  const wx = -W * 0.22, wy = 2.45, wz = -D / 2 + 0.16;
  const skyPatch = new THREE.MeshBasicMaterial({ color: "#9fd4ff", fog: false });
  if (winStyle === "porthole") {
    c.cyl(skyPatch, wx, wy, wz, 0.72, 0.72, 0.04, 24, Math.PI / 2, 0, 0)
     .torus(M.brass(), wx, wy, wz + 0.03, 0.74, 0.09);
  } else if (winStyle !== "none") {
    c.box(skyPatch, wx, wy - 0.85, wz, 1.45, 1.75, 0.04)
     .box(M.woodDark(), wx, wy - 0.92, wz + 0.02, 1.62, 0.1, 0.08)
     .box(M.woodDark(), wx, wy + 0.88, wz + 0.02, 1.62, 0.1, 0.08)
     .box(M.woodDark(), wx - 0.76, wy - 0.92, wz + 0.02, 0.1, 1.88, 0.08)
     .box(M.woodDark(), wx + 0.76, wy - 0.92, wz + 0.02, 0.1, 1.88, 0.08)
     .box(M.woodDark(), wx, wy - 0.02, wz + 0.03, 1.48, 0.05, 0.05)
     .box(M.woodDark(), wx, wy - 0.85, wz + 0.03, 0.05, 1.75, 0.05);
  }

  if (opts.lightShaft !== false && winStyle !== "none") {
    const shaftMat = new THREE.MeshBasicMaterial({
      color: "#ffe9b5", transparent: true, opacity: 0.16, depthWrite: false, fog: false,
      blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    });
    const cone = new THREE.ConeGeometry(1.65, 5.2, 20, 1, true);
    const mesh = new THREE.Mesh(cone, shaftMat);
    mesh.position.set(ox + wx + 0.65, oy + 1.35, oz + wz + 1.75);
    mesh.rotation.set(0.62, 0, -0.28);
    mesh.layers.set(NOINK);
    root.add(mesh);
  }

  // Theme-Specific Furniture Layout
  if (theme === "saloon") {
    addProp(batch, "counter", ox + 1.8, oy, oz - D / 2 + 1.35, 0, 1);
    addProp(batch, "table_round", ox - 2.1, oy, oz - 0.4, 0, 1);
    addProp(batch, "chair", ox - 3.2, oy, oz - 0.4, Math.PI / 2, 1);
    addProp(batch, "chair", ox - 1.0, oy, oz - 0.4, -Math.PI / 2, 1);
    addProp(batch, "barrel", ox - W / 2 + 0.8, oy, oz - D / 2 + 0.8, 0.3, 1);
  } else if (theme === "cabin") {
    addProp(batch, "counter", ox - 1.2, oy, oz - D / 2 + 1.2, 0, 0.95);
    addProp(batch, "cauldron", ox - 1.6, oy + 1.15, oz - D / 2 + 1.2, 0, 0.65);
    addProp(batch, "barrel", ox + 2.8, oy, oz - D / 2 + 0.9, 0, 1);
    addProp(batch, "crate", ox + 3.6, oy, oz - D / 2 + 1.1, 0.4, 0.9);
  } else if (theme === "office" || theme === "courtroom") {
    addProp(batch, "desk", ox, oy, oz - 1.2, 0, 1.15);
    addProp(batch, "chair", ox, oy, oz - 2.2, 0, 1.1);
    addProp(batch, "bookshelf", ox + 2.9, oy, oz - D / 2 + 0.38, 0, 1);
  } else if (theme === "bedroom") {
    addProp(batch, "bed", ox + 2.4, oy, oz - D / 2 + 1.4, 0, 1);
    addProp(batch, "desk", ox - 2.6, oy, oz - D / 2 + 0.85, 0, 0.95);
    addProp(batch, "chair", ox - 2.6, oy, oz - D / 2 + 1.9, Math.PI, 0.95);
  } else if (theme === "lab") {
    addProp(batch, "table_rect", ox - 1.8, oy, oz - 1.0, 0, 1.1);
    addProp(batch, "pedestal_button", ox + 1.6, oy, oz - 0.8, 0, 1, { root, dome: true });
    addProp(batch, "bookshelf", ox, oy, oz - D / 2 + 0.38, 0, 1);
  }
};

export type PlazaSetOpts = {
  origin?: V3;
  radius?: number;          // default 34 m
  outerWallHeight?: number; // e.g. 28 m giant wall like Short 03 (0 = no giant wall)
  centerpiece?: "button_pedestal" | "well" | "none";
  root?: THREE.Object3D;
};

/**
 * 3. CIRCULAR PLAZA / WALLED COMPOUND SET (like Short 03's Button Town):
 * Builds concentric paved plaza rings, a central pedestal/button or well, surrounding houses, and an optional giant outer wall.
 */
export const buildPlazaSet = (batch: Batch, opts: PlazaSetOpts = {}) => {
  const [ox, oy, oz] = opts.origin ?? [0, 0, 0];
  const R = opts.radius ?? 34;
  const M = ENV_MATS;
  const c = new CompositeBuilder(batch, ox, oy, oz, 0, 1);

  batch.add(boxGeo(V(ox - 500, oy - 0.4, oz - 500), V(ox + 500, oy, oz + 500), 8), M.grass());
  c.cyl(M.stoneLight(), 0, -0.08, 0, 11.5, 11.5, 0.12, 36)
   .torus(M.stoneDark(), 0, 0.05, 0, 5.2, 0.12, Math.PI / 2)
   .torus(M.stoneDark(), 0, 0.05, 0, 9.8, 0.14, Math.PI / 2);

  // Radial spokes + lamp posts
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    c.box(M.stoneDark(), Math.cos(a) * 5.8, 0.03, Math.sin(a) * 5.8, 0.22, 0.04, 9.2, 0, 0, a, 0);
    if (i % 2 === 0) addProp(batch, "street_lamp", ox + Math.cos(a) * 10.6, oy, oz + Math.sin(a) * 10.6, -a);
  }

  // Centerpiece
  const cp = opts.centerpiece ?? "button_pedestal";
  if (cp === "button_pedestal") {
    addProp(batch, "pedestal_button", ox, oy + 0.04, oz, 0, 1.35, { root: opts.root, dome: true });
  } else if (cp === "well") {
    addProp(batch, "well", ox, oy + 0.04, oz, 0, 1.1);
  }

  // Concentric ring of houses facing inward
  const nHouses = 14;
  for (let i = 0; i < nHouses; i++) {
    const a = (i / nHouses) * Math.PI * 2;
    if (Math.abs(Math.sin(a)) < 0.25 && Math.cos(a) < 0) continue; // keep camera corridor open on -Z
    const hx = ox + Math.sin(a) * R, hz = oz + Math.cos(a) * R;
    house(batch, hx, hz, a + Math.PI, 8, 7.5, 7.8, i % 8, oy);
    addProp(batch, "tree_round", ox + Math.sin(a + 0.18) * (R - 5.5), oy, oz + Math.cos(a + 0.18) * (R - 5.5), a, 0.8);
  }

  // Optional giant cylindrical wall around the town (Short 03)
  if ((opts.outerWallHeight ?? 0) > 0) {
    const wh = opts.outerWallHeight!;
    const wallG = new THREE.CylinderGeometry(R + 18, R + 18, wh, 48, 1, true).translate(0, wh / 2, 0);
    batch.add(wallG, lam("plaza_giantWall", () => ({ map: stoneHD("plaza_gw"), side: THREE.DoubleSide })),
      new THREE.Matrix4().makeTranslation(ox, oy, oz));
  }
};

export type ShipSetOpts = {
  origin?: V3;
  length?: number; // default 28 m along Z
  width?: number;  // default 8.4 m across X
};

/**
 * 4. WOODEN SHIP / PIRATE DECK SET (like Short 01's Storm Oil Ship):
 * Builds a complete 3D wooden ship hull, plank deck, railings, raised stern quarterdeck, masts + sails,
 * helm wheel, cannons, and cooking cauldron.
 */
export const buildShipSet = (batch: Batch, opts: ShipSetOpts = {}) => {
  const [ox, oy, oz] = opts.origin ?? [0, 0, 0];
  const L = opts.length ?? 28, W = opts.width ?? 8.4;
  const M = ENV_MATS;
  const c = new CompositeBuilder(batch, ox, oy, oz, 0, 1);

  // Hull + main plank deck + raised stern deck
  c.box(M.woodRed(), 0, -2.4, 0, W, 2.4, L, 2)
   .box(M.woodGold(), 0, -0.35, 0, W + 0.22, 0.22, L + 0.22)
   .box(M.woodLight(), 0, 0, 0, W - 0.3, 0.16, L - 0.4, 2)
   .box(M.woodMed(), 0, 0.16, L * 0.32, W - 0.3, 1.65, L * 0.34, 2)
   .box(M.woodLight(), 0, 1.81, L * 0.32, W - 0.2, 0.12, L * 0.35, 2);

  // Side bulwarks + railings
  for (const sx of [-1, 1]) {
    const rx = sx * (W / 2 - 0.18);
    c.box(M.woodDark(), rx, 0.16, -L * 0.16, 0.24, 1.05, L * 0.66, 2)
     .box(M.woodMed(), rx, 1.21, -L * 0.16, 0.34, 0.12, L * 0.67, 2);
  }

  // Masts + yardarms + billowing sails
  for (const mz of [-L * 0.22, L * 0.08]) {
    c.cyl(M.woodDark(), 0, 0.16, mz, 0.18, 0.28, 14.5, 12)
     .cyl(M.woodMed(), 0, 5.2, mz, 0.1, 0.1, W * 1.05, 10, 0, 0, Math.PI / 2)
     .cyl(M.woodMed(), 0, 10.8, mz, 0.09, 0.09, W * 0.92, 10, 0, 0, Math.PI / 2)
     .box(M.clothWhite(), 0, 5.3, mz - 0.25, W * 0.88, 5.3, 0.12);
  }

  // Ship props: helm wheel, cannons, barrels, cooking pot
  addProp(batch, "helm_wheel", ox, oy + 1.92, oz + L * 0.2, Math.PI, 1);
  addProp(batch, "cannon", ox - W / 2 + 1.15, oy + 0.16, oz - 2.5, -Math.PI / 2, 0.9);
  addProp(batch, "cannon", ox + W / 2 - 1.15, oy + 0.16, oz - 2.5, Math.PI / 2, 0.9);
  addProp(batch, "cauldron", ox + 1.6, oy + 0.16, oz - 5.2, 0, 1);
  addProp(batch, "barrel", ox - 2.2, oy + 0.16, oz + 2.2, 0.2, 0.95);
};

export type LandscapeSetOpts = {
  origin?: V3;
  kind?: "park" | "racetrack" | "hilltop";
  seed?: number;
};

/**
 * 5. OPEN LANDSCAPE / RACETRACK / PARK SET:
 * Builds rolling hills, lawn/meadow, optional dirt racetrack with white rails & finish arch, trees, bushes, and benches.
 */
export const buildLandscapeSet = (batch: Batch, opts: LandscapeSetOpts = {}) => {
  const [ox, oy, oz] = opts.origin ?? [-200, 0, 0];
  const kind = opts.kind ?? "park";
  const r = rng(opts.seed ?? 77);
  const M = ENV_MATS;
  const c = new CompositeBuilder(batch, ox, oy, oz, 0, 1);

  batch.add(boxGeo(V(ox - 450, oy - 0.4, oz - 450), V(ox + 450, oy, oz + 450), 8), M.grass());

  if (kind === "racetrack") {
    c.box(M.dirtTrack(), 0, 0.02, 0, 14, 0.04, 160, 4);
    for (const sx of [-7.2, 7.2]) {
      for (let z = -65; z <= 65; z += 3.1) addProp(batch, "fence", ox + sx, oy, oz + z, Math.PI / 2, 1);
    }
    addProp(batch, "archway", ox, oy, oz - 25, 0, 2.2);
  } else {
    c.box(M.sand(), 0, 0.02, 0, 5.5, 0.03, 90, 4);
    addProp(batch, "bench", ox - 3.4, oy, oz - 4, Math.PI / 2, 1);
    addProp(batch, "bench", ox + 3.4, oy, oz + 4, -Math.PI / 2, 1);
  }

  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2 + r() * 0.15;
    const dist = 16 + r() * 55;
    const tx = ox + Math.cos(a) * dist, tz = oz + Math.sin(a) * dist;
    if (Math.abs(tx - ox) < 9.5) continue;
    addProp(batch, i % 3 === 0 ? "tree_tall" : "tree_round", tx, oy, tz, r() * 6.28, 0.85 + r() * 0.45);
    if (i % 2 === 0) addProp(batch, "bush", tx + 2.2, oy, tz - 1.5, r() * 6.28, 0.9);
  }
};
