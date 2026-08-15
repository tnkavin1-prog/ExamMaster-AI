import { format } from "date-fns";
import { describe, it, expect } from "vitest";
import {
  calculateNextRevisionDate,
  deriveTopicStatus,
  calculateDayNumber,
  sortTopicsBySmartPriority,
  REVISION_INTERVAL_DAYS,
} from "./topic-scheduler";

describe("Topic Spaced Repetition Scheduler", () => {
  it("calculates correct revision schedule from study date", () => {
    const studyDate = new Date(2026, 7, 13); // Aug 13 local time

    // R1: +1 day -> Aug 14
    const r1 = calculateNextRevisionDate(studyDate, 0, studyDate);
    expect(r1.nextStep).toBe(1);
    expect(r1.isCompleted).toBe(false);
    expect(format(r1.nextRevisionDate, "yyyy-MM-dd")).toBe("2026-08-14");

    // R2: +3 days -> Aug 16
    const r2 = calculateNextRevisionDate(studyDate, 1, studyDate);
    expect(r2.nextStep).toBe(2);
    expect(format(r2.nextRevisionDate, "yyyy-MM-dd")).toBe("2026-08-16");

    // R3: +7 days -> Aug 20
    const r3 = calculateNextRevisionDate(studyDate, 2, studyDate);
    expect(r3.nextStep).toBe(3);
    expect(format(r3.nextRevisionDate, "yyyy-MM-dd")).toBe("2026-08-20");

    // R7: +90 days -> Nov 11
    const r7 = calculateNextRevisionDate(studyDate, 6, studyDate);
    expect(r7.nextStep).toBe(7);
    expect(format(r7.nextRevisionDate, "yyyy-MM-dd")).toBe("2026-11-11");
  });

  it("derives status accurately", () => {
    const now = new Date("2026-08-15T12:00:00Z");

    // Overdue
    expect(deriveTopicStatus(new Date("2026-08-14T00:00:00Z"), 1, null, now)).toBe("OVERDUE");

    // Due today
    expect(deriveTopicStatus(new Date("2026-08-15T00:00:00Z"), 1, null, now)).toBe("DUE_TODAY");

    // Not due
    expect(deriveTopicStatus(new Date("2026-08-16T00:00:00Z"), 1, null, now)).toBe("NOT_DUE");

    // Snoozed
    expect(
      deriveTopicStatus(new Date("2026-08-15T00:00:00Z"), 1, new Date("2026-08-16T00:00:00Z"), now)
    ).toBe("SNOOZED");

    // Completed (step 7)
    expect(deriveTopicStatus(new Date("2026-08-15T00:00:00Z"), 7, null, now)).toBe("COMPLETED");
  });

  it("sorts topics by smart priority: OVERDUE -> DUE_TODAY -> NOT_DUE", () => {
    const topics = [
      {
        id: "1",
        title: "Topic 1",
        subject: "Mathematics",
        difficulty: "MEDIUM",
        currentStep: 1,
        nextRevisionDate: "2026-08-16",
        status: "NOT_DUE",
        studyDate: "2026-08-13",
      },
      {
        id: "2",
        title: "Topic 2",
        subject: "English",
        difficulty: "HARD",
        currentStep: 1,
        nextRevisionDate: "2026-08-14",
        status: "OVERDUE",
        studyDate: "2026-08-13",
      },
      {
        id: "3",
        title: "Topic 3",
        subject: "Reasoning",
        difficulty: "EASY",
        currentStep: 1,
        nextRevisionDate: "2026-08-15",
        status: "DUE_TODAY",
        studyDate: "2026-08-13",
      },
    ];

    const sorted = sortTopicsBySmartPriority(topics);
    expect(sorted.map((t) => t.id)).toEqual(["2", "3", "1"]);
  });
});
