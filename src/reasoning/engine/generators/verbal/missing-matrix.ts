// ============================================================================
// Verbal Missing Number — Matrix/Grid (SSC pattern).
// ============================================================================

import { registerGenerator } from "../../registry";
import { structuralHash } from "../../core/canonical";
import { assembleOptions, numericDistractors } from "../util";
import type { GenContext, Generator, QuestionInstance, Step } from "../../types";

const EXAM_TAGS = ["SSC CGL", "SSC CHSL", "SSC CPO", "SSC MTS", "RRB NTPC", "RRB Group D", "IBPS PO", "IBPS Clerk", "CPRI", "State PSC"];

function toPlain(obj: unknown): Record<string, unknown> {
  return JSON.parse(JSON.stringify(obj));
}

function computeStructuralHash(generatorId: string, params: Record<string, unknown>, topic: string, subtopic: string, difficulty: number): string {
  return structuralHash({ g: generatorId, p: params, t: topic, s: subtopic, d: difficulty.toFixed(2) });
}

type MatrixPattern = "row_op" | "col_op" | "diagonal" | "spiral" | "border_sum" | "cross_multiply";

function generateMissingMatrix(rng: GenContext["rng"]): {
  params: Record<string, unknown>;
  question: string;
  answer: number;
  trace: Step[];
} {
  const size = rng.pick([3, 4] as const);
  const pattern = rng.pick(["row_op", "col_op", "diagonal", "border_sum", "cross_multiply"] as const);
  
  let grid: number[][] = [];
  let answer = 0;
  let missingPos: [number, number] = [0, 0];
  let rule = "";

  if (pattern === "row_op") {
    const op = rng.pick(["+", "-", "*", "/"] as const);
    grid = Array(size).fill(0).map(() => Array(size).fill(0));
    
    for (let i = 0; i < size; i++) {
      for (let j = 0; j < size; j++) {
        if (j === size - 1 && rng.pick([true, false])) {
          missingPos = [i, j];
        } else {
          grid[i][j] = rng.int(1, 9);
        }
      }
    }
    
    for (let i = 0; i < size; i++) {
      const row = grid[i];
      if (row.includes(0)) {
        const complete = row.slice(0, size - 1);
        if (op === "+") answer = complete.reduce((a, b) => a + b, 0);
        else if (op === "-") answer = complete[0] - complete[1];
        else if (op === "*") answer = complete.reduce((a, b) => a * b, 1);
        else answer = Math.floor(complete[0] / complete[1]);
        row[row.indexOf(0)] = answer;
      }
    }
    rule = `each row: ${op} operation on first ${size - 1} numbers gives last`;

  } else if (pattern === "col_op") {
    const op = rng.pick(["+", "-", "*", "/"] as const);
    grid = Array(size).fill(0).map(() => Array(size).fill(0));
    
    for (let j = 0; j < size; j++) {
      for (let i = 0; i < size; i++) {
        if (i === size - 1 && rng.pick([true, false])) {
          missingPos = [i, j];
        } else {
          grid[i][j] = rng.int(1, 9);
        }
      }
    }
    
    for (let j = 0; j < size; j++) {
      const col = grid.map(row => row[j]);
      if (col[size - 1] === 0) {
        const complete = col.slice(0, size - 1);
        if (op === "+") answer = complete.reduce((a, b) => a + b, 0);
        else if (op === "-") answer = complete[0] - complete[1];
        else if (op === "*") answer = complete.reduce((a, b) => a * b, 1);
        else answer = Math.floor(complete[0] / complete[1]);
        grid[size - 1][j] = answer;
      }
    }
    rule = `each column: ${op} operation on first ${size - 1} numbers gives last`;

  } else if (pattern === "diagonal") {
    grid = Array(size).fill(0).map(() => Array(size).fill(0));
    
    for (let i = 0; i < size; i++) {
      for (let j = 0; j < size; j++) {
        if (i === j && i === size - 1 && rng.pick([true, false])) {
          missingPos = [i, j];
        } else {
          grid[i][j] = rng.int(1, 9);
        }
      }
    }
    
    const mainSum = grid.reduce((s, row, i) => s + (i === size - 1 ? 0 : row[i]), 0);
    const antiSum = grid.reduce((s, row, i) => s + row[size - 1 - i], 0) - grid[size - 1][0];
    answer = mainSum - antiSum + grid[size - 1][0];
    grid[size - 1][size - 1] = answer;
    rule = `sum of main diagonal equals sum of anti-diagonal`;

  } else if (pattern === "border_sum") {
    grid = Array(size).fill(0).map(() => Array(size).fill(0));
    for (let i = 0; i < size; i++) {
      for (let j = 0; j < size; j++) {
        if (i === 0 || i === size - 1 || j === 0 || j === size - 1) {
          grid[i][j] = rng.int(1, 9);
        }
      }
    }
    
    if (size === 3) {
      answer = grid[0][0] + grid[0][2] + grid[2][0] + grid[2][2];
      grid[1][1] = answer;
      missingPos = [1, 1];
    } else {
      answer = grid[1][1] + grid[1][2] + grid[2][1] + grid[2][2];
      grid[1][1] = answer;
      missingPos = [1, 1];
    }
    rule = size === 3 ? `center = sum of four corners` : `center 2×2 = sum of four inner corners`;

  } else { // cross_multiply
    grid = Array(size).fill(0).map(() => Array(size).fill(0));
    
    for (let i = 0; i < size; i++) {
      for (let j = 0; j < size; j++) {
        if (i === 1 && j === 1 && rng.pick([true, false])) {
          missingPos = [i, j];
        } else {
          grid[i][j] = rng.int(1, 9);
        }
      }
    }
    
    if (size === 3) {
      const a = grid[0][0], b = grid[0][2], c = grid[2][0], d = grid[2][2];
      answer = (b * c) / a;
      if (!Number.isInteger(answer) || answer <= 0) {
        answer = grid[0][0] + grid[0][2] + grid[2][0] + grid[2][2];
      }
      grid[1][1] = Math.round(answer);
    } else {
      answer = grid[1][1] + grid[1][2] + grid[2][1] + grid[2][2];
      grid[1][1] = answer;
    }
    rule = `cross multiplication: opposite corners product equal, or sum pattern`;
  }

  const gridStr = grid.map(row => row.map(x => x === 0 ? "?" : x).join(" ")).join("\n");
  const question = `Find the missing number:\n${gridStr}`;

  const trace: Step[] = [
    { text: `Pattern: ${rule}` },
    { text: `Applying to the missing position gives ${answer}.` },
  ];

  return {
    params: { grid, pattern, size, missingPos },
    question,
    answer,
    trace,
  };
}

export const missingMatrixGenerator: Generator = {
  id: "v.missing.matrix",
  topic: "Missing Number",
  subtopic: "Matrix/Grid",
  examTags: EXAM_TAGS,
  generate(ctx: GenContext): QuestionInstance {
    const { rng } = ctx;
    const { params, question, answer, trace } = generateMissingMatrix(rng);

    const distractors = numericDistractors(rng, answer, 3, [
      { value: answer + 1, misconception: "Off by one" },
      { value: answer - 1, misconception: "Off by one" },
      { value: answer * 2, misconception: "Doubled" },
      { value: answer + 5, misconception: "Random offset" },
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
      level: difficulty < 0.3 ? "EASY" : difficulty < 1 ? "MEDIUM" : "HARD",
      estimatedTimeSec: 60,
      learningObjective: "Identify missing number in matrix using row/column operations, diagonal patterns, border sums, or cross multiplication.",
      prompt: question,
      options,
      correctOptionId,
      solutionTrace: trace,
      explanation: trace.map(t => t.text).join(" "),
      shortcut: "Check rows, then columns, then diagonals. Common: +, -, ×, ÷, sum of corners = center, product of opposites.",
      alternativeMethod: "Test each option by plugging back into the suspected pattern.",
      structuralHash: computeStructuralHash(this.id, params, this.topic, this.subtopic, difficulty),
      a11yDescription: `Missing number matrix. ${params.size}×${params.size} grid. Pattern: ${params.pattern}. Find ?.`,
      logicSignature: logicSig,
      diversityAttempt: 0,
    };
  },
  predictDifficulty(params: Record<string, unknown>): number {
    const p = params as { pattern: string; size: number };
    let b = 0.0;
    if (p.size === 4) b += 0.3;
    if (["diagonal", "cross_multiply", "border_sum"].includes(p.pattern)) b += 0.4;
    return Math.max(-0.5, Math.min(1.5, b));
  },
  diversityConfig: {
    extractLogicSignature: (params: Record<string, unknown>) => {
      const p = params as { pattern: string; size: number };
      return `missing:matrix:pat=${p.pattern}:size=${p.size}`;
    },
    historySize: 200,
    maxRetries: 10,
    similarityThreshold: 1.0,
  },
};

registerGenerator(missingMatrixGenerator);