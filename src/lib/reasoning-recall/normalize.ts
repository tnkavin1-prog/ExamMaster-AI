/**
 * Text normalization + deterministic fingerprinting for the recall engine.
 *
 * Normalization is used ONLY for comparison (duplicate detection, clustering,
 * similarity). The original text is always stored and displayed verbatim.
 */
import { createHash } from "crypto";

const UNICODE_NORMAL_FORM = "NFKC";

/** Collapse any run of whitespace to a single space. */
export function collapseWhitespace(s: string): string {
  return s.replace(/[\s\u00a0\u2007\u202f\u2000-\u200b]+/g, " ").trim();
}

/** Remove option-letter / numbering prefixes that often leak into stems. */
function stripLeadingLabels(s: string): string {
  return s
    .replace(/^\s*(?:q(?:uestion)?\s*)?\d{1,4}\s*[.):\]-]\s*/i, "")
    .replace(/^\s*\(?\s*(?:q(?:uestion)?\s*)?\d{1,4}\s*\)?\s*[.:\-]?\s*/i, "")
    .trim();
}

/** Remove common "Answer: B" / page-number / source-header artifacts. */
export function stripArtifacts(s: string): string {
  return s
    .replace(/^\s*ans(?:wer)?\s*[:.]?\s*\(?[A-Da-d1-4]\)?\.?\s*$/gi, "")
    .replace(/^\s*(?:page|pg\.?|p\.)\s*\d+\s*$/gi, "")
    .replace(/^\s*\[?\d+\s*\]?\s*$/g, "")
    .trim();
}

/**
 * Normalize text for comparison: case-folding, unicode canonicalization,
 * punctuation compression and stopword removal (English stopwords only —
 * the uploaded material may be English reasoning/math questions).
 */
export function normalizeText(raw: string): string {
  let s = String(raw ?? "");
  s = s.normalize(UNICODE_NORMAL_FORM);
  s = collapseWhitespace(s);
  s = stripLeadingLabels(s);
  s = stripArtifacts(s);
  // Strip boilerplate question-intro phrases so "Which of the following is
  // the capital of France?" and "What is the capital of France?" normalize
  // identically (a classic dedupe case in exam papers).
  s = s.replace(
    /^(?:which\s+(?:one\s+)?of\s+the\s+following|which\s+of\s+(?:these|them)|what\s+(?:is|are|will\s+be|would\s+be)|which\s+(?:is|are|will\s+be|would\s+be))\s+/i,
    "",
  );
  // Normalize punctuation/typography to plain ASCII-ish characters.
  s = s
    .replace(/[\u2018\u2019\u201a\u201b]/g, "'")
    .replace(/[\u201c\u201d\u201e\u201f]/g, '"')
    .replace(/[\u2013\u2014\u2015]/g, "-")
    .replace(/[\u2022\u2023\u25aa\u25cf]/g, " ")
    .replace(/[.,;:!?()\[\]{}<>"'`_*#~^=|\\/]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  // Lowercase and drop very common noise words.
  const tokens = s.toLowerCase().split(" ");
  const cleaned = tokens.filter((t) => t.length > 0 && !STOPWORDS.has(t));
  return cleaned.join(" ");
}

/** Tokenize normalized text into significant tokens (for Jaccard etc.). */
export function tokenize(normalized: string): Set<string> {
  const tokens = normalized.toLowerCase().split(/[\s]+/);
  const out = new Set<string>();
  for (const t of tokens) {
    if (t.length > 1 && !STOPWORDS.has(t)) out.add(t);
  }
  return out;
}

/** Character n-grams (n=3) used for fuzzy similarity. */
export function charNgrams(normalized: string, n = 3): Map<string, number> {
  const compact = normalized.replace(/\s+/g, "");
  const grams = new Map<string, number>();
  if (compact.length < n) {
    grams.set(compact, 1);
    return grams;
  }
  for (let i = 0; i <= compact.length - n; i++) {
    const g = compact.slice(i, i + n);
    grams.set(g, (grams.get(g) ?? 0) + 1);
  }
  return grams;
}

/** sha256 fingerprint of normalized text (deterministic). */
export function fingerprint(normalized: string): string {
  return createHash("sha256").update(normalized).digest("hex");
}

/**
 * Compute the sha256 of an uploaded file's bytes — used to reject accidental
 * double-uploads of the same document.
 */
export function fileFingerprint(buffer: Buffer): string {
  return createHash("sha256").update(buffer).digest("hex");
}

const STOPWORDS = new Set([
  "the", "a", "an", "of", "to", "in", "on", "for", "and", "or", "is", "are",
  "was", "were", "be", "been", "being", "which", "what", "who", "whom",
  "whose", "that", "this", "these", "those", "with", "by", "from", "at",
  "as", "it", "its", "if", "then", "than", "so", "but",
  "do", "does", "did", "will", "would", "can", "could", "shall", "should",
  "may", "might", "has", "have", "had", "how", "why", "when", "where",
  "per", "each", "all", "some", "any", "both", "more", "most", "only",
  "such", "there", "their", "they", "them", "we", "you", "your", "he",
  "she", "his", "her", "him", "one", "two", "three", "four", "five",
]);
