import { describe, expect, it } from "vitest";
import {
  inCumulativeScope,
  isEligible,
  scopeMatches,
  type EligibilityInput,
} from "./eligibility";

const base: EligibilityInput = {
  status: "ACTIVE",
  verificationStatus: "VERIFIED",
  excluded: false,
  manualPriority: "NORMAL",
  sourceLinks: [{ cohortDay: 1, subject: "Reasoning" }],
  cutoffDay: 1,
  subjectScope: null,
};

describe("isEligible", () => {
  it("accepts an ACTIVE, VERIFIED, in-scope question", () => {
    expect(isEligible(base)).toBe(true);
  });

  it("excludes unverified questions", () => {
    expect(
      isEligible({ ...base, verificationStatus: "NEEDS_VERIFICATION" }),
    ).toBe(false);
    expect(isEligible({ ...base, verificationStatus: "NEEDS_REVIEW" })).toBe(false);
    expect(isEligible({ ...base, verificationStatus: "REJECTED" })).toBe(false);
  });

  it("excludes archived questions", () => {
    expect(isEligible({ ...base, status: "ARCHIVED" })).toBe(false);
  });

  it("excludes flagged questions", () => {
    expect(isEligible({ ...base, excluded: true })).toBe(false);
  });

  it("excludes IGNORE-priority questions", () => {
    expect(isEligible({ ...base, manualPriority: "IGNORE" })).toBe(false);
  });

  it("includes HIGH/NORMAL/LOW priorities", () => {
    expect(isEligible({ ...base, manualPriority: "HIGH" })).toBe(true);
    expect(isEligible({ ...base, manualPriority: "LOW" })).toBe(true);
  });
});

describe("inCumulativeScope", () => {
  it("includes sources at or before the cutoff day", () => {
    expect(inCumulativeScope({ cohortDay: 1, subject: null }, 2)).toBe(true);
    expect(inCumulativeScope({ cohortDay: 2, subject: null }, 2)).toBe(true);
    expect(inCumulativeScope({ cohortDay: 3, subject: null }, 2)).toBe(false);
  });

  it("a question is in scope when any source link is within the cutoff", () => {
    expect(
      isEligible({
        ...base,
        sourceLinks: [
          { cohortDay: 9, subject: null },
          { cohortDay: 1, subject: null },
        ],
        cutoffDay: 2,
      }),
    ).toBe(true);
  });
});

describe("scopeMatches", () => {
  it("null scope matches everything", () => {
    expect(scopeMatches(["Reasoning"], null)).toBe(true);
    expect(scopeMatches([null], null)).toBe(true);
    expect(scopeMatches([], null)).toBe(true);
  });

  it("ALL scope matches everything including null-subject sources", () => {
    expect(scopeMatches(["Reasoning"], "ALL")).toBe(true);
    expect(scopeMatches([null], "ALL")).toBe(true);
    expect(scopeMatches([], "ALL")).toBe(true);
  });

  it("subject scope matches when any source link has that subject", () => {
    expect(scopeMatches(["History", "Reasoning"], "Reasoning")).toBe(true);
    expect(scopeMatches(["History", "Reasoning"], "Polity")).toBe(false);
  });

  it("subject scope excludes null-subject sources", () => {
    expect(scopeMatches([null], "Reasoning")).toBe(false);
    expect(scopeMatches(["History", null], "Reasoning")).toBe(false);
  });

  it("isEligible honors subject scope through source links", () => {
    expect(
      isEligible({
        ...base,
        sourceLinks: [{ cohortDay: 1, subject: "History" }],
        subjectScope: "Reasoning",
      }),
    ).toBe(false);
    expect(
      isEligible({
        ...base,
        sourceLinks: [{ cohortDay: 1, subject: "Reasoning" }],
        subjectScope: "Reasoning",
      }),
    ).toBe(true);
  });
});