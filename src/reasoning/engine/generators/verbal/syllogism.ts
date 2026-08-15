// ============================================================================
// Verbal syllogism — two-premise categorical syllogisms with a PROVABLY
// correct answer.
// ----------------------------------------------------------------------------
// The validity of every candidate conclusion is decided by a FINITE-MODEL
// CHECKER, not by hand-coded mood/figure tables. Each of the three categories
// A, B, C partitions the universe into 2^3 = 8 region types (an element's
// membership signature in A, B, C). A categorical statement's truth depends
// ONLY on which region types are non-empty, so we enumerate all 2^8 = 256
// possible "non-empty region" worlds, keep those consistent with both premises
// (treating each named subject set as non-empty, per exam convention), and a
// conclusion is VALID iff it holds in EVERY surviving world. This is sound and
// complete for these statements, so the labeled answer is guaranteed correct.
// ============================================================================

import { registerGenerator } from "../../registry";
import { structuralHash } from "../../core/canonical";
import { assembleOptions, type AnswerSpec } from "../util";
import type { GenContext, Generator, QuestionInstance, Step } from "../../types";

const EXAM_TAGS = ["SSC CGL", "RRB NTPC", "IBPS PO", "CPRI", "State PSC"];

// ---------------------------------------------------------------------------
// Categorical statements & the finite-model checker
// ---------------------------------------------------------------------------

/** The four categorical forms. */
type Quant = "all" | "no" | "some" | "someNot";

/** A statement "<quant> SUBJ are PRED" over set indices (0=A,1=B,2=C). */
interface Statement {
  quant: Quant;
  subj: 0 | 1 | 2;
  pred: 0 | 1 | 2;
}

/**
 * A "world" is the set of non-empty region types. A region type is an integer
 * 0..7 whose bits are (bit0=inA, bit1=inB, bit2=inC). `mask` has bit r set iff
 * region r is non-empty. Categorical truth depends only on this mask.
 */
const inSet = (region: number, set: 0 | 1 | 2): boolean => ((region >> set) & 1) === 1;

/** Does a single statement hold in a world (given by `mask` of non-empty regions)? */
function holds(st: Statement, mask: number): boolean {
  switch (st.quant) {
    case "all": {
      // No element is in subj but not in pred.
      for (let r = 0; r < 8; r++) {
        if ((mask >> r) & 1) {
          if (inSet(r, st.subj) && !inSet(r, st.pred)) return false;
        }
      }
      return true;
    }
    case "no": {
      // No element is in both subj and pred.
      for (let r = 0; r < 8; r++) {
        if ((mask >> r) & 1) {
          if (inSet(r, st.subj) && inSet(r, st.pred)) return false;
        }
      }
      return true;
    }
    case "some": {
      // At least one element in both subj and pred.
      for (let r = 0; r < 8; r++) {
        if ((mask >> r) & 1) {
          if (inSet(r, st.subj) && inSet(r, st.pred)) return true;
        }
      }
      return false;
    }
    case "someNot": {
      // At least one element in subj but not pred.
      for (let r = 0; r < 8; r++) {
        if ((mask >> r) & 1) {
          if (inSet(r, st.subj) && !inSet(r, st.pred)) return true;
        }
      }
      return false;
    }
  }
}

/** Region r contributes to subject set `s` being non-empty. */
function setNonEmpty(mask: number, s: 0 | 1 | 2): boolean {
  for (let r = 0; r < 8; r++) {
    if ((mask >> r) & 1 && inSet(r, s)) return true;
  }
  return false;
}

/**
 * Enumerate all worlds (masks over 8 region types) consistent with the premises.
 * Exam convention: every NAMED subject set must be non-empty (no vacuous "All").
 * We require A, B, C each non-empty (they all appear across the two premises and
 * the conclusions), which matches how these questions are posed and graded.
 */
function consistentWorlds(premises: Statement[]): number[] {
  const out: number[] = [];
  for (let mask = 0; mask < 256; mask++) {
    if (!setNonEmpty(mask, 0) || !setNonEmpty(mask, 1) || !setNonEmpty(mask, 2)) continue;
    let ok = true;
    for (const p of premises) {
      if (!holds(p, mask)) {
        ok = false;
        break;
      }
    }
    if (ok) out.push(mask);
  }
  return out;
}

/** A conclusion is VALID iff it holds in every world consistent with the premises. */
function isValid(conclusion: Statement, worlds: number[]): boolean {
  if (worlds.length === 0) return false; // unsatisfiable premises ⇒ not a sound base
  for (const w of worlds) {
    if (!holds(conclusion, w)) return false;
  }
  return true;
}

// ---------------------------------------------------------------------------
// Rendering helpers
// ---------------------------------------------------------------------------

const WORDS = ["cats", "dogs", "animals", "birds", "trees", "flowers", "books", "pens", "doctors", "women"];

function renderStatement(st: Statement, names: string[]): string {
  const s = names[st.subj];
  const p = names[st.pred];
  switch (st.quant) {
    case "all":
      return `All ${s} are ${p}`;
    case "no":
      return `No ${s} are ${p}`;
    case "some":
      return `Some ${s} are ${p}`;
    case "someNot":
      return `Some ${s} are not ${p}`;
  }
}

// ---------------------------------------------------------------------------
// Premise bank — each entry uses sets A(0), B(1), C(2). Designed so the
// resulting answer distribution covers all five MCQ option families.
// ---------------------------------------------------------------------------

/** A premise pair always relates A↔B and B↔C (the classic middle-term B). */
function buildPremisePair(rng: GenContext["rng"]): [Statement, Statement] {
  // First premise relates A and B; second relates B and C. Orientation (which
  // is subject) is also randomized to widen variety.
  const q1 = rng.pick<Quant>(["all", "no", "some", "someNot"]);
  const q2 = rng.pick<Quant>(["all", "no", "some", "someNot"]);
  // Keep B as the shared middle term so conclusions about A & C are meaningful.
  const p1: Statement =
    q1 === "all" || q1 === "no"
      ? { quant: q1, subj: 0, pred: 1 } // All/No A are B (universal: A as subject)
      : rng.bool()
        ? { quant: q1, subj: 0, pred: 1 }
        : { quant: q1, subj: 1, pred: 0 };
  const p2: Statement =
    q2 === "all" || q2 === "no"
      ? { quant: q2, subj: 1, pred: 2 } // All/No B are C
      : rng.bool()
        ? { quant: q2, subj: 1, pred: 2 }
        : { quant: q2, subj: 2, pred: 1 };
  return [p1, p2];
}

/** Candidate conclusions about A & C (both orientations of each quantifier). */
function candidateConclusions(rng: GenContext["rng"]): Statement[] {
  const forms: Statement[] = [
    { quant: "all", subj: 0, pred: 2 }, // All A are C
    { quant: "all", subj: 2, pred: 0 }, // All C are A
    { quant: "no", subj: 0, pred: 2 }, // No A are C
    { quant: "some", subj: 0, pred: 2 }, // Some A are C
    { quant: "someNot", subj: 0, pred: 2 }, // Some A are not C
    { quant: "someNot", subj: 2, pred: 0 }, // Some C are not A
  ];
  return rng.shuffle(forms);
}

// ---------------------------------------------------------------------------
// MCQ option text from the validity vector of the two chosen conclusions
// ---------------------------------------------------------------------------

interface FollowOption {
  text: string;
  /** Predicate over [validI, validII] deciding if this option is the truth. */
  matches: (vI: boolean, vII: boolean) => boolean;
  misconception?: string;
}

const FOLLOW_OPTIONS: FollowOption[] = [
  { text: "Only conclusion I follows", matches: (a, b) => a && !b, misconception: "Validated only conclusion I" },
  { text: "Only conclusion II follows", matches: (a, b) => !a && b, misconception: "Validated only conclusion II" },
  { text: "Both I and II follow", matches: (a, b) => a && b, misconception: "Assumed both conclusions are valid" },
  {
    text: "Neither I nor II follows",
    matches: (a, b) => !a && !b,
    misconception: "Assumed no conclusion can be drawn",
  },
];

// ---------------------------------------------------------------------------
// Generator
// ---------------------------------------------------------------------------

export const syllogismGenerator: Generator = {
  id: "v.syllogism",
  topic: "Syllogism",
  subtopic: "Two-Premise Syllogism",
  examTags: EXAM_TAGS,
  generate(ctx: GenContext): QuestionInstance {
    const { rng } = ctx;

    // Choose three DISTINCT category words for A, B, C.
    const names = rng.sample(WORDS, 3);

    // Build premises and re-draw until they admit at least one consistent world
    // (so the syllogism is non-degenerate). Bounded retry keeps determinism.
    let premises: [Statement, Statement] = buildPremisePair(rng);
    let worlds = consistentWorlds(premises);
    let guard = 0;
    while (worlds.length === 0 && guard < 40) {
      premises = buildPremisePair(rng);
      worlds = consistentWorlds(premises);
      guard++;
    }
    if (worlds.length === 0) {
      // Deterministic safe fallback: "All A are B" + "All B are C" is always
      // satisfiable with A,B,C non-empty.
      premises = [
        { quant: "all", subj: 0, pred: 1 },
        { quant: "all", subj: 1, pred: 2 },
      ];
      worlds = consistentWorlds(premises);
    }

    // Pick two distinct candidate conclusions about A & C.
    const cands = candidateConclusions(rng);
    const concI = cands[0];
    const concII = cands[1];

    // DECIDE validity with the finite-model checker.
    const validI = isValid(concI, worlds);
    const validII = isValid(concII, worlds);

    // The correct MCQ option follows directly from the validity vector.
    const correctFollow = FOLLOW_OPTIONS.find((o) => o.matches(validI, validII));
    // Exactly one of the four families always matches (they partition the cases).
    const correct: AnswerSpec = { text: (correctFollow ?? FOLLOW_OPTIONS[3]).text };
    const distractors: AnswerSpec[] = FOLLOW_OPTIONS.filter(
      (o) => o.text !== (correctFollow ?? FOLLOW_OPTIONS[3]).text,
    ).map((o) => ({ text: o.text, misconception: o.misconception }));

    const { options, correctOptionId } = assembleOptions(rng, correct, distractors);

    const premiseText = premises.map((p) => renderStatement(p, names));
    const concText = [renderStatement(concI, names), renderStatement(concII, names)];

    const prompt =
      `In the question below are two statements followed by two conclusions. ` +
      `Taking the two statements to be true even if they seem to be at variance with ` +
      `commonly known facts, decide which of the conclusions logically follows.\n\n` +
      `Statements:\n1. ${premiseText[0]}.\n2. ${premiseText[1]}.\n\n` +
      `Conclusions:\nI. ${concText[0]}.\nII. ${concText[1]}.\n\n` +
      `Which conclusion(s) follow?`;

    // Build a Venn-style trace describing the consistent-world reasoning.
    const trace: Step[] = [
      {
        text: `Draw three overlapping circles for ${names[0]} (A), ${names[1]} (B) and ${names[2]} (C), and shade them so that both statements hold: "${premiseText[0]}" and "${premiseText[1]}".`,
      },
      {
        text: `Test Conclusion I — "${concText[0]}". ${validI ? `It is true in EVERY arrangement of the circles that satisfies the statements, so it FOLLOWS.` : `There is at least one valid arrangement of the circles in which it is false, so it does NOT follow.`}`,
      },
      {
        text: `Test Conclusion II — "${concText[1]}". ${validII ? `It holds in every consistent arrangement, so it FOLLOWS.` : `A consistent arrangement makes it false, so it does NOT follow.`}`,
      },
      {
        text: `Combining the two checks: ${(correctFollow ?? FOLLOW_OPTIONS[3]).text.toLowerCase()}.`,
      },
    ];

    const explanation =
      `A conclusion follows only if it is true in every possible Venn arrangement of ${names[0]}, ${names[1]} and ${names[2]} that is consistent with both statements. ` +
      `Conclusion I "${concText[0]}" ${validI ? "is forced by the statements" : "can be made false by some valid arrangement"}, and ` +
      `Conclusion II "${concText[1]}" ${validII ? "is forced by the statements" : "can be made false by some valid arrangement"}. ` +
      `Therefore: ${(correctFollow ?? FOLLOW_OPTIONS[3]).text.toLowerCase()}.`;

    const params = {
      names,
      premises,
      conclusions: [concI, concII],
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
      difficulty: this.predictDifficulty({ premises, validI, validII }),
      level: validI === validII ? "MEDIUM" : "HARD",
      estimatedTimeSec: 70,
      learningObjective:
        "Decide which categorical conclusions necessarily follow from two given premises using Venn-diagram reasoning.",
      prompt,
      options,
      correctOptionId,
      solutionTrace: trace,
      explanation,
      shortcut:
        "Try to DISPROVE each conclusion: if you can draw even one valid Venn diagram of the statements where the conclusion is false, it does not follow. A 'Some' conclusion needs a guaranteed overlap; a universal ('All'/'No') needs the relation forced in every diagram.",
      alternativeMethod:
        "Use the rules of syllogism: from two universal affirmatives ('All') you may chain a universal; any 'Some'/'No' premise restricts what can be concluded. Cross-check by the Venn-diagram disproof method.",
      logicSignature: this.diversityConfig?.extractLogicSignature(params) ?? "",
            structuralHash: structuralHash({
        g: this.id,
        names,
        premises,
        conclusions: [concI, concII],
        validI,
        validII,
      }),
      a11yDescription:
        `Syllogism question. Two statements: ${premiseText[0]}; ${premiseText[1]}. ` +
        `Two conclusions: I. ${concText[0]}; II. ${concText[1]}. ` +
        `Choose which conclusion or conclusions logically follow.`,
    };
  },
  predictDifficulty(params: Record<string, unknown>): number {
    const p = params as { validI?: boolean; validII?: boolean; premises?: Statement[] };
    const prem = p.premises ?? [];
    // Particular premises ("some"/"some not") make the diagrams harder to picture.
    const hasParticular = prem.some((s) => s.quant === "some" || s.quant === "someNot");
    // A split verdict (one follows, one does not) is the trickiest to get right.
    const split = p.validI !== p.validII;
    let b = 0.3;
    if (hasParticular) b += 0.4;
    if (split) b += 0.3;
    return Math.min(b, 1.5);
  },
  diversityConfig: {
    extractLogicSignature: (params: Record<string, unknown>) => {
      return `syllogism:${JSON.stringify(params)}`;
    },
    historySize: 200,
    maxRetries: 10,
    similarityThreshold: 1.0,
  },
};

registerGenerator(syllogismGenerator);
