// ============================================================================
// nv.matrix.3x3 — Figure Matrix / Pattern Completion (3×3).
// ----------------------------------------------------------------------------
// A 3×3 grid of an asymmetric glyph motif. Along each row the motif rotates by a
// fixed step per column; each row's starting orientation is offset by a fixed
// amount. The bottom-right cell is missing ("?"); the solver must apply the rule
// to find its orientation. Distractors are the common errors: wrong rotation
// amount/direction and the mirrored motif. Using an asymmetric glyph guarantees
// every rotation and the mirror are visually distinct (validated + retry safety
// net catches any rare collision).
// ============================================================================

import { registerGenerator } from "../../registry";
import { structuralHash } from "../../core/canonical";
import { mRotate, pt, type Mat, type Point } from "../../core/geometry";
import { renderSvg } from "../../scene/svg";
import { glyph, group, Transforms } from "../../scene/build";
import { assembleOptions } from "../util";
import type { GenContext, Generator, Option, QuestionInstance, Step } from "../../types";
import type { Scene, SceneNode } from "../../scene/types";

const MOTIFS = "FRPLGJ".split(""); // asymmetric under rotation AND reflection
const CELL = 64;
const GAP = 8;
const MARGIN = 12;
const GRID = 3 * CELL + 2 * GAP + 2 * MARGIN; // 228
const CELL_C = pt(CELL / 2, CELL / 2);
const MOTIF_SIZE = 40;

function cellOrigin(r: number, c: number) {
  return pt(MARGIN + c * (CELL + GAP), MARGIN + r * (CELL + GAP));
}

/** A motif glyph rotated by `deg` about the cell centre, optionally mirrored. */
function motifNode(letter: string, deg: number, mirror: boolean): SceneNode {
  const g = glyph(letter, CELL_C, MOTIF_SIZE, { fill: "ink", stroke: "none" });
  const inner = group(deg === 0 ? undefined : mRotate(deg, CELL_C), [g]);
  if (!mirror) return inner;
  return group(Transforms.mirrorX(CELL_C.x), [inner]);
}

/** Build a single option scene (one cell) showing the motif at an orientation. */
function optionScene(letter: string, deg: number, mirror: boolean, label: string): Scene {
  return {
    width: CELL,
    height: CELL,
    label,
    nodes: [
      { kind: "rect", x: 1, y: 1, w: CELL - 2, h: CELL - 2, rx: 6, style: { stroke: "muted", strokeWidth: 1.5, fill: "none" } },
      motifNode(letter, ((deg % 360) + 360) % 360, mirror),
    ],
  };
}

export const matrix3x3Generator: Generator = {
  id: "nv.matrix.3x3",
  topic: "Figure Matrix",
  subtopic: "3×3 Rotation Matrix",
  examTags: ["SSC CGL", "SSC CHSL", "SSC CPO", "RRB NTPC", "RRB JE", "CPRI"],

  generate(ctx: GenContext): QuestionInstance {
    const { rng } = ctx;
    const letter = rng.pick(MOTIFS);
    const step = rng.pick([90, 90, 45]); // rotation per column (90 common, 45 harder)
    const dir = rng.sign(); // clockwise / counter-clockwise
    const rowOffset = rng.pick([0, 90, 45, 180]); // each row shifted

    // orientation(r,c) = rowOffset*r + dir*step*c
    const angle = (r: number, c: number) => rowOffset * r + dir * step * c;
    const answerAngle = angle(2, 2);

    // Build the 3×3 stem grid (cell [2][2] is the missing "?").
    const nodes: SceneNode[] = [];
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        const o = cellOrigin(r, c);
        nodes.push({ kind: "rect", x: o.x, y: o.y, w: CELL, h: CELL, rx: 6, style: { stroke: "muted", strokeWidth: 1.5, fill: "none" } });
        if (r === 2 && c === 2) {
          nodes.push({ kind: "text", at: pt(o.x + CELL / 2, o.y + CELL / 2), value: "?", fontSize: 36, style: { fill: "accent", stroke: "none" }, bold: true });
        } else {
          // Place the cell-local motif into the grid with a translate.
          nodes.push(group(translateMat(o.x, o.y), [motifNode(letter, norm(angle(r, c)), false)]));
        }
      }
    }
    const stem: Scene = { width: GRID, height: GRID, nodes, label: `A 3 by 3 grid of the letter ${letter} at rotating orientations with the bottom-right cell missing` };

    // Options: correct + 3 traps.
    const correct = optionScene(letter, answerAngle, false, `${letter} rotated ${norm(answerAngle)}°`);
    const traps = [
      { scene: optionScene(letter, answerAngle + step * dir, false, "over-rotated"), misconception: `Continued the rotation one step too far` },
      { scene: optionScene(letter, answerAngle - step * dir, false, "under-rotated"), misconception: `Stopped the rotation one step short` },
      { scene: optionScene(letter, answerAngle, true, "mirrored"), misconception: `Reflected the motif instead of only rotating it` },
    ];

    const labeled = rng.shuffle([
      { kind: "correct" as const, scene: correct, misconception: undefined },
      ...traps.map((t) => ({ kind: "trap" as const, ...t })),
    ]);
    const ids = ["A", "B", "C", "D"];
    const options: Option[] = labeled.map((o, i) => ({ id: ids[i], scene: o.scene, misconception: o.misconception }));
    const correctOptionId = ids[labeled.findIndex((o) => o.kind === "correct")];

    const dirWord = dir === 1 ? "clockwise" : "anticlockwise";
    const solutionTrace: Step[] = [
      { text: `Look along each row: the figure turns ${step}° ${dirWord} as you move from one cell to the next.` },
      { text: `Each new row starts ${rowOffset}° further around than the row above it.` },
      { text: `Applying the rule to the bottom-right cell gives the letter ${letter} rotated to ${norm(answerAngle)}° → option ${correctOptionId}.` },
    ];

    const params = { letter, step, dir, rowOffset, answerAngle: norm(answerAngle) };
    return {
      generatorId: this.id,
      seed: ctx.seed,
      params,
      topic: this.topic,
      subtopic: this.subtopic,
      examTags: this.examTags,
      difficulty: this.predictDifficulty(params),
      level: step === 45 ? "HARD" : rowOffset === 0 ? "EASY" : "MEDIUM",
      estimatedTimeSec: 35,
      learningObjective: "Detect a rotation rule across a figure matrix and complete the missing cell.",
      prompt: "Find the figure that completes the matrix (replaces the ? cell).",
      stem,
      options,
      correctOptionId,
      solutionTrace,
      explanation: `Each step along a row rotates the figure ${step}° ${dirWord}, and each row is offset by ${rowOffset}°. The missing cell is therefore the letter ${letter} at ${norm(answerAngle)}°, which is option ${correctOptionId}. The over-/under-rotated options apply the wrong amount, and the mirrored option reflects instead of rotating.`,
      shortcut: `Track just one feature — the rotation per column — and extend it to the last cell. Ignore options that look flipped: this rule only rotates.`,
      alternativeMethod: `Compare the first two cells of the bottom row to read off the per-step rotation, then apply it once more for the third cell.`,
      logicSignature: this.diversityConfig?.extractLogicSignature(params) ?? "",
      structuralHash: structuralHash({ g: "nv.matrix.3x3", letter, step, dir, rowOffset }),
      a11yDescription: `Figure-matrix puzzle. A 3 by 3 grid shows the letter ${letter} rotating ${step} degrees ${dirWord} across each row, with rows offset by ${rowOffset} degrees. The bottom-right cell is blank; choose the option with the correct orientation.`,
    };
  },

  predictDifficulty(params: Record<string, unknown>): number {
    const p = params as { step: number; rowOffset: number };
    let b = -0.2;
    if (p.step === 45) b += 0.8; // finer angles are harder to read
    if (p.rowOffset !== 0) b += 0.4; // row offset adds a second rule
    return b;
  },
  diversityConfig: {
    extractLogicSignature: (params: Record<string, unknown>) => {
      const p = params as { step: number; dir: number; rowOffset: number };
      return `matrix-3x3:step=${p.step}:dir=${p.dir}:offset=${p.rowOffset}`;
    },
    historySize: 200,
    maxRetries: 10,
    similarityThreshold: 1.0,
  },
};

function norm(deg: number): number {
  return ((deg % 360) + 360) % 360;
}

function translateMat(tx: number, ty: number): Mat {
  return [1, 0, 0, 1, tx, ty];
}

// ============================================================================
// nv.matrix.2x2 — Figure Matrix / Pattern Completion (2×2).
// ----------------------------------------------------------------------------
// A 2×2 grid: the top row shows figure A → figure B (under transform T), and
// the bottom row shows figure C → ? (the same transform T applied to C). The
// solver must identify the correct transform T from the top pair and apply it
// to C. Using an asymmetric glyph makes every rotation/mirror visually distinct.
// ============================================================================

const CELL2 = 72;
const GAP2 = 12;
const MARGIN2 = 14;
const GRID2 = 2 * CELL2 + GAP2 + 2 * MARGIN2;
const CELL2_C = pt(CELL2 / 2, CELL2 / 2);
const MOTIF2_SIZE = 40;

type Transform2 = "rot0" | "rot90" | "rot180" | "rot270" | "mirrorX" | "mirrorY";

function applyTransform2(letter: string, t: Transform2): SceneNode {
  const g = glyph(letter, CELL2_C, MOTIF2_SIZE, { fill: "ink", stroke: "none" });
  switch (t) {
    case "rot0": return g;
    case "rot90": return group(mRotate(90, CELL2_C), [g]);
    case "rot180": return group(mRotate(180, CELL2_C), [g]);
    case "rot270": return group(mRotate(270, CELL2_C), [g]);
    case "mirrorX": return group(Transforms.mirrorX(CELL2_C.x), [g]);
    case "mirrorY": return group(Transforms.mirrorY(CELL2_C.y), [g]);
  }
}

function cellOrigin2(r: number, c: number): Point {
  return pt(MARGIN2 + c * (CELL2 + GAP2), MARGIN2 + r * (CELL2 + GAP2));
}

function optionScene2(letter: string, t: Transform2, label: string): Scene {
  return {
    width: CELL2, height: CELL2, label,
    nodes: [
      { kind: "rect", x: 1, y: 1, w: CELL2 - 2, h: CELL2 - 2, rx: 6, style: { stroke: "muted", strokeWidth: 1.5, fill: "none" } },
      applyTransform2(letter, t),
    ],
  };
}

export const matrix2x2Generator: Generator = {
  id: "nv.matrix.2x2",
  topic: "Figure Matrix",
  subtopic: "2×2 Pattern Matrix",
  examTags: ["SSC CGL", "SSC CHSL", "SSC CPO", "RRB NTPC", "RRB JE", "CPRI"],

  generate(ctx: GenContext): QuestionInstance {
    const { rng } = ctx;
    const letterA = rng.pick(MOTIFS);
    const letterC = rng.pick(MOTIFS.filter((l) => l !== letterA));
    const t = rng.pick<Transform2>(["rot90", "rot180", "rot270", "mirrorX", "mirrorY"]);
    const missing = rng.int(0, 3); // which cell is "?" (0=TL,1=TR,2=BL,3=BR)

    const tLabel: Record<string, string> = {
      rot0: "unchanged",
      rot90: "rotated 90° clockwise",
      rot180: "rotated 180°",
      rot270: "rotated 270° clockwise",
      mirrorX: "mirrored left-right",
      mirrorY: "mirrored top-bottom",
    };

    const cells: Array<{ letter: string; t: Transform2 } | null> = [null, null, null, null];
    cells[0] = { letter: letterA, t: "rot0" };
    cells[1] = { letter: letterA, t };
    cells[2] = { letter: letterC, t: "rot0" };
    cells[3] = { letter: letterC, t };

    const stemNodes: SceneNode[] = [
      { kind: "rect", x: MARGIN2 - 4, y: MARGIN2 - 4, w: 2 * CELL2 + GAP2 + 8, h: 2 * CELL2 + GAP2 + 8, style: { stroke: "ink", strokeWidth: 2.5, fill: "none" } },
    ];
    for (let i = 0; i < 4; i++) {
      const r = Math.floor(i / 2);
      const c = i % 2;
      const o = cellOrigin2(r, c);
      stemNodes.push({ kind: "rect", x: o.x, y: o.y, w: CELL2, h: CELL2, rx: 6, style: { stroke: "muted", strokeWidth: 1.5, fill: "none" } });
      if (i === missing) {
        stemNodes.push({ kind: "text", at: pt(o.x + CELL2 / 2, o.y + CELL2 / 2), value: "?", fontSize: 40, style: { fill: "accent", stroke: "none" }, bold: true });
      } else {
        stemNodes.push(group(translateMat(o.x, o.y), [applyTransform2(cells[i]!.letter, cells[i]!.t)]));
      }
    }
    const stem: Scene = { width: GRID2, height: GRID2, nodes: stemNodes, label: "A 2 by 2 grid with a pattern relationship and one cell missing" };

    const correct = optionScene2(letterC, t, `${letterC} under same transform`);
    const wrongCandidates: Array<{ t: Transform2; misconception: string }> = [
      { t: "rot90", misconception: "Applied a 90° rotation instead of the correct transform" },
      { t: "rot180", misconception: "Applied a 180° rotation instead of the correct transform" },
      { t: "rot270", misconception: "Applied a 270° rotation instead of the correct transform" },
      { t: "mirrorX", misconception: "Mirrored left-right instead of the correct transform" },
      { t: "mirrorY", misconception: "Mirrored top-bottom instead of the correct transform" },
    ];
    const seenSig = new Set<string>();
    const correctSig = renderSvg(correct, { palette: "light", decimals: 3 });
    seenSig.add(correctSig);

    const distractors: Array<{ scene: Scene; misconception: string }> = [];
    for (const cand of rng.shuffle(wrongCandidates)) {
      if (distractors.length === 3) break;
      const sc = optionScene2(letterC, cand.t, `${letterC} under wrong transform`);
      const sig = renderSvg(sc, { palette: "light", decimals: 3 });
      if (seenSig.has(sig)) continue;
      seenSig.add(sig);
      distractors.push({ scene: sc, misconception: cand.misconception });
    }

    const { options, correctOptionId } = assembleOptions(
      rng,
      { scene: correct },
      distractors.map((d) => ({ scene: d.scene, misconception: d.misconception })),
    );

    const solutionTrace: Step[] = [
      { text: `Look at the top row: the figure transforms by ${tLabel[t]}.` },
      { text: `The same transformation must apply to the bottom row.` },
      { text: `Applying ${tLabel[t]} to the bottom-left figure gives option ${correctOptionId}.` },
    ];

    const params = { letterA, letterC, transform: t, missing };
    return {
      generatorId: this.id,
      seed: ctx.seed,
      params,
      topic: this.topic,
      subtopic: this.subtopic,
      examTags: this.examTags,
      difficulty: this.predictDifficulty(params),
      level: t === "rot180" ? "EASY" : t === "rot90" || t === "rot270" ? "MEDIUM" : "HARD",
      estimatedTimeSec: 30,
      learningObjective: "Identify the transformation rule in a 2×2 figure matrix and apply it to find the missing figure.",
      prompt: "Which figure completes the matrix (replaces the ?)?",
      stem,
      options,
      correctOptionId,
      solutionTrace,
      explanation: `The top row shows the figure ${letterA} transformed by ${tLabel[t]}. Applying the same transformation to the bottom-left figure (${letterC}) gives the correct answer — option ${correctOptionId}. The distractors apply a different transform (wrong rotation or mirror), which breaks the pattern.`,
      shortcut: `Find what changed between the first two cells (the rule), then apply that same change to the third cell.`,
      alternativeMethod: `Think of the matrix as A:T(A) :: C:? — the relationship between the top two cells is the same as between the bottom two cells.`,
      logicSignature: this.diversityConfig?.extractLogicSignature(params) ?? "",
      structuralHash: structuralHash({ g: this.id, letterA, letterC, transform: t }),
      a11yDescription: `Figure-matrix puzzle. A 2 by 2 grid. The top row shows ${letterA} and ${letterA} ${tLabel[t]}. The bottom row shows ${letterC} and a blank. Choose the option that shows ${letterC} ${tLabel[t]}.`,
    };
  },

  predictDifficulty(params: Record<string, unknown>): number {
    const p = params as { transform: Transform2 };
    if (p.transform === "rot180") return -0.4;
    if (p.transform === "mirrorX" || p.transform === "mirrorY") return 0.3;
    return 0.0;
  },
  diversityConfig: {
    extractLogicSignature: (params: Record<string, unknown>) => {
      const p = params as { transform: string; missing: number };
      return `matrix-2x2:transform=${p.transform}:missing=${p.missing}`;
    },
    historySize: 200,
    maxRetries: 10,
    similarityThreshold: 1.0,
  },
};

registerGenerator(matrix3x3Generator);
registerGenerator(matrix2x2Generator);
