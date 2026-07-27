// ============================================================================
// Non-Verbal Figure Matrix 2×2 (SSC pattern).
// ----------------------------------------------------------------------------
// 2×2 grid with one missing. Rules: rotation, reflection, addition, deletion, superposition.
// ============================================================================

import { registerGenerator } from "../../registry";
import { structuralHash } from "../../core/canonical";
import { mRotate, mReflectX, mReflectY, mTranslate, pt, type Mat } from "../../core/geometry";
import { group } from "../../scene/build";
import type { GenContext, Generator, QuestionInstance, Step } from "../../types";
import type { Scene, SceneNode, Style } from "../../scene/types";

const EXAM_TAGS = ["SSC CGL", "SSC CHSL", "SSC CPO", "SSC MTS", "RRB NTPC", "RRB Group D", "IBPS PO", "IBPS Clerk", "CPRI", "State PSC"];

type MatrixRule = "rotation" | "reflection" | "addition" | "deletion" | "superposition";

const FIGURE_SIZE = 80;
const CENTER = pt(FIGURE_SIZE / 2, FIGURE_SIZE / 2);

interface Matrix2x2Params {
  rule: MatrixRule;
  figures: Scene[];
  missingIndex: number;
  transform: {
    type: string;
    angle?: number;
    axis?: "x" | "y";
  };
}

function computeStructuralHash(generatorId: string, params: Record<string, unknown>, topic: string, subtopic: string, difficulty: number): string {
  return structuralHash({ g: generatorId, p: params, t: topic, s: subtopic, d: difficulty.toFixed(2) });
}

function makeBaseFigure(rng: GenContext["rng"]): Scene {
  const shapeType = rng.pick(["triangle", "square", "circle", "cross", "arrow"] as const);
  const c = CENTER;
  const s = FIGURE_SIZE;
  const baseStyle: Style = { fill: "#2c3e50", stroke: "#1a252f", strokeWidth: 2 };

  let nodes: SceneNode[];

  switch (shapeType) {
    case "triangle":
      nodes = [
        { kind: "polygon", points: [pt(c.x, c.y - s / 2), pt(c.x - s / 2, c.y + s / 2), pt(c.x + s / 2, c.y + s / 2)], style: baseStyle },
      ];
      break;
    case "square":
      nodes = [
        { kind: "polygon", points: [pt(c.x - s / 2, c.y - s / 2), pt(c.x + s / 2, c.y - s / 2), pt(c.x + s / 2, c.y + s / 2), pt(c.x - s / 2, c.y + s / 2)], style: baseStyle },
      ];
      break;
    case "circle":
      nodes = [
        { kind: "circle", c, r: s / 2, style: baseStyle },
      ];
      break;
    case "cross":
      nodes = [
        { kind: "polygon", points: [pt(c.x - s / 2, c.y - s / 6), pt(c.x + s / 2, c.y - s / 6), pt(c.x + s / 2, c.y + s / 6), pt(c.x - s / 2, c.y + s / 6)], style: baseStyle },
        { kind: "polygon", points: [pt(c.x - s / 6, c.y - s / 2), pt(c.x + s / 6, c.y - s / 2), pt(c.x + s / 6, c.y + s / 2), pt(c.x - s / 6, c.y + s / 2)], style: baseStyle },
      ];
      break;
    default:
      nodes = [
        { kind: "polygon", points: [
          pt(c.x, c.y - s / 2),
          pt(c.x - s / 3, c.y),
          pt(c.x - s / 6, c.y),
          pt(c.x - s / 6, c.y + s / 2),
          pt(c.x + s / 6, c.y + s / 2),
          pt(c.x + s / 6, c.y),
          pt(c.x + s / 3, c.y),
        ], style: baseStyle },
      ];
      break;
  }

  return { width: FIGURE_SIZE, height: FIGURE_SIZE, nodes };
}

function transformScene(base: Scene, transform: { type: string; angle?: number; axis?: "x" | "y" }): Scene {
  const s = FIGURE_SIZE;
  const c = CENTER;

  if (transform.type === "rotation") {
    return { ...base, nodes: [group(mRotate(transform.angle || 90, c), base.nodes)] };
  } else if (transform.type === "reflection") {
    const mat: Mat = transform.axis === "x" ? mReflectX(c.x) : mReflectY(c.y);
    return { ...base, nodes: [group(mat, base.nodes)] };
  } else if (transform.type === "addition") {
    return {
      ...base,
      nodes: [
        ...base.nodes,
        { kind: "circle", c: pt(s * 0.75, s * 0.25), r: 10, style: { fill: "#e74c3c", stroke: "#c0392b", strokeWidth: 2 } },
      ],
    };
  } else if (transform.type === "deletion") {
    return {
      ...base,
      nodes: base.nodes.map((n: SceneNode): SceneNode => {
        if (n.style?.fill === "#2c3e50") {
          return { ...n, style: { ...n.style, fill: "#e74c3c" } };
        }
        return n;
      }),
    };
  } else if (transform.type === "superposition") {
    return {
      ...base,
      nodes: [
        ...base.nodes,
        { kind: "polygon", points: [pt(s * 0.75, s * 0.25), pt(s * 0.85, s * 0.5), pt(s * 0.65, s * 0.5)], style: { fill: "#e74c3c", stroke: "#c0392b", strokeWidth: 2 } },
      ],
    };
  }
  return base;
}

function generateMatrix2x2(rng: GenContext["rng"]): {
  params: Matrix2x2Params;
  questionScene: Scene;
  answerScene: Scene;
  distractors: Scene[];
  trace: Step[];
} {
  const rule = rng.pick<MatrixRule>(["rotation", "reflection", "addition", "deletion", "superposition"]);
  const missingIndex = rng.int(0, 3);

  const baseFigure = makeBaseFigure(rng);

  let transform: { type: string; angle?: number; axis?: "x" | "y" } = { type: rule };
  if (rule === "rotation") {
    transform = { type: "rotation", angle: rng.pick([90, 180, 270]) };
  } else if (rule === "reflection") {
    transform = { type: "reflection", axis: rng.pick(["x", "y"]) };
  }

  const figures: Scene[] = [];
  let current = baseFigure;
  for (let i = 0; i < 4; i++) {
    if (i === missingIndex) {
      figures.push({ width: FIGURE_SIZE, height: FIGURE_SIZE, nodes: [] });
    } else {
      figures.push(current);
    }
    current = transformScene(current, transform);
  }

  const answerScene = figures[missingIndex];

  const cellSize = 100;
  const gridX = [50, 160];
  const gridY = [50, 160];
  const gridElements: SceneNode[] = [];

  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 2; col++) {
      const idx = row * 2 + col;
      const x = gridX[col];
      const y = gridY[row];

      if (idx === missingIndex) {
        gridElements.push(
          { kind: "line", a: pt(x + cellSize / 2, y + 20), b: pt(x + cellSize / 2, y + cellSize - 20), style: { stroke: "#e74c3c", strokeWidth: 3 } },
          { kind: "circle", c: pt(x + cellSize / 2, y + 20), r: 8, style: { fill: "#e74c3c" } },
        );
      } else {
        const fig = figures[idx];
        gridElements.push(group(mTranslate(x, y), fig.nodes));
      }
    }
  }

  const questionScene = { width: 260, height: 260, nodes: gridElements };

  const distractors: Scene[] = [];

  const prevIdx = (missingIndex + 3) % 4;
  if (prevIdx !== missingIndex) {
    distractors.push({ ...figures[prevIdx] });
  }

  const nextIdx = (missingIndex + 1) % 4;
  if (nextIdx !== missingIndex) {
    distractors.push({ ...figures[nextIdx] });
  }

  const mirrorAnswer: Scene = { ...answerScene, nodes: [group(mReflectX(CENTER.x), answerScene.nodes)] };
  distractors.push(mirrorAnswer);

  distractors.push(makeBaseFigure(rng));

  const trace: Step[] = [
    { text: `Identify the transformation rule: ${rule}.` },
    { text: `Apply the rule sequentially: Fig1 → Fig2 → Fig3 → Fig4.` },
    { text: `The missing figure at position ${missingIndex + 1} is obtained by applying the rule to the previous figure.` },
  ];

  return {
    params: { rule, figures, missingIndex, transform },
    questionScene,
    answerScene,
    distractors: distractors.slice(0, 3),
    trace,
  };
}

export const matrix2x2Generator: Generator = {
  id: "nv.matrix.2x2",
  topic: "Figure Matrix",
  subtopic: "2×2",
  examTags: EXAM_TAGS,
  generate(ctx: GenContext): QuestionInstance {
    const { rng } = ctx;
    const { params, questionScene, answerScene, distractors, trace } = generateMatrix2x2(rng);

    const allOptions = [answerScene, ...distractors];
    const shuffled = rng.shuffle(allOptions.map((scene, i) => ({ scene, id: String.fromCharCode(65 + i) })));

    const options = shuffled.map((s, i) => ({ id: String.fromCharCode(65 + i), scene: s.scene }));
    const correctOptionId = shuffled.findIndex(s => s.scene === answerScene);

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
      level: difficulty < 0 ? "EASY" : difficulty < 0.7 ? "MEDIUM" : "HARD",
      estimatedTimeSec: 60,
      learningObjective: "Identify the transformation pattern in a 2×2 figure matrix (rotation, reflection, addition, deletion, superposition) and find the missing figure.",
      prompt: "Which figure completes the matrix?",
      stem: questionScene,
      options,
      correctOptionId: String.fromCharCode(65 + correctOptionId),
      solutionTrace: trace,
      explanation: trace.map(t => t.text).join(" "),
      shortcut: "Check rows and columns for consistent transformation. Rotation: 90°/180°. Reflection: horizontal/vertical. Addition: element added. Deletion: element removed.",
      alternativeMethod: "Apply each possible transformation to the first figure and see which matches the sequence.",
      structuralHash: computeStructuralHash(this.id, params as unknown as Record<string, unknown>, this.topic, this.subtopic, difficulty),
      a11yDescription: `Figure matrix 2×2. Rule: ${params.rule}. Missing position: ${params.missingIndex + 1}.`,
      logicSignature: logicSig,
      diversityAttempt: 0,
    };
  },
  predictDifficulty(params: Record<string, unknown>): number {
    const p = params as unknown as Matrix2x2Params;
    let b = -0.3;
    if (["reflection", "superposition"].includes(p.rule)) b += 0.4;
    if (p.rule === "deletion") b += 0.3;
    return Math.max(-1, Math.min(1.5, b));
  },
  diversityConfig: {
    extractLogicSignature: (params: Record<string, unknown>) => {
      const p = params as unknown as Matrix2x2Params;
      return `matrix:2x2:rule=${p.rule}:missing=${p.missingIndex}`;
    },
    historySize: 200,
    maxRetries: 10,
    similarityThreshold: 1.0,
  },
};

registerGenerator(matrix2x2Generator);
