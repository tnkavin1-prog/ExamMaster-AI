import type { ClassicalItemStats } from '../types';

export interface DiscriminationAnalysis {
  questionId: string;
  pointBiserial: number;
  label: string;
  recommendation: string;
}

/**
 * Analyze item discrimination and provide recommendations.
 */
export function analyzeDiscrimination(stats: ClassicalItemStats): DiscriminationAnalysis {
  const { questionId, pointBiserial } = stats;
  let label: string;
  let recommendation: string;

  if (pointBiserial >= 0.4) {
    label = 'Excellent';
    recommendation = 'Item is highly discriminating. Keep and use.';
  } else if (pointBiserial >= 0.3) {
    label = 'Good';
    recommendation = 'Item discriminates well. Consider for future exams.';
  } else if (pointBiserial >= 0.2) {
    label = 'Fair';
    recommendation = 'Item discriminates adequately. May need review.';
  } else if (pointBiserial >= 0.0) {
    label = 'Poor';
    recommendation = 'Item has low discrimination. Review and revise.';
  } else {
    label = 'Negative';
    recommendation = 'Item discriminates negatively. Remove or completely rewrite.';
  }

  return { questionId, pointBiserial, label, recommendation };
}

/**
 * Batch analyze discrimination for multiple items.
 */
export function batchAnalyzeDiscrimination(
  stats: ClassicalItemStats[],
): DiscriminationAnalysis[] {
  return stats.map((s) => analyzeDiscrimination(s));
}

/**
 * Get summary statistics for discrimination across items.
 */
export function getDiscriminationSummary(analyses: DiscriminationAnalysis[]): {
  mean: number;
  median: number;
  min: number;
  max: number;
  distribution: Record<string, number>;
} {
  const values = analyses.map((a) => a.pointBiserial).sort((a, b) => a - b);
  const mean = values.reduce((s, v) => s + v, 0) / values.length;
  const median = values[Math.floor(values.length / 2)];

  const distribution: Record<string, number> = {
    Excellent: 0,
    Good: 0,
    Fair: 0,
    Poor: 0,
    Negative: 0,
  };

  for (const a of analyses) {
    if (a.pointBiserial >= 0.4) distribution.Excellent++;
    else if (a.pointBiserial >= 0.3) distribution.Good++;
    else if (a.pointBiserial >= 0.2) distribution.Fair++;
    else if (a.pointBiserial >= 0.0) distribution.Poor++;
    else distribution.Negative++;
  }

  return {
    mean,
    median,
    min: values[0],
    max: values[values.length - 1],
    distribution,
  };
}
