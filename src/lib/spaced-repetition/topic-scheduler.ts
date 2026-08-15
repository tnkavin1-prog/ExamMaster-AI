import { addDays, differenceInCalendarDays, startOfDay, isBefore, isSameDay, isAfter } from "date-fns";

export const REVISION_INTERVAL_DAYS = [1, 3, 7, 14, 30, 60, 90]; // R1..R7

export type RevisionStatus = "NOT_DUE" | "DUE_TODAY" | "OVERDUE" | "COMPLETED" | "SNOOZED";
export type TopicDifficulty = "EASY" | "MEDIUM" | "HARD";
export type RetentionRating = "EASY" | "GOOD" | "PARTIAL" | "FORGOT";

export interface CalculateNextRevisionResult {
  nextStep: number;
  nextRevisionDate: Date;
  isCompleted: boolean;
}

/**
 * Calculates the next revision date and step number based on current step and study date.
 * Step 0 = initial study. Step 1..7 = completed revisions.
 */
export function calculateNextRevisionDate(
  studyDate: Date,
  currentStep: number,
  completionDate: Date = new Date()
): CalculateNextRevisionResult {
  const nextStep = currentStep + 1;

  if (nextStep > REVISION_INTERVAL_DAYS.length) {
    return {
      nextStep: REVISION_INTERVAL_DAYS.length,
      nextRevisionDate: studyDate,
      isCompleted: true,
    };
  }

  // Calculate target date based on original study date interval
  const targetDaysFromStudy = REVISION_INTERVAL_DAYS[nextStep - 1];
  let nextDate = addDays(startOfDay(studyDate), targetDaysFromStudy);

  // If completion date is later than the scheduled target date, compute next date relative to completion
  const today = startOfDay(completionDate);
  if (isBefore(nextDate, today)) {
    const deltaDays =
      targetDaysFromStudy -
      (nextStep > 1 ? REVISION_INTERVAL_DAYS[nextStep - 2] : 0);
    nextDate = addDays(today, Math.max(1, deltaDays));
  }

  return {
    nextStep,
    nextRevisionDate: nextDate,
    isCompleted: false,
  };
}

/**
 * Derives current status for a study topic given target revision date and state.
 */
export function deriveTopicStatus(
  nextRevisionDate: Date,
  currentStep: number,
  snoozedUntil?: Date | null,
  now: Date = new Date()
): RevisionStatus {
  if (currentStep >= REVISION_INTERVAL_DAYS.length) {
    return "COMPLETED";
  }

  if (snoozedUntil && isAfter(new Date(snoozedUntil), now)) {
    return "SNOOZED";
  }

  const today = startOfDay(now);
  const targetDay = startOfDay(new Date(nextRevisionDate));

  if (isBefore(targetDay, today)) {
    return "OVERDUE";
  }
  if (isSameDay(targetDay, today)) {
    return "DUE_TODAY";
  }
  return "NOT_DUE";
}

/**
 * Calculates study day number relative to program start date.
 */
export function calculateDayNumber(studyDate: Date, programStartDate?: Date): number {
  if (!programStartDate) return 1;
  const diff = differenceInCalendarDays(startOfDay(studyDate), startOfDay(programStartDate));
  return Math.max(1, diff + 1);
}

export interface SortableTopic {
  id: string;
  title: string;
  subject: string;
  difficulty: string;
  currentStep: number;
  nextRevisionDate: Date | string;
  status: string;
  snoozedUntil?: Date | string | null;
  lastRetention?: string | null;
  studyDate: Date | string;
}

/**
 * Smart revision priority sorter:
 * 1. OVERDUE (most overdue first)
 * 2. DUE_TODAY
 * 3. Missed / Partial retention / HARD difficulty
 * 4. NOT_DUE
 * 5. SNOOZED / COMPLETED
 */
export function sortTopicsBySmartPriority<T extends SortableTopic>(topics: T[]): T[] {
  const statusWeight: Record<string, number> = {
    OVERDUE: 1,
    DUE_TODAY: 2,
    NOT_DUE: 3,
    SNOOZED: 4,
    COMPLETED: 5,
  };

  const difficultyWeight: Record<string, number> = {
    HARD: 3,
    MEDIUM: 2,
    EASY: 1,
  };

  return [...topics].sort((a, b) => {
    const weightA = statusWeight[a.status] ?? 99;
    const weightB = statusWeight[b.status] ?? 99;

    if (weightA !== weightB) {
      return weightA - weightB;
    }

    // If both OVERDUE, older nextRevisionDate goes first
    if (a.status === "OVERDUE" && b.status === "OVERDUE") {
      return (
        new Date(a.nextRevisionDate).getTime() - new Date(b.nextRevisionDate).getTime()
      );
    }

    // Difficulty tie-breaker
    const diffA = difficultyWeight[a.difficulty] ?? 2;
    const diffB = difficultyWeight[b.difficulty] ?? 2;
    if (diffA !== diffB) {
      return diffB - diffA; // Harder first
    }

    // Lower completed steps first (needs more attention)
    if (a.currentStep !== b.currentStep) {
      return a.currentStep - b.currentStep;
    }

    // Subject alphabetical
    return a.title.localeCompare(b.title);
  });
}
