// ============================================================================
// Adaptive engine — ability estimation (Elo/IRT) + question selection.
// ----------------------------------------------------------------------------
// Pure & deterministic. Two responsibilities:
//   1. Track per-topic ability `theta` and update it online after each answer.
//   2. Select the next question targeting ~75% success and the user's weak/least
//      recently practised topics (spaced).
//
// Model: 1-parameter logistic (Rasch). Expected success of a user with ability
// theta on an item of difficulty b is p = 1 / (1 + e^-(theta - b)). Abilities and
// difficulties live on the same logit scale (~ -3..+3).
// ============================================================================

import { Rng } from "../rng";
import { getGenerator, allGenerators } from "../registry";
import { generateQuestion } from "../generate";
import type { QuestionInstance } from "../types";
import { selectNext as selectWithStrategy, getDefaultSelector, SelectorStrategy } from "./selector";

/** Expected probability of a correct answer (Rasch model). */
export function expectedSuccess(theta: number, b: number): number {
  return 1 / (1 + Math.exp(-(theta - b)));
}

/**
 * Online ability update after one answer (Elo-style gradient step).
 * `k` is the learning rate; it shrinks as a topic accumulates attempts so early
 * answers move the estimate fast and later ones refine it.
 */
export function updateAbility(
  theta: number,
  b: number,
  correct: boolean,
  attempts: number,
): number {
  const k = Math.max(0.15, 0.5 - attempts * 0.01); // 0.5 → 0.15 over ~35 attempts
  const p = expectedSuccess(theta, b);
  const next = theta + k * ((correct ? 1 : 0) - p);
  // Clamp to a sane range.
  return Math.max(-3.5, Math.min(3.5, next));
}

/** Difficulty b that yields a target success probability for a given ability. */
export function targetDifficulty(theta: number, targetP = 0.75): number {
  // p = 1/(1+e^-(theta-b))  =>  b = theta - logit(p)
  const logit = Math.log(targetP / (1 - targetP));
  return theta - logit;
}

/** Convert ability to a 0–100 "mastery" percentage for display. */
export function masteryPercent(theta: number): number {
  // Map theta in [-3,3] to [0,100] via a logistic for a gentle curve.
  return Math.round(100 / (1 + Math.exp(-theta)));
}

export interface AbilityState {
  /** topic -> theta */
  theta: Record<string, number>;
  /** topic -> attempts seen */
  attempts: Record<string, number>;
  /** topic -> index of the most recent question (for spacing); higher = more recent */
  lastSeen: Record<string, number>;
}

export function emptyAbility(): AbilityState {
  return { theta: {}, attempts: {}, lastSeen: {} };
}

export interface SelectOptions {
  ability: AbilityState;
  /** Restrict to these generator ids (e.g. user-selected topics). Empty = all. */
  allowedGeneratorIds?: string[];
  /** Monotonic counter of questions served this session (for spacing). */
  step: number;
  /** Seed source for deterministic selection + generation. */
  seed: number;
  /** Target success probability (default 0.75). */
  targetP?: number;
  /** How many candidate seeds to sample when difficulty-matching (default 6). */
  candidates?: number;
  /** Optional strategy ID to override default (e.g., "fixed-curriculum"). */
  strategyId?: string;
}

export interface Selection {
  instance: QuestionInstance;
  /** The topic chosen. */
  topic: string;
  /** Target difficulty used for this pick. */
  targetB: number;
}

/**
 * Select the next question using the configured strategy.
 * Defaults to Rasch-Elo adaptive strategy.
 */
export async function selectNext(opts: SelectOptions): Promise<Selection> {
  const result = await selectWithStrategy(opts, opts.strategyId);
  return {
    instance: result.instance,
    topic: result.topic,
    targetB: result.targetB,
  };
}

// Re-export strategy types for advanced usage
export type { SelectorStrategy };
export { getDefaultSelector, getAllSelectors } from "./selector";