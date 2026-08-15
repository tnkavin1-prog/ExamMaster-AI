import type { ItemResponse } from '../types';

export interface ResponseMatrixEntry {
  correct: boolean;
  responseTimeMs?: number;
  selectedIndex?: number;
}

export interface ResponseMatrix {
  [studentId: string]: {
    [questionId: string]: ResponseMatrixEntry;
  };
}

/**
 * Build a response matrix from a flat list of responses.
 */
export function buildResponseMatrix(
  responses: ItemResponse[],
  studentIdMap: Map<string, string>,
): ResponseMatrix {
  const matrix: ResponseMatrix = {};

  for (const response of responses) {
    const studentId = studentIdMap.get(response.questionId) || 'unknown';
    if (!matrix[studentId]) matrix[studentId] = {};
    matrix[studentId][response.questionId] = {
      correct: response.correct,
      responseTimeMs: response.responseTimeMs,
      selectedIndex: response.selectedIndex,
    };
  }

  return matrix;
}

/**
 * Get all unique student IDs from the matrix.
 */
export function getStudentIds(matrix: ResponseMatrix): string[] {
  return Object.keys(matrix);
}

/**
 * Get all unique question IDs from the matrix.
 */
export function getQuestionIds(matrix: ResponseMatrix): string[] {
  const ids = new Set<string>();
  for (const studentId of Object.keys(matrix)) {
    for (const qId of Object.keys(matrix[studentId])) {
      ids.add(qId);
    }
  }
  return Array.from(ids);
}

/**
 * Get responses for a specific question across all students.
 */
export function getQuestionResponses(
  matrix: ResponseMatrix,
  questionId: string,
): { studentId: string; correct: boolean; responseTimeMs?: number }[] {
  const results: { studentId: string; correct: boolean; responseTimeMs?: number }[] = [];

  for (const [studentId, questions] of Object.entries(matrix)) {
    if (questions[questionId]) {
      results.push({
        studentId,
        correct: questions[questionId].correct,
        responseTimeMs: questions[questionId].responseTimeMs,
      });
    }
  }

  return results;
}
