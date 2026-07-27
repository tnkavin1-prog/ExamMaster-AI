// ============================================================================
// Verbal Classification Variants — Odd Number Out & Odd Word Out (SSC).
// ============================================================================

import { registerGenerator } from "../../registry";
import { structuralHash } from "../../core/canonical";
import { assembleOptions, stringDistractors, numericDistractors } from "../util";
import type { GenContext, Generator, QuestionInstance, Step } from "../../types";

const EXAM_TAGS = ["SSC CGL", "SSC CHSL", "SSC CPO", "SSC MTS", "RRB NTPC", "RRB Group D", "IBPS PO", "IBPS Clerk", "CPRI", "State PSC"];

function toPlain(obj: unknown): Record<string, unknown> {
  return JSON.parse(JSON.stringify(obj));
}

function computeStructuralHash(generatorId: string, params: Record<string, unknown>, topic: string, subtopic: string, difficulty: number): string {
  return structuralHash({ g: generatorId, p: params, t: topic, s: subtopic, d: difficulty.toFixed(2) });
}

// ============================================================================
// Number Classification — Odd Number Out
// ============================================================================

const NUMBER_PROPERTIES = [
  { name: "prime", check: (n: number) => n > 1 && !Array.from({ length: Math.floor(Math.sqrt(n)) }, (_, i) => i + 2).some(d => n % d === 0) },
  { name: "square", check: (n: number) => Math.sqrt(n) % 1 === 0 },
  { name: "cube", check: (n: number) => Math.round(n ** (1/3)) ** 3 === n },
  { name: "even", check: (n: number) => n % 2 === 0 },
  { name: "multiple_of_3", check: (n: number) => n % 3 === 0 },
  { name: "multiple_of_5", check: (n: number) => n % 5 === 0 },
  { name: "multiple_of_7", check: (n: number) => n % 7 === 0 },
  { name: "fibonacci", check: (n: number) => { let a=0,b=1; while(b<n){[a,b]=[b,a+b];} return b===n || n===0; } },
  { name: "palindrome", check: (n: number) => String(n) === String(n).split("").reverse().join("") },
  { name: "sum_digits_even", check: (n: number) => String(n).split("").reduce((s,d)=>s+Number(d),0)%2===0 },
];

function generateNumberClassification(rng: GenContext["rng"]): {
  params: Record<string, unknown>;
  numbers: number[];
  oddOneOut: number;
  property: string;
  question: string;
  trace: Step[];
} {
  const prop = rng.pick(NUMBER_PROPERTIES);
  const numbers: number[] = [];
  
  // Pick 3 numbers with the property
  const withProp: number[] = [];
  while (withProp.length < 3) {
    const n = rng.int(2, 100);
    if (prop.check(n) && !withProp.includes(n)) withProp.push(n);
  }
  
  // Pick 1 number without the property
  let odd = rng.int(2, 100);
  while (prop.check(odd)) odd = rng.int(2, 100);
  
  const all = [...withProp, odd];
  rng.shuffle(all);
  
  const question = `Find the odd one out: ${all.join(", ")}`;
  const trace: Step[] = [
    { text: `Check each number for property: ${prop.name}.` },
    { text: `${withProp.join(", ")} satisfy the property. ${odd} does not.` },
    { text: `Odd one out: ${odd}.` },
  ];

  return {
    params: { numbers: all, oddOneOut: odd, property: prop.name },
    numbers: all,
    oddOneOut: odd,
    property: prop.name,
    question,
    trace,
  };
}

export const numberClassificationGenerator: Generator = {
  id: "v.classification.num-odd",
  topic: "Classification",
  subtopic: "Odd Number Out",
  examTags: EXAM_TAGS,
  generate(ctx: GenContext): QuestionInstance {
    const { rng } = ctx;
    const { params, oddOneOut, question, trace } = generateNumberClassification(rng);

    const distractors = numericDistractors(rng, oddOneOut, 3, [
      { value: (params.numbers as number[])[rng.int(0, 3)], misconception: "Picked a number with the property" },
      { value: oddOneOut + 1, misconception: "Off by one" },
      { value: oddOneOut - 1, misconception: "Off by one" },
    ]);

    const { options, correctOptionId } = assembleOptions(rng, { text: String(oddOneOut) }, distractors);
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
      level: difficulty < 0.3 ? "EASY" : difficulty < 1 ? "MEDIUM" : "HARD",
      estimatedTimeSec: 40,
      learningObjective: "Identify the number that does not share a common mathematical property (prime, square, cube, even, multiple, fibonacci, palindrome) with the others.",
      prompt: question,
      options,
      correctOptionId,
      solutionTrace: trace,
      explanation: trace.map(t => t.text).join(" "),
      shortcut: "Test each property quickly: even/odd, prime, square, cube, multiple of 3/5/7, palindrome. One will split 3-1.",
      alternativeMethod: "Write property next to each number. The one that differs is the answer.",
      structuralHash: computeStructuralHash(this.id, params, this.topic, this.subtopic, difficulty),
      a11yDescription: `Number classification. Numbers: ${params.numbers}. Find the odd one out.`,
      logicSignature: logicSig,
      diversityAttempt: 0,
    };
  },
  predictDifficulty(params: Record<string, unknown>): number {
    const p = params as { property: string };
    let b = -0.5;
    if (["prime", "fibonacci", "palindrome"].includes(p.property)) b += 0.5;
    if (["square", "cube"].includes(p.property)) b += 0.3;
    return Math.max(-1, Math.min(1.5, b));
  },
  diversityConfig: {
    extractLogicSignature: (params: Record<string, unknown>) => {
      const p = params as { property: string };
      return `classification:number:prop=${p.property}`;
    },
    historySize: 200,
    maxRetries: 10,
    similarityThreshold: 1.0,
  },
};

// ============================================================================
// Word Classification — Odd Word Out
// ============================================================================

const WORD_CATEGORIES = {
  fruits: ["apple", "banana", "orange", "mango", "grape", "peach", "pear", "plum"],
  vegetables: ["carrot", "potato", "tomato", "onion", "spinach", "broccoli", "cabbage", "cauliflower"],
  metals: ["iron", "copper", "gold", "silver", "aluminum", "zinc", "lead", "tin"],
  planets: ["mercury", "venus", "earth", "mars", "jupiter", "saturn", "uranus", "neptune"],
  body_parts: ["heart", "brain", "liver", "kidney", "lung", "stomach", "eye", "ear"],
  instruments: ["guitar", "piano", "violin", "flute", "drums", "trumpet", "saxophone", "cello"],
  countries: ["india", "china", "usa", "russia", "brazil", "japan", "germany", "france"],
  colors: ["red", "blue", "green", "yellow", "black", "white", "orange", "purple"],
};

function generateWordClassification(rng: GenContext["rng"]): {
  params: Record<string, unknown>;
  words: string[];
  oddOneOut: string;
  category: string;
  question: string;
  trace: Step[];
} {
  const categoryNames = Object.keys(WORD_CATEGORIES);
  const category = rng.pick(categoryNames);
  const items = WORD_CATEGORIES[category as keyof typeof WORD_CATEGORIES];
  
  // Pick 3 from category
  const withCat = rng.sample(items, 3);
  
  // Pick 1 from different category
  const otherCats = categoryNames.filter(c => c !== category);
  const otherCat = rng.pick(otherCats);
  const odd = rng.pick(WORD_CATEGORIES[otherCat as keyof typeof WORD_CATEGORIES]);
  
  const all = [...withCat, odd];
  rng.shuffle(all);
  
  const question = `Find the odd one out: ${all.join(", ")}`;
  const trace: Step[] = [
    { text: `Group the words by category. ${withCat.join(", ")} are ${category}.` },
    { text: `${odd} is a ${otherCat}.` },
    { text: `Odd one out: ${odd}.` },
  ];

  return {
    params: { words: all, oddOneOut: odd, category, otherCategory: otherCat },
    words: all,
    oddOneOut: odd,
    category,
    question,
    trace,
  };
}

export const wordClassificationGenerator: Generator = {
  id: "v.classification.word",
  topic: "Classification",
  subtopic: "Odd Word Out",
  examTags: EXAM_TAGS,
  generate(ctx: GenContext): QuestionInstance {
    const { rng } = ctx;
    const { params, oddOneOut, question, trace } = generateWordClassification(rng);

    const categoryWords = (params.words as string[]).filter(w => w !== oddOneOut);
    const oddLower = oddOneOut.toLowerCase();
    const rawCandidates: Array<{ value: string; misconception: string }> = [
      { value: categoryWords[rng.int(0, categoryWords.length - 1)], misconception: "Picked a word from the main category" },
      { value: oddOneOut.split("").reverse().join(""), misconception: "Reversed the odd word" },
      { value: categoryWords[rng.int(0, categoryWords.length - 1)].split("").reverse().join(""), misconception: "Reversed a word from main category" },
      { value: oddOneOut.toUpperCase(), misconception: "Changed case" },
    ];
    const candidates: Array<{ value: string; misconception: string }> = [];
    const seen = new Set<string>();
    for (const c of rawCandidates) {
      const key = c.value.toLowerCase();
      if (candidates.length === 3) break;
      if (seen.has(key) || key === oddLower) continue;
      seen.add(key);
      candidates.push(c);
    }
    const distractors = stringDistractors(rng, oddOneOut, 3, candidates);

    const { options, correctOptionId } = assembleOptions(rng, { text: oddOneOut }, distractors);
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
      level: "EASY",
      estimatedTimeSec: 30,
      learningObjective: "Group words by semantic category (fruits, vegetables, metals, planets, etc.) and identify the outlier.",
      prompt: question,
      options,
      correctOptionId,
      solutionTrace: trace,
      explanation: trace.map(t => t.text).join(" "),
      shortcut: "Quickly categorize: fruits, vegetables, metals, planets, body parts, instruments, countries, colors. The misfit is the answer.",
      alternativeMethod: "Say each word aloud. Three will 'feel' similar. The odd one stands out.",
      structuralHash: computeStructuralHash(this.id, params, this.topic, this.subtopic, difficulty),
      a11yDescription: `Word classification. Words: ${params.words}. Find the odd one out.`,
      logicSignature: logicSig,
      diversityAttempt: 0,
    };
  },
  predictDifficulty(params: Record<string, unknown>): number {
    return -0.5;
  },
  diversityConfig: {
    extractLogicSignature: (params: Record<string, unknown>) => {
      const p = params as { category: string; otherCategory: string };
      return `classification:word:cat=${p.category}:other=${p.otherCategory}`;
    },
    historySize: 200,
    maxRetries: 10,
    similarityThreshold: 1.0,
  },
};

registerGenerator(wordClassificationGenerator);