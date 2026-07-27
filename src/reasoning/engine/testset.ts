import { Rng } from "./rng";
import { getGenerator, allGenerators } from "./registry";
import { generateQuestion } from "./generate";
import type { QuestionInstance } from "./types";

export type Band = "easy" | "medium" | "hard" | "mixed";

export function inBand(b: number, band: Band): boolean {
  switch (band) {
    case "easy":
      return b <= -0.3;
    case "medium":
      return b > -0.3 && b <= 0.7;
    case "hard":
      return b > 0.7;
    case "mixed":
      return true;
  }
}

export interface TestSetOptions {
  generatorIds?: string[];
  band: Band;
  count: number;
  seed: number;
}

export async function generateTestSet(opts: TestSetOptions): Promise<QuestionInstance[]> {
  const rng = new Rng(opts.seed);
  const gens =
    opts.generatorIds && opts.generatorIds.length > 0 ? opts.generatorIds.map(getGenerator) : allGenerators();

  const topicMap = new Map<string, string[]>();
  for (const g of gens) {
    const arr = topicMap.get(g.topic) ?? [];
    arr.push(g.id);
    topicMap.set(g.topic, arr);
  }

  const topics = [...topicMap.keys()];
  if (topics.length === 0) return [];

  const shuffledTopics = rng.shuffle([...topics]);

  const chosen: QuestionInstance[] = [];
  const seenHash = new Set<string>();
  const topicCount = new Map<string, number>();

  const tryAdd = (inst: QuestionInstance): boolean => {
    if (seenHash.has(inst.structuralHash)) return false;
    seenHash.add(inst.structuralHash);
    topicCount.set(inst.topic, (topicCount.get(inst.topic) ?? 0) + 1);
    chosen.push(inst);
    return true;
  };

  const pickQuestionForTopic = async (topic: string, enforceBand: boolean): Promise<QuestionInstance | null> => {
    const genIds = topicMap.get(topic);
    if (!genIds || genIds.length === 0) return null;

    let bestInst: QuestionInstance | null = null;
    let bestGap = Infinity;

    for (let i = 0; i < 14; i++) {
      const genId = rng.pick(genIds);
      const seed = rng.int(1, 0x7ffffffe);
      try {
        const inst = await generateQuestion(genId, seed);
        if (seenHash.has(inst.structuralHash)) continue;

        const inTarget = inBand(inst.difficulty, opts.band);
        if (enforceBand && !inTarget) continue;

        if (inTarget) {
          return inst;
        }

        const targetB = opts.band === "easy" ? -0.5 : opts.band === "hard" ? 1.0 : 0.2;
        const gap = Math.abs(inst.difficulty - targetB);
        if (gap < bestGap) {
          bestGap = gap;
          bestInst = inst;
        }
      } catch {
        continue;
      }
    }
    return bestInst;
  };

  let stepIndex = 0;
  const maxPass1 = opts.count * 10;
  while (chosen.length < opts.count && stepIndex < maxPass1) {
    const topic = shuffledTopics[stepIndex % shuffledTopics.length];
    stepIndex++;
    const inst = await pickQuestionForTopic(topic, true);
    if (inst) {
      tryAdd(inst);
    }
  }

  stepIndex = 0;
  const maxPass2 = opts.count * 10;
  while (chosen.length < opts.count && stepIndex < maxPass2) {
    const topic = shuffledTopics[stepIndex % shuffledTopics.length];
    stepIndex++;
    const inst = await pickQuestionForTopic(topic, false);
    if (inst) {
      tryAdd(inst);
    }
  }

  const allGenIds = gens.map((g) => g.id);
  let fallbackTries = 0;
  while (chosen.length < opts.count && fallbackTries < 300) {
    fallbackTries++;
    const genId = rng.pick(allGenIds);
    try {
      const inst = await generateQuestion(genId, rng.int(1, 0x7ffffffe));
      tryAdd(inst);
    } catch {
      continue;
    }
  }

  return chosen.slice(0, opts.count);
}
