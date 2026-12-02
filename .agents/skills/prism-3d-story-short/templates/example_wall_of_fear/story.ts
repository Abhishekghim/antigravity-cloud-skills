// "THE WALL CALLED FEAR" — 24-Shot Multi-World Cinematic Storyboard (66.50s = 1995 frames @ 30 FPS)
// Exact audio duration: 66.116s + 0.38s graceful ending hold = 66.50s (1995 frames).
// Act I Preview: 17.87s (536 frames) finishing cleanly on "Almost nobody tries." across 4 DISTINCT 3D WORLDS:
//   Zone "aerial" (x=-80):  3D Aerial Flyover of Circular Ring-Walled Storybook Town (ZERO spoiler!)
//   Zone "town"   (x=0):    Quiet Everyday Street -> 28m Rocket Vertical Crane up Wall into Clouds + Elevated Balcony + Empty Base
//   Zone "cafe"   (x=-140): Cozy Sunlit Town Cafe Interior (wooden table, steaming coffee, arched wall window, Window-Bar Gobo)
//   Zone "dream"  (x=-210..-270): 3-Stage Golden Cloud Dreamscape ("Your dreams" / "your confidence" / "the best version of you")
//   Zone "cliff"  (x=60):   Sheer 3/4 Vertical Stone Cliff Corner over Dizzying Cloud-Sea Abyss
//   Zone "summit" (x=120):  Golden Sunset Summit Parapet + 1,600 Wind-Swaying Grass + Unclipped "F E A R" Reveal!
import { V3, applyCameraKick, clamp01, glide, kickAt, lerp } from "../../lib/rick2026Kit";
import { springStep } from "../../lib/rickActingEngine";

export const FPS = 30;
export const TOTAL_FRAMES = 1995;     // 66.50s full short
export const PREVIEW_FRAMES = 536;    // 17.87s Act I preview (ends cleanly after "Almost nobody tries.")

/** Shared deterministic Leo height on the Act III sheer rocky cliff (`f=1052..1483`) so camera & actor NEVER drift apart! */
export function cliffLeoY(frame: number): number {
  const s = shotAt(frame);
  const climbProg = clamp01((frame - 1052) / (1483 - 1052));
  // Smooth climb -> sharp -0.85m slip drop at f=1148 (holds during S13/S14 hang, recovers on S15/S16 surge!)
  const slipIn = springStep(frame, 1148, { omega: 24, zeta: 0.45 });
  const slipRecover = clamp01((frame - 1345) / 45);
  const slipDrop = s.id >= 15 && s.id <= 18 ? -0.85 * slipIn * (1 - slipRecover) : 0;
  return 6.2 + climbProg * 13.5 + slipDrop;
}

export type WallZoneId = "aerial" | "town" | "cafe" | "dream" | "cliff" | "summit";

export interface WallShotSpec {
  id: number;
  start: number;
  end: number;
  zone: WallZoneId;
  fov: number;
  cInf: number;
  label: string;
}

export const SHOTS: WallShotSpec[] = [
  // =========================================================================
  // ACT I — 4 DISTINCT WORLDS, WILD RICK CAMERAS, 100% NARRATION-LOCKED (0.00s–17.87s)
  // =========================================================================
  { id: 1, start: 0, end: 75, zone: "aerial", fov: 48, cInf: 10, label: "S01 Aerial Drone Dive over Ring-Walled Town" },
  { id: 2, start: 75, end: 162, zone: "town", fov: 46, cInf: 11, label: "S02 Quiet Street Kid Points Up -> 24m Rocket Crane into Clouds" },
  { id: 3, start: 162, end: 231, zone: "cafe", fov: 44, cInf: 12, label: "S03 Cozy Town Cafe 105° Orbit — Everyday Legend Talk" },
  { id: 4, start: 231, end: 342, zone: "town", fov: 45, cInf: 11, label: "S04 Rooftop Balcony Soar Over Wall Edge Into Sunbeams" },
  { id: 5, start: 342, end: 384, zone: "dream", fov: 44, cInf: 12, label: "S05A Dream Beat 1: 'Your Dreams' — Crash-Zoom Golden Trophy" },
  { id: 6, start: 384, end: 420, zone: "dream", fov: 42, cInf: 12, label: "S05B Dream Beat 2: 'Your Confidence' — Superhero Low-Orbit Leo" },
  { id: 7, start: 420, end: 474, zone: "dream", fov: 46, cInf: 11, label: "S05C Dream Beat 3: 'Best Version of You' — Golden Crest Reveal" },
  { id: 8, start: 474, end: 536, zone: "town", fov: 46, cInf: 11, label: "S06 Cold Reality Empty Wall Base — 'Almost Nobody Tries'" },

  // =========================================================================
  // ACT II — GRANDFATHER'S LEGEND & LEO'S FALL (17.87s–35.07s)
  // =========================================================================
  { id: 9, start: 536, end: 660, zone: "town", fov: 43, cInf: 12, label: "S07 Grandfather Arthur Stride-Locked Return ('My Grandfather')" },
  { id: 10, start: 660, end: 762, zone: "town", fov: 44, cInf: 12, label: "S08 Town Finally Gathers Begging to Know What He Saw" },
  { id: 11, start: 762, end: 897, zone: "town", fov: 38, cInf: 14, label: "S09 Grandfather Intimate Golden Close-Up: 'New Me.'" },
  { id: 12, start: 897, end: 978, zone: "town", fov: 45, cInf: 11, label: "S10 Flashback Hard Fall Slam & Dust Burst" },
  { id: 13, start: 978, end: 1052, zone: "town", fov: 42, cInf: 12, label: "S11 Leo Rises Resolved & Marches Toward the Wall" },

  // =========================================================================
  // ACT III — WIDE SUNLIT TERRACED GRANITE CLIFF + GROUNDED MEMORY FLASHBACK (35.07s–49.43s)
  // =========================================================================
  { id: 14, start: 1052, end: 1134, zone: "cliff", fov: 50, cInf: 10, label: "S12 Wide Oblique High-Angle Sunlit Granite Cliff Ascent" },
  { id: 15, start: 1134, end: 1203, zone: "cliff", fov: 48, cInf: 11, label: "S13 Mid-Wide Oblique Breaking Angular Ledge & Panic Slip!" },
  { id: 16, start: 1203, end: 1284, zone: "cliff", fov: 54, cInf: 9, label: "S14 Wide Top-Down Vertigo Past Leo to Sprawling Town Far Below" },
  { id: 17, start: 1284, end: 1365, zone: "town", fov: 44, cInf: 12, label: "S15 Grounded Golden Memory Flashback: Grandfather 'Keep Going.'" },
  { id: 18, start: 1365, end: 1483, zone: "cliff", fov: 52, cInf: 10, label: "S16 Soaring Wide Low-Angle Bottom-Up Ascent to Sunlit Crest" },

  // =========================================================================
  // ACT IV — THE GOLDEN SUMMIT & CARVED 'F E A R' REVEAL (49.43s–66.50s)
  // =========================================================================
  { id: 19, start: 1483, end: 1584, zone: "summit", fov: 44, cInf: 12, label: "S17 Golden Summit Crest Arrival" },
  { id: 20, start: 1584, end: 1668, zone: "summit", fov: 42, cInf: 12, label: "S18 No Trophy, No Shortcut — Searching Empty Ledge" },
  { id: 21, start: 1668, end: 1755, zone: "summit", fov: 46, cInf: 11, label: "S19 Sweeping Aerial Crane Over Wind-Swaying Golden Valley" },
  { id: 22, start: 1755, end: 1830, zone: "summit", fov: 38, cInf: 14, label: "S20 Intimate Sunset Close-Up Relief Exhale" },
  { id: 23, start: 1830, end: 1902, zone: "summit", fov: 42, cInf: 12, label: "S21 Parallel Smile Beside Grandfather Memory" },
  { id: 24, start: 1902, end: 1995, zone: "summit", fov: 46, cInf: 11, label: "S22 Climactic Pull-Back Reveal: Carved Stone 'F E A R'" },
];

// 8-frame Act I Multi-World Visual Audit covering ALL 4 new Act I sets & every key beat!
export const ENV_AUDIT_FRAMES = [28, 90, 145, 196, 265, 362, 404, 514];

// 16-frame Full Multi-Act Audit covering ALL 5 user fixes + every world & climax!
export const FULL_AUDIT_FRAMES = [
  18, 52, 95, 196,      // Grand Town v2 high & mid aerial, Rocky Street Wall S02, Cafe S03
  362, 580, 710, 845,   // Dream S05A, Young Grandfather Flashback S07/S08/S09!
  1090, 1158, 1240, 1320, // Act III Top-Down Climb S12, Breaking Rock Slip S13, Vertigo Look-Down to Town S14, Sunbeam S15!
  1420, 1710, 1865, 1965, // Bottom-Up Heroic Climb S16, Golden Valley S19, Fixed Old Grandfather Cane S21, Carved FEAR S22!
];

const KICKS: ReadonlyArray<readonly [number, number]> = [
  [344, 0.95],  // S05A Dream Trophy whip-in punch!
  [386, 0.90],  // S05B Confidence superhero pop!
  [476, 1.05],  // S06 Cold reality snap back to wall base!
  [908, 1.95],  // S10 Leo hard fall slam onto cobblestones!
  [1148, 1.80], // S13 Cliff grip slip & falling rock crack!
  [1370, 1.15], // S16 Determined upward grab surge!
];

export function shotAt(frame: number): WallShotSpec {
  for (const s of SHOTS) {
    if (frame >= s.start && frame < s.end) return s;
  }
  return SHOTS[SHOTS.length - 1];
}

export interface WallCamState {
  pos: V3;
  look: V3;
  fov: number;
  roll: number;
  focusDist: number;
  cInf: number;
  zone: WallZoneId;
}

export function cameraAt(frame: number): WallCamState {
  const s = shotAt(frame);
  const rawU = clamp01((frame - s.start) / Math.max(1, s.end - s.start));
  // Energetic Rick cut-on-motion curve -> lively continuous 3D camera velocity!
  const u = lerp(rawU, glide(rawU), 0.58);

  let pos: V3 = [0, 1.5, 6.0];
  let look: V3 = [0, 1.4, 0];
  const fov = s.fov;
  let roll = 0;
  let focusDist = 5.5;

  switch (s.id) {
    // ---- S01: HIGH AERIAL DRONE SWOOP-DIVE OVER GRAND 165-BUILDING NON-MINECRAFT RING-WALLED TOWN (x = -360) ----
    case 1: {
      // Sweeping cinematic helicopter dive INSIDE the 62.5m sculpted rocky cliff ring-wall (ZERO rim clipping!)
      const ang = lerp(-0.58, 0.34, u);
      const rad = lerp(50.5, 22.0, u);
      pos = [-360 + Math.sin(ang) * rad, lerp(42.0, 14.5, u), Math.cos(ang) * rad];
      look = [-360 + lerp(2.0, -2.0, u), lerp(2.5, 5.2, u), lerp(-2.0, -8.8, u)];
      roll = lerp(0.056, -0.040, u);
      focusDist = Math.hypot(pos[0] + 360, pos[1] - 3.5, pos[2] + 5.0);
      break;
    }

    // ---- S02: QUIET STREET KID POINTS UP -> CRAZY 24m ROCKET VERTICAL CRANE UP WALL INTO CLOUDS! ----
    case 2: {
      // Phase 1 (0..0.32): Sweeping low street establishing shot showing tiny curious Leo pointing UP on quiet street!
      // Phase 2 (0.32..1.0): CRAZY ROCKET VERTICAL CRANE straight up the 32m sheer stone face until top vanishes in mist!
      if (rawU < 0.30) {
        const p = rawU / 0.30;
        pos = [lerp(-3.4, 1.2, p), lerp(1.25, 1.85, p), lerp(7.8, 5.8, p)];
        look = [lerp(-0.2, 0.0, p), lerp(1.55, 3.6, p), lerp(-1.2, -7.8, p)];
        roll = lerp(-0.028, 0.022, p);
        focusDist = 6.8;
      } else {
        const p = (rawU - 0.30) / 0.70;
        const accel = p * p * (2.4 - 1.4 * p); // dramatic rocket upward rush!
        pos = [lerp(1.2, -1.8, p), lerp(1.85, 23.8, accel), lerp(5.8, 1.6, p)];
        look = [lerp(0.0, 0.4, p), lerp(3.6, 29.5, accel), -9.5];
        roll = lerp(0.022, -0.036, p);
        focusDist = 11.5;
      }
      break;
    }

    // ---- S03: COZY SUNLIT TOWN CAFE — ENERGETIC 78° FRONT-SIDE ORBIT & PUSH-IN ACROSS OAK TABLE (x = -140) ----
    case 3: {
      const ang = lerp(0.68, -0.66, u);
      const rad = lerp(6.10, 3.65, u);
      pos = [-140 + Math.sin(ang) * rad, lerp(2.45, 1.25, u), Math.cos(ang) * rad + 0.35];
      look = [-140 + lerp(0.18, -0.14, u), lerp(1.26, 1.46, u), lerp(-0.45, -1.05, u)];
      roll = lerp(0.055, -0.050, u);
      focusDist = Math.hypot(pos[0] + 140, pos[1] - 1.38, pos[2] + 0.80);
      break;
    }

    // ---- S04: ELEVATED ROOFTOP BALCONY -> 16m HEROIC CRANE SOAR PAST LEO OVER WALL INTO SUNBEAMS! ----
    case 4: {
      // Starts razor-sharp 3/4 beside thoughtful Leo on sunlit stone balcony (y=4.2), then arcs UP & FORWARD into blazing sky rays!
      if (rawU < 0.56) {
        const p = rawU / 0.56;
        pos = [lerp(-2.75, 2.05, p), lerp(5.45, 6.25, p), lerp(5.35, 4.05, p)];
        look = [lerp(-0.42, 0.05, p), lerp(5.52, 6.65, p), lerp(1.25, -4.5, p)];
        roll = lerp(-0.024, 0.022, p);
        focusDist = Math.hypot(pos[0] + 0.45, pos[1] - 5.55, pos[2] - 1.45);
      } else {
        const p = (rawU - 0.56) / 0.44;
        const fly = p * p * (2.2 - 1.2 * p);
        pos = [lerp(2.05, -0.8, p), lerp(6.25, 17.5, fly), lerp(4.05, -4.5, fly)];
        look = [0.0, lerp(6.65, 20.5, fly), lerp(-4.5, -18.0, fly)];
        roll = lerp(0.022, -0.032, p);
        focusDist = 9.5;
      }
      break;
    }

    // ---- S05A: DREAM BEAT 1 ("Your dreams") — EXPLOSIVE CRASH-ZOOM & 85° ORBIT ON GOLDEN TROPHY (x = -210) ----
    case 5: {
      const ang = lerp(-0.78, 0.62, u);
      const rad = lerp(8.4, 4.1, u);
      pos = [-210 + Math.sin(ang) * rad, lerp(3.8, 1.9, u), Math.cos(ang) * rad];
      look = [-210, lerp(1.9, 2.25, u), 0.0];
      roll = lerp(-0.055, 0.042, u);
      focusDist = rad;
      break;
    }

    // ---- S05B: DREAM BEAT 2 ("your confidence") — SUPERHERO LOW-ANGLE WHIP-ORBIT UP AT RADIANT LEO (x = -240) ----
    case 6: {
      const ang = lerp(0.75, -0.68, u);
      const rad = lerp(5.6, 3.25, u);
      pos = [-240 + Math.sin(ang) * rad, lerp(0.55, 1.95, u), Math.cos(ang) * rad];
      look = [-240, lerp(1.45, 1.62, u), 0.0];
      roll = lerp(0.048, -0.036, u);
      focusDist = rad;
      break;
    }

    // ---- S05C: DREAM BEAT 3 ("the best version of you") — EPIC RISING PULL-OUT CRANE OVER GOLDEN CREST (x = -270) ----
    case 7: {
      const ang = lerp(-0.48, 0.54, u);
      const rad = lerp(2.85, 7.6, u);
      pos = [-270 + Math.sin(ang) * rad, lerp(1.42, 4.45, u), Math.cos(ang) * rad];
      look = [-270, lerp(1.62, 2.05, u), lerp(0.0, -1.5, u)];
      roll = lerp(-0.032, 0.028, u);
      focusDist = rad;
      break;
    }

    // ---- S06: COLD REALITY SNAP — EMPTY SHADOWED WALL BASE AS SOLITARY VILLAGER WALKS AWAY ("Almost nobody tries.") ----
    case 8: {
      pos = [lerp(4.4, -2.8, u), lerp(4.5, 1.28, u), lerp(8.2, 4.1, u)];
      look = [lerp(0.3, -0.7, u), lerp(2.6, 1.32, u), lerp(-3.6, -0.8, u)];
      roll = lerp(0.036, -0.022, u);
      focusDist = Math.hypot(pos[0] + 0.5, pos[1] - 1.3, pos[2] + 1.0);
      break;
    }

    // ---- ACT II: GRANDFATHER'S LEGEND & LEO'S FALL (x = 0) ----
    case 9: { // S07 Heroic sweeping 100° crane orbit & push-in welcoming Young Grandfather Arthur back!
      const ang = lerp(-0.88, 0.84, u);
      const rad = lerp(8.2, 3.35, u);
      pos = [Math.sin(ang) * rad, lerp(0.80, 2.85, u), Math.cos(ang) * rad - 0.35];
      look = [lerp(-1.4, 0.25, u), 1.35, -0.35];
      roll = lerp(-0.064, 0.058, u);
      focusDist = Math.hypot(pos[0], pos[1] - 1.35, pos[2] + 0.35);
      break;
    }
    case 10: // S08 Dynamic 110° orbit around Grandfather as the WHOLE TOWN finally gathers begging!
      pos = [lerp(4.2, -4.0, u), lerp(1.55, 2.75, u), lerp(6.8, 4.6, u)];
      look = [0.0, 1.38, -0.45];
      roll = lerp(0.030, -0.026, u);
      focusDist = 5.8;
      break;
    case 11: // S09 Dramatic golden 95° close-up arc & push-in on Grandfather's serene smile: "New me."
      pos = [lerp(-3.1, 2.8, u), lerp(1.25, 1.85, u), lerp(5.4, 2.75, u)];
      look = [0.0, 1.48, -0.35];
      roll = lerp(-0.024, 0.022, u);
      focusDist = Math.hypot(pos[0], pos[1] - 1.50, pos[2] + 0.35);
      break;
    case 12: // S10 Dynamic whip-drop & sweep on Leo's hard fall slam onto empty base cobblestones!
      pos = [lerp(-3.8, 3.4, u), lerp(2.55, 0.85, u), lerp(6.4, 3.6, u)];
      look = [0.0, lerp(1.95, 0.68, u), -2.4];
      roll = lerp(-0.044, 0.032, u);
      focusDist = 4.6;
      break;
    case 13: // S11 Low-angle rising whip-arc as Leo stands resolved & marches toward the wall!
      pos = [lerp(3.2, -2.8, u), lerp(0.70, 1.95, u), lerp(5.4, 3.3, u)];
      look = [0.0, lerp(1.28, 3.10, u), -2.8];
      roll = lerp(0.026, -0.024, u);
      focusDist = 4.5;
      break;

    // ---- ACT III: WIDE ZOOMED-OUT 9:16 OBLIQUE SUNLIT GRANITE CANYON CLIFF (x = 60, LOCKED TO cliffLeoY!) ----
    case 14: { // S12 WIDE OBLIQUE HIGH-ANGLE ALONG TOWERING SUNLIT GRANITE CLIFF + VAST CANYON SKY & TOWN BELOW!
      const ly = cliffLeoY(frame);
      pos = [60 + lerp(-6.6, -3.5, u), ly + lerp(4.4, 2.0, u), lerp(5.8, 3.8, u)];
      look = [60 + lerp(-0.9, 0.25, u), ly + lerp(0.95, 1.15, u), lerp(-1.2, -0.35, u)];
      roll = lerp(-0.055, 0.048, u);
      focusDist = Math.hypot(pos[0] - 60.4, pos[1] - (ly + 1.1), pos[2]);
      break;
    }
    case 15: { // S13 DRAMATIC MID-WIDE OBLIQUE SIDE SHOT — ANGULAR GRANITE LEDGE CRACKS OFF & LEO HANGS OVER CHASM!
      const ly = cliffLeoY(frame);
      pos = [60 + lerp(-4.4, -6.4, u), ly + lerp(2.2, 0.5, u), lerp(3.9, 5.4, u)];
      look = [60 + lerp(-0.15, -0.65, u), ly + lerp(1.30, 0.85, u), -0.15];
      roll = lerp(0.048, -0.078, u);
      focusDist = Math.hypot(pos[0] - 60.4, pos[1] - (ly + 1.1), pos[2]);
      break;
    }
    case 16: { // S14 BREATHTAKING WIDE TOP-DOWN VERTIGO — LEO CLINGING UPPER-RIGHT ABOVE SPRAWLING MINIATURE TOWN FAR BELOW!
      const ly = cliffLeoY(frame);
      pos = [60 + lerp(-2.2, -5.2, u), ly + lerp(5.4, 6.8, u), lerp(2.4, 4.2, u)];
      look = [60 + lerp(-1.4, -3.0, u), ly - lerp(0.95, 2.05, u), lerp(-0.8, -1.8, u)];
      roll = lerp(-0.068, 0.068, u);
      focusDist = Math.hypot(pos[0] - 60.4, pos[1] - (ly + 0.9), pos[2]);
      break;
    }
    case 17: { // S15 GROUNDED GOLDEN-HOUR MEMORY FLASHBACK CUT (`zone: "town"`) — GRANDFATHER ON SOLID COBBLESTONES: "Keep going."!
      pos = [lerp(-3.2, 3.0, u), lerp(1.22, 1.72, u), lerp(5.6, 3.7, u)];
      look = [0.0, 1.42, -0.35];
      roll = lerp(-0.036, 0.032, u);
      focusDist = Math.hypot(pos[0], pos[1] - 1.42, pos[2] + 0.35);
      break;
    }
    case 18: { // S16 SOARING WIDE LOW-ANGLE BOTTOM-UP CRANE FLIGHT ALONG SUNLIT TERRACED GRANITE CLIFF INTO GOLDEN SKY CREST!
      const ly = cliffLeoY(frame);
      pos = [60 + lerp(-6.2, -2.8, u), ly + lerp(-2.8, 0.4, u), lerp(5.8, 4.2, u)];
      look = [60 + lerp(-0.4, 0.45, u), ly + lerp(2.2, 3.4, u), lerp(-0.6, -0.2, u)];
      roll = lerp(-0.056, 0.052, u);
      focusDist = Math.hypot(pos[0] - 60.4, pos[1] - (ly + 1.15), pos[2]);
      break;
    }

    // ---- ACT IV: GOLDEN SUMMIT & ENDLESS VALLEY ('F E A R' REVEAL!) (x = 120) ----
    case 19: { // S17 Sweeping 100° golden crest arrival orbit!
      const ang = lerp(-0.78, 0.72, u);
      const rad = lerp(6.6, 3.9, u);
      pos = [120 + Math.sin(ang) * rad, lerp(0.95, 2.25, u), Math.cos(ang) * rad - 0.35];
      look = [120.0, lerp(1.32, 1.58, u), -0.45];
      roll = lerp(-0.032, 0.028, u);
      focusDist = rad;
      break;
    }
    case 20: { // S18 Wide searching 105° reverse whip-orbit past empty sunlit ledge!
      const ang = lerp(0.82, -0.76, u);
      const rad = lerp(4.1, 6.4, u);
      pos = [120 + Math.sin(ang) * rad, lerp(2.05, 1.10, u), Math.cos(ang) * rad - 0.35];
      look = [lerp(120.6, 119.3, u), 1.38, -1.2];
      roll = lerp(0.028, -0.026, u);
      focusDist = rad;
      break;
    }
    case 21: { // S19 Sweeping soaring aerial crane flight over 1,600 wind-swaying grass blades & endless valley!
      const ang = lerp(-0.82, 0.80, u);
      const rad = lerp(7.4, 3.7, u);
      pos = [120 + Math.sin(ang) * rad, lerp(1.15, 4.15, u), Math.cos(ang) * rad - 0.6];
      look = [120.0, lerp(1.25, 2.45, u), -8.5];
      roll = lerp(-0.032, 0.030, u);
      focusDist = Math.hypot(pos[0] - 120, pos[1] - 1.35, pos[2] + 1.15);
      break;
    }
    case 22: { // S20 Intimate dynamic golden 90° orbit & close-up push-in on Leo's relief exhale!
      const ang = lerp(0.70, -0.68, u);
      const rad = lerp(4.8, 2.75, u);
      pos = [120 + Math.sin(ang) * rad, lerp(1.25, 1.72, u), Math.cos(ang) * rad - 0.35];
      look = [120.0, 1.50, -0.35];
      roll = lerp(0.024, -0.022, u);
      focusDist = rad;
      break;
    }
    case 23: { // S21 Warm sunlit two-shot 90° orbit: Leo & Grandfather 100% unclipped side-by-side!
      const ang = lerp(-0.68, 0.66, u);
      const rad = lerp(6.2, 4.45, u);
      pos = [120 + Math.sin(ang) * rad, lerp(1.20, 1.95, u), Math.cos(ang) * rad - 0.45];
      look = [120.0, 1.44, -0.45];
      roll = lerp(-0.026, 0.024, u);
      focusDist = rad;
      break;
    }
    default: { // S22 Climactic Mic-Drop Sweeping Pull-Back Reveal — 100% UNCLIPPED carved stone "F E A R"!
      pos = [lerp(117.2, 121.2, u), lerp(1.85, -0.05, u), lerp(3.4, 12.6, u)];
      look = [120.0, lerp(1.42, -0.72, u), -0.2];
      roll = lerp(-0.028, 0.022, u);
      focusDist = Math.hypot(pos[0] - 120, pos[1] + 0.4, pos[2] - 1.32);
      break;
    }
  }

  const k = kickAt(frame, KICKS);
  if (k !== 0) {
    const kicked = applyCameraKick(pos, look, fov, roll, k);
    look = kicked.look;
    roll = kicked.roll;
  }
  return { pos, look, fov, roll, focusDist, cInf: s.cInf, zone: s.zone };
}
