# Character Design, Anatomy, Rigging & 30 FPS Acting Bible (KurzChar v6.3 + Rick-v2)

Reference manual for `templates/lib/kurzRickRig.ts`, `rickAuthenticRig.ts`, `rickActingEngine.ts`, `rickCrowdEngine.ts`, and `reusableSideCast.ts`.

---

## 1. Prism-Toon KurzChar v6.3 Anatomy Rules

Every character renders in `600×1000` design space (grounded soles at `y = 975`), stamped with a smooth 12-angle `#211522` plum outer silhouette (`stampPlumSilhouette()`), and rendered onto a 3D PBR-lit card (`createLit3DCardMat()` + `receiveShadow = true`).

### Mandatory Anatomy Fixes (Never Regress!)
1. **Sculpted Human Boots Hide Trouser Ends:**
   - Terminate trouser shafts deep inside the boot upper (`pullUp = Math.max(legW1 * 0.66, (shoeH + 6) * 0.88)`).
   - Draw the boot upper + dark flat rubber sole strip AFTER the leg shaft so round leg ends NEVER poke beneath flat soles.
2. **Universal Anti-Inward-Elbow Law:**
   - `OUTWARD_GESTURES` includes `relaxed`, `hips`, `folded`, `clasp_belly`, `clutch_chest`, `grip_wheel`, `cane_plant`, `prop_chest`.
   - For any same-side arm gesture (`side * (hand[0] - sh[0]) >= -10`), NEVER pick an elbow candidate that bends inward across the ribcage (`side * (elbow[0] - sh[0]) < -5`) when the alternate IK candidate stays cleanly outward.
   - `cane_plant` uses `{ dx: 42, dy: 108 }` so the elbow curves smoothly outward beside the hip while holding the gold-hook cane.
3. **Human Pendulum Walking Arms (`mode: "walk" | "sprint" | "sneak"`):**
   - Full natural hanging arm length (`dy = 146` walk / `124` sprint) swinging opposite the legs.
   - Near arm draws IN FRONT of torso (`inFront = !isFar`), far arm swings cleanly behind; elbow ALWAYS bends rearward (opposite `travelDir`).
4. **Open-Collar Outfits:**
   - Skip the circular front neck-collar lip on `lab_coat`, `suit_tie`, `vest_chain`, `bomber_shearling`, and `apron` so no floating collar bar cuts across neck/scarf/V-necks.
5. **Back-View Hair & Continuity (`view: "back_3q"` & `mode: "climb_back"`):**
   - Fill the upper 82% of the rear cranium cleanly with hair + cel shadow (leaving subtle nape above collar).
   - NEVER draw a straight-on centered face over a backpack (prevents "owl-neck 180° twist").

---

## 2. Rock-Climbing Rigs & 3D Depth Blending (`climb_side` & `climb_back`)

### `mode: "climb_side"` (3/4 Cliff-Hugging Profile)
- **Arm Kinematics (Zero Throat-Crossing Bar):**
  - Far arm (`isFar === true`, behind torso) reaches HIGH & FORWARD (`dx: 74..96`, `dy: -52..-148`) gripping the upper ledge.
  - Near arm (`isFar === false`, in front) sweeps cleanly between LOW RIB PULL (`dy: +72`) and FORWARD-UP REACH (`dy: -62`) with gravity-dropped elbow — never horizontal across the throat!
  - On `climbSlip > 0.15`, far hand stretches straight UP gripping for dear life while near hand flings DOWN & BACK into open canyon air and boots kick/dangle freely.
- **3D Side-Profile Explorer Backpack:** Automatically renders behind the climber's back (`-cliffDir`) with top flap, brass buckle, coiled hemp rope, and white chalk pouch — providing front-to-back silhouette depth and 100% continuity with `climb_back`.

### `mode: "climb_back"` (Pure Back-View Climbing)
- Both arms tuck behind torso reaching UP & OUT into rock holds; full explorer backpack + coiled rope + chalk bag draw over back; full back-of-head hair crown (`climbLook: "up_wall"`).

### Giving 2D Characters Genuine 3D Depth on Cliffs & Walls
1. **Directional Sky-vs-Cliff Rim Lighting (`opts.rimLightDir: -1 | 1`):**
   - Clipped strictly to character pixels via `source-atop` inside `drawKurzRick()`.
   - Adds warm alpine sunlit highlight along the open-sky edge and cool slate ambient occlusion shadow along the cliff-hugging side.
2. **Live 30 FPS Pose-Matched Vertical Cliff Shadow (`pose.wallShadow` on `LiveRickActorV2`):**
   - Uses the actor's exact live animated `CanvasTexture` (`this.tex`) tinted deep `#141d2e` (`opacity: 0.48–0.54`) projected onto the sunlit cliff surface directly behind their hands, backpack, and boots:
     ```ts
     wallShadow: {
       dx: 0.78, dy: -0.16, dz: -0.14,
       rotY: -Math.PI / 2 + 0.12,
       opacity: 0.54, scaleX: 1.06, scaleY: 1.02,
     }
     ```
3. **3D Card Lighting (`RICK_CARD_LIGHT_UNIFORMS`):**
   - Tune `uGolden` (`0.18..0.92`) and `uOvercast` (`0.0..0.45`) per zone, plus `depthDim` (`0.88..0.98`) so characters match environmental luminance instead of glowing like neon stickers.

---

## 3. Rick-v2 30 FPS Acting & Expression Grammar

- **20 Expressions (`RickExprV2`):** `neutral`, `smug`, `deadpan`, `skeptical`, `stern`, `glare_calc`, `unimpressed`, `grin`, `blissful`, `laugh`, `shock`, `panic`, `manic_glee`, `nervous`, `pleading`, `agony_cry`, `sneaky_peek`, `scheme`, `rage`, `relief`.
- **Eye Saccades & Auto-Gaze:** Register targets in `RickCastRegistry` (`registry.register("grandfather", x, y, z, 1.5)`) and pass `lookTarget` + `autoFace: true` so eyes track speakers, landmarks, and the camera in true 3D space.
- **Direct Quotes Only:** Drive `quoteOpen > 0` strictly during literal spoken character quotes (`"New me."`, `"Keep going."`) — keep mouths expressive-but-closed during 3rd-person narrator VO.
- **Stride Locking:** Always lock walk cycle phase to world travel distance (`displacementPhase(distTraveled, strideLen)`) -> zero foot sliding!
- **Age Variants for Flashbacks:** When narrating an elder's youth, define a matched young variant (e.g., `WALL_CAST.young_grandfather` sharing the iconic vest color & buckle with rich brown hair, zero glasses, zero cane) for instant audience recognition.
- **Reusable Side Cast (`reusableSideCast.ts`):** 16 everyday roles (`bakery_vendor`, `street_sweeper`, `postman`, `blacksmith`, `nurse`, `shopkeeper`, etc.) via `getThemedCrowdVariants()` for instant GPU-instanced 2-draw-call crowds (`RickCrowdLayer`). Always build bespoke characters when a role has story focus.
