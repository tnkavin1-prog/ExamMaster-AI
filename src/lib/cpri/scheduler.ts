// ============================================================================
// CPRI GA Engine — Spaced Repetition Scheduler
// SM-2 inspired with dynamic adjustment for CPRI mastery tracking.
// ============================================================================

import type { Prisma } from "@prisma/client";

export interface SRScheduleInput {
  easeFactor: number;
  intervalDays: number;
  repetitions: number;
  lapses: number;
  quality: number; // SM-2 grade 0-5
  difficultyWeight?: number; // 0.6-1.8 multiplier
  timeSpentSeconds?: number;
  masteryScore?: number; // 0..100 current mastery
}

export interface SRScheduleResult {
  easeFactor: number;
  intervalDays: number;
  repetitions: number;
  lapses: number;
  nextReviewAt: Date;
  confidence: number; // 0..1
  masteryScore: number; // 0..100
}

const MIN_EASE = 1.3;
const MAX_EASE = 3.0;
const MAX_MASTERY = 100;

/**
 * Core scheduler: applies SM-2 state update, then adapts the interval
 * using difficulty and response time signals.
 */
export function scheduleCard(
  state: SRScheduleInput,
  now: Date = new Date()
): SRScheduleResult {
  const q = Math.max(0, Math.min(5, Math.round(state.quality)));
  const wasCorrect = q >= 3;

  let easeFactor = state.easeFactor;
  let intervalDays = state.intervalDays;
  let repetitions = state.repetitions;
  let lapses = state.lapses;

  // SM-2 ease factor update
  easeFactor = easeFactor + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02));
  if (easeFactor < MIN_EASE) easeFactor = MIN_EASE;
  if (easeFactor > MAX_EASE) easeFactor = MAX_EASE;

  if (wasCorrect) {
    repetitions += 1;
    if (repetitions === 1) intervalDays = 1;
    else if (repetitions === 2) intervalDays = 6;
    else intervalDays = Math.round(intervalDays * easeFactor);

    // Dynamic adjustment: harder facts get shorter intervals
    if (state.difficultyWeight && state.difficultyWeight > 1) {
      intervalDays = Math.max(1, Math.round(intervalDays / state.difficultyWeight));
    }
    // Fast correct answers extend interval slightly
    if (
      state.timeSpentSeconds != null &&
      state.timeSpentSeconds > 0 &&
      state.timeSpentSeconds < 8 &&
      intervalDays > 6
    ) {
      intervalDays = Math.round(intervalDays * 1.15);
    }
  } else {
    repetitions = 0;
    lapses += 1;
    intervalDays = 0; // re-show soon
    easeFactor = Math.max(MIN_EASE, easeFactor - 0.15);
  }

  const nextReviewAt = new Date(now);
  if (intervalDays <= 0) {
    nextReviewAt.setMinutes(nextReviewAt.getMinutes() + 30);
  } else {
    nextReviewAt.setDate(nextReviewAt.getDate() + intervalDays);
  }

  // Confidence & mastery from quality
  const confidence = q / 5;
  const masteryScore = clamp(
    state.masteryScore ?? 0,
    0,
    MAX_MASTERY
  );

  return {
    easeFactor,
    intervalDays,
    repetitions,
    lapses,
    nextReviewAt,
    confidence,
    masteryScore,
  };
}

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

/**
 * Update `masteryScore` and `forgettingRisk` from a practice outcome.
 * Mastery requires repeated success — a single correct answer never maxes it.
 */
export function updateMastery(
  current: { masteryScore: number; attempts: number; correct: number; incorrect: number; streak: number; forgettingRisk: number },
  isCorrect: boolean,
  confidence: number
) {
  const attempts = current.attempts + 1;
  const correct = current.correct + (isCorrect ? 1 : 0);
  const incorrect = current.incorrect + (isCorrect ? 0 : 1);
  const streak = isCorrect ? current.streak + 1 : 0;

  const accuracy = attempts > 0 ? correct / attempts : 0;
  const accuracyComponent = accuracy * 55; // max 55 pts
  const streakComponent = Math.min(streak, 10) * 2; // max 20 pts
  const confidenceComponent = confidence * 15; // max 15 pts
  const attemptBonus = Math.min(attempts, 5) * 2; // max 10 pts — rewards depth

  let masteryScore = Math.round(
    accuracyComponent + streakComponent + confidenceComponent + attemptBonus
  );
  if (incorrect >= 2 && correctnessTrend(current) < 0) {
    masteryScore = Math.min(masteryScore, MASTERY_CAP_AFTER_LAPSES);
  }
  masteryScore = clamp(masteryScore, 0, MAX_MASTERY);

  // Forgetting risk: high when mastery low or streak broken recently
  const forgettingRisk = clamp(
    1 - masteryScore / 100 + (incorrect > 0 ? 0.15 : 0),
    0,
    0.95
  );

  return {
    attempts,
    correct,
    incorrect,
    streak,
    masteryScore,
    forgettingRisk,
    ...(isCorrect ? { lastCorrectAt: new Date() } : {}),
  };
}

function correctnessTrend(m: { correct: number; attempts: number }) {
  if (m.attempts < 2) return 0;
  return m.correct / m.attempts;
}

const MASTERY_CAP_AFTER_LAPSES = 60;

/** Prisma input helper for upserting user mastery after an outcome. */
export function masteryUpsertInput(
  userId: string,
  knowledgePointId: string,
  current: {
    attempts: number;
    correct: number;
    incorrect: number;
    streak: number;
    masteryScore: number;
    forgettingRisk: number;
    easeFactor: number;
    intervalDays: number;
    repetitions: number;
    lapses: number;
    reviewCount: number;
    nextReviewAt: Date;
    confidence: number;
  },
  isCorrect: boolean,
  quality: number,
  now: Date
): Prisma.UserKnowledgePointMasteryUpsertArgs {
  const sched = scheduleCard(
    {
      easeFactor: current.easeFactor,
      intervalDays: current.intervalDays,
      repetitions: current.repetitions,
      lapses: current.lapses,
      quality,
    },
    now
  );

  const mastery = updateMastery(
    {
      masteryScore: current.masteryScore,
      attempts: current.attempts,
      correct: current.correct,
      incorrect: current.incorrect,
      streak: current.streak,
      forgettingRisk: current.forgettingRisk,
    },
    isCorrect,
    sched.confidence
  );

  return {
    where: { userId_knowledgePointId: { userId, knowledgePointId } },
    update: {
      attempts: mastery.attempts,
      correct: mastery.correct,
      incorrect: mastery.incorrect,
      lastAttemptAt: now,
      ...(mastery.lastCorrectAt ? { lastCorrectAt: mastery.lastCorrectAt } : {}),
      confidence: sched.confidence,
      masteryScore: mastery.masteryScore,
      nextReviewAt: sched.nextReviewAt,
      reviewCount: { increment: 1 },
      streak: mastery.streak,
      forgettingRisk: mastery.forgettingRisk,
      easeFactor: sched.easeFactor,
      intervalDays: sched.intervalDays,
      repetitions: sched.repetitions,
      lapses: sched.lapses,
    },
    create: {
      userId,
      knowledgePointId,
      attempts: 1,
      correct: isCorrect ? 1 : 0,
      incorrect: isCorrect ? 0 : 1,
      lastAttemptAt: now,
      ...(isCorrect ? { lastCorrectAt: now } : {}),
      confidence: sched.confidence,
      masteryScore: isCorrect ? 40 : 0,
      nextReviewAt: sched.nextReviewAt,
      reviewCount: 1,
      streak: isCorrect ? 1 : 0,
      forgettingRisk: isCorrect ? 0.6 : 0.85,
      easeFactor: sched.easeFactor,
      intervalDays: sched.intervalDays,
      repetitions: sched.repetitions,
      lapses: sched.lapses,
    },
  };
}