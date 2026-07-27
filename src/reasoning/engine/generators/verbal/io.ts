// ============================================================================
// Verbal Input-Output — Single Shift (SSC pattern).
// ----------------------------------------------------------------------------
// SSC Classic: "Step 1: largest number moves to leftmost. Step 2: smallest word moves to rightmost..."
// Algorithm: Generate input, define rule, simulate steps, ask for step N.
// ============================================================================

import { registerGenerator } from "../../registry";
import { structuralHash } from "../../core/canonical";
import { assembleOptions, stringDistractors } from "../util";
import type { GenContext, Generator, QuestionInstance, Step } from "../../types";

const EXAM_TAGS = ["SSC CGL", "SSC CHSL", "SSC CPO", "SSC MTS", "RRB NTPC", "RRB Group D", "IBPS PO", "IBPS Clerk", "CPRI", "State PSC"];

const WORDS = ["apple", "banana", "cherry", "delta", "echo", "foxtrot", "golf", "hotel", "india", "juliet", "kilo", "lima", "mike", "november", "oscar", "papa", "quebec", "romeo", "sierra", "tango", "uniform", "victor", "whiskey", "xray", "yankee", "zulu"];
const NUMBERS = Array.from({ length: 50 }, (_, i) => i + 1);

// Helper: convert to plain objects for params
function toPlain(obj: unknown): Record<string, unknown> {
  return JSON.parse(JSON.stringify(obj));
}

// Compute structural hash
function computeStructuralHash(generatorId: string, params: Record<string, unknown>, topic: string, subtopic: string, difficulty: number): string {
  return structuralHash({
    g: generatorId,
    p: params,
    t: topic,
    s: subtopic,
    d: difficulty.toFixed(2),
  });
}

// ============================================================================
// Shift Rule Types
// ============================================================================

type ShiftRule =
  | { type: "word_position"; pattern: "left_to_right" | "right_to_left"; criteria: "alphabetical" | "length" | "vowels" | "consonants" }
  | { type: "number_position"; pattern: "left_to_right" | "right_to_left"; criteria: "ascending" | "descending" | "even_first" | "odd_first" | "prime_first" }
  | { type: "alternate"; wordSide: "left" | "right"; numberSide: "left" | "right" }
  | { type: "interchange"; positions: [number, number] };

// ============================================================================
// Simulate Input-Output steps
// ============================================================================

function simulateSteps(input: string[], rule: ShiftRule, numSteps: number): string[][] {
  const steps: string[][] = [];
  let current = [...input];

  for (let step = 0; step < numSteps; step++) {
    current = applyRule(current, rule);
    steps.push([...current]);
  }

  return steps;
}

function applyRule(arr: string[], rule: ShiftRule): string[] {
  const result = [...arr];
  const isWord = (s: string) => isNaN(Number(s));
  const isNumber = (s: string) => !isNaN(Number(s));

  if (rule.type === "word_position") {
    const words = arr.filter(isWord).map((w, i) => ({ word: w, idx: i }));
    let sortedWords: typeof words;
    
    switch (rule.criteria) {
      case "alphabetical":
        sortedWords = [...words].sort((a, b) => a.word.localeCompare(b.word));
        break;
      case "length":
        sortedWords = [...words].sort((a, b) => a.word.length - b.word.length);
        break;
      case "vowels":
        sortedWords = [...words].sort((a, b) => countVowels(a.word) - countVowels(b.word));
        break;
      case "consonants":
        sortedWords = [...words].sort((a, b) => (a.word.length - countVowels(a.word)) - (b.word.length - countVowels(b.word)));
        break;
    }

    if (rule.pattern === "right_to_left") sortedWords.reverse();

    // Place words one by one
    let wordPos = 0;
    for (let i = 0; i < result.length && wordPos < sortedWords.length; i++) {
      if (isWord(result[i])) {
        result[i] = sortedWords[wordPos].word;
        wordPos++;
      }
    }

  } else if (rule.type === "number_position") {
    const numbers = arr.filter(isNumber).map((n, i) => ({ num: Number(n), idx: i }));
    let sortedNumbers: typeof numbers;
    
    switch (rule.criteria) {
      case "ascending":
        sortedNumbers = [...numbers].sort((a, b) => a.num - b.num);
        break;
      case "descending":
        sortedNumbers = [...numbers].sort((a, b) => b.num - a.num);
        break;
      case "even_first":
        sortedNumbers = [...numbers].sort((a, b) => (a.num % 2 === b.num % 2 ? a.num - b.num : (a.num % 2 === 0 ? -1 : 1)));
        break;
      case "odd_first":
        sortedNumbers = [...numbers].sort((a, b) => (a.num % 2 === b.num % 2 ? a.num - b.num : (a.num % 2 === 1 ? -1 : 1)));
        break;
      case "prime_first":
        sortedNumbers = [...numbers].sort((a, b) => {
          const aPrime = isPrime(a.num);
          const bPrime = isPrime(b.num);
          if (aPrime !== bPrime) return aPrime ? -1 : 1;
          return a.num - b.num;
        });
        break;
    }

    if (rule.pattern === "right_to_left") sortedNumbers.reverse();

    let numPos = 0;
    for (let i = 0; i < result.length && numPos < sortedNumbers.length; i++) {
      if (isNumber(result[i])) {
        result[i] = String(sortedNumbers[numPos].num);
        numPos++;
      }
    }

  } else if (rule.type === "alternate") {
    // Words go to one side, numbers to the other
    const words = arr.filter(isWord);
    const numbers = arr.filter(isNumber).map(Number);
    words.sort(); // alphabetical
    numbers.sort((a, b) => a - b); // ascending
    
    if (rule.wordSide === "left" && rule.numberSide === "right") {
      let w = 0, n = 0;
      for (let i = 0; i < result.length; i++) {
        if (isWord(result[i])) {
          result[i] = words[w++];
        } else {
          result[i] = String(numbers[n++]);
        }
      }
    } else if (rule.wordSide === "right" && rule.numberSide === "left") {
      let w = 0, n = 0;
      for (let i = 0; i < result.length; i++) {
        if (isNumber(result[i])) {
          result[i] = String(numbers[n++]);
        } else {
          result[i] = words[w++];
        }
      }
    } else if (rule.wordSide === "left" && rule.numberSide === "left") {
      // Words then numbers from left
      let w = 0, n = 0;
      for (let i = 0; i < result.length; i++) {
        if (w < words.length) {
          result[i] = words[w++];
        } else {
          result[i] = String(numbers[n++]);
        }
      }
    } else {
      // Numbers then words from left
      let w = 0, n = 0;
      for (let i = 0; i < result.length; i++) {
        if (n < numbers.length) {
          result[i] = String(numbers[n++]);
        } else {
          result[i] = words[w++];
        }
      }
    }

  } else if (rule.type === "interchange") {
    const [pos1, pos2] = rule.positions;
    if (pos1 >= 0 && pos1 < result.length && pos2 >= 0 && pos2 < result.length) {
      [result[pos1], result[pos2]] = [result[pos2], result[pos1]];
    }
  }

  return result;
}

function countVowels(s: string): number {
  return (s.match(/[aeiou]/gi) || []).length;
}

function isPrime(n: number): boolean {
  if (n < 2) return false;
  for (let i = 2; i * i <= n; i++) if (n % i === 0) return false;
  return true;
}

// ============================================================================
// Generate single Input-Output question
// ============================================================================

function generateIOSingleShift(rng: GenContext["rng"]): {
  params: Record<string, unknown>;
  input: string[];
  steps: string[][];
  targetStep: number;
  answer: string;
  question: string;
  trace: Step[];
} {
  const inputLength = rng.int(5, 7);
  const numSteps = rng.int(2, 4);
  const targetStep = rng.int(1, numSteps); // 1-indexed

  // Generate mixed input (words + numbers)
  const wordCount = rng.int(2, inputLength - 2);
  const numberCount = inputLength - wordCount;

  const selectedWords = rng.sample(WORDS, wordCount);
  const selectedNumbers = rng.sample(NUMBERS, numberCount).map(String);

  const input = rng.shuffle([...selectedWords, ...selectedNumbers]);

  // Pick rule
  const ruleType = rng.pick(["word_position", "number_position", "alternate", "interchange"] as const);
  let rule: ShiftRule;

  switch (ruleType) {
    case "word_position":
      rule = {
        type: "word_position",
        pattern: rng.pick(["left_to_right", "right_to_left"]),
        criteria: rng.pick(["alphabetical", "length", "vowels", "consonants"]),
      };
      break;
    case "number_position":
      rule = {
        type: "number_position",
        pattern: rng.pick(["left_to_right", "right_to_left"]),
        criteria: rng.pick(["ascending", "descending", "even_first", "odd_first", "prime_first"]),
      };
      break;
    case "alternate":
      rule = {
        type: "alternate",
        wordSide: rng.pick(["left", "right"]),
        numberSide: rng.pick(["left", "right"]),
      };
      break;
    case "interchange":
      const pos1 = rng.int(0, inputLength - 1);
      let pos2 = rng.int(0, inputLength - 1);
      while (pos2 === pos1) pos2 = rng.int(0, inputLength - 1);
      rule = { type: "interchange", positions: [pos1, pos2] };
      break;
  }

  // Simulate steps
  const steps = simulateSteps(input, rule, numSteps);
  const targetArr = steps[targetStep - 1];
  const answer = targetArr.join(", ");

  // Build question
  const stepDisplay = steps.map((s, i) => `Step ${i + 1}: ${s.join(" ")}`).join("\n");
  const question = `Input: ${input.join(" ")}\n${stepDisplay}\n\nWhat will be Step ${targetStep}?`;

  // Trace
  const trace: Step[] = [
    { text: `Input: ${input.join(" ")}` },
    { text: `Rule: ${describeRule(rule)}` },
  ];
  steps.forEach((s, i) => {
    trace.push({ text: `Step ${i + 1}: ${s.join(" ")}` });
  });
  trace.push({ text: `Therefore, Step ${targetStep} is: ${answer}` });

  return {
    params: {
      input,
      rule: toPlain(rule),
      steps: numSteps,
      targetStep,
    },
    input,
    steps,
    targetStep,
    answer,
    question,
    trace,
  };
}

function describeRule(rule: ShiftRule): string {
  if (rule.type === "word_position") {
    return `Words arranged ${rule.pattern === "left_to_right" ? "left to right" : "right to left"} by ${rule.criteria}`;
  }
  if (rule.type === "number_position") {
    return `Numbers arranged ${rule.pattern === "left_to_right" ? "left to right" : "right to left"} by ${rule.criteria}`;
  }
  if (rule.type === "alternate") {
    return `Words to ${rule.wordSide}, numbers to ${rule.numberSide}`;
  }
  return `Interchange positions ${rule.positions[0]} and ${rule.positions[1]}`;
}

// ============================================================================
// Generator
// ============================================================================

export const ioSingleShiftGenerator: Generator = {
  id: "v.io.single_shift",
  topic: "Input-Output",
  subtopic: "Single Shift",
  examTags: EXAM_TAGS,
  generate(ctx: GenContext): QuestionInstance {
    const { rng } = ctx;
    const { params, input, steps, targetStep, answer, question, trace } = generateIOSingleShift(rng);

    // Generate distractors: other steps, wrong order, partial
    // Build candidate pool ensuring uniqueness from answer
    const candidates: { value: string; misconception: string }[] = [
      { value: steps[Math.max(0, targetStep - 2)].join(", "), misconception: "Previous step instead of target" },
      { value: steps[Math.min(steps.length - 1, targetStep)].join(", "), misconception: "Next step instead of target" },
      { value: steps[0].join(", "), misconception: "First step instead of target" },
      { value: input.join(", "), misconception: "Input instead of step" },
      { value: steps[steps.length - 1].reverse().join(", "), misconception: "Reversed final step" },
      { value: steps[steps.length - 1].join(", "), misconception: "Final step instead of target" },
    ];

    // Filter out candidates that match the answer
    const validCandidates = candidates.filter(c => c.value !== answer);
    
    // Add more generic distractors if needed
    while (validCandidates.length < 5) {
      validCandidates.push({
        value: rng.shuffle([...input]).join(", "),
        misconception: "Shuffled input"
      });
      validCandidates.push({
        value: rng.shuffle([...steps[steps.length - 1]]).join(", "),
        misconception: "Shuffled final step"
      });
    }

    const distractors = stringDistractors(rng, answer, 3, validCandidates);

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
      level: difficulty < -0.5 ? "EASY" : difficulty < 0.5 ? "MEDIUM" : "HARD",
      estimatedTimeSec: 120,
      learningObjective: "Simulate step-by-step Input-Output rearrangement with single shift rules (word/number position, alternate, interchange).",
      prompt: question,
      options,
      correctOptionId,
      solutionTrace: trace,
      explanation: trace.map(t => t.text).join(" "),
      shortcut: "Identify if rule acts on words or numbers. Track one element per step. The pattern is consistent across steps.",
      alternativeMethod: "Write step 0 (input). Apply rule mentally to get step 1. Repeat until target step.",
      structuralHash: computeStructuralHash(this.id, params, this.topic, this.subtopic, difficulty),
      a11yDescription: `Input-Output single shift. Input: ${input.join(", ")}. Rule: ${describeRule(params.rule as ShiftRule)}. Question: What is Step ${targetStep}?`,
      logicSignature: logicSig,
      diversityAttempt: 0,
    };
  },
  predictDifficulty(params: Record<string, unknown>): number {
    const p = params as { input: string[]; rule: ShiftRule; steps: number; targetStep: number };
    let b = -0.2;
    b += (p.input.length - 5) * 0.1;
    b += p.steps * 0.15;
    if (p.rule.type === "alternate") b += 0.3;
    if (p.rule.type === "word_position" && (p.rule.criteria === "vowels" || p.rule.criteria === "consonants")) b += 0.2;
    return Math.max(-1, Math.min(1.5, b));
  },
  diversityConfig: {
    extractLogicSignature: (params: Record<string, unknown>) => {
      const p = params as { input: string[]; rule: ShiftRule; steps: number; targetStep: number };
      const rule = p.rule;
      if (rule.type === "word_position") return `io:single:word:${rule.pattern}:${rule.criteria}:len=${p.input.length}`;
      if (rule.type === "number_position") return `io:single:number:${rule.pattern}:${rule.criteria}:len=${p.input.length}`;
      if (rule.type === "alternate") return `io:single:alt:${rule.wordSide}:${rule.numberSide}:len=${p.input.length}`;
      return `io:single:interchange:pos=${rule.positions.join(",")}:len=${p.input.length}`;
    },
    historySize: 200,
    maxRetries: 10,
    similarityThreshold: 1.0,
  },
};

registerGenerator(ioSingleShiftGenerator);

// ============================================================================
// v.io.double_shift — Input-Output, Double Shift.
// ----------------------------------------------------------------------------
// Two rules run in parallel: rule1 acts on words, rule2 acts on numbers.
// Each step, words are rearranged by rule1 AND numbers by rule2 independently.
// Higher difficulty than single shift because both patterns must be tracked.
// ============================================================================

type DoubleShiftRule =
  | { type: "word_position"; pattern: "left_to_right" | "right_to_left"; criteria: "alphabetical" | "length" | "vowels" | "consonants" }
  | { type: "number_position"; pattern: "left_to_right" | "right_to_left"; criteria: "ascending" | "descending" | "even_first" | "odd_first" | "prime_first" };

interface DoubleShiftSetup {
  params: Record<string, unknown>;
  input: string[];
  steps: string[][];
  targetStep: number;
  answer: string;
  question: string;
  trace: Step[];
}

function generateIODoubleShift(rng: GenContext["rng"]): DoubleShiftSetup {
  const inputLength = rng.int(6, 8);
  const numSteps = rng.int(2, 4);
  const targetStep = rng.int(1, numSteps);

  const wordCount = Math.floor(inputLength / 2) + rng.int(0, 1);
  const numberCount = inputLength - wordCount;

  const selectedWords = rng.sample(WORDS, wordCount);
  const selectedNumbers = rng.sample(NUMBERS, numberCount).map(String);
  const input = rng.shuffle([...selectedWords, ...selectedNumbers]);

  const isWord = (s: string) => isNaN(Number(s));
  const isNumber_ = (s: string) => !isNaN(Number(s));

  const ruleTypes = ["word_position", "number_position"] as const;
  const wordRule: DoubleShiftRule = {
    type: "word_position",
    pattern: rng.pick(["left_to_right", "right_to_left"]),
    criteria: rng.pick(["alphabetical", "length", "vowels", "consonants"]),
  };
  const numberRule: DoubleShiftRule = {
    type: "number_position",
    pattern: rng.pick(["left_to_right", "right_to_left"]),
    criteria: rng.pick(["ascending", "descending", "even_first", "odd_first", "prime_first"]),
  };

  function applyWordRule(arr: string[], rule: DoubleShiftRule): string[] {
    const result = [...arr];
    const words = arr.filter(isWord).map((w, i) => ({ word: w, idx: i }));
    let sorted: typeof words = [...words];
    if (rule.criteria === "alphabetical") sorted.sort((a, b) => a.word.localeCompare(b.word));
    else if (rule.criteria === "length") sorted.sort((a, b) => a.word.length - b.word.length);
    else if (rule.criteria === "vowels") sorted.sort((a, b) => countVowels(a.word) - countVowels(b.word));
    else if (rule.criteria === "consonants") sorted.sort((a, b) => (a.word.length - countVowels(a.word)) - (b.word.length - countVowels(b.word)));
    if (rule.pattern === "right_to_left") sorted.reverse();
    let pos = 0;
    for (let i = 0; i < result.length && pos < sorted.length; i++) {
      if (isWord(result[i])) { result[i] = sorted[pos].word; pos++; }
    }
    return result;
  }

  function applyNumberRule(arr: string[], rule: DoubleShiftRule): string[] {
    const result = [...arr];
    const nums = arr.filter(isNumber_).map((n, i) => ({ num: Number(n), idx: i }));
    let sorted: typeof nums = [...nums];
    if (rule.criteria === "ascending") sorted.sort((a, b) => a.num - b.num);
    else if (rule.criteria === "descending") sorted.sort((a, b) => b.num - a.num);
    else if (rule.criteria === "even_first") sorted.sort((a, b) => (a.num % 2 === b.num % 2 ? a.num - b.num : (a.num % 2 === 0 ? -1 : 1)));
    else if (rule.criteria === "odd_first") sorted.sort((a, b) => (a.num % 2 === b.num % 2 ? a.num - b.num : (a.num % 2 === 1 ? -1 : 1)));
    else if (rule.criteria === "prime_first") sorted.sort((a, b) => { const ap = isPrime(a.num), bp = isPrime(b.num); if (ap !== bp) return ap ? -1 : 1; return a.num - b.num; });
    if (rule.pattern === "right_to_left") sorted.reverse();
    let pos = 0;
    for (let i = 0; i < result.length && pos < sorted.length; i++) {
      if (isNumber_(result[i])) { result[i] = String(sorted[pos].num); pos++; }
    }
    return result;
  }

  function applyDoubleShift(arr: string[]): string[] {
    const wordArranged = applyWordRule(arr, wordRule);
    return applyNumberRule(wordArranged, numberRule);
  }

  const steps: string[][] = [];
  let current = [...input];
  for (let step = 0; step < numSteps; step++) {
    current = applyDoubleShift(current);
    steps.push([...current]);
  }

  const targetArr = steps[targetStep - 1];
  const answer = targetArr.join(", ");

  const wordCriteriaWord: Record<string, string> = { alphabetical: "alphabetical order", length: "length", vowels: "vowel count", consonants: "consonant count" };
  const numCriteriaWord: Record<string, string> = { ascending: "ascending order", descending: "descending order", even_first: "evens first", odd_first: "odds first", prime_first: "primes first" };

  const question = [
    `Input: ${input.join(" ")}`,
    `(Words are arranged ${wordRule.pattern === "left_to_right" ? "left to right" : "right to left"} by ${wordCriteriaWord[wordRule.criteria]}, numbers by ${numCriteriaWord[numberRule.criteria]} in each step)`,
    ...steps.map((s, i) => `Step ${i + 1}: ${s.join(" ")}`),
    `\nWhat is Step ${targetStep}?`,
  ].join("\n");

  const trace: Step[] = [
    { text: `Input: ${input.join(" ")}` },
    { text: `Rule 1 (words): arrange ${wordRule.pattern === "left_to_right" ? "left to right" : "right to left"} by ${wordCriteriaWord[wordRule.criteria]}` },
    { text: `Rule 2 (numbers): arrange ${numberRule.pattern === "left_to_right" ? "left to right" : "right to left"} by ${numCriteriaWord[numberRule.criteria]}` },
    ...steps.map((s, i) => ({ text: `Step ${i + 1}: ${s.join(" ")}` })),
    { text: `Therefore Step ${targetStep} is: ${answer}` },
  ];

  return {
    params: { input, wordRule: JSON.parse(JSON.stringify(wordRule)), numberRule: JSON.parse(JSON.stringify(numberRule)), steps: numSteps, targetStep },
    input, steps, targetStep, answer, question, trace,
  };
}

export const ioDoubleShiftGenerator: Generator = {
  id: "v.io.double_shift",
  topic: "Input-Output",
  subtopic: "Double Shift",
  examTags: EXAM_TAGS,

  generate(ctx: GenContext): QuestionInstance {
    const { rng } = ctx;
    const setup = generateIODoubleShift(rng);

    const candidates: Array<{ value: string; misconception: string }> = [
      { value: setup.steps[Math.max(0, setup.targetStep - 2)].join(", "), misconception: "Previous step instead of target" },
      { value: setup.steps[Math.min(setup.steps.length - 1, setup.targetStep)].join(", "), misconception: "Next step instead of target" },
      { value: setup.steps[0].join(", "), misconception: "First step instead of target" },
      { value: setup.input.join(", "), misconception: "Input instead of step" },
      { value: setup.steps[setup.steps.length - 1].join(", "), misconception: "Final step instead of target" },
    ];
    const validCandidates = candidates.filter(c => c.value !== setup.answer);
    while (validCandidates.length < 5) {
      validCandidates.push({ value: rng.shuffle([...setup.input]).join(", "), misconception: "Shuffled input" });
    }
    const distractors = stringDistractors(rng, setup.answer, 3, validCandidates);
    const { options, correctOptionId } = assembleOptions(rng, { text: setup.answer }, distractors);
    const difficulty = this.predictDifficulty(setup.params);

    return {
      generatorId: this.id, seed: ctx.seed, params: setup.params,
      topic: this.topic, subtopic: this.subtopic, examTags: this.examTags,
      difficulty,
      level: difficulty < -0.5 ? "EASY" : difficulty < 0.5 ? "MEDIUM" : "HARD",
      estimatedTimeSec: 150,
      learningObjective: "Simulate step-by-step Input-Output with two parallel shift rules (one for words, one for numbers).",
      prompt: setup.question,
      options, correctOptionId, solutionTrace: setup.trace,
      explanation: setup.trace.map(t => t.text).join(" "),
      shortcut: "Track words and numbers independently. Apply the word rule to word positions, the number rule to number positions in each step.",
      alternativeMethod: "Write the input as two separate lists (words and numbers). Apply each rule to its list independently, then merge back by position.",
      structuralHash: computeStructuralHash(this.id, setup.params, this.topic, this.subtopic, difficulty),
      a11yDescription: `Input-Output double shift. Input: ${setup.input.join(", ")}. Words arranged by one rule, numbers by another. Find Step ${setup.targetStep}.`,
      logicSignature: this.diversityConfig?.extractLogicSignature(setup.params) ?? "",
      diversityAttempt: 0,
    };
  },

  predictDifficulty(params: Record<string, unknown>): number {
    const p = params as { input: string[]; steps: number };
    let b = 0.3;
    b += (p.input.length - 6) * 0.15;
    b += p.steps * 0.2;
    return Math.max(-0.5, Math.min(2.0, b));
  },

  diversityConfig: {
    extractLogicSignature: (params: Record<string, unknown>) => {
      const p = params as { input: string[]; wordRule: DoubleShiftRule; numberRule: DoubleShiftRule; steps: number };
      return `io:double:${p.wordRule.criteria}:${p.wordRule.pattern}:${p.numberRule.criteria}:${p.numberRule.pattern}:len=${p.input.length}`;
    },
    historySize: 200,
    maxRetries: 10,
    similarityThreshold: 1.0,
  },
};

registerGenerator(ioDoubleShiftGenerator);