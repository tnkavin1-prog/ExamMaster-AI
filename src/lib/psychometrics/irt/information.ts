import type { ItemParameters, ItemInformation, TestInformation, InformationCurvePoint } from '../types';
import { probability1PL, information1PL } from './one-pl';
import { probability2PL, information2PL } from './two-pl';
import { probability3PL, information3PL } from './three-pl';

/**
 * Calculate item information at a given theta based on IRT model.
 */
export function calculateItemInformation(
  params: ItemParameters,
  theta: number,
): ItemInformation {
  let information: number;
  let probability: number;

  switch (params.model) {
    case '1PL':
      probability = probability1PL(theta, params.difficulty);
      information = information1PL(theta, params.difficulty);
      break;
    case '2PL':
      probability = probability2PL(theta, params.discrimination, params.difficulty);
      information = information2PL(theta, params.discrimination, params.difficulty);
      break;
    case '3PL':
      probability = probability3PL(
        theta,
        params.discrimination,
        params.difficulty,
        params.guessing,
      );
      information = information3PL(
        theta,
        params.discrimination,
        params.difficulty,
        params.guessing,
      );
      break;
    default:
      probability = 0.5;
      information = 0;
  }

  return { questionId: params.questionId, theta, information, probability };
}

/**
 * Calculate test information at a given theta.
 */
export function calculateTestInformation(
  items: ItemParameters[],
  theta: number,
): TestInformation {
  const itemInformations = items.map((item) => calculateItemInformation(item, theta));
  const totalInformation = itemInformations.reduce((sum, ii) => sum + ii.information, 0);
  const standardError = totalInformation > 0 ? 1 / Math.sqrt(totalInformation) : Infinity;

  return { theta, totalInformation, standardError, itemInformations };
}

/**
 * Calculate information curve across a range of theta values.
 */
export function calculateInformationCurve(
  items: ItemParameters[],
  thetaMin: number = -4,
  thetaMax: number = 4,
  step: number = 0.25,
): InformationCurvePoint[] {
  const points: InformationCurvePoint[] = [];
  
  for (let theta = thetaMin; theta <= thetaMax; theta += step) {
    const testInfo = calculateTestInformation(items, theta);
    points.push({
      theta: Math.round(theta * 100) / 100,
      information: testInfo.totalInformation,
      standardError: testInfo.standardError,
    });
  }

  return points;
}

/**
 * Find theta that maximizes test information for a set of items.
 */
export function findOptimalTheta(items: ItemParameters[]): number {
  let bestTheta = 0;
  let bestInfo = 0;

  for (let theta = -4; theta <= 4; theta += 0.1) {
    const info = calculateTestInformation(items, theta).totalInformation;
    if (info > bestInfo) {
      bestInfo = info;
      bestTheta = theta;
    }
  }

  return bestTheta;
}
