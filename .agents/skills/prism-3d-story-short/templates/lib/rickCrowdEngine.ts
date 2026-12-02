// ============================================================================
// Rick-Authentic v2 Live 3D Actor Slot + GPU-Instanced NPC Crowd Engine
//   1. LiveRickActorV2:
//      - Draws live 480x800 Rick-Authentic v2 vector frames (zero freezes, true 30 FPS)
//      - World-space auto eye-line lock (`lookTarget: THREE.Vector3 | actorId | "camera"`)
//      - Sole-grounded volume-preserving `(scaleX, scaleY)` squash & stretch + 3D `rotX` pitch
//      - `depthDim` background luminance control (0.72..1.0) so hero ALWAYS commands peak contrast
//      - Bold directional silhouette cast shadow (`opacity: 0.58`, sun-aligned `0.78`) + crisp sole contact (`0.88`)
//   2. RickCrowdLayer:
//      - Startup 4x4 (2048x2048) desaturated NPC archetype atlas baker (0ms per-frame Canvas2D cost!)
//      - Single THREE.InstancedMesh + companion contact-shadow InstancedMesh (2 draw calls total!)
//      - Supports 10 to 250+ living background NPCs with GPU cylindrical billboarding, desynchronized
//        idle phases, inward-facing flips, depth dimming, and propagating radial shockwave reaction waves!
// ============================================================================
import * as THREE from "three";
import { Pen } from "./toon";
import { createLit3DCardMat, createSeedRng } from "./rick2026Kit";
import { clamp, volumeSquash } from "./rickActingEngine";
import { RickCharSpec, RickDrawOpts, drawRickAuthentic } from "./rickAuthenticRig";
import { drawKurzRick, stampPlumSilhouette } from "./kurzRickRig";

export type RickCharStyle = "rick_v2" | "kurz_prism";

const UP = new THREE.Vector3(0, 1, 0);

// ---------------- 1. LIVE RICK ACTOR V2 (WORLD-SPACE GAZE + SQUASH + DEPTH DIM) ----------------

export interface LiveActorV2Pose {
  id?: string;
  spec: RickCharSpec;
  draw?: RickDrawOpts;
  x: number;
  y: number;
  z: number;
  scale?: number;
  stretch?: number;                       // volume-preserving sole-grounded squash/stretch (-0.16..+0.18)
  scaleX?: number;                        // optional explicit smear scaleX (e.g. 3-frame turnaround flip!)
  scaleY?: number;
  mirror?: boolean;
  rotX?: number;                          // 3D pitch (e.g. coaster tilt / leaning over cliff!)
  rotZ?: number;
  /** World target to lock eyes onto: 3D position, `"camera"`, or another registered actor's `id`! */
  lookTarget?: THREE.Vector3 | "camera" | string;
  autoFace?: boolean;                     // auto-derives smooth 3/4 `turn` from `lookTarget`!
  /** Luminance trim (0.74..1.0) so midground/background side cast never steals hero contrast! */
  depthDim?: number;
  shadow?: boolean;
  groundY?: number;
  sunYaw?: number;
  shadowOp?: number;
  fixedYaw?: number;
  /** Live pose-matched vertical silhouette shadow cast directly onto a cliff/wall right behind the actor! */
  wallShadow?: {
    dx: number;
    dy: number;
    dz: number;
    rotY?: number;
    rotX?: number;
    opacity?: number;
    scaleX?: number;
    scaleY?: number;
  };
}

export class RickCastRegistry {
  private positions = new Map<string, THREE.Vector3>();
  clear() {
    this.positions.clear();
  }
  register(id: string, x: number, y: number, z: number, eyeH = 1.55) {
    this.positions.set(id, new THREE.Vector3(x, y + eyeH, z));
  }
  get(id: string): THREE.Vector3 | undefined {
    return this.positions.get(id);
  }
}

export class LiveRickActorV2 {
  group = new THREE.Group();
  solePivot = new THREE.Group();
  plane: THREE.Mesh;
  mat: THREE.MeshStandardMaterial;
  contactShadow: THREE.Mesh;
  castPivot = new THREE.Group();
  castMat: THREE.MeshBasicMaterial;
  wallShadowPivot = new THREE.Group();
  wallShadowMat: THREE.MeshBasicMaterial;

  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private rawCanvas: HTMLCanvasElement | null = null;
  private rawCtx: CanvasRenderingContext2D | null = null;
  private charStyle: RickCharStyle;
  private tex: THREE.CanvasTexture;
  private lastSig = "";

  constructor(
    parent: THREE.Object3D,
    contactTex: THREE.Texture,
    planeW = 1.42,
    planeH = 2.36,
    charStyle: RickCharStyle = "rick_v2"
  ) {
    this.charStyle = charStyle;
    this.canvas = document.createElement("canvas");
    this.canvas.width = 480;
    this.canvas.height = 800;
    this.ctx = this.canvas.getContext("2d")!;
    if (charStyle === "kurz_prism") {
      this.rawCanvas = document.createElement("canvas");
      this.rawCanvas.width = 480;
      this.rawCanvas.height = 800;
      this.rawCtx = this.rawCanvas.getContext("2d")!;
    }

    this.tex = new THREE.CanvasTexture(this.canvas);
    this.tex.colorSpace = THREE.SRGBColorSpace;
    this.tex.generateMipmaps = false;
    this.tex.minFilter = THREE.LinearFilter;
    this.tex.magFilter = THREE.LinearFilter;

    this.mat = createLit3DCardMat();
    this.mat.map = this.tex;
    this.mat.alphaTest = 0.14;

    const soleFrac = 0.025; // soles at y = 975 / 1000
    const planeY = planeH * (0.5 - soleFrac);
    this.plane = new THREE.Mesh(new THREE.PlaneGeometry(planeW, planeH), this.mat);
    this.plane.position.y = planeY;
    this.plane.receiveShadow = true;
    this.plane.renderOrder = 2;
    this.solePivot.add(this.plane);

    this.contactShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.10, 0.56),
      new THREE.MeshBasicMaterial({
        map: contactTex,
        transparent: true,
        opacity: 0.88,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      })
    );
    this.contactShadow.rotation.x = -Math.PI / 2;
    this.contactShadow.position.y = 0.020;

    this.castMat = new THREE.MeshBasicMaterial({
      map: this.tex,
      color: "#111520",
      transparent: true,
      opacity: 0.58,
      alphaTest: 0.14,
      depthWrite: false,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -3,
    });
    const castMesh = new THREE.Mesh(new THREE.PlaneGeometry(planeW, planeH), this.castMat);
    castMesh.position.set(0, planeY, 0);
    this.castPivot.rotation.x = -Math.PI / 2;
    this.castPivot.scale.set(1.0, 0.78, 1.0);
    this.castPivot.position.set(0.06, 0.024, -0.02);
    this.castPivot.add(castMesh);

    // Live 30 FPS pose-matched vertical cliff/wall silhouette shadow (uses exact animated character texture!)
    this.wallShadowMat = new THREE.MeshBasicMaterial({
      map: this.tex,
      color: "#141d2e",
      transparent: true,
      opacity: 0.52,
      alphaTest: 0.14,
      depthWrite: false,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -4,
    });
    const wallShadowMesh = new THREE.Mesh(new THREE.PlaneGeometry(planeW, planeH), this.wallShadowMat);
    wallShadowMesh.position.set(0, planeY, 0);
    this.wallShadowPivot.add(wallShadowMesh);
    this.wallShadowPivot.visible = false;

    this.group.add(this.solePivot, this.contactShadow, this.castPivot, this.wallShadowPivot);
    this.group.visible = false;
    parent.add(this.group);
  }

  hide() {
    this.group.visible = false;
  }

  setPose(pose: LiveActorV2Pose, cam: THREE.Camera, registry?: RickCastRegistry) {
    const camPos = cam.position;
    const hScale = pose.spec.heightScale ?? 1.0;
    const sc = (pose.scale ?? 0.92) * hScale;

    // Resolve world-space 3D eye-line lock -> (lookX, lookY) + optional smooth autoFace turn!
    const drawOpts: RickDrawOpts = { ...(pose.draw ?? {}) };
    if (pose.lookTarget && pose.lookTarget !== "camera") {
      const targetVec =
        pose.lookTarget instanceof THREE.Vector3
          ? pose.lookTarget
          : registry?.get(pose.lookTarget);
      if (targetVec) {
        const actorEye = new THREE.Vector3(pose.x, pose.y + 1.50 * sc, pose.z);
        const dir = targetVec.clone().sub(actorEye).normalize();
        const camFwd = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion).normalize();
        const camRight = new THREE.Vector3().crossVectors(camFwd, UP).normalize();
        const lx = clamp(dir.dot(camRight) * 1.45, -1, 1);
        const ly = clamp(-dir.y * 1.65, -1, 1);
        if (drawOpts.lookX === undefined) drawOpts.lookX = pose.mirror ? -lx : lx;
        if (drawOpts.lookY === undefined) drawOpts.lookY = ly;
        if (pose.autoFace && drawOpts.turn === undefined) {
          drawOpts.turn = clamp((pose.mirror ? -lx : lx) * 0.82, -0.78, 0.78);
        }
      }
    }

    // Draw crisp 480x800 live vector frame (only redraws if state changed)
    const sig = JSON.stringify([this.charStyle, pose.spec.id, drawOpts]);
    if (sig !== this.lastSig) {
      this.lastSig = sig;
      if (this.charStyle === "kurz_prism" && this.rawCanvas && this.rawCtx) {
        const rg = this.rawCtx;
        rg.setTransform(1, 0, 0, 1, 0, 0);
        rg.clearRect(0, 0, 480, 800);
        rg.setTransform(0.8, 0, 0, 0.8, 0, 0);
        drawKurzRick(rg, pose.spec, drawOpts);
        this.ctx.setTransform(1, 0, 0, 1, 0, 0);
        stampPlumSilhouette(this.ctx, this.rawCanvas, 4.0);
      } else {
        const g = this.ctx;
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.clearRect(0, 0, 480, 800);
        g.setTransform(0.8, 0, 0, 0.8, 0, 0);
        drawRickAuthentic(new Pen(g), pose.spec, drawOpts);
      }
      this.tex.needsUpdate = true;
    }

    // Luminance depthDim trim for midground/background cast so hero always pops!
    const dim = clamp(pose.depthDim ?? 1.0, 0.55, 1.0);
    this.mat.color.setRGB(dim, dim, dim);

    const mir = pose.mirror ? -1 : 1;
    const [volSx, volSy] = pose.stretch ? volumeSquash(pose.stretch) : [1, 1];
    const sx = (pose.scaleX ?? 1) * volSx;
    const sy = (pose.scaleY ?? 1) * volSy;
    const yaw = pose.fixedYaw !== undefined ? pose.fixedYaw : Math.atan2(camPos.x - pose.x, camPos.z - pose.z);

    this.group.visible = true;
    this.group.position.set(pose.x, pose.y, pose.z);
    // Sole-grounded squash/stretch around y = 0 -> boots NEVER float or sink!
    this.solePivot.rotation.set(pose.rotX ?? 0, yaw, pose.rotZ ?? 0);
    this.solePivot.scale.set(mir * sc * sx, sc * sy, sc);

    const sh = pose.shadow !== false;
    const gy = pose.groundY ?? pose.y;
    const liftY = pose.y - gy;
    this.contactShadow.visible = sh;
    this.contactShadow.position.y = 0.020 - liftY;
    this.contactShadow.scale.setScalar(sc * Math.max(0.42, 1.0 - liftY * 0.25));

    this.castMat.opacity = pose.shadowOp ?? 0.58;
    this.castPivot.visible = sh && liftY < 0.35;
    this.castPivot.position.y = 0.024 - liftY;
    this.castPivot.scale.set(mir * sc * sx, 0.78 * sc * sy, sc);
    this.castPivot.rotation.z = pose.sunYaw ?? -0.58;

    const ws = pose.wallShadow;
    if (ws) {
      this.wallShadowPivot.visible = true;
      this.wallShadowPivot.position.set(ws.dx, ws.dy, ws.dz);
      this.wallShadowPivot.rotation.set(ws.rotX ?? (pose.rotX ?? 0), ws.rotY ?? yaw, pose.rotZ ?? 0);
      this.wallShadowPivot.scale.set(mir * sc * sx * (ws.scaleX ?? 1.04), sc * sy * (ws.scaleY ?? 1.02), sc);
      this.wallShadowMat.opacity = ws.opacity ?? 0.52;
    } else {
      this.wallShadowPivot.visible = false;
    }
  }
}

// ---------------- 2. GPU-INSTANCED BACKGROUND NPC & CROWD ENGINE ----------------

export interface CrowdInstanceSpec {
  x: number;
  y: number;
  z: number;
  scale?: number;
  flip?: 1 | -1;
  cell?: number;      // 0..15 variant in 4x4 archetype atlas
  phase?: number;
  freq?: number;      // 0.7..1.35 Hz desynchronized bob/sway
  amp?: number;       // 0.015 (idle) .. 0.075 (marching)
  depthDim?: number;  // 0.68..0.88 background dimming
}

/**
 * Renders 10 to 250+ living desaturated Rick-style background NPCs in ONLY 2 GPU DRAW CALLS
 * (1 InstancedMesh for cylindrical-billboarded sprites + 1 InstancedMesh for contact shadows).
 * Supports propagating radial shockwave reaction ripples on story impacts!
 */
export class RickCrowdLayer {
  mesh: THREE.InstancedMesh;
  shadowMesh: THREE.InstancedMesh;
  uniforms: {
    uTime: { value: number };
    uReactTime: { value: number };
    uReactOrigin: { value: THREE.Vector3 };
    uReactStrength: { value: number };
    uSunColor: { value: THREE.Color };
    uAmbColor: { value: THREE.Color };
    uFogColor: { value: THREE.Color };
    uLightInt: { value: number };
  };

  constructor(
    parent: THREE.Object3D,
    variants: Array<{ spec: RickCharSpec; draw?: RickDrawOpts }>,
    instances: CrowdInstanceSpec[],
    contactTex: THREE.Texture,
    opts: { planeW?: number; planeH?: number; seed?: number; desaturate?: number; style?: RickCharStyle } = {}
  ) {
    const r = createSeedRng(opts.seed ?? 9091);
    const charStyle = opts.style ?? "rick_v2";
    const cols = 4;
    const rows = 4;
    const cellW = 360;
    const cellH = 512;

    // 1. Bake 4x4 (1440x2048) desaturated NPC archetype atlas ONCE at world initialization!
    const cv = document.createElement("canvas");
    cv.width = cols * cellW;
    cv.height = rows * cellH;
    const g = cv.getContext("2d")!;
    g.clearRect(0, 0, cv.width, cv.height);
    const desat = opts.desaturate ?? 0.72;
    const countVariants = Math.min(16, Math.max(1, variants.length));
    const cellRaw = charStyle === "kurz_prism" ? document.createElement("canvas") : null;
    const cellOut = charStyle === "kurz_prism" ? document.createElement("canvas") : null;
    if (cellRaw && cellOut) {
      cellRaw.width = cellW; cellRaw.height = cellH;
      cellOut.width = cellW; cellOut.height = cellH;
    }
    for (let i = 0; i < cols * rows; i++) {
      const v = variants[i % countVariants];
      const col = i % cols;
      const row = Math.floor(i / cols);
      const drawCfg: RickDrawOpts = {
        armL: i % 3 === 0 ? "hips" : "relaxed",
        armR: i % 2 === 0 ? "clasp_belly" : "relaxed",
        ...(v.draw ?? {}),
        desaturate: desat,
      };
      if (charStyle === "kurz_prism" && cellRaw && cellOut) {
        const rg = cellRaw.getContext("2d")!;
        rg.setTransform(1, 0, 0, 1, 0, 0);
        rg.clearRect(0, 0, cellW, cellH);
        rg.setTransform(cellW / 600, 0, 0, cellH / 1000, 0, 0);
        drawKurzRick(rg, v.spec, drawCfg);
        stampPlumSilhouette(cellOut.getContext("2d")!, cellRaw, 3.0);
        g.drawImage(cellOut, col * cellW, row * cellH);
      } else {
        g.save();
        g.translate(col * cellW, row * cellH);
        g.scale(cellW / 600, cellH / 1000);
        drawRickAuthentic(new Pen(g), v.spec, drawCfg);
        g.restore();
      }
    }

    const atlasTex = new THREE.CanvasTexture(cv);
    atlasTex.colorSpace = THREE.SRGBColorSpace;
    atlasTex.generateMipmaps = false;
    atlasTex.minFilter = THREE.LinearFilter;
    atlasTex.magFilter = THREE.LinearFilter;

    // 2. Build custom instanced cylindrical-billboard + shockwave-ripple shader!
    const planeW = opts.planeW ?? 1.38;
    const planeH = opts.planeH ?? 2.28;
    const geo = new THREE.PlaneGeometry(planeW, planeH);
    geo.translate(0, planeH * 0.475, 0); // anchor soles at y = 0!

    const N = instances.length;
    const aCell = new Float32Array(N);
    const aPhase = new Float32Array(N);
    const aFreq = new Float32Array(N);
    const aAmp = new Float32Array(N);
    const aFlip = new Float32Array(N);
    const aDim = new Float32Array(N);

    for (let i = 0; i < N; i++) {
      const inst = instances[i];
      aCell[i] = inst.cell !== undefined ? inst.cell % 16 : i % 16;
      aPhase[i] = inst.phase ?? r() * Math.PI * 2;
      aFreq[i] = inst.freq ?? 0.75 + r() * 0.60;
      aAmp[i] = inst.amp ?? 0.022;
      aFlip[i] = inst.flip ?? (r() > 0.5 ? 1 : -1);
      aDim[i] = inst.depthDim ?? 0.76 + r() * 0.10;
    }
    geo.setAttribute("aCell", new THREE.InstancedBufferAttribute(aCell, 1));
    geo.setAttribute("aPhase", new THREE.InstancedBufferAttribute(aPhase, 1));
    geo.setAttribute("aFreq", new THREE.InstancedBufferAttribute(aFreq, 1));
    geo.setAttribute("aAmp", new THREE.InstancedBufferAttribute(aAmp, 1));
    geo.setAttribute("aFlip", new THREE.InstancedBufferAttribute(aFlip, 1));
    geo.setAttribute("aDim", new THREE.InstancedBufferAttribute(aDim, 1));

    this.uniforms = {
      uTime: { value: 0 },
      uReactTime: { value: -999 },
      uReactOrigin: { value: new THREE.Vector3() },
      uReactStrength: { value: 0 },
      uSunColor: { value: new THREE.Color("#fff3db") },
      uAmbColor: { value: new THREE.Color("#9ab0cc") },
      uFogColor: { value: new THREE.Color("#b8d0e8") },
      uLightInt: { value: 1.0 },
    };

    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uMap: { value: atlasTex },
        ...this.uniforms,
      },
      transparent: true,
      depthWrite: true,
      side: THREE.DoubleSide,
      vertexShader: `
        attribute float aCell;
        attribute float aPhase;
        attribute float aFreq;
        attribute float aAmp;
        attribute float aFlip;
        attribute float aDim;
        uniform float uTime;
        uniform float uReactTime;
        uniform vec3 uReactOrigin;
        uniform float uReactStrength;
        varying vec2 vUv;
        varying vec2 vLocalUv;
        varying float vDim;
        varying float vCamDist;
        void main() {
          vDim = aDim;
          vLocalUv = uv;
          float col = mod(aCell, 4.0);
          float row = floor(aCell / 4.0);
          float uLocal = aFlip < 0.0 ? (1.0 - uv.x) : uv.x;
          vUv = vec2((col + uLocal) / 4.0, 1.0 - (row + (1.0 - uv.y)) / 4.0);

          vec3 instPos = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
          float sc = length(vec3(instanceMatrix[0][0], instanceMatrix[0][1], instanceMatrix[0][2]));

          // Lively desynchronized crowd breathing, chatter bob, weight sway + propagating radial shockwave jump!
          float idleY = abs(sin(uTime * aFreq * 3.14159 + aPhase)) * aAmp * 1.95;
          float swayX = sin(uTime * aFreq * 2.1 + aPhase) * aAmp * 1.25 * uv.y;
          float breathScaleY = 1.0 + sin(uTime * aFreq * 2.8 + aPhase) * 0.028;
          float dist = length(instPos.xz - uReactOrigin.xz);
          float rt = max(0.0, uTime - uReactTime - dist * 0.09);
          float jump = uReactStrength * sin(min(rt * 14.0, 3.14159)) * exp(-rt * 3.2);

          // Cylindrical billboard facing camera cleanly around world Y
          vec3 toCam = normalize(vec3(cameraPosition.x - instPos.x, 0.0, cameraPosition.z - instPos.z));
          vec3 right = normalize(cross(vec3(0.0, 1.0, 0.0), toCam));
          vec3 worldPos = instPos
            + right * ((position.x + swayX) * sc)
            + vec3(0.0, (position.y * breathScaleY + idleY + jump) * sc, 0.0);
          vCamDist = length(cameraPosition - worldPos);
          gl_Position = projectionMatrix * viewMatrix * vec4(worldPos, 1.0);
        }
      `,
      fragmentShader: `
        uniform sampler2D uMap;
        uniform vec3 uSunColor;
        uniform vec3 uAmbColor;
        uniform vec3 uFogColor;
        uniform float uLightInt;
        varying vec2 vUv;
        varying vec2 vLocalUv;
        varying float vDim;
        varying float vCamDist;
        void main() {
          vec4 c = texture2D(uMap, vUv);
          if (c.a < 0.18) discard;
          // Harmonized directional wrap + warm/cool scene light + subtle atmospheric fog so crowd blends naturally into 3D!
          float lum = dot(c.rgb, vec3(0.2126, 0.7152, 0.0722));
          float notInk = smoothstep(0.03, 0.14, lum);
          float sideShade = smoothstep(-0.35, 0.85, (vLocalUv.x - 0.5) * 2.0);
          vec3 lit = mix(uSunColor * 1.02, uAmbColor * 0.88, sideShade * 0.55) * uLightInt;
          vec3 col = c.rgb * mix(vec3(0.82), lit, notInk) * vDim;
          float fogF = smoothstep(8.0, 28.0, vCamDist) * 0.24;
          col = mix(col, uFogColor, fogF);
          gl_FragColor = vec4(col, c.a);
        }
      `,
    });

    this.mesh = new THREE.InstancedMesh(geo, mat, N);
    this.mesh.frustumCulled = false;

    const shGeo = new THREE.PlaneGeometry(0.95, 0.48);
    shGeo.rotateX(-Math.PI / 2);
    const shMat = new THREE.MeshBasicMaterial({
      map: contactTex,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    });
    this.shadowMesh = new THREE.InstancedMesh(shGeo, shMat, N);
    this.shadowMesh.frustumCulled = false;

    const dummy = new THREE.Object3D();
    for (let i = 0; i < N; i++) {
      const inst = instances[i];
      const sc = inst.scale ?? 0.88;
      dummy.position.set(inst.x, inst.y, inst.z);
      dummy.scale.setScalar(sc);
      dummy.updateMatrix();
      this.mesh.setMatrixAt(i, dummy.matrix);
      dummy.position.set(inst.x, inst.y + 0.02, inst.z);
      dummy.updateMatrix();
      this.shadowMesh.setMatrixAt(i, dummy.matrix);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
    this.shadowMesh.instanceMatrix.needsUpdate = true;

    parent.add(this.mesh, this.shadowMesh);
  }

  update(tSec: number) {
    this.uniforms.uTime.value = tSec;
  }

  triggerWave(origin: THREE.Vector3, triggerTimeSec: number, strength = 0.24) {
    this.uniforms.uReactOrigin.value.copy(origin);
    this.uniforms.uReactTime.value = triggerTimeSec;
    this.uniforms.uReactStrength.value = strength;
  }
}

/** Helper to generate natural staggered rows of background NPCs behind a rail, counter, or hillside! */
export function buildCrowdRows(
  rows: Array<{ z: number; xMin: number; xMax: number; count: number; y?: number; scale?: number; depthDim?: number; amp?: number }>,
  focalX = 0,
  seed = 777
): CrowdInstanceSpec[] {
  const r = createSeedRng(seed);
  const out: CrowdInstanceSpec[] = [];
  for (const row of rows) {
    for (let i = 0; i < row.count; i++) {
      const frac = row.count === 1 ? 0.5 : i / (row.count - 1);
      const x = row.xMin + (row.xMax - row.xMin) * frac + (r() - 0.5) * 0.35;
      const z = row.z + (r() - 0.5) * 0.38;
      out.push({
        x,
        y: row.y ?? 0,
        z,
        scale: (row.scale ?? 0.86) * (0.93 + r() * 0.14),
        flip: x < focalX ? 1 : -1, // wings naturally face inward toward hero!
        depthDim: row.depthDim ?? 0.78,
        amp: row.amp ?? 0.022,
      });
    }
  }
  return out;
}
