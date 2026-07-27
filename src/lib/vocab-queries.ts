import { prisma } from "@/lib/prisma";

export interface VocabFilter {
  userId: string;
  subjectId?: string;
  dueOnly?: boolean;
}

/**
 * Fetch vocabulary words. When `dueOnly`, returns words whose nextReviewAt has
 * passed, ordered so the most-failed words come first (timesWrong desc), then
 * soonest due. Otherwise returns all words newest-first.
 */
export async function getVocabWords(filter: VocabFilter) {
  const where: {
    userId: string;
    subjectId?: string;
    nextReviewAt?: { lte: Date };
  } = { userId: filter.userId };
  if (filter.subjectId) where.subjectId = filter.subjectId;

  if (filter.dueOnly) {
    where.nextReviewAt = { lte: new Date() };
    return prisma.vocabularyWord.findMany({
      where,
      orderBy: [{ timesWrong: "desc" }, { nextReviewAt: "asc" }],
    });
  }

  return prisma.vocabularyWord.findMany({
    where,
    orderBy: { createdAt: "desc" },
  });
}

/** Counts for the vocabulary dashboard. */
export async function getVocabStats(userId: string) {
  const now = new Date();
  const [total, due, mastered, learning] = await Promise.all([
    prisma.vocabularyWord.count({ where: { userId } }),
    prisma.vocabularyWord.count({ where: { userId, nextReviewAt: { lte: now } } }),
    prisma.vocabularyWord.count({ where: { userId, repetitions: { gte: 3 } } }),
    prisma.vocabularyWord.count({ where: { userId, repetitions: { gte: 1, lt: 3 } } }),
  ]);
  return { total, due, mastered, learning };
}
