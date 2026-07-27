// ============================================================================
// Verbal blood relations — family-tree kinship puzzles.
// ----------------------------------------------------------------------------
// A fixed 3-generation skeleton (grandparents → two parent-couples → children)
// is populated with randomized names but FIXED genders per role, so the queried
// relationship is always exactly computable. A kinship resolver derives the
// precise relationship term of X to Y from the explicit graph (parentOf / spouse
// edges) using lowest-common-ancestor + generation difference + gender + spouse
// links. Distractors are other plausible relationship terms.
// ============================================================================

import { registerGenerator } from "../../registry";
import { structuralHash } from "../../core/canonical";
import { assembleOptions, stringDistractors } from "../util";
import type { GenContext, Generator, QuestionInstance, Step } from "../../types";

const EXAM_TAGS = ["SSC CGL", "SSC CHSL", "RRB NTPC", "IBPS PO", "IBPS Clerk", "CPRI", "State PSC"];

const MALE_NAMES = [
  "Arun", "Bharat", "Chetan", "Deepak", "Eswar", "Farhan", "Ganesh", "Harish",
  "Imran", "Jagdish", "Karan", "Lalit", "Manoj", "Naveen", "Omkar", "Pranav",
  "Rahul", "Sanjay", "Tarun", "Vikram",
];
const FEMALE_NAMES = [
  "Anita", "Bhavna", "Chitra", "Divya", "Esha", "Falguni", "Geeta", "Hema",
  "Indira", "Jaya", "Kavya", "Lata", "Meena", "Neha", "Ojas", "Priya",
  "Rekha", "Sunita", "Tara", "Vidya",
];

type Gender = "M" | "F";

interface Person {
  id: string; // stable role id
  name: string;
  gender: Gender;
}

// The fixed skeleton. Generation 0 = grandparents, 1 = parents/spouses, 2 = children.
// Roles (gender fixed so the relationship label is always correct):
//   GF (M) — GM (F)          grandparents, married
//     ├─ FA (M, son) — MO (F, FA's wife)
//     │     ├─ C1 (M, child)
//     │     └─ C2 (F, child)
//     └─ AU (F, daughter) — UN (M, AU's husband)
//           └─ C3 (M, child / cousin of C1,C2)
interface Roles {
  GF: Person; GM: Person;            // generation 0
  FA: Person; MO: Person;            // generation 1 (FA = son of GF/GM)
  AU: Person; UN: Person;            // generation 1 (AU = daughter of GF/GM)
  C1: Person; C2: Person; C3: Person; // generation 2
}

interface Graph {
  people: Map<string, Person>;
  // parent role id -> set of child role ids
  parentOf: Map<string, Set<string>>;
  // role id -> spouse role id
  spouse: Map<string, string>;
}

function buildSkeleton(rng: GenContext["rng"]): { roles: Roles; graph: Graph } {
  // Draw distinct names per gender. We need 5 males (GF, FA, UN, C1, C3) and
  // 4 females (GM, MO, AU, C2).
  const males = rng.sample(MALE_NAMES, 5);
  const females = rng.sample(FEMALE_NAMES, 4);

  const p = (id: string, name: string, gender: Gender): Person => ({ id, name, gender });
  const roles: Roles = {
    GF: p("GF", males[0], "M"),
    GM: p("GM", females[0], "F"),
    FA: p("FA", males[1], "M"),
    MO: p("MO", females[1], "F"),
    AU: p("AU", females[2], "F"),
    UN: p("UN", males[2], "M"),
    C1: p("C1", males[3], "M"),
    C2: p("C2", females[3], "F"),
    C3: p("C3", males[4], "M"),
  };

  const people = new Map<string, Person>();
  for (const r of Object.values(roles)) people.set(r.id, r);

  const parentOf = new Map<string, Set<string>>();
  const addChild = (parent: string, child: string) => {
    if (!parentOf.has(parent)) parentOf.set(parent, new Set());
    parentOf.get(parent)!.add(child);
  };
  // grandparents -> FA and AU
  addChild("GF", "FA"); addChild("GM", "FA");
  addChild("GF", "AU"); addChild("GM", "AU");
  // FA + MO -> C1, C2
  addChild("FA", "C1"); addChild("MO", "C1");
  addChild("FA", "C2"); addChild("MO", "C2");
  // AU + UN -> C3
  addChild("AU", "C3"); addChild("UN", "C3");

  const spouse = new Map<string, string>();
  const marry = (a: string, b: string) => { spouse.set(a, b); spouse.set(b, a); };
  marry("GF", "GM");
  marry("FA", "MO");
  marry("AU", "UN");

  return { roles, graph: { people, parentOf, spouse } };
}

// ---------------------------------------------------------------------------
// Kinship resolver
// ---------------------------------------------------------------------------

function parentsOf(g: Graph, id: string): string[] {
  const out: string[] = [];
  for (const [parent, kids] of g.parentOf) if (kids.has(id)) out.push(parent);
  return out;
}

function childrenOf(g: Graph, id: string): string[] {
  return [...(g.parentOf.get(id) ?? [])];
}

/** All blood ancestors of `id` mapped to their generation distance (id itself = 0). */
function ancestorDepths(g: Graph, id: string): Map<string, number> {
  const depth = new Map<string, number>([[id, 0]]);
  let frontier: Array<{ id: string; d: number }> = [{ id, d: 0 }];
  while (frontier.length) {
    const next: Array<{ id: string; d: number }> = [];
    for (const f of frontier) {
      for (const par of parentsOf(g, f.id)) {
        if (!depth.has(par)) {
          depth.set(par, f.d + 1);
          next.push({ id: par, d: f.d + 1 });
        }
      }
    }
    frontier = next;
  }
  return depth;
}

const son = (gen: Gender) => (gen === "M" ? "Son" : "Daughter");
const sibling = (gen: Gender) => (gen === "M" ? "Brother" : "Sister");
const parent = (gen: Gender) => (gen === "M" ? "Father" : "Mother");
const grandparent = (gen: Gender) => (gen === "M" ? "Grandfather" : "Grandmother");
const grandchild = (gen: Gender) => (gen === "M" ? "Grandson" : "Granddaughter");
const piblng = (gen: Gender) => (gen === "M" ? "Uncle" : "Aunt"); // parent's sibling
const nibling = (gen: Gender) => (gen === "M" ? "Nephew" : "Niece");
const spouseTerm = (gen: Gender) => (gen === "M" ? "Husband" : "Wife");

/**
 * Compute the precise relationship label of X to Y, i.e. "X is the ___ of Y".
 * Handles blood relations via LCA + generation diff + gender, plus spouse-mediated
 * in-law relations. Returns null if no supported relation exists in this graph.
 */
function relationship(g: Graph, xId: string, yId: string): string | null {
  if (xId === yId) return "Self";
  const X = g.people.get(xId)!;
  const Y = g.people.get(yId)!;

  // --- spouse (husband / wife) ---
  if (g.spouse.get(xId) === yId) return spouseTerm(X.gender);

  // --- direct blood relations via LCA ---
  const ax = ancestorDepths(g, xId);
  const ay = ancestorDepths(g, yId);

  // X is a blood ancestor of Y (Y's depth-map contains X)
  if (ay.has(xId)) {
    const gen = ay.get(xId)!; // how many generations X is above Y
    if (gen === 1) return parent(X.gender);
    if (gen === 2) return grandparent(X.gender);
  }
  // X is a blood descendant of Y
  if (ax.has(yId)) {
    const gen = ax.get(yId)!;
    if (gen === 1) return son(X.gender);
    if (gen === 2) return grandchild(X.gender);
  }

  // Lowest common ancestor: shared ancestor minimizing (dx + dy).
  let best: { lca: string; dx: number; dy: number } | null = null;
  for (const [anc, dx] of ax) {
    if (ay.has(anc)) {
      const dy = ay.get(anc)!;
      if (!best || dx + dy < best.dx + best.dy) best = { lca: anc, dx, dy };
    }
  }
  if (best) {
    const { dx, dy } = best;
    // siblings: both one step below a common parent
    if (dx === 1 && dy === 1) return sibling(X.gender);
    // X is sibling of Y's parent -> uncle/aunt
    if (dx === 1 && dy === 2) return piblng(X.gender);
    // X is child of Y's sibling -> nephew/niece
    if (dx === 2 && dy === 1) return nibling(X.gender);
    // both two below a common grandparent -> cousins
    if (dx === 2 && dy === 2) return X.gender === "M" ? "Cousin" : "Cousin";
  }

  // --- in-law relations via one spouse hop ---
  // X is the spouse of someone blood-related to Y.
  const sx = g.spouse.get(xId);
  if (sx) {
    const r = bloodRelation(g, sx, yId);
    if (r === "child") return X.gender === "M" ? "Son-in-law" : "Daughter-in-law";
    if (r === "sibling") return X.gender === "M" ? "Brother-in-law" : "Sister-in-law";
  }
  // X is blood-related to Y's spouse (Y married into X's family).
  const sy = g.spouse.get(yId);
  if (sy) {
    const r = bloodRelation(g, xId, sy);
    if (r === "parent") return X.gender === "M" ? "Father-in-law" : "Mother-in-law";
    if (r === "sibling") return X.gender === "M" ? "Brother-in-law" : "Sister-in-law";
  }

  return null;
}

/** Coarse blood classification of A relative to B (only what in-law logic needs). */
function bloodRelation(g: Graph, aId: string, bId: string): "parent" | "child" | "sibling" | null {
  const aa = ancestorDepths(g, aId);
  const ab = ancestorDepths(g, bId);
  if (ab.get(aId) === 1) return "parent";
  if (aa.get(bId) === 1) return "child";
  // sibling: share a parent (LCA at depth 1/1)
  for (const [anc, da] of aa) {
    if (da === 1 && ab.get(anc) === 1) return "sibling";
  }
  return null;
}

// ---------------------------------------------------------------------------
// Clue & query construction
// ---------------------------------------------------------------------------

const article = (term: string): string => (/^[AEIOU]/.test(term) ? "an" : "a");

/** A clue sentence describing a single resolvable edge between two named people. */
function clueSentence(g: Graph, a: string, b: string): string {
  const rel = relationship(g, a, b)!;
  const A = g.people.get(a)!.name;
  const B = g.people.get(b)!.name;
  return `${A} is the ${rel.toLowerCase()} of ${B}.`;
}

interface QuerySpec {
  xId: string;
  yId: string;
  answer: string;
  clueEdges: Array<[string, string]>;
}

/**
 * Choose a query (X, Y) and a small set of clue edges from which the relationship
 * of X to Y is derivable. We deterministically pick from a vetted list of
 * (query, supporting-clues) templates so the clues always pin the answer.
 */
function chooseQuery(rng: GenContext["rng"], g: Graph): QuerySpec {
  // Each template: query [X,Y] plus clue edges that establish the family links.
  // Clues are stated as established relationships between named people.
  const templates: Array<{ x: string; y: string; clues: Array<[string, string]> }> = [
    // C1 (boy) is the brother of C2 (girl); FA father of C1; MO mother of C2.
    { x: "C2", y: "C1", clues: [["FA", "C1"], ["MO", "C2"], ["FA", "C2"]] },
    // GF is grandfather of C1.
    { x: "GF", y: "C1", clues: [["GF", "FA"], ["FA", "C1"]] },
    // C1 is grandson of GM.
    { x: "C1", y: "GM", clues: [["GM", "FA"], ["FA", "C1"]] },
    // AU is aunt of C1 (AU is FA's sister).
    { x: "AU", y: "C1", clues: [["GF", "FA"], ["GF", "AU"], ["FA", "C1"]] },
    // C3 is nephew of FA (C3 is AU's son, AU is FA's sister).
    { x: "C3", y: "FA", clues: [["GM", "FA"], ["GM", "AU"], ["AU", "C3"]] },
    // C1 and C3 are cousins.
    { x: "C1", y: "C3", clues: [["FA", "C1"], ["AU", "C3"], ["GF", "FA"], ["GF", "AU"]] },
    // UN is brother-in-law of FA (UN is husband of FA's sister AU).
    { x: "UN", y: "FA", clues: [["GF", "FA"], ["GF", "AU"], ["UN", "AU"]] },
    // MO is daughter-in-law of GF (MO is wife of GF's son FA).
    { x: "MO", y: "GF", clues: [["GF", "FA"], ["MO", "C1"], ["FA", "C1"]] },
    // GF is father-in-law of MO.
    { x: "GF", y: "MO", clues: [["GF", "FA"], ["MO", "C1"], ["FA", "C1"]] },
    // UN is uncle of C1 (UN married AU who is FA's sister; UN is C1's uncle by marriage).
    // (kept out: relies on marriage-uncle which our resolver treats via spouse → here we use blood-only templates)
    // FA is father of C1.
    { x: "FA", y: "C1", clues: [["FA", "C1"]] },
    // GM is grandmother of C2.
    { x: "GM", y: "C2", clues: [["GM", "FA"], ["FA", "C2"]] },
    // C3 is son of UN.
    { x: "C3", y: "UN", clues: [["UN", "C3"]] },
  ];

  const t = rng.pick(templates);
  const answer = relationship(g, t.x, t.y)!;
  return { xId: t.x, yId: t.y, answer, clueEdges: t.clues };
}

// ---------------------------------------------------------------------------
// Distractors
// ---------------------------------------------------------------------------

const ALL_TERMS = [
  "Father", "Mother", "Son", "Daughter", "Brother", "Sister",
  "Grandfather", "Grandmother", "Grandson", "Granddaughter",
  "Uncle", "Aunt", "Nephew", "Niece", "Cousin",
  "Husband", "Wife",
  "Father-in-law", "Mother-in-law", "Son-in-law", "Daughter-in-law",
  "Brother-in-law", "Sister-in-law",
];

// Gender-flip and near-miss pairs to prefer as distractors.
const FLIP: Record<string, string> = {
  Father: "Mother", Mother: "Father", Son: "Daughter", Daughter: "Son",
  Brother: "Sister", Sister: "Brother", Grandfather: "Grandmother",
  Grandmother: "Grandfather", Grandson: "Granddaughter", Granddaughter: "Grandson",
  Uncle: "Aunt", Aunt: "Uncle", Nephew: "Niece", Niece: "Nephew",
  Husband: "Wife", Wife: "Husband", "Father-in-law": "Mother-in-law",
  "Mother-in-law": "Father-in-law", "Son-in-law": "Daughter-in-law",
  "Daughter-in-law": "Son-in-law", "Brother-in-law": "Sister-in-law",
  "Sister-in-law": "Brother-in-law",
};

// Same-gender confusions across generations/branches (classic exam traps).
const CONFUSE: Record<string, string[]> = {
  Father: ["Uncle", "Grandfather", "Brother"],
  Mother: ["Aunt", "Grandmother", "Sister"],
  Brother: ["Cousin", "Uncle", "Nephew"],
  Sister: ["Cousin", "Aunt", "Niece"],
  Grandfather: ["Father", "Uncle"],
  Grandmother: ["Mother", "Aunt"],
  Grandson: ["Son", "Nephew"],
  Granddaughter: ["Daughter", "Niece"],
  Uncle: ["Father", "Brother", "Grandfather"],
  Aunt: ["Mother", "Sister", "Grandmother"],
  Nephew: ["Son", "Brother", "Cousin"],
  Niece: ["Daughter", "Sister", "Cousin"],
  Cousin: ["Brother", "Sister", "Nephew", "Niece"],
  "Brother-in-law": ["Brother", "Uncle", "Father-in-law"],
  "Sister-in-law": ["Sister", "Aunt", "Mother-in-law"],
  "Father-in-law": ["Father", "Grandfather", "Uncle"],
  "Mother-in-law": ["Mother", "Grandmother", "Aunt"],
  "Son-in-law": ["Son", "Nephew", "Brother-in-law"],
  "Daughter-in-law": ["Daughter", "Niece", "Sister-in-law"],
};

function buildDistractorPool(answer: string): Array<{ value: string; misconception: string }> {
  const pool: Array<{ value: string; misconception: string }> = [];
  const flip = FLIP[answer];
  if (flip && flip !== answer) {
    pool.push({ value: flip, misconception: "Assigned the wrong gender to the relation" });
  }
  for (const c of CONFUSE[answer] ?? []) {
    if (c !== answer) pool.push({ value: c, misconception: `Confused ${answer.toLowerCase()} with ${c.toLowerCase()} (wrong generation or branch)` });
  }
  // Pad with any remaining terms so we always have >= 3 candidates.
  for (const t of ALL_TERMS) {
    if (t !== answer && !pool.some((p) => p.value === t)) {
      pool.push({ value: t, misconception: "An unrelated relationship term" });
    }
  }
  return pool;
}

// ---------------------------------------------------------------------------
// Generator
// ---------------------------------------------------------------------------

export const bloodRelationsGenerator: Generator = {
  id: "v.blood-relations",
  topic: "Blood Relations",
  subtopic: "Family Relationship",
  examTags: EXAM_TAGS,
  generate(ctx: GenContext): QuestionInstance {
    const { rng } = ctx;
    const { graph } = buildSkeleton(rng);
    const q = chooseQuery(rng, graph);
    const X = graph.people.get(q.xId)!;
    const Y = graph.people.get(q.yId)!;
    const answer = q.answer;

    const clues = q.clueEdges.map(([a, b]) => clueSentence(graph, a, b));
    const cluesText = clues.join(" ");

    const distractors = stringDistractors(rng, answer, 3, buildDistractorPool(answer));
    const { options, correctOptionId } = assembleOptions(rng, { text: answer }, distractors);

    // Solution trace: walk the clue chain then state the derived relation.
    const trace: Step[] = [
      { text: `Note the stated facts: ${cluesText}` },
      { text: `Place each person on the family tree using these facts (mark gender from the relationship words like father/mother/son/daughter).` },
      { text: `Trace the path from ${X.name} to ${Y.name}: they connect through ${describePath(graph, q.xId, q.yId)}.` },
      { text: `${X.name} is ${article(answer)} ${answer.toLowerCase()} relative to ${Y.name}, so ${X.name} is the ${answer.toLowerCase()} of ${Y.name}.` },
    ];

    const prompt = `${cluesText} How is ${X.name} related to ${Y.name}?`;

    return {
      generatorId: this.id,
      seed: ctx.seed,
      params: {
        xId: q.xId,
        yId: q.yId,
        xName: X.name,
        yName: Y.name,
        answer,
        clueEdges: q.clueEdges,
      },
      topic: this.topic,
      subtopic: this.subtopic,
      examTags: this.examTags,
      difficulty: this.predictDifficulty({ answer }),
      level: levelFor(answer),
      estimatedTimeSec: 60,
      learningObjective: "Build a family tree from relationship clues and read off the exact kinship term between two people.",
      prompt,
      options,
      correctOptionId,
      solutionTrace: trace,
      explanation: `From the clues, ${cluesText} Drawing the family tree and following the links, ${X.name} is the ${answer.toLowerCase()} of ${Y.name}.`,
      shortcut: `Sketch the tree top-down (oldest generation on top), put males in squares and females in circles, then read the relation directly off the path between the two people.`,
      alternativeMethod: `Use symbol notation: A→B for "A is parent of B" and A=B for "A is married to B"; chain the clues to locate both people, then name the link.`,
      structuralHash: structuralHash({ g: this.id, x: q.xId, y: q.yId, answer, clues: q.clueEdges }),
      a11yDescription: `Blood relations question. Given these family facts: ${cluesText} Determine how ${X.name} is related to ${Y.name}.`,
      logicSignature: this.diversityConfig?.extractLogicSignature({ xId: q.xId, yId: q.yId, xName: X.name, yName: Y.name, answer, clueEdges: q.clueEdges } as unknown as Record<string, unknown>) ?? "",
    };
  },
  predictDifficulty(params: Record<string, unknown>): number {
    const answer = String((params as { answer?: string }).answer ?? "");
    if (answer.includes("in-law") || answer === "Cousin") return 0.8;
    if (["Uncle", "Aunt", "Nephew", "Niece", "Grandfather", "Grandmother", "Grandson", "Granddaughter"].includes(answer)) return 0.4;
    return -0.3;
  },
  diversityConfig: {
    extractLogicSignature: (params: Record<string, unknown>) => {
      return `blood:relations:xId=${params.xId}:yId=${params.yId}`;
    },
    historySize: 200,
    maxRetries: 10,
    similarityThreshold: 1.0,
  },
};

function levelFor(answer: string): QuestionInstance["level"] {
  if (answer.includes("in-law") || answer === "Cousin") return "HARD";
  if (["Uncle", "Aunt", "Nephew", "Niece", "Grandfather", "Grandmother", "Grandson", "Granddaughter"].includes(answer)) return "MEDIUM";
  return "EASY";
}

/** Human-readable description of the connecting path for the solution trace. */
function describePath(g: Graph, xId: string, yId: string): string {
  const rel = relationship(g, xId, yId);
  if (rel === "Cousin") return "their parents, who are brother and sister (a shared set of grandparents)";
  if (rel && rel.includes("in-law")) return "a marriage link joining the two families";
  if (rel === "Brother" || rel === "Sister") return "shared parents";
  if (rel === "Uncle" || rel === "Aunt") return "a parent's sibling";
  if (rel === "Nephew" || rel === "Niece") return "a sibling's child";
  if (rel === "Grandfather" || rel === "Grandmother" || rel === "Grandson" || rel === "Granddaughter") return "two parent-child steps";
  return "a direct parent-child link";
}

registerGenerator(bloodRelationsGenerator);
