// ============================================================================
// nv.paper.cutting / nv.mirror.clock / nv.dot-situation
// ----------------------------------------------------------------------------
// Three procedural NON-VERBAL (SVG) reasoning generators. Everything is pure and
// deterministic: a figure is a `Scene` (rendered to SVG on the client) and the
// only randomness allowed is `ctx.rng`. The correct answer of each puzzle is
// computed exactly (reflection / clock arithmetic / point-in-region tests), so
// the key is provable and never ambiguous.
//
//   1. nv.paper.cutting  — fold a square, cut a corner, choose the unfolded sheet
//   2. nv.mirror.clock   — mirror image (vertical axis) of an analogue clock
//   3. nv.dot-situation  — place the dot in the region with a given containment
//
// The engine REJECTS any instance where two option scenes render identically, so
// each generator guarantees four DISTINCT option scenes by construction (and a
// dedup key as a safety net).
// ============================================================================

import { registerGenerator } from "../../registry";
import { structuralHash } from "../../core/canonical";
import {
  apply,
  deg2rad,
  mReflectX,
  mReflectY,
  pointInPolygon,
  pt,
  transformPoints,
  type Mat,
  type Point,
} from "../../core/geometry";
import { glyph, squareScene } from "../../scene/build";
import { assembleOptions } from "../util";
import type { GenContext, Generator, QuestionInstance, Step } from "../../types";
import type { Scene, SceneNode } from "../../scene/types";

// ============================================================================
// 1. nv.paper.cutting — Paper Folding: fold once/twice, cut a corner, unfold.
// ============================================================================

const PC_SIZE = 120;
const PC_C = PC_SIZE / 2; // fold-line coordinate (sheet centre)

type FoldAxis = "v" | "h";

/** A corner of the folded rectangle, described by its x/y position. */
interface Corner {
  x: number; // "lo" | "hi" mapped to a coordinate
  y: number;
}

function pcPaperRect(): SceneNode {
  return {
    kind: "rect",
    x: 6,
    y: 6,
    w: PC_SIZE - 12,
    h: PC_SIZE - 12,
    rx: 4,
    style: { stroke: "ink", strokeWidth: 2, fill: "paper" },
  };
}

/**
 * A right-triangular corner cut. Given a corner (cx, cy) and the inward
 * direction signs (sx, sy), the notch triangle has vertices:
 *   corner, corner + (leg*sx, 0), corner + (0, leg*sy).
 */
function cornerCut(cornerX: number, cornerY: number, sx: number, sy: number, leg: number): Point[] {
  return [pt(cornerX, cornerY), pt(cornerX + leg * sx, cornerY), pt(cornerX, cornerY + leg * sy)];
}

/** Canonical key for a set of polygons (rounded, order-independent). */
function polySetKey(polys: Point[][]): string {
  return polys
    .map((poly) =>
      poly
        .map((p) => `${Math.round(p.x)},${Math.round(p.y)}`)
        .sort()
        .join("|"),
    )
    .sort()
    .join("#");
}

/** Reflect a whole polygon set across a fold axis (returns ONLY the new copies). */
function reflectPolys(polys: Point[][], axis: FoldAxis): Point[][] {
  const m: Mat = axis === "v" ? mReflectX(PC_C) : mReflectY(PC_C);
  return polys.map((poly) => transformPoints(m, poly));
}

/** Unfolded sheet: paper rect + the cut polygons drawn as removed (holes). */
function pcUnfoldedScene(cuts: Point[][], label: string): Scene {
  const holeNodes: SceneNode[] = cuts.map((poly) => ({
    kind: "polygon",
    points: poly,
    closed: true,
    style: { stroke: "ink", strokeWidth: 1.5, fill: "muted" },
  }));
  return squareScene(PC_SIZE, [pcPaperRect(), ...holeNodes], label);
}

/** Folded stem: paper + dashed fold line(s) + the single corner cut on the stack. */
function pcFoldedScene(baseCut: Point[], axes: FoldAxis[]): Scene {
  const nodes: SceneNode[] = [pcPaperRect()];
  for (const axis of axes) {
    if (axis === "v") {
      nodes.push({
        kind: "line",
        a: pt(PC_C, 6),
        b: pt(PC_C, PC_SIZE - 6),
        style: { stroke: "accent", strokeWidth: 2.5, dashed: true },
      });
    } else {
      nodes.push({
        kind: "line",
        a: pt(6, PC_C),
        b: pt(PC_SIZE - 6, PC_C),
        style: { stroke: "accent", strokeWidth: 2.5, dashed: true },
      });
    }
  }
  nodes.push({
    kind: "polygon",
    points: baseCut,
    closed: true,
    style: { stroke: "ink", strokeWidth: 1.5, fill: "muted" },
  });
  return { width: PC_SIZE, height: PC_SIZE, nodes, label: "Folded paper with the shaded corner cut and the fold line(s)" };
}

interface PaperCutParams {
  folds: number; // 1 or 2
  axes: FoldAxis[];
  corner: { x: number; y: number };
  leg: number;
}

export const paperCuttingGenerator: Generator = {
  id: "nv.paper.cutting",
  topic: "Paper Folding",
  subtopic: "Fold & Cut",
  examTags: ["SSC CGL", "SSC CHSL", "SSC CPO", "RRB NTPC", "CPRI"],

  generate(ctx: GenContext): QuestionInstance {
    const { rng } = ctx;

    // One fold (single axis) or two folds (both axes → a quarter stack).
    const folds = rng.weighted([1, 2], [3, 2]);
    const axes: FoldAxis[] = folds === 1 ? [rng.pick<FoldAxis>(["v", "h"])] : ["v", "h"];
    const leg = rng.int(20, 30);

    // Choose the cut corner on the FOLDED stack. The folded stack occupies one
    // quadrant/half of the sheet; the cut sits at a real corner of the whole
    // sheet that lies on the folded stack so the geometry is clean.
    // For each active axis the folded-away side reflects onto the other side.
    // Pick the corner nearest the folded edge(s).
    const marginLo = 12;
    const marginHi = PC_SIZE - 12;
    // Determine which half is "kept" (the visible folded stack) per axis.
    // We keep the LOW side (x<c or y<c) as the stack, so the cut corner is a
    // low-side corner touching the fold line region.
    const cornerX = axes.includes("v") ? marginLo : rng.pick([marginLo, marginHi]);
    const cornerY = axes.includes("h") ? marginLo : rng.pick([marginLo, marginHi]);
    const sx = cornerX < PC_C ? 1 : -1;
    const sy = cornerY < PC_C ? 1 : -1;

    const baseCut = cornerCut(cornerX, cornerY, sx, sy, leg);

    // Correct unfolded cuts: start with base, then reflect the accumulating set
    // across each active fold axis (exact reflection — one per fold).
    let correctCuts: Point[][] = [baseCut];
    for (const axis of axes) {
      correctCuts = [...correctCuts, ...reflectPolys(correctCuts, axis)];
    }
    const correctKey = polySetKey(correctCuts);

    // Distractors, each a DISTINCT wrong unfolding.
    // 1. Not reflected: only the base cut (forgot to unfold).
    const dNoReflect = [baseCut];
    // 2. Wrong axis: reflect across the perpendicular axis (only meaningful for 1 fold).
    const wrongAxis: FoldAxis = axes[0] === "v" ? "h" : "v";
    const dWrongAxis = [baseCut, ...reflectPolys([baseCut], wrongAxis)];
    // 3. Wrong count: correct set plus one extra spurious reflected copy of the base.
    const dExtra = [...correctCuts, ...reflectPolys([baseCut], axes.includes("v") ? "h" : "v")];

    const candidates: Array<{ cuts: Point[][]; misconception: string }> = [
      { cuts: dNoReflect, misconception: "Forgot that unfolding mirrors the cut onto the other layers" },
      { cuts: dWrongAxis, misconception: "Reflected the cut across the wrong fold line" },
      { cuts: dExtra, misconception: "Added an extra hole that the cut never produced" },
    ];

    const seen = new Set<string>([correctKey]);
    const distractors: Array<{ scene: Scene; misconception: string }> = [];
    for (const cand of candidates) {
      const k = polySetKey(cand.cuts);
      if (seen.has(k)) continue;
      seen.add(k);
      distractors.push({ scene: pcUnfoldedScene(cand.cuts, "An unfolded paper option"), misconception: cand.misconception });
      if (distractors.length === 3) break;
    }
    // Safety net: pad with translated variants until we have 3 distinct distractors.
    let shift = 8;
    while (distractors.length < 3) {
      const variant = correctCuts.map((poly) => poly.map((p) => pt(p.x + shift, p.y)));
      const k = polySetKey(variant);
      if (!seen.has(k)) {
        seen.add(k);
        distractors.push({ scene: pcUnfoldedScene(variant, "An unfolded paper option"), misconception: "An incorrect hole pattern" });
      }
      shift += 4;
      if (shift > 60) break;
    }

    const { options, correctOptionId } = assembleOptions(
      rng,
      { scene: pcUnfoldedScene(correctCuts, "An unfolded paper option") },
      distractors,
    );

    const foldWord =
      folds === 1
        ? axes[0] === "v"
          ? "once left-over-right along the vertical centre line"
          : "once top-over-bottom along the horizontal centre line"
        : "twice (along both the vertical and horizontal centre lines) into a quarter";
    const trace: Step[] = [
      { text: `The square sheet is folded ${foldWord}, then a triangular corner is cut off the folded stack.` },
      { text: `Unfolding mirrors the cut across each fold line, so one fold doubles the number of holes and two folds quadruple it.` },
      { text: `Reflecting the corner cut gives ${correctCuts.length} symmetric hole${correctCuts.length > 1 ? "s" : ""} — option ${correctOptionId}.` },
    ];

    const params: PaperCutParams = { folds, axes, corner: { x: cornerX, y: cornerY }, leg };
    return {
      generatorId: this.id,
      seed: ctx.seed,
      params: params as unknown as Record<string, unknown>,
      topic: this.topic,
      subtopic: this.subtopic,
      examTags: this.examTags,
      difficulty: this.predictDifficulty(params as unknown as Record<string, unknown>),
      level: folds === 1 ? "EASY" : "MEDIUM",
      estimatedTimeSec: 30 + folds * 10,
      learningObjective: "Predict the symmetric hole pattern after unfolding a folded sheet whose corner has been cut.",
      prompt: "The square paper is folded along the dashed line(s) and the shaded corner is cut off. How will the paper look when unfolded?",
      stem: pcFoldedScene(baseCut, axes),
      options,
      correctOptionId,
      solutionTrace: trace,
      explanation: `When the paper is unfolded, the cut is mirrored across every fold line. Reflecting the corner cut across ${folds === 1 ? "the fold" : "both folds"} produces ${correctCuts.length} symmetric hole${correctCuts.length > 1 ? "s" : ""}, so option ${correctOptionId} is correct. The other options forget to unfold, mirror across the wrong line, or add a hole the cut never made.`,
      shortcut: `Count the layers: each fold doubles the paper, so a single cut appears once per layer. One fold ⇒ 2 holes, two folds ⇒ 4 holes, arranged symmetrically about the fold lines.`,
      alternativeMethod: `Place a mirror along each fold line in turn; the reflected cut shows exactly where the extra holes fall when the sheet opens out.`,
      logicSignature: this.diversityConfig?.extractLogicSignature(params as unknown as Record<string, unknown>) ?? "",
      structuralHash: structuralHash({ g: this.id, folds, axes, corner: [cornerX, cornerY], leg }),
      a11yDescription: `Paper cutting puzzle. A square sheet is folded ${folds === 1 ? "once" : "twice"} and a triangular corner is cut from the folded stack. Choose the unfolded sheet, whose cut is mirrored across each fold line into a symmetric pattern of ${correctCuts.length} holes.`,
    };
  },

  predictDifficulty(params: Record<string, unknown>): number {
    const p = params as unknown as PaperCutParams;
    // One fold is easy (b≈-0.5); two folds is moderate (b≈+0.6).
    return -1.6 + 1.1 * p.folds;
  },
  diversityConfig: {
    extractLogicSignature: (params: Record<string, unknown>) => {
      const p = params as unknown as { folds: number; axes: string[] };
      return `paper-cutting:folds=${p.folds}:axes=${(p.axes ?? []).join(",")}`;
    },
    historySize: 200,
    maxRetries: 10,
    similarityThreshold: 1.0,
  },
};

// ============================================================================
// 2. nv.mirror.clock — Mirror Images: mirror (vertical-axis) of an analogue clock.
// ============================================================================

const CK_SIZE = 140;
const CK_C = pt(CK_SIZE / 2, CK_SIZE / 2);
const CK_R = CK_SIZE / 2 - 12;

/** A clock reading in minutes-of-the-12h-dial (0..719). */
interface ClockTime {
  h: number; // 1..12
  m: number; // 0..59
}

function totalMin(t: ClockTime): number {
  return ((t.h % 12) * 60 + t.m) % 720;
}

function fromTotal(min: number): ClockTime {
  const mm = ((min % 720) + 720) % 720;
  const h12 = Math.floor(mm / 60);
  return { h: h12 === 0 ? 12 : h12, m: mm % 60 };
}

function timeLabel(t: ClockTime): string {
  return `${t.h}:${String(t.m).padStart(2, "0")}`;
}

/** Endpoint of a hand at clock-angle `clockDeg` (0 = up, clockwise) and length `len`. */
function handEnd(clockDeg: number, len: number): Point {
  // clock 0° points up; screen y is down, so use (clockDeg - 90) as the math angle.
  const a = deg2rad(clockDeg - 90);
  return pt(CK_C.x + len * Math.cos(a), CK_C.y + len * Math.sin(a));
}

/** Draw an analogue clock showing time `t`. */
function clockScene(t: ClockTime, label: string): Scene {
  const nodes: SceneNode[] = [];
  // face
  nodes.push({ kind: "circle", c: CK_C, r: CK_R, style: { stroke: "ink", strokeWidth: 2.5, fill: "paper" } });
  // 12 tick marks
  for (let i = 0; i < 12; i++) {
    const deg = i * 30;
    const outer = handEnd(deg, CK_R - 2);
    const inner = handEnd(deg, CK_R - (i % 3 === 0 ? 12 : 7));
    nodes.push({ kind: "line", a: inner, b: outer, style: { stroke: "ink", strokeWidth: i % 3 === 0 ? 2.5 : 1.5 } });
  }
  // hand angles
  const minuteDeg = t.m * 6;
  const hourDeg = (t.h % 12) * 30 + t.m * 0.5;
  const hourEnd = handEnd(hourDeg, CK_R * 0.52);
  const minuteEnd = handEnd(minuteDeg, CK_R * 0.8);
  // hour hand (thick), minute hand (thinner), centre pin
  nodes.push({ kind: "line", a: CK_C, b: hourEnd, style: { stroke: "ink", strokeWidth: 4, lineCap: "round" } });
  nodes.push({ kind: "line", a: CK_C, b: minuteEnd, style: { stroke: "accent", strokeWidth: 2.5, lineCap: "round" } });
  nodes.push({ kind: "circle", c: CK_C, r: 3.5, style: { stroke: "ink", strokeWidth: 1.5, fill: "ink" } });
  return { width: CK_SIZE, height: CK_SIZE, nodes, label };
}

interface ClockParams {
  timeT: string; // "H:MM" shown
  mirrorTime: string; // "H:MM" correct answer = (12:00 - T)
}

export const mirrorClockGenerator: Generator = {
  id: "nv.mirror.clock",
  topic: "Mirror Images",
  subtopic: "Clock Mirror",
  examTags: ["SSC CGL", "SSC CHSL", "SSC CPO", "RRB NTPC", "CPRI"],

  generate(ctx: GenContext): QuestionInstance {
    const { rng } = ctx;

    // Random time; minutes in 5-minute steps keep hands readable & unambiguous.
    const h = rng.int(1, 12);
    const m = rng.int(0, 11) * 5;
    const shown: ClockTime = { h, m };
    const tMin = totalMin(shown);

    // Mirror image across a VERTICAL axis: time = (12:00 − T) = (720 − tMin).
    const mirror = fromTotal(720 - tMin);
    // Water image across a HORIZONTAL axis: time = (6:00 − T) family = (360 − tMin).
    const water = fromTotal(360 - tMin);
    // Mis-mirror: mirrored the hour but not the minute (common trap).
    const misMirror = fromTotal((720 - (shown.h % 12) * 60) - shown.m + shown.m - shown.m); // = 720 - h*60
    const badHourOnly = fromTotal(720 - (shown.h % 12) * 60 - 0 + shown.m); // hour mirrored, minute kept

    // Build a distinct distractor time-set, avoiding collisions with the mirror
    // answer and with each other. Candidate wrong times in priority order.
    const key = (t: ClockTime) => `${t.h % 12}:${t.m}`;
    const usedTimes = new Set<string>([key(mirror)]);
    const distractorSpecs: Array<{ t: ClockTime; misconception: string }> = [];
    const tryAdd = (t: ClockTime, misconception: string) => {
      if (distractorSpecs.length >= 3) return;
      if (usedTimes.has(key(t))) return;
      usedTimes.add(key(t));
      distractorSpecs.push({ t, misconception });
    };
    tryAdd(water, "Chose the water image (top-bottom flip) instead of the mirror image (left-right flip)");
    tryAdd(shown, "Chose the original time unchanged without mirroring it");
    tryAdd(badHourOnly, "Mirrored the hour hand but forgot to mirror the minute hand");
    tryAdd(misMirror, "Mirrored only the hour position, leaving the minute wrong");
    // Pad with nearby times if any collided.
    let pad = 5;
    while (distractorSpecs.length < 3) {
      tryAdd(fromTotal(tMin + pad), "A plausible but incorrect clock time");
      pad += 5;
      if (pad > 720) break;
    }

    const distractors = distractorSpecs.map((d) => ({
      scene: clockScene(d.t, `Clock showing ${timeLabel(d.t)}`),
      misconception: d.misconception,
    }));

    const { options, correctOptionId } = assembleOptions(
      rng,
      { scene: clockScene(mirror, `Clock showing ${timeLabel(mirror)}`) },
      distractors,
    );

    const trace: Step[] = [
      { text: `The clock shows ${timeLabel(shown)}. A mirror on the left/right reflects it across a vertical axis.` },
      { text: `For a vertical-axis mirror, the reflected time equals 12:00 − shown time. Here 12:00 − ${timeLabel(shown)} = ${timeLabel(mirror)}.` },
      { text: `So the mirror image is the clock reading ${timeLabel(mirror)} — option ${correctOptionId}.` },
    ];

    const params: ClockParams = { timeT: timeLabel(shown), mirrorTime: timeLabel(mirror) };
    return {
      generatorId: this.id,
      seed: ctx.seed,
      params: params as unknown as Record<string, unknown>,
      topic: this.topic,
      subtopic: this.subtopic,
      examTags: this.examTags,
      difficulty: this.predictDifficulty(params as unknown as Record<string, unknown>),
      level: shown.m === 0 ? "EASY" : "MEDIUM",
      estimatedTimeSec: 35,
      learningObjective: "Determine the mirror image (vertical-axis reflection) of an analogue clock as the time 12:00 minus the shown time.",
      prompt: `The clock shows ${timeLabel(shown)}. Which option is its mirror image (as seen in a vertical mirror)?`,
      stem: clockScene(shown, `A clock showing ${timeLabel(shown)}`),
      options,
      correctOptionId,
      solutionTrace: trace,
      explanation: `A vertical mirror swaps left and right, which turns a clock time T into 12:00 − T. For ${timeLabel(shown)} this gives ${timeLabel(mirror)}, so option ${correctOptionId} is correct. The water image (top-bottom flip), the unchanged time, and the half-mirrored times are the classic traps.`,
      shortcut: `Mirror time = 11:60 − (H:MM). Subtract the minutes from 60 and the hours from 11 (borrowing the minute): e.g. 12:00 − ${timeLabel(shown)} = ${timeLabel(mirror)}.`,
      alternativeMethod: `Hold the clock up to a mirror or read it from behind the dial: the hour and minute hands appear reflected across the vertical 12–6 line, giving ${timeLabel(mirror)}.`,
      logicSignature: this.diversityConfig?.extractLogicSignature(params as unknown as Record<string, unknown>) ?? "",
      structuralHash: structuralHash({ g: this.id, shown: timeLabel(shown), mirror: timeLabel(mirror) }),
      a11yDescription: `Clock mirror-image puzzle. An analogue clock shows ${timeLabel(shown)}. Four clock options are given; choose the one showing ${timeLabel(mirror)}, which is the vertical-mirror reflection (12:00 minus the shown time).`,
    };
  },

  predictDifficulty(params: Record<string, unknown>): number {
    const p = params as unknown as ClockParams;
    // On-the-hour times are easy; off-hour minute hands are harder to mirror.
    const min = Number(p.timeT.split(":")[1]);
    return min === 0 ? -0.4 : 0.5;
  },
  diversityConfig: {
    extractLogicSignature: (params: Record<string, unknown>) => {
      const p = params as unknown as { timeT: string };
      return `mirror-clock:time=${p.timeT}`;
    },
    historySize: 200,
    maxRetries: 10,
    similarityThreshold: 1.0,
  },
};

// ============================================================================
// 3. nv.dot-situation — Dot Situation: place the dot in a given region.
// ============================================================================

const DS_SIZE = 150;

// Multiple overlapping shape layouts for structural diversity.
interface DsLayout {
  triangle: Point[];
  circle: { c: Point; r: number };
  square: { x: number; y: number; w: number; h: number };
}

const DS_LAYOUTS: DsLayout[] = [
  {
    triangle: [pt(30, 120), pt(120, 120), pt(75, 35)],
    circle: { c: pt(95, 85), r: 40 },
    square: { x: 55, y: 60, w: 55, h: 55 },
  },
  {
    triangle: [pt(25, 110), pt(130, 115), pt(80, 30)],
    circle: { c: pt(80, 95), r: 35 },
    square: { x: 35, y: 55, w: 65, h: 50 },
  },
  {
    triangle: [pt(40, 125), pt(115, 125), pt(75, 40)],
    circle: { c: pt(105, 75), r: 38 },
    square: { x: 50, y: 50, w: 60, h: 60 },
  },
  {
    triangle: [pt(35, 115), pt(125, 120), pt(70, 40)],
    circle: { c: pt(70, 80), r: 42 },
    square: { x: 45, y: 55, w: 70, h: 55 },
  },
];

/** Containment signature: [inTriangle, inCircle, inSquare]. */
type Sig = [boolean, boolean, boolean];
function sigKey(s: Sig): string {
  return `${s[0] ? "T" : "."}${s[1] ? "C" : "."}${s[2] ? "S" : "."}`;
}
function sigWords(s: Sig): string {
  const inside: string[] = [];
  const outside: string[] = [];
  (s[0] ? inside : outside).push("the triangle");
  (s[1] ? inside : outside).push("the circle");
  (s[2] ? inside : outside).push("the square");
  const insidePart = inside.length ? `inside ${inside.join(" and ")}` : "outside all three shapes";
  const outsidePart = outside.length && inside.length ? `, but outside ${outside.join(" and ")}` : "";
  return `${insidePart}${outsidePart}`;
}

function dsShapeNodes(layout: DsLayout): SceneNode[] {
  return [
    { kind: "polygon", points: layout.triangle, closed: true, style: { stroke: "ink", strokeWidth: 2, fill: "none" } },
    { kind: "circle", c: layout.circle.c, r: layout.circle.r, style: { stroke: "accent", strokeWidth: 2, fill: "none" } },
    { kind: "rect", x: layout.square.x, y: layout.square.y, w: layout.square.w, h: layout.square.h, style: { stroke: "warn", strokeWidth: 2, fill: "none" } },
  ];
}

function dsScene(dot: Point, label: string, layout: DsLayout): Scene {
  const nodes: SceneNode[] = [
    ...dsShapeNodes(layout),
    { kind: "circle", c: dot, r: 4, style: { stroke: "ink", strokeWidth: 1.5, fill: "ink" } },
  ];
  return { width: DS_SIZE, height: DS_SIZE, nodes, label };
}

function dsRegions(layout: DsLayout): Map<string, { sig: Sig; points: Point[] }> {
  function inTri(p: Point): boolean { return pointInPolygon(p, layout.triangle); }
  function inCir(p: Point): boolean {
    const dx = p.x - layout.circle.c.x;
    const dy = p.y - layout.circle.c.y;
    return dx * dx + dy * dy <= layout.circle.r * layout.circle.r;
  }
  function inSq(p: Point): boolean {
    return p.x >= layout.square.x && p.x <= layout.square.x + layout.square.w && p.y >= layout.square.y && p.y <= layout.square.y + layout.square.h;
  }
  function sigOf(p: Point): Sig { return [inTri(p), inCir(p), inSq(p)]; }

  const map = new Map<string, { sig: Sig; points: Point[] }>();
  for (let x = 20; x <= 130; x += 3) {
    for (let y = 25; y <= 125; y += 3) {
      const p = pt(x, y);
      const s = sigOf(p);
      const k = sigKey(s);
      if (!map.has(k)) map.set(k, { sig: s, points: [] });
      map.get(k)!.points.push(p);
    }
  }
  return map;
}

/** Pick the point closest to a region's centroid (a stable, central dot). */
function centralPoint(points: Point[]): Point {
  let cx = 0;
  let cy = 0;
  for (const p of points) {
    cx += p.x;
    cy += p.y;
  }
  cx /= points.length;
  cy /= points.length;
  let best = points[0];
  let bestD = Infinity;
  for (const p of points) {
    const d = (p.x - cx) ** 2 + (p.y - cy) ** 2;
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
}

interface DotParams {
  targetSig: string;
  dotX: number;
  dotY: number;
}

export const dotSituationGenerator: Generator = {
  id: "nv.dot-situation",
  topic: "Dot Situation",
  subtopic: "Placing the Dot",
  examTags: ["SSC CGL", "SSC CHSL", "SSC CPO", "RRB NTPC", "CPRI"],

  generate(ctx: GenContext): QuestionInstance {
    const { rng } = ctx;

    const layoutIdx = rng.int(0, DS_LAYOUTS.length - 1);
    const layout = DS_LAYOUTS[layoutIdx];
    const regions = dsRegions(layout);
    // Achievable signatures = regions with at least one grid point. We need one
    // "target" region plus three DIFFERENT regions for distractors.
    const keys = [...regions.keys()].filter((k) => regions.get(k)!.points.length >= 3);
    // Prefer an "interesting" target: inside at least two shapes (more discriminating).
    const interesting = keys.filter((k) => {
      const s = regions.get(k)!.sig;
      return (s[0] ? 1 : 0) + (s[1] ? 1 : 0) + (s[2] ? 1 : 0) >= 2;
    });
    const targetKey = rng.pick(interesting.length ? interesting : keys);
    const targetRegion = regions.get(targetKey)!;
    const targetSig = targetRegion.sig;

    // The reference figure shows a dot in the target region.
    const refDot = centralPoint(targetRegion.points);

    // Correct option: dot placed in a region with the SAME signature (a different
    // central point of the same region so the option differs from the reference).
    const correctDot = targetRegion.points[Math.floor(targetRegion.points.length / 3)] ?? refDot;

    // Distractors: dots in three DIFFERENT-signature regions.
    const otherKeys = rng.shuffle(keys.filter((k) => k !== targetKey)).slice(0, 3);
    const distractors = otherKeys.map((k) => {
      const r = regions.get(k)!;
      return {
        scene: dsScene(centralPoint(r.points), "A figure with the dot placed in one region", layout),
        misconception: `The dot lies ${sigWords(r.sig)}, which does not match the required containment.`,
      };
    });

    const { options, correctOptionId } = assembleOptions(
      rng,
      { scene: dsScene(correctDot, "A figure with the dot placed in one region", layout) },
      distractors,
    );

    const words = sigWords(targetSig);
    const trace: Step[] = [
      { text: `In the reference figure the dot lies ${words}.` },
      { text: `Test each option's dot against the three shapes: is it inside the triangle? the circle? the square?` },
      { text: `Only option ${correctOptionId} has its dot ${words}, so it matches the reference.` },
    ];

    const params: DotParams = { targetSig: targetKey, dotX: correctDot.x, dotY: correctDot.y };
    return {
      generatorId: this.id,
      seed: ctx.seed,
      params: params as unknown as Record<string, unknown>,
      topic: this.topic,
      subtopic: this.subtopic,
      examTags: this.examTags,
      difficulty: this.predictDifficulty(params as unknown as Record<string, unknown>),
      level: "MEDIUM",
      estimatedTimeSec: 35,
      learningObjective: "Identify the region formed by overlapping shapes that satisfies a given inside/outside containment, and place the dot there.",
      prompt: `In the reference figure the dot is placed ${words}. Which option places its dot in a region with the same containment?`,
      stem: dsScene(refDot, `Reference figure: a triangle, circle and square with a dot placed ${words}`, layout),
      options,
      correctOptionId,
      solutionTrace: trace,
      explanation: `The reference dot lies ${words}. Checking each option against the triangle, circle and square, only option ${correctOptionId} has its dot in a region with exactly this containment. The other options put the dot in regions with a different combination of inside/outside, so they do not match.`,
      shortcut: `For each option answer three yes/no questions — inside the triangle? inside the circle? inside the square? — and keep the option whose three answers match the reference.`,
      alternativeMethod: `Shade only the overlap region that satisfies the containment in the reference; the correct option is the one whose dot falls inside that same shaded sliver.`,
      logicSignature: this.diversityConfig?.extractLogicSignature(params as unknown as Record<string, unknown>) ?? "",
      structuralHash: structuralHash({ g: this.id, layout: layoutIdx, targetSig: targetKey }),
      a11yDescription: `Dot-situation puzzle with an overlapping triangle, circle and square. In the reference the dot is ${words}. Choose the option whose dot lies in a region with the same inside/outside relationship to the three shapes.`,
    };
  },

  predictDifficulty(params: Record<string, unknown>): number {
    const p = params as unknown as DotParams;
    // More shapes containing the dot ⇒ a smaller, harder-to-spot region.
    const depth = (p.targetSig.match(/[TCS]/g) ?? []).length;
    return -0.6 + 0.5 * depth;
  },
  diversityConfig: {
    extractLogicSignature: (params: Record<string, unknown>) => {
      const p = params as unknown as { targetSig: string };
      return `dot-situation:sig=${p.targetSig}`;
    },
    historySize: 200,
    maxRetries: 10,
    similarityThreshold: 1.0,
  },
};

// ============================================================================
registerGenerator(paperCuttingGenerator);
registerGenerator(mirrorClockGenerator);
registerGenerator(dotSituationGenerator);
