// 4-Angle Visual Audit Showcase for Reusable Grand Detailed Town Kit v2
import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { HueSaturationEffect, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { LensBlur } from "../../lib/lensblur";
import { makeNaturalContactShadowTex } from "../../lib/rick2026Kit";
import { buildReusableTown } from "../../lib/reusableTownKit";

export const GRAND_TOWN_SHOWCASE_FRAMES = 4;

interface CamPreset {
  label: string;
  pos: [number, number, number];
  look: [number, number, number];
  fov: number;
  autumn?: boolean;
  focusDist: number;
}

const PRESETS: CamPreset[] = [
  {
    label: "1. HIGH AERIAL — 165 BUILDINGS + ROCKY CLIFF RING",
    pos: [-34, 44, 42],
    look: [2, 3, -6],
    fov: 50,
    focusDist: 62,
  },
  {
    label: "2. TOWN PLAZA — CLOCKTOWER, CANAL, WINDMILL & MARKET",
    pos: [14, 15, 22],
    look: [-2, 5.2, -9],
    fov: 45,
    focusDist: 31,
  },
  {
    label: "3. NEIGHBORHOOD DETAIL — HALF-TIMBER GABLES, DORMERS & CANAL",
    pos: [-9, 10.5, 26],
    look: [12, 3.8, 12],
    fov: 43,
    focusDist: 24,
  },
  {
    label: "4. REUSABLE VARIANT — AUTUMN GOLDEN HOUR (1-LINE THEME SWAP)",
    pos: [34, 34, 38],
    look: [0, 3.5, -5],
    fov: 48,
    autumn: true,
    focusDist: 54,
  },
];

const TownShowcaseInner: React.FC<{ idx: number }> = ({ idx }) => {
  const { camera, scene } = useThree();
  const preset = PRESETS[Math.min(idx, PRESETS.length - 1)];

  const built = useMemo(() => {
    const contactTex = makeNaturalContactShadowTex();
    const root = new THREE.Group();

    const springTown = buildReusableTown({
      seed: 4242,
      theme: "storybook_medieval",
      timeOfDay: "morning",
      townRadius: 54,
      enclosingWall: { enabled: true, radius: 62.5, height: 44, outerMist: true },
      contactTex,
    });
    const autumnTown = buildReusableTown({
      seed: 9091,
      theme: "autumn_europe",
      timeOfDay: "golden",
      townRadius: 54,
      enclosingWall: { enabled: true, radius: 62.5, height: 44, outerMist: true },
      contactTex,
    });

    const sun = new THREE.DirectionalLight("#fff3dc", 2.8);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.04;
    sun.shadow.camera.left = -70;
    sun.shadow.camera.right = 70;
    sun.shadow.camera.top = 70;
    sun.shadow.camera.bottom = -70;
    sun.shadow.camera.near = 2;
    sun.shadow.camera.far = 240;

    const hemi = new THREE.HemisphereLight("#d8e9ff", "#6b735f", 1.15);
    const fill = new THREE.DirectionalLight("#bcd7ff", 0.55);
    fill.position.set(-45, 28, -32);

    root.add(sun, sun.target, hemi, fill, springTown.group, autumnTown.group);
    return { root, springTown, autumnTown, sun, hemi };
  }, []);

  const fx = useMemo(
    () => ({
      lens: new LensBlur({ maxCoC: 18, nearScale: 1.2 }),
      tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
      hueSat: new HueSaturationEffect({ saturation: 0.04 }),
    }),
    []
  );

  const post = useMemo(
    () => (
      <EffectComposer multisampling={4}>
        <primitive object={fx.lens.pre} dispose={null} />
        <primitive object={fx.lens.main} dispose={null} />
        <primitive object={fx.tone} dispose={null} />
        <primitive object={fx.hueSat} dispose={null} />
      </EffectComposer>
    ),
    [fx]
  );

  built.springTown.group.visible = !preset.autumn;
  built.autumnTown.group.visible = !!preset.autumn;

  if (preset.autumn) {
    scene.background = new THREE.Color("#e8c8a2");
    scene.fog = new THREE.FogExp2("#e4c7a6", 0.0022);
    built.sun.color.set("#ffcb8c");
    built.sun.intensity = 3.1;
    built.sun.position.set(52, 36, 40);
    built.hemi.color.set("#ffdfb8");
    built.hemi.groundColor.set("#6d5d48");
    built.autumnTown.update(1.4);
  } else {
    scene.background = new THREE.Color("#c6ddf2");
    scene.fog = new THREE.FogExp2("#d3e3f2", 0.0021);
    built.sun.color.set("#fff5e2");
    built.sun.intensity = 2.85;
    built.sun.position.set(44, 62, 34);
    built.hemi.color.set("#d8e9ff");
    built.hemi.groundColor.set("#6b735f");
    built.springTown.update(idx * 0.8);
  }

  const cam = camera as THREE.PerspectiveCamera;
  cam.position.set(...preset.pos);
  cam.fov = preset.fov;
  cam.updateProjectionMatrix();
  cam.lookAt(...preset.look);

  fx.lens.focus = preset.focusDist;
  fx.lens.cInf = 0.0;

  return (
    <>
      <primitive object={built.root} dispose={null} />
      {post}
    </>
  );
};

export const GrandTownV2Showcase: React.FC = () => {
  const idx = useCurrentFrame();
  const preset = PRESETS[Math.min(idx, PRESETS.length - 1)];
  return (
    <AbsoluteFill style={{ background: "#c6ddf2" }}>
      <ThreeCanvas
        width={1080}
        height={1920}
        shadows
        gl={{ antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 1.0 }}
        camera={{ fov: 48, near: 0.3, far: 350 }}
      >
        <TownShowcaseInner idx={idx} />
      </ThreeCanvas>
      <div
        style={{
          position: "absolute",
          top: 28,
          left: 28,
          right: 28,
          padding: "14px 20px",
          background: "rgba(18, 24, 34, 0.78)",
          borderRadius: 12,
          color: "#ffffff",
          fontFamily: "system-ui, sans-serif",
          fontWeight: 800,
          fontSize: 28,
          letterSpacing: "0.02em",
          textAlign: "center",
        }}
      >
        {preset.label}
      </div>
    </AbsoluteFill>
  );
};
