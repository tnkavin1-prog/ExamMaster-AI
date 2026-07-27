// ============================================================================
// v.arithmetic.partnership — Partnership (SSC pattern).
// ----------------------------------------------------------------------------
// Types: simple (equal time), working-sleeping (different periods),
// time-weighted (different capitals and times), profit sharing ratio.
// ============================================================================

import { registerGenerator } from "../../registry";
import { structuralHash } from "../../core/canonical";
import { assembleOptions, numericDistractors } from "../util";
import type { GenContext, Generator, QuestionInstance, Step } from "../../types";

const EXAM_TAGS = ["SSC CGL", "SSC CHSL", "SSC CPO", "SSC MTS", "RRB NTPC", "RRB Group D", "CPRI"];

function computeStructuralHash(generatorId: string, params: Record<string, unknown>, topic: string, subtopic: string, difficulty: number): string {
  return structuralHash({ g: generatorId, p: params, t: topic, s: subtopic, d: difficulty.toFixed(2) });
}

const NAMES = ["Amit", "Bala", "Chitra", "Deepak", "Esha", "Farhan", "Geeta", "Harish"];

function gcd(a: number, b: number): number { return b === 0 ? a : gcd(b, a % b); }

interface PartnerProblem { params: Record<string, unknown>; prompt: string; answer: number; distractorCandidates: Array<{ value: number; misconception: string }>; trace: Step[]; explanation: string; shortcut: string; alternative: string; a11y: string; }

function buildPartnerProblem(rng: GenContext["rng"]): PartnerProblem {
  const type = rng.pick(["simple", "time_weighted", "sleeping", "ratio"]);

  if (type === "simple") {
    const n1 = rng.pick(NAMES);
    let n2 = rng.pick(NAMES);
    while (n2 === n1) n2 = rng.pick(NAMES);
    const c1 = rng.pick([10000, 20000, 30000, 50000, 80000]);
    const c2 = rng.pick([15000, 25000, 40000, 60000, 100000].filter(x => x !== c1));
    const profit = rng.pick([5000, 8000, 10000, 15000, 20000, 30000]);
    const totalC = c1 + c2;
    const share1 = Math.round(profit * c1 / totalC);
    return {
      params: { type, n1, n2, c1, c2, profit, share1 },
      prompt: `${n1} invests ₹${c1} and ${n2} invests ₹${c2} in a business. The total profit is ₹${profit}. What is ${n1}'s share?`,
      answer: share1,
      distractorCandidates: [
        { value: profit - share1, misconception: "Gave the other partner's share instead" },
        { value: Math.round(profit / 2), misconception: "Divided profit equally regardless of investment" },
        { value: Math.round(profit * c1 / (c2)), misconception: "Used wrong ratio (c1/c2 instead of c1/(c1+c2))" },
        { value: c1, misconception: "Gave the investment amount instead of profit share" },
      ],
      trace: [{ text: `Investment ratio = ${c1} : ${c2} = ${c1 / gcd(c1, c2)} : ${c2 / gcd(c1, c2)}.` }, { text: `${n1}'s share = ${c1}/(${c1} + ${c2}) × ${profit} = ${share1}.` }],
      explanation: `${n1}'s share = (${c1} / (${c1} + ${c2})) × ₹${profit} = ₹${share1}.`,
      shortcut: `${n1}'s share = Profit × C₁/(C₁ + C₂) = ${profit} × ${c1}/(${c1} + ${c2}) = ${share1}.`,
      alternative: `Ratio of investments = ${c1}:${c2}. Profit split in same ratio: ${n1}'s share = ${c1}/${totalC} × ${profit} = ${share1}.`,
      a11y: `Partnership: ${n1} ₹${c1}, ${n2} ₹${c2}, profit ₹${profit}. Find ${n1}'s share.`,
    };
  }

  if (type === "time_weighted") {
    const n1 = rng.pick(NAMES);
    let n2 = rng.pick(NAMES);
    while (n2 === n1) n2 = rng.pick(NAMES);
    const c1 = rng.pick([10000, 20000, 30000, 50000]);
    const c2 = rng.pick([10000, 20000, 40000, 60000].filter(x => x !== c1));
    const t1 = rng.pick([6, 8, 10, 12]);
    const t2 = rng.pick([4, 6, 8, 10].filter(x => x !== t1));
    const profit = rng.pick([10000, 15000, 20000, 30000, 40000]);
    const w1 = c1 * t1;
    const w2 = c2 * t2;
    const share1 = Math.round(profit * w1 / (w1 + w2));
    return {
      params: { type, n1, n2, c1, c2, t1, t2, profit, share1 },
      prompt: `${n1} invests ₹${c1} for ${t1} months and ${n2} invests ₹${c2} for ${t2} months. Total profit is ₹${profit}. Find ${n1}'s share.`,
      answer: share1,
      distractorCandidates: [
        { value: profit - share1, misconception: "Gave the other partner's share" },
        { value: Math.round(profit * c1 / (c1 + c2)), misconception: "Used only capital ratio, ignoring time" },
        { value: Math.round(profit * t1 / (t1 + t2)), misconception: "Used only time ratio, ignoring capital" },
        { value: Math.round(profit / 2), misconception: "Assumed equal share" },
      ],
      trace: [{ text: `${n1}'s capital-time = ${c1} × ${t1} = ${w1}. ${n2}'s = ${c2} × ${t2} = ${w2}.` }, { text: `Ratio = ${w1} : ${w2}. ${n1}'s share = ${w1}/(${w1} + ${w2}) × ${profit} = ${share1}.` }],
      explanation: `Weighted investment: ${n1} = ${c1}×${t1} = ${w1}, ${n2} = ${c2}×${t2} = ${w2}. ${n1}'s profit share = ${w1}/(${w1}+${w2}) × ₹${profit} = ₹${share1}.`,
      shortcut: `Share = Profit × (C₁T₁) / (C₁T₁ + C₂T₂) = ${profit} × ${w1}/(${w1}+${w2}) = ${share1}.`,
      alternative: `Compute capital-time product for each partner, then divide profit proportionally.`,
      a11y: `Time-weighted partnership: ${n1} ₹${c1}×${t1}m, ${n2} ₹${c2}×${t2}m, profit ₹${profit}. Find ${n1}'s share.`,
    };
  }

  if (type === "sleeping") {
    const n1 = rng.pick(NAMES);
    let n2 = rng.pick(NAMES);
    while (n2 === n1) n2 = rng.pick(NAMES);
    const c1 = rng.pick([20000, 30000, 40000, 50000]);
    const c2 = rng.pick([10000, 20000, 30000, 40000].filter(x => x !== c1));
    const t1 = 12;
    const sleepAfter = rng.pick([3, 4, 6]);
    const t2 = sleepAfter;
    const profit = rng.pick([15000, 20000, 30000, 40000]);
    const w1 = c1 * t1;
    const w2 = c2 * t2;
    const share1 = Math.round(profit * w1 / (w1 + w2));
    return {
      params: { type, n1, n2, c1, c2, sleepAfter, profit, share1 },
      prompt: `${n1} invests ₹${c1} for the whole year. ${n2} invests ₹${c2} but leaves after ${sleepAfter} months. Total profit is ₹${profit}. Find ${n2}'s share.`,
      answer: profit - share1,
      distractorCandidates: [
        { value: share1, misconception: "Gave the working partner's share instead of the sleeping partner" },
        { value: Math.round(profit * c2 / (c1 + c2)), misconception: "Used capital ratio only, ignoring that B left early" },
        { value: Math.round(profit * c2 * 12 / (c1 * 12 + c2 * sleepAfter)), misconception: "Used wrong time for B" },
        { value: Math.round(profit / 2), misconception: "Split equally" },
      ],
      trace: [{ text: `${n1}'s capital-time = ${c1} × ${t1} = ${w1}. ${n2}'s capital-time = ${c2} × ${sleepAfter} = ${w2}.` }, { text: `Ratio = ${w1} : ${w2}. ${n1}'s share = ${w1}/(${w1}+${w2}) × ${profit} = ${share1}.` }, { text: `${n2}'s share = ${profit} − ${share1} = ${profit - share1}.` }],
      explanation: `${n1} invested for 12 months = ${c1}×12 = ${w1}. ${n2} invested for ${sleepAfter} months = ${c2}×${sleepAfter} = ${w2}. ${n2}'s share = ${profit} − ${share1} = ₹${profit - share1}.`,
      shortcut: `${n2}'s share = Profit × (C₂T₂) / (C₁T₁ + C₂T₂) = ${profit} × ${w2}/(${w1}+${w2}) = ${profit - share1}.`,
      alternative: `Compute capital-time for each. ${n2}'s profit = ${profit} × ${c2}×${sleepAfter} / (${c1}×12 + ${c2}×${sleepAfter}).`,
      a11y: `Sleeping partner: ${n1} ₹${c1}/year, ${n2} ₹${c2}/${sleepAfter}m, profit ₹${profit}. Find ${n2}'s share.`,
    };
  }

  if (type === "ratio") {
    const pct1 = rng.pick([20, 25, 30, 33, 40]);
    const pct2 = rng.pick([25, 30, 40, 50].filter(x => x !== pct1));
    const pct3 = 100 - pct1 - pct2;
    const profit = rng.pick([10000, 20000, 30000, 50000]);
    const share1 = Math.round(profit * pct1 / 100);
    return {
      params: { type, pct1, pct2, pct3, profit, share1 },
      prompt: `Three partners invest in a business. ${pct1}% of the profit goes to A, ${pct2}% to B, and the rest to C. If the total profit is ₹${profit}, what is B's share?`,
      answer: Math.round(profit * pct2 / 100),
      distractorCandidates: [
        { value: share1, misconception: "Gave A's share instead of B's" },
        { value: Math.round(profit * pct3 / 100), misconception: "Gave C's share instead of B's" },
        { value: profit, misconception: "Gave the total profit" },
        { value: Math.round(profit * (pct1 + pct2) / 100), misconception: "Gave combined share of A and B" },
      ],
      trace: [{ text: `B's share = ${pct2}% of ₹${profit} = (${pct2}/100) × ${profit} = ${Math.round(profit * pct2 / 100)}.` }],
      explanation: `B's profit share = ${pct2}% of ₹${profit} = ₹${Math.round(profit * pct2 / 100)}.`,
      shortcut: `B's share = Profit × B%/100 = ${profit} × ${pct2}/100 = ${Math.round(profit * pct2 / 100)}.`,
      alternative: `B gets ${pct2} out of every 100 rupees of profit, so B gets ${pct2}/100 × ${profit} = ${Math.round(profit * pct2 / 100)}.`,
      a11y: `Partnership ratio: A ${pct1}%, B ${pct2}%, C ${pct3}%. Total profit ₹${profit}. Find B's share.`,
    };
  }

  return buildPartnerProblem(rng);
}

export const partnershipGenerator: Generator = {
  id: "v.arithmetic.partnership",
  topic: "Arithmetic Reasoning",
  subtopic: "Partnership",
  examTags: EXAM_TAGS,
  generate(ctx: GenContext): QuestionInstance {
    const { rng } = ctx;
    const problem = buildPartnerProblem(rng);
    const distractors = numericDistractors(rng, problem.answer, 3, problem.distractorCandidates, { positiveOnly: true });
    const { options, correctOptionId } = assembleOptions(rng, { text: String(problem.answer) }, distractors);
    return {
      generatorId: this.id, seed: ctx.seed, params: problem.params,
      topic: this.topic, subtopic: this.subtopic, examTags: this.examTags,
      difficulty: this.predictDifficulty(problem.params),
      level: problem.params.type === "simple" || problem.params.type === "ratio" ? "EASY" : "MEDIUM",
      estimatedTimeSec: 60, learningObjective: "Calculate profit shares in partnership scenarios with different investments and time periods.",
      prompt: problem.prompt, options, correctOptionId, solutionTrace: problem.trace,
      explanation: problem.explanation, shortcut: problem.shortcut, alternativeMethod: problem.alternative,
      structuralHash: computeStructuralHash(this.id, problem.params, this.topic, this.subtopic, 0),
      a11yDescription: problem.a11y,
      logicSignature: this.diversityConfig?.extractLogicSignature(problem.params) ?? "", diversityAttempt: 0,
    };
  },
  predictDifficulty(params: Record<string, unknown>): number {
    const p = params as { type: string };
    if (p.type === "simple" || p.type === "ratio") return -0.3;
    return 0.3;
  },
  diversityConfig: {
    extractLogicSignature: (params: Record<string, unknown>) => {
      const p = params as { type: string };
      return `arithmetic:partnership:type=${p.type}`;
    },
    historySize: 200, maxRetries: 10, similarityThreshold: 1.0,
  },
};

registerGenerator(partnershipGenerator);
