// ============================================================================
// nv.mirror.figure — Mirror Image of a figure (not a letter).
// ----------------------------------------------------------------------------
// Classic SSC/RRB non-verbal: an asymmetric SHAPE is shown; pick its mirror
// image across a vertical axis. The base shape is an asymmetric "L / boot"
// polygon given a random orientation each time, so options are always distinct
// and the figure looks fresh. Traps: water image (vertical flip), 180° rotation,
// and the unchanged original.
// ============================================================================

import { registerGenerator } from "../../registry";
import { structuralHash } from "../../core/canonical";
import { pt, mRotate, mReflectX, mReflectY, transformPoints, type Point } from "../../core/geometry";
import { Path } from "../../core/path";
import { assembleOptions } from "../util";
import type { GenContext, Generator, QuestionInstance, Step } from "../../types";
import type { Scene } from "../../scene/types";

const SIZE = 120;
const CENTER = pt(SIZE / 2, SIZE / 2);

// An asymmetric "boot / L" polygon centred near the origin — no reflective or
// rotational symmetry, so mirror ≠ water ≠ 180° ≠ original for any orientation.
const BASE_SHAPE: Point[] = [
  pt(-26, -34),
  pt(14, -34),
  pt(14, 6),
  pt(30, 6),
  pt(30, 30),
  pt(-6, 30),
  pt(-6, 34),
  pt(-26, 34),
].map((p) => pt(p.x + CENTER.x, p.y + CENTER.y));

function polyScene(points: Point[], label: string): Scene {
  return {
    width: SIZE,
    height: SIZE,
    label,
    nodes: [{ kind: "path", d: Path.polygon(points), style: { fill: "fill", stroke: "ink", strokeWidth: 2.5 } }],
  };
}

export const mirrorFigureGenerator: Generator = {
  id: "nv.mirror.figure",
  topic: "Mirror Images",
  subtopic: "Figure Mirror",
  examTags: ["SSC CGL", "SSC CHSL", "SSC CPO", "SSC MTS", "RRB NTPC", "RRB Group D", "CPRI"],

  generate(ctx: GenContext): QuestionInstance {
    const { rng } = ctx;
    // Random orientation so the figure looks different every attempt.
    const angle = rng.int(0, 359);
    const base = transformPoints(mRotate(angle, CENTER), BASE_SHAPE);

    const correct = transformPoints(mReflectX(CENTER.x), base);
    const water = transformPoints(mReflectY(CENTER.y), base);
    const rot180 = transformPoints(mRotate(180, CENTER), base);

    const distractors = [
      { scene: polyScene(water, "Water image (top-bottom flip)"), misconception: "Chose the water image (top-bottom flip) instead of the mirror" },
      { scene: polyScene(rot180, "Rotated 180°"), misconception: "Rotated the figure 180° instead of reflecting it" },
      { scene: polyScene(base, "Unchanged figure"), misconception: "Chose the original figure without reflecting" },
    ];
    const { options, correctOptionId } = assembleOptions(rng, { scene: polyScene(correct, "Mirror image") }, distractors);

    const trace: Step[] = [
      { text: `A mirror image reflects the figure left-to-right across a vertical line, as in a mirror.` },
      { text: `Top and bottom stay in place; only left and right are swapped.` },
      { text: `The option that is the horizontal reflection of the given shape is the answer (${correctOptionId}).` },
    ];
    const params = { angle };
    return {
      generatorId: this.id,
      seed: ctx.seed,
      params,
      topic: this.topic,
      subtopic: this.subtopic,
      examTags: this.examTags,
      difficulty: this.predictDifficulty(params),
      level: "EASY",
      estimatedTimeSec: 25,
      learningObjective: "Identify the mirror (vertical-axis) reflection of a plane figure.",
      prompt: "Select the correct mirror image of the figure shown.",
      stem: polyScene(base, "The given figure"),
      options,
      correctOptionId,
      solutionTrace: trace,
      explanation: `In a mirror, left and right swap while top and bottom stay put. The horizontal reflection of the shape is option ${correctOptionId}. The water image (top-bottom flip) and the 180° rotation look similar but are different transformations, and the unchanged figure is no reflection at all.`,
      shortcut: `Check a distinctive corner: in a true mirror it keeps its height but jumps to the opposite side. If it also flipped top-to-bottom, that is a water image.`,
      alternativeMethod: `Imagine holding the shape up to a vertical mirror — the reflected outline is the answer.`,
      logicSignature: this.diversityConfig?.extractLogicSignature(params) ?? "",
      structuralHash: structuralHash({ g: this.id, angle }),
      a11yDescription: `Mirror-image puzzle. An asymmetric L-shaped figure is shown at ${angle}°. Choose the option reflected left-to-right across a vertical axis.`,
    };
  },

  predictDifficulty(): number {
    return -0.9;
  },
  diversityConfig: {
    extractLogicSignature: (params: Record<string, unknown>) => {
      const p = params as { angle: number };
      return `mirror-figure:angle=${p.angle}`;
    },
    historySize: 200,
    maxRetries: 10,
    similarityThreshold: 1.0,
  },
};

registerGenerator(mirrorFigureGenerator);
