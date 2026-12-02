// ============================================================================
// Reusable Prism-Toon KurzChar v6.3 Side-Character & Everyday Crowd Library
// Built once -> reusable & theme-tweakable across future videos without cutting corners!
// Hero leads should still be custom-designed per story; use these for authentic townspeople,
// cafe patrons, passersby, reporters, guards, elders, kids, and background crowds.
// ============================================================================
import { RickCharSpec, RickDrawOpts } from "./rickAuthenticRig";

export type SideCastRole =
  | "baker"
  | "barista"
  | "shopkeeper"
  | "mailman"
  | "elder_man"
  | "elder_woman"
  | "curious_kid"
  | "scholar"
  | "town_guard"
  | "craftsman"
  | "traveler"
  | "merchant"
  | "artist"
  | "farmer"
  | "musician"
  | "reporter";

export interface SideCastEntry {
  role: SideCastRole;
  spec: RickCharSpec;
  defaultDraw: RickDrawOpts;
}

export const SIDE_CAST_LIBRARY: Record<SideCastRole, SideCastEntry> = {
  baker: {
    role: "baker",
    spec: {
      id: "side_baker", seed: 1001, archetype: "slim", torsoStyle: "apron",
      torsoColor: "#2d6a5a", shirtColor: "#faf4e6",
      headwear: "bun", hairColor: "#4a2c1d", heightScale: 0.94,
    },
    defaultDraw: { expr: "blissful", armL: "clasp_belly", armR: "relaxed" },
  },
  barista: {
    role: "barista",
    spec: {
      id: "side_barista", seed: 1002, archetype: "standard", torsoStyle: "apron",
      torsoColor: "#5c4033", shirtColor: "#f3ead8",
      headwear: "side_part", hairColor: "#261812", glasses: true, heightScale: 0.96,
    },
    defaultDraw: { expr: "grin", armL: "relaxed", armR: "prop_chest", propR: "coffee" },
  },
  shopkeeper: {
    role: "shopkeeper",
    spec: {
      id: "side_shopkeeper", seed: 1003, archetype: "stout", torsoStyle: "plaid_suspenders",
      torsoColor: "#8c6d3f", accentColor: "#4a311f",
      headwear: "bowler", hatColor: "#2e3645", facialHair: "handlebar", heightScale: 1.0,
    },
    defaultDraw: { expr: "neutral", armL: "hips", armR: "relaxed" },
  },
  mailman: {
    role: "mailman",
    spec: {
      id: "side_mailman", seed: 1004, archetype: "standard",
      torsoColor: "#47698c", beltColor: "#3b271a",
      headwear: "cap", hatColor: "#314c6b", heightScale: 0.98,
    },
    defaultDraw: { expr: "grin", armL: "relaxed", armR: "relaxed" },
  },
  elder_man: {
    role: "elder_man",
    spec: {
      id: "side_elder_man", seed: 1005, archetype: "standard", torsoStyle: "vest_chain",
      torsoColor: "#46635a", shirtColor: "#f4ede0",
      headwear: "side_part", hairColor: "#e5e7eb", glasses: true, facialHair: "walrus", heightScale: 0.96,
    },
    defaultDraw: { expr: "blissful", armL: "relaxed", armR: "cane_plant", propR: "cane" },
  },
  elder_woman: {
    role: "elder_woman",
    spec: {
      id: "side_elder_woman", seed: 1006, archetype: "slim",
      torsoColor: "#7e5468",
      headwear: "bun", hairColor: "#d6dbe3", glasses: true, heightScale: 0.92,
    },
    defaultDraw: { expr: "blissful", armL: "clasp_belly", armR: "clasp_belly" },
  },
  curious_kid: {
    role: "curious_kid",
    spec: {
      id: "side_kid", seed: 1007, archetype: "slim", torsoStyle: "overalls",
      torsoColor: "#c85a3a", accentColor: "#3b5978",
      headwear: "pompadour", hairColor: "#4b2c1a", heightScale: 0.78,
    },
    defaultDraw: { expr: "grin", armL: "relaxed", armR: "point_up" },
  },
  scholar: {
    role: "scholar",
    spec: {
      id: "side_scholar", seed: 1008, archetype: "standard", torsoStyle: "suit_tie",
      torsoColor: "#4c596b", shirtColor: "#f8fafc", accentColor: "#991b1b",
      headwear: "side_part", hairColor: "#3c2a1e", glasses: true, heightScale: 0.99,
    },
    defaultDraw: { expr: "neutral", armL: "relaxed", armR: "prop_chest", propR: "clipboard" },
  },
  town_guard: {
    role: "town_guard",
    spec: {
      id: "side_guard", seed: 1009, archetype: "stout", torsoStyle: "guard_uniform",
      torsoColor: "#243b5e", beltColor: "#1f1a17",
      headwear: "guard_cap", hatColor: "#1e3252", facialHair: "handlebar", heightScale: 1.03,
    },
    defaultDraw: { expr: "stern", armL: "hips", armR: "hips" },
  },
  craftsman: {
    role: "craftsman",
    spec: {
      id: "side_craftsman", seed: 1010, archetype: "standard", torsoStyle: "overalls",
      torsoColor: "#94653f", accentColor: "#544132",
      headwear: "cap", hatColor: "#5c4433", heightScale: 1.0,
    },
    defaultDraw: { expr: "neutral", armL: "hips", armR: "relaxed" },
  },
  traveler: {
    role: "traveler",
    spec: {
      id: "side_traveler", seed: 1011, archetype: "standard", torsoStyle: "bomber_shearling",
      torsoColor: "#546b57", beltColor: "#4a3222",
      headwear: "fedora", hatColor: "#4a382c", heightScale: 0.98,
    },
    defaultDraw: { expr: "neutral", armL: "relaxed", armR: "relaxed" },
  },
  merchant: {
    role: "merchant",
    spec: {
      id: "side_merchant", seed: 1012, archetype: "stout", torsoStyle: "vest_chain",
      torsoColor: "#7c4747", shirtColor: "#f7f1e3",
      headwear: "fedora", hatColor: "#3d2c2e", facialHair: "walrus", heightScale: 1.01,
    },
    defaultDraw: { expr: "smug", armL: "hips", armR: "shrug_open" },
  },
  artist: {
    role: "artist",
    spec: {
      id: "side_artist", seed: 1013, archetype: "slim",
      torsoColor: "#5d5a7a",
      headwear: "afro", hairColor: "#33221a", heightScale: 0.95,
    },
    defaultDraw: { expr: "blissful", armL: "relaxed", armR: "shrug_open" },
  },
  farmer: {
    role: "farmer",
    spec: {
      id: "side_farmer", seed: 1014, archetype: "standard", torsoStyle: "plaid_suspenders",
      torsoColor: "#6c7c48", accentColor: "#4c3624",
      headwear: "cap", hatColor: "#63513a", heightScale: 0.99,
    },
    defaultDraw: { expr: "grin", armL: "hips", armR: "relaxed" },
  },
  musician: {
    role: "musician",
    spec: {
      id: "side_musician", seed: 1015, archetype: "slim", torsoStyle: "suit_tie",
      torsoColor: "#3d4a5c", shirtColor: "#f8f4e8", accentColor: "#d97706",
      headwear: "pompadour", hairColor: "#261812", heightScale: 0.97,
    },
    defaultDraw: { expr: "grin", armL: "relaxed", armR: "relaxed" },
  },
  reporter: {
    role: "reporter",
    spec: {
      id: "side_reporter", seed: 1016, archetype: "standard", torsoStyle: "suit_tie",
      torsoColor: "#6c5c4a", shirtColor: "#f8fafc", accentColor: "#2563eb",
      headwear: "fedora", hatColor: "#54473a", heightScale: 0.96,
    },
    defaultDraw: { expr: "skeptical", armL: "relaxed", armR: "prop_chest", propR: "clipboard" },
  },
};

/** Helper to derive a theme-tinted side crowd array for RickCrowdLayer without rebuilding characters from scratch! */
export function getThemedCrowdVariants(
  roles: SideCastRole[] = [
    "baker", "shopkeeper", "mailman", "elder_woman", "scholar", "craftsman", "farmer", "artist",
  ]
): Array<{ spec: RickCharSpec; draw?: RickDrawOpts }> {
  return roles.map((role) => ({
    spec: SIDE_CAST_LIBRARY[role].spec,
    draw: SIDE_CAST_LIBRARY[role].defaultDraw,
  }));
}
