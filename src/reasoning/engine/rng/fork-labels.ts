// ============================================================================
// Standardized RNG Fork Labels
// ----------------------------------------------------------------------------
// Ensures consistent fork() usage across all generators for determinism
// and auditability. Use EXACTLY these strings in generator code.
// ============================================================================

/** Standard fork labels — use EXACTLY these strings */
export const FORK_LABELS = {
  /** Fork for generating the stem/question figure */
  STEM: "stem",
  /** Fork for generating the correct answer */
  CORRECT: "correct",
  /** Fork for generating distractor options */
  DISTRACTORS: "distractors",
  /** Fork for generating a specific option by index (0-3) */
  OPTION: (index: number) => `option-${index}`,
  /** Fork for diversity retry attempts */
  DIVERSITY_RETRY: (attempt: number) => `diversity-retry-${attempt}`,
  /** Fork for explanation generation */
  EXPLANATION: "explanation",
  /** Fork for accessibility description */
  A11Y: "a11y",
  /** Fork for shortcut/alternative method */
  SHORTCUT: "shortcut",
  /** Fork for internal sub-computation */
  SUB: (label: string) => `sub-${label}`,
} as const;

export type ForkLabel = 
  | typeof FORK_LABELS.STEM
  | typeof FORK_LABELS.CORRECT
  | typeof FORK_LABELS.DISTRACTORS
  | `option-${number}`
  | `diversity-retry-${number}`
  | typeof FORK_LABELS.EXPLANATION
  | typeof FORK_LABELS.A11Y
  | typeof FORK_LABELS.SHORTCUT
  | `sub-${string}`;

/**
 * Validation function to check if a generator uses only standard fork labels.
 * Run this in tests or CI to enforce consistency.
 */
export function validateForkLabels(
  generatorId: string,
  usedLabels: string[],
): { valid: boolean; nonStandard: string[] } {
  const standardLabels: string[] = [
    FORK_LABELS.STEM,
    FORK_LABELS.CORRECT,
    FORK_LABELS.DISTRACTORS,
    FORK_LABELS.EXPLANATION,
    FORK_LABELS.A11Y,
    FORK_LABELS.SHORTCUT,
  ];
  
  const standardPatterns = [
    /^option-\d+$/,
    /^diversity-retry-\d+$/,
    /^sub-.+$/,
  ];
  
  const nonStandard = usedLabels.filter(label => {
    if (standardLabels.includes(label)) return false;
    if (standardPatterns.some(p => p.test(label))) return false;
    return true;
  });
  
  return {
    valid: nonStandard.length === 0,
    nonStandard,
  };
}

/**
 * Extract all fork labels used in a generator file (static analysis).
 * Usage: parse generator source and find all `.fork()` calls.
 */
export function extractForkLabelsFromSource(source: string): string[] {
  const forkCalls = source.match(/\.fork\(["']([^"']+)["']\)/g) ?? [];
  return forkCalls.map(call => {
    const match = call.match(/\.fork\(["']([^"']+)["']\)/);
    return match ? match[1] : "";
  }).filter(Boolean);
}