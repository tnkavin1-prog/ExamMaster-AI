// ============================================================================
// v.arithmetic.time_work — Time & Work (SSC/RRB arithmetic reasoning).
// ----------------------------------------------------------------------------
// Every problem is BACK-CONSTRUCTED from chosen integer parameters so the
// answer is always a clean whole number. Five problem families:
//
//   1. combined    — A & B together finish in N days; find combined time
//   2. efficiency  — A is k times as efficient as B; find A's time alone
//   3. individual  — A & B together finish in t days; A alone in a days; find B alone
//   4. alternate   — A & B work on alternate days; find total time
//   5. wageShare   — A & B together finish in N days; share wages by efficiency
//
// All rates (units/day) and total work (units) are integers. The correct answer
// is solved algebraically from the stated numbers and verified before emission.
// ============================================================================

import { registerGenerator } from "../../registry";
import { structuralHash } from "../../core/canonical";
import { assembleOptions, numericDistractors } from "../util";
import type { GenContext, Generator, QuestionInstance, Step } from "../../types";

const EXAM_TAGS = ["SSC CGL", "SSC CHSL", "SSC CPO", "RRB NTPC", "RRB Group D", "CPRI", "State PSC"];

const NAMES: ReadonlyArray<[string, string, string]> = [
  ["A", "B", "C"],
  ["P", "Q", "R"],
  ["X", "Y", "Z"],
  ["Ram", "Shyam", "Raju"],
  ["Ravi", "Sahil", "Karan"],
];

const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
const lcm = (a: number, b: number): number => (a * b) / gcd(a, b);

interface BuiltProblem {
  family: string;
  prompt: string;
  answer: number;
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
// Family 1: Combined work
// A does work in a days, B in b days. Together in how many days?
// Construction: pick a, b > 0, answer = lcm(a,b) / (a + b) — enforce integer.
// ---------------------------------------------------------------------------
function buildCombined(rng: GenContext["rng"]): BuiltProblem {
  const [nA, nB] = rng.pick(NAMES);
  let a = 0, b = 0, answer = 0;
  do {
    a = rng.int(3, 12);
    b = rng.weighted([a + 2, a + 4, a + 6, a + 8, a + 12], [3, 3, 2, 1, 1]);
    const work = lcm(a, b);
    answer = work / (work / a + work / b);
  } while (answer !== Math.floor(answer) || answer <= 0 || answer > 30);
  const work = lcm(a, b);
  const rateA = work / a;
  const rateB = work / b;

  const prompt = `${nA} can complete a piece of work in ${a} days, and ${nB} can complete the same work in ${b} days. How many days will they take working together?`;
  const trace: Step[] = [
    { text: `${nA}'s one-day work = 1/${a}, ${nB}'s one-day work = 1/${b}.` },
    { text: `Combined one-day work = 1/${a} + 1/${b} = ${rateA + rateB}/${work} = 1/${answer}.` },
    { text: `Total time = ${answer} days.` },
  ];

  return {
    family: "combined", prompt, answer,
    params: { family: "combined", a, b },
    distractorCandidates: [
      { value: a + b, misconception: "Added the days directly instead of taking harmonic mean" },
      { value: Math.round((a + b) / 2), misconception: "Averaged the days instead of computing work rates" },
      { value: Math.round((a * b) / (a + b)) + 1, misconception: "Off-by-one error in the formula" },
      { value: Math.max(1, Math.round((a * b) / (a + b)) - 1), misconception: "Off-by-one error in the formula" },
      { value: Math.min(a, b), misconception: "Used the faster person's time alone instead of combined" },
    ],
    trace, explanation: `${nA} does 1/${a} of the work per day, ${nB} does 1/${b}. Together they do ${rateA + rateB}/${work} = 1/${answer}, so the work is done in ${answer} days.`,
    shortcut: `Use the formula: time together = (a × b) / (a + b) = (${a} × ${b}) ÷ (${a} + ${b}) = ${answer}.`,
    alternativeMethod: `Let total work = LCM(${a}, ${b}) = ${work} units. ${nA}'s rate = ${rateA} units/day, ${nB}'s rate = ${rateB} units/day. Together: ${work} ÷ (${rateA} + ${rateB}) = ${answer}.`,
    learningObjective: "Compute combined work time using rates (1/a + 1/b = 1/t) rather than averaging days.",
    a11y: `Time and work problem. ${nA} takes ${a} days, ${nB} takes ${b} days alone. Find how many days together. Answer ${answer}.`,
  };
}

// ---------------------------------------------------------------------------
// Family 2: Efficiency ratio
// A is k times as efficient as B. Together they finish in t days. Find A's time alone.
// Construction: pick rateB, k, total_work, then derive t = W / (k·rateB + rateB).
// ---------------------------------------------------------------------------
function buildEfficiency(rng: GenContext["rng"]): BuiltProblem {
  const [nA, nB] = rng.pick(NAMES);
  let rateB = 0, k = 0, W = 0, t = 0, answer = 0;
  do {
    rateB = rng.int(1, 5);
    k = rng.int(2, 4);
    W = rng.weighted([24, 36, 48, 60, 72, 84, 96, 120], [2, 2, 3, 3, 2, 1, 1, 2]);
    t = W / (k * rateB + rateB);
    answer = W / (k * rateB);
  } while (t !== Math.floor(t) || answer !== Math.floor(answer) || t <= 0 || answer <= 0 || answer > 40);
  const rateA = k * rateB;

  const prompt = `${nA} is ${k} times as efficient as ${nB}. Together they finish a piece of work in ${t} days. In how many days can ${nA} alone complete the same work?`;
  const trace: Step[] = [
    { text: `Let ${nB}'s efficiency = 1 unit/day, so ${nA}'s efficiency = ${k} units/day.` },
    { text: `Combined efficiency = ${k} + 1 = ${rateA + rateB} units/day. In ${t} days, total work = ${rateA + rateB} × ${t} = ${W} units.` },
    { text: `${nA}'s time alone = total work ÷ ${nA}'s efficiency = ${W} ÷ ${rateA} = ${answer} days.` },
  ];

  return {
    family: "efficiency", prompt, answer,
    params: { family: "efficiency", k, t, W },
    distractorCandidates: [
      { value: Math.round(t / k), misconception: "Divided combined time by the efficiency ratio directly" },
      { value: t + k, misconception: "Added the ratio instead of using efficiency" },
      { value: Math.round((k * t) / (k + 1)), misconception: "Used formula incorrectly (numerator/denominator swapped)" },
      { value: t, misconception: "Gave the combined time as the individual time" },
      { value: answer + t, misconception: "Added the combined time on top" },
    ],
    trace, explanation: `With ${nA} being ${k} times as efficient, if total work is ${W} units, ${nA} does ${rateA} units/day, so ${nA} alone takes ${W} ÷ ${rateA} = ${answer} days.`,
    shortcut: `A's time alone = combined time × (k+1)/k = ${t} × (${k + 1})/${k} = ${answer}.`,
    alternativeMethod: `Let ${nA} take x days, ${nB} take ${k}x days (${k} times slower). Then 1/x + 1/(${k}x) = 1/${t} → x = ${answer}.`,
    learningObjective: "Relate efficiency ratio to individual work time using combined time as the bridge.",
    a11y: `Time and work problem. ${nA} is ${k} times as efficient as ${nB}. Together they finish in ${t} days. Find ${nA}'s time alone. Answer ${answer}.`,
  };
}

// ---------------------------------------------------------------------------
// Family 3: Individual time
// A & B together finish in t days. A alone in a days. Find B's time alone.
// Construction: pick a > t > 0, b = a*t/(a-t).
// ---------------------------------------------------------------------------
function buildIndividual(rng: GenContext["rng"]): BuiltProblem {
  const [nA, nB] = rng.pick(NAMES);
  let a = 0, t = 0, b = 0;
  do {
    a = rng.int(6, 30);
    t = rng.int(2, Math.max(5, a - 2));
    if (t >= a) continue;
    b = (a * t) / (a - t);
  } while (b !== Math.floor(b) || b <= 0 || b > 60);
  const W = lcm(a, b);

  const prompt = `${nA} and ${nB} together can complete a piece of work in ${t} days. If ${nA} alone takes ${a} days, how many days will ${nB} alone take to complete the same work?`;
  const trace: Step[] = [
    { text: `${nA}'s one-day work = 1/${a}, their combined one-day work = 1/${t}.` },
    { text: `${nB}'s one-day work = 1/${t} - 1/${a} = ${a - t}/${a * t} = 1/${b}.` },
    { text: `So ${nB} alone takes ${b} days.` },
  ];

  return {
    family: "individual", prompt, answer: b,
    params: { family: "individual", a, t, b },
    distractorCandidates: [
      { value: a - t, misconception: "Subtracted the days instead of using work rates" },
      { value: a + t, misconception: "Added the days instead of computing reciprocal difference" },
      { value: Math.floor((a * t) / (a + t)), misconception: "Used the combined-work formula incorrectly" },
      { value: a, misconception: "Gave ${nA}'s time instead of ${nB}'s" },
      { value: t, misconception: "Gave the combined time instead of ${nB}'s" },
    ],
    trace, explanation: `${nB}'s one-day work = 1/${t} − 1/${a} = ${a - t}/${a * t} = 1/${b}. Reversing gives ${b} days for ${nB} alone.`,
    shortcut: `B alone = (A × combined) / (A − combined) = (${a} × ${t}) ÷ (${a} − ${t}) = ${b}.`,
    alternativeMethod: `Let total work = LCM(${a}, ${b}) = ${W} units. Combined rate = ${W}/${t} units/day, ${nA}'s rate = ${W}/${a} units/day, so ${nB}'s rate = ${W}/${t} − ${W}/${a} = ${W}/${b} units/day → ${b} days.`,
    learningObjective: "Find an individual work time from combined time and one individual time using rate subtraction.",
    a11y: `Time and work problem. ${nA} and ${nB} together finish in ${t} days. ${nA} alone takes ${a} days. Find ${nB}'s time alone. Answer ${b}.`,
  };
}

// ---------------------------------------------------------------------------
// Family 4: Alternate days
// A & B work on alternate days, starting with A. Find total days to finish.
// Construction: pick a, b, compute answer.
// ---------------------------------------------------------------------------
function buildAlternate(rng: GenContext["rng"]): BuiltProblem {
  const [nA, nB] = rng.pick(NAMES);
  let a = 0, b = 0, answer = 0;
  do {
    a = rng.int(3, 10);
    b = rng.int(a + 3, a + 12);
    const rateA = 1 / a;
    const rateB = 1 / b;
    const pair = rateA + rateB;
    const pairs = Math.floor(1 / pair);
    const remaining = 1 - pairs * pair;
    if (remaining <= 0) continue;
    answer = remaining <= rateA ? 2 * pairs + 1 : 2 * pairs + 2;
  } while (a === b || answer <= 0 || answer > 30);
  const W = lcm(a, b);
  const rateA = W / a;
  const rateB = W / b;

  const prompt = `${nA} can complete a piece of work in ${a} days and ${nB} in ${b} days. They work on alternate days starting with ${nA}. How many days will they take to complete the work?`;
  const trace: Step[] = [
    { text: `${nA}'s one-day work = 1/${a}, ${nB}'s one-day work = 1/${b}. In 2 days they complete 1/${a} + 1/${b} = ${rateA + rateB}/${W} of the work.` },
    { text: `After ${2 * Math.floor(W / (rateA + rateB))} days, ${(rateA + rateB) * Math.floor(W / (rateA + rateB))}/${W} of the work is done.` },
    { text: `The remaining work is completed on day ${answer}, so total = ${answer} days.` },
  ];

  return {
    family: "alternate", prompt, answer,
    params: { family: "alternate", a, b },
    distractorCandidates: [
      { value: Math.floor((a + b) / 2), misconception: "Averaged the days" },
      { value: Math.floor((a * b) / (a + b)), misconception: "Gave the combined-work days instead of alternating" },
      { value: a, misconception: "Gave A's time alone" },
      { value: answer - 1, misconception: "Off by one in the alternating cycle count" },
      { value: answer + 1, misconception: "Off by one in the alternating cycle count" },
    ],
    trace, explanation: `On day 1 ${nA} does 1/${a}, day 2 ${nB} does 1/${b}, forming a 2-day cycle. After ${2 * Math.floor(W / (rateA + rateB))} days, the remaining fraction determines whether one extra day suffices → total ${answer} days.`,
    shortcut: `Find the 2-day work fraction and see how many full cycles fit, then check the leftover against A's single-day capacity.`,
    alternativeMethod: `Use LCM work = ${W} units. ${nA} does ${rateA} units/day, ${nB} does ${rateB} units/day. Assign days sequentially and track cumulative progress.`,
    learningObjective: "Calculate total time when two workers alternate days rather than working together each day.",
    a11y: `Time and work problem. ${nA} takes ${a} days, ${nB} takes ${b} days alone. They alternate starting with ${nA}. Find total days. Answer ${answer}.`,
  };
}

// ---------------------------------------------------------------------------
// Family 5: Wage share
// A & B together finish in N days; A alone takes a days. Find B's wage.
// Construction: pick total wages W, a, then b = a*N/(a-N). B's share = W * (N/a).
// ---------------------------------------------------------------------------
function buildWageShare(rng: GenContext["rng"]): BuiltProblem {
  const [nA, nB] = rng.pick(NAMES);
  let N = 0, a = 0, b = 0, totalWage = 0, answer = 0;
  do {
    a = rng.int(6, 24);
    N = rng.int(3, Math.max(6, a - 4));
    if (N >= a) continue;
    b = (a * N) / (a - N);
    totalWage = rng.weighted([1200, 1800, 2400, 3000, 3600, 4800], [1, 2, 3, 2, 1, 1]);
    answer = Math.round((totalWage * N) / a * 10) / 10;
  } while (b !== Math.floor(b) || b <= 0 || answer !== Math.floor(answer));
  const shareA = Math.round((totalWage / a) * N);

  const prompt = `${nA} and ${nB} together complete a piece of work in ${N} days and are paid ₹${totalWage}. If ${nA} alone takes ${a} days, how much should ${nB} receive?`;
  const trace: Step[] = [
    { text: `${nA}'s share ratio = days worked / days alone for A = ${N}/${a} of total.` },
    { text: `${nA}'s share = ${N}/${a} × ₹${totalWage} = ₹${answer}.` },
    { text: `${nB}'s share = ₹${totalWage} − ₹${answer} = ₹${totalWage - answer}. So ${nB} gets ₹${totalWage - answer}.` },
  ];

  const bShare = totalWage - answer;
  return {
    family: "wageShare", prompt, answer: bShare,
    params: { family: "wageShare", N, a, totalWage, bShare },
    distractorCandidates: [
      { value: totalWage - bShare, misconception: "Gave A's share instead of B's" },
      { value: Math.round(totalWage / 2), misconception: "Split the wage equally regardless of efficiency" },
      { value: Math.round(totalWage / a * N), misconception: "Computed A's share instead of B's" },
      { value: Math.round(totalWage * (a - N) / a), misconception: "Used wrong formula for B's share" },
      { value: totalWage, misconception: "Gave the total wage as one person's share" },
    ],
    trace, explanation: `${nA}'s contribution = ${N} out of ${a} days' worth = ${N}/${a} of total work, so ${nA}'s wage = ${N}/${a} × ₹${totalWage} = ₹${answer}. ${nB} receives the remainder = ₹${totalWage - answer}.`,
    shortcut: `B's share = Total × (1 − N/a) = ${totalWage} × (1 − ${N}/${a}) = ₹${bShare}.`,
    alternativeMethod: `Find rate ratio: A's rate = 1/${a}, A+B's combined = 1/${N}, so B's rate = 1/${N} − 1/${a}. Wages split by rate proportional to ${rateProportion(a, N)}.`,
    learningObjective: "Distribute wages between workers proportional to their work contribution.",
    a11y: `Time and work wage problem. ${nA} and ${nB} together finish in ${N} days and earn ₹${totalWage}. ${nA} alone takes ${a} days. Find ${nB}'s share. Answer ₹${bShare}.`,
  };
}

function rateProportion(a: number, N: number): string {
  const aRate = 1 / a;
  const bRate = 1 / N - 1 / a;
  const num = Math.round(bRate * 100);
  const den = Math.round(aRate * 100);
  const g = gcd(num, den);
  return `${num / g}:${den / g}`;
}

const BUILDERS: Array<(rng: GenContext["rng"]) => BuiltProblem> = [
  buildCombined,
  buildEfficiency,
  buildIndividual,
  buildAlternate,
  buildWageShare,
];

const FAMILY_WEIGHTS = [4, 3, 3, 2, 2];

export const timeWorkGenerator: Generator = {
  id: "v.arithmetic.time_work",
  topic: "Arithmetic Reasoning",
  subtopic: "Time & Work",
  examTags: EXAM_TAGS,

  generate(ctx: GenContext): QuestionInstance {
    const { rng } = ctx;
    const builder = rng.weighted(BUILDERS, FAMILY_WEIGHTS);
    const problem = builder(rng);

    const distractors = numericDistractors(
      rng,
      problem.answer,
      3,
      problem.distractorCandidates,
      { positiveOnly: true },
    );

    const { options, correctOptionId } = assembleOptions(rng, { text: String(problem.answer) }, distractors);

    return {
      generatorId: this.id,
      seed: ctx.seed,
      params: problem.params,
      topic: this.topic,
      subtopic: this.subtopic,
      examTags: this.examTags,
      difficulty: this.predictDifficulty(problem.params),
      logicSignature: this.diversityConfig?.extractLogicSignature(problem.params) ?? "",
      level: problem.family === "combined" ? "EASY" : problem.family === "individual" || problem.family === "efficiency" ? "MEDIUM" : "HARD",
      estimatedTimeSec: 40,
      learningObjective: problem.learningObjective,
      prompt: problem.prompt,
      options,
      correctOptionId,
      solutionTrace: problem.trace,
      explanation: problem.explanation,
      shortcut: problem.shortcut,
      alternativeMethod: problem.alternativeMethod,
      structuralHash: structuralHash({ g: this.id, ...problem.params }),
      a11yDescription: problem.a11y,
    };
  },

  predictDifficulty(params: Record<string, unknown>): number {
    const p = params as { family: string };
    if (p.family === "combined") return -0.3;
    if (p.family === "individual" || p.family === "efficiency") return 0.3;
    return 0.7;
  },
  diversityConfig: {
    extractLogicSignature: (params: Record<string, unknown>) => {
      return `time-work:family=${(params as { family: string }).family}`;
    },
    historySize: 200,
    maxRetries: 10,
    similarityThreshold: 1.0,
  },
};

registerGenerator(timeWorkGenerator);
