// ============================================================================
// nv.mirror.letter — Mirror Image (the highest-priority non-verbal type).
// ----------------------------------------------------------------------------
// Show a short glyph string; ask which option is its MIRROR image (reflection
// across a vertical axis — what you'd see in a mirror). Distractors are the
// classic traps: water image (vertical flip), 180° rotation, and the unchanged
// original. Glyphs are chosen from a set that is asymmetric in both axes so the
// four options are always visually distinct and the question is unambiguous.
//
// Everything is procedural: each option is a `Scene` (rendered to SVG on the
// client). Nothing is stored. The seed reproduces the exact figure.
// ============================================================================

import { registerGenerator } from "../../registry";
import { structuralHash } from "../../core/canonical";
import { pt } from "../../core/geometry";
import { glyph, group, squareScene, Transforms } from "../../scene/build";
import type { GenContext, Generator, Option, QuestionInstance, Step } from "../../types";

// Glyphs with no vertical-axis, horizontal-axis, or 180° rotational symmetry —
// guarantees mirror ≠ water ≠ rotate180 ≠ original.
const ASYMMETRIC_GLYPHS = "FGJLPQRN2345796".split("");

const SIZE = 120;
const CENTER = pt(SIZE / 2, SIZE / 2);

interface MirrorParams {
  text: string;
  glyphCount: number;
  fontSize: number;
}

/** Build the option scene for a named transform of the stem text. */
function optionScene(text: string, fontSize: number, transform: "identity" | "mirrorX" | "mirrorY" | "rotate180", label: string) {
  const g = glyph(text, CENTER, fontSize, { fill: "ink", stroke: "none" });
  const mat =
    transform === "identity"
      ? Transforms.identity()
      : transform === "mirrorX"
        ? Transforms.mirrorX(CENTER.x)
        : transform === "mirrorY"
          ? Transforms.mirrorY(CENTER.y)
          : Transforms.rotate180(CENTER);
  return squareScene(SIZE, [group(mat, [g])], label);
}

export const mirrorLetterGenerator: Generator = {
  id: "nv.mirror.letter",
  topic: "Mirror Images",
  subtopic: "Letter / Number Mirror",
  examTags: ["SSC CGL", "SSC CHSL", "SSC CPO", "SSC MTS", "RRB NTPC", "RRB Group D", "CPRI"],

  generate(ctx: GenContext): QuestionInstance {
    const { rng } = ctx;
        // 4–6 glyphs. (1–3 glyph strings left an output space too small to keep
    // 100 consecutive questions unique — the bulk "no dup hash" test failed.)
    const glyphCount = rng.weighted([4, 5, 6], [2, 3, 5]);
    const fontSize = glyphCount === 4 ? 28 : glyphCount === 5 ? 22 : 18;
    const text = Array.from({ length: glyphCount }, () => rng.pick(ASYMMETRIC_GLYPHS)).join("");
    const params: MirrorParams = { text, glyphCount, fontSize };

    // Correct answer + three trap transforms.
    const correct = optionScene(text, fontSize, "mirrorX", `Mirror image of "${text}"`);
    const traps: Array<{ scene: ReturnType<typeof optionScene>; misconception: string }> = [
      { scene: optionScene(text, fontSize, "mirrorY", `Water image of "${text}"`), misconception: "Confused mirror (left-right) with water image (top-bottom flip)" },
      { scene: optionScene(text, fontSize, "rotate180", `"${text}" rotated 180°`), misconception: "Rotated the figure 180° instead of reflecting it" },
      { scene: optionScene(text, fontSize, "identity", `"${text}" unchanged`), misconception: "Chose the original figure without reflecting" },
    ];

    // Assemble options in a deterministically shuffled order; remember which is correct.
    const labeled = rng.shuffle([
      { kind: "correct" as const, scene: correct, misconception: undefined },
      ...traps.map((t) => ({ kind: "trap" as const, ...t })),
    ]);
    const ids = ["A", "B", "C", "D"];
    const options: Option[] = labeled.map((o, i) => ({
      id: ids[i],
      scene: o.scene,
      misconception: o.misconception,
    }));
    const correctOptionId = ids[labeled.findIndex((o) => o.kind === "correct")];

    const solutionTrace: Step[] = [
      { text: `A mirror image reflects the figure left-to-right across a vertical line, as if held up to a mirror.` },
      { text: `Each glyph keeps its top and bottom but its left and right are swapped, and for multiple glyphs the left-to-right order also reverses.` },
      { text: `Apply this to "${text}" → option ${correctOptionId} is the correct horizontal reflection.` },
    ];

    return {
      generatorId: this.id,
      seed: ctx.seed,
      params: params as unknown as Record<string, unknown>,
      topic: this.topic,
      subtopic: this.subtopic,
      examTags: this.examTags,
      difficulty: this.predictDifficulty(params as unknown as Record<string, unknown>),
            level: glyphCount <= 4 ? "MEDIUM" : "HARD",
      estimatedTimeSec: 20 + glyphCount * 10,
      learningObjective: "Identify the mirror (vertical-axis) reflection of letters and numbers.",
      prompt: "Select the correct mirror image of the figure shown.",
      stem: squareScene(SIZE, [glyph(text, CENTER, fontSize, { fill: "ink", stroke: "none" })], `The figure "${text}"`),
      options,
      correctOptionId,
      solutionTrace,
      explanation: `In a mirror, left and right are swapped while top and bottom stay the same. Reflecting "${text}" across a vertical axis gives option ${correctOptionId}. The water image (top-bottom flip) and the 180° rotation look similar but are different transformations, and the unchanged figure is not a reflection at all.`,
      shortcut: `Quick check: a true mirror image keeps the vertical position of every part and only swaps left↔right. If top and bottom changed, it's a water image, not a mirror.`,
      alternativeMethod: `Imagine writing "${text}" on glass and reading it from behind — that is exactly the mirror image.`,
      logicSignature: this.diversityConfig?.extractLogicSignature(params as unknown as Record<string, unknown>) ?? "",
      structuralHash: structuralHash({ g: "nv.mirror.letter", text }),
      a11yDescription: `Mirror-image puzzle. The figure shows the glyphs "${text}". Four options show the figure under different transformations; choose the one reflected left-to-right across a vertical axis.`,
    };
  },

  predictDifficulty(params: Record<string, unknown>): number {
    const p = params as unknown as MirrorParams;
    // Base difficulty by glyph count; single glyph is easy (b≈-1), three is moderate (b≈+0.4).
    return -1.4 + 0.7 * p.glyphCount;
  },
  diversityConfig: {
    extractLogicSignature: (params: Record<string, unknown>) => {
      const p = params as unknown as { glyphCount: number };
      return `mirror-letter:count=${p.glyphCount}`;
    },
    historySize: 200,
    maxRetries: 10,
    similarityThreshold: 1.0,
  },
};

registerGenerator(mirrorLetterGenerator);
