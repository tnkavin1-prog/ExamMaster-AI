import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { parseQuestions } from "@/lib/reasoning-recall/parser";
import { segmentQuestion, countQuestionMarkers, looksMultiQuestion } from "@/lib/reasoning-recall/segmentation";

describe("debug real blob", () => {
  it("shows parse + segment", () => {
    const text = readFileSync("C:\\Users\\tnkav\\AppData\\Local\\Temp\\opencode\\real-blob.txt", "utf8");
    console.log("LEN:", text.length, "looksMulti:", looksMultiQuestion(text), "markers:", countQuestionMarkers(text));
    const parsed = parseQuestions(text);
    console.log("PARSED COUNT:", parsed.questions.length, "ignored:", parsed.ignoredLines);
    for (const q of parsed.questions) {
      console.log("Q:", JSON.stringify({ len: q.text.length, head: q.text.slice(0, 60), options: q.options.length, correct: q.correctAnswerIndex }));
      const seg = segmentQuestion(q.text);
      console.log("SEG:", seg.fragments.length, "LOW:", seg.lowConfidenceCount);
    }
    expect(true).toBe(true);
  });
});