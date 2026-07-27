// ============================================================================
// Generator registry — the catalogue of all question generators.
// ----------------------------------------------------------------------------
// Generators register themselves here. The adaptive selector and admin tools
// query the registry by topic / exam tag / difficulty.
// ============================================================================

import type { Generator } from "./types";

const registry = new Map<string, Generator>();

/** Register a generator. Throws on duplicate id (catches copy-paste mistakes). */
export function registerGenerator(gen: Generator): Generator {
  if (registry.has(gen.id)) {
    throw new Error(`Generator id already registered: ${gen.id}`);
  }
  registry.set(gen.id, gen);
  return gen;
}

export function getGenerator(id: string): Generator {
  const g = registry.get(id);
  if (!g) throw new Error(`Unknown generator: ${id}`);
  return g;
}

export function hasGenerator(id: string): boolean {
  return registry.has(id);
}

export function allGenerators(): Generator[] {
  return [...registry.values()];
}

export function generatorsByTopic(topic: string): Generator[] {
  return allGenerators().filter((g) => g.topic === topic);
}

export function generatorsByExamTag(tag: string): Generator[] {
  return allGenerators().filter((g) => g.examTags.includes(tag));
}

/** Clear the registry — TEST ONLY. */
export function _resetRegistry(): void {
  registry.clear();
}
