// ============================================================================
// CPRI GA Rule-Based Quiz Engine — tokenizer / normalizer
// Splits arbitrary prose into clean sentence units (the engine's atomic input).
// ============================================================================

/** Normalize whitespace and strip stray control characters. */
function collapse(s: string): string {
  return s.replace(/[\t\r\n]+/g, " ").replace(/\s{2,}/g, " ").trim();
}

/**
 * Split prose into sentences. Handles ".", "!", "?" terminators followed by a
 * space + capital letter (or end of string), and guards against decimal points.
 */
export function splitSentences(text: string): string[] {
  const clean = collapse(text);
  if (!clean) return [];
  // Split on sentence terminators, but not on decimal points like "2.5" or
  // "Rs. 500", and not on initials like "M.S. Swaminathan".
  const parts = clean.split(/(?<=[.!?])(?<![A-Z]\.)\s+(?=[A-Z0-9(])/g);
  const sentences: string[] = [];
  for (const raw of parts) {
    const s = collapse(raw);
    if (!s) continue;
    // Repair over-split caused by decimal points ("2. 5" -> "2.5").
    const repaired = s.replace(/(\d)\.\s+(\d)/g, "$1.$2");
    sentences.push(repaired);
  }
  return sentences;
}

export const MIN_SENTENCE_LEN = 30;
export const MAX_SENTENCE_LEN = 280;

/**
 * Return only sentences within the spec's 30-280 char band. Shorter fragments
 * carry too little signal; longer ones tend to be multi-fact and less precise.
 */
export function filterSentences(sentences: string[]): string[] {
  return sentences.filter((s) => s.length >= MIN_SENTENCE_LEN && s.length <= MAX_SENTENCE_LEN);
}

/** Tokenize: normalize + split + filter. This is what the archetypes consume. */
export function tokenize(text: string): string[] {
  return filterSentences(splitSentences(text));
}