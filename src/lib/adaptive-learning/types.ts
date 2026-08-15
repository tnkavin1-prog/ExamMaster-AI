export interface AdaptiveQuestion {
  questionId: string;
  subject: string;
  topic: string;
  difficulty: 'EASY' | 'MEDIUM' | 'HARD';
  discrimination: number;
  difficultyParam: number;
  informationAtTheta: number;
  expectedTime: number;
  priority: number;
  reason: string;
}

export interface StudyPath {
  userId: string;
  phases: StudyPhase[];
  totalEstimatedMinutes: number;
  expectedImprovement: number;
  focusAreas: string[];
  generatedAt: Date;
}

export interface StudyPhase {
  id: string;
  name: string;
  description: string;
  topics: StudyTopic[];
  estimatedMinutes: number;
  order: number;
  prerequisites: string[];
}

export interface StudyTopic {
  subject: string;
  topic: string;
  currentAccuracy: number;
  targetAccuracy: number;
  estimatedMinutes: number;
  priority: 'HIGH' | 'MEDIUM' | 'LOW';
  resources: StudyResource[];
}

export interface StudyResource {
  type: 'PRACTICE' | 'REVIEW' | 'CONCEPT';
  description: string;
  questionCount?: number;
  estimatedMinutes: number;
}

export interface AdaptiveExam {
  examId: string;
  userId: string;
  questions: AdaptiveQuestion[];
  targetTheta: number;
  estimatedDuration: number;
  difficultyDistribution: {
    easy: number;
    medium: number;
    hard: number;
  };
}
