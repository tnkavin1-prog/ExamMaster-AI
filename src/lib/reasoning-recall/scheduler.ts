/**
 * SM-2-style scheduler for the recall engine.
 *
 * Correct answers push the review date out along a configurable interval
 * ladder; incorrect (or repeatedly skipped) answers pull it back in. The
 * per-question state (easeFactor, interval, repetitions, lapses) is stored
 * per user so each learner has an independent schedule.
 */
import { RECALL_CONFIG } from "./config";
import type { ExposureState } from "./types";

export interface SchedulerState {
  easeFactor: number;
  currentIntervalDays: number;
  repetitions: number;
  lapses: number;
  nextDueAt: Date;
  timesSeen: number;
  timesCorrect: number;
  timesIncorrect: number;
  timesSkipped: number;
}

export interface ScheduledUpdate {
  state: "UNSEEN" | "SEEN" | "LEARNING" | "MASTERED" | "DUE" | "OVERDUE";
  easeFactor: number;
  currentIntervalDays: number;
  repetitions: number;
  lapses: number;
  nextDueAt: Date;
}

const now = () => new Date();

/**
 * Apply one answer to the scheduler state.
 * signal: "correct" | "incorrect" | "skipped"
 */
export function stepScheduler(
  state: SchedulerState,
  signal: "correct" | "incorrect" | "skipped",
  at: Date = now(),
): ScheduledUpdate {
  const seen = state.timesSeen + 1;
  const correct = state.timesCorrect + (signal === "correct" ? 1 : 0);
  const incorrect = state.timesIncorrect + (signal === "incorrect" ? 1 : 0);
  const skipped = state.timesSkipped + (signal === "skipped" ? 1 : 0);

  let ease = state.easeFactor;
  let reps = state.repetitions;
  let lapses = state.lapses;
  let interval = state.currentIntervalDays;

  if (signal === "correct") {
    // Quality 4 (confident recall). SM-2 ease update with q=4.
    ease = Math.max(1.3, ease + (0.1 - (5 - 4) * (0.08 + (5 - 4) * 0.02)));
    reps += 1;
    const ladder = RECALL_CONFIG.spacedRepetitionIntervals;
    if (reps <= ladder.length) {
      interval = ladder[reps - 1];
    } else {
      interval = Math.round(interval * ease);
    }
  } else if (signal === "incorrect") {
    // Lapse: bring the question back very soon.
    reps = 0;
    lapses += 1;
    ease = Math.max(1.3, ease - 0.2);
    interval = 0;
  } else {
    // Skipped: treat as weak recall — schedule an early re-review but be
    // less aggressive than a full lapse.
    reps = 0;
    lapses += 1;
    ease = Math.max(1.3, ease - 0.05);
    interval = 0;
  }

  const nextDueAt = addDays(at, interval);

  return {
    state: deriveState({ ...state, nextDueAt, currentIntervalDays: interval, timesSeen: seen, timesCorrect: correct, timesIncorrect: incorrect }, at),
    easeFactor: ease,
    currentIntervalDays: interval,
    repetitions: reps,
    lapses,
    nextDueAt,
  };
}

/** Derive the exposure state at a given moment. */
export function deriveState(
  s: Pick<
    SchedulerState,
    "timesSeen" | "timesCorrect" | "timesIncorrect" | "timesSkipped" | "currentIntervalDays" | "nextDueAt"
  >,
  at: Date = now(),
): ExposureState {
  if (s.timesSeen === 0) return "UNSEEN";
  const accuracy = s.timesSeen > 0 ? s.timesCorrect / s.timesSeen : 0;
  const due = s.nextDueAt.getTime() <= at.getTime();
  const overdue = due && at.getTime() - s.nextDueAt.getTime() > 2 * 86400000;

  if (s.timesCorrect >= RECALL_CONFIG.mastery.minSeen && accuracy >= RECALL_CONFIG.mastery.minAccuracy && s.currentIntervalDays >= RECALL_CONFIG.mastery.minIntervalDays && !due) {
    return "MASTERED";
  }
  if (overdue) return "OVERDUE";
  if (due) return "DUE";
  if (s.timesIncorrect >= 1 || s.timesSkipped >= 1) return "LEARNING";
  return "SEEN";
}

/** Merge the observed difficulty from performance data into a stored band. */
export function observedDifficultyBand(
  accuracy: number, // 0-1 across all attempts
  attempts: number,
  current: "EASY" | "MEDIUM" | "HARD",
): "EASY" | "MEDIUM" | "HARD" {
  if (attempts < 3) return current;
  if (accuracy <= RECALL_CONFIG.observedDifficulty.hardBelow) return "HARD";
  if (accuracy >= RECALL_CONFIG.observedDifficulty.easyAbove) return "EASY";
  return "MEDIUM";
}

export function addDays(d: Date, days: number): Date {
  const x = new Date(d);
  x.setDate(x.getDate() + days);
  return x;
}