// ============================================================================
// Verbal Alphabet Test — Position Based (SSC pattern).
// ----------------------------------------------------------------------------
// Nth from left/right, reverse nth, middle letter, letters between.
// ============================================================================

import { registerGenerator } from "../../registry";
import { structuralHash } from "../../core/canonical";
import { assembleOptions, numericDistractors, stringDistractors } from "../util";
import type { GenContext, Generator, QuestionInstance, Step } from "../../types";

const EXAM_TAGS = ["SSC CGL", "SSC CHSL", "SSC CPO", "SSC MTS", "RRB NTPC", "RRB Group D", "IBPS PO", "IBPS Clerk", "CPRI", "State PSC"];

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

function toPlain(obj: unknown): Record<string, unknown> {
  return JSON.parse(JSON.stringify(obj));
}

function computeStructuralHash(generatorId: string, params: Record<string, unknown>, topic: string, subtopic: string, difficulty: number): string {
  return structuralHash({ g: generatorId, p: params, t: topic, s: subtopic, d: difficulty.toFixed(2) });
}

function generateAlphabetPosition(rng: GenContext["rng"]): {
  params: Record<string, unknown>;
  question: string;
  answer: string | number;
  trace: Step[];
} {
  const questionType = rng.pick(["nth_from_left", "nth_from_right", "reverse_nth", "middle_letter", "letters_between"] as const);
  let question = "";
  let answer: string | number = 0;
  const trace: Step[] = [];

  if (questionType === "nth_from_left") {
    const n = rng.int(1, 26);
    const letter = ALPHABET[n - 1];
    answer = letter;
    question = `Which letter is ${n}${n===1?'st':n===2?'nd':n===3?'rd':'th'} from the left in the English alphabet?`;
    trace.push({ text: `A=1, B=2, ... Z=26. ${n}th from left = ${letter}.` });
  } else if (questionType === "nth_from_right") {
    const n = rng.int(1, 26);
    const letter = ALPHABET[26 - n];
    answer = letter;
    question = `Which letter is ${n}${n===1?'st':n===2?'nd':n===3?'rd':'th'} from the right in the English alphabet?`;
    trace.push({ text: `From right: Z=1, Y=2... ${n}th from right = ${letter}.` });
  } else if (questionType === "reverse_nth") {
    const n = rng.int(1, 26);
    const letter = ALPHABET[n - 1];
    const revLetter = ALPHABET[26 - n];
    answer = revLetter;
    question = `If the alphabet is written in reverse order (Z to A), which letter is at the ${n}${n===1?'st':n===2?'nd':n===3?'rd':'th'} position?`;
    trace.push({ text: `Reverse: Z=1, Y=2... ${n}th = ${revLetter}.` });
  } else if (questionType === "middle_letter") {
    const start = rng.int(0, 20);
    const end = rng.int(start + 2, 25);
    const len = end - start + 1;
    if (len % 2 === 0) return generateAlphabetPosition(rng);
    const midIdx = start + Math.floor(len / 2);
    const midLetter = ALPHABET[midIdx];
    answer = midLetter;
    question = `What is the middle letter between ${ALPHABET[start]} and ${ALPHABET[end]} (inclusive)?`;
    trace.push({ text: `Letters: ${ALPHABET.slice(start, end + 1)}. Count: ${len}. Middle: ${midLetter}.` });
  } else { // letters_between
    const l1 = rng.int(0, 20);
    const l2 = rng.int(l1 + 2, 25);
    const between = l2 - l1 - 1;
    answer = between;
    question = `How many letters are there between ${ALPHABET[l1]} and ${ALPHABET[l2]} in the English alphabet?`;
    trace.push({ text: `${ALPHABET[l1]} (pos ${l1+1}), ${ALPHABET[l2]} (pos ${l2+1}). Between: ${l2} - ${l1} - 1 = ${between}.` });
  }

  return {
    params: { questionType },
    question,
    answer,
    trace,
  };
}

export const alphabetPositionGenerator: Generator = {
  id: "v.alphabet.position",
  topic: "Alphabet Test",
  subtopic: "Position/Reverse/Middle",
  examTags: EXAM_TAGS,
  generate(ctx: GenContext): QuestionInstance {
    const { rng } = ctx;
    const { params, question, answer, trace } = generateAlphabetPosition(rng);

    const distractors = stringDistractors(rng, String(answer), 3, [
      { value: ALPHABET[rng.int(0, 25)], misconception: "Random letter" },
      { value: String(rng.int(1, 26)), misconception: "Random position" },
      { value: ALPHABET[rng.int(0, 25)], misconception: "Another random letter" },
      { value: String(rng.int(1, 26)), misconception: "Another random position" },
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
      level: "EASY",
      estimatedTimeSec: 30,
      learningObjective: "Find nth letter from left/right, reverse position, middle letter, or count letters between two given letters.",
      prompt: question,
      options,
      correctOptionId,
      solutionTrace: trace,
      explanation: `English alphabet: A=1, B=2, ... Z=26. ` + trace.map(t => t.text).join(" "),
      shortcut: "A=1...Z=26. From right: 27-n. Reverse: 27-n. Middle: (pos1+pos2)/2. Between: pos2-pos1-1.",
      alternativeMethod: "Write A-Z with numbers. Count visually.",
      structuralHash: computeStructuralHash(this.id, params, this.topic, this.subtopic, difficulty),
      a11yDescription: `Alphabet position test. ${question}`,
      logicSignature: logicSig,
      diversityAttempt: 0,
    };
  },
  predictDifficulty(params: Record<string, unknown>): number {
    return -0.5;
  },
  diversityConfig: {
    extractLogicSignature: (params: Record<string, unknown>) => {
      return `alphabet:position:${(params as { questionType: string }).questionType}`;
    },
    historySize: 200,
    maxRetries: 10,
    similarityThreshold: 1.0,
  },
};

registerGenerator(alphabetPositionGenerator);