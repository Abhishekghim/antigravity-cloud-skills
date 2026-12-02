// Gate 1 Studio Cast Design & Acting Sheet for "THE WALL CALLED FEAR"
// Renders all bespoke Prism-Toon KurzChar v6.3 leads (Front, 3/4 Walk, Climb, Slip/Shock, Relief, Grandfather, Hector, Clara)
// with fixed human boots, gravity-natural elbows, open collars, and full Rick-v2 acting expressions!
import React, { useEffect, useRef } from "react";
import { AbsoluteFill } from "remotion";
import { drawKurzRick, stampPlumSilhouette } from "../../lib/kurzRickRig";
import { RickCharSpec, RickDrawOpts } from "../../lib/rickAuthenticRig";
import { WALL_CAST } from "./cast";

export const WALL_CAST_SHEET_FRAMES = 1;

export const WallOfFearCastSheet: React.FC = () => {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const g = cv.getContext("2d")!;
    g.fillStyle = "#141924";
    g.fillRect(0, 0, 1920, 1080);

    g.fillStyle = "#f8fafc";
    g.font = "900 36px 'Segoe UI', Arial, sans-serif";
    g.fillText('GATE 1 CAST SHEET — "THE WALL CALLED FEAR" (PRISM-TOON KURZCHAR v6.3)', 48, 56);
    g.fillStyle = "#94a3b8";
    g.font = "600 20px 'Segoe UI', Arial, sans-serif";
    g.fillText("Sculpted human boots hiding leg ends • Gravity-natural elbows • New hand-over-hand Climb mode • 3D-lit cards ready", 48, 86);

    const panels: Array<{ title: string; spec: RickCharSpec; opts: RickDrawOpts }> = [
      { title: "1. FIXED Cane Elbow — Old Grandfather (Outward!)", spec: WALL_CAST.grandfather, opts: { expr: "blissful", turn: 0.20, armL: "hips", armR: "cane_plant", propR: "cane" } },
      { title: "2. NEW Young Grandfather (Past Flashback Legend)", spec: WALL_CAST.young_grandfather, opts: { expr: "grin", turn: 0.20, armL: "hips", armR: "shrug_open" } },
      { title: "3. NEW Leo climb_back (Into Cliff + Backpack!)", spec: WALL_CAST.leo, opts: { mode: "climb_back", climbLook: "up_wall", phase: 0.25 } },
      { title: "4. NEW Leo climb_back (Looking UP to Top Cam!)", spec: WALL_CAST.leo, opts: { mode: "climb_back", climbLook: "look_up_cam", phase: 0.72, expr: "stern", lookY: -0.9 } },
      { title: "5. NEW Leo climb_back (Slip + Glance Down Panic!)", spec: WALL_CAST.leo, opts: { mode: "climb_back", climbLook: "glance_down", climbSlip: 1.0, expr: "panic", lookY: 0.9, sweatDrop: true } },
      { title: "6. NEW Leo climb_side (3/4 Profile Into Cliff)", spec: WALL_CAST.leo, opts: { mode: "climb_side", phase: 0.28, turn: 0.78, expr: "stern", lookX: 0.7, lookY: -0.65, leanDeg: 14 } },
      { title: "7. NEW Leo climb_side (Slip Hanging by 1 Hand!)", spec: WALL_CAST.leo, opts: { mode: "climb_side", climbSlip: 1.0, turn: 0.72, expr: "panic", lookX: 0.2, lookY: 0.95, sweatDrop: true, leanDeg: -10 } },
      { title: "8. Leo — 3/4 Walk Stride (Natural Pendulum Arms)", spec: WALL_CAST.leo, opts: { mode: "walk", phase: 0.24, turn: 0.62, expr: "neutral", armL: "relaxed", armR: "relaxed" } },
    ];

    const raw = document.createElement("canvas");
    raw.width = 480; raw.height = 800;
    const rg = raw.getContext("2d")!;
    const out = document.createElement("canvas");
    out.width = 480; out.height = 800;
    const og = out.getContext("2d")!;

    const cols = 4;
    const cw = 444;
    const ch = 460;
    panels.forEach((item, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const x0 = 36 + col * (cw + 24);
      const y0 = 112 + row * (ch + 24);

      g.fillStyle = "#e8edf4";
      g.beginPath();
      g.roundRect(x0, y0, cw, ch, 16);
      g.fill();
      g.strokeStyle = "#334155";
      g.lineWidth = 2;
      g.stroke();

      g.strokeStyle = "#94a3b8";
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(x0 + 40, y0 + ch - 46);
      g.lineTo(x0 + cw - 40, y0 + ch - 46);
      g.stroke();

      rg.setTransform(1, 0, 0, 1, 0, 0);
      rg.clearRect(0, 0, 480, 800);
      rg.setTransform(0.8, 0, 0, 0.8, 0, 0);
      drawKurzRick(rg, item.spec, item.opts);
      og.setTransform(1, 0, 0, 1, 0, 0);
      stampPlumSilhouette(og, raw, 4.0);

      const drawH = 380;
      const drawW = (480 / 800) * drawH;
      g.drawImage(out, x0 + (cw - drawW) * 0.5, y0 + ch - 46 - drawH * 0.975, drawW, drawH);

      g.fillStyle = "#1e293b";
      g.fillRect(x0, y0, cw, 38);
      g.fillStyle = "#f8fafc";
      g.font = "700 17px 'Segoe UI', Arial, sans-serif";
      g.fillText(item.title, x0 + 14, y0 + 25);
    });
  }, []);

  return (
    <AbsoluteFill style={{ background: "#141924" }}>
      <canvas ref={ref} width={1920} height={1080} style={{ width: 1920, height: 1080 }} />
    </AbsoluteFill>
  );
};
