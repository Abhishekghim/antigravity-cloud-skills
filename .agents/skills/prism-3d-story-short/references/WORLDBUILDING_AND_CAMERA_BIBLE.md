# Worldbuilding, Non-Minecraft Town, Sculpted Cliffs & 9:16 Camera Bible

Reference manual for `templates/lib/reusableTownKit.ts`, `diegeticVisualKit.ts`, `rick2026Kit.ts`, and multi-world staging (`templates/example_wall_of_fear/world.ts` & `story.ts`).

---

## 1. Grand Reusable Parametric Non-Minecraft 3D Town (`buildReusableTown`)

Never build blocky identical cube towns or single-sphere Minecraft trees. Drop in `buildReusableTown(opts)` from `reusableTownKit.ts` (~35 total GPU draw calls via `mergeGeometries` + `InstancedMesh`):

```ts
const town = buildReusableTown({
  seed: 4242,
  theme: "storybook_medieval", // "storybook_medieval" | "autumn_europe" | "coastal_harbor" | "modern_suburb" | "snow_alpine"
  timeOfDay: "morning",        // "morning" | "day" | "golden" | "night"
  townRadius: 54.0,            // 108m diameter (~165 multi-part buildings!)
  enclosingWall: { enabled: true, radius: 62.5, height: 44.0, outerMist: true },
  contactTex,
});
```

### Included Architecture & Landmarks
- **4 Multi-Part Building Archetypes (all 4 sides windowed & shuttered, procedural roof-tile shingles `makeRoofTileTex`, ashlar plinths & chimneys):**
  - `A`: Steep-gabled half-timbered overhanging townhouse + attic dormer + flowerboxes.
  - `B`: Tall 3-story mansard rowhouse + wrought-iron 2nd-floor balcony + striped shop awning.
  - `C`: L-shaped storybook courtyard cottage + intersecting twin gables + garden stone wall.
  - `D`: Wide twin-dormer guild hall / bakery + front wooden porch colonnade.
- **Hero Landmarks:** Gothic Clocktower Town Hall (ashlar masonry, arched oak double doors, glowing mullioned windows, 4 Roman-numeral brass clock dials, copper spire), winding sparkling river canal + 3 arched stone bridges, animated 4-sail timber windmill (`town.update(t)`), 3 cylindrical stone watchtowers, ornate 3-tier fountain with water spray, 14 timber market stalls, 36 glowing iron streetlamps, 175+ multi-cluster broadleaf oaks & tapered cypresses, and 52 strolling KurzChar townspeople.
- **Horizon Seal:** `grassDisk` extends to `wallR + 14` and the enclosing sculpted rocky cliff drops to `y = -3m` with 48 perimeter boulders -> zero white seam gaps. Keep aerial cameras inside `rad <= wallR - 10` to avoid rim clipping, with `shHalf = 68`, `sun.shadow.camera.far = 235`, and crisp fog (`0.0021`).

---

## 2. Sunlit Sculpted Mountain Cliffs & Canyon Depth (Zero Knockoff Traps!)

### Traps Strictly Forbidden
- **NEVER** glue rotated grey `Dodecahedron` oval pebbles onto a dark wall (looks like floating eggs/potatoes).
- **NEVER** draw thick black zig-zag lines on rock textures (looks like MS-Paint spider legs).
- **NEVER** stack uniform horizontal rectangular stone slabs in a vertical column (looks like concrete stairs anyone could walk up).
- **NEVER** place the camera flat perpendicular `2m` in front of a dark brown wall (destroys 3D depth and looks like a cropped 16:9 frame).

### Studio-Grade Mountain Cliff Architecture
1. **Painterly Sunlit Alpine Granite (`makeRockyCliffTex` + `buildSculptedRockyCliffWall`):**
   - Warm limestone/granite strata bands (`#e4dbd0` lit, `#b4b2ae` mid, `#768090` cool shadow) + soft angular facet planes + delicate ledge rim highlights + `flatShading: true`.
   - Pass `flatSpineHalfW: 2.0` along the climber's vertical path so the cliff has bold surrounding relief while never slicing through the climber's face or torso.
2. **Organic Ridge-Displaced Mountain Crags (`makeSculptedMountainCragGeo`):**
   - Subdivided `IcosahedronGeometry(1.0, 2)` deformed with 3D ridge noise (`1 - |sin(...)|`) and slightly flattened upper shoulders — fused halfway into the flanking cliff (`|cz| >= 2.6`) plus subtle climbable crag holds tucked cleanly behind the climber's plane (`x = 1.26` while climber hugs at `x = 0.18..0.48`).
3. **True Oblique 9:16 Canyon Framing:**
   - Orient the climbing cliff on the **RIGHT (`+X`, `rotation.y = -Math.PI / 2`, facing `-X` into sunlit open airspace)**.
   - Place the **distant curving 360° canyon ring-wall** across the far valley (`radius = 64m`, centered at `(-60, 2.5, -4)`) so the viewer sees the wall truly surrounds the town.
   - Place the **sprawling miniature Grand Town far below (`y = -18.5m`, `x = -16.5m, z = -5.5m`)** with 140 pitched-gable houses, Clocktower, cobblestone ring roads, turquoise canal, drifting sunlit valley clouds, and 6 soaring canyon birds.
   - Stream warm alpine raking sunlight from the **OPEN LEFT SKY** (`sun.position = [zcx - 28, 34, 22]`, `intensity = 3.5`) + atmospheric blue fog (`#bad6ee`, `0.0044`).

---

## 3. Grounded Storytelling, Multi-World Pacing & 9:16 Zoomed-Out Framing

1. **Zoom Out for Vertical Cinema:**
   - Keep action & cliff cameras `5.0m–8.0m` from the character (`fov 48–54`) rather than `2.3m` cropped close-ups, so vertical majesty (sky above, ground/town below, foreground bokeh) reads effortlessly on mobile 9:16.
2. **Never Float Solid Characters in Mid-Air:**
   - When narrating a memory voice (e.g., *"Then I heard his voice: 'Keep going.'"*), cut cleanly to a **grounded warm golden-hour flashback shot** (`zone: "town"`, warm radial sepia vignette, solid cobblestones + bold cast shadow), then cut back to the present action.
3. **Zero Indoor Prop/Table Phasing:**
   - Place cafe/desk tables strictly in FRONT (`z = +0.34`, `radius = 0.56` -> back edge `z = -0.22`) and seat characters strictly BEHIND (`z = -0.84`) with front-side orbits (`|ang| <= 0.68`) so 2D planes never intersect tabletops.
4. **Kinetic Camera Energy (`ΔRGB/f >= 5.5`):**
   - Combine energetic `70°–110°` front-side orbits, rocket vertical cranes, top-down vertigo spirals, and dutch-roll sweeps (`roll ±0.04..0.08`) locked onto shared deterministic actor position helpers (e.g., `cliffLeoY(frame)` imported by BOTH `story.ts` and `world.ts` so camera and actor never drift apart).
   - Pair every major story impact (`fall slam`, `rock hold snap`, `surge`) with `applyCameraKick()`, parabolic 3D shattering debris, and feathery chalk/dust clouds.
