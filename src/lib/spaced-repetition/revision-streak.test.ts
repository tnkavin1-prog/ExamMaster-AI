import { describe, it, expect } from "vitest";
import { calculateRevisionStreak } from "./revision-streak";

/**
 * Build a Date in LOCAL time (month is 0-indexed), defaulting to midday so
 * the local calendar day is unambiguous and tests stay timezone-robust.
 */
function at(y: number, m: number, d: number, h = 12, min = 0): Date {
  return new Date(y, m, d, h, min);
}

describe("calculateRevisionStreak", () => {
  it("returns zero streak when there is no revision activity", () => {
    expect(calculateRevisionStreak([], at(2026, 7, 15))).toEqual({
      currentStreak: 0,
      longestStreak: 0,
    });
  });

  it("counts a single revision day today as a 1-day streak", () => {
    expect(calculateRevisionStreak([at(2026, 7, 15, 9)], at(2026, 7, 15, 18))).toEqual({
      currentStreak: 1,
      longestStreak: 1,
    });
  });

  it("keeps the current streak alive when the latest activity is yesterday", () => {
    expect(calculateRevisionStreak([at(2026, 7, 14, 9)], at(2026, 7, 15, 12))).toEqual({
      currentStreak: 1,
      longestStreak: 1,
    });
  });

  it("treats a streak older than yesterday as broken (current 0)", () => {
    expect(calculateRevisionStreak([at(2026, 7, 12, 9)], at(2026, 7, 15, 12))).toEqual({
      currentStreak: 0,
      longestStreak: 1,
    });
  });

  it("counts consecutive calendar days", () => {
    const dates = [at(2026, 7, 13), at(2026, 7, 14), at(2026, 7, 15)];
    expect(calculateRevisionStreak(dates, at(2026, 7, 15))).toEqual({
      currentStreak: 3,
      longestStreak: 3,
    });
  });

  it("keeps a consecutive streak alive when it ends yesterday", () => {
    const dates = [at(2026, 7, 12), at(2026, 7, 13), at(2026, 7, 14)];
    expect(calculateRevisionStreak(dates, at(2026, 7, 15))).toEqual({
      currentStreak: 3,
      longestStreak: 3,
    });
  });

  it("tracks the longest streak across a gap", () => {
    const dates = [
      at(2026, 7, 1),
      at(2026, 7, 2),
      at(2026, 7, 3), // run of 3
      at(2026, 7, 5), // gap
      at(2026, 7, 10),
      at(2026, 7, 11),
      at(2026, 7, 12),
      at(2026, 7, 13), // run of 4
    ];
    expect(calculateRevisionStreak(dates, at(2026, 7, 13))).toEqual({
      currentStreak: 4,
      longestStreak: 4,
    });
  });

  it("resets the current streak to 0 when broken but keeps the longest", () => {
    const dates = [
      at(2026, 7, 1),
      at(2026, 7, 2),
      at(2026, 7, 3), // longest run of 3
      at(2026, 7, 8), // gap
      at(2026, 7, 10), // recent activity, now stale
    ];
    expect(calculateRevisionStreak(dates, at(2026, 7, 15))).toEqual({
      currentStreak: 0,
      longestStreak: 3,
    });
  });

  it("counts multiple activities on the same day as a single revision day", () => {
    const dates = [
      at(2026, 7, 14, 8),
      at(2026, 7, 14, 12),
      at(2026, 7, 14, 20), // same day
      at(2026, 7, 15, 9),
    ];
    expect(calculateRevisionStreak(dates, at(2026, 7, 15))).toEqual({
      currentStreak: 2,
      longestStreak: 2,
    });
  });

  it("handles activities given out of chronological order", () => {
    const dates = [at(2026, 7, 15), at(2026, 7, 13), at(2026, 7, 14)];
    expect(calculateRevisionStreak(dates, at(2026, 7, 15))).toEqual({
      currentStreak: 3,
      longestStreak: 3,
    });
  });

  it("deduplicates duplicate activity records", () => {
    const d = at(2026, 7, 14);
    const dates = [
      d,
      new Date(d),
      at(2026, 7, 14, 23),
      at(2026, 7, 15, 1),
      at(2026, 7, 15, 1, 30),
    ];
    expect(calculateRevisionStreak(dates, at(2026, 7, 15))).toEqual({
      currentStreak: 2,
      longestStreak: 2,
    });
  });

  it("ignores future-dated records", () => {
    const dates = [
      at(2026, 7, 14), // yesterday
      at(2026, 7, 16),
      at(2026, 7, 17), // future — must be ignored
    ];
    expect(calculateRevisionStreak(dates, at(2026, 7, 15))).toEqual({
      currentStreak: 1,
      longestStreak: 1,
    });
  });

  it("returns zero when only future-dated records exist", () => {
    expect(calculateRevisionStreak([at(2026, 7, 16), at(2026, 7, 17)], at(2026, 7, 15))).toEqual({
      currentStreak: 0,
      longestStreak: 0,
    });
  });

  it("accepts string dates (local time)", () => {
    const dates = [
      "2026-08-13T12:00:00",
      "2026-08-14T12:00:00",
      "2026-08-15T12:00:00",
    ];
    expect(calculateRevisionStreak(dates, at(2026, 7, 15))).toEqual({
      currentStreak: 3,
      longestStreak: 3,
    });
  });

  it("ignores invalid date records", () => {
    const dates = [at(2026, 7, 14), "not-a-date", new Date("invalid")];
    expect(calculateRevisionStreak(dates, at(2026, 7, 15))).toEqual({
      currentStreak: 1,
      longestStreak: 1,
    });
  });

  it("defaults today to the actual current date", () => {
    const today = new Date();
    expect(calculateRevisionStreak([today])).toEqual({
      currentStreak: 1,
      longestStreak: 1,
    });
  });

  it("does not let a late-evening activity bleed into the next calendar day", () => {
    // Aug 14 23:30 and Aug 15 00:30 are two distinct local revision days.
    const dates = [at(2026, 7, 14, 23, 30), at(2026, 7, 15, 0, 30)];
    expect(calculateRevisionStreak(dates, at(2026, 7, 15, 12))).toEqual({
      currentStreak: 2,
      longestStreak: 2,
    });
  });
});
