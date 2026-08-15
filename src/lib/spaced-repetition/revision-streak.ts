import { startOfDay, differenceInCalendarDays } from "date-fns";

export interface RevisionStreakResult {
  /** Consecutive revision days ending at today (or yesterday, still alive). */
  currentStreak: number;
  /** Longest run of consecutive revision days ever recorded. */
  longestStreak: number;
}

/**
 * Compute a learner's revision streak from their completed-revision activity.
 *
 * A "revision day" is a local calendar day with at least one completed
 * revision activity (e.g. a `TopicRevisionLog.completedAt`). Consecutive
 * calendar days form a streak.
 *
 * Semantics follow the project's existing local-calendar-day convention
 * (see `startOfDay` / `differenceInCalendarDays` usage in the revision
 * scheduler and `xp.ts`):
 * - The current streak is alive when the most recent activity day is today
 *   OR yesterday — a day without activity is not a miss until it is in the
 *   past. This mirrors the "today or yesterday still counts" rule used by
 *   the existing streak bookkeeping.
 * - If the most recent activity day is older than yesterday the current
 *   streak has been broken and reads 0.
 * - Duplicate records and multiple activities on the same day count once.
 * - Records are sorted internally, so input order does not matter.
 * - Future-dated records are ignored so they can never inflate a streak.
 *
 * `today` is injectable for testing; only its local calendar day matters.
 */
export function calculateRevisionStreak(
  completedDates: Array<Date | string>,
  today: Date = new Date(),
): RevisionStreakResult {
  const todayStart = startOfDay(today);

  // Collect unique local calendar days, dropping invalid or future-dated records.
  const daySet = new Set<number>();
  for (const value of completedDates) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) continue;
    const dayStart = startOfDay(date).getTime();
    if (dayStart > todayStart.getTime()) continue;
    daySet.add(dayStart);
  }

  if (daySet.size === 0) {
    return { currentStreak: 0, longestStreak: 0 };
  }

  const days = [...daySet].sort((a, b) => a - b);

  // Walk the sorted days once: track the longest run and the run ending at
  // the most recent activity day.
  let longestStreak = 0;
  let runEndingAtLast = 0;
  for (let i = 0; i < days.length; i++) {
    const isConsecutive =
      i === 0 ||
      differenceInCalendarDays(new Date(days[i]), new Date(days[i - 1])) === 1;
    runEndingAtLast = isConsecutive ? runEndingAtLast + 1 : 1;
    longestStreak = Math.max(longestStreak, runEndingAtLast);
  }

  const lastDay = days[days.length - 1];
  const daysSinceLastActivity = differenceInCalendarDays(
    todayStart,
    new Date(lastDay),
  );

  const currentStreak = daysSinceLastActivity <= 1 ? runEndingAtLast : 0;

  return { currentStreak, longestStreak };
}
