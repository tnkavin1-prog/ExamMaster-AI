// ============================================================================
// nv.figural.classification — Figure Classification / Odd One Out.
// ----------------------------------------------------------------------------
// Four figures: three share a clear property and one differs. Two unambiguous
// modes (chosen by seed):
//   * "sides": three regular polygons with the SAME number of sides (at varied
//     rotations) plus one polygon with a different side count → the odd one.
//   * "rotation": three figures that are rotations of one asymmetric motif, plus
//     one that is the MIRROR of that motif (not obtainable by rotation) → odd.
// A small marker dot on one vertex/stroke keeps each figure asymmetric so the
// four option scenes always render distinctly.
// ============================================================================

import { registerGenerator } from "../../registry";
import { structuralHash } from "../../core/canonical";
import { mRotate, pt, regularPolygon, transformPoints, type Point } from "../../core/geometry";
import { glyph, group, Transforms } from "../../scene/build";
import type { GenContext, Generator, Option, QuestionInstance, Step } from "../../types";
import type { Scene, SceneNode } from "../../scene/types";

const CELL = 80;
const CELL_C = pt(CELL / 2, CELL / 2);
const R = 28;
const MOTIFS = "FRPLGJ".split("");

const SIDE_NAME: Record<number, string> = { 3: "triangle", 4: "quadrilateral", 5: "pentagon", 6: "hexagon" };

/** A regular n-gon figure with a marker dot on its first vertex (asymmetry). */
function polyScene(n: number, rotDeg: number, label: string): Scene {
  const base = regularPolygon(n, CELL_C, R, -90);
  const rotated = rotDeg === 0 ? base : transformPoints(mRotate(rotDeg, CELL_C), base);
  const marker = rotated[0];
  return {
    width: CELL,
    height: CELL,
    label,
    nodes: [
      { kind: "rect", x: 1, y: 1, w: CELL - 2, h: CELL - 2, rx: 6, style: { stroke: "muted", strokeWidth: 1.5, fill: "none" } },
      { kind: "polygon", points: rotated, closed: true, style: { stroke: "ink", strokeWidth: 2, fill: "none" } },
      { kind: "circle", c: marker, r: 3.5, style: { fill: "accent", stroke: "none" } },
    ],
  };
}

/** A motif glyph at a rotation, optionally mirrored. */
function motifScene(letter: string, rotDeg: number, mirror: boolean, label: string): Scene {
  const g = glyph(letter, CELL_C, 44, { fill: "ink", stroke: "none" });
  const inner = group(rotDeg === 0 ? undefined : mRotate(rotDeg, CELL_C), [g]);
  const node: SceneNode = mirror ? group(Transforms.mirrorX(CELL_C.x), [inner]) : inner;
  return {
    width: CELL,
    height: CELL,
    label,
    nodes: [
      { kind: "rect", x: 1, y: 1, w: CELL - 2, h: CELL - 2, rx: 6, style: { stroke: "muted", strokeWidth: 1.5, fill: "none" } },
      node,
    ],
  };
}

interface ClassParams {
  mode: "sides" | "rotation";
  commonN?: number;
  oddN?: number;
  letter?: string;
}

export const figuralClassificationGenerator: Generator = {
  id: "nv.figural.classification",
  topic: "Figure Classification",
  subtopic: "Odd One Out",
  examTags: ["SSC CGL", "SSC CHSL", "SSC CPO", "SSC MTS", "RRB NTPC", "RRB Group D", "CPRI"],

  generate(ctx: GenContext): QuestionInstance {
    const { rng } = ctx;
    const mode: "sides" | "rotation" = rng.bool(0.5) ? "sides" : "rotation";

    let oddScene: Scene;
    let likeScenes: Scene[];
    let propertyText: string;
    let oddReason: string;
    const params: ClassParams = { mode };

    if (mode === "sides") {
      const commonN = rng.pick([3, 4, 5, 6]);
      const oddN = rng.pick([3, 4, 5, 6].filter((x) => x !== commonN));
      params.commonN = commonN;
      params.oddN = oddN;
      // three "like" polygons with same side count, different rotations.
      const rots = rng.shuffle([0, 30, 60, 90, 120, 150]).slice(0, 3);
      likeScenes = rots.map((r, i) => polyScene(commonN, r, `${SIDE_NAME[commonN]} #${i + 1}`));
      oddScene = polyScene(oddN, rng.pick([0, 30, 60]), `${SIDE_NAME[oddN]} (the odd one)`);
      propertyText = `three figures are ${SIDE_NAME[commonN]}s (${commonN} sides) while one is a ${SIDE_NAME[oddN]} (${oddN} sides)`;
      oddReason = `it has ${oddN} sides, not ${commonN} like the others`;
    } else {
      const letter = rng.pick(MOTIFS);
      params.letter = letter;
      const rots = rng.shuffle([0, 90, 180, 270]).slice(0, 3);
      likeScenes = rots.map((r, i) => motifScene(letter, r, false, `rotation #${i + 1} of ${letter}`));
      oddScene = motifScene(letter, rng.pick([0, 90, 180, 270]), true, `mirror image of ${letter} (the odd one)`);
      propertyText = `three figures are rotations of the same shape while one is its mirror image (a reflection cannot be obtained by rotating)`;
      oddReason = `it is the mirror image of the others, not a rotation of them`;
    }

    // Assemble the four options; remember which is the odd (correct) one.
    const entries = rng.shuffle([
      { kind: "odd" as const, scene: oddScene },
      ...likeScenes.map((s) => ({ kind: "like" as const, scene: s })),
    ]);
    const ids = ["A", "B", "C", "D"];
    const options: Option[] = entries.map((e, i) => ({
      id: ids[i],
      scene: e.scene,
      misconception: e.kind === "odd" ? undefined : "Belongs to the matching group; not the odd one",
    }));
    const correctOptionId = ids[entries.findIndex((e) => e.kind === "odd")];

    // The "stem" repeats the four figures so the question is self-contained.
    const stemGap = 8;
    const stemNodes: SceneNode[] = [];
    entries.forEach((e, i) => {
      const x = i * (CELL + stemGap);
      stemNodes.push(group([1, 0, 0, 1, x, 0], e.scene.nodes));
      stemNodes.push({ kind: "text", at: pt(x + CELL / 2, CELL + 12), value: ids[i], fontSize: 14, style: { fill: "muted", stroke: "none" }, bold: true });
    });
    const stem: Scene = { width: 4 * CELL + 3 * stemGap, height: CELL + 18, nodes: stemNodes, label: `Four labelled figures where ${propertyText}` };

    const solutionTrace: Step[] = [
      { text: `Look for a property shared by most of the figures: ${propertyText}.` },
      { text: `Three of the four match this property; one breaks it.` },
      { text: `Option ${correctOptionId} is the exception because ${oddReason}.` },
    ];

    return {
      generatorId: this.id,
      seed: ctx.seed,
      params: params as unknown as Record<string, unknown>,
      topic: this.topic,
      subtopic: this.subtopic,
      examTags: this.examTags,
      difficulty: this.predictDifficulty(params as unknown as Record<string, unknown>),
      level: mode === "sides" ? "EASY" : "MEDIUM",
      estimatedTimeSec: 30,
      learningObjective: "Identify the figure that does not share the property common to the rest.",
      prompt: "Three of the four figures are alike. Choose the odd one out.",
      stem,
      options,
      correctOptionId,
      solutionTrace,
      explanation: `Here ${propertyText}. Therefore option ${correctOptionId} is the odd one out: ${oddReason}. The other three form a consistent group.`,
      shortcut: mode === "sides"
        ? `Count the sides of each figure — three counts agree and one differs. That different one is the answer.`
        : `Check whether each figure is a rotation or a flip of the same shape; the single flipped one cannot be rotated to match and is the odd one.`,
      alternativeMethod: `Group the figures by the shared feature; the figure that cannot join any group of three is the odd one.`,
      logicSignature: this.diversityConfig?.extractLogicSignature(params as unknown as Record<string, unknown>) ?? "",
      structuralHash: structuralHash({ g: "nv.figural.classification", ...params }),
      a11yDescription: `Odd-one-out puzzle. Four figures are shown; ${propertyText}. Select the figure that does not belong with the others.`,
    };
  },

  predictDifficulty(params: Record<string, unknown>): number {
    const p = params as unknown as ClassParams;
    return p.mode === "sides" ? -0.8 : 0.2;
  },
  diversityConfig: {
    extractLogicSignature: (params: Record<string, unknown>) => {
      const p = params as unknown as { mode: string; commonN?: number };
      return `figural-classification:mode=${p.mode}:commonN=${p.commonN ?? 0}`;
    },
    historySize: 200,
    maxRetries: 10,
    similarityThreshold: 1.0,
  },
};

registerGenerator(figuralClassificationGenerator);
