/**
 * Psychometrics module for Examverse.
 * Implements IRT models, calibration, and item analysis.
 */

// Math utilities
export { sigmoid, clamp, normalPDF, normalCDF, normalQuantile, logSigmoid, log1pExp } from './math';

// Types
export type {
  IRTModel,
  CalibrationStatus,
  ItemResponse,
  ItemParameters,
  AbilityEstimate,
  ItemInformation,
  TestInformation,
  ClassicalItemStats,
  CalibrationResult,
  InformationCurvePoint,
} from './types';

// IRT Models
export { probability1PL, logProbability1PL, information1PL, score1PL } from './irt/one-pl';
export { probability2PL, logProbability2PL, information2PL, score2PL, fisherInformation2PL } from './irt/two-pl';
export { probability3PL, logProbability3PL, information3PL, score3PL } from './irt/three-pl';

// Ability Estimation
export { estimateMLE, estimateMAP, estimateAbility } from './irt/ability-estimator';

// Standard Error
export { calculateStandardError, thetaToPercentile, getAbilityLabel } from './irt/standard-error';

// Information
export {
  calculateItemInformation,
  calculateTestInformation,
  calculateInformationCurve,
  findOptimalTheta,
} from './irt/information';

// Calibration
export { calibrateItems } from './calibration/calibrator';
export {
  buildResponseMatrix,
  getStudentIds,
  getQuestionIds,
  getQuestionResponses,
} from './calibration/response-matrix';
export {
  calculateClassicalItemStats,
  getDiscriminationIndex,
  getItemQualityLabel,
} from './calibration/item-statistics';

// Analysis
export {
  analyzeDiscrimination,
  batchAnalyzeDiscrimination,
  getDiscriminationSummary,
} from './analysis/discrimination';
export {
  analyzeDifficulty,
  batchAnalyzeDifficulty,
  getDifficultySummary,
} from './analysis/difficulty';
export {
  analyzeTestInformation,
  compareTestInformation,
} from './analysis/test-information';
export {
  calculateReliability,
  getRecommendedItemCount,
} from './analysis/reliability';
