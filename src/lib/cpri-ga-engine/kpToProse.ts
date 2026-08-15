// ============================================================================
// CPRI GA Rule-Based Quiz Engine — KpSeed -> prose adapter
// Flattens a KnowledgePoint (structured seed or DB shape) into a continuous
// prose paragraph so the 5 archetype regexes can detect ministries, metrics,
// years, states and constraints naturally. Exam-trap is returned separately as
// a distractor hint rather than blended into the "true" prose.
// ============================================================================

import type { KpLike } from "./types";

export interface ProseResult {
  prose: string;
  trapHint?: string;
}

/** Join an array into a single clean prose string. */
function joinFacts(facts: string[]): string {
  return facts
    .map((f) => f.trim().replace(/[.;,:\s]+$/, ""))
    .filter(Boolean)
    .join(". ");
}

/** Flatten a KnowledgePoint into prose + optional trap hint. */
export function kpToProse(kp: KpLike): ProseResult {
  const core = kp.coreFact || kp.title || "";
  const related = Array.isArray(kp.relatedFacts) ? (kp.relatedFacts as string[]) : [];
  const explanation = kp.explanation ? kp.explanation : "";
  const prose = joinFacts([core, ...related, explanation]);
  const trapHint = kp.examTrap ? kp.examTrap.trim() : undefined;
  return { prose, trapHint };
}