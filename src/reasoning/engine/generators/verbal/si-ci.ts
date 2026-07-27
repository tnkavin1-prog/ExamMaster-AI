// ============================================================================
// v.arithmetic.si_ci — Simple & Compound Interest.
// ----------------------------------------------------------------------------
// Types: SI (find interest/amount/rate/time), CI (find amount/interest),
// CI half-yearly, difference between CI and SI.
// ============================================================================

import { registerGenerator } from "../../registry";
import { structuralHash } from "../../core/canonical";
import { assembleOptions, numericDistractors } from "../util";
import type { GenContext, Generator, QuestionInstance, Step } from "../../types";

const EXAM_TAGS = ["SSC CGL", "SSC CHSL", "SSC CPO", "RRB NTPC", "RRB Group D", "CPRI"];

function computeStructuralHash(generatorId: string, params: Record<string, unknown>, topic: string, subtopic: string, difficulty: number): string {
  return structuralHash({ g: generatorId, p: params, t: topic, s: subtopic, d: difficulty.toFixed(2) });
}

interface SIProblem { params: Record<string, unknown>; prompt: string; answer: number; distractorCandidates: Array<{ value: number; misconception: string }>; trace: Step[]; explanation: string; shortcut: string; alternative: string; a11y: string; }

function buildSIProblem(rng: GenContext["rng"]): SIProblem {
  const type = rng.pick(["SI_amount", "SI_rate", "SI_time", "CI_amount", "CI_hy", "CI_SI_diff"]);

  if (type === "SI_amount") {
    const p = rng.pick([1000, 2000, 5000, 8000, 10000]);
    const r = rng.pick([5, 6, 8, 10, 12]);
    const t = rng.pick([2, 3, 4, 5]);
    const si = Math.round(p * r * t / 100);
    const amt = p + si;
    return {
      params: { type, p, r, t, si, amt },
      prompt: `Find the simple interest on ₹${p} at ${r}% per annum for ${t} years.`,
      answer: si,
      distractorCandidates: [
        { value: p, misconception: "Gave the principal instead of interest" },
        { value: amt, misconception: "Gave the amount (principal + interest) instead of just interest" },
        { value: Math.round(p * r / 100), misconception: "Calculated interest for only 1 year" },
        { value: Math.round(p * (r + 1) * t / 100), misconception: "Added 1 to rate incorrectly" },
        { value: Math.round(p * r * t / 1000), misconception: "Divided by 1000 instead of 100" },
      ],
      trace: [{ text: `SI = P × R × T / 100 = ${p} × ${r} × ${t} / 100 = ${si}.` }],
      explanation: `Simple Interest = (${p} × ${r} × ${t}) ÷ 100 = ₹${si}. Amount = ₹${p} + ₹${si} = ₹${amt}.`,
      shortcut: `SI = PRT/100 = ${p}×${r}×${t}/100 = ${si}.`,
      alternative: `Interest for 1 year = ${r}% of ${p} = ${Math.round(p * r / 100)}. For ${t} years = ${t} × ${Math.round(p * r / 100)} = ${si}.`,
      a11y: `Simple Interest: P ₹${p}, R ${r}%, T ${t} years. Find SI.`,
    };
  }

  if (type === "SI_rate") {
    const p = rng.pick([2000, 4000, 5000, 10000]);
    const t = rng.pick([2, 3, 4]);
    const si = rng.pick([400, 600, 800, 1000, 1200, 1500, 2000]);
    const r = Math.round(si * 100 / (p * t));
    return {
      params: { type, p, t, si, r },
      prompt: `A sum of ₹${p} amounts to ₹${p + si} in ${t} years at simple interest. Find the rate of interest.`,
      answer: r,
      distractorCandidates: [
        { value: Math.round(si * 100 / p), misconception: "Calculated rate for 1 year instead of ${t} years" },
        { value: Math.round(si * 100 / (p * t * 10)), misconception: "Divided by an extra factor of 10" },
        { value: t, misconception: "Gave the time period instead of rate" },
      ],
      trace: [{ text: `SI = ₹${si}. R = (SI × 100) / (P × T) = (${si} × 100) / (${p} × ${t}) = ${r}%.` }],
      explanation: `SI = Amount − Principal = ₹${p + si} − ₹${p} = ₹${si}. Rate = (SI × 100) ÷ (P × T) = (${si} × 100) ÷ (${p} × ${t}) = ${r}%.`,
      shortcut: `R = (SI × 100)/(P × T) = (${si} × 100)/(${p} × ${t}) = ${r}%.`,
      alternative: `SI per year = ${si}/${t} = ${Math.round(si / t)}. R = (${Math.round(si / t)} × 100)/${p} = ${r}%.`,
      a11y: `Simple Interest rate: P ₹${p}, SI ₹${si}, T ${t} years. Find rate.`,
    };
  }

  if (type === "SI_time") {
    const p = rng.pick([3000, 5000, 6000, 8000]);
    const r = rng.pick([5, 6, 8, 10]);
    const amt = rng.pick([3600, 6000, 7200, 9600, 12000].filter(x => x > p));
    const si = amt - p;
    const t = Math.round(si * 100 / (p * r));
    if (t <= 0 || t > 20) return buildSIProblem(rng);
    return {
      params: { type, p, r, amt, si, t },
      prompt: `A sum of ₹${p} amounts to ₹${amt} at ${r}% simple interest. Find the time period.`,
      answer: t,
      distractorCandidates: [
        { value: Math.round(si * 100 / p), misconception: "Calculated years without dividing by rate" },
        { value: t + 1, misconception: "Off-by-one in time calculation" },
        { value: Math.round(amt / (p * r / 100)), misconception: "Used amount instead of SI in formula" },
      ],
      trace: [{ text: `SI = ₹${amt} − ₹${p} = ₹${si}. T = (SI × 100) / (P × R) = (${si} × 100) / (${p} × ${r}) = ${t} years.` }],
      explanation: `SI = ₹${amt} − ₹${p} = ₹${si}. Time = (SI × 100) ÷ (P × R) = (${si} × 100) ÷ (${p} × ${r}) = ${t} years.`,
      shortcut: `T = (SI × 100)/(P × R) = (${si} × 100)/(${p} × ${r}) = ${t}.`,
      alternative: `Annual interest = ${r}% of ${p} = ${Math.round(p * r / 100)}. Time = ${si}/${Math.round(p * r / 100)} = ${t}.`,
      a11y: `Simple Interest time: P ₹${p}, amount ₹${amt}, R ${r}%. Find time.`,
    };
  }

  if (type === "CI_amount") {
    const p = rng.pick([1000, 2000, 5000, 10000]);
    const r = rng.pick([5, 8, 10, 12]);
    const t = rng.pick([2, 3]);
    const amt = Math.round(p * Math.pow(1 + r / 100, t));
    const ci = amt - p;
    return {
      params: { type, p, r, t, ci, amt },
      prompt: `Find the compound interest on ₹${p} at ${r}% per annum for ${t} years.`,
      answer: ci,
      distractorCandidates: [
        { value: Math.round(p * r * t / 100), misconception: "Calculated simple interest instead of compound interest" },
        { value: p, misconception: "Gave the principal" },
        { value: amt, misconception: "Gave the amount instead of just the interest" },
        { value: Math.round(p * r / 100 * t), misconception: "Used SI formula for CI" },
      ],
      trace: [{ text: `Amount = P(1 + R/100)^T = ${p} × (1 + ${r}/100)^${t} = ${amt}.` }, { text: `CI = Amount − P = ${amt} − ${p} = ${ci}.` }],
      explanation: `Amount = ${p} × (1 + ${r}/100)^${t} = ₹${amt}. Compound Interest = ₹${amt} − ₹${p} = ₹${ci}.`,
      shortcut: `For 2 years: CI = P(2r + r²/100)/100 = ${p} × (${2 * r} + ${r * r}/100)/100 = ${ci}.`,
      alternative: `Year 1: interest = ${Math.round(p * r / 100)}, amount = ${Math.round(p * r / 100) + p}. Year ${t}: ... → CI = ${ci}.`,
      a11y: `Compound Interest: P ₹${p}, R ${r}%, T ${t} years. Find CI.`,
    };
  }

  if (type === "CI_hy") {
    const p = rng.pick([1000, 2000, 5000, 8000]);
    const r = rng.pick([8, 10, 12, 16]);
    const t = rng.pick([1, 1.5, 2]);
    const n = 2; // half-yearly
    const ratePerPeriod = r / n;
    const periods = Math.round(t * n);
    const amt = Math.round(p * Math.pow(1 + ratePerPeriod / 100, periods));
    const ci = amt - p;
    return {
      params: { type, p, r, t, n, ci, amt },
      prompt: `Find the compound interest on ₹${p} at ${r}% per annum compounded half-yearly for ${t} year${t > 1 ? "s" : ""}.`,
      answer: ci,
      distractorCandidates: [
        { value: Math.round(p * r * t / 100), misconception: "Used SI instead of CI" },
        { value: Math.round(p * Math.pow(1 + r / 100, t) - p), misconception: "Compounded annually instead of half-yearly" },
        { value: Math.round(p * ratePerPeriod * periods / 100), misconception: "Used SI with half-yearly rate" },
      ],
      trace: [{ text: `Half-yearly rate = ${r}%/2 = ${ratePerPeriod}%. Number of periods = ${t} × 2 = ${periods}.` }, { text: `Amount = ${p} × (1 + ${ratePerPeriod}/100)^${periods} = ${amt}.` }, { text: `CI = ${amt} − ${p} = ${ci}.` }],
      explanation: `Half-yearly rate = ${ratePerPeriod}%, periods = ${periods}. Amount = ${p}(1 + ${ratePerPeriod}/100)^${periods} = ₹${amt}. CI = ₹${amt} − ₹${p} = ₹${ci}.`,
      shortcut: `For half-yearly: rate halves, time doubles. Then use CI formula.`,
      alternative: `When compounded half-yearly, R becomes R/2 and T becomes 2T, then use CI = P(1 + R/200)^(2T) − P.`,
      a11y: `CI half-yearly: P ₹${p}, R ${r}%, T ${t} years. Find CI.`,
    };
  }

  if (type === "CI_SI_diff") {
    const p = rng.pick([1000, 2000, 5000, 10000]);
    const r = rng.pick([5, 8, 10]);
    const t = 2;
    const si = Math.round(p * r * t / 100);
    const amtCI = Math.round(p * Math.pow(1 + r / 100, t));
    const ci = amtCI - p;
    const diff = ci - si;
    return {
      params: { type, p, r, t, si, ci, diff },
      prompt: `What is the difference between CI and SI on ₹${p} at ${r}% per annum for ${t} years?`,
      answer: diff,
      distractorCandidates: [
        { value: ci, misconception: "Gave the compound interest instead of the difference" },
        { value: si, misconception: "Gave the simple interest instead of the difference" },
        { value: Math.round(p * r / 100), misconception: "Gave one year's SI instead of difference" },
        { value: Math.round(p * r * r / 10000), misconception: "Used wrong part of the difference formula" },
      ],
      trace: [{ text: `SI = (${p} × ${r} × ${t})/100 = ${si}.` }, { text: `CI = ${p} × (1 + ${r}/100)^${t} − ${p} = ${ci}.` }, { text: `Difference = CI − SI = ${ci} − ${si} = ${diff}.` }],
      explanation: `SI = ₹${si}, CI = ₹${ci}. Difference = CI − SI = ₹${ci} − ₹${si} = ₹${diff}.`,
      shortcut: `For 2 years: Difference = P(R/100)² = ${p} × (${r}/100)² = ${diff}.`,
      alternative: `Difference = P × (R/100)² for 2 years = ${p} × (${r}/100)² = ${diff}.`,
      a11y: `CI vs SI difference: P ₹${p}, R ${r}%, T ${t} years. Find difference.`,
    };
  }

  return buildSIProblem(rng);
}

export const siCiGenerator: Generator = {
  id: "v.arithmetic.si_ci",
  topic: "Arithmetic Reasoning",
  subtopic: "Simple & Compound Interest",
  examTags: EXAM_TAGS,
  generate(ctx: GenContext): QuestionInstance {
    const { rng } = ctx;
    const problem = buildSIProblem(rng);
    const distractors = numericDistractors(rng, problem.answer, 3, problem.distractorCandidates, { positiveOnly: true });
    const { options, correctOptionId } = assembleOptions(rng, { text: String(problem.answer) }, distractors);
    return {
      generatorId: this.id, seed: ctx.seed, params: problem.params,
      topic: this.topic, subtopic: this.subtopic, examTags: this.examTags,
      difficulty: this.predictDifficulty(problem.params),
      level: problem.params.type === "SI_amount" || problem.params.type === "SI_rate" ? "EASY" : "MEDIUM",
      estimatedTimeSec: 60, learningObjective: "Calculate simple and compound interest, rate, time, and compare CI vs SI.",
      prompt: problem.prompt, options, correctOptionId, solutionTrace: problem.trace,
      explanation: problem.explanation, shortcut: problem.shortcut, alternativeMethod: problem.alternative,
      structuralHash: computeStructuralHash(this.id, problem.params, this.topic, this.subtopic, 0),
      a11yDescription: problem.a11y,
      logicSignature: this.diversityConfig?.extractLogicSignature(problem.params) ?? "", diversityAttempt: 0,
    };
  },
  predictDifficulty(params: Record<string, unknown>): number {
    const p = params as { type: string };
    if (p.type === "SI_amount" || p.type === "SI_rate" || p.type === "SI_time") return -0.3;
    if (p.type === "CI_amount") return 0.3;
    return 0.6;
  },
  diversityConfig: {
    extractLogicSignature: (params: Record<string, unknown>) => {
      const p = params as { type: string };
      return `arithmetic:si_ci:type=${p.type}`;
    },
    historySize: 200, maxRetries: 10, similarityThreshold: 1.0,
  },
};

registerGenerator(siCiGenerator);
