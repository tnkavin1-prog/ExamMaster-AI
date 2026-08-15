// ============================================================================
// CPRI GA Engine — Shared Constants & Enum Metadata
// ============================================================================

export const CPRI_SECTIONS = {
  REASONING: "REASONING",
  GA: "GA",
  QUANT: "QUANT",
  ENGLISH: "ENGLISH",
} as const;

export type CPRI_SECTION = (typeof CPRI_SECTIONS)[keyof typeof CPRI_SECTIONS];

/** Official CPRI Assistant Grade II pattern (100 Q / 100 marks, -0.25) */
export const CPRI_PATTERN = {
  totalQuestions: 100,
  totalMarks: 100,
  sections: [
    { code: CPRI_SECTIONS.REASONING, name: "General Intelligence & Reasoning", count: 25 },
    { code: CPRI_SECTIONS.GA, name: "General Awareness", count: 25 },
    { code: CPRI_SECTIONS.QUANT, name: "Quantitative Aptitude", count: 25 },
    { code: CPRI_SECTIONS.ENGLISH, name: "English Language & Comprehension", count: 25 },
  ],
  marksPerCorrect: 1,
  negativePerWrong: -0.25,
} as const;

export const DIFFICULTY = {
  EASY: "EASY",
  MEDIUM: "MEDIUM",
  HARD: "HARD",
  VERY_HARD: "VERY_HARD",
} as const;

export type Difficulty = (typeof DIFFICULTY)[keyof typeof DIFFICULTY];

export const DIFFICULTY_META: Record<Difficulty, { label: string; color: string; weight: number }> = {
  EASY: { label: "Easy", color: "text-green-600", weight: 0.6 },
  MEDIUM: { label: "Medium", color: "text-amber-600", weight: 1.0 },
  HARD: { label: "Hard", color: "text-orange-600", weight: 1.4 },
  VERY_HARD: { label: "Very Hard", color: "text-red-600", weight: 1.8 },
};

export const QUESTION_STATUS = {
  DRAFT: "DRAFT",
  PENDING_REVIEW: "PENDING_REVIEW",
  APPROVED: "APPROVED",
  REJECTED: "REJECTED",
  ARCHIVED: "ARCHIVED",
} as const;

export const SOURCE_TYPE = {
  OFFICIAL_PYQ: "OFFICIAL_PYQ",
  VERIFIED_SOURCE: "VERIFIED_SOURCE",
  PYQ_BASED: "PYQ_BASED",
  ORIGINAL: "ORIGINAL",
  AI_GENERATED_PENDING_REVIEW: "AI_GENERATED_PENDING_REVIEW",
} as const;

export const VERIFICATION_STATUS = {
  PENDING: "PENDING",
  VERIFIED: "VERIFIED",
  FLAGGED: "FLAGGED",
  REJECTED: "REJECTED",
} as const;

/** SM-2 initial schedule ladder (days) used as fallback reference */
export const REVISION_LADDER = [1, 3, 7, 15, 30, 60, 90] as const;

export const MASTERY_THRESHOLDS = {
  MIN_ATTEMPTS: 3,
  REVIEWS_REQUIRED: 2,
  MASTERED_SCORE: 85,
  STRONG_SCORE: 70,
  WEAK_SCORE: 40,
} as const;

/** GA Readiness levels */
export const READINESS_LEVELS = [
  { min: 0, max: 39, label: "Foundation", color: "text-red-500" },
  { min: 40, max: 59, label: "Developing", color: "text-orange-500" },
  { min: 60, max: 74, label: "Good", color: "text-amber-500" },
  { min: 75, max: 84, label: "Strong", color: "text-lime-500" },
  { min: 85, max: 94, label: "Exam Ready", color: "text-green-500" },
  { min: 95, max: 100, label: "Mastery", color: "text-emerald-500" },
] as const;

export const CURRENT_AFFAIR_CATEGORIES = [
  "NATIONAL",
  "INTERNATIONAL",
  "GOVT_SCHEMES",
  "ECONOMY",
  "BANKING",
  "SCIENCE_TECH",
  "DEFENCE",
  "ENVIRONMENT",
  "ENERGY_POWER",
  "APPOINTMENTS",
  "AWARDS",
  "SPORTS",
  "IMPORTANT_DAYS",
  "SUMMITS",
  "REPORTS",
  "INDICES",
  "BOOKS",
  "OBITUARIES",
  "ORGANIZATIONS",
  "SPACE",
  "INFRASTRUCTURE",
] as const;

export const CA_CATEGORY_META: Record<string, { label: string }> = {
  NATIONAL: { label: "National" },
  INTERNATIONAL: { label: "International" },
  GOVT_SCHEMES: { label: "Government Schemes" },
  ECONOMY: { label: "Economy" },
  BANKING: { label: "Banking" },
  SCIENCE_TECH: { label: "Science & Technology" },
  DEFENCE: { label: "Defence" },
  ENVIRONMENT: { label: "Environment" },
  ENERGY_POWER: { label: "Energy & Power" },
  APPOINTMENTS: { label: "Appointments" },
  AWARDS: { label: "Awards" },
  SPORTS: { label: "Sports" },
  IMPORTANT_DAYS: { label: "Important Days" },
  SUMMITS: { label: "Summits" },
  REPORTS: { label: "Reports" },
  INDICES: { label: "Indices" },
  BOOKS: { label: "Books" },
  OBITUARIES: { label: "Obituaries" },
  ORGANIZATIONS: { label: "Organizations" },
  SPACE: { label: "Space" },
  INFRASTRUCTURE: { label: "Infrastructure" },
} as const;

export const MOCK_QUESTION_COUNTS = [10, 20, 25, 50, 100] as const;

/** Learn mode self-rating → mastery update */
export const RECALL_RATINGS = {
  KNOW: "KNOW",
  UNSURE: "UNSURE",
  DONT_KNOW: "DONT_KNOW",
} as const;