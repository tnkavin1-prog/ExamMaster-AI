// ============================================================================
// CPRI GA Rule-Based Quiz Engine — DB schema mapper
// Converts a generated CpriGaQuestion into a Prisma CPRIQuestion create payload.
// Zero migration: reuses existing columns. archetype/topic/sourceSentence are
// packed into sourceReference as JSON. Difficulty 'CPRI_Standard' -> 'MEDIUM'.
// ============================================================================

import type { CpriGaQuestion, OptionLetter } from "./types";

const OPTION_KEYS: OptionLetter[] = ["A", "B", "C", "D"];

const ENGINE = "cpri-ga-rule-based-v1";

/** Map archetype -> CPRIQuestion.questionType. */
export function archetypeToQuestionType(archetype: CpriGaQuestion["archetype"]): string {
  return archetype === "MULTI_STATEMENT_SCHEME" ? "STATEMENT_BASED" : "MCQ";
}

export interface DbCpriQuestionPayload {
  knowledgePointId: string;
  text: string;
  options: string[];
  correctOptionIndex: number;
  explanation: string;
  questionType: string;
  difficulty: string;
  sourceType: string;
  sourceReference: string;
  cpriRelevance: number;
  qualityScore: number;
  verificationStatus: string;
}

/**
 * Map an engine question to a CPRIQuestion create payload.
 * `knowledgePointId` is required (CPRIQuestion.knowledgePointId is non-nullable).
 */
export function mapToDbCpriQuestion(
  q: CpriGaQuestion,
  knowledgePointId: string,
): DbCpriQuestionPayload {
  const options = OPTION_KEYS.map((k) => q.options[k]);
  const correctOptionIndex = OPTION_KEYS.indexOf(q.correctAnswer);

  return {
    knowledgePointId,
    text: q.question,
    options,
    correctOptionIndex,
    explanation: q.explanation,
    questionType: archetypeToQuestionType(q.archetype),
    difficulty: "MEDIUM",
    sourceType: "ORIGINAL", // Zod enum-safe (see cpri-admin.ts); provenance lives in sourceReference
    sourceReference: JSON.stringify({
      engine: ENGINE,
      archetype: q.archetype,
      topic: q.topic,
      sourceSentence: q.sourceSentence,
    }),
    cpriRelevance: 4,
    qualityScore: 90,
    verificationStatus: "VERIFIED",
  };
}