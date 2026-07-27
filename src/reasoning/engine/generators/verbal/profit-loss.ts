// ============================================================================
// v.arithmetic.profit_loss — Profit & Loss (SSC pattern).
// ----------------------------------------------------------------------------
// Types: basic profit%, discount, marked price, successive discounts,
// faulty weight. Back-constructed from chosen integers.
// ============================================================================

import { registerGenerator } from "../../registry";
import { structuralHash } from "../../core/canonical";
import { assembleOptions, numericDistractors } from "../util";
import type { GenContext, Generator, QuestionInstance, Step } from "../../types";

const EXAM_TAGS = ["SSC CGL", "SSC CHSL", "SSC CPO", "SSC MTS", "RRB NTPC", "RRB Group D", "CPRI"];

function computeStructuralHash(generatorId: string, params: Record<string, unknown>, topic: string, subtopic: string, difficulty: number): string {
  return structuralHash({ g: generatorId, p: params, t: topic, s: subtopic, d: difficulty.toFixed(2) });
}

interface PLProblem { params: Record<string, unknown>; prompt: string; answer: number; distractorCandidates: Array<{ value: number; misconception: string }>; trace: Step[]; explanation: string; shortcut: string; alternative: string; a11y: string; }

function buildPLProblem(rng: GenContext["rng"]): PLProblem {
  const type = rng.pick(["basic", "discount", "marked", "successive", "faulty"]);

  if (type === "basic") {
    const cp = rng.pick([100, 200, 250, 500, 1000]);
    const profitPct = rng.pick([5, 10, 12.5, 15, 20, 25]);
    const profit = Math.round(cp * profitPct / 100);
    const sp = cp + profit;
    return {
      params: { type, cp, profitPct, sp, profit },
      prompt: `An article costs ₹${cp}. It is sold at a ${profitPct}% profit. What is the selling price?`,
      answer: sp,
      distractorCandidates: [
        { value: cp, misconception: "Gave the cost price instead of selling price" },
        { value: cp - profit, misconception: "Subtracted the profit instead of adding" },
        { value: cp + profitPct, misconception: "Added the percentage directly instead of calculating profit amount" },
        { value: Math.round(cp * (100 + profitPct * 2) / 100), misconception: "Double-counted the profit percentage" },
      ],
      trace: [{ text: `Profit = ${profitPct}% of ${cp} = ${profit}. SP = CP + Profit = ${cp} + ${profit} = ${sp}.` }],
      explanation: `Profit = ${profitPct}% of ₹${cp} = ₹${profit}. Selling price = CP + Profit = ₹${cp} + ₹${profit} = ₹${sp}.`,
      shortcut: `SP = CP × (100 + P%)/100 = ${cp} × (100 + ${profitPct})/100 = ${sp}.`,
      alternative: `If CP = 100, SP = ${100 + profitPct}. Actual CP = ${cp}, so SP = ${cp} × ${100 + profitPct}/100 = ${sp}.`,
      a11y: `Profit and loss: CP ₹${cp}, profit ${profitPct}%. Find SP.`,
    };
  }

  if (type === "discount") {
    const mp = rng.pick([500, 800, 1000, 1500, 2000]);
    const discountPct = rng.pick([10, 15, 20, 25, 30]);
    const discount = Math.round(mp * discountPct / 100);
    const sp = mp - discount;
    return {
      params: { type, mp, discountPct, sp, discount },
      prompt: `The marked price of an item is ₹${mp}. A ${discountPct}% discount is offered. What is the selling price?`,
      answer: sp,
      distractorCandidates: [
        { value: mp, misconception: "Gave the marked price instead of selling price" },
        { value: discount, misconception: "Gave the discount amount instead of selling price" },
        { value: mp + discount, misconception: "Added the discount instead of subtracting" },
        { value: Math.round(mp * discountPct / 100), misconception: "Gave the discount amount" },
      ],
      trace: [{ text: `Discount = ${discountPct}% of ${mp} = ${discount}. SP = MP − Discount = ${mp} − ${discount} = ${sp}.` }],
      explanation: `Discount = ${discountPct}% of ₹${mp} = ₹${discount}. Selling price = MP − Discount = ₹${mp} − ₹${discount} = ₹${sp}.`,
      shortcut: `SP = MP × (100 − D%)/100 = ${mp} × (100 − ${discountPct})/100 = ${sp}.`,
      alternative: `If MP = 100, SP = ${100 - discountPct}. Actual MP = ${mp}, so SP = ${mp} × ${100 - discountPct}/100 = ${sp}.`,
      a11y: `Discount: MP ₹${mp}, discount ${discountPct}%. Find SP.`,
    };
  }

  if (type === "marked") {
    const cp = rng.pick([200, 300, 500, 800]);
    const markupPct = rng.pick([20, 25, 30, 40]);
    const mp = Math.round(cp * (100 + markupPct) / 100);
    const discountPct = rng.pick([10, 15, 20]);
    const discount = Math.round(mp * discountPct / 100);
    const sp = mp - discount;
    const profitPct = Math.round((sp - cp) / cp * 100);
    return {
      params: { type, cp, markupPct, mp, discountPct, sp, profitPct },
      prompt: `A shopkeeper marks an article ${markupPct}% above the cost price of ₹${cp} and offers a ${discountPct}% discount. What is the profit percentage?`,
      answer: profitPct,
      distractorCandidates: [
        { value: markupPct - discountPct, misconception: "Simply subtracted discount from markup instead of calculating sequentially" },
        { value: markupPct, misconception: "Gave the markup percentage instead of actual profit" },
        { value: Math.round((mp - cp) / cp * 100), misconception: "Calculated profit on marked price instead of after discount" },
        { value: discountPct, misconception: "Gave the discount percentage" },
      ],
      trace: [{ text: `MP = CP × (100 + ${markupPct})/100 = ${cp} × ${100 + markupPct}/100 = ${mp}.` }, { text: `SP = MP × (100 − ${discountPct})/100 = ${mp} × ${100 - discountPct}/100 = ${sp}.` }, { text: `Profit% = (SP − CP)/CP × 100 = (${sp} − ${cp})/${cp} × 100 = ${profitPct}%.` }],
      explanation: `MP = ${markupPct}% above CP = ₹${mp}. After ${discountPct}% discount, SP = ₹${sp}. Profit = ₹${sp} − ₹${cp} = ${sp - cp}. Profit% = ${profitPct}%.`,
      shortcut: `Effective change = +${markupPct}% − ${discountPct}% − (${markupPct} × ${discountPct})/100 = ${profitPct}%.`,
      alternative: `Let CP = 100, MP = ${100 + markupPct}, SP = ${100 + markupPct} × (100 − ${discountPct})/100 = ${Math.round((100 + markupPct) * (100 - discountPct) / 100)}. Profit% = ${Math.round((100 + markupPct) * (100 - discountPct) / 100) - 100}%. Scale to actual CP = ${cp}.`,
      a11y: `Marked price: CP ₹${cp}, markup ${markupPct}%, discount ${discountPct}%. Find profit percentage.`,
    };
  }

  if (type === "successive") {
    const d1 = rng.pick([10, 15, 20]);
    const d2 = rng.pick([5, 10, 15]);
    const mp = rng.pick([500, 1000, 2000]);
    const sp1 = Math.round(mp * (100 - d1) / 100);
    const sp2 = Math.round(sp1 * (100 - d2) / 100);
    const singleEq = Math.round((1 - (100 - d1) * (100 - d2) / 10000) * 100);
    return {
      params: { type, d1, d2, mp, sp2, singleEq },
      prompt: `Two successive discounts of ${d1}% and ${d2}% are offered on an item marked ₹${mp}. What is the final selling price?`,
      answer: sp2,
      distractorCandidates: [
        { value: Math.round(mp * (100 - d1 - d2) / 100), misconception: "Added the discount percentages instead of applying successively" },
        { value: mp, misconception: "Gave the marked price" },
        { value: Math.round(mp * (100 - d1) / 100), misconception: "Applied only the first discount" },
        { value: Math.round(mp * (100 - d2) / 100), misconception: "Applied only the second discount" },
      ],
      trace: [{ text: `After first ${d1}% discount: ${mp} × (100 − ${d1})/100 = ${sp1}.` }, { text: `After second ${d2}% discount: ${sp1} × (100 − ${d2})/100 = ${sp2}.` }],
      explanation: `First discount: ₹${mp} − ${d1}% = ₹${sp1}. Second discount: ₹${sp1} − ${d2}% = ₹${sp2}. Equivalent single discount = ${singleEq}%.`,
      shortcut: `Equivalent discount = ${d1} + ${d2} − (${d1}×${d2})/100 = ${singleEq}%. SP = ${mp} × (100 − ${singleEq})/100 = ${sp2}.`,
      alternative: `Apply discounts sequentially: multiply by (100 − d1)/100 then (100 − d2)/100.`,
      a11y: `Successive discounts ${d1}% and ${d2}% on MP ₹${mp}. Find final SP.`,
    };
  }

  if (type === "faulty") {
    const trueWeight = 1000;
    const faultyWeight = rng.pick([800, 850, 900, 950]);
    const cp = rng.pick([10, 15, 20, 25]);
    const sp = cp;
    const errorPct = Math.round((trueWeight - faultyWeight) / faultyWeight * 100);
    return {
      params: { type, trueWeight, faultyWeight, cp, sp, errorPct },
      prompt: `A shopkeeper uses a weight of ${faultyWeight}g instead of ${trueWeight}g and sells at the cost price. What is his profit percentage?`,
      answer: errorPct,
      distractorCandidates: [
        { value: Math.round((trueWeight - faultyWeight) / trueWeight * 100), misconception: "Calculated error on true weight instead of faulty weight" },
        { value: Math.round(trueWeight / faultyWeight * 100) - 100, misconception: "Used wrong base for percentage" },
        { value: Math.round(trueWeight / faultyWeight * 100), misconception: "Reported the ratio instead of the percentage" },
      ],
      trace: [{ text: `He gives ${faultyWeight}g instead of ${trueWeight}g. Gain = ${trueWeight} − ${faultyWeight} = ${trueWeight - faultyWeight}g.` }, { text: `Profit% = (gain / faulty weight) × 100 = (${trueWeight - faultyWeight} / ${faultyWeight}) × 100 = ${errorPct}%.` }],
      explanation: `The shopkeeper gives ${faultyWeight}g but charges for ${trueWeight}g. Gain = ${trueWeight - faultyWeight}g. Profit% = ${trueWeight - faultyWeight}/${faultyWeight} × 100 = ${errorPct}%.`,
      shortcut: `Profit% = (true − faulty) / faulty × 100 = (${trueWeight} − ${faultyWeight})/${faultyWeight} × 100 = ${errorPct}%.`,
      alternative: `If CP per g = 1, cost for ${faultyWeight}g = ₹${faultyWeight}, revenue = ₹${trueWeight}. Profit = ₹${trueWeight - faultyWeight}, profit% = ${trueWeight - faultyWeight}/${faultyWeight} × 100 = ${errorPct}%.`,
      a11y: `Faulty weight: uses ${faultyWeight}g instead of ${trueWeight}g, sells at CP. Find profit%.`,
    };
  }

  return buildPLProblem(rng);
}

export const profitLossGenerator: Generator = {
  id: "v.arithmetic.profit_loss",
  topic: "Arithmetic Reasoning",
  subtopic: "Profit & Loss",
  examTags: EXAM_TAGS,
  generate(ctx: GenContext): QuestionInstance {
    const { rng } = ctx;
    const problem = buildPLProblem(rng);
    const distractors = numericDistractors(rng, problem.answer, 3, problem.distractorCandidates, { positiveOnly: true });
    const { options, correctOptionId } = assembleOptions(rng, { text: String(problem.answer) }, distractors);
    return {
      generatorId: this.id, seed: ctx.seed, params: problem.params,
      topic: this.topic, subtopic: this.subtopic, examTags: this.examTags,
      difficulty: this.predictDifficulty(problem.params),
      level: problem.params.type === "basic" ? "EASY" : problem.params.type === "discount" || problem.params.type === "faulty" ? "MEDIUM" : "HARD",
      estimatedTimeSec: 60, learningObjective: "Calculate profit/loss, discount, and marked price in various SSC trading scenarios.",
      prompt: problem.prompt, options, correctOptionId, solutionTrace: problem.trace,
      explanation: problem.explanation, shortcut: problem.shortcut, alternativeMethod: problem.alternative,
      structuralHash: computeStructuralHash(this.id, problem.params, this.topic, this.subtopic, 0),
      a11yDescription: problem.a11y,
      logicSignature: this.diversityConfig?.extractLogicSignature(problem.params) ?? "", diversityAttempt: 0,
    };
  },
  predictDifficulty(params: Record<string, unknown>): number {
    const p = params as { type: string };
    if (p.type === "basic") return -0.4;
    if (p.type === "discount" || p.type === "faulty") return 0.2;
    return 0.6;
  },
  diversityConfig: {
    extractLogicSignature: (params: Record<string, unknown>) => {
      const p = params as { type: string };
      return `arithmetic:profit_loss:type=${p.type}`;
    },
    historySize: 200, maxRetries: 10, similarityThreshold: 1.0,
  },
};

registerGenerator(profitLossGenerator);
