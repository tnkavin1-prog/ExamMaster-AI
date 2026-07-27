// ============================================================================
// Verbal missing-number — SSC-CGL style "find the missing value" puzzles.
// ----------------------------------------------------------------------------
// A small structure of numbers obeys ONE arithmetic rule; one cell shows "?".
// The puzzle is BUILT from the rule, so the missing value is computed exactly
// (provably correct). Distractors encode common near-miss errors (wrong
// operation, off-by-a-little). All four options are distinct.
//
// Rule families (one is picked at random per instance):
//   (a) grid   — a 3x3 grid where every row obeys col3 = col1 <op> col2.
//   (b) figure — three circles, each with 3 outer numbers and a center = f(outer)
//                (center = sum, product, or (a+b+c) with a divisor check).
//   (c) matrix — a 3x3 matrix where every ROW is an arithmetic OR geometric
//                progression with the same step/ratio across rows.
//
// HARD RULE: the ONLY randomness is ctx.rng. No Math.random / Date.
// ============================================================================

import { registerGenerator } from "../../registry";
import { structuralHash } from "../../core/canonical";
import { assembleOptions, numericDistractors } from "../util";
import type { GenContext, Generator, QuestionInstance, Step } from "../../types";

const EXAM_TAGS = [
  "SSC CGL",
  "SSC CHSL",
  "SSC CPO",
  "RRB NTPC",
  "RRB Group D",
  "CPRI",
  "State PSC",
];

// ---------------------------------------------------------------------------
// Shared shapes
// ---------------------------------------------------------------------------

type OpKind = "add" | "sub" | "mul";

interface Puzzle {
  /** Which rule family produced this puzzle. */
  family: "grid" | "figure" | "matrix";
  /** The exact missing value the "?" stands for. */
  answer: number;
  /** Human-readable statement of the governing rule. */
  rule: string;
  /** Fully laid-out prompt text describing the structure. */
  promptBody: string;
  /** Plain-language a11y description of the structure. */
  a11y: string;
  /** Step-by-step derivation (>= 3 steps). */
  steps: string[];
  /** Near-miss / off-by distractor candidates (may include dups; filtered later). */
  distractors: Array<{ value: number; misconception: string }>;
  /** A stable structural key for hashing/dedup (numbers only, no formatting). */
  structure: unknown;
  /** Predicted difficulty bucket signal. */
  difficulty: number;
}

const OP_SYMBOL: Record<OpKind, string> = { add: "+", sub: "−", mul: "×" };

function applyOp(op: OpKind, a: number, b: number): number {
  switch (op) {
    case "add":
      return a + b;
    case "sub":
      return a - b;
    case "mul":
      return a * b;
  }
}

const opName = (op: OpKind): string =>
  op === "add" ? "sum" : op === "sub" ? "difference" : "product";

// ---------------------------------------------------------------------------
// (a) GRID family: 3x3 grid, each row col3 = col1 <op> col2
// ---------------------------------------------------------------------------

function buildGrid(rng: GenContext["rng"]): Puzzle {
  const op = rng.pick(["add", "sub", "mul"] as const);
  // Generate three rows (a, b, c=applyOp(a,b)). Keep values friendly & c > 0.
  const rows: Array<[number, number, number]> = [];
  const used = new Set<string>();
  while (rows.length < 3) {
    let a: number;
    let b: number;
    if (op === "mul") {
      a = rng.int(2, 9);
      b = rng.int(2, 9);
    } else if (op === "sub") {
      a = rng.int(8, 20);
      b = rng.int(2, a - 1); // ensure difference stays positive
    } else {
      a = rng.int(3, 15);
      b = rng.int(3, 15);
    }
    const key = `${a},${b}`;
    if (used.has(key)) continue;
    used.add(key);
    rows.push([a, b, applyOp(op, a, b)]);
  }
  // Hide the col3 of the LAST row.
  const [a, b, answer] = rows[2];
  const rule = `in each row, the third number is the ${opName(op)} of the first two (col3 = col1 ${OP_SYMBOL[op]} col2)`;

  const promptBody =
    `Row 1: ${rows[0][0]}, ${rows[0][1]}, ${rows[0][2]}\n` +
    `Row 2: ${rows[1][0]}, ${rows[1][1]}, ${rows[1][2]}\n` +
    `Row 3: ${rows[2][0]}, ${rows[2][1]}, ?`;

  // Near-miss distractors: the OTHER operations, plus off-by-a-little.
  const wrongOps = (["add", "sub", "mul"] as OpKind[]).filter((o) => o !== op);
  const distractors: Array<{ value: number; misconception: string }> = [
    { value: applyOp(wrongOps[0], a, b), misconception: `Used the ${opName(wrongOps[0])} instead of the ${opName(op)}` },
    { value: applyOp(wrongOps[1], a, b), misconception: `Used the ${opName(wrongOps[1])} instead of the ${opName(op)}` },
    { value: applyOp("add", b, a) - a, misconception: "Combined the numbers with the wrong operation" },
    { value: answer + rng.int(1, 3), misconception: "Small arithmetic slip (too high)" },
    { value: answer - rng.int(1, 3), misconception: "Small arithmetic slip (too low)" },
  ];

  return {
    family: "grid",
    answer,
    rule,
    promptBody,
    a11y:
      `A 3 by 3 grid of numbers. ` +
      `Row 1 is ${rows[0][0]}, ${rows[0][1]}, ${rows[0][2]}. ` +
      `Row 2 is ${rows[1][0]}, ${rows[1][1]}, ${rows[1][2]}. ` +
      `Row 3 is ${a}, ${b}, and a blank marked with a question mark. Find the blank.`,
    steps: [
      `Compare the first two rows to spot the rule linking each row's three numbers.`,
      `Row 1: ${rows[0][0]} ${OP_SYMBOL[op]} ${rows[0][1]} = ${rows[0][2]}, and Row 2: ${rows[1][0]} ${OP_SYMBOL[op]} ${rows[1][1]} = ${rows[1][2]}. The rule is col3 = col1 ${OP_SYMBOL[op]} col2.`,
      `Apply the same rule to Row 3: ${a} ${OP_SYMBOL[op]} ${b} = ${answer}.`,
    ],
    distractors,
    structure: { family: "grid", op, rows },
    difficulty: op === "mul" ? 0.2 : op === "sub" ? -0.3 : -0.5,
  };
}

// ---------------------------------------------------------------------------
// (b) FIGURE family: three circles, each with 3 outer numbers + center = f(outer)
// ---------------------------------------------------------------------------

function buildFigure(rng: GenContext["rng"]): Puzzle {
  const mode = rng.pick(["sum", "product", "sumHalf"] as const);
  // Each circle: outer = [x, y, z]; center = f(x,y,z).
  const circles: Array<{ outer: [number, number, number]; center: number }> = [];

  const centerOf = (x: number, y: number, z: number): number => {
    if (mode === "sum") return x + y + z;
    if (mode === "product") return x * y * z;
    return (x + y + z) / 2; // sumHalf — kept integer by construction below
  };

  for (let i = 0; i < 3; i++) {
    let x: number;
    let y: number;
    let z: number;
    if (mode === "product") {
      x = rng.int(2, 5);
      y = rng.int(2, 5);
      z = rng.int(2, 4);
    } else if (mode === "sumHalf") {
      // force even sum so /2 is an integer
      do {
        x = rng.int(2, 18);
        y = rng.int(2, 18);
        z = rng.int(2, 18);
      } while ((x + y + z) % 2 !== 0);
    } else {
      x = rng.int(3, 20);
      y = rng.int(3, 20);
      z = rng.int(3, 20);
    }
    circles.push({ outer: [x, y, z], center: centerOf(x, y, z) });
  }

  const target = circles[2];
  const [x, y, z] = target.outer;
  const answer = target.center;

  const ruleText =
    mode === "sum"
      ? `the centre equals the sum of the three outer numbers`
      : mode === "product"
        ? `the centre equals the product of the three outer numbers`
        : `the centre equals half of the sum of the three outer numbers ((a + b + c) ÷ 2)`;

  const fmt = (c: { outer: [number, number, number]; center: number | string }): string =>
    `outer ${c.outer[0]}, ${c.outer[1]}, ${c.outer[2]} → centre ${c.center}`;

  const promptBody =
    `Circle 1: ${fmt(circles[0])}\n` +
    `Circle 2: ${fmt(circles[1])}\n` +
    `Circle 3: ${fmt({ outer: target.outer, center: "?" })}`;

  const sum = x + y + z;
  const prod = x * y * z;
  const distractors: Array<{ value: number; misconception: string }> = [
    // near-miss: use the OTHER aggregation
    { value: mode === "product" ? sum : prod, misconception: mode === "product" ? "Added the outer numbers instead of multiplying" : "Multiplied the outer numbers instead of adding" },
    { value: sum, misconception: mode === "sumHalf" ? "Forgot to halve the sum" : "Doubled by adding the sum twice" },
    { value: x + y, misconception: "Left out one of the outer numbers" },
    { value: answer + rng.int(1, 4), misconception: "Small arithmetic slip (too high)" },
    { value: answer - rng.int(1, 4), misconception: "Small arithmetic slip (too low)" },
  ];

  return {
    family: "figure",
    answer,
    rule: ruleText,
    promptBody,
    a11y:
      `Three circles, each with three numbers around the outside and one number in the centre. ` +
      `Circle 1: ${fmt(circles[0])}. Circle 2: ${fmt(circles[1])}. ` +
      `Circle 3 has outer numbers ${x}, ${y}, ${z} and its centre is a blank. Find the centre.`,
    steps: [
      `Look at circles 1 and 2 to find how each centre relates to its three outer numbers.`,
      `Circle 1 confirms the rule (${ruleText}); circle 2 confirms it again.`,
      mode === "product"
        ? `Apply it to circle 3: ${x} × ${y} × ${z} = ${answer}.`
        : mode === "sumHalf"
          ? `Apply it to circle 3: (${x} + ${y} + ${z}) ÷ 2 = ${sum} ÷ 2 = ${answer}.`
          : `Apply it to circle 3: ${x} + ${y} + ${z} = ${answer}.`,
    ],
    distractors,
    structure: { family: "figure", mode, circles },
    difficulty: mode === "product" ? 0.4 : mode === "sumHalf" ? 0.3 : -0.4,
  };
}

// ---------------------------------------------------------------------------
// (c) MATRIX family: 3x3, each ROW is an arithmetic OR geometric progression
// ---------------------------------------------------------------------------

function buildMatrix(rng: GenContext["rng"]): Puzzle {
  const kind = rng.pick(["arith", "geo"] as const);
  const rows: Array<[number, number, number]> = [];

  if (kind === "arith") {
    const d = rng.int(2, 9); // shared common difference across rows
    for (let i = 0; i < 3; i++) {
      const start = rng.int(1, 12) + i; // distinct starts
      rows.push([start, start + d, start + 2 * d]);
    }
  } else {
    const r = rng.int(2, 3); // shared ratio across rows
    for (let i = 0; i < 3; i++) {
      const start = rng.int(2, 6) + i;
      rows.push([start, start * r, start * r * r]);
    }
  }

  // Hide the LAST cell of the LAST row (col3, row3).
  const answer = rows[2][2];
  const r0 = rows[2][0];
  const r1 = rows[2][1];

  const step = kind === "arith" ? rows[0][1] - rows[0][0] : rows[0][1] / rows[0][0];
  const rule =
    kind === "arith"
      ? `each row is an arithmetic progression with common difference ${step} (add ${step} across the row)`
      : `each row is a geometric progression with common ratio ${step} (multiply by ${step} across the row)`;

  const promptBody =
    `Row 1: ${rows[0][0]}, ${rows[0][1]}, ${rows[0][2]}\n` +
    `Row 2: ${rows[1][0]}, ${rows[1][1]}, ${rows[1][2]}\n` +
    `Row 3: ${r0}, ${r1}, ?`;

  const distractors: Array<{ value: number; misconception: string }> =
    kind === "arith"
      ? [
          { value: r1 + step + step, misconception: "Applied the step one extra time" },
          { value: r0 + step, misconception: "Used the wrong term when adding the difference" },
          { value: answer + step, misconception: "Overshot by one common difference" },
          { value: answer - step, misconception: "Undershot by one common difference" },
          { value: answer + rng.int(1, 3), misconception: "Small arithmetic slip" },
        ]
      : [
          { value: r1 + (r1 - r0), misconception: "Treated the row as arithmetic instead of geometric" },
          { value: r1 * step * step, misconception: "Multiplied by the ratio one extra time" },
          { value: answer + step, misconception: "Off by the ratio (too high)" },
          { value: r1 + step, misconception: "Added the ratio instead of multiplying" },
          { value: answer - rng.int(1, 3), misconception: "Small arithmetic slip" },
        ];

  return {
    family: "matrix",
    answer,
    rule,
    promptBody,
    a11y:
      `A 3 by 3 matrix. ` +
      `Row 1 is ${rows[0][0]}, ${rows[0][1]}, ${rows[0][2]}. ` +
      `Row 2 is ${rows[1][0]}, ${rows[1][1]}, ${rows[1][2]}. ` +
      `Row 3 is ${r0}, ${r1}, and a blank. Find the blank.`,
    steps: [
      `Read each row left to right and check how the numbers progress.`,
      kind === "arith"
        ? `Rows 1 and 2 each add ${step} across (e.g. ${rows[0][0]} → ${rows[0][1]} → ${rows[0][2]}). The rule is a common difference of ${step}.`
        : `Rows 1 and 2 each multiply by ${step} across (e.g. ${rows[0][0]} → ${rows[0][1]} → ${rows[0][2]}). The rule is a common ratio of ${step}.`,
      kind === "arith"
        ? `Apply it to row 3: ${r1} + ${step} = ${answer}.`
        : `Apply it to row 3: ${r1} × ${step} = ${answer}.`,
    ],
    distractors,
    structure: { family: "matrix", kind, rows },
    difficulty: kind === "geo" ? 0.3 : -0.4,
  };
}

// ---------------------------------------------------------------------------
// Generator
// ---------------------------------------------------------------------------

function buildPuzzle(rng: GenContext["rng"]): Puzzle {
  const family = rng.pick(["grid", "figure", "matrix"] as const);
  if (family === "grid") return buildGrid(rng);
  if (family === "figure") return buildFigure(rng);
  return buildMatrix(rng);
}

function levelFor(difficulty: number): QuestionInstance["level"] {
  if (difficulty >= 0.35) return "MEDIUM";
  if (difficulty >= -0.1) return "EASY";
  return "BEGINNER";
}

export const missingNumberGenerator: Generator = {
  id: "v.missing-number",
  topic: "Missing Number",
  subtopic: "Number Puzzle",
  examTags: EXAM_TAGS,
  generate(ctx: GenContext): QuestionInstance {
    const { rng } = ctx;
    const p = buildPuzzle(rng);

    const distractors = numericDistractors(rng, p.answer, 3, p.distractors, {
      positiveOnly: true,
    });
    const { options, correctOptionId } = assembleOptions(
      rng,
      { text: String(p.answer) },
      distractors,
    );

    const trace: Step[] = p.steps.map((text) => ({ text }));

    const prompt =
      `Study the arrangement and find the value that replaces the question mark (?).\n\n` +
      `${p.promptBody}\n\n` +
      `What number should replace the "?"`;

    return {
      generatorId: this.id,
      seed: ctx.seed,
      params: {
        family: p.family,
        answer: p.answer,
        rule: p.rule,
        structure: p.structure,
      },
      topic: this.topic,
      subtopic: this.subtopic,
      examTags: this.examTags,
      difficulty: this.predictDifficulty({ difficulty: p.difficulty }),
      logicSignature: this.diversityConfig?.extractLogicSignature({ family: p.family }) ?? "",
      level: levelFor(p.difficulty),
      estimatedTimeSec: 55,
      learningObjective:
        "Discover the hidden arithmetic rule linking numbers in a figure or grid and compute the missing value.",
      prompt,
      options,
      correctOptionId,
      solutionTrace: trace,
      explanation: `The arrangement follows one rule: ${p.rule}. Applying it to the row/figure with the missing cell gives ${p.answer}.`,
      shortcut:
        "Test the SAME simple relation (add, subtract, multiply, or a progression) on a COMPLETE row or figure first; once it fits every known cell, apply it to the blank.",
      alternativeMethod:
        "Work backwards from the options: substitute each choice into the rule and keep the one that makes every given row/figure consistent.",
      structuralHash: structuralHash({ g: this.id, structure: p.structure, answer: p.answer }),
      a11yDescription: `Missing number puzzle. ${p.a11y}`,
    };
  },
  predictDifficulty(params: Record<string, unknown>): number {
    const d = Number((params as { difficulty?: number }).difficulty ?? 0);
    return Number.isFinite(d) ? d : 0;
  },
  diversityConfig: {
    extractLogicSignature: (params: Record<string, unknown>) => {
      return `missing-number:family=${params.family}`;
    },
    historySize: 200,
    maxRetries: 10,
    similarityThreshold: 1.0,
  },
};

registerGenerator(missingNumberGenerator);
