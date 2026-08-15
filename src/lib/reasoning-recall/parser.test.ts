import { describe, it, expect } from "vitest";
import { parseQuestions } from "./parser";

describe("parseQuestions (Reasoning Recall)", () => {
  it("parses a standard Q&A block with options and answer", () => {
    const text = `1. Which of the following is the capital of France?
(a) London
(b) Paris
(c) Berlin
(d) Madrid
Answer: b

2. Who founded the Maurya Empire?
(a) Ashoka
(b) Chandragupta Maurya
(c) Bindusara
(d) Chanakya
Ans: (b)`;

    const { questions, ignoredLines } = parseQuestions(text);
    expect(ignoredLines).toBeGreaterThanOrEqual(0);
    expect(questions).toHaveLength(2);

    const [q1, q2] = questions;
    expect(q1.text).toContain("capital of France");
    expect(q1.options).toEqual(["London", "Paris", "Berlin", "Madrid"]);
    expect(q1.correctAnswerIndex).toBe(1);
    expect(q1.answerText).toBe("b");

    expect(q2.text).toContain("Maurya Empire");
    expect(q2.correctAnswerIndex).toBe(1);
  });

  it("does not count headers/instructions as parse errors", () => {
    const text = `SSC CGL Tier 1 - Day 1
Instructions: Answer all questions.

1. A train travels 120 km in 2 hours. Speed in km/h?
a. 40  b. 60  c. 80  d. 90
Ans: b

2. Next question here?`;
    const { questions, ignoredLines } = parseQuestions(text);
    expect(ignoredLines).toBe(0);
    expect(questions.length).toBeGreaterThanOrEqual(1);
  });

  it("splits parenthesized inline options: (a) x (b) y (c) z (d) w", () => {
    const text = `1. What is the chemical symbol for sodium?
(a) Na  (b) S  (c) So  (d) N
Answer: (a)`;
    const { questions } = parseQuestions(text);
    expect(questions).toHaveLength(1);
    expect(questions[0].options).toEqual(["Na", "S", "So", "N"]);
    expect(questions[0].correctAnswerIndex).toBe(0);
  });

  it("splits bare-letter inline options: A) x  B) y  C) z  D) w", () => {
    const text = `1. Who founded the Maurya Empire?
A) Ashoka  B) Chandragupta Maurya  C) Bindusara  D) Chanakya
Answer: B`;
    const { questions } = parseQuestions(text);
    expect(questions).toHaveLength(1);
    expect(questions[0].options).toEqual([
      "Ashoka",
      "Chandragupta Maurya",
      "Bindusara",
      "Chanakya",
    ]);
    expect(questions[0].correctAnswerIndex).toBe(1);
  });

  it("opens an implicit block for unnumbered question stems", () => {
    const text = `Weekend Re-test
Who founded the Maurya Empire?
(a) Ashoka
(b) Chandragupta Maurya
(c) Bindusara
(d) Chanakya
Answer: B

5. The chemical symbol for sodium is?
(a) Na  (b) S  (c) So  (d) N
Answer: (a)`;
    const { questions, ignoredLines } = parseQuestions(text);
    expect(ignoredLines).toBe(0);
    expect(questions).toHaveLength(2);
    expect(questions[0].text).toContain("Maurya Empire");
    expect(questions[0].options).toHaveLength(4);
    expect(questions[0].correctAnswerIndex).toBe(1);
    expect(questions[1].text).toContain("sodium");
  });

  it("does not treat a numbered stem line as inline options", () => {
    const text = `1. A train runs at 60 km/h. What distance in 2 h?
2. A car runs at 40 km/h. What distance in 3 h?
Answer key: 1-b 2-a`;
    const { questions } = parseQuestions(text);
    expect(questions.length).toBeGreaterThanOrEqual(1);
    const q1 = questions.find((q) => q.text.includes("train"));
    expect(q1).toBeTruthy();
    expect(q1!.options).toHaveLength(0);
  });

  it("parses inline options on the same line (a. x b. y c. z d. w)", () => {
    const text = `1. What is 7 × 8?
a. 54  b. 56  c. 64  d. 72
Answer: B`;
    const { questions } = parseQuestions(text);
    expect(questions).toHaveLength(1);
    expect(questions[0].options).toEqual(["54", "56", "64", "72"]);
    expect(questions[0].correctAnswerIndex).toBe(1);
  });

  it("captures explanations as part of the question", () => {
    const text = `1. What is the smallest prime number?
(a) 0
(b) 1
(c) 2
(d) 3
Answer: (c)
Explanation: 2 is the only even prime.`;

    const { questions } = parseQuestions(text);
    expect(questions).toHaveLength(1);
    expect(questions[0].explanation).toContain("even prime");
  });

  it("handles uppercase/lowercase markers and bare Query numbers", () => {
    const text = `Que.1: The sum of angles in a triangle is?
1. 90  2. 120  3. 180  4. 360
Answer: 3`;
    const { questions } = parseQuestions(text);
    expect(questions).toHaveLength(1);
    expect(questions[0].text).toContain("sum of angles");
    expect(questions[0].correctAnswerIndex).toBe(2);
  });

  it("returns UNKNOWN answer status when the key is missing", () => {
    const { questions } = parseQuestions(
      "1. What is the speed of light? (approx)\n(a) 300000 km/s\n(b) 150000 km/s\n(c) 3 km/s",
    );
    expect(questions).toHaveLength(1);
    expect(questions[0].correctAnswerIndex).toBeNull();
  });

  it("does not treat option lines as questions", () => {
    const text = `1. Choose the odd one out?
(a) Apple
(b) Mango
(c) Car
(d) Banana
Answer: c

2. Choose the even number?
1. 3
2. 5
3. 8
4. 9
Answer: 3`;
    const { questions } = parseQuestions(text);
    expect(questions).toHaveLength(2);
    expect(questions[0].options).toHaveLength(4);
    expect(questions[1].options).toHaveLength(4);
  });
});