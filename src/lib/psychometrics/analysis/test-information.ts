import type { ItemParameters, TestInformation, InformationCurvePoint } from '../types';
import { calculateTestInformation, calculateInformationCurve } from '../irt/information';

export interface TestAnalysis {
  totalItems: number;
  thetaRange: [number, number];
  informationCurve: InformationCurvePoint[];
  maxInformationTheta: number;
  maxInformation: number;
  standardErrorAtTarget: number;
  targetTheta: number;
  informationAtTarget: number;
}

/**
 * Perform comprehensive test information analysis.
 */
export function analyzeTestInformation(
  items: ItemParameters[],
  targetTheta: number = 0,
): TestAnalysis {
  const informationCurve = calculateInformationCurve(items, -4, 4, 0.25);

  let maxInformation = 0;
  let maxInformationTheta = 0;

  for (const point of informationCurve) {
    if (point.information > maxInformation) {
      maxInformation = point.information;
      maxInformationTheta = point.theta;
    }
  }

  const testInfoAtTarget = calculateTestInformation(items, targetTheta);

  return {
    totalItems: items.length,
    thetaRange: [-4, 4],
    informationCurve,
    maxInformationTheta,
    maxInformation,
    standardErrorAtTarget: testInfoAtTarget.standardError,
    targetTheta,
    informationAtTarget: testInfoAtTarget.totalInformation,
  };
}

/**
 * Compare two test forms for information equivalence.
 */
export function compareTestInformation(
  itemsA: ItemParameters[],
  itemsB: ItemParameters[],
): {
  correlation: number;
  maxInformationDiff: number;
  thetaMaxDiff: number;
  areEquivalent: boolean;
} {
  const curveA = calculateInformationCurve(itemsA, -4, 4, 0.5);
  const curveB = calculateInformationCurve(itemsB, -4, 4, 0.5);

  // Calculate correlation between information curves
  const n = curveA.length;
  const sumA = curveA.reduce((s, p) => s + p.information, 0);
  const sumB = curveB.reduce((s, p) => s + p.information, 0);
  const meanA = sumA / n;
  const meanB = sumB / n;

  let covariance = 0;
  let varA = 0;
  let varB = 0;

  for (let i = 0; i < n; i++) {
    const diffA = curveA[i].information - meanA;
    const diffB = curveB[i].information - meanB;
    covariance += diffA * diffB;
    varA += diffA * diffA;
    varB += diffB * diffB;
  }

  const correlation = varA > 0 && varB > 0
    ? covariance / Math.sqrt(varA * varB)
    : 0;

  // Find max information for each
  let maxA = 0, maxB = 0;
  let thetaA = 0, thetaB = 0;

  for (const p of curveA) {
    if (p.information > maxA) { maxA = p.information; thetaA = p.theta; }
  }
  for (const p of curveB) {
    if (p.information > maxB) { maxB = p.information; thetaB = p.theta; }
  }

  return {
    correlation,
    maxInformationDiff: Math.abs(maxA - maxB),
    thetaMaxDiff: Math.abs(thetaA - thetaB),
    areEquivalent: correlation > 0.9 && Math.abs(thetaA - thetaB) < 0.5,
  };
}
