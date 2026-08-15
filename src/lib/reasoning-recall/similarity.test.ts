import { describe, it, expect } from "vitest";
import { normalizeText, fingerprint, tokenize } from "./normalize";
import { relateQuestions } from "./similarity";

describe("normalizeText", () => {
  it("lowercases, strips labels and drops stopwords", () => {
    expect(normalizeText("  Which   is LARGER?  ")).toBe("larger");
    expect(normalizeText("1. Which of the following is NOT a prime number?")).toBe(
      "not prime number",
    );
  });

  it("strips punctuation and digits when asked", () => {
    expect(normalizeText("What is 7 × 8? A train runs at 60 km/h.")).toContain("7");
  });
});

describe("fingerprint", () => {
  it("is deterministic and sensitive to wording changes", () => {
    const a = fingerprint(normalizeText("Who founded the Maurya Empire?"));
    const b = fingerprint(normalizeText("Who founded the Maurya Empire?"));
    const c = fingerprint(normalizeText("Who founded the Gupta Empire?"));
    expect(a).toBe(b);
    expect(a).not.toBe(c);
  });
});

describe("tokenize", () => {
  it("returns significant lowercase tokens", () => {
    const tokens = tokenize("Find the missing number in 5, 10, 20");
    expect(tokens).toContain("missing");
    expect(tokens).toContain("number");
  });
});

describe("relateQuestions", () => {
  it("flags identical wording as a duplicate", () => {
    const rel = relateQuestions(
      "What is the capital of France?",
      "What is the capital of France?",
    );
    expect(rel.isDuplicate).toBe(true);
    expect(rel.similarity).toBeGreaterThan(0.9);
  });

  it("flags near-identical wording as a duplicate", () => {
    const rel = relateQuestions(
      "Which of the following is the capital of France?",
      "What is the capital of France?",
    );
    expect(rel.isDuplicate).toBe(true);
  });

  it("does not flag unrelated questions", () => {
    const rel = relateQuestions(
      "What is the capital of France?",
      "Find the odd one out: Apple, Mango, Car, Banana",
    );
    expect(rel.isDuplicate).toBe(false);
    expect(rel.similarity).toBeLessThan(0.5);
  });

  it("ignores option-shuffling noise", () => {
    const rel = relateQuestions(
      "A train covers 240 km in 4 hours. Find the speed.",
      "A train covers 240 km in 4 hours. What is the speed?",
    );
    expect(rel.isDuplicate).toBe(true);
  });

  it("does NOT merge same-shape questions with different numbers", () => {
    const rel = relateQuestions(
      "What is the value of x if 2x + 3 = 7?",
      "What is the value of x if 2x + 3 = 11?",
    );
    expect(rel.isDuplicate).toBe(false);
  });

  it("does NOT merge 'is' versus 'is not' questions", () => {
    const rel = relateQuestions(
      "Which of the following is NOT a prime number?",
      "Which of the following is a prime number?",
    );
    expect(rel.isDuplicate).toBe(false);
  });

  it("merges reworded stems when option sets and answers agree", () => {
    const options = ["London", "Paris", "Berlin", "Madrid"];
    const rel = relateQuestions(
      "Which of the following is the capital of France?",
      "The capital of France is which city?",
      { aOptions: options, bOptions: options, aAnswerIndex: 1, bAnswerIndex: 1 },
    );
    expect(rel.isDuplicate).toBe(true);
  });

  it("does not merge same options when answers disagree", () => {
    const options = ["London", "Paris", "Berlin", "Madrid"];
    const rel = relateQuestions(
      "Which of the following is the capital of France?",
      "The capital of France is which city?",
      { aOptions: options, bOptions: options, aAnswerIndex: 1, bAnswerIndex: 3 },
    );
    expect(rel.isDuplicate).toBe(false);
  });

  it("does not merge unrelated questions even with coincidentally equal options", () => {
    const options = ["London", "Paris", "Berlin", "Madrid"];
    const rel = relateQuestions(
      "Find the odd one out?",
      "Which animal lives underwater?",
      { aOptions: options, bOptions: options, aAnswerIndex: 0, bAnswerIndex: 0 },
    );
    expect(rel.isDuplicate).toBe(false);
  });
});