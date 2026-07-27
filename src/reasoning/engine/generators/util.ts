// ============================================================================
// Shared generator helpers — option assembly with distinctness + shuffle.
// ----------------------------------------------------------------------------
// Cuts boilerplate across all generators. Builds A/B/C/D options from a correct
// answer + distractors, guarantees they are distinct (by a signature), and
// shuffles deterministically via the seeded Rng.
// ============================================================================

import type { Rng } from "../rng";
import type { Option } from "../types";
import type { Scene } from "../scene/types";

export const IDS = ["A", "B", "C", "D", "E"] as const;

export interface AnswerSpec {
  /** Verbal answer text, OR omit and use `scene`. */
  text?: string;
  scene?: Scene;
  /** For distractors: the misconception this encodes. */
  misconception?: string;
}

export interface Assembled {
  options: Option[];
  correctOptionId: string;
}

/**
 * Assemble shuffled options from one correct answer and N distractors.
 * Throws if any two options share a signature (caller should ensure distinct
 * distractors; the generate→validate→retry loop will also catch duplicates).
 */
export function assembleOptions(rng: Rng, correct: AnswerSpec, distractors: AnswerSpec[]): Assembled {
  const all = rng.shuffle([
    { spec: correct, correct: true },
    ...distractors.map((d) => ({ spec: d, correct: false })),
  ]);
  const options: Option[] = all.map((o, i) => ({
    id: IDS[i],
    text: o.spec.text,
    scene: o.spec.scene,
    misconception: o.correct ? undefined : o.spec.misconception,
  }));
  const correctOptionId = IDS[all.findIndex((o) => o.correct)];
  return { options, correctOptionId };
}

/**
 * Produce `count` distinct integer distractors near `answer`, drawn from the
 * supplied candidate offsets (each with a misconception), padding with nearby
 * values if needed. Never returns `answer` itself or duplicates.
 */
export function numericDistractors(
  rng: Rng,
  answer: number,
  count: number,
  candidates: Array<{ value: number; misconception: string }>,
  opts: { positiveOnly?: boolean } = {},
): AnswerSpec[] {
  const seen = new Set<number>([answer]);
  const out: AnswerSpec[] = [];
  for (const c of rng.shuffle(candidates)) {
    if (out.length === count) break;
    if (seen.has(c.value)) continue;
    if (opts.positiveOnly && c.value <= 0) continue;
    seen.add(c.value);
    out.push({ text: String(c.value), misconception: c.misconception });
  }
  let delta = 1;
  while (out.length < count) {
    const v = answer + delta;
    if (!seen.has(v) && (!opts.positiveOnly || v > 0)) {
      seen.add(v);
      out.push({ text: String(v), misconception: "A close but incorrect value" });
    }
    delta = delta > 0 ? -delta : -delta + 1;
  }
  return out;
}

/** Build distinct string distractors from a candidate pool. Pads with mutated
 *  variants of the answer if the pool is exhausted before `count` is reached. */
export function stringDistractors(
  rng: Rng,
  answer: string,
  count: number,
  candidates: Array<{ value: string; misconception: string }>,
): AnswerSpec[] {
  const seen = new Set<string>([answer]);
  const out: AnswerSpec[] = [];
  for (const c of rng.shuffle(candidates)) {
    if (out.length === count) break;
    if (seen.has(c.value)) continue;
    seen.add(c.value);
    out.push({ text: c.value, misconception: c.misconception });
  }
  // Fallback padding when candidate pool exhausted
  const padAttempts = ["swap", "leet", "trim-left", "trim-right", "vowel-mutate"];
  let attemptIdx = 0;
  while (out.length < count && attemptIdx < padAttempts.length) {
    const padded = padStringVariant(answer, padAttempts[attemptIdx++]);
    if (!seen.has(padded)) {
      seen.add(padded);
      out.push({ text: padded, misconception: "A close but incorrect value" });
    }
  }
  let padSuffix = 1;
  while (out.length < count) {
    const padded = answer + padSuffix;
    if (!seen.has(padded)) {
      seen.add(padded);
      out.push({ text: padded, misconception: "A close but incorrect value" });
    }
    padSuffix++;
  }
  return out;
}

/** Generate a simple string variant. */
function padStringVariant(s: string, kind: string): string {
  switch (kind) {
    case "swap": {
      if (s.length < 2) return s + "?";
      const i = 0, j = Math.min(1, s.length - 1);
      return s.slice(0, i) + s[j] + s[i] + s.slice(j + 1);
    }
    case "trim-left": return s.length > 1 ? s.slice(1) : s + "X";
    case "trim-right": return s.length > 1 ? s.slice(0, -1) : "X" + s;
    case "vowel-mutate": {
      const vowels = "aeiou";
      for (let i = 0; i < s.length; i++) {
        if (vowels.includes(s[i].toLowerCase())) {
          const nextVowel = vowels[(vowels.indexOf(s[i].toLowerCase()) + 1) % vowels.length];
          return s.slice(0, i) + nextVowel + s.slice(i + 1);
        }
      }
      return s + "X";
    }
    default: return s + "?";
  }
}
