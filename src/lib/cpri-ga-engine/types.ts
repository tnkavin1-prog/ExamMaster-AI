// ============================================================================
// CPRI GA Rule-Based Quiz Engine — shared types
// Pure, deterministic, zero-dependency. No Prisma / no network imports here.
// ============================================================================

export type Archetype =
  | "MINISTRY_GOVERNANCE"
  | "METRIC_TARGET"
  | "MULTI_STATEMENT_SCHEME"
  | "GEOGRAPHIC_ASSET"
  | "NEGATIVE_CONSTRAINT";

export type CpriGaTopic =
  | "Power Sector & Grid Governance"
  | "Energy Schemes & Policies"
  | "Indian Geography & Energy Assets"
  | "Engineering Standards & Grid Codes"
  | "General Economy & Polity";

export type OptionLetter = "A" | "B" | "C" | "D";

export interface CpriGaQuestion {
  id: number;
  archetype: Archetype;
  topic: CpriGaTopic;
  difficulty: "CPRI_Standard";
  question: string;
  options: Record<OptionLetter, string>;
  correctAnswer: OptionLetter;
  sourceSentence: string;
  explanation: string;
}

export interface CpriGaEngineOutput {
  totalGenerated: number;
  archetypeBreakdown: Record<string, number>;
  questions: CpriGaQuestion[];
}

export interface CpriGaGenerateOptions {
  /** Determinism seed. Default 42. Same input + seed = identical output. */
  seed?: number;
  /** Max questions generated from one input unit. Default 5. */
  maxPerInput?: number;
  /** Optional falsified-statement hint (e.g. a KnowledgePoint's examTrap). */
  trapHint?: string;
}

/** Structural subset of a KnowledgePoint accepted by the engine (no Prisma types). */
export interface KpLike {
  title: string;
  coreFact: string;
  explanation?: string | null;
  relatedFacts?: string[] | null;
  examTrap?: string | null;
}