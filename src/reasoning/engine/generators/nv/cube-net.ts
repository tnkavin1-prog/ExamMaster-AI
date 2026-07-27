// ============================================================================
// nv.cube.net — Cubes & Dice: fold a flat net into a cube, find OPPOSITE face.
// ----------------------------------------------------------------------------
// We draw a standard CROSS net of 6 squares, each carrying a distinct symbol
// (A–F or 1–6), and ask which symbol ends up OPPOSITE a given one after folding.
//
// FIXED, PROVABLE FOLD MODEL. The net occupies six slots of a cross:
//
//              [ top  ]
//     [ left ] [front ] [right]
//              [bottom]
//              [ back ]
//
// Keeping `front` as the base facing the viewer and folding the arms up:
//   * left and right fold to the two vertical sides   → left  is opposite right
//   * top folds up and bottom folds down              → top   is opposite bottom
//   * back (below bottom) wraps around to the rear     → front is opposite back
// So the three opposite pairs are ALWAYS: front↔back, top↔bottom, left↔right.
// The two faces ADJACENT to any face are the four that are NOT its opposite —
// distractors are drawn from those, so no distractor is ever the true opposite.
// Everything is a pure function of the seed — nothing is stored.
// ============================================================================

import { registerGenerator } from "../../registry";
import { structuralHash } from "../../core/canonical";
import { pt } from "../../core/geometry";
import { glyph } from "../../scene/build";
import type { GenContext, Generator, QuestionInstance, Step } from "../../types";
import type { Scene, SceneNode } from "../../scene/types";
import { assembleOptions } from "../util";

// Slot names in fold order. Opposite pairs are fixed by the fold model above.
type Slot = "top" | "left" | "front" | "right" | "bottom" | "back";
const SLOTS: Slot[] = ["top", "left", "front", "right", "bottom", "back"];

const OPPOSITE: Record<Slot, Slot> = {
  front: "back",
  back: "front",
  top: "bottom",
  bottom: "top",
  left: "right",
  right: "left",
};

// Grid positions (col,row) of each slot in the cross layout (3 cols × 4 rows).
const POS: Record<Slot, { col: number; row: number }> = {
  top: { col: 1, row: 0 },
  left: { col: 0, row: 1 },
  front: { col: 1, row: 1 },
  right: { col: 2, row: 1 },
  bottom: { col: 1, row: 2 },
  back: { col: 1, row: 3 },
};

const CELL = 44;
const PAD = 12;
const WIDTH = PAD * 2 + CELL * 3;
const HEIGHT = PAD * 2 + CELL * 4;

/** Draw the labelled cross net; `labels` maps each slot to its symbol. */
function netScene(labels: Record<Slot, string>, label: string): Scene {
  const nodes: SceneNode[] = [];
  for (const slot of SLOTS) {
    const { col, row } = POS[slot];
    const x = PAD + col * CELL;
    const y = PAD + row * CELL;
    nodes.push({
      kind: "rect",
      x,
      y,
      w: CELL,
      h: CELL,
      style: { stroke: "ink", strokeWidth: 2, fill: "fill" },
    });
    nodes.push(glyph(labels[slot], pt(x + CELL / 2, y + CELL / 2), 22, { fill: "ink", stroke: "none" }));
  }
  return { width: WIDTH, height: HEIGHT, nodes, label };
}

const SYMBOL_SETS: readonly string[][] = [
  ["A", "B", "C", "D", "E", "F"],
  ["1", "2", "3", "4", "5", "6"],
  ["P", "Q", "R", "S", "T", "U"],
];

interface NetParams {
  symbols: string[];
  /** slot → symbol assignment, so the figure is reproducible. */
  assignment: Record<Slot, string>;
  askedSlot: Slot;
  answer: string;
}

export const cubeNetGenerator: Generator = {
  id: "nv.cube.net",
  topic: "Cubes & Dice",
  subtopic: "Net Folding",

  examTags: ["SSC CGL", "SSC CHSL", "SSC CPO", "RRB NTPC", "RRB JE", "CPRI"],

  generate(ctx: GenContext): QuestionInstance {
    const { rng } = ctx;
    const symbols = rng.pick(SYMBOL_SETS);
    // Randomly assign the 6 symbols to the 6 slots.
    const shuffled = rng.shuffle(symbols);
    const assignment = {} as Record<Slot, string>;
    SLOTS.forEach((slot, i) => {
      assignment[slot] = shuffled[i];
    });

    // Pick a face to ask about; its opposite is the provable answer.
    const askedSlot = rng.pick(SLOTS);
    const answerSlot = OPPOSITE[askedSlot];
    const askedSymbol = assignment[askedSlot];
    const answer = assignment[answerSlot];

    // Distractors: symbols on faces ADJACENT to the asked face — i.e. every
    // face except the asked one and its opposite. These are never the true
    // opposite, so the item is unambiguous.
    const adjacentSlots = SLOTS.filter((s) => s !== askedSlot && s !== answerSlot);
    const pickedAdjacent = rng.sample(adjacentSlots, 3);
    const distractors = pickedAdjacent.map((s) => ({
      text: assignment[s],
      misconception: `"${assignment[s]}" is ADJACENT to "${askedSymbol}" after folding, not opposite to it`,
    }));

    const { options, correctOptionId } = assembleOptions(rng, { text: answer }, distractors);

    const trace: Step[] = [
      {
        text: `The net is a cross. Keep the centre square (front) facing you and fold the four arms up to form the cube.`,
      },
      {
        text: `Folding gives three fixed opposite pairs: front↔back, top↔bottom, and left↔right. Faces that share an edge in the net end up adjacent, never opposite.`,
      },
      {
        text: `"${askedSymbol}" sits on the ${askedSlot} face, whose opposite is the ${answerSlot} face carrying "${answer}". So "${answer}" is opposite "${askedSymbol}".`,
      },
    ];

    const params: NetParams = { symbols, assignment, askedSlot, answer };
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
      learningObjective: "Fold a cross net into a cube and identify opposite faces via the front↔back / top↔bottom / left↔right pairs.",
      prompt: `The net below folds into a cube. When folded, which symbol is on the face OPPOSITE the face marked "${askedSymbol}"?`,
      stem: netScene(assignment, `Cross net with faces ${SLOTS.map((s) => assignment[s]).join(", ")}`),
      options,
      correctOptionId,
      solutionTrace: trace,
      explanation: `Fold the cross net with the centre square (front) fixed. Opposite pairs are always front↔back, top↔bottom, left↔right. "${askedSymbol}" is on the ${askedSlot} face, so its opposite is the ${answerSlot} face, which carries "${answer}". The other choices are faces adjacent to "${askedSymbol}", not opposite it.`,
      shortcut: `In a cross net, the centre and the far end of the long arm are opposite; the two side arms are opposite each other; the top and the square just below the centre are opposite.`,
      alternativeMethod: `Rule of thumb: in a straight strip of a net, faces one apart are opposite. Skip one square along any line of the cross and you land on the opposite face.`,
      logicSignature: this.diversityConfig?.extractLogicSignature(params as unknown as Record<string, unknown>) ?? "",
      structuralHash: structuralHash({ g: this.id, assignment, askedSlot }),
      a11yDescription: `Net-folding puzzle. A cross net of six squares carries the symbols ${SLOTS.map((s) => assignment[s]).join(", ")}. When folded into a cube, choose the symbol opposite "${askedSymbol}". The answer is "${answer}".`,
    };
  },

  predictDifficulty(): number {
    return 0.3;
  },
  diversityConfig: {
    extractLogicSignature: (params: Record<string, unknown>) => {
      const p = params as { askedSlot: string; symbols: string[] };
      return `cube-net:slot=${p.askedSlot}:set=${(p.symbols ?? [])[0] ?? "?"}`;
    },
    historySize: 200,
    maxRetries: 10,
    similarityThreshold: 1.0,
  },
};

registerGenerator(cubeNetGenerator);
