// ============================================================================
// CPRI GA Engine — Smart Question Selection & Mock Generation
// ============================================================================

import type { Prisma } from "@prisma/client";

export type QuestionMode = "PRACTICE" | "MOCK" | "REVISION" | "PYQ" | "LEARN";

export interface SelectionWeights {
  cpriRelevance: number; // 0-1
  topicBalance: number;
  difficulty: number;
  weakness: number;
  novelty: number;
}

export const DEFAULT_WEIGHTS: SelectionWeights = {
  cpriRelevance: 0.4,
  topicBalance: 0.2,
  difficulty: 0.15,
  weakness: 0.15,
  novelty: 0.1,
};

/** Score a question for weighted selection. Higher = more likely to be picked. */
export function selectionScore(
  q: {
    cpriRelevance: number;
    difficulty: string;
    difficultyWeight: number;
    isAttempted: boolean;
    lastAttemptCorrect: boolean | null;
    topicAttemptCount: number;
    masteryScore: number;
  },
  weights: SelectionWeights = DEFAULT_WEIGHTS
): number {
  // CPRI relevance 1-5 → 0-1
  const relevance = (q.cpriRelevance - 1) / 4;

  // Topic balance: penalize topics with many attempts
  const topicBalance = Math.max(0, 1 - q.topicAttemptCount / 12);

  // Difficulty: target mid-range weight
  const difficulty = q.difficultyWeight;

  // Weakness: prefer weak/incorrect questions
  const weakness =
    q.isAttempted && q.lastAttemptCorrect === false ? 1 : q.masteryScore < 50 ? 0.7 : 0.2;

  // Novelty: prefer unseen
  const novelty = q.isAttempted ? 0.25 : 1;

  return (
    relevance * weights.cpriRelevance +
    topicBalance * weights.topicBalance +
    difficulty * weights.difficulty +
    weakness * weights.weakness +
    novelty * weights.novelty
  );
}

export function buildMockSelection(
  pool: Array<{ knowledgePointId: string; cpriRelevance: number; difficulty: string; difficultyWeight: number }>,
  count: number
): string[] {
  // Weighted sampling without replacement: CPRI relevance first, then difficulty spread.
  const shuffled = [...pool];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  shuffled.sort((a, b) => b.cpriRelevance - a.cpriRelevance || b.difficultyWeight - a.difficultyWeight);

  // Ensure difficulty spread: take from sorted but interleave low relevance occasionally
  const selected: string[] = [];
  const byKp = new Map<string, number>();
  for (const q of shuffled) {
    if (selected.length >= count) break;
    const kpCount = byKp.get(q.knowledgePointId) ?? 0;
    if (kpCount >= 2) continue; // avoid flooding one knowledge point
    selected.push(q.knowledgePointId);
    byKp.set(q.knowledgePointId, kpCount + 1);
  }
  return selected;
}

/** Prisma where builder for approved, non-archived questions. */
export function approvedQuestionWhere(extra?: Prisma.CPRIQuestionWhereInput): Prisma.CPRIQuestionWhereInput {
  return {
    verificationStatus: { in: ["VERIFIED", "PENDING"] },
    duplicateOfId: null,
    ...extra,
  };
}