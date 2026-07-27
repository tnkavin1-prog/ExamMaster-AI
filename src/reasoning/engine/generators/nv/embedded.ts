// ============================================================================
// nv.embedded — Embedded Figures: which simple shape is hidden in the figure.
// ----------------------------------------------------------------------------
// A composite figure is built by drawing a TARGET polygon and then overlaying
// extra crossing lines. The target is therefore embedded BY CONSTRUCTION (all of
// its edges are present in the composite), which makes the answer provably
// correct. The distractor shapes are deliberately NOT sub-figures of the
// composite.
// ============================================================================

import { registerGenerator } from "../../registry";
import { structuralHash } from "../../core/canonical";
import { pt, regularPolygon, star, mRotate, transformPoints, type Point } from "../../core/geometry";
import { Path } from "../../core/path";
import type { GenContext, Generator, QuestionInstance, Step } from "../../types";
import type { Scene, SceneNode } from "../../scene/types";
import { assembleOptions } from "../util";

const SIZE = 130;
const C = pt(SIZE / 2, SIZE / 2);

interface ShapeDef {
  name: string;
  pts: Point[];
}

/** A palette of simple, visually-distinct candidate shapes (centred, similar scale). */
function shapeLibrary(rng: GenContext["rng"]): ShapeDef[] {
  const r = 38;
  const ang = rng.int(0, 30);
  const rot = (p: Point[]) => transformPoints(mRotate(ang, C), p);
  return [
    { name: "triangle", pts: rot(regularPolygon(3, C, r)) },
    { name: "square", pts: rot(regularPolygon(4, C, r)) },
    { name: "pentagon", pts: rot(regularPolygon(5, C, r)) },
    { name: "hexagon", pts: rot(regularPolygon(6, C, r)) },
    { name: "five-pointed star", pts: rot(star(5, C, r, r * 0.45)) },
    { name: "trapezium", pts: rot([pt(C.x - 34, C.y + 22), pt(C.x + 34, C.y + 22), pt(C.x + 20, C.y - 22), pt(C.x - 20, C.y - 22)]) },
    { name: "arrow", pts: rot([pt(C.x - 30, C.y + 18), pt(C.x + 12, C.y + 18), pt(C.x + 12, C.y + 30), pt(C.x + 38, C.y), pt(C.x + 12, C.y - 30), pt(C.x + 12, C.y - 18), pt(C.x - 30, C.y - 18)]) },
    { name: "diamond", pts: rot([pt(C.x, C.y - 38), pt(C.x + 28, C.y), pt(C.x, C.y + 38), pt(C.x - 28, C.y)]) },
    { name: "paralellogram", pts: rot([pt(C.x - 34, C.y + 20), pt(C.x + 24, C.y + 20), pt(C.x + 34, C.y - 20), pt(C.x - 24, C.y - 20)]) },
    { name: "chevron", pts: rot([pt(C.x - 30, C.y + 26), pt(C.x, C.y), pt(C.x - 30, C.y - 26), pt(C.x - 14, C.y - 26), pt(C.x + 16, C.y), pt(C.x - 14, C.y + 26)]) },
    { name: "cross", pts: rot([pt(C.x - 12, C.y - 38), pt(C.x + 12, C.y - 38), pt(C.x + 12, C.y - 12), pt(C.x + 38, C.y - 12), pt(C.x + 38, C.y + 12), pt(C.x + 12, C.y + 12), pt(C.x + 12, C.y + 38), pt(C.x - 12, C.y + 38), pt(C.x - 12, C.y + 12), pt(C.x - 38, C.y + 12), pt(C.x - 38, C.y - 12), pt(C.x - 12, C.y - 12)]) },
  ];
}

function polyNode(pts: Point[], style: SceneNode["style"]): SceneNode {
  return { kind: "path", d: Path.polygon(pts), style };
}

/** Build the composite: the target polygon + a few overlay chords. */
function compositeScene(target: ShapeDef, rng: GenContext["rng"]): Scene {
  const nodes: SceneNode[] = [];
  // The target's edges (these guarantee it is embedded).
  nodes.push(polyNode(target.pts, { stroke: "ink", strokeWidth: 2, fill: "none" }));
  // Overlay 2–3 chords across the figure to "hide" it.
  const n = rng.int(2, 3);
  for (let i = 0; i < n; i++) {
    const a = pt(rng.int(12, SIZE - 12), rng.int(12, SIZE - 12));
    const b = pt(rng.int(12, SIZE - 12), rng.int(12, SIZE - 12));
    nodes.push({ kind: "line", a, b, style: { stroke: "ink", strokeWidth: 1.6 } });
  }
  // A surrounding circle to add visual noise.
  nodes.push({ kind: "circle", c: C, r: 52, style: { stroke: "muted", strokeWidth: 1.4, fill: "none" } });
  return { width: SIZE, height: SIZE, nodes, label: "A composite figure with a shape hidden inside it" };
}

function optionScene(pts: Point[], label: string): Scene {
  return { width: SIZE, height: SIZE, nodes: [polyNode(pts, { stroke: "ink", strokeWidth: 2, fill: "none" })], label };
}

export const embeddedGenerator: Generator = {
  id: "nv.embedded",
  topic: "Embedded Figures",
  subtopic: "Hidden Shape",
  examTags: ["SSC CGL", "SSC CHSL", "SSC CPO", "RRB NTPC", "RRB Group D", "CPRI"],

  generate(ctx: GenContext): QuestionInstance {
    const { rng } = ctx;
    const lib = shapeLibrary(rng);
    const targetIdx = rng.int(0, lib.length - 1);
    const target = lib[targetIdx];
    const others = lib.filter((_, i) => i !== targetIdx);
    const distractorShapes = rng.sample(others, 3);

    const distractors = distractorShapes.map((s) => ({
      scene: optionScene(s.pts, `A ${s.name}`),
      misconception: `The ${s.name} is not part of the composite figure`,
    }));

    const { options, correctOptionId } = assembleOptions(
      rng,
      { scene: optionScene(target.pts, `A ${target.name}`) },
      distractors,
    );

    const trace: Step[] = [
      { text: `Look for a complete simple shape whose every edge can be traced within the figure.` },
      { text: `The extra straight lines and the circle are decoys laid over the hidden shape.` },
      { text: `All edges of the ${target.name} are present in the figure, so it is the embedded shape.` },
    ];

    const params = { target: target.name };
    return {
      generatorId: this.id,
      seed: ctx.seed,
      params,
      topic: this.topic,
      subtopic: this.subtopic,
      examTags: this.examTags,
      difficulty: this.predictDifficulty(params),
      level: "MEDIUM",
      estimatedTimeSec: 40,
      learningObjective: "Detect a complete simple figure embedded within a more complex one.",
      prompt: "Which of the following shapes is hidden inside the figure shown?",
      stem: compositeScene(target, rng.fork("composite")),
      options,
      correctOptionId,
      solutionTrace: trace,
      explanation: `The composite figure is built around a ${target.name}; trace its edges and you will find every side present in the figure. The other options are shapes whose edges do not all appear, so they are not embedded.`,
      shortcut: `Test each option by trying to trace its full outline on the figure without lifting your pen — only the embedded shape can be traced completely.`,
      alternativeMethod: `Count sides: find the candidate whose every side coincides with a line already in the figure.`,
      logicSignature: this.diversityConfig?.extractLogicSignature(params) ?? "",
      diversityAttempt: 0,
      structuralHash: structuralHash({ g: this.id, target: target.name, options: lib.map((s) => s.name).sort() }),
      a11yDescription: `Embedded-figure puzzle. A complex figure overlays straight lines and a circle on a hidden ${target.name}. Among the option shapes, choose the one whose complete outline appears inside the figure.`,
    };
  },

  predictDifficulty(): number {
    return 0.3;
  },
  diversityConfig: {
    extractLogicSignature: (params: Record<string, unknown>) => {
      const p = params as { target: string };
      return `embedded:target=${p.target}`;
    },
    historySize: 200,
    maxRetries: 10,
    similarityThreshold: 1.0,
  },
};

registerGenerator(embeddedGenerator);
