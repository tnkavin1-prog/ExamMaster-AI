/**
 * The recall selection engine.
 *
 * Pure + deterministic-given-seed: it takes an in-memory candidate pool and
 * returns an ordered selection with per-question reasons. Never queries the
 * database — the caller assembles the pool.
 *
 * Design goals:
 *  - recently served questions are strongly penalised (but never permanently
 *    blocked — due/overdue/weak questions may override the penalty)
 *  - importance raises priority but does NOT eliminate the repeat penalty
 *  - concept (cluster) diversity limits same-cluster picks
 *  - constrained randomness keeps the quiz from being fully predictable
 *  - failsafe: when the requested size exceeds available candidates, the
 *    engine gracefully fills with the next best eligible questions
 */
import { RECALL_CONFIG } from "./config";
import type {
  SelectionCandidate,
  SelectionOutcome,
  SelectionReason,
  SelectorResult,
} from "./types";

export interface SelectorInput {
  candidates: SelectionCandidate[];
  /** Number of questions requested. */
  size: number;
  /** Seed for the deterministic random component. */
  seed?: number;
  /** Monotonic "now" for recency calculations. */
  now?: Date;
  /** IDs presented in the most recent session(s) (exact-repeat guard). */
  recentShownIds?: string[];
}

const DAY_MS = 86400000;

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface Ranked {
  candidate: SelectionCandidate;
  score: number;
  reasons: SelectionReason[];
}

function recencyPenalty(lastSeenAt: Date | null, now: Date): number {
  if (!lastSeenAt) return 0;
  const days = (now.getTime() - lastSeenAt.getTime()) / DAY_MS;
  if (days <= 1) return 1;
  if (days <= 7) return 1 - (days - 1) / 6;
  return 0;
}

function clusterPriority(clusterSizeHint: number): number {
  // clusters with many unanswered members need attention
  return Math.min(1, clusterSizeHint / 8);
}

/**
 * Compute the weighted recall score for one candidate. All terms are
 * normalized to ~[0,1] so the weights in RECALL_CONFIG.selectionWeights
 * behave like a convex combination.
 */
export function scoreCandidate(
  c: SelectionCandidate,
  now: Date,
  recentShownIds: Set<string>,
  skipConstraints: boolean,
  random: () => number,
): Ranked {
  const reasons: SelectionReason[] = [];

  // --- due / overdue (spaced repetition) ---
  let due = 0;
  if (c.isDue) {
    due = c.isOverdue ? 1 : 0.8;
    reasons.push(c.isOverdue ? "overdue" : "due");
  }

  // --- novelty / exposure ---
  let novelty = 0;
  if (c.state === "UNSEEN") {
    novelty = 1;
    reasons.push("unseen");
  } else if (c.timesSeen <= 1) {
    novelty = 0.5;
    reasons.push("novelty");
  }

  // --- weakness ---
  let weakness = 0;
  if (c.timesSeen > 0 && c.accuracy < 0.6) {
    weakness = Math.min(1, (0.6 - c.accuracy) * 2 + Math.min(0.3, c.incorrectStreak * 0.1));
    if (c.timesIncorrect >= 2) reasons.push("weak_performance");
  }

  // --- importance ---
  const importanceNorm = c.importance / 100;
  if (importanceNorm >= 0.75) reasons.push("high_importance");

  // --- cluster priority: due/weak members in large clusters ---
  const clusterScore =
    c.clusterId && (c.isDue || weakness > 0) ? clusterPriority(Math.max(2, c.clusterSize)) : 0;

  // --- source recency: newer daily sets slightly preferred ---
  const latestCohort = c.latestCohort ?? 0;
  const sourceRecency = Math.min(1, latestCohort / 30);

  // --- cycle coverage (Recall 2.0 Section 4.2) ---
  // cycleUnseen: the question has not been served in the current cycle.
  const cycleUnseen = c.cycleUnseen ? 1 : 0;
  if (c.cycleUnseen) reasons.push("cycle_unseen");
  // oldestInCycle: among questions already seen in the cycle, older first.
  let oldestInCycle = 0;
  if (c.lastCycleSeenAt) {
    const cycleAgeDays = (now.getTime() - c.lastCycleSeenAt.getTime()) / DAY_MS;
    oldestInCycle = Math.min(1, Math.max(0, cycleAgeDays) / 30);
    if (oldestInCycle > 0) reasons.push("oldest_in_cycle");
  }
  // forgettingRisk: predicted probability of forgetting (0-1).
  const forgettingRisk = Math.min(1, Math.max(0, c.forgettingRisk ?? 0));
  if (forgettingRisk >= 0.5) reasons.push("forgetting_risk");
  // difficulty: harder questions slightly preferred.
  const difficultyTerm = c.difficulty === "HARD" ? 1 : c.difficulty === "MEDIUM" ? 0.5 : 0;
  if (c.difficulty === "HARD") reasons.push("difficulty");
  // cycleRepeatPenalty: served again within a day inside the same cycle.
  let cycleRepeat = 0;
  if (c.lastCycleSeenAt) {
    const since = (now.getTime() - c.lastCycleSeenAt.getTime()) / DAY_MS;
    if (since >= 0 && since < 1) cycleRepeat = 1;
  }

  // --- penalties ---
  // Recency penalty is softened when the question is still unseen in the
  // current cycle (coverage beats variety), full otherwise.
  const softFactor = c.cycleUnseen ? RECALL_CONFIG.recencySoftFactorUnderCycleNeed : 1;
  const repeatPenalty = recencyPenalty(c.lastSeenAt, now) * softFactor;
  const exactRepeat = recentShownIds.has(c.questionId) ? 1 : 0;
  const clusterPenalty = Math.min(1, c.clusterSelectedCount * RECALL_CONFIG.selectionWeights.clusterPenalty);

  let score =
    RECALL_CONFIG.selectionWeights.importance * importanceNorm +
    RECALL_CONFIG.selectionWeights.due * due +
    RECALL_CONFIG.selectionWeights.weakness * weakness +
    RECALL_CONFIG.selectionWeights.novelty * novelty +
    RECALL_CONFIG.selectionWeights.sourceRecency * sourceRecency +
    RECALL_CONFIG.selectionWeights.clusterPriority * clusterScore +
    RECALL_CONFIG.selectionWeights.cycleUnseen * cycleUnseen +
    RECALL_CONFIG.selectionWeights.oldestInCycle * oldestInCycle +
    RECALL_CONFIG.selectionWeights.forgettingRisk * forgettingRisk +
    RECALL_CONFIG.selectionWeights.difficulty * difficultyTerm -
    RECALL_CONFIG.selectionWeights.recencyPenalty * repeatPenalty -
    RECALL_CONFIG.selectionWeights.clusterPenalty * clusterPenalty -
    RECALL_CONFIG.selectionWeights.repeatPenalty * exactRepeat -
    RECALL_CONFIG.selectionWeights.cycleRepeatPenalty * cycleRepeat;

  // --- constrained randomness ---
  if (!skipConstraints) {
    score += (random() - 0.5) * 2 * RECALL_CONFIG.selectionNoise;
  }

  // --- reason: fallback (used when picking beyond the "clean" pool) ---
  if (skipConstraints) reasons.push("fallback");

  // Manual priority overrides nudge without destroying ranking.
  if (c.manualPriority === "HIGH") score += 0.15;
  else if (c.manualPriority === "LOW") score -= 0.1;
  else if (c.manualPriority === "IGNORE") score = -Infinity;

  return { candidate: c, score, reasons };
}

/**
 * Select `size` questions from the pool.
 *
 * Pass `recentShownIds` (IDs from the last few sessions) to apply the
 * exact-repeat guard, and `clusterSelectedCount` (already picked today)
 * to enforce cluster diversity — the caller keeps that map fresh.
 */
export function selectRecallQuestions(input: SelectorInput): SelectorResult {
  const now = input.now ?? new Date();
  const size = Math.max(1, Math.min(input.size, input.candidates.length));
  const random = mulberry32(input.seed ?? Math.floor(now.getTime()));

  const recentShown = new Set(input.recentShownIds ?? []);
  const active = input.candidates.filter((c) => !c.excluded);
  const seen = new Set<string>();
  const clusterCount = new Map<string, number>();

  // Process candidates in a deterministic order, then add noise during scoring.
  const ranked: Ranked[] = active.map((c) =>
    scoreCandidate(c, now, recentShown, false, random),
  );
  ranked.sort((a, b) => b.score - a.score);

  const selected: SelectionOutcome[] = [];
  const poolCounts = countPool(active);

  for (let pass = 0; pass < 3 && selected.length < size; pass++) {
    for (const item of ranked) {
      if (selected.length >= size) break;
      const c = item.candidate;
      if (seen.has(c.questionId)) continue;

      const cluster = c.clusterId;
      const already = cluster ? clusterCount.get(cluster) ?? 0 : 0;
      const maxCluster = RECALL_CONFIG.maxPerCluster;

      // Cluster diversity constraint (relaxed on later passes).
      const clusterOk = !cluster || already < maxCluster || pass >= 1;
      // Exact-repeat guard: hard block only for recently shown questions that
      // are NOT due; due + weak questions may return sooner.
      const recentOk =
        !recentShown.has(c.questionId) ||
        (c.isDue && (c.isOverdue || c.timesIncorrect >= 1)) ||
        pass >= 2;

      if (!clusterOk || !recentOk) continue;

      seen.add(c.questionId);
      if (cluster) clusterCount.set(cluster, already + 1);
      selected.push({ questionId: c.questionId, score: item.score, reasons: item.reasons });
    }
  }

  // Failsafe: size still not reached (e.g. tiny pool) — take the next best,
  // ignoring diversity/recency constraints entirely.
  let usedFallback = false;
  if (selected.length < size) {
    for (const item of ranked) {
      if (selected.length >= size) break;
      if (seen.has(item.candidate.questionId)) continue;
      seen.add(item.candidate.questionId);
      selected.push({ questionId: item.candidate.questionId, score: item.score, reasons: ["fallback"] });
      usedFallback = true;
    }
  }

  return { selected, pool: poolCounts, usedFallback };
}

function countPool(active: SelectionCandidate[]) {
  const pool = { total: active.length, unseen: 0, due: 0, weak: 0, mastered: 0 };
  for (const c of active) {
    if (c.state === "UNSEEN") pool.unseen += 1;
    if (c.state === "DUE" || c.state === "OVERDUE") pool.due += 1;
    if (c.timesSeen > 0 && c.accuracy < 0.6) pool.weak += 1;
    if (c.state === "MASTERED") pool.mastered += 1;
  }
  return pool;
}