/**
 * Cycle engine (Recall 2.0) — pure helpers over a RecallCycle snapshot.
 *
 * A cycle answers "has the eligible pool been exposed?" (coverage), which
 * is independent from spaced repetition (when an item should return). The
 * two meet only inside the selector.
 */

export interface CycleSnapshot {
  cycleNumber: number;
  subject: string;
  totalEligible: number;
  seenCount: number;
  status: "ACTIVE" | "COMPLETED";
}

/** A cycle is complete once the whole (current cumulative) pool was seen. */
export function isCycleComplete(cycle: Pick<CycleSnapshot, "seenCount" | "totalEligible">): boolean {
  return cycle.seenCount >= cycle.totalEligible;
}

/** 0..1 coverage fraction, clamped. An empty pool counts as fully covered. */
export function progressOf(cycle: Pick<CycleSnapshot, "seenCount" | "totalEligible">): number {
  if (cycle.totalEligible <= 0) return 1;
  return Math.min(1, cycle.seenCount / cycle.totalEligible);
}

/** Coverage as a percentage (0..100), one decimal. */
export function cycleCompletionPct(cycle: Pick<CycleSnapshot, "seenCount" | "totalEligible">): number {
  if (cycle.totalEligible <= 0) return 100;
  return Math.min(100, Math.round((cycle.seenCount / cycle.totalEligible) * 1000) / 10);
}

/** The next cycle number for a (user, subject) pair. */
export function nextCycleNumber(current: number): number {
  return current + 1;
}

/**
 * Reconciles a cycle's counters against the actual per-question stamping:
 * seenCount = distinct questions stamped in this cycle+scope. Returns the
 * corrected snapshot with the derived status.
 */
export function reconcileCycleCounts(
  stampedRows: { questionId: string }[],
  totalEligible: number,
): CycleSnapshot {
  const seenCount = new Set(stampedRows.map((r) => r.questionId)).size;
  return {
    cycleNumber: 0,
    subject: "ALL",
    totalEligible,
    seenCount,
    status: isCycleComplete({ seenCount, totalEligible }) ? "COMPLETED" : "ACTIVE",
  };
}