import { describe, expect, it } from "vitest";
import {
  deriveAnswerFromExplanation,
  fuzzyMatchesOption,
  validateMcqOptions,
  type McqCandidate,
} from "./options-validation";

const validCandidate: McqCandidate = {
  questionText: "What is the capital of France?",
  options: ["Paris", "London", "Berlin", "Madrid"],
  correctIndex: 0,
  knownAnswerText: "Paris",
};

describe("validateMcqOptions", () => {
  it("passes a fully supported candidate", () => {
    const r = validateMcqOptions(validCandidate);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.options).toHaveLength(4);
      expect(r.correctIndex).toBe(0);
      expect(r.confidence).toBeGreaterThanOrEqual(0.9);
    }
  });

  it("rejects when exactly one correct answer is not in range", () => {
    const r = validateMcqOptions({
      ...validCandidate,
      correctIndex: 4,
    });
    expect(r.ok).toBe(false);
  });

  it("rejects when correctIndex is missing and explanation is ambiguous", () => {
    const r = validateMcqOptions({
      ...validCandidate,
      correctIndex: null,
      knownAnswerText: undefined,
      explanation: "Paris is the capital and London is the largest city.",
    });
    expect(r.ok).toBe(false);
  });

  it("requires four options", () => {
    const r = validateMcqOptions({
      ...validCandidate,
      options: ["Paris", "London", "Berlin"],
    });
    expect(r.ok).toBe(false);
  });

  it("rejects exact duplicate options", () => {
    const r = validateMcqOptions({
      ...validCandidate,
      options: ["Paris", "Paris", "London", "Berlin"],
    });
    expect(r.ok).toBe(false);
  });

  it("rejects normalized duplicates (case/whitespace)", () => {
    const r = validateMcqOptions({
      ...validCandidate,
      options: [" Paris ", "paris", "London", "Berlin"],
    });
    expect(r.ok).toBe(false);
  });

  it("rejects semantically near-duplicate options", () => {
    const r = validateMcqOptions({
      ...validCandidate,
      options: ["Paris, France", "Paris France", "London", "Berlin"],
    });
    expect(r.ok).toBe(false);
  });

  it("rejects an option equal to the stem", () => {
    const r = validateMcqOptions({
      ...validCandidate,
      options: ["What is the capital of France?", "London", "Berlin", "Madrid"],
    });
    expect(r.ok).toBe(false);
  });

  it("rejects an option that is a substring of the stem", () => {
    const r = validateMcqOptions({
      ...validCandidate,
      options: ["France", "London", "Berlin", "Madrid"],
    });
    expect(r.ok).toBe(false);
  });

  it("rejects when the known answer text contradicts the correct index", () => {
    const r = validateMcqOptions({
      ...validCandidate,
      knownAnswerText: "Berlin",
    });
    expect(r.ok).toBe(false);
  });

  it("accepts a known answer written with a letter prefix", () => {
    const r = validateMcqOptions({
      ...validCandidate,
      knownAnswerText: "(a) Paris",
    });
    expect(r.ok).toBe(true);
  });

  it("accepts when correctIndex is null but the explanation uniquely matches one option", () => {
    const r = validateMcqOptions({
      ...validCandidate,
      correctIndex: null,
      knownAnswerText: undefined,
      explanation: "The correct answer is (b) London.",
    });
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.correctIndex).toBe(1);
      expect(r.notes.join(" ")).toMatch(/explanation/i);
    }
  });

  it("rejects when the explanation contradicts the correct index", () => {
    const r = validateMcqOptions({
      ...validCandidate,
      explanation: "The correct answer is (b) London.",
    });
    expect(r.ok).toBe(false);
  });
});

describe("fuzzyMatchesOption", () => {
  it("matches exact text", () => {
    expect(fuzzyMatchesOption("Paris", "Paris")).toBe(true);
  });

  it("matches case and punctuation differences", () => {
    expect(fuzzyMatchesOption("Paris,", "paris")).toBe(true);
  });

  it("matches letter-prefixed answers", () => {
    expect(fuzzyMatchesOption("Paris", "(a) Paris")).toBe(true);
  });

  it("matches near-identical wording", () => {
    expect(fuzzyMatchesOption("The State of California", "California state")).toBe(true);
  });

  it("rejects unrelated text", () => {
    expect(fuzzyMatchesOption("Paris", "Berlin")).toBe(false);
  });

  it("rejects empty input", () => {
    expect(fuzzyMatchesOption("", "Berlin")).toBe(false);
  });
});

describe("deriveAnswerFromExplanation", () => {
  const options = ["Paris", "London", "Berlin", "Madrid"];

  it("extracts an explicit answer letter", () => {
    expect(deriveAnswerFromExplanation("The correct answer is (b) London.", options)).toBe(1);
  });

  it("extracts 'option C' style references", () => {
    expect(deriveAnswerFromExplanation("Option C: Berlin is the correct choice.", options)).toBe(2);
  });

  it("returns null when the letter is out of range", () => {
    expect(deriveAnswerFromExplanation("The answer is (e).", options)).toBeNull();
  });

  it("returns the unique fuzzy-matched option", () => {
    expect(deriveAnswerFromExplanation("Paris is the capital of France.", options)).toBe(0);
  });

  it("returns null when several options match the explanation", () => {
    expect(deriveAnswerFromExplanation("Paris and London are both in Europe.", options)).toBeNull();
  });

  it("returns null on ambiguous text without any match", () => {
    expect(deriveAnswerFromExplanation("The question is difficult.", options)).toBeNull();
  });
});
