/**
 * Deterministic option/answer validation (Recall 2.0 Section 3.3).
 *
 * The hard gate every question passes before it can carry an answer:
 *   1. exactly four options
 *   2. exactly one correct answer, index in range
 *   3. options mutually distinct (exact, normalized, semantic)
 *   4. no option equals the stem or is a substring of it
 *   5. a known answer text must fuzzy-match the correct option
 *   6. an explanation must not contradict the correct index
 */
import { collapseWhitespace, normalizeText, tokenize } from "./normalize";
import { tokenJaccard, trigramCosine } from "./similarity";

/** Minimum AI confidence before an AI-resolved answer is trusted. */
export const AI_ANSWER_CONFIDENCE_THRESHOLD = 0.85;

/** Minimum fuzzy similarity for "same answer" verdicts. */
const FUZZY_JACCARD = 0.5;
const FUZZY_TRIGRAM = 0.65;
const CONTAINMENT_MIN_LEN = 4;

export type OptionValidationResult =
  | { ok: true; options: string[]; correctIndex: number; confidence: number; notes: string[] }
  | { ok: false; errors: string[] };

export interface McqCandidate {
  options: string[];
  correctIndex: number | null;
  questionText: string;
  knownAnswerText?: string;
  explanation?: string | null;
}

/**
 * Strips leading option letters/numbers when they label a value:
 * "(a) Paris", "A. Paris", "B) Paris", "1. Paris", "(2) Paris".
 * Bare values ("4") are left intact.
 */
export function normalizeOption(raw: string): string {
  const stripped = raw
    .replace(/^\s*\(?[a-dA-D]\)?\.?\s+/, "")
    .replace(/^\s*\d{1,2}\s*[.):]\s+/, "");
  const normalized = normalizeText(stripped);
  // normalizeText strips bare numbers ("3") via stripLeadingLabels — keep
  // them here so numeric options ("What is 2+2? 3/4/5/6") stay distinct.
  return normalized !== "" ? normalized : collapseWhitespace(stripped.toLowerCase());
}

/** Removes the answer-letter prefix from an answer text, e.g. "(a) Paris". */
function stripAnswerLetterPrefix(raw: string): string {
  return raw.replace(/^\(?[a-dA-D]\)?\.?\s*/, "").trim();
}

/**
 * True when an answer text (possibly letter-prefixed, possibly loosely
 * worded) refers to the given option.
 */
export function fuzzyMatchesOption(option: string, answerText: string): boolean {
  const a = normalizeText(stripAnswerLetterPrefix(answerText)) ?? "";
  const b = normalizeText(option) ?? "";
  if (!a || !b) return false;
  if (a === b) return true;
  const jac = tokenJaccard(a, b);
  if (jac >= FUZZY_JACCARD) return true;
  const tri = trigramCosine(a, b);
  if (tri >= FUZZY_TRIGRAM) return true;
  if (a.length >= CONTAINMENT_MIN_LEN && (a.includes(b) || b.includes(a))) return true;
  return false;
}

const EXPLANATION_LETTER_RE =
  /\b(?:answer|correct\s+answer|ans\.?|option|correct\s+option)\b[^.?]*?\(?([a-dA-D])\)?/i;

/**
 * Recovers the correct option index from an explanation. Returns the index
 * only when the evidence is decisive: an explicit answer letter in range,
 * or exactly one option whose wording appears in the explanation.
 */
export function deriveAnswerFromExplanation(text: string, options: string[]): number | null {
  if (!text || options.length === 0) return null;

  const letterMatch = text.match(EXPLANATION_LETTER_RE);
  if (letterMatch) {
    const idx = letterMatch[1].toLowerCase().charCodeAt(0) - 97;
    if (idx >= 0 && idx < options.length) return idx;
  }

  const norm = normalizeText(text) ?? "";
  if (!norm) return null;
  const matches: number[] = [];
  options.forEach((option, idx) => {
    const optNorm = normalizeText(option) ?? "";
    if (!optNorm) return;
    const tokens = tokenize(optNorm);
    let found = 0;
    for (const t of tokens) {
      if (norm.includes(t)) found += 1;
    }
    if (tokens.size > 0 && found / tokens.size >= 0.5) matches.push(idx);
  });
  return matches.length === 1 ? matches[0] : null;
}

/**
 * Validates an MCQ candidate against the deterministic checks 1-6.
 * When `correctIndex` is absent but the explanation names exactly one
 * option, the answer is derived (confidence 0.9, noted as such).
 */
export function validateMcqOptions(c: McqCandidate): OptionValidationResult {
  const errors: string[] = [];
  const notes: string[] = [];
  const { options, questionText } = c;

  // Check 1: exactly four options.
  if (options.length !== 4) {
    errors.push(`expected exactly 4 options, got ${options.length}`);
  }

  // Check 3: mutual distinctness (exact, normalized, semantic).
  const normed = options.map((o) => normalizeOption(o));
  const seen = new Set<string>();
  for (const n of normed) {
    if (!n) {
      errors.push("empty or non-text option");
      break;
    }
    if (seen.has(n)) {
      errors.push(`duplicate option "${n}"`);
      break;
    }
    seen.add(n);
  }
  for (let i = 0; i < normed.length && errors.length === 0; i++) {
    for (let j = i + 1; j < normed.length && errors.length === 0; j++) {
      const jac = tokenJaccard(normed[i], normed[j]);
      const tri = trigramCosine(normed[i], normed[j]);
      if (jac >= 0.85 || tri >= 0.9) {
        errors.push(`near-duplicate options "${normed[i]}" / "${normed[j]}"`);
      }
    }
  }

  // Check 4: no option equals the stem or is a substring of it.
  const stemNorm = normalizeText(questionText) ?? "";
  if (stemNorm) {
    for (const n of normed) {
      if (!n) continue;
      if (n === stemNorm) {
        errors.push(`option equals the stem: "${n}"`);
        break;
      }
      if (n.length >= 3 && (stemNorm.includes(n) || n.includes(stemNorm))) {
        errors.push(`option is a substring of the stem: "${n}"`);
        break;
      }
    }
  }

  let correctIndex = c.correctIndex;
  let confidence = 0.8;

  // Answer resolution: known answer text, then explanation.
  if (correctIndex == null && c.knownAnswerText) {
    const hit = options.findIndex((o) => fuzzyMatchesOption(o, c.knownAnswerText ?? ""));
    if (hit >= 0) {
      correctIndex = hit;
      confidence = 1.0;
      notes.push("answer matched from known answer text");
    }
  }
  if (correctIndex == null) {
    const derived = deriveAnswerFromExplanation(c.explanation ?? "", options);
    if (derived != null) {
      correctIndex = derived;
      confidence = 0.9;
      notes.push("answer derived from explanation");
    }
  }

  // Check 2: exactly one correct answer, in range.
  if (correctIndex == null || correctIndex < 0 || correctIndex >= options.length) {
    errors.push("no valid correct answer index");
  }

  // Check 5: known answer text must agree with the correct index.
  if (errors.length === 0 && c.knownAnswerText && correctIndex != null) {
    if (!fuzzyMatchesOption(options[correctIndex], c.knownAnswerText)) {
      errors.push(
        `known answer "${c.knownAnswerText}" does not match the correct option`,
      );
    } else if (confidence < 1.0) {
      confidence = 1.0;
      notes.push("answer confirmed by known answer text");
    }
  }

  // Check 6: explanation must not contradict the correct index.
  if (errors.length === 0 && c.explanation && correctIndex != null) {
    const derived = deriveAnswerFromExplanation(c.explanation, options);
    if (derived != null && derived !== correctIndex) {
      errors.push("explanation contradicts the correct answer");
    }
  }

  if (errors.length > 0) return { ok: false, errors };
  return { ok: true, options, correctIndex: correctIndex as number, confidence, notes };
}