// ============================================================================
// CPRI GA Rule-Based Quiz Engine — normalize & symmetry
// Post-archetype: enforce option-length symmetry (±15%), trim, and deterministic
// option ordering (drop-on-violation instead of padding meaningless content).
// ============================================================================

import { Rng } from "@/reasoning/engine/rng";
import type { CpriGaQuestion, OptionLetter } from "./types";

const LETTERS: OptionLetter[] = ["A", "B", "C", "D"];

/** Trim every option and the stem; drop empty options. */
export function trimQuestion(q: CpriGaQuestion): CpriGaQuestion {
  return {
    ...q,
    question: q.question.trim(),
    explanation: q.explanation.trim(),
    options: {
      A: q.options.A.trim(),
      B: q.options.B.trim(),
      C: q.options.C.trim(),
      D: q.options.D.trim(),
    },
  };
}

/**
 * Length-symmetry gate: rejects a question if any option deviates more than
 * ±15% from the mean option length. Only applied to METRIC_TARGET, whose four
 * options are constructed to be parallel ("500 GW by 2030" vs "500 MW by 2030");
 * there, a wildly long/short option would leak the answer. Name-based options
 * (ministries, states) and statement-format options naturally vary in length
 * and appear together in real exams, so they are exempt. Returns true on a
 * violation.
 */
export function hasSymmetryViolation(q: CpriGaQuestion): boolean {
  if (q.archetype !== "METRIC_TARGET") return false;
  const lens = LETTERS.map((l) => q.options[l].length);
  const mean = lens.reduce((a, b) => a + b, 0) / lens.length;
  for (const len of lens) {
    const deviation = Math.abs(len - mean) / mean;
    if (deviation > 0.15) return true;
  }
  return false;
}

/**
 * Reassign letters after a seeded Fisher-Yates shuffle. Returns the question
 * with options re-labeled A-D and correctAnswer tracking the correct text.
 */
export function shuffleOptions(q: CpriGaQuestion, rng: Rng): CpriGaQuestion {
  const entries = LETTERS.map((l) => ({ letter: l, text: q.options[l] }));
  const shuffled = rng.shuffle(entries);
  const options = { A: "", B: "", C: "", D: "" } as Record<OptionLetter, string>;
  shuffled.forEach((entry, i) => {
    options[LETTERS[i]] = entry.text;
  });
  const correctText = q.options[q.correctAnswer];
  const correctLetter = LETTERS[shuffled.findIndex((e) => e.text === correctText)] as OptionLetter;
  return { ...q, options, correctAnswer: correctLetter };
}

/** Full normalize pass: trim, symmetry gate, seeded shuffle. Returns null if invalid. */
export function normalize(q: CpriGaQuestion, rng: Rng): CpriGaQuestion | null {
  const trimmed = trimQuestion(q);
  if (hasSymmetryViolation(trimmed)) return null;
  return shuffleOptions(trimmed, rng);
}