import type { ItemParameters, ItemResponse, AbilityEstimate } from '../types';
import { probability2PL, score2PL, fisherInformation2PL } from './two-pl';
import { probability1PL, score1PL, information1PL } from './one-pl';
import { probability3PL, score3PL, information3PL } from './three-pl';
import { normalPDF, clamp } from '../math';

const MAX_ITERATIONS = 50;
const CONVERGENCE_TOLERANCE = 0.001;
const THETABounds = { min: -4, max: 4 };

/**
 * Estimate student ability using Maximum Likelihood Estimation (MLE).
 * Uses Newton-Raphson iteration.
 */
export function estimateMLE(
  responses: ItemResponse[],
  itemParams: Map<string, ItemParameters>,
): AbilityEstimate {
  if (responses.length === 0) {
    return { theta: 0, standardError: Infinity, method: 'MLE', responseCount: 0 };
  }

  let theta = 0; // Start at average

  for (let iter = 0; iter < MAX_ITERATIONS; iter++) {
    let scoreSum = 0;
    let infoSum = 0;

    for (const response of responses) {
      const params = itemParams.get(response.questionId);
      if (!params) continue;

      switch (params.model) {
        case '1PL':
          scoreSum += score1PL(theta, params.difficulty, response.correct);
          infoSum += information1PL(theta, params.difficulty);
          break;
        case '2PL':
          scoreSum += score2PL(theta, params.discrimination, params.difficulty, response.correct);
          infoSum += fisherInformation2PL(theta, params.discrimination, params.difficulty);
          break;
        case '3PL':
          scoreSum += score3PL(
            theta,
            params.discrimination,
            params.difficulty,
            params.guessing,
            response.correct,
          );
          infoSum += information3PL(theta, params.discrimination, params.difficulty, params.guessing);
          break;
      }
    }

    // Guard against zero information
    if (infoSum < 1e-10) break;

    const delta = scoreSum / infoSum;
    theta += delta;

    // Bound theta
    theta = clamp(theta, THETABounds.min, THETABounds.max);

    // Check convergence
    if (Math.abs(delta) < CONVERGENCE_TOLERANCE) break;
  }

  // Calculate final standard error
  let finalInfo = 0;
  for (const response of responses) {
    const params = itemParams.get(response.questionId);
    if (!params) continue;
    if (params.model === '3PL') {
      finalInfo += information3PL(theta, params.discrimination, params.difficulty, params.guessing);
    } else {
      finalInfo += fisherInformation2PL(theta, params.discrimination, params.difficulty);
    }
  }

  const standardError = finalInfo > 0 ? 1 / Math.sqrt(finalInfo) : Infinity;

  return {
    theta,
    standardError,
    method: 'MLE',
    responseCount: responses.length,
  };
}

/**
 * Estimate student ability using Maximum A Posteriori (MAP).
 * Uses a N(0,1) prior for stability with small response counts.
 */
export function estimateMAP(
  responses: ItemResponse[],
  itemParams: Map<string, ItemParameters>,
): AbilityEstimate {
  if (responses.length === 0) {
    return { theta: 0, standardError: 1, method: 'MAP', responseCount: 0 };
  }

  let theta = 0;

  for (let iter = 0; iter < MAX_ITERATIONS; iter++) {
    let scoreSum = 0;
    let infoSum = 0;

    // Prior contribution (N(0,1))
    scoreSum -= theta; // derivative of -0.5*theta^2
    infoSum += 1;      // second derivative of -0.5*theta^2

    // Likelihood contribution
    for (const response of responses) {
      const params = itemParams.get(response.questionId);
      if (!params) continue;

      switch (params.model) {
        case '1PL':
          scoreSum += score1PL(theta, params.difficulty, response.correct);
          infoSum += information1PL(theta, params.difficulty);
          break;
        case '2PL':
          scoreSum += score2PL(theta, params.discrimination, params.difficulty, response.correct);
          infoSum += fisherInformation2PL(theta, params.discrimination, params.difficulty);
          break;
        case '3PL':
          scoreSum += score3PL(
            theta,
            params.discrimination,
            params.difficulty,
            params.guessing,
            response.correct,
          );
          infoSum += information3PL(theta, params.discrimination, params.difficulty, params.guessing);
          break;
      }
    }

    if (infoSum < 1e-10) break;

    const delta = scoreSum / infoSum;
    theta += delta;
    theta = clamp(theta, THETABounds.min, THETABounds.max);

    if (Math.abs(delta) < CONVERGENCE_TOLERANCE) break;
  }

  let finalInfo = 1; // Prior
  for (const response of responses) {
    const params = itemParams.get(response.questionId);
    if (!params) continue;
    if (params.model === '3PL') {
      finalInfo += information3PL(theta, params.discrimination, params.difficulty, params.guessing);
    } else {
      finalInfo += fisherInformation2PL(theta, params.discrimination, params.difficulty);
    }
  }

  const standardError = finalInfo > 0 ? 1 / Math.sqrt(finalInfo) : 1;

  return {
    theta,
    standardError,
    method: 'MAP',
    responseCount: responses.length,
    confidenceLevel: responses.length > 10 ? 0.95 : responses.length > 5 ? 0.90 : 0.80,
  };
}

/**
 * Get ability estimate using the best available method.
 * Uses MAP for small samples, MLE for large samples.
 */
export function estimateAbility(
  responses: ItemResponse[],
  itemParams: Map<string, ItemParameters>,
): AbilityEstimate {
  if (responses.length < 5) {
    return estimateMAP(responses, itemParams);
  }
  return estimateMLE(responses, itemParams);
}
