import type { ItemParameters } from '../types';
import { information2PL } from './two-pl';
import { information1PL } from './one-pl';
import { information3PL } from './three-pl';
import { normalCDF } from '../math';

/**
 * Calculate standard error of ability estimate.
 * SE(θ) = 1 / sqrt(I(θ))
 */
export function calculateStandardError(
  items: ItemParameters[],
  theta: number,
): number {
  let totalInformation = 0;

  for (const item of items) {
    switch (item.model) {
      case '1PL':
        totalInformation += information1PL(theta, item.difficulty);
        break;
      case '2PL':
        totalInformation += information2PL(theta, item.discrimination, item.difficulty);
        break;
      case '3PL':
        totalInformation += information3PL(
          theta,
          item.discrimination,
          item.difficulty,
          item.guessing,
        );
        break;
    }
  }

  return totalInformation > 0 ? 1 / Math.sqrt(totalInformation) : Infinity;
}

/**
 * Convert theta to percentile using normal CDF approximation.
 */
export function thetaToPercentile(theta: number): number {
  return Math.round(normalCDF(theta) * 100);
}

/**
 * Get a human-readable ability label based on theta.
 */
export function getAbilityLabel(theta: number): string {
  if (theta <= -2) return 'Very Low';
  if (theta <= -1) return 'Low';
  if (theta <= -0.5) return 'Below Average';
  if (theta <= 0.5) return 'Average';
  if (theta <= 1) return 'Above Average';
  if (theta <= 2) return 'High';
  return 'Very High';
}
