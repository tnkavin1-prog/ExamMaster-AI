// ============================================================================
// nv.figural.analogy — Figure Analogy ("A : B :: C : ?").
// ----------------------------------------------------------------------------
// B is A under a transform T (rotate 90/180/270, mirror left-right, or mirror
// top-bottom). The solver must apply the SAME T to C to find the answer. The
// motif is an asymmetric glyph, so each candidate transform yields a visually
// distinct figure; distractors apply the WRONG transform to C.
// ============================================================================

import { registerGenerator } from "../../registry";
import { structuralHash } from "../../core/canonical";
import { mRotate, pt, type Mat } from "../../core/geometry";
import { glyph, group, Transforms } from "../../scene/build";
import type { GenContext, Generator, Option, QuestionInstance, Step } from "../../types";
import type { Scene, SceneNode } from "../../scene/types";

const MOTIFS = "FRPLGJ".split("");

const CELL = 64;
const CELL_C = pt(CELL / 2, CELL / 2);
const MOTIF_SIZE = 40;

type TName = "rot90" | "rot180" | "rot270" | "mirrorX" | "mirrorY";

const T_LABEL: Record<TName, string> = {
  rot90: "a 90° clockwise rotation",
  rot180: "a 180° rotation",
  rot270: "a 270° clockwise rotation",
  mirrorX: "a left-right mirror reflection",
  mirrorY: "a top-bottom (water) reflection",
};

/** The affine matrix for a named transform about the cell centre. */
function tMat(t: TName): Mat {
  switch (t) {
    case "rot90": return mRotate(90, CELL_C);
    case "rot180": return mRotate(180, CELL_C);
    case "rot270": return mRotate(270, CELL_C);
    case "mirrorX": return Transforms.mirrorX(CELL_C.x);
    case "mirrorY": return Transforms.mirrorY(CELL_C.y);
  }
}

function motifNode(letter: string, t: TName | null): SceneNode {
  const g = glyph(letter, CELL_C, MOTIF_SIZE, { fill: "ink", stroke: "none" });
  return t === null ? group(undefined, [g]) : group(tMat(t), [g]);
}

/** One bordered cell containing the letter under transform `t` (or unchanged). */
function cellScene(letter: string, t: TName | null, label: string): Scene {
  return {
    width: CELL,
    height: CELL,
    label,
    nodes: [
      { kind: "rect", x: 1, y: 1, w: CELL - 2, h: CELL - 2, rx: 6, style: { stroke: "muted", strokeWidth: 1.5, fill: "none" } },
      motifNode(letter, t),
    ],
  };
}

interface AnalogyParams {
  aLetter: string;
  cLetter: string;
  transform: TName;
}

export const figuralAnalogyGenerator: Generator = {
  id: "nv.figural.analogy",
  topic: "Figure Analogy",
  subtopic: "A : B :: C : ?",
  examTags: ["SSC CGL", "SSC CHSL", "SSC CPO", "RRB NTPC", "RRB Group D", "RRB JE", "CPRI"],

  generate(ctx: GenContext): QuestionInstance {
    const { rng } = ctx;
    const allT: TName[] = ["rot90", "rot180", "rot270", "mirrorX", "mirrorY"];
    const transform = rng.pick(allT);
    // Distinct letters for A and C make the analogy concrete.
    const aLetter = rng.pick(MOTIFS);
    const cLetter = rng.pick(MOTIFS.filter((m) => m !== aLetter));

    // Stem shows A, B (=T(A)), C, and "?" laid out in a row with "::" gap.
    const cellGap = 8;
    const dblGap = 22; // wider gap representing "::"
    const xs = [0, CELL + cellGap, CELL * 2 + cellGap + dblGap, CELL * 3 + cellGap * 2 + dblGap];
    const stemW = xs[3] + CELL;
    const nodes: SceneNode[] = [];
    const placeCell = (x: number, letter: string, t: TName | null, isQ = false) => {
      nodes.push({ kind: "rect", x: x + 1, y: 1, w: CELL - 2, h: CELL - 2, rx: 6, style: { stroke: "muted", strokeWidth: 1.5, fill: "none" } });
      if (isQ) {
        nodes.push({ kind: "text", at: pt(x + CELL / 2, CELL / 2), value: "?", fontSize: 36, style: { fill: "accent", stroke: "none" }, bold: true });
      } else {
        nodes.push(group([1, 0, 0, 1, x, 0], [motifNode(letter, t)]));
      }
    };
    placeCell(xs[0], aLetter, null);
    placeCell(xs[1], aLetter, transform);
    placeCell(xs[2], cLetter, null);
    placeCell(xs[3], cLetter, null, true);
    // ":" between A,B ; "::" between B,C ; ":" between C,?
    nodes.push({ kind: "text", at: pt((xs[0] + CELL + xs[1]) / 2, CELL / 2), value: ":", fontSize: 28, style: { fill: "ink", stroke: "none" }, bold: true });
    nodes.push({ kind: "text", at: pt((xs[1] + CELL + xs[2]) / 2, CELL / 2), value: "::", fontSize: 24, style: { fill: "ink", stroke: "none" }, bold: true });
    nodes.push({ kind: "text", at: pt((xs[2] + CELL + xs[3]) / 2, CELL / 2), value: ":", fontSize: 28, style: { fill: "ink", stroke: "none" }, bold: true });
    const stem: Scene = { width: stemW, height: CELL, nodes, label: `Figure analogy: ${aLetter} transforms to its image; apply the same change to ${cLetter}` };

    // Correct answer + 3 wrong-transform distractors.
    const correct = cellScene(cLetter, transform, `${cLetter} under ${T_LABEL[transform]}`);
    const wrongTs = rng.shuffle(allT.filter((t) => t !== transform)).slice(0, 3);
    const traps = wrongTs.map((t) => ({
      scene: cellScene(cLetter, t, `${cLetter} under ${T_LABEL[t]}`),
      misconception: `Applied ${T_LABEL[t]} instead of ${T_LABEL[transform]}`,
    }));

    const labeled = rng.shuffle([
      { kind: "correct" as const, scene: correct, misconception: undefined as string | undefined },
      ...traps.map((t) => ({ kind: "trap" as const, ...t })),
    ]);
    const ids = ["A", "B", "C", "D"];
    const options: Option[] = labeled.map((o, i) => ({ id: ids[i], scene: o.scene, misconception: o.misconception }));
    const correctOptionId = ids[labeled.findIndex((o) => o.kind === "correct")];

    const solutionTrace: Step[] = [
      { text: `Compare the first pair: the letter ${aLetter} becomes its image through ${T_LABEL[transform]}.` },
      { text: `The analogy says the second pair follows the same rule, so apply ${T_LABEL[transform]} to the letter ${cLetter}.` },
      { text: `That produces option ${correctOptionId}.` },
    ];

    const params: AnalogyParams = { aLetter, cLetter, transform };
    return {
      generatorId: this.id,
      seed: ctx.seed,
      params: params as unknown as Record<string, unknown>,
      topic: this.topic,
      subtopic: this.subtopic,
      examTags: this.examTags,
      difficulty: this.predictDifficulty(params as unknown as Record<string, unknown>),
      level: transform === "mirrorX" || transform === "mirrorY" ? "MEDIUM" : transform === "rot180" ? "EASY" : "MEDIUM",
      estimatedTimeSec: 30,
      learningObjective: "Infer the transformation in an A:B pair and apply it consistently to C.",
      prompt: "Find the figure that completes the analogy (A : B :: C : ?).",
      stem,
      options,
      correctOptionId,
      solutionTrace,
      explanation: `From A to B the figure undergoes ${T_LABEL[transform]}. The same change applied to ${cLetter} gives option ${correctOptionId}. The distractors apply a different rotation or reflection, which breaks the analogy.`,
      shortcut: `Decide first whether the change is a rotation or a flip by checking if the figure is mirror-reversed; then match the exact amount and apply it to C.`,
      alternativeMethod: `Pick one feature of A, see where it lands in B, then move the same feature of C the same way.`,
      logicSignature: this.diversityConfig?.extractLogicSignature(params as unknown as Record<string, unknown>) ?? "",
      structuralHash: structuralHash({ g: "nv.figural.analogy", aLetter, cLetter, transform }),
      a11yDescription: `Figure-analogy puzzle. The letter ${aLetter} changes to its image by ${T_LABEL[transform]}. Apply the same change to the letter ${cLetter} and choose the matching option.`,
    };
  },

  predictDifficulty(params: Record<string, unknown>): number {
    const p = params as unknown as AnalogyParams;
    let b = 0.0;
    if (p.transform === "rot90" || p.transform === "rot270") b += 0.3;
    if (p.transform === "mirrorX" || p.transform === "mirrorY") b += 0.4;
    return b;
  },
  diversityConfig: {
    extractLogicSignature: (params: Record<string, unknown>) => {
      const p = params as unknown as { transform: string; aLetter: string };
      return `figural-analogy:transform=${p.transform}:a=${p.aLetter}`;
    },
    historySize: 200,
    maxRetries: 10,
    similarityThreshold: 1.0,
  },
};

registerGenerator(figuralAnalogyGenerator);
