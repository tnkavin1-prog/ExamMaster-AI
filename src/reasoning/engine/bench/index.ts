import { allGenerators } from "../registry";
import { generateQuestion } from "../generate";
import { validateInstance } from "../validate/invariants";
import { runTopicValidators } from "../validate/topic-validators";
import { Rng } from "../rng";

interface BenchResult {
  generatorId: string;
  coldMs: number;
  warmP50: number;
  warmP95: number;
  warmP99: number;
  warmAvg: number;
}

async function timeIt<T>(fn: () => Promise<T>, iterations = 1): Promise<number[]> {
  const times: number[] = [];
  for (let i = 0; i < iterations; i++) {
    const start = performance.now();
    await fn();
    times.push(performance.now() - start);
  }
  return times;
}

function percentile(sorted: number[], p: number): number {
  const idx = Math.ceil((p / 100) * sorted.length) - 1;
  return sorted[Math.max(0, Math.min(idx, sorted.length - 1))];
}

export async function benchmarkGeneration(): Promise<BenchResult[]> {
  const generators = allGenerators();
  const results: BenchResult[] = [];

  for (const gen of generators) {
    const [coldMs] = await timeIt(() => generateQuestion(gen.id, 0, { topicValidation: false }), 1);
    const warm = await timeIt(() => generateQuestion(gen.id, 1, { topicValidation: false }), 10);
    warm.sort((a, b) => a - b);

    results.push({
      generatorId: gen.id,
      coldMs,
      warmP50: percentile(warm, 50),
      warmP95: percentile(warm, 95),
      warmP99: percentile(warm, 99),
      warmAvg: warm.reduce((s, t) => s + t, 0) / warm.length,
    });
  }

  return results;
}

export async function benchmarkValidation(): Promise<{
  tier1P50: number;
  tier1P99: number;
  tier2P50: number;
  tier2P99: number;
}> {
  const generators = allGenerators();
  const t1Times: number[] = [];
  const t2Times: number[] = [];

  for (const gen of generators) {
    for (let seed = 0; seed < 10; seed++) {
      const q = await generateQuestion(gen.id, seed, { topicValidation: false });
      const ctx = { rng: new Rng(seed), seed, lang: "en" as const };
      const t1Start = performance.now();
      validateInstance(q);
      t1Times.push(performance.now() - t1Start);
      const t2Start = performance.now();
      runTopicValidators(q, ctx);
      t2Times.push(performance.now() - t2Start);
    }
  }

  t1Times.sort((a, b) => a - b);
  t2Times.sort((a, b) => a - b);

  return {
    tier1P50: percentile(t1Times, 50),
    tier1P99: percentile(t1Times, 99),
    tier2P50: percentile(t2Times, 50),
    tier2P99: percentile(t2Times, 99),
  };
}

export async function benchmarkDiversity(): Promise<
  Array<{ generatorId: string; unique: number; duplicateRate: number }>
> {
  const generators = allGenerators();
  const results: Array<{ generatorId: string; unique: number; duplicateRate: number }> = [];

  for (const gen of generators) {
    const signatures = new Set<string>();
    let duplicates = 0;
    for (let seed = 0; seed < 100; seed++) {
      const q = await generateQuestion(gen.id, seed, { topicValidation: false });
      if (signatures.has(q.structuralHash)) duplicates++;
      signatures.add(q.structuralHash);
    }

    results.push({
      generatorId: gen.id,
      unique: signatures.size,
      duplicateRate: duplicates / 100,
    });
  }

  return results;
}
