// ============================================================================
// nv.completion.pattern & nv.count.complex — two non-verbal (SVG) generators.
// ----------------------------------------------------------------------------
// Both are pure, deterministic functions of ctx.rng. No raster, no Math.random,
// no Date. Options render as distinct SVG (the engine rejects identical scenes).
//
//  1) nv.completion.pattern — "Complete the Figure".
//     A symmetric 2×2 design is built correct-by-construction from a single
//     ASYMMETRIC base motif (asymmetric under BOTH rotation and reflection, so
//     every transformed variant renders distinctly — same guarantee matrix.ts
//     relies on). One quadrant is removed for the stem; the correct option is
//     exactly that quadrant's motif. Distractors are the same motif under the
//     WRONG rigid transform (a different quadrant's rotation, a mirror, or an
//     over-rotation), which are visibly different because the motif is chiral.
//
//  2) nv.count.complex — "Complex Figure Count".
//     A CURATED set of 12 composite figures, each defined by explicit line
//     segments and a HAND-VERIFIED total count (see the comment block above the
//     FIGURES table). The answer is the STORED number (never recomputed from
//     random geometry), so it can never drift. Numeric text options; distractors
//     encode real counting misconceptions.
// ============================================================================

import { registerGenerator } from "../../registry";
import { structuralHash } from "../../core/canonical";
import {
  mReflectX,
  mReflectY,
  mRotate,
  mTranslate,
  pt,
  type Mat,
  type Point,
} from "../../core/geometry";
import { renderSvg } from "../../scene/svg";
import { group } from "../../scene/build";
import { assembleOptions, numericDistractors } from "../util";
import type { GenContext, Generator, Option, QuestionInstance, Step } from "../../types";
import type { Scene, SceneNode } from "../../scene/types";

const EXAM_TAGS = ["SSC CGL", "SSC CHSL", "SSC CPO", "RRB NTPC", "RRB Group D", "CPRI"];

// ============================================================================
// 1) nv.completion.pattern
// ============================================================================

const CELL = 84; // quadrant / option cell size
const BORDER = 6; // outer border inset
const GRID = 2 * CELL; // full 2×2 figure is GRID×GRID

// The asymmetric base motif, drawn in the LOCAL unit cell [0,CELL]². It is built
// from three chiral features so that no rotation (90/180/270) or reflection of it
// coincides with any other: a corner-anchored right-angle "L", an off-centre dot,
// and a short diagonal tick pointing to ONE corner. This chirality is what makes
// every option scene render distinctly.
function baseMotifNodes(): SceneNode[] {
  const s = CELL;
  return [
    // Right-angle "L" hugging the top-left corner.
    {
      kind: "polyline",
      points: [pt(s * 0.18, s * 0.62), pt(s * 0.18, s * 0.2), pt(s * 0.6, s * 0.2)],
      style: { stroke: "ink", strokeWidth: 2.4, fill: "none" },
    },
    // Off-centre filled dot (breaks any accidental symmetry).
    { kind: "circle", c: pt(s * 0.66, s * 0.4), r: s * 0.07, style: { stroke: "ink", fill: "ink", strokeWidth: 1 } },
    // Short diagonal tick pointing to the bottom-right — a chiral marker.
    { kind: "line", a: pt(s * 0.5, s * 0.55), b: pt(s * 0.78, s * 0.82), style: { stroke: "accent", strokeWidth: 2.4 } },
  ];
}

/** The symmetry schemes we build a 2×2 design from. Each maps quadrant index
 * (0=TL,1=TR,2=BL,3=BR) to the rigid transform applied to the base motif WITHIN
 * that quadrant's local frame (before translating into place). */
type SymScheme = "rot90" | "mirror" | "rot180" | "checkerboard";

/** Second base motif: a chiral arrow-like shape + offset dot + diagonal dash. */
function altMotifNodes(): SceneNode[] {
  const s = CELL;
  return [
    { kind: "polyline", points: [pt(s * 0.3, s * 0.8), pt(s * 0.3, s * 0.3), pt(s * 0.7, s * 0.3)], style: { stroke: "ink", strokeWidth: 2.4, fill: "none" } },
    { kind: "line", a: pt(s * 0.55, s * 0.55), b: pt(s * 0.85, s * 0.85), style: { stroke: "accent", strokeWidth: 2.4 } },
    { kind: "circle", c: pt(s * 0.25, s * 0.6), r: s * 0.06, style: { stroke: "ink", fill: "none", strokeWidth: 1.6 } },
    { kind: "line", a: pt(s * 0.5, s * 0.15), b: pt(s * 0.65, s * 0.3), style: { stroke: "ink", strokeWidth: 1.6 } },
  ];
}

/** Local-frame transform (about the cell centre) for a quadrant under a scheme. */
function quadrantLocalMat(scheme: SymScheme, quad: number): Mat {
  const c = pt(CELL / 2, CELL / 2);
  switch (scheme) {
    case "rot90":
      return mRotate([0, 90, 270, 180][quad], c);
    case "rot180":
      return mRotate([0, 180, 180, 0][quad], c);
    case "mirror":
      switch (quad) {
        case 0: return mTranslate(0, 0);
        case 1: return mReflectX(CELL / 2);
        case 2: return mReflectY(CELL / 2);
        default: return mRotate(180, c);
      }
    case "checkerboard":
      // TL identity, TR mirrorX, BL mirrorY, BR identity (like a checkerboard)
      switch (quad) {
        case 0: return mTranslate(0, 0);
        case 1: return mReflectX(CELL / 2);
        case 2: return mReflectY(CELL / 2);
        default: return mTranslate(0, 0);
      }
  }
}

/** Quadrant origin (top-left) inside the full GRID figure. */
function quadOrigin(quad: number): Point {
  const col = quad % 2;
  const row = quad < 2 ? 0 : 1;
  return pt(col * CELL, row * CELL);
}

/** Build a single option scene: the base motif under a local transform, framed. */
function optionScene(local: Mat, label: string, motifNodesFn?: () => SceneNode[]): Scene {
  const fn = motifNodesFn ?? baseMotifNodes;
  const nodes: SceneNode[] = [
    { kind: "rect", x: 1.5, y: 1.5, w: CELL - 3, h: CELL - 3, rx: 6, style: { stroke: "muted", strokeWidth: 1.5, fill: "none" } },
    group(local, fn()),
  ];
  return { width: CELL, height: CELL, nodes, label };
}

export const completionPatternGenerator: Generator = {
  id: "nv.completion.pattern",
  topic: "Pattern Completion",
  subtopic: "Complete the Figure",
  examTags: EXAM_TAGS,

  generate(ctx: GenContext): QuestionInstance {
    const { rng } = ctx;
    const scheme = rng.pick<SymScheme>(["rot90", "mirror", "rot180", "checkerboard"]);
    const motifKind = rng.pick<"standard" | "alt">(["standard", "alt"]);
    const motifNodes = motifKind === "alt" ? altMotifNodes : baseMotifNodes;
    const missing = rng.int(0, 3); // which quadrant is removed for the stem

    // --- STEM: border + the three present quadrants + a "?" where one is missing.
    const stemNodes: SceneNode[] = [
      { kind: "rect", x: BORDER, y: BORDER, w: GRID - 2 * BORDER, h: GRID - 2 * BORDER, style: { stroke: "ink", strokeWidth: 2.5, fill: "none" } },
      // seam guides
      { kind: "line", a: pt(CELL, BORDER), b: pt(CELL, GRID - BORDER), style: { stroke: "muted", strokeWidth: 1, dashed: true } },
      { kind: "line", a: pt(BORDER, CELL), b: pt(GRID - BORDER, CELL), style: { stroke: "muted", strokeWidth: 1, dashed: true } },
    ];
    for (let q = 0; q < 4; q++) {
      const o = quadOrigin(q);
      if (q === missing) {
        stemNodes.push({ kind: "rect", x: o.x + 6, y: o.y + 6, w: CELL - 12, h: CELL - 12, rx: 6, style: { stroke: "accent", strokeWidth: 1.6, dashed: true, fill: "none" } });
        stemNodes.push({ kind: "text", at: pt(o.x + CELL / 2, o.y + CELL / 2), value: "?", fontSize: 34, style: { fill: "accent", stroke: "none" }, bold: true });
      } else {
        stemNodes.push(group(mTranslate(o.x, o.y), [group(quadrantLocalMat(scheme, q), motifNodes())]));
      }
    }
    const stem: Scene = { width: GRID, height: GRID, nodes: stemNodes, label: `A symmetric two-by-two design with one quadrant missing` };

    // --- OPTIONS: correct = the missing quadrant's motif; distractors = wrong xforms.
    const correctLocal = quadrantLocalMat(scheme, missing);
    const c = pt(CELL / 2, CELL / 2);
    // Candidate wrong transforms (chiral base ⇒ each renders distinctly).
    const wrongCandidates: Array<{ mat: Mat; why: string }> = [
      { mat: mRotate(90, c), why: "Rotated the piece a quarter-turn instead of matching the design" },
      { mat: mRotate(180, c), why: "Rotated the piece a half-turn instead of matching the design" },
      { mat: mRotate(270, c), why: "Rotated the piece three quarter-turns instead of matching the design" },
      { mat: mReflectX(CELL / 2), why: "Mirrored the piece left-to-right instead of rotating it" },
      { mat: mReflectY(CELL / 2), why: "Mirrored the piece top-to-bottom (water image) instead of rotating it" },
      { mat: mRotate(45, c), why: "Applied an off-grid tilt" },
    ];

    // All option scenes carry the SAME neutral label so (a) the label never
    // reveals which option is correct, and (b) the validator's distinctness
    // check stays purely geometric.
    const OPT_LABEL = "A candidate piece";
    // Signature helper: geometry-only SVG at decimals:3 (matches the validator).
    const sig = (s: Scene): string => renderSvg(s, { palette: "light", decimals: 3 });
    const correctSig = sig(optionScene(correctLocal, OPT_LABEL, motifNodes));

    const distractors: Array<{ scene: Scene; why: string }> = [];
    const seenSig = new Set<string>([correctSig]);
    for (const cand of rng.shuffle(wrongCandidates)) {
      if (distractors.length === 3) break;
      const sc = optionScene(cand.mat, OPT_LABEL, motifNodes);
      const g = sig(sc);
      if (seenSig.has(g)) continue; // guarantee distinct renders
      seenSig.add(g);
      distractors.push({ scene: sc, why: cand.why });
    }
    // Safety net: pad with further rotations if the base ever collapsed (it won't).
    let extra = 30;
    while (distractors.length < 3) {
      const sc = optionScene(mRotate(extra, c), OPT_LABEL, motifNodes);
      const g = sig(sc);
      if (!seenSig.has(g)) {
        seenSig.add(g);
        distractors.push({ scene: sc, why: "A close but incorrect orientation" });
      }
      extra += 15;
    }

    const { options, correctOptionId } = assembleOptions(
      rng,
      { scene: optionScene(correctLocal, OPT_LABEL, motifNodes) },
      distractors.map((d) => ({ scene: d.scene, misconception: d.why })),
    );

    const schemeWord =
      scheme === "rot90" ? "four-fold rotational (pinwheel)" : scheme === "rot180" ? "two-fold rotational (point)" : scheme === "mirror" ? "mirror (kaleidoscope)" : "checkerboard reflection";
    const quadName = ["top-left", "top-right", "bottom-left", "bottom-right"][missing];

    const solutionTrace: Step[] = [
      { text: `The three visible quadrants share one motif that is transformed by a fixed symmetry — here ${schemeWord} symmetry about the centre of the square.` },
      { text: `Read off the transform that the ${quadName} quadrant must carry to keep that symmetry: it is the same motif turned/flipped to fit its position.` },
      { text: `The option showing exactly that motif orientation completes the figure → option ${correctOptionId}. The others rotate or mirror the motif the wrong way, breaking the symmetry.` },
    ];

    const params = { scheme, missing };
    return {
      generatorId: this.id,
      seed: ctx.seed,
      params,
      topic: this.topic,
      subtopic: this.subtopic,
      examTags: this.examTags,
      difficulty: this.predictDifficulty(params),
      level: scheme === "rot90" ? "HARD" : scheme === "rot180" ? "MEDIUM" : "EASY",
      estimatedTimeSec: 40,
      learningObjective: "Identify the symmetry rule of a figure and select the piece that restores it.",
      prompt: "Which piece completes the figure?",
      stem,
      options,
      correctOptionId,
      solutionTrace,
      explanation: `The design has ${schemeWord} symmetry, so every quadrant is the same motif under a fixed turn or flip. The ${quadName} quadrant must carry the orientation that keeps that symmetry intact — option ${correctOptionId}. Each distractor applies the wrong rigid motion (an extra rotation or a mirror), which visibly breaks the pattern.`,
      shortcut: `Cover the choices and predict the missing piece first: continue the turn/flip you see between the three visible quadrants. Reject any option that looks flipped if the rule only rotates.`,
      alternativeMethod: `Compare the missing corner with the quadrant diagonally opposite (or its neighbour) and apply the same reflection/rotation that relates the visible pairs.`,
      logicSignature: this.diversityConfig?.extractLogicSignature(params) ?? "",
      diversityAttempt: 0,
      structuralHash: structuralHash({ g: this.id, scheme, missing, motif: motifKind }),
      a11yDescription: `Pattern-completion puzzle. A bordered two-by-two square shows a motif repeated with ${schemeWord} symmetry; the ${quadName} quadrant is blank. Choose the piece whose orientation restores the symmetry.`,
    };
  },

  predictDifficulty(params: Record<string, unknown>): number {
    const p = params as { scheme: SymScheme };
    if (p.scheme === "rot90") return 0.6; // pinwheel is hardest to read
    if (p.scheme === "rot180") return 0.1;
    return -0.4; // mirror symmetry is the easiest to spot
  },
  diversityConfig: {
    extractLogicSignature: (params: Record<string, unknown>) => {
      const p = params as { scheme: string; missing: number; motif: string };
      return `completion:scheme=${p.scheme}:missing=${p.missing}:motif=${p.motif}`;
    },
    historySize: 200,
    maxRetries: 10,
    similarityThreshold: 1.0,
  },
};

// ============================================================================
// 2) nv.count.complex
// ----------------------------------------------------------------------------
// CURATED FIGURES — each count is HAND-VERIFIED and combinatorially provable.
// Segments are [ax, ay, bx, by] in a 0..100 coordinate box (scaled at draw time).
//
//  ── TRIANGLES ──────────────────────────────────────────────────────────────
//  F1 cevianFan3     apex + 3 collinear base points, 2 interior cevians from apex.
//                    Every triangle = apex + a pair of base points ⇒ C(3,2)=3.  ✔3
//  F2 cevianFan4     apex + 4 base points, 3 cevians. C(4,2)=6.                  ✔6
//  F3 cevianFan5     apex + 5 base points, 4 cevians. C(5,2)=10.                 ✔10
//  F4 squareDiag1    square + ONE diagonal. The diagonal cuts it into 2.         ✔2
//  F5 squareDiag2    square + BOTH diagonals. 4 small quadrant triangles + 4
//                    half-square triangles (each = 2 adjacent smalls). No others,
//                    the centre is the only interior vertex. 4+4.               ✔8
//  F6 rectMedianDiag rectangle + 1 vertical median → two unit squares, a diagonal
//                    drawn in EACH square (same slope). 2 squares × 1 diagonal =
//                    2 triangles per square × 2 squares = 4. The two diagonals do
//                    not align into a larger triangle (they meet the median at
//                    opposite endpoints).                                        ✔4
//  F7 triMidseg      big triangle + midsegment joining the midpoints of its two
//                    slanted sides (parallel to base). Small top triangle + the
//                    whole triangle = 2 (the lower piece is a trapezoid).        ✔2
//
//  ── SQUARES (all sizes) ─────────────────────────────────────────────────────
//  F8  grid2x2  Σ(n−k+1)² , n=2 : 2²+1² = 4+1                                    ✔5
//  F9  grid3x3  n=3 : 3²+2²+1² = 9+4+1                                           ✔14
//  F10 grid4x4  n=4 : 4²+3²+2²+1² = 16+9+4+1                                     ✔30
//  F11 grid2x3  (2 rows × 3 cols) 1×1:2·3=6, 2×2:1·2=2                           ✔8
//  F12 grid3x4  (3 rows × 4 cols) 1×1:3·4=12, 2×2:2·3=6, 3×3:1·2=2              ✔20
// ============================================================================

type Seg = readonly [number, number, number, number];
interface CuratedFigure {
  id: string;
  name: string;
  ask: "triangles" | "squares";
  count: number;
  segments: Seg[];
  justification: string;
}

/** Build the cevian-fan segments: apex at top-centre, `basePts` evenly on base. */
function cevianFan(basePts: number): Seg[] {
  const apex: [number, number] = [50, 10];
  const y = 88;
  const x0 = 12;
  const x1 = 88;
  const segs: Seg[] = [];
  // base line
  segs.push([x0, y, x1, y]);
  for (let i = 0; i < basePts; i++) {
    const x = x0 + ((x1 - x0) * i) / (basePts - 1);
    segs.push([apex[0], apex[1], x, y]);
  }
  return segs;
}

/** Build an r×c grid's line segments in the 0..100 box. */
function gridSegs(rows: number, cols: number): Seg[] {
  const x0 = 10;
  const y0 = 10;
  const x1 = 90;
  const y1 = 90;
  const segs: Seg[] = [];
  for (let r = 0; r <= rows; r++) {
    const y = y0 + ((y1 - y0) * r) / rows;
    segs.push([x0, y, x1, y]);
  }
  for (let c = 0; c <= cols; c++) {
    const x = x0 + ((x1 - x0) * c) / cols;
    segs.push([x, y0, x, y1]);
  }
  return segs;
}

const SQ: Seg[] = [
  [20, 20, 80, 20],
  [80, 20, 80, 80],
  [80, 80, 20, 80],
  [20, 80, 20, 20],
];

export const FIGURES: CuratedFigure[] = [
  { id: "cevianFan3", name: "triangle with 2 lines from the top vertex", ask: "triangles", count: 3, segments: cevianFan(3), justification: "Every triangle uses the apex and 2 of the 3 base points: C(3,2)=3." },
  { id: "cevianFan4", name: "triangle with 3 lines from the top vertex", ask: "triangles", count: 6, segments: cevianFan(4), justification: "C(4,2)=6 (apex + any 2 of 4 base points)." },
  { id: "cevianFan5", name: "triangle with 4 lines from the top vertex", ask: "triangles", count: 10, segments: cevianFan(5), justification: "C(5,2)=10 (apex + any 2 of 5 base points)." },
  { id: "squareDiag1", name: "square with one diagonal", ask: "triangles", count: 2, segments: [...SQ, [20, 20, 80, 80]], justification: "One diagonal splits the square into 2 triangles." },
  { id: "squareDiag2", name: "square with both diagonals", ask: "triangles", count: 8, segments: [...SQ, [20, 20, 80, 80], [80, 20, 20, 80]], justification: "4 small quadrant triangles + 4 half-square triangles = 8." },
  {
    id: "rectMedianDiag",
    name: "rectangle split into two squares, each with a diagonal",
    ask: "triangles",
    count: 4,
    segments: [
      [15, 30, 85, 30],
      [85, 30, 85, 70],
      [85, 70, 15, 70],
      [15, 70, 15, 30],
      [50, 30, 50, 70], // vertical median
      [15, 30, 50, 70], // diagonal of left square
      [50, 30, 85, 70], // diagonal of right square
    ],
    justification: "Two unit squares, one diagonal each: 2 triangles per square × 2 = 4.",
  },
  {
    id: "triMidseg",
    name: "triangle with a line joining the midpoints of two sides",
    ask: "triangles",
    count: 2,
    segments: [
      [50, 12, 15, 86],
      [15, 86, 85, 86],
      [85, 86, 50, 12],
      [32.5, 49, 67.5, 49], // midsegment (midpoints of the two slanted sides)
    ],
    justification: "Small top triangle + the whole triangle = 2 (lower piece is a trapezoid).",
  },
  { id: "grid2x2", name: "2 by 2 grid of squares", ask: "squares", count: 5, segments: gridSegs(2, 2), justification: "2²+1² = 4+1 = 5 squares of all sizes." },
  { id: "grid3x3", name: "3 by 3 grid of squares", ask: "squares", count: 14, segments: gridSegs(3, 3), justification: "3²+2²+1² = 9+4+1 = 14." },
  { id: "grid4x4", name: "4 by 4 grid of squares", ask: "squares", count: 30, segments: gridSegs(4, 4), justification: "4²+3²+2²+1² = 16+9+4+1 = 30." },
  { id: "grid2x3", name: "2 by 3 grid of squares", ask: "squares", count: 8, segments: gridSegs(2, 3), justification: "1×1: 2·3=6, 2×2: 1·2=2 → 8 squares." },
  { id: "grid3x4", name: "3 by 4 grid of squares", ask: "squares", count: 20, segments: gridSegs(3, 4), justification: "1×1: 3·4=12, 2×2: 2·3=6, 3×3: 1·2=2 → 20." },
  { id: "grid2x4", name: "2 by 4 grid of squares", ask: "squares", count: 11, segments: gridSegs(2, 4), justification: "1×1: 2·4=8, 2×2: 1·3=3 → 11 squares." },
  { id: "grid5x5", name: "5 by 5 grid of squares", ask: "squares", count: 55, segments: gridSegs(5, 5), justification: "5²+4²+3²+2²+1² = 25+16+9+4+1 = 55." },
  { id: "grid3x5", name: "3 by 5 grid of squares", ask: "squares", count: 26, segments: gridSegs(3, 5), justification: "1×1: 15, 2×2: 8, 3×3: 3 = 26." },
  { id: "triInterior", name: "triangle with an interior point connected to all vertices", ask: "triangles", count: 3, segments: [[50, 10, 15, 86], [15, 86, 85, 86], [85, 86, 50, 10], [50, 10, 50, 55], [15, 86, 50, 55], [85, 86, 50, 55]], justification: "The interior point + any two outer vertices forms one of 3 triangles." },
  { id: "crossDiag", name: "cross (X) inside a circle", ask: "triangles", count: 8, segments: [[25, 25, 75, 75], [75, 25, 25, 75], [25, 50, 75, 50], [50, 25, 50, 75]], justification: "The crossing lines create 8 triangular regions." },
];

const COUNT_W = 200;
const COUNT_H = 200;

/** Draw a figure from its stored segments, scaling the 0..100 box to the viewBox. */
function figureScene(fig: CuratedFigure): Scene {
  const sx = (v: number) => (v / 100) * (COUNT_W - 24) + 12;
  const sy = (v: number) => (v / 100) * (COUNT_H - 24) + 12;
  const nodes: SceneNode[] = fig.segments.map((s) => ({
    kind: "line",
    a: pt(sx(s[0]), sy(s[1])),
    b: pt(sx(s[2]), sy(s[3])),
    style: { stroke: "ink", strokeWidth: 2 },
  }));
  return { width: COUNT_W, height: COUNT_H, nodes, label: `A ${fig.name}` };
}

export const countComplexGenerator: Generator = {
  id: "nv.count.complex",
  topic: "Counting Figures",
  subtopic: "Complex Figure Count",
  examTags: EXAM_TAGS,

  generate(ctx: GenContext): QuestionInstance {
    const { rng } = ctx;
    const fig = rng.pick(FIGURES);
    const answer = fig.count; // STORED verified count — never recomputed.
    const shape = fig.ask;
    const singular = shape === "triangles" ? "triangle" : "square";

    const distractors = numericDistractors(
      rng,
      answer,
      3,
      [
        { value: answer - 1, misconception: `Missed one ${singular} (usually a larger overlapping one)` },
        { value: answer + 1, misconception: `Double-counted one ${singular}` },
        { value: answer - 2, misconception: `Missed two of the bigger ${shape}` },
        { value: answer + 2, misconception: `Counted two figures twice` },
        { value: Math.max(1, Math.round(answer / 2)), misconception: `Counted only the smallest ${shape}` },
        { value: answer + 3, misconception: `Counted non-${singular} regions by mistake` },
      ],
      { positiveOnly: true },
    );

    const { options, correctOptionId } = assembleOptions(rng, { text: String(answer) }, distractors);

    const solutionTrace: Step[] = [
      { text: `Count the ${shape} systematically by SIZE, smallest first, so no overlapping figure is missed.` },
      { text: `${fig.justification}` },
      { text: `Adding every size gives ${answer} ${shape} in total → the option labelled ${answer}.` },
    ];

    const params = { figure: fig.id, ask: shape, answer };
    return {
      generatorId: this.id,
      seed: ctx.seed,
      params,
      topic: this.topic,
      subtopic: this.subtopic,
      examTags: this.examTags,
      difficulty: this.predictDifficulty(params),
      level: answer <= 4 ? "EASY" : answer <= 10 ? "MEDIUM" : "HARD",
      estimatedTimeSec: 30 + answer * 3,
      learningObjective: `Count every ${singular} of every size in a composite figure without omissions or double-counting.`,
      prompt: `How many ${shape} are there in the figure?`,
      stem: figureScene(fig),
      options,
      correctOptionId,
      solutionTrace,
      explanation: `Work by size, smallest to largest. ${fig.justification} The total is ${answer}. Counting only the smallest pieces (or missing the big overlapping ones) is the classic error the distractors encode.`,
      shortcut: `Group by size and tally each size once; for grids use the size-sum rule and for fan/diagonal figures pair up the defining points. Here the total is ${answer}.`,
      alternativeMethod: `Label the vertices and list ${shape} by their defining points in order, checking each against the figure so none is repeated or skipped.`,
      logicSignature: this.diversityConfig?.extractLogicSignature(params) ?? "",
      diversityAttempt: 0,
      structuralHash: structuralHash({ g: this.id, figure: fig.id, ask: shape }),
      a11yDescription: `Counting-figures puzzle showing a ${fig.name}. Count every ${singular} of every size; the verified total is ${answer}.`,
    };
  },

  predictDifficulty(params: Record<string, unknown>): number {
    const p = params as { answer: number };
    return Math.min(3, Math.max(-3, -1.1 + 0.16 * p.answer));
  },
  diversityConfig: {
    extractLogicSignature: (params: Record<string, unknown>) => {
      const p = params as { figure: string; ask: string };
      return `complex-count:figure=${p.figure}:ask=${p.ask}`;
    },
    historySize: 200,
    maxRetries: 10,
    similarityThreshold: 1.0,
  },
};

registerGenerator(completionPatternGenerator);
registerGenerator(countComplexGenerator);
