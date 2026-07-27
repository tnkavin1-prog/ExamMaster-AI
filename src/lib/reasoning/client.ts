// ============================================================================
// Client-facing reasoning engine wrapper.
// ----------------------------------------------------------------------------
// Importing this module self-registers all generators (via the barrel) and
// re-exports the pieces the UI needs. The engine is pure & isomorphic, so
// generation + grading run directly in the browser for instant practice.
// ============================================================================

import "@/reasoning/engine/generators"; // self-register all generators
import { allGenerators, getGenerator } from "@/reasoning/engine/registry";
import { generateQuestion, grade } from "@/reasoning/engine/generate";
import { renderSvg } from "@/reasoning/engine/scene/svg";
import {
  selectNext,
  emptyAbility,
  masteryPercent,
  type AbilityState,
  type Selection,
} from "@/reasoning/engine/adaptive";
import { generateTestSet, inBand, type Band } from "@/reasoning/engine/testset";
import type { QuestionInstance } from "@/reasoning/engine/types";

export { allGenerators, getGenerator, generateQuestion, grade, renderSvg };
export { selectNext, emptyAbility, masteryPercent };
export { generateTestSet, inBand };
export type { QuestionInstance, AbilityState, Selection, Band };

export interface TopicGroup {
  topic: string;
  generatorIds: string[];
  kind: "verbal" | "non-verbal";
}

/** Group the registered generators by topic for the topic picker. */
export function topicGroups(): TopicGroup[] {
  const byTopic = new Map<string, { ids: string[]; kind: "verbal" | "non-verbal" }>();
  for (const g of allGenerators()) {
    const kind = g.id.startsWith("nv.") ? "non-verbal" : "verbal";
    const cur = byTopic.get(g.topic) ?? { ids: [], kind };
    cur.ids.push(g.id);
    byTopic.set(g.topic, cur);
  }
  return [...byTopic.entries()]
    .map(([topic, v]) => ({ topic, generatorIds: v.ids, kind: v.kind }))
    .sort((a, b) => (a.kind === b.kind ? a.topic.localeCompare(b.topic) : a.kind === "non-verbal" ? -1 : 1));
}

/** A browser-side random 31-bit seed (seed CHOICE may be random; generation is deterministic). */
export function randomSeed(): number {
  return Math.floor(Math.random() * 0x7fffffff);
}

/** Generate one question from a random generator among the given ids. */
export async function nextQuestion(generatorIds: string[], lang: "en" = "en"): Promise<QuestionInstance> {
  const id = generatorIds[Math.floor(Math.random() * generatorIds.length)];
  return generateQuestion(id, randomSeed(), { lang });
}
