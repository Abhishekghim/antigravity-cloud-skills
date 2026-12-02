/**
 * Rick-2026 3D Worldbuilding, Natural PBR Textures, Wind-Swaying Foliage,
 * Harmonized 2D-in-3D Prism-Toon Actor Pool & Camera Grammar Toolkit.
 *
 * Distilled from our 10-Short 30 FPS @RicksClips3000 forensic study & 8-Director audit
 * and battle-tested in `farmer_maybe_full_rick_level.mp4` (62.88s, on1s=0.928, DOF=10.9x).
 *
 * Core Paradigm Shifts (Rick-2026 vs Legacy 2024 Comic-Ink):
 *   1. ZERO heavy black InkPass outlines on 3D geometry — ONLY 2D characters carry crisp plum ink!
 *   2. Naturalistic PBR-like sunlit world palette (`mean_sat ≈ 0.36-0.46`) so 2D cast pops effortlessly.
 *   3. Tactile 3D depth occlusion: GPU wind-swaying fine 3D grass needles, painted alpha oak-leaf canopies,
 *      and seamless sky-to-horizon panoramic matte cylinders (`fog: false`).
 *   4. Harmonized 2D-in-3D cards (`createHarmonizedCardMat` + `createRickActorSlot`):
 *      warm-key/cool-shade side lighting, ground bounce, sunset crown rim, per-slot `tex.clone()`
 *      (prevents UV collision when multiple actors share a sheet), AND live 30 FPS pose-matched ground shadows.
 *   5. Rick camera grammar: symmetric smootherstep `glide()`, 7-frame alternating `15 Hz` impact `kickAt()`,
 *      and `<EffectComposer multisampling={4}>` + `LensBlur` + `ToneMappingEffect(NEUTRAL)`.
 */
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export type V3 = [number, number, number];
export type RickLightMode = "day" | "overcast" | "golden";

// ---------------- MATH & CAMERA GRAMMAR ----------------

export const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const easeIO = (t: number): number => {
  const u = clamp01(t);
  return u * u * (3 - 2 * u);
};

/** Exact Rick-2026 symmetric smootherstep camera glide curve (zero robotic starts/stops). */
export const glide = (t: number): number => {
  const x = clamp01(t);
  return x * x * x * (x * (6 * x - 15) + 10);
};

/** Seamless 36-frame true 30 FPS sprite loop (`speed >= 0.90` — NEVER slow-mo or frozen!). */
export const loopF = (localF: number, speed = 1.0, offset = 0, total = 36): number =>
  (((localF * speed + offset) % total) + total) % total;

/** Snappy 1.0x one-shot reveal (`0..total-1`) looping animated follow-through `[tailStart..total-1]` — ZERO freezes! */
export const beatF = (localF: number, tailStart = 16, speed = 1.0, total = 36): number => {
  const f = Math.max(0, localF * speed);
  if (f < total) return f;
  const span = Math.max(4, total - tailStart);
  return tailStart + ((f - total) % span);
};

/** Deterministic seeded RNG (reproducible grass, leaves, rocks, textures across every Remotion worker). */
export const createSeedRng = (seed: number): (() => number) => {
  let s = (seed * 9301 + 49297) % 233280 || 1;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
};

/** Rick's 7-frame frame-alternating 15 Hz impact camera kick envelope (`kicks: [startFrame, strength][]`). */
export function kickAt(frame: number, kicks: ReadonlyArray<readonly [number, number]>): number {
  let a = 0;
  for (const [f0, g] of kicks) {
    const n = frame - f0;
    if (n >= 0 && n < 7) {
      a += g * (n % 2 ? -1 : 1) * Math.pow(1 - n / 7, 1.45);
    }
  }
  return a;
}

/** Apply `kickAt()` output to camera `look` and `roll` with FOV-scaled pixel amplitude. */
export function applyCameraKick(
  pos: V3,
  look: V3,
  fov: number,
  roll: number,
  k: number
): { look: V3; roll: number } {
  if (k === 0) return { look, roll };
  const dx = look[0] - pos[0];
  const dy = look[1] - pos[1];
  const dz = look[2] - pos[2];
  const L = Math.hypot(dx, dy, dz) || 1;
  const h = Math.hypot(dx, dz) || 1;
  const m = (3.4 / 640) * Math.tan((fov * Math.PI) / 360) * L * k;
  return {
    look: [look[0] - (dz / h) * m, look[1] + 0.65 * m, look[2] + (dx / h) * m],
    roll: roll + k * 0.0055,
  };
}

/** Merge an array of geometries safely (normalizes index/normals/UVs before `mergeGeometries`). */
export function mergeRickGeos(geos: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const prepped = geos.map((raw) => {
    const g = raw.index ? raw.toNonIndexed() : raw.clone();
    if (!g.getAttribute("normal")) g.computeVertexNormals();
    if (!g.getAttribute("uv")) {
      const cnt = g.getAttribute("position").count;
      g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(cnt * 2), 2));
    }
    return g;
  });
  return mergeGeometries(prepped, false);
}

/** Load a GPU-light sRGB texture or 6x6 sprite sheet (disables mipmaps to prevent ANGLE VRAM thrashing). */
export function loadCrispSheet(
  loader: THREE.TextureLoader,
  url: string,
  isSheet = true,
  cols = 6,
  rows = 6
): THREE.Texture {
  const t = loader.load(url);
  t.colorSpace = THREE.SRGBColorSpace;
  t.generateMipmaps = false;
  t.minFilter = THREE.LinearFilter;
  t.magFilter = THREE.LinearFilter;
  if (isSheet) t.repeat.set(1 / cols, 1 / rows);
  return t;
}

// ---------------- NATURAL RICK-2026 PROCEDURAL PBR TEXTURES ----------------

const makeCanvasTex = (
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D, r: () => number) => void,
  repeatX = 1,
  repeatY = 1,
  seed = 101
): THREE.CanvasTexture => {
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h;
  const ctx = cv.getContext("2d")!;
  draw(ctx, createSeedRng(seed));
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  return tex;
};

/** Natural sunlit olive meadow + optional soft sandy path (grounded Rick-2026 saturation ~0.38). */
export function makeNaturalMeadowTex(opts?: {
  baseOlive?: string;
  pathColor?: string;
  pathPoints?: Array<[number, number]>;
  worldSpan?: number;
  worldCenterX?: number;
  seed?: number;
}): THREE.CanvasTexture {
  const S = 1024;
  const baseOlive = opts?.baseOlive ?? "#768d4c";
  const span = opts?.worldSpan ?? 140;
  const cx = opts?.worldCenterX ?? 0;
  const tex = makeCanvasTex(
    S,
    S,
    (g, r) => {
      g.fillStyle = baseOlive;
      g.fillRect(0, 0, S, S);
      for (let i = 0; i < 100; i++) {
        const x = r() * S;
        const y = r() * S;
        const rad = 35 + r() * 115;
        const gr = g.createRadialGradient(x, y, 0, x, y, rad);
        const col =
          r() < 0.42
            ? "rgba(154, 170, 92, 0.34)"
            : r() < 0.75
            ? "rgba(92, 114, 58, 0.28)"
            : "rgba(176, 166, 108, 0.26)";
        gr.addColorStop(0, col);
        gr.addColorStop(1, "rgba(0,0,0,0)");
        g.fillStyle = gr;
        g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
      }
      for (let i = 0; i < 3600; i++) {
        g.fillStyle = r() < 0.5 ? "rgba(84, 106, 48, 0.20)" : "rgba(172, 184, 108, 0.22)";
        g.fillRect(r() * S, r() * S, 2 + r() * 3, 2 + r() * 4);
      }
      if (opts?.pathPoints && opts.pathPoints.length >= 2) {
        const toU = (wx: number) => ((wx - (cx - span * 0.5)) / span) * S;
        const toV = (wz: number) => ((wz + span * 0.5) / span) * S;
        const drawPath = (wPx: number, col: string) => {
          g.save();
          g.lineCap = "round";
          g.lineJoin = "round";
          g.strokeStyle = col;
          g.lineWidth = wPx;
          g.beginPath();
          opts.pathPoints!.forEach(([wx, wz], idx) => {
            if (idx === 0) g.moveTo(toU(wx), toV(wz));
            else g.lineTo(toU(wx), toV(wz));
          });
          g.stroke();
          g.restore();
        };
        drawPath(50, "rgba(176, 158, 122, 0.38)");
        drawPath(36, "rgba(192, 170, 134, 0.68)");
        drawPath(24, opts.pathColor ?? "rgba(204, 182, 146, 0.90)");
      }
    },
    1,
    1,
    opts?.seed ?? 777
  );
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

/** Sunlit weathered timber planks (airy natural wood patina — never dark muddy brown). */
export function makeWeatheredWoodTex(
  base = "#a88867",
  grainCol = "#7a5e44",
  repX = 1,
  repY = 1,
  seed = 202
): THREE.CanvasTexture {
  return makeCanvasTex(
    512,
    512,
    (g, r) => {
      const bc = new THREE.Color(base);
      const N = 8;
      const H = 512 / N;
      for (let i = 0; i < N; i++) {
        const y = i * H;
        const c = bc.clone().offsetHSL((r() - 0.5) * 0.02, (r() - 0.5) * 0.05, (r() - 0.5) * 0.08);
        g.fillStyle = "#" + c.getHexString();
        g.fillRect(0, y, 512, H);
        g.strokeStyle = grainCol;
        g.globalAlpha = 0.22;
        g.lineWidth = 2;
        for (let k = 0; k < 7; k++) {
          const gy = y + 6 + r() * (H - 12);
          g.beginPath();
          g.moveTo(0, gy);
          g.bezierCurveTo(170, gy + (r() - 0.5) * 6, 340, gy + (r() - 0.5) * 6, 512, gy);
          g.stroke();
        }
        g.globalAlpha = 1.0;
        g.fillStyle = "rgba(255, 244, 224, 0.18)";
        g.fillRect(0, y + 2, 512, 3);
        g.fillStyle = "rgba(62, 46, 32, 0.34)";
        g.fillRect(0, y + H - 3, 512, 3);
      }
    },
    repX,
    repY,
    seed
  );
}

/** Warm weathered plaster / stucco with subtle base ground dampness. */
export function makePlasterTex(base = "#e7dcc8", seed = 303): THREE.CanvasTexture {
  return makeCanvasTex(
    512,
    512,
    (g, r) => {
      g.fillStyle = base;
      g.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 65; i++) {
        const x = r() * 512;
        const y = r() * 512;
        const rad = 28 + r() * 85;
        const gr = g.createRadialGradient(x, y, 0, x, y, rad);
        gr.addColorStop(0, r() > 0.5 ? "rgba(255, 250, 238, 0.20)" : "rgba(168, 148, 122, 0.14)");
        gr.addColorStop(1, "rgba(0,0,0,0)");
        g.fillStyle = gr;
        g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
      }
      const bg = g.createLinearGradient(0, 390, 0, 512);
      bg.addColorStop(0, "rgba(136, 122, 98, 0)");
      bg.addColorStop(1, "rgba(136, 122, 98, 0.22)");
      g.fillStyle = bg;
      g.fillRect(0, 390, 512, 122);
    },
    1,
    1,
    seed
  );
}

/** Weathered terracotta, slate, or cedar roof shingles. */
export function makeShingleRoofTex(base = "#a6644d", seed = 404): THREE.CanvasTexture {
  return makeCanvasTex(
    512,
    512,
    (g, r) => {
      const bc = new THREE.Color(base);
      g.fillStyle = base;
      g.fillRect(0, 0, 512, 512);
      const rows = 12;
      const rh = 512 / rows;
      const cols = 10;
      const cw = 512 / cols;
      for (let row = 0; row < rows; row++) {
        const off = (row % 2) * (cw * 0.5);
        for (let col = -1; col <= cols; col++) {
          const x = col * cw + off;
          const y = row * rh;
          const c = bc.clone().offsetHSL((r() - 0.5) * 0.02, (r() - 0.5) * 0.05, (r() - 0.5) * 0.08);
          g.fillStyle = "#" + c.getHexString();
          g.fillRect(x + 1, y + 1, cw - 2, rh - 2);
          g.fillStyle = "rgba(255, 240, 224, 0.12)";
          g.fillRect(x + 2, y + 2, cw - 4, 3);
        }
        g.fillStyle = "rgba(62, 34, 26, 0.24)";
        g.fillRect(0, row * rh + rh - 4, 512, 4);
      }
    },
    2,
    2,
    seed
  );
}

/** Furrowed organic oak bark texture. */
export function makeBarkTex(seed = 505): THREE.CanvasTexture {
  return makeCanvasTex(
    256,
    512,
    (g, r) => {
      g.fillStyle = "#7a6452";
      g.fillRect(0, 0, 256, 512);
      for (let i = 0; i < 65; i++) {
        const x = r() * 256;
        g.strokeStyle = r() < 0.52 ? "rgba(64, 50, 40, 0.48)" : "rgba(154, 134, 114, 0.42)";
        g.lineWidth = 2 + r() * 5;
        g.beginPath();
        g.moveTo(x, 0);
        g.bezierCurveTo(x + (r() - 0.5) * 18, 170, x + (r() - 0.5) * 18, 340, x, 512);
        g.stroke();
      }
    },
    1,
    2,
    seed
  );
}

/** Painted stylized alpha oak-leaf cluster card (replaces plastic lollipop sphere trees!). */
export function makeOakLeafClusterTex(
  palette = ["#87a64c", "#749440", "#628236", "#53702e", "#95b258"],
  seed = 551
): THREE.CanvasTexture {
  const tex = makeCanvasTex(
    256,
    256,
    (g, r) => {
      g.clearRect(0, 0, 256, 256);
      for (let i = 0; i < 46; i++) {
        const ang = r() * Math.PI * 2;
        const dist = Math.sqrt(r()) * 84;
        const x = 128 + Math.cos(ang) * dist;
        const y = 128 + Math.sin(ang) * dist;
        const lw = 18 + r() * 18;
        const lh = 11 + r() * 11;
        const rot = ang + (r() - 0.5) * 1.2;
        const cIdx = y < 105 ? (r() < 0.5 ? 4 : 0) : y < 155 ? (r() < 0.5 ? 1 : 2) : 3;
        g.save();
        g.translate(x, y);
        g.rotate(rot);
        g.fillStyle = palette[cIdx % palette.length];
        g.beginPath();
        g.moveTo(-lw, 0);
        g.quadraticCurveTo(0, -lh * 1.15, lw, 0);
        g.quadraticCurveTo(0, lh * 1.15, -lw, 0);
        g.closePath();
        g.fill();
        g.strokeStyle = "rgba(220, 236, 154, 0.25)";
        g.lineWidth = 1.5;
        g.beginPath();
        g.moveTo(-lw * 0.65, 0);
        g.lineTo(lw * 0.65, 0);
        g.stroke();
        g.restore();
      }
    },
    1,
    1,
    seed
  );
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

/** Weathered fieldstone wall masonry. */
export function makeFieldstoneTex(repX = 2, repY = 1, seed = 606): THREE.CanvasTexture {
  return makeCanvasTex(
    512,
    512,
    (g, r) => {
      g.fillStyle = "#8a8376";
      g.fillRect(0, 0, 512, 512);
      const cols = ["#bcb4a4", "#ada697", "#c7bfb0", "#a29b8e", "#b5ad9e"];
      const rows = 8;
      const rh = 512 / rows;
      for (let row = 0; row < rows; row++) {
        let x = (row % 2) * -36;
        while (x < 512) {
          const w = 68 + r() * 54;
          g.fillStyle = cols[Math.floor(r() * cols.length)];
          g.beginPath();
          g.roundRect(x + 3, row * rh + 3, w - 6, rh - 6, 7);
          g.fill();
          g.fillStyle = "rgba(255, 252, 244, 0.18)";
          g.fillRect(x + 6, row * rh + 4, w - 12, 5);
          g.fillStyle = "rgba(68, 62, 54, 0.16)";
          g.fillRect(x + 6, row * rh + rh - 8, w - 12, 4);
          x += w;
        }
      }
    },
    repX,
    repY,
    seed
  );
}

/** Natural weathered village/city cobblestone street texture. */
export function makeCobbleTex(repX = 9, repY = 4, seed = 812): THREE.CanvasTexture {
  return makeCanvasTex(
    512,
    512,
    (g, r) => {
      g.fillStyle = "#8a8274";
      g.fillRect(0, 0, 512, 512);
      const cols = ["#b3ab9d", "#a69e90", "#bfb7a8", "#9c9488", "#b0a798"];
      const rows = 14;
      const rh = 512 / rows;
      for (let row = 0; row < rows; row++) {
        let x = (row % 2) * -22;
        while (x < 512) {
          const w = 36 + r() * 24;
          g.fillStyle = cols[Math.floor(r() * cols.length)];
          g.beginPath();
          g.roundRect(x + 2, row * rh + 2, w - 4, rh - 4, 6);
          g.fill();
          g.fillStyle = "rgba(255, 250, 240, 0.14)";
          g.fillRect(x + 4, row * rh + 3, w - 8, 3);
          x += w;
        }
      }
    },
    repX,
    repY,
    seed
  );
}

/** Natural sky-reflecting brook/river water (scroll `tex.offset.y` each frame). */
export function makeStreamWaterTex(seed = 707): THREE.CanvasTexture {
  return makeCanvasTex(
    512,
    512,
    (g, r) => {
      const gr = g.createLinearGradient(0, 0, 512, 0);
      gr.addColorStop(0, "#668ca0");
      gr.addColorStop(0.5, "#7fa4b6");
      gr.addColorStop(1, "#62889c");
      g.fillStyle = gr;
      g.fillRect(0, 0, 512, 512);
      g.lineCap = "round";
      for (let i = 0; i < 110; i++) {
        const x = r() * 512;
        const y = r() * 512;
        const len = 28 + r() * 72;
        g.strokeStyle = r() < 0.65 ? "rgba(228, 240, 246, 0.36)" : "rgba(68, 102, 118, 0.26)";
        g.lineWidth = 2 + r() * 3.2;
        g.beginPath();
        g.moveTo(x, y);
        g.quadraticCurveTo(x + (r() - 0.5) * 14, y + len * 0.5, x, y + len);
        g.stroke();
      }
      for (let i = 0; i < 45; i++) {
        g.fillStyle = "rgba(255, 252, 240, 0.55)";
        g.beginPath();
        g.ellipse(r() * 512, r() * 512, 2 + r() * 3.5, 8 + r() * 14, 0, 0, Math.PI * 2);
        g.fill();
      }
    },
    2,
    6,
    seed
  );
}

/** Soft dappled tree-canopy shadow projector texture. */
export function makeDappledCanopyShadowTex(seed = 808): THREE.CanvasTexture {
  const tex = makeCanvasTex(
    256,
    256,
    (g, r) => {
      g.clearRect(0, 0, 256, 256);
      const base = g.createRadialGradient(128, 128, 18, 128, 128, 118);
      base.addColorStop(0, "rgba(38, 50, 26, 0.34)");
      base.addColorStop(0.62, "rgba(38, 50, 26, 0.22)");
      base.addColorStop(1, "rgba(38, 50, 26, 0.0)");
      g.fillStyle = base;
      g.fillRect(0, 0, 256, 256);
      g.globalCompositeOperation = "destination-out";
      for (let i = 0; i < 30; i++) {
        const a = r() * Math.PI * 2;
        const rad = 16 + r() * 82;
        const x = 128 + Math.cos(a) * rad;
        const y = 128 + Math.sin(a) * rad;
        const sr = 6 + r() * 15;
        const sg = g.createRadialGradient(x, y, 0, x, y, sr);
        sg.addColorStop(0, "rgba(0,0,0,0.70)");
        sg.addColorStop(1, "rgba(0,0,0,0)");
        g.fillStyle = sg;
        g.fillRect(x - sr, y - sr, sr * 2, sr * 2);
      }
      g.globalCompositeOperation = "source-over";
    },
    1,
    1,
    seed
  );
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

/** Natural olive-tinted radial shoe-sole contact shadow (no stark black stickers on green grass). */
export function makeNaturalContactShadowTex(): THREE.CanvasTexture {
  const tex = makeCanvasTex(
    128,
    128,
    (g) => {
      const gr = g.createRadialGradient(64, 64, 8, 64, 64, 58);
      gr.addColorStop(0.0, "rgba(28, 32, 18, 0.68)");
      gr.addColorStop(0.5, "rgba(28, 32, 18, 0.32)");
      gr.addColorStop(1.0, "rgba(28, 32, 18, 0.0)");
      g.fillStyle = gr;
      g.fillRect(0, 0, 128, 128);
    },
    1,
    1,
    909
  );
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

/** Soft layered dusty hoof/footstep plume puff. */
export function makeDustPuffTex(seed = 991): THREE.CanvasTexture {
  const tex = makeCanvasTex(
    128,
    128,
    (g, r) => {
      g.clearRect(0, 0, 128, 128);
      for (let i = 0; i < 7; i++) {
        const x = 64 + (r() - 0.5) * 30;
        const y = 64 + (r() - 0.5) * 26;
        const rad = 26 + r() * 24;
        const gr = g.createRadialGradient(x, y, 2, x, y, rad);
        gr.addColorStop(0, "rgba(228, 212, 180, 0.48)");
        gr.addColorStop(0.55, "rgba(210, 192, 158, 0.22)");
        gr.addColorStop(1, "rgba(210, 192, 158, 0.0)");
        g.fillStyle = gr;
        g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
      }
    },
    1,
    1,
    seed
  );
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

/** Feathery sunlit dust / golden pollen mote. */
export function makeSoftMoteTex(): THREE.CanvasTexture {
  const tex = makeCanvasTex(
    64,
    64,
    (g) => {
      const gr = g.createRadialGradient(32, 32, 0, 32, 32, 30);
      gr.addColorStop(0.0, "rgba(255, 248, 214, 0.72)");
      gr.addColorStop(0.42, "rgba(255, 242, 194, 0.24)");
      gr.addColorStop(1.0, "rgba(255, 242, 194, 0.0)");
      g.fillStyle = gr;
      g.fillRect(0, 0, 64, 64);
    },
    1,
    1,
    997
  );
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

// ---------------- SEAMLESS PANORAMIC SKY MATTE & LIVING 3D FOLIAGE ----------------

/**
 * Composites any `image-generator` painted horizon matte cleanly into a 2048x1024 seamless
 * sky-to-horizon cylinder map with feathered top-edge fade (eliminates horizontal sky seams on crane shots!).
 */
export function makeSeamlessSkyMatte(
  srcTex: THREE.Texture,
  zenithHex = "#3b7ec7",
  midHex = "#5898d8",
  seamRgb = "88, 152, 216",
  lowerHex = "#6d7d44"
): THREE.CanvasTexture {
  const cv = document.createElement("canvas");
  cv.width = 2048;
  cv.height = 1024;
  const g = cv.getContext("2d")!;
  const skyGr = g.createLinearGradient(0, 0, 0, 1024);
  skyGr.addColorStop(0.0, zenithHex);
  skyGr.addColorStop(0.3, midHex);
  skyGr.addColorStop(1.0, lowerHex);
  g.fillStyle = skyGr;
  g.fillRect(0, 0, 2048, 1024);
  const img = srcTex.image as HTMLImageElement | undefined;
  if (img && img.width > 0) {
    g.drawImage(img, 0, 328, 2048, 696);
    const fade = g.createLinearGradient(0, 328, 0, 444);
    fade.addColorStop(0.0, `rgba(${seamRgb}, 1.0)`);
    fade.addColorStop(0.45, `rgba(${seamRgb}, 0.35)`);
    fade.addColorStop(1.0, `rgba(${seamRgb}, 0.0)`);
    g.fillStyle = fade;
    g.fillRect(0, 328, 2048, 116);
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

/** Build a gnarled 3D oak tree with flared roots, forked boughs, crossed painted alpha-leaf cards, and dappled ground shadow. */
export function buildGnarledOak(
  parent: THREE.Object3D,
  x: number,
  z: number,
  terrainYFn: (x: number, z: number) => number,
  scale: number,
  seed: number,
  barkMat: THREE.Material,
  leafCardMat: THREE.Material,
  canopyShadowMat: THREE.Material
): THREE.Group {
  const r = createSeedRng(seed);
  const g = new THREE.Group();
  g.position.set(x, terrainYFn(x, z) - 0.08, z);
  g.scale.setScalar(scale);

  const barkGeos: THREE.BufferGeometry[] = [];
  const lower = new THREE.CylinderGeometry(0.3, 0.54, 2.2, 10);
  lower.translate(0, 1.1, 0);
  barkGeos.push(lower);
  const upper = new THREE.CylinderGeometry(0.22, 0.32, 2.0, 10);
  upper.rotateZ(0.08 * (r() - 0.5));
  upper.translate(0.03, 2.9, 0);
  barkGeos.push(upper);

  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + r() * 0.45;
    const root = new THREE.CylinderGeometry(0.1, 0.22, 1.0, 7);
    root.rotateZ(0.88);
    root.rotateY(a);
    root.translate(Math.cos(a) * 0.44, 0.2, -Math.sin(a) * 0.44);
    barkGeos.push(root);
  }

  const boughTips: THREE.Vector3[] = [];
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + r() * 0.35;
    const tilt = 0.54 + r() * 0.26;
    const len = 1.85 + r() * 0.65;
    const b = new THREE.CylinderGeometry(0.08, 0.17, len, 8);
    b.translate(0, len * 0.5, 0);
    b.rotateZ(tilt);
    b.rotateY(a);
    const sy = 3.1 + r() * 0.45;
    b.translate(0, sy, 0);
    barkGeos.push(b);
    boughTips.push(
      new THREE.Vector3(
        -Math.sin(tilt) * Math.cos(a) * len,
        sy + Math.cos(tilt) * len,
        Math.sin(tilt) * Math.sin(a) * len
      )
    );
  }
  const trunk = new THREE.Mesh(mergeRickGeos(barkGeos), barkMat);
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  g.add(trunk);

  const leafGeos: THREE.BufferGeometry[] = [];
  const centers = [
    new THREE.Vector3(0, 5.2, 0),
    new THREE.Vector3(-1.1, 4.7, 0.5),
    new THREE.Vector3(1.1, 4.7, -0.4),
    ...boughTips,
  ];
  for (let i = 0; i < 52; i++) {
    const anchor = centers[i % centers.length];
    const sz = 1.45 + r() * 0.92;
    const ox = anchor.x + (r() - 0.5) * 2.1;
    const oy = anchor.y + (r() - 0.35) * 1.45;
    const oz = anchor.z + (r() - 0.5) * 2.1;
    for (const extraRot of [0, Math.PI * 0.48]) {
      const p = new THREE.PlaneGeometry(sz, sz);
      p.rotateX((r() - 0.5) * 0.55);
      p.rotateY(r() * Math.PI + extraRot);
      p.rotateZ((r() - 0.5) * 0.5);
      p.translate(ox, oy, oz);
      leafGeos.push(p);
    }
  }
  g.add(new THREE.Mesh(mergeRickGeos(leafGeos), leafCardMat));

  const sh = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 7.2), canopyShadowMat);
  sh.rotation.x = -Math.PI / 2;
  sh.position.set(0.65, 0.11, 0.55);
  g.add(sh);
  parent.add(g);
  return g;
}

export interface GrassZone {
  xMin: number;
  xMax: number;
  zMin: number;
  zMax: number;
  count: number;
  minH: number;
  maxH: number;
}

/**
 * Builds thousands of GPU wind-swaying fine 3D grass needles (5 tapered curved blades per tuft)
 * in a SINGLE `InstancedMesh` draw call — gives true Rick-2026 foreground foliage occlusion over boots!
 * Drive wind animation each frame by setting `grassUniforms.uTime.value = frame / 30`.
 */
export function buildWindInstancedGrass(
  parent: THREE.Object3D,
  zones: GrassZone[],
  terrainYFn: (x: number, z: number) => number,
  opts?: {
    excludeFn?: (x: number, z: number) => boolean;
    paletteHex?: string[];
    seed?: number;
  }
): { mesh: THREE.InstancedMesh; uniforms: { uTime: { value: number } } } {
  const r = createSeedRng(opts?.seed ?? 20265);
  const uniforms = { uTime: { value: 0 } };

  const makeBlade = (
    ox: number,
    oz: number,
    rotY: number,
    bend: number,
    w0: number,
    h: number
  ): THREE.BufferGeometry => {
    const segs = 3;
    const verts: number[] = [];
    const uvs: number[] = [];
    for (let i = 0; i < segs; i++) {
      const t0 = i / segs;
      const t1 = (i + 1) / segs;
      const wA = w0 * (1 - t0 * 0.9);
      const wB = w0 * (1 - t1 * 0.9);
      const yA = t0 * h;
      const yB = t1 * h;
      const zA = t0 * t0 * bend;
      const zB = t1 * t1 * bend;
      verts.push(-wA, yA, zA, wA, yA, zA, wB, yB, zB, -wA, yA, zA, wB, yB, zB, -wB, yB, zB);
      uvs.push(0, t0, 1, t0, 1, t1, 0, t0, 1, t1, 0, t1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(verts, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    g.rotateY(rotY);
    g.translate(ox, 0, oz);
    g.computeVertexNormals();
    return g;
  };

  const tuftGeo = mergeRickGeos([
    makeBlade(0.0, 0.0, 0.0, 0.15, 0.021, 0.56),
    makeBlade(0.06, 0.04, 1.15, 0.14, 0.019, 0.5),
    makeBlade(-0.06, 0.03, 2.35, 0.17, 0.018, 0.45),
    makeBlade(0.04, -0.06, 3.65, 0.13, 0.019, 0.52),
    makeBlade(-0.05, -0.05, 5.1, 0.16, 0.018, 0.42),
  ]);

  const grassMat = new THREE.MeshLambertMaterial({ color: "#ffffff", side: THREE.DoubleSide });
  grassMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uniforms.uTime;
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\nuniform float uTime;\nvarying float vBladeH;`)
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        vBladeH = uv.y;
        #ifdef USE_INSTANCING
          vec3 instOrigin = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
        #else
          vec3 instOrigin = vec3(0.0);
        #endif
        float sway = sin(uTime * 2.3 + instOrigin.x * 0.65 + instOrigin.z * 0.52) * 0.10 * (uv.y * uv.y);
        transformed.x += sway;
        transformed.z += sway * 0.45;`
      );
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\nvarying float vBladeH;`)
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        diffuseColor.rgb *= mix(vec3(0.66, 0.72, 0.54), vec3(1.18, 1.18, 0.92), vBladeH);`
      );
  };
  grassMat.customProgramCacheKey = () => "rick2026WindGrass_v1";

  const palette = (
    opts?.paletteHex ?? ["#768b52", "#84985c", "#6b8049", "#93a265", "#a4ab72", "#637743"]
  ).map((h) => new THREE.Color(h));

  const placements: Array<{ x: number; z: number; sx: number; sy: number; ry: number; col: THREE.Color }> = [];
  for (const z of zones) {
    for (let i = 0; i < z.count; i++) {
      const x = z.xMin + r() * (z.xMax - z.xMin);
      const pz = z.zMin + r() * (z.zMax - z.zMin);
      if (opts?.excludeFn?.(x, pz)) continue;
      placements.push({
        x,
        z: pz,
        sx: 0.85 + r() * 0.55,
        sy: z.minH + r() * (z.maxH - z.minH),
        ry: r() * Math.PI * 2,
        col: palette[Math.floor(r() * palette.length)],
      });
    }
  }

  const inst = new THREE.InstancedMesh(tuftGeo, grassMat, placements.length);
  const dummy = new THREE.Object3D();
  placements.forEach((p, idx) => {
    dummy.position.set(p.x, terrainYFn(p.x, p.z) - 0.03, p.z);
    dummy.rotation.set(0, p.ry, 0);
    dummy.scale.set(p.sx, p.sy, p.sx);
    dummy.updateMatrix();
    inst.setMatrixAt(idx, dummy.matrix);
    inst.setColorAt(idx, p.col);
  });
  inst.instanceMatrix.needsUpdate = true;
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  inst.receiveShadow = true;
  parent.add(inst);
  return { mesh: inst, uniforms };
}

// ---------------- HARMONIZED 2D-IN-3D ACTOR SLOTS & 3-MODE ATMOSPHERE ----------------

export const RICK_CARD_LIGHT_UNIFORMS = {
  uGolden: { value: 0.0 },
  uOvercast: { value: 0.0 },
};

/**
 * Custom 2D sprite card material that harmonizes Prism-Toon / KurzChar characters with 3D scene lighting:
 * preserves crisp dark plum ink outlines (`notInk`), adds warm-key/cool-shade side shading, subtle ground
 * bounce near shoes, and golden crown rim light during sunset scenes!
 */
export function createHarmonizedCardMat(cols = 6): THREE.MeshBasicMaterial {
  const mat = new THREE.MeshBasicMaterial({
    map: null,
    transparent: true,
    alphaTest: 0.12,
    side: THREE.DoubleSide,
  });
  const colsF = cols.toFixed(1);
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uGolden = RICK_CARD_LIGHT_UNIFORMS.uGolden;
    shader.uniforms.uOvercast = RICK_CARD_LIGHT_UNIFORMS.uOvercast;
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        uniform float uGolden;
        uniform float uOvercast;`
      )
      .replace(
        "#include <map_fragment>",
        `#include <map_fragment>
        {
          float lum = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
          float notInk = smoothstep(0.03, 0.14, lum);
          vec2 cellUv = fract(vMapUv * ${colsF});
          float horiz = (cellUv.x - 0.5) * 2.0;
          float shadeSide = smoothstep(-0.15, 0.90, horiz);
          vec3 daySide = mix(vec3(1.05, 1.02, 0.97), vec3(0.89, 0.92, 0.97), shadeSide * 0.54);
          vec3 goldSide = mix(vec3(1.14, 0.92, 0.72), vec3(0.76, 0.76, 0.94), shadeSide * 0.65);
          vec3 coolSide = mix(vec3(0.96, 0.98, 1.02), vec3(0.84, 0.88, 0.95), shadeSide * 0.55);
          vec3 sideTint = mix(mix(daySide, coolSide, uOvercast), goldSide, uGolden);

          float gndBounce = smoothstep(0.36, 0.02, cellUv.y);
          vec3 bounceCol = mix(vec3(0.055, 0.052, 0.030), vec3(0.095, 0.060, 0.028), uGolden);
          vec3 toned = mix(vec3(lum), diffuseColor.rgb, mix(1.0, 0.90, notInk));
          toned *= mix(vec3(1.0), sideTint, notInk);
          toned += bounceCol * gndBounce * notInk;

          float crown = smoothstep(0.62, 0.92, cellUv.y) * smoothstep(0.45, -0.55, horiz);
          vec3 rimCol = mix(vec3(0.055, 0.048, 0.026), vec3(0.18, 0.10, 0.03), uGolden);
          toned += rimCol * crown * notInk;
          diffuseColor.rgb = toned;
        }`
      );
  };
  mat.customProgramCacheKey = () => `rick2026CardHarmony_c${cols}`;
  return mat;
}

/**
 * REAL 3D-Lit 2D Character Card Material (`MeshStandardMaterial` + cylindrical normal wrap + shadow reception!).
 * Unlike flat unlit `MeshBasicMaterial`, characters using this material ACTUALLY receive:
 *   - Real 3D DirectionalLight sun & cast shadows (e.g., Window-Bar Gobo sunlight & bars slashing across faces!)
 *   - Real 3D PointLight colored illumination (red glowing buttons, blue plasma blasts, emerald lightning!)
 *   - Real 3D HemisphereLight, AmbientLight & scene Fog depth blending
 *   - Cylindrical 3D normal curvature across the 2D card so light & warm rim wrap organically around the character
 *   - Crisp dark plum ink preservation so outlines stay rich and graphic without looking like pasted stickers!
 */
export function createLit3DCardMat(): THREE.MeshStandardMaterial {
  const mat = new THREE.MeshStandardMaterial({
    map: null,
    transparent: true,
    alphaTest: 0.14,
    roughness: 0.88,
    metalness: 0.0,
    side: THREE.DoubleSide,
    envMapIntensity: 0.5,
  });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uGolden = RICK_CARD_LIGHT_UNIFORMS.uGolden;
    shader.uniforms.uOvercast = RICK_CARD_LIGHT_UNIFORMS.uOvercast;
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        uniform float uGolden;
        uniform float uOvercast;`
      )
      .replace(
        "#include <normal_fragment_maps>",
        `#include <normal_fragment_maps>
        {
          // Subtle cylindrical 3D normal curvature across the 2D sprite card so sun, gobo & point lights wrap organically!
          float hx = clamp((vMapUv.x - 0.5) * 1.45, -0.62, 0.62);
          float hy = clamp((vMapUv.y - 0.52) * 0.42, -0.32, 0.32);
          normal = normalize(vec3(normal.x + hx * 0.55, normal.y + hy * 0.35, max(0.35, normal.z)));
        }`
      )
      .replace(
        "#include <opaque_fragment>",
        `{
          // Blend gentle self-lit bounce (18%) so shadows stay rich & legible while 82% responds to REAL 3D lights + shadows!
          float rawLum = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
          float notInk = smoothstep(0.03, 0.13, rawLum);
          float horiz = (vMapUv.x - 0.5) * 2.0;
          float rim = smoothstep(0.55, 0.92, vMapUv.y) * smoothstep(0.45, -0.55, horiz) * notInk;
          vec3 rimTint = mix(vec3(0.08, 0.07, 0.05), vec3(0.20, 0.12, 0.04), uGolden);
          float gndBounce = smoothstep(0.32, 0.02, vMapUv.y) * notInk;
          outgoingLight = mix(outgoingLight, diffuseColor.rgb * 0.92, 0.18) + rimTint * rim + vec3(0.035, 0.032, 0.025) * gndBounce;
          // Keep plum ink outlines crisp dark graphic ink!
          outgoingLight = mix(diffuseColor.rgb * 0.75, outgoingLight, notInk);
        }
        #include <opaque_fragment>`
      );
  };
  mat.customProgramCacheKey = () => "rick2026Lit3DCard_v1";
  return mat;
}

export interface RickActorPoseOpts {
  scale?: number;
  mirror?: boolean;
  sunYaw?: number;
  shadow?: boolean;
  rotZ?: number;
  groundY?: number;
  cols?: number;
  rows?: number;
}

export interface RickActorSlot {
  group: THREE.Group;
  plane: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  contactShadow: THREE.Mesh;
  castPivot: THREE.Group;
  castMat: THREE.MeshBasicMaterial;
  setPose: (
    tex: THREE.Texture,
    frameIdx: number,
    x: number,
    y: number,
    z: number,
    camPos: THREE.Vector3,
    opts?: RickActorPoseOpts
  ) => void;
}

/**
 * Creates a Rick-2026 2D-in-3D character/animal slot with:
 *   - Harmonized scene lighting (`createHarmonizedCardMat`)
 *   - Per-slot `tex.clone()` (shares GPU image while keeping independent UV offsets for crowds/soldiers!)
 *   - Camera-facing billboard Y yaw + optional stunt roll (`rotZ`)
 *   - Ground-anchored contact shadow (auto-scales down during jumps/throws) + live 30 FPS silhouette cast shadow!
 */
export function createRickActorSlot(
  parent: THREE.Object3D,
  contactTex: THREE.Texture,
  opts?: {
    isQuadruped?: boolean;
    planeW?: number;
    planeH?: number;
    soleFrac?: number;
    shadowColor?: string;
    cols?: number;
  }
): RickActorSlot {
  const isQuad = opts?.isQuadruped ?? false;
  const planeW = opts?.planeW ?? (isQuad ? 3.18 : 1.72);
  const planeH = opts?.planeH ?? (isQuad ? 2.65 : 2.15);
  const soleFrac = opts?.soleFrac ?? (isQuad ? 0.07 : 0.025);
  const shRX = isQuad ? 1.25 : 0.56;
  const shRZ = isQuad ? 0.46 : 0.28;

  const group = new THREE.Group();
  const mat = createHarmonizedCardMat(opts?.cols ?? 6);
  const planeY = planeH * (0.5 - soleFrac);
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(planeW, planeH), mat);
  plane.position.y = planeY;
  plane.renderOrder = 2;

  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(shRX * 2, shRZ * 2),
    new THREE.MeshBasicMaterial({
      map: contactTex,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    })
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.022;

  const castMat = new THREE.MeshBasicMaterial({
    map: null,
    color: opts?.shadowColor ?? "#141824",
    transparent: true,
    opacity: 0.56,
    alphaTest: 0.14,
    depthWrite: false,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -3,
  });
  const castMesh = new THREE.Mesh(new THREE.PlaneGeometry(planeW, planeH), castMat);
  castMesh.position.set(0, planeY, 0);
  const castPivot = new THREE.Group();
  castPivot.rotation.x = -Math.PI / 2;
  castPivot.scale.set(1.0, 0.78, 1.0);
  castPivot.position.set(0.08, 0.028, -0.02);
  castPivot.add(castMesh);

  group.add(plane, contactShadow, castPivot);
  group.visible = false;
  parent.add(group);

  const setPose = (
    tex: THREE.Texture,
    frameIdx: number,
    x: number,
    y: number,
    z: number,
    camPos: THREE.Vector3,
    pOpts?: RickActorPoseOpts
  ) => {
    const cols = pOpts?.cols ?? 6;
    const rows = pOpts?.rows ?? 6;
    const total = cols * rows;
    const idx = ((Math.floor(frameIdx) % total) + total) % total;
    const col = idx % cols;
    const row = Math.floor(idx / cols);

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

    const sc = pOpts?.scale ?? 1.0;
    const mir = pOpts?.mirror ? -1 : 1;
    const camYaw = Math.atan2(camPos.x - x, camPos.z - z);

    group.visible = true;
    group.position.set(x, y, z);
    plane.rotation.set(0, camYaw, pOpts?.rotZ ?? 0);
    plane.scale.set(mir * sc, sc, sc);

    const sh = pOpts?.shadow !== false;
    const gy = pOpts?.groundY ?? y;
    const liftY = y - gy;
    contactShadow.visible = sh;
    contactShadow.position.y = 0.022 - liftY;
    contactShadow.scale.setScalar(sc * Math.max(0.45, 1.0 - liftY * 0.25));
    castPivot.visible = sh && liftY < 0.35;
    castPivot.position.y = 0.028 - liftY;
    castPivot.scale.set(mir * sc, 0.78 * sc, sc);
    castPivot.rotation.z = pOpts?.sunYaw ?? -0.58;
  };

  return { group, plane, mat, contactShadow, castPivot, castMat, setPose };
}

export interface RickAtmosphereRig {
  sun: THREE.DirectionalLight;
  hemi: THREE.HemisphereLight;
  amb: THREE.AmbientLight;
  matteCyl: THREE.Mesh;
  skyCap: THREE.Mesh;
  daySkyTex: THREE.CanvasTexture;
  sunsetSkyTex: THREE.CanvasTexture;
  apply: (mode: RickLightMode, scene: THREE.Scene) => void;
  followCamera: (cam: THREE.Camera) => void;
}

/**
 * Installs Rick-2026's 3-mode lighting & seamless panoramic sky dome (`day` / `overcast` / `golden`).
 * Automatically updates directional shadows, hemisphere fill, distance fog, panoramic matte, AND 2D card shading!
 */
export function createRickAtmosphereRig(
  parent: THREE.Object3D,
  dayMatteTex: THREE.Texture,
  sunsetMatteTex?: THREE.Texture
): RickAtmosphereRig {
  const sun = new THREE.DirectionalLight("#fff8ea", 2.55);
  sun.position.set(-24, 34, 22);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -65;
  sun.shadow.camera.right = 52;
  sun.shadow.camera.top = 34;
  sun.shadow.camera.bottom = -34;
  sun.shadow.camera.near = 2;
  sun.shadow.camera.far = 140;
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.025;
  sun.target.position.set(0, 0, -2);
  parent.add(sun, sun.target);

  const hemi = new THREE.HemisphereLight("#e0f0ff", "#a4ab78", 1.25);
  const amb = new THREE.AmbientLight("#f5f7fa", 0.42);
  parent.add(hemi, amb);

  const daySkyTex = makeSeamlessSkyMatte(dayMatteTex, "#3b7ec7", "#5898d8", "88, 152, 216", "#6d7d44");
  const sunsetSkyTex = makeSeamlessSkyMatte(
    sunsetMatteTex ?? dayMatteTex,
    "#5c6598",
    "#8b7ca0",
    "139, 124, 160",
    "#7c6844"
  );

  const matteGeo = new THREE.CylinderGeometry(142, 142, 118, 48, 1, true);
  matteGeo.rotateY(Math.PI * 0.5);
  const matteCyl = new THREE.Mesh(
    matteGeo,
    new THREE.MeshBasicMaterial({ map: daySkyTex, side: THREE.BackSide, fog: false })
  );
  matteCyl.position.set(0, 34, 0);
  parent.add(matteCyl);

  const skyCap = new THREE.Mesh(
    new THREE.CircleGeometry(146, 32),
    new THREE.MeshBasicMaterial({ color: "#3b7ec7", side: THREE.DoubleSide, fog: false })
  );
  skyCap.rotation.x = Math.PI / 2;
  skyCap.position.set(0, 92, 0);
  parent.add(skyCap);

  let activeMode: RickLightMode | null = null;
  const apply = (mode: RickLightMode, scene: THREE.Scene) => {
    if (activeMode === mode && scene.fog) return;
    activeMode = mode;
    if (mode === "golden") {
      sun.color.set("#ffc678");
      sun.intensity = 2.95;
      sun.position.set(-28, 16, 14);
      hemi.color.set("#ffd8b0");
      hemi.groundColor.set("#7d6c96");
      hemi.intensity = 1.48;
      amb.color.set("#f7dfc9");
      amb.intensity = 0.52;
      (matteCyl.material as THREE.MeshBasicMaterial).map = sunsetSkyTex;
      (matteCyl.material as THREE.MeshBasicMaterial).needsUpdate = true;
      (skyCap.material as THREE.MeshBasicMaterial).color.set("#5c6598");
      scene.fog = new THREE.Fog("#e8c5a8", 28, 158);
      scene.background = new THREE.Color("#887fa4");
      RICK_CARD_LIGHT_UNIFORMS.uGolden.value = 0.72;
      RICK_CARD_LIGHT_UNIFORMS.uOvercast.value = 0.0;
    } else if (mode === "overcast") {
      sun.color.set("#edf2f8");
      sun.intensity = 2.05;
      sun.position.set(-20, 32, 18);
      hemi.color.set("#c6d8ea");
      hemi.groundColor.set("#848870");
      hemi.intensity = 1.15;
      amb.color.set("#e2eaf2");
      amb.intensity = 0.4;
      (matteCyl.material as THREE.MeshBasicMaterial).map = daySkyTex;
      (matteCyl.material as THREE.MeshBasicMaterial).needsUpdate = true;
      (skyCap.material as THREE.MeshBasicMaterial).color.set("#4c7eb5");
      scene.fog = new THREE.Fog("#becfd9", 26, 155);
      scene.background = new THREE.Color("#6e98c2");
      RICK_CARD_LIGHT_UNIFORMS.uGolden.value = 0.0;
      RICK_CARD_LIGHT_UNIFORMS.uOvercast.value = 1.0;
    } else {
      sun.color.set("#fff8ea");
      sun.intensity = 2.55;
      sun.position.set(-24, 34, 22);
      hemi.color.set("#e0f0ff");
      hemi.groundColor.set("#a4ab78");
      hemi.intensity = 1.25;
      amb.color.set("#f5f7fa");
      amb.intensity = 0.42;
      (matteCyl.material as THREE.MeshBasicMaterial).map = daySkyTex;
      (matteCyl.material as THREE.MeshBasicMaterial).needsUpdate = true;
      (skyCap.material as THREE.MeshBasicMaterial).color.set("#3b7ec7");
      scene.fog = new THREE.Fog("#d2e3ed", 28, 165);
      scene.background = new THREE.Color("#69a2d6");
      RICK_CARD_LIGHT_UNIFORMS.uGolden.value = 0.0;
      RICK_CARD_LIGHT_UNIFORMS.uOvercast.value = 0.0;
    }
  };

  const followCamera = (cam: THREE.Camera) => {
    matteCyl.position.set(cam.position.x, 34, cam.position.z - 8);
    skyCap.position.set(cam.position.x, 92, cam.position.z - 8);
    sun.target.position.set(cam.position.x, 0, -2);
    sun.target.updateMatrixWorld();
  };

  return { sun, hemi, amb, matteCyl, skyCap, daySkyTex, sunsetSkyTex, apply, followCamera };
}
