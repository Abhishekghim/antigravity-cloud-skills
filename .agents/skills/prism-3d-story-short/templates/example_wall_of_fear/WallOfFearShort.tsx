// "THE WALL CALLED FEAR" — Remotion Compositions (Gate 2 Env Audit, Gate 3 15.5s Preview, Gate 4 Full 66.5s)
import React, { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { AbsoluteFill, continueRender, delayRender, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { HueSaturationEffect, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { LensBlur } from "../../lib/lensblur";
import { SubtitlesRick, TimedWord } from "../../lib/SubtitlesRick";
import wordsData from "./words_full.json";
import {
  ENV_AUDIT_FRAMES,
  FPS,
  FULL_AUDIT_FRAMES,
  PREVIEW_FRAMES,
  TOTAL_FRAMES,
  WallCamState,
  cameraAt,
} from "./story";
import { WallAssets, WallOfFearWorld, loadWallAssets } from "./world";

export const WALL_FULL_FRAMES = TOTAL_FRAMES;
export const WALL_PREVIEW_FRAMES = PREVIEW_FRAMES;
export const WALL_ENV_AUDIT_FRAMES = ENV_AUDIT_FRAMES.length;
export const WALL_FULL_AUDIT_FRAMES = FULL_AUDIT_FRAMES.length;

const useWallAssets = () => {
  const [assets, setAssets] = useState<WallAssets | null>(null);
  const [handle] = useState(() => delayRender("wall_of_fear_assets"));
  useEffect(() => {
    loadWallAssets()
      .then((a) => { setAssets(a); continueRender(handle); })
      .catch((err) => { console.error(err); continueRender(handle); });
  }, [handle]);
  return assets;
};

const SceneInner: React.FC<{ camState: WallCamState; frame: number; assets: WallAssets }> = ({
  camState,
  frame,
  assets,
}) => {
  const { camera, scene } = useThree();
  const world = useMemo(() => new WallOfFearWorld(assets), [assets]);

  const fx = useMemo(
    () => ({
      lens: new LensBlur({ maxCoC: 22, nearScale: 1.4 }),
      tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
      // Balanced filmic warmth right in D2 sweet spot (`mean_sat ≈ 0.36..0.46`)!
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

  const cam = camera as THREE.PerspectiveCamera;
  cam.position.set(...camState.pos);
  cam.fov = camState.fov;
  cam.updateProjectionMatrix();
  cam.lookAt(...camState.look);
  if (camState.roll) cam.rotateZ(camState.roll);

  world.update(frame, cam, scene, camState.zone);
  fx.lens.focus = Math.max(1.2, camState.focusDist);
  fx.lens.cInf = camState.cInf;

  return (
    <>
      <primitive object={world.root} dispose={null} />
      {post}
    </>
  );
};

const WallCanvas: React.FC<{ fullFrame: number; assets: WallAssets }> = ({ fullFrame, assets }) => {
  const camState = cameraAt(fullFrame);
  // Subtle warm nostalgic film-memory vignette during Young Grandfather flashback (`S07–S09`: f=536..897)
  // AND Grandfather's grounded voice-memory flashback (`S15`: f=1284..1365)!
  const isYearsAgoFlashback = fullFrame >= 536 && fullFrame < 897;
  const isVoiceMemory = fullFrame >= 1284 && fullFrame < 1365;
  const isFlashback = isYearsAgoFlashback || isVoiceMemory;
  return (
    <AbsoluteFill style={{ background: "#1e2736" }}>
      <ThreeCanvas
        width={1080}
        height={1920}
        shadows
        gl={{ antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 1.0 }}
        camera={{ fov: 44, near: 0.2, far: 350 }}
      >
        <SceneInner camState={camState} frame={fullFrame} assets={assets} />
      </ThreeCanvas>
      {isFlashback && (
        <AbsoluteFill
          style={{
            pointerEvents: "none",
            background:
              "radial-gradient(ellipse at center, rgba(255,214,140,0.06) 46%, rgba(82,46,16,0.44) 100%)",
            boxShadow: "inset 0 0 90px rgba(64,34,10,0.45)",
          }}
        >
          {isYearsAgoFlashback && (
            <div
              style={{
                position: "absolute",
                top: 118,
                left: 0,
                right: 0,
                textAlign: "center",
                fontFamily: "Georgia, 'Times New Roman', serif",
                fontStyle: "italic",
                fontWeight: 700,
                fontSize: 30,
                letterSpacing: "0.22em",
                color: "rgba(255, 240, 205, 0.88)",
                textShadow: "0 3px 14px rgba(32,18,6,0.85)",
              }}
            >
              YEARS AGO...
            </div>
          )}
        </AbsoluteFill>
      )}
      <SubtitlesRick
        frame={fullFrame}
        fps={FPS}
        words={wordsData.words as TimedWord[]}
        mode="rick_authentic"
        bottomPx={325}
      />
    </AbsoluteFill>
  );
};

export const WallOfFearEnvAudit: React.FC = () => {
  const idx = useCurrentFrame();
  const assets = useWallAssets();
  if (!assets) return null;
  return <WallCanvas fullFrame={ENV_AUDIT_FRAMES[Math.min(idx, ENV_AUDIT_FRAMES.length - 1)]} assets={assets} />;
};

export const WallOfFearFullAudit: React.FC = () => {
  const idx = useCurrentFrame();
  const assets = useWallAssets();
  if (!assets) return null;
  return <WallCanvas fullFrame={FULL_AUDIT_FRAMES[Math.min(idx, FULL_AUDIT_FRAMES.length - 1)]} assets={assets} />;
};

export const WallOfFearPreview15s: React.FC = () => {
  const frame = useCurrentFrame();
  const assets = useWallAssets();
  if (!assets) return null;
  return <WallCanvas fullFrame={frame} assets={assets} />;
};

export const WallOfFearFull: React.FC = () => {
  const frame = useCurrentFrame();
  const assets = useWallAssets();
  if (!assets) return null;
  return <WallCanvas fullFrame={frame} assets={assets} />;
};
