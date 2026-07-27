// ============================================================================
// Diversity Engine — enforces structural uniqueness at generation time.
// ----------------------------------------------------------------------------
// Core mechanism:
// 1. Each generator provides a logic signature extractor (params → string)
// 2. We maintain a circular history buffer of recent structural fingerprints
// 3. On generation, compute fingerprint; if too similar to history, retry with forked RNG
// 4. Up to maxRetries attempts; then accept anyway (with warning)
// ============================================================================

import { Rng } from "./rng";
import { structuralHash } from "./core/canonical";
import type { 
  DiversityConfig, 
  DiversityContext, 
  DiversityHistory, 
  StructuralFingerprint 
} from "./types";

// In-memory history store (per generator)
const historyStore = new Map<string, DiversityHistory>();

/** Default diversity configuration values. */
const DEFAULT_HISTORY_SIZE = 200;
const DEFAULT_MAX_RETRIES = 10;
const DEFAULT_SIMILARITY_THRESHOLD = 1.0; // Exact logic match = duplicate

/**
 * Get or create a diversity history buffer for a generator.
 */
export function getDiversityHistory(generatorId: string, historySize = DEFAULT_HISTORY_SIZE): DiversityHistory {
  let history = historyStore.get(generatorId);
  if (!history) {
    history = {
      generatorId,
      buffer: new Array(historySize).fill(null),
      head: 0,
    };
    historyStore.set(generatorId, history);
  }
  return history;
}

/**
 * Compute structural fingerprint from a question instance.
 */
export function computeFingerprint(
  generatorId: string,
  logicSignature: string,
  params: Record<string, unknown>,
  difficulty: number,
): StructuralFingerprint {
  // Structural hash includes only logic-determining fields
  const spec = {
    g: generatorId,
    p: params,
    d: difficulty?.toFixed(2),
  };
  return {
    generatorId,
    logicSignature,
    structuralHash: structuralHash(spec),
    difficultyBucket: Math.round((difficulty ?? 0) * 10) / 10,
    generatedAt: Date.now(),
  };
}

/**
 * Check if a fingerprint is too similar to recent history.
 * Returns { isDuplicate, similarTo }.
 */
export function checkDiversity(
  fingerprint: StructuralFingerprint,
  history: DiversityHistory,
  threshold = DEFAULT_SIMILARITY_THRESHOLD,
): { isDuplicate: boolean; similarTo?: StructuralFingerprint } {
  for (let i = 0; i < history.buffer.length; i++) {
    const past = history.buffer[(history.head - i + history.buffer.length) % history.buffer.length];
    if (!past) continue;

    // Same generator + same logic signature = structural duplicate
    if (fingerprint.generatorId === past.generatorId && fingerprint.logicSignature === past.logicSignature) {
      return { isDuplicate: true, similarTo: past };
    }
  }
  return { isDuplicate: false };
}

/**
 * Add a fingerprint to the history buffer.
 */
export function addToHistory(history: DiversityHistory, fingerprint: StructuralFingerprint): void {
  history.buffer[history.head] = fingerprint;
  history.head = (history.head + 1) % history.buffer.length;
}

/**
 * Generate with diversity enforcement.
 * Returns the generated instance with diversity metadata attached.
 */
export async function generateWithDiversity(
  generator: { 
    generate(ctx: import("./types").GenContext): import("./types").QuestionInstance;
    diversityConfig?: DiversityConfig;
    id: string;
    predictDifficulty(params: Record<string, unknown>): number;
  },
  baseCtx: import("./types").GenContext,
): Promise<import("./types").QuestionInstance> {
  
  const config = generator.diversityConfig;
  const diversityCtx = baseCtx.diversity;
  
  if (!config || !diversityCtx) {
    // Diversity not enabled — just generate normally
    const inst = await generator.generate(baseCtx);
    return {
      ...inst,
      logicSignature: "",
      diversityAttempt: 0,
    };
  }

  const history = diversityCtx.history;
  const maxRetries = diversityCtx.maxRetries;
  const threshold = config.similarityThreshold ?? DEFAULT_SIMILARITY_THRESHOLD;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    // Create context with forked RNG for this attempt
    const attemptRng = attempt === 0 
      ? baseCtx.rng 
      : baseCtx.rng.fork(`diversity-retry-${attempt}`);
    
    const ctx: import("./types").GenContext = {
      ...baseCtx,
      rng: attemptRng,
      diversity: {
        ...diversityCtx,
        attempt,
      },
    };

    const inst = await generator.generate(ctx);
    
    // Compute logic signature from params
    const logicSignature = config.extractLogicSignature(inst.params);
    
    // Compute fingerprint
    const fingerprint = computeFingerprint(
      generator.id,
      logicSignature,
      inst.params,
      inst.difficulty,
    );
    
    // Check diversity
    const diversityResult = checkDiversity(fingerprint, history, threshold);
    
    if (!diversityResult.isDuplicate) {
      // Unique! Add to history and return
      addToHistory(history, fingerprint);
      
      return {
        ...inst,
        logicSignature,
        structuralHash: fingerprint.structuralHash,
        diversityAttempt: attempt,
      };
    }
    
    // Duplicate — will retry with forked RNG
    if (attempt < maxRetries) {
      continue;
    }
  }
  
  // Max retries exceeded — accept anyway but mark it
  const finalInst = await generator.generate(baseCtx);
  const logicSignature = config.extractLogicSignature(finalInst.params);
  
  return {
    ...finalInst,
    logicSignature,
    structuralHash: structuralHash({
      g: generator.id,
      p: finalInst.params,
      d: finalInst.difficulty?.toFixed(2),
    }),
    diversityAttempt: maxRetries,
  };
}

/**
 * Clear all diversity history (testing only).
 */
export function _clearDiversityHistory(): void {
  historyStore.clear();
}

/**
 * Get diversity stats for a generator (for monitoring).
 */
export function getDiversityStats(generatorId: string): { 
  bufferSize: number; 
  filled: number; 
  uniqueSignatures: number;
} | null {
  const history = historyStore.get(generatorId);
  if (!history) return null;
  
  const filled = history.buffer.filter(Boolean).length;
  const signatures = new Set(
    history.buffer
      .filter((f): f is StructuralFingerprint => f !== null)
      .map((f) => f.logicSignature)
  );
  
  return {
    bufferSize: history.buffer.length,
    filled,
    uniqueSignatures: signatures.size,
  };
}