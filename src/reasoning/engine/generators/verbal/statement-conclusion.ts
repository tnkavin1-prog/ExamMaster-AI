// ============================================================================
// Verbal statement & conclusion — "which conclusion follows" with a PROVABLY
// correct answer.
// ----------------------------------------------------------------------------
// Correctness is decided by a FINITE-MODEL / TRUTH-TABLE checker, never by
// intuition or real-world knowledge. A conclusion is labeled as "following" iff
// it is true in EVERY model consistent with the statements (sound & complete for
// the constrained templates used here). Two independent statement families:
//
//   • CATEGORICAL: All / No / Some facts about three categories A(0), B(1),
//     C(2). Each element's membership signature in (A,B,C) picks one of 8 region
//     types; a categorical statement's truth depends only on which region types
//     are non-empty, so we enumerate all 2^8 = 256 "non-empty region" worlds
//     (requiring every named set non-empty, per exam convention), keep those
//     consistent with the statements, and a conclusion FOLLOWS iff it holds in
//     all of them. (Same method as v.syllogism.)
//
//   • PROPOSITIONAL: A tiny "If P then Q" template over up to 3 boolean atoms
//     P, Q, R. We enumerate all 2^n truth assignments, keep those satisfying
//     every statement, and a conclusion FOLLOWS iff it is true in all of them.
//
// Only logically forced conclusions are labeled; the MCQ family is read straight
// off the [validI, validII] vector, so the labeled answer is guaranteed correct
// and the three distractors are genuinely wrong.
// ============================================================================

import { registerGenerator } from "../../registry";
import { structuralHash } from "../../core/canonical";
import { assembleOptions, type AnswerSpec } from "../util";
import type { GenContext, Generator, QuestionInstance, Step } from "../../types";

const EXAM_TAGS = ["SSC CGL", "SSC CHSL", "RRB NTPC", "IBPS PO", "CPRI", "State PSC"];

// ===========================================================================
// CATEGORICAL family — finite-model checker over region masks (0..255).
// ===========================================================================

type Quant = "all" | "no" | "some";

/** A statement "<quant> SUBJ are PRED" over set indices (0=A,1=B,2=C). */
interface CatStatement {
  quant: Quant;
  subj: 0 | 1 | 2;
  pred: 0 | 1 | 2;
}

const inSet = (region: number, set: 0 | 1 | 2): boolean => ((region >> set) & 1) === 1;

/** Does a single categorical statement hold in a world (mask of non-empty regions)? */
function catHolds(st: CatStatement, mask: number): boolean {
  switch (st.quant) {
    case "all": {
      // No element is in subj but not in pred.
      for (let r = 0; r < 8; r++) {
        if ((mask >> r) & 1 && inSet(r, st.subj) && !inSet(r, st.pred)) return false;
      }
      return true;
    }
    case "no": {
      // No element is in both subj and pred.
      for (let r = 0; r < 8; r++) {
        if ((mask >> r) & 1 && inSet(r, st.subj) && inSet(r, st.pred)) return false;
      }
      return true;
    }
    case "some": {
      // At least one element in both subj and pred.
      for (let r = 0; r < 8; r++) {
        if ((mask >> r) & 1 && inSet(r, st.subj) && inSet(r, st.pred)) return true;
      }
      return false;
    }
  }
}

/** Is set `s` non-empty in this world? */
function setNonEmpty(mask: number, s: 0 | 1 | 2): boolean {
  for (let r = 0; r < 8; r++) {
    if ((mask >> r) & 1 && inSet(r, s)) return true;
  }
  return false;
}

/**
 * Enumerate all worlds (masks over 8 region types) consistent with the
 * statements. Exam convention: every NAMED category must be non-empty.
 */
function catWorlds(statements: CatStatement[]): number[] {
  const out: number[] = [];
  for (let mask = 1; mask < 256; mask++) {
    if (!setNonEmpty(mask, 0) || !setNonEmpty(mask, 1) || !setNonEmpty(mask, 2)) continue;
    let ok = true;
    for (const s of statements) {
      if (!catHolds(s, mask)) {
        ok = false;
        break;
      }
    }
    if (ok) out.push(mask);
  }
  return out;
}

/** A conclusion FOLLOWS iff it holds in every consistent world. */
function catValid(conclusion: CatStatement, worlds: number[]): boolean {
  if (worlds.length === 0) return false; // unsatisfiable base ⇒ nothing sound to draw
  for (const w of worlds) {
    if (!catHolds(conclusion, w)) return false;
  }
  return true;
}

const CAT_WORDS = ["cats", "dogs", "animals", "birds", "trees", "flowers", "books", "pens", "doctors", "engineers"];

function renderCat(st: CatStatement, names: string[]): string {
  const s = names[st.subj];
  const p = names[st.pred];
  switch (st.quant) {
    case "all":
      return `All ${s} are ${p}`;
    case "no":
      return `No ${s} are ${p}`;
    case "some":
      return `Some ${s} are ${p}`;
  }
}

/**
 * Build a categorical statement pair (A↔B, B↔C middle term B) plus two candidate
 * conclusions about A & C. Returns rendered text + validity of each conclusion.
 */
function buildCategorical(rng: GenContext["rng"]): {
  statementText: string[];
  concText: string[];
  validI: boolean;
  validII: boolean;
  spec: {
    names: string[];
    statements: CatStatement[];
    conclusions: CatStatement[];
    validI: boolean;
    validII: boolean;
  };
  particular: boolean;
} {
  const names = rng.sample(CAT_WORDS, 3);

  const buildPair = (): [CatStatement, CatStatement] => {
    const q1 = rng.pick<Quant>(["all", "no", "some"]);
    const q2 = rng.pick<Quant>(["all", "no", "some"]);
    const p1: CatStatement =
      q1 === "some" && rng.bool() ? { quant: q1, subj: 1, pred: 0 } : { quant: q1, subj: 0, pred: 1 };
    const p2: CatStatement =
      q2 === "some" && rng.bool() ? { quant: q2, subj: 2, pred: 1 } : { quant: q2, subj: 1, pred: 2 };
    return [p1, p2];
  };

  let statements: [CatStatement, CatStatement] = buildPair();
  let worlds = catWorlds(statements);
  let guard = 0;
  while (worlds.length === 0 && guard < 40) {
    statements = buildPair();
    worlds = catWorlds(statements);
    guard++;
  }
  if (worlds.length === 0) {
    // Deterministic safe fallback (always satisfiable with A,B,C non-empty).
    statements = [
      { quant: "all", subj: 0, pred: 1 },
      { quant: "all", subj: 1, pred: 2 },
    ];
    worlds = catWorlds(statements);
  }

  const candForms: CatStatement[] = [
    { quant: "all", subj: 0, pred: 2 }, // All A are C
    { quant: "all", subj: 2, pred: 0 }, // All C are A
    { quant: "no", subj: 0, pred: 2 }, // No A are C
    { quant: "some", subj: 0, pred: 2 }, // Some A are C
    { quant: "some", subj: 2, pred: 0 }, // Some C are A
  ];
  const cands = rng.shuffle(candForms);
  const concI = cands[0];
  const concII = cands[1];

  const validI = catValid(concI, worlds);
  const validII = catValid(concII, worlds);

  return {
    statementText: statements.map((s) => renderCat(s, names)),
    concText: [renderCat(concI, names), renderCat(concII, names)],
    validI,
    validII,
    spec: { names, statements, conclusions: [concI, concII], validI, validII },
    particular: statements.some((s) => s.quant === "some"),
  };
}

// ===========================================================================
// PROPOSITIONAL family — truth-table checker over up to 3 boolean atoms.
// ===========================================================================

type PLit = { atom: number; neg: boolean }; // atom index into names, neg = "not"
// A propositional statement is a Horn-ish implication or a fact:
//   { kind: "imp"; ante: PLit; cons: PLit }  => (ante ⇒ cons)
//   { kind: "fact"; lit: PLit }              => lit is true
type PStatement =
  | { kind: "imp"; ante: PLit; cons: PLit }
  | { kind: "fact"; lit: PLit };

/** Evaluate a literal under an assignment (bit i of `asg` = atom i is true). */
const litTrue = (l: PLit, asg: number): boolean => {
  const v = ((asg >> l.atom) & 1) === 1;
  return l.neg ? !v : v;
};

function pHolds(st: PStatement, asg: number): boolean {
  if (st.kind === "fact") return litTrue(st.lit, asg);
  // implication: ante ⇒ cons  ≡  (!ante) || cons
  return !litTrue(st.ante, asg) || litTrue(st.cons, asg);
}

/** All assignments over `nAtoms` atoms consistent with every statement. */
function pWorlds(statements: PStatement[], nAtoms: number): number[] {
  const out: number[] = [];
  const total = 1 << nAtoms;
  for (let asg = 0; asg < total; asg++) {
    let ok = true;
    for (const s of statements) {
      if (!pHolds(s, asg)) {
        ok = false;
        break;
      }
    }
    if (ok) out.push(asg);
  }
  return out;
}

/** A conclusion (a literal) FOLLOWS iff true in every consistent assignment. */
function pValid(concl: PLit, worlds: number[]): boolean {
  if (worlds.length === 0) return false;
  for (const w of worlds) {
    if (!litTrue(concl, w)) return false;
  }
  return true;
}

// Human-readable propositions (present-tense clauses that compose with "not").
const PROP_CLAUSES = [
  "it rains",
  "the ground is wet",
  "the match is cancelled",
  "the road is closed",
  "the alarm rings",
  "the file is saved",
  "the light is on",
  "the door is locked",
];

function renderClause(name: string, neg: boolean): string {
  return neg ? negateClause(name) : name;
}

/** Turn "it rains" into "it does not rain", "the ground is wet" into "...is not wet". */
function negateClause(name: string): string {
  if (name.includes(" is ")) return name.replace(" is ", " is not ");
  if (name.includes(" are ")) return name.replace(" are ", " are not ");
  // verb clause like "it rains" / "the alarm rings"
  const words = name.split(" ");
  const subj = words.slice(0, words.length - 1).join(" ");
  const verb = words[words.length - 1];
  const base = verb.endsWith("s") ? verb.slice(0, -1) : verb;
  return `${subj} does not ${base}`;
}

function renderImp(ante: PLit, cons: PLit, names: string[]): string {
  return `If ${renderClause(names[ante.atom], ante.neg)}, then ${renderClause(names[cons.atom], cons.neg)}`;
}

function renderFact(lit: PLit, names: string[]): string {
  const c = renderClause(names[lit.atom], lit.neg);
  // Capitalize-agnostic: keep as a plain assertion.
  return c.charAt(0).toUpperCase() + c.slice(1);
}

function renderLit(lit: PLit, names: string[]): string {
  const c = renderClause(names[lit.atom], lit.neg);
  return c.charAt(0).toUpperCase() + c.slice(1);
}

/**
 * Build a propositional statement set and two candidate conclusions.
 * Templates (all VALID-by-construction to have a deterministic follow) mixed
 * with genuinely-invalid candidate conclusions so the answer varies.
 */
function buildPropositional(rng: GenContext["rng"]): {
  statementText: string[];
  concText: string[];
  validI: boolean;
  validII: boolean;
  spec: {
    names: string[];
    nAtoms: number;
    statements: PStatement[];
    conclusions: PLit[];
    validI: boolean;
    validII: boolean;
  };
} {
  const nAtoms = 3;
  const names = rng.sample(PROP_CLAUSES, nAtoms); // atoms 0(P),1(Q),2(R)

  const P = 0;
  const Q = 1;
  const R = 2;

  // Choose a chaining template: P⇒Q, Q⇒R, plus a fact about P or ¬R.
  // Then draw candidate conclusions from a bank; validity is DECIDED, not assumed.
  const statements: PStatement[] = [
    { kind: "imp", ante: { atom: P, neg: false }, cons: { atom: Q, neg: false } },
    { kind: "imp", ante: { atom: Q, neg: false }, cons: { atom: R, neg: false } },
  ];

  // A fact that drives inference: either assert P (modus ponens chain) or ¬R
  // (modus tollens chain). Randomize which.
  const factMode = rng.pick(["assertP", "denyR"] as const);
  if (factMode === "assertP") {
    statements.push({ kind: "fact", lit: { atom: P, neg: false } });
  } else {
    statements.push({ kind: "fact", lit: { atom: R, neg: true } });
  }

  const worlds = pWorlds(statements, nAtoms);

  // Candidate conclusion literals — a mix of forced and non-forced ones.
  const candLits: PLit[] = [
    { atom: R, neg: false }, // R
    { atom: R, neg: true }, // not R
    { atom: Q, neg: false }, // Q
    { atom: Q, neg: true }, // not Q
    { atom: P, neg: false }, // P
    { atom: P, neg: true }, // not P
  ];
  const cands = rng.shuffle(candLits);
  const concI = cands[0];
  const concII = cands[1];

  const validI = pValid(concI, worlds);
  const validII = pValid(concII, worlds);

  return {
    statementText: statements.map((s) =>
      s.kind === "imp" ? renderImp(s.ante, s.cons, names) : renderFact(s.lit, names),
    ),
    concText: [renderLit(concI, names), renderLit(concII, names)],
    validI,
    validII,
    spec: { names, nAtoms, statements, conclusions: [concI, concII], validI, validII },
  };
}

// ===========================================================================
// MCQ option families (read off the [validI, validII] vector).
// ===========================================================================

interface FollowOption {
  text: string;
  matches: (vI: boolean, vII: boolean) => boolean;
  misconception?: string;
}

const FOLLOW_OPTIONS: FollowOption[] = [
  { text: "Only conclusion I follows", matches: (a, b) => a && !b, misconception: "Validated only conclusion I" },
  { text: "Only conclusion II follows", matches: (a, b) => !a && b, misconception: "Validated only conclusion II" },
  { text: "Both I and II follow", matches: (a, b) => a && b, misconception: "Assumed both conclusions follow" },
  { text: "Neither I nor II follows", matches: (a, b) => !a && !b, misconception: "Assumed nothing can be concluded" },
];

// ===========================================================================
// Generator
// ===========================================================================

export const statementConclusionGenerator: Generator = {
  id: "v.statement-conclusion",
  topic: "Statement & Conclusion",
  subtopic: "Which Conclusion Follows",
  examTags: EXAM_TAGS,
  generate(ctx: GenContext): QuestionInstance {
    const { rng } = ctx;

    const family = rng.pick(["categorical", "propositional"] as const);
    const built = family === "categorical" ? buildCategorical(rng) : buildPropositional(rng);

    const { statementText, concText, validI, validII, spec } = built;

    const correctFollow = FOLLOW_OPTIONS.find((o) => o.matches(validI, validII)) ?? FOLLOW_OPTIONS[3];
    const correct: AnswerSpec = { text: correctFollow.text };
    const distractors: AnswerSpec[] = FOLLOW_OPTIONS.filter((o) => o.text !== correctFollow.text).map((o) => ({
      text: o.text,
      misconception: o.misconception,
    }));

    const { options, correctOptionId } = assembleOptions(rng, correct, distractors);

    const stmtLines = statementText.map((t, i) => `${i + 1}. ${t}.`).join("\n");
    const prompt =
      `In the question below are ${statementText.length} statements followed by two conclusions. ` +
      `Taking the given statements to be true even if they seem to be at variance with commonly known ` +
      `facts, decide which of the two conclusions logically follows from the statements.\n\n` +
      `Statements:\n${stmtLines}\n\n` +
      `Conclusions:\nI. ${concText[0]}.\nII. ${concText[1]}.\n\n` +
      `Which conclusion(s) follow?`;

    const trace: Step[] = [
      {
        text:
          family === "categorical"
            ? `Represent the statements with overlapping circles and consider EVERY arrangement consistent with them: "${statementText.join('" and "')}".`
            : `List every consistent true/false assignment of the simple facts, using only the given statements: "${statementText.join('" and "')}".`,
      },
      {
        text: `Test Conclusion I — "${concText[0]}". ${
          validI
            ? `It is true in EVERY consistent case, so it FOLLOWS.`
            : `There is at least one consistent case where it is false, so it does NOT follow.`
        }`,
      },
      {
        text: `Test Conclusion II — "${concText[1]}". ${
          validII
            ? `It is true in every consistent case, so it FOLLOWS.`
            : `A consistent case makes it false, so it does NOT follow.`
        }`,
      },
      {
        text: `Combining the two independent checks: ${correctFollow.text.toLowerCase()}.`,
      },
    ];

    const explanation =
      `A conclusion follows only if it is forced to be true in every situation consistent with the statements ` +
      `(no appeal to outside knowledge). ` +
      `Conclusion I "${concText[0]}" ${validI ? "is forced by the statements" : "can be false in some consistent situation"}, and ` +
      `Conclusion II "${concText[1]}" ${validII ? "is forced by the statements" : "can be false in some consistent situation"}. ` +
      `Therefore: ${correctFollow.text.toLowerCase()}.`;

    const hasParticular = "particular" in built && built.particular === true;
    const split = validI !== validII;

    const params = {
      family,
      ...spec,
      validI,
      validII,
    };
    return {
      generatorId: this.id,
      seed: ctx.seed,
      params,
      topic: this.topic,
      subtopic: this.subtopic,
      examTags: this.examTags,
      difficulty: this.predictDifficulty({ family, hasParticular, split }),
      level: split ? "HARD" : "MEDIUM",
      estimatedTimeSec: 70,
      learningObjective:
        "Decide which conclusions necessarily follow from given statements using strict deductive reasoning, ignoring outside knowledge.",
      prompt,
      options,
      correctOptionId,
      solutionTrace: trace,
      explanation,
      shortcut:
        "Try to DISPROVE each conclusion: if you can find even one situation that satisfies all the statements yet makes the conclusion false, it does not follow. Only conclusions with no counter-situation follow.",
      alternativeMethod:
        family === "categorical"
          ? "Draw the minimal and maximal Venn diagrams allowed by the statements; a conclusion follows only if it survives both extremes."
          : "Chain the implications (modus ponens / modus tollens) step by step from the given fact; a conclusion follows only if the chain forces it.",
      logicSignature: this.diversityConfig?.extractLogicSignature(params) ?? "",
      structuralHash: structuralHash({ g: this.id, family, ...spec }),
      a11yDescription:
        `Statement and conclusion question. Statements: ${statementText.join("; ")}. ` +
        `Conclusion I: ${concText[0]}. Conclusion II: ${concText[1]}. ` +
        `Choose which conclusion or conclusions logically follow.`,
    };
  },
  predictDifficulty(params: Record<string, unknown>): number {
    const p = params as { family?: string; hasParticular?: boolean; split?: boolean };
    let b = 0.3;
    if (p.family === "categorical") b += 0.2;
    if (p.hasParticular) b += 0.3;
    if (p.split) b += 0.3;
    return Math.min(b, 1.5);
  },
  diversityConfig: {
    extractLogicSignature: (params: Record<string, unknown>) => {
      return `statement-conclusion:${JSON.stringify(params)}`;
    },
    historySize: 200,
    maxRetries: 10,
    similarityThreshold: 1.0,
  },
};

registerGenerator(statementConclusionGenerator);
