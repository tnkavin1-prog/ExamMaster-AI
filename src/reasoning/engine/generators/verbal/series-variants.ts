// ============================================================================
// Verbal Series Variants — Prime & Fibonacci patterns (SSC).
// ----------------------------------------------------------------------------
// Extends the base series generator with mathematically-rich patterns.
// ============================================================================

import { registerGenerator } from "../../registry";
import { structuralHash } from "../../core/canonical";
import { assembleOptions, numericDistractors } from "../util";
import type { GenContext, Generator, QuestionInstance, Step } from "../../types";

const EXAM_TAGS = ["SSC CGL", "SSC CHSL", "SSC CPO", "SSC MTS", "RRB NTPC", "RRB Group D", "IBPS PO", "IBPS Clerk", "CPRI", "State PSC"];

// ============================================================================
// Prime Utilities
// ============================================================================

const PRIMES_UNDER_200 = [
  2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71,
  73, 79, 83, 89, 97, 101, 103, 107, 109, 113, 127, 131, 137, 139, 149, 151,
  157, 163, 167, 173, 179, 181, 191, 193, 197, 199,
];

const SEMIPRIMES_UNDER_200 = [4, 6, 9, 10, 14, 15, 21, 22, 25, 26, 33, 34, 35, 38, 39, 46, 49, 51, 55, 57, 58, 62, 65, 69, 74, 77, 82, 85, 86, 87, 91, 93, 94, 95];

function isPrime(n: number): boolean {
  if (n < 2) return false;
  for (let i = 2; i * i <= n; i++) if (n % i === 0) return false;
  return true;
}

function primeGaps(): number[] {
  const gaps: number[] = [];
  for (let i = 1; i < PRIMES_UNDER_200.length; i++) {
    gaps.push(PRIMES_UNDER_200[i] - PRIMES_UNDER_200[i - 1]);
  }
  return gaps;
}

function toPlain(obj: unknown): Record<string, unknown> {
  return JSON.parse(JSON.stringify(obj));
}

function computeStructuralHash(generatorId: string, params: Record<string, unknown>, topic: string, subtopic: string, difficulty: number): string {
  return structuralHash({ g: generatorId, p: params, t: topic, s: subtopic, d: difficulty.toFixed(2) });
}

// ============================================================================
// Prime Series Generator
// ============================================================================

interface PrimeSeriesParams {
  kind: "primes" | "prime_gaps" | "prime_squares" | "prime_plus_k" | "semiprimes";
  startIndex: number;
  count: number;
  k?: number; // for prime_plus_k
}

function generatePrimeSeries(rng: GenContext["rng"]): {
  params: PrimeSeriesParams;
  terms: number[];
  next: number;
  answer: number;
  question: string;
  trace: Step[];
} {
  const kind = rng.pick(["primes", "prime_gaps", "prime_squares", "prime_plus_k", "semiprimes"] as const);
  const len = rng.int(5, 6); // 5-6 terms shown
  let terms: number[] = [];
  let next = 0;
  let rule = "";
  let startIndex = 0;
  let k = 0;

  if (kind === "primes") {
    startIndex = rng.int(0, PRIMES_UNDER_200.length - len - 1);
    terms = PRIMES_UNDER_200.slice(startIndex, startIndex + len);
    next = PRIMES_UNDER_200[startIndex + len];
    rule = "consecutive prime numbers";
  } else if (kind === "prime_gaps") {
    const gaps = primeGaps();
    startIndex = rng.int(0, gaps.length - len - 1);
    terms = gaps.slice(startIndex, startIndex + len);
    next = gaps[startIndex + len];
    rule = "differences between consecutive primes (prime gaps)";
  } else if (kind === "prime_squares") {
    startIndex = rng.int(0, PRIMES_UNDER_200.length - len - 1);
    terms = PRIMES_UNDER_200.slice(startIndex, startIndex + len).map(p => p * p);
    next = PRIMES_UNDER_200[startIndex + len] ** 2;
    rule = "squares of consecutive prime numbers";
  } else if (kind === "prime_plus_k") {
    k = rng.int(1, 5) * rng.pick([-1, 1]);
    startIndex = rng.int(0, PRIMES_UNDER_200.length - len - 1);
    const basePrimes = PRIMES_UNDER_200.slice(startIndex, startIndex + len + 1);
    terms = basePrimes.slice(0, len).map(p => p + k);
    next = basePrimes[len] + k;
    rule = `each term is a prime number ${k > 0 ? "+" : ""}${k}`;
  } else { // semiprimes
    startIndex = rng.int(0, SEMIPRIMES_UNDER_200.length - len - 1);
    terms = SEMIPRIMES_UNDER_200.slice(startIndex, startIndex + len);
    next = SEMIPRIMES_UNDER_200[startIndex + len];
    rule = "semiprimes (product of two primes)";
  }

  const answer = next;
  const question = `Find the next term: ${terms.join(", ")}, ?`;

  const trace: Step[] = [
    { text: `The series follows: ${rule}.` },
    { text: `The terms shown are: ${terms.join(", ")}.` },
    { text: `The next term in the pattern is ${next}.` },
  ];

  return { params: { kind, startIndex, count: len, k }, terms, next, answer, question, trace };
}

export const primeSeriesGenerator: Generator = {
  id: "v.series.prime",
  topic: "Series",
  subtopic: "Prime-based Patterns",
  examTags: EXAM_TAGS,
  generate(ctx: GenContext): QuestionInstance {
    const { rng } = ctx;
    const { params, terms, answer, question, trace } = generatePrimeSeries(rng);

    const distractors = numericDistractors(rng, answer, 3, [
      { value: answer + 1, misconception: "Off-by-one" },
      { value: answer - 1, misconception: "Off-by-one" },
      { value: terms[terms.length - 1] + (terms[terms.length - 1] - terms[terms.length - 2]), misconception: "Assumed constant difference" },
      { value: terms[terms.length - 1] * 2 - terms[terms.length - 2], misconception: "Assumed linear doubling" },
      { value: terms[0], misconception: "Repeated first term" },
    ]);

    const { options, correctOptionId } = assembleOptions(rng, { text: String(answer) }, distractors);
    const difficulty = this.predictDifficulty(params as unknown as Record<string, unknown>);
    const logicSig = this.diversityConfig?.extractLogicSignature(params as unknown as Record<string, unknown>) ?? "";

    return {
      generatorId: this.id,
      seed: ctx.seed,
      params: params as unknown as Record<string, unknown>,
      topic: this.topic,
      subtopic: this.subtopic,
      examTags: this.examTags,
      difficulty,
      level: difficulty < -0.3 ? "EASY" : difficulty < 0.7 ? "MEDIUM" : "HARD",
      estimatedTimeSec: 60,
      learningObjective: "Identify prime-based number series patterns including primes, prime gaps, prime squares, prime±k, and semiprimes.",
      prompt: question,
      options,
      correctOptionId,
      solutionTrace: trace,
      explanation: `The series follows: ${String(trace[0].text).split(": ")[1]}. Next term is ${answer}.`,
      structuralHash: computeStructuralHash(this.id, params as unknown as Record<string, unknown>, this.topic, this.subtopic, difficulty),
      a11yDescription: `Prime series question. Terms: ${terms.join(", ")}. Find the next number.`,
      logicSignature: logicSig,
      diversityAttempt: 0,
    };
  },
  predictDifficulty(params: Record<string, unknown>): number {
    const p = params as unknown as PrimeSeriesParams;
    let b = -0.2;
    if (p.kind === "prime_gaps") b += 0.5;
    if (p.kind === "prime_plus_k") b += 0.3;
    if (p.kind === "semiprimes") b += 0.4;
    b += p.count * 0.05;
    return Math.max(-1, Math.min(1.5, b));
  },
  diversityConfig: {
    extractLogicSignature: (params: Record<string, unknown>) => {
      const p = params as unknown as PrimeSeriesParams;
      return `series:prime:kind=${p.kind}:count=${p.count}${p.k ? `:k=${p.k}` : ""}`;
    },
    historySize: 200,
    maxRetries: 10,
    similarityThreshold: 1.0,
  },
};

// ============================================================================
// Fibonacci/Lucas Series Generator
// ============================================================================

interface FibonacciSeriesParams {
  kind: "fibonacci" | "lucas" | "fibonacci_squares" | "fibonacci_alternate" | "negafibonacci";
  start: [number, number];
  count: number;
}

function generateFibonacciSeries(rng: GenContext["rng"]): {
  params: FibonacciSeriesParams;
  terms: number[];
  next: number;
  answer: number;
  question: string;
  trace: Step[];
} {
  const kind = rng.pick(["fibonacci", "lucas", "fibonacci_squares", "fibonacci_alternate", "negafibonacci"] as const);
  const len = rng.int(5, 6);
  let terms: number[] = [];
  let next = 0;
  let rule = "";
  let start: [number, number] = [0, 1];

  if (kind === "fibonacci") {
    // Classic Fibonacci: 0, 1, 1, 2, 3, 5, 8, 13...
    start = [0, 1];
    terms = [start[0], start[1]];
    for (let i = 2; i < len; i++) {
      terms.push(terms[i - 1] + terms[i - 2]);
    }
    next = terms[len - 1] + terms[len - 2];
    rule = "Fibonacci sequence (each term = sum of previous two)";
  } else if (kind === "lucas") {
    // Lucas: 2, 1, 3, 4, 7, 11, 18...
    start = [2, 1];
    terms = [start[0], start[1]];
    for (let i = 2; i < len; i++) {
      terms.push(terms[i - 1] + terms[i - 2]);
    }
    next = terms[len - 1] + terms[len - 2];
    rule = "Lucas sequence (starts 2, 1; each term = sum of previous two)";
  } else if (kind === "fibonacci_squares") {
    // Squares of Fibonacci: 0, 1, 1, 4, 9, 25, 64...
    start = [0, 1];
    const fib: number[] = [0, 1];
    for (let i = 2; i < len; i++) {
      fib.push(fib[i - 1] + fib[i - 2]);
    }
    terms = fib.map(x => x * x);
    const nextFib = fib[len - 1] + fib[len - 2];
    next = nextFib * nextFib;
    rule = "squares of Fibonacci numbers";
  } else if (kind === "fibonacci_alternate") {
    // Alternating Fibonacci: 0, 1, -1, 2, -3, 5, -8... (F(n) * (-1)^n)
    start = [0, 1];
    const fib: number[] = [0, 1];
    for (let i = 2; i < len; i++) {
      fib.push(fib[i - 1] + fib[i - 2]);
    }
    terms = fib.map((x, i) => i % 2 === 1 ? -x : x);
    const nextFib = fib[len - 1] + fib[len - 2];
    next = len % 2 === 1 ? -nextFib : nextFib;
    rule = "alternating Fibonacci (sign flips each term)";
  } else { // negafibonacci
    // Negafibonacci: 0, 1, -1, 2, -3, 5... F(-n) = (-1)^(n+1) * F(n)
    start = [0, 1];
    const fib: number[] = [0, 1];
    for (let i = 2; i < len + 1; i++) {
      fib.push(fib[i - 1] + fib[i - 2]);
    }
    // Build negafibonacci backwards
    terms = [];
    for (let i = 0; i < len; i++) {
      terms.push(fib[i] * (i % 2 === 1 ? -1 : 1));
    }
    next = fib[len] * (len % 2 === 1 ? -1 : 1);
    rule = "negafibonacci (F(-n) = (-1)^(n+1) F(n))";
  }

  const answer = next;
  const question = `Find the next term: ${terms.join(", ")}, ?`;

  const trace: Step[] = [
    { text: `The series follows: ${rule}.` },
    { text: `The terms shown are: ${terms.join(", ")}.` },
    { text: `The next term is ${next}.` },
  ];

  return { params: { kind, start, count: len }, terms, next, answer, question, trace };
}

export const fibonacciSeriesGenerator: Generator = {
  id: "v.series.fibonacci",
  topic: "Series",
  subtopic: "Fibonacci/Lucas Variants",
  examTags: EXAM_TAGS,
  generate(ctx: GenContext): QuestionInstance {
    const { rng } = ctx;
    const { params, terms, answer, question, trace } = generateFibonacciSeries(rng);

    const distractors = numericDistractors(rng, answer, 3, [
      { value: answer + terms[terms.length - 1], misconception: "Added last term again" },
      { value: answer - terms[terms.length - 2], misconception: "Subtracted second-last term" },
      { value: terms[terms.length - 1] + terms[terms.length - 3], misconception: "Wrong pair summed" },
      { value: terms[terms.length - 1] * 2, misconception: "Doubled last term" },
      { value: terms[0], misconception: "Repeated first term" },
    ]);

    const { options, correctOptionId } = assembleOptions(rng, { text: String(answer) }, distractors);
    const difficulty = this.predictDifficulty(params as unknown as Record<string, unknown>);
    const logicSig = this.diversityConfig?.extractLogicSignature(params as unknown as Record<string, unknown>) ?? "";

    return {
      generatorId: this.id,
      seed: ctx.seed,
      params: params as unknown as Record<string, unknown>,
      topic: this.topic,
      subtopic: this.subtopic,
      examTags: this.examTags,
      difficulty,
      level: difficulty < -0.3 ? "EASY" : difficulty < 0.7 ? "MEDIUM" : "HARD",
      estimatedTimeSec: 75,
      learningObjective: "Identify Fibonacci/Lucas variants including classic, squares, alternating signs, and negafibonacci sequences.",
      prompt: question,
      options,
      correctOptionId,
      solutionTrace: trace,
      explanation: `The series follows: ${String(trace[0].text).split(": ")[1]}. Next term is ${answer}.`,
      structuralHash: computeStructuralHash(this.id, params as unknown as Record<string, unknown>, this.topic, this.subtopic, difficulty),
      a11yDescription: `Fibonacci series question. Terms: ${terms.join(", ")}. Find the next number.`,
      logicSignature: logicSig,
      diversityAttempt: 0,
    };
  },
  predictDifficulty(params: Record<string, unknown>): number {
    const p = params as unknown as FibonacciSeriesParams;
    let b = 0.0;
    if (p.kind === "fibonacci") b = -0.3;
    if (p.kind === "lucas") b = 0.1;
    if (p.kind === "fibonacci_squares") b = 0.6;
    if (p.kind === "fibonacci_alternate") b = 0.5;
    if (p.kind === "negafibonacci") b = 0.7;
    b += p.count * 0.05;
    return Math.max(-1, Math.min(2, b));
  },
  diversityConfig: {
    extractLogicSignature: (params: Record<string, unknown>) => {
      const p = params as unknown as FibonacciSeriesParams;
      return `series:fibonacci:kind=${p.kind}:count=${p.count}:start=${p.start.join(",")}`;
    },
    historySize: 200,
    maxRetries: 10,
    similarityThreshold: 1.0,
  },
};

// Register
registerGenerator(primeSeriesGenerator);
registerGenerator(fibonacciSeriesGenerator);