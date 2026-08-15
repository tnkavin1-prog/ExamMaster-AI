/** IRT model types */
export type IRTModel = '1PL' | '2PL' | '3PL';

/** Calibration status */
export type CalibrationStatus = 'PROVISIONAL' | 'CALIBRATING' | 'CALIBRATED' | 'CALIBRATION_FAILED' | 'RETIRED';

/** A single response from a student */
export interface ItemResponse {
  questionId: string;
  correct: boolean;
  responseTimeMs?: number;
  selectedIndex?: number;
}

/** IRT item parameters */
export interface ItemParameters {
  questionId: string;
  model: IRTModel;
  discrimination: number;  // a
  difficulty: number;      // b
  guessing: number;        // c
  discriminationSE?: number;
  difficultySE?: number;
  guessingSE?: number;
  sampleSize: number;
  calibrationStatus: CalibrationStatus;
}

/** Student ability estimate */
export interface AbilityEstimate {
  theta: number;
  standardError: number;
  method: 'MLE' | 'MAP' | 'EAP';
  responseCount: number;
  confidenceLevel?: number;
}

/** Item information at a given theta */
export interface ItemInformation {
  questionId: string;
  theta: number;
  information: number;
  probability: number;
}

/** Test information at a given theta */
export interface TestInformation {
  theta: number;
  totalInformation: number;
  standardError: number;
  itemInformations: ItemInformation[];
}

/** Classical item statistics */
export interface ClassicalItemStats {
  questionId: string;
  attempts: number;
  correct: number;
  pValue: number;           // difficulty (proportion correct)
  pointBiserial: number;    // discrimination
  upperGroupAccuracy: number;
  lowerGroupAccuracy: number;
  averageResponseTimeMs: number;
}

/** Calibration run result */
export interface CalibrationResult {
  runId: string;
  model: IRTModel;
  responseCount: number;
  studentCount: number;
  itemCount: number;
  iterations: number;
  convergenceError: number | null;
  status: 'COMPLETED' | 'FAILED' | 'CONVERGED';
  items: ItemParameters[];
}

/** Information curve point */
export interface InformationCurvePoint {
  theta: number;
  information: number;
  standardError: number;
}
