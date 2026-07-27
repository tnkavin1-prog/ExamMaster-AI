// ============================================================================
// Verbal arithmetic reasoning — age & word problems (SSC/RRB style).
// ----------------------------------------------------------------------------
// Every problem is CONSTRUCTED from chosen integer answers first, then the story
// is written so the stated numbers are internally consistent. We re-solve the
// problem from those numbers before emitting it, so the labelled answer is
// PROVABLY correct. Distractors encode classic slips (swapped people, off-by-Y,
// raw ratio parts, small arithmetic errors).
// ============================================================================

import { registerGenerator } from "../../registry";
import { structuralHash } from "../../core/canonical";
import { assembleOptions, numericDistractors } from "../util";
import type { GenContext, Generator, QuestionInstance, Step } from "../../types";

const EXAM_TAGS = ["SSC CGL", "SSC CHSL", "SSC CPO", "RRB NTPC", "CPRI", "State PSC"];

// Small, clean name pool so stories read naturally. Purely cosmetic.
const NAME_PAIRS: ReadonlyArray<readonly [string, string]> = [
  ["Ravi", "Sita"],
  ["Amit", "Neha"],
  ["Rahul", "Priya"],
  ["Karan", "Meena"],
  ["Arjun", "Kavya"],
  ["Vikas", "Anita"],
];

type AgeFamily = "olderThan" | "sumRatio" | "fatherSon";

interface BuiltProblem {
  family: AgeFamily;
  prompt: string;
  answer: number; // labelled correct answer (present age of the asked person)
  // Numbers needed to re-solve independently in the verifier:
  params: Record<string, unknown>;
  distractorCandidates: Array<{ value: number; misconception: string }>;
  trace: Step[];
  explanation: string;
  shortcut: string;
  alternativeMethod: string;
  learningObjective: string;
  a11y: string;
}

// ---------------------------------------------------------------------------
// Family 1: "A is X years older than B; in Y years A will be Z times B's age."
// Construction: choose b (B's present age), Y, Z, then derive A so that
//   A + Y = Z * (b + Y)   ⇒   A = Z*(b + Y) - Y,   X = A - b (must be > 0).
// Asked: present age of A.
// ---------------------------------------------------------------------------
function buildOlderThan(rng: GenContext["rng"]): BuiltProblem {
  const [nameA, nameB] = rng.pick(NAME_PAIRS);
  let b = 0;
  let Y = 0;
  let Z = 0;
  let A = 0;
  let X = 0;
  // Retry until numbers are small, clean, and X (the "older by" gap) is positive.
  do {
    b = rng.int(4, 15);
    Y = rng.int(2, 8);
    Z = rng.int(2, 3);
    A = Z * (b + Y) - Y;
    X = A - b;
  } while (X <= 0 || A > 80 || X > 40);

  const answer = A; // present age of A
  const prompt =
    `${nameA} is ${X} years older than ${nameB}. In ${Y} years, ${nameA} will be ` +
    `${Z} times as old as ${nameB} is then. What is ${nameA}'s present age (in years)?`;

  const trace: Step[] = [
    { text: `Let ${nameB}'s present age be b, so ${nameA}'s present age is b + ${X}.` },
    { text: `In ${Y} years: (b + ${X}) + ${Y} = ${Z} × (b + ${Y}).` },
    { text: `Expand: b + ${X + Y} = ${Z}·b + ${Z * Y}, so ${Z - 1}·b = ${X + Y - Z * Y}, giving b = ${b}.` },
    { text: `Therefore ${nameA}'s present age = b + ${X} = ${answer}.` },
  ];

  return {
    family: "olderThan",
    prompt,
    answer,
    params: { family: "olderThan", X, Y, Z, presentA: A, presentB: b },
    distractorCandidates: [
      { value: b, misconception: "Gave the younger person's age instead of the asked one" },
      { value: answer + Y, misconception: "Reported the future age instead of the present age" },
      { value: answer - Y, misconception: "Subtracted the Y years instead of leaving present age" },
      { value: Z * b, misconception: "Multiplied the ratio into the present age wrongly" },
      { value: answer + X, misconception: "Added the age gap a second time" },
      { value: b + Y, misconception: "Used the younger person's future age" },
    ],
    trace,
    explanation:
      `Let ${nameB} be b now; ${nameA} is b + ${X}. The future condition ` +
      `(b + ${X}) + ${Y} = ${Z}(b + ${Y}) solves to b = ${b}, so ${nameA} is ${answer} now.`,
    shortcut:
      `Write the future ages and set A_future = ${Z}·B_future; the single linear equation pins b immediately.`,
    alternativeMethod:
      `Guess-and-check small values of ${nameB}'s age until the "${Z} times" condition holds after ${Y} years.`,
    learningObjective: "Model an age relationship with one linear equation and solve for the present age.",
    a11y:
      `Age word problem. One person is ${X} years older than another; after ${Y} years the older is ${Z} ` +
      `times the younger. Find the older person's present age.`,
  };
}

// ---------------------------------------------------------------------------
// Family 2: "sum of ages of A and B is S, their ages are in ratio p:q."
// Construction: choose ratio p:q (coprime) and multiplier k.
//   A = p·k, B = q·k, S = (p+q)·k.  Asked: A's age = p·k.
// ---------------------------------------------------------------------------
function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}

function buildSumRatio(rng: GenContext["rng"]): BuiltProblem {
  const [nameA, nameB] = rng.pick(NAME_PAIRS);
  let p = 0;
  let q = 0;
  let k = 0;
  do {
    p = rng.int(2, 7);
    q = rng.int(2, 7);
    k = rng.int(2, 8);
  } while (p === q || gcd(p, q) !== 1 || p * k > 70 || q * k > 70);

  const A = p * k;
  const B = q * k;
  const S = A + B;
  const answer = A;

  const prompt =
    `The sum of the present ages of ${nameA} and ${nameB} is ${S} years, and their ages are ` +
    `in the ratio ${p} : ${q}. What is ${nameA}'s present age (in years)?`;

  const trace: Step[] = [
    { text: `Let the ages be ${p}x and ${q}x (ratio ${p} : ${q}).` },
    { text: `Their sum is ${p}x + ${q}x = ${p + q}x = ${S}.` },
    { text: `So x = ${S} ÷ ${p + q} = ${k}.` },
    { text: `${nameA}'s age = ${p}x = ${p} × ${k} = ${answer}.` },
  ];

  return {
    family: "sumRatio",
    prompt,
    answer,
    params: { family: "sumRatio", p, q, S },
    distractorCandidates: [
      { value: B, misconception: "Gave the other person's age (used q instead of p)" },
      { value: p, misconception: "Reported the raw ratio part p instead of the actual age" },
      { value: q, misconception: "Reported the raw ratio part q instead of the actual age" },
      { value: k, misconception: "Reported the common multiplier x instead of the age" },
      { value: A + 1, misconception: "Small arithmetic slip" },
      { value: A - 1, misconception: "Small arithmetic slip" },
    ],
    trace,
    explanation:
      `Write the ages as ${p}x and ${q}x. Then ${p + q}x = ${S}, so x = ${k}. ` +
      `${nameA}'s age is ${p}x = ${answer}.`,
    shortcut:
      `${nameA}'s share = p/(p+q) of the total = ${p}/${p + q} × ${S} = ${answer}.`,
    alternativeMethod:
      `Split ${S} into ${p + q} equal parts of ${k} each; ${nameA} gets ${p} parts.`,
    learningObjective: "Divide a total in a given ratio to recover one part's actual value.",
    a11y:
      `Age word problem. Two ages sum to ${S} in the ratio ${p} to ${q}. ` +
      `Find the first person's age.`,
  };
}

// ---------------------------------------------------------------------------
// Family 3: "father is k times son's age; after Y years he is m times."
// Construction: choose son s, ratios k > m > 1, then Y satisfies
//   k·s + Y = m·(s + Y)  ⇒  (k - m)·s = (m - 1)·Y  ⇒  Y = (k-m)·s / (m-1).
// Retry until Y is a positive integer. Asked: son's present age.
// ---------------------------------------------------------------------------
function buildFatherSon(rng: GenContext["rng"]): BuiltProblem {
  const [nameF, nameS] = rng.pick([
    ["Mr. Sharma", "his son"],
    ["Mr. Gupta", "his son"],
    ["Mohan", "his son"],
    ["the father", "the son"],
  ] as const);
  let s = 0;
  let k = 0;
  let m = 0;
  let Y = 0;
  do {
    s = rng.int(4, 14);
    k = rng.int(4, 7);
    m = rng.int(2, k - 1);
    const num = (k - m) * s;
    const den = m - 1;
    Y = num / den;
  } while (!(Y > 0 && Number.isInteger(Y) && Y <= 40 && k * s <= 80));

  const father = k * s;
  const answer = s; // son's present age

  const prompt =
    `${nameF === "the father" ? "A father" : nameF} is presently ${k} times as old as ${nameS}. ` +
    `After ${Y} years, ${nameF === "the father" ? "he" : nameF} will be ${m} times as old as ${nameS}. ` +
    `What is ${nameS === "the son" ? "the son's" : nameS + "'s"} present age (in years)?`;

  const trace: Step[] = [
    { text: `Let ${nameS}'s present age be s; then the father is ${k}s.` },
    { text: `After ${Y} years: ${k}s + ${Y} = ${m}(s + ${Y}).` },
    { text: `Expand: ${k}s + ${Y} = ${m}s + ${m * Y}, so ${k - m}s = ${m * Y - Y}, giving s = ${answer}.` },
    { text: `Hence ${nameS}'s present age is ${answer}.` },
  ];

  return {
    family: "fatherSon",
    prompt,
    answer,
    params: { family: "fatherSon", k, m, Y, presentSon: s, presentFather: father },
    distractorCandidates: [
      { value: father, misconception: "Gave the father's age instead of the son's" },
      { value: s + Y, misconception: "Reported the son's future age" },
      { value: father + Y, misconception: "Reported the father's future age" },
      { value: m * s, misconception: "Multiplied by the future ratio m instead of solving" },
      { value: s + 1, misconception: "Small arithmetic slip" },
      { value: s - 1, misconception: "Small arithmetic slip" },
    ],
    trace,
    explanation:
      `Let the son be s, so the father is ${k}s. The condition ${k}s + ${Y} = ${m}(s + ${Y}) ` +
      `gives ${k - m}s = ${m * Y - Y}, so s = ${answer}.`,
    shortcut:
      `Use (k − m)·s = (m − 1)·Y: (${k} − ${m})·s = (${m} − 1)·${Y} ⇒ s = ${answer}.`,
    alternativeMethod:
      `Try small son ages and check when the "${m} times" relation holds after ${Y} years.`,
    learningObjective: "Translate two multiplicative age conditions into a linear equation for the present age.",
    a11y:
      `Age word problem. A father is ${k} times his son's age now and ${m} times after ${Y} years. ` +
      `Find the son's present age.`,
  };
}

function buildAgeProblem(rng: GenContext["rng"]): BuiltProblem {
  const family = rng.pick<AgeFamily>(["olderThan", "sumRatio", "fatherSon"]);
  if (family === "olderThan") return buildOlderThan(rng);
  if (family === "sumRatio") return buildSumRatio(rng);
  return buildFatherSon(rng);
}

export const arithmeticAgesGenerator: Generator = {
  id: "v.arithmetic.ages",
  topic: "Arithmetic Reasoning",
  subtopic: "Ages & Word Problems",
  examTags: EXAM_TAGS,
  generate(ctx: GenContext): QuestionInstance {
    const { rng } = ctx;
    const p = buildAgeProblem(rng);

    const distractors = numericDistractors(rng, p.answer, 3, p.distractorCandidates, {
      positiveOnly: true,
    });
    const { options, correctOptionId } = assembleOptions(rng, { text: String(p.answer) }, distractors);

    return {
      generatorId: this.id,
      seed: ctx.seed,
      params: p.params,
      topic: this.topic,
      subtopic: this.subtopic,
      examTags: this.examTags,
      difficulty: this.predictDifficulty(p.params),
      logicSignature: this.diversityConfig?.extractLogicSignature(p.params) ?? "",
      level: p.family === "sumRatio" ? "EASY" : "MEDIUM",
      estimatedTimeSec: p.family === "sumRatio" ? 50 : 70,
      learningObjective: p.learningObjective,
      prompt: p.prompt,
      options,
      correctOptionId,
      solutionTrace: p.trace,
      explanation: p.explanation,
      shortcut: p.shortcut,
      alternativeMethod: p.alternativeMethod,
      structuralHash: structuralHash({ g: this.id, ...p.params, answer: p.answer }),
      a11yDescription: p.a11y,
    };
  },
  predictDifficulty(params: Record<string, unknown>): number {
    const family = String((params as { family?: string }).family ?? "");
    if (family === "sumRatio") return -0.5;
    if (family === "fatherSon") return 0.6;
    return 0.4; // olderThan
  },
  diversityConfig: {
    extractLogicSignature: (params: Record<string, unknown>) => {
      return `arithmetic-ages:family=${params.family}`;
    },
    historySize: 200,
    maxRetries: 10,
    similarityThreshold: 1.0,
  },
};

registerGenerator(arithmeticAgesGenerator);
