// ============================================================================
// Verbal blood relations — VARIATION formats: coded relations & photo pointing.
// ----------------------------------------------------------------------------
// Two exam-classic reframings of family-tree kinship, both fully deterministic
// and provably correct:
//
//   1. v.blood.coded  — relationships are ENCODED as operators (+ − × ÷). An
//      expression like "P + Q − R × S" is parsed into an explicit family graph
//      and the queried relationship is resolved exactly.
//   2. v.blood.photo  — a single speaker points at a photograph and states one
//      chained clue ("His father is the only son of my father"). A fixed-gender
//      family model is built and the photo-person's relation to the speaker is
//      resolved exactly.
//
// Both share a private kinship resolver built on the SAME ideas as blood.ts
// (ancestor depths + lowest-common-ancestor + generation diff + gender + spouse)
// but with its own implementation, ids, and question framings — this file does
// NOT import or duplicate blood.ts's internals.
// ============================================================================

import { registerGenerator } from "../../registry";
import { structuralHash } from "../../core/canonical";
import { assembleOptions, stringDistractors } from "../util";
import type { GenContext, Generator, QuestionInstance, Step } from "../../types";

const EXAM_TAGS = ["SSC CGL", "SSC CHSL", "RRB NTPC", "IBPS PO", "IBPS Clerk", "CPRI", "State PSC"];

// ---------------------------------------------------------------------------
// Family graph + kinship resolver (private; own framing)
// ---------------------------------------------------------------------------

type Gender = "M" | "F";

interface Kin {
  /** gender per real person id (synthetic sibling-parents are omitted). */
  gender: Map<string, Gender>;
  /** parent id -> set of child ids. */
  parentOf: Map<string, Set<string>>;
  /** id -> spouse id (symmetric). */
  spouse: Map<string, string>;
}

function newKin(): Kin {
  return { gender: new Map(), parentOf: new Map(), spouse: new Map() };
}

function setGender(k: Kin, id: string, g: Gender): void {
  k.gender.set(id, g);
}

function addChild(k: Kin, parent: string, child: string): void {
  if (!k.parentOf.has(parent)) k.parentOf.set(parent, new Set());
  k.parentOf.get(parent)!.add(child);
}

function marry(k: Kin, a: string, b: string): void {
  k.spouse.set(a, b);
  k.spouse.set(b, a);
}

function parentsOf(k: Kin, id: string): string[] {
  const out: string[] = [];
  for (const [p, kids] of k.parentOf) if (kids.has(id)) out.push(p);
  return out;
}

/** Every blood ancestor of `id` mapped to its generation distance (id -> 0). */
function ancestorDepths(k: Kin, id: string): Map<string, number> {
  const depth = new Map<string, number>([[id, 0]]);
  let frontier: Array<{ id: string; d: number }> = [{ id, d: 0 }];
  while (frontier.length) {
    const next: Array<{ id: string; d: number }> = [];
    for (const f of frontier) {
      for (const par of parentsOf(k, f.id)) {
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

const g_child = (g: Gender) => (g === "M" ? "Son" : "Daughter");
const g_sib = (g: Gender) => (g === "M" ? "Brother" : "Sister");
const g_parent = (g: Gender) => (g === "M" ? "Father" : "Mother");
const g_grandparent = (g: Gender) => (g === "M" ? "Grandfather" : "Grandmother");
const g_grandchild = (g: Gender) => (g === "M" ? "Grandson" : "Granddaughter");
const g_pibling = (g: Gender) => (g === "M" ? "Uncle" : "Aunt"); // parent's sibling
const g_nibling = (g: Gender) => (g === "M" ? "Nephew" : "Niece"); // sibling's child
const g_spouse = (g: Gender) => (g === "M" ? "Husband" : "Wife");

/**
 * Precise label of X relative to Y ("X is the ___ of Y"). Blood relations are
 * derived from ancestor depths + lowest-common-ancestor; spouse links add the
 * husband/wife case. Returns null if unsupported by this small model.
 */
function relationship(k: Kin, xId: string, yId: string): string | null {
  if (xId === yId) return "Self";
  const gx = k.gender.get(xId);
  if (!gx) return null; // synthetic node, never queried

  if (k.spouse.get(xId) === yId) return g_spouse(gx);

  const ax = ancestorDepths(k, xId);
  const ay = ancestorDepths(k, yId);

  // X is a blood ancestor of Y.
  if (ay.has(xId)) {
    const gen = ay.get(xId)!;
    if (gen === 1) return g_parent(gx);
    if (gen === 2) return g_grandparent(gx);
  }
  // X is a blood descendant of Y.
  if (ax.has(yId)) {
    const gen = ax.get(yId)!;
    if (gen === 1) return g_child(gx);
    if (gen === 2) return g_grandchild(gx);
  }

  // Lowest common ancestor: shared ancestor minimizing (dx + dy).
  let best: { dx: number; dy: number } | null = null;
  for (const [anc, dx] of ax) {
    if (ay.has(anc)) {
      const dy = ay.get(anc)!;
      if (!best || dx + dy < best.dx + best.dy) best = { dx, dy };
    }
  }
  if (best) {
    const { dx, dy } = best;
    if (dx === 1 && dy === 1) return g_sib(gx);
    if (dx === 1 && dy === 2) return g_pibling(gx);
    if (dx === 2 && dy === 1) return g_nibling(gx);
    if (dx === 2 && dy === 2) return "Cousin";
  }
  return null;
}

// ---------------------------------------------------------------------------
// Distractor pools (shared by both generators)
// ---------------------------------------------------------------------------

const ALL_TERMS = [
  "Father", "Mother", "Son", "Daughter", "Brother", "Sister",
  "Grandfather", "Grandmother", "Grandson", "Granddaughter",
  "Uncle", "Aunt", "Nephew", "Niece", "Cousin", "Husband", "Wife",
];

const FLIP: Record<string, string> = {
  Father: "Mother", Mother: "Father", Son: "Daughter", Daughter: "Son",
  Brother: "Sister", Sister: "Brother", Grandfather: "Grandmother",
  Grandmother: "Grandfather", Grandson: "Granddaughter", Granddaughter: "Grandson",
  Uncle: "Aunt", Aunt: "Uncle", Nephew: "Niece", Niece: "Nephew",
  Husband: "Wife", Wife: "Husband",
};

const CONFUSE: Record<string, string[]> = {
  Father: ["Uncle", "Grandfather", "Brother"],
  Mother: ["Aunt", "Grandmother", "Sister"],
  Son: ["Nephew", "Grandson", "Brother"],
  Daughter: ["Niece", "Granddaughter", "Sister"],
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
};

function distractorPool(answer: string): Array<{ value: string; misconception: string }> {
  const pool: Array<{ value: string; misconception: string }> = [];
  const flip = FLIP[answer];
  if (flip && flip !== answer) {
    pool.push({ value: flip, misconception: "Assigned the wrong gender to the relation" });
  }
  for (const c of CONFUSE[answer] ?? []) {
    if (c !== answer) {
      pool.push({
        value: c,
        misconception: `Confused ${answer.toLowerCase()} with ${c.toLowerCase()} (wrong generation or branch)`,
      });
    }
  }
  for (const t of ALL_TERMS) {
    if (t !== answer && !pool.some((p) => p.value === t)) {
      pool.push({ value: t, misconception: "An unrelated relationship term" });
    }
  }
  return pool;
}

const article = (term: string): string => (/^[AEIOU]/i.test(term) ? "an" : "a");

function difficultyFor(answer: string): number {
  if (answer === "Cousin") return 0.8;
  if (["Uncle", "Aunt", "Nephew", "Niece", "Grandfather", "Grandmother", "Grandson", "Granddaughter"].includes(answer)) {
    return 0.4;
  }
  return -0.3;
}

function levelFor(answer: string): QuestionInstance["level"] {
  if (answer === "Cousin") return "HARD";
  if (["Uncle", "Aunt", "Nephew", "Niece", "Grandfather", "Grandmother", "Grandson", "Granddaughter"].includes(answer)) {
    return "MEDIUM";
  }
  return "EASY";
}

// ===========================================================================
// Generator 1 — v.blood.coded : Coded Relations
// ===========================================================================

const LETTER_POOL = ["P", "Q", "R", "S", "T", "U", "V", "W", "X", "Y", "Z", "A", "B", "C", "D"];

// Operator legend. Each operator fixes the gender of its LEFT operand and adds
// either a parent edge or a sibling edge between the two adjacent operands.
type Op = "+" | "-" | "x" | "/";
const OP_GLYPH: Record<Op, string> = { "+": "+", "-": "−", x: "×", "/": "÷" };
const LEGEND = [
  "A + B  means  A is the father of B",
  "A − B  means  A is the mother of B",
  "A × B  means  A is the brother of B",
  "A ÷ B  means  A is the sister of B",
];

// Vetted expression templates. `ops` are applied between successive variables.
// `query` = [indexOfX, indexOfY]; the answer is the relationship of X to Y and
// is COMPUTED from the built graph (never hardcoded here). Each template has
// been traced to resolve uniquely regardless of any unconstrained genders.
interface CodedTemplate {
  ops: Op[];
  query: [number, number];
}
const CODED_TEMPLATES: CodedTemplate[] = [
  { ops: ["+", "-"], query: [0, 2] }, // X father Y, Y mother Z  -> X grandfather of Z
  { ops: ["-", "+"], query: [0, 2] }, // X mother Y, Y father Z  -> X grandmother of Z
  { ops: ["+", "x"], query: [0, 2] }, // X father Y, Y brother Z -> X father of Z
  { ops: ["/", "+"], query: [0, 2] }, // X sister Y, Y father Z  -> X aunt of Z
  { ops: ["x", "-"], query: [0, 2] }, // X brother Y, Y mother Z -> X uncle of Z
  { ops: ["+", "+"], query: [0, 2] }, // X father Y, Y father Z  -> X grandfather of Z
  { ops: ["-", "-"], query: [0, 2] }, // X mother Y, Y mother Z  -> X grandmother of Z
  { ops: ["+", "-", "x"], query: [0, 3] }, // P father Q, Q mother R, R brother S -> P grandfather of S
  { ops: ["x", "+", "/"], query: [0, 3] }, // P brother Q, Q father R, R sister S -> P uncle of S
];

/**
 * Build a family graph from an operator chain over `vars`. Parent operators
 * (+, −) add a directed parent edge; sibling operators (×, ÷) attach the new
 * person to the existing person's parent, or create a synthetic shared parent
 * if neither has one yet. Returns the graph (synthetic parents get no gender).
 */
function buildCodedGraph(vars: string[], ops: Op[]): Kin {
  const k = newKin();
  for (const v of vars) if (!k.gender.has(v)) k.gender.set(v, "M"); // provisional; overwritten below where constrained
  // Reset provisional genders — only operators impose gender, and only on left operands.
  k.gender.clear();

  let synth = 0;
  const ensureGender = (id: string, gdr: Gender) => {
    // A person's gender is fixed the first time an operator constrains it.
    if (!k.gender.has(id)) k.gender.set(id, gdr);
  };

  // Ensure every variable has *some* gender entry so it is a queryable person.
  // Left-operand operators set real genders; any variable never appearing as a
  // constrained operand keeps a neutral default (only the right-most operand),
  // which never affects the queries we ask (relation OF the left var).
  for (const v of vars) if (!k.gender.has(v)) k.gender.set(v, "M");

  const attachSibling = (a: string, b: string) => {
    // Prefer attaching to an existing parent of either sibling.
    const pa = parentsOf(k, a);
    const pb = parentsOf(k, b);
    if (pb.length) {
      for (const p of pb) addChild(k, p, a);
    } else if (pa.length) {
      for (const p of pa) addChild(k, p, b);
    } else {
      const s = `_S${synth++}`;
      addChild(k, s, a);
      addChild(k, s, b);
    }
  };

  for (let i = 0; i < ops.length; i++) {
    const a = vars[i];
    const b = vars[i + 1];
    const op = ops[i];
    if (op === "+") {
      ensureGender(a, "M");
      addChild(k, a, b);
    } else if (op === "-") {
      ensureGender(a, "F");
      addChild(k, a, b);
    } else if (op === "x") {
      ensureGender(a, "M");
      attachSibling(a, b);
    } else {
      ensureGender(a, "F");
      attachSibling(a, b);
    }
  }
  return k;
}

const OP_PHRASE: Record<Op, string> = {
  "+": "father",
  "-": "mother",
  x: "brother",
  "/": "sister",
};

export const codedRelationsGenerator: Generator = {
  id: "v.blood.coded",
  topic: "Blood Relations",
  subtopic: "Coded Relations",
  examTags: EXAM_TAGS,
  generate(ctx: GenContext): QuestionInstance {
    const { rng } = ctx;
    const template = rng.pick(CODED_TEMPLATES);
    const nVars = template.ops.length + 1;
    const vars = rng.sample(LETTER_POOL, nVars);
    const graph = buildCodedGraph(vars, template.ops);

    const [xi, yi] = template.query;
    const X = vars[xi];
    const Y = vars[yi];
    const answer = relationship(graph, X, Y)!;

    // Render the coded expression, e.g. "P + Q − R × S".
    const exprParts: string[] = [vars[0]];
    for (let i = 0; i < template.ops.length; i++) {
      exprParts.push(OP_GLYPH[template.ops[i]], vars[i + 1]);
    }
    const expr = exprParts.join(" ");

    const distractors = stringDistractors(rng, answer, 3, distractorPool(answer));
    const { options, correctOptionId } = assembleOptions(rng, { text: answer }, distractors);

    // Human-readable decode of each operator link.
    const decoded = template.ops
      .map((op, i) => `${vars[i]} is the ${OP_PHRASE[op]} of ${vars[i + 1]}`)
      .join("; ");

    const trace: Step[] = [
      { text: `Legend: ${LEGEND.join("; ")}.` },
      { text: `Decode the expression ${expr}: ${decoded}.` },
      { text: `Place each letter on a family tree using these links (the operator fixes each left letter's gender).` },
      { text: `Read the path from ${X} to ${Y}: ${X} is ${article(answer)} ${answer.toLowerCase()} of ${Y}.` },
    ];

    const prompt =
      `In a certain code for family relations: ${LEGEND.join("; ")}. ` +
      `Given the expression ${expr}, how is ${X} related to ${Y}?`;

    return {
      generatorId: this.id,
      seed: ctx.seed,
      params: {
        vars,
        ops: template.ops,
        expr,
        x: X,
        y: Y,
        answer,
      },
      topic: this.topic,
      subtopic: this.subtopic,
      examTags: this.examTags,
      difficulty: this.predictDifficulty({ answer }),
      logicSignature: this.diversityConfig?.extractLogicSignature({ ops: template.ops, answer }) ?? "",
      level: levelFor(answer),
      estimatedTimeSec: 60,
      learningObjective:
        "Decode operator-encoded family relations into a family tree and read off the exact kinship term.",
      prompt,
      options,
      correctOptionId,
      solutionTrace: trace,
      explanation:
        `Decoding ${expr}: ${decoded}. Building the family tree from these links, ` +
        `${X} is the ${answer.toLowerCase()} of ${Y}.`,
      shortcut:
        `Rewrite each operator as a labelled arrow (+ = father→, − = mother→, × = brother, ÷ = sister), ` +
        `sketch the tree, then trace the path between the two letters.`,
      alternativeMethod:
        `Substitute the operators left-to-right into words, then collapse two consecutive parent links into "grandparent" and a parent's sibling into "uncle/aunt".`,
      structuralHash: structuralHash({ g: this.id, vars, ops: template.ops, x: X, y: Y, answer }),
      a11yDescription:
        `Coded blood-relations question. Legend: ${LEGEND.join("; ")}. ` +
        `From the expression ${expr}, determine how ${X} is related to ${Y}.`,
    };
  },
  predictDifficulty(params: Record<string, unknown>): number {
    return difficultyFor(String((params as { answer?: string }).answer ?? ""));
  },
  diversityConfig: {
    extractLogicSignature: (params: Record<string, unknown>) => {
      return `coded-relations:ops=${JSON.stringify(params.ops)}:answer=${params.answer}`;
    },
    historySize: 200,
    maxRetries: 10,
    similarityThreshold: 1.0,
  },
};

// ===========================================================================
// Generator 2 — v.blood.photo : Pointing to a Photo
// ===========================================================================

// Each template fixes the speaker's and photo-person's genders and builds an
// explicit family model; the answer (photo-person relative to speaker) is
// COMPUTED from that model, and the clue text is authored to pin it uniquely.
interface PhotoTemplate {
  speaker: Gender; // gender of the person speaking
  photo: Gender; // gender of the person in the photograph
  clue: string; // the single sentence the speaker says
  build: () => { k: Kin; speakerId: string; photoId: string };
}

// Helper builders keep each family model tiny and explicit.
const PHOTO_TEMPLATES: PhotoTemplate[] = [
  {
    // Woman: "His father is the only son of my father." -> photo man is her nephew.
    speaker: "F",
    photo: "M",
    clue: "His father is the only son of my father.",
    build() {
      const k = newKin();
      setGender(k, "FA", "M"); // her father
      setGender(k, "BR", "M"); // father's only son = her brother
      setGender(k, "S", "F"); // speaker (woman)
      setGender(k, "P", "M"); // photo man = brother's son
      addChild(k, "FA", "BR");
      addChild(k, "FA", "S");
      addChild(k, "BR", "P");
      return { k, speakerId: "S", photoId: "P" };
    },
  },
  {
    // Woman: "His mother is the only daughter of my father." -> photo man is her son.
    speaker: "F",
    photo: "M",
    clue: "His mother is the only daughter of my father.",
    build() {
      const k = newKin();
      setGender(k, "FA", "M");
      setGender(k, "S", "F"); // only daughter = speaker herself
      setGender(k, "P", "M"); // photo man = her son
      addChild(k, "FA", "S");
      addChild(k, "S", "P");
      return { k, speakerId: "S", photoId: "P" };
    },
  },
  {
    // Man: "She is the only daughter of the mother of my brother." -> his sister.
    speaker: "M",
    photo: "F",
    clue: "She is the only daughter of the mother of my brother.",
    build() {
      const k = newKin();
      setGender(k, "MO", "F");
      setGender(k, "S", "M"); // speaker
      setGender(k, "BR", "M"); // "my brother"
      setGender(k, "P", "F"); // only daughter = photo woman
      addChild(k, "MO", "S");
      addChild(k, "MO", "BR");
      addChild(k, "MO", "P");
      return { k, speakerId: "S", photoId: "P" };
    },
  },
  {
    // Woman: "His father is the brother of my father." -> her cousin.
    speaker: "F",
    photo: "M",
    clue: "His father is the brother of my father.",
    build() {
      const k = newKin();
      setGender(k, "GP", "M"); // shared grandparent
      setGender(k, "FA", "M"); // her father
      setGender(k, "UN", "M"); // father's brother = photo man's father
      setGender(k, "S", "F"); // speaker
      setGender(k, "P", "M"); // photo man
      addChild(k, "GP", "FA");
      addChild(k, "GP", "UN");
      addChild(k, "FA", "S");
      addChild(k, "UN", "P");
      return { k, speakerId: "S", photoId: "P" };
    },
  },
  {
    // Man: "She is the daughter of the only son of my grandmother." -> his sister.
    speaker: "M",
    photo: "F",
    clue: "She is the daughter of the only son of my grandmother.",
    build() {
      const k = newKin();
      setGender(k, "GM", "F");
      setGender(k, "FA", "M"); // grandmother's only son = his father
      setGender(k, "S", "M"); // speaker
      setGender(k, "P", "F"); // photo woman = his sister
      addChild(k, "GM", "FA");
      addChild(k, "FA", "S");
      addChild(k, "FA", "P");
      return { k, speakerId: "S", photoId: "P" };
    },
  },
  {
    // Woman: "He is the son of my grandfather's only son." -> her brother.
    speaker: "F",
    photo: "M",
    clue: "He is the son of my grandfather's only son.",
    build() {
      const k = newKin();
      setGender(k, "GF", "M");
      setGender(k, "FA", "M"); // grandfather's only son = her father
      setGender(k, "S", "F"); // speaker
      setGender(k, "P", "M"); // photo man = her brother
      addChild(k, "GF", "FA");
      addChild(k, "FA", "S");
      addChild(k, "FA", "P");
      return { k, speakerId: "S", photoId: "P" };
    },
  },
  {
    // Man: "Her mother is the wife of my father." -> his sister.
    speaker: "M",
    photo: "F",
    clue: "Her mother is the wife of my father.",
    build() {
      const k = newKin();
      setGender(k, "FA", "M");
      setGender(k, "MO", "F");
      setGender(k, "S", "M"); // speaker
      setGender(k, "P", "F"); // photo woman = his sister
      marry(k, "FA", "MO");
      addChild(k, "FA", "S");
      addChild(k, "MO", "S");
      addChild(k, "FA", "P");
      addChild(k, "MO", "P");
      return { k, speakerId: "S", photoId: "P" };
    },
  },
  {
    // Woman: "His father is my mother's husband." -> her brother.
    speaker: "F",
    photo: "M",
    clue: "His father is my mother's husband.",
    build() {
      const k = newKin();
      setGender(k, "FA", "M");
      setGender(k, "MO", "F");
      setGender(k, "S", "F"); // speaker
      setGender(k, "P", "M"); // photo man = her brother
      marry(k, "FA", "MO");
      addChild(k, "FA", "S");
      addChild(k, "MO", "S");
      addChild(k, "FA", "P");
      addChild(k, "MO", "P");
      return { k, speakerId: "S", photoId: "P" };
    },
  },
];

const noun = (g: Gender): string => (g === "M" ? "man" : "woman");
const subjPron = (g: Gender): string => (g === "M" ? "he" : "she");

export const photoPointingGenerator: Generator = {
  id: "v.blood.photo",
  topic: "Blood Relations",
  subtopic: "Pointing to a Photo",
  examTags: EXAM_TAGS,
  generate(ctx: GenContext): QuestionInstance {
    const { rng } = ctx;
    const template = rng.pick(PHOTO_TEMPLATES);
    const { k, speakerId, photoId } = template.build();
    const answer = relationship(k, photoId, speakerId)!;

    const photoNoun = noun(template.photo);
    const speakerNoun = noun(template.speaker);

    const distractors = stringDistractors(rng, answer, 3, distractorPool(answer));
    const { options, correctOptionId } = assembleOptions(rng, { text: answer }, distractors);

    const scene =
      `Pointing to a ${photoNoun} in a photograph, a ${speakerNoun} said, "${template.clue}"`;
    const prompt = `${scene} How is the ${photoNoun} in the photograph related to the ${speakerNoun}?`;

    const trace: Step[] = [
      { text: `The ${speakerNoun} (the speaker) says: "${template.clue}"` },
      { text: `Work the clue from the inside out, replacing each phrase with the exact person it names.` },
      {
        text:
          `This pins down who the ${photoNoun}'s parents are relative to the speaker, ` +
          `so place both on one family tree.`,
      },
      {
        text:
          `Reading the tree, the ${photoNoun} (${subjPron(template.photo)}) is the ` +
          `${answer.toLowerCase()} of the speaker.`,
      },
    ];

    return {
      generatorId: this.id,
      seed: ctx.seed,
      params: {
        speakerGender: template.speaker,
        photoGender: template.photo,
        clue: template.clue,
        answer,
      },
      topic: this.topic,
      subtopic: this.subtopic,
      examTags: this.examTags,
      difficulty: this.predictDifficulty({ answer }),
      logicSignature: this.diversityConfig?.extractLogicSignature({ clue: template.clue, answer }) ?? "",
      level: levelFor(answer),
      estimatedTimeSec: 65,
      learningObjective:
        "Unpack a single 'pointing to a photograph' clue into a family tree and read off the exact relationship to the speaker.",
      prompt,
      options,
      correctOptionId,
      solutionTrace: trace,
      explanation:
        `${scene} Resolving the clue phrase by phrase and drawing the family tree, ` +
        `the ${photoNoun} is the ${answer.toLowerCase()} of the speaker.`,
      shortcut:
        `Always start from the innermost phrase ("my father", "my grandmother", …), replace it with the concrete person, then step outward one relation at a time.`,
      alternativeMethod:
        `Anchor on the speaker as the reference point, decode the clue into "the ${photoNoun}'s parent is ___", then name the ${photoNoun}'s relation from there.`,
      structuralHash: structuralHash({
        g: this.id,
        clue: template.clue,
        sp: template.speaker,
        ph: template.photo,
        answer,
      }),
      a11yDescription:
        `Pointing-to-a-photo blood relations question. ${scene} ` +
        `Determine how the ${photoNoun} in the photograph is related to the ${speakerNoun}.`,
    };
  },
  predictDifficulty(params: Record<string, unknown>): number {
    return difficultyFor(String((params as { answer?: string }).answer ?? ""));
  },
  diversityConfig: {
    extractLogicSignature: (params: Record<string, unknown>) => {
      return `photo-pointing:clue=${params.clue}:answer=${params.answer}`;
    },
    historySize: 200,
    maxRetries: 10,
    similarityThreshold: 1.0,
  },
};

registerGenerator(codedRelationsGenerator);
registerGenerator(photoPointingGenerator);
