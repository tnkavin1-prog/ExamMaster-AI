// ============================================================================
// Pluggable selector strategies for adaptive question selection.
// ----------------------------------------------------------------------------
// Replaces the monolithic selectNext with a strategy pattern allowing different
// selection algorithms (Rasch-Elo, Fixed Curriculum, Weakness Targeting, etc.)
// ============================================================================

import { Rng } from "../rng";
import { getGenerator, allGenerators } from "../registry";
import { generateQuestion } from "../generate";
import type { Generator } from "../types";

function targetDifficulty(theta: number, targetP = 0.75): number {
  const logit = Math.log(targetP / (1 - targetP));
  return theta - logit;
}

/** Context for question selection. */
export interface SelectionContext {
  /** User's current ability state per topic. */
  ability: {
    theta: Record<string, number>;
    attempts: Record<string, number>;
    lastSeen: Record<string, number>;
  };
  /** Available generators (filtered by exam/user preference). */
  allowedGenerators: Generator[];
  /** Exam tag for distribution hints. */
  examTag?: string;
  /** Session history for spacing. */
  sessionHistory: Array<{ generatorId: string; topic: string; correct: boolean }>;
  /** Monotonic step counter for this session. */
  step: number;
  /** Target success probability. */
  targetP: number;
  /** RNG seed for deterministic selection. */
  seed: number;
}

/** Result of a selection. */
export interface SelectionResult {
  /** The selected question instance. */
  instance: import("../types").QuestionInstance;
  /** Topic of the selected question. */
  topic: string;
  /** Target difficulty used. */
  targetB: number;
  /** Generator ID used. */
  generatorId: string;
  /** Strategy that made the selection. */
  strategyId: string;
}

/** Interface for selection strategies. */
export interface SelectorStrategy {
  /** Unique strategy identifier. */
  id: string;
  /** Human-readable name. */
  name: string;
  /** Select the next question. */
  select(ctx: SelectionContext): Promise<SelectionResult>;
  /** Optional explanation for debugging/UI. */
  explain?(ctx: SelectionContext, result: SelectionResult): string;
}

// ============================================================================
// Internal Helpers
// ============================================================================

interface TopicGroup {
  topic: string;
  generatorIds: string[];
  theta: number;
  attempts: number;
  lastSeen: number;
}

/** Group generators by topic with ability data. */
function getTopicGroups(ctx: SelectionContext): TopicGroup[] {
  const map = new Map<string, string[]>();
  for (const g of ctx.allowedGenerators) {
    const arr = map.get(g.topic) ?? [];
    arr.push(g.id);
    map.set(g.topic, arr);
  }
  
  const groups: TopicGroup[] = [];
  for (const [topic, generatorIds] of map) {
    groups.push({
      topic,
      generatorIds,
      theta: ctx.ability.theta[topic] ?? 0,
      attempts: ctx.ability.attempts[topic] ?? 0,
      lastSeen: ctx.ability.lastSeen[topic] ?? -999,
    });
  }
  return groups;
}

/** Pick a topic from groups using weighted RNG. */
function pickTopicRng(
  ctx: SelectionContext,
  groups: TopicGroup[],
  weights: number[],
): TopicGroup {
  const pickRng = new Rng(ctx.seed ^ 0x9e3779b9);
  const topicNames = groups.map(g => g.topic);
  const chosenName = pickRng.weighted(topicNames, weights);
  return groups.find(g => g.topic === chosenName)!;
}

/** Generate candidates and pick closest to target difficulty. */
async function pickBestCandidate(
  generatorIds: string[],
  seed: number,
  targetB: number,
): Promise<import("../types").QuestionInstance> {
  let best: import("../types").QuestionInstance | null = null;
  let bestGap = Infinity;
  const pickRng = new Rng(seed);
  const candidateCount = 6;

  if (generatorIds.length === 0) {
    throw new Error("pickBestCandidate: no generatorIds provided");
  }

  for (let i = 0; i < candidateCount; i++) {
    const genId = pickRng.pick(generatorIds);
    const qSeed = pickRng.int(1, 0x7ffffffe);
    const inst = await generateQuestion(genId, qSeed);
    if (!inst) continue;
    const gap = Math.abs(inst.difficulty - targetB);
    if (gap < bestGap) {
      bestGap = gap;
      best = inst;
    }
  }
  if (!best) {
    const fallback = await generateQuestion(generatorIds[0], seed);
    return fallback;
  }
  return best;
}

// ============================================================================
// Strategy 1: Rasch-Elo Adaptive (DEFAULT)
// ============================================================================

export const raschEloSelector: SelectorStrategy = {
  id: "rasch-elo",
  name: "Rasch 1PL + Elo (Adaptive)",

  async select(ctx: SelectionContext): Promise<SelectionResult> {
    const groups = getTopicGroups(ctx);
    
    const weights = groups.map(g => {
      const weakness = 1 / (1 + Math.exp(g.theta));
      const spacing = Math.min(1, (ctx.step - g.lastSeen) / Math.max(1, groups.length));
      return 0.3 + 1.4 * weakness + 0.8 * spacing;
    });
    
    const chosen = pickTopicRng(ctx, groups, weights);
    const targetB = targetDifficulty(chosen.theta, ctx.targetP);
    const instance = await pickBestCandidate(chosen.generatorIds, ctx.seed, targetB);
    
    return {
      instance,
      topic: chosen.topic,
      targetB,
      generatorId: instance.generatorId,
      strategyId: this.id,
    };
  },

  explain(ctx: SelectionContext, result: SelectionResult): string {
    const theta = ctx.ability.theta[result.topic] ?? 0;
    return `Rasch-Elo: Topic="${result.topic}" (θ=${theta.toFixed(2)}) → Target b=${result.targetB.toFixed(2)} → Picked difficulty=${result.instance.difficulty.toFixed(2)}`;
  },
};

// ============================================================================
// Strategy 2: Fixed Curriculum (Sequential)
// ============================================================================

export const fixedCurriculumSelector: SelectorStrategy = {
  id: "fixed-curriculum",
  name: "Fixed Curriculum (SSC Topic Order)",

  async select(ctx: SelectionContext): Promise<SelectionResult> {
    const groups = getTopicGroups(ctx);
    
    const curriculumOrder = [
      "Number Series", "Alphabet Series", "Alphanumeric Series",
      "Coding-Decoding", "Blood Relations", "Direction Sense",
      "Ranking & Order", "Syllogism", "Classification", "Analogy",
      "Statement-Conclusion", "Clock", "Calendar", "Missing Number",
      "Mathematical Operations", "Arithmetic Reasoning",
      "Seating Arrangement", "Floor Puzzle", "Scheduling",
      "Input-Output", "Data Sufficiency", "Inequalities",
      "Decision Making",
      "Mirror Images", "Water Images", "Paper Folding", "Paper Cutting",
      "Counting Figures", "Embedded Figures", "Figure Completion",
      "Figural Classification", "Cube & Dice", "Venn Diagrams",
      "Figure Matrix", "Figural Series", "Figural Analogy", "Dot Situation",
    ];

    let chosen: TopicGroup | null = null;
    for (const topicName of curriculumOrder) {
      const g = groups.find(x => x.topic === topicName);
      if (g) { chosen = g; break; }
    }
    if (!chosen) chosen = groups[0];

    const targetB = targetDifficulty(chosen.theta, ctx.targetP ?? 0.75);
    const pickRng = new Rng(ctx.seed);
    const genId = pickRng.pick(chosen.generatorIds);
    const qSeed = pickRng.int(1, 0x7ffffffe);
    const instance = await generateQuestion(genId, qSeed);
    
    return {
      instance,
      topic: chosen.topic,
      targetB,
      generatorId: instance.generatorId,
      strategyId: this.id,
    };
  },

  explain(ctx: SelectionContext, result: SelectionResult): string {
    return `Fixed Curriculum: Next topic in sequence = "${result.topic}"`;
  },
};

// ============================================================================
// Strategy 3: Weakness Targeting (Remedial)
// ============================================================================

export const weaknessTargetingSelector: SelectorStrategy = {
  id: "weakness-targeting",
  name: "Weakness Targeting (Remedial)",

  async select(ctx: SelectionContext): Promise<SelectionResult> {
    const groups = getTopicGroups(ctx);
    
    let worst = groups[0];
    for (const g of groups) {
      if (g.theta < worst.theta) worst = g;
    }

    const targetB = targetDifficulty(worst.theta, ctx.targetP ?? 0.75);
    const pickRng = new Rng(ctx.seed);
    const genId = pickRng.pick(worst.generatorIds);
    const qSeed = pickRng.int(1, 0x7ffffffe);
    const instance = await generateQuestion(genId, qSeed);
    
    return {
      instance,
      topic: worst.topic,
      targetB,
      generatorId: instance.generatorId,
      strategyId: this.id,
    };
  },

  explain(ctx: SelectionContext, result: SelectionResult): string {
    const theta = ctx.ability.theta[result.topic] ?? 0;
    return `Weakness Targeting: Weakest topic = "${result.topic}" (θ=${theta.toFixed(2)})`;
  },
};

// ============================================================================
// Strategy 4: Balanced Coverage
// ============================================================================

export const balancedCoverageSelector: SelectorStrategy = {
  id: "balanced-coverage",
  name: "Balanced Coverage (Topic Spread)",

  async select(ctx: SelectionContext): Promise<SelectionResult> {
    const groups = getTopicGroups(ctx);
    
    let least = groups[0];
    for (const g of groups) {
      if (g.attempts < least.attempts) least = g;
    }

    const targetB = targetDifficulty(least.theta, ctx.targetP ?? 0.75);
    const pickRng = new Rng(ctx.seed);
    const genId = pickRng.pick(least.generatorIds);
    const qSeed = pickRng.int(1, 0x7ffffffe);
    const instance = await generateQuestion(genId, qSeed);
    
    return {
      instance,
      topic: least.topic,
      targetB,
      generatorId: instance.generatorId,
      strategyId: this.id,
    };
  },

  explain(ctx: SelectionContext, result: SelectionResult): string {
    const attempts = ctx.ability.attempts[result.topic] ?? 0;
    return `Balanced Coverage: Least practised topic = "${result.topic}" (${attempts} attempts)`;
  },
};

// ============================================================================
// Strategy 5: Exam Simulation (SSC Pattern)
// ============================================================================

export const examSimulationSelector: SelectorStrategy = {
  id: "exam-simulation",
  name: "Exam Simulation (SSC Pattern)",

  async select(ctx: SelectionContext): Promise<SelectionResult> {
    const groups = getTopicGroups(ctx);
    
    const sscWeights: Record<string, number> = {
      "Number Series": 6, "Alphabet Series": 4, "Alphanumeric Series": 3,
      "Coding-Decoding": 8, "Blood Relations": 4, "Direction Sense": 3,
      "Ranking & Order": 2, "Syllogism": 5, "Classification": 3, "Analogy": 4,
      "Statement-Conclusion": 3, "Clock": 2, "Calendar": 2, "Missing Number": 3,
      "Mathematical Operations": 3, "Arithmetic Reasoning": 4,
      "Seating Arrangement": 5, "Floor Puzzle": 3, "Scheduling": 2,
      "Input-Output": 2, "Data Sufficiency": 3, "Inequalities": 3,
      "Decision Making": 2,
      "Mirror Images": 3, "Water Images": 2, "Paper Folding": 2, "Paper Cutting": 2,
      "Counting Figures": 3, "Embedded Figures": 2, "Figure Completion": 2,
      "Figural Classification": 2, "Cube & Dice": 3, "Venn Diagrams": 2,
      "Figure Matrix": 2, "Figural Series": 2, "Figural Analogy": 2, "Dot Situation": 1,
    };

    const weights = groups.map(g => {
      const examWeight = sscWeights[g.topic] ?? 1;
      const weakness = 1 / (1 + Math.exp(g.theta));
      return examWeight * (0.5 + weakness);
    });

    const chosen = pickTopicRng(ctx, groups, weights);
    const targetB = targetDifficulty(chosen.theta, ctx.targetP ?? 0.7);
    const pickRng = new Rng(ctx.seed);
    const genId = pickRng.pick(chosen.generatorIds);
    const qSeed = pickRng.int(1, 0x7ffffffe);
    const instance = await generateQuestion(genId, qSeed);
    
    return {
      instance,
      topic: chosen.topic,
      targetB,
      generatorId: instance.generatorId,
      strategyId: this.id,
    };
  },

  explain(ctx: SelectionContext, result: SelectionResult): string {
    return `Exam Simulation: Topic "${result.topic}" selected by SSC frequency × weakness`;
  },
};

// ============================================================================
// Registry
// ============================================================================

const strategyRegistry = new Map<string, SelectorStrategy>();

/** Register a selector strategy. */
export function registerSelector(strategy: SelectorStrategy): void {
  if (strategyRegistry.has(strategy.id)) {
    throw new Error(`Selector strategy already registered: ${strategy.id}`);
  }
  strategyRegistry.set(strategy.id, strategy);
}

/** Get a strategy by ID. */
export function getSelector(id: string): SelectorStrategy | undefined {
  return strategyRegistry.get(id);
}

/** Get the default selector (Rasch-Elo). */
export function getDefaultSelector(): SelectorStrategy {
  return raschEloSelector;
}

/** Get all registered strategies. */
export function getAllSelectors(): SelectorStrategy[] {
  return [...strategyRegistry.values()];
}

export async function selectNext(
  opts: { ability: { theta: Record<string, number>; attempts: Record<string, number>; lastSeen: Record<string, number> }; allowedGeneratorIds?: string[]; step: number; seed: number; targetP?: number; candidates?: number; strategyId?: string },
  strategyId?: string,
): Promise<SelectionResult> {
  const strategy = strategyId ? getSelector(strategyId) : getDefaultSelector();
  if (!strategy) throw new Error(`Unknown selector strategy: ${strategyId}`);

  const allowed = opts.allowedGeneratorIds?.length ? opts.allowedGeneratorIds.map(getGenerator) : allGenerators();

  const ctx: SelectionContext = {
    ability: opts.ability,
    allowedGenerators: allowed,
    sessionHistory: [],
    step: opts.step,
    targetP: opts.targetP ?? 0.75,
    seed: opts.seed,
  };

  return strategy.select(ctx);
}

registerSelector(raschEloSelector);
registerSelector(fixedCurriculumSelector);
registerSelector(weaknessTargetingSelector);
registerSelector(balancedCoverageSelector);
registerSelector(examSimulationSelector);