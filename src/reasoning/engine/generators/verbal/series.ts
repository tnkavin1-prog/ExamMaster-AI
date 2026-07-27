// ============================================================================
// Verbal series — number, letter, and alphanumeric sequence completion.
// ----------------------------------------------------------------------------
// Every series is generated FROM a rule, so the next term is computed exactly
// (provably correct). Distractors encode common near-miss errors.
// ============================================================================

import { registerGenerator } from "../../registry";
import { structuralHash } from "../../core/canonical";
import { assembleOptions, numericDistractors, stringDistractors } from "../util";
import type { GenContext, Generator, QuestionInstance, Step } from "../../types";

const EXAM_TAGS = ["SSC CGL", "SSC CHSL", "SSC CPO", "SSC MTS", "RRB NTPC", "RRB Group D", "IBPS PO", "IBPS Clerk", "CPRI"];

// ---------------------------------------------------------------------------
// Number series
// ---------------------------------------------------------------------------

type NumRule =
  | { kind: "arith"; a: number; d: number }
  | { kind: "geo"; a: number; r: number }
  | { kind: "arith2"; a: number; d: number; dd: number } // second difference constant
  | { kind: "altadd"; a: number; d1: number; d2: number } // alternating +d1,+d2
  | { kind: "squares"; base: number; off: number } // (base+i)^2 + off
  | { kind: "primesDelta" }; // ignored; placeholder removed below

function buildNumberSeries(rng: GenContext["rng"]): {
  terms: number[];
  next: number;
  rule: string;
} {
  const len = rng.int(4, 5);
  const kind = rng.pick(["arith", "geo", "arith2", "altadd", "squares"] as const);
  const seq: number[] = [];
  let rule = "";

  if (kind === "arith") {
    const a = rng.int(2, 12);
    const d = rng.int(2, 9) * rng.sign();
    for (let i = 0; i <= len; i++) seq.push(a + d * i);
    rule = `add ${d} each time`;
  } else if (kind === "geo") {
    const a = rng.int(2, 5);
    const r = rng.int(2, 3);
    for (let i = 0; i <= len; i++) seq.push(a * r ** i);
    rule = `multiply by ${r} each time`;
  } else if (kind === "arith2") {
    const a = rng.int(1, 8);
    let d = rng.int(1, 4);
    const dd = rng.int(1, 3);
    let cur = a;
    for (let i = 0; i <= len; i++) {
      seq.push(cur);
      cur += d;
      d += dd;
    }
    rule = `differences grow by ${dd} (so +start, then +${dd} more each step)`;
  } else if (kind === "altadd") {
    const a = rng.int(2, 10);
    const d1 = rng.int(2, 7);
    const d2 = rng.int(2, 7) + 1;
    let cur = a;
    for (let i = 0; i <= len; i++) {
      seq.push(cur);
      cur += i % 2 === 0 ? d1 : d2;
    }
    rule = `alternately add ${d1} and ${d2}`;
  } else {
    const base = rng.int(2, 6);
    const off = rng.int(-2, 3);
    for (let i = 0; i <= len; i++) seq.push((base + i) ** 2 + off);
    rule = off === 0 ? `consecutive squares` : `consecutive squares ${off > 0 ? "+" : "−"} ${Math.abs(off)}`;
  }

  const next = seq[seq.length - 1];
  const terms = seq.slice(0, seq.length - 1);
  return { terms, next, rule };
}

export const numberSeriesGenerator: Generator = {
  id: "v.series.number",
  topic: "Series",
  subtopic: "Number Series",
  examTags: EXAM_TAGS,
  generate(ctx: GenContext): QuestionInstance {
    const { rng } = ctx;
    const { terms, next, rule } = buildNumberSeries(rng);
    const last = terms[terms.length - 1];
    const prevDiff = last - terms[terms.length - 2];
    const distractors = numericDistractors(rng, next, 3, [
      { value: next + 1, misconception: "Off-by-one arithmetic slip" },
      { value: next - 1, misconception: "Off-by-one arithmetic slip" },
      { value: last + prevDiff, misconception: "Assumed a constant difference (ignored the changing step)" },
      { value: next + Math.abs(prevDiff), misconception: "Applied the step one extra time" },
      { value: 2 * last - terms[terms.length - 2], misconception: "Extended a simple linear pattern" },
    ]);
    const { options, correctOptionId } = assembleOptions(rng, { text: String(next) }, distractors);

    const trace: Step[] = [
      { text: `Look at how each term changes: the rule is to ${rule}.` },
      { text: `Apply the rule to the last given term (${last}).` },
      { text: `The next term is ${next}.` },
    ];
    const params = { terms, next, rule };
    return {
      generatorId: this.id,
      seed: ctx.seed,
      params,
      topic: this.topic,
      subtopic: this.subtopic,
      examTags: this.examTags,
      difficulty: this.predictDifficulty({ rule }),
      level: rule.includes("multiply") || rule.includes("squares") || rule.includes("grow") ? "MEDIUM" : "EASY",
      estimatedTimeSec: 45,
      learningObjective: "Identify the rule of a number sequence and compute the next term.",
      prompt: `Find the next term in the series: ${terms.join(", ")}, ?`,
      options,
      correctOptionId,
      solutionTrace: trace,
      explanation: `The series follows the rule: ${rule}. Continuing from ${last} gives ${next}.`,
      shortcut: `Write the differences (or ratios) between consecutive terms — the pattern in those numbers reveals the rule instantly.`,
      alternativeMethod: `Check ratios first (for ×) and differences next (for +). One of them will be regular.`,
      logicSignature: this.diversityConfig?.extractLogicSignature(params) ?? "",
      structuralHash: structuralHash({ g: this.id, terms, next }),
      a11yDescription: `Number series question. The sequence is ${terms.join(", ")}, then a blank. Find the next number.`,
    };
  },
  predictDifficulty(params: Record<string, unknown>): number {
    const rule = String((params as { rule?: string }).rule ?? "");
    if (rule.includes("grow") || rule.includes("alternately")) return 0.6;
    if (rule.includes("multiply") || rule.includes("squares")) return 0.2;
    return -0.6;
  },
  diversityConfig: {
    extractLogicSignature: (params: Record<string, unknown>) => {
      return `number-series:${JSON.stringify(params)}`;
    },
    historySize: 200,
    maxRetries: 10,
    similarityThreshold: 1.0,
  },
};

// ---------------------------------------------------------------------------
// Letter series
// ---------------------------------------------------------------------------

const A = "A".charCodeAt(0);
const toLetter = (n: number): string => String.fromCharCode(A + (((n % 26) + 26) % 26));
const fromLetter = (c: string): number => c.charCodeAt(0) - A; // A=0..Z=25

export const letterSeriesGenerator: Generator = {
  id: "v.series.letter",
  topic: "Series",
  subtopic: "Letter Series",
  examTags: EXAM_TAGS,
  generate(ctx: GenContext): QuestionInstance {
    const { rng } = ctx;
    const len = rng.int(4, 5);
    const start = rng.int(0, 12);
    const stepMode = rng.pick(["const", "alt"] as const);
    const d1 = rng.int(1, 4) * rng.sign();
    const d2 = rng.int(1, 4) * rng.sign();
    const seq: number[] = [];
    let cur = start;
    for (let i = 0; i <= len; i++) {
      seq.push(cur);
      cur += stepMode === "const" ? d1 : i % 2 === 0 ? d1 : d2;
    }
    const nextNum = seq[seq.length - 1];
    const shown = seq.slice(0, seq.length - 1).map(toLetter);
    const nextL = toLetter(nextNum);
    const rule = stepMode === "const" ? `move ${Math.abs(d1)} letter(s) ${d1 > 0 ? "forward" : "backward"} each time` : `alternately move ${d1} and ${d2} in the alphabet`;

    const distractors = stringDistractors(rng, nextL, 3, [
      { value: toLetter(nextNum + 1), misconception: "Counted one letter too far" },
      { value: toLetter(nextNum - 1), misconception: "Counted one letter short" },
      { value: toLetter(seq[seq.length - 2] + d1), misconception: "Used the wrong step on the last move" },
      { value: toLetter(nextNum + (d1 > 0 ? 2 : -2)), misconception: "Doubled the step" },
      { value: toLetter(26 - nextNum), misconception: "Confused with the opposite-letter rule" },
    ]);
    const { options, correctOptionId } = assembleOptions(rng, { text: nextL }, distractors);
    const params = { shown, nextL, rule };
    return {
      generatorId: this.id,
      seed: ctx.seed,
      params,
      topic: this.topic,
      subtopic: this.subtopic,
      examTags: this.examTags,
      difficulty: stepMode === "alt" ? 0.4 : -0.4,
      level: stepMode === "alt" ? "MEDIUM" : "EASY",
      estimatedTimeSec: 45,
      learningObjective: "Track alphabetic position changes and find the next letter.",
      prompt: `Find the next letter in the series: ${shown.join(", ")}, ?`,
      options,
      correctOptionId,
      solutionTrace: [
        { text: `Convert letters to their alphabet positions (A=1 … Z=26).` },
        { text: `The positions ${rule}.` },
        { text: `The next position gives the letter ${nextL}.` },
      ],
      explanation: `Writing positions (A=1…Z=26), the rule is to ${rule}. The next letter is ${nextL}.`,
      shortcut: `Number the alphabet 1–26 and treat the letters as numbers; the gaps usually form a simple pattern.`,
      alternativeMethod: `Mark the alphabet on paper and hop along it by the step size.`,
      logicSignature: this.diversityConfig?.extractLogicSignature(params) ?? "",
      structuralHash: structuralHash({ g: this.id, shown, nextL }),
      a11yDescription: `Letter series question. The letters are ${shown.join(", ")}, then a blank. Find the next letter.`,
    };
  },
  predictDifficulty(): number {
    return 0;
  },
  diversityConfig: {
    extractLogicSignature: (params: Record<string, unknown>) => {
      return `letter-series:${JSON.stringify(params)}`;
    },
    historySize: 200,
    maxRetries: 10,
    similarityThreshold: 1.0,
  },
};

// ---------------------------------------------------------------------------
// Alphanumeric series (letter + number pairs, each its own rule)
// ---------------------------------------------------------------------------

export const alphanumericSeriesGenerator: Generator = {
  id: "v.series.alphanumeric",
  topic: "Series",
  subtopic: "Alphanumeric Series",
  examTags: EXAM_TAGS,
  generate(ctx: GenContext): QuestionInstance {
    const { rng } = ctx;
    const len = 4;
    const ls = rng.int(14, 22); // letter start position
    const ld = rng.int(1, 3) * -1; // letters decrement (classic)
    const ns = rng.int(9, 15); // number start
    const nd = rng.int(2, 4) * -1; // numbers decrement
    const pairs: string[] = [];
    let lp = ls;
    let np = ns;
    for (let i = 0; i < len; i++) {
      pairs.push(`${toLetter(lp)}${np}`);
      lp += ld;
      np += nd;
    }
    const nextStr = `${toLetter(lp)}${np}`;
    const rule = `the letter moves ${Math.abs(ld)} back and the number changes by ${nd} each step`;

    const distractors = stringDistractors(rng, nextStr, 3, [
      { value: `${toLetter(lp - ld)}${np}`, misconception: "Forgot to move the letter on the last step" },
      { value: `${toLetter(lp)}${np - nd}`, misconception: "Forgot to change the number on the last step" },
      { value: `${toLetter(lp + ld)}${np + nd}`, misconception: "Applied the step one extra time" },
      { value: `${toLetter(lp - 1)}${np}`, misconception: "Off-by-one on the letter" },
      { value: `${toLetter(lp)}${np + 1}`, misconception: "Off-by-one on the number" },
    ]);
    const { options, correctOptionId } = assembleOptions(rng, { text: nextStr }, distractors);
    const params = { pairs, nextStr, rule };
    return {
      generatorId: this.id,
      seed: ctx.seed,
      params,
      topic: this.topic,
      subtopic: this.subtopic,
      examTags: this.examTags,
      difficulty: 0.5,
      level: "MEDIUM",
      estimatedTimeSec: 55,
      learningObjective: "Track two independent patterns (letter and number) at once.",
      prompt: `Find the next term: ${pairs.join(", ")}, ?`,
      options,
      correctOptionId,
      solutionTrace: [
        { text: `Treat the letters and the numbers as two separate series.` },
        { text: `Here ${rule}.` },
        { text: `Applying both gives ${nextStr}.` },
      ],
      explanation: `Split the term into its letter part and number part. ${rule}. So the next term is ${nextStr}.`,
      shortcut: `Always separate the letter-pattern from the number-pattern and solve each on its own.`,
      alternativeMethod: `List the letter positions and the numbers in two rows; each row is a simple arithmetic series.`,
      logicSignature: this.diversityConfig?.extractLogicSignature(params) ?? "",
      structuralHash: structuralHash({ g: this.id, pairs, nextStr }),
      a11yDescription: `Alphanumeric series question. The terms are ${pairs.join(", ")}, then a blank. Find the next term, which combines a letter and a number.`,
    };
  },
  predictDifficulty(): number {
    return 0.5;
  },
  diversityConfig: {
    extractLogicSignature: (params: Record<string, unknown>) => {
      return `alphanumeric-series:${JSON.stringify(params)}`;
    },
    historySize: 200,
    maxRetries: 10,
    similarityThreshold: 1.0,
  },
};

registerGenerator(numberSeriesGenerator);
registerGenerator(letterSeriesGenerator);
registerGenerator(alphanumericSeriesGenerator);
