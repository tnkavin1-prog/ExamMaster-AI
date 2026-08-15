/**
 * Dashboard / analytics queries for the recall system (Recall 2.0).
 *
 * Every query is scoped by userId. Queries are bounded: user states, source
 * links, and bank rows are scanned once and grouped in JS; the analytics
 * event scan is limited to a 90-day window; the cycle read is O(1).
 * Cluster counts are scoped to the user's own bank via question links
 * (a cluster belonging only to another user's sources is never counted).
 */
import type { PrismaClient } from "@prisma/client";
import { prisma as defaultPrisma } from "@/lib/prisma";
import { deriveState } from "./scheduler";
import { cycleCompletionPct } from "./cycle";

const ANALYTICS_EVENT_WINDOW_DAYS = 90;

export interface CycleProgress {
  cycleNumber: number | null;
  subject: string;
  totalEligible: number;
  seenCount: number;
  remaining: number;
  pct: number;
  status: "ACTIVE" | "COMPLETED" | null;
}

export interface DayCoveragePoint {
  cohortDay: number;
  imported: number;
  verified: number;
  recalled: number;
  cumulativeImported: number;
  cumulativeVerified: number;
  cumulativeRecalled: number;
}

export interface SubjectCoverage {
  subject: string; // canonical subject or "Uncategorized" for null
  total: number;
  verified: number;
  recalled: number;
}

export interface RecallDashboard {
  bank: {
    total: number;
    unseen: number;
    due: number;
    overdue: number;
    weak: number;
    mastered: number;
    important: number;
    needsReview: number;
    needsVerification: number;
  };
  coverage: { recalledAtLeastOnce: number; coveragePct: number };
  cycle: CycleProgress | null;
  dayCoverage: DayCoveragePoint[];
  subjectCoverage: SubjectCoverage[];
  dueTomorrow: number;
  dueThisWeek: number;
  concepts: { available: number; reviewed: number; needingAttention: number };
  recentSession: {
    mode: string | null;
    completedAt: Date | null;
    correct: number;
    total: number;
    skipped: number;
  } | null;
}

function startOfDay(d = new Date()): Date {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

/** Shared bank scan: user's sources → links → questions (+ states), JS-grouped. */
async function loadBank(db: PrismaClient, userId: string) {
  const sources = await db.questionSource.findMany({
    where: { userId },
    select: { id: true, cohortDay: true, subject: true },
  });
  const sourceIds = sources.map((s) => s.id);

  const links = sourceIds.length > 0
    ? await db.questionSourceLink.findMany({
        where: { sourceId: { in: sourceIds } },
        select: { questionId: true, sourceId: true, source: { select: { cohortDay: true, subject: true } } },
      })
    : [];

  const [states, questions, cycle] = await Promise.all([
    db.userQuestionState.findMany({ where: { userId } }),
    sourceIds.length > 0
      ? db.recallQuestion.findMany({
          where: { id: { in: [...new Set(links.map((l) => l.questionId))] } },
          select: { id: true, verificationStatus: true, importanceScore: true },
        })
      : Promise.resolve([]),
    db.recallCycle.findFirst({
      where: { userId, subject: "ALL" },
      orderBy: { cycleNumber: "desc" },
    }),
  ]);

  return { sources, sourceIds, links, states, questions, cycle };
}

export async function getRecallDashboard(
  userId: string,
  db: PrismaClient = defaultPrisma,
): Promise<RecallDashboard> {
  const now = new Date();
  const todayStart = startOfDay(now);
  const tomorrowStart = new Date(todayStart);
  tomorrowStart.setDate(tomorrowStart.getDate() + 1);
  const weekStart = new Date(todayStart);
  weekStart.setDate(weekStart.getDate() + 7);

  const { sources, sourceIds, links, states, questions, cycle } = await loadBank(db, userId);
  const questionById = new Map(questions.map((q) => [q.id, q]));
  const stateByQuestion = new Map(states.map((s) => [s.questionId, s]));
  const bankTotal = new Set(links.map((l) => l.questionId)).size;

  let unseen = 0;
  let due = 0;
  let overdue = 0;
  let weak = 0;
  let mastered = 0;
  let recalledAtLeastOnce = 0;
  let dueTomorrow = 0;
  let dueThisWeek = 0;
  let important = 0;
  let needsReview = 0;
  let needsVerification = 0;

  for (const s of states) {
    const state = deriveState(s);
    if (state === "UNSEEN") unseen += 1;
    if (state === "DUE") due += 1;
    if (state === "OVERDUE") overdue += 1;
    if (s.timesSeen > 0 && s.timesCorrect / s.timesSeen < 0.6) weak += 1;
    if (state === "MASTERED") mastered += 1;
    if (s.timesSeen > 0) recalledAtLeastOnce += 1;
    const dueAt = s.nextDueAt.getTime();
    if (dueAt >= tomorrowStart.getTime() && dueAt <= weekStart.getTime()) dueTomorrow += 1;
    if (dueAt > todayStart.getTime() && dueAt <= weekStart.getTime()) dueThisWeek += 1;
  }

  // Questions never touched have no state row (states are created lazily on
  // first answer), so unseen = bank − recalled.
  unseen = Math.max(unseen, bankTotal - recalledAtLeastOnce);

  for (const q of questions) {
    if (q.importanceScore >= 70) important += 1;
    if (q.verificationStatus === "NEEDS_REVIEW") needsReview += 1;
    if (q.verificationStatus === "NEEDS_VERIFICATION") needsVerification += 1;
  }

  // Day coverage: group links by cohort day, count distinct questions.
  const byDay = new Map<number, Set<string>>();
  const verifiedByDay = new Map<number, Set<string>>();
  const recalledByDay = new Map<number, Set<string>>();
  for (const l of links) {
    const day = l.source.cohortDay;
    if (!byDay.has(day)) byDay.set(day, new Set());
    if (!verifiedByDay.has(day)) verifiedByDay.set(day, new Set());
    if (!recalledByDay.has(day)) recalledByDay.set(day, new Set());
    byDay.get(day)!.add(l.questionId);
    const q = questionById.get(l.questionId);
    if (q?.verificationStatus === "VERIFIED") verifiedByDay.get(day)!.add(l.questionId);
    if (stateByQuestion.get(l.questionId)?.timesSeen && stateByQuestion.get(l.questionId)!.timesSeen > 0) {
      recalledByDay.get(day)!.add(l.questionId);
    }
  }
  const days = [...byDay.keys()].sort((a, b) => a - b);
  let cumImported = 0;
  let cumVerified = 0;
  let cumRecalled = 0;
  const dayCoverage: DayCoveragePoint[] = days.map((day) => {
    cumImported += byDay.get(day)!.size;
    cumVerified += verifiedByDay.get(day)!.size;
    cumRecalled += recalledByDay.get(day)!.size;
    return {
      cohortDay: day,
      imported: byDay.get(day)!.size,
      verified: verifiedByDay.get(day)!.size,
      recalled: recalledByDay.get(day)!.size,
      cumulativeImported: cumImported,
      cumulativeVerified: cumVerified,
      cumulativeRecalled: cumRecalled,
    };
  });

  // Subject coverage: per-source subject bucket, distinct questions per bucket.
  const bySubject = new Map<string, { total: Set<string>; verified: Set<string>; recalled: Set<string> }>();
  for (const l of links) {
    const key = l.source.subject ?? "Uncategorized";
    if (!bySubject.has(key)) bySubject.set(key, { total: new Set(), verified: new Set(), recalled: new Set() });
    const b = bySubject.get(key)!;
    b.total.add(l.questionId);
    const q = questionById.get(l.questionId);
    const st = stateByQuestion.get(l.questionId);
    if (q?.verificationStatus === "VERIFIED") b.verified.add(l.questionId);
    if (st && st.timesSeen > 0) b.recalled.add(l.questionId);
  }
  const subjectCoverage: SubjectCoverage[] = [...bySubject.entries()].map(([subject, b]) => ({
    subject,
    total: b.total.size,
    verified: b.verified.size,
    recalled: b.recalled.size,
  }));

  const coveragePct =
    bankTotal > 0 ? Math.round((recalledAtLeastOnce / bankTotal) * 1000) / 10 : 0;

  const [availableClusters, reviewedConcepts, recentSession] = await Promise.all([
    db.questionCluster.count({
      where: { questions: { some: { sources: { some: { sourceId: { in: sourceIds } } } } } },
    }),
    db.questionCluster.count({
      where: {
        questions: {
          some: {
            sources: { some: { sourceId: { in: sourceIds } } },
            userStates: { some: { userId, timesSeen: { gt: 0 } } },
          },
        },
      },
    }),
    db.recallQuizSession.findFirst({
      where: { userId, status: "COMPLETED" },
      orderBy: { completedAt: "desc" },
      select: { mode: true, completedAt: true, correctCount: true, quizSize: true, skippedCount: true },
    }),
  ]);

  return {
    bank: {
      total: bankTotal,
      unseen,
      due,
      overdue,
      weak,
      mastered,
      important,
      needsReview,
      needsVerification,
    },
    coverage: { recalledAtLeastOnce, coveragePct },
    cycle: cycle
      ? {
          cycleNumber: cycle.cycleNumber,
          subject: cycle.subject,
          totalEligible: cycle.totalEligible,
          seenCount: cycle.seenCount,
          remaining: Math.max(0, cycle.totalEligible - cycle.seenCount),
          pct: cycleCompletionPct(cycle),
          status: cycle.status as "ACTIVE" | "COMPLETED",
        }
      : null,
    dayCoverage,
    subjectCoverage,
    dueTomorrow,
    dueThisWeek,
    concepts: {
      available: availableClusters,
      reviewed: reviewedConcepts,
      needingAttention: Math.max(0, availableClusters - reviewedConcepts),
    },
    recentSession: recentSession
      ? {
          mode: recentSession.mode,
          completedAt: recentSession.completedAt,
          correct: recentSession.correctCount,
          total: recentSession.quizSize,
          skipped: recentSession.skippedCount,
        }
      : null,
  };
}

export interface RecallAnalytics {
  totalSources: number;
  totalQuestions: number;
  questionsSeen: number;
  questionsUnseen: number;
  questionsDue: number;
  questionsOverdue: number;
  questionsMastered: number;
  weakQuestions: number;
  important: number;
  needsReview: number;
  needsVerification: number;
  accuracy: number;
  coveragePct: number;
  learnedToday: number;
  dueTomorrow: number;
  dueThisWeek: number;
  sessionsCompleted: number;
  totalEvents: number; // within the 90-day analytics window
  avgResponseTimeMs: number;
  conceptCoverage: { available: number; reviewed: number; needingAttention: number };
  recentSessions: {
    id: string;
    mode: string;
    quizSize: number;
    correctCount: number;
    incorrectCount: number;
    skippedCount: number;
    completedAt: Date | null;
  }[];
}

export async function getRecallAnalytics(
  userId: string,
  db: PrismaClient = defaultPrisma,
): Promise<RecallAnalytics> {
  const now = new Date();
  const todayStart = startOfDay(now);
  const windowStart = new Date(now.getTime() - ANALYTICS_EVENT_WINDOW_DAYS * 86400000);
  const tomorrowStart = new Date(todayStart);
  tomorrowStart.setDate(tomorrowStart.getDate() + 1);
  const weekStart = new Date(todayStart);
  weekStart.setDate(weekStart.getDate() + 7);

  const { sources, sourceIds, links, states, questions } = await loadBank(db, userId);

  const [sessionsCompleted, events, recentSessions, availableClusters, reviewedConcepts] =
    await Promise.all([
      db.recallQuizSession.count({ where: { userId, status: "COMPLETED" } }),
      db.questionRecallEvent.findMany({
        where: { userId, presentedAt: { gte: windowStart }, answeredAt: { not: null } },
        select: { isCorrect: true, skipped: true, responseTimeMs: true },
      }),
      db.recallQuizSession.findMany({
        where: { userId, status: "COMPLETED" },
        orderBy: { completedAt: "desc" },
        take: 15,
        select: {
          id: true, mode: true, quizSize: true, correctCount: true,
          incorrectCount: true, skippedCount: true, completedAt: true,
        },
      }),
      db.questionCluster.count({
        where: { questions: { some: { sources: { some: { sourceId: { in: sourceIds } } } } } },
      }),
      db.questionCluster.count({
        where: {
          questions: {
            some: {
              sources: { some: { sourceId: { in: sourceIds } } },
              userStates: { some: { userId, timesSeen: { gt: 0 } } },
            },
          },
        },
      }),
    ]);

  const totalQuestions = new Set(links.map((l) => l.questionId)).size;
  const stateByQuestion = new Map(states.map((s) => [s.questionId, s]));

  let questionsSeen = 0;
  let questionsDue = 0;
  let questionsOverdue = 0;
  let questionsMastered = 0;
  let weakQuestions = 0;
  let recalledAtLeastOnce = 0;
  let dueTomorrow = 0;
  let dueThisWeek = 0;
  for (const s of states) {
    const state = deriveState(s);
    if (s.timesSeen > 0) {
      questionsSeen += 1;
      recalledAtLeastOnce += 1;
    }
    if (state === "DUE") questionsDue += 1;
    if (state === "OVERDUE") questionsOverdue += 1;
    if (state === "MASTERED") questionsMastered += 1;
    if (s.timesSeen > 0 && s.timesCorrect / s.timesSeen < 0.6) weakQuestions += 1;
    const dueAt = s.nextDueAt.getTime();
    if (dueAt >= tomorrowStart.getTime() && dueAt <= weekStart.getTime()) dueTomorrow += 1;
    if (dueAt > todayStart.getTime() && dueAt <= weekStart.getTime()) dueThisWeek += 1;
  }

  let important = 0;
  let needsReview = 0;
  let needsVerification = 0;
  for (const q of questions) {
    if (q.importanceScore >= 70) important += 1;
    if (q.verificationStatus === "NEEDS_REVIEW") needsReview += 1;
    if (q.verificationStatus === "NEEDS_VERIFICATION") needsVerification += 1;
  }

  const answeredEvents = events.filter((e) => !e.skipped && e.isCorrect != null);
  const correctEvents = answeredEvents.filter((e) => e.isCorrect).length;
  let totalMs = 0;
  for (const e of events) totalMs += e.responseTimeMs ?? 0;

  const coveragePct =
    totalQuestions > 0 ? Math.round((recalledAtLeastOnce / totalQuestions) * 1000) / 10 : 0;

  return {
    totalSources: sources.length,
    totalQuestions,
    questionsSeen,
    questionsUnseen: totalQuestions - questionsSeen,
    questionsDue,
    questionsOverdue,
    questionsMastered,
    weakQuestions,
    important,
    needsReview,
    needsVerification,
    accuracy: answeredEvents.length > 0 ? Math.round((correctEvents / answeredEvents.length) * 1000) / 10 : 0,
    coveragePct,
    learnedToday: await db.questionRecallEvent.count({
      where: { userId, presentedAt: { gte: todayStart } },
    }),
    dueTomorrow,
    dueThisWeek,
    sessionsCompleted,
    totalEvents: events.length,
    avgResponseTimeMs: events.length > 0 ? Math.round(totalMs / events.length) : 0,
    conceptCoverage: {
      available: availableClusters,
      reviewed: reviewedConcepts,
      needingAttention: Math.max(0, availableClusters - reviewedConcepts),
    },
    recentSessions,
  };
}