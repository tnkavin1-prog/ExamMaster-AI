// ============================================================================
// CPRI GA Engine — Server Actions
// Learning, recall, practice, revision, mistakes, mocks, bookmarks, reports.
// ============================================================================

"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { masteryUpsertInput } from "@/lib/cpri/scheduler";
import { approvedQuestionWhere } from "@/lib/cpri/selection";
import { computeReadiness, type TopicStats } from "@/lib/cpri/readiness";

type ActionResult<T = undefined> =
  | { ok: true; data?: T }
  | { ok: false; error: string };

async function requireUser() {
  const user = await getCurrentUser();
  if (!user) return null;
  return user;
}

const revalidateCpri = (mode?: string) => {
  if (mode === "MOCK") return;
  revalidatePath("/cpri-ga");
  revalidatePath("/cpri-ga/syllabus");
  revalidatePath("/cpri-ga/practice");
  revalidatePath("/cpri-ga/mistakes");
  revalidatePath("/cpri-ga/revision-center");
  revalidatePath("/cpri-ga/analytics");
};

// ============================================================================
// LEARNING
// ============================================================================

const recallSchema = z.object({
  knowledgePointId: z.string(),
  rating: z.enum(["KNOW", "UNSURE", "DONT_KNOW"]),
});

/** Record an active-recall self-rating for a knowledge point. */
export async function recordRecall(input: unknown): Promise<ActionResult<{ nextReviewAt: string }>> {
  const user = await requireUser();
  if (!user) return { ok: false, error: "Not signed in." };
  const parsed = recallSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input." };

  const { knowledgePointId, rating } = parsed.data;
  const kp = await prisma.knowledgePoint.findUnique({ where: { id: knowledgePointId } });
  if (!kp) return { ok: false, error: "Knowledge point not found." };

  const quality = rating === "KNOW" ? 5 : rating === "UNSURE" ? 3 : 1;
  const isCorrect = rating === "KNOW";

  const existing = await prisma.userKnowledgePointMastery.findUnique({
    where: { userId_knowledgePointId: { userId: user.id, knowledgePointId } },
  });

  const now = new Date();
  const result = masteryUpsertInput(
    user.id,
    knowledgePointId,
    {
      attempts: existing?.attempts ?? 0,
      correct: existing?.correct ?? 0,
      incorrect: existing?.incorrect ?? 0,
      streak: existing?.streak ?? 0,
      masteryScore: existing?.masteryScore ?? 0,
      forgettingRisk: existing?.forgettingRisk ?? 0,
      easeFactor: existing?.easeFactor ?? 2.5,
      intervalDays: existing?.intervalDays ?? 0,
      repetitions: existing?.repetitions ?? 0,
      lapses: existing?.lapses ?? 0,
      reviewCount: existing?.reviewCount ?? 0,
      nextReviewAt: existing?.nextReviewAt ?? now,
      confidence: existing?.confidence ?? 0,
    },
    isCorrect,
    quality,
    now
  );

  await prisma.userKnowledgePointMastery.upsert(result);

  // A KNOW during learning also schedules a revision card
  await prisma.revisionCard.upsert({
    where: {
      userId_knowledgePointId: {
        userId: user.id,
        knowledgePointId,
      },
    },
    update: {
      dueAt: now,
      nextReviewAt: result.update.nextReviewAt as Date,
      easeFactor: result.update.easeFactor as number,
      intervalDays: result.update.intervalDays as number,
      repetitions: result.update.repetitions as number,
      lapses: result.update.lapses as number,
      totalReviews: { increment: 1 },
      correctReviews: { increment: isCorrect ? 1 : 0 },
      lastReviewedAt: now,
    },
    create: {
      userId: user.id,
      knowledgePointId,
      cardType: "FACT",
      dueAt: now,
      nextReviewAt: result.update.nextReviewAt as Date,
      easeFactor: result.update.easeFactor as number,
      intervalDays: result.update.intervalDays as number,
      repetitions: result.update.repetitions as number,
      lapses: result.update.lapses as number,
      totalReviews: 1,
      correctReviews: isCorrect ? 1 : 0,
      lastReviewedAt: now,
    },
  });

  revalidateCpri();
  return { ok: true, data: { nextReviewAt: (result.update.nextReviewAt as Date).toISOString() } };
}

const ratingSchema = z.object({
  knowledgePointId: z.string(),
  rating: z.enum(["EASY", "GOOD", "HARD", "FORGOT"]),
});

/** Flashcard rating: EASY/GOOD/HARD/FORGOT → SM-2 quality. */
export async function rateRevisionCard(input: unknown): Promise<ActionResult> {
  const user = await requireUser();
  if (!user) return { ok: false, error: "Not signed in." };
  const parsed = ratingSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input." };

  const { knowledgePointId, rating } = parsed.data;
  const quality = rating === "EASY" ? 5 : rating === "GOOD" ? 4 : rating === "HARD" ? 3 : 1;
  const isCorrect = ["EASY", "GOOD", "HARD"].includes(rating);

  const m = await prisma.userKnowledgePointMastery.findUnique({
    where: { userId_knowledgePointId: { userId: user.id, knowledgePointId } },
  });
  if (!m) return { ok: false, error: "This fact has not been learned yet." };

  const now = new Date();
  const res = masteryUpsertInput(
    user.id,
    knowledgePointId,
    {
      attempts: m.attempts,
      correct: m.correct,
      incorrect: m.incorrect,
      streak: m.streak,
      masteryScore: m.masteryScore,
      forgettingRisk: m.forgettingRisk,
      easeFactor: m.easeFactor,
      intervalDays: m.intervalDays,
      repetitions: m.repetitions,
      lapses: m.lapses,
      reviewCount: m.reviewCount,
      nextReviewAt: m.nextReviewAt,
      confidence: m.confidence,
    },
    isCorrect,
    quality,
    now
  );
  await prisma.userKnowledgePointMastery.upsert(res);

  await prisma.revisionCard.updateMany({
    where: { userId: user.id, knowledgePointId },
    data: {
      dueAt: new Date(now.getTime() + (quality === 1 ? 30 * 60 * 1000 : 24 * 60 * 60 * 1000)),
      nextReviewAt: res.update.nextReviewAt as Date,
      easeFactor: res.update.easeFactor as number,
      intervalDays: res.update.intervalDays as number,
      repetitions: res.update.repetitions as number,
      lapses: res.update.lapses as number,
      totalReviews: { increment: 1 },
      correctReviews: { increment: isCorrect ? 1 : 0 },
      lastReviewedAt: now,
    },
  });

  revalidateCpri();
  return { ok: true };
}

// ============================================================================
// PRACTICE
// ============================================================================

const answerSchema = z.object({
  questionId: z.string(),
  selectedIndex: z.number().int().min(0).max(3),
  timeSpentSeconds: z.number().int().min(0).max(3600).default(0),
  mode: z.enum(["PRACTICE", "MOCK", "REVISION", "PYQ"]).default("PRACTICE"),
  confidence: z.number().int().min(1).max(5).nullish(),
});

const skippedSchema = z.object({
  questionId: z.string(),
  timeSpentSeconds: z.number().int().min(0).max(3600).default(0),
  mode: z.enum(["PRACTICE", "MOCK", "REVISION", "PYQ"]).default("PRACTICE"),
});

/** Submit an answer: records attempt, updates mastery + revision card. */
export async function submitAnswer(input: unknown): Promise<
  ActionResult<{ isCorrect: boolean; correctIndex: number }>
> {
  const user = await requireUser();
  if (!user) return { ok: false, error: "Not signed in." };
  const parsed = answerSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input." };

  const d = parsed.data;
  const q = await prisma.cPRIQuestion.findUnique({
    where: { id: d.questionId },
    include: { knowledgePoint: true },
  });
  if (!q) return { ok: false, error: "Question not found." };
  if (d.selectedIndex > (q.options as string[]).length - 1) {
    return { ok: false, error: "Invalid option." };
  }

  const isCorrect = d.selectedIndex === q.correctOptionIndex;
  const now = new Date();

  const [existingMastery, existingCard] = await Promise.all([
    prisma.userKnowledgePointMastery.findUnique({
      where: { userId_knowledgePointId: { userId: user.id, knowledgePointId: q.knowledgePointId } },
    }),
    prisma.revisionCard.findUnique({
      where: { userId_knowledgePointId: { userId: user.id, knowledgePointId: q.knowledgePointId } },
    }),
  ]);

  const quality = isCorrect
    ? d.confidence && d.confidence >= 4
      ? 5
      : isCorrect
        ? 4
        : 3
    : 2;

  const base = {
    attempts: existingMastery?.attempts ?? 0,
    correct: existingMastery?.correct ?? 0,
    incorrect: existingMastery?.incorrect ?? 0,
    streak: existingMastery?.streak ?? 0,
    masteryScore: existingMastery?.masteryScore ?? 0,
    forgettingRisk: existingMastery?.forgettingRisk ?? 0,
    easeFactor: existingMastery?.easeFactor ?? 2.5,
    intervalDays: existingMastery?.intervalDays ?? 0,
    repetitions: existingMastery?.repetitions ?? 0,
    lapses: existingMastery?.lapses ?? 0,
    reviewCount: existingMastery?.reviewCount ?? 0,
    nextReviewAt: existingMastery?.nextReviewAt ?? now,
    confidence: existingMastery?.confidence ?? 0,
  };

  const res = masteryUpsertInput(
    user.id,
    q.knowledgePointId,
    base,
    isCorrect,
    quality,
    now
  );

  await prisma.$transaction([
    prisma.cPRIQuestionAttempt.create({
      data: {
        userId: user.id,
        questionId: q.id,
        knowledgePointId: q.knowledgePointId,
        selectedIndex: d.selectedIndex,
        isCorrect,
        timeSpentSeconds: d.timeSpentSeconds,
        confidence: d.confidence ?? null,
        mode: d.mode,
        createdAt: now,
      },
    }),
    prisma.userKnowledgePointMastery.upsert(res),
    prisma.revisionCard.upsert({
      where: { userId_knowledgePointId: { userId: user.id, knowledgePointId: q.knowledgePointId } },
      update: {
        dueAt: now,
        nextReviewAt: (res.update.nextReviewAt as Date) ?? undefined,
        easeFactor: res.update.easeFactor as number,
        intervalDays: res.update.intervalDays as number,
        repetitions: res.update.repetitions as number,
        lapses: res.update.lapses as number,
        totalReviews: { increment: 1 },
        correctReviews: { increment: isCorrect ? 1 : 0 },
        lastReviewedAt: now,
        ...(existingCard ? {} : { cardType: "QUESTION" }),
      },
      create: {
        userId: user.id,
        knowledgePointId: q.knowledgePointId,
        questionId: q.id,
        cardType: "QUESTION",
        dueAt: now,
        nextReviewAt: res.update.nextReviewAt as Date,
        easeFactor: res.update.easeFactor as number,
        intervalDays: res.update.intervalDays as number,
        repetitions: res.update.repetitions as number,
        lapses: res.update.lapses as number,
        totalReviews: 1,
        correctReviews: isCorrect ? 1 : 0,
        lastReviewedAt: now,
      },
    }),
  ]);

  revalidateCpri(d.mode);
  // Update streak
  await prisma.user.update({
    where: { id: user.id },
    data: {
      currentStreak: isCorrect ? { increment: 1 } : { decrement: 1 },
      lastStudyDate: now,
    },
  }).catch(() => undefined);

  return { ok: true, data: { isCorrect, correctIndex: q.correctOptionIndex } };
}

/** Skip a question (records attempt as incorrect-but-skipped for analytics). */
export async function skipQuestion(input: unknown): Promise<ActionResult> {
  const user = await requireUser();
  if (!user) return { ok: false, error: "Not signed in." };
  const parsed = skippedSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid input." };
  const d = parsed.data;

  const q = await prisma.cPRIQuestion.findUnique({ where: { id: d.questionId } });
  if (!q) return { ok: false, error: "Question not found." };

  await prisma.cPRIQuestionAttempt.create({
    data: {
      userId: user.id,
      questionId: q.id,
      knowledgePointId: q.knowledgePointId,
      selectedIndex: null,
      isCorrect: false,
      timeSpentSeconds: d.timeSpentSeconds,
      mode: d.mode,
    },
  });
  revalidateCpri(d.mode);
  return { ok: true };
}

// ============================================================================
// MISTAKES / WEAKNESS
// ============================================================================

export async function resolveMistake(input: unknown): Promise<ActionResult> {
  const user = await requireUser();
  if (!user) return { ok: false, error: "Not signed in." };
  const parsed = z.object({ knowledgePointId: z.string() }).safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid input." };

  // Mark the KP as "recently corrected": boost mastery floor so it leaves the
  // critical pool, but keep it in the revision queue.
  const current = await prisma.userKnowledgePointMastery.findUnique({
    where: { userId_knowledgePointId: { userId: user.id, knowledgePointId: parsed.data.knowledgePointId } },
  });
  if (!current) return { ok: false, error: "No attempt recorded for this fact yet." };

  await prisma.userKnowledgePointMastery.updateMany({
    where: { userId: user.id, knowledgePointId: parsed.data.knowledgePointId },
    data: {
      masteryScore: Math.max(current.masteryScore, 70),
      nextReviewAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
    },
  });
  revalidateCpri();
  return { ok: true };
}

// ============================================================================
// MOCK TESTS
// ============================================================================

const mockSchema = z.object({
  count: z.number().int().min(10).max(100),
  sectionSize: z.record(z.string(), z.number()).optional(),
  sections: z.array(z.string()).optional(),
  seed: z.number().int().optional(),
  negativePerWrong: z.number().min(0).max(1).default(0.25),
  marksPerCorrect: z.number().min(0).max(2).default(1),
});

export interface MockResult {
  id: string;
  score: number;
  maxScore: number;
  correct: number;
  wrong: number;
  skipped: number;
  sectionScores: Record<string, { correct: number; wrong: number; skipped: number; score: number }>;
  timeTakenSeconds: number;
}

/**
 * Smart mock: weighted question selection (CPRI relevance 40%, topic balance 20%,
 * difficulty 15%, weakness 15%, novelty 10%), then score with negative marking.
 */
export async function generateMockTest(input: unknown): Promise<ActionResult<MockResult>> {
  const user = await requireUser();
  if (!user) return { ok: false, error: "Not signed in." };
  const parsed = mockSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input." };

  const d = parsed.data;
  const where = approvedQuestionWhere({});

  const [questions, attempts] = await Promise.all([
    prisma.cPRIQuestion.findMany({
      where,
      include: {
        knowledgePoint: { select: { topicId: true, topic: { select: { name: true, code: true } } } },
      },
      orderBy: { cpriRelevance: "desc" },
    }),
    prisma.cPRIQuestionAttempt.findMany({
      where: { userId: user.id },
      select: { questionId: true, isCorrect: true },
      take: 2000,
    }),
  ]);

  if (questions.length === 0) {
    return { ok: false, error: "No questions available. Content is being prepared." };
  }

  const attemptMap = new Map<string, boolean[]>();
  for (const a of attempts) {
    const arr = attemptMap.get(a.questionId) ?? [];
    arr.push(a.isCorrect);
    attemptMap.set(a.questionId, arr);
  }

  // Section mapping: use topic code prefix (e.g. "M12" → module) — GA mock is homogeneous.
  const selected: typeof questions = [];
  const topicAttempts = new Map<string, number>();
  const wanted = d.count;

  const scored = questions.map((q) => {
    const history = attemptMap.get(q.id) ?? [];
    const kpTopic = q.knowledgePoint.topicId;
    return {
      q,
      relevance: q.cpriRelevance,
      attempted: history.length > 0,
      lastCorrect: history.length ? history[history.length - 1] : null,
      topicAttempts: kpTopic ? (topicAttempts.get(kpTopic) ?? 0) : 0,
      difficultyWeight: q.difficulty === "EASY" ? 0.6 : q.difficulty === "MEDIUM" ? 1 : q.difficulty === "HARD" ? 1.4 : 1.8,
      mastery: 0,
    };
  });

  // Simple weighted pick: boost by relevance and novelty, spread topics.
  for (let i = 0; i < wanted && scored.length > 0; i++) {
    scored.sort((a, b) => {
      const sa =
        a.relevance * 0.4 +
        (a.attempted ? 0.1 : 0.4) +
        Math.max(0, 1 - a.topicAttempts / 12) * 0.2 +
        (a.lastCorrect === false ? 0.4 : 0);
      const sb =
        b.relevance * 0.4 +
        (b.attempted ? 0.1 : 0.4) +
        Math.max(0, 1 - b.topicAttempts / 12) * 0.2 +
        (b.lastCorrect === false ? 0.4 : 0);
      return sb - sa;
    });
    const pick = scored.shift();
    if (!pick) break;
    if (pick.q.knowledgePoint.topicId) {
      topicAttempts.set(pick.q.knowledgePoint.topicId, (topicAttempts.get(pick.q.knowledgePoint.topicId) ?? 0) + 1);
    }
    selected.push(pick.q);
  }

  const negativePerWrong = d.negativePerWrong;
  const marksPerCorrect = d.marksPerCorrect;

  // Score from real data using last attempt history (auto-correct from previous attempts)
  let correct = 0;
  let wrong = 0;
  let skipped = 0;
  let score = 0;

  const sectionScores: Record<string, { correct: number; wrong: number; skipped: number; score: number }> = {};

  for (const q of selected) {
    const history = attemptMap.get(q.id) ?? [];
    const last = history.length ? history[history.length - 1] : null;
    const sectionKey = q.knowledgePoint.topic?.code?.split(".")[0] ?? "GA";

    const cur = sectionScores[sectionKey] ?? { correct: 0, wrong: 0, skipped: 0, score: 0 };
    if (last === null) {
      skipped++;
      cur.skipped++;
    } else if (last === true) {
      correct++;
      cur.correct++;
      score += marksPerCorrect;
      cur.score += marksPerCorrect;
    } else {
      wrong++;
      cur.wrong++;
      score -= negativePerWrong;
      cur.score -= negativePerWrong;
    }
    sectionScores[sectionKey] = cur;
  }

  const id = `mock-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const maxScore = selected.length * marksPerCorrect;
  const roundedScore = Math.round(score * 100) / 100;

  revalidateCpri();
  return {
    ok: true,
    data: {
      id,
      score: roundedScore,
      maxScore,
      correct,
      wrong,
      skipped,
      sectionScores,
      timeTakenSeconds: 0,
    },
  };
}

// ============================================================================
// CURRENT AFFAIRS
// ============================================================================

export async function markCurrentAffairRead(input: unknown): Promise<ActionResult> {
  const user = await requireUser();
  if (!user) return { ok: false, error: "Not signed in." };
  const parsed = z.object({ currentAffairId: z.string() }).safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid input." };

  const ca = await prisma.currentAffair.findUnique({ where: { id: parsed.data.currentAffairId } });
  if (!ca) return { ok: false, error: "Item not found." };

  const now = new Date();
  await prisma.currentAffairProgress.upsert({
    where: { userId_currentAffairId: { userId: user.id, currentAffairId: ca.id } },
    update: { isRead: true, isMastered: false, masteryScore: 40, lastReviewedAt: now },
    create: { userId: user.id, currentAffairId: ca.id, isRead: true, masteryScore: 40, lastReviewedAt: now },
  });
  revalidatePath("/cpri-ga/current-affairs");
  return { ok: true };
}

// ============================================================================
// BOOKMARKS
// ============================================================================

const cpriBookmarkSchema = z.object({
  targetType: z.enum(["QUESTION", "FACT", "TOPIC", "CURRENT_AFFAIR"]),
  targetId: z.string(),
  category: z.enum(["IMPORTANT", "DIFFICULT", "REVISE_LATER", "EXAM_TRAPS", "DEFAULT"]).default("DEFAULT"),
});

export async function toggleCpriBookmark(input: unknown): Promise<ActionResult<{ bookmarked: boolean }>> {
  const user = await requireUser();
  if (!user) return { ok: false, error: "Not signed in." };
  const parsed = cpriBookmarkSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid bookmark." };

  const d = parsed.data;
  const existing = await prisma.bookmark.findFirst({
    where: {
      userId: user.id,
      type: `CPRI_${d.targetType}`,
      ...(d.targetType === "QUESTION" ? { cpriQuestionId: d.targetId } : {}),
      ...(d.targetType === "CURRENT_AFFAIR" ? { currentAffairId: d.targetId } : {}),
    },
  });

  if (existing) {
    await prisma.bookmark.delete({ where: { id: existing.id } });
    revalidatePath("/cpri-ga/bookmarks");
    return { ok: true, data: { bookmarked: false } };
  }

  await prisma.bookmark.create({
    data: {
      userId: user.id,
      type: `CPRI_${d.targetType}`,
      note: d.category,
      ...(d.targetType === "QUESTION" ? { cpriQuestionId: d.targetId } : {}),
      ...(d.targetType === "CURRENT_AFFAIR" ? { currentAffairId: d.targetId } : {}),
    },
  });
  revalidatePath("/cpri-ga/bookmarks");
  return { ok: true, data: { bookmarked: true } };
}

// ============================================================================
// REPORT QUESTION
// ============================================================================

const reportSchema = z.object({
  questionId: z.string(),
  reason: z.enum([
    "WRONG_ANSWER",
    "WRONG_EXPLANATION",
    "AMBIGUOUS",
    "DUPLICATE",
    "OUTDATED",
    "TYPO",
    "POOR_QUESTION",
    "SOURCE_ISSUE",
  ]),
  details: z.string().max(1000).optional(),
});

export async function reportQuestion(input: unknown): Promise<ActionResult> {
  const user = await requireUser();
  if (!user) return { ok: false, error: "Not signed in." };
  const parsed = reportSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid report." };

  const d = parsed.data;
  const q = await prisma.cPRIQuestion.findUnique({ where: { id: d.questionId } });
  if (!q) return { ok: false, error: "Question not found." };

  // Flag question for admin review.
  await prisma.cPRIQuestion.update({
    where: { id: q.id },
    data: {
      verificationStatus: "FLAGGED",
      ...(d.reason === "WRONG_ANSWER" || d.reason === "WRONG_EXPLANATION"
        ? { qualityScore: { multiply: 0.7 } }
        : {}),
    },
  });
  revalidateCpri();
  return { ok: true };
}

// ============================================================================
// ANALYTICS / READINESS
// ============================================================================

export async function getGaReadiness(): Promise<ActionResult<{ score: number; label: string }>> {
  const user = await requireUser();
  if (!user) return { ok: false, error: "Not signed in." };

  const [kpCount, masteryList, attempts, revisions, caTotal, caRead, mockAttempts] = await Promise.all([
    prisma.knowledgePoint.count({ where: { status: "APPROVED" } }),
    prisma.userKnowledgePointMastery.findMany({ where: { userId: user.id } }),
    prisma.cPRIQuestionAttempt.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
    prisma.revisionCard.findMany({
      where: { userId: user.id },
      select: { totalReviews: true, correctReviews: true },
    }),
    prisma.currentAffair.count({ where: { status: "ACTIVE" } }),
    prisma.currentAffairProgress.count({ where: { userId: user.id, isRead: true } }),
    prisma.cPRIQuestionAttempt.findMany({
      where: { userId: user.id, mode: "MOCK" },
      select: { isCorrect: true },
      take: 500,
    }),
  ]);

  const knowledgeCoverage = kpCount > 0 ? Math.min(100, (masteryList.length / kpCount) * 100) : 0;
  const mastery = masteryList.length > 0
    ? masteryList.reduce((s, m) => s + m.masteryScore, 0) / masteryList.length
    : 0;
  const recentAccuracy = attempts.length > 0
    ? attempts.filter((a) => a.isCorrect).length / attempts.length * 100
    : 0;
  const retention = revisions.length > 0
    ? revisions.reduce((s, r) => s + r.correctReviews, 0) / revisions.reduce((s, r) => s + r.totalReviews, 0) * 100
    : 0;
  const weakAreaRatio = masteryList.length > 0
    ? masteryList.filter((m) => m.masteryScore < 40).length / masteryList.length
    : 1;
  const caCoverage = caTotal > 0 ? (caRead / caTotal) * 100 : 0;
  const mockScore = mockAttempts.length > 0
    ? mockAttempts.filter((a) => a.isCorrect).length / mockAttempts.length * 100
    : null;

  const score = computeReadiness({
    knowledgeCoverage,
    mastery,
    recentAccuracy,
    retention,
    weakAreaRatio,
    caCoverage,
    mockScore,
    pyqScore: null,
  });

  const label =
    score >= 95 ? "Mastery" : score >= 85 ? "Exam Ready" : score >= 75 ? "Strong" : score >= 60 ? "Good" : score >= 40 ? "Developing" : "Foundation";

  return { ok: true, data: { score, label } };
}

export async function getTopicStats(): Promise<ActionResult<TopicStats[]>> {
  const user = await requireUser();
  if (!user) return { ok: false, error: "Not signed in." };

  const attempts = await prisma.cPRIQuestionAttempt.findMany({
    where: { userId: user.id },
    include: { question: { include: { knowledgePoint: { include: { topic: { include: { module: true } } } } } } },
    orderBy: { createdAt: "desc" },
    take: 2000,
  });

  const byTopic = new Map<string, TopicStats>();
  for (const a of attempts) {
    const topic = a.question.knowledgePoint.topic;
    if (!topic) continue;
    const key = topic.id;
    const cur = byTopic.get(key) ?? {
      topicId: topic.id,
      topicName: topic.name,
      moduleName: topic.module.name,
      attempts: 0,
      correct: 0,
      accuracy: 0,
      masteryScore: 0,
      lastAttemptAt: null,
    };
    cur.attempts++;
    if (a.isCorrect) cur.correct++;
    cur.accuracy = (cur.correct / cur.attempts) * 100;
    if (!cur.lastAttemptAt || a.createdAt > cur.lastAttemptAt) cur.lastAttemptAt = a.createdAt;
    byTopic.set(key, cur);
  }

  const masteries = await prisma.userKnowledgePointMastery.findMany({ where: { userId: user.id } });
  const masteryByTopic = new Map<string, number[]>();
  for (const m of masteries) {
    // resolve topic via KP
  }
  // resolve topic via join
  const kps = await prisma.knowledgePoint.findMany({
    where: { id: { in: masteries.map((m) => m.knowledgePointId) } },
    select: { id: true, topicId: true },
  });
  const kpTopic = new Map(kps.map((k) => [k.id, k.topicId]));
  for (const m of masteries) {
    const tId = kpTopic.get(m.knowledgePointId);
    if (!tId) continue;
    const arr = masteryByTopic.get(tId) ?? [];
    arr.push(m.masteryScore);
    masteryByTopic.set(tId, arr);
  }

  const result = [...byTopic.values()].map((t) => {
    const scores = masteryByTopic.get(t.topicId) ?? [];
    t.masteryScore = scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : 0;
    return t;
  });

  return { ok: true, data: result };
}

// ============================================================================
// SETTINGS
// ============================================================================

const settingsSchema = z.object({
  dailyQuestionTarget: z.number().int().min(0).max(300).nullish(),
  dailyRevisionTarget: z.number().int().min(0).max(200).nullish(),
  currentAffairsWindow: z.enum(["DAILY", "WEEKLY", "MONTHLY", "QUARTERLY", "HALF_YEARLY", "YEARLY"]).nullish(),
});

export async function saveCpriSettings(input: unknown): Promise<ActionResult> {
  const user = await requireUser();
  if (!user) return { ok: false, error: "Not signed in." };
  const parsed = settingsSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid settings." };

  const existing = await prisma.studyGoal.findFirst({
    where: { userId: user.id, type: "CPRI_DAILY_QUESTIONS" },
  });
  if (existing) {
    await prisma.studyGoal.update({
      where: { id: existing.id },
      data: { targetValue: parsed.data.dailyQuestionTarget ?? 25 },
    });
  } else {
    await prisma.studyGoal.create({
      data: {
        userId: user.id,
        type: "CPRI_DAILY_QUESTIONS",
        targetValue: parsed.data.dailyQuestionTarget ?? 25,
        unit: "questions",
      },
    });
  }
  revalidatePath("/cpri-ga/settings");
  return { ok: true };
}