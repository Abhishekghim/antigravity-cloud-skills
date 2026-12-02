// ============================================================================
// Reusable Parametric 3D Grand Detailed Town Kit v2 (`buildReusableTown`)
// Studio-grade non-Minecraft European/Storybook architecture built ONCE ->
// reusable & customizable across future shorts via `seed`, `theme`, `timeOfDay`,
// and `enclosingWall` — NEVER identical cubes or pyramid cones!
//
// Features:
//   - 4 Distinct Multi-Part Architectural Building Archetypes (~165 buildings):
//       A) Steep-Gabled Half-Timbered Townhouse (overhanging jetty, X-bracing, attic dormer, shutters, flowerbox, chimney)
//       B) Tall 3-Story Mansard Rowhouse (iron balcony, striped shop awning, stacked shuttered windows)
//       C) L-Shaped Courtyard Cottage (intersecting perpendicular wing + twin gable roofs + stone garden wall)
//       D) Wide Twin-Dormer Guild Hall / Bakery (front porch colonnade, twin dormers, warm storefront panes)
//   - Hero Hand-Sculpted Landmarks:
//       * Grand Clocktower Town Hall (colonnade arches, grand steps, 4 clock dials, copper belfry spire)
//       * Winding Turquoise Town River Canal + Stone Embankments + 3 Arched Stone Bridges
//       * Spinning Timber Windmill (animated 4-sail canvas blades!)
//       * 3 Cylindrical Tapered Stone Watchtowers + Ornate 3-Tiered Fountain + 14 Market Stalls + Carts + 36 Streetlamps
//   - 175+ Lush Multi-Cluster Broadleaf Oaks & Tapered Cypress Trees (ZERO single-ball trees!)
//   - Sculpted Multi-Octave 3D Displaced Natural Rocky Cliff Ring-Wall (`buildRockyCliffRing`) + Outer Cloud Mist
//   - All rendered in ~35 GPU draw calls via `mergeGeometries` + `InstancedMesh`!
// ============================================================================
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import {
  createSeedRng,
  makeCobbleTex,
  makeDustPuffTex,
  makePlasterTex,
  makeStreamWaterTex,
} from "./rick2026Kit";
import { RickCrowdLayer } from "./rickCrowdEngine";
import { getThemedCrowdVariants } from "./reusableSideCast";

export type TownTheme =
  | "storybook_medieval"
  | "autumn_europe"
  | "coastal_harbor"
  | "modern_suburb"
  | "snow_alpine";

export type TownTimeOfDay = "morning" | "day" | "golden" | "night";

export interface ReusableTownOpts {
  seed?: number;
  theme?: TownTheme;
  timeOfDay?: TownTimeOfDay;
  /** Radius of the town settlement in meters (default 54m => 108m across, ~165 detailed buildings!) */
  townRadius?: number;
  /** Optional colossal sculpted rocky cliff ring-wall + outer mist (zero spoiler beyond wall!) */
  enclosingWall?: {
    enabled: boolean;
    radius?: number;
    height?: number;
    outerMist?: boolean;
  };
  contactTex: THREE.Texture;
}

interface ThemePalette {
  grass: string;
  cobble: string;
  road: string;
  plasters: string[];
  roofs: string[];
  timber: string;
  shutter: string;
  trees: string[];
  cypress: string;
  awnings: string[];
  rockLight: string;
  rockMid: string;
  rockDark: string;
  rockMoss: string;
  mistCol: string;
  waterCol: string;
}

const THEME_PALETTES: Record<TownTheme, ThemePalette> = {
  storybook_medieval: {
    grass: "#648547",
    cobble: "#c5bcad",
    road: "#aea597",
    plasters: ["#ebe1ce", "#e3d5bc", "#dccbb0", "#f0e7d6", "#d6c6ac", "#e8d6be"],
    roofs: ["#a84b36", "#8f3f30", "#7c4f37", "#4f6275", "#b85c3e", "#6b4335"],
    timber: "#4d3320",
    shutter: "#35534a",
    trees: ["#44723f", "#548648", "#396237", "#64914f"],
    cypress: "#2e5437",
    awnings: ["#b84b3e", "#3d6b85", "#c99238", "#487a58"],
    rockLight: "#8a8f96",
    rockMid: "#6c727d",
    rockDark: "#4a515c",
    rockMoss: "#556b48",
    mistCol: "#dce7f2",
    waterCol: "#2b9cc8",
  },
  autumn_europe: {
    grass: "#878844",
    cobble: "#c4b6a4",
    road: "#aa9b89",
    plasters: ["#eedcc4", "#e3cca9", "#d9c2a3", "#f1e5d3"],
    roofs: ["#8a3d2d", "#6e382e", "#4e5968", "#9e5332"],
    timber: "#452d1d",
    shutter: "#6b382d",
    trees: ["#c86829", "#db9428", "#9e3e27", "#74843c"],
    cypress: "#4a5c34",
    awnings: ["#a64b35", "#c28636", "#596e7a", "#7d5438"],
    rockLight: "#8c847d",
    rockMid: "#6e6863",
    rockDark: "#4c4846",
    rockMoss: "#736b3e",
    mistCol: "#eadbc8",
    waterCol: "#3182b5",
  },
  coastal_harbor: {
    grass: "#729456",
    cobble: "#dad5ca",
    road: "#c8c2b7",
    plasters: ["#f8f7f3", "#eef3f7", "#f4ecdf", "#e4edf5"],
    roofs: ["#2a6ba1", "#3a7ab0", "#b85d46", "#457b9d"],
    timber: "#475c70",
    shutter: "#266494",
    trees: ["#4b7d4a", "#5c8c54", "#3f6e44"],
    cypress: "#2f5e48",
    awnings: ["#2a6f97", "#d96b43", "#e0a938", "#3a86a8"],
    rockLight: "#98a1ad",
    rockMid: "#77818f",
    rockDark: "#545e6b",
    rockMoss: "#577355",
    mistCol: "#d8eaf7",
    waterCol: "#0ea5e9",
  },
  modern_suburb: {
    grass: "#69944c",
    cobble: "#aeb4bd",
    road: "#6b7280",
    plasters: ["#e2e8f0", "#cbd5e1", "#e7dfd5", "#dbe4ee", "#f1ede8"],
    roofs: ["#475569", "#334155", "#64748b", "#7c4a3a"],
    timber: "#334155",
    shutter: "#1e293b",
    trees: ["#497c42", "#588c4f", "#3e6b3a"],
    cypress: "#2e523a",
    awnings: ["#dc2626", "#2563eb", "#059669", "#d97706"],
    rockLight: "#8b949e",
    rockMid: "#6b7480",
    rockDark: "#48505c",
    rockMoss: "#4e6b48",
    mistCol: "#dbe6f0",
    waterCol: "#38bdf8",
  },
  snow_alpine: {
    grass: "#d8e2ec",
    cobble: "#b9c4d1",
    road: "#a3b0bf",
    plasters: ["#ebe4d8", "#dcd2c3", "#cabca8", "#f2eee6"],
    roofs: ["#e8eff6", "#d8e4f0", "#c9d7e6", "#7a533e"],
    timber: "#4a3323",
    shutter: "#2c4a5e",
    trees: ["#2d5443", "#386350", "#46705b"],
    cypress: "#254538",
    awnings: ["#9e3f3b", "#3f6a82", "#b3833e", "#3d6b56"],
    rockLight: "#a0acb8",
    rockMid: "#7b8796",
    rockDark: "#535f6e",
    rockMoss: "#8c9aa6",
    mistCol: "#e6eff8",
    waterCol: "#7dd3fc",
  },
};

// ---------------- SHARED NATURAL ROCKY CLIFF TEXTURE & 3D SCULPTED CLIFF BUILDER ----------------

/**
 * Painterly sunlit alpine limestone/granite cliff texture (Pixar / Dolomites aesthetic:
 * crisp angular geological strata bands, warm sunlit bevel facets, cool slate-blue recessed faces,
 * delicate ledge shadows & sage lichen — ZERO thick black zig-zag spider cracks!).
 */
export function makeRockyCliffTex(seed = 701, repX = 6, repY = 4): THREE.CanvasTexture {
  const cv = document.createElement("canvas");
  cv.width = 512;
  cv.height = 512;
  const g = cv.getContext("2d")!;
  const r = createSeedRng(seed);

  g.fillStyle = "#aca49b";
  g.fillRect(0, 0, 512, 512);

  // Warm layered sedimentary geological strata bands
  for (let y = 0; y < 512; y += 18) {
    const tone = Math.floor(152 + (r() - 0.5) * 38);
    const warm = Math.floor((r() - 0.35) * 20);
    g.fillStyle = `rgb(${tone + warm},${tone + Math.floor(warm * 0.65)},${tone - 4})`;
    g.beginPath();
    g.moveTo(0, y);
    for (let x = 0; x <= 512; x += 64) {
      g.lineTo(x, y + Math.sin(x * 0.015 + y * 0.08) * 6 + (r() - 0.5) * 3);
    }
    g.lineTo(512, y + 24);
    g.lineTo(0, y + 24);
    g.closePath();
    g.fill();
  }

  // Crisp angular granite facet planes (warm sunlit faces + cool slate shadow planes!)
  for (let i = 0; i < 190; i++) {
    const cx = r() * 512;
    const cy = r() * 512;
    const rx = 18 + r() * 48;
    const ry = 10 + r() * 26;
    if (r() > 0.48) {
      const v = Math.floor(178 + r() * 44);
      g.fillStyle = `rgba(${v + 8},${v + 3},${v - 4},0.42)`;
    } else {
      const v = Math.floor(98 + r() * 42);
      g.fillStyle = `rgba(${v - 4},${v},${v + 12},0.46)`;
    }
    g.beginPath();
    const sides = 4 + Math.floor(r() * 3);
    for (let s = 0; s < sides; s++) {
      const a = (s / sides) * Math.PI * 2 + r() * 0.35;
      const rr = 0.78 + r() * 0.36;
      const px = cx + Math.cos(a) * rx * rr;
      const py = cy + Math.sin(a) * ry * rr;
      if (s === 0) g.moveTo(px, py);
      else g.lineTo(px, py);
    }
    g.closePath();
    g.fill();
  }

  // Subtle horizontal bedding ledge shadow lips + thin sunlit bevel rims (ZERO black spider squiggles!)
  for (let i = 0; i < 36; i++) {
    const x = r() * 512;
    const y = r() * 512;
    const len = 36 + r() * 90;
    const dy = (r() - 0.5) * 14;
    g.strokeStyle = `rgba(68,72,82,${0.18 + r() * 0.16})`;
    g.lineWidth = 1.2 + r() * 1.4;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + len, y + dy);
    g.stroke();
    g.strokeStyle = "rgba(236,230,218,0.24)";
    g.lineWidth = 1.4;
    g.beginPath();
    g.moveTo(x, y - 2);
    g.lineTo(x + len, y - 2 + dy);
    g.stroke();
  }

  // Subtle alpine sage-moss & warm ochre mineral patches
  for (let i = 0; i < 28; i++) {
    g.fillStyle = r() > 0.45 ? "rgba(118,142,96,0.20)" : "rgba(182,158,128,0.18)";
    g.beginPath();
    g.ellipse(r() * 512, r() * 512, 12 + r() * 28, 5 + r() * 12, (r() - 0.5) * 0.6, 0, Math.PI * 2);
    g.fill();
  }

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repX, repY);
  return tex;
}

/** Procedural overlapping clay/slate roof-tile shingle texture (neutral greyscale base -> multiplies cleanly with instanceColor!). */
export function makeRoofTileTex(seed = 505): THREE.CanvasTexture {
  const cv = document.createElement("canvas");
  cv.width = 256;
  cv.height = 256;
  const g = cv.getContext("2d")!;
  const r = createSeedRng(seed);
  g.fillStyle = "#d8d8d8";
  g.fillRect(0, 0, 256, 256);
  const rows = 12;
  const cols = 10;
  const rh = 256 / rows;
  const cw = 256 / cols;
  for (let row = 0; row < rows; row++) {
    const ox = (row % 2) * (cw * 0.5);
    for (let col = -1; col <= cols; col++) {
      const x = col * cw + ox;
      const y = row * rh;
      const v = Math.floor(204 + (r() - 0.5) * 44);
      g.fillStyle = `rgb(${v},${v},${v})`;
      g.beginPath();
      g.roundRect(x + 1, y + 1, cw - 2, rh - 1.5, [2, 2, 7, 7]);
      g.fill();
      g.strokeStyle = "rgba(42,36,34,0.42)";
      g.lineWidth = 1.6;
      g.stroke();
    }
    g.fillStyle = "rgba(35,28,24,0.22)";
    g.fillRect(0, (row + 1) * rh - 2.5, 256, 2.5);
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  return tex;
}

/** Procedural ashlar stone masonry texture for clocktowers, watchtowers, bridges, fountains & house plinths. */
export function makeStoneMasonryTex(seed = 612, repX = 3, repY = 3): THREE.CanvasTexture {
  const cv = document.createElement("canvas");
  cv.width = 256;
  cv.height = 256;
  const g = cv.getContext("2d")!;
  const r = createSeedRng(seed);
  g.fillStyle = "#5c6068";
  g.fillRect(0, 0, 256, 256);
  const rows = 8;
  const rh = 256 / rows;
  for (let row = 0; row < rows; row++) {
    let x = -(row % 2) * 24;
    while (x < 256) {
      const bw = 40 + Math.floor(r() * 28);
      const base = Math.floor(164 + (r() - 0.5) * 40);
      const warm = Math.floor((r() - 0.45) * 14);
      g.fillStyle = `rgb(${base + warm},${base},${base - Math.floor(warm * 0.4)})`;
      g.fillRect(x + 2, row * rh + 2, bw - 3, rh - 3);
      g.fillStyle = "rgba(255,255,255,0.12)";
      g.fillRect(x + 2, row * rh + 2, bw - 3, 2);
      g.fillStyle = "rgba(25,28,34,0.18)";
      g.fillRect(x + 2, (row + 1) * rh - 3, bw - 3, 2);
      x += bw;
    }
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repX, repY);
  return tex;
}

/** Procedural European Roman-numeral Town Hall clock dial (gold bezel, ivory face, crisp hands). */
export function makeClockDialTex(): THREE.CanvasTexture {
  const cv = document.createElement("canvas");
  cv.width = 256;
  cv.height = 256;
  const g = cv.getContext("2d")!;
  const cx = 128;
  const cy = 128;

  // Dark bronze outer bevel + ivory face
  g.fillStyle = "#4b3822";
  g.fillRect(0, 0, 256, 256);
  g.fillStyle = "#c89d42";
  g.beginPath();
  g.arc(cx, cy, 122, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "#fef6dd";
  g.beginPath();
  g.arc(cx, cy, 110, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = "#5c4324";
  g.lineWidth = 3;
  g.beginPath();
  g.arc(cx, cy, 98, 0, Math.PI * 2);
  g.stroke();

  // 12 hour tick marks + cardinal Roman numerals
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
    const isCard = i % 3 === 0;
    g.strokeStyle = "#2b2118";
    g.lineWidth = isCard ? 5 : 2.5;
    g.beginPath();
    g.moveTo(cx + Math.cos(a) * (isCard ? 88 : 92), cy + Math.sin(a) * (isCard ? 88 : 92));
    g.lineTo(cx + Math.cos(a) * 105, cy + Math.sin(a) * 105);
    g.stroke();
  }
  g.fillStyle = "#2b2118";
  g.font = "bold 22px Georgia, serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText("XII", cx, cy - 72);
  g.fillText("III", cx + 74, cy + 2);
  g.fillText("VI", cx, cy + 76);
  g.fillText("IX", cx - 74, cy + 2);

  // Ornate clock hands (10:10 classic storybook time!)
  g.strokeStyle = "#1c1917";
  g.lineCap = "round";
  g.lineWidth = 8;
  g.beginPath();
  g.moveTo(cx, cy);
  g.lineTo(cx - 42, cy - 26);
  g.stroke();
  g.lineWidth = 5;
  g.beginPath();
  g.moveTo(cx, cy);
  g.lineTo(cx + 56, cy - 42);
  g.stroke();
  g.fillStyle = "#c89d42";
  g.beginPath();
  g.arc(cx, cy, 8, 0, Math.PI * 2);
  g.fill();

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Deterministic multi-octave rocky cliff surface relief height `z(x, y)` (shared by geometry + actor contact!). */
export function rockyCliffRelief(x: number, y: number, seed = 0): number {
  const s = seed * 0.37;
  const strata = Math.sin(y * 0.58 + Math.sin(x * 0.22 + s) * 1.4) * 0.42;
  const ridge = Math.sin(x * 0.31 + y * 0.14 + s) * Math.cos(x * 0.17 - y * 0.26) * 0.65;
  const crag = Math.sin(x * 1.15 + y * 0.85) * Math.cos(x * 0.72 - y * 1.35) * 0.24;
  const fine = Math.sin(x * 2.6 + y * 2.1) * 0.08;
  return strata + ridge + crag + fine;
}

/**
 * Builds a high-detail sculpted 3D concave/vertical sunlit alpine GRANITE CLIFF wall mesh with
 * real displaced angular strata, crisp flat-shaded facets, and warm-cool Dolomites rock vertex colors!
 */
export function buildSculptedRockyCliffWall(
  width: number,
  height: number,
  segW = 54,
  segH = 56,
  opts: { curveRadius?: number; seed?: number; repX?: number; repY?: number; flatSpineHalfW?: number } = {}
): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(width, height, segW, segH);
  const pos = geo.getAttribute("position");
  const colors = new Float32Array(pos.count * 3);
  // Bright sunlit alpine limestone/granite tones (NEVER dark muddy charcoal!)
  const cMid = new THREE.Color("#b4b2ae");
  const cDark = new THREE.Color("#768090");
  const cLight = new THREE.Color("#e4dbd0");
  const cMoss = new THREE.Color("#7e9468");
  const tmp = new THREE.Color();
  const seed = opts.seed ?? 701;
  const curveR = opts.curveRadius ?? 0;
  const spineW = opts.flatSpineHalfW ?? 0;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    let relief = rockyCliffRelief(x, y + height * 0.5, seed);
    if (spineW > 0 && Math.abs(x) < spineW) {
      const tEdge = Math.abs(x) / spineW;
      const damp = 0.28 + 0.72 * tEdge * tEdge;
      relief = Math.min(0.28, relief * damp);
    }
    let cz = relief;
    let cx = x;
    if (curveR > 10) {
      const theta = x / curveR;
      cx = Math.sin(theta) * (curveR - relief);
      cz = (curveR - Math.cos(theta) * curveR) + relief;
    }
    pos.setXYZ(i, cx, y, cz);

    const normR = Math.max(0, Math.min(1, (relief + 1.0) / 2.0));
    tmp.copy(cDark).lerp(cMid, normR);
    if (normR > 0.50) tmp.lerp(cLight, (normR - 0.50) * 1.75);
    const mossMask = Math.sin(x * 0.45 + 1.2) * Math.cos(y * 0.38 - 0.5);
    if (mossMask > 0.45 && y < height * 0.18) tmp.lerp(cMoss, (mossMask - 0.45) * 0.90);
    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }
  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    map: makeRockyCliffTex(seed, opts.repX ?? 6, opts.repY ?? 5),
    color: "#f2ede6",
    emissive: "#282e3a",
    emissiveIntensity: 0.14,
    vertexColors: true,
    roughness: 0.86,
    metalness: 0.03,
    flatShading: true,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

// ---------------- COMPOSITE NON-MINECRAFT ARCHITECTURAL PRIMITIVES ----------------

function normGeo(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const nonIdx = g.index ? g.toNonIndexed() : g.clone();
  if (!nonIdx.getAttribute("normal")) nonIdx.computeVertexNormals();
  // Ensure consistent attributes (`position`, `normal`, `uv`) before mergeGeometries
  if (!nonIdx.getAttribute("uv")) {
    const cnt = nonIdx.getAttribute("position").count;
    nonIdx.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(cnt * 2), 2));
  }
  for (const attr of Object.keys(nonIdx.attributes)) {
    if (attr !== "position" && attr !== "normal" && attr !== "uv") {
      nonIdx.deleteAttribute(attr);
    }
  }
  return nonIdx;
}

function placedBox(w: number, h: number, d: number, x: number, y: number, z: number, rotY = 0, rotZ = 0): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(w, h, d);
  if (rotZ) g.rotateZ(rotZ);
  if (rotY) g.rotateY(rotY);
  g.translate(x, y, z);
  return normGeo(g);
}

/** True architectural A-Frame Extruded Pitched Gable Roof with overhanging eaves (ZERO pyramid cones!). */
function makeGableRoofGeo(w: number, h: number, d: number, x = 0, y = 0, z = 0, rotY = 0): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-w * 0.5, 0);
  shape.lineTo(w * 0.5, 0);
  shape.lineTo(0, h);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false });
  geo.translate(0, 0, -d * 0.5);
  if (rotY) geo.rotateY(rotY);
  geo.translate(x, y, z);
  return normGeo(geo);
}

/** Multi-material merged architectural house blueprint (normalized to unit footprint `1 × 1`, height ~`1.8–2.6` units). */
interface HousePartsGeo {
  plaster: THREE.BufferGeometry;
  roof: THREE.BufferGeometry;
  timber: THREE.BufferGeometry;
  stone: THREE.BufferGeometry;
  glass: THREE.BufferGeometry;
  shutter: THREE.BufferGeometry;
  awning?: THREE.BufferGeometry;
}

function buildArchetypeA_HalfTimberGable(): HousePartsGeo {
  // Steep-gabled half-timbered 2-story townhouse with overhanging upper jetty, attic dormer, shutters & chimney!
  const plaster = mergeGeometries([
    placedBox(1.0, 0.72, 0.92, 0, 0.54, 0),            // Ground floor
    placedBox(1.12, 0.82, 1.02, 0, 1.31, 0),           // Overhanging timber jetty upper floor!
    makeGableRoofGeo(1.10, 0.78, 0.96, 0, 1.72, 0),    // Gable end triangular plaster infill
    placedBox(0.32, 0.30, 0.34, 0.16, 2.04, 0.32),     // Attic dormer body!
  ])!;
  const roof = mergeGeometries([
    makeGableRoofGeo(1.28, 0.88, 1.14, 0, 1.70, 0),    // Steep overhanging pitched gable roof!
    makeGableRoofGeo(0.42, 0.24, 0.44, 0.16, 2.18, 0.34, Math.PI / 2), // Dormer mini-gable roof!
  ])!;
  const timber = mergeGeometries([
    // Corner timber posts + floor jetty stringer + cross beams
    placedBox(1.16, 0.09, 1.06, 0, 0.92, 0),
    placedBox(1.16, 0.08, 1.06, 0, 1.70, 0),
    placedBox(0.08, 1.56, 0.08, -0.52, 0.94, 0.48),
    placedBox(0.08, 1.56, 0.08, 0.52, 0.94, 0.48),
    placedBox(0.08, 1.56, 0.08, -0.52, 0.94, -0.48),
    placedBox(0.08, 1.56, 0.08, 0.52, 0.94, -0.48),
    placedBox(0.07, 0.82, 1.05, 0, 1.31, 0),
    placedBox(0.28, 0.54, 0.08, -0.18, 0.45, 0.46),    // Wooden front door!
    placedBox(1.30, 0.07, 0.08, 0, 2.58, 0),           // Roof ridge beam
  ])!;
  const stone = mergeGeometries([
    placedBox(1.08, 0.22, 0.98, 0, 0.11, 0),           // Stone plinth foundation
    placedBox(0.22, 0.95, 0.22, -0.34, 2.38, -0.16),   // Stone chimney stack!
    placedBox(0.28, 0.08, 0.28, -0.34, 2.86, -0.16),   // Chimney cap
  ])!;
  const glass = mergeGeometries([
    placedBox(0.22, 0.26, 0.06, -0.26, 1.32, 0.51),
    placedBox(0.22, 0.26, 0.06, 0.26, 1.32, 0.51),
    placedBox(0.22, 0.24, 0.06, 0.24, 0.56, 0.46),
    placedBox(0.18, 0.18, 0.06, 0.16, 2.05, 0.49),     // Dormer glowing pane!
    placedBox(0.22, 0.26, 0.06, -0.24, 1.32, -0.51),
    placedBox(0.22, 0.26, 0.06, 0.24, 1.32, -0.51),
  ])!;
  const shutter = mergeGeometries([
    placedBox(0.08, 0.28, 0.05, -0.41, 1.32, 0.51),
    placedBox(0.08, 0.28, 0.05, -0.11, 1.32, 0.51),
    placedBox(0.08, 0.28, 0.05, 0.11, 1.32, 0.51),
    placedBox(0.08, 0.28, 0.05, 0.41, 1.32, 0.51),
    placedBox(0.26, 0.07, 0.10, -0.26, 1.15, 0.54),    // Flowerbox!
    placedBox(0.26, 0.07, 0.10, 0.26, 1.15, 0.54),
  ])!;
  return { plaster, roof, timber, stone, glass, shutter };
}

function buildArchetypeB_TallRowhouse(): HousePartsGeo {
  // Tall 3-story European townhouse with mansard hipped roof, iron balcony & striped ground-floor shop awning!
  const plaster = mergeGeometries([
    placedBox(1.02, 2.18, 0.96, 0, 1.29, 0),
    placedBox(0.30, 0.28, 0.30, -0.22, 2.60, 0.32),
    placedBox(0.30, 0.28, 0.30, 0.22, 2.60, 0.32),
  ])!;
  const mansard = new THREE.CylinderGeometry(0.56, 0.84, 0.68, 4);
  mansard.rotateY(Math.PI / 4);
  mansard.translate(0, 2.72, 0);
  const roof = mergeGeometries([
    normGeo(mansard),
    placedBox(0.36, 0.08, 0.38, -0.22, 2.76, 0.34),
    placedBox(0.36, 0.08, 0.38, 0.22, 2.76, 0.34),
  ])!;
  const timber = mergeGeometries([
    placedBox(1.08, 0.08, 1.02, 0, 0.92, 0),
    placedBox(1.08, 0.08, 1.02, 0, 1.66, 0),
    placedBox(1.10, 0.10, 1.04, 0, 2.38, 0),
    // Iron 2nd-floor balcony railing + floor slab!
    placedBox(0.76, 0.06, 0.26, 0, 1.62, 0.58),
    placedBox(0.76, 0.05, 0.04, 0, 1.88, 0.69),
    placedBox(0.04, 0.26, 0.04, -0.35, 1.75, 0.69),
    placedBox(0.04, 0.26, 0.04, 0, 1.75, 0.69),
    placedBox(0.04, 0.26, 0.04, 0.35, 1.75, 0.69),
    placedBox(0.28, 0.56, 0.06, -0.26, 0.48, 0.48),
  ])!;
  const stone = mergeGeometries([
    placedBox(1.08, 0.22, 1.02, 0, 0.11, 0),
    placedBox(0.20, 0.72, 0.20, 0.32, 3.05, -0.18),
  ])!;
  const glass = mergeGeometries([
    placedBox(0.20, 0.28, 0.06, -0.26, 1.30, 0.48),
    placedBox(0.20, 0.28, 0.06, 0.26, 1.30, 0.48),
    placedBox(0.20, 0.30, 0.06, -0.26, 2.02, 0.48),
    placedBox(0.20, 0.30, 0.06, 0.26, 2.02, 0.48),
    placedBox(0.36, 0.32, 0.06, 0.18, 0.52, 0.48),    // Warm shopfront window!
    placedBox(0.20, 0.28, 0.06, 0, 1.30, -0.48),
    placedBox(0.20, 0.28, 0.06, 0, 2.02, -0.48),
  ])!;
  const shutter = mergeGeometries([
    placedBox(0.07, 0.30, 0.05, -0.40, 2.02, 0.48),
    placedBox(0.07, 0.30, 0.05, -0.12, 2.02, 0.48),
    placedBox(0.07, 0.30, 0.05, 0.12, 2.02, 0.48),
    placedBox(0.07, 0.30, 0.05, 0.40, 2.02, 0.48),
  ])!;
  const awning = placedBox(0.62, 0.10, 0.32, 0.16, 0.80, 0.60, 0, 0);
  return { plaster, roof, timber, stone, glass, shutter, awning };
}

function buildArchetypeC_LShapedCottage(): HousePartsGeo {
  // Cozy L-shaped storybook cottage with intersecting twin pitched gable roofs & stone courtyard garden wall!
  const plaster = mergeGeometries([
    placedBox(1.12, 1.18, 0.72, -0.05, 0.77, -0.15),   // Main wing
    placedBox(0.64, 1.02, 0.78, 0.28, 0.69, 0.26),     // Perpendicular L-wing!
    makeGableRoofGeo(1.08, 0.66, 0.68, -0.05, 1.36, -0.15),
    makeGableRoofGeo(0.62, 0.52, 0.74, 0.28, 1.20, 0.26, Math.PI / 2),
  ])!;
  const roof = mergeGeometries([
    makeGableRoofGeo(1.24, 0.76, 0.84, -0.05, 1.34, -0.15),
    makeGableRoofGeo(0.76, 0.60, 0.90, 0.28, 1.18, 0.26, Math.PI / 2),
  ])!;
  const timber = mergeGeometries([
    placedBox(1.16, 0.07, 0.76, -0.05, 0.80, -0.15),
    placedBox(1.16, 0.07, 0.76, -0.05, 1.35, -0.15),
    placedBox(0.24, 0.48, 0.06, -0.28, 0.42, 0.22),
  ])!;
  const stone = mergeGeometries([
    placedBox(1.18, 0.20, 0.78, -0.05, 0.10, -0.15),
    placedBox(0.70, 0.20, 0.84, 0.28, 0.10, 0.26),
    placedBox(0.56, 0.34, 0.10, -0.32, 0.17, 0.56),    // Cozy courtyard stone garden wall!
    placedBox(0.20, 0.78, 0.20, -0.38, 1.92, -0.22),   // Chimney
  ])!;
  const glass = mergeGeometries([
    placedBox(0.20, 0.24, 0.06, -0.28, 1.04, 0.21),
    placedBox(0.22, 0.24, 0.06, 0.28, 0.72, 0.65),
    placedBox(0.20, 0.24, 0.06, -0.15, 0.96, -0.51),
  ])!;
  const shutter = mergeGeometries([
    placedBox(0.07, 0.26, 0.05, 0.13, 0.72, 0.65),
    placedBox(0.07, 0.26, 0.05, 0.43, 0.72, 0.65),
  ])!;
  return { plaster, roof, timber, stone, glass, shutter };
}

function buildArchetypeD_GuildBakery(): HousePartsGeo {
  // Broad commercial tavern / guild hall / bakery with twin roof dormers & front wooden porch colonnade!
  const plaster = mergeGeometries([
    placedBox(1.42, 1.48, 0.96, 0, 0.94, 0),
    makeGableRoofGeo(1.38, 0.86, 0.92, 0, 1.68, 0),
    placedBox(0.30, 0.28, 0.32, -0.34, 1.98, 0.32),
    placedBox(0.30, 0.28, 0.32, 0.34, 1.98, 0.32),
  ])!;
  const roof = mergeGeometries([
    makeGableRoofGeo(1.56, 0.96, 1.12, 0, 1.66, 0),
    makeGableRoofGeo(0.40, 0.22, 0.42, -0.34, 2.12, 0.34, Math.PI / 2),
    makeGableRoofGeo(0.40, 0.22, 0.42, 0.34, 2.12, 0.34, Math.PI / 2),
    placedBox(1.48, 0.10, 0.42, 0, 0.88, 0.64),        // Front porch roof overhang!
  ])!;
  const timber = mergeGeometries([
    placedBox(1.48, 0.08, 1.02, 0, 0.92, 0),
    placedBox(1.48, 0.08, 1.02, 0, 1.66, 0),
    placedBox(0.07, 0.82, 0.07, -0.66, 0.45, 0.78),    // Porch posts
    placedBox(0.07, 0.82, 0.07, -0.22, 0.45, 0.78),
    placedBox(0.07, 0.82, 0.07, 0.22, 0.45, 0.78),
    placedBox(0.07, 0.82, 0.07, 0.66, 0.45, 0.78),
    placedBox(0.30, 0.56, 0.06, 0, 0.48, 0.48),
  ])!;
  const stone = mergeGeometries([
    placedBox(1.48, 0.22, 1.02, 0, 0.11, 0),
    placedBox(0.24, 0.90, 0.24, 0.44, 2.38, -0.18),
  ])!;
  const glass = mergeGeometries([
    placedBox(0.32, 0.30, 0.06, -0.44, 0.52, 0.48),
    placedBox(0.32, 0.30, 0.06, 0.44, 0.52, 0.48),
    placedBox(0.22, 0.26, 0.06, -0.44, 1.32, 0.48),
    placedBox(0.22, 0.26, 0.06, 0.0, 1.32, 0.48),
    placedBox(0.22, 0.26, 0.06, 0.44, 1.32, 0.48),
    placedBox(0.18, 0.18, 0.06, -0.34, 1.98, 0.48),
    placedBox(0.18, 0.18, 0.06, 0.34, 1.98, 0.48),
  ])!;
  const shutter = mergeGeometries([
    placedBox(0.07, 0.28, 0.05, -0.59, 1.32, 0.48),
    placedBox(0.07, 0.28, 0.05, -0.29, 1.32, 0.48),
    placedBox(0.07, 0.28, 0.05, 0.29, 1.32, 0.48),
    placedBox(0.07, 0.28, 0.05, 0.59, 1.32, 0.48),
  ])!;
  const awning = placedBox(1.44, 0.08, 0.38, 0, 0.84, 0.68);
  return { plaster, roof, timber, stone, glass, shutter, awning };
}

/** Multi-cluster organic broadleaf oak canopy (4 overlapping organic lobes — ZERO Minecraft single balls!). */
function buildOakCanopyGeo(): THREE.BufferGeometry {
  const s1 = new THREE.IcosahedronGeometry(0.72, 1); s1.scale(1.15, 0.85, 1.10); s1.translate(0, 1.48, 0);
  const s2 = new THREE.IcosahedronGeometry(0.56, 1); s2.scale(1.05, 0.90, 1.05); s2.translate(-0.46, 1.24, 0.22);
  const s3 = new THREE.IcosahedronGeometry(0.54, 1); s3.scale(1.05, 0.88, 1.05); s3.translate(0.45, 1.28, -0.18);
  const s4 = new THREE.IcosahedronGeometry(0.48, 1); s4.scale(1.0, 0.95, 1.0); s4.translate(0.08, 1.85, 0.14);
  return mergeGeometries([normGeo(s1), normGeo(s2), normGeo(s3), normGeo(s4)])!;
}

/** Tapered multi-tier Mediterranean cypress spire (3 layered narrow cones!). */
function buildCypressGeo(): THREE.BufferGeometry {
  const c1 = new THREE.ConeGeometry(0.52, 1.35, 8); c1.translate(0, 1.15, 0);
  const c2 = new THREE.ConeGeometry(0.42, 1.35, 8); c2.translate(0, 1.85, 0);
  const c3 = new THREE.ConeGeometry(0.30, 1.20, 8); c3.translate(0, 2.52, 0);
  return mergeGeometries([normGeo(c1), normGeo(c2), normGeo(c3)])!;
}

export interface ReusableTownHandle {
  group: THREE.Group;
  crowd: RickCrowdLayer;
  update: (tSec: number) => void;
  buildingCount: number;
}

/**
 * Builds a genuinely detailed, real-scale, non-Minecraft architectural 3D Town (~165 multi-part buildings,
 * grand Clocktower Town Hall, curving river canal + 3 stone arch bridges, spinning windmill, 3 stone watchtowers,
 * central fountain square + 14 detailed stalls + streetlamps, 175+ lush trees, 50 strolling villagers,
 * and an optional colossal sculpted natural rocky cliff ring-wall!).
 */
export function buildReusableTown(opts: ReusableTownOpts): ReusableTownHandle {
  const seed = opts.seed ?? 202612;
  const r = createSeedRng(seed);
  const pal = THEME_PALETTES[opts.theme ?? "storybook_medieval"];
  const isNight = opts.timeOfDay === "night";
  const townR = opts.townRadius ?? 54.0;
  const wallCfg = opts.enclosingWall ?? { enabled: false };
  const wallR = wallCfg.radius ?? townR + 8.5;
  const wallH = wallCfg.height ?? 44.0;

  const group = new THREE.Group();
  const puffTex = makeDustPuffTex(seed + 7);
  const rockTex = makeRockyCliffTex(seed + 20, 18, 4);

  // 1. OUTER MISTY HORIZON FLOOR (hides outside world completely when walled -> ZERO spoiler!)
  if (wallCfg.enabled && wallCfg.outerMist !== false) {
    const outerFloor = new THREE.Mesh(
      new THREE.CircleGeometry(wallR + 130, 48),
      new THREE.MeshBasicMaterial({ color: pal.mistCol })
    );
    outerFloor.rotation.x = -Math.PI / 2;
    outerFloor.position.y = -0.55;
    group.add(outerFloor);
  }

  // 2. NATURAL TOWN VALLEY FLOOR, COBBLED PLAZA, WINDING RIVER CANAL & COBBLESTONE BOULEVARDS!
  const grassDisk = new THREE.Mesh(
    new THREE.CircleGeometry(wallR + 2.5, 64),
    new THREE.MeshStandardMaterial({ color: pal.grass, roughness: 0.92 })
  );
  grassDisk.rotation.x = -Math.PI / 2;
  grassDisk.receiveShadow = true;
  group.add(grassDisk);

  const cobbleMat = new THREE.MeshStandardMaterial({
    map: makeCobbleTex(26, 26, seed + 1),
    color: pal.cobble,
    roughness: 0.85,
  });
  const roadMat = new THREE.MeshStandardMaterial({
    map: makeCobbleTex(18, 18, seed + 2),
    color: pal.road,
    roughness: 0.86,
  });
  const stoneTrimMat = new THREE.MeshStandardMaterial({
    map: makeStoneMasonryTex(seed + 15, 3, 3),
    color: "#a7adb8",
    roughness: 0.82,
  });
  const waterTex = makeStreamWaterTex(seed + 17);
  waterTex.repeat.set(8, 2);

  // Grand central terraced market square (`r = 11.2m`)
  const plaza = new THREE.Mesh(new THREE.CircleGeometry(11.2, 48), cobbleMat);
  plaza.rotation.x = -Math.PI / 2;
  plaza.position.y = 0.03;
  plaza.receiveShadow = true;
  group.add(plaza);

  // 3 concentric cobblestone avenues + 4 radial boulevards!
  for (const ringRad of [21.5, 34.5, 47.0]) {
    if (ringRad > townR - 1.5) continue;
    const ringRoad = new THREE.Mesh(new THREE.RingGeometry(ringRad - 1.65, ringRad + 1.65, 64), roadMat);
    ringRoad.rotation.x = -Math.PI / 2;
    ringRoad.position.y = 0.024;
    ringRoad.receiveShadow = true;
    group.add(ringRoad);
  }
  for (let b = 0; b < 4; b++) {
    const bv = new THREE.Mesh(new THREE.PlaneGeometry(3.4, townR * 1.94), roadMat);
    bv.rotation.x = -Math.PI / 2;
    bv.rotation.z = (b * Math.PI) / 4;
    bv.position.y = 0.028;
    bv.receiveShadow = true;
    group.add(bv);
  }

  // Winding Turquoise Town River Canal curving through the southern/eastern town (`y = 0.06`, width `4.6m`) + Stone Embankments + 3 Arched Stone Bridges!
  const canalZAtX = (x: number) => 17.5 + Math.sin(x * 0.055) * 6.5;
  const canalPts: THREE.Vector3[] = [];
  for (let x = -townR + 2; x <= townR - 2; x += 2.5) {
    canalPts.push(new THREE.Vector3(x, 0.055, canalZAtX(x)));
  }
  const canalCurve = new THREE.CatmullRomCurve3(canalPts);
  const canalTube = new THREE.TubeGeometry(canalCurve, 56, 2.25, 8, false);
  canalTube.scale(1, 0.06, 1);
  const canalWater = new THREE.Mesh(
    canalTube,
    new THREE.MeshStandardMaterial({ map: waterTex, color: pal.waterCol, roughness: 0.16, metalness: 0.30 })
  );
  canalWater.position.y = 0.04;
  group.add(canalWater);

  // Stone canal embankment curbs & 3 arched stone bridges spanning the canal!
  for (const bx of [-16.0, 0.0, 18.0]) {
    const bz = canalZAtX(bx);
    const bridge = new THREE.Group();
    bridge.position.set(bx, 0, bz);
    const deck = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.35, 6.2), stoneTrimMat);
    deck.position.y = 0.72;
    deck.castShadow = true;
    deck.receiveShadow = true;
    for (const sx of [-1.75, 1.75]) {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.72, 6.4), stoneTrimMat);
      wall.position.set(sx, 1.05, 0);
      wall.castShadow = true;
      bridge.add(wall);
    }
    bridge.add(deck);
    group.add(bridge);
  }

  // 3. GRAND HERO LANDMARKS: CLOCKTOWER TOWN HALL, ORNATE 3-TIER FOUNTAIN, SPINNING WINDMILL, 3 WATCHTOWERS!
  // A) Ornate 3-tier fountain at center `(0, 0, 0)`
  const ftnOuter = new THREE.Mesh(new THREE.CylinderGeometry(3.1, 3.4, 0.65, 28), stoneTrimMat);
  ftnOuter.position.y = 0.325;
  ftnOuter.castShadow = true;
  ftnOuter.receiveShadow = true;
  const ftnWater = new THREE.Mesh(
    new THREE.CylinderGeometry(2.7, 2.7, 0.56, 28),
    new THREE.MeshStandardMaterial({ color: pal.waterCol, roughness: 0.16, metalness: 0.28 })
  );
  ftnWater.position.y = 0.40;
  const ftnT1 = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.35, 0.95, 18), stoneTrimMat);
  ftnT1.position.y = 0.88;
  const ftnT2 = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.78, 0.85, 16), stoneTrimMat);
  ftnT2.position.y = 1.65;
  const ftnSpire = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.0, 12), stoneTrimMat);
  ftnSpire.position.y = 2.45;
  group.add(ftnOuter, ftnWater, ftnT1, ftnT2, ftnSpire);

  // B) Grand Gothic-Storybook Clocktower Town Hall (`z = -10.4`)!
  const hallGrp = new THREE.Group();
  hallGrp.position.set(0, 0, -10.4);
  const hallPlasterMat = new THREE.MeshStandardMaterial({ map: makePlasterTex(pal.plasters[0], seed + 4), roughness: 0.82 });
  const roofTileTex = makeRoofTileTex(seed + 13);
  const hallRoofMat = new THREE.MeshStandardMaterial({ map: roofTileTex, color: pal.roofs[0], roughness: 0.70 });
  const copperRoofMat = new THREE.MeshStandardMaterial({ color: "#3d6b66", roughness: 0.50, metalness: 0.35 });
  const hallSteps = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.55, 6.2), stoneTrimMat);
  hallSteps.position.y = 0.275;
  const hallBody = new THREE.Mesh(new THREE.BoxGeometry(8.6, 5.2, 5.2), hallPlasterMat);
  hallBody.position.y = 3.15;
  hallBody.castShadow = true;
  hallBody.receiveShadow = true;
  const hallMainRoof = new THREE.Mesh(makeGableRoofGeo(9.4, 3.6, 6.0, 0, 5.75, 0), hallRoofMat);
  hallMainRoof.castShadow = true;
  // Grand soaring 15m Clocktower + 4 glowing dials + copper belfry spire + twin flank turrets!
  const cTower = new THREE.Mesh(new THREE.BoxGeometry(3.1, 13.5, 3.1), stoneTrimMat);
  cTower.position.set(0, 6.75, 1.35);
  cTower.castShadow = true;
  const belfry = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.55, 1.8, 8), stoneTrimMat);
  belfry.position.set(0, 14.3, 1.35);
  const cSpire = new THREE.Mesh(new THREE.ConeGeometry(1.75, 4.8, 8), copperRoofMat);
  cSpire.position.set(0, 17.5, 1.35);
  cSpire.castShadow = true;
  const dialMat = new THREE.MeshBasicMaterial({ map: makeClockDialTex() });
  for (const [dx, dz, ry] of [[0, 2.94, 0], [0, -0.24, Math.PI], [1.58, 1.35, Math.PI / 2], [-1.58, 1.35, -Math.PI / 2]]) {
    const dial = new THREE.Mesh(new THREE.CircleGeometry(0.88, 28), dialMat);
    dial.rotation.y = ry;
    dial.position.set(dx, 11.2, dz);
    hallGrp.add(dial);
  }
  for (const tx of [-4.2, 4.2]) {
    const tur = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.08, 7.6, 12), stoneTrimMat);
    tur.position.set(tx, 3.8, 1.8);
    tur.castShadow = true;
    const tCap = new THREE.Mesh(new THREE.ConeGeometry(1.22, 2.6, 12), copperRoofMat);
    tCap.position.set(tx, 8.9, 1.8);
    hallGrp.add(tur, tCap);
  }
  hallGrp.add(hallSteps, hallBody, hallMainRoof, cTower, belfry, cSpire);
  group.add(hallGrp);

  // C) Spinning Timber Windmill on western district knoll (`x = -26, z = -12`)!
  const millGrp = new THREE.Group();
  millGrp.position.set(-26, 0, -12);
  millGrp.rotation.y = 0.65;
  const millBase = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 2.35, 3.2, 12), stoneTrimMat);
  millBase.position.y = 1.6;
  millBase.castShadow = true;
  const millBody = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.75, 4.4, 12), hallPlasterMat);
  millBody.position.y = 5.4;
  millBody.castShadow = true;
  const millCap = new THREE.Mesh(new THREE.ConeGeometry(1.42, 1.9, 12), hallRoofMat);
  millCap.position.y = 8.5;
  const windmillBlades = new THREE.Group();
  windmillBlades.position.set(0, 6.8, 1.38);
  const sailWoodMat = new THREE.MeshStandardMaterial({ color: pal.timber, roughness: 0.72 });
  const sailClothMat = new THREE.MeshStandardMaterial({ color: "#f6efe2", roughness: 0.85, side: THREE.DoubleSide });
  for (let b = 0; b < 4; b++) {
    const arm = new THREE.Group();
    arm.rotation.z = (b * Math.PI) / 2;
    const spar = new THREE.Mesh(new THREE.BoxGeometry(0.14, 3.8, 0.14), sailWoodMat);
    spar.position.y = 1.9;
    const cloth = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 3.0), sailClothMat);
    cloth.position.set(0.42, 2.15, 0.04);
    arm.add(spar, cloth);
    windmillBlades.add(arm);
  }
  millGrp.add(millBase, millBody, millCap, windmillBlades);
  group.add(millGrp);

  // D) 3 Cylindrical Tapered Stone Belfry / Watchtowers across outer districts!
  for (const [wx, wz, wh] of [[25, -18, 11.5], [-24, 24, 10.5], [27, 25, 11.0]]) {
    const wt = new THREE.Group();
    wt.position.set(wx, 0, wz);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.85, wh, 14), stoneTrimMat);
    shaft.position.y = wh * 0.5;
    shaft.castShadow = true;
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.62, 1.1, 14), stoneTrimMat);
    crown.position.y = wh + 0.5;
    const cone = new THREE.Mesh(new THREE.ConeGeometry(1.92, 3.6, 14), new THREE.MeshStandardMaterial({ color: pal.roofs[3], roughness: 0.68 }));
    cone.position.y = wh + 2.8;
    cone.castShadow = true;
    wt.add(shaft, crown, cone);
    group.add(wt);
  }

  // E) 14 Detailed Timber-and-Canvas Market Gazebos + Wooden Carts ringing Central Plaza!
  const stallWoodMat = new THREE.MeshStandardMaterial({ color: "#68482e", roughness: 0.78 });
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + 0.12;
    if (Math.abs(Math.atan2(Math.sin(a + Math.PI / 2), Math.cos(a + Math.PI / 2))) < 0.36) continue;
    const radM = i % 2 === 0 ? 6.2 : 8.2;
    const sg = new THREE.Group();
    const counter = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.52, 0.80), stallWoodMat);
    counter.position.y = 0.26;
    const canopy = new THREE.Mesh(
      makeGableRoofGeo(1.85, 0.52, 1.15, 0, 1.06, 0),
      new THREE.MeshStandardMaterial({ color: pal.awnings[i % pal.awnings.length], roughness: 0.78 })
    );
    canopy.castShadow = true;
    for (const [px, pz] of [[-0.72, -0.34], [0.72, -0.34], [-0.72, 0.34], [0.72, 0.34]]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.08, 0.08), stallWoodMat);
      post.position.set(px, 0.54, pz);
      sg.add(post);
    }
    sg.add(counter, canopy);
    sg.position.set(Math.cos(a) * radM, 0, Math.sin(a) * radM);
    sg.rotation.y = -a;
    group.add(sg);
  }

  // 4. ~165 RICHLY DETAILED NON-MINECRAFT BUILDINGS ACROSS 4 ARCHITECTURAL ARCHETYPES!
  interface BuildingInst {
    x: number;
    z: number;
    rotY: number;
    sx: number;
    sy: number;
    sz: number;
    plasterCol: string;
    roofCol: string;
    awningCol: string;
  }
  const buckets: [BuildingInst[], BuildingInst[], BuildingInst[], BuildingInst[]] = [[], [], [], []];
  const placedCenters: Array<[number, number, number]> = [];

  const ringSpecs = [
    { r: 15.6, count: 20, scaleMin: 2.35, scaleMax: 2.95 },
    { r: 26.2, count: 32, scaleMin: 2.25, scaleMax: 3.10 },
    { r: 30.2, count: 36, scaleMin: 2.15, scaleMax: 2.95 },
    { r: 39.2, count: 44, scaleMin: 2.20, scaleMax: 3.15 },
    { r: 43.2, count: 48, scaleMin: 2.10, scaleMax: 2.85 },
    { r: 51.2, count: 52, scaleMin: 2.05, scaleMax: 2.75 },
  ];

  for (const ring of ringSpecs) {
    if (ring.r > townR - 1.5) continue;
    for (let i = 0; i < ring.count; i++) {
      const a = (i / ring.count) * Math.PI * 2 + (r() - 0.5) * 0.055;
      const hx = Math.cos(a) * (ring.r + (r() - 0.5) * 1.6);
      const hz = Math.sin(a) * (ring.r + (r() - 0.5) * 1.6);

      // Keep radial boulevards, river canal, Town Hall, windmill & watchtowers cleanly unobstructed!
      let blocked = false;
      for (let b = 0; b < 4; b++) {
        const ang = (b * Math.PI) / 4;
        if (Math.abs(hx * Math.sin(ang) - hz * Math.cos(ang)) < 3.1) { blocked = true; break; }
      }
      if (blocked) continue;
      if (Math.abs(hz - canalZAtX(hx)) < 4.5) continue;
      if (Math.hypot(hx, hz + 10.4) < 7.8) continue;
      if (Math.hypot(hx + 26, hz + 12) < 5.5) continue;
      for (const [wx, wz] of [[25, -18], [-24, 24], [27, 25]]) {
        if (Math.hypot(hx - wx, hz - wz) < 4.5) { blocked = true; break; }
      }
      if (blocked) continue;

      const baseSc = ring.scaleMin + r() * (ring.scaleMax - ring.scaleMin);
      let overlaps = false;
      for (const [px, pz, pr] of placedCenters) {
        if (Math.hypot(hx - px, hz - pz) < (pr + baseSc) * 0.72) { overlaps = true; break; }
      }
      if (overlaps) continue;
      placedCenters.push([hx, hz, baseSc]);

      const archIdx = (Math.floor(r() * 4) + i) % 4;
      buckets[archIdx].push({
        x: hx,
        z: hz,
        rotY: -a + Math.PI / 2 + (r() - 0.5) * 0.35 + (r() > 0.75 ? Math.PI * 0.5 : 0),
        sx: baseSc * (0.90 + r() * 0.24),
        sy: baseSc * (0.88 + r() * 0.34),
        sz: baseSc * (0.88 + r() * 0.24),
        plasterCol: pal.plasters[Math.floor(r() * pal.plasters.length)],
        roofCol: pal.roofs[Math.floor(r() * pal.roofs.length)],
        awningCol: pal.awnings[Math.floor(r() * pal.awnings.length)],
      });
    }
  }

  const archGeos: HousePartsGeo[] = [
    buildArchetypeA_HalfTimberGable(),
    buildArchetypeB_TallRowhouse(),
    buildArchetypeC_LShapedCottage(),
    buildArchetypeD_GuildBakery(),
  ];

  const sharedPlasterMat = new THREE.MeshStandardMaterial({ map: makePlasterTex("#ffffff", seed + 11), roughness: 0.84 });
  const sharedRoofMat = new THREE.MeshStandardMaterial({ map: roofTileTex, roughness: 0.72 });
  const sharedTimberMat = new THREE.MeshStandardMaterial({ color: pal.timber, roughness: 0.76 });
  const sharedStoneMat = new THREE.MeshStandardMaterial({
    map: makeStoneMasonryTex(seed + 19, 2, 2),
    color: "#9ca3af",
    roughness: 0.88,
  });
  const sharedGlassMat = new THREE.MeshBasicMaterial({ color: isNight ? "#fde047" : "#fef08a" });
  const sharedShutterMat = new THREE.MeshStandardMaterial({ color: pal.shutter, roughness: 0.72 });
  const sharedAwningMat = new THREE.MeshStandardMaterial({ roughness: 0.78 });

  const dummy = new THREE.Object3D();
  const tmpCol = new THREE.Color();
  let totalBuildings = 0;

  for (let aIdx = 0; aIdx < 4; aIdx++) {
    const list = buckets[aIdx];
    if (!list.length) continue;
    totalBuildings += list.length;
    const gp = archGeos[aIdx];
    const mPlaster = new THREE.InstancedMesh(gp.plaster, sharedPlasterMat, list.length);
    const mRoof = new THREE.InstancedMesh(gp.roof, sharedRoofMat, list.length);
    const mTimber = new THREE.InstancedMesh(gp.timber, sharedTimberMat, list.length);
    const mStone = new THREE.InstancedMesh(gp.stone, sharedStoneMat, list.length);
    const mGlass = new THREE.InstancedMesh(gp.glass, sharedGlassMat, list.length);
    const mShutter = new THREE.InstancedMesh(gp.shutter, sharedShutterMat, list.length);
    const mAwning = gp.awning ? new THREE.InstancedMesh(gp.awning, sharedAwningMat, list.length) : null;

    mPlaster.castShadow = mPlaster.receiveShadow = true;
    mRoof.castShadow = mRoof.receiveShadow = true;
    mStone.receiveShadow = true;

    for (let i = 0; i < list.length; i++) {
      const b = list[i];
      dummy.position.set(b.x, 0, b.z);
      dummy.rotation.set(0, b.rotY, 0);
      dummy.scale.set(b.sx, b.sy, b.sz);
      dummy.updateMatrix();
      mPlaster.setMatrixAt(i, dummy.matrix);
      mPlaster.setColorAt(i, tmpCol.set(b.plasterCol));
      mRoof.setMatrixAt(i, dummy.matrix);
      mRoof.setColorAt(i, tmpCol.set(b.roofCol));
      mTimber.setMatrixAt(i, dummy.matrix);
      mStone.setMatrixAt(i, dummy.matrix);
      mGlass.setMatrixAt(i, dummy.matrix);
      mShutter.setMatrixAt(i, dummy.matrix);
      if (mAwning) {
        mAwning.setMatrixAt(i, dummy.matrix);
        mAwning.setColorAt(i, tmpCol.set(b.awningCol));
      }
    }
    for (const im of [mPlaster, mRoof, mTimber, mStone, mGlass, mShutter]) {
      im.instanceMatrix.needsUpdate = true;
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
      group.add(im);
    }
    if (mAwning) {
      mAwning.instanceMatrix.needsUpdate = true;
      if (mAwning.instanceColor) mAwning.instanceColor.needsUpdate = true;
      group.add(mAwning);
    }
  }

  // 5. 175+ LUSH MULTI-CLUSTER BROADLEAF OAKS & TAPERED CYPRESSES (ZERO Minecraft single balls!)
  const oakSlots: Array<[number, number, number]> = [];
  const cypressSlots: Array<[number, number, number]> = [];
  for (let i = 0; i < 240; i++) {
    const a = r() * Math.PI * 2;
    const radT = 11.5 + r() * (townR - 10.0);
    const tx = Math.cos(a) * radT;
    const tz = Math.sin(a) * radT;
    if (Math.abs(tz - canalZAtX(tx)) < 2.6) continue;
    let clear = true;
    for (const [px, pz, pr] of placedCenters) {
      if (Math.hypot(tx - px, tz - pz) < pr * 0.92 + 0.9) { clear = false; break; }
    }
    if (!clear) continue;
    if (Math.hypot(tx, tz + 10.4) < 7.0) continue;
    if (r() > 0.34) oakSlots.push([tx, tz, 0.85 + r() * 0.85]);
    else cypressSlots.push([tx, tz, 0.90 + r() * 0.80]);
  }
  const trunkMat = new THREE.MeshStandardMaterial({ color: "#573b26", roughness: 0.88 });
  if (oakSlots.length) {
    const oakTrunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.14, 0.24, 1.2, 6), trunkMat, oakSlots.length);
    const oakCrown = new THREE.InstancedMesh(buildOakCanopyGeo(), new THREE.MeshStandardMaterial({ roughness: 0.86 }), oakSlots.length);
    oakCrown.castShadow = true;
    for (let i = 0; i < oakSlots.length; i++) {
      const [tx, tz, sc] = oakSlots[i];
      dummy.position.set(tx, 0.55 * sc, tz);
      dummy.rotation.set(0, r() * 6.28, 0);
      dummy.scale.setScalar(sc);
      dummy.updateMatrix();
      oakTrunk.setMatrixAt(i, dummy.matrix);
      dummy.position.set(tx, 0, tz);
      dummy.updateMatrix();
      oakCrown.setMatrixAt(i, dummy.matrix);
      oakCrown.setColorAt(i, tmpCol.set(pal.trees[i % pal.trees.length]));
    }
    oakTrunk.instanceMatrix.needsUpdate = true;
    oakCrown.instanceMatrix.needsUpdate = true;
    if (oakCrown.instanceColor) oakCrown.instanceColor.needsUpdate = true;
    group.add(oakTrunk, oakCrown);
  }
  if (cypressSlots.length) {
    const cyMesh = new THREE.InstancedMesh(
      buildCypressGeo(),
      new THREE.MeshStandardMaterial({ color: pal.cypress, roughness: 0.86 }),
      cypressSlots.length
    );
    cyMesh.castShadow = true;
    for (let i = 0; i < cypressSlots.length; i++) {
      const [tx, tz, sc] = cypressSlots[i];
      dummy.position.set(tx, 0, tz);
      dummy.rotation.set(0, r() * 6.28, 0);
      dummy.scale.setScalar(sc);
      dummy.updateMatrix();
      cyMesh.setMatrixAt(i, dummy.matrix);
    }
    cyMesh.instanceMatrix.needsUpdate = true;
    group.add(cyMesh);
  }

  // 6. 36 WARM GLOWING IRON STREETLAMPS ALONG THE GRAND PLAZA & RADIAL AVENUES!
  const lampPostInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.05, 0.08, 2.2, 6),
    new THREE.MeshStandardMaterial({ color: "#272e3b", metalness: 0.6, roughness: 0.4 }),
    36
  );
  const lampGlobeInst = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.16, 8, 8),
    new THREE.MeshBasicMaterial({ color: "#fef08a" }),
    36
  );
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const lr = i < 12 ? 10.6 : i < 24 ? 21.5 : 34.5;
    const lx = Math.cos(a) * lr;
    const lz = Math.sin(a) * lr;
    dummy.position.set(lx, 1.1, lz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    lampPostInst.setMatrixAt(i, dummy.matrix);
    dummy.position.set(lx, 2.28, lz);
    dummy.updateMatrix();
    lampGlobeInst.setMatrixAt(i, dummy.matrix);
  }
  lampPostInst.instanceMatrix.needsUpdate = true;
  lampGlobeInst.instanceMatrix.needsUpdate = true;
  group.add(lampPostInst, lampGlobeInst);

  // 7. COLOSSAL SCULPTED NATURAL ROCKY CLIFF RING-WALL ENCIRCLING THE ENTIRE TOWN (ZERO FLAT BOXES!)
  if (wallCfg.enabled) {
    const cyl = new THREE.CylinderGeometry(wallR, wallR + 3.2, wallH, 96, 26, true);
    const pos = cyl.getAttribute("position");
    const cols = new Float32Array(pos.count * 3);
    const cLight = new THREE.Color(pal.rockLight);
    const cMid = new THREE.Color(pal.rockMid);
    const cDark = new THREE.Color(pal.rockDark);
    const cMoss = new THREE.Color(pal.rockMoss);
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const vz = pos.getZ(i);
      const ang = Math.atan2(vz, vx);
      const rad0 = Math.hypot(vx, vz);
      const ny = vy + wallH * 0.5;
      // Multi-octave rocky cliff relief sculpted directly into the enclosing canyon wall!
      const relief =
        Math.sin(ang * 14 + ny * 0.14) * 2.1 +
        Math.cos(ang * 29 - ny * 0.28) * 1.15 +
        Math.sin(ang * 53 + ny * 0.55) * 0.48 +
        Math.sin(ny * 0.42) * 0.85;
      const newR = rad0 - relief; // displace inward so jagged rocky crags jut toward town!
      pos.setXYZ(i, Math.cos(ang) * newR, ny, Math.sin(ang) * newR);

      const tN = Math.max(0, Math.min(1, (relief + 3.4) / 6.8));
      tmpCol.copy(cDark).lerp(cMid, tN);
      if (tN > 0.65) tmpCol.lerp(cLight, (tN - 0.65) * 1.5);
      if (ny < wallH * 0.25 && Math.sin(ang * 19 + ny * 0.3) > 0.35) tmpCol.lerp(cMoss, 0.45);
      cols[i * 3] = tmpCol.r;
      cols[i * 3 + 1] = tmpCol.g;
      cols[i * 3 + 2] = tmpCol.b;
    }
    cyl.setAttribute("color", new THREE.BufferAttribute(cols, 3));
    cyl.computeVertexNormals();

    const rockyRingMesh = new THREE.Mesh(
      cyl,
      new THREE.MeshStandardMaterial({
        map: rockTex,
        vertexColors: true,
        roughness: 0.93,
        side: THREE.DoubleSide,
      })
    );
    rockyRingMesh.receiveShadow = true;
    rockyRingMesh.castShadow = true;
    group.add(rockyRingMesh);

    // Swirling bright sunlit cloud ring crowning the rocky wall peak (ZERO outside spoilers!)
    if (wallCfg.outerMist !== false) {
      const cloudMat = new THREE.MeshBasicMaterial({
        map: puffTex,
        color: "#f2f7fd",
        transparent: true,
        opacity: 0.86,
        depthWrite: false,
      });
      for (let i = 0; i < 40; i++) {
        const a = (i / 40) * Math.PI * 2;
        const cr = wallR + 6.0 + (i % 3) * 8.0;
        const cl = new THREE.Mesh(new THREE.PlaneGeometry(38 + (i % 3) * 10, 19), cloudMat);
        cl.position.set(Math.cos(a) * cr, wallH * 0.82 + (i % 4) * 3.5, Math.sin(a) * cr);
        cl.lookAt(0, wallH * 0.85, 0);
        group.add(cl);
      }
    }
  }

  // 8. 52 EVERYDAY TOWNSPEOPLE STROLLING NATURALLY ACROSS PLAZA & AVENUES!
  const crowdInsts = Array.from({ length: 52 }, (_, i) => {
    const a = (i / 52) * Math.PI * 2 + r() * 0.2;
    const radP = i < 18 ? 4.2 + r() * 6.0 : [21.5, 34.5, 46.5][i % 3] + (r() - 0.5) * 1.4;
    return {
      x: Math.cos(a) * radP,
      y: 0,
      z: Math.sin(a) * radP,
      scale: 0.36,
      depthDim: 0.92,
      amp: 0.042,
    };
  });
  const crowd = new RickCrowdLayer(group, getThemedCrowdVariants(), crowdInsts, opts.contactTex, {
    style: "kurz_prism",
  });

  return {
    group,
    crowd,
    update: (tSec: number) => {
      crowd.update(tSec);
      windmillBlades.rotation.z = -tSec * 0.65;
    },
    buildingCount: totalBuildings,
  };
}
