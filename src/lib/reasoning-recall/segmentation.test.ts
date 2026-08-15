import { describe, expect, it } from "vitest";
import {
  countQuestionMarkers,
  looksMultiQuestion,
  segmentQuestion,
} from "./segmentation";

describe("countQuestionMarkers", () => {
  it("counts question marks", () => {
    expect(countQuestionMarkers("What is 2+2? Which is 3?")).toBe(2);
  });

  it("counts numbered embedded starts as markers", () => {
    expect(countQuestionMarkers("What is 2+2? 2. Who wrote Ramayana?")).toBe(3);
  });

  it("does not count a numbered start at the beginning of the text", () => {
    expect(countQuestionMarkers("2. What is 2+2?")).toBe(1);
  });
});

describe("looksMultiQuestion", () => {
  it("is true for 2+ question markers", () => {
    expect(looksMultiQuestion("What is 2+2? Which is 3?")).toBe(true);
  });

  it("is false for a single question", () => {
    expect(looksMultiQuestion("What is the capital of France?")).toBe(false);
  });
});

describe("segmentQuestion", () => {
  it("leaves a single question unchanged (HIGH, 1 fragment)", () => {
    const text = "What is the capital of France?";
    const result = segmentQuestion(text);
    expect(result.fragments).toHaveLength(1);
    expect(result.fragments[0].text).toBe(text);
    expect(result.fragments[0].confidence).toBe("HIGH");
    expect(result.fragments[0].fragmentIndex).toBe(0);
    expect(result.mergedCount).toBe(0);
    expect(result.lowConfidenceCount).toBe(0);
  });

  it("splits two questions concatenated with a question-word boundary", () => {
    const text = "What is the capital of France? Which river flows through Paris?";
    const result = segmentQuestion(text);
    expect(result.fragments).toHaveLength(2);
    expect(result.fragments[0].text).toBe("What is the capital of France?");
    expect(result.fragments[1].text).toBe("Which river flows through Paris?");
    expect(result.fragments[0].confidence).toBe("HIGH");
    expect(result.fragments[1].confidence).toBe("HIGH");
    expect(result.mergedCount).toBe(1);
  });

  it("splits on an embedded numbered start like 2.", () => {
    const text = "What is 2+2? 2. Who wrote Ramayana?";
    const result = segmentQuestion(text);
    expect(result.fragments).toHaveLength(2);
    expect(result.fragments[0].text).toBe("What is 2+2?");
    expect(result.fragments[1].text).toBe("2. Who wrote Ramayana?");
  });

  it("splits on an embedded Q2. start", () => {
    const text = "What is 2+2? Q2. What is 3+3?";
    const result = segmentQuestion(text);
    expect(result.fragments).toHaveLength(2);
    expect(result.fragments[0].text).toBe("What is 2+2?");
    expect(result.fragments[1].text).toBe("Q2. What is 3+3?");
  });

  it("does not split a numbered start at the very beginning of the text", () => {
    const text = "2. What is the capital of France?";
    const result = segmentQuestion(text);
    expect(result.fragments).toHaveLength(1);
    expect(result.fragments[0].text).toBe(text);
    expect(result.fragments[0].confidence).toBe("HIGH");
  });

  it("does not over-split math text with question marks", () => {
    const text = "If x + ? = 5, what is x?";
    const result = segmentQuestion(text);
    expect(result.fragments).toHaveLength(1);
    expect(result.fragments[0].text).toBe(text);
    expect(result.fragments[0].confidence).toBe("HIGH");
  });

  it("marks a split producing a marker-less fragment as LOW", () => {
    const text = "Which is larger, 2 or 3? 2. The number 4.";
    const result = segmentQuestion(text);
    expect(result.fragments).toHaveLength(2);
    expect(result.fragments[1].confidence).toBe("LOW");
    expect(result.fragments[1].note).toContain("ambiguous");
    expect(result.lowConfidenceCount).toBe(1);
  });

  it("marks text without any question marker as LOW", () => {
    const text = "The quick brown fox jumps over the lazy dog.";
    const result = segmentQuestion(text);
    expect(result.fragments).toHaveLength(1);
    expect(result.fragments[0].confidence).toBe("LOW");
    expect(result.lowConfidenceCount).toBe(1);
  });

  it("handles a three-question concatenation", () => {
    const text =
      "What is 2+2? Which planet is closest to the sun? 3. How many states in India?";
    const result = segmentQuestion(text);
    expect(result.fragments).toHaveLength(3);
    expect(result.fragments[2].text).toBe("3. How many states in India?");
    expect(result.mergedCount).toBe(2);
  });
});