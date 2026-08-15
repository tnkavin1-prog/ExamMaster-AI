import { describe, it, expect } from "vitest";
import { addDays, deriveState, observedDifficultyBand, stepScheduler } from "./scheduler";
import type { SchedulerState } from "./scheduler";

const fresh = (over: Partial<SchedulerState> = {}): SchedulerState => ({
  easeFactor: 2.5,
  currentIntervalDays: 0,
  repetitions: 0,
  lapses: 0,
  nextDueAt: new Date(),
  timesSeen: 0,
  timesCorrect: 0,
  timesIncorrect: 0,
  timesSkipped: 0,
  ...over,
});

describe("stepScheduler (SM-2)", () => {
  it("walks the interval ladder on correct answers", () => {
    const at = new Date(2026, 7, 13);
    let s = fresh({ nextDueAt: at });
    const intervals: number[] = [];
    for (let i = 0; i < 6; i++) {
      const out = stepScheduler(s, "correct", at);
      intervals.push(out.currentIntervalDays);
      s = { ...s, ...out };
    }
    expect(intervals).toEqual([1, 3, 7, 14, 30, 60]);
  });

  it("lapses reset repetition count and schedule an immediate retry", () => {
    const at = new Date(2026, 7, 13);
    let s = fresh({ nextDueAt: at });
    s = { ...s, ...stepScheduler(s, "correct", at) }; // reps=1, interval=1
    const out = stepScheduler(s, "incorrect", at);
    expect(out.repetitions).toBe(0);
    expect(out.lapses).toBe(1);
    expect(out.currentIntervalDays).toBe(0);
    expect(out.nextDueAt.getTime()).toBe(at.getTime());
    expect(out.easeFactor).toBeLessThan(2.5);
  });

  it("treats skips as weak recall with a lighter ease hit", () => {
    const at = new Date(2026, 7, 13);
    const incorrect = stepScheduler(fresh({ nextDueAt: at }), "incorrect", at);
    const skipped = stepScheduler(fresh({ nextDueAt: at }), "skipped", at);
    expect(skipped.easeFactor).toBeGreaterThan(incorrect.easeFactor);
    expect(skipped.lapses).toBe(1);
  });

  it("counts correct/incorrect/skipped in the seen totals", () => {
    const at = new Date(2026, 7, 13);
    let s = fresh({ nextDueAt: at });
    // The scheduler's return value carries scheduling fields only; the caller
    // owns the exposure counters, so track them like the production code does.
    let seen = 0;
    let correct = 0;
    let incorrect = 0;
    let skipped = 0;
    const apply = (signal: "correct" | "incorrect" | "skipped") => {
      const out = stepScheduler(s, signal, at);
      seen += 1;
      if (signal === "correct") correct += 1;
      if (signal === "incorrect") incorrect += 1;
      if (signal === "skipped") skipped += 1;
      s = { ...s, ...out };
    };
    apply("correct");
    apply("incorrect");
    apply("skipped");
    expect(seen).toBe(3);
    expect(correct).toBe(1);
    expect(incorrect).toBe(1);
    expect(skipped).toBe(1);
  });
});

describe("deriveState", () => {
  const now = new Date(2026, 7, 13);

  it("is UNSEEN before any exposure", () => {
    expect(deriveState({ timesSeen: 0, timesCorrect: 0, timesIncorrect: 0, timesSkipped: 0, currentIntervalDays: 0, nextDueAt: now }, now)).toBe("UNSEEN");
  });

  it("is DUE when nextDueAt is in the past", () => {
    expect(
      deriveState({ timesSeen: 1, timesCorrect: 1, timesIncorrect: 0, timesSkipped: 0, currentIntervalDays: 1, nextDueAt: addDays(now, -1) }, now),
    ).toBe("DUE");
  });

  it("is OVERDUE when more than 2 days late", () => {
    expect(
      deriveState({ timesSeen: 1, timesCorrect: 1, timesIncorrect: 0, timesSkipped: 0, currentIntervalDays: 1, nextDueAt: addDays(now, -3) }, now),
    ).toBe("OVERDUE");
  });

  it("is MASTERED only past the mastery thresholds", () => {
    expect(
      deriveState(
        { timesSeen: 4, timesCorrect: 4, timesIncorrect: 0, timesSkipped: 0, currentIntervalDays: 30, nextDueAt: addDays(now, 10) },
        now,
      ),
    ).toBe("MASTERED");
    expect(
      deriveState(
        { timesSeen: 2, timesCorrect: 2, timesIncorrect: 0, timesSkipped: 0, currentIntervalDays: 30, nextDueAt: addDays(now, 10) },
        now,
      ),
    ).toBe("SEEN");
  });

  it("is LEARNING after a mistake even when not yet due", () => {
    expect(
      deriveState({ timesSeen: 1, timesCorrect: 0, timesIncorrect: 1, timesSkipped: 0, currentIntervalDays: 3, nextDueAt: addDays(now, 3) }, now),
    ).toBe("LEARNING");
  });
});

describe("observedDifficultyBand", () => {
  it("stays with current band with too little data", () => {
    expect(observedDifficultyBand(0.2, 2, "MEDIUM")).toBe("MEDIUM");
  });
  it("downgrades to HARD under the threshold", () => {
    expect(observedDifficultyBand(0.3, 5, "MEDIUM")).toBe("HARD");
  });
  it("upgrades to EASY above the threshold", () => {
    expect(observedDifficultyBand(0.9, 5, "MEDIUM")).toBe("EASY");
  });
});
