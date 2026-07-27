// ============================================================================
// v.arithmetic.mixture — Mixture & Alligation.
// ----------------------------------------------------------------------------
// Types: alligation (mix two varieties), replacement (remove & replace),
// mixing quantities, ratio change. Back-constructed for clean answers.
// ============================================================================

import { registerGenerator } from "../../registry";
import { structuralHash } from "../../core/canonical";
import { assembleOptions, numericDistractors } from "../util";
import type { GenContext, Generator, QuestionInstance, Step } from "../../types";

const EXAM_TAGS = ["SSC CGL", "SSC CHSL", "SSC CPO", "RRB NTPC", "RRB Group D", "CPRI"];

function computeStructuralHash(generatorId: string, params: Record<string, unknown>, topic: string, subtopic: string, difficulty: number): string {
  return structuralHash({ g: generatorId, p: params, t: topic, s: subtopic, d: difficulty.toFixed(2) });
}

function gcd(a: number, b: number): number { return b === 0 ? a : gcd(b, a % b); }

interface MixProblem { params: Record<string, unknown>; prompt: string; answer: number; distractorCandidates: Array<{ value: number; misconception: string }>; trace: Step[]; explanation: string; shortcut: string; alternative: string; a11y: string; }

function buildMixProblem(rng: GenContext["rng"]): MixProblem {
  const type = rng.pick(["alligation", "replacement", "mix_qty", "ratio_change"]);

  if (type === "alligation") {
    const p1 = rng.pick([10, 12, 15, 18, 20]);
    const p2 = rng.pick([20, 24, 25, 30].filter(x => x > p1));
    const meanCandidates = [15, 16, 18, 20, 22].filter(x => x > p1 && x < p2);
    const mean = rng.pick(meanCandidates.length > 0 ? meanCandidates : [Math.round((p1 + p2) / 2)]);
    const ratio1 = mean - p1;
    const ratio2 = p2 - mean;
    const g = gcd(ratio2, ratio1);
    const r1 = ratio2 / g;
    const r2 = ratio1 / g;
    return {
      params: { type, p1, p2, mean, r1, r2 },
      prompt: `In what ratio should rice costing ₹${p1}/kg be mixed with rice costing ₹${p2}/kg to get a mixture worth ₹${mean}/kg?`,
      answer: r1,
      distractorCandidates: [
        { value: r2, misconception: "Reversed the ratio (swapped the quantities)" },
        { value: Math.round((p2 - mean) / (mean - p1)), misconception: "Computed the inverse of the correct ratio" },
        { value: Math.round((mean - p1) / (p2 - mean)), misconception: "Used wrong subtraction order" },
        { value: p2 - p1, misconception: "Used the price difference directly instead of alligation" },
      ],
      trace: [{ text: `By alligation rule: (Cheaper price) ${p1} → (Mean) ${mean} → (Dearer price) ${p2}` }, { text: `Ratio = (${p2} − ${mean}) : (${mean} − ${p1}) = ${ratio2} : ${ratio1} = ${r1} : ${r2}` }],
      explanation: `Using alligation: Required ratio = (Dearer − Mean) : (Mean − Cheaper) = (${p2} − ${mean}) : (${mean} − ${p1}) = ${ratio2} : ${ratio1} = ${r1} : ${r2}. So ${r1} parts of cheaper to ${r2} parts of dearer.`,
      shortcut: `Ratio = (D − M) : (M − C) = (${p2} − ${mean}) : (${mean} − ${p1}) = ${r1} : ${r2}.`,
      alternative: `Let Q1 kg at ₹${p1} and Q2 kg at ₹${p2}. Total cost = ${p1}Q1 + ${p2}Q2 = ${mean}(Q1 + Q2). Solve for Q1/Q2 = ${r1}/${r2}.`,
      a11y: `Alligation: mix ₹${p1}/kg and ₹${p2}/kg to get ₹${mean}/kg. Find ratio.`,
    };
  }

  if (type === "replacement") {
    const cap = rng.pick([20, 24, 30, 40]);
    const remove = rng.pick([2, 3, 4, 5, 6, 8]);
    const orig = rng.pick([80, 90, 100]);
    const remPct = Math.round(remove / cap * orig);
    const final = Math.round(orig * (1 - remove / cap));
    return {
      params: { type, cap, remove, orig, final },
      prompt: `A ${cap}-litre container is filled with milk. ${remove} litres are removed and replaced with water. If the original milk concentration was ${orig}%, what is the final milk percentage?`,
      answer: final,
      distractorCandidates: [
        { value: orig - remPct, misconception: "Subtracted the removed percentage directly instead of using the replacement formula" },
        { value: remPct, misconception: "Gave the percentage of milk removed instead of remaining" },
        { value: Math.round(orig * (1 - remove / cap) * 10), misconception: "Decimal place error" },
        { value: Math.round(orig * remove / cap), misconception: "Gave the replaced portion instead of remaining" },
      ],
      trace: [{ text: `Fraction removed = ${remove}/${cap} = ${remove / cap}.` }, { text: `Final concentration = ${orig}% × (1 − ${remove}/${cap}) = ${orig} × ${(cap - remove) / cap} = ${final}%.` }],
      explanation: `After removing ${remove}L, ${cap - remove}L of the original ${cap}L remains. Final milk % = ${orig}% x (${cap - remove})/${cap} = ${final}%.`,
      shortcut: `Final % = Initial % × (1 − r/n)^k = ${orig} × (1 − ${remove}/${cap})^1 = ${final}%.`,
      alternative: `Milk removed = ${orig}% of ${remove}L = ${Math.round(orig * remove / 100)}L. Milk remaining = ${Math.round(orig * cap / 100)} − ${Math.round(orig * remove / 100)} = ${Math.round(final * cap / 100)}L = ${final}%.`,
      a11y: `Replacement: ${cap}L container, ${remove}L replaced, original ${orig}% milk. Find final milk %.`,
    };
  }

  if (type === "mix_qty") {
    const total = rng.pick([40, 50, 60, 80, 100]);
    const p1 = rng.pick([10, 12, 15, 20]);
    const p2 = rng.pick([18, 20, 24, 25, 30].filter(x => x > p1));
    const mean = rng.pick([14, 15, 16, 18, 20, 22].filter(x => x > p1 && x < p2));
    const ratio1 = p2 - mean;
    const ratio2 = mean - p1;
    const g2 = gcd(ratio1, ratio2);
    const r1 = ratio1 / g2;
    const r2 = ratio2 / g2;
    const q1 = Math.round(total * r1 / (r1 + r2));
    return {
      params: { type, total, p1, p2, mean, q1 },
      prompt: `How many kg of rice costing ₹${p1}/kg must be mixed with rice costing ₹${p2}/kg to get ${total} kg of mixture worth ₹${mean}/kg?`,
      answer: q1,
      distractorCandidates: [
        { value: total - q1, misconception: "Gave the quantity of the other type instead of the asked one" },
        { value: Math.round(total * p1 / mean), misconception: "Used price ratio directly without alligation" },
        { value: Math.round(total / 2), misconception: "Assumed equal quantities" },
        { value: total, misconception: "Gave the total quantity" },
      ],
      trace: [{ text: `Ratio (by alligation) = (${p2} − ${mean}) : (${mean} − ${p1}) = ${r1} : ${r2}.` }, { text: `Quantity of cheaper = ${r1}/(${r1} + ${r2}) × ${total} = ${q1} kg.` }],
      explanation: `Mix ratio = ${r1} : ${r2}. Quantity of ₹${p1}/kg rice = ${r1}/${r1 + r2} × ${total} = ${q1} kg.`,
      shortcut: `Cheaper qty = (D − M)/(D − C) × Total = (${p2} − ${mean})/(${p2} − ${p1}) × ${total} = ${q1} kg.`,
      alternative: `Let x kg of cheaper. Then ${p1}x + ${p2}(${total} − x) = ${mean} × ${total}. Solve for x = ${q1}.`,
      a11y: `Mixture quantity: total ${total}kg, ₹${p1} and ₹${p2}/kg, mean ₹${mean}/kg. Find quantity of cheaper.`,
    };
  }

  if (type === "ratio_change") {
    const a = rng.pick([2, 3, 4, 5]);
    const b = rng.pick([3, 4, 5, 6].filter(x => x !== a));
    const add = rng.pick([2, 3, 4, 5, 6]);
    const k = rng.pick([2, 3, 4]);
    const newA = a * k + add;
    const newB = b * k + add;
    const g3 = gcd(newA, newB);
    const na = newA / g3;
    const nb = newB / g3;
    return {
      params: { type, a, b, add, k, na, nb },
      prompt: `A mixture contains milk and water in the ratio ${a}:${b}. When ${add} litres of water is added, the ratio becomes ${na}:${nb}. What is the quantity of milk?`,
      answer: Math.round(a * k),
      distractorCandidates: [
        { value: Math.round(b * k), misconception: "Gave the quantity of water instead of milk" },
        { value: add, misconception: "Gave the added quantity instead of the milk quantity" },
        { value: a, misconception: "Gave the ratio part instead of actual quantity" },
        { value: Math.round((a + b) * k), misconception: "Gave the total quantity instead of just milk" },
      ],
      trace: [{ text: `Let milk = ${a}x, water = ${b}x. After adding ${add}L water: milk = ${a}x, water = ${b}x + ${add}.` }, { text: `New ratio: ${a}x : (${b}x + ${add}) = ${na} : ${nb}.` }, { text: `Solve: ${a}x × ${nb} = ${na}(${b}x + ${add}) → x = ${k}. Milk = ${a} × ${k} = ${Math.round(a * k)}L.` }],
      explanation: `Let milk = ${a}x, water = ${b}x. After adding ${add}L water: (${a}x)/(${b}x + ${add}) = ${na}/${nb}. Solving gives x = ${k}. Milk = ${a} × ${k} = ${Math.round(a * k)}L.`,
      shortcut: `Milk = (addition × ratio1×ratio2_after) / (ratio2_after×ratio1 − ratio1_after×ratio2) = ${Math.round(a * k)}L.`,
      alternative: `Set up the equation: ${a}x/(${b}x + ${add}) = ${na}/${nb}. Cross-multiply and solve for x, then milk = ${a}x.`,
      a11y: `Ratio change: milk:water = ${a}:${b}, add ${add}L water, new ratio ${na}:${nb}. Find milk quantity.`,
    };
  }

  return buildMixProblem(rng);
}

export const mixtureGenerator: Generator = {
  id: "v.arithmetic.mixture",
  topic: "Arithmetic Reasoning",
  subtopic: "Mixture & Alligation",
  examTags: EXAM_TAGS,
  generate(ctx: GenContext): QuestionInstance {
    const { rng } = ctx;
    const problem = buildMixProblem(rng);
    const distractors = numericDistractors(rng, problem.answer, 3, problem.distractorCandidates, { positiveOnly: true });
    const { options, correctOptionId } = assembleOptions(rng, { text: String(problem.answer) }, distractors);
    return {
      generatorId: this.id, seed: ctx.seed, params: problem.params,
      topic: this.topic, subtopic: this.subtopic, examTags: this.examTags,
      difficulty: this.predictDifficulty(problem.params),
      level: problem.params.type === "alligation" || problem.params.type === "mix_qty" ? "MEDIUM" : "HARD",
      estimatedTimeSec: 75, learningObjective: "Apply alligation rule and replacement formula to solve mixture problems.",
      prompt: problem.prompt, options, correctOptionId, solutionTrace: problem.trace,
      explanation: problem.explanation, shortcut: problem.shortcut, alternativeMethod: problem.alternative,
      structuralHash: computeStructuralHash(this.id, problem.params, this.topic, this.subtopic, 0),
      a11yDescription: problem.a11y,
      logicSignature: this.diversityConfig?.extractLogicSignature(problem.params) ?? "", diversityAttempt: 0,
    };
  },
  predictDifficulty(params: Record<string, unknown>): number {
    const p = params as { type: string };
    if (p.type === "alligation" || p.type === "mix_qty") return 0.3;
    return 0.6;
  },
  diversityConfig: {
    extractLogicSignature: (params: Record<string, unknown>) => {
      const p = params as { type: string };
      return `arithmetic:mixture:type=${p.type}`;
    },
    historySize: 200, maxRetries: 10, similarityThreshold: 1.0,
  },
};

registerGenerator(mixtureGenerator);
