// ============================================================================
// Verbal Analogy Variants — Number & Alphabet (SSC pattern).
// ----------------------------------------------------------------------------
// Number: 6 : 36 :: 8 : ? (square, cube, double, half, +k, ×k, factorial, sum_digits)
// Alphabet: CAT : XZG :: DOG : ? (reverse, shift, opposite, vowel/consonant, position_sum)
// ============================================================================

import { registerGenerator } from "../../registry";
import { structuralHash } from "../../core/canonical";
import { assembleOptions, numericDistractors, stringDistractors } from "../util";
import type { GenContext, Generator, QuestionInstance, Step } from "../../types";

const EXAM_TAGS = ["SSC CGL", "SSC CHSL", "SSC CPO", "SSC MTS", "RRB NTPC", "RRB Group D", "IBPS PO", "IBPS Clerk", "CPRI", "State PSC"];

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const A_CODE = "A".charCodeAt(0);

function letterToNum(c: string): number { return c.charCodeAt(0) - A_CODE; }
function numToLetter(n: number): string { return String.fromCharCode(A_CODE + ((n % 26 + 26) % 26)); }

function toPlain(obj: unknown): Record<string, unknown> {
  return JSON.parse(JSON.stringify(obj));
}

function computeStructuralHash(generatorId: string, params: Record<string, unknown>, topic: string, subtopic: string, difficulty: number): string {
  return structuralHash({ g: generatorId, p: params, t: topic, s: subtopic, d: difficulty.toFixed(2) });
}

// ============================================================================
// Number Analogy Generator
// ============================================================================

const NUMBER_RELATIONS = [
  { type: "square", fn: (a: number) => a * a, desc: "square" },
  { type: "cube", fn: (a: number) => a * a * a, desc: "cube" },
  { type: "double", fn: (a: number) => a * 2, desc: "double" },
  { type: "half", fn: (a: number) => a / 2, desc: "half" },
  { type: "plus_k", fn: (a: number, k?: number) => a + (k ?? 0), desc: "add k" },
  { type: "times_k", fn: (a: number, k?: number) => a * (k ?? 1), desc: "multiply by k" },
  { type: "factorial", fn: (a: number) => {
    let r = 1; for (let i = 2; i <= a; i++) r *= i; return r;
  }, desc: "factorial" },
  { type: "sum_digits", fn: (a: number) => String(a).split("").reduce((s, d) => s + Number(d), 0), desc: "sum of digits" },
];

function generateNumberAnalogy(rng: GenContext["rng"]): {
  params: Record<string, unknown>;
  pair1: [number, number];
  pair2First: number;
  answer: number;
  question: string;
  trace: Step[];
} {
  const rel = rng.pick(NUMBER_RELATIONS);
  let k = 0;
  
  if (["plus_k", "times_k"].includes(rel.type)) {
    k = rng.int(1, 5) * rng.pick([-1, 1]);
  }

  // Generate first number
  let a: number;
  if (rel.type === "factorial") {
    a = rng.int(3, 5); // 3! to 5!
  } else if (rel.type === "half") {
    a = rng.int(4, 20) * 2; // even number
  } else if (rel.type === "sum_digits") {
    a = rng.int(10, 99);
  } else {
    a = rng.int(2, 12);
  }

  let b: number;
  if (["plus_k", "times_k"].includes(rel.type)) {
    b = rel.fn(a, k);
  } else {
    b = rel.fn(a);
  }

  // Generate second first number
  let c: number;
  if (rel.type === "factorial") {
    c = rng.int(3, 5);
  } else if (rel.type === "half") {
    c = rng.int(4, 20) * 2;
  } else if (rel.type === "sum_digits") {
    c = rng.int(10, 99);
  } else {
    c = rng.int(2, 12);
  }

  let answer: number;
  if (["plus_k", "times_k"].includes(rel.type)) {
    answer = rel.fn(c, k);
  } else {
    answer = rel.fn(c);
  }

  const question = `${a} : ${b} :: ${c} : ?`;
  const trace: Step[] = [
    { text: `First pair: ${a} : ${b}. Relation: ${rel.desc}${k ? ` (k=${k})` : ""}.` },
    { text: `Apply to ${c}: ${answer}.` },
  ];

  return {
    params: { pair1: [a, b], pair2First: c, relation: rel.type, k: k || undefined },
    pair1: [a, b],
    pair2First: c,
    answer,
    question,
    trace,
  };
}

export const numberAnalogyGenerator: Generator = {
  id: "v.analogy.number",
  topic: "Analogy",
  subtopic: "Number Analogy",
  examTags: EXAM_TAGS,
  generate(ctx: GenContext): QuestionInstance {
    const { rng } = ctx;
    const { params, answer, question, trace } = generateNumberAnalogy(rng);

    const distractors = numericDistractors(rng, answer, 3, [
      { value: answer + 1, misconception: "Off by one" },
      { value: answer - 1, misconception: "Off by one" },
      { value: params.pair2First as number, misconception: "Used first term of second pair" },
      { value: (params.pair1 as [number, number])[1], misconception: "Used second term of first pair" },
      { value: answer + (params.pair1 as [number, number])[0], misconception: "Added first term again" },
    ]);

    const { options, correctOptionId } = assembleOptions(rng, { text: String(answer) }, distractors);
    const difficulty = this.predictDifficulty(params);
    const logicSig = this.diversityConfig?.extractLogicSignature(params) ?? "";

    return {
      generatorId: this.id,
      seed: ctx.seed,
      params,
      topic: this.topic,
      subtopic: this.subtopic,
      examTags: this.examTags,
      difficulty,
      level: difficulty < 0 ? "EASY" : difficulty < 0.7 ? "MEDIUM" : "HARD",
      estimatedTimeSec: 45,
      learningObjective: "Identify numerical relation (square, cube, double, half, +k, ×k, factorial, sum_digits) and apply to find missing term.",
      prompt: question,
      options,
      correctOptionId,
      solutionTrace: trace,
      explanation: trace.map(t => t.text).join(" "),
      shortcut: "Check ratios first (×), then differences (+). Common: square, cube, ×2, ×3, +k, factorial.",
      alternativeMethod: "Compute b/a and b-a. One reveals pattern. For factorial, numbers grow fast.",
      structuralHash: computeStructuralHash(this.id, params, this.topic, this.subtopic, difficulty),
      a11yDescription: `Number analogy. ${params.pair1} :: ${params.pair2First} : ?`,
      logicSignature: logicSig,
      diversityAttempt: 0,
    };
  },
  predictDifficulty(params: Record<string, unknown>): number {
    const p = params as { relation: string };
    let b = -0.3;
    if (["factorial", "sum_digits"].includes(p.relation)) b += 0.5;
    return Math.max(-1, Math.min(1.5, b));
  },
  diversityConfig: {
    extractLogicSignature: (params: Record<string, unknown>) => {
      const p = params as { relation: string; k?: number };
      return `analogy:number:rel=${p.relation}${p.k ? `:k=${p.k}` : ""}`;
    },
    historySize: 200,
    maxRetries: 10,
    similarityThreshold: 1.0,
  },
};

// ============================================================================
// Alphabet Analogy Generator
// ============================================================================

const ALPHA_RELATIONS = [
  { type: "reverse", fn: (s: string) => s.split("").map(c => numToLetter(25 - letterToNum(c))).join(""), desc: "reverse (A↔Z, B↔Y...)" },
  { type: "shift_k", fn: (s: string, k?: number) => s.split("").map(c => numToLetter(letterToNum(c) + (k ?? 0))).join(""), desc: "shift by k" },
  { type: "opposite", fn: (s: string) => s.split("").map(c => numToLetter(25 - letterToNum(c))).join(""), desc: "opposite letters" },
  { type: "vowel_consonant", fn: (s: string) => s.split("").map(c => "AEIOU".includes(c) ? numToLetter(letterToNum(c) + 1) : numToLetter(letterToNum(c) - 1)).join(""), desc: "vowel+1, consonant-1" },
  { type: "position_sum", fn: (s: string) => String(s.split("").reduce((sum, c) => sum + letterToNum(c) + 1, 0)), desc: "sum of positions" },
];

function generateAlphabetAnalogy(rng: GenContext["rng"]): {
  params: Record<string, unknown>;
  pair1: [string, string];
  pair2First: string;
  answer: string;
  question: string;
  trace: Step[];
} {
  const rel = rng.pick(ALPHA_RELATIONS);
  let k = 0;
  
  if (rel.type === "shift_k") {
    k = rng.int(1, 5) * rng.pick([-1, 1]);
  }

  const len = rng.int(3, 5);
  const word1 = rng.sample(ALPHABET.split(""), len).join("");
  
  let word2 = "";
  if (rel.type === "shift_k") {
    word2 = rel.fn(word1, k);
  } else {
    word2 = rel.fn(word1);
  }

  const word3 = rng.sample(ALPHABET.split(""), len).join("");
  
  let answer = "";
  if (rel.type === "shift_k") {
    answer = rel.fn(word3, k);
  } else {
    answer = rel.fn(word3);
  }

  const question = `${word1} : ${word2} :: ${word3} : ?`;
  const trace: Step[] = [
    { text: `First pair: ${word1} : ${word2}. Pattern: ${rel.desc}${k ? ` (k=${k})` : ""}.` },
    { text: `Apply to ${word3}: ${answer}.` },
  ];

  return {
    params: { pair1: [word1, word2], pair2First: word3, relation: rel.type, k: k || undefined },
    pair1: [word1, word2],
    pair2First: word3,
    answer,
    question,
    trace,
  };
}

export const alphabetAnalogyGenerator: Generator = {
  id: "v.analogy.alphabet",
  topic: "Analogy",
  subtopic: "Alphabet Analogy",
  examTags: EXAM_TAGS,
  generate(ctx: GenContext): QuestionInstance {
    const { rng } = ctx;
    const { params, answer, question, trace } = generateAlphabetAnalogy(rng);

    const distractors = stringDistractors(rng, answer, 3, [
      { value: answer.split("").reverse().join(""), misconception: "Reversed the answer" },
      { value: params.pair2First as string, misconception: "Used first term of second pair" },
      { value: (params.pair1 as [string, string])[1], misconception: "Used second term of first pair" },
      { value: answer.split("").map(c => numToLetter(letterToNum(c) + 1)).join(""), misconception: "Shifted by 1" },
    ]);

    const { options, correctOptionId } = assembleOptions(rng, { text: answer }, distractors);
    const difficulty = this.predictDifficulty(params);
    const logicSig = this.diversityConfig?.extractLogicSignature(params) ?? "";

    return {
      generatorId: this.id,
      seed: ctx.seed,
      params,
      topic: this.topic,
      subtopic: this.subtopic,
      examTags: this.examTags,
      difficulty,
      level: difficulty < 0 ? "EASY" : difficulty < 0.7 ? "MEDIUM" : "HARD",
      estimatedTimeSec: 50,
      learningObjective: "Identify alphabetical relation (reverse, shift, opposite, vowel/consonant, position sum) and apply to find missing term.",
      prompt: question,
      options,
      correctOptionId,
      solutionTrace: trace,
      explanation: trace.map(t => t.text).join(" "),
      shortcut: "Write positions A=1..Z=26. Check difference, sum, reverse (27-n). Vowels/consonants often treated differently.",
      alternativeMethod: "Try each option against first pair's logic. Eliminate impossible ones.",
      structuralHash: computeStructuralHash(this.id, params, this.topic, this.subtopic, difficulty),
      a11yDescription: `Alphabet analogy. ${params.pair1} :: ${params.pair2First} : ?`,
      logicSignature: logicSig,
      diversityAttempt: 0,
    };
  },
  predictDifficulty(params: Record<string, unknown>): number {
    const p = params as { relation: string };
    let b = -0.2;
    if (["vowel_consonant", "position_sum"].includes(p.relation)) b += 0.5;
    return Math.max(-0.5, Math.min(1.5, b));
  },
  diversityConfig: {
    extractLogicSignature: (params: Record<string, unknown>) => {
      const p = params as { relation: string; k?: number };
      return `analogy:alphabet:rel=${p.relation}${p.k ? `:k=${p.k}` : ""}`;
    },
    historySize: 200,
    maxRetries: 10,
    similarityThreshold: 1.0,
  },
};

registerGenerator(alphabetAnalogyGenerator);