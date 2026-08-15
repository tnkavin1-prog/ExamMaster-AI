// ============================================================================
// CPRI GA Engine — Readiness Score & Weakness Analysis
// ============================================================================

export interface ReadinessInput {
  knowledgeCoverage: number; // 0-100 (fraction of all KPs seen once)
  mastery: number; // 0-100 (avg mastery of seen KPs)
  recentAccuracy: number; // 0-100 (last 50 attempts)
  retention: number; // 0-100 (revision success rate)
  weakAreaRatio: number; // 0-1 (fraction of topics in CRITICAL/WEAK)
  caCoverage: number; // 0-100 (current-affairs read fraction)
  mockScore: number | null; // 0-100 avg mock GA score (null = none)
  pyqScore: number | null; // 0-100
}

/**
 * Overall GA readiness 0-100. Explicitly NOT derived from question count.
 * Weights: knowledge coverage 20, mastery 20, recent accuracy 15,
 * retention 15, weak areas 10, CA coverage 10, mock 5, PYQ 5.
 */
export function computeReadiness(i: ReadinessInput): number {
  const mock = i.mockScore ?? 50;
  const pyq = i.pyqScore ?? 50;

  let score =
    i.knowledgeCoverage * 0.2 +
    i.mastery * 0.2 +
    i.recentAccuracy * 0.15 +
    i.retention * 0.15 +
    (1 - i.weakAreaRatio) * 100 * 0.1 +
    i.caCoverage * 0.1 +
    mock * 0.05 +
    pyq * 0.05;

  score = Math.max(0, Math.min(100, Math.round(score)));
  return score;
}

export function readinessLevel(score: number) {
  if (score >= 95) return { label: "Mastery", color: "text-emerald-500", rank: 6 };
  if (score >= 85) return { label: "Exam Ready", color: "text-green-500", rank: 5 };
  if (score >= 75) return { label: "Strong", color: "text-lime-500", rank: 4 };
  if (score >= 60) return { label: "Good", color: "text-amber-500", rank: 3 };
  if (score >= 40) return { label: "Developing", color: "text-orange-500", rank: 2 };
  return { label: "Foundation", color: "text-red-500", rank: 1 };
}

export type WeaknessTier = "CRITICAL" | "WEAK" | "AVERAGE" | "STRONG" | "MASTERED";

export function weaknessTier(accuracy: number, masteryScore: number): WeaknessTier {
  if (masteryScore >= 85 && accuracy >= 85) return "MASTERED";
  if (accuracy >= 75 || masteryScore >= 70) return "STRONG";
  if (accuracy >= 60 || masteryScore >= 50) return "AVERAGE";
  if (accuracy >= 40) return "WEAK";
  return "CRITICAL";
}

export interface TopicStats {
  topicId: string;
  topicName: string;
  moduleName: string;
  attempts: number;
  correct: number;
  accuracy: number; // 0-100
  masteryScore: number; // avg
  lastAttemptAt: Date | null;
}

export function tierOf(stats: Pick<TopicStats, "accuracy" | "masteryScore">): WeaknessTier {
  return weaknessTier(stats.accuracy, stats.masteryScore);
}