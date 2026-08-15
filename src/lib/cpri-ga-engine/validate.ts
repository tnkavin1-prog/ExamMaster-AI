// ============================================================================
// CPRI GA Rule-Based Quiz Engine — validation gates
// Post-normalization invariants that every generated question must satisfy.
// ============================================================================

import type { CpriGaQuestion, OptionLetter } from "./types";

const LETTERS: OptionLetter[] = ["A", "B", "C", "D"];

/** Reject if any option is empty, options are not unique, or answer letter is wrong. */
export function hasStructuralError(q: CpriGaQuestion): boolean {
  const texts = LETTERS.map((l) => q.options[l]);
  if (texts.some((t) => !t || t.trim().length === 0)) return true;
  if (new Set(texts).size !== 4) return true;
  if (!LETTERS.includes(q.correctAnswer)) return true;
  if (!q.question || q.question.trim().length < 10) return true;
  return false;
}

/** Reject if the explanation is too thin to be useful. */
export function hasWeakExplanation(q: CpriGaQuestion): boolean {
  return !q.explanation || q.explanation.trim().length < 20;
}

/**
 * Final gate. `validate` returns true if the question is structurally sound and
 * carries a useful explanation. Rejects double-negative option texts.
 */
export function validate(q: CpriGaQuestion): boolean {
  if (hasStructuralError(q)) return false;
  if (hasWeakExplanation(q)) return false;
  const texts = LETTERS.map((l) => q.options[l].toLowerCase());
  const negCount = texts.filter((t) => /not |no |never |without |except |unless /.test(t)).length;
  if (negCount >= 3) return false; // near-certainly a double-negative / broken option set
  return true;
}