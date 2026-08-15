// Shared types for CPRI GA seed data

export interface QSeed {
  text: string;
  options: string[];
  correct: number;
  explanation?: string;
  whyOthersWrong?: string[];
  difficulty?: "EASY" | "MEDIUM" | "HARD" | "VERY_HARD";
  sourceType?: "OFFICIAL_PYQ" | "VERIFIED_SOURCE" | "PYQ_BASED" | "ORIGINAL";
}

export interface KpSeed {
  title: string;
  coreFact: string;
  explanation?: string;
  whyItMatters?: string;
  memoryHook?: string;
  examTrap?: string;
  relatedFacts?: string[];
  difficulty?: "EASY" | "MEDIUM" | "HARD" | "VERY_HARD";
  importance?: number;
  cpriRelevance?: number;
  questions?: QSeed[];
}

export interface TopicSeed {
  code: string;
  name: string;
  kps: KpSeed[];
}

export interface ModuleSeed {
  code: string;
  name: string;
  description: string;
  icon: string;
  color: string;
  topics: TopicSeed[];
}
