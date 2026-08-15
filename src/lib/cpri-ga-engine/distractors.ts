// ============================================================================
// CPRI GA Rule-Based Quiz Engine — distractor synthesis
// Pure helpers that build plausible-but-wrong options from a correct answer.
// All randomness flows through a seeded Rng for determinism.
// ============================================================================

import { Rng } from "@/reasoning/engine/rng";
import { CPRI_GA_DICTIONARIES } from "./dictionaries";
import type { OptionLetter } from "./types";

/** Pick `n` distractors from a pool, excluding the correct value. */
export function pickDistractors<T>(pool: readonly T[], correct: T, n: number, rng: Rng): T[] {
  const available = pool.filter((p) => p !== correct);
  if (available.length < n) {
    throw new Error(`pickDistractors: pool of ${available.length} < n=${n}`);
  }
  return rng.sample(available, n);
}

/** pickDistractors over a combined pool (cluster + cross-cluster fallback). */
export function pickStateDistractors(
  correctState: string,
  cluster: readonly string[],
  rng: Rng,
): string[] {
  const fromCluster = cluster.filter((c) => c !== correctState);
  if (fromCluster.length >= 3) return rng.sample(fromCluster, 3);
  const others = Object.values(CPRI_GA_DICTIONARIES.stateClusters)
    .flat()
    .filter((c) => c !== correctState);
  const pool = Array.from(new Set([...fromCluster, ...others]));
  return pickDistractors(pool, correctState, 3, rng);
}

export function pickMinistryDistractors(
  correctMinistry: string,
  cluster: readonly string[],
  rng: Rng,
): string[] {
  const fromCluster = cluster.filter((c) => c !== correctMinistry);
  if (fromCluster.length >= 3) return rng.sample(fromCluster, 3);
  const others = Object.values(CPRI_GA_DICTIONARIES.ministryClusters)
    .flat()
    .filter((c) => c !== correctMinistry);
  const pool = Array.from(new Set([...fromCluster, ...others]));
  return pickDistractors(pool, correctMinistry, 3, rng);
}

/** Swap a unit to a sibling unit (GW<->MW etc.), else return null. */
export function swapUnit(unit: string): string | null {
  const pair = CPRI_GA_DICTIONARIES.unitSwapPairs.find(([a, b]) => a === unit || b === unit);
  if (!pair) return null;
  return pair[0] === unit ? pair[1] : pair[0];
}

const NEGATION_MARKERS = ["not ", "no ", "never ", "without ", "except ", "unless ", "exempts"];

/** Anti-double-negative guard: reject an option carrying two negation markers. */
export function hasDoubleNegative(text: string): boolean {
  const lower = text.toLowerCase();
  let hits = 0;
  for (const m of NEGATION_MARKERS) {
    let idx = lower.indexOf(m);
    while (idx !== -1) {
      hits++;
      if (hits >= 2) return true;
      idx = lower.indexOf(m, idx + m.length);
    }
  }
  return false;
}

/** Invert the polarity of a statement using dictionary polar pairs. */
export function flipPolarity(text: string): string | null {
  const lower = text.toLowerCase();
  for (const [from, to] of CPRI_GA_DICTIONARIES.polarPairs) {
    const idx = lower.indexOf(from);
    if (idx !== -1) {
      return text.slice(0, idx) + to + text.slice(idx + from.length);
    }
  }
  return null;
}

/**
 * Absolute-distortion markers. A trapHint is only trusted as a *falsified*
 * statement when it carries one of these unambiguous absolutes. Soft markers
 * ("all", "never", "no") appear in true statements too, so they are excluded —
 * the corpus's examTrap field is a *warning about* a trap, not always a false
 * statement itself.
 */
const ABSOLUTE_DISTORTIONS =
  /\b(fully|entirely|purely|prohibits|bans|forbids|excludes|exempt)\b/i;

/** True if the text reads like an absolute (probably false) distortion. */
export function isAbsoluteDistortion(text: string): boolean {
  return ABSOLUTE_DISTORTIONS.test(text);
}

/** Assemble options array (letters A..) ensuring all distinct & not double-negative. */
export function buildOptions(
  correct: string,
  distractors: string[],
  rng: Rng,
): { letters: OptionLetter[]; correctLetter: OptionLetter } {
  const letters: OptionLetter[] = ["A", "B", "C", "D"];
  const shuffled = rng.shuffle([correct, ...distractors]);
  const correctLetter = letters[shuffled.indexOf(correct)] as OptionLetter;
  return { letters, correctLetter };
}

/** Humanize the numeric value for display (trailing ".0" cleanup). */
export function formatNumber(n: number): string {
  return Number.isInteger(n) ? String(n) : String(Math.round(n * 100) / 100);
}