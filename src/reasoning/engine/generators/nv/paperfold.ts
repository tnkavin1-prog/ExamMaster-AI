// ============================================================================
// nv.paperfold.punch — Paper Folding: punch holes, then unfold.
// ----------------------------------------------------------------------------
// A square sheet is folded once (along the vertical or horizontal centre line).
// 1–2 holes are punched through the folded half. Unfolding reflects each hole
// across the fold line, so the final sheet has the original holes PLUS their
// mirror images. Hole positions are computed exactly by reflection, so the
// answer is provably correct.
// ============================================================================

import { registerGenerator } from "../../registry";
import { structuralHash } from "../../core/canonical";
import { pt, type Point } from "../../core/geometry";
import type { GenContext, Generator, QuestionInstance, Step } from "../../types";
import type { Scene, SceneNode } from "../../scene/types";
import { assembleOptions } from "../util";

const SIZE = 120;
const HOLE_R = 7;
// A 4×4 grid of candidate hole positions (avoids holes on the fold line itself).
const COORDS = [18, 42, 78, 102];

type Axis = "v" | "h"; // vertical fold line (fold left-right) or horizontal

function holeNodes(holes: Point[], color = "hole"): SceneNode[] {
  return holes.map((h) => ({ kind: "circle", c: h, r: HOLE_R, style: { fill: color, stroke: "ink", strokeWidth: 1.5 } }));
}

function paperRect(): SceneNode {
  return { kind: "rect", x: 6, y: 6, w: SIZE - 12, h: SIZE - 12, rx: 4, style: { stroke: "ink", strokeWidth: 2, fill: "paper" } };
}

/** Reflect a point across the fold line through the sheet centre. */
function reflect(p: Point, axis: Axis): Point {
  const c = SIZE / 2;
  return axis === "v" ? pt(2 * c - p.x, p.y) : pt(p.x, 2 * c - p.y);
}

/** Scene of the FOLDED half: shaded folded-away region + fold line + punched holes. */
function foldedScene(holes: Point[], axis: Axis): Scene {
  const c = SIZE / 2;
  const nodes: SceneNode[] = [paperRect()];
  // Shade the half that is folded under (the side the holes are NOT on is the visible folded half).
  // Draw the fold line prominently.
  if (axis === "v") {
    nodes.push({ kind: "line", a: pt(c, 6), b: pt(c, SIZE - 6), style: { stroke: "accent", strokeWidth: 2.5, dashed: true } });
  } else {
    nodes.push({ kind: "line", a: pt(6, c), b: pt(SIZE - 6, c), style: { stroke: "accent", strokeWidth: 2.5, dashed: true } });
  }
  nodes.push(...holeNodes(holes));
  return { width: SIZE, height: SIZE, nodes, label: "Folded paper with punched holes and the fold line" };
}

/** Scene of an unfolded sheet with a given set of holes. */
function unfoldedScene(holes: Point[], label: string): Scene {
  return { width: SIZE, height: SIZE, nodes: [paperRect(), ...holeNodes(holes)], label };
}

function keyOf(holes: Point[]): string {
  return holes
    .map((h) => `${Math.round(h.x)},${Math.round(h.y)}`)
    .sort()
    .join("|");
}

export const paperFoldGenerator: Generator = {
  id: "nv.paperfold.punch",
  topic: "Paper Folding",
  subtopic: "Punch & Unfold",
  examTags: ["SSC CGL", "SSC CHSL", "SSC CPO", "SSC MTS", "RRB NTPC", "RRB Group D", "CPRI"],

  generate(ctx: GenContext): QuestionInstance {
    const { rng } = ctx;
    const axis: Axis = rng.pick(["v", "h"]);
    const c = SIZE / 2;

    // Pick 1–2 holes strictly on ONE side of the fold line (the folded half).
    const onPunchedHalf = (p: Point) => (axis === "v" ? p.x < c : p.y < c);
    const grid: Point[] = [];
    for (const x of COORDS) for (const y of COORDS) if (onPunchedHalf(pt(x, y))) grid.push(pt(x, y));
    const nHoles = rng.int(1, 2);
    const punched = rng.sample(grid, nHoles);

    // Correct unfolded result: punched holes + their reflections.
    const correctHoles = [...punched, ...punched.map((p) => reflect(p, axis))];
    const correctKey = keyOf(correctHoles);

    // Distractors (each a distinct, plausible wrong unfolding).
    const dWrongAxis = [...punched, ...punched.map((p) => reflect(p, axis === "v" ? "h" : "v"))];
    const dNoReflect = [...punched]; // forgot to unfold the other half
    const dExtra = [...correctHoles, reflect(rng.pick(grid), axis)]; // an extra spurious hole

    const candidates: Array<{ holes: Point[]; misconception: string }> = [
      { holes: dWrongAxis, misconception: "Reflected the holes across the wrong fold line" },
      { holes: dNoReflect, misconception: "Forgot that unfolding mirrors the holes onto the other half" },
      { holes: dExtra, misconception: "Added an extra hole that was never punched" },
    ];
    // Keep only distractors whose hole-set differs from the correct answer & each other.
    const seen = new Set<string>([correctKey]);
    const distractors = [];
    for (const cand of candidates) {
      const k = keyOf(cand.holes);
      if (seen.has(k)) continue;
      seen.add(k);
      distractors.push({ scene: unfoldedScene(cand.holes, "An unfolded paper option"), misconception: cand.misconception });
      if (distractors.length === 3) break;
    }
    // Safety net: pad with shifted variants if dedup left us short.
    let pad = 0;
    while (distractors.length < 3) {
      const variant = [...correctHoles.slice(0, Math.max(1, correctHoles.length - 1)), reflect(COORDS_pt(pad), axis)];
      const k = keyOf(variant);
      if (!seen.has(k)) {
        seen.add(k);
        distractors.push({ scene: unfoldedScene(variant, "An unfolded paper option"), misconception: "An incorrect hole pattern" });
      }
      pad++;
      if (pad > 16) break;
    }

    const { options, correctOptionId } = assembleOptions(
      rng,
      { scene: unfoldedScene(correctHoles, "The correctly unfolded paper") },
      distractors,
    );

    const axisWord = axis === "v" ? "left over the vertical centre line" : "up over the horizontal centre line";
    const trace: Step[] = [
      { text: `The paper is folded ${axisWord}, then ${punched.length} hole${punched.length > 1 ? "s are" : " is"} punched through the folded half.` },
      { text: `Unfolding mirrors every punched hole across the fold line onto the other half.` },
      { text: `So the opened sheet shows ${correctHoles.length} holes in a pattern symmetric about the fold.` },
    ];

    const params = { axis, punched: punched.length, holes: correctHoles.length };
    return {
      generatorId: this.id,
      seed: ctx.seed,
      params,
      topic: this.topic,
      subtopic: this.subtopic,
      examTags: this.examTags,
      difficulty: this.predictDifficulty(params),
      level: punched.length === 1 ? "EASY" : "MEDIUM",
      estimatedTimeSec: 35,
      learningObjective: "Predict the hole pattern after unfolding a folded, punched sheet of paper.",
      prompt: "The square paper is folded along the dashed line and the holes shown are punched. How will the paper look when unfolded?",
      stem: foldedScene(punched, axis),
      options,
      correctOptionId,
      solutionTrace: trace,
      explanation: `When you unfold the paper, each punched hole is mirrored across the fold line. Reflecting the ${punched.length} punched hole${punched.length > 1 ? "s" : ""} gives a symmetric pattern of ${correctHoles.length} holes — the correct option. The other options forget the reflection, mirror across the wrong line, or add a stray hole.`,
      shortcut: `Each fold doubles the holes by mirroring them across the fold line. One fold ⇒ holes appear in mirror-image pairs.`,
      alternativeMethod: `Place a mirror along the fold line: the reflection shows exactly where the extra holes land.`,
      logicSignature: this.diversityConfig?.extractLogicSignature(params) ?? "",
      structuralHash: structuralHash({ g: this.id, axis, punched: punched.map((p) => keyOf([p])) }),
      a11yDescription: `Paper-folding puzzle. A square sheet is folded along the ${axis === "v" ? "vertical" : "horizontal"} centre line and ${punched.length} hole${punched.length > 1 ? "s are" : " is"} punched. Choose the unfolded sheet, which has the holes mirrored across the fold into a symmetric pattern.`,
    };
  },

  predictDifficulty(params: Record<string, unknown>): number {
    const p = params as { punched: number };
    return -0.6 + 0.5 * p.punched;
  },
  diversityConfig: {
    extractLogicSignature: (params: Record<string, unknown>) => {
      const p = params as { axis: string; punched: number };
      return `paper-fold:axis=${p.axis}:punched=${p.punched}`;
    },
    historySize: 200,
    maxRetries: 10,
    similarityThreshold: 1.0,
  },
};

// Helper used only by the padding safety net.
function COORDS_pt(i: number): Point {
  const x = COORDS[i % COORDS.length];
  const y = COORDS[Math.floor(i / COORDS.length) % COORDS.length];
  return pt(x, y);
}

registerGenerator(paperFoldGenerator);
