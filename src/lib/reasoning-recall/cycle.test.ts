import { describe, expect, it } from "vitest";
import {
  cycleCompletionPct,
  isCycleComplete,
  nextCycleNumber,
  progressOf,
  reconcileCycleCounts,
  type CycleSnapshot,
} from "./cycle";

const activeCycle: CycleSnapshot = {
  cycleNumber: 1,
  subject: "ALL",
  totalEligible: 1200,
  seenCount: 450,
  status: "ACTIVE",
};

describe("isCycleComplete", () => {
  it("completes when seenCount reaches totalEligible", () => {
    expect(isCycleComplete({ ...activeCycle, seenCount: 1200 })).toBe(true);
    expect(isCycleComplete({ ...activeCycle, seenCount: 1300 })).toBe(true);
  });

  it("is incomplete while seenCount is below totalEligible", () => {
    expect(isCycleComplete(activeCycle)).toBe(false);
  });

  it("completes immediately when the eligible pool is empty", () => {
    expect(isCycleComplete({ ...activeCycle, totalEligible: 0, seenCount: 0 })).toBe(true);
  });
});

describe("progressOf", () => {
  it("returns the raw fraction", () => {
    expect(progressOf(activeCycle)).toBeCloseTo(450 / 1200, 5);
  });

  it("clamps to 1 when complete", () => {
    expect(progressOf({ ...activeCycle, seenCount: 2000 })).toBe(1);
  });

  it("returns 0 for an untouched cycle", () => {
    expect(progressOf({ ...activeCycle, seenCount: 0 })).toBe(0);
  });

  it("handles a zero-eligible pool without dividing by zero", () => {
    expect(progressOf({ ...activeCycle, totalEligible: 0, seenCount: 0 })).toBe(1);
  });
});

describe("cycleCompletionPct", () => {
  it("returns the 37.5% example (450/1200)", () => {
    expect(cycleCompletionPct(activeCycle)).toBeCloseTo(37.5, 1);
  });

  it("clamps to 100", () => {
    expect(cycleCompletionPct({ ...activeCycle, seenCount: 1200 })).toBe(100);
  });

  it("rounds to one decimal", () => {
    expect(cycleCompletionPct({ ...activeCycle, seenCount: 333 })).toBeCloseTo(27.8, 0);
  });
});

describe("nextCycleNumber", () => {
  it("is current + 1", () => {
    expect(nextCycleNumber(activeCycle.cycleNumber)).toBe(2);
    expect(nextCycleNumber(0)).toBe(1);
  });
});

describe("reconcileCycleCounts", () => {
  it("counts distinct stamped questions", () => {
    const stamped = [{ questionId: "q1" }, { questionId: "q1" }, { questionId: "q2" }];
    expect(reconcileCycleCounts(stamped, 5).seenCount).toBe(2);
  });

  it("derives completion from the reconciled count", () => {
    const r = reconcileCycleCounts([{ questionId: "q1" }, { questionId: "q2" }], 2);
    expect(r.seenCount).toBe(2);
    expect(r.status).toBe("COMPLETED");
  });

  it("keeps the cycle active while incomplete", () => {
    const r = reconcileCycleCounts([{ questionId: "q1" }], 2);
    expect(r.status).toBe("ACTIVE");
  });

  it("treats an empty pool as complete", () => {
    const r = reconcileCycleCounts([], 0);
    expect(r.status).toBe("COMPLETED");
    expect(r.seenCount).toBe(0);
  });
});