// ============================================================================
// Verbal logic — coding/decoding, direction sense, ranking, number analogy.
// ----------------------------------------------------------------------------
// Every question is generated FROM a rule, so the answer is computed exactly
// (provably correct). Distractors encode the classic near-miss errors that
// real candidates make (wrong shift, total path vs straight line, off-by-one
// in row counting, double vs square, etc.).
// ============================================================================

import { registerGenerator } from "../../registry";
import { structuralHash } from "../../core/canonical";
import { assembleOptions, stringDistractors, numericDistractors } from "../util";
import type { GenContext, Generator, QuestionInstance, Step } from "../../types";

const EXAM_TAGS = ["SSC CGL", "SSC CHSL", "SSC CPO", "SSC MTS", "RRB NTPC", "RRB Group D", "IBPS PO", "IBPS Clerk", "CPRI"];

// Alphabet helpers (A=0 .. Z=25, wrap-around modulo 26).
const A = "A".charCodeAt(0);
const toLetter = (n: number): string => String.fromCharCode(A + (((n % 26) + 26) % 26));
const fromLetter = (c: string): number => c.charCodeAt(0) - A;

/** Encode a word by shifting each letter by +k (forward) or -k (backward). */
function shiftWord(word: string, k: number, forward: boolean): string {
  const dir = forward ? 1 : -1;
  return word
    .split("")
    .map((ch) => toLetter(fromLetter(ch) + dir * k))
    .join("");
}

// ---------------------------------------------------------------------------
// 1. Coding-Decoding — letter shift cipher
// ---------------------------------------------------------------------------

const CIPHER_WORDS = ["TIGER", "PLANT", "HORSE", "BRAVE", "LIGHT", "STONE", "CRANE", "FROST", "GRACE", "DRIVE"];

export const letterShiftGenerator: Generator = {
  id: "v.coding.letter-shift",
  topic: "Coding-Decoding",
  subtopic: "Letter Shift Cipher",
  examTags: EXAM_TAGS,
  generate(ctx: GenContext): QuestionInstance {
    const { rng } = ctx;
    const k = rng.int(1, 4);
    const forward = rng.bool();
    const [sample, target] = rng.sample(CIPHER_WORDS, 2);
    const sampleCode = shiftWord(sample, k, forward);
    const answer = shiftWord(target, k, forward);

    const dirWord = forward ? "forward" : "backward";
    const reversed = target.split("").reverse().join("");

    const distractors = stringDistractors(rng, answer, 3, [
      { value: shiftWord(target, k + 1, forward), misconception: `Shifted by ${k + 1} instead of ${k}` },
      { value: shiftWord(target, Math.max(1, k - 1), forward), misconception: `Shifted by ${Math.max(1, k - 1)} instead of ${k}` },
      { value: shiftWord(target, k, !forward), misconception: `Shifted in the opposite direction` },
      { value: reversed, misconception: `Reversed the word instead of shifting it` },
      { value: shiftWord(reversed, k, forward), misconception: `Reversed the word and then shifted` },
    ]);
    const { options, correctOptionId } = assembleOptions(rng, { text: answer }, distractors);

    const trace: Step[] = [
      { text: `In the code, "${sample}" becomes "${sampleCode}". Comparing letter by letter, each letter moves ${k} place(s) ${dirWord} in the alphabet.` },
      { text: `Apply the same rule to "${target}": shift every letter ${k} place(s) ${dirWord} (wrapping A↔Z).` },
      { text: `That gives "${answer}".` },
    ];
    return {
      generatorId: this.id,
      seed: ctx.seed,
      params: { sample, sampleCode, target, k, forward, answer },
      topic: this.topic,
      subtopic: this.subtopic,
      examTags: this.examTags,
      difficulty: this.predictDifficulty({ k, forward }),
      level: forward ? "EASY" : "MEDIUM",
      estimatedTimeSec: 40,
      learningObjective: "Infer a letter-shift coding rule from an example and apply it to a new word.",
      prompt: `In a certain code, "${sample}" is written as "${sampleCode}". How is "${target}" written in that code?`,
      options,
      correctOptionId,
      solutionTrace: trace,
      explanation: `Each letter is shifted ${k} place(s) ${dirWord} in the alphabet (with A↔Z wrap-around). Applying this to "${target}" gives "${answer}".`,
      shortcut: `Find the gap between the first letters of the sample word and its code; that gap is the shift to apply to every letter.`,
      alternativeMethod: `Number the alphabet A=1…Z=26, add (or subtract) the shift to each letter's number, and convert back.`,
      structuralHash: structuralHash({ g: this.id, target, k, forward, answer }),
      a11yDescription: `Coding-decoding question. The word "${sample}" is coded as "${sampleCode}". Determine the code for "${target}".`,
      logicSignature: this.diversityConfig?.extractLogicSignature({ sample, sampleCode, target, k, forward, answer } as unknown as Record<string, unknown>) ?? "",
    };
  },
  predictDifficulty(params: Record<string, unknown>): number {
    const k = Number((params as { k?: number }).k ?? 1);
    const forward = Boolean((params as { forward?: boolean }).forward);
    let b = -0.6;
    if (!forward) b += 0.5;
    if (k >= 3) b += 0.2;
    return b;
  },
  diversityConfig: {
    extractLogicSignature: (params: Record<string, unknown>) => {
      return `coding:letter-shift:k=${params.k}:forward=${params.forward}:target=${params.target}`;
    },
    historySize: 200,
    maxRetries: 10,
    similarityThreshold: 1.0,
  },
};

// ---------------------------------------------------------------------------
// 2. Direction Sense — shortest distance (Pythagorean net displacement)
// ---------------------------------------------------------------------------

type Triple = readonly [number, number, number]; // [a, b, hypotenuse]
const TRIPLES: Triple[] = [
  [3, 4, 5],
  [6, 8, 10],
  [5, 12, 13],
  [9, 12, 15],
  [8, 15, 17],
];

export const directionDistanceGenerator: Generator = {
  id: "v.direction.distance",
  topic: "Direction Sense",
  subtopic: "Shortest Distance",
  examTags: EXAM_TAGS,
  generate(ctx: GenContext): QuestionInstance {
    const { rng } = ctx;
    const [legX, legY, hyp] = rng.pick(TRIPLES);

    // Choose net horizontal/vertical orientation. dx = net East(+)/West(-),
    // dy = net North(+)/South(-). We split each net leg into two same-direction
    // moves so the path has several segments but the net is the chosen triple.
    const eastSign = rng.bool() ? 1 : -1; // +1 East, -1 West
    const northSign = rng.bool() ? 1 : -1; // +1 North, -1 South
    const dx = legX * eastSign;
    const dy = legY * northSign;

    // Split each leg into two positive integer parts to build a multi-leg walk.
    const xPart = rng.int(1, legX - 1);
    const yPart = rng.int(1, legY - 1);
    const eDir = eastSign > 0 ? "East" : "West";
    const nDir = northSign > 0 ? "North" : "South";

    // Build move list (order randomized but net stays the triple).
    const legs = [
      { dist: xPart, dir: eDir, axis: "x" as const, sign: eastSign },
      { dist: legX - xPart, dir: eDir, axis: "x" as const, sign: eastSign },
      { dist: yPart, dir: nDir, axis: "y" as const, sign: northSign },
      { dist: legY - yPart, dir: nDir, axis: "y" as const, sign: northSign },
    ];
    const ordered = rng.shuffle(legs);
    const moveText = ordered.map((l) => `${l.dist} m ${l.dir}`).join(", then ");
    const totalPath = legs.reduce((s, l) => s + l.dist, 0); // = legX + legY
    const manhattan = Math.abs(dx) + Math.abs(dy); // = legX + legY here, but kept explicit

    const answer = hyp;
    const distractors = numericDistractors(
      rng,
      answer,
      3,
      [
        { value: totalPath, misconception: "Added all the leg lengths (total path) instead of the straight-line distance" },
        { value: manhattan, misconception: "Used the Manhattan distance |dx| + |dy| instead of the hypotenuse" },
        { value: hyp + 1, misconception: "Off-by-one when computing the hypotenuse" },
        { value: hyp - 1, misconception: "Off-by-one when computing the hypotenuse" },
        { value: legX + legY - 1, misconception: "Mis-added the net displacement" },
      ],
      { positiveOnly: true },
    );
    const { options, correctOptionId } = assembleOptions(rng, { text: String(answer) }, distractors);

    const trace: Step[] = [
      { text: `Track net movement on two axes. East/West cancel to a net ${Math.abs(dx)} m ${eDir.toLowerCase()}, and North/South cancel to a net ${Math.abs(dy)} m ${nDir.toLowerCase()}.` },
      { text: `The straight-line distance is the hypotenuse: √(${Math.abs(dx)}² + ${Math.abs(dy)}²) = √(${Math.abs(dx) ** 2} + ${Math.abs(dy) ** 2}) = √${Math.abs(dx) ** 2 + Math.abs(dy) ** 2}.` },
      { text: `So the shortest distance from the start is ${answer} m.` },
    ];
    return {
      generatorId: this.id,
      seed: ctx.seed,
      params: { moveText, dx, dy, hyp: answer, legX, legY },
      topic: this.topic,
      subtopic: this.subtopic,
      examTags: this.examTags,
      difficulty: this.predictDifficulty({ hyp: answer }),
      level: "MEDIUM",
      estimatedTimeSec: 60,
      learningObjective: "Resolve a multi-leg walk into net displacement and find the straight-line distance.",
      prompt: `A person starts from a point and walks ${moveText}. What is the shortest (straight-line) distance from the starting point?`,
      options,
      correctOptionId,
      solutionTrace: trace,
      explanation: `Net horizontal displacement is ${Math.abs(dx)} m and net vertical displacement is ${Math.abs(dy)} m. The shortest distance is the hypotenuse √(${Math.abs(dx)}² + ${Math.abs(dy)}²) = ${answer} m.`,
      shortcut: `Add up all East/West moves into one net value and all North/South moves into another, then apply the Pythagorean theorem.`,
      alternativeMethod: `Sketch the path on a grid, mark start and end, and measure the diagonal using a² + b² = c².`,
      structuralHash: structuralHash({ g: this.id, dx, dy, hyp: answer }),
      a11yDescription: `Direction sense question. A person walks ${moveText}. Find the straight-line distance back to the start.`,
      logicSignature: this.diversityConfig?.extractLogicSignature({ moveText, dx, dy, hyp: answer, legX, legY } as unknown as Record<string, unknown>) ?? "",
    };
  },
  predictDifficulty(params: Record<string, unknown>): number {
    const hyp = Number((params as { hyp?: number }).hyp ?? 5);
    return hyp <= 5 ? 0.1 : hyp <= 10 ? 0.4 : 0.7;
  },
  diversityConfig: {
    extractLogicSignature: (params: Record<string, unknown>) => {
      return `direction:distance:dx=${params.dx}:dy=${params.dy}`;
    },
    historySize: 200,
    maxRetries: 10,
    similarityThreshold: 1.0,
  },
};

// ---------------------------------------------------------------------------
// 3. Ranking & Ordering — position in a row
// ---------------------------------------------------------------------------

const PEOPLE = ["Anil", "Bina", "Chitra", "Deepak", "Esha", "Farhan", "Gita", "Hari", "Ira", "Jay"];

export const rankingRowGenerator: Generator = {
  id: "v.ranking.row",
  topic: "Ranking & Ordering",
  subtopic: "Position in a Row",
  examTags: EXAM_TAGS,
  generate(ctx: GenContext): QuestionInstance {
    const { rng } = ctx;
    const L = rng.int(3, 15); // position from left
    const R = rng.int(3, 15); // position from right
    const total = L + R - 1;
    const person = rng.pick(PEOPLE);

    // Two question modes: total people, or position from the other (left) end.
    const askTotal = rng.bool();
    const otherEnd = total - L + 1; // position from the right == R, but phrased the other way

    let answer: number;
    let prompt: string;
    let learningObjective: string;
    let candidates: Array<{ value: number; misconception: string }>;

    if (askTotal) {
      answer = total;
      prompt = `In a row, ${person} is ${L}th from the left end and ${R}th from the right end. How many people are there in the row?`;
      learningObjective = "Combine left-rank and right-rank to count the total people in a row.";
      candidates = [
        { value: L + R, misconception: "Added the two ranks but forgot to subtract the double-counted person (−1)" },
        { value: L + R - 2, misconception: "Subtracted 2 instead of 1" },
        { value: Math.max(L, R), misconception: "Took only the larger rank" },
        { value: total + 1, misconception: "Off-by-one in the total" },
      ];
    } else {
      // Position from the OTHER end (from the right) given position from left and total.
      // For a person Lth from the left in a row of `total`, position from right = total - L + 1 = R.
      answer = R;
      prompt = `In a row of ${total} people, ${person} is ${L}th from the left end. What is ${person}'s position from the right end?`;
      learningObjective = "Convert a position from one end of a row to the position from the other end.";
      candidates = [
        { value: total - L, misconception: "Forgot the +1 (used total − position instead of total − position + 1)" },
        { value: total - L + 2, misconception: "Added one too many" },
        { value: L, misconception: "Repeated the position from the left" },
        { value: total - R + 1, misconception: "Mixed up which end to count from" },
      ];
    }

    const distractors = numericDistractors(rng, answer, 3, candidates, { positiveOnly: true });
    const { options, correctOptionId } = assembleOptions(rng, { text: String(answer) }, distractors);

    const trace: Step[] = askTotal
      ? [
          { text: `When a person's position is counted from both ends, that person is counted once from each side — so they are double-counted.` },
          { text: `Total = (rank from left) + (rank from right) − 1 = ${L} + ${R} − 1.` },
          { text: `So there are ${answer} people in the row.` },
        ]
      : [
          { text: `In a row of ${total}, a person who is ${L}th from the left has (total − left-rank + 1) people-or-position from the right.` },
          { text: `Position from right = ${total} − ${L} + 1.` },
          { text: `So ${person} is ${answer}th from the right end.` },
        ];

    return {
      generatorId: this.id,
      seed: ctx.seed,
      params: { L, R, total, askTotal, answer, person },
      topic: this.topic,
      subtopic: this.subtopic,
      examTags: this.examTags,
      difficulty: this.predictDifficulty({ askTotal }),
      level: "EASY",
      estimatedTimeSec: 35,
      learningObjective,
      prompt,
      options,
      correctOptionId,
      solutionTrace: trace,
      explanation: askTotal
        ? `Total people = left-rank + right-rank − 1 = ${L} + ${R} − 1 = ${answer}. The −1 avoids counting ${person} twice.`
        : `Position from the right = total − left-rank + 1 = ${total} − ${L} + 1 = ${answer}.`,
      shortcut: `Remember the formula: Total = Left-rank + Right-rank − 1. Rearrange it to find whichever quantity is missing.`,
      alternativeMethod: `Draw the row as boxes, mark ${person}, and physically count the people on each side.`,
      structuralHash: structuralHash({ g: this.id, L, R, total, askTotal, answer }),
      a11yDescription: `Ranking question. ${prompt}`,
      logicSignature: this.diversityConfig?.extractLogicSignature({ L, R, total, askTotal, answer, person } as unknown as Record<string, unknown>) ?? "",
    };
  },
  predictDifficulty(params: Record<string, unknown>): number {
    return Boolean((params as { askTotal?: boolean }).askTotal) ? -0.7 : -0.4;
  },
  diversityConfig: {
    extractLogicSignature: (params: Record<string, unknown>) => {
      return `ranking:row:askTotal=${params.askTotal}:L=${params.L}:R=${params.R}`;
    },
    historySize: 200,
    maxRetries: 10,
    similarityThreshold: 1.0,
  },
};

// ---------------------------------------------------------------------------
// 4. Analogies — number analogy
// ---------------------------------------------------------------------------

type NumRelation =
  | { kind: "mul"; k: number }
  | { kind: "add"; k: number }
  | { kind: "square" }
  | { kind: "squarePlus"; k: number }
  | { kind: "nextMultiple"; k: number };

function applyRelation(rel: NumRelation, x: number): number {
  switch (rel.kind) {
    case "mul":
      return x * rel.k;
    case "add":
      return x + rel.k;
    case "square":
      return x * x;
    case "squarePlus":
      return x * x + rel.k;
    case "nextMultiple":
      // smallest multiple of k strictly greater than x
      return (Math.floor(x / rel.k) + 1) * rel.k;
  }
}

function describeRelation(rel: NumRelation): string {
  switch (rel.kind) {
    case "mul":
      return `multiply by ${rel.k}`;
    case "add":
      return `add ${rel.k}`;
    case "square":
      return `square the number`;
    case "squarePlus":
      return `square the number and add ${rel.k}`;
    case "nextMultiple":
      return `take the next multiple of ${rel.k}`;
  }
}

export const numberAnalogyGenerator: Generator = {
  id: "v.analogy.number",
  topic: "Analogies",
  subtopic: "Number Analogy",
  examTags: EXAM_TAGS,
  generate(ctx: GenContext): QuestionInstance {
    const { rng } = ctx;
    const kind = rng.pick(["mul", "add", "square", "squarePlus", "nextMultiple"] as const);

    let rel: NumRelation;
    let a: number;
    let c: number;
    if (kind === "mul") {
      const k = rng.int(2, 5);
      rel = { kind: "mul", k };
      a = rng.int(3, 12);
      c = rng.int(3, 12);
    } else if (kind === "add") {
      const k = rng.int(3, 15);
      rel = { kind: "add", k };
      a = rng.int(5, 30);
      c = rng.int(5, 30);
    } else if (kind === "square") {
      rel = { kind: "square" };
      a = rng.int(3, 12);
      c = rng.int(3, 12);
    } else if (kind === "squarePlus") {
      const k = rng.int(1, 6);
      rel = { kind: "squarePlus", k };
      a = rng.int(2, 9);
      c = rng.int(2, 9);
    } else {
      const k = rng.int(3, 7);
      rel = { kind: "nextMultiple", k };
      a = rng.int(5, 30);
      c = rng.int(5, 30);
    }

    const b = applyRelation(rel, a);
    const answer = applyRelation(rel, c);
    const ruleText = describeRelation(rel);

    // Near-relation distractors, tuned per relation kind.
    const candidates: Array<{ value: number; misconception: string }> = [];
    if (rel.kind === "mul") {
      candidates.push(
        { value: applyRelation({ kind: "mul", k: rel.k + 1 }, c), misconception: `Multiplied by ${rel.k + 1} instead of ${rel.k}` },
        { value: applyRelation({ kind: "mul", k: Math.max(2, rel.k - 1) }, c), misconception: `Multiplied by ${Math.max(2, rel.k - 1)} instead of ${rel.k}` },
        { value: c + rel.k, misconception: `Added ${rel.k} instead of multiplying by it` },
      );
    } else if (rel.kind === "add") {
      candidates.push(
        { value: c + rel.k + 1, misconception: `Added ${rel.k + 1} instead of ${rel.k}` },
        { value: c + rel.k - 1, misconception: `Added ${rel.k - 1} instead of ${rel.k}` },
        { value: c * rel.k, misconception: `Multiplied by ${rel.k} instead of adding it` },
      );
    } else if (rel.kind === "square") {
      candidates.push(
        { value: 2 * c, misconception: `Doubled the number instead of squaring it` },
        { value: c * c + 1, misconception: `Squared then added one` },
        { value: c * c - 1, misconception: `Squared then subtracted one` },
        { value: (c + 1) * (c + 1), misconception: `Squared the wrong number` },
      );
    } else if (rel.kind === "squarePlus") {
      candidates.push(
        { value: c * c, misconception: `Forgot to add ${rel.k} after squaring` },
        { value: 2 * c + rel.k, misconception: `Doubled instead of squaring before adding ${rel.k}` },
        { value: c * c + rel.k + 1, misconception: `Off-by-one after squaring` },
      );
    } else {
      candidates.push(
        { value: applyRelation({ kind: "nextMultiple", k: rel.k + 1 }, c), misconception: `Used the next multiple of ${rel.k + 1}` },
        { value: answer - rel.k, misconception: `Took the previous multiple instead of the next one` },
        { value: answer + rel.k, misconception: `Skipped one multiple too far` },
      );
    }

    const distractors = numericDistractors(rng, answer, 3, candidates, { positiveOnly: true });
    const { options, correctOptionId } = assembleOptions(rng, { text: String(answer) }, distractors);

    const trace: Step[] = [
      { text: `Find the relationship from the first pair: ${a} → ${b}. The rule is to ${ruleText}.` },
      { text: `Apply the same rule to ${c}.` },
      { text: `${ruleText.charAt(0).toUpperCase() + ruleText.slice(1)} of ${c} gives ${answer}.` },
    ];
    return {
      generatorId: this.id,
      seed: ctx.seed,
      params: { a, b, c, answer, rule: ruleText },
      topic: this.topic,
      subtopic: this.subtopic,
      examTags: this.examTags,
      difficulty: this.predictDifficulty({ kind }),
      level: kind === "mul" || kind === "add" ? "EASY" : "MEDIUM",
      estimatedTimeSec: 40,
      learningObjective: "Identify the numeric relationship in an analogy pair and apply it to find the missing term.",
      prompt: `${a} : ${b} :: ${c} : ?`,
      options,
      correctOptionId,
      solutionTrace: trace,
      explanation: `The relationship is "${ruleText}": ${a} → ${b}. Applying it to ${c} gives ${answer}.`,
      shortcut: `Test the simplest operations first (× then +, then squares) on the known pair until one fits, then apply it to the second term.`,
      alternativeMethod: `Compute the ratio b/a and the difference b−a; whichever is a clean whole pattern tells you the rule.`,
      structuralHash: structuralHash({ g: this.id, a, b, c, answer, rule: ruleText }),
      a11yDescription: `Number analogy question. ${a} is to ${b} as ${c} is to what number?`,
      logicSignature: this.diversityConfig?.extractLogicSignature({ a, b, c, answer, rule: ruleText } as unknown as Record<string, unknown>) ?? "",
    };
  },
  predictDifficulty(params: Record<string, unknown>): number {
    const kind = String((params as { kind?: string }).kind ?? "mul");
    if (kind === "squarePlus") return 0.6;
    if (kind === "square" || kind === "nextMultiple") return 0.3;
    return -0.5;
  },
  diversityConfig: {
    extractLogicSignature: (params: Record<string, unknown>) => {
      return `analogy:number:kind=${params.rule}`;
    },
    historySize: 200,
    maxRetries: 10,
    similarityThreshold: 1.0,
  },
};

registerGenerator(letterShiftGenerator);
registerGenerator(directionDistanceGenerator);
registerGenerator(rankingRowGenerator);
registerGenerator(numberAnalogyGenerator);
