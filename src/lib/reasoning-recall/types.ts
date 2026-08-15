/**
 * Shared types for the Reasoning Recall Engine.
 */

export type SourceStatus =
  | "PENDING"
  | "PROCESSING"
  | "COMPLETED"
  | "PARTIALLY_PROCESSED"
  | "FAILED";

export type AnswerStatus = "KNOWN" | "UNKNOWN";

// ============================================================================
// RECALL 2.0: verification gate + provenance
// ============================================================================

/**
 * Gate a question must pass before it enters the eligible pool.
 * - VERIFIED: answer + options confirmed (source, bank, explanation or AI).
 * - NEEDS_VERIFICATION: not yet verified (awaiting the background pass).
 * - NEEDS_REVIEW: human review required (conflict, low confidence, complaint).
 * - INVALID: failed deterministic validation and cannot be used.
 * - REJECTED: rejected by an authorized reviewer.
 */
export type VerificationStatus =
  | "VERIFIED"
  | "NEEDS_VERIFICATION"
  | "NEEDS_REVIEW"
  | "INVALID"
  | "REJECTED";

/** Provenance of a RecallQuestion's answer/options (stored in optionMeta). */
export interface OptionMeta {
  /** Where the correct answer came from. */
  source: "SOURCE" | "BANK" | "GENERATED";
  /** When the answer was resolved / options generated. */
  generatedAt?: string;
  /** Generation method (e.g. "gemini-1.5-flash"). */
  method?: string;
  /** Confidence in the answer (AI path, 0-1). */
  confidence?: number;
  /** True once deterministic validation passed. */
  validated: boolean;
  /** When validation passed. */
  validatedAt?: string;
  /** Human-readable notes (e.g. "options generated, 3 distractors"). */
  notes?: string;
}

/** Provenance of a global answer conflict (stored on QuestionSourceLink). */
export interface ConflictInfo {
  sourceAnswerIndex: number;
  existingAnswerIndex: number;
  sourceAnswerText?: string;
  existingAnswerText?: string;
  reason: string;
  createdAt: string;
}

export type ExposureState =
  | "UNSEEN"
  | "SEEN"
  | "LEARNING"
  | "MASTERED"
  | "DUE"
  | "OVERDUE";

export type ManualPriority = "HIGH" | "NORMAL" | "LOW" | "IGNORE";

/** A raw question extracted from an uploaded document. */
export interface ParsedQuestion {
  /** Sequential position inside the source document (1-based). */
  positionInSource: number;
  /** Number printed in the document, if any (Q1 / 1. / 12). */
  questionNumber?: number;
  /** Question stem (already cleaned, but original wording). */
  text: string;
  /** Option strings in document order (letters stripped). */
  options: string[];
  /** Index into `options` that is correct. Null when not stated. */
  correctAnswerIndex: number | null;
  /** Raw answer token as written (e.g. "B", "(b)", "2") — kept for reference. */
  answerText?: string;
  /** Explanation / solution, when present. */
  explanation?: string;
}

/**
 * Input handed to the selection engine. One entry per candidate question
 * merged with the user's personal state — the engine never queries the DB.
 */
export interface SelectionCandidate {
  questionId: string;
  clusterId: string | null;
  topic: string | null;
  importance: number; // 0-100
  state: ExposureState;
  /** True when the question is eligible (source cohort within cutoff, not excluded...). */
  eligibleSources: string[];
  cohorts: number[]; // cohort days of every source containing this question
  latestCohort: number; // max cohort day
  timesSeen: number;
  timesCorrect: number;
  timesIncorrect: number;
  incorrectStreak: number;
  accuracy: number; // 0-1, 0 when never seen
  clusterSize: number; // number of questions in the same cluster (1 when none)
  nextDueAt: Date | null;
  lastSeenAt: Date | null;
  isDue: boolean;
  isOverdue: boolean;
  recentSessionShown: boolean; // shown in the last N sessions
  selectedInSession: boolean; // already picked into the current session
  clusterSelectedCount: number; // how many questions already selected from this cluster (referenced by clusterId; engine updates)
  manualPriority: ManualPriority;
  excluded: boolean;
  /** True when the question has not been served in the current cycle. */
  cycleUnseen: boolean;
  /** When the question was last served within the current cycle (null = never). */
  lastCycleSeenAt: Date | null;
  /** 0-1 predicted forgetting probability (SRS + last answer). */
  forgettingRisk: number;
  difficulty: "EASY" | "MEDIUM" | "HARD";
}

/** Why a question was chosen — surfaced in the result/analytics UI. */
export type SelectionReason =
  | "unseen"
  | "due"
  | "overdue"
  | "weak_performance"
  | "high_importance"
  | "cluster_priority"
  | "source_recency"
  | "novelty"
  | "cycle_unseen"
  | "oldest_in_cycle"
  | "forgetting_risk"
  | "difficulty"
  | "fallback";

export interface SelectionOutcome {
  questionId: string;
  score: number;
  reasons: SelectionReason[];
}

export interface SelectorResult {
  selected: SelectionOutcome[];
  /** Pool stats useful for analytics / failuresafe diagnostics. */
  pool: {
    total: number;
    unseen: number;
    due: number;
    weak: number;
    mastered: number;
  };
  /** True when the result had to fall back to older/any questions. */
  usedFallback: boolean;
}

/** Per-question learning signal applied when a recall session is submitted. */
export type LearningSignal = "correct" | "incorrect" | "skipped";

export interface LearningUpdate {
  questionId: string;
  signal: LearningSignal;
  responseTimeMs: number;
  answeredAt: Date;
}