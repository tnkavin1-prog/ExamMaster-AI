// ============================================================================
// nv.venn.represent — Venn Diagrams / Best Representation (classic SSC).
// ----------------------------------------------------------------------------
// Give three real-world categories whose set relationship is KNOWN and true
// (e.g. Dog / Cat / Cow are three disjoint kinds; Rose ⊂ Flower ⊂ Living-thing
// is a nested chain). Ask which Venn diagram BEST represents the relationship
// between them. The correct option is the layout that matches the triple's true
// relationship; the three distractors are OTHER layout types.
//
// Correct-by-construction: each curated triple is tagged with its true
// relationship, and each relationship maps to exactly one layout drawer, so the
// key is never ambiguous. Every option is a Scene (three circles + labels),
// rendered to SVG on the client. Nothing is stored; the seed reproduces it.
// ============================================================================

import { registerGenerator } from "../../registry";
import { structuralHash } from "../../core/canonical";
import { pt, type Point } from "../../core/geometry";
import { glyph, squareScene } from "../../scene/build";
import { assembleOptions } from "../util";
import type { GenContext, Generator, QuestionInstance, Step } from "../../types";
import type { Scene, SceneNode } from "../../scene/types";

// --- geometry / style constants ---------------------------------------------
const SIZE = 160;

// Circle stroke colours (palette tokens resolved by the renderer).
const STROKES = ["accent", "ink", "muted"] as const;

/** A single labelled circle. */
interface Disc {
  c: Point;
  r: number;
  label: string;
  stroke: string;
}

/** Where to place a label so it does not collide with the circles' centres. */
function labelAt(d: Disc, placement: "in" | "top" | "bottom"): Point {
  if (placement === "in") return d.c;
  if (placement === "top") return pt(d.c.x, d.c.y - d.r + 14);
  return pt(d.c.x, d.c.y + d.r - 14);
}

interface LabelSpec {
  at: Point;
  text: string;
}

/** Build a Venn scene from discs + explicitly-placed labels. */
function vennScene(discs: Disc[], labels: LabelSpec[], label: string): Scene {
  const circleNodes: SceneNode[] = discs.map((d) => ({
    kind: "circle",
    c: d.c,
    r: d.r,
    style: { stroke: d.stroke, fill: "none", strokeWidth: 2 },
  }));
  const textNodes: SceneNode[] = labels.map((l) => glyph(l.text, l.at, 13, { fill: "ink", stroke: "none" }));
  return squareScene(SIZE, [...circleNodes, ...textNodes], label);
}

// --- relationship types ------------------------------------------------------
type Relationship =
  | "DISJOINT" // three separate circles (Dog, Cat, Cow)
  | "CHAIN" // A ⊂ B ⊂ C nested (Rose ⊂ Flower ⊂ Living-thing)
  | "TWO_IN_ONE" // A, B disjoint, both inside C (Pen, Pencil inside Stationery)
  | "OVERLAP_ALL" // three mutually overlapping (Educated, Employed, Men)
  | "ONE_OVERLAPS_TWO"; // C overlaps both A and B, and A overlaps B (family-of-three overlap in a row)

const ALL_LAYOUTS: Relationship[] = [
  "DISJOINT",
  "CHAIN",
  "TWO_IN_ONE",
  "OVERLAP_ALL",
  "ONE_OVERLAPS_TWO",
];

// A curated triple: three items [A, B, C] and their TRUE relationship.
// For CHAIN the order is smallest ⊂ middle ⊂ largest.
// For TWO_IN_ONE the third item is the container of the first two.
interface Triple {
  items: [string, string, string];
  rel: Relationship;
}

const TRIPLES: Triple[] = [
  // DISJOINT — three separate kinds, none contained in / overlapping another.
  { items: ["Dog", "Cat", "Cow"], rel: "DISJOINT" },
  { items: ["Copper", "Silver", "Gold"], rel: "DISJOINT" },
  { items: ["Monday", "Tuesday", "Sunday"], rel: "DISJOINT" },
  { items: ["Apple", "Banana", "Mango"], rel: "DISJOINT" },

  // CHAIN — A ⊂ B ⊂ C (smallest first).
  { items: ["Rose", "Flower", "Plant"], rel: "CHAIN" },
  { items: ["Second", "Minute", "Hour"], rel: "CHAIN" },
  { items: ["Village", "District", "State"], rel: "CHAIN" },
  { items: ["Tiger", "Carnivore", "Animal"], rel: "CHAIN" },

  // TWO_IN_ONE — A and B disjoint, both inside container C.
  { items: ["Pen", "Pencil", "Stationery"], rel: "TWO_IN_ONE" },
  { items: ["Doctor", "Engineer", "Professional"], rel: "TWO_IN_ONE" },
  { items: ["Shirt", "Trouser", "Clothing"], rel: "TWO_IN_ONE" },
  { items: ["Bus", "Train", "Vehicle"], rel: "TWO_IN_ONE" },

  // OVERLAP_ALL — three sets that mutually intersect (some, not all).
  { items: ["Educated", "Employed", "Men"], rel: "OVERLAP_ALL" },
  { items: ["Players", "Students", "Girls"], rel: "OVERLAP_ALL" },
  { items: ["Doctors", "Women", "Dancers"], rel: "OVERLAP_ALL" },
  { items: ["Poets", "Teachers", "Singers"], rel: "OVERLAP_ALL" },

  // ONE_OVERLAPS_TWO — two disjoint sets A, B, and a third C overlapping both.
  { items: ["Boys", "Girls", "Athletes"], rel: "ONE_OVERLAPS_TWO" },
  { items: ["Doctors", "Lawyers", "Women"], rel: "ONE_OVERLAPS_TWO" },
  { items: ["Fruits", "Vegetables", "Green-things"], rel: "ONE_OVERLAPS_TWO" },
  { items: ["Cricketers", "Footballers", "Indians"], rel: "ONE_OVERLAPS_TWO" },
];

// --- layout drawers ----------------------------------------------------------
// Each drawer takes the triple's items and renders THAT layout. When drawing a
// distractor layout, the items are still labelled onto it (that is exactly what
// makes the option "the wrong picture of the same three words").

function drawDisjoint(items: [string, string, string], label: string): Scene {
  const r = 34;
  const discs: Disc[] = [
    { c: pt(46, 54), r, label: items[0], stroke: STROKES[0] },
    { c: pt(114, 54), r, label: items[1], stroke: STROKES[1] },
    { c: pt(80, 116), r, label: items[2], stroke: STROKES[2] },
  ];
  const labels: LabelSpec[] = discs.map((d) => ({ at: labelAt(d, "in"), text: d.label }));
  return vennScene(discs, labels, label);
}

function drawChain(items: [string, string, string], label: string): Scene {
  // Concentric: smallest (items[0]) inside middle inside largest (items[2]).
  const cx = 80;
  const discs: Disc[] = [
    { c: pt(cx, 88), r: 70, label: items[2], stroke: STROKES[2] },
    { c: pt(cx, 96), r: 46, label: items[1], stroke: STROKES[1] },
    { c: pt(cx, 104), r: 24, label: items[0], stroke: STROKES[0] },
  ];
  const labels: LabelSpec[] = [
    { at: pt(cx, 26), text: items[2] },
    { at: pt(cx, 58), text: items[1] },
    { at: pt(cx, 104), text: items[0] },
  ];
  return vennScene(discs, labels, label);
}

function drawTwoInOne(items: [string, string, string], label: string): Scene {
  // items[0], items[1] two small disjoint circles inside big container items[2].
  const discs: Disc[] = [
    { c: pt(80, 84), r: 72, label: items[2], stroke: STROKES[2] },
    { c: pt(54, 96), r: 26, label: items[0], stroke: STROKES[0] },
    { c: pt(110, 96), r: 26, label: items[1], stroke: STROKES[1] },
  ];
  const labels: LabelSpec[] = [
    { at: pt(80, 24), text: items[2] },
    { at: pt(54, 96), text: items[0] },
    { at: pt(110, 96), text: items[1] },
  ];
  return vennScene(discs, labels, label);
}

function drawOverlapAll(items: [string, string, string], label: string): Scene {
  // Classic three-way Venn: all three circles mutually intersect.
  const r = 40;
  const discs: Disc[] = [
    { c: pt(62, 62), r, label: items[0], stroke: STROKES[0] },
    { c: pt(98, 62), r, label: items[1], stroke: STROKES[1] },
    { c: pt(80, 100), r, label: items[2], stroke: STROKES[2] },
  ];
  const labels: LabelSpec[] = [
    { at: pt(40, 40), text: items[0] },
    { at: pt(120, 40), text: items[1] },
    { at: pt(80, 132), text: items[2] },
  ];
  return vennScene(discs, labels, label);
}

function drawOneOverlapsTwo(items: [string, string, string], label: string): Scene {
  // A and B disjoint (left/right); C in the middle overlapping both.
  const r = 36;
  const discs: Disc[] = [
    { c: pt(46, 80), r, label: items[0], stroke: STROKES[0] },
    { c: pt(114, 80), r, label: items[1], stroke: STROKES[1] },
    { c: pt(80, 80), r, label: items[2], stroke: STROKES[2] },
  ];
  const labels: LabelSpec[] = [
    { at: pt(34, 40), text: items[0] },
    { at: pt(126, 40), text: items[1] },
    { at: pt(80, 128), text: items[2] },
  ];
  return vennScene(discs, labels, label);
}

const DRAWERS: Record<Relationship, (items: [string, string, string], label: string) => Scene> = {
  DISJOINT: drawDisjoint,
  CHAIN: drawChain,
  TWO_IN_ONE: drawTwoInOne,
  OVERLAP_ALL: drawOverlapAll,
  ONE_OVERLAPS_TWO: drawOneOverlapsTwo,
};

// Human-readable description of each relationship (for a11y / explanation).
const REL_DESC: Record<Relationship, (items: [string, string, string]) => string> = {
  DISJOINT: (i) => `${i[0]}, ${i[1]} and ${i[2]} are three separate classes with nothing in common, so three non-touching circles.`,
  CHAIN: (i) => `Every ${i[0]} is a ${i[1]}, and every ${i[1]} is a ${i[2]}, so ${i[0]} lies inside ${i[1]}, which lies inside ${i[2]} (three nested circles).`,
  TWO_IN_ONE: (i) => `${i[0]} and ${i[1]} are two separate kinds of ${i[2]}, so two disjoint circles both drawn inside one large ${i[2]} circle.`,
  OVERLAP_ALL: (i) => `Some ${i[0]} are ${i[1]}, some are ${i[2]}, and the classes share members in every pair, so three mutually overlapping circles.`,
  ONE_OVERLAPS_TWO: (i) => `${i[0]} and ${i[1]} are separate, but ${i[2]} overlaps both (some ${i[0]} are ${i[2]} and some ${i[1]} are ${i[2]}), so two disjoint circles each cut by a third.`,
};

const REL_NAME: Record<Relationship, string> = {
  DISJOINT: "three separate (disjoint) circles",
  CHAIN: "three nested circles",
  TWO_IN_ONE: "two disjoint circles inside one",
  OVERLAP_ALL: "three mutually overlapping circles",
  ONE_OVERLAPS_TWO: "two separate circles each overlapped by a third",
};

interface VennParams {
  items: [string, string, string];
  rel: Relationship;
}

export const vennRepresentGenerator: Generator = {
  id: "nv.venn.represent",
  topic: "Venn Diagrams",
  subtopic: "Best Representation",
  examTags: ["SSC CGL", "SSC CHSL", "SSC CPO", "RRB NTPC", "CPRI", "State PSC"],

  generate(ctx: GenContext): QuestionInstance {
    const { rng } = ctx;
    const triple = rng.pick(TRIPLES);
    const { items, rel } = triple;
    const params: VennParams = { items, rel };

    // Correct option: the layout matching this triple's true relationship.
    // NOTE: option scene labels must NOT reveal which is correct — they only
    // describe what is drawn (needed for screen-reader users to choose).
    const correctScene = DRAWERS[rel](items, `A diagram of ${REL_NAME[rel]}`);

    // Distractors: three OTHER layout types, drawn with the same three words.
    const otherRels = rng.shuffle(ALL_LAYOUTS.filter((r) => r !== rel)).slice(0, 3);
    const distractors = otherRels.map((r) => ({
      scene: DRAWERS[r](items, `A diagram of ${REL_NAME[r]}`),
      misconception: `Chose ${REL_NAME[r]} — that does not match the true relationship between ${items[0]}, ${items[1]} and ${items[2]}.`,
    }));

    const { options, correctOptionId } = assembleOptions(rng, { scene: correctScene }, distractors);

    const relText = REL_DESC[rel](items);
    const solutionTrace: Step[] = [
      { text: `List the three terms and decide how their sets relate: ${items[0]}, ${items[1]}, ${items[2]}.` },
      { text: relText },
      { text: `The diagram showing ${REL_NAME[rel]} matches this, so option ${correctOptionId} is correct.` },
    ];

    return {
      generatorId: this.id,
      seed: ctx.seed,
      params: params as unknown as Record<string, unknown>,
      topic: this.topic,
      subtopic: this.subtopic,
      examTags: this.examTags,
      difficulty: this.predictDifficulty(params as unknown as Record<string, unknown>),
      level: rel === "DISJOINT" || rel === "TWO_IN_ONE" ? "EASY" : rel === "CHAIN" ? "MEDIUM" : "SSC",
      estimatedTimeSec: 30,
      learningObjective: "Choose the Venn diagram that best represents the set relationship between three real-world classes.",
      prompt: `Which of the following diagrams best represents the relationship between "${items[0]}", "${items[1]}" and "${items[2]}"?`,
      options,
      correctOptionId,
      solutionTrace,
      explanation: `${relText} Among the four diagrams, only option ${correctOptionId} depicts ${REL_NAME[rel]}, so it is the best representation. The other options show relationships that are not true for these three terms.`,
      shortcut: `Fix each pair in turn: are they entirely separate, is one wholly inside the other, or do they merely share some members? The pattern of "inside", "separate" and "overlap" across the three pairs pins down the single correct diagram.`,
      alternativeMethod: `Eliminate: cross out any diagram that puts two terms fully inside/overlapping when they are actually separate (or vice-versa). Usually only one survives.`,
      logicSignature: this.diversityConfig?.extractLogicSignature(params as unknown as Record<string, unknown>) ?? "",
      structuralHash: structuralHash({ g: "nv.venn.represent", items, rel }),
      a11yDescription: `Venn diagram best-representation puzzle for the terms ${items[0]}, ${items[1]} and ${items[2]}. The correct relationship is: ${relText} Choose the option drawn as ${REL_NAME[rel]}.`,
    };
  },

  predictDifficulty(params: Record<string, unknown>): number {
    const p = params as unknown as VennParams;
    // Disjoint / two-in-one are easiest; overlap relationships are the trickiest.
    const byRel: Record<Relationship, number> = {
      DISJOINT: -0.9,
      TWO_IN_ONE: -0.4,
      CHAIN: 0.1,
      OVERLAP_ALL: 0.7,
      ONE_OVERLAPS_TWO: 0.9,
    };
    return byRel[p.rel];
  },
  diversityConfig: {
    extractLogicSignature: (params: Record<string, unknown>) => {
      const p = params as unknown as { rel: string };
      return `venn-represent:rel=${p.rel}`;
    },
    historySize: 200,
    maxRetries: 10,
    similarityThreshold: 1.0,
  },
};

registerGenerator(vennRepresentGenerator);
