// ============================================================================
// Verbal Blood Relations — Puzzle Format (SSC pattern).
// ----------------------------------------------------------------------------
// Build family graph from textual clues, then query relationship.
// ============================================================================

import { registerGenerator } from "../../registry";
import { structuralHash } from "../../core/canonical";
import { assembleOptions, stringDistractors } from "../util";
import type { GenContext, Generator, QuestionInstance, Step } from "../../types";

const EXAM_TAGS = ["SSC CGL", "SSC CHSL", "SSC CPO", "SSC MTS", "RRB NTPC", "RRB Group D", "IBPS PO", "IBPS Clerk", "CPRI", "State PSC"];

const MALE_NAMES = ["Arun", "Bharat", "Chetan", "Deepak", "Eswar", "Farhan", "Ganesh", "Harish", "Imran", "Jagdish"];
const FEMALE_NAMES = ["Anita", "Bhavna", "Chitra", "Divya", "Esha", "Falguni", "Geeta", "Hema", "Indira", "Jaya"];

type Gender = "M" | "F";

interface Person {
  name: string;
  gender: Gender;
}

interface Clue {
  text: string;
  a: string;
  b: string;
  rel: string; // relationship of A to B
}

const RELATIONS = [
  "father", "mother", "son", "daughter", "brother", "sister",
  "grandfather", "grandmother", "grandson", "granddaughter",
  "uncle", "aunt", "nephew", "niece", "cousin",
  "husband", "wife",
];

function toPlain(obj: unknown): Record<string, unknown> {
  return JSON.parse(JSON.stringify(obj));
}

function computeStructuralHash(generatorId: string, params: Record<string, unknown>, topic: string, subtopic: string, difficulty: number): string {
  return structuralHash({ g: generatorId, p: params, t: topic, s: subtopic, d: difficulty.toFixed(2) });
}

// Simple family graph builder
function buildFamilyFromClues(clues: Clue[]): Map<string, Person> {
  const people = new Map<string, Person>();
  
  for (const clue of clues) {
    if (!people.has(clue.a)) {
      people.set(clue.a, { name: clue.a, gender: RELATIONS.includes(clue.rel) ? getGenderFromRel(clue.rel) : "M" });
    }
    if (!people.has(clue.b)) {
      people.set(clue.b, { name: clue.b, gender: "M" });
    }
  }
  return people;
}

function getGenderFromRel(rel: string): Gender {
  const maleRels = ["father", "son", "brother", "grandfather", "grandson", "uncle", "nephew", "husband"];
  return maleRels.includes(rel) ? "M" : "F";
}

const maleRels = ["father", "son", "brother", "grandfather", "grandson", "uncle", "nephew", "husband"];

// Templates for puzzle clues
const PUZZLE_TEMPLATES = [
  // 3-generation family
  {
    clues: (names: string[]) => [
      { a: names[0], b: names[1], rel: "father", text: `${names[0]} is the father of ${names[1]}.` },
      { a: names[1], b: names[2], rel: "mother", text: `${names[1]} is the mother of ${names[2]}.` },
      { a: names[3], b: names[1], rel: "husband", text: `${names[3]} is the husband of ${names[1]}.` },
      { a: names[4], b: names[2], rel: "brother", text: `${names[4]} is the brother of ${names[2]}.` },
    ],
    query: (names: string[]) => ({ x: names[3], y: names[4], expected: "uncle" }),
  },
  {
    clues: (names: string[]) => [
      { a: names[0], b: names[1], rel: "mother", text: `${names[0]} is the mother of ${names[1]}.` },
      { a: names[1], b: names[2], rel: "daughter", text: `${names[1]} is the daughter of ${names[2]}.` },
      { a: names[3], b: names[2], rel: "wife", text: `${names[3]} is the wife of ${names[2]}.` },
      { a: names[4], b: names[1], rel: "sister", text: `${names[4]} is the sister of ${names[1]}.` },
    ],
    query: (names: string[]) => ({ x: names[3], y: names[4], expected: "aunt" }),
  },
  {
    clues: (names: string[]) => [
      { a: names[0], b: names[1], rel: "father", text: `${names[0]} is the father of ${names[1]}.` },
      { a: names[0], b: names[2], rel: "father", text: `${names[0]} is the father of ${names[2]}.` },
      { a: names[3], b: names[1], rel: "wife", text: `${names[3]} is the wife of ${names[1]}.` },
      { a: names[4], b: names[2], rel: "husband", text: `${names[4]} is the husband of ${names[2]}.` },
    ],
    query: (names: string[]) => ({ x: names[3], y: names[4], expected: "sister-in-law" }),
  },
  {
    clues: (names: string[]) => [
      { a: names[0], b: names[1], rel: "grandfather", text: `${names[0]} is the grandfather of ${names[1]}.` },
      { a: names[2], b: names[1], rel: "mother", text: `${names[2]} is the mother of ${names[1]}.` },
      { a: names[3], b: names[2], rel: "daughter", text: `${names[3]} is the daughter of ${names[2]}.` },
    ],
    query: (names: string[]) => ({ x: names[0], y: names[3], expected: "grandfather" }),
  },
  {
    clues: (names: string[]) => [
      { a: names[0], b: names[1], rel: "brother", text: `${names[0]} is the brother of ${names[1]}.` },
      { a: names[1], b: names[2], rel: "father", text: `${names[1]} is the father of ${names[2]}.` },
      { a: names[3], b: names[0], rel: "son", text: `${names[3]} is the son of ${names[0]}.` },
    ],
    query: (names: string[]) => ({ x: names[3], y: names[2], expected: "cousin" }),
  },
];

function generateBloodPuzzle(rng: GenContext["rng"]): {
  params: Record<string, unknown>;
  question: string;
  answer: string;
  trace: Step[];
} {
  const template = rng.pick(PUZZLE_TEMPLATES);
  const selectedNames = rng.sample([...MALE_NAMES, ...FEMALE_NAMES], 5);
  const clues = template.clues(selectedNames);
  const { x, y, expected } = template.query(selectedNames);

  const clueTexts = clues.map(c => c.text);
  const question = `${clueTexts.join(" ")} How is ${x} related to ${y}?`;

  const trace: Step[] = [
    { text: `Given clues: ${clueTexts.join(" ")}` },
    { text: `Build family tree from clues. Identify genders from relationship words.` },
    { text: `Trace path from ${x} to ${y}.` },
    { text: `${x} is the ${expected} of ${y}.` },
  ];

  return {
    params: { clues: clueTexts, x, y, expected },
    question,
    answer: expected,
    trace,
  };
}

export const bloodPuzzleGenerator: Generator = {
  id: "v.blood.puzzle",
  topic: "Blood Relations",
  subtopic: "Puzzle Format",
  examTags: EXAM_TAGS,
  generate(ctx: GenContext): QuestionInstance {
    const { rng } = ctx;
    const { params, question, answer, trace } = generateBloodPuzzle(rng);

    const distractors = stringDistractors(rng, answer, 3, [
      { value: RELATIONS.filter(r => r !== answer)[0], misconception: "Wrong generation" },
      { value: RELATIONS.filter(r => r !== answer)[1], misconception: "Wrong branch" },
      { value: RELATIONS.filter(r => r !== answer)[2], misconception: "Gender flip" },
      { value: RELATIONS.filter(r => r !== answer)[3], misconception: "In-law confusion" },
    ]);

    const { options, correctOptionId } = assembleOptions(rng, { text: answer }, distractors);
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
      estimatedTimeSec: 90,
      learningObjective: "Build family tree from textual clues and determine precise relationship between two persons.",
      prompt: question,
      options,
      correctOptionId,
      solutionTrace: trace,
      explanation: trace.map(t => t.text).join(" "),
      shortcut: "Draw tree: top=oldest. Squares=male, circles=female. Double line=marriage. Read path.",
      alternativeMethod: "Use symbols: → = parent of, = = married to. Chain clues to locate both persons.",
      structuralHash: computeStructuralHash(this.id, params, this.topic, this.subtopic, difficulty),
      a11yDescription: `Blood relation puzzle. ${(params.clues as string[])?.length} clues. How is ${params.x} related to ${params.y}?`,
      logicSignature: logicSig,
      diversityAttempt: 0,
    };
  },
  predictDifficulty(params: Record<string, unknown>): number {
    const p = params as { clues: string[]; expected: string };
    let b = 0.3;
    if (["cousin", "sister-in-law", "uncle", "aunt"].includes(p.expected)) b += 0.3;
    return Math.max(-0.5, Math.min(1.5, b));
  },
  diversityConfig: {
    extractLogicSignature: (params: Record<string, unknown>) => {
      const p = params as { expected: string };
      return `blood:puzzle:expected=${p.expected}`;
    },
    historySize: 200,
    maxRetries: 10,
    similarityThreshold: 1.0,
  },
};

registerGenerator(bloodPuzzleGenerator);