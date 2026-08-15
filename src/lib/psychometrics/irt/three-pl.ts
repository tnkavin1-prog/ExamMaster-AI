import { sigmoid, clamp } from '../math';

/**
 * 3PL model probability.
 * P(θ) = c + (1 - c) * 1 / (1 + exp(-a(θ - b)))
 */
export function probability3PL(
  theta: number,
  discrimination: number,
  difficulty: number,
  guessing: number,
): number {
  const z = discrimination * (theta - difficulty);
  return guessing + (1 - guessing) * sigmoid(z);
}

/**
 * Log probability for 3PL model.
 */
export function logProbability3PL(
  theta: number,
  discrimination: number,
  difficulty: number,
  guessing: number,
  correct: boolean,
): number {
  const p = probability3PL(theta, discrimination, difficulty, guessing);
  return correct ? Math.log(Math.max(p, 1e-15)) : Math.log(Math.max(1 - p, 1e-15));
}

/**
 * Item information for 3PL model.
 * I(θ) = a² * (P₁ - c)² / (P* * (1 - P*))
 * where P₁ = sigmoid(a(θ-b)), P* = c + (1-c)*P₁
 */
export function information3PL(
  theta: number,
  discrimination: number,
  difficulty: number,
  guessing: number,
): number {
  const sigZ = sigmoid(discrimination * (theta - difficulty));
  const pStar = guessing + (1 - guessing) * sigZ;
  const qStar = 1 - pStar;

  if (pStar <= 0 || pStar >= 1) return 0;

  const diff = sigZ - guessing;
  return (discrimination * discrimination * diff * diff) / (pStar * qStar);
}

/**
 * Score function (first derivative of log-likelihood) for 3PL.
 * ∂/∂θ log L = a * P₁ * (u - P*) / P*
 * where P₁ = sigmoid(a(θ-b)), P* = c + (1-c)*P₁
 */
export function score3PL(
  theta: number,
  discrimination: number,
  difficulty: number,
  guessing: number,
  correct: boolean,
): number {
  const sigZ = sigmoid(discrimination * (theta - difficulty));
  const pStar = probability3PL(theta, discrimination, difficulty, guessing);

  if (pStar <= 0 || pStar >= 1) return 0;

  return (discrimination * sigZ * ((correct ? 1 : 0) - pStar)) / pStar;
}
