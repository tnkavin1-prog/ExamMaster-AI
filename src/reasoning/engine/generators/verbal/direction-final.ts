// ============================================================================
// Verbal direction sense — FINAL FACING DIRECTION after a chain of turns.
// ----------------------------------------------------------------------------
// A person starts facing a random cardinal direction and makes a sequence of
// relative turns ("turns left/right/around", optionally after walking some
// distance). We track the heading exactly by rotating it (left = −90°,
// right = +90°, around = 180°) and ask the FINAL direction faced. A second
// variant asks the direction of the destination from the start using the net
// displacement resolved onto the 8-point compass. Both are computed exactly, so
// every instance is provably correct. Distractors are other compass directions
// (opposite / adjacent), which are the classic near-miss errors.
//
// This is deliberately DIFFERENT from v.direction.distance (shortest distance):
// here the answer is a compass direction, not a length.
// ============================================================================

import { registerGenerator } from "../../registry";
import { structuralHash } from "../../core/canonical";
import { assembleOptions, stringDistractors } from "../util";
import type { GenContext, Generator, QuestionInstance, Step } from "../../types";

const EXAM_TAGS = ["SSC CGL", "SSC CHSL", "SSC CPO", "RRB NTPC", "RRB Group D", "CPRI", "State PSC"];

// 4-point compass, clockwise. Rotating right = +1 step (×90°), left = −1 step.
const CARDINALS = ["North", "East", "South", "West"] as const;
type Cardinal = (typeof CARDINALS)[number];

// 8-point compass, clockwise from North. Used for destination bearing.
const COMPASS8 = ["North", "North-East", "East", "South-East", "South", "South-West", "West", "North-West"] as const;

const mod = (n: number, m: number): number => ((n % m) + m) % m;

// --- turn model --------------------------------------------------------------
// Each turn rotates the 4-point heading index by a signed number of 90° steps.
type Turn = { kind: "left" | "right" | "around"; steps: number; phrase: string };

function makeTurn(kind: Turn["kind"]): Turn {
  switch (kind) {
    case "left":
      return { kind, steps: -1, phrase: "turns to the left" };
    case "right":
      return { kind, steps: +1, phrase: "turns to the right" };
    case "around":
      return { kind, steps: +2, phrase: "turns around (about-turn)" };
  }
}

// Resolve a heading index into unit displacement (dx = East+, dy = North+).
function headingDelta(headingIdx: number): { dx: number; dy: number } {
  switch (mod(headingIdx, 4)) {
    case 0:
      return { dx: 0, dy: 1 }; // North
    case 1:
      return { dx: 1, dy: 0 }; // East
    case 2:
      return { dx: 0, dy: -1 }; // South
    default:
      return { dx: -1, dy: 0 }; // West
  }
}

// Map a net displacement to the 8-point compass direction (exact for the axis /
// perfect-diagonal cases this generator produces).
function bearing8(dx: number, dy: number): (typeof COMPASS8)[number] {
  const ns = dy > 0 ? "North" : dy < 0 ? "South" : "";
  const ew = dx > 0 ? "East" : dx < 0 ? "West" : "";
  if (ns && ew) return `${ns}-${ew}` as (typeof COMPASS8)[number];
  return (ns || ew) as (typeof COMPASS8)[number];
}

// The opposite direction on the compass (index + half the ring).
function opposite<T extends string>(dir: T, ring: readonly T[]): T {
  const i = ring.indexOf(dir);
  return ring[mod(i + ring.length / 2, ring.length)];
}

export const directionFinalGenerator: Generator = {
  id: "v.direction.final",
  topic: "Direction Sense",
  subtopic: "Final Direction",
  examTags: EXAM_TAGS,
  generate(ctx: GenContext): QuestionInstance {
    const { rng } = ctx;

    // Two provable variants; final FACING direction is the primary (weighted).
    const askDestination = rng.bool(0.35);

    // Start facing a random cardinal.
    const startIdx = rng.int(0, 3);
    const startDir: Cardinal = CARDINALS[startIdx];

    // Build 2–4 turns, each optionally preceded by a walk of some distance.
    const nTurns = rng.int(2, 4);
    const turns: Turn[] = [];
    for (let i = 0; i < nTurns; i++) {
      turns.push(makeTurn(rng.pick(["left", "right", "around"] as const)));
    }

    // Track heading and (for destination) net displacement segment by segment.
    // A segment is a walk of `dist` in the CURRENT heading; a turn changes the
    // heading for the NEXT walk. We always start with a walk, then alternate
    // turn → walk, so every heading contributes a leg to the path.
    let headingIdx = startIdx;
    let dx = 0;
    let dy = 0;
    const segments: string[] = [];

    // First leg: walk in the starting direction.
    const firstDist = rng.int(2, 9);
    {
      const d = headingDelta(headingIdx);
      dx += d.dx * firstDist;
      dy += d.dy * firstDist;
      segments.push(`walks ${firstDist} m ${startDir}`);
    }

    // Each turn, then a walk in the new heading.
    for (const t of turns) {
      headingIdx = mod(headingIdx + t.steps, 4);
      const dist = rng.int(2, 9);
      const d = headingDelta(headingIdx);
      dx += d.dx * dist;
      dy += d.dy * dist;
      segments.push(`${t.phrase} and walks ${dist} m`);
    }

    const finalDir: Cardinal = CARDINALS[headingIdx];
    const destDir = bearing8(dx, dy);

    const walkText = segments.join(", ");

    // ---- assemble depending on variant ------------------------------------
    let answer: string;
    let promptQuestion: string;
    let candidates: Array<{ value: string; misconception: string }>;
    let learningObjective: string;
    let explanation: string;
    let trace: Step[];

    if (askDestination) {
      answer = destDir;
      promptQuestion = "In which direction is the person's final position from the starting point?";
      learningObjective = "Resolve a turning walk into net displacement and name the destination's compass direction.";
      const opp = opposite(destDir, COMPASS8);
      const ai = COMPASS8.indexOf(destDir);
      candidates = [
        { value: opp, misconception: "Reversed the net displacement (swapped start and destination)" },
        { value: COMPASS8[mod(ai + 1, 8)], misconception: "Off by one point on the compass (adjacent direction)" },
        { value: COMPASS8[mod(ai - 1, 8)], misconception: "Off by one point on the compass (adjacent direction)" },
        { value: COMPASS8[mod(ai + 2, 8)], misconception: "Rotated the bearing by 90° (mixed up the axes)" },
        { value: COMPASS8[mod(ai - 2, 8)], misconception: "Rotated the bearing by 90° (mixed up the axes)" },
        { value: finalDir, misconception: "Gave the final facing direction instead of the destination bearing" },
      ];
      explanation = `Resolving the walk onto axes gives a net displacement of ${Math.abs(dx)} m ${dx >= 0 ? "East" : "West"} and ${Math.abs(dy)} m ${dy >= 0 ? "North" : "South"}. That destination lies to the ${destDir} of the start.`;
      trace = [
        { text: `Start facing ${startDir}. Track each leg as movement on two axes (East–West and North–South).` },
        { text: `After all the turns and walks, the net East–West shift is ${Math.abs(dx)} m ${dx >= 0 ? "East" : "West"} and the net North–South shift is ${Math.abs(dy)} m ${dy >= 0 ? "North" : "South"}.` },
        { text: `Combining these, the end point is to the ${destDir} of the starting point.` },
      ];
    } else {
      answer = finalDir;
      promptQuestion = "In which direction is the person facing at the end?";
      learningObjective = "Track a heading through a sequence of relative turns (left/right/about-turn) to find the final facing direction.";
      const ci = CARDINALS.indexOf(finalDir);
      candidates = [
        { value: opposite(finalDir, CARDINALS), misconception: "Confused left and right on every turn (ended facing the opposite way)" },
        { value: CARDINALS[mod(ci + 1, 4)], misconception: "Made one extra right turn (90° too far clockwise)" },
        { value: CARDINALS[mod(ci - 1, 4)], misconception: "Made one extra left turn (90° too far anticlockwise)" },
      ];
      explanation = `Starting from ${startDir} and applying each turn (left = −90°, right = +90°, about-turn = 180°) in order leaves the person facing ${finalDir}.`;
      const turnList = turns.map((t) => (t.kind === "left" ? "left (−90°)" : t.kind === "right" ? "right (+90°)" : "around (180°)")).join(", then ");
      trace = [
        { text: `Begin with the starting heading: ${startDir}. Walking does not change the heading — only turns do.` },
        { text: `Apply the turns in order — ${turnList} — rotating the heading each time (clockwise for right, anticlockwise for left).` },
        { text: `After all ${turns.length} turn(s), the heading points ${finalDir}, so that is the direction faced at the end.` },
      ];
    }

    const distractors = stringDistractors(rng, answer, 3, candidates);
    const { options, correctOptionId } = assembleOptions(rng, { text: answer }, distractors);

    const params = {
      startDir,
      turns: turns.map((t) => t.kind),
      finalDir,
      destDir,
      dx,
      dy,
      askDestination,
      walkText,
    };

    const prompt = `A person is facing ${startDir}. The person ${walkText}. ${promptQuestion}`;

    return {
      generatorId: this.id,
      seed: ctx.seed,
      params,
      topic: this.topic,
      subtopic: this.subtopic,
      examTags: this.examTags,
      difficulty: this.predictDifficulty(params),
      level: askDestination ? "MEDIUM" : nTurns >= 4 ? "MEDIUM" : "EASY",
      estimatedTimeSec: askDestination ? 55 : 40,
      learningObjective,
      prompt,
      options,
      correctOptionId,
      solutionTrace: trace,
      explanation,
      shortcut: `Draw a small compass and rotate an arrow: quarter-turn right = clockwise, quarter-turn left = anticlockwise, about-turn = flip. The arrow's final direction is the answer.`,
      alternativeMethod: `Number the four directions clockwise (N=0, E=1, S=2, W=3). Add +1 for each right turn, −1 for each left, +2 for an about-turn, take the result mod 4, and read off the direction.`,
      structuralHash: structuralHash({ g: this.id, startDir, turns: params.turns, finalDir, destDir, askDestination }),
      a11yDescription: `Direction sense question. A person starts facing ${startDir}, then ${walkText}. ${promptQuestion}`,
      logicSignature: this.diversityConfig?.extractLogicSignature(params as unknown as Record<string, unknown>) ?? "",
    };
  },
  predictDifficulty(params: Record<string, unknown>): number {
    const turns = (params as { turns?: unknown[] }).turns ?? [];
    const askDestination = Boolean((params as { askDestination?: boolean }).askDestination);
    const nTurns = Array.isArray(turns) ? turns.length : 2;
    let b = -0.5 + 0.2 * Math.max(0, nTurns - 2);
    if (askDestination) b += 0.5;
    return b;
  },
  diversityConfig: {
    extractLogicSignature: (params: Record<string, unknown>) => {
      return `direction:final:askDestination=${params.askDestination}:startDir=${params.startDir}`;
    },
    historySize: 200,
    maxRetries: 10,
    similarityThreshold: 1.0,
  },
};

registerGenerator(directionFinalGenerator);
