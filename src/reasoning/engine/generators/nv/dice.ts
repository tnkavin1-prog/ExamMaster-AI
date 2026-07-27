import { registerGenerator } from "../../registry";
import { structuralHash } from "../../core/canonical";
import { pt } from "../../core/geometry";
import type { GenContext, Generator, QuestionInstance, Step } from "../../types";
import type { Scene, SceneNode } from "../../scene/types";
import { assembleOptions } from "../util";

const SIZE = 110;

const G = [0.26, 0.5, 0.74];
const P = (cx: number, cy: number) => pt(SIZE * cx, SIZE * cy);
const PIPS: Record<number, [number, number][]> = {
  1: [[G[1], G[1]]],
  2: [[G[0], G[0]], [G[2], G[2]]],
  3: [[G[0], G[0]], [G[1], G[1]], [G[2], G[2]]],
  4: [[G[0], G[0]], [G[2], G[0]], [G[0], G[2]], [G[2], G[2]]],
  5: [[G[0], G[0]], [G[2], G[0]], [G[1], G[1]], [G[0], G[2]], [G[2], G[2]]],
  6: [[G[0], G[0]], [G[2], G[0]], [G[0], G[1]], [G[2], G[1]], [G[0], G[2]], [G[2], G[2]]],
};

function dieFace(value: number, label: string): Scene {
  const nodes: SceneNode[] = [
    { kind: "rect", x: 6, y: 6, w: SIZE - 12, h: SIZE - 12, rx: 14, style: { stroke: "ink", strokeWidth: 2.5, fill: "fill" } },
  ];
  for (const [cx, cy] of PIPS[value]) {
    const c = P(cx, cy);
    nodes.push({ kind: "circle", c, r: 9, style: { fill: "ink", stroke: "none" } });
  }
  return { width: SIZE, height: SIZE, nodes, label };
}

function twoDiceScene(v1: number, v2: number, label: string): Scene {
  const gap = 14;
  const totalW = 2 * SIZE + gap;
  const d1 = dieFace(v1, "");
  const d2 = dieFace(v2, "");
  const nodes: SceneNode[] = [];

  const offsetX = (totalW - 2 * SIZE - gap) / 2;
  for (const n of d1.nodes) {
    if (n.kind === "rect") {
      nodes.push({ ...n, x: (n as any).x + offsetX });
    } else if (n.kind === "circle") {
      nodes.push({ ...n, c: pt((n as any).c.x + offsetX, (n as any).c.y) });
    }
  }
  for (const n of d2.nodes) {
    if (n.kind === "rect") {
      nodes.push({ ...n, x: (n as any).x + offsetX + SIZE + gap });
    } else if (n.kind === "circle") {
      nodes.push({ ...n, c: pt((n as any).c.x + offsetX + SIZE + gap, (n as any).c.y) });
    }
  }
  return { width: totalW, height: SIZE, nodes, label };
}

type DiceMode = "single" | "two-dice";

export const diceOppositeGenerator: Generator = {
  id: "nv.dice.opposite",
  topic: "Cubes & Dice",
  subtopic: "Opposite Face",
  examTags: ["SSC CGL", "SSC CHSL", "SSC CPO", "RRB NTPC", "RRB Group D", "CPRI"],

  generate(ctx: GenContext): QuestionInstance {
    const { rng } = ctx;
    const mode: DiceMode = rng.weighted(["single", "two-dice"], [3, 2]);

    if (mode === "two-dice") {
      const commonFace = rng.pick([1, 2, 3, 4, 5, 6]);
      const shown1 = rng.pick([1, 2, 3, 4, 5, 6].filter(n => n !== commonFace));
      const answer = 7 - commonFace;
      const others = [1, 2, 3, 4, 5, 6].filter(n => n !== commonFace && n !== answer);
      const picked = rng.sample(others, 3);
      const distractors = picked.map(n => ({
        scene: dieFace(n, `Die face showing ${n}`),
        misconception: "Not the face opposite the common face"
      }));

      const distractorsFinal = rng.bool(0.5) && !picked.includes(commonFace)
        ? [{ scene: dieFace(commonFace, `Die face showing ${commonFace}`), misconception: "That face is visible, not opposite" }, ...distractors.slice(0, 2)]
        : distractors;

      const { options, correctOptionId } = assembleOptions(
        rng,
        { scene: dieFace(answer, `Die face showing ${answer}`) },
        distractorsFinal,
      );

      const trace: Step[] = [
        { text: `The common face (${commonFace}) appears on both dice, so the visible faces are around it.` },
        { text: `On a standard die opposite faces sum to 7.` },
        { text: `So the face opposite ${commonFace} is 7 − ${commonFace} = ${answer}.` },
      ];

      return {
        generatorId: this.id,
        seed: ctx.seed,
        params: { shown1, shown2: commonFace, answer, mode },
        topic: this.topic,
        subtopic: this.subtopic,
        examTags: this.examTags,
        difficulty: -0.8,
        level: "EASY",
        estimatedTimeSec: 30,
        learningObjective: "Apply the standard-die opposite-face rule in a multi-dice context.",
        prompt: "Two dice share a common face as shown. What face is opposite that common face?",
        stem: twoDiceScene(shown1, commonFace, `Two dice — first shows ${shown1}, second shows ${commonFace}`),
        options,
        correctOptionId,
        solutionTrace: trace,
        explanation: `The common face (${commonFace}) appears on both dice. On a standard die opposite faces sum to 7, so the opposite face is 7 − ${commonFace} = ${answer}.`,
        shortcut: `Opposite faces always sum to 7: ${commonFace} → ${answer}.`,
        logicSignature: this.diversityConfig?.extractLogicSignature({ mode, commonFace, answer }) ?? "",
        diversityAttempt: 0,
        structuralHash: structuralHash({ g: this.id, mode, commonFace }),
        a11yDescription: `Dice puzzle. Two standard dice are shown. Find the face opposite the common face that appears on both dice.`,
      };
    }

    const shown = rng.int(1, 6);
    const answer = 7 - shown;
    const others = [1, 2, 3, 4, 5, 6].filter((n) => n !== shown && n !== answer);
    const picked = rng.sample(others, 3);
    const why: Record<number, string> = {
      [shown]: "Chose the visible face itself, not its opposite",
    };
    const distractors = picked.map((n) => ({
      scene: dieFace(n, `Die face showing ${n}`),
      misconception: n === shown ? why[shown] : `Off by a face — opposite faces must sum to 7`,
    }));
    const distractorsFinal =
      rng.bool(0.5) && !picked.includes(shown)
        ? [{ scene: dieFace(shown, `Die face showing ${shown}`), misconception: why[shown] }, ...distractors.slice(0, 2)]
        : distractors;

    const { options, correctOptionId } = assembleOptions(
      rng,
      { scene: dieFace(answer, `Die face showing ${answer}`) },
      distractorsFinal,
    );

    const trace: Step[] = [
      { text: `On a standard die the numbers on opposite faces always add up to 7.` },
      { text: `The face shown has ${shown} pips.` },
      { text: `So the opposite face has 7 − ${shown} = ${answer} pips.` },
    ];

    const params = { shown, answer, mode };
    return {
      generatorId: this.id,
      seed: ctx.seed,
      params,
      topic: this.topic,
      subtopic: this.subtopic,
      examTags: this.examTags,
      difficulty: this.predictDifficulty(params),
      level: "EASY",
      estimatedTimeSec: 20,
      learningObjective: "Apply the standard-die rule that opposite faces sum to 7.",
      prompt: "A standard die shows the face below. Which face is on the opposite side?",
      stem: dieFace(shown, `A die showing the ${shown} face`),
      options,
      correctOptionId,
      solutionTrace: trace,
      explanation: `On a standard die opposite faces sum to 7 (1–6, 2–5, 3–4). The visible face is ${shown}, so the opposite face is 7 − ${shown} = ${answer}.`,
      shortcut: `Just compute 7 minus the visible number — that is always the opposite face on a normal die.`,
      alternativeMethod: `Memorise the three opposite pairs: 1↔6, 2↔5, 3↔4.`,
      logicSignature: this.diversityConfig?.extractLogicSignature({ mode, shown, answer }) ?? "",
      diversityAttempt: 0,
      structuralHash: structuralHash({ g: this.id, mode, shown }),
      a11yDescription: `Dice puzzle. A standard die shows a face with ${shown} pips. Choose the die face on the opposite side (opposite faces sum to 7, so the answer has ${answer} pips).`,
    };
  },

  predictDifficulty(): number {
    return -1.2;
  },
  diversityConfig: {
    extractLogicSignature: (params: Record<string, unknown>) => {
      const p = params as { mode: string; shown?: number; commonFace?: number };
      return `dice:mode=${p.mode}:face=${p.shown ?? p.commonFace}`;
    },
    historySize: 200,
    maxRetries: 10,
    similarityThreshold: 1.0,
  },
};

registerGenerator(diceOppositeGenerator);
