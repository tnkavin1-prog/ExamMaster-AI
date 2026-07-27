// ============================================================================
// Verbal logic variations — possibility / either-or syllogisms and sun-shadow
// direction sense. Both answers are computed EXACTLY, so every instance is
// provably correct.
// ----------------------------------------------------------------------------
// 1. v.syllogism.possibility — two-premise categorical statements whose
//    conclusions are phrased as POSSIBILITIES ("Some A being C is a
//    possibility") or as complementary EITHER-OR pairs. Validity is decided by
//    the SAME finite-model enumerator used in syllogism.ts (re-implemented here
//    because those helpers are module-private): each of A, B, C partitions the
//    universe into 2^3 = 8 region types, a categorical statement's truth depends
//    only on which region types are non-empty, so we enumerate all 2^8 = 256
//    "non-empty region" worlds, keep those consistent with both premises (each
//    named set non-empty, per exam convention), and:
//      - a DEFINITE conclusion FOLLOWS iff it holds in EVERY consistent world;
//      - a POSSIBILITY conclusion HOLDS iff it holds in AT LEAST ONE consistent
//        world (i.e. it is consistent with the premises / not forced false).
//    For the either-or variant we use a CONTRADICTORY pair (e.g. "Some A are C"
//    vs "No A are C"): exactly one holds in every world, so their disjunction is
//    a tautology and "Either I or II follows" is provable whenever neither
//    conclusion individually follows.
//
// 2. v.direction.shadow — the morning sun in the EAST casts shadows toward the
//    WEST; the evening sun in the WEST casts shadows toward the EAST. Given the
//    time of day and which SIDE (left/right) a person's shadow falls on, the
//    facing direction is computed exactly by rotating the compass.
// ============================================================================

import { registerGenerator } from "../../registry";
import { structuralHash } from "../../core/canonical";
import { assembleOptions, stringDistractors, type AnswerSpec } from "../util";
import type { GenContext, Generator, QuestionInstance, Step } from "../../types";

const EXAM_TAGS = ["SSC CGL", "SSC CHSL", "RRB NTPC", "IBPS PO", "CPRI", "State PSC"];

// ===========================================================================
// 1. v.syllogism.possibility
// ===========================================================================

/** The four categorical forms. */
type Quant = "all" | "no" | "some" | "someNot";

/** A statement "<quant> SUBJ are PRED" over set indices (0=A, 1=B, 2=C). */
interface Statement {
  quant: Quant;
  subj: 0 | 1 | 2;
  pred: 0 | 1 | 2;
}

/** How a conclusion is interpreted when deciding whether it "follows". */
type Mode = "definite" | "possibility";

interface Conclusion extends Statement {
  mode: Mode;
}

// A "world" is the set of non-empty region types. A region type is an integer
// 0..7 whose bits are (bit0=inA, bit1=inB, bit2=inC). `mask` has bit r set iff
// region r is non-empty. Categorical truth depends only on this mask.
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

/** Is set `s` non-empty in this world? */
function setNonEmpty(mask: number, s: 0 | 1 | 2): boolean {
  for (let r = 0; r < 8; r++) {
    if ((mask >> r) & 1 && inSet(r, s)) return true;
  }
  return false;
}

/**
 * Enumerate all worlds (masks over 8 region types) consistent with the premises.
 * Exam convention: every NAMED set must be non-empty (no vacuous "All"). A, B, C
 * all appear across the premises and conclusions, so we require each non-empty.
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

/** A DEFINITE conclusion is VALID iff it holds in EVERY consistent world. */
function isValid(conclusion: Statement, worlds: number[]): boolean {
  if (worlds.length === 0) return false; // unsatisfiable premises ⇒ not a sound base
  for (const w of worlds) {
    if (!holds(conclusion, w)) return false;
  }
  return true;
}

/** A POSSIBILITY conclusion HOLDS iff it holds in AT LEAST ONE consistent world. */
function isPossible(conclusion: Statement, worlds: number[]): boolean {
  for (const w of worlds) {
    if (holds(conclusion, w)) return true;
  }
  return false;
}

/** Does a conclusion "follow", per its mode? */
function follows(c: Conclusion, worlds: number[]): boolean {
  return c.mode === "definite" ? isValid(c, worlds) : isPossible(c, worlds);
}

// --- rendering --------------------------------------------------------------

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

function renderConclusion(c: Conclusion, names: string[]): string {
  if (c.mode === "definite") return renderStatement(c, names);
  const s = names[c.subj];
  const p = names[c.pred];
  switch (c.quant) {
    case "all":
      return `All ${s} being ${p} is a possibility`;
    case "no":
      return `No ${s} being ${p} is a possibility`;
    case "some":
      return `Some ${s} being ${p} is a possibility`;
    case "someNot":
      return `Some ${s} not being ${p} is a possibility`;
  }
}

// --- premise construction (mirrors syllogism.ts: P1 A↔B, P2 B↔C) ------------

function buildPremisePair(rng: GenContext["rng"]): [Statement, Statement] {
  const q1 = rng.pick<Quant>(["all", "no", "some", "someNot"]);
  const q2 = rng.pick<Quant>(["all", "no", "some", "someNot"]);
  const p1: Statement =
    q1 === "all" || q1 === "no"
      ? { quant: q1, subj: 0, pred: 1 }
      : rng.bool()
        ? { quant: q1, subj: 0, pred: 1 }
        : { quant: q1, subj: 1, pred: 0 };
  const p2: Statement =
    q2 === "all" || q2 === "no"
      ? { quant: q2, subj: 1, pred: 2 }
      : rng.bool()
        ? { quant: q2, subj: 1, pred: 2 }
        : { quant: q2, subj: 2, pred: 1 };
  return [p1, p2];
}

// Possibility conclusions about A & C (both orientations, all quantifiers).
function possibilityCandidates(rng: GenContext["rng"]): Conclusion[] {
  const forms: Conclusion[] = [
    { quant: "some", subj: 0, pred: 2, mode: "possibility" },
    { quant: "some", subj: 2, pred: 0, mode: "possibility" },
    { quant: "all", subj: 0, pred: 2, mode: "possibility" },
    { quant: "all", subj: 2, pred: 0, mode: "possibility" },
    { quant: "no", subj: 0, pred: 2, mode: "possibility" },
    { quant: "someNot", subj: 0, pred: 2, mode: "possibility" },
  ];
  return rng.shuffle(forms);
}

// Contradictory pairs about A & C: exactly one holds in every world, so their
// disjunction is a tautology (⇒ provable "Either I or II follows").
function contradictoryPair(rng: GenContext["rng"]): [Conclusion, Conclusion] {
  const pairs: Array<[Statement, Statement]> = [
    [
      { quant: "some", subj: 0, pred: 2 },
      { quant: "no", subj: 0, pred: 2 },
    ],
    [
      { quant: "all", subj: 0, pred: 2 },
      { quant: "someNot", subj: 0, pred: 2 },
    ],
    [
      { quant: "some", subj: 2, pred: 0 },
      { quant: "no", subj: 2, pred: 0 },
    ],
    [
      { quant: "all", subj: 2, pred: 0 },
      { quant: "someNot", subj: 2, pred: 0 },
    ],
  ];
  const [a, b] = rng.pick(pairs);
  // Randomize which of the contradictory pair is presented as I vs II.
  const [x, y] = rng.bool() ? [a, b] : [b, a];
  return [
    { ...x, mode: "definite" },
    { ...y, mode: "definite" },
  ];
}

// --- verdict ----------------------------------------------------------------

const VERDICTS = {
  bothFollow: "Both I and II follow",
  onlyI: "Only conclusion I follows",
  onlyII: "Only conclusion II follows",
  either: "Either I or II follows",
  neither: "Neither conclusion follows",
} as const;

/** Total verdict function → exactly one MCQ label. */
function decideVerdict(fI: boolean, fII: boolean, eitherOrEligible: boolean): string {
  if (fI && fII) return VERDICTS.bothFollow;
  if (fI && !fII) return VERDICTS.onlyI;
  if (!fI && fII) return VERDICTS.onlyII;
  if (eitherOrEligible) return VERDICTS.either;
  return VERDICTS.neither;
}

const VERDICT_MISCONCEPTIONS: Record<string, string> = {
  [VERDICTS.bothFollow]: "Assumed both conclusions are established",
  [VERDICTS.onlyI]: "Validated only conclusion I",
  [VERDICTS.onlyII]: "Validated only conclusion II",
  [VERDICTS.either]: "Missed that the two conclusions are exhaustive alternatives",
  [VERDICTS.neither]: "Assumed nothing can be concluded",
};

export const syllogismPossibilityGenerator: Generator = {
  id: "v.syllogism.possibility",
  topic: "Syllogism",
  subtopic: "Possibility & Either-Or",
  examTags: EXAM_TAGS,
  generate(ctx: GenContext): QuestionInstance {
    const { rng } = ctx;

    const names = rng.sample(WORDS, 3);
    const variant: "possibility" | "eitherOr" = rng.bool() ? "possibility" : "eitherOr";

    // Build premises until they admit at least one consistent world.
    let premises: [Statement, Statement] = buildPremisePair(rng);
    let worlds = consistentWorlds(premises);
    let guard = 0;
    while (worlds.length === 0 && guard < 40) {
      premises = buildPremisePair(rng);
      worlds = consistentWorlds(premises);
      guard++;
    }
    if (worlds.length === 0) {
      premises = [
        { quant: "all", subj: 0, pred: 1 },
        { quant: "all", subj: 1, pred: 2 },
      ];
      worlds = consistentWorlds(premises);
    }

    // Choose the two conclusions per variant.
    let concI: Conclusion;
    let concII: Conclusion;
    let eitherOrEligible: boolean;
    if (variant === "possibility") {
      const cands = possibilityCandidates(rng);
      concI = cands[0];
      concII = cands[1];
      eitherOrEligible = false;
    } else {
      [concI, concII] = contradictoryPair(rng);
      eitherOrEligible = true;
    }

    // DECIDE with the finite-model checker.
    const fI = follows(concI, worlds);
    const fII = follows(concII, worlds);
    const verdict = decideVerdict(fI, fII, eitherOrEligible);

    // MCQ: correct verdict + 3 distractor labels (4 options total; the validator
    // requires exactly 4). Distractors are deterministically shuffled and sliced.
    const correct: AnswerSpec = { text: verdict };
    const distractors: AnswerSpec[] = rng
      .shuffle(
        Object.values(VERDICTS)
          .filter((label) => label !== verdict)
          .map((label) => ({ text: label, misconception: VERDICT_MISCONCEPTIONS[label] })),
      )
      .slice(0, 3);
    const { options, correctOptionId } = assembleOptions(rng, correct, distractors);

    const premiseText = premises.map((p) => renderStatement(p, names));
    const concText = [renderConclusion(concI, names), renderConclusion(concII, names)];

    const prompt =
      `In the question below are two statements followed by two conclusions. ` +
      `Taking the two statements to be true even if they seem to be at variance with ` +
      `commonly known facts, decide which of the conclusions logically follows.\n\n` +
      `Statements:\n1. ${premiseText[0]}.\n2. ${premiseText[1]}.\n\n` +
      `Conclusions:\nI. ${concText[0]}.\nII. ${concText[1]}.\n\n` +
      `Which conclusion(s) follow?`;

    const describeFollow = (c: Conclusion, f: boolean): string =>
      c.mode === "possibility"
        ? f
          ? `there is at least one valid arrangement of the circles in which it is true, so as a POSSIBILITY it holds`
          : `it is false in every valid arrangement, so even as a possibility it does NOT hold`
        : f
          ? `it is true in EVERY arrangement that satisfies the statements, so it FOLLOWS`
          : `there is at least one valid arrangement in which it is false, so it does NOT follow`;

    const trace: Step[] = [
      {
        text: `Draw three overlapping circles for ${names[0]} (A), ${names[1]} (B) and ${names[2]} (C), and shade them so that both statements hold: "${premiseText[0]}" and "${premiseText[1]}".`,
      },
      {
        text: `Test Conclusion I — "${concText[0]}". ${describeFollow(concI, fI)}.`,
      },
      {
        text: `Test Conclusion II — "${concText[1]}". ${describeFollow(concII, fII)}.`,
      },
      {
        text: eitherOrEligible && verdict === VERDICTS.either
          ? `The two conclusions are exhaustive opposites: in every valid arrangement exactly one of them is true, so their disjunction is guaranteed — ${verdict.toLowerCase()}.`
          : `Combining the two checks: ${verdict.toLowerCase()}.`,
      },
    ];

    const explanation =
      variant === "possibility"
        ? `A possibility conclusion holds if it is true in AT LEAST ONE Venn arrangement consistent with both statements. ` +
          `Conclusion I "${concText[0]}" ${fI ? "can be realised in some valid arrangement" : "is impossible under the statements"}, and ` +
          `Conclusion II "${concText[1]}" ${fII ? "can be realised in some valid arrangement" : "is impossible under the statements"}. ` +
          `Therefore: ${verdict.toLowerCase()}.`
        : `Conclusions I "${concText[0]}" and II "${concText[1]}" are logical opposites — in every Venn arrangement exactly one of them is true. ` +
          `Individually, I ${fI ? "is forced by the statements" : "can be made false"} and II ${fII ? "is forced by the statements" : "can be made false"}. ` +
          `Therefore: ${verdict.toLowerCase()}.`;

    const params = {
      variant,
      names,
      premises,
      conclusions: [
        { quant: concI.quant, subj: concI.subj, pred: concI.pred, mode: concI.mode },
        { quant: concII.quant, subj: concII.subj, pred: concII.pred, mode: concII.mode },
      ],
      fI,
      fII,
      eitherOrEligible,
      verdict,
    };
    return {
      generatorId: this.id,
      seed: ctx.seed,
      params,
      topic: this.topic,
      subtopic: this.subtopic,
      examTags: this.examTags,
      difficulty: this.predictDifficulty({ variant, premises, fI, fII }),
      level: fI !== fII ? "HARD" : "MEDIUM",
      estimatedTimeSec: 75,
      learningObjective:
        "Decide which possibility or either-or conclusions can be drawn from two premises using Venn-diagram (consistent-model) reasoning.",
      prompt,
      options,
      correctOptionId,
      solutionTrace: trace,
      explanation,
      shortcut:
        "For a POSSIBILITY conclusion, you only need ONE valid Venn diagram in which it is true. For an EITHER-OR pair, check that the two conclusions are exact opposites (e.g. 'Some A are C' vs 'No A are C'): if neither is forced on its own, their either-or must follow.",
      alternativeMethod:
        "List every arrangement of the three circles allowed by the statements. A definite conclusion needs to be true in ALL of them; a possibility conclusion needs to be true in AT LEAST ONE.",
      logicSignature: this.diversityConfig?.extractLogicSignature(params) ?? "",
      structuralHash: structuralHash({
        g: this.id,
        premises,
        conclusions: [concI, concII],
        verdict,
      }),
      a11yDescription:
        `Syllogism possibility question. Two statements: ${premiseText[0]}; ${premiseText[1]}. ` +
        `Two conclusions: I. ${concText[0]}; II. ${concText[1]}. ` +
        `Choose which conclusion or conclusions logically follow.`,
    };
  },
  predictDifficulty(params: Record<string, unknown>): number {
    const p = params as { variant?: string; fI?: boolean; fII?: boolean; premises?: Statement[] };
    const prem = p.premises ?? [];
    const hasParticular = prem.some((s) => s.quant === "some" || s.quant === "someNot");
    const split = p.fI !== p.fII;
    let b = 0.5;
    if (p.variant === "eitherOr") b += 0.2;
    if (hasParticular) b += 0.3;
    if (split) b += 0.3;
    return Math.min(b, 1.6);
  },
  diversityConfig: {
    extractLogicSignature: (params: Record<string, unknown>) => {
      return `syllogism-possibility:${JSON.stringify(params)}`;
    },
    historySize: 200,
    maxRetries: 10,
    similarityThreshold: 1.0,
  },
};

// ===========================================================================
// 2. v.direction.shadow
// ===========================================================================

// 4-point compass, clockwise. Facing index f: right of facing = f+1, left = f-1.
const CARDINALS = ["North", "East", "South", "West"] as const;
type Cardinal = (typeof CARDINALS)[number];
const mod = (n: number, m: number): number => ((n % m) + m) % m;

const NAMES = ["Rahul", "Priya", "Amit", "Sunita", "Ravi", "Meena", "Arjun", "Kavya", "Vikram", "Neha"];

type TimeOfDay = "morning" | "evening";
type Side = "left" | "right";

export const directionShadowGenerator: Generator = {
  id: "v.direction.shadow",
  topic: "Direction Sense",
  subtopic: "Sun & Shadow",
  examTags: EXAM_TAGS,
  generate(ctx: GenContext): QuestionInstance {
    const { rng } = ctx;

    const name = rng.pick(NAMES);
    const time: TimeOfDay = rng.bool() ? "morning" : "evening";
    const side: Side = rng.bool() ? "left" : "right";

    // Morning sun EAST ⇒ shadow toward WEST; evening sun WEST ⇒ shadow toward EAST.
    const sunDir: Cardinal = time === "morning" ? "East" : "West";
    const shadowDir: Cardinal = time === "morning" ? "West" : "East";
    const shadowIdx = CARDINALS.indexOf(shadowDir);

    // right: shadow = facing+1 ⇒ facing = shadow-1; left: shadow = facing-1 ⇒ facing = shadow+1.
    const facingIdx = side === "right" ? mod(shadowIdx - 1, 4) : mod(shadowIdx + 1, 4);
    const facing: Cardinal = CARDINALS[facingIdx];

    // Distractors: the three other cardinals, each a classic near-miss error.
    const candidates = [
      { value: CARDINALS[mod(facingIdx + 2, 4)], misconception: "Confused left and right (or the sun's side), landing on the opposite direction" },
      { value: shadowDir, misconception: "Named the shadow's direction instead of the facing direction" },
      { value: sunDir, misconception: "Named the sun's direction instead of the facing direction" },
      { value: CARDINALS[mod(facingIdx + 1, 4)], misconception: "Rotated the heading 90° the wrong way" },
      { value: CARDINALS[mod(facingIdx - 1, 4)], misconception: "Rotated the heading 90° the wrong way" },
    ];
    const distractors = stringDistractors(rng, facing, 3, candidates);
    const { options, correctOptionId } = assembleOptions(rng, { text: facing }, distractors);

    const sideWord = side === "left" ? "left" : "right";
    const prompt =
      `One ${time}, ${name} was out for a walk. The shadow of a pole fell exactly to ${name}'s ${sideWord}. ` +
      `In which direction is ${name} facing?`;

    const trace: Step[] = [
      {
        text: `In the ${time}, the sun is in the ${sunDir}. A shadow always falls on the side AWAY from the sun, so the shadow points toward the ${shadowDir}.`,
      },
      {
        text: `The shadow (pointing ${shadowDir}) is on ${name}'s ${sideWord}. So ${name}'s ${sideWord} hand points ${shadowDir}.`,
      },
      {
        text: `If the ${sideWord} points ${shadowDir}, then facing forward means turning 90° ${side === "right" ? "anticlockwise" : "clockwise"} from ${shadowDir}, which gives ${facing}. So ${name} is facing ${facing}.`,
      },
    ];

    const params = { name, time, sunDir, shadowDir, side, facing };
    return {
      generatorId: this.id,
      seed: ctx.seed,
      params,
      topic: this.topic,
      subtopic: this.subtopic,
      examTags: this.examTags,
      difficulty: this.predictDifficulty({ time }),
      level: "EASY",
      estimatedTimeSec: 35,
      learningObjective:
        "Use the sun's position (morning = East, evening = West) and the side a shadow falls on to work out the facing direction.",
      prompt,
      options,
      correctOptionId,
      solutionTrace: trace,
      explanation:
        `In the ${time} the sun is in the ${sunDir}, so shadows fall toward the ${shadowDir}. ` +
        `Since the shadow is on ${name}'s ${sideWord}, the ${sideWord} side points ${shadowDir}. ` +
        `A person whose ${sideWord} points ${shadowDir} is facing ${facing}.`,
      shortcut:
        "Fix the sun first (morning = East, evening = West); the shadow is the OPPOSITE direction. Then place that shadow on the stated hand and read off the direction the body faces.",
      alternativeMethod:
        "Number the directions clockwise (N=0, E=1, S=2, W=3). Shadow on the right ⇒ facing = shadow−1; shadow on the left ⇒ facing = shadow+1 (mod 4).",
      logicSignature: this.diversityConfig?.extractLogicSignature(params) ?? "",
      structuralHash: structuralHash({ g: this.id, time, side, facing }),
      a11yDescription:
        `Sun and shadow direction question. One ${time}, ${name}'s shadow falls to the ${sideWord}. ` +
        `Find which cardinal direction ${name} is facing.`,
    };
  },
  predictDifficulty(params: Record<string, unknown>): number {
    // Evening variant trips up students who default to the morning-sun rule.
    return (params as { time?: string }).time === "evening" ? -0.2 : -0.4;
  },
  diversityConfig: {
    extractLogicSignature: (params: Record<string, unknown>) => {
      return `direction-shadow:${JSON.stringify(params)}`;
    },
    historySize: 200,
    maxRetries: 10,
    similarityThreshold: 1.0,
  },
};

registerGenerator(syllogismPossibilityGenerator);
registerGenerator(directionShadowGenerator);
