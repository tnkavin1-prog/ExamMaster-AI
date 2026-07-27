/**
 * SM-2 spaced repetition algorithm (SuperMemo 2).
 *
 * Given a recall grade (0-5) and the card's current state, returns the new
 * easeFactor, interval (days), repetitions count, and next review date.
 *
 * Grade scale:
 *   5 = perfect, 4 = correct (hesitation), 3 = correct (hard),
 *   2 = wrong (easy to recall once shown), 1 = wrong, 0 = blackout.
 * A grade < 3 is treated as a lapse: repetitions reset, card is seen again soon.
 */

export interface SM2State {
  easeFactor: number;
  intervalDays: number;
  repetitions: number;
  lapses: number;
}

export interface SM2Result extends SM2State {
  nextReviewAt: Date;
  wasCorrect: boolean;
}

export const MIN_EASE = 1.3;

/** Compute the next scheduling state. `now` is injectable for testing. */
export function sm2(state: SM2State, quality: number, now: Date = new Date()): SM2Result {
  const q = Math.max(0, Math.min(5, Math.round(quality)));
  const wasCorrect = q >= 3;

  let { easeFactor, intervalDays, repetitions, lapses } = state;

  // Update ease factor (SM-2 formula), clamped to a sane minimum.
  easeFactor = easeFactor + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02));
  if (easeFactor < MIN_EASE) easeFactor = MIN_EASE;

  if (wasCorrect) {
    repetitions += 1;
    if (repetitions === 1) intervalDays = 1;
    else if (repetitions === 2) intervalDays = 6;
    else intervalDays = Math.round(intervalDays * easeFactor);
  } else {
    // Lapse: reset the streak and review again very soon.
    repetitions = 0;
    lapses += 1;
    intervalDays = 0; // due again today / next session
  }

  const nextReviewAt = new Date(now);
  if (intervalDays <= 0) {
    // Re-show within the same session window (~10 minutes).
    nextReviewAt.setMinutes(nextReviewAt.getMinutes() + 10);
  } else {
    nextReviewAt.setDate(nextReviewAt.getDate() + intervalDays);
  }

  return { easeFactor, intervalDays, repetitions, lapses, nextReviewAt, wasCorrect };
}

/** Map a flashcard self-rating to an SM-2 quality grade. */
export const RATING_TO_QUALITY = {
  again: 1, // forgot
  hard: 3, // recalled with difficulty
  good: 4, // recalled
  easy: 5, // perfect
} as const;

export type Rating = keyof typeof RATING_TO_QUALITY;
