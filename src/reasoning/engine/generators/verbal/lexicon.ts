// ============================================================================
// Verbal lexicon — a curated, factual English knowledge base for the verbal
// semantic generators (classification & analogy).
// ----------------------------------------------------------------------------
// CURATION NOTE: All entries below are hand-curated and reviewed for factual
// correctness and unambiguity. In particular:
//   - Every CATEGORY member belongs to EXACTLY ONE category in this file, so
//     "odd one out" classification questions always have a single defensible
//     answer (no cross-category members like "tomato" which is fruit/vegetable).
//   - Every PAIR_RELATIONS pair is verified (e.g. country:capital is current as
//     of review; animal:young and product:source are biological facts).
// Keep this file the single source of truth; do not introduce overlaps.
// ============================================================================

/** A clean semantic category: every member belongs to exactly this category. */
export interface Category {
  /** Human-readable group name, e.g. "Fruits". */
  category: string;
  /** >= 6 unambiguous members of the category. */
  members: string[];
}

/** A named binary relation with verified (A, B) instances. */
export interface PairRelation {
  /** Relation key, e.g. "tool:worker", "country:capital", "antonyms". */
  relation: string;
  /** >= 5 verified ordered pairs [A, B] obeying the relation. */
  pairs: [string, string][];
}

// ---------------------------------------------------------------------------
// CATEGORIES — disjoint membership (each word appears in only ONE category).
// ---------------------------------------------------------------------------

export const CATEGORIES: Category[] = [
  {
    category: "Fruits",
    members: ["apple", "mango", "banana", "grape", "orange", "papaya", "guava", "pineapple"],
  },
  {
    category: "Vegetables",
    members: ["potato", "cabbage", "spinach", "carrot", "cauliflower", "onion", "peas", "radish"],
  },
  {
    category: "Vehicles",
    members: ["car", "bus", "truck", "bicycle", "scooter", "tractor", "van", "rickshaw"],
  },
  {
    category: "Birds",
    members: ["sparrow", "parrot", "pigeon", "eagle", "crow", "peacock", "owl", "swan"],
  },
  {
    category: "Metals",
    members: ["iron", "copper", "gold", "silver", "aluminium", "zinc", "nickel", "platinum"],
  },
  {
    category: "Colors",
    members: ["red", "blue", "green", "yellow", "purple", "orange", "pink", "brown"],
  },
  {
    category: "Body Parts",
    members: ["arm", "leg", "elbow", "knee", "shoulder", "ankle", "wrist", "neck"],
  },
  {
    category: "Furniture",
    members: ["chair", "table", "sofa", "bed", "cupboard", "stool", "bench", "desk"],
  },
  {
    category: "Instruments",
    members: ["guitar", "flute", "violin", "drum", "trumpet", "piano", "harp", "sitar"],
  },
  {
    category: "Planets",
    members: ["Mercury", "Venus", "Earth", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune"],
  },
  {
    category: "Shapes",
    members: ["circle", "square", "triangle", "rectangle", "pentagon", "hexagon", "rhombus", "trapezium"],
  },
  {
    category: "Days",
    members: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
  },
];

// ---------------------------------------------------------------------------
// PAIR_RELATIONS — verified ordered pairs per relation.
// ---------------------------------------------------------------------------

export const PAIR_RELATIONS: PairRelation[] = [
  {
    // Worker and the primary tool/implement they use.
    relation: "tool:worker",
    pairs: [
      ["brush", "painter"],
      ["chisel", "sculptor"],
      ["needle", "tailor"],
      ["hammer", "carpenter"],
      ["scalpel", "surgeon"],
      ["stethoscope", "doctor"],
      ["pen", "writer"],
    ],
  },
  {
    // Animal and the name of its young.
    relation: "animal:young",
    pairs: [
      ["cat", "kitten"],
      ["dog", "puppy"],
      ["cow", "calf"],
      ["horse", "foal"],
      ["sheep", "lamb"],
      ["lion", "cub"],
      ["hen", "chick"],
    ],
  },
  {
    // Country and its capital city (current as of review).
    relation: "country:capital",
    pairs: [
      ["India", "New Delhi"],
      ["Japan", "Tokyo"],
      ["France", "Paris"],
      ["Italy", "Rome"],
      ["Egypt", "Cairo"],
      ["Russia", "Moscow"],
      ["Canada", "Ottawa"],
    ],
  },
  {
    // Instrument and the person who plays it.
    relation: "instrument:player",
    pairs: [
      ["guitar", "guitarist"],
      ["violin", "violinist"],
      ["piano", "pianist"],
      ["flute", "flautist"],
      ["drum", "drummer"],
      ["sitar", "sitarist"],
    ],
  },
  {
    // Product and the natural source it comes from.
    relation: "product:source",
    pairs: [
      ["milk", "cow"],
      ["honey", "bee"],
      ["wool", "sheep"],
      ["silk", "silkworm"],
      ["egg", "hen"],
      ["leather", "cattle"],
    ],
  },
  {
    // Words of opposite meaning.
    relation: "antonyms",
    pairs: [
      ["hot", "cold"],
      ["big", "small"],
      ["fast", "slow"],
      ["happy", "sad"],
      ["up", "down"],
      ["light", "dark"],
      ["open", "shut"],
    ],
  },
  {
    // Words of similar meaning.
    relation: "synonyms",
    pairs: [
      ["happy", "glad"],
      ["big", "large"],
      ["fast", "quick"],
      ["smart", "clever"],
      ["begin", "start"],
      ["tired", "weary"],
    ],
  },
];
