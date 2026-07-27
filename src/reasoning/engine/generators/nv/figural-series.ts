// ============================================================================
// nv.figural.series — Figure Series (next figure).
// ----------------------------------------------------------------------------
// A row of 3–4 cells shows an asymmetric motif rotating by a FIXED step per
// cell. The last cell is "?"; the solver continues the rotation. Because the
// motif is asymmetric under both rotation and reflection, the correct next
// rotation is visually distinct from every distractor:
//   * over-rotated (one step too far)
//   * mirrored (reflected instead of rotated)
//   * wrong step (rotated by a different amount)
// Everything is a Scene (rendered to SVG). The seed reproduces the figure.
// ============================================================================

import { registerGenerator } from "../../registry";
import { structuralHash } from "../../core/canonical";
import { mRotate, pt } from "../../core/geometry";
import { glyph, group, Transforms } from "../../scene/build";
import type { GenContext, Generator, Option, QuestionInstance, Step } from "../../types";
import type { Scene, SceneNode } from "../../scene/types";

// Glyphs asymmetric under rotation AND reflection → every orientation distinct.
const MOTIFS = "FRPLGJ".split("");

const CELL = 64;
const GAP = 10;
const MARGIN = 12;
const CELL_C = pt(CELL / 2, CELL / 2);
const MOTIF_SIZE = 40;

const norm = (deg: number): number => ((deg % 360) + 360) % 360;

/** A motif glyph rotated by `deg` about the cell centre, optionally mirrored. */
function motifNode(letter: string, deg: number, mirror: boolean): SceneNode {
  const g = glyph(letter, CELL_C, MOTIF_SIZE, { fill: "ink", stroke: "none" });
  const inner = group(deg === 0 ? undefined : mRotate(norm(deg), CELL_C), [g]);
  if (!mirror) return inner;
  return group(Transforms.mirrorX(CELL_C.x), [inner]);
}

/** Build a single option scene (one bordered cell) showing the motif. */
function optionScene(letter: string, deg: number, mirror: boolean, label: string): Scene {
  return {
    width: CELL,
    height: CELL,
    label,
    nodes: [
      { kind: "rect", x: 1, y: 1, w: CELL - 2, h: CELL - 2, rx: 6, style: { stroke: "muted", strokeWidth: 1.5, fill: "none" } },
      motifNode(letter, norm(deg), mirror),
    ],
  };
}

interface SeriesParams {
  letter: string;
  cells: number;
  step: number;
  dir: -1 | 1;
  start: number;
  answerAngle: number;
}

export const figuralSeriesGenerator: Generator = {
  id: "nv.figural.series",
  topic: "Figure Series",
  subtopic: "Next Figure",
  examTags: ["SSC CGL", "SSC CHSL", "SSC CPO", "SSC MTS", "RRB NTPC", "RRB Group D", "CPRI"],

  generate(ctx: GenContext): QuestionInstance {
    const { rng } = ctx;
    const letter = rng.pick(MOTIFS);
    const cells = rng.pick([3, 3, 4]); // length of the visible series (last is "?")
    const step = rng.pick([90, 90, 45]);
    const dir = rng.sign();
    const start = rng.pick([0, 90, 180, 270]);

    // orientation of cell i = start + dir*step*i. The answer is the last cell.
    const angle = (i: number) => start + dir * step * i;
    const answerAngle = norm(angle(cells - 1));

    // Build the stem: a row of `cells` cells, the last shown as "?".
    const rowW = MARGIN * 2 + cells * CELL + (cells - 1) * GAP;
    const nodes: SceneNode[] = [];
    for (let i = 0; i < cells; i++) {
      const ox = MARGIN + i * (CELL + GAP);
      const oy = MARGIN;
      nodes.push({ kind: "rect", x: ox, y: oy, w: CELL, h: CELL, rx: 6, style: { stroke: "muted", strokeWidth: 1.5, fill: "none" } });
      if (i === cells - 1) {
        nodes.push({ kind: "text", at: pt(ox + CELL / 2, oy + CELL / 2), value: "?", fontSize: 36, style: { fill: "accent", stroke: "none" }, bold: true });
      } else {
        nodes.push(group([1, 0, 0, 1, ox, oy], [motifNode(letter, norm(angle(i)), false)]));
      }
    }
    const stem: Scene = { width: rowW, height: MARGIN * 2 + CELL, nodes, label: `A row of ${cells} figures showing the letter ${letter} rotating ${step} degrees per step, last figure missing` };

    // Options: correct next rotation + traps.
    const wrongStep = step === 90 ? 45 : 90;
    const correct = optionScene(letter, answerAngle, false, `${letter} rotated to ${answerAngle}°`);
    const traps = [
      { scene: optionScene(letter, angle(cells - 1) + dir * step, false, "over-rotated"), misconception: "Continued the rotation one step too far" },
      { scene: optionScene(letter, answerAngle, true, "mirrored"), misconception: "Reflected the figure instead of only rotating it" },
      { scene: optionScene(letter, angle(cells - 2) + dir * wrongStep, false, "wrong step"), misconception: "Used a different rotation step than the series" },
    ];

    const labeled = rng.shuffle([
      { kind: "correct" as const, scene: correct, misconception: undefined as string | undefined },
      ...traps.map((t) => ({ kind: "trap" as const, ...t })),
    ]);
    const ids = ["A", "B", "C", "D"];
    const options: Option[] = labeled.map((o, i) => ({ id: ids[i], scene: o.scene, misconception: o.misconception }));
    const correctOptionId = ids[labeled.findIndex((o) => o.kind === "correct")];

    const dirWord = dir === 1 ? "clockwise" : "anticlockwise";
    const solutionTrace: Step[] = [
      { text: `Compare each figure with the one before it: the letter ${letter} turns ${step}° ${dirWord} at every step.` },
      { text: `The visible figures are at ${Array.from({ length: cells - 1 }, (_, i) => `${norm(angle(i))}°`).join(", ")}.` },
      { text: `Continuing one more ${step}° ${dirWord} step gives ${answerAngle}° → option ${correctOptionId}.` },
    ];

    const params: SeriesParams = { letter, cells, step, dir, start, answerAngle };
    return {
      generatorId: this.id,
      seed: ctx.seed,
      params: params as unknown as Record<string, unknown>,
      topic: this.topic,
      subtopic: this.subtopic,
      examTags: this.examTags,
      difficulty: this.predictDifficulty(params as unknown as Record<string, unknown>),
      level: step === 45 ? "HARD" : cells === 4 ? "MEDIUM" : "EASY",
      estimatedTimeSec: 25 + cells * 5,
      learningObjective: "Detect a constant rotation step in a figure series and extend it to the next term.",
      prompt: "Which figure comes next in the series?",
      stem,
      options,
      correctOptionId,
      solutionTrace,
      explanation: `Each figure is the previous one rotated ${step}° ${dirWord}. Applying that rule once more to the last visible figure gives the letter ${letter} at ${answerAngle}°, which is option ${correctOptionId}. The over-rotated option turns one step too far, the mirrored option flips the figure, and the wrong-step option uses a different angle.`,
      shortcut: `Find the turn between the first two figures, then apply the same turn once more past the last visible figure. Ignore any option that looks flipped — this rule only rotates.`,
      alternativeMethod: `Track a single feature of the letter (e.g. the tip of the stroke) and follow where it moves each step; continue that motion one more step.`,
      logicSignature: this.diversityConfig?.extractLogicSignature(params as unknown as Record<string, unknown>) ?? "",
      structuralHash: structuralHash({ g: "nv.figural.series", letter, cells, step, dir, start }),
      a11yDescription: `Figure-series puzzle. A row of ${cells} cells shows the letter ${letter} rotating ${step} degrees ${dirWord} at each step; the last cell is blank. Choose the figure with the correct next orientation.`,
    };
  },

  predictDifficulty(params: Record<string, unknown>): number {
    const p = params as unknown as SeriesParams;
    let b = -0.6;
    if (p.step === 45) b += 0.8;
    if (p.cells === 4) b += 0.3;
    return b;
  },
  diversityConfig: {
    extractLogicSignature: (params: Record<string, unknown>) => {
      const p = params as unknown as { step: number; cells: number; dir: number };
      return `figural-series:step=${p.step}:cells=${p.cells}:dir=${p.dir}`;
    },
    historySize: 200,
    maxRetries: 10,
    similarityThreshold: 1.0,
  },
};

registerGenerator(figuralSeriesGenerator);
