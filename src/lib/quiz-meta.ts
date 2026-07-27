export const DIFFICULTY_META: Record<string, { label: string; color: string }> = {
  EASY: { label: "Easy", color: "#10b981" },
  MEDIUM: { label: "Medium", color: "#0ea5e9" },
  HARD: { label: "Hard", color: "#f59e0b" },
  EXAM: { label: "Exam Mode", color: "#ef4444" },
};

export const QUESTION_TYPE_LABEL: Record<string, string> = {
  MCQ: "MCQ",
  FACT: "Fact",
  CONCEPT: "Concept",
  VOCAB: "Vocabulary",
  CHRONOLOGY: "Chronology",
  ASSERTION_REASON: "Assertion-Reason",
  FORMULA: "Formula",
};
