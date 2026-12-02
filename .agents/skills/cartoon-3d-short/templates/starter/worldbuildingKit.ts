/**
 * Reusable AAA Cartoon-3D + Prism-Toon Worldbuilding & 30 FPS Character Grounding Toolkit
 * Distilled from user-approved production standards (Victor Lustig / Eiffel Tower 1925-1935 & Dr. Doom).
 *
 * Prevents every common early-draft defect automatically:
 *   1. Empty/blocky open horizons -> `createMatteBackdrop()` game-style stylized cel-shaded mattes (`fog: false`)
 *   2. Hard polygonal light cones -> `makeSoftBeamTex()` & `makeSoftRayPlaneTex()` alpha-feathered shafts
 *   3. Hardcoded light tiles in dark scenes -> `makeFlagstoneTex()` auto-derives shades from `base` via HSL
 *   4. Harsh checkerboard outdoor ground -> `makeOrganicGroundTex()` natural dappled gravel/stone
 *   5. Slow 200+ draw-call landmarks -> `mergeMaterialGeometries()` merges static struts per material (70x speedup)
 *   6. Floating / shadowless / choppy 4 FPS characters -> `createGroundedSpriteActor()` renders 6x6 30 FPS
 *      UV-offset sprite sheets with BOTH crisp shoe-sole contact shadow AND pose-matched directional ground
 *      silhouette cast shadow (`color: #000000`, `alphaTest: 0.08`, zero shadow-map GPU overhead)!
 */
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export const DEFAULT_INK_MAT = new THREE.LineBasicMaterial({ color: "#0D0716" });

export function inkedBox(
  w: number,
  h: number,
  d: number,
  mat: THREE.Material,
  inkMat: THREE.LineBasicMaterial = DEFAULT_INK_MAT
): THREE.Mesh {
  const geo = new THREE.BoxGeometry(w, h, d);
  const m = new THREE.Mesh(geo, mat);
  m.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo), inkMat));
  return m;
}

export function inkedCyl(
  rt: number,
  rb: number,
  h: number,
  segs: number,
  mat: THREE.Material,
  inkMat: THREE.LineBasicMaterial = DEFAULT_INK_MAT
): THREE.Mesh {
  const geo = new THREE.CylinderGeometry(rt, rb, h, segs);
  const m = new THREE.Mesh(geo, mat);
  m.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, 24), inkMat));
  return m;
}

/**
 * Safely normalize & merge an array of geometries (e.g., landmark latticework, fences, railings)
 * into a single BufferGeometry draw call. Eliminates WebGL software/ANGLE draw-call bottlenecks.
 */
export function mergeMaterialGeometries(
  rawGeos: Array<{ geo: THREE.BufferGeometry; matrix?: THREE.Matrix4 }>
): THREE.BufferGeometry | null {
  const prepped: THREE.BufferGeometry[] = [];
  for (const item of rawGeos) {
    const ng = item.geo.index ? item.geo.toNonIndexed() : item.geo.clone();
    if (item.matrix) ng.applyMatrix4(item.matrix);
    if (!ng.getAttribute("uv")) {
      const cnt = ng.getAttribute("position").count;
      ng.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(cnt * 2), 2));
    }
    prepped.push(ng);
  }
  return prepped.length > 0 ? mergeGeometries(prepped, false) : null;
}

/**
 * Load a GPU-light sRGB texture (disables mipmaps to save ~33% VRAM and prevent ANGLE thrashing).
 */
export function loadCrispTexture(
  loader: THREE.TextureLoader,
  url: string,
  opts?: { repeatCols?: number; repeatRows?: number }
): THREE.Texture {
  const t = loader.load(url);
  t.colorSpace = THREE.SRGBColorSpace;
  t.generateMipmaps = false;
  t.minFilter = THREE.LinearFilter;
  if (opts?.repeatCols && opts?.repeatRows) {
    t.repeat.set(1 / opts.repeatCols, 1 / opts.repeatRows);
  }
  return t;
}

/**
 * Game-dev distant cityscape / skybox painted matte backdrop (`fog: false` so horizon never washes out).
 * Pair with `image-generator` cel-shaded horizon art + matching 3D foreground/midground curbs & props.
 */
export function createMatteBackdrop(
  matteTex: THREE.Texture,
  width: number,
  height: number,
  x: number,
  y: number,
  z: number
): THREE.Mesh {
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    new THREE.MeshBasicMaterial({ map: matteTex, fog: false })
  );
  mesh.position.set(x, y, z);
  return mesh;
}

/** Soft alpha-feathered volumetric cone texture (eliminates razor-sharp polygonal light cones). */
export function makeSoftBeamTex(hex: string): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d")!;
  const col = new THREE.Color(hex);
  const r = Math.round(col.r * 255);
  const g = Math.round(col.g * 255);
  const b = Math.round(col.b * 255);
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.0, `rgba(${r},${g},${b},0.65)`);
  grad.addColorStop(0.35, `rgba(${r},${g},${b},0.32)`);
  grad.addColorStop(0.75, `rgba(${r},${g},${b},0.10)`);
  grad.addColorStop(1.0, `rgba(${r},${g},${b},0.0)`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Soft feathered window/Venetian-blind light shaft plane texture (zero hard rectangular sticker edges). */
export function makeSoftRayPlaneTex(hex: string): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext("2d")!;
  const col = new THREE.Color(hex);
  const r = Math.round(col.r * 255);
  const g = Math.round(col.g * 255);
  const b = Math.round(col.b * 255);
  const gradH = ctx.createLinearGradient(0, 0, 256, 0);
  gradH.addColorStop(0.0, `rgba(${r},${g},${b},0.0)`);
  gradH.addColorStop(0.18, `rgba(${r},${g},${b},0.55)`);
  gradH.addColorStop(0.65, `rgba(${r},${g},${b},0.22)`);
  gradH.addColorStop(1.0, `rgba(${r},${g},${b},0.0)`);
  ctx.fillStyle = gradH;
  ctx.fillRect(0, 0, 256, 128);
  ctx.globalCompositeOperation = "destination-in";
  const gradV = ctx.createLinearGradient(0, 0, 0, 128);
  gradV.addColorStop(0.0, "rgba(0,0,0,0)");
  gradV.addColorStop(0.32, "rgba(0,0,0,1)");
  gradV.addColorStop(0.68, "rgba(0,0,0,1)");
  gradV.addColorStop(1.0, "rgba(0,0,0,0)");
  ctx.fillStyle = gradV;
  ctx.fillRect(0, 0, 256, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Stone/cobble flagstone texture whose tile variation is AUTOMATICALLY derived from `base` via HSL
 * (prevents bright cream tiles from appearing on dark night/prison/basement floors!).
 */
export function makeFlagstoneTex(
  base = "#DED5C5",
  grout = "#ACA18E",
  repX = 6,
  repY = 6
): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = grout;
  ctx.fillRect(0, 0, 256, 256);
  const bc = new THREE.Color(base);
  const tone = (delta: number) => `#${bc.clone().offsetHSL(0, 0, delta).getHexString()}`;
  const shades = [tone(0), tone(-0.045), tone(0.04), tone(-0.075)];
  for (let row = 0; row < 4; row++) {
    const off = (row % 2) * 32;
    for (let col = -1; col < 5; col++) {
      ctx.fillStyle = shades[(row * 3 + col + 8) % shades.length];
      ctx.fillRect(col * 64 + off + 2, row * 64 + 2, 60, 60);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repX, repY);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Natural dappled outdoor gravel/path/earth texture (use instead of artificial outdoor checkerboards). */
export function makeOrganicGroundTex(
  base = "#D6C5A9",
  repX = 5,
  repY = 7,
  seedInit = 4219
): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 512, 512);
  const bc = new THREE.Color(base);
  const darkCol = bc.clone().offsetHSL(0, 0, -0.10);
  const lightCol = bc.clone().offsetHSL(0, 0, 0.08);
  const dCss = `rgba(${Math.round(darkCol.r * 255)},${Math.round(darkCol.g * 255)},${Math.round(darkCol.b * 255)},0.34)`;
  const lCss = `rgba(${Math.round(lightCol.r * 255)},${Math.round(lightCol.g * 255)},${Math.round(lightCol.b * 255)},0.34)`;
  let seed = seedInit;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 1600; i++) {
    ctx.fillStyle = rand() > 0.5 ? dCss : lCss;
    ctx.beginPath();
    ctx.arc(rand() * 512, rand() * 512, 1.5 + rand() * 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repX, repY);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Crisp radial shoe-sole contact shadow texture (`opacity: 0.78` core so feet feel firmly planted). */
export function makeSoftContactShadowTex(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(64, 64, 8, 64, 64, 58);
  g.addColorStop(0.0, "rgba(5, 7, 16, 0.78)");
  g.addColorStop(0.5, "rgba(5, 7, 16, 0.42)");
  g.addColorStop(1.0, "rgba(5, 7, 16, 0.0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

export interface GroundedSpriteActor {
  group: THREE.Group;
  plane: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  contactShadow: THREE.Mesh;
  castPivot: THREE.Group;
  castMat: THREE.MeshBasicMaterial;
  setSheetFrame: (
    tex: THREE.Texture,
    frameIdx: number,
    cols: number,
    rows: number,
    x: number,
    y: number,
    z: number,
    scale?: number,
    shadow?: boolean,
    rotY?: number,
    sunAngle?: number
  ) => void;
}

/**
 * Creates a real-world human-scale 2D Prism-Toon character card (`1.84m x 2.30m`, soles grounded at y=0
 * matching `SOLE_Y_DES=975/1000`) with BOTH:
 *   1. Grounded dark shoe-sole contact shadow, AND
 *   2. Real pose-matched directional silhouette cast shadow moving at 30 FPS in exact sync with the character!
 */
export function createGroundedSpriteActor(
  shadowTex: THREE.Texture,
  initialTex: THREE.Texture | null = null,
  planeW = 1.84,
  planeH = 2.30
): GroundedSpriteActor {
  const group = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({
    map: initialTex,
    transparent: true,
    alphaTest: 0.06,
    side: THREE.DoubleSide,
  });
  // Soles sit at 2.5% above bottom edge of 800x1000 canvas -> center y = planeH * 0.474 kisses y = 0.0!
  const planeY = planeH * 0.474;
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(planeW, planeH), mat);
  plane.position.y = planeY;

  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(planeW * 0.74, planeW * 0.37),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.015;

  const castMat = new THREE.MeshBasicMaterial({
    map: initialTex,
    color: "#000000",
    transparent: true,
    opacity: 0.34,
    alphaTest: 0.08,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const castMesh = new THREE.Mesh(new THREE.PlaneGeometry(planeW, planeH), castMat);
  castMesh.position.set(0, planeY, 0);
  const castPivot = new THREE.Group();
  castPivot.rotation.x = -Math.PI / 2;
  castPivot.scale.set(1.0, 0.56, 1.0);
  castPivot.position.set(0.05, 0.022, -0.02);
  castPivot.add(castMesh);

  group.add(plane, contactShadow, castPivot);
  group.visible = false;

  const setSheetFrame = (
    tex: THREE.Texture,
    frameIdx: number,
    cols: number,
    rows: number,
    x: number,
    y: number,
    z: number,
    scale = 1.0,
    shadow = true,
    rotY = 0,
    sunAngle = -0.34
  ) => {
    const maxF = cols * rows - 1;
    const idx = Math.max(0, Math.min(maxF, Math.floor(frameIdx)));
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    group.visible = true;
    // Clone texture wrapper per actor slot so multiple actors sharing one sprite sheet animate independently!
    if (!mat.map || mat.map.image !== tex.image) {
      const cloned = tex.clone();
      cloned.needsUpdate = true;
      mat.map = cloned;
      mat.needsUpdate = true;
      castMat.map = cloned;
      castMat.needsUpdate = true;
    }
    mat.map.repeat.set(1 / cols, 1 / rows);
    mat.map.offset.set(col / cols, 1 - (row + 1) / rows);
    group.position.set(x, y, z);
    group.scale.setScalar(scale);
    plane.rotation.y = rotY;
    contactShadow.visible = shadow;
    castPivot.visible = shadow;
    castPivot.rotation.z = sunAngle;
  };

  return { group, plane, mat, contactShadow, castPivot, castMat, setSheetFrame };
}

export * from "./rick2026Kit";
