// ============================================================================
// Reasoning Recall Engine — Server Actions
// Importing, recall sessions, review, analytics, settings.
// ============================================================================

"use server";

import { revalidatePath } from "next/cache";
import crypto from "crypto";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { saveUploadedFile, deleteStoredFile } from "@/lib/storage";
import { processQuestionSource } from "@/lib/reasoning-recall/pipeline";
import { analyzeSourceWithAI } from "@/lib/reasoning-recall/ai-enrich";
import { getRecallDashboard, getRecallAnalytics } from "@/lib/reasoning-recall/stats";
import { selectRecallQuestions } from "@/lib/reasoning-recall/selector";
import { stepScheduler, deriveState } from "@/lib/reasoning-recall/scheduler";
import { RECALL_CONFIG, RECALL_MODES, type RecallMode } from "@/lib/reasoning-recall/config";
import { isCycleComplete } from "@/lib/reasoning-recall/cycle";
import { verifySingleQuestion, runVerificationPass } from "@/lib/reasoning-recall/verify";
import { segmentQuestion } from "@/lib/reasoning-recall/segmentation";
import { normalizeText, fingerprint } from "@/lib/reasoning-recall/normalize";
import type { SelectionCandidate, ExposureState } from "@/lib/reasoning-recall/types";
import {
  recallSessionSchema,
  submitAnswerSchema,
  reviewQuerySchema,
  reviewAnswerSchema,
  reviewActionSchema,
  conflictResolutionSchema,
  verificationRunSchema,
  type ReviewAction,
} from "@/schemas/recall";

type ActionResult<T = undefined> =
  | { ok: true; data?: T }
  | { ok: false; error: string };

const revalidateRecall = () => {
  try {
    revalidatePath("/recall");
    revalidatePath("/recall/sources");
    revalidatePath("/recall/dashboard");
    revalidatePath("/recall/learn");
    revalidatePath("/recall/quiz");
    revalidatePath("/recall/review");
    revalidatePath("/recall/analytics");
    revalidatePath("/recall/settings");
  } catch {
    // Ignore revalidation errors when called from asynchronous background pipelines
  }
};

const MAX_FILE_BYTES = 25 * 1024 * 1024;
const ALLOWED_EXTENSIONS = [".pdf", ".docx", ".txt"];

// ============================================================================
// SOURCES / IMPORTING
// ============================================================================

const sourceFormSchema = z.object({
  name: z.string().trim().min(1).max(120).default("Day 1"),
  day: z.coerce.number().int().min(1).max(9999),
  subject: z.string().trim().max(60).optional(),
  exam: z.string().trim().max(60).optional(),
});

/**
 * Import a question source (PDF/DOCX/TXT). The file is stored, a source row
 * is created, and the processing pipeline runs in the background so the
 * action returns instantly. Re-uploads of the exact same file are rejected.
 */
export async function importSource(
  formData: FormData,
): Promise<ActionResult<{ sourceId: string; status: string }>> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Not signed in." };

  const file = formData.get("file");
  if (!(file instanceof File)) return { ok: false, error: "No file provided." };
  if (file.size === 0) return { ok: false, error: "The file is empty." };
  if (file.size > MAX_FILE_BYTES) return { ok: false, error: "File exceeds the 25 MB limit." };

  const ext = "." + (file.name.split(".").pop() ?? "").toLowerCase();
  if (!ALLOWED_EXTENSIONS.includes(ext)) {
    return { ok: false, error: "Only PDF, DOCX and TXT files are supported." };
  }

  const parsed = sourceFormSchema.safeParse({
    name: formData.get("name"),
    day: formData.get("day"),
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid form." };

  const buffer = Buffer.from(await file.arrayBuffer());
  const uploadFingerprint = crypto.createHash("sha256").update(buffer).digest("hex");

  const existing = await prisma.questionSource.findUnique({
    where: { uploadFingerprint },
    select: { id: true, name: true },
  });
  if (existing) {
    return { ok: false, error: `This file was already imported as “${existing.name}”.` };
  }

  const storedFilePath = await saveUploadedFile(user.id, file.name, buffer);
  const source = await prisma.questionSource.create({
    data: {
      userId: user.id,
      name: parsed.data.name,
      filename: file.name,
      fileType: ext === ".pdf" ? "PDF" : ext === ".docx" ? "DOCX" : "TXT",
      cohortDay: parsed.data.day,
      subject: parsed.data.subject || null,
      exam: parsed.data.exam || null,
      uploadFingerprint,
      storedFilePath,
      fileSizeBytes: file.size,
      status: "PENDING",
    },
  });

  // Fire-and-forget: the pipeline updates the source row as it progresses.
  void processQuestionSource(source.id).then((result) => {
    revalidateRecall();
    if (result.status !== "FAILED") {
      void analyzeSourceWithAI(source.id).catch(() => undefined);
    }
    return result;
  }).catch(() => revalidateRecall());

  revalidateRecall();
  return { ok: true, data: { sourceId: source.id, status: "PENDING" } };
}

/** Re-run the pipeline for an existing source (idempotent). */
export async function reprocessSource(sourceId: string): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Not signed in." };
  const source = await prisma.questionSource.findUnique({ where: { id: sourceId } });
  if (!source || source.userId !== user.id) return { ok: false, error: "Source not found." };

  void processQuestionSource(sourceId).then(() => revalidateRecall()).catch(() => revalidateRecall());
  return { ok: true };
}

/** Kick off AI enrichment for a source (optional, never required). */
export async function analyzeSource(sourceId: string): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Not signed in." };
  const source = await prisma.questionSource.findUnique({ where: { id: sourceId } });
  if (!source || source.userId !== user.id) return { ok: false, error: "Source not found." };
  if (source.status === "PROCESSING" || source.status === "PENDING") {
    return { ok: false, error: "Source is still being processed." };
  }

  void analyzeSourceWithAI(sourceId).then(() => revalidateRecall()).catch(() => revalidateRecall());
  return { ok: true };
}

export async function deleteSource(sourceId: string): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Not signed in." };
  const source = await prisma.questionSource.findUnique({ where: { id: sourceId } });
  if (!source || source.userId !== user.id) return { ok: false, error: "Source not found." };

  await prisma.questionSource.delete({ where: { id: sourceId } });
  await deleteStoredFile(source.storedFilePath);
  revalidateRecall();
  return { ok: true };
}

export interface SourceRow {
  id: string;
  name: string;
  filename: string;
  fileType: string;
  cohortDay: number;
  subject: string | null;
  exam: string | null;
  status: string;
  progressNote: string | null;
  questionCount: number;
  uniqueCount: number;
  duplicateCount: number;
  relatedCount: number;
  parseErrorCount: number;
  errorMessage: string | null;
  analyzed: boolean;
  uploadedAt: Date;
}

export async function getSources(): Promise<ActionResult<SourceRow[]>> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Not signed in." };
  const sources = await prisma.questionSource.findMany({
    where: { userId: user.id },
    orderBy: [{ cohortDay: "asc" }, { createdAt: "asc" }],
    select: {
      id: true, name: true, filename: true, fileType: true, cohortDay: true,
      subject: true, exam: true, status: true,
      progressNote: true, questionCount: true, uniqueCount: true, duplicateCount: true,
      relatedCount: true, parseErrorCount: true, errorMessage: true, analyzed: true, uploadedAt: true,
    },
  });
  return { ok: true, data: sources };
}

// ============================================================================
// DASHBOARD / ANALYTICS
// ============================================================================

export async function getDashboardData() {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Not signed in." };
  const [dashboard, sources] = await Promise.all([
    getRecallDashboard(user.id),
    prisma.questionSource.count({ where: { userId: user.id } }),
  ]);
  return { ok: true, data: { ...dashboard, sourceCount: sources } };
}

export async function getAnalyticsData() {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Not signed in." };
  return { ok: true, data: await getRecallAnalytics(user.id) };
}

// ============================================================================
// RECALL SESSIONS (Recall 2.0: scope-aware cycles + verification gate)
// ============================================================================

interface SessionQuestionPayload {
  id: string;
  text: string;
  options: string[];
  difficulty: string;
  topic: string | null;
  correctAnswerIndex: number | null;
}

/**
 * Eligibility pool for a (subject, cutoff) scope — Recall 2.0 cumulative
 * scope: ACTIVE ∧ VERIFIED ∧ !excluded ∧ manualPriority≠IGNORE ∧
 * cohortDay ≤ cutoff ∧ subject match (null/"ALL" matches everything).
 */
function scopeWhere(
  sourceIds: string[],
  subject: string,
  cutoffDay: number | undefined,
): Prisma.RecallQuestionWhereInput {
  const sourceFilter: Prisma.QuestionSourceWhereInput = {};
  if (subject !== "ALL") sourceFilter.subject = subject;
  if (cutoffDay) sourceFilter.cohortDay = { lte: cutoffDay };
  return {
    status: "ACTIVE",
    verificationStatus: "VERIFIED",
    excluded: false,
    manualPriority: { not: "IGNORE" },
    sources: { some: { sourceId: { in: sourceIds }, source: sourceFilter } },
  };
}

/** Simple deterministic forgetting-risk proxy (0-1) from user state. */
function forgettingRiskOf(timesSeen: number, accuracy: number, incorrectStreak: number): number {
  const streakRisk = Math.min(0.6, incorrectStreak * 0.2);
  const accuracyRisk = timesSeen > 0 && accuracy < 0.6 ? (0.6 - accuracy) * 0.8 : 0;
  return Math.min(1, streakRisk + accuracyRisk);
}

export async function startRecallSession(
  input: unknown,
): Promise<ActionResult<{ sessionId: string; mode: RecallMode; quizSize: number; cycleNumber: number | null; questions: SessionQuestionPayload[] }>> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Not signed in." };
  const parsed = recallSessionSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input." };
  const d = parsed.data;
  const size = d.size ?? RECALL_CONFIG.defaultQuizSize;
  const subject = d.subject;

  const userSources = await prisma.questionSource.findMany({
    where: { userId: user.id },
    select: { id: true },
  });
  const sourceIds = userSources.map((s) => s.id);
  if (sourceIds.length === 0) return { ok: false, error: "Import at least one question source first." };

  const scope = scopeWhere(sourceIds, subject, d.cutoffDay);
  const totalEligible = await prisma.recallQuestion.count({ where: scope });
  if (totalEligible === 0) {
    return { ok: false, error: subject === "ALL"
      ? "No verified questions in your pool yet. Import sources or verify pending questions first."
      : `No verified questions for “${subject}”.` };
  }

  const mode = d.mode as RecallMode;
  let where: Prisma.RecallQuestionWhereInput = { ...scope };
  if (mode === "SOURCE_REVIEW" && d.sourceId) {
    where = { ...scope, sources: { some: { sourceId: d.sourceId } } };
  }

  const [questions, states, cycleStates, recentSessionIds] = await Promise.all([
    prisma.recallQuestion.findMany({
      where,
      include: {
        cluster: { select: { id: true, questionCount: true } },
        sources: { include: { source: { select: { id: true, cohortDay: true, subject: true } } } },
      },
    }),
    prisma.userQuestionState.findMany({
      where: { userId: user.id },
      select: {
        questionId: true,
        timesSeen: true, timesCorrect: true, timesIncorrect: true, timesSkipped: true,
        currentStreak: true, incorrectStreak: true, currentIntervalDays: true, nextDueAt: true, lastSeenAt: true,
      },
    }),
    prisma.userQuestionCycleState.findMany({
      where: { userId: user.id, subject },
      select: { questionId: true, cycleNumber: true, lastCycleSeenAt: true },
    }),
    prisma.recallQuizSessionQuestion.findMany({
      where: {
        session: {
          userId: user.id,
          startedAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
        },
      },
      select: { questionId: true },
      distinct: ["questionId"],
    }),
  ]);

  const stateByQuestion = new Map(states.map((s) => [s.questionId, s]));
  const cycleByQuestion = new Map(cycleStates.map((c) => [c.questionId, c]));
  const recentShown = new Set(recentSessionIds.map((r) => r.questionId));
  const now = new Date();
  const activeCycle = await prisma.recallCycle.findFirst({
    where: { userId: user.id, subject, status: "ACTIVE" },
    orderBy: { cycleNumber: "desc" },
    select: { cycleNumber: true },
  });
  const activeCycleNumber = activeCycle?.cycleNumber ?? 0;

  const candidates: SelectionCandidate[] = [];
  for (const q of questions) {
    const st = stateByQuestion.get(q.id);
    const cs = cycleByQuestion.get(q.id);
    const timesSeen = st?.timesSeen ?? 0;
    const timesCorrect = st?.timesCorrect ?? 0;
    const timesIncorrect = st?.timesIncorrect ?? 0;
    const accuracy = timesSeen > 0 ? timesCorrect / timesSeen : 0;
    const state: ExposureState = st ? deriveState(st) : "UNSEEN";
    const nextDueAt = st?.nextDueAt ?? null;
    const isDue = nextDueAt ? nextDueAt.getTime() <= now.getTime() : false;
    const isOverdue = nextDueAt
      ? now.getTime() - nextDueAt.getTime() > 2 * 86400000
      : false;
    const cohorts = q.sources.map((l) => l.source.cohortDay);
    const latestCohort = cohorts.length ? Math.max(...cohorts) : 0;

    // Mode filtering happens on the in-memory pool (keeps one DB query).
    if (mode === "ALL_UNSEEN" && timesSeen > 0) continue;
    if (mode === "DUE_REVIEW" && !isDue) continue;
    if (mode === "WEAK_QUESTIONS" && !(timesIncorrect > 0 || (timesSeen > 0 && accuracy < 0.6))) continue;

    candidates.push({
      questionId: q.id,
      clusterId: q.clusterId ?? null,
      topic: q.topic,
      importance: q.importanceScore,
      state,
      eligibleSources: q.sources.map((l) => l.source.id),
      cohorts,
      latestCohort,
      timesSeen,
      timesCorrect,
      timesIncorrect,
      incorrectStreak: st?.incorrectStreak ?? 0,
      accuracy,
      clusterSize: q.cluster?.questionCount ?? 1,
      nextDueAt,
      lastSeenAt: st?.lastSeenAt ?? null,
      isDue,
      isOverdue,
      recentSessionShown: recentShown.has(q.id),
      selectedInSession: false,
      clusterSelectedCount: 0,
      manualPriority: (q.manualPriority as SelectionCandidate["manualPriority"]) ?? "NORMAL",
      excluded: q.excluded,
      cycleUnseen: !cs || cs.cycleNumber < activeCycleNumber,
      lastCycleSeenAt: cs?.lastCycleSeenAt ?? null,
      forgettingRisk: forgettingRiskOf(timesSeen, accuracy, st?.incorrectStreak ?? 0),
      difficulty: (q.difficulty as SelectionCandidate["difficulty"]) ?? "MEDIUM",
    });
  }

  if (candidates.length === 0) {
    return { ok: false, error: "No questions match this mode. Import more sources first." };
  }

  const result = selectRecallQuestions({
    candidates,
    size,
    seed: Math.floor(Date.now() / 1000) + user.id.length,
    now,
    recentShownIds: [...recentShown],
  });
  const picked = result.selected;
  if (picked.length === 0) return { ok: false, error: "Nothing to review right now." };

  const { session, cycleNumber } = await prisma.$transaction(async (tx) => {
    // Find the ACTIVE cycle for (user, subject); lazily start the next one.
    let cycle = await tx.recallCycle.findFirst({
      where: { userId: user.id, subject, status: "ACTIVE" },
      orderBy: { cycleNumber: "desc" },
    });
    if (!cycle) {
      const last = await tx.recallCycle.findFirst({
        where: { userId: user.id, subject },
        orderBy: { cycleNumber: "desc" },
        select: { cycleNumber: true },
      });
      cycle = await tx.recallCycle.create({
        data: {
          userId: user.id,
          subject,
          cycleNumber: (last?.cycleNumber ?? 0) + 1,
          totalEligible,
          status: "ACTIVE",
        },
      });
    }

    const created = await tx.recallQuizSession.create({
      data: {
        userId: user.id,
        mode,
        quizSize: picked.length,
        cohortCutoff: d.cutoffDay ?? null,
        subject,
        cycleNumber: cycle.cycleNumber,
        questions: {
          create: picked.map((s, i) => ({ questionId: s.questionId, position: i })),
        },
        recallEvents: {
          create: picked.map((s) => ({
            userId: user.id,
            questionId: s.questionId,
            presentedAt: now,
            sourceCohort: null,
            cycleNumber: cycle.cycleNumber,
          })),
        },
      },
    });

    // Scope-aware stamps (Correction #1): a row is stamped only when it was
    // NOT yet presented in this scope's current cycle. seenCount grows only
    // for newly-stamped questions.
    let newlyStamped = 0;
    for (const p of picked) {
      const existing = await tx.userQuestionCycleState.findUnique({
        where: { userId_questionId_subject: { userId: user.id, questionId: p.questionId, subject } },
      });
      if (!existing || existing.cycleNumber < cycle.cycleNumber) {
        await tx.userQuestionCycleState.upsert({
          where: { userId_questionId_subject: { userId: user.id, questionId: p.questionId, subject } },
          update: { cycleNumber: cycle.cycleNumber, lastCycleSeenAt: now },
          create: { userId: user.id, questionId: p.questionId, subject, cycleNumber: cycle.cycleNumber, lastCycleSeenAt: now },
        });
        newlyStamped += 1;
      }
    }

    if (newlyStamped > 0) {
      const seenCount = cycle.seenCount + newlyStamped;
      const done = isCycleComplete({ seenCount, totalEligible: cycle.totalEligible });
      await tx.recallCycle.update({
        where: { id: cycle.id },
        data: { seenCount, ...(done ? { status: "COMPLETED", completedAt: now } : {}) },
      });
    }

    return { session: created, cycleNumber: cycle.cycleNumber };
  });

  const payloadRows = await prisma.recallQuestion.findMany({
    where: { id: { in: picked.map((s) => s.questionId) } },
    select: { id: true, originalText: true, options: true, difficulty: true, topic: true, correctAnswerIndex: true },
  });
  const byId = new Map(payloadRows.map((r) => [r.id, r]));
  const questionsPayload: SessionQuestionPayload[] = picked.map((s) => {
    const r = byId.get(s.questionId);
    return {
      id: s.questionId,
      text: r?.originalText ?? "",
      options: (r?.options as string[]) ?? [],
      difficulty: r?.difficulty ?? "MEDIUM",
      topic: r?.topic ?? null,
      correctAnswerIndex: r?.correctAnswerIndex ?? null,
    };
  });

  revalidateRecall();
  return { ok: true, data: { sessionId: session.id, mode, quizSize: picked.length, cycleNumber, questions: questionsPayload } };
}

/** Current (latest) cycle number for a (user, subject) scope. */
async function currentCycleNumber(userId: string, subject: string): Promise<number> {
  const last = await prisma.recallCycle.findFirst({
    where: { userId, subject },
    orderBy: { cycleNumber: "desc" },
    select: { cycleNumber: true },
  });
  return last?.cycleNumber ?? 0;
}

/** Resume an interrupted session: re-create player state from the DB. */
export async function getRecallSession(sessionId: string): Promise<
  ActionResult<{
    session: {
      id: string;
      mode: string;
      quizSize: number;
      subject: string | null;
      cycleNumber: number | null;
      status: string;
      startedAt: Date;
    };
    questions: (SessionQuestionPayload & {
      answeredAt: Date | null;
      isCorrect: boolean | null;
      selectedIndex: number | null;
      skipped: boolean;
    })[];
  }>
> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Not signed in." };
  const session = await prisma.recallQuizSession.findUnique({
    where: { id: sessionId },
    select: {
      id: true, userId: true, mode: true, quizSize: true, subject: true, cycleNumber: true,
      status: true, startedAt: true,
      questions: {
        orderBy: { position: "asc" },
        select: {
          answeredAt: true, isCorrect: true, selectedIndex: true, skipped: true, position: true,
          question: { select: { id: true, originalText: true, options: true, difficulty: true, topic: true, correctAnswerIndex: true } },
        },
      },
    },
  });
  if (!session || session.userId !== user.id) return { ok: false, error: "Session not found." };

  return {
    ok: true,
    data: {
      session: {
        id: session.id,
        mode: session.mode,
        quizSize: session.quizSize,
        subject: session.subject,
        cycleNumber: session.cycleNumber,
        status: session.status,
        startedAt: session.startedAt,
      },
      questions: session.questions.map((q) => ({
        id: q.question.id,
        text: q.question.originalText,
        options: (q.question.options as string[]) ?? [],
        difficulty: q.question.difficulty,
        topic: q.question.topic,
        correctAnswerIndex: q.question.correctAnswerIndex,
        answeredAt: q.answeredAt,
        isCorrect: q.isCorrect,
        selectedIndex: q.selectedIndex,
        skipped: q.skipped,
      })),
    },
  };
}

const answerSchema = submitAnswerSchema;

const skipSchema = z.object({
  sessionId: z.string(),
  questionId: z.string(),
});

/** Shared answer handling for sessions and free review. */
async function recordAnswer(
  userId: string,
  questionId: string,
  selectedIndex: number,
  responseTimeMs: number,
  sessionId: string | null,
  sessionQuestionId: string | null,
  skipped = false,
): Promise<{ isCorrect: boolean | null; correctIndex: number | null }> {
  const q = await prisma.recallQuestion.findUnique({
    where: { id: questionId },
    select: { id: true, correctAnswerIndex: true },
  });
  if (!q) throw new Error("Question not found.");

  const now = new Date();
  const isCorrect = q.correctAnswerIndex == null ? null : selectedIndex === q.correctAnswerIndex;

  const existing = await prisma.userQuestionState.findUnique({
    where: { userId_questionId: { userId, questionId } },
  });
  const base = existing
    ? {
        easeFactor: existing.easeFactor,
        currentIntervalDays: existing.currentIntervalDays,
        repetitions: existing.repetitions,
        lapses: existing.lapses,
        nextDueAt: existing.nextDueAt,
        timesSeen: existing.timesSeen,
        timesCorrect: existing.timesCorrect,
        timesIncorrect: existing.timesIncorrect,
        timesSkipped: existing.timesSkipped,
      }
    : {
        easeFactor: 2.5,
        currentIntervalDays: 0,
        repetitions: 0,
        lapses: 0,
        nextDueAt: now,
        timesSeen: 0,
        timesCorrect: 0,
        timesIncorrect: 0,
        timesSkipped: 0,
      };

  let signal: "correct" | "incorrect" | "skipped" = skipped
    ? "skipped"
    : isCorrect === null
      ? "incorrect" // UNKNOWN answers still count as a learning attempt
      : isCorrect
        ? "correct"
        : "incorrect";
  const scheduled = stepScheduler(base, signal, now);

  await prisma.$transaction([
    prisma.userQuestionState.upsert({
      where: { userId_questionId: { userId, questionId } },
      update: {
        timesSeen: { increment: 1 },
        timesCorrect: { increment: signal === "correct" ? 1 : 0 },
        timesIncorrect: { increment: signal === "incorrect" ? 1 : 0 },
        timesSkipped: { increment: signal === "skipped" ? 1 : 0 },
        firstSeenAt: existing?.firstSeenAt ?? now,
        lastSeenAt: now,
        lastCorrectAt: signal === "correct" ? now : existing?.lastCorrectAt,
        lastIncorrectAt: signal === "incorrect" ? now : existing?.lastIncorrectAt,
        currentStreak: signal === "correct" ? { increment: 1 } : 0,
        incorrectStreak: signal === "incorrect" ? { increment: 1 } : 0,
        averageResponseMs: existing?.averageResponseMs
          ? Math.round((existing.averageResponseMs * existing.timesSeen + responseTimeMs) / (existing.timesSeen + 1))
          : responseTimeMs,
        easeFactor: scheduled.easeFactor,
        currentIntervalDays: scheduled.currentIntervalDays,
        repetitions: scheduled.repetitions,
        lapses: scheduled.lapses,
        nextDueAt: scheduled.nextDueAt,
        state: scheduled.state,
      },
      create: {
        userId,
        questionId,
        timesSeen: 1,
        timesCorrect: signal === "correct" ? 1 : 0,
        timesIncorrect: signal === "incorrect" ? 1 : 0,
        timesSkipped: signal === "skipped" ? 1 : 0,
        firstSeenAt: now,
        lastSeenAt: now,
        currentStreak: signal === "correct" ? 1 : 0,
        averageResponseMs: responseTimeMs,
        easeFactor: scheduled.easeFactor,
        currentIntervalDays: scheduled.currentIntervalDays,
        repetitions: scheduled.repetitions,
        lapses: scheduled.lapses,
        nextDueAt: scheduled.nextDueAt,
        state: scheduled.state,
      },
    }),
  ]);

  if (sessionId) {
    await prisma.questionRecallEvent.updateMany({
      where: { userId, questionId, sessionId, answeredAt: null },
      data: {
        answeredAt: now,
        isCorrect: signal === "correct",
        skipped: signal === "skipped",
        selectedIndex,
        responseTimeMs,
      },
    });
  }

  if (sessionId && sessionQuestionId) {
    await prisma.recallQuizSessionQuestion.update({
      where: { id: sessionQuestionId },
      data: { selectedIndex, isCorrect: signal === "correct", skipped: signal === "skipped", answeredAt: now },
    });
    await prisma.recallQuizSession.update({
      where: { id: sessionId },
      data: {
        correctCount: { increment: signal === "correct" ? 1 : 0 },
        incorrectCount: { increment: signal === "incorrect" ? 1 : 0 },
        skippedCount: { increment: signal === "skipped" ? 1 : 0 },
      },
    });
  }

  // Streak bookkeeping on the user row (best-effort).
  if (signal === "correct") {
    await prisma.user.update({
      where: { id: userId },
      data: { currentStreak: { increment: 1 }, lastStudyDate: now },
    }).catch(() => undefined);
  } else if (signal === "incorrect") {
    await prisma.user.update({
      where: { id: userId },
      data: { currentStreak: 0 },
    }).catch(() => undefined);
  }

  return { isCorrect: signal === "correct", correctIndex: q.correctAnswerIndex };
}

export async function submitRecallAnswer(input: unknown): Promise<
  ActionResult<{ isCorrect: boolean | null; correctIndex: number | null }>
> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Not signed in." };
  const parsed = answerSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input." };
  const d = parsed.data;

  const session = await prisma.recallQuizSession.findUnique({
    where: { id: d.sessionId },
    select: { id: true, userId: true, status: true },
  });
  if (!session || session.userId !== user.id) return { ok: false, error: "Session not found." };
  if (session.status !== "IN_PROGRESS") return { ok: false, error: "This session is already finished." };

  const sq = await prisma.recallQuizSessionQuestion.findUnique({
    where: { sessionId_questionId: { sessionId: d.sessionId, questionId: d.questionId } },
    select: { id: true, answeredAt: true },
  });
  if (!sq) return { ok: false, error: "Question is not part of this session." };
  if (sq.answeredAt) return { ok: false, error: "Question already answered." };

  try {
    const result = await recordAnswer(user.id, d.questionId, d.selectedIndex, d.responseTimeMs, session.id, sq.id);
    revalidateRecall();
    return { ok: true, data: result };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Failed to record answer." };
  }
}

export async function skipRecallQuestion(input: unknown): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Not signed in." };
  const parsed = skipSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid input." };
  const d = parsed.data;

  const session = await prisma.recallQuizSession.findUnique({
    where: { id: d.sessionId },
    select: { id: true, userId: true, status: true },
  });
  if (!session || session.userId !== user.id) return { ok: false, error: "Session not found." };
  if (session.status !== "IN_PROGRESS") return { ok: false, error: "This session is already finished." };

  const sq = await prisma.recallQuizSessionQuestion.findUnique({
    where: { sessionId_questionId: { sessionId: d.sessionId, questionId: d.questionId } },
    select: { id: true, answeredAt: true },
  });
  if (!sq) return { ok: false, error: "Question is not part of this session." };
  if (sq.answeredAt) return { ok: false, error: "Question already answered." };

  try {
    await recordAnswer(user.id, d.questionId, -1, 0, session.id, sq.id, true);
    revalidateRecall();
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Failed to record skip." };
  }
}

export async function completeRecallSession(sessionId: string): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Not signed in." };
  const session = await prisma.recallQuizSession.findUnique({
    where: { id: sessionId },
    select: { id: true, userId: true, status: true },
  });
  if (!session || session.userId !== user.id) return { ok: false, error: "Session not found." };
  if (session.status === "COMPLETED") return { ok: true };

  await prisma.recallQuizSession.update({
    where: { id: sessionId },
    data: { status: "COMPLETED", completedAt: new Date() },
  });
  revalidateRecall();
  return { ok: true };
}

// ============================================================================
// REVIEW (self-test without a session shell)
// ============================================================================

export async function getReviewQueue(
  input: unknown,
): Promise<ActionResult<SessionQuestionPayload[]>> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Not signed in." };
  const parsed = reviewQuerySchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input." };

  const userSources = await prisma.questionSource.findMany({
    where: { userId: user.id },
    select: { id: true },
  });
  const sourceIds = userSources.map((s) => s.id);
  if (sourceIds.length === 0) return { ok: false, error: "Import at least one question source first." };

  const states = await prisma.userQuestionState.findMany({
    where: { userId: user.id },
    select: {
      questionId: true,
      timesSeen: true, timesCorrect: true, timesIncorrect: true, nextDueAt: true, lastSeenAt: true,
    },
    orderBy: [{ nextDueAt: "asc" }],
  });

  const now = new Date();
  let pool = states;
  if (parsed.data.kind === "due") {
    pool = states.filter((s) => s.nextDueAt.getTime() <= now.getTime() && s.timesSeen > 0);
  } else if (parsed.data.kind === "weak") {
    pool = states.filter((s) => s.timesIncorrect > 0 || (s.timesSeen > 0 && s.timesCorrect / s.timesSeen < 0.6));
  } else if (parsed.data.kind === "unseen") {
    pool = states.filter((s) => s.timesSeen === 0);
  } else if (parsed.data.kind === "recentlyWrong") {
    pool = states.filter((s) => s.timesIncorrect > 0).sort((a, b) => (b.timesIncorrect ?? 0) - (a.timesIncorrect ?? 0));
  }

  const ids = pool.slice(0, parsed.data.count).map((s) => s.questionId);
  if (ids.length === 0) return { ok: true, data: [] };

  const where: Prisma.RecallQuestionWhereInput = {
    id: { in: ids },
    status: "ACTIVE",
    verificationStatus: "VERIFIED",
    ...(parsed.data.kind === "source" && parsed.data.sourceId
      ? { sources: { some: { sourceId: parsed.data.sourceId } } }
      : { sources: { some: { sourceId: { in: sourceIds } } } }),
  };

  const rows = await prisma.recallQuestion.findMany({
    where,
    select: { id: true, originalText: true, options: true, difficulty: true, topic: true, correctAnswerIndex: true },
  });
  return {
    ok: true,
    data: rows.map((r) => ({
      id: r.id,
      text: r.originalText,
      options: (r.options as string[]) ?? [],
      difficulty: r.difficulty,
      topic: r.topic,
      correctAnswerIndex: r.correctAnswerIndex,
    })),
  };
}

export async function submitReviewAnswer(input: unknown): Promise<
  ActionResult<{ isCorrect: boolean | null; correctIndex: number | null }>
> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Not signed in." };
  const parsed = reviewAnswerSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input." };

  const owned = await prisma.questionSourceLink.findFirst({
    where: { questionId: parsed.data.questionId, source: { userId: user.id } },
    select: { id: true },
  });
  if (!owned) return { ok: false, error: "Question not found." };

  try {
    const result = await recordAnswer(user.id, parsed.data.questionId, parsed.data.selectedIndex, parsed.data.responseTimeMs, null, null);
    revalidateRecall();
    return { ok: true, data: result };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Failed to record answer." };
  }
}

// ============================================================================
// REVIEW QUEUES + VERIFICATION ACTIONS (Recall 2.0 review workflow)
// ============================================================================

export interface ReviewQueueItem {
  questionId: string;
  text: string;
  options: string[];
  correctAnswerIndex: number | null;
  verificationStatus: string;
  verificationNote: string | null;
  topic: string | null;
  difficulty: string;
  createdAt: Date;
  sources: { id: string; sourceId: string; name: string; cohortDay: number; subject: string | null; conflictStatus: string | null; conflictInfo: unknown }[];
}

/** All review queues for the signed-in user's bank (ownership-scoped). */
export async function getReviewQueues(): Promise<ActionResult<{
  needsReview: ReviewQueueItem[];
  needsVerification: ReviewQueueItem[];
  rejected: ReviewQueueItem[];
  conflicts: ReviewQueueItem[];
}>> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Not signed in." };

  const rows = await prisma.recallQuestion.findMany({
    where: {
      status: "ACTIVE",
      verificationStatus: { in: ["NEEDS_REVIEW", "NEEDS_VERIFICATION", "REJECTED"] },
      sources: { some: { source: { userId: user.id } } },
    },
    orderBy: { createdAt: "asc" },
    select: {
      id: true, originalText: true, options: true, correctAnswerIndex: true,
      verificationStatus: true, verificationNote: true, topic: true, difficulty: true, createdAt: true,
      sources: {
        select: {
          id: true, conflictStatus: true, conflictInfo: true,
          source: { select: { id: true, name: true, cohortDay: true, subject: true } },
        },
      },
    },
  });

  const conflicts = await prisma.recallQuestion.findMany({
    where: {
      status: "ACTIVE",
      sources: { some: { conflictStatus: "CONFLICT", source: { userId: user.id } } },
    },
    orderBy: { createdAt: "asc" },
    select: {
      id: true, originalText: true, options: true, correctAnswerIndex: true,
      verificationStatus: true, verificationNote: true, topic: true, difficulty: true, createdAt: true,
      sources: {
        select: {
          id: true, conflictStatus: true, conflictInfo: true,
          source: { select: { id: true, name: true, cohortDay: true, subject: true } },
        },
      },
    },
  });

  const map = (r: typeof rows[number]): ReviewQueueItem => ({
    questionId: r.id,
    text: r.originalText,
    options: (r.options as string[]) ?? [],
    correctAnswerIndex: r.correctAnswerIndex,
    verificationStatus: r.verificationStatus,
    verificationNote: r.verificationNote,
    topic: r.topic,
    difficulty: r.difficulty,
    createdAt: r.createdAt,
    sources: r.sources.map((l) => ({
      id: l.id,
      sourceId: l.source.id,
      name: l.source.name,
      cohortDay: l.source.cohortDay,
      subject: l.source.subject,
      conflictStatus: l.conflictStatus,
      conflictInfo: l.conflictInfo,
    })),
  });

  return {
    ok: true,
    data: {
      needsReview: rows.filter((r) => r.verificationStatus === "NEEDS_REVIEW").map(map),
      needsVerification: rows.filter((r) => r.verificationStatus === "NEEDS_VERIFICATION").map(map),
      rejected: rows.filter((r) => r.verificationStatus === "REJECTED").map(map),
      conflicts: conflicts.map(map),
    },
  };
}

/** Ownership gate: the question must belong to one of the user's sources. */
async function ownedQuestion(userId: string, questionId: string) {
  const q = await prisma.recallQuestion.findUnique({
    where: { id: questionId },
    select: {
      id: true, originalText: true, options: true, correctAnswerIndex: true, answerStatus: true,
      verificationStatus: true, explanation: true, clusterId: true, topic: true,
      sources: { where: { source: { userId } }, select: { id: true }, take: 1 },
    },
  });
  if (!q) throw new Error("Question not found.");
  if (q.sources.length === 0) throw new Error("You do not have access to this question.");
  return q;
}

async function applyVerifyOutcome(questionId: string, outcome: Awaited<ReturnType<typeof verifySingleQuestion>>) {
  const now = new Date();
  const next: Prisma.RecallQuestionUpdateInput = {
    verificationUpdatedAt: now,
    verificationNote: outcome.note ?? null,
  };
  if (outcome.status === "VERIFIED") {
    next.verificationStatus = "VERIFIED";
    next.verificationNote = null;
    if (outcome.source === "AI") {
      next.optionMeta = { source: "GENERATED", generatedAt: now, validated: true, validatedAt: now } as Prisma.InputJsonValue;
    }
  } else if (outcome.status === "NEEDS_REVIEW") {
    next.verificationStatus = "NEEDS_REVIEW";
  }
  await prisma.recallQuestion.update({ where: { id: questionId }, data: next });
  return outcome;
}

/** Run the verification chain (SOURCE → BANK → EXPLANATION → AI) for one question. */
export async function verifyReviewQuestion(questionId: string): Promise<ActionResult<{ status: string; source: string | null }>> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Not signed in." };
  try {
    const owned = await ownedQuestion(user.id, questionId);
    if (owned.verificationStatus === "VERIFIED") return { ok: true, data: { status: "VERIFIED", source: null } };
    const outcome = await verifySingleQuestion(questionId);
    await applyVerifyOutcome(questionId, outcome);
    revalidateRecall();
    return { ok: true, data: { status: outcome.status, source: outcome.source } };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Verification failed." };
  }
}

/** Reviewer edit: authoritative fix; marks the question VERIFIED. */
export async function editReviewQuestion(input: unknown): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Not signed in." };
  const parsed = reviewActionSchema.safeParse(input);
  if (!parsed.success || parsed.data.kind !== "edit") return { ok: false, error: "Invalid input." };
  const d = parsed.data;
  try {
    await ownedQuestion(user.id, d.questionId);
    const now = new Date();
    const data: Prisma.RecallQuestionUpdateInput = {
      verificationStatus: "VERIFIED",
      verificationNote: null,
      verificationUpdatedAt: now,
      optionMeta: { source: "REVIEWER", validated: true, validatedAt: now } as Prisma.InputJsonValue,
    };
    if (d.originalText) {
      const normalized = normalizeText(d.originalText);
      data.originalText = d.originalText;
      data.normalizedText = normalized;
      data.sourceFingerprint = fingerprint(normalized);
    }
    if (d.options) data.options = d.options;
    if (d.correctAnswerIndex !== undefined) data.correctAnswerIndex = d.correctAnswerIndex;
    if (d.topic !== undefined) data.topic = d.topic;
    if (d.explanation !== undefined) data.explanation = d.explanation;
    await prisma.recallQuestion.update({ where: { id: d.questionId }, data });
    revalidateRecall();
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Edit failed." };
  }
}

/** Reject a question (terminal; no longer eligible for recall). */
export async function rejectReviewQuestion(input: unknown): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Not signed in." };
  const parsed = reviewActionSchema.safeParse(input);
  if (!parsed.success || parsed.data.kind !== "reject") return { ok: false, error: "Invalid input." };
  try {
    await ownedQuestion(user.id, parsed.data.questionId);
    await prisma.recallQuestion.update({
      where: { id: parsed.data.questionId },
      data: {
        verificationStatus: "REJECTED",
        verificationNote: parsed.data.reason ?? "Rejected by reviewer.",
        verificationUpdatedAt: new Date(),
      },
    });
    revalidateRecall();
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Reject failed." };
  }
}

/**
 * Split a concatenated question block into atomic questions (legacy split
 * workflow, Recall 2.0 Task 12). Each fragment becomes its own question
 * (own fingerprint, copied source links, preserved order), the original is
 * archived, and fragments enter the normal NEEDS_VERIFICATION path.
 */
export async function splitReviewQuestion(questionId: string): Promise<ActionResult<{ created: number }>> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Not signed in." };
  try {
    const owned = await ownedQuestion(user.id, questionId);
    const frags = segmentQuestion(owned.originalText);
    if (frags.fragments.length < 2) {
      return { ok: false, error: "This question cannot be split — only one atomic question detected." };
    }

    const links = await prisma.questionSourceLink.findMany({
      where: { questionId },
      select: { sourceId: true, positionInSource: true },
    });
    const states = await prisma.userQuestionState.findMany({
      where: { questionId },
      select: { userId: true },
    });

    await prisma.$transaction(async (tx) => {
      for (let i = 0; i < frags.fragments.length; i++) {
        const frag = frags.fragments[i];
        const text = frag.text;
        const normalized = normalizeText(text);
        const created = await tx.recallQuestion.create({
          data: {
            sourceFingerprint: fingerprint(normalized),
            originalText: text,
            normalizedText: normalized,
            options: [],
            correctAnswerIndex: null,
            answerStatus: "UNKNOWN",
            explanation: null,
            verificationStatus: "VERIFIED",
            verificationNote: `Split fragment ${i + 1} of ${frags.fragments.length}.`,
            clusterId: owned.clusterId,
            topic: i < frags.fragments.length - 1 ? null : owned.topic,
            difficulty: "MEDIUM",
            status: "ACTIVE",
          },
        });
        await tx.questionSourceLink.createMany({
          data: links.map((l) => ({
            questionId: created.id,
            sourceId: l.sourceId,
            positionInSource: (l.positionInSource ?? 0) * 10 + i,
          })),
        });
        for (const s of states) {
          await tx.userQuestionState.create({
            data: {
              userId: s.userId,
              questionId: created.id,
              timesSeen: 0, timesCorrect: 0, timesIncorrect: 0, timesSkipped: 0,
              firstSeenAt: null, lastSeenAt: null,
            },
          });
        }
      }
      await tx.recallQuestion.update({
        where: { id: questionId },
        data: { status: "ARCHIVED", verificationStatus: "NEEDS_REVIEW", verificationNote: "Archived — split into atomic questions." },
      });
    });

    revalidateRecall();
    return { ok: true, data: { created: frags.fragments.length } };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Split failed." };
  }
}

/** Regenerate options for a question with a known answer but missing/invalid options. */
export async function regenerateQuestionOptions(questionId: string): Promise<ActionResult<{ status: string }>> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Not signed in." };
  try {
    const owned = await ownedQuestion(user.id, questionId);
    if ((owned.options as string[]).length >= 4 && owned.correctAnswerIndex != null) {
      return { ok: false, error: "Question already has complete options." };
    }
    const outcome = await verifySingleQuestion(questionId);
    await applyVerifyOutcome(questionId, outcome);
    revalidateRecall();
    return { ok: true, data: { status: outcome.status } };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Regeneration failed." };
  }
}

/** Run the verification pass for one source (idempotent — only NEEDS_VERIFICATION rows). */
export async function runVerification(input: unknown): Promise<ActionResult<{ processed: number }>> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Not signed in." };
  const parsed = verificationRunSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid input." };
  const source = await prisma.questionSource.findUnique({ where: { id: parsed.data.sourceId } });
  if (!source || source.userId !== user.id) return { ok: false, error: "Source not found." };
  if (source.status === "PENDING" || source.status === "PROCESSING") {
    return { ok: false, error: "Source is still being processed." };
  }
  try {
    const result = await runVerificationPass(parsed.data.sourceId);
    revalidateRecall();
    return { ok: true, data: { processed: result.processed } };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Verification run failed." };
  }
}

/** Authorized conflict resolution (Correction #2 escape hatch). */
export async function resolveSourceConflict(input: unknown): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Not signed in." };
  const parsed = conflictResolutionSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid input." };

  const link = await prisma.questionSourceLink.findUnique({
    where: { id: parsed.data.linkId },
    include: { source: { select: { userId: true, name: true } }, question: { select: { id: true } } },
  });
  if (!link || link.source.userId !== user.id) return { ok: false, error: "Conflict link not found." };
  if (link.conflictStatus !== "CONFLICT") return { ok: false, error: "This conflict was already resolved." };

  const info = (link.conflictInfo ?? {}) as Record<string, unknown>;
  const sourceAnswerIndex = typeof info.sourceAnswerIndex === "number" ? info.sourceAnswerIndex : null;
  if (sourceAnswerIndex == null) return { ok: false, error: "Conflict provenance is incomplete." };

  const now = new Date();
  if (parsed.data.acceptSourceAnswer) {
    await prisma.recallQuestion.update({
      where: { id: link.questionId },
      data: {
        correctAnswerIndex: sourceAnswerIndex,
        verificationStatus: "VERIFIED",
        verificationNote: "Answer updated by authorized review of a source conflict.",
        verificationUpdatedAt: now,
        optionMeta: { source: "REVIEWER", validated: true, validatedAt: now } as Prisma.InputJsonValue,
      },
    });
  } else {
    await prisma.recallQuestion.update({
      where: { id: link.questionId },
      data: {
        verificationStatus: "VERIFIED",
        verificationNote: "Conflict reviewed — kept the existing answer.",
        verificationUpdatedAt: now,
      },
    });
  }
  await prisma.questionSourceLink.update({
    where: { id: link.id },
    data: {
      conflictStatus: "RESOLVED",
      conflictInfo: { ...info, resolved: true, acceptedSourceAnswer: parsed.data.acceptSourceAnswer, resolvedAt: now, resolvedBy: user.id },
    },
  });
  revalidateRecall();
  return { ok: true };
}

// ============================================================================
// SETTINGS
// ============================================================================

const settingsSchema = z.object({
  dailyTarget: z.number().int().min(1).max(300),
  sessionSize: z.number().int().min(5).max(50),
});

export async function getRecallSettings(): Promise<ActionResult<{ dailyTarget: number; sessionSize: number }>> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Not signed in." };
  const goals = await prisma.studyGoal.findMany({
    where: { userId: user.id, type: { in: ["RECALL_DAILY_TARGET", "RECALL_SESSION_SIZE"] } },
  });
  const daily = goals.find((g) => g.type === "RECALL_DAILY_TARGET");
  const session = goals.find((g) => g.type === "RECALL_SESSION_SIZE");
  return {
    ok: true,
    data: {
      dailyTarget: Math.round(daily?.targetValue ?? 20),
      sessionSize: Math.round(session?.targetValue ?? RECALL_CONFIG.defaultQuizSize),
    },
  };
}

export async function saveRecallSettings(input: unknown): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Not signed in." };
  const parsed = settingsSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid settings." };

  for (const [type, value] of [
    ["RECALL_DAILY_TARGET", parsed.data.dailyTarget],
    ["RECALL_SESSION_SIZE", parsed.data.sessionSize],
  ] as const) {
    const existing = await prisma.studyGoal.findFirst({ where: { userId: user.id, type } });
    if (existing) {
      await prisma.studyGoal.update({ where: { id: existing.id }, data: { targetValue: value } });
    } else {
      await prisma.studyGoal.create({
        data: { userId: user.id, type, targetValue: value, unit: type === "RECALL_DAILY_TARGET" ? "questions" : "questions" },
      });
    }
  }
  revalidateRecall();
  return { ok: true };
}
