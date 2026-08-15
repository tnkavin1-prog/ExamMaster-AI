import { describe, it, expect } from "vitest";
import { selectRecallQuestions, scoreCandidate } from "./selector";
import type { SelectionCandidate } from "./types";

function candidate(over: Partial<SelectionCandidate> = {}): SelectionCandidate {
  return {
    questionId: "q-" + Math.random().toString(36).slice(2, 8),
    clusterId: null,
    topic: null,
    importance: 20,
    state: "UNSEEN",
    eligibleSources: ["s1"],
    cohorts: [1],
    latestCohort: 1,
    timesSeen: 0,
    timesCorrect: 0,
    timesIncorrect: 0,
    incorrectStreak: 0,
    accuracy: 0,
    clusterSize: 1,
    nextDueAt: null,
    lastSeenAt: null,
    isDue: false,
    isOverdue: false,
    recentSessionShown: false,
    selectedInSession: false,
    clusterSelectedCount: 0,
    manualPriority: "NORMAL",
    excluded: false,
    cycleUnseen: true,
    lastCycleSeenAt: null,
    forgettingRisk: 0,
    difficulty: "MEDIUM",
    ...over,
  };
}

describe("selectRecallQuestions", () => {
  it("selects exactly the requested size from an ample pool", () => {
    const pool = Array.from({ length: 50 }, (_, i) => candidate({ state: "UNSEEN" }));
    const out = selectRecallQuestions({ candidates: pool, size: 10, seed: 42 });
    expect(out.selected).toHaveLength(10);
    expect(new Set(out.selected.map((s) => s.questionId)).size).toBe(10);
    expect(out.usedFallback).toBe(false);
  });

  it("prefers due questions over unseen ones", () => {
    const due = candidate({ state: "DUE", isDue: true, nextDueAt: new Date(2026, 7, 12), timesSeen: 1, timesCorrect: 1, importance: 20 });
    const unseen = candidate({ state: "UNSEEN" });
    const out = selectRecallQuestions({ candidates: [unseen, due], size: 1, seed: 7 });
    expect(out.selected[0].questionId).toBe(due.questionId);
  });

  it("penalises a question just shown in a previous session", () => {
    const recent = candidate({ state: "UNSEEN", recentSessionShown: true });
    const other = candidate({ state: "UNSEEN" });
    const out = selectRecallQuestions({
      candidates: [recent, other],
      size: 1,
      seed: 7,
      recentShownIds: [recent.questionId],
    });
    expect(out.selected[0].questionId).toBe(other.questionId);
  });

  it("limits cluster diversity (max 2 per cluster in the strict pass)", () => {
    const pool = [
      ...Array.from({ length: 20 }, (_, i) =>
        candidate({ clusterId: "c1", clusterSize: 20, state: "UNSEEN" }),
      ),
      ...Array.from({ length: 10 }, (_, i) =>
        candidate({ clusterId: "c" + (2 + i), clusterSize: 1, state: "UNSEEN" }),
      ),
    ];
    const out = selectRecallQuestions({ candidates: pool, size: 6, seed: 1 });
    // Two distinct clusters available; the first strict pass caps c1 at 2 and
    // fills the remaining slots with non-c1 questions.
    const c1Picks = out.selected.filter((s) => pool.find((p) => p.questionId === s.questionId)?.clusterId === "c1");
    expect(c1Picks.length).toBeLessThanOrEqual(2);
    expect(out.selected).toHaveLength(6);
  });

  it("fills with the best remaining candidates when the pool is tiny", () => {
    const pool = [candidate({ state: "UNSEEN" }), candidate({ state: "UNSEEN" })];
    const out = selectRecallQuestions({ candidates: pool, size: 10, seed: 3 });
    expect(out.selected).toHaveLength(2);
    expect(out.usedFallback).toBe(false); // failsafe second pass handles 2/10
  });

  it("returns pool statistics", () => {
    const pool = [
      candidate({ state: "DUE", isDue: true, timesSeen: 1, timesCorrect: 1 }),
      candidate({ state: "MASTERED", timesSeen: 5, timesCorrect: 5, nextDueAt: new Date(2026, 9, 1) }),
      candidate({ state: "UNSEEN" }),
      candidate({ state: "UNSEEN" }),
    ];
    const out = selectRecallQuestions({ candidates: pool, size: 4, seed: 5 });
    expect(out.pool.total).toBe(4);
    expect(out.pool.unseen).toBe(2);
    expect(out.pool.due).toBe(1);
    expect(out.pool.mastered).toBe(1);
  });

  it("never selects excluded questions", () => {
    const pool = [
      candidate({ state: "UNSEEN", excluded: true }),
      candidate({ state: "UNSEEN" }),
      candidate({ state: "UNSEEN" }),
      candidate({ state: "UNSEEN" }),
    ];
    const out = selectRecallQuestions({ candidates: pool, size: 10, seed: 11 });
    expect(out.selected.every((s) => s.questionId !== pool[0].questionId)).toBe(true);
    expect(out.selected).toHaveLength(3);
  });
});

describe("scoreCandidate", () => {
  it("scores unseen novelty above nothing else when equal", () => {
    const now = new Date(2026, 7, 13);
    const r1 = scoreCandidate(candidate({ state: "UNSEEN", questionId: "a" }), now, new Set(), false, () => 0.5);
    expect(r1.reasons).toContain("unseen");
    expect(r1.score).toBeGreaterThan(0);
  });

  it("adds a high-importance reason for top questions", () => {
    const now = new Date(2026, 7, 13);
    const r = scoreCandidate(candidate({ state: "SEEN", importance: 90, timesSeen: 1, timesCorrect: 1 }), now, new Set(), false, () => 0.5);
    expect(r.reasons).toContain("high_importance");
  });

  it("flags weak performers", () => {
    const now = new Date(2026, 7, 13);
    const r = scoreCandidate(
      candidate({ state: "LEARNING", timesSeen: 5, timesCorrect: 1, timesIncorrect: 4, accuracy: 0.2 }),
      now,
      new Set(),
      false,
      () => 0.5,
    );
    expect(r.reasons).toContain("weak_performance");
  });
});

describe("scoreCandidate (cycle-aware terms)", () => {
  const now = new Date(2026, 8, 1);
  const base = { state: "SEEN" as const, timesSeen: 2, timesCorrect: 1, timesIncorrect: 1, accuracy: 0.5, cycleUnseen: false };

  it("boosts unseen-in-cycle candidates and emits cycle_unseen", () => {
    const unseen = scoreCandidate(candidate({ ...base, cycleUnseen: true, questionId: "a" }), now, new Set(), false, () => 0.5);
    const seen = scoreCandidate(candidate({ ...base, questionId: "b" }), now, new Set(), false, () => 0.5);
    expect(unseen.reasons).toContain("cycle_unseen");
    expect(unseen.score).toBeGreaterThan(seen.score);
  });

  it("lets an overdue question beat a cycle-unseen one (spec priority)", () => {
    const overdue = candidate({ state: "OVERDUE", isDue: true, isOverdue: true, timesSeen: 3, timesCorrect: 1, timesIncorrect: 2, accuracy: 0.33, cycleUnseen: false, questionId: "a" });
    const unseenInCycle = candidate({ state: "SEEN", timesSeen: 2, timesCorrect: 2, accuracy: 1, cycleUnseen: true, questionId: "b" });
    const r1 = scoreCandidate(overdue, now, new Set(), false, () => 0.5);
    const r2 = scoreCandidate(unseenInCycle, now, new Set(), false, () => 0.5);
    expect(r1.score).toBeGreaterThan(r2.score);
  });

  it("orders by oldest-in-cycle first", () => {
    const older = scoreCandidate(candidate({ ...base, lastCycleSeenAt: new Date(2026, 7, 20), questionId: "a" }), now, new Set(), false, () => 0.5);
    const newer = scoreCandidate(candidate({ ...base, lastCycleSeenAt: new Date(2026, 7, 31), questionId: "b" }), now, new Set(), false, () => 0.5);
    expect(older.reasons).toContain("oldest_in_cycle");
    expect(older.score).toBeGreaterThan(newer.score);
  });

  it("boosts high forgetting risk and emits forgetting_risk", () => {
    const risky = scoreCandidate(candidate({ ...base, forgettingRisk: 0.9, questionId: "a" }), now, new Set(), false, () => 0.5);
    const safe = scoreCandidate(candidate({ ...base, forgettingRisk: 0.1, questionId: "b" }), now, new Set(), false, () => 0.5);
    expect(risky.reasons).toContain("forgetting_risk");
    expect(risky.score).toBeGreaterThan(safe.score);
  });

  it("softens the recency penalty for cycle-unseen but not for seen-in-cycle", () => {
    const yesterday = new Date(now.getTime() - 86400000);
    const unseen = scoreCandidate(
      candidate({ ...base, cycleUnseen: true, lastSeenAt: yesterday, questionId: "a" }),
      now,
      new Set(),
      false,
      () => 0.5,
    );
    const seenInCycle = scoreCandidate(
      candidate({ ...base, cycleUnseen: false, lastSeenAt: yesterday, questionId: "b" }),
      now,
      new Set(),
      false,
      () => 0.5,
    );
    expect(unseen.score).toBeGreaterThan(seenInCycle.score);
  });

  it("penalises a same-day repeat inside the cycle", () => {
    const today = new Date(now.getTime() - 3600000);
    const fresh = scoreCandidate(candidate({ ...base, lastCycleSeenAt: today, questionId: "a" }), now, new Set(), false, () => 0.5);
    const older = scoreCandidate(candidate({ ...base, lastCycleSeenAt: new Date(2026, 7, 10), questionId: "b" }), now, new Set(), false, () => 0.5);
    expect(fresh.score).toBeLessThan(older.score);
  });

  it("emits a difficulty reason for HARD questions", () => {
    const r = scoreCandidate(candidate({ ...base, difficulty: "HARD", questionId: "a" }), now, new Set(), false, () => 0.5);
    expect(r.reasons).toContain("difficulty");
  });
});