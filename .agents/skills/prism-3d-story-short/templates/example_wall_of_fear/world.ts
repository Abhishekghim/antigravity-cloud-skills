// "THE WALL CALLED FEAR" — 6 Unified Real-Scale PBR 3D Worlds + Real 3D Lighting on Prism-Toon KurzChar v6.3!
//   Zone "aerial" (x = -80):  3D Aerial Miniature Circular Ring-Walled Storybook Town (ZERO spoiler of outside!)
//   Zone "town"   (x = 0):    Quiet Everyday Street + 32m Cloud-Shrouded Monolith Wall + Elevated Rooftop Balcony + Act II Plaza
//   Zone "cafe"   (x = -140): Cozy Sunlit Town Cafe Interior (oak table, steaming coffee, arched window to wall, Window-Bar Gobo!)
//   Zone "dream"  (x = -210..-270): 3-Stage Luminous Golden Dreamscape ("Your dreams" / "your confidence" / "best version of you")
//   Zone "cliff"  (x = 60):   Sheer 3/4 Vertical Stone Cliff Corner Over Dizzying Cloud-Sea Abyss
//   Zone "summit" (x = 120):  Golden Sunset Summit Parapet + 1,600 Wind-Swaying 3D Grass + Unclipped Carved "F E A R" Reveal!
import * as THREE from "three";
import { staticFile } from "remotion";
import {
  buildWindInstancedGrass,
  clamp01,
  createSeedRng,
  lerp,
  makeCobbleTex,
  makeDustPuffTex,
  makeFieldstoneTex,
  makeNaturalContactShadowTex,
  makePlasterTex,
  makeSoftMoteTex,
  makeWeatheredWoodTex,
  RICK_CARD_LIGHT_UNIFORMS,
} from "../../lib/rick2026Kit";
import {
  ActingBeat,
  displacementPhase,
  evaluateActorTimeline,
  makeStartleFlinch,
  smartBlink,
  springStep,
} from "../../lib/rickActingEngine";
import { LiveRickActorV2, RickCastRegistry, RickCrowdLayer, buildCrowdRows } from "../../lib/rickCrowdEngine";
import { RICK_ATMOS_PRESETS, createWindowGoboLight, lerpAtmosphere } from "../../lib/diegeticVisualKit";
import {
  ReusableTownHandle,
  buildReusableTown,
  buildSculptedRockyCliffWall,
  makeRockyCliffTex,
  makeRoofTileTex,
  rockyCliffRelief,
} from "../../lib/reusableTownKit";
import { TOWN_NPC_VARIANTS, WALL_CAST } from "./cast";
import { FPS, WallZoneId, cliffLeoY, shotAt } from "./story";

export interface WallAssets {
  matteTownSky: THREE.Texture;
  matteCliffClouds: THREE.Texture;
  matteGoldenValley: THREE.Texture;
}

function loadMatte(url: string): Promise<THREE.Texture> {
  const loader = new THREE.TextureLoader();
  return loader.loadAsync(url).then((tex) => {
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  });
}

export async function loadWallAssets(): Promise<WallAssets> {
  const [matteTownSky, matteCliffClouds, matteGoldenValley] = await Promise.all([
    loadMatte(staticFile("wall_of_fear/matte_walled_sky.jpg")),
    loadMatte(staticFile("wall_of_fear/matte_cliff_clouds.jpg")),
    loadMatte(staticFile("wall_of_fear/matte_golden_valley.jpg")),
  ]);
  return { matteTownSky, matteCliffClouds, matteGoldenValley };
}

/** Soft golden radial sunburst glow texture for Dream Vision & sunlit shafts. */
function makeSunburstTex(): THREE.CanvasTexture {
  const cv = document.createElement("canvas");
  cv.width = 512;
  cv.height = 512;
  const g = cv.getContext("2d")!;
  const rad = g.createRadialGradient(256, 256, 14, 256, 256, 248);
  rad.addColorStop(0.0, "rgba(255,248,200,0.92)");
  rad.addColorStop(0.28, "rgba(253,224,110,0.54)");
  rad.addColorStop(0.62, "rgba(245,158,11,0.16)");
  rad.addColorStop(1.0, "rgba(245,158,11,0.0)");
  g.fillStyle = rad;
  g.fillRect(0, 0, 512, 512);
  g.save();
  g.translate(256, 256);
  for (let i = 0; i < 12; i++) {
    g.rotate((Math.PI * 2) / 12);
    const rg = g.createLinearGradient(0, 0, 245, 0);
    rg.addColorStop(0, "rgba(255,248,210,0.34)");
    rg.addColorStop(1, "rgba(255,220,120,0.0)");
    g.fillStyle = rg;
    g.beginPath();
    g.moveTo(0, -5);
    g.lineTo(245, -24);
    g.lineTo(245, 24);
    g.lineTo(0, 5);
    g.closePath();
    g.fill();
  }
  g.restore();
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Soft vertical feathered light beam texture (ZERO harsh polygon cone edges!). */
function makeSoftShaftTex(): THREE.CanvasTexture {
  const cv = document.createElement("canvas");
  cv.width = 256;
  cv.height = 512;
  const g = cv.getContext("2d")!;
  const hg = g.createLinearGradient(0, 0, 256, 0);
  hg.addColorStop(0.0, "rgba(255,240,180,0.0)");
  hg.addColorStop(0.28, "rgba(255,240,180,0.22)");
  hg.addColorStop(0.5, "rgba(255,248,210,0.52)");
  hg.addColorStop(0.72, "rgba(255,240,180,0.22)");
  hg.addColorStop(1.0, "rgba(255,240,180,0.0)");
  g.fillStyle = hg;
  g.fillRect(0, 0, 256, 512);
  const vg = g.createLinearGradient(0, 0, 0, 512);
  vg.addColorStop(0.0, "rgba(0,0,0,0.0)");
  vg.addColorStop(0.18, "rgba(0,0,0,1.0)");
  vg.addColorStop(0.85, "rgba(0,0,0,0.85)");
  vg.addColorStop(1.0, "rgba(0,0,0,0.0)");
  g.globalCompositeOperation = "destination-in";
  g.fillStyle = vg;
  g.fillRect(0, 0, 256, 512);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Weathered carved stone face texture reading "F E A R" — centered inside safe 9:16 width! */
function makeCarvedFearWallTex(): THREE.CanvasTexture {
  const cv = document.createElement("canvas");
  cv.width = 1536;
  cv.height = 768;
  const g = cv.getContext("2d")!;
  g.fillStyle = "#5c6470";
  g.fillRect(0, 0, 1536, 768);
  const shades = ["#68707d", "#747c89", "#606875", "#7a828f"];
  for (let row = 0; row < 10; row++) {
    const off = (row % 2) * 76;
    for (let col = -1; col < 12; col++) {
      g.fillStyle = shades[(row * 5 + col + 20) % shades.length];
      g.fillRect(col * 152 + off + 4, row * 77 + 4, 144, 69);
    }
  }
  g.fillStyle = "rgba(28,33,44,0.22)";
  g.fillRect(290, 215, 956, 260);
  g.strokeStyle = "rgba(255,228,175,0.40)";
  g.lineWidth = 6;
  g.strokeRect(294, 219, 948, 252);
  const topGrad = g.createLinearGradient(0, 0, 0, 155);
  topGrad.addColorStop(0, "rgba(255,214,140,0.42)");
  topGrad.addColorStop(1, "rgba(255,214,140,0.0)");
  g.fillStyle = topGrad;
  g.fillRect(0, 0, 1536, 155);

  g.textAlign = "center";
  g.textBaseline = "middle";
  g.font = "900 148px 'Georgia', serif";
  g.fillStyle = "rgba(255,232,184,0.62)";
  g.fillText("F  E  A  R", 772, 353);
  g.fillStyle = "#1c212b";
  g.fillText("F  E  A  R", 768, 346);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Storybook timber-and-plaster cottage with timber cross-beams, warm glowing recessed windows & pitched roof! */
function makeCottage(plasterHex: string, roofHex: string, seed: number, sc = 1.0): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(3.4, 3.8, 3.2),
    new THREE.MeshStandardMaterial({ map: makePlasterTex(plasterHex, seed), roughness: 0.84 })
  );
  body.position.y = 1.9;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(2.95, 2.2, 4),
    new THREE.MeshStandardMaterial({ color: roofHex, roughness: 0.72 })
  );
  roof.rotation.y = Math.PI / 4;
  roof.position.y = 4.9;
  roof.castShadow = true;
  g.add(roof);

  const frameMat = new THREE.MeshStandardMaterial({ color: "#4d3321", roughness: 0.70 });
  const glowMat = new THREE.MeshBasicMaterial({ color: "#fef08a" });
  const hBeam = new THREE.Mesh(new THREE.BoxGeometry(3.48, 0.16, 3.28), frameMat);
  hBeam.position.y = 3.65;
  g.add(hBeam);
  for (const wx of [-0.85, 0.85]) {
    const fr = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.96, 0.16), frameMat);
    fr.position.set(wx, 2.38, 1.62);
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.76), glowMat);
    gl.position.set(wx, 2.38, 1.72);
    g.add(fr, gl);
  }
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.72, 0.16), frameMat);
  door.position.set(0, 0.86, 1.62);
  g.add(door);
  g.scale.setScalar(sc);
  return g;
}

/** Iconic Glowing 3D Golden Trophy + Twin Curved Handles + Orbiting Stars + Billboarded Sunburst Aura! */
function buildDreamTrophy(): { root: THREE.Group; spinPart: THREE.Group; glowBillboard: THREE.Group } {
  const root = new THREE.Group();
  const spinPart = new THREE.Group();
  const glowBillboard = new THREE.Group();
  const goldMat = new THREE.MeshStandardMaterial({
    color: "#fde047",
    emissive: new THREE.Color("#f59e0b"),
    emissiveIntensity: 0.65,
    roughness: 0.20,
    metalness: 0.82,
  });
  const marbleMat = new THREE.MeshStandardMaterial({ color: "#f8fafc", roughness: 0.36, metalness: 0.12 });

  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.40, 1.18, 24), goldMat);
  cup.position.y = 0.68;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.82, 0.072, 12, 28), goldMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 1.26;
  for (const side of [-1, 1]) {
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.40, 0.07, 10, 20, Math.PI * 1.15), goldMat);
    handle.position.set(side * 0.74, 0.78, 0);
    handle.rotation.z = side > 0 ? -Math.PI * 0.55 : Math.PI * 0.42;
    spinPart.add(handle);
  }
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 0.68, 16), goldMat);
  stem.position.y = -0.14;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.06, 10, 20), goldMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = -0.08;
  const pedTop = new THREE.Mesh(new THREE.CylinderGeometry(0.60, 0.68, 0.24, 20), goldMat);
  pedTop.position.y = -0.56;
  const pedBase = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.34, 1.44), marbleMat);
  pedBase.position.y = -0.84;

  const starGeo = new THREE.OctahedronGeometry(0.19, 0);
  const starMat = new THREE.MeshBasicMaterial({ color: "#fef9c3" });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3;
    const st = new THREE.Mesh(starGeo, starMat);
    st.position.set(Math.cos(a) * 1.68, 0.45 + Math.sin(a * 2) * 0.55, Math.sin(a) * 1.05);
    spinPart.add(st);
  }
  spinPart.add(cup, rim, stem, ring, pedTop, pedBase);

  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(1.78, 0.048, 12, 48),
    new THREE.MeshBasicMaterial({ color: "#fef08a", transparent: true, opacity: 0.84 })
  );
  halo.position.set(0, 0.38, -0.35);
  const glow = new THREE.Mesh(
    new THREE.PlaneGeometry(6.4, 6.4),
    new THREE.MeshBasicMaterial({
      map: makeSunburstTex(),
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  glow.position.set(0, 0.38, -0.78);
  glowBillboard.add(halo, glow);

  root.add(spinPart, glowBillboard);
  return { root, spinPart, glowBillboard };
}

/**
 * Crisp faceted angular beveled granite cliff slab / terraced ledge geometry (`ExtrudeGeometry` ->
 * flat climbable top shelf, sharp sunlit rock planes, cool shadowed underside — ZERO oval egg-potatoes!).
 */
function makeAngularGraniteSlabGeo(w: number, h: number, d: number, seed = 1): THREE.BufferGeometry {
  const r = createSeedRng(seed);
  const sh = new THREE.Shape();
  // Flat-ish climbable top ledge (`y = +h*0.5`) tapering to rugged angular faceted underside!
  sh.moveTo(-w * 0.48, h * 0.46);
  sh.lineTo(w * (0.42 + r() * 0.12), h * (0.48 + (r() - 0.5) * 0.08));
  sh.lineTo(w * (0.50 + r() * 0.10), h * (0.04 + (r() - 0.5) * 0.12));
  sh.lineTo(w * (0.28 + r() * 0.16), -h * (0.48 + r() * 0.10));
  sh.lineTo(-w * (0.36 + r() * 0.12), -h * (0.44 + r() * 0.10));
  sh.lineTo(-w * (0.52 + r() * 0.08), -h * (0.05 + (r() - 0.5) * 0.12));
  sh.closePath();
  const geo = new THREE.ExtrudeGeometry(sh, {
    depth: d,
    bevelEnabled: true,
    bevelThickness: Math.min(w, h, d) * 0.14,
    bevelSize: Math.min(w, h, d) * 0.11,
    bevelSegments: 1,
  });
  geo.translate(0, 0, -d * 0.5);
  geo.computeVertexNormals();
  return geo;
}

export class WallOfFearWorld {
  root = new THREE.Group();
  private sun: THREE.DirectionalLight;
  private hemi: THREE.HemisphereLight;
  private amb: THREE.AmbientLight;
  private practicalPt: THREE.PointLight;
  private zoneGroups: Record<WallZoneId, THREE.Group>;

  private aerialTown!: ReusableTownHandle;
  private townCrowd!: RickCrowdLayer;
  private balcGroup!: THREE.Group;
  private dreamTrophy!: THREE.Group;
  private dreamSpin!: THREE.Group;
  private dreamGlow!: THREE.Group;
  private dreamConfGlow!: THREE.Mesh;
  private dreamCrestGlow!: THREE.Mesh;
  private skyBirds: THREE.Group[] = [];
  private cliffBirds: THREE.Group[] = [];
  private dustPuffs: THREE.Mesh[] = [];
  private pebbles: THREE.Mesh[] = [];
  private motes: THREE.Mesh[] = [];
  private breakRockHold!: THREE.Mesh;
  private cliffSunShaft!: THREE.Mesh;
  private windGrassUniforms!: { uTime: { value: number } };
  private actors: LiveRickActorV2[] = [];
  private registry = new RickCastRegistry();

  constructor(assets: WallAssets) {
    const r = createSeedRng(20261201);

    this.sun = new THREE.DirectionalLight("#fff1d6", 2.7);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.camera.left = -28;
    this.sun.shadow.camera.right = 28;
    this.sun.shadow.camera.top = 28;
    this.sun.shadow.camera.bottom = -20;
    this.sun.shadow.camera.near = 1;
    this.sun.shadow.camera.far = 95;
    this.sun.shadow.bias = -0.0004;
    this.root.add(this.sun, this.sun.target);

    this.hemi = new THREE.HemisphereLight("#cfe4ff", "#4a4e5a", 0.78);
    this.amb = new THREE.AmbientLight("#ffffff", 0.18);
    this.practicalPt = new THREE.PointLight("#fbbf24", 4.5, 18);
    this.root.add(this.hemi, this.amb, this.practicalPt);

    const contactTex = makeNaturalContactShadowTex();
    const puffTex = makeDustPuffTex(77);
    const sunburstTex = makeSunburstTex();
    const shaftTex = makeSoftShaftTex();

    // =========================================================================
    // ZONE A (x = -360): GRAND REUSABLE NON-MINECRAFT 3D TOWN (~165 BUILDINGS, CANAL, CLOCKTOWER, WINDMILL, ROCKY RING!)
    // =========================================================================
    this.aerialTown = buildReusableTown({
      seed: 4242,
      theme: "storybook_medieval",
      timeOfDay: "morning",
      townRadius: 54.0,
      enclosingWall: { enabled: true, radius: 62.5, height: 44.0, outerMist: true },
      contactTex,
    });
    const zAerial = this.aerialTown.group;
    zAerial.position.set(-360, 0, 0);
    this.root.add(zAerial);

    // =========================================================================
    // ZONE B (x = 0): QUIET EVERYDAY STREET + 38m SCULPTED ROCKY CLIFF WALL + BALCONY + ACT II FLASHBACK PLAZA
    // =========================================================================
    const zTown = new THREE.Group();
    const skyTown = new THREE.Mesh(
      new THREE.PlaneGeometry(110, 68),
      new THREE.MeshBasicMaterial({ map: assets.matteTownSky, fog: false })
    );
    skyTown.position.set(0, 22.0, -28);
    zTown.add(skyTown);

    const townFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(38, 34),
      new THREE.MeshStandardMaterial({ map: makeCobbleTex(9, 9, 101), color: "#c8c2b8", roughness: 0.84 })
    );
    townFloor.rotation.x = -Math.PI / 2;
    townFloor.receiveShadow = true;
    zTown.add(townFloor);

    // COLOSSAL 38m CONCAVE SCULPTED NATURAL ROCKY CLIFF WALL (ZERO flat bricks or smooth stair edges!)
    const mainWall = buildSculptedRockyCliffWall(64, 40, 48, 50, {
      curveRadius: 62,
      seed: 102,
      repX: 9,
      repY: 6,
    });
    (mainWall.material as THREE.MeshStandardMaterial).flatShading = true;
    mainWall.position.set(0, 18.5, -9.8);
    zTown.add(mainWall);

    // Jagged natural foothill rock boulders lining the base where town cobblestones meet sheer mountain cliff!
    const rockFootMat = new THREE.MeshStandardMaterial({
      map: makeRockyCliffTex(109, 2, 2),
      color: "#b4afa7",
      emissive: "#262b34",
      emissiveIntensity: 0.14,
      roughness: 0.88,
      flatShading: true,
    });
    for (let i = 0; i < 14; i++) {
      const bx = -13 + i * 2.0 + (r() - 0.5) * 0.8;
      const sx = 1.1 + r() * 1.4;
      const sy = 0.8 + r() * 1.6;
      const sz = 0.9 + r() * 1.1;
      const bld = new THREE.Mesh(new THREE.DodecahedronGeometry(1.0, 1), rockFootMat);
      bld.scale.set(sx, sy, sz);
      bld.position.set(bx, sy * 0.42, -8.8 + (r() - 0.5) * 0.9);
      bld.rotation.set(r() * 0.6, r() * 3.14, r() * 0.6);
      bld.castShadow = true;
      bld.receiveShadow = true;
      zTown.add(bld);
    }

    // Thick luminous white cloud-bank shrouding the top of the 32m wall (`y = 21..33m`) -> "nobody has ever seen the top"!
    const topCloudMat = new THREE.MeshBasicMaterial({ map: puffTex, color: "#f1f6fc", transparent: true, opacity: 0.86, depthWrite: false });
    for (const [cx, cy, cz, cw, ch] of [
      [-6.5, 22.5, -7.2, 16, 7.5],
      [6.2, 24.0, -7.0, 16, 8.0],
      [0.0, 26.5, -6.6, 20, 9.5],
      [-4.2, 29.5, -6.2, 18, 9.0],
      [4.5, 30.2, -6.4, 18, 9.2],
      [0.0, 32.5, -5.8, 24, 10.5],
    ]) {
      const cl = new THREE.Mesh(new THREE.PlaneGeometry(cw, ch), topCloudMat);
      cl.position.set(cx, cy, cz);
      zTown.add(cl);
    }

    // 6 soaring 3D silhouette birds gliding across the upper wall face (`y = 11..21m`) during S02's 24m rocket vertical crane!
    const birdMat = new THREE.MeshBasicMaterial({ color: "#2b3445", side: THREE.DoubleSide });
    for (let i = 0; i < 6; i++) {
      const bg = new THREE.Group();
      const wingL = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.14), birdMat);
      wingL.position.x = -0.26;
      const wingR = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.14), birdMat);
      wingR.position.x = 0.26;
      bg.add(wingL, wingR);
      bg.userData = { bx: -5.5 + i * 2.1, by: 10.5 + i * 1.9, bz: -5.4 + (i % 2) * 1.1, ph: i * 1.2, wingL, wingR };
      this.skyBirds.push(bg);
      zTown.add(bg);
    }

    // Cozy storybook cottages flanking the sunlit town street!
    const cL1 = makeCottage("#e2d6c1", "#9d4f3b", 111);
    cL1.position.set(-4.15, 0, -3.5);
    cL1.rotation.y = 0.52;
    const cR1 = makeCottage("#dad0bb", "#8e4638", 112);
    cR1.position.set(4.25, 0, -3.6);
    cR1.rotation.y = -0.52;
    const cL2 = makeCottage("#d4c8b4", "#7e3f32", 113);
    cL2.position.set(-4.95, 0, -6.5);
    cL2.rotation.y = 0.34;
    const cR2 = makeCottage("#cfc2ad", "#844033", 114);
    cR2.position.set(5.05, 0, -6.6);
    cR2.rotation.y = -0.34;
    zTown.add(cL1, cR1, cL2, cR2);

    // Elevated Sunlit Stone Balcony / Rooftop Overlook (`y = 4.2m, z = 1.6m`) — ONLY visible on S04!
    this.balcGroup = new THREE.Group();
    const stoneBalcMat = new THREE.MeshStandardMaterial({ map: makeFieldstoneTex(4, 2, 125), color: "#9c9891", roughness: 0.84 });
    const balcFloor = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.42, 3.2), stoneBalcMat);
    balcFloor.position.set(0, 3.99, 1.9);
    balcFloor.receiveShadow = true;
    const balcRail = new THREE.Mesh(new THREE.BoxGeometry(5.9, 0.16, 0.24), stoneBalcMat);
    balcRail.position.set(0, 5.02, 0.44);
    balcRail.castShadow = true;
    this.balcGroup.add(balcFloor, balcRail);
    for (let px = -2.4; px <= 2.4; px += 0.8) {
      const pil = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.86, 0.16), stoneBalcMat);
      pil.position.set(px, 4.58, 0.44);
      this.balcGroup.add(pil);
    }
    this.balcGroup.visible = false;
    zTown.add(this.balcGroup);

    // Warm iron street lanterns + everyday wooden street bench + foreground wooden crate bokeh!
    const woodMat = new THREE.MeshStandardMaterial({ map: makeWeatheredWoodTex("#7a5436", "#4b311d", 2, 1, 115), roughness: 0.65 });
    const ironMat = new THREE.MeshStandardMaterial({ color: "#272e3b", metalness: 0.65, roughness: 0.38 });
    for (const [lx, lz] of [[-2.45, -2.65], [2.50, -2.75]]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 3.1, 8), ironMat);
      post.position.set(lx, 1.55, lz);
      post.castShadow = true;
      const globe = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), new THREE.MeshBasicMaterial({ color: "#fef08a" }));
      globe.position.set(lx, 3.18, lz);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.22, 6), ironMat);
      cap.position.set(lx, 3.40, lz);
      zTown.add(post, globe, cap);
    }
    // Street bench on right side
    const benchSeat = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.10, 0.48), woodMat);
    benchSeat.position.set(2.15, 0.48, -0.8);
    benchSeat.rotation.y = -0.35;
    benchSeat.castShadow = true;
    zTown.add(benchSeat);

    for (const [cx, cz, s] of [[-1.95, 3.35, 0.56], [2.05, 3.15, 0.52], [-1.52, 3.65, 0.34]]) {
      const crate = new THREE.Mesh(new THREE.BoxGeometry(s, s, s), woodMat);
      crate.position.set(cx, s * 0.5, cz);
      crate.rotation.y = r() * 0.8;
      crate.castShadow = true;
      crate.receiveShadow = true;
      zTown.add(crate);
    }

    createWindowGoboLight(zTown, [-7.5, 9.5, 5.2], [0.4, 0.8, -1.2], { color: "#ffe7b3", intensity: 85, cols: 3, rows: 2 });

    // Act II Gathering Townspeople Crowd (STRICTLY HIDDEN in Act I normal everyday shots — ONLY visible when Grandfather returns in S07–S09!)
    this.townCrowd = new RickCrowdLayer(
      zTown,
      TOWN_NPC_VARIANTS,
      buildCrowdRows(
        [
          { z: -3.2, xMin: -2.15, xMax: 2.15, count: 8, scale: 0.84, depthDim: 0.86, amp: 0.044 },
          { z: -4.6, xMin: -2.75, xMax: 2.75, count: 10, scale: 0.78, depthDim: 0.78, amp: 0.050 },
          { z: -6.1, xMin: -3.25, xMax: 3.25, count: 8, scale: 0.72, depthDim: 0.70, amp: 0.054 },
        ],
        0,
        2026
      ),
      contactTex,
      { style: "kurz_prism" }
    );
    this.root.add(zTown);

    // =========================================================================
    // ZONE C (x = -140): COZY SUNLIT TOWN CAFE INTERIOR (S03 — "And everyone believes the same thing.")
    // =========================================================================
    const zCafe = new THREE.Group();
    zCafe.position.set(-140, 0, 0);

    // Warm oak plank cafe floor & cozy honey-plaster interior walls with a LARGE FRAMED WINDOW looking out at the colossal wall!
    const cafeFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(12, 10),
      new THREE.MeshStandardMaterial({ map: makeWeatheredWoodTex("#845c3b", "#593b23", 5, 5, 601), roughness: 0.62 })
    );
    cafeFloor.rotation.x = -Math.PI / 2;
    cafeFloor.receiveShadow = true;
    zCafe.add(cafeFloor);

    const plasterCafeMat = new THREE.MeshStandardMaterial({ map: makePlasterTex("#eadbc3", 602), roughness: 0.86 });
    const darkOakMat = new THREE.MeshStandardMaterial({ map: makeWeatheredWoodTex("#5c3a22", "#3a2314", 2, 1, 603), roughness: 0.60 });

    // Back wall built around a REAL recessed 3D window opening (`x = -2.1..+2.1`, `y = 1.15..3.95`, `z = -3.1`)!
    const bwL = new THREE.Mesh(new THREE.BoxGeometry(4.0, 5.4, 0.35), plasterCafeMat);
    bwL.position.set(-4.1, 2.7, -3.1);
    const bwR = new THREE.Mesh(new THREE.BoxGeometry(4.0, 5.4, 0.35), plasterCafeMat);
    bwR.position.set(4.1, 2.7, -3.1);
    const bwBot = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.15, 0.35), plasterCafeMat);
    bwBot.position.set(0, 0.575, -3.1);
    const bwTop = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.5, 0.35), plasterCafeMat);
    bwTop.position.set(0, 4.7, -3.1);
    // Side cafe walls
    const sideWL = new THREE.Mesh(new THREE.BoxGeometry(0.35, 5.4, 10), plasterCafeMat);
    sideWL.position.set(-5.6, 2.7, 1.5);
    const sideWR = new THREE.Mesh(new THREE.BoxGeometry(0.35, 5.4, 10), plasterCafeMat);
    sideWR.position.set(5.6, 2.7, 1.5);
    zCafe.add(bwL, bwR, bwBot, bwTop, sideWL, sideWR);

    // Timber window casing & mullion crossbars framing the colossal stone wall looming right outside!
    const winSill = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.14, 0.55), darkOakMat);
    winSill.position.set(0, 1.15, -3.05);
    const winTopBar = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.16, 0.50), darkOakMat);
    winTopBar.position.set(0, 3.95, -3.05);
    const winMulV = new THREE.Mesh(new THREE.BoxGeometry(0.10, 2.8, 0.14), darkOakMat);
    winMulV.position.set(0, 2.55, -3.08);
    const winMulH = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.10, 0.14), darkOakMat);
    winMulH.position.set(0, 2.55, -3.08);
    zCafe.add(winSill, winTopBar, winMulV, winMulH);

    // View THROUGH the cafe window: bright sunlit sky + colossal sculpted rocky cliff looming outside!
    const cafeExtSky = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 14),
      new THREE.MeshBasicMaterial({ map: assets.matteTownSky, fog: false })
    );
    cafeExtSky.position.set(0, 4.8, -12.0);
    const cafeExtWall = buildSculptedRockyCliffWall(26, 16, 22, 18, { seed: 605, repX: 4, repY: 3 });
    (cafeExtWall.material as THREE.MeshStandardMaterial).flatShading = true;
    cafeExtWall.position.set(0, 4.6, -7.8);
    zCafe.add(cafeExtSky, cafeExtWall);

    // Cozy cafe wall shelf with ceramic jars & bread loaves + warm brass pendant lamp!
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.10, 0.36), darkOakMat);
    shelf.position.set(-3.3, 2.55, -2.75);
    zCafe.add(shelf);
    for (const [jx, jc] of [[-3.85, "#c2410c"], [-3.35, "#0f766e"], [-2.85, "#d97706"]] as Array<[number, string]>) {
      const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.32, 12), new THREE.MeshStandardMaterial({ color: jc, roughness: 0.42 }));
      jar.position.set(jx, 2.76, -2.74);
      zCafe.add(jar);
    }
    const lampCord = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.6, 6), ironMat);
    lampCord.position.set(0, 4.45, -0.35);
    const lampShade = new THREE.Mesh(
      new THREE.ConeGeometry(0.42, 0.28, 16),
      new THREE.MeshStandardMaterial({ color: "#b45309", metalness: 0.65, roughness: 0.35 })
    );
    lampShade.position.set(0, 3.62, -0.35);
    const lampBulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), new THREE.MeshBasicMaterial({ color: "#fef08a" }));
    lampBulb.position.set(0, 3.48, -0.35);
    zCafe.add(lampCord, lampShade, lampBulb);

    // Real-scale Round Oak Cafe Table (`radius = 0.56m`, positioned cleanly in FRONT at `z = +0.34` -> ZERO character card phasing!)
    const tblTop = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.075, 24), darkOakMat);
    tblTop.position.set(0, 0.74, 0.34);
    tblTop.castShadow = true;
    tblTop.receiveShadow = true;
    const tblLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 0.70, 12), darkOakMat);
    tblLeg.position.set(0, 0.35, 0.34);
    const tblBase = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.40, 0.075, 16), darkOakMat);
    tblBase.position.set(0, 0.038, 0.34);
    // Porcelain mugs & pastry plate
    const mugMat = new THREE.MeshStandardMaterial({ color: "#f8fafc", roughness: 0.25 });
    const mug1 = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.060, 0.13, 12), mugMat);
    mug1.position.set(-0.26, 0.84, 0.36);
    const mug2 = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.060, 0.13, 12), mugMat);
    mug2.position.set(0.25, 0.84, 0.28);
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.16, 0.028, 18), mugMat);
    plate.position.set(0.0, 0.79, 0.38);
    const croissant = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.036, 8, 14, Math.PI * 1.25), new THREE.MeshStandardMaterial({ color: "#d97706", roughness: 0.65 }));
    croissant.rotation.x = Math.PI / 2;
    croissant.position.set(0.0, 0.83, 0.38);
    zCafe.add(tblTop, tblLeg, tblBase, mug1, mug2, plate, croissant);

    // Foreground rustic bistro chair near lens for D6 cinema bokeh!
    const fgChairSeat = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.06, 16), darkOakMat);
    fgChairSeat.position.set(-1.35, 0.48, 1.55);
    const fgChairBack = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.62, 0.06), darkOakMat);
    fgChairBack.position.set(-1.55, 0.80, 1.65);
    fgChairBack.rotation.y = 0.45;
    zCafe.add(fgChairSeat, fgChairBack);

    // Warm Window-Bar Gobo sunlight slashing diagonally across the cafe interior!
    createWindowGoboLight(zCafe, [4.5, 5.2, -5.5], [-0.4, 0.9, 0.2], { color: "#ffebb8", intensity: 95, cols: 2, rows: 2 });
    this.root.add(zCafe);

    // =========================================================================
    // ZONE D (x = -210, -240, -270): 3-STAGE LUMINOUS GOLDEN CLOUD DREAMSCAPE (S05A/B/C!)
    // =========================================================================
    const zDream = new THREE.Group();
    const dreamCloudMat = new THREE.MeshBasicMaterial({ map: puffTex, color: "#fff5dc", transparent: true, opacity: 0.72, depthWrite: false });

    // Shared bright golden-cloud backdrop planes behind each of the 3 Dream platforms (`-210`, `-240`, `-270`)
    for (const dx of [-210, -240, -270]) {
      const dSky = new THREE.Mesh(
        new THREE.PlaneGeometry(36, 26),
        new THREE.MeshBasicMaterial({ map: dx === -270 ? assets.matteGoldenValley : assets.matteCliffClouds, color: "#ffefc9", fog: false })
      );
      dSky.position.set(dx, 5.5, -14);
      zDream.add(dSky);
      for (const [cx, cy, cz, cs] of [[-3.5, -0.6, -2.5, 6.2], [3.6, -0.4, -3.0, 6.5], [0, -1.2, 1.4, 7.2], [-2.8, 3.8, -5.5, 7.5], [3.2, 4.2, -6.0, 7.2]]) {
        const cp = new THREE.Mesh(new THREE.PlaneGeometry(cs, cs * 0.52), dreamCloudMat);
        cp.position.set(dx + cx, cy, cz);
        zDream.add(cp);
      }
    }

    // Sub-Platform 1 (`x = -210`): S05A "Your dreams" -> Radiant Floating 3D Golden Trophy!
    const dp = buildDreamTrophy();
    this.dreamTrophy = dp.root;
    this.dreamSpin = dp.spinPart;
    this.dreamGlow = dp.glowBillboard;
    this.dreamTrophy.position.set(-210, 2.0, 0);
    zDream.add(this.dreamTrophy);

    // Sub-Platform 2 (`x = -240`): S05B "your confidence" -> Sunlit Marble Pedestal + Vertical Volumetric Golden Shaft!
    const marblePlinth = new THREE.Mesh(
      new THREE.CylinderGeometry(1.55, 1.95, 0.55, 28),
      new THREE.MeshStandardMaterial({ color: "#f8fafc", roughness: 0.34, metalness: 0.14 })
    );
    marblePlinth.position.set(-240, -0.275, 0);
    marblePlinth.receiveShadow = true;
    const goldRim = new THREE.Mesh(
      new THREE.TorusGeometry(1.58, 0.06, 12, 36),
      new THREE.MeshStandardMaterial({ color: "#facc15", emissive: "#f59e0b", emissiveIntensity: 0.6, metalness: 0.8, roughness: 0.2 })
    );
    goldRim.rotation.x = Math.PI / 2;
    goldRim.position.set(-240, 0.01, 0);
    const confShaft = new THREE.Mesh(
      new THREE.PlaneGeometry(4.4, 9.5),
      new THREE.MeshBasicMaterial({ map: shaftTex, transparent: true, opacity: 0.65, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })
    );
    confShaft.position.set(-240, 3.8, -0.45);
    this.dreamConfGlow = new THREE.Mesh(
      new THREE.PlaneGeometry(5.6, 5.6),
      new THREE.MeshBasicMaterial({ map: sunburstTex, transparent: true, opacity: 0.78, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    this.dreamConfGlow.position.set(-240, 1.45, -0.65);
    zDream.add(marblePlinth, goldRim, confShaft, this.dreamConfGlow);

    // Sub-Platform 3 (`x = -270`): S05C "the best version of you" -> Sunlit Golden Mountain Crest Peak!
    const crestRock = new THREE.Mesh(
      new THREE.CylinderGeometry(2.2, 4.2, 3.2, 10),
      new THREE.MeshStandardMaterial({ map: makeFieldstoneTex(4, 3, 620), color: "#9c8f7a", roughness: 0.86 })
    );
    crestRock.position.set(-270, -1.60, 0);
    crestRock.receiveShadow = true;
    const crestCap = new THREE.Mesh(
      new THREE.CylinderGeometry(2.1, 2.25, 0.22, 10),
      new THREE.MeshStandardMaterial({ color: "#7f994d", roughness: 0.88 })
    );
    crestCap.position.set(-270, -0.09, 0);
    crestCap.receiveShadow = true;
    this.dreamCrestGlow = new THREE.Mesh(
      new THREE.PlaneGeometry(7.2, 7.2),
      new THREE.MeshBasicMaterial({ map: sunburstTex, transparent: true, opacity: 0.86, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    this.dreamCrestGlow.position.set(-270, 1.85, -1.2);
    zDream.add(crestRock, crestCap, this.dreamCrestGlow);
    this.root.add(zDream);

    // =========================================================================
    // ZONE E (x = 60): BREATHTAKING SUNLIT TERRACED GRANITE CANYON CLIFF + OPEN SKY + DISTANT RING-WALL + TOWN FAR BELOW!
    //   - RIGHT (+X facing -X): Towering sculpted terraced angular granite cliff wall + flat-topped climbable rock shelves!
    //   - LEFT (-X & Far Below): Vast sunlit blue-gold alpine canyon, drifting cloud bands, soaring birds,
    //     CURVING DISTANT ROCKY RING-WALL (proving 360° enclosure!), and SPRAWLING MINIATURE GRAND TOWN far below!
    //   - ZERO floating oval egg-potatoes! ZERO black MS-Paint spider lines!
    // =========================================================================
    const zCliff = new THREE.Group();
    zCliff.position.set(60, 0, 0);

    // 1. Vast curved high-altitude sunlit alpine sky dome wrapping around open left & far horizon (`fog: false`)!
    const skyCliffDome = new THREE.Mesh(
      new THREE.CylinderGeometry(135, 135, 115, 36, 1, true),
      new THREE.MeshBasicMaterial({ map: assets.matteCliffClouds, side: THREE.BackSide, fog: false })
    );
    skyCliffDome.position.set(-45, 22, -6);
    skyCliffDome.rotation.y = 0.85;
    zCliff.add(skyCliffDome);

    // 2. RIGHT-SIDE TOWERING CURVED GRANITE CANYON CLIFF FACE (inner wall of the 360° canyon ring, facing `-X` into sunlit valley!)
    const rockyCliffFace = buildSculptedRockyCliffWall(66, 46, 56, 48, {
      curveRadius: 66,
      seed: 201,
      repX: 10,
      repY: 7,
      flatSpineHalfW: 2.2,
    });
    rockyCliffFace.rotation.y = -Math.PI / 2; // stands on RIGHT (+X), facing LEFT (-X) toward open sunlit valley!
    rockyCliffFace.position.set(1.45, 0.5, 0.0); // top crest opens into blinding sunlit sky at y ≈ 23.5m!
    zCliff.add(rockyCliffFace);

    // 3. DISTANT CURVING ROCKY CANYON RING-WALL SWEEPING AROUND THE ENTIRE OPEN VALLEY (proves 360° town enclosure!)
    const farCanyonGeo = new THREE.CylinderGeometry(64, 67, 46, 72, 14, true, Math.PI * 0.25, Math.PI * 1.48);
    const fPos = farCanyonGeo.getAttribute("position");
    const fCols = new Float32Array(fPos.count * 3);
    const fcDark = new THREE.Color("#5a6c82");
    const fcMid = new THREE.Color("#8898ac");
    const fcLit = new THREE.Color("#c4beb4");
    const fcTmp = new THREE.Color();
    for (let i = 0; i < fPos.count; i++) {
      const vx = fPos.getX(i);
      const vy = fPos.getY(i);
      const vz = fPos.getZ(i);
      const ang = Math.atan2(vz, vx);
      const rad0 = Math.hypot(vx, vz);
      const rel = Math.sin(ang * 14 + vy * 0.14) * 3.2 + Math.cos(ang * 29 - vy * 0.26) * 1.6;
      fPos.setXYZ(i, Math.cos(ang) * (rad0 - rel), vy, Math.sin(ang) * (rad0 - rel));
      const tn = clamp01((rel + 4.8) / 9.6);
      fcTmp.copy(fcDark).lerp(fcMid, tn);
      if (tn > 0.55) fcTmp.lerp(fcLit, (tn - 0.55) * 1.5);
      fCols[i * 3] = fcTmp.r;
      fCols[i * 3 + 1] = fcTmp.g;
      fCols[i * 3 + 2] = fcTmp.b;
    }
    farCanyonGeo.setAttribute("color", new THREE.BufferAttribute(fCols, 3));
    farCanyonGeo.computeVertexNormals();
    const farCanyonWall = new THREE.Mesh(
      farCanyonGeo,
      new THREE.MeshStandardMaterial({
        map: makeRockyCliffTex(219, 14, 4),
        vertexColors: true,
        roughness: 0.90,
        flatShading: true,
        side: THREE.DoubleSide,
      })
    );
    farCanyonWall.position.set(-60, 2.5, -4);
    zCliff.add(farCanyonWall);

    // 4. TERRACED ARCHITECTURAL ANGULAR 3D GRANITE SLABS & CLIMBABLE ROCK SHELVES (ZERO oval egg pebbles!)
    const slabTex = makeRockyCliffTex(209, 2, 2);
    const graniteWarmMat = new THREE.MeshStandardMaterial({
      map: slabTex,
      color: "#d4ccc0",
      emissive: "#282e38",
      emissiveIntensity: 0.12,
      roughness: 0.86,
      flatShading: true,
    });
    const graniteCoolMat = new THREE.MeshStandardMaterial({
      map: slabTex,
      color: "#a8b0bc",
      emissive: "#222936",
      emissiveIntensity: 0.12,
      roughness: 0.88,
      flatShading: true,
    });
    const graniteChalkMat = new THREE.MeshStandardMaterial({
      map: slabTex,
      color: "#e6e2da",
      emissive: "#2b303a",
      emissiveIntensity: 0.12,
      roughness: 0.82,
      flatShading: true,
    });

    // A) 32 Massive stepped angular granite buttress terraces framing the right cliff face (-14m..+23m)
    const buttressGeos = [
      makeAngularGraniteSlabGeo(2.8, 1.8, 3.6, 301),
      makeAngularGraniteSlabGeo(3.4, 2.3, 4.2, 302),
      makeAngularGraniteSlabGeo(2.4, 1.5, 3.0, 303),
    ];
    for (let i = 0; i < 32; i++) {
      const cy = -8.0 + i * 1.05 + (r() - 0.5) * 0.4;
      const cz = (i % 2 === 0 ? -1 : 1) * (1.8 + r() * 11.5);
      const slab = new THREE.Mesh(buttressGeos[i % 3], i % 3 === 0 ? graniteCoolMat : graniteWarmMat);
      slab.scale.set(0.85 + r() * 0.65, 0.75 + r() * 0.65, 0.85 + r() * 0.75);
      slab.position.set(1.95 + (cz * cz) * 0.008 + r() * 0.6, cy, cz);
      slab.rotation.set((r() - 0.5) * 0.14, (r() - 0.5) * 0.25, (r() - 0.5) * 0.10);
      slab.castShadow = true;
      slab.receiveShadow = true;
      zCliff.add(slab);
    }

    // B) 24 Crisp flat-topped angular climbable granite ledges directly along Leo's climbing route (`z = -0.5..+0.5`)!
    //    Leo's right hands & climbing boots literally grip & rest on these flat sunlit rock shelves!
    const ledgeGeos = [
      makeAngularGraniteSlabGeo(0.95, 0.34, 1.15, 401),
      makeAngularGraniteSlabGeo(1.15, 0.42, 1.35, 402),
    ];
    for (let i = 0; i < 24; i++) {
      const ly0 = 4.6 + i * 0.78 + (r() - 0.5) * 0.18;
      const lz0 = (r() - 0.5) * 0.72;
      const shelf = new THREE.Mesh(ledgeGeos[i % 2], i % 3 === 0 ? graniteChalkMat : graniteWarmMat);
      shelf.position.set(1.06 + (r() - 0.5) * 0.14, ly0, lz0);
      shelf.rotation.set((r() - 0.5) * 0.08, (r() - 0.5) * 0.16, -0.05);
      shelf.castShadow = true;
      shelf.receiveShadow = true;
      zCliff.add(shelf);
    }

    // C) Sunlit jagged granite summit ridge crowning the top of the right cliff (`y = 23.4m`)!
    for (let cz = -16; cz <= 14; cz += 2.6) {
      const cap = new THREE.Mesh(buttressGeos[Math.abs(Math.floor(cz)) % 3], graniteWarmMat);
      cap.scale.set(1.2, 0.75 + r() * 0.45, 1.15);
      cap.position.set(2.2 + (cz * cz) * 0.009, 23.4 + (r() - 0.5) * 0.4, cz);
      cap.castShadow = true;
      cap.receiveShadow = true;
      zCliff.add(cap);
    }

    // D) 3 Foreground close-to-lens angular dark cliff spurs on far lower-right -> authentic 3-plane bokeh depth!
    for (const [fx, fy, fz, sc] of [[1.9, 8.5, 5.4, 1.45], [2.1, 14.5, 5.8, 1.55], [1.8, 19.5, 5.1, 1.35]]) {
      const fgSpur = new THREE.Mesh(buttressGeos[0], graniteCoolMat);
      fgSpur.scale.set(sc * 0.85, sc * 1.15, sc * 0.75);
      fgSpur.position.set(fx, fy, fz);
      fgSpur.rotation.set(0.12, -0.35, 0.08);
      zCliff.add(fgSpur);
    }

    // 5. CRISP ANGULAR BREAKING GRANITE SHELF (`f=1148`) — snaps right off the cliff ledge under Leo's hand!
    this.breakRockHold = new THREE.Mesh(
      makeAngularGraniteSlabGeo(0.72, 0.28, 0.78, 555),
      graniteChalkMat
    );
    this.breakRockHold.castShadow = true;
    this.breakRockHold.receiveShadow = true;
    zCliff.add(this.breakRockHold);

    // Subtle golden sunbeam grazing the summit crest on S16
    this.cliffSunShaft = new THREE.Mesh(
      new THREE.PlaneGeometry(5.5, 22.0),
      new THREE.MeshBasicMaterial({
        map: shaftTex,
        color: "#fff3c8",
        transparent: true,
        opacity: 0.24,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    );
    this.cliffSunShaft.rotation.z = -0.42;
    this.cliffSunShaft.visible = false;
    zCliff.add(this.cliffSunShaft);

    // 6. SPRAWLING SUNLIT MINIATURE GRAND TOWN FAR BELOW IN THE OPEN VALLEY (`y = -18.5m`, `x = -24m`, `z = -8m`)!
    const abyssTown = new THREE.Group();
    abyssTown.position.set(-24.0, -18.5, -8.0);
    const abGrass = new THREE.Mesh(
      new THREE.CircleGeometry(66, 44),
      new THREE.MeshStandardMaterial({ color: "#68894c", roughness: 0.94 })
    );
    abGrass.rotation.x = -Math.PI / 2;
    const abCobble = new THREE.MeshStandardMaterial({ map: makeCobbleTex(12, 12, 771), color: "#cabfa8", roughness: 0.86 });
    const abPlaza = new THREE.Mesh(new THREE.CircleGeometry(6.2, 28), abCobble);
    abPlaza.rotation.x = -Math.PI / 2;
    abPlaza.position.y = 0.04;
    for (const rr of [12.5, 20.0, 27.5]) {
      const road = new THREE.Mesh(new THREE.RingGeometry(rr - 0.95, rr + 0.95, 44), abCobble);
      road.rotation.x = -Math.PI / 2;
      road.position.y = 0.03;
      abyssTown.add(road);
    }
    const abFountain = new THREE.Mesh(
      new THREE.CircleGeometry(1.7, 20),
      new THREE.MeshBasicMaterial({ color: "#2ea4d8" })
    );
    abFountain.rotation.x = -Math.PI / 2;
    abFountain.position.y = 0.08;
    const abClockHall = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.8, 2.8), new THREE.MeshStandardMaterial({ color: "#dfd5c3", roughness: 0.84 }));
    abClockHall.position.set(0, 1.4, -5.8);
    const abClockTower = new THREE.Mesh(new THREE.BoxGeometry(1.6, 6.2, 1.6), new THREE.MeshStandardMaterial({ color: "#90969f", roughness: 0.84 }));
    abClockTower.position.set(0, 3.1, -5.4);
    const abClockSpire = new THREE.Mesh(new THREE.ConeGeometry(1.1, 2.8, 8), new THREE.MeshStandardMaterial({ color: "#3d6b66", roughness: 0.5 }));
    abClockSpire.position.set(0, 7.6, -5.4);
    const abCanal = new THREE.Mesh(
      new THREE.PlaneGeometry(78, 3.0),
      new THREE.MeshBasicMaterial({ color: "#2e9dc9" })
    );
    abCanal.rotation.x = -Math.PI / 2;
    abCanal.rotation.z = 0.24;
    abCanal.position.set(4, 0.06, 9.2);
    abyssTown.add(abGrass, abPlaza, abFountain, abClockHall, abClockTower, abClockSpire, abCanal);

    // 140 miniature terracotta & blue-slate pitched-gable townhouses + 110 lush trees far below!
    const abRoofTex = makeRoofTileTex(777);
    const abWallMat = new THREE.MeshStandardMaterial({ color: "#ebe0cd", roughness: 0.85 });
    const abRoofMat = new THREE.MeshStandardMaterial({ map: abRoofTex, roughness: 0.72 });
    const abTreeMat = new THREE.MeshStandardMaterial({ color: "#45753f", roughness: 0.90 });
    const abWallInst = new THREE.InstancedMesh(new THREE.BoxGeometry(1.35, 1.1, 1.1), abWallMat, 140);
    const gablePrism = new THREE.CylinderGeometry(0.86, 0.86, 1.52, 3);
    gablePrism.rotateZ(Math.PI / 2);
    gablePrism.scale(1.0, 0.82, 1.0);
    const abRoofInst = new THREE.InstancedMesh(gablePrism, abRoofMat, 140);
    const abTreeInst = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.65, 1), abTreeMat, 110);
    const dm = new THREE.Object3D();
    const tc = new THREE.Color();
    const abRoofs = ["#b2503a", "#924030", "#4d647a", "#c06242", "#7a4c36"];
    for (let i = 0; i < 140; i++) {
      const ring = i < 24 ? 8.8 : i < 64 ? 16.0 : i < 104 ? 23.6 : 31.0;
      const denom = i < 24 ? 24 : i < 64 ? 40 : i < 104 ? 40 : 36;
      const a = (i / denom) * Math.PI * 2 + (r() - 0.5) * 0.16;
      const hx = Math.cos(a) * (ring + (r() - 0.5) * 1.6);
      const hz = Math.sin(a) * (ring + (r() - 0.5) * 1.6);
      const sc = 0.90 + r() * 0.60;
      dm.position.set(hx, 0.55 * sc, hz);
      dm.rotation.set(0, -a + Math.PI / 2, 0);
      dm.scale.set(sc, sc * (0.9 + r() * 0.55), sc);
      dm.updateMatrix();
      abWallInst.setMatrixAt(i, dm.matrix);
      dm.position.set(hx, 1.42 * sc, hz);
      dm.scale.setScalar(sc);
      dm.updateMatrix();
      abRoofInst.setMatrixAt(i, dm.matrix);
      abRoofInst.setColorAt(i, tc.set(abRoofs[i % abRoofs.length]));
    }
    for (let i = 0; i < 110; i++) {
      const a = r() * Math.PI * 2;
      const radT = 6.5 + r() * 25.0;
      dm.position.set(Math.cos(a) * radT, 0.55, Math.sin(a) * radT);
      dm.rotation.set(0, r() * 6.28, 0);
      dm.scale.setScalar(0.75 + r() * 0.85);
      dm.updateMatrix();
      abTreeInst.setMatrixAt(i, dm.matrix);
    }
    abWallInst.instanceMatrix.needsUpdate = true;
    abRoofInst.instanceMatrix.needsUpdate = true;
    if (abRoofInst.instanceColor) abRoofInst.instanceColor.needsUpdate = true;
    abTreeInst.instanceMatrix.needsUpdate = true;
    abyssTown.add(abWallInst, abRoofInst, abTreeInst);
    zCliff.add(abyssTown);

    // 7. SOFT SUNLIT ALPINE CLOUD BANDS FLOATING FAR BELOW LEO + 6 SOARING CANYON BIRDS!
    const valleyCloudMat = new THREE.MeshBasicMaterial({ map: puffTex, color: "#f6f9fd", transparent: true, opacity: 0.42, depthWrite: false });
    for (const [mx, my, mz, ms] of [
      [-14, -4.5, -12, 18.0], [-28, -2.0, -24, 24.0], [-10, 2.5, -22, 16.0],
      [-22, 12.0, -34, 26.0], [-16, 22.0, -18, 20.0], [-6, -7.5, 2.0, 14.0],
    ]) {
      const mp = new THREE.Mesh(new THREE.PlaneGeometry(ms, ms * 0.42), valleyCloudMat);
      mp.position.set(mx, my, mz);
      mp.rotation.y = 0.45;
      zCliff.add(mp);
    }
    for (let i = 0; i < 6; i++) {
      const bg = new THREE.Group();
      const wingL = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.15), birdMat);
      wingL.position.x = -0.30;
      const wingR = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.15), birdMat);
      wingR.position.x = 0.30;
      bg.add(wingL, wingR);
      bg.userData = { bx: -14 - i * 3.5, by: 2.0 + i * 2.8, bz: -8 - i * 2.4, ph: i * 1.4, wingL, wingR };
      this.cliffBirds.push(bg);
      zCliff.add(bg);
    }

    this.root.add(zCliff);

    // =========================================================================
    // ZONE F (x = 120): GOLDEN SUMMIT LEDGE, UNCLIPPED "FEAR" WALL & WIND-SWAYING VALLEY (ACT IV)
    // =========================================================================
    const zSummit = new THREE.Group();
    zSummit.position.set(120, 0, 0);

    const skyValley = new THREE.Mesh(
      new THREE.PlaneGeometry(82, 46),
      new THREE.MeshBasicMaterial({ map: assets.matteGoldenValley, fog: false })
    );
    skyValley.position.set(0, 12.5, -26);
    zSummit.add(skyValley);

    const parapetTop = new THREE.Mesh(
      new THREE.BoxGeometry(28, 0.45, 3.6),
      new THREE.MeshStandardMaterial({ map: makeFieldstoneTex(10, 2, 301), color: "#92949a", roughness: 0.84 })
    );
    parapetTop.position.set(0, -0.22, -0.5);
    parapetTop.receiveShadow = true;
    const rearCurb = new THREE.Mesh(
      new THREE.BoxGeometry(28, 0.26, 0.34),
      new THREE.MeshStandardMaterial({ map: makeFieldstoneTex(10, 1, 304), color: "#80858e", roughness: 0.86 })
    );
    rearCurb.position.set(0, 0.08, -2.18);
    rearCurb.castShadow = true;
    rearCurb.receiveShadow = true;
    zSummit.add(parapetTop, rearCurb);

    const fearWallFront = new THREE.Mesh(
      new THREE.PlaneGeometry(7.2, 3.6),
      new THREE.MeshStandardMaterial({ map: makeCarvedFearWallTex(), roughness: 0.88 })
    );
    fearWallFront.position.set(0, -2.08, 1.32);
    fearWallFront.receiveShadow = true;
    const wallLowerBody = new THREE.Mesh(
      new THREE.BoxGeometry(28, 12, 3.55),
      new THREE.MeshStandardMaterial({ map: makeFieldstoneTex(10, 5, 302), color: "#68707c", roughness: 0.90 })
    );
    wallLowerBody.position.set(0, -6.2, -0.52);
    zSummit.add(wallLowerBody, fearWallFront);

    const meadowGeo = new THREE.PlaneGeometry(46, 28, 24, 16);
    meadowGeo.rotateX(-Math.PI / 2);
    const mp = meadowGeo.getAttribute("position");
    for (let i = 0; i < mp.count; i++) {
      const gx = mp.getX(i);
      const gz = mp.getZ(i);
      mp.setY(i, -0.32 + Math.sin(gx * 0.16) * 0.28 + Math.cos(gz * 0.18) * 0.22);
    }
    meadowGeo.computeVertexNormals();
    const meadow = new THREE.Mesh(meadowGeo, new THREE.MeshStandardMaterial({ color: "#7f964e", roughness: 0.92 }));
    meadow.position.set(0, -0.05, -15.0);
    meadow.receiveShadow = true;
    zSummit.add(meadow);

    const grass = buildWindInstancedGrass(
      zSummit,
      [{ xMin: -11, xMax: 11, zMin: -14.5, zMax: -2.2, count: 1600, minH: 0.35, maxH: 0.78 }],
      (x, z) => -0.30 + Math.sin(x * 0.16) * 0.22 + Math.cos(z * 0.18) * 0.18,
      { seed: 303 }
    );
    this.windGrassUniforms = grass.uniforms;

    for (const [rx, rz, rs] of [[-2.35, 1.05, 0.30], [2.45, 0.95, 0.28]]) {
      const st = new THREE.Mesh(new THREE.DodecahedronGeometry(rs, 0), new THREE.MeshStandardMaterial({ color: "#8d8a84", roughness: 0.88 }));
      st.position.set(rx, rs * 0.35, rz);
      st.castShadow = true;
      zSummit.add(st);
    }
    this.root.add(zSummit);

    this.zoneGroups = { aerial: zAerial, town: zTown, cafe: zCafe, dream: zDream, cliff: zCliff, summit: zSummit };

    // Shared Impact FX: Dust puffs (S10 fall) + Parabolic Crumbling Pebbles (S10 & S13 slip!) + Golden Motes
    const dustMat = new THREE.MeshBasicMaterial({ map: puffTex, color: "#ded3be", transparent: true, opacity: 0.72, depthWrite: false });
    for (let i = 0; i < 8; i++) {
      const dp = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.95), dustMat.clone());
      dp.visible = false;
      dp.userData = { vx: (r() - 0.5) * 3.2, vy: 0.4 + r() * 1.4, vz: (r() - 0.5) * 1.8 };
      this.dustPuffs.push(dp);
      this.root.add(dp);
    }
    const pebMat = new THREE.MeshStandardMaterial({ color: "#767e8a", roughness: 0.88 });
    for (let i = 0; i < 16; i++) {
      const pb = new THREE.Mesh(new THREE.DodecahedronGeometry(0.08 + r() * 0.08, 0), pebMat);
      pb.visible = false;
      pb.userData = { vx: (r() - 0.5) * 2.8, vy: 0.8 + r() * 2.2, vz: 0.4 + r() * 1.6 };
      this.pebbles.push(pb);
      this.root.add(pb);
    }
    const moteMat = new THREE.MeshBasicMaterial({ map: makeSoftMoteTex(), color: "#fef08a", transparent: true, opacity: 0.58, depthWrite: false });
    for (const cx of [-210, -240, -270, -140, 0, 60, 120]) {
      for (let i = 0; i < 12; i++) {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 0.11), moteMat);
        m.userData = { bx: cx - 3.6 + r() * 7.2, by: (cx === 60 ? 5.0 : 0.9) + r() * 4.2, bz: -3.0 + r() * 5.6, sp: 0.6 + r() * 0.8, ph: r() * 6.28 };
        this.motes.push(m);
        this.root.add(m);
      }
    }

    // 4 Real 3D-Lit Prism-Toon KurzChar v6.3 Actor Slots (`createLit3DCardMat()` + `receiveShadow`!)
    for (let i = 0; i < 4; i++) {
      this.actors.push(new LiveRickActorV2(this.root, contactTex, 1.42, 2.36, "kurz_prism"));
    }
  }

  update(frame: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene, zone: WallZoneId) {
    const t = frame / FPS;
    const s = shotAt(frame);

    for (const [k, zg] of Object.entries(this.zoneGroups)) zg.visible = k === zone;

    const dreamCenterX = s.id === 5 ? -210 : s.id === 6 ? -240 : -270;
    const zcx =
      zone === "aerial" ? -360 :
        zone === "cafe" ? -140 :
          zone === "dream" ? dreamCenterX :
            zone === "cliff" ? 60 :
              zone === "summit" ? 120 : 0;

    // Expand shadow frustum dynamically for the grand 108m aerial town so every district casts crisp sunlight shadows!
    const shHalf = zone === "aerial" ? 68 : 26;
    if (this.sun.shadow.camera.right !== shHalf) {
      this.sun.shadow.camera.left = -shHalf;
      this.sun.shadow.camera.right = shHalf;
      this.sun.shadow.camera.top = shHalf;
      this.sun.shadow.camera.bottom = -shHalf * 0.85;
      this.sun.shadow.camera.far = zone === "aerial" ? 235 : 95;
      this.sun.shadow.camera.updateProjectionMatrix();
    }

    this.sun.target.position.set(zcx, zone === "cliff" ? 12 : 0, -1);
    this.sun.target.updateMatrixWorld();

    if (zone === "aerial") {
      lerpAtmosphere({ sun: this.sun, hemi: this.hemi, amb: this.amb }, scene, RICK_ATMOS_PRESETS.day_crisp, RICK_ATMOS_PRESETS.golden, 0.42);
      // Crisp sunlit aerial clarity so all 165 half-timbered buildings, canal, clocktower & rocky cliff ring pop!
      scene.fog = new THREE.FogExp2("#d3e3f2", 0.0021);
      this.sun.position.set(zcx + 44, 64, 38);
      this.sun.intensity = 2.95;
      this.practicalPt.intensity = 0;
      scene.background = new THREE.Color("#c6ddf2");
      RICK_CARD_LIGHT_UNIFORMS.uGolden.value = 0.25;
      RICK_CARD_LIGHT_UNIFORMS.uOvercast.value = 0.08;
    } else if (zone === "cafe") {
      lerpAtmosphere({ sun: this.sun, hemi: this.hemi, amb: this.amb }, scene, RICK_ATMOS_PRESETS.golden, RICK_ATMOS_PRESETS.golden, 0.85);
      this.sun.position.set(zcx + 8, 10, 9);
      this.sun.intensity = 2.15;
      this.practicalPt.color.set("#ffdf94");
      this.practicalPt.intensity = 8.5;
      this.practicalPt.position.set(zcx, 3.25, -0.35);
      scene.background = new THREE.Color("#c5b59d");
      RICK_CARD_LIGHT_UNIFORMS.uGolden.value = 0.68;
      RICK_CARD_LIGHT_UNIFORMS.uOvercast.value = 0.0;
    } else if (zone === "dream") {
      lerpAtmosphere({ sun: this.sun, hemi: this.hemi, amb: this.amb }, scene, RICK_ATMOS_PRESETS.golden, RICK_ATMOS_PRESETS.golden, 1.0);
      this.sun.position.set(zcx - 6, 14, 12);
      this.sun.intensity = 3.35;
      this.practicalPt.color.set("#fde047");
      this.practicalPt.intensity = 12.0;
      this.practicalPt.position.set(zcx, 2.8, 1.8);
      scene.background = new THREE.Color("#f3d79b");
      RICK_CARD_LIGHT_UNIFORMS.uGolden.value = 0.92;
      RICK_CARD_LIGHT_UNIFORMS.uOvercast.value = 0.0;
    } else if (zone === "town") {
      const coldReality = s.id === 8 || s.id === 12;
      const goldenFlashback = (s.id >= 9 && s.id <= 11) || s.id === 17;
      lerpAtmosphere(
        { sun: this.sun, hemi: this.hemi, amb: this.amb },
        scene,
        coldReality ? RICK_ATMOS_PRESETS.rain_storm : RICK_ATMOS_PRESETS.day_crisp,
        RICK_ATMOS_PRESETS.golden,
        goldenFlashback ? 0.96 : coldReality ? 0.14 : 0.48
      );
      this.sun.position.set(zcx + 7.5, 18, 19);
      if (goldenFlashback) {
        // Warm nostalgic golden-amber flashback tone for Young Grandfather (`S07–S09`) & Grounded Voice Memory (`S15`)!
        this.sun.color.set("#ffca7a");
        this.sun.intensity = 3.15;
        scene.fog = new THREE.FogExp2("#e4c394", 0.0095);
        scene.background = new THREE.Color("#dfba88");
      } else {
        this.sun.intensity = coldReality ? 1.85 : 2.70;
        scene.background = new THREE.Color(coldReality ? "#879bb3" : "#b8cde2");
      }
      this.practicalPt.color.set(coldReality ? "#93c5fd" : "#ffd68a");
      this.practicalPt.intensity = goldenFlashback ? 8.2 : coldReality ? 2.6 : 4.8;
      this.practicalPt.position.set(zcx, s.id === 4 ? 6.4 : 2.8, s.id === 4 ? 1.2 : 0.8);
      RICK_CARD_LIGHT_UNIFORMS.uGolden.value = goldenFlashback ? 0.88 : coldReality ? 0.05 : 0.34;
      RICK_CARD_LIGHT_UNIFORMS.uOvercast.value = coldReality ? 0.45 : 0.12;
    } else if (zone === "cliff") {
      const surgeCrest = s.id === 18;
      lerpAtmosphere({ sun: this.sun, hemi: this.hemi, amb: this.amb }, scene, RICK_ATMOS_PRESETS.day_crisp, RICK_ATMOS_PRESETS.golden, surgeCrest ? 0.65 : 0.28);
      // Bright raking alpine sunlight from the OPEN LEFT CANYON SKY -> razor-crisp sunlit granite facets + atmospheric blue valley depth!
      scene.fog = new THREE.FogExp2(surgeCrest ? "#d9dfeb" : "#bad6ee", 0.0044);
      this.sun.color.set(surgeCrest ? "#ffe4ad" : "#fff5e0");
      this.sun.position.set(zcx - 28, 34, 22);
      this.sun.intensity = surgeCrest ? 3.65 : 3.45;
      this.hemi.color.set("#cce4ff");
      this.hemi.groundColor.set("#5c6d7e");
      this.hemi.intensity = 1.18;
      this.amb.intensity = 0.24;
      this.practicalPt.color.set(surgeCrest ? "#fde68a" : "#e0f2fe");
      this.practicalPt.intensity = surgeCrest ? 7.5 : 4.2;
      this.practicalPt.position.set(zcx - 2.4, cliffLeoY(frame) + 2.4, 2.8);
      scene.background = new THREE.Color(surgeCrest ? "#c8dcef" : "#9dc6ea");
      RICK_CARD_LIGHT_UNIFORMS.uGolden.value = surgeCrest ? 0.62 : 0.26;
      RICK_CARD_LIGHT_UNIFORMS.uOvercast.value = 0.04;
    } else {
      lerpAtmosphere({ sun: this.sun, hemi: this.hemi, amb: this.amb }, scene, RICK_ATMOS_PRESETS.golden, RICK_ATMOS_PRESETS.golden, 1.0);
      this.sun.position.set(zcx - 10, 12, 10);
      this.sun.intensity = 3.2;
      this.practicalPt.color.set("#fde68a");
      this.practicalPt.intensity = 5.5;
      this.practicalPt.position.set(zcx - 1.2, 2.2, 1.5);
      scene.background = new THREE.Color("#e8b882");
      RICK_CARD_LIGHT_UNIFORMS.uGolden.value = 0.85;
      RICK_CARD_LIGHT_UNIFORMS.uOvercast.value = 0.0;
      this.windGrassUniforms.uTime.value = t;
    }

    for (const m of this.motes) {
      const d = m.userData;
      m.position.set(d.bx + Math.sin(t * d.sp + d.ph) * 0.35, d.by + Math.cos(t * d.sp * 0.8 + d.ph) * 0.18, d.bz);
      m.quaternion.copy(cam.quaternion);
    }

    this.actors.forEach((a) => a.hide());
    this.registry.clear();
    this.dustPuffs.forEach((d) => { d.visible = false; });
    this.pebbles.forEach((p) => { p.visible = false; });

    // =========================================================================
    // S01 (ZONE A — GRAND REUSABLE RING-WALLED TOWN): Everyday Peaceful Morning Below!
    // =========================================================================
    if (zone === "aerial") {
      this.aerialTown.update(t);
      return;
    }

    // =========================================================================
    // S03 (ZONE C — COZY SUNLIT TOWN CAFE): Everyday Conversation Behind Oak Table (ZERO Phasing!)
    // =========================================================================
    if (zone === "cafe") {
      const hecSt = evaluateActorTimeline(
        frame,
        { expr: "neutral", armL: "relaxed", armR: "prop_chest", turn: 0.45, leanDeg: 3, headTiltDeg: 0, lookTarget: "clara" },
        [
          { atFrame: 178, expr: "grin", armL: "point_out", armR: "prop_chest", turn: 0.35, leanDeg: 5, headTiltDeg: -4, lookTarget: "windowWall", blink: true },
          { atFrame: 204, expr: "neutral", armL: "shrug_open", armR: "prop_chest", turn: 0.48, leanDeg: 3, headTiltDeg: 4, lookTarget: "clara", blink: true },
        ]
      );
      const claSt = evaluateActorTimeline(
        frame,
        { expr: "neutral", armL: "clasp_belly", armR: "relaxed", turn: -0.48, leanDeg: 3, headTiltDeg: 2, lookTarget: "hector" },
        [
          { atFrame: 184, expr: "pleading", armL: "clutch_chest", armR: "relaxed", turn: -0.30, leanDeg: 2, headTiltDeg: -5, lookTarget: "windowWall", blink: true },
          { atFrame: 210, expr: "blissful", armL: "clasp_belly", armR: "relaxed", turn: -0.46, leanDeg: 5, headTiltDeg: 5, lookTarget: "hector", blink: true },
        ]
      );
      this.registry.register("windowWall", -140, 2.8, -7.8, 0);
      // Both characters positioned strictly BEHIND tabletop back edge (`z = -0.22`) -> guaranteed ZERO phasing!
      this.registry.register("hector", -140.86, 0, -0.84, 1.50);
      this.registry.register("clara", -139.16, 0, -0.80, 1.45);

      this.actors[0].setPose(
        {
          id: "hector", spec: WALL_CAST.hector,
          x: -140.86, y: 0.0, z: -0.84, scale: 0.90, stretch: hecSt.stretch, sunYaw: -0.52,
          lookTarget: hecSt.lookTarget ?? "clara",
          draw: {
            expr: hecSt.expr, tSec: t, turn: hecSt.turn, leanDeg: hecSt.leanDeg, headTiltDeg: hecSt.headTiltDeg,
            armL: hecSt.armL, armLFrom: hecSt.armLFrom, armLBlend: hecSt.armLBlend,
            armR: hecSt.armR, armRFrom: hecSt.armRFrom, armRBlend: hecSt.armRBlend,
            propR: "coffee",
            blink: smartBlink(frame, 309, hecSt.blinkEvents),
          },
        },
        cam, this.registry
      );
      this.actors[1].setPose(
        {
          id: "clara", spec: WALL_CAST.clara,
          x: -139.16, y: 0.0, z: -0.80, scale: 0.88, depthDim: 0.96, stretch: claSt.stretch, sunYaw: -0.52,
          lookTarget: claSt.lookTarget ?? "hector",
          draw: {
            expr: claSt.expr, tSec: t, turn: claSt.turn, leanDeg: claSt.leanDeg, headTiltDeg: claSt.headTiltDeg,
            armL: claSt.armL, armLFrom: claSt.armLFrom, armLBlend: claSt.armLBlend,
            armR: claSt.armR, armRFrom: claSt.armRFrom, armRBlend: claSt.armRBlend,
            blink: smartBlink(frame, 412, claSt.blinkEvents),
          },
        },
        cam, this.registry
      );
      return;
    }

    // =========================================================================
    // S05A/B/C (ZONE D — 3-STAGE GOLDEN DREAMSCAPE): Word-Locked Visual Metaphor Montage!
    // =========================================================================
    if (zone === "dream") {
      this.dreamSpin.rotation.y = t * 1.65;
      this.dreamGlow.quaternion.copy(cam.quaternion);
      this.dreamTrophy.position.y = 2.0 + Math.sin(t * 3.0) * 0.18;
      this.dreamTrophy.scale.setScalar(0.92 + 0.16 * springStep(frame, 344, { omega: 20, zeta: 0.48 }));
      this.dreamConfGlow.quaternion.copy(cam.quaternion);
      this.dreamCrestGlow.quaternion.copy(cam.quaternion);

      if (s.id === 6) {
        // S05B ("your confidence"): Radiant Golden-Lit Leo standing tall & proud on marble plinth!
        const confSt = evaluateActorTimeline(
          frame,
          { expr: "neutral", armL: "relaxed", armR: "relaxed", turn: 0.14, headTiltDeg: 5 },
          [
            { atFrame: 390, expr: "smug", armL: "hips", armR: "hips", turn: 0.12, leanDeg: -3, headTiltDeg: -4, stretchPulse: 0.09, blink: true },
            { atFrame: 408, expr: "grin", armL: "hips", armR: "hips", turn: 0.06, leanDeg: -2, headTiltDeg: -3 },
          ]
        );
        this.actors[0].setPose(
          {
            id: "leo_conf", spec: WALL_CAST.leo,
            x: -240.0, y: 0.0, z: 0.0, scale: 0.98, stretch: confSt.stretch, sunYaw: -0.48,
            lookTarget: "camera",
            draw: {
              expr: confSt.expr, tSec: t, turn: confSt.turn, leanDeg: confSt.leanDeg, headTiltDeg: confSt.headTiltDeg,
              armL: confSt.armL, armLFrom: confSt.armLFrom, armLBlend: confSt.armLBlend,
              armR: confSt.armR, armRFrom: confSt.armRFrom, armRBlend: confSt.armRBlend,
              blink: smartBlink(frame, 108, confSt.blinkEvents),
            },
          },
          cam, this.registry
        );
      } else if (s.id === 7) {
        // S05C ("the best version of you"): Triumphant Radiant Leo atop the Golden Mountain Crest!
        const bestSt = evaluateActorTimeline(
          frame,
          { expr: "grin", armL: "hips", armR: "relaxed", turn: 0.18, headTiltDeg: -2 },
          [
            { atFrame: 432, expr: "blissful", armL: "hips", armR: "fist_pump", turn: 0.12, leanDeg: -4, headTiltDeg: -5, stretchPulse: 0.10, blink: true },
            { atFrame: 458, expr: "relief", armL: "hips", armR: "fist_pump", turn: 0.08, headTiltDeg: -3 },
          ]
        );
        this.actors[0].setPose(
          {
            id: "leo_best", spec: WALL_CAST.leo,
            x: -270.0, y: 0.0, z: 0.0, scale: 0.98, stretch: bestSt.stretch, sunYaw: -0.58,
            lookTarget: "camera",
            draw: {
              expr: bestSt.expr, tSec: t, turn: bestSt.turn, leanDeg: bestSt.leanDeg, headTiltDeg: bestSt.headTiltDeg,
              armL: bestSt.armL, armLFrom: bestSt.armLFrom, armLBlend: bestSt.armLBlend,
              armR: bestSt.armR, armRFrom: bestSt.armRFrom, armRBlend: bestSt.armRBlend,
              blink: smartBlink(frame, 108, bestSt.blinkEvents),
            },
          },
          cam, this.registry
        );
      }
      return;
    }

    // =========================================================================
    // ZONE B (x = 0): QUIET STREET (S02), ROOFTOP BALCONY (S04), EMPTY BASE (S06), ACT II (S07..S11)
    // =========================================================================
    if (zone === "town") {
      this.balcGroup.visible = s.id === 4;
      // Animate soaring birds along the upper 32m wall face!
      for (const b of this.skyBirds) {
        const d = b.userData;
        const flap = Math.sin(t * 7.5 + d.ph) * 0.42;
        d.wingL.rotation.z = flap;
        d.wingR.rotation.z = -flap;
        b.position.set(d.bx + ((t * 1.15 + d.ph) % 10) - 5, d.by + Math.sin(t * 1.4 + d.ph) * 0.35, d.bz);
      }

      // BIG TOWN CROWD ONLY APPEARS IN ACT II (`S08` & `S09`: "the whole town begged to know what he saw")!
      // NEVER gather a weird wall-staring crowd during normal everyday Act I shots!
      const showBigCrowd = s.id === 10 || s.id === 11;
      this.townCrowd.mesh.visible = showBigCrowd;
      this.townCrowd.shadowMesh.visible = showBigCrowd;
      if (showBigCrowd) {
        this.townCrowd.update(t);
        if (s.id === 10) this.townCrowd.triggerWave(new THREE.Vector3(0, 0, -0.5), 665 / FPS, 0.28);
      }

      if (s.id === 2) {
        // S02 ("...so high nobody has ever seen the top."):
        // Quiet normal sunlit street — ONE curious boy (Leo) calmly pointing UP at the 32m cloud-shrouded wall,
        // plus 1 casual distant passerby strolling across the background street minding their own business!
        const leoSt = evaluateActorTimeline(
          frame,
          { expr: "neutral", armL: "relaxed", armR: "relaxed", turn: 0.16, leanDeg: -3, headTiltDeg: -4 },
          [
            { atFrame: 81, expr: "shock", armL: "relaxed", armR: "point_up", turn: 0.18, leanDeg: -9, headTiltDeg: -10, stretchPulse: 0.06, blink: true },
            { atFrame: 102, expr: "neutral", armL: "relaxed", armR: "point_up", turn: 0.14, leanDeg: -10, headTiltDeg: -11 },
          ]
        );
        this.registry.register("skyTop", 0, 26, -10.0, 0);
        this.actors[0].setPose(
          {
            id: "leo", spec: WALL_CAST.leo,
            x: -0.35, y: 0.0, z: 0.85, scale: 0.90, stretch: leoSt.stretch, sunYaw: 0.58,
            lookTarget: "skyTop",
            draw: {
              expr: leoSt.expr, tSec: t, turn: leoSt.turn, leanDeg: leoSt.leanDeg, headTiltDeg: leoSt.headTiltDeg,
              armL: leoSt.armL, armLFrom: leoSt.armLFrom, armLBlend: leoSt.armLBlend,
              armR: leoSt.armR, armRFrom: leoSt.armRFrom, armRBlend: leoSt.armRBlend,
              blink: smartBlink(frame, 108, leoSt.blinkEvents),
            },
          },
          cam, this.registry
        );
        // Casual everyday villager strolling calmly across background street (natural walking arms!)
        const passX = lerp(-2.6, 2.4, clamp01((frame - 75) / 90));
        this.actors[1].setPose(
          {
            id: "passerby", spec: TOWN_NPC_VARIANTS[0].spec,
            x: passX, y: 0.0, z: -4.2, scale: 0.78, depthDim: 0.84, sunYaw: 0.58,
            draw: {
              mode: "walk",
              phase: displacementPhase(passX + 2.6, 0.88),
              turn: 0.62, expr: "neutral", tSec: t,
              armL: "relaxed", armR: "relaxed",
              blink: smartBlink(frame, 511),
            },
          },
          cam, this.registry
        );
      } else if (s.id === 4) {
        // S04 ("Everything you ever gave up on is waiting on the other side."):
        // Leo standing quietly on the sunlit elevated stone balcony (`y = 4.2m`) gazing thoughtfully up over the wall!
        const leoSt = evaluateActorTimeline(
          frame,
          { expr: "neutral", armL: "relaxed", armR: "relaxed", turn: 0.28, leanDeg: 3, headTiltDeg: -4 },
          [
            { atFrame: 256, expr: "pleading", armL: "hips", armR: "relaxed", turn: 0.22, leanDeg: 5, headTiltDeg: -8, blink: true },
            { atFrame: 288, expr: "blissful", armL: "hips", armR: "point_up", turn: 0.16, leanDeg: -4, headTiltDeg: -10, stretchPulse: 0.05 },
          ]
        );
        this.registry.register("skyRays", 0, 18, -14.0, 0);
        this.actors[0].setPose(
          {
            id: "leo_balcony", spec: WALL_CAST.leo,
            x: -0.45, y: 4.2, z: 1.45, scale: 0.94, stretch: leoSt.stretch, sunYaw: 0.58,
            lookTarget: "skyRays",
            draw: {
              expr: leoSt.expr, tSec: t, turn: leoSt.turn, leanDeg: leoSt.leanDeg, headTiltDeg: leoSt.headTiltDeg,
              armL: leoSt.armL, armLFrom: leoSt.armLFrom, armLBlend: leoSt.armLBlend,
              armR: leoSt.armR, armRFrom: leoSt.armRFrom, armRBlend: leoSt.armRBlend,
              blink: smartBlink(frame, 108, leoSt.blinkEvents),
            },
          },
          cam, this.registry
        );
      } else if (s.id === 8) {
        // S06 ("Almost nobody tries."):
        // EMPTY cold shadowed base of the massive wall! ONE solitary villager (Hector) looks way UP intimidated,
        // shakes his head slowly in quiet resignation, turns around and calmly walks away!
        const walkStart = 504;
        const walkU = clamp01((frame - walkStart) / 34);
        const hX = lerp(0.32, -1.55, walkU);
        const hZ = lerp(-1.55, 0.35, walkU);
        const hWalk = frame >= walkStart;
        const hecSt = evaluateActorTimeline(
          frame,
          { expr: "nervous", armL: "relaxed", armR: "relaxed", turn: 0.14, leanDeg: -9, headTiltDeg: -10 },
          [
            { atFrame: 488, expr: "unimpressed", armL: "relaxed", armR: "relaxed", turn: -0.15, leanDeg: 2, headTiltDeg: -8, blink: true },
            { atFrame: 496, expr: "deadpan", armL: "relaxed", armR: "relaxed", turn: -0.35, leanDeg: 5, headTiltDeg: 8, blink: true },
            { atFrame: 504, expr: "deadpan", armL: "relaxed", armR: "relaxed", turn: -0.62, leanDeg: 4, headTiltDeg: 5 },
          ]
        );
        this.registry.register("skyTop", 0, 26, -10.0, 0);
        this.actors[0].setPose(
          {
            id: "hector_giveup", spec: WALL_CAST.hector,
            x: hX, y: 0.0, z: hZ, scale: 0.94, stretch: hecSt.stretch, sunYaw: 0.58,
            lookTarget: frame < 488 ? "skyTop" : undefined,
            draw: {
              mode: hWalk ? "walk" : "stand",
              phase: displacementPhase(Math.hypot(hX - 0.32, hZ + 1.55), 0.85),
              expr: hecSt.expr, tSec: t, turn: hWalk ? -0.62 : hecSt.turn,
              leanDeg: hecSt.leanDeg, headTiltDeg: hecSt.headTiltDeg,
              lookY: hWalk ? 0.45 : undefined,
              armL: "relaxed", armR: "relaxed",
              blink: smartBlink(frame, 309, hecSt.blinkEvents),
            },
          },
          cam, this.registry
        );
      } else if (s.id >= 9 && s.id <= 11) {
        // S07–S09 (536..897): PAST FLASHBACK — YOUNG Grandfather Arthur Stride-Locked Return (NO cane, NO grey hair!)
        //   Whole town gathers begging to know what he saw -> Warm confident smile: "New me."!
        const walkU = clamp01((frame - 536) / 105);
        const gfX = s.id === 9 ? lerp(-2.35, 0.0, walkU) : 0.0;
        const gfPh = displacementPhase(gfX + 2.35, 1.02);
        const gfWalking = s.id === 9 && frame < 641;
        const gfSt = evaluateActorTimeline(
          frame,
          { expr: "grin", armL: "relaxed", armR: "relaxed", turn: 0.58, headTiltDeg: -2 },
          [
            { atFrame: 642, expr: "blissful", armL: "hips", armR: "relaxed", turn: 0.16, headTiltDeg: 3, stretchPulse: 0.06, blink: true },
            { atFrame: 692, expr: "grin", armL: "shrug_open", armR: "hips", turn: -0.15, leanDeg: 3, headTiltDeg: -4, blink: true },
            { atFrame: 778, expr: "neutral", armL: "hips", armR: "relaxed", turn: 0.08, headTiltDeg: -3, blink: true },
            { atFrame: 826, expr: "blissful", armL: "shrug_open", armR: "shrug_open", turn: 0.04, leanDeg: 4, headTiltDeg: 4, stretchPulse: 0.06, blink: true },
          ]
        );
        const quoteOpen = frame >= 836 && frame <= 878 ? Math.max(0, Math.sin((frame - 836) * 0.44)) * 0.62 : 0;

        this.registry.register("grandfather", gfX, 0, -0.35, 1.50);
        this.actors[0].setPose(
          {
            id: "young_grandfather", spec: WALL_CAST.young_grandfather,
            x: gfX, y: 0.0, z: -0.35, scale: 0.96, stretch: gfSt.stretch, sunYaw: 0.58,
            lookTarget: s.id === 11 ? "camera" : undefined,
            draw: {
              mode: gfWalking ? "walk" : "stand",
              phase: gfPh,
              turn: gfWalking ? 0.58 : gfSt.turn,
              expr: gfSt.expr, tSec: t, leanDeg: gfSt.leanDeg, headTiltDeg: gfSt.headTiltDeg,
              armL: gfWalking ? "relaxed" : gfSt.armL, armLFrom: gfSt.armLFrom, armLBlend: gfSt.armLBlend,
              armR: gfWalking ? "relaxed" : gfSt.armR, armRFrom: gfSt.armRFrom, armRBlend: gfSt.armRBlend,
              quoteOpen,
              blink: smartBlink(frame, 207, gfSt.blinkEvents),
            },
          },
          cam, this.registry
        );
        if (s.id === 10) {
          const cStep = clamp01((frame - 660) / 30);
          const cX = lerp(-1.75, -0.98, cStep);
          const cWalk = frame < 690;
          const cSt = evaluateActorTimeline(frame, { expr: "pleading", armL: "relaxed", armR: "relaxed" }, [
            { atFrame: 690, expr: "pleading", armL: "shrug_open", armR: "point_out", leanDeg: 8, headTiltDeg: -5, blink: true },
            { atFrame: 728, expr: "shock", armL: "clutch_chest", armR: "shrug_open", leanDeg: 5, headTiltDeg: 4, blink: true },
          ]);
          const hStep = clamp01((frame - 664) / 30);
          const hX = lerp(1.78, 1.00, hStep);
          const hWalk = frame >= 664 && frame < 694;
          const hSt = evaluateActorTimeline(frame, { expr: "shock", armL: "relaxed", armR: "relaxed" }, [
            { atFrame: 694, expr: "shock", armL: "shrug_open", armR: "point_out", leanDeg: 8, headTiltDeg: 5, blink: true },
          ]);
          this.actors[1].setPose(
            {
              id: "clara", spec: WALL_CAST.clara,
              x: cX, y: 0.0, z: 0.25, scale: 0.90, stretch: cSt.stretch, sunYaw: 0.58, lookTarget: "grandfather", autoFace: true,
              draw: {
                mode: cWalk ? "walk" : "stand", phase: displacementPhase(Math.abs(cX + 1.75), 0.78),
                expr: cSt.expr, tSec: t, leanDeg: cSt.leanDeg, headTiltDeg: cSt.headTiltDeg,
                armL: cWalk ? "relaxed" : cSt.armL, armLFrom: cSt.armLFrom, armLBlend: cSt.armLBlend,
                armR: cWalk ? "relaxed" : cSt.armR, armRFrom: cSt.armRFrom, armRBlend: cSt.armRBlend,
                blink: smartBlink(frame, 412, cSt.blinkEvents),
              },
            },
            cam, this.registry
          );
          this.actors[2].setPose(
            {
              id: "hector", spec: WALL_CAST.hector,
              x: hX, y: 0.0, z: 0.22, scale: 0.92, stretch: hSt.stretch, sunYaw: 0.58, lookTarget: "grandfather", autoFace: true,
              draw: {
                mode: hWalk ? "walk" : "stand", phase: displacementPhase(Math.abs(1.78 - hX), 0.78),
                expr: hSt.expr, tSec: t, leanDeg: hSt.leanDeg, headTiltDeg: hSt.headTiltDeg,
                armL: hWalk ? "relaxed" : hSt.armL, armLFrom: hSt.armLFrom, armLBlend: hSt.armLBlend,
                armR: hWalk ? "relaxed" : hSt.armR, armRFrom: hSt.armRFrom, armRBlend: hSt.armRBlend,
                blink: smartBlink(frame, 309, hSt.blinkEvents),
              },
            },
            cam, this.registry
          );
        }
      } else if (s.id === 17) {
        // S15 (1284..1365): GROUNDED GOLDEN-HOUR MEMORY FLASHBACK — "Then I heard his voice: 'Keep going.'"
        // Old Grandfather Arthur stands SOLIDLY ON SUNLIT COBBLESTONES (bold cast shadow, fixed outward cane elbow — ZERO floating grandpa!)
        const gfMemSt = evaluateActorTimeline(
          frame,
          { expr: "blissful", armL: "hips", armR: "cane_plant", turn: 0.08, leanDeg: 2, headTiltDeg: -2 },
          [
            { atFrame: 1304, expr: "grin", armL: "shrug_open", armR: "cane_plant", turn: 0.04, leanDeg: 4, headTiltDeg: -4, stretchPulse: 0.06, blink: true },
            { atFrame: 1326, expr: "blissful", armL: "point_up", armR: "cane_plant", turn: 0.02, leanDeg: 5, headTiltDeg: -5, stretchPulse: 0.07, blink: true },
          ]
        );
        const quoteOpen = frame >= 1320 && frame <= 1354 ? Math.max(0, Math.sin((frame - 1320) * 0.44)) * 0.60 : 0;
        this.actors[0].setPose(
          {
            id: "grandfather_voice_mem", spec: WALL_CAST.grandfather,
            x: 0.0, y: 0.0, z: -0.35, scale: 0.96, stretch: gfMemSt.stretch, sunYaw: 0.58,
            lookTarget: "camera",
            draw: {
              expr: gfMemSt.expr, tSec: t, turn: gfMemSt.turn,
              leanDeg: gfMemSt.leanDeg, headTiltDeg: gfMemSt.headTiltDeg,
              armL: gfMemSt.armL, armLFrom: gfMemSt.armLFrom, armLBlend: gfMemSt.armLBlend,
              armR: gfMemSt.armR, armRFrom: gfMemSt.armRFrom, armRBlend: gfMemSt.armRBlend,
              propR: "cane",
              quoteOpen,
              blink: smartBlink(frame, 207, gfMemSt.blinkEvents),
            },
          },
          cam, this.registry
        );
      } else {
        // S10–S11 (897..1052): Leo's Hard Fall Slam (`f=908` dust burst + pebbles!) -> Resolved March Back to Wall!
        const fallDt = (frame - 908) / FPS;
        if (s.id === 12 && fallDt >= 0 && fallDt < 1.8) {
          for (const dp of this.dustPuffs) {
            const d = dp.userData;
            dp.visible = true;
            dp.position.set(d.vx * fallDt, 0.25 + d.vy * fallDt * 0.6, -2.4 + d.vz * fallDt);
            dp.scale.setScalar(0.6 + fallDt * 1.8);
            (dp.material as THREE.MeshBasicMaterial).opacity = Math.max(0, (1 - fallDt / 1.6) * 0.72);
            dp.quaternion.copy(cam.quaternion);
          }
          for (const pb of this.pebbles) {
            const d = pb.userData;
            pb.visible = true;
            pb.position.set(d.vx * fallDt, Math.max(0.08, 0.6 + d.vy * fallDt - 4.8 * fallDt * fallDt), -2.4 + d.vz * fallDt);
            pb.rotation.set(fallDt * 9, fallDt * 7, 0);
          }
        }
        const fallDrop = s.id === 12 ? Math.max(0, 1.55 * (1 - clamp01((frame - 897) / 11))) : 0;
        const marchU = s.id === 13 ? clamp01((frame - 1010) / 38) : 0;
        const leoZ = s.id === 13 ? lerp(-2.4, -3.7, marchU) : -2.4;
        const isMarch = s.id === 13 && frame >= 1010 && frame < 1048;

        const leoSt = evaluateActorTimeline(
          frame,
          { expr: "panic", armL: "wave_high", armR: "shrug_open", leanDeg: -10, turn: -0.20 },
          [
            { atFrame: 908, expr: "agony_cry", armL: "clutch_chest", armR: "shrug_open", leanDeg: -15, headTiltDeg: -10, stretchPulse: -0.15, blink: true },
            { atFrame: 944, expr: "nervous", armL: "wipe_brow", armR: "relaxed", leanDeg: -6, headTiltDeg: 8, stretchPulse: 0.06, blink: true },
            { atFrame: 982, expr: "stern", armL: "relaxed", armR: "wipe_brow", turn: 0.14, leanDeg: 3, headTiltDeg: -6, stretchPulse: 0.10, blink: true },
            { atFrame: 1002, expr: "glare_calc", armL: "relaxed", armR: "fist_pump", turn: 0.18, leanDeg: -5, headTiltDeg: -9, stretchPulse: 0.08, blink: true },
          ]
        );
        this.registry.register("skyTop", 0, 22, -9.5, 0);
        this.actors[0].setPose(
          {
            id: "leo", spec: WALL_CAST.leo,
            x: 0.0, y: fallDrop, z: leoZ, scale: 0.96, sunYaw: 0.58,
            stretch: leoSt.stretch,
            lookTarget: s.id === 13 ? "skyTop" : "camera",
            draw: {
              mode: s.id === 12 && frame >= 908 ? "sit" : isMarch ? "walk" : "stand",
              phase: displacementPhase(Math.abs(leoZ + 2.4), 0.78),
              expr: leoSt.expr, tSec: t, turn: leoSt.turn,
              leanDeg: leoSt.leanDeg, headTiltDeg: leoSt.headTiltDeg,
              sweatDrop: s.id === 12,
              tremorAmp: s.id === 12 && frame >= 908 && frame < 944 ? 0.45 : 0,
              armL: isMarch ? "relaxed" : leoSt.armL, armLFrom: leoSt.armLFrom, armLBlend: leoSt.armLBlend,
              armR: isMarch ? "relaxed" : leoSt.armR, armRFrom: leoSt.armRFrom, armRBlend: leoSt.armRBlend,
              blink: smartBlink(frame, 108, leoSt.blinkEvents),
            },
          },
          cam, this.registry
        );
      }
      return;
    }

    // =========================================================================
    // ACT III — WIDE SUNLIT TERRACED GRANITE CANYON CLIFF + LIVE POSE-MATCHED CLIFF SHADOW! (S12..S14, S16)
    // =========================================================================
    if (zone === "cliff") {
      const climbProg = clamp01((frame - 1052) / (1483 - 1052));
      const leoY = cliffLeoY(frame);
      const climbPh = s.id === 15 || s.id === 16 ? 0.72 + Math.sin(t * 7.5) * 0.03 : (climbProg * 6.8 + 0.16) % 1;

      // Animate soaring canyon birds gliding effortlessly across the vast sunlit left chasm!
      for (const b of this.cliffBirds) {
        const d = b.userData;
        const flap = Math.sin(t * 6.8 + d.ph) * 0.42;
        d.wingL.rotation.z = flap;
        d.wingR.rotation.z = -flap;
        b.position.set(d.bx + Math.sin(t * 0.35 + d.ph) * 4.5, d.by + Math.cos(t * 0.6 + d.ph) * 0.6, d.bz + ((t * 1.4 + d.ph * 2) % 18) - 9);
      }

      // Subtle warm golden crest sunbeam grazing the upper granite ridge on S16
      this.cliffSunShaft.visible = s.id === 18;
      if (s.id === 18) {
        this.cliffSunShaft.position.set(-2.2, leoY + 4.5, -1.2);
      }

      // 3D ANGULAR BREAKING GRANITE LEDGE (`f=1148`) + tumbling rock shards + crisp feathery white climber chalk!
      const holdStartY = cliffLeoY(1147) + 1.84;
      const slipDt = (frame - 1148) / FPS;
      if (frame < 1148) {
        this.breakRockHold.visible = true;
        this.breakRockHold.position.set(0.86, holdStartY, 0.08);
        this.breakRockHold.rotation.set(0.04, -0.15, -0.04);
      } else if (slipDt >= 0 && slipDt < 2.8) {
        this.breakRockHold.visible = true;
        this.breakRockHold.position.set(
          0.86 - slipDt * 1.65,
          holdStartY - 0.5 * 9.4 * slipDt * slipDt,
          0.08 + slipDt * 0.55
        );
        this.breakRockHold.rotation.set(slipDt * 7.2, slipDt * 4.8, slipDt * 6.4);

        for (const pb of this.pebbles) {
          const d = pb.userData;
          pb.visible = true;
          pb.position.set(
            60.72 - Math.abs(d.vx) * slipDt * 0.85,
            holdStartY - 0.10 + d.vy * slipDt * 0.30 - 7.8 * slipDt * slipDt,
            0.12 + d.vz * slipDt * 0.50
          );
          pb.rotation.set(slipDt * 12, slipDt * 9, slipDt * 7);
        }
        if (slipDt < 0.95) {
          for (const dp of this.dustPuffs) {
            const d = dp.userData;
            dp.visible = true;
            dp.position.set(60.62 - Math.abs(d.vx) * slipDt * 0.35, holdStartY + d.vy * slipDt * 0.24, 0.28 + d.vz * slipDt * 0.25);
            dp.scale.setScalar(0.24 + slipDt * 0.72);
            const mat = dp.material as THREE.MeshBasicMaterial;
            mat.color.set("#f1f5f9");
            mat.opacity = Math.max(0, (1 - slipDt / 0.95) * 0.56);
            dp.quaternion.copy(cam.quaternion);
          }
        }
      } else {
        this.breakRockHold.visible = false;
      }

      const leoSt = evaluateActorTimeline(frame, { expr: "stern", armL: "relaxed", armR: "relaxed", headTiltDeg: -14 }, [
        { atFrame: 1090, expr: "glare_calc", headTiltDeg: -18, stretchPulse: 0.06, blink: true },
        ...makeStartleFlinch(1148, 1, 3, "panic"),
        { atFrame: 1218, expr: "panic", headTiltDeg: 18, blink: true },
        { atFrame: 1370, expr: "rage", headTiltDeg: -16, stretchPulse: 0.10, blink: true },
        { atFrame: 1425, expr: "glare_calc", headTiltDeg: -18, stretchPulse: 0.07, blink: true },
      ]);

      const slipAmt =
        s.id === 15 ? clamp01((frame - 1148) / 7) :
          s.id === 16 ? 0.92 : 0;

      // Leo hugs RIGHT (+X) directly against the sunlit terraced granite ledges (`x = 60.22`),
      // with:
      //   1. `climb_side` (fixed zero-throat-bar arms + 3D side-profile explorer backpack!)
      //   2. `rimLightDir: -1` (warm golden open-sky rim light on left + cool granite shadow on right!)
      //   3. LIVE 30 FPS POSE-MATCHED SILHOUETTE SHADOW (`wallShadow`) projected straight onto the sunlit cliff slabs!
      this.actors[0].setPose(
        {
          id: "leo", spec: WALL_CAST.leo,
          x: 60.22, y: leoY, z: 0.0, scale: 0.96, stretch: leoSt.stretch, shadow: false,
          depthDim: s.id === 18 ? 0.98 : 0.92,
          fixedYaw: -0.22,
          rotX: s.id === 16 ? -0.14 : s.id === 14 ? -0.08 : s.id === 18 ? 0.10 : 0,
          wallShadow: {
            dx: 0.58,
            dy: -0.14,
            dz: -0.34,
            rotY: -0.42,
            rotX: s.id === 16 ? -0.14 : 0,
            opacity: 0.46,
            scaleX: 1.04,
            scaleY: 1.02,
          },
          draw: {
            mode: "climb_side",
            climbSlip: slipAmt,
            rimLightDir: -1,
            phase: climbPh,
            turn: 0.78,
            leanDeg: slipAmt > 0.3 ? -14 : 16,
            expr: (s.id === 15 && frame >= 1148) || s.id === 16 ? "panic" : leoSt.expr,
            tSec: t,
            headTiltDeg: (s.id === 15 && frame >= 1148) || s.id === 16 ? 18 : leoSt.headTiltDeg,
            lookX: (s.id === 15 && frame >= 1148) || s.id === 16 ? -0.45 : 0.65,
            lookY: (s.id === 15 && frame >= 1148) || s.id === 16 ? 0.95 : -0.88,
            sweatDrop: (s.id === 15 && frame >= 1148) || s.id === 16,
            tremorAmp: s.id === 15 && frame >= 1148 ? 0.88 : s.id === 16 ? 0.55 : 0,
            armL: "relaxed",
            armR: "relaxed",
            blink: smartBlink(frame, 108, leoSt.blinkEvents),
          },
        },
        cam, this.registry
      );
      return;
    }

    // =========================================================================
    // ACT IV — THE SUMMIT & ENDLESS GOLDEN VALLEY ("FEAR" REVEAL!) (S17..S22 -> id 19..24)
    // =========================================================================
    const s17U = clamp01((frame - 1483) / 48);
    const s19U = clamp01((frame - 1668) / 38);
    let leoX = 120.0;
    let leoZ = -0.35;
    let leoMode: "walk" | "stand" = "stand";
    let leoPh = 0;
    if (s.id === 19) {
      leoX = lerp(118.9, 120.0, s17U);
      leoMode = frame < 1531 ? "walk" : "stand";
      leoPh = displacementPhase(Math.abs(leoX - 118.9), 0.78);
    } else if (s.id === 21) {
      leoZ = lerp(-0.20, -1.15, s19U);
      leoMode = frame < 1706 ? "walk" : "stand";
      leoPh = displacementPhase(Math.abs(leoZ + 0.20), 0.74);
    } else if (s.id === 23) {
      leoX = 119.35;
    }

    const leoBeats: ActingBeat[] = [
      { atFrame: 1532, expr: "shock", armL: "relaxed", armR: "relaxed", turn: 0.12, leanDeg: 4, headTiltDeg: -5, stretchPulse: 0.08, blink: true },
      { atFrame: 1586, expr: "skeptical", armL: "shrug_open", armR: "relaxed", turn: -0.42, leanDeg: 4, headTiltDeg: -6, blink: true },
      { atFrame: 1626, expr: "neutral", armL: "relaxed", armR: "shrug_open", turn: 0.42, leanDeg: 3, headTiltDeg: 6, blink: true },
      { atFrame: 1706, expr: "blissful", armL: "relaxed", armR: "relaxed", turn: 0.20, leanDeg: -4, headTiltDeg: -4, stretchPulse: 0.06, blink: true },
      { atFrame: 1758, expr: "relief", armL: "clutch_chest", armR: "relaxed", turn: -0.08, leanDeg: 3, headTiltDeg: 5, blink: true },
      { atFrame: 1796, expr: "blissful", armL: "relaxed", armR: "relaxed", turn: 0.08, leanDeg: 0, headTiltDeg: 2, blink: true },
      { atFrame: 1834, expr: "grin", armL: "hips", armR: "relaxed", turn: 0.36, leanDeg: 3, headTiltDeg: -3, blink: true },
      { atFrame: 1906, expr: "blissful", armL: "hips", armR: "relaxed", turn: 0.08, leanDeg: -2, headTiltDeg: -3, blink: true },
    ];
    const lst = evaluateActorTimeline(frame, { expr: "neutral", armL: "relaxed", armR: "relaxed", turn: 0.55 }, leoBeats);

    this.registry.register("grandfather", 120.85, 0, -0.55, 1.50);
    this.actors[0].setPose(
      {
        id: "leo", spec: WALL_CAST.leo,
        x: leoX, y: 0.0, z: leoZ, scale: 0.96, stretch: lst.stretch,
        lookTarget: s.id === 23 ? "grandfather" : s.id === 22 || s.id === 24 ? "camera" : undefined,
        sunYaw: -0.68,
        draw: {
          mode: leoMode, phase: leoPh,
          expr: lst.expr, tSec: t, turn: leoMode === "walk" ? (s.id === 19 ? 0.55 : 0.25) : lst.turn,
          leanDeg: lst.leanDeg, headTiltDeg: lst.headTiltDeg,
          armL: leoMode === "walk" ? "relaxed" : lst.armL, armLFrom: lst.armLFrom, armLBlend: lst.armLBlend,
          armR: leoMode === "walk" ? "relaxed" : lst.armR, armRFrom: lst.armRFrom, armRBlend: lst.armRBlend,
          blink: smartBlink(frame, 108, lst.blinkEvents),
        },
      },
      cam, this.registry
    );

    if (s.id === 23) {
      const gf21St = evaluateActorTimeline(frame, { expr: "blissful", armL: "hips", armR: "cane_plant", headTiltDeg: 4 }, [
        { atFrame: 1858, expr: "grin", armL: "clasp_belly", armR: "cane_plant", leanDeg: 3, headTiltDeg: -4, blink: true },
      ]);
      this.actors[1].setPose(
        {
          id: "grandfather", spec: WALL_CAST.grandfather,
          x: 120.85, y: 0.0, z: -0.55, scale: 0.94, depthDim: 0.96, stretch: gf21St.stretch, sunYaw: -0.68,
          draw: {
            expr: gf21St.expr, tSec: t, turn: -0.35, leanDeg: gf21St.leanDeg, headTiltDeg: gf21St.headTiltDeg,
            armL: gf21St.armL, armLFrom: gf21St.armLFrom, armLBlend: gf21St.armLBlend,
            armR: gf21St.armR, armRFrom: gf21St.armRFrom, armRBlend: gf21St.armRBlend,
            propR: "cane",
            blink: smartBlink(frame, 207, gf21St.blinkEvents),
          },
        },
        cam, this.registry
      );
    }
  }
}
