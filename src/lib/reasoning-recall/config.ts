/**
 * Reasoning Recall Engine — configuration.
 *
 * All tunable knobs for the recall engine live here instead of being
 * scattered as magic numbers across the codebase.
 */

export const RECALL_CONFIG = {
  /** Default number of questions for a recall session. */
  defaultQuizSize: 10,
  /** Sizes offered in the quiz starter UI. */
  quizSizeOptions: [5, 10, 15, 20, 25, 50],

  /** Import batching: questions written per createMany chunk. */
  importChunkSize: 100,

  /** Answer-conflict handling during import (Correction #2). */
  conflict: {
    /** conflictStatus value on a source link whose answer contradicts a verified twin. */
    statusLabel: "CONFLICT",
    reason: "source answer conflicts with a verified question",
  },

  /**
   * Spaced-repetition base schedule (days between reviews) used when the
   * user answers correctly. The SM-2 scheduler walks this list using the
   * per-question ease factor.
   */
  spacedRepetitionIntervals: [1, 3, 7, 14, 30, 60],

  /**
   * Days of "recency": a question seen today is strongly penalised, the
   * penalty decays to ~zero after this window (see selector.ts).
   */
  recentRepeatWindowDays: 7,

  /** Hard block: a question presented in the most recent N sessions is excluded
   * from automatic selection unless it is due + weak (overdue/critical). */
  recentSessionBlock: 1,

  /** Max questions from the same cluster inside one session (diversity). */
  maxPerCluster: 2,

  /** Weighted scoring model for candidate ranking. */
  selectionWeights: {
    importance: 0.25, // stored importance score (0-1 normalized)
    due: 1.0, // spaced-repetition due priority
    weakness: 0.15, // poor performance history
    novelty: 0.05, // unseen / low exposure
    sourceRecency: 0.05, // newer daily sets slightly preferred
    clusterPriority: 0.05, // clusters needing attention
    cycleUnseen: 0.5, // never served in the current cycle (coverage)
    oldestInCycle: 0.1, // served earlier in the cycle (older first)
    forgettingRisk: 0.6, // predicted forgetting probability
    difficulty: 0.05, // harder questions slightly preferred
    recencyPenalty: 1.0, // multiplier applied to the recency penalty term
    clusterPenalty: 0.35, // multiplier applied per already-selected cluster member
    repeatPenalty: 2.0, // multiplier applied when the exact question was just shown
    cycleRepeatPenalty: 0.15, // multiplier applied when served again within a day inside the cycle
  },

  /**
   * When a question is still unseen in the cycle, the recency penalty is
   * softened by this factor (coverage beats variety). Full penalty applies
   * to questions already seen in the cycle.
   */
  recencySoftFactorUnderCycleNeed: 0.2,

  /** Randomness: controlled noise added to scores (0 = fully deterministic). */
  selectionNoise: 0.06,

  /**
   * Importance score (0-100) inputs. Stored once per question and refreshed
   * lazily as new evidence (new sources, performance) arrives.
   */
  importance: {
    base: 20,
    recurrencePerExtraSource: 15, // max +45 for appearing in 4+ sources
    inDocDuplicateBoost: 8, // per extra duplicate within a single source (cap 2)
    clusterBoost: 10, // cluster with >= 3 members
    topicRelevanceCap: 15, // AI/rule-based topic relevance
    difficultyCap: 10, // harder estimated questions
  },

  /** Exposure-state thresholds (per user, computed at query time). */
  mastery: {
    minSeen: 3,
    minAccuracy: 0.8, // >= 80% correct
    minIntervalDays: 14,
  },

  /** Difficulty bucketing for observed difficulty (0-100 accuracy → level). */
  observedDifficulty: {
    hardBelow: 0.4, // < 40% accuracy across attempts -> HARD
    easyAbove: 0.85, // > 85% accuracy -> EASY
  },

  /** Similarity thresholds for duplicate / cluster detection. */
  similarity: {
    /** Token-set (Jaccard) at/below which texts are considered near-identical. */
    nearDuplicateJaccard: 0.82,
    /** Character trigram cosine above which questions are near-duplicates. */
    nearDuplicateTrigram: 0.9,
    /** Trigram cosine above which questions are linked into one cluster. */
    clusterTrigram: 0.42,
    /**
     * Below the hard duplicate thresholds, identical option sets + agreed
     * answers still merge when similarity is at/above this floor.
     */
    optionAgreementMinSimilarity: 0.45,
    /** Min shared significant tokens required to even compare two texts. */
    minSharedTokens: 2,
  },

  /** Processing status labels surfaced in the UI. */
  sourceStatusLabels: {
    PENDING: "Queued",
    PROCESSING: "Processing",
    COMPLETED: "Processed",
    PARTIALLY_PROCESSED: "Partially processed",
    FAILED: "Failed",
  } as Record<string, string>,
} as const;

/** Recall session modes offered in the UI. */
export const RECALL_MODES = [
  { id: "TODAYS_RECALL", label: "Today's Recall", hint: "Intelligent review across everything imported so far" },
  { id: "ALL_UNSEEN", label: "All Unseen", hint: "Only questions never served before" },
  { id: "DUE_REVIEW", label: "Due Review", hint: "Questions currently due per your recall schedule" },
  { id: "WEAK_QUESTIONS", label: "Weak Questions", hint: "Questions you have answered incorrectly" },
  { id: "SOURCE_REVIEW", label: "Source Review", hint: "Review a specific daily set (or range of days)" },
] as const;

export type RecallMode = (typeof RECALL_MODES)[number]["id"];

/** Canonical subject labels offered in scope selectors. "ALL" = mixed scope. */
export const CANONICAL_SUBJECTS = [
  "Reasoning",
  "General Awareness",
  "History",
  "Polity",
  "English",
  "Current Affairs",
  "CPRI",
] as const;
