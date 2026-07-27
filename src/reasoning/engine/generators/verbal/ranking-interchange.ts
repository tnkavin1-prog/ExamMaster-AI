// ============================================================================
// Verbal Ranking — Position Interchange (SSC pattern).
// ----------------------------------------------------------------------------
// A and B swap positions. Find new rank / total persons.
// ============================================================================

import { registerGenerator } from "../../registry";
import { structuralHash } from "../../core/canonical";
import { assembleOptions, numericDistractors } from "../util";
import type { GenContext, Generator, QuestionInstance, Step } from "../../types";

const EXAM_TAGS = ["SSC CGL", "SSC CHSL", "SSC CPO", "SSC MTS", "RRB NTPC", "RRB Group D", "IBPS PO", "IBPS Clerk", "CPRI", "State PSC"];

const PERSONS = ["A", "B", "C", "D", "E", "F", "G", "H", "P", "Q", "R", "S"];

function toPlain(obj: unknown): Record<string, unknown> {
  return JSON.parse(JSON.stringify(obj));
}

function computeStructuralHash(generatorId: string, params: Record<string, unknown>, topic: string, subtopic: string, difficulty: number): string {
  return structuralHash({ g: generatorId, p: params, t: topic, s: subtopic, d: difficulty.toFixed(2) });
}

function generateRankInterchange(rng: GenContext["rng"]): {
  params: Record<string, unknown>;
  question: string;
  answer: number | string;
  trace: Step[];
} {
  const total = rng.int(10, 30);
  const personA = rng.pick(PERSONS);
  const personB = rng.pick(PERSONS.filter(p => p !== personA));
  const posA = rng.int(1, total - 1);
  const posB = rng.int(posA + 1, total);

  const questionType = rng.pick(["new_pos_A", "new_pos_B", "total_persons", "persons_between"] as const);

  let question = "";
  let answer: number | string = 0;
  let trace: Step[] = [];

  trace.push({ text: `Total persons: ${total}. ${personA} is at position ${posA} from top. ${personB} is at position ${posB} from top.` });
  trace.push({ text: `After interchange, ${personA} moves to position ${posB}, ${personB} moves to position ${posA}.` });

  switch (questionType) {
    case "new_pos_A":
      answer = posB;
      question = `${personA} and ${personB} interchange positions. What is the new position of ${personA} from the top?`;
      trace.push({ text: `${personA} was at ${posA}, now at ${posB}.` });
      break;
    case "new_pos_B":
      answer = posA;
      question = `${personA} and ${personB} interchange positions. What is the new position of ${personB} from the top?`;
      trace.push({ text: `${personB} was at ${posB}, now at ${posA}.` });
      break;
    case "total_persons":
      // Given: A at posA from top, B at posB from bottom. After swap, A is at posX from top.
      const posA_from_top = rng.int(1, 15);
      const posB_from_bottom = rng.int(1, 15);
      const newPosA = posB_from_bottom; // After swap, A takes B's position from bottom
      const total_calc = posA_from_top + posB_from_bottom - 1;
      answer = total_calc;
      question = `${personA} is ${posA_from_top}th from top and ${personB} is ${posB_from_bottom}th from bottom. They interchange. ${personA} becomes ${newPosA}th from top. How many persons in total?`;
      trace = [
        { text: `${personA} at ${posA_from_top} from top. ${personB} at ${posB_from_bottom} from bottom.` },
        { text: `Total = (pos of A from top) + (pos of B from bottom) - 1 = ${posA_from_top} + ${posB_from_bottom} - 1 = ${total_calc}.` },
        { text: `After swap, ${personA} takes ${personB}'s position → ${newPosA}th from top.` },
      ];
      break;
    case "persons_between":
      const between = Math.abs(posA - posB) - 1;
      answer = between;
      question = `After interchange, how many persons are between ${personA} and ${personB}?`;
      trace.push({ text: `Before: ${Math.abs(posA - posB) - 1} persons between them. After swap, same distance.` });
      trace.push({ text: `Still ${between} persons between them.` });
      break;
  }

  return {
    params: { total, personA, personB, posA, posB, questionType },
    question,
    answer,
    trace,
  };
}

export const rankInterchangeGenerator: Generator = {
  id: "v.ranking.interchange",
  topic: "Ranking",
  subtopic: "Position Interchange",
  examTags: EXAM_TAGS,
  generate(ctx: GenContext): QuestionInstance {
    const { rng } = ctx;
    const { params, question, answer, trace } = generateRankInterchange(rng);

    const ansNum = typeof answer === "number" ? answer : parseInt(String(answer));
    const distractors = numericDistractors(rng, ansNum, 3, [
      { value: ansNum + 1, misconception: "Off by one" },
      { value: ansNum - 1, misconception: "Off by one" },
      { value: (params.total as number) - ansNum + 1, misconception: "Counted from bottom instead of top" },
      { value: ansNum + 2, misconception: "Added extra" },
      { value: ansNum - 2, misconception: "Subtracted extra" },
    ]);

    const { options, correctOptionId } = assembleOptions(rng, { text: String(answer) }, distractors);
    const difficulty = this.predictDifficulty(params);
    const logicSig = this.diversityConfig?.extractLogicSignature(params) ?? "";

    return {
      generatorId: this.id,
      seed: ctx.seed,
      params,
      topic: this.topic,
      subtopic: this.subtopic,
      examTags: this.examTags,
      difficulty,
      level: difficulty < 0 ? "EASY" : difficulty < 0.7 ? "MEDIUM" : "HARD",
      estimatedTimeSec: 45,
      learningObjective: "Solve ranking problems where two persons interchange positions, finding new ranks or total count.",
      prompt: question,
      options,
      correctOptionId,
      solutionTrace: trace,
      explanation: trace.map(t => t.text).join(" "),
      shortcut: "Total = rank from top + rank from bottom - 1. After swap, each takes the other's position.",
      alternativeMethod: "Draw line of positions. Mark A and B. Swap mentally. Count.",
      structuralHash: computeStructuralHash(this.id, params, this.topic, this.subtopic, difficulty),
      a11yDescription: `Ranking interchange. Total ${params.total} persons. ${params.personA} at ${params.posA}, ${params.personB} at ${params.posB}. Swap. ${params.questionType}.`,
      logicSignature: logicSig,
      diversityAttempt: 0,
    };
  },
  predictDifficulty(params: Record<string, unknown>): number {
    const p = params as { total: number; questionType: string };
    let b = -0.5;
    b += (p.total - 10) * 0.02;
    if (p.questionType === "total_persons") b += 0.3;
    return Math.max(-1, Math.min(1, b));
  },
  diversityConfig: {
    extractLogicSignature: (params: Record<string, unknown>) => {
      const p = params as { total: number; questionType: string };
      return `ranking:interchange:total=${p.total}:qtype=${p.questionType}`;
    },
    historySize: 200,
    maxRetries: 10,
    similarityThreshold: 1.0,
  },
};

registerGenerator(rankInterchangeGenerator);