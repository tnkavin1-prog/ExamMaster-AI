import { registerGenerator } from "../../registry";
import { structuralHash } from "../../core/canonical";
import { pt } from "../../core/geometry";
import type { GenContext, Generator, QuestionInstance, Step } from "../../types";
import type { Scene, SceneNode } from "../../scene/types";
import { assembleOptions, numericDistractors } from "../util";

const SIZE = 160;

type ShapeKind = "cube" | "rectangular-prism";

interface ShapeCfg {
  kind: ShapeKind;
  n?: number;
  l?: number;
  w?: number;
  h?: number;
}

type FaceKind = "three" | "two" | "one" | "zero";

const FACE_LABEL: Record<FaceKind, string> = {
  three: "exactly 3 painted faces",
  two: "exactly 2 painted faces",
  one: "exactly 1 painted face",
  zero: "no (0) painted faces",
};

const FACE_WHERE: Record<FaceKind, string> = {
  three: "corner cubes",
  two: "edge cubes (not corners)",
  one: "face-centre cubes",
  zero: "fully interior cubes",
};

function cubeScene(n: number, label: string): Scene {
  const margin = 18;
  const depth = 26;
  const grid = SIZE - margin * 2 - depth;
  const x0 = margin;
  const y0 = margin + depth;
  const cell = grid / n;

  const nodes: SceneNode[] = [];

  nodes.push({
    kind: "polygon",
    points: [pt(x0, y0), pt(x0 + depth, y0 - depth), pt(x0 + grid + depth, y0 - depth), pt(x0 + grid, y0)],
    style: { stroke: "ink", strokeWidth: 2, fill: "fill" },
  });
  nodes.push({
    kind: "polygon",
    points: [pt(x0 + grid, y0), pt(x0 + grid + depth, y0 - depth), pt(x0 + grid + depth, y0 + grid - depth), pt(x0 + grid, y0 + grid)],
    style: { stroke: "ink", strokeWidth: 2, fill: "fill" },
  });
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      const x = x0 + c * cell;
      const y = y0 + r * cell;
      nodes.push({ kind: "rect", x, y, w: cell, h: cell, style: { stroke: "muted", strokeWidth: 1, fill: "none" } });
    }
  }
  nodes.push({ kind: "rect", x: x0, y: y0, w: grid, h: grid, style: { stroke: "ink", strokeWidth: 2.5, fill: "none" } });

  return { width: SIZE, height: SIZE, nodes, label };
}

function prismScene(l: number, w: number, h: number, label: string): Scene {
  const margin = 14;
  const depth = 22;
  const scaleX = (SIZE - 2 * margin - depth) / Math.max(l, w);
  const scaleY = (SIZE - 2 * margin - depth) / h;
  const cellSize = Math.min(scaleX, scaleY, 28);
  const gridW = l * cellSize;
  const gridH = h * cellSize;
  const x0 = (SIZE - gridW - depth) / 2;
  const y0 = (SIZE - gridH) / 2 + depth;

  const nodes: SceneNode[] = [];
  nodes.push({
    kind: "polygon",
    points: [pt(x0, y0), pt(x0 + depth, y0 - depth), pt(x0 + gridW + depth, y0 - depth), pt(x0 + gridW, y0)],
    style: { stroke: "ink", strokeWidth: 2, fill: "fill" },
  });
  nodes.push({
    kind: "polygon",
    points: [pt(x0 + gridW, y0), pt(x0 + gridW + depth, y0 - depth), pt(x0 + gridW + depth, y0 + gridH - depth), pt(x0 + gridW, y0 + gridH)],
    style: { stroke: "ink", strokeWidth: 2, fill: "fill" },
  });
  for (let r = 0; r < h; r++) {
    for (let c = 0; c < l; c++) {
      const x = x0 + c * cellSize;
      const y = y0 + r * cellSize;
      nodes.push({ kind: "rect", x, y, w: cellSize, h: cellSize, style: { stroke: "muted", strokeWidth: 1, fill: "none" } });
    }
  }
  nodes.push({ kind: "rect", x: x0, y: y0, w: gridW, h: gridH, style: { stroke: "ink", strokeWidth: 2.5, fill: "none" } });

  return { width: SIZE, height: SIZE, nodes, label };
}

function computeAnswer(cfg: ShapeCfg, ask: FaceKind): number {
  if (cfg.kind === "rectangular-prism") {
    const l = cfg.l!, w = cfg.w!, h = cfg.h!;
    switch (ask) {
      case "three": return 8;
      case "two": return 4 * (l - 2) + 4 * (w - 2) + 4 * (h - 2);
      case "one": return 2 * (l - 2) * (w - 2) + 2 * (l - 2) * (h - 2) + 2 * (w - 2) * (h - 2);
      case "zero": return (l - 2) * (w - 2) * (h - 2);
    }
  }
  const n = cfg.n ?? 3;
  switch (ask) {
    case "three": return 8;
    case "two": return 12 * (n - 2);
    case "one": return 6 * (n - 2) * (n - 2);
    case "zero": return (n - 2) * (n - 2) * (n - 2);
  }
}

export const cubePaintedGenerator: Generator = {
  id: "nv.cube.painted",
  topic: "Cubes & Dice",
  subtopic: "Painted Cube",
  examTags: ["SSC CGL", "SSC CHSL", "SSC CPO", "SSC MTS", "RRB NTPC", "RRB Group D", "CPRI"],

  generate(ctx: GenContext): QuestionInstance {
    const { rng } = ctx;

    const shapeKind: ShapeKind = rng.weighted(["cube", "rectangular-prism"], [4, 1]);
    let shapeCfg: ShapeCfg;
    let shapeLabel: string;

    if (shapeKind === "rectangular-prism") {
      const l = rng.pick([3, 4]);
      const w = rng.pick([3, 4]);
      const h = rng.pick([3, 4, 5]);
      shapeCfg = { kind: "rectangular-prism", l, w, h };
      shapeLabel = `${l}×${w}×${h} rectangular prism`;
    } else {
      const n = rng.int(3, 5);
      shapeCfg = { kind: "cube", n };
      shapeLabel = `${n}×${n}×${n} cube`;
    }

    const ask: FaceKind = rng.pick(["three", "two", "one", "zero"]);
    const answer = computeAnswer(shapeCfg, ask);

    const distractors = numericDistractors(
      rng,
      answer,
      3,
      [
        { value: 0, misconception: "Thought no cubes have that many painted faces" },
        { value: answer < 4 ? answer + 1 : answer - 2, misconception: "Miscounted due to overlooking position categories" },
        { value: answer + (shapeCfg.kind === "cube" ? 12 * (shapeCfg.n! - 2) : 8), misconception: "Confused edge cubes with another category" },
        { value: answer > 1 ? answer - 1 : answer + 1, misconception: "Off by one in the count" },
        { value: answer + 2, misconception: "Double-counted some cubes" },
      ],
      { positiveOnly: true },
    );
    const { options, correctOptionId } = assembleOptions(rng, { text: String(answer) }, distractors);

    const stem = shapeCfg.kind === "rectangular-prism"
      ? prismScene(shapeCfg.l!, shapeCfg.h!, shapeCfg.h!, `${shapeLabel}`)
      : cubeScene(shapeCfg.n!, `${shapeLabel}`);

    const dimWord = shapeCfg.kind === "rectangular-prism"
      ? `${shapeCfg.l}×${shapeCfg.w}×${shapeCfg.h}`
      : `${shapeCfg.n}×${shapeCfg.n}×${shapeCfg.n}`;

    const solutionTrace: Step[] = [
      { text: `The ${shapeLabel} is painted on all outer faces, then cut into unit cubes.` },
      { text: `Cubes with ${FACE_LABEL[ask]} are at specific positions: ${FACE_WHERE[ask]}.` },
      { text: `Count: ${answer} small cubes have ${FACE_LABEL[ask]}.` },
    ];

    const params = { ...shapeCfg, ask, answer };
    return {
      generatorId: this.id,
      seed: ctx.seed,
      params,
      topic: this.topic,
      subtopic: this.subtopic,
      examTags: this.examTags,
      difficulty: this.predictDifficulty(params),
      level: answer <= 4 ? "EASY" : answer <= 12 ? "MEDIUM" : "HARD",
      estimatedTimeSec: 40,
      learningObjective: "Compute painted-face counts by cube position (corner, edge, face-centre, interior).",
      prompt: `A ${shapeLabel} is painted on all faces and cut into unit cubes. How many small cubes have ${FACE_LABEL[ask]}?`,
      stem,
      options,
      correctOptionId,
      solutionTrace,
      explanation: `Cubes in each position have a fixed painted-face count. Corners always get 3 painted faces. Edge (non-corner) cubes get 2, face-centre cubes get 1, and interior cubes get 0 painted faces. For the ${shapeLabel}, the count of cubes with ${FACE_LABEL[ask]} is ${answer}.`,
      shortcut: `Memorise the category formulas: corners=8, edges=4(n-2) per dimension, faces=2(l-2)(w-2)+..., interior=(l-2)(w-2)(h-2) for a rectangular prism.`,
      logicSignature: this.diversityConfig?.extractLogicSignature(params) ?? "",
      diversityAttempt: 0,
      structuralHash: structuralHash({ g: this.id, ...shapeCfg, ask }),
      a11yDescription: `Painted ${shapeLabel} puzzle. Count unit cubes with ${FACE_LABEL[ask]}.`,
    };
  },

  predictDifficulty(params: Record<string, unknown>): number {
    const p = params as { n?: number; l?: number; ask: string; answer: number };
    return -1.0 + 0.08 * p.answer;
  },
  diversityConfig: {
    extractLogicSignature: (params: Record<string, unknown>) => {
      const p = params as { kind: string; n?: number; l?: number; w?: number; h?: number; ask: string };
      return `painted:kind=${p.kind}:n=${p.n ?? 0}:l=${p.l ?? 0}:ask=${p.ask}`;
    },
    historySize: 200,
    maxRetries: 10,
    similarityThreshold: 1.0,
  },
};

registerGenerator(cubePaintedGenerator);
