import type { ClassicalItemStats } from '../types';
import type { ResponseMatrix } from './response-matrix';

/**
 * Calculate classical item statistics from a response matrix.
 */
export function calculateClassicalItemStats(
  matrix: ResponseMatrix,
  questionId: string,
  totalStudents: number,
): ClassicalItemStats {
  const responses: { correct: boolean; responseTimeMs?: number }[] = [];

  for (const questions of Object.values(matrix)) {
    if (questions[questionId]) {
      responses.push(questions[questionId]);
    }
  }

  const attempts = responses.length;
  const correct = responses.filter((r) => r.correct).length;
  const pValue = attempts > 0 ? correct / attempts : 0;
  const averageResponseTimeMs = responses.reduce(
    (sum, r) => sum + (r.responseTimeMs || 0),
    0,
  ) / Math.max(attempts, 1);

  // Upper and lower groups (top 27% and bottom 27%)
  const sortedStudents = Object.entries(matrix)
    .map(([studentId, questions]) => ({
      studentId,
      score: Object.values(questions).filter((q) => q.correct).length / Object.keys(questions).length,
    }))
    .sort((a, b) => b.score - a.score);

  const upperCutoff = Math.max(1, Math.floor(sortedStudents.length * 0.27));
  const lowerCutoff = Math.max(1, Math.floor(sortedStudents.length * 0.27));

  const upperGroup = sortedStudents.slice(0, upperCutoff);
  const lowerGroup = sortedStudents.slice(-lowerCutoff);

  const upperCorrect = upperGroup.filter(
    (s) => matrix[s.studentId]?.[questionId]?.correct,
  ).length;
  const lowerCorrect = lowerGroup.filter(
    (s) => matrix[s.studentId]?.[questionId]?.correct,
  ).length;

  const upperGroupAccuracy = upperCutoff > 0 ? upperCorrect / upperCutoff : 0;
  const lowerGroupAccuracy = lowerCutoff > 0 ? lowerCorrect / lowerCutoff : 0;

  // Point-biserial correlation
  const pointBiserial = calculatePointBiserial(responses, pValue);

  return {
    questionId,
    attempts,
    correct,
    pValue,
    pointBiserial,
    upperGroupAccuracy,
    lowerGroupAccuracy,
    averageResponseTimeMs,
  };
}

/**
 * Calculate point-biserial correlation for an item.
 */
function calculatePointBiserial(
  responses: { correct: boolean }[],
  pValue: number,
): number {
  const n = responses.length;
  if (n < 2) return 0;

  const qValue = 1 - pValue;
  const sd = Math.sqrt(pValue * qValue);

  if (sd === 0) return 0;

  // Point-biserial is the correlation between the item score (0/1)
  // and the total score. For simplicity, we approximate using the
  // upper/lower group method.
  const upperHalf = responses.slice(0, Math.floor(n / 2));
  const lowerHalf = responses.slice(Math.floor(n / 2));

  const upperMean = upperHalf.filter((r) => r.correct).length / upperHalf.length;
  const lowerMean = lowerHalf.filter((r) => r.correct).length / lowerHalf.length;

  return (upperMean - lowerMean) / sd;
}

/**
 * Calculate item discrimination index.
 */
export function getDiscriminationIndex(pointBiserial: number): string {
  if (pointBiserial >= 0.4) return 'Excellent';
  if (pointBiserial >= 0.3) return 'Good';
  if (pointBiserial >= 0.2) return 'Fair';
  if (pointBiserial >= 0.0) return 'Poor';
  return 'Negative (Review)';
}

/**
 * Get item quality label based on statistics.
 */
export function getItemQualityLabel(stats: ClassicalItemStats): string {
  const { pValue, pointBiserial } = stats;

  if (pointBiserial < 0) return 'Poor Discrimination';
  if (pValue < 0.2 || pValue > 0.9) return 'Too Easy/Hard';
  if (pointBiserial >= 0.3 && pValue >= 0.3 && pValue <= 0.7) return 'Excellent';
  if (pointBiserial >= 0.2) return 'Good';
  return 'Fair';
}
