import type { ItemResponse, ItemParameters, CalibrationResult, IRTModel } from '../types';
import { estimateMLE, estimateMAP } from '../irt/ability-estimator';
import { probability2PL } from '../irt/two-pl';
import { probability3PL } from '../irt/three-pl';
import { clamp } from '../math';

const MAX_ITERATIONS = 200;
const CONVERGENCE_TOLERANCE = 0.001;
const MIN_RESPONSES = 10;

interface ResponseMatrix {
  [studentId: string]: {
    [questionId: string]: { correct: boolean; time?: number };
  };
}

interface StudentResponses {
  studentId: string;
  responses: ItemResponse[];
}

/**
 * Build a response matrix from flat response list.
 */
function buildResponseMatrix(
  responses: ItemResponse[],
  studentIds: string[],
): { matrix: ResponseMatrix; students: StudentResponses[] } {
  const matrix: ResponseMatrix = {};
  const studentMap = new Map<string, ItemResponse[]>();

  for (let i = 0; i < responses.length; i++) {
    const response = responses[i];
    const studentId = studentIds[i] || 'unknown';
    if (!studentMap.has(studentId)) {
      studentMap.set(studentId, []);
    }
    studentMap.get(studentId)!.push(response);

    if (!matrix[studentId]) matrix[studentId] = {};
    matrix[studentId][response.questionId] = {
      correct: response.correct,
      time: response.responseTimeMs,
    };
  }

  const students: StudentResponses[] = Array.from(studentMap.entries()).map(([id, resps]) => ({
    studentId: id,
    responses: resps,
  }));

  return { matrix, students };
}

/**
 * Estimate item parameters using Marginal Maximum Likelihood (MML).
 * EM algorithm: E-step estimates abilities, M-step estimates item parameters.
 */
export function calibrateItems(
  responses: ItemResponse[],
  model: IRTModel = '2PL',
  studentIds: string[] = [],
): CalibrationResult {
  const runId = `calibration-${Date.now()}`;
  
  if (responses.length < MIN_RESPONSES) {
    return {
      runId,
      model,
      responseCount: responses.length,
      studentCount: 0,
      itemCount: 0,
      iterations: 0,
      convergenceError: null,
      status: 'FAILED',
      items: [],
    };
  }

  const { students } = buildResponseMatrix(responses, studentIds);
  const questionIds = [...new Set(responses.map((r) => r.questionId))];
  const studentCount = students.length;

  // Build response-to-student mapping for M-step
  const responseStudentMap = new Map<number, string>();
  for (let i = 0; i < responses.length; i++) {
    responseStudentMap.set(i, studentIds[i] || 'unknown');
  }

  // Initialize item parameters
  const items: Map<string, ItemParameters> = new Map();
  for (const qid of questionIds) {
    const itemResponses = responses.filter((r) => r.questionId === qid);
    const pValue = itemResponses.filter((r) => r.correct).length / itemResponses.length;

    items.set(qid, {
      questionId: qid,
      model,
      discrimination: 1.0,
      difficulty: -Math.log((1 - pValue) / Math.max(pValue, 0.01)),
      guessing: model === '3PL' ? 0.2 : 0,
      sampleSize: itemResponses.length,
      calibrationStatus: 'CALIBRATING',
    });
  }

  // EM iterations
  let lastLogLikelihood = -Infinity;
  let convergenceError: number | null = null;

  for (let iter = 0; iter < MAX_ITERATIONS; iter++) {
    // E-step: estimate abilities
    const itemParamsArray = Array.from(items.values());
    const abilityMap = new Map<string, number>();

    for (const student of students) {
      const estimate = estimateMAP(student.responses, new Map(
        itemParamsArray.map((ip) => [ip.questionId, ip]),
      ));
      abilityMap.set(student.studentId, estimate.theta);
    }

    // M-step: re-estimate item parameters
    let totalLogLikelihood = 0;

    for (const qid of questionIds) {
      const item = items.get(qid)!;
      const itemResponses = responses.filter((r) => r.questionId === qid);
      
      if (itemResponses.length < MIN_RESPONSES) continue;

      // Accumulate gradients across all responses, then update once
      let gradDifficulty = 0;
      let gradDiscrimination = 0;
      let gradGuessing = 0;

      for (const response of itemResponses) {
        // Find original index to look up student ID
        const originalIdx = responses.indexOf(response);
        const studentId = responseStudentMap.get(originalIdx) || 'unknown';
        const theta = abilityMap.get(studentId) || 0;

        if (model === '1PL' || model === '2PL') {
          const p = probability2PL(theta, item.discrimination, item.difficulty);
          const diff = (response.correct ? 1 : 0) - p;

          gradDifficulty += -item.discrimination * diff;
          if (model === '2PL') {
            gradDiscrimination += (theta - item.difficulty) * diff;
          }
        } else if (model === '3PL') {
          const p = probability3PL(theta, item.discrimination, item.difficulty, item.guessing);
          const sigZ = 1 / (1 + Math.exp(-item.discrimination * (theta - item.difficulty)));

          if (response.correct) {
            gradDifficulty += -item.discrimination * (1 - item.guessing) * sigZ * (1 - sigZ) / p;
            gradDiscrimination += (theta - item.difficulty) * (1 - item.guessing) * sigZ * (1 - sigZ) / p;
            gradGuessing += (1 - p) / p;
          } else {
            gradDifficulty += item.discrimination * (1 - item.guessing) * sigZ * (1 - sigZ) / (1 - p);
            gradDiscrimination += -(theta - item.difficulty) * (1 - item.guessing) * sigZ * (1 - sigZ) / (1 - p);
            gradGuessing += -1 / (1 - p);
          }
        }

        // Log-likelihood using estimated theta (not hardcoded 0)
        const thetaLL = abilityMap.get(studentId) || 0;
        if (model === '3PL') {
          const p = probability3PL(thetaLL, item.discrimination, item.difficulty, item.guessing);
          totalLogLikelihood += response.correct ? Math.log(Math.max(p, 1e-15)) : Math.log(Math.max(1 - p, 1e-15));
        } else {
          const p = probability2PL(thetaLL, item.discrimination, item.difficulty);
          totalLogLikelihood += response.correct ? Math.log(Math.max(p, 1e-15)) : Math.log(Math.max(1 - p, 1e-15));
        }
      }

      // Apply batched gradient update (once per item, not per response)
      const learningRate = 0.01;
      const n = itemResponses.length;
      item.difficulty += learningRate * gradDifficulty / n;
      item.discrimination += learningRate * gradDiscrimination / n;
      item.guessing += learningRate * gradGuessing / n;

      // Bound parameters
      item.difficulty = clamp(item.difficulty, -4, 4);
      item.discrimination = clamp(item.discrimination, 0.1, 3);
      item.guessing = clamp(item.guessing, 0, 0.35);

      // Set standard errors (approximate)
      item.difficultySE = 1 / Math.sqrt(Math.max(itemResponses.length * item.discrimination * item.discrimination / 4, 1));
      item.discriminationSE = item.discrimination / Math.sqrt(Math.max(itemResponses.length, 1));
      item.guessingSE = item.guessing > 0 ? Math.sqrt(item.guessing * (1 - item.guessing) / itemResponses.length) : 0;

      items.set(qid, item);
    }

    // Check convergence
    convergenceError = Math.abs(totalLogLikelihood - lastLogLikelihood);
    lastLogLikelihood = totalLogLikelihood;

    if (convergenceError < CONVERGENCE_TOLERANCE) {
      // Mark all items as calibrated
      for (const [, item] of items) {
        item.calibrationStatus = 'CALIBRATED';
      }

      return {
        runId,
        model,
        responseCount: responses.length,
        studentCount,
        itemCount: questionIds.length,
        iterations: iter + 1,
        convergenceError,
        status: 'COMPLETED',
        items: Array.from(items.values()),
      };
    }
  }

  // Mark items as calibrated after max iterations
  for (const [, item] of items) {
    item.calibrationStatus = 'CALIBRATED';
  }

  return {
    runId,
    model,
    responseCount: responses.length,
    studentCount,
    itemCount: questionIds.length,
    iterations: MAX_ITERATIONS,
    convergenceError,
    status: 'COMPLETED',
    items: Array.from(items.values()),
  };
}
