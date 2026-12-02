// "THE WALL CALLED FEAR" — Bespoke Prism-Toon KurzChar v6.3 Cast Library
// Every character uses high-contrast hues against the cool stone monolith wall & golden valley,
// fixed human boots hiding trouser ends, gravity-natural elbows, open V-neck collars, and 3D-lit cards!
import { RickCharSpec, RickDrawOpts } from "../../lib/rickAuthenticRig";

export const WALL_CAST: Record<string, RickCharSpec> = {
  // 1. Leo — Young Climber Protagonist (Rust-amber hooded climbing parka + fleece collar + backpack straps + brown boots!)
  leo: {
    id: "leo_climber",
    seed: 108,
    archetype: "standard",
    heightScale: 0.98,
    torsoColor: "#d95f2b",
    accentColor: "#f5ebd6",
    shirtColor: "#f8fafc",
    beltColor: "#4a3324",
    torsoStyle: "bomber_shearling",
    headwear: "pompadour",
    hairColor: "#42271a",
  },
  // 2. Grandfather Arthur (Present-day Wise Elder — Forest-teal vest + gold chain + round glasses + silver hair + cane!)
  grandfather: {
    id: "grandfather_arthur",
    seed: 207,
    archetype: "standard",
    heightScale: 1.00,
    torsoColor: "#1f5a5a",
    accentColor: "#eab308",
    shirtColor: "#f8f4e8",
    beltColor: "#4b3524",
    torsoStyle: "vest_chain",
    headwear: "side_part",
    hairColor: "#e2e8f0",
    facialHair: "walrus",
    glasses: true,
  },
  // 2b. YOUNG Grandfather Arthur (Past Flashback Legend — same iconic forest-teal vest + gold buckle, youthful brown hair, NO glasses, NO cane!)
  young_grandfather: {
    id: "young_grandfather_arthur",
    seed: 207,
    archetype: "standard",
    heightScale: 1.01,
    torsoColor: "#236868",
    accentColor: "#f5c23b",
    shirtColor: "#faf6ec",
    beltColor: "#5c3b22",
    torsoStyle: "vest_chain",
    headwear: "pompadour",
    hairColor: "#4a2e1d",
    facialHair: "none",
    glasses: false,
  },
  // 3. Hector — Town Skeptic (Stout plaid flannel + suspenders + dark bowler hat!)
  hector: {
    id: "hector_skeptic",
    seed: 309,
    archetype: "stout",
    heightScale: 1.04,
    torsoColor: "#9a6c3a",
    accentColor: "#4a2c18",
    torsoStyle: "plaid_suspenders",
    headwear: "bowler",
    hatColor: "#2d3440",
    hatBandColor: "#7c2d12",
    facialHair: "handlebar",
    hairColor: "#3b261c",
  },
  // 4. Clara — Hopeful Townswoman (Warm sage-teal storybook apron dress + chestnut bun!)
  clara: {
    id: "clara_town",
    seed: 412,
    archetype: "slim",
    heightScale: 0.96,
    torsoColor: "#467569",
    shirtColor: "#f3ece0",
    torsoStyle: "apron",
    headwear: "bun",
    hairColor: "#3d2418",
  },
};

// 4 Desaturated Storybook Townspeople Archetypes for GPU-Instanced 28-NPC KurzChar Crowd!
export const TOWN_NPC_VARIANTS: Array<{ spec: RickCharSpec; draw?: RickDrawOpts }> = [
  { spec: { id: "tn1", seed: 51, torsoColor: "#50657a", headwear: "cap", hatColor: "#374657" }, draw: { expr: "nervous", armL: "hips", armR: "relaxed", lookY: -0.6 } },
  { spec: { id: "tn2", seed: 52, torsoColor: "#7a5953", headwear: "bun", hairColor: "#302019" }, draw: { expr: "pleading", armL: "clutch_chest", armR: "relaxed", lookY: -0.6 } },
  { spec: { id: "tn3", seed: 53, torsoColor: "#546b5a", headwear: "bowler", hatColor: "#2e3540" }, draw: { expr: "unimpressed", armL: "folded", armR: "folded", lookY: -0.4 } },
  { spec: { id: "tn4", seed: 54, torsoColor: "#7c6b4b", headwear: "side_part", hairColor: "#422d20", glasses: true }, draw: { expr: "neutral", armL: "clasp_belly", armR: "hips", lookY: -0.5 } },
];
