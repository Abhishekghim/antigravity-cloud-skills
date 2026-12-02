# Three.js Procedural 3D Environment & Prop Modelling Skill (for Gemini Argon)

This reference integrates best practices from open-source GitHub Three.js agent skills (`CloudAI-X/threejs-skills`, `emalorenzo/three-agent-skills`, `EnzeD/r3f-skills`, and `scottstts/Threejs-Awesome-Graphics-Agent-Skills` / `threejs-procedural-architecture`), specifically tailored for **Gemini Argon** building **@RicksClips3000**-style 3D cartoon environments.

---

## 1. Golden Rule: Never Write Raw Vertex Buffers (`Float32BufferAttribute`) for Props or Rooms

Gemini Argon struggles when asked to compute raw 3D triangle vertex coordinates, UV arrays, or manual `Matrix4` compositions from scratch.
**Always use `envkit.ts` (`buildStreetSet`, `buildInteriorSet`, `buildPlazaSet`, `buildShipSet`, `buildLandscapeSet`, `addProp`, `westernBuilding`, and `CompositeBuilder`) instead of raw `BufferGeometry` math.**

---

## 2. Multi-Zone Coordinate Convention (How @RicksClips3000 Videos Switch Locations)

Every @RicksClips3000 short visits **2 to 3 distinct 3D sets** over 40–65 seconds (for example: *Western Town Street → Saloon/Office Interior → Monument Plaza*, or *Pirate Ship Deck → Captain's Cabin → Ocean Storm*).

Instead of hiding/showing meshes or putting sets on top of each other, place each set in its own **Spatial Zone** separated by `200 m` along the X axis:

| Zone Constant | World Origin `[X, Y, Z]` | Typical Set Builder | Camera Z Convention |
| :--- | :--- | :--- | :--- |
| **`ZONE_A`** | `[0, 0, 0]` | `buildStreetSet(R, ZONE_A, ...)` or `buildLandscapeSet(R, ZONE_A, ...)` | Camera at `+Z` (`z = 3..14`) looking toward `-Z` (`z = -4..0`) |
| **`ZONE_B`** | `[200, 0, 0]` | `buildInteriorSet(R, ZONE_B, ...)` (3-wall stage: back wall `-Z`, left `-X`, right `+X`, open `+Z` fourth wall) | Camera MUST stay at `z > 1.8` looking toward `-Z` (`z = -1..0`) so it never clips walls |
| **`ZONE_C`** | `[-200, 0, 0]` | `buildPlazaSet(R, ZONE_C, ...)` or `buildShipSet(R, ZONE_C, ...)` | Camera at `+Z` (`z = 3..12`) looking toward `-Z` (`z = 0`) |

Always use `inZone(ZONE_X, dx, dy, dz)` in `story.ts` and `cast.ts` so every camera position, look target, and character placement is specified in **local set coordinates `[dx, dy, dz]`** relative to the zone's floor (`dy = 0`).

---

## 3. Anthropometric Scale & Proportion Rules (Crucial for Framing)

All 2D bean-head character cards (`BODY` in `cast.ts`) are **2.16 m tall** (`1000` design units × `0.00216 m/unit`), with feet anchored at `y = 0` and eye level at **`y = 1.60 m`**.

When placing props or building custom structures with `CompositeBuilder`, follow this strict scale table so props never look miniature or gigantic next to the 2.16 m characters:

| Element | Standard Height (`Y`) | Width / Depth (`X` / `Z`) | Notes |
| :--- | :--- | :--- | :--- |
| **Standing Character** | `2.16 m` | `1.30 m` card width | Feet at `y = 0`, eyes at **`y = 1.60 m`**, waist at `y = 0.95 m` |
| **Table / Desk / Counter** | `0.82 – 0.96 m` | `1.4 – 3.4 m` wide | Characters standing behind a table have their waist/chest visible above `0.85 m` |
| **Chair / Stool Seat** | `0.48 – 0.55 m` | `0.55 m × 0.55 m` | Chair back top at `1.05 m` |
| **Doorway Opening** | `2.40 – 2.60 m` | `1.30 – 1.50 m` wide | Must clear the `2.16 m` character card + hat |
| **Interior Room Ceiling** | `4.80 – 5.50 m` | `10 – 14 m` wide, `8 – 10 m` deep | High ceilings prevent top-edge wall clipping on medium/wide shots |
| **1-Story Storefront** | `4.50 – 5.50 m` | `6.0 – 8.0 m` wide | False-front parapet adds `+1.8 m` |
| **2-Story Town Building** | `7.50 – 9.50 m` | `6.5 – 9.0 m` wide | Pitched roof adds `+2.4 m` |
| **Pedestal / Podium** | `1.00 – 1.25 m` | `0.90 – 1.10 m` diameter | Button/prop on top sits at chest/hand height (`1.15 – 1.35 m`) |

---

## 4. Using `envkit.ts` Set Generators & Prop Catalog

### 4.1 1-Call Set Generators
In `world.ts`, build complete, richly detailed 3D environments in a single function call:

1. **`buildStreetSet(root, origin, opts)`**:
   - `style`: `"western" | "town"`
   - `length`: street length in metres (default `60`)
   - `roadWidth`: width between boardwalks/sidewalks (default `9`)
   - `signs`: array of custom storefront sign strings (e.g. `["SALOON", "SHERIFF", "BANK", "GENERAL"]`)
   - Automatically populates false-front Western buildings or timber/plaster town houses, boardwalks/sidewalks, barrels, crates, street lamps, telegraph poles, trees, and background hills.

2. **`buildInteriorSet(root, origin, opts)`**:
   - `style`: `"saloon" | "office" | "laboratory" | "kitchen" | "bedroom"`
   - `width` (default `12`), `depth` (default `9`), `height` (default `5.2`)
   - `windowWall`: `"right" | "left" | "back" | "none"`
   - Automatically builds a 3-wall interior stage (open on `+Z` for the camera) with wainscot paneling, ceiling beams, framed window with sky backing, **volumetric window light shaft on `NOINK`**, and style-appropriate furniture (`counter`, `bookshelf`, `table_rect`, `chair`, `cauldron`, `bed`, etc.).

3. **`buildPlazaSet(root, origin, opts)`**:
   - `centerPiece`: `"pedestal_button" | "well" | "cannon" | "trophy" | "anvil" | "none"`
   - `wallBackdrop`: `boolean` (adds a massive fortified wall behind the plaza, as seen in RicksClips3000 Short 02)
   - Automatically builds a circular stone dais, cobblestone plaza, grass surround, benches, street lamps, trees, and bushes.

4. **`buildShipSet(root, origin, opts)`**:
   - `ocean`: `boolean`
   - Builds a wooden ship hull with cambered plank deck, bulwark rails, main mast, yardarm, billowing canvas sail, captain's `helm_wheel`, `cannon`s, `barrel`s, and `crate`s.

5. **`buildLandscapeSet(root, origin, opts)`**:
   - `style`: `"meadow" | "desert"`
   - `path`: `boolean`
   - Builds an outdoor path with fences, trees/rocks, benches, signpost, and rolling background hills.

### 4.2 Ready-Made 3D Prop Catalog (`addProp`)
Place individual 3D props anywhere in a set using `addProp(batch, type, [ox + dx, oy + dy, oz + dz], { yaw, scale, label, root })`:
- **Furniture**: `"table_round"`, `"table_rect"`, `"chair"`, `"stool"`, `"counter"`, `"desk"`, `"bookshelf"`, `"bed"`
- **Containers & Interactive**: `"barrel"`, `"crate"`, `"chest"`, `"cannon"`, `"cauldron"`, `"pedestal_button"` (pass `root: this.root` for the glass dome on `NOINK`), `"telescope"`, `"anvil"`, `"trophy"`
- **Street & Architecture**: `"street_lamp"`, `"telegraph_pole"`, `"fence"`, `"bench"`, `"well"`, `"market_stall"`, `"archway"`, `"signboard"` (pass `label: "TEXT"`), `"helm_wheel"`, `"ladder"`
- **Nature**: `"tree_round"`, `"tree_pine"`, `"tree_tall"`, `"bush"`, `"hedge"`, `"rock"`

---

## 5. Building Custom 3D Models with `CompositeBuilder` (Procedural Architecture Grammar)

When a script calls for a bespoke 3D object not in `addProp` (e.g., a guillotine, a printing press, a giant magnet, a throne, or a time machine), **never write raw triangles**. Use `CompositeBuilder` from `envkit.ts`:

### How `CompositeBuilder` Works
- Every primitive (`box`, `cyl`, `sphere`, `cone`, `torus`, `gableRoof`) uses **bottom-center anchoring (`by` = bottom Y in local space)**:
  - `c.box(mat, lx, by, lz, widthX, heightY, depthZ, uvScale, rx, ry, rz)` places a box whose **bottom sits at `by`** and whose top reaches `by + heightY`.
  - To stack Part B on top of Part A (where Part A starts at `by = 0` with `heightY = 0.8`), simply set Part B's `by = 0.8`! No mental `y + height/2` offset arithmetic is needed.
- Every material from `ENV_MATS` (`woodDark`, `woodMed`, `woodLight`, `stoneLight`, `stoneDark`, `brick`, `plasterWarm`, `iron`, `steel`, `brass`, `gold`, `copper`, `clothRed`, `clothBlue`, `redButton`, `foliageMid`) is already wired into the `twoTone()` cel-shader and `InkPass` world outlines.

### Example: Building a Custom 3D Contraption in 10 Lines
```ts
const b = new Batch();
const M = ENV_MATS;
const c = new CompositeBuilder(b, inZone(ZONE_B, 0, 0, -1.2), 0, 1.0);

// Base platform (bottom at y=0, height=0.25 -> top is at y=0.25)
c.box(M.stoneDark(), 0, 0, 0, 1.8, 0.25, 1.4, 2)
 // Two iron pillars sitting on top of the platform (by=0.25, height=2.2 -> top at y=2.45)
 .cyl(M.iron(), -0.65, 0.25, 0, 0.1, 0.12, 2.2, 12)
 .cyl(M.iron(),  0.65, 0.25, 0, 0.1, 0.12, 2.2, 12)
 // Crossbeam on top of the pillars (by=2.45, height=0.22)
 .box(M.woodDark(), 0, 2.45, 0, 1.6, 0.22, 0.28, 2)
 // Glowing brass core suspended in the middle (by=1.1, radius=0.35)
 .sphere(M.brass(), 0, 1.1, 0, 0.35)
 .torus(M.copper(), 0, 1.45, 0, 0.52, 0.05);

b.build(this.root);
```

---

## 6. Camera & Sight-Line Safety Checklist

1. **Interior Camera Rule**: In `buildInteriorSet`, the room spans `x ∈ [-width/2, +width/2]` and `z ∈ [-depth/2, +depth/2]` with the `+Z` wall open. Always place the camera at `z ∈ [2.2, 5.5]` looking toward `z ∈ [-2.0, -0.4]`, and use `zoom(...)` instead of wide `dolly(...)` moves so the camera never backs through a side wall.
2. **Eye-Level Framing**: For Medium Shots (`MS`) and Close-Ups (`CU`), set `look[1]` to `1.50 – 1.65 m` (character eye level) and camera distance to `2.8 – 4.8 m`.
3. **No Prop Occlusion over Faces**: Keep mid-ground props either behind the characters (`z < charZ - 0.5`), to the side (`|x - charX| > 1.1`), or below waist height (`height < 0.95 m`).
4. **`NOINK` Layer Discipline (Classic 2024 Mode Only):** When using the legacy `InkPass`, any transparent mesh MUST have `mesh.layers.set(NOINK)`.

---

## 7. Rick-2026 Natural PBR Worldbuilding Mode (Current Default — `rick2026Kit.ts`)

For the modern **Rick-2026** look (used in `farmer_maybe_full_rick_level.mp4`, see `references/RICK_2026_PLAYBOOK.md`):
- **Omit `InkPass` entirely** — let textured, naturally lit 3D worlds (`MeshLambertMaterial` + `makeNaturalMeadowTex`, `makeWeatheredWoodTex`, `makePlasterTex`, `makeShingleRoofTex`, `makeFieldstoneTex`, `makeCobbleTex`, `makeOakLeafClusterTex`) contrast cleanly against bold plum-inked 2D Prism-Toon character cards.
- **Add living depth automatically:** Displace terrain with `terrainY(x, z)`, populate foreground/midground with `buildWindInstancedGrass()` (single `InstancedMesh` draw call with GPU wind sway), build organic canopies with `buildGnarledOak()`, and wrap the horizon with `createRickAtmosphereRig()` (`day` / `overcast` / `golden` seamless panoramic sky matte cylinders).
- **Stage 2D characters via `createRickActorSlot()`:** Automatically harmonizes 2D cards with 3D scene lighting (`createHarmonizedCardMat`), clones `THREE.Texture` per slot so multi-actor crowds never collide on UVs, and projects live 30 FPS silhouette cast shadows + shoe contact shadows.
- **Optical Thin-Lens DOF (`multisampling={4}`):** Always mount `<EffectComposer multisampling={4}>` with `LensBlur.pre` -> `LensBlur.main` -> `ToneMappingEffect(NEUTRAL)`. Never use `multisampling={0}` with `LensBlur` on Windows/ANGLE!

