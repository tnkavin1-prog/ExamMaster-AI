import type { ClassicalItemStats } from '../types';

export interface ReliabilityAnalysis {
  cronbachAlpha: number;
  standardErrorOfMeasurement: number;
  KR20: number;
  itemTotalCorrelations: number[];
  internalConsistency: string;
}

/**
 * Calculate Cronbach's alpha (KR-20 for dichotomous items).
 */
export function calculateReliability(
  stats: ClassicalItemStats[],
  totalVariance: number,
): ReliabilityAnalysis {
  const n = stats.length;
  if (n < 2) {
    return {
      cronbachAlpha: 0,
      standardErrorOfMeasurement: 0,
      KR20: 0,
      itemTotalCorrelations: [],
      internalConsistency: 'Insufficient Items',
    };
  }

  // Calculate item variances and total variance
  const itemVariances = stats.map((s) => s.pValue * (1 - s.pValue));
  const sumItemVariances = itemVariances.reduce((s, v) => s + v, 0);

  // KR-20 formula
  const KR20 = totalVariance > 0
    ? (n / (n - 1)) * (1 - sumItemVariances / totalVariance)
    : 0;

  // Standard Error of Measurement
  const SEM = totalVariance > 0
    ? Math.sqrt(totalVariance * (1 - KR20))
    : 0;

  // Internal consistency rating
  let internalConsistency: string;
  if (KR20 >= 0.9) internalConsistency = 'Excellent';
  else if (KR20 >= 0.8) internalConsistency = 'Good';
  else if (KR20 >= 0.7) internalConsistency = 'Acceptable';
  else if (KR20 >= 0.6) internalConsistency = 'Questionable';
  else internalConsistency = 'Poor';

  // Item-total correlations
  const itemTotalCorrelations = stats.map((s) => s.pointBiserial);

  return {
    cronbachAlpha: KR20,
    standardErrorOfMeasurement: SEM,
    KR20,
    itemTotalCorrelations,
    internalConsistency,
  };
}

/**
 * Get recommended minimum number of items for reliable measurement.
 */
export function getRecommendedItemCount(
  targetAlpha: number = 0.8,
  averageItemTotalCorrelation: number = 0.3,
): number {
  // Spearman-Brown prophecy formula
  const rho = averageItemTotalCorrelation;
  if (rho <= 0) return 100; // Default high number for poor items

  const k = Math.ceil(
    targetAlpha * (1 - rho) / ((1 - targetAlpha) * rho),
  );

  return Math.max(k, 10); // Minimum 10 items
}
