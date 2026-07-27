// ============================================================================
// nv.water.letter — Water Image.
// ----------------------------------------------------------------------------
// A water image is the reflection in a horizontal water surface: the figure is
// flipped TOP-to-BOTTOM across a horizontal axis (vertical flip). The classic
// trap is the mirror image (left-right flip). A faint waterline is drawn under
// the stem to cue the "surface". Same asymmetric glyph set as the mirror
// generator guarantees all four options are distinct and the item unambiguous.
// ============================================================================

import { registerGenerator } from "../../registry";
import { structuralHash } from "../../core/canonical";
import { pt } from "../../core/geometry";
import { glyph, group, squareScene, Transforms } from "../../scene/build";
import type { GenContext, Generator, Option, QuestionInstance, Step } from "../../types";
import type { LineNode } from "../../scene/types";

const ASYMMETRIC_GLYPHS = "FGJLPQR234579".split("");
const SIZE = 120;
const CENTER = pt(SIZE / 2, SIZE / 2);

interface WaterParams {
  text: string;
  glyphCount: number;
  fontSize: number;
}

function waterline(): LineNode {
  return {
    kind: "line",
    a: pt(10, SIZE - 14),
    b: pt(SIZE - 10, SIZE - 14),
    style: { stroke: "accent", strokeWidth: 1.5, dashed: true },
  };
}

function optionScene(
  text: string,
  fontSize: number,
  transform: "identity" | "mirrorX" | "mirrorY" | "rotate180",
  label: string,
) {
  const g = glyph(text, CENTER, fontSize, { fill: "ink", stroke: "none" });
  const mat =
    transform === "identity"
      ? Transforms.identity()
      : transform === "mirrorX"
        ? Transforms.mirrorX(CENTER.x)
        : transform === "mirrorY"
          ? Transforms.mirrorY(CENTER.y)
          : Transforms.rotate180(CENTER);
  return squareScene(SIZE, [group(mat, [g]), waterline()], label);
}

export const waterLetterGenerator: Generator = {
  id: "nv.water.letter",
  topic: "Water Images",
  subtopic: "Letter / Number Water Reflection",
  examTags: ["SSC CGL", "SSC CHSL", "SSC CPO", "SSC MTS", "RRB NTPC", "RRB Group D", "CPRI"],

  generate(ctx: GenContext): QuestionInstance {
    const { rng } = ctx;
    const glyphCount = rng.weighted([1, 2, 3], [3, 4, 3]);
    const fontSize = glyphCount === 1 ? 72 : glyphCount === 2 ? 56 : 44;
    const text = Array.from({ length: glyphCount }, () => rng.pick(ASYMMETRIC_GLYPHS)).join("");
    const params: WaterParams = { text, glyphCount, fontSize };

    const correct = optionScene(text, fontSize, "mirrorY", `Water image of "${text}"`);
    const traps = [
      { scene: optionScene(text, fontSize, "mirrorX", `Mirror image of "${text}"`), misconception: "Confused water image (top-bottom flip) with mirror image (left-right flip)" },
      { scene: optionScene(text, fontSize, "rotate180", `"${text}" rotated 180°`), misconception: "Rotated 180° instead of reflecting top-to-bottom" },
      { scene: optionScene(text, fontSize, "identity", `"${text}" unchanged`), misconception: "Chose the original figure without reflecting" },
    ];

    const labeled = rng.shuffle([
      { kind: "correct" as const, scene: correct, misconception: undefined },
      ...traps.map((t) => ({ kind: "trap" as const, ...t })),
    ]);
    const ids = ["A", "B", "C", "D"];
    const options: Option[] = labeled.map((o, i) => ({ id: ids[i], scene: o.scene, misconception: o.misconception }));
    const correctOptionId = ids[labeled.findIndex((o) => o.kind === "correct")];

    const solutionTrace: Step[] = [
      { text: `A water image is what you would see reflected in still water below the figure: it is flipped top-to-bottom across a horizontal surface.` },
      { text: `Left and right stay where they are; only top and bottom swap. For multiple glyphs the left-to-right order is unchanged.` },
      { text: `Reflecting "${text}" downward gives option ${correctOptionId}.` },
    ];

    return {
      generatorId: this.id,
      seed: ctx.seed,
      params: params as unknown as Record<string, unknown>,
      topic: this.topic,
      subtopic: this.subtopic,
      examTags: this.examTags,
      difficulty: this.predictDifficulty(params as unknown as Record<string, unknown>),
      level: glyphCount === 1 ? "BEGINNER" : glyphCount === 2 ? "EASY" : "MEDIUM",
      estimatedTimeSec: 20 + glyphCount * 10,
      learningObjective: "Identify the water (horizontal-axis) reflection of letters and numbers.",
      prompt: "Select the correct water image of the figure shown.",
      stem: squareScene(SIZE, [glyph(text, CENTER, fontSize, { fill: "ink", stroke: "none" }), waterline()], `The figure "${text}" above a water surface`),
      options,
      correctOptionId,
      solutionTrace,
      explanation: `A water image flips the figure top-to-bottom (as reflected in water), keeping left and right fixed. For "${text}" that is option ${correctOptionId}. The mirror image (left-right flip) and the 180° rotation are different transformations, and the unchanged figure is no reflection at all.`,
      shortcut: `Water image ⇒ only top and bottom swap. If left and right changed instead, you picked a mirror image by mistake.`,
      alternativeMethod: `Picture the figure standing on the dashed waterline and falling forward into the water — the upside-down result is the water image.`,
      logicSignature: this.diversityConfig?.extractLogicSignature(params as unknown as Record<string, unknown>) ?? "",
      structuralHash: structuralHash({ g: "nv.water.letter", text }),
      a11yDescription: `Water-image puzzle. The figure shows the glyphs "${text}" above a water surface. Choose the option reflected top-to-bottom across the horizontal surface.`,
    };
  },

  predictDifficulty(params: Record<string, unknown>): number {
    const p = params as unknown as WaterParams;
    return -1.3 + 0.7 * p.glyphCount;
  },
  diversityConfig: {
    extractLogicSignature: (params: Record<string, unknown>) => {
      const p = params as unknown as { glyphCount: number };
      return `water-letter:count=${p.glyphCount}`;
    },
    historySize: 200,
    maxRetries: 10,
    similarityThreshold: 1.0,
  },
};

registerGenerator(waterLetterGenerator);
