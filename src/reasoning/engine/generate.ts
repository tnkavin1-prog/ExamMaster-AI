// ============================================================================
// Generation orchestration — the Generate → Validate → (retry) → Serve loop.
// ----------------------------------------------------------------------------
// Public entry points used by the app and the server grader. All deterministic:
// the same (generatorId, seed) always yields the same instance, so the server
// can re-derive the correct answer from the seed and never trusts the client.
// ============================================================================

import { Rng } from "./rng";
import { getGenerator } from "./registry";
import { validateInstance, type ValidateConfig } from "./validate/invariants";
import { runTopicValidators } from "./validate/topic-validators";
import { generateWithDiversity, getDiversityHistory } from "./diversity";
import type { GenContext, Lang, QuestionInstance, ValidationIssue, DiversityContext, DiversityConfig } from "./types";

export interface GenerateOptions {
  lang?: Lang;
  targetDifficulty?: number;
  examTag?: string;
  /** Max attempts to find a valid instance before throwing (default 25). */
  maxAttempts?: number;
  validate?: ValidateConfig;
  /** Diversity configuration (enables structural uniqueness enforcement). */
  diversity?: DiversityConfig | false;
  /** Enable topic-specific validation (default true). */
  topicValidation?: boolean;
}

export class GenerationError extends Error {
  constructor(
    public generatorId: string,
    public seed: number,
    public issues: ValidationIssue[],
  ) {
    super(
      `Generator "${generatorId}" failed validation after retries (seed ${seed}): ` +
        issues.map((i) => i.code).join(", "),
    );
    this.name = "GenerationError";
  }
}

/**
 * Generate one VALID question instance.
 *
 * Determinism note: each retry derives a NEW seed deterministically from the
 * base seed (seed, seed⊕1, seed⊕2, ...), so a given base seed always lands on
 * the same final valid instance — reproducible end to end.
 */
export async function generateQuestion(
  generatorId: string,
  baseSeed: number,
  opts: GenerateOptions = {},
): Promise<QuestionInstance> {
  const gen = getGenerator(generatorId);
  const maxAttempts = opts.maxAttempts ?? 25;
  let lastIssues: ValidationIssue[] = [];

  // Check if diversity is enabled
  const diversityEnabled = opts.diversity !== false && gen.diversityConfig;
  const diversityConfig = gen.diversityConfig;

  // Get diversity history if enabled
  const diversityHistory = diversityEnabled ? getDiversityHistory(generatorId, diversityConfig!.historySize) : null;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    // Deterministic per-attempt seed; attempt 0 uses the base seed unchanged.
    const seed = attempt === 0 ? baseSeed >>> 0 : (baseSeed ^ (0x9e3779b9 * (attempt + 1))) >>> 0;
    const baseRng = new Rng(seed);
    
    // Fork RNG for diversity if enabled
    const rng = diversityEnabled && attempt > 0 
      ? baseRng.fork(`diversity-retry-${attempt}`)
      : baseRng;

    const ctx: GenContext = {
      rng,
      seed,
      lang: opts.lang ?? "en",
      targetDifficulty: opts.targetDifficulty,
      examTag: opts.examTag,
      diversity: diversityEnabled && diversityHistory
        ? {
            history: diversityHistory,
            attempt,
            maxRetries: diversityConfig!.maxRetries ?? 10,
          }
        : undefined,
    };

    const inst = await gen.generate(ctx);
    // Stamp identity so regenerate(seed) is always possible.
    inst.generatorId = generatorId;
    inst.seed = seed;
    // Default diversity fields for generators that don't set them.
    inst.logicSignature ??= "";
    inst.diversityAttempt ??= 0;

    const issues = [
      ...validateInstance(inst, opts.validate),
      ...(gen.validate ? gen.validate(inst) : []),
    ];

    // Topic-specific validation (warnings don't block generation)
    if (opts.topicValidation !== false) {
      const topicResult = runTopicValidators(inst, ctx);
      issues.push(...topicResult.errors.map((m) => ({ code: "TOPIC_VALIDATION", message: m })));
      if (topicResult.warnings.length > 0 && process.env.NODE_ENV !== "production") {
        for (const w of topicResult.warnings) {
          console.warn(`[TopicValidation] ${generatorId} (seed ${inst.seed}): ${w}`);
        }
      }
    }

    if (issues.length === 0) return inst;
    lastIssues = issues;
  }

  throw new GenerationError(generatorId, baseSeed, lastIssues);
}

/** Re-create the exact instance a user saw, from its stored seed. */
export async function regenerate(
  generatorId: string,
  seed: number,
  opts: GenerateOptions = {},
): Promise<QuestionInstance> {
  // Reproduce by replaying the same loop with the same base seed.
  return generateQuestion(generatorId, seed >>> 0, opts);
}

export interface GradeResult {
  correct: boolean;
  correctOptionId: string;
  selectedOptionId: string | null;
  instance: QuestionInstance;
}

/**
 * Grade an answer authoritatively on the server. The correct option is
 * re-derived from the seed — the client's claim is never trusted.
 */
export async function grade(
  generatorId: string,
  seed: number,
  selectedOptionId: string | null,
  opts: GenerateOptions = {},
): Promise<GradeResult> {
  const instance = await regenerate(generatorId, seed, opts);
  return {
    correct: selectedOptionId != null && selectedOptionId === instance.correctOptionId,
    correctOptionId: instance.correctOptionId,
    selectedOptionId,
    instance,
  };
}