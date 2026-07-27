// ============================================================================
// Verbal semantic generators — classification (words & numbers) and analogy.
// ----------------------------------------------------------------------------
// These draw on the curated `lexicon.ts` knowledge base (clean, disjoint
// categories and verified relation pairs) so every "odd one out" / analogy
// question has a single, defensible answer. Number classification computes
// correctness exactly from arithmetic properties (primes/squares/cubes/
// multiples), so it never depends on a lookup table being right.
// ============================================================================

import { registerGenerator } from "../../registry";
import { structuralHash } from "../../core/canonical";
import { assembleOptions, stringDistractors } from "../util";
import type { GenContext, Generator, QuestionInstance, Step } from "../../types";
import { CATEGORIES, PAIR_RELATIONS } from "./lexicon";

const EXAM_TAGS = [
  "SSC CGL",
  "SSC CHSL",
  "SSC MTS",
  "RRB NTPC",
  "RRB Group D",
  "IBPS Clerk",
  "CPRI",
  "State PSC",
];

// ---------------------------------------------------------------------------
// 1) Word classification — odd one out (semantic categories)
// ---------------------------------------------------------------------------

export const wordClassificationGenerator: Generator = {
  id: "v.classification.semantic",
  topic: "Classification",
  subtopic: "Odd One Out (Words)",
  examTags: EXAM_TAGS,
  generate(ctx: GenContext): QuestionInstance {
    const { rng } = ctx;
    // Pick the "home" category and a different "odd" category.
    const homeIdx = rng.int(0, CATEGORIES.length - 1);
    let oddIdx = rng.int(0, CATEGORIES.length - 2);
    if (oddIdx >= homeIdx) oddIdx += 1; // ensure oddIdx !== homeIdx, uniformly
    const home = CATEGORIES[homeIdx];
    const odd = CATEGORIES[oddIdx];

    const inGroup = rng.sample(home.members, 3); // 3 members of the group
    const oddMember = rng.pick(odd.members); // 1 member from elsewhere

    const distractors = inGroup.map((m) => ({
      text: m,
      misconception: `Belongs to the group (${home.category}), so it is NOT the odd one`,
    }));
    const { options, correctOptionId } = assembleOptions(rng, { text: oddMember }, distractors);

    const trace: Step[] = [
      { text: `Look for a common category that links most of the words.` },
      { text: `${inGroup.join(", ")} are all ${home.category.toLowerCase()}.` },
      { text: `"${oddMember}" is not a ${home.category.toLowerCase().replace(/s$/, "")} (it is a ${odd.category.toLowerCase().replace(/s$/, "")}), so it is the odd one out.` },
    ];

    return {
      generatorId: this.id,
      seed: ctx.seed,
      params: { home: home.category, odd: odd.category, inGroup, oddMember },
      topic: this.topic,
      subtopic: this.subtopic,
      examTags: this.examTags,
      difficulty: this.predictDifficulty({ home: home.category }),
      level: "EASY",
      estimatedTimeSec: 35,
      learningObjective: "Group words by their common category and spot the one that does not fit.",
      prompt: `Which one does NOT belong with the others?`,
      options,
      correctOptionId,
      solutionTrace: trace,
      explanation: `Three of the words (${inGroup.join(", ")}) are ${home.category.toLowerCase()}. "${oddMember}" belongs to a different group (${odd.category.toLowerCase()}), so it is the odd one out.`,
      shortcut: `Find the category that covers three of the four options; the leftover word is the answer.`,
      alternativeMethod: `Mentally label each word with its category — the one whose label differs from the rest is the odd one.`,
      structuralHash: structuralHash({ g: this.id, group: home.category, members: [...inGroup].sort(), odd: oddMember }),
      a11yDescription: `Classification question. Four words are given: ${[...inGroup, oddMember].join(", ")}. Choose the word that does not belong with the others.`,
      logicSignature: this.diversityConfig?.extractLogicSignature({ home: home.category, odd: odd.category, inGroup, oddMember } as unknown as Record<string, unknown>) ?? "",
    };
  },
  predictDifficulty(): number {
    return -0.8;
  },
  diversityConfig: {
    extractLogicSignature: (params: Record<string, unknown>) => {
      return `classification:word:home=${params.home}:odd=${params.odd}`;
    },
    historySize: 200,
    maxRetries: 10,
    similarityThreshold: 1.0,
  },
};

// ---------------------------------------------------------------------------
// 2) Word analogy — A : B :: C : ?
// ---------------------------------------------------------------------------

export const wordAnalogyGenerator: Generator = {
  id: "v.analogy.semantic",
  topic: "Analogies",
  subtopic: "Word Analogy",
  examTags: EXAM_TAGS,
  generate(ctx: GenContext): QuestionInstance {
    const { rng } = ctx;
    // Pick a relation with at least 2 pairs, then two distinct pairs from it.
    const rel = rng.pick(PAIR_RELATIONS.filter((r) => r.pairs.length >= 2));
    const [pair1, pair2] = rng.sample(rel.pairs, 2);
    const [A, B] = pair1;
    const [C, D] = pair2;

    // Distractor pool: the B-side of OTHER pairs in this relation (same type,
    // wrong answer) plus a few cross-relation B-sides. All must differ from D.
    const sameRelBs = rel.pairs.map((p) => p[1]).filter((b) => b !== D && b !== B);
    const crossRelBs = PAIR_RELATIONS.filter((r) => r.relation !== rel.relation)
      .flatMap((r) => r.pairs.map((p) => p[1]));
    const candidates = [
      ...sameRelBs.map((v) => ({ value: v, misconception: `A "${rel.relation}" partner, but of the wrong word` })),
      { value: B, misconception: `Repeated the first pair's answer instead of solving for ${C}` },
      ...crossRelBs.map((v) => ({ value: v, misconception: `A valid word, but not in the "${rel.relation}" relation` })),
    ];
    const distractors = stringDistractors(rng, D, 3, candidates);
    const { options, correctOptionId } = assembleOptions(rng, { text: D }, distractors);

    const trace: Step[] = [
      { text: `Identify the relationship in the first pair: ${A} : ${B}.` },
      { text: `The relation here is "${rel.relation}" — ${B} relates to ${A} as the answer relates to ${C}.` },
      { text: `Applying the same relation to ${C} gives ${D}.` },
    ];

    return {
      generatorId: this.id,
      seed: ctx.seed,
      params: { relation: rel.relation, A, B, C, D },
      topic: this.topic,
      subtopic: this.subtopic,
      examTags: this.examTags,
      difficulty: this.predictDifficulty({ relation: rel.relation }),
      level: "EASY",
      estimatedTimeSec: 40,
      learningObjective: "Recognise the relationship in a word pair and apply it to complete a second pair.",
      prompt: `${A} : ${B} :: ${C} : ?`,
      options,
      correctOptionId,
      solutionTrace: trace,
      explanation: `The pair ${A} : ${B} shows the relation "${rel.relation}". Applying the same relation, ${C} pairs with ${D}.`,
      shortcut: `State the link between the first two words in a short sentence, then plug the third word into that same sentence.`,
      alternativeMethod: `Read the analogy aloud: "${A} is to ${B} as ${C} is to ___" — the word that completes the sentence naturally is the answer.`,
      structuralHash: structuralHash({ g: this.id, relation: rel.relation, A, B, C, D }),
      a11yDescription: `Analogy question. ${A} is to ${B} as ${C} is to what? Choose the word that completes the analogy.`,
      logicSignature: this.diversityConfig?.extractLogicSignature({ relation: rel.relation, A, B, C, D } as unknown as Record<string, unknown>) ?? "",
    };
  },
  predictDifficulty(params: Record<string, unknown>): number {
    const relation = String((params as { relation?: string }).relation ?? "");
    if (relation === "synonyms" || relation === "antonyms") return 0.1;
    if (relation === "country:capital") return 0.2;
    return -0.3;
  },
  diversityConfig: {
    extractLogicSignature: (params: Record<string, unknown>) => {
      return `analogy:word:relation=${params.relation}:C=${params.C}`;
    },
    historySize: 200,
    maxRetries: 10,
    similarityThreshold: 1.0,
  },
};

// ---------------------------------------------------------------------------
// 3) Number classification — odd one out (numeric property), computed exactly
// ---------------------------------------------------------------------------

function isPrime(n: number): boolean {
  if (n < 2) return false;
  for (let i = 2; i * i <= n; i++) {
    if (n % i === 0) return false;
  }
  return true;
}

function isPerfectSquare(n: number): boolean {
  if (n < 0) return false;
  const r = Math.round(Math.sqrt(n));
  return r * r === n;
}

function isPerfectCube(n: number): boolean {
  const r = Math.round(Math.cbrt(n));
  return r * r * r === n;
}

type NumProp = "prime" | "square" | "cube" | "multiple";

export const numberClassificationGenerator: Generator = {
  id: "v.classification.number",
  topic: "Classification",
  subtopic: "Odd One Out (Numbers)",
  examTags: EXAM_TAGS,
  generate(ctx: GenContext): QuestionInstance {
    const { rng } = ctx;
    const prop = rng.pick(["prime", "square", "cube", "multiple"] as const) as NumProp;

    let conforming: number[] = [];
    let oddNumber = 0;
    let propLabel = "";
    let test: (n: number) => boolean;
    let multiplier = 0;

    if (prop === "prime") {
      const primePool = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47];
      conforming = rng.sample(primePool, 3);
      test = isPrime;
      propLabel = "prime numbers";
      // pick a composite not equal to any conforming, in a similar range
      let cand = 0;
      do {
        cand = rng.int(4, 50);
      } while (isPrime(cand) || conforming.includes(cand));
      oddNumber = cand;
    } else if (prop === "square") {
      const squarePool = [4, 9, 16, 25, 36, 49, 64, 81, 100, 121, 144];
      conforming = rng.sample(squarePool, 3);
      test = isPerfectSquare;
      propLabel = "perfect squares";
      let cand = 0;
      do {
        cand = rng.int(5, 150);
      } while (isPerfectSquare(cand) || conforming.includes(cand));
      oddNumber = cand;
    } else if (prop === "cube") {
      const cubePool = [8, 27, 64, 125, 216, 343, 512, 729, 1000];
      conforming = rng.sample(cubePool, 3);
      test = isPerfectCube;
      propLabel = "perfect cubes";
      let cand = 0;
      do {
        cand = rng.int(10, 1000);
      } while (isPerfectCube(cand) || conforming.includes(cand));
      oddNumber = cand;
    } else {
      // multiples of k
      multiplier = rng.int(3, 9);
      const mults: number[] = [];
      for (let i = 2; i <= 12; i++) mults.push(multiplier * i);
      conforming = rng.sample(mults, 3);
      test = (n: number) => n % multiplier === 0;
      propLabel = `multiples of ${multiplier}`;
      // pick a non-multiple in a similar range
      const lo = Math.min(...conforming);
      const hi = Math.max(...conforming);
      let cand = 0;
      do {
        cand = rng.int(lo, hi + multiplier);
      } while (cand % multiplier === 0 || conforming.includes(cand));
      oddNumber = cand;
    }

    // Exact-correctness invariants (defensive; deterministic so always hold):
    // every conforming number passes, the odd one fails.
    const allConform = conforming.every((n) => test(n));
    const oddBreaks = !test(oddNumber);
    if (!allConform || !oddBreaks) {
      // Should never happen given the pools above; guard keeps correctness exact.
      throw new Error(`v.classification.number invariant violated for prop=${prop}`);
    }

    const distractors = conforming.map((n) => ({
      text: String(n),
      misconception: `Is one of the ${propLabel}, so it is NOT the odd one`,
    }));
    const { options, correctOptionId } = assembleOptions(rng, { text: String(oddNumber) }, distractors);

    const trace: Step[] = [
      { text: `Test each number against a common property.` },
      { text: `${conforming.join(", ")} are all ${propLabel}.` },
      { text: `${oddNumber} is not one of the ${propLabel}, so it is the odd one out.` },
    ];

    return {
      generatorId: this.id,
      seed: ctx.seed,
      params: { prop, propLabel, conforming, oddNumber, multiplier: prop === "multiple" ? multiplier : undefined },
      topic: this.topic,
      subtopic: this.subtopic,
      examTags: this.examTags,
      difficulty: this.predictDifficulty({ prop }),
      level: prop === "cube" ? "MEDIUM" : "EASY",
      estimatedTimeSec: 45,
      learningObjective: "Identify the arithmetic property shared by most numbers and find the exception.",
      prompt: `Which number does NOT belong with the others?`,
      options,
      correctOptionId,
      solutionTrace: trace,
      explanation: `Three of the numbers (${conforming.join(", ")}) are ${propLabel}. ${oddNumber} is not, so it is the odd one out.`,
      shortcut: `Ask "are these primes, squares, cubes, or multiples?" — once the property is clear, the lone exception stands out.`,
      alternativeMethod: `Factorise or square-root each number; the one that does not match the shared property is the answer.`,
      structuralHash: structuralHash({ g: this.id, prop, conforming: [...conforming].sort((a, b) => a - b), oddNumber }),
      a11yDescription: `Number classification question. The numbers are ${[...conforming, oddNumber].join(", ")}. Choose the number that does not share the common property.`,
      logicSignature: this.diversityConfig?.extractLogicSignature({ prop, propLabel, conforming, oddNumber, multiplier: prop === "multiple" ? multiplier : undefined } as unknown as Record<string, unknown>) ?? "",
    };
  },
  predictDifficulty(params: Record<string, unknown>): number {
    const prop = String((params as { prop?: string }).prop ?? "");
    if (prop === "cube") return 0.5;
    if (prop === "square" || prop === "multiple") return 0.0;
    return -0.4;
  },
  diversityConfig: {
    extractLogicSignature: (params: Record<string, unknown>) => {
      return `classification:number:prop=${params.prop}`;
    },
    historySize: 200,
    maxRetries: 10,
    similarityThreshold: 1.0,
  },
};

registerGenerator(wordClassificationGenerator);
registerGenerator(wordAnalogyGenerator);
registerGenerator(numberClassificationGenerator);
