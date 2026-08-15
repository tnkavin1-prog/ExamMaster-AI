/**
 * Lexical similarity utilities for duplicate detection and cluster linking.
 *
 * Layer 1 = exact fingerprint (normalize.ts).
 * Layer 2 = token-set Jaccard (near-duplicates with reworded stems).
 * Layer 3 = character-trigram cosine (semantic-ish cluster linking).
 * Layer 4 = optional AI enrichment (see ai-enrich.ts) — never required.
 */
import { tokenize, charNgrams, normalizeText } from "./normalize";
import { RECALL_CONFIG } from "./config";

/** Jaccard similarity over token sets. */
export function tokenJaccard(a: string, b: string): number {
  const ta = tokenize(a);
  const tb = tokenize(b);
  if (ta.size === 0 || tb.size === 0) return 0;
  let inter = 0;
  for (const t of ta) if (tb.has(t)) inter += 1;
  const union = ta.size + tb.size - inter;
  return union === 0 ? 0 : inter / union;
}

/** Count significant tokens shared between two normalized texts. */
export function sharedTokenCount(a: string, b: string): number {
  const ta = tokenize(a);
  const tb = tokenize(b);
  let shared = 0;
  for (const t of ta) if (tb.has(t)) shared += 1;
  return shared;
}

/** Cosine similarity over character trigrams. */
export function trigramCosine(a: string, b: string): number {
  const ga = charNgrams(a, 3);
  const gb = charNgrams(b, 3);
  if (ga.size === 0 || gb.size === 0) return 0;
  let dot = 0;
  for (const [g, ca] of ga) {
    const cb = gb.get(g);
    if (cb) dot += ca * cb;
  }
  let na = 0;
  for (const c of ga.values()) na += c * c;
  let nb = 0;
  for (const c of gb.values()) nb += c * c;
  if (na === 0 || nb === 0) return 0;
  return dot / (Math.sqrt(na) * Math.sqrt(nb));
}

export interface RelationCheck {
  /** True when the two questions are the same logical question (dedupe). */
  isDuplicate: boolean;
  /** 0..1 semantic similarity used for cluster linking. */
  similarity: number;
}

/** Optional option/answer context that strengthens the duplicate verdict. */
export interface RelateOptions {
  aOptions?: string[];
  bOptions?: string[];
  aAnswerIndex?: number | null;
  bAnswerIndex?: number | null;
}

/** Order-insensitive equality of option sets after light normalization. */
function optionSetsMatch(a: string[] | undefined, b: string[] | undefined): boolean {
  if (!a || !b || a.length === 0 || a.length !== b.length) return false;
  const norm = (o: string) => o.toLowerCase().replace(/\s+/g, " ").trim();
  const sa = new Set(a.map(norm));
  for (const o of b) if (!sa.has(norm(o))) return false;
  return true;
}

/**
 * Decide whether two question stems are (a) the same logical question or
 * (b) strongly related. Combines token Jaccard + trigram cosine.
 *
 * Inputs are normalized defensively (the pipeline pre-normalizes; free
 * callers may pass raw text) and a numeric guard prevents "same shape,
 * different numbers" questions from being merged.
 */
export function relateQuestions(aRaw: string, bRaw: string, opts: RelateOptions = {}): RelationCheck {
  if (!aRaw || !bRaw) return { isDuplicate: false, similarity: 0 };
  const aNorm = normalizeText(aRaw);
  const bNorm = normalizeText(bRaw);
  if (!aNorm || !bNorm) return { isDuplicate: false, similarity: 0 };
  const shared = sharedTokenCount(aNorm, bNorm);
  if (shared < RECALL_CONFIG.similarity.minSharedTokens) {
    return { isDuplicate: false, similarity: 0 };
  }
  const jac = tokenJaccard(aNorm, bNorm);
  const tri = trigramCosine(aNorm, bNorm);
  const similarity = Math.max(jac, tri);
  let isDuplicate =
    jac >= RECALL_CONFIG.similarity.nearDuplicateJaccard ||
    tri >= RECALL_CONFIG.similarity.nearDuplicateTrigram;
  if (!isDuplicate && similarity >= RECALL_CONFIG.similarity.optionAgreementMinSimilarity) {
    // Reworded stems ("...capital of France?" vs "...France is which city?")
    // that share the same option set and answer are the same question.
    const answersAgree =
      opts.aAnswerIndex == null ||
      opts.bAnswerIndex == null ||
      opts.aAnswerIndex === opts.bAnswerIndex;
    if (optionSetsMatch(opts.aOptions, opts.bOptions) && answersAgree) {
      isDuplicate = true;
    }
  }
  if (isDuplicate && numberSetsDiffer(aNorm, bNorm)) {
    // "2x + 3 = 7" and "2x + 3 = 11" share nearly every token — they are
    // different questions. Distinct numeric tokens veto the merge.
    isDuplicate = false;
  }
  return { isDuplicate, similarity };
}

/** True when both texts carry numbers but their numeric token sets differ. */
function numberSetsDiffer(a: string, b: string): boolean {
  const na = a.match(/\d+/g) ?? [];
  const nb = b.match(/\d+/g) ?? [];
  if (na.length === 0 || nb.length === 0) return false;
  const sa = new Set(na);
  const sb = new Set(nb);
  if (sa.size !== sb.size) return true;
  for (const t of sa) if (!sb.has(t)) return true;
  return false;
}

/**
 * Cluster candidates from token overlap: for each candidate normalized text,
 * return the buckets of other candidates sharing >= minSharedTokens tokens.
 * (Inverted index avoids a full O(n²) scan for large banks.)
 */
export function buildSignedCandidateBuckets(
  items: { id: string; normalized: string }[],
  minShared = RECALL_CONFIG.similarity.minSharedTokens,
): Map<string, string[]> {
  const tokenIndex = new Map<string, string[]>();
  for (const item of items) {
    const tokens = tokenize(item.normalized);
    for (const t of tokens) {
      const list = tokenIndex.get(t) ?? [];
      list.push(item.id);
      tokenIndex.set(t, list);
    }
  }
  const buckets = new Map<string, string[]>();
  for (const item of items) {
    const counts = new Map<string, number>();
    for (const t of tokenize(item.normalized)) {
      const list = tokenIndex.get(t) ?? [];
      for (const id of list) {
        if (id === item.id) continue;
        counts.set(id, (counts.get(id) ?? 0) + 1);
      }
    }
    const related: string[] = [];
    for (const [id, c] of counts) if (c >= minShared) related.push(id);
    if (related.length > 0) buckets.set(item.id, related);
  }
  return buckets;
}