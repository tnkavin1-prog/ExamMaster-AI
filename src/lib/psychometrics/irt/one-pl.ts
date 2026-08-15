import { sigmoid, clamp } from '../math';

/**
 * 1PL (Rasch) model probability.
 * P(θ) = 1 / (1 + exp(-(θ - b)))
 */
export function probability1PL(theta: number, difficulty: number): number {
  return sigmoid(theta - difficulty);
}

/**
 * Log probability for 1PL model.
 */
export function logProbability1PL(theta: number, difficulty: number, correct: boolean): number {
  const p = probability1PL(theta, difficulty);
  return correct ? Math.log(Math.max(p, 1e-15)) : Math.log(Math.max(1 - p, 1e-15));
}

/**
 * Item information for 1PL model: I(θ) = P(θ) * (1 - P(θ))
 */
export function information1PL(theta: number, difficulty: number): number {
  const p = probability1PL(theta, difficulty);
  return p * (1 - p);
}

/**
 * First derivative of log-likelihood for 1PL (the "score" function).
 * S(θ) = Σ (u_i - P_i)
 */
export function score1PL(theta: number, difficulty: number, correct: boolean): number {
  const p = probability1PL(theta, difficulty);
  return (correct ? 1 : 0) - p;
}
