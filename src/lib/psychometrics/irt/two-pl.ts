import { sigmoid, clamp } from '../math';

/**
 * 2PL model probability.
 * P(θ) = 1 / (1 + exp(-a(θ - b)))
 */
export function probability2PL(theta: number, discrimination: number, difficulty: number): number {
  const z = discrimination * (theta - difficulty);
  return sigmoid(z);
}

/**
 * Log probability for 2PL model.
 */
export function logProbability2PL(
  theta: number,
  discrimination: number,
  difficulty: number,
  correct: boolean,
): number {
  const p = probability2PL(theta, discrimination, difficulty);
  return correct ? Math.log(Math.max(p, 1e-15)) : Math.log(Math.max(1 - p, 1e-15));
}

/**
 * Item information for 2PL model: I(θ) = a² * P(θ) * (1 - P(θ))
 */
export function information2PL(theta: number, discrimination: number, difficulty: number): number {
  const p = probability2PL(theta, discrimination, difficulty);
  return discrimination * discrimination * p * (1 - p);
}

/**
 * First derivative of log-likelihood for 2PL (score function).
 * S(θ) = Σ a_i * (u_i - P_i)
 */
export function score2PL(
  theta: number,
  discrimination: number,
  difficulty: number,
  correct: boolean,
): number {
  const p = probability2PL(theta, discrimination, difficulty);
  return discrimination * ((correct ? 1 : 0) - p);
}

/**
 * Second derivative of log-likelihood for 2PL (information).
 * I(θ) = Σ a_i² * P_i * (1 - P_i)
 */
export function fisherInformation2PL(
  theta: number,
  discrimination: number,
  difficulty: number,
): number {
  return information2PL(theta, discrimination, difficulty);
}
