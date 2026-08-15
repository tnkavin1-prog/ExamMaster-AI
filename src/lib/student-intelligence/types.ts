import type { ItemParameters, AbilityEstimate, ItemResponse } from '../psychometrics/types';

export interface LearningProfile {
  userId: string;
  overallTheta: number;
  subjectAbilities: SubjectAbility[];
  learningStyle: LearningStyle;
  strengths: string[];
  weaknesses: string[];
  recommendedFocus: string[];
  studyEfficiency: number;
  lastUpdated: Date;
}

export interface SubjectAbility {
  subject: string;
  theta: number;
  standardError: number;
  responseCount: number;
  confidenceLevel: number;
  trend: 'IMPROVING' | 'DECLINING' | 'STABLE';
  percentiles: Record<string, number>;
}

export type LearningStyle = 'ANALYTICAL' | 'INTUITIVE' | 'BALANCED';

export interface PerformanceMetrics {
  totalAttempts: number;
  averageScore: number;
  averageTimePerQuestion: number;
  accuracyBySubject: Record<string, number>;
  accuracyByDifficulty: Record<string, number>;
  accuracyByTopic: Record<string, number>;
  timeDistribution: TimeDistribution;
  consistencyScore: number;
  improvementRate: number;
}

export interface TimeDistribution {
  fastCorrect: number;
  slowCorrect: number;
  fastIncorrect: number;
  slowIncorrect: number;
  optimalZone: number;
}

export interface WeaknessReport {
  userId: string;
  criticalWeaknesses: Weakness[];
  moderateWeaknesses: Weakness[];
  emergingWeaknesses: Weakness[];
  strongAreas: string[];
  improvementAreas: string[];
  lastAnalyzed: Date;
}

export interface Weakness {
  subject: string;
  topic?: string;
  accuracy: number;
  theta: number;
  confidence: number;
  severity: 'CRITICAL' | 'MODERATE' | 'LOW';
  recommendation: string;
  questionCount: number;
}

export interface StudyRecommendation {
  id: string;
  type: 'TOPIC_REVIEW' | 'DIFFICULTY_ADJUSTMENT' | 'TIME_MANAGEMENT' | 'PRACTICE_FOCUS';
  subject: string;
  topic?: string;
  priority: number;
  description: string;
  estimatedMinutes: number;
  expectedImprovement: number;
}
