// ============================================================================
// nv.count.squares & nv.count.rectangles — Counting Figures (grids).
// ----------------------------------------------------------------------------
// The real exam asks you to count squares and rectangles too, not only
// triangles. Both use grid constructions with PROVABLY exact counts:
//
//   • Squares in an n×n grid of unit cells:
//       Σ_{k=1..n} (n-k+1)²   (k×k squares: (n-k+1)² of them)
//       n=2→5, n=3→14, n=4→30, n=5→55
//   • Rectangles in an r×c grid (rectangles include squares):
//       C(r+1,2) · C(c+1,2)   (choose 2 of r+1 horizontal lines, 2 of c+1 vertical)
//       2×2→9, 2×3→18, 3×3→36, 3×4→60
// ============================================================================

import { registerGenerator } from "../../registry";
import { structuralHash } from "../../core/canonical";
import { pt } from "../../core/geometry";
import { assembleOptions, numericDistractors } from "../util";
import type { GenContext, Generator, QuestionInstance, Step } from "../../types";
import type { Scene, SceneNode } from "../../scene/types";

const EXAM_TAGS = ["SSC CGL", "SSC CHSL", "SSC CPO", "SSC MTS", "RRB NTPC", "RRB Group D", "CPRI"];

/** Exact number of squares in an n×n grid of unit cells. */
export function squareCount(n: number): number {
  let s = 0;
  for (let k = 1; k <= n; k++) s += (n - k + 1) ** 2;
  return s;
}

const choose2 = (m: number): number => (m * (m - 1)) / 2;

/** Exact number of rectangles (incl. squares) in an r×c grid of unit cells. */
export function rectangleCount(rows: number, cols: number): number {
  return choose2(rows + 1) * choose2(cols + 1);
}

/** Draw a rows×cols grid of unit cells, cell size `cell`, top-left at (ox,oy). */
function gridScene(rows: number, cols: number, label: string): Scene {
  const cell = 34;
  const ox = 16;
  const oy = 16;
  const w = ox * 2 + cols * cell;
  const h = oy * 2 + rows * cell;
  const nodes: SceneNode[] = [];
  // Horizontal lines
  for (let r = 0; r <= rows; r++) {
    nodes.push({ kind: "line", a: pt(ox, oy + r * cell), b: pt(ox + cols * cell, oy + r * cell), style: { stroke: "ink", strokeWidth: 2 } });
  }
  // Vertical lines
  for (let c = 0; c <= cols; c++) {
    nodes.push({ kind: "line", a: pt(ox + c * cell, oy), b: pt(ox + c * cell, oy + rows * cell), style: { stroke: "ink", strokeWidth: 2 } });
  }
  return { width: w, height: h, nodes, label };
}

export const countSquaresGenerator: Generator = {
  id: "nv.count.squares",
  topic: "Counting Figures",
  subtopic: "Count the Squares",
  examTags: EXAM_TAGS,

  generate(ctx: GenContext): QuestionInstance {
    const { rng } = ctx;
    const n = rng.int(1, 7); // 1, 5, 14, 30, 55, 91, or 140 squares
    const answer = squareCount(n);

    const distractors = numericDistractors(
      rng,
      answer,
      3,
      [
        { value: n * n, misconception: "Counted only the smallest 1×1 squares" },
        { value: answer - 1, misconception: "Missed the single largest square" },
        { value: n * n + 1, misconception: "Counted unit squares plus the whole, ignoring mid-sizes" },
        { value: answer + n, misconception: "Double-counted a row of squares" },
        { value: 2 * n * n, misconception: "Applied the wrong doubling rule" },
      ],
      { positiveOnly: true },
    );
    const { options, correctOptionId } = assembleOptions(rng, { text: String(answer) }, distractors);

    const trace: Step[] = [
      { text: `Count squares of each size separately. In an ${n}×${n} grid there are (${n}−k+1)² squares of size k×k.` },
      { text: `Sizes 1×1 up to ${n}×${n}: ${Array.from({ length: n }, (_, i) => (n - i) ** 2).join(" + ")}.` },
      { text: `Total = ${answer} squares.` },
    ];
    const params = { n, answer };
    return {
      generatorId: this.id,
      seed: ctx.seed,
      params,
      topic: this.topic,
      subtopic: this.subtopic,
      examTags: this.examTags,
      difficulty: this.predictDifficulty(params),
      level: n <= 2 ? "EASY" : n === 3 ? "MEDIUM" : "HARD",
      estimatedTimeSec: 30 + n * 10,
      learningObjective: "Count all squares of every size in a grid without missing the larger overlapping ones.",
      prompt: "How many squares are there in the figure?",
      stem: gridScene(n, n, `An ${n} by ${n} grid of squares`),
      options,
      correctOptionId,
      solutionTrace: trace,
      explanation: `Count by size: there are (${n}−k+1)² squares of each size k×k. Summing sizes 1×1 to ${n}×${n} gives ${answer}. Counting only the small cells (${n * n}) is the classic mistake — the bigger squares are easy to miss.`,
      shortcut: `Squares in an n×n grid = 1² + 2² + … + n². For n=${n} that is ${answer}.`,
      alternativeMethod: `Tally each size in order (1×1, 2×2, … , ${n}×${n}) so you never miss the large ones.`,
      logicSignature: this.diversityConfig?.extractLogicSignature(params) ?? "",
      structuralHash: structuralHash({ g: this.id, n }),
      a11yDescription: `Counting-figures puzzle. An ${n} by ${n} grid of unit squares. Count every square of every size (answer ${answer}).`,
    };
  },

    predictDifficulty(params: Record<string, unknown>): number {
    const p = params as { n: number };
    // Clamp into the calibrated [-3, 3] window (n can reach 7 → 3.9 otherwise,
    // which trips DIFFICULTY_OUT_OF_RANGE in validate/invariants.ts).
    return Math.max(-3, Math.min(3, -1.0 + 0.7 * p.n));
  },
  diversityConfig: {
    extractLogicSignature: (params: Record<string, unknown>) => {
      const p = params as { n: number };
      return `count-squares:n=${p.n}`;
    },
    historySize: 200,
    maxRetries: 10,
    similarityThreshold: 1.0,
  },
};

export const countRectanglesGenerator: Generator = {
  id: "nv.count.rectangles",
  topic: "Counting Figures",
  subtopic: "Count the Rectangles",
  examTags: EXAM_TAGS,

  generate(ctx: GenContext): QuestionInstance {
    const { rng } = ctx;
    const rows = rng.int(2, 4);
    const cols = rng.int(rows === 4 ? 3 : 2, 5);
    const answer = rectangleCount(rows, cols);
    const units = rows * cols;

    const distractors = numericDistractors(
      rng,
      answer,
      3,
      [
        { value: units, misconception: "Counted only the smallest unit rectangles" },
        { value: choose2(rows + 1) + choose2(cols + 1), misconception: "Added the line-choices instead of multiplying them" },
        { value: answer - units, misconception: "Forgot to include the unit cells" },
        { value: squareCount(Math.min(rows, cols)), misconception: "Counted squares only, not all rectangles" },
        { value: answer + rows * cols, misconception: "Double-counted the unit cells" },
      ],
      { positiveOnly: true },
    );
    const { options, correctOptionId } = assembleOptions(rng, { text: String(answer) }, distractors);

    const trace: Step[] = [
      { text: `A rectangle is fixed by choosing 2 of the horizontal lines and 2 of the vertical lines.` },
      { text: `There are ${rows + 1} horizontal lines and ${cols + 1} vertical lines: C(${rows + 1},2) × C(${cols + 1},2).` },
      { text: `= ${choose2(rows + 1)} × ${choose2(cols + 1)} = ${answer} rectangles.` },
    ];
    const params = { rows, cols, answer };
    return {
      generatorId: this.id,
      seed: ctx.seed,
      params,
      topic: this.topic,
      subtopic: this.subtopic,
      examTags: this.examTags,
      difficulty: this.predictDifficulty(params),
      level: rows * cols <= 6 ? "MEDIUM" : "HARD",
      estimatedTimeSec: 40,
      learningObjective: "Count all rectangles in a grid using the line-selection method (includes squares).",
      prompt: "How many rectangles are there in the figure?",
      stem: gridScene(rows, cols, `A ${rows} by ${cols} grid`),
      options,
      correctOptionId,
      solutionTrace: trace,
      explanation: `Every rectangle is chosen by picking 2 of the ${rows + 1} horizontal lines and 2 of the ${cols + 1} vertical lines: C(${rows + 1},2)×C(${cols + 1},2) = ${answer}. (This count includes the squares.) Counting only the ${units} unit cells is the usual error.`,
      shortcut: `Rectangles in an r×c grid = C(r+1,2)·C(c+1,2). Here ${choose2(rows + 1)}×${choose2(cols + 1)} = ${answer}.`,
      alternativeMethod: `Pick two horizontal lines and two vertical lines — each such choice is exactly one rectangle.`,
      logicSignature: this.diversityConfig?.extractLogicSignature(params) ?? "",
      structuralHash: structuralHash({ g: this.id, rows, cols }),
      a11yDescription: `Counting-figures puzzle. A ${rows} by ${cols} grid. Count every rectangle of every size, including squares (answer ${answer}).`,
    };
  },

  predictDifficulty(params: Record<string, unknown>): number {
    const p = params as { rows: number; cols: number };
    return -0.4 + 0.35 * (p.rows + p.cols);
  },
  diversityConfig: {
    extractLogicSignature: (params: Record<string, unknown>) => {
      const p = params as { rows: number; cols: number };
      return `count-rectangles:rows=${p.rows}:cols=${p.cols}`;
    },
    historySize: 200,
    maxRetries: 10,
    similarityThreshold: 1.0,
  },
};

registerGenerator(countSquaresGenerator);
registerGenerator(countRectanglesGenerator);
