// ============================================================================
// Rick-Authentic 9-Mode Diegetic Visual Storytelling & Cinematography Kit
// Implements the exact visual representation primitives observed across V01–V10:
//   1. Emissive 3D Physics/Heat Track Highlighting (V08 coaster, V10 railroads)
//   2. Diegetic In-World Screens (CCTV, X-Ray, Dashcam, Mission Control, Calendar, Swatch, Newspaper)
//   3. Window-Bar Gobo Light & Volumetric Shaft (V02/V09 prison & dramatic interiors)
//   4. Shell-Fade X-Ray Cutaway Rig (V03 bomb fuse spool reveal)
//   5. First-Person 3D Vehicle/Cockpit POV Rig (V04, V07)
//   6. Continuous Multi-Scale Spline Camera Rig (V06 2 cuts, V08 4 cuts, V10 5 cuts)
//   7. Live Mid-Shot Atmosphere/Weather Lerp (`lerpAtmosphere`) + Rain Streak System
// ============================================================================
import * as THREE from "three";
import { clamp, lerp } from "./rickActingEngine";

// ---------------- 1. EMISSIVE 3D PHYSICS / HEAT HIGHLIGHT TRACK (V08, V10) ----------------

export interface EmissiveTrackRig {
  mesh: THREE.Mesh;
  mat: THREE.MeshStandardMaterial;
  setHeat: (u: number, palette?: "thermal" | "force_danger" | "force_safe") => void;
}

export function createEmissiveTrack(
  points: THREE.Vector3[],
  radius = 0.09,
  tubularSegments = 64
): EmissiveTrackRig {
  const curve = new THREE.CatmullRomCurve3(points);
  const geo = new THREE.TubeGeometry(curve, tubularSegments, radius, 12, false);
  const mat = new THREE.MeshStandardMaterial({
    color: "#6b7280",
    emissive: new THREE.Color("#000000"),
    emissiveIntensity: 0.0,
    roughness: 0.28,
    metalness: 0.72,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;

  const setHeat = (u: number, palette: "thermal" | "force_danger" | "force_safe" = "thermal") => {
    const c = clamp(u, 0, 1);
    if (palette === "thermal") {
      // V10 railroad thermal ramp: steel -> violet (May) -> gold (July) -> blazing magenta-red stress!
      const col = new THREE.Color();
      if (c < 0.35) col.lerpColors(new THREE.Color("#4b5563"), new THREE.Color("#7c3aed"), c / 0.35);
      else if (c < 0.70) col.lerpColors(new THREE.Color("#7c3aed"), new THREE.Color("#f59e0b"), (c - 0.35) / 0.35);
      else col.lerpColors(new THREE.Color("#f59e0b"), new THREE.Color("#ff2a5f"), (c - 0.70) / 0.30);
      mat.emissive.copy(col);
      mat.emissiveIntensity = c * 2.2;
    } else if (palette === "force_danger") {
      // V08 circular loop fatal cyan-white / blazing red G-force highlight
      mat.emissive.lerpColors(new THREE.Color("#38bdf8"), new THREE.Color("#ffffff"), c);
      mat.emissiveIntensity = c * 2.4;
    } else {
      // V08 gentle clothoid golden-orange safe zone
      mat.emissive.set("#fbbf24");
      mat.emissiveIntensity = c * 1.65;
    }
  };

  return { mesh, mat, setHeat };
}

// ---------------- 2. DIEGETIC IN-WORLD SCREENS, CALENDARS & SWATCHES ----------------

export type DiegeticScreenKind =
  | "cctv"
  | "xray"
  | "dashcam"
  | "mission_control"
  | "calendar"
  | "swatch"
  | "newspaper";

export interface DiegeticScreenOpts {
  title: string;
  subtitle?: string;
  accentHex?: string;
  timestamp?: string;
  badge?: string;
}

/** Creates a crisp procedural CanvasTexture for in-world diegetic UI (V01, V02, V07, V09, V10). */
export function makeDiegeticScreenTex(kind: DiegeticScreenKind, opts: DiegeticScreenOpts): THREE.CanvasTexture {
  const cv = document.createElement("canvas");
  cv.width = 512;
  cv.height = 384;
  const g = cv.getContext("2d")!;

  if (kind === "mission_control") {
    g.fillStyle = "#0e1522";
    g.fillRect(0, 0, 512, 384);
    g.fillStyle = opts.accentHex ?? "#dc2626";
    g.fillRect(18, 72, 476, 178);
    g.strokeStyle = "#fca5a5";
    g.lineWidth = 4;
    g.strokeRect(22, 76, 468, 170);
    g.fillStyle = "#facc15";
    g.font = "700 20px Consolas, monospace";
    g.fillText(opts.timestamp ?? "MET 012:04:17   MSG 0417", 24, 42);
    g.fillStyle = "#ffffff";
    g.textAlign = "center";
    g.font = "900 44px 'Segoe UI', Arial, sans-serif";
    g.fillText(opts.title.toUpperCase(), 256, 152);
    if (opts.subtitle) {
      g.font = "700 28px 'Segoe UI', Arial, sans-serif";
      g.fillText(opts.subtitle.toUpperCase(), 256, 206);
    }
    // Trajectory curve along bottom
    g.strokeStyle = "#38bdf8";
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(28, 338);
    g.quadraticCurveTo(220, 315, 482, 274);
    g.stroke();
    g.strokeStyle = "#f87171";
    g.setLineDash([10, 8]);
    g.beginPath();
    g.moveTo(28, 338);
    g.quadraticCurveTo(240, 330, 482, 352);
    g.stroke();
    g.setLineDash([]);
  } else if (kind === "cctv" || kind === "dashcam") {
    g.fillStyle = kind === "cctv" ? "#1c242b" : "#11161f";
    g.fillRect(0, 0, 512, 384);
    // Scanlines
    g.fillStyle = "rgba(255,255,255,0.05)";
    for (let y = 0; y < 384; y += 6) g.fillRect(0, y, 512, 2);
    g.strokeStyle = "rgba(255,255,255,0.65)";
    g.lineWidth = 4;
    // Corner brackets
    for (const [bx, by, sx, sy] of [[18, 18, 1, 1], [494, 18, -1, 1], [18, 366, 1, -1], [494, 366, -1, -1]]) {
      g.beginPath();
      g.moveTo(bx + sx * 32, by);
      g.lineTo(bx, by);
      g.lineTo(bx, by + sy * 32);
      g.stroke();
    }
    // Red REC dot
    g.fillStyle = "#ef4444";
    g.beginPath();
    g.arc(432, 42, 10, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#ffffff";
    g.font = "700 22px Consolas, monospace";
    g.fillText("REC", 450, 50);
    g.fillText(opts.title, 30, 50);
    g.fillText(opts.timestamp ?? "11/19/2026  02:47:15", 30, 350);
    if (opts.subtitle) {
      g.textAlign = "right";
      g.fillText(opts.subtitle, 482, 350);
    }
  } else if (kind === "xray") {
    g.fillStyle = "#081421";
    g.fillRect(0, 0, 512, 384);
    g.strokeStyle = "#22d3ee";
    g.lineWidth = 3;
    g.strokeRect(12, 12, 488, 360);
    // Glowing orange contraband silhouette (V02 #15)
    g.fillStyle = "#f97316";
    g.fillRect(148, 120, 216, 148);
    g.fillStyle = "#fef08a";
    g.textAlign = "center";
    g.font = "900 72px 'Segoe UI', sans-serif";
    g.fillText(opts.badge ?? "$", 256, 218);
    g.fillStyle = "#38bdf8";
    g.textAlign = "left";
    g.font = "700 22px Consolas, monospace";
    g.fillText(opts.title, 26, 48);
    g.fillStyle = "#fb923c";
    g.fillText(opts.subtitle ?? "ALERT: 97% MATCH", 26, 352);
  } else if (kind === "calendar") {
    // Physical wall/stand flipping calendar (V10 MAY -> JULY!)
    g.fillStyle = "#f8f6f0";
    g.fillRect(0, 0, 512, 384);
    g.fillStyle = opts.accentHex ?? "#dc2626";
    g.fillRect(0, 0, 512, 118);
    g.fillStyle = "#ffffff";
    g.textAlign = "center";
    g.font = "900 68px 'Segoe UI', Arial, sans-serif";
    g.fillText(opts.title.toUpperCase(), 256, 84);
    g.fillStyle = "#18181b";
    g.font = "900 148px 'Segoe UI', Arial, sans-serif";
    g.fillText(opts.subtitle ?? "15", 256, 286);
    g.strokeStyle = "#1a171f";
    g.lineWidth = 10;
    g.strokeRect(5, 5, 502, 374);
  } else if (kind === "swatch") {
    // Pantone color swatch card (V09 P-618!)
    g.fillStyle = "#ffffff";
    g.fillRect(0, 0, 512, 384);
    g.fillStyle = opts.accentHex ?? "#f48fb1";
    g.fillRect(24, 24, 464, 250);
    g.fillStyle = "#1a171f";
    g.font = "900 48px 'Segoe UI', Arial, sans-serif";
    g.fillText(opts.title, 28, 336);
    if (opts.subtitle) {
      g.font = "600 22px 'Segoe UI', Arial, sans-serif";
      g.fillStyle = "#52525b";
      g.fillText(opts.subtitle, 28, 366);
    }
    g.strokeStyle = "#1a171f";
    g.lineWidth = 8;
    g.strokeRect(4, 4, 504, 376);
  } else {
    // Vintage folded newspaper front page (V10 CLICKETY-CLACK!)
    g.fillStyle = "#ede6d6";
    g.fillRect(0, 0, 512, 384);
    g.fillStyle = "#18181b";
    g.fillRect(24, 24, 464, 10);
    g.fillRect(24, 86, 464, 6);
    g.textAlign = "center";
    g.font = "900 44px Georgia, serif";
    g.fillText(opts.badge ?? "DAILY CHRONICLE", 256, 74);
    g.font = "900 48px 'Arial Black', sans-serif";
    g.fillText(opts.title.toUpperCase(), 256, 162);
    if (opts.subtitle) {
      g.font = "700 24px Georgia, serif";
      g.fillText(opts.subtitle, 256, 206);
    }
    g.fillStyle = "#57534e";
    for (let row = 0; row < 5; row++) {
      g.fillRect(32, 236 + row * 24, 204, 10);
      g.fillRect(272, 236 + row * 24, 208, 10);
    }
  }

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createDiegeticScreen(
  kind: DiegeticScreenKind,
  opts: DiegeticScreenOpts,
  width = 2.4,
  height = 1.8
): THREE.Group {
  const grp = new THREE.Group();
  const frame = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.14, height + 0.14, 0.10),
    new THREE.MeshStandardMaterial({ color: "#1f242d", roughness: 0.42, metalness: 0.55 })
  );
  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    new THREE.MeshBasicMaterial({ map: makeDiegeticScreenTex(kind, opts) })
  );
  screen.position.z = 0.056;
  grp.add(frame, screen);
  return grp;
}

// ---------------- 3. WINDOW-BAR GOBO SPOTLIGHT & LIGHT SHAFT (V02, V09) ----------------

export function makeWindowGoboTex(cols = 4, rows = 2): THREE.CanvasTexture {
  const cv = document.createElement("canvas");
  cv.width = 256;
  cv.height = 256;
  const g = cv.getContext("2d")!;
  g.fillStyle = "#000000";
  g.fillRect(0, 0, 256, 256);
  const pad = 26;
  g.fillStyle = "#ffffff";
  g.fillRect(pad, pad, 256 - pad * 2, 256 - pad * 2);
  g.fillStyle = "#000000";
  for (let c = 1; c < cols; c++) {
    const x = pad + ((256 - pad * 2) * c) / cols;
    g.fillRect(x - 6, pad, 12, 256 - pad * 2);
  }
  for (let r = 1; r < rows; r++) {
    const y = pad + ((256 - pad * 2) * r) / rows;
    g.fillRect(pad, y - 6, 256 - pad * 2, 12);
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createWindowGoboLight(
  parent: THREE.Object3D,
  pos: [number, number, number],
  target: [number, number, number],
  opts: { color?: string; intensity?: number; cols?: number; rows?: number; angle?: number } = {}
): THREE.SpotLight {
  const spot = new THREE.SpotLight(opts.color ?? "#e6f0ff", opts.intensity ?? 26, 26, opts.angle ?? 0.52, 0.35, 1.3);
  spot.position.set(...pos);
  spot.target.position.set(...target);
  spot.castShadow = true;
  spot.shadow.mapSize.set(1024, 1024);
  spot.map = makeWindowGoboTex(opts.cols ?? 4, opts.rows ?? 2);
  parent.add(spot, spot.target);
  return spot;
}

// ---------------- 4. SHELL-FADE X-RAY CUTAWAY RIG (V03 BOMB SPOOL) ----------------

export function setShellFade(outerMesh: THREE.Mesh, innerGroup: THREE.Object3D, revealU: number) {
  const u = clamp(revealU, 0, 1);
  const mat = outerMesh.material as THREE.MeshStandardMaterial;
  mat.transparent = u > 0.01;
  mat.opacity = 1 - u * 0.86;
  mat.depthWrite = u < 0.25;
  innerGroup.visible = u > 0.05;
}

// ---------------- 5. FIRST-PERSON 3D VEHICLE / COCKPIT POV RIG (V04, V07) ----------------

export interface CockpitRig {
  root: THREE.Group;
  wheel: THREE.Group;
  setSteer: (angleRad: number) => void;
}

export function createFirstPersonCockpitRig(type: "car" | "plane" = "car"): CockpitRig {
  const root = new THREE.Group();
  const dashMat = new THREE.MeshStandardMaterial({ color: "#232730", roughness: 0.65, metalness: 0.15 });
  const trimMat = new THREE.MeshStandardMaterial({ color: "#4a5160", roughness: 0.35, metalness: 0.65 });
  const glowGreen = new THREE.MeshBasicMaterial({ color: "#4ade80" });
  const glowAmber = new THREE.MeshBasicMaterial({ color: "#fbbf24" });

  // Dashboard cowling
  const dash = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.55, 0.72), dashMat);
  dash.position.set(0, -0.52, -0.92);
  root.add(dash);

  // Backlit instrument cluster gauges
  for (const [gx, col] of [[-0.24, glowGreen], [0.0, glowAmber], [0.24, glowGreen]] as Array<[number, THREE.Material]>) {
    const dial = new THREE.Mesh(new THREE.CircleGeometry(0.085, 20), col);
    dial.position.set(gx, -0.34, -0.555);
    root.add(dial);
  }

  // Left & Right A-Pillars framing the windshield
  for (const sx of [-1, 1]) {
    const pil = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.35, 0.10), dashMat);
    pil.position.set(sx * 0.92, 0.18, -0.82);
    pil.rotation.z = sx * 0.18;
    root.add(pil);
  }

  // Steering Wheel / Airplane Yoke
  const wheel = new THREE.Group();
  wheel.position.set(type === "car" ? -0.34 : 0.0, -0.34, -0.56);
  if (type === "car") {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.028, 12, 28), dashMat);
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.036, 0.03), trimMat);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.05, 16), trimMat);
    hub.rotation.x = Math.PI / 2;
    wheel.add(rim, spoke, hub);
  } else {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.045, 0.045), dashMat);
    for (const sx of [-0.21, 0.21]) {
      const horn = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.24, 10), dashMat);
      horn.position.set(sx, 0.10, 0);
      wheel.add(horn);
    }
    wheel.add(bar);
  }
  root.add(wheel);

  return {
    root,
    wheel,
    setSteer: (angleRad: number) => {
      wheel.rotation.z = angleRad;
    },
  };
}

// ---------------- 6. CONTINUOUS MULTI-SCALE SPLINE CAMERA RIG (V06, V08, V10) ----------------

export class SplineCameraRig {
  private posCurve: THREE.CatmullRomCurve3;
  private lookCurve: THREE.CatmullRomCurve3;
  private fovKeys: number[];

  constructor(
    posPoints: Array<[number, number, number]>,
    lookPoints: Array<[number, number, number]>,
    fovKeys: number[] = []
  ) {
    this.posCurve = new THREE.CatmullRomCurve3(posPoints.map((p) => new THREE.Vector3(...p)));
    this.lookCurve = new THREE.CatmullRomCurve3(lookPoints.map((p) => new THREE.Vector3(...p)));
    this.fovKeys = fovKeys;
  }

  sample(uRaw: number): { pos: [number, number, number]; look: [number, number, number]; fov: number; focusDist: number } {
    const u = clamp(uRaw, 0, 1);
    const p = this.posCurve.getPoint(u);
    const l = this.lookCurve.getPoint(u);
    let fov = 44;
    if (this.fovKeys.length >= 2) {
      const s = u * (this.fovKeys.length - 1);
      const i = Math.min(this.fovKeys.length - 2, Math.floor(s));
      fov = lerp(this.fovKeys[i], this.fovKeys[i + 1], s - i);
    }
    return { pos: [p.x, p.y, p.z], look: [l.x, l.y, l.z], fov, focusDist: p.distanceTo(l) };
  }
}

// ---------------- 7. LIVE MID-SHOT ATMOSPHERE & WEATHER LERP (V06 RAIN -> DAWN) ----------------

export interface AtmosPreset {
  sunCol: string;
  sunInt: number;
  hemiSky: string;
  hemiGround: string;
  hemiInt: number;
  ambInt: number;
  fogCol: string;
  fogNear: number;
  fogFar: number;
  /** Suggested 2D-character rim highlight & ambient mood tag for emotional color scripts. */
  rimCol?: string;
  mood?: string;
}

export type AtmosPresetName =
  | "bright_noon_day"
  | "morning_meadow_fresh"
  | "arctic_alpine"
  | "emerald_canopy"
  | "clinical_sterile"
  | "overcast_dread"
  | "cyber_teal_mystery"
  | "crimson_crisis"
  | "day_crisp"
  | "golden"
  | "twilight_neon"
  | "moonlit_night"
  | "rain_storm"
  | "prison_noir";

export const RICK_ATMOS_PRESETS: Record<AtmosPresetName, AtmosPreset> = {
  // --- BRIGHT DAYLIGHT & EMOTIONAL NON-ORANGE PALETTES (DEFAULT FOR DAYTIME STORIES!) ---
  bright_noon_day:      { sunCol: "#ffffff", sunInt: 3.25, hemiSky: "#9ed4ff", hemiGround: "#5d7d5e", hemiInt: 0.96, ambInt: 0.28, fogCol: "#d8edff", fogNear: 30, fogFar: 120, rimCol: "#e8f6ff", mood: "Crisp bright midday clarity, optimism, openness" },
  morning_meadow_fresh: { sunCol: "#fcfef8", sunInt: 3.05, hemiSky: "#b9e2ff", hemiGround: "#557d55", hemiInt: 0.92, ambInt: 0.25, fogCol: "#d6eefc", fogNear: 26, fogFar: 108, rimCol: "#f0f9ff", mood: "Fresh lively daylight, everyday slice-of-life" },
  arctic_alpine:        { sunCol: "#f2f8ff", sunInt: 3.15, hemiSky: "#7ec4fb", hemiGround: "#8eaac7", hemiInt: 0.94, ambInt: 0.26, fogCol: "#cae2f8", fogNear: 28, fogFar: 118, rimCol: "#dbeeff", mood: "High-altitude scale, crisp isolation, breath-taking clarity" },
  emerald_canopy:       { sunCol: "#f6fff2", sunInt: 2.85, hemiSky: "#a7e3d4", hemiGround: "#335e47", hemiInt: 0.86, ambInt: 0.22, fogCol: "#90b8a6", fogNear: 20, fogFar: 86,  rimCol: "#d9ffe8", mood: "Lush nature adventure, mystery in woods, organic vitality" },
  clinical_sterile:     { sunCol: "#f5f9ff", sunInt: 2.90, hemiSky: "#e3efff", hemiGround: "#8b98a6", hemiInt: 0.98, ambInt: 0.30, fogCol: "#dce6f2", fogNear: 22, fogFar: 90,  rimCol: "#ffffff", mood: "Objective truth, lab/hospital/courtroom, cold facts" },
  overcast_dread:       { sunCol: "#cad6e4", sunInt: 1.95, hemiSky: "#8496ab", hemiGround: "#3b434d", hemiInt: 0.72, ambInt: 0.22, fogCol: "#637282", fogNear: 16, fogFar: 64,  rimCol: "#c7d6e6", mood: "Unease, doubt, oppressive routine, creeping fear" },
  cyber_teal_mystery:   { sunCol: "#8be9f8", sunInt: 2.25, hemiSky: "#2a4a6b", hemiGround: "#182433", hemiInt: 0.68, ambInt: 0.18, fogCol: "#112336", fogNear: 15, fogFar: 62,  rimCol: "#67e8f9", mood: "Secret discovery, nocturnal suspense, high-tech/noir intrigue" },
  crimson_crisis:       { sunCol: "#dbe3f0", sunInt: 2.55, hemiSky: "#4c3657", hemiGround: "#281b26", hemiInt: 0.56, ambInt: 0.16, fogCol: "#261928", fogNear: 14, fogFar: 58,  rimCol: "#fda4af", mood: "Peak danger, betrayal, high-stakes climax (pair with red/coral point light)" },
  // --- CLASSIC PRESETS (use `golden` ONLY when emotion genuinely calls for sunset/nostalgia/warmth!) ---
  day_crisp:            { sunCol: "#fffaf2", sunInt: 3.10, hemiSky: "#c8e6ff", hemiGround: "#6e7a6b", hemiInt: 0.92, ambInt: 0.25, fogCol: "#cfe4f5", fogNear: 26, fogFar: 104, rimCol: "#eef8ff", mood: "Balanced neutral daylight" },
  golden:               { sunCol: "#ffd8a4", sunInt: 2.95, hemiSky: "#ffe2be", hemiGround: "#5e4a38", hemiInt: 0.82, ambInt: 0.22, fogCol: "#c99e76", fogNear: 20, fogFar: 86,  rimCol: "#ffe6b8", mood: "Nostalgia, memory flashback, warm triumph (NEVER default whole film!)" },
  twilight_neon:        { sunCol: "#cfdcf0", sunInt: 2.30, hemiSky: "#8ea8cc", hemiGround: "#3c3c48", hemiInt: 0.78, ambInt: 0.24, fogCol: "#252c3e", fogNear: 18, fogFar: 74,  rimCol: "#93c5fd", mood: "Dusk transition, urban neon mood" },
  moonlit_night:        { sunCol: "#d4e2f4", sunInt: 2.15, hemiSky: "#7c94b8", hemiGround: "#282e38", hemiInt: 0.68, ambInt: 0.20, fogCol: "#1c2330", fogNear: 16, fogFar: 68,  rimCol: "#bfdbfe", mood: "Quiet night, stealth, solitude" },
  rain_storm:           { sunCol: "#b4c4d8", sunInt: 1.55, hemiSky: "#64768c", hemiGround: "#262c34", hemiInt: 0.62, ambInt: 0.18, fogCol: "#26303c", fogNear: 12, fogFar: 52,  rimCol: "#cbd5e1", mood: "Downpour, grief, harsh obstacle" },
  prison_noir:          { sunCol: "#dce6f5", sunInt: 2.40, hemiSky: "#7084a0", hemiGround: "#2a2e36", hemiInt: 0.46, ambInt: 0.14, fogCol: "#1e2530", fogNear: 14, fogFar: 56,  rimCol: "#e2e8f0", mood: "High-contrast entrapment, interrogation, stark drama" },
};

/** Smoothly interpolates live 3D lights & fog mid-shot (e.g., daylight -> pouring rain -> sunrise!). */
export function lerpAtmosphere(
  lights: { sun: THREE.DirectionalLight; hemi: THREE.HemisphereLight; amb: THREE.AmbientLight },
  scene: THREE.Scene,
  from: AtmosPreset,
  to: AtmosPreset,
  uRaw: number
) {
  const u = clamp(uRaw, 0, 1);
  lights.sun.color.lerpColors(new THREE.Color(from.sunCol), new THREE.Color(to.sunCol), u);
  lights.sun.intensity = lerp(from.sunInt, to.sunInt, u);
  lights.hemi.color.lerpColors(new THREE.Color(from.hemiSky), new THREE.Color(to.hemiSky), u);
  lights.hemi.groundColor.lerpColors(new THREE.Color(from.hemiGround), new THREE.Color(to.hemiGround), u);
  lights.hemi.intensity = lerp(from.hemiInt, to.hemiInt, u);
  lights.amb.intensity = lerp(from.ambInt, to.ambInt, u);
  const fc = new THREE.Color(from.fogCol).lerp(new THREE.Color(to.fogCol), u);
  if (scene.fog instanceof THREE.Fog) {
    scene.fog.color.copy(fc);
    scene.fog.near = lerp(from.fogNear, to.fogNear, u);
    scene.fog.far = lerp(from.fogFar, to.fogFar, u);
  } else {
    scene.fog = new THREE.Fog(fc, lerp(from.fogNear, to.fogNear, u), lerp(from.fogFar, to.fogFar, u));
  }
}
