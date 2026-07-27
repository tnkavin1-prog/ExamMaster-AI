// ============================================================================
// Engine shared types — the generator contract.
// ----------------------------------------------------------------------------
// Every generator (verbal OR non-verbal) returns the SAME `QuestionInstance`
// shape, so the UI, grader, and analytics never special-case a question type.
// ============================================================================

import type { Rng } from "./rng";
import type { Scene } from "./scene/types";

/** Languages supported by the host app. Figures are language-neutral. */
export type Lang = "en" | "ta" | "hi";

/** Diversity context for structural uniqueness enforcement. */
export interface DiversityContext {
  /** History buffer for this generator. */
  history: DiversityHistory;
  /** Current retry attempt (0 = first try). */
  attempt: number;
  /** Maximum retries allowed. */
  maxRetries: number;
}

/**
 * A piece of text that may be localized. A plain string is treated as language
 * neutral (e.g. "5, 11, 17, 23, ?"). A record provides per-language strings;
 * `en` is required as the fallback.
 */
export type LocalizedText = string | ({ en: string } & Partial<Record<Lang, string>>);

/** Resolve a LocalizedText to a concrete string for a language (falls back to en). */
export function localize(text: LocalizedText, lang: Lang = "en"): string {
  if (typeof text === "string") return text;
  return text[lang] ?? text.en;
}

/** Difficulty buckets. `difficulty` (continuous b) is the real signal; this is the label. */
export const LEVELS = [
  "BEGINNER",
  "EASY",
  "MEDIUM",
  "HARD",
  "SSC",
  "RRB",
  "CPRI",
  "EXPERT",
  "OLYMPIAD",
] as const;
export type Level = (typeof LEVELS)[number];

/** One step of a machine-generated solution. Explanations render from these. */
export interface Step {
  /** Short human-readable description of this reasoning step. */
  text: LocalizedText;
  /** Optional intermediate figure illustrating the step. */
  scene?: Scene;
}

/** A single answer option. Verbal options carry `text`; non-verbal carry `scene`. */
export interface Option {
  id: string; // "A" | "B" | "C" | "D" | "E"
  text?: LocalizedText;
  scene?: Scene;
  /** Which misconception this distractor encodes (null/undefined for the correct one). */
  misconception?: string;
}

/** The universal output of every generator. */
export interface QuestionInstance {
  // --- identity / reproducibility ---
  generatorId: string; // e.g. "nv.mirror.letter"
  seed: number;
  params: Record<string, unknown>;

  // --- taxonomy & metadata ---
  topic: string; // "Mirror Images"
  subtopic: string;
  examTags: string[]; // ["SSC CGL", "RRB NTPC", ...]
  difficulty: number; // continuous predicted b (~ -3..+3)
  level: Level;
  estimatedTimeSec: number;
  learningObjective: LocalizedText;

  // --- content ---
  prompt: LocalizedText;
  stem?: Scene; // optional figure in the question body
  options: Option[];
  correctOptionId: string;

  // --- teaching (derived from solutionTrace) ---
  solutionTrace: Step[];
  explanation: LocalizedText;
  shortcut?: LocalizedText;
  alternativeMethod?: LocalizedText;

  // --- integrity & a11y ---
  structuralHash: string; // canonical hash of the LOGICAL spec (not pixels)
  a11yDescription: LocalizedText;

  // --- diversity (Phase 4) ---
  logicSignature?: string;      // e.g. "seating:linear:persons=6,constraints=4"
  diversityAttempt?: number;    // which attempt produced this (0 = first)
}

/** Diversity configuration for a generator. */
export interface DiversityConfig {
  /** Extract logic signature from params for structural fingerprinting. */
  extractLogicSignature: (params: Record<string, unknown>) => string;
  /** History buffer size (default 200). */
  historySize?: number;
  /** Max retries before accepting duplicate (default 10). */
  maxRetries?: number;
  /** Similarity threshold (default 1.0 = exact logic match). */
  similarityThreshold?: number;
}

/** Circular history buffer for structural fingerprints. */
export interface DiversityHistory {
  generatorId: string;
  buffer: (StructuralFingerprint | null)[];
  head: number;
}

/** Structural fingerprint of a generated question. */
export interface StructuralFingerprint {
  generatorId: string;
  logicSignature: string;
  structuralHash: string;
  difficultyBucket: number;
  generatedAt: number;
}

/** Context handed to a generator's `generate` function. */
export interface GenContext {
  rng: Rng;
  seed: number;
  lang: Lang;
  /** Optional difficulty target (continuous b). Generators may honor or ignore. */
  targetDifficulty?: number;
  /** Optional exam preset hint. */
  examTag?: string;
  /** Optional diversity context for structural uniqueness enforcement. */
  diversity?: DiversityContext;
}

/** A validation problem found in a generated instance. */
export interface ValidationIssue {
  code: string;
  message: string;
}

/** Result of a validation check — errors block acceptance, warnings are advisory. */
export interface ValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

/** A universal validator applied to every generated question. */
export interface UniversalValidator {
  id: string;
  check: (question: QuestionInstance, context?: GenContext) => boolean | Promise<boolean>;
  message: string;
  severity: "error" | "warn";
}

/** A topic-specific validator applied to a subset of generators. */
export interface TopicValidator {
  generatorIds: string[];
  validate: (question: QuestionInstance, context?: GenContext) => ValidationResult;
}

/**
 * The interface each generator implements. `generate` MUST be a pure function
 * of `ctx` (which carries the seed): same seed → identical instance.
 */
export interface Generator {
  /** Stable unique id, e.g. "nv.mirror.letter". */
  id: string;
  topic: string;
  subtopic: string;
  examTags: string[];
  /** Produce one question instance from the seeded context. */
  generate(ctx: GenContext): QuestionInstance;
  /**
   * Predict continuous difficulty (b) from the params an instance was built
   * with. Used before live calibration exists.
   */
  predictDifficulty(params: Record<string, unknown>): number;
  /**
   * Optional extra validation specific to this generator (beyond the universal
   * invariants enforced by the validator framework).
   */
  validate?(instance: QuestionInstance): ValidationIssue[];
  /** Diversity configuration for structural uniqueness enforcement. */
  diversityConfig?: DiversityConfig;
}
