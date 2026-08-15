import type { ClassicalItemStats } from '../types';

export interface DifficultyAnalysis {
  questionId: string;
  pValue: number;
  label: string;
  recommendation: string;
}

/**
 * Analyze item difficulty and provide recommendations.
 */
export function analyzeDifficulty(stats: ClassicalItemStats): DifficultyAnalysis {
  const { questionId, pValue } = stats;
  let label: string;
  let recommendation: string;

  if (pValue >= 0.9) {
    label = 'Very Easy';
    recommendation = 'Item is too easy. Most students answered correctly. Consider removing or making harder.';
  } else if (pValue >= 0.7) {
    label = 'Easy';
    recommendation = 'Item is easy but acceptable for foundational questions.';
  } else if (pValue >= 0.3) {
    label = 'Moderate';
    recommendation = 'Item has appropriate difficulty. Ideal for most test items.';
  } else if (pValue >= 0.1) {
    label = 'Hard';
    recommendation = 'Item is challenging. Good for distinguishing high performers.';
  } else {
    label = 'Very Hard';
    recommendation = 'Item is extremely difficult. Consider if this is intentional.';
  }

  return { questionId, pValue, label, recommendation };
}

/**
 * Batch analyze difficulty for multiple items.
 */
export function batchAnalyzeDifficulty(stats: ClassicalItemStats[]): DifficultyAnalysis[] {
  return stats.map((s) => analyzeDifficulty(s));
}

/**
 * Get difficulty distribution summary.
 */
export function getDifficultySummary(analyses: DifficultyAnalysis[]): {
  meanPValue: number;
  medianPValue: number;
  distribution: Record<string, number>;
  totalItems: number;
  recommendedRange: number; // % of items in 0.3-0.7 range
} {
  const pValues = analyses.map((a) => a.pValue).sort((a, b) => a - b);
  const meanPValue = pValues.reduce((s, v) => s + v, 0) / pValues.length;
  const medianPValue = pValues[Math.floor(pValues.length / 2)];

  const distribution: Record<string, number> = {
    'Very Easy': 0,
    Easy: 0,
    Moderate: 0,
    Hard: 0,
    'Very Hard': 0,
  };

  let inRecommendedRange = 0;

  for (const a of analyses) {
    if (a.pValue >= 0.9) distribution['Very Easy']++;
    else if (a.pValue >= 0.7) distribution.Easy++;
    else if (a.pValue >= 0.3) {
      distribution.Moderate++;
      inRecommendedRange++;
    }
    else if (a.pValue >= 0.1) distribution.Hard++;
    else distribution['Very Hard']++;
  }

  return {
    meanPValue,
    medianPValue,
    distribution,
    totalItems: analyses.length,
    recommendedRange: analyses.length > 0
      ? Math.round((inRecommendedRange / analyses.length) * 100)
      : 0,
  };
}
