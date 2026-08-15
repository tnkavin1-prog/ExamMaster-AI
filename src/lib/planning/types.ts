export interface StudySchedule {
  userId: string;
  weeklyPlan: WeeklyPlan[];
  dailyTargetMinutes: number;
  examDate?: Date;
  totalDaysUntilExam: number;
  currentProgress: number;
  onTrack: boolean;
}

export interface WeeklyPlan {
  weekNumber: number;
  startDate: Date;
  endDate: Date;
  dailyTasks: DailyTask[];
  weeklyGoal: string;
  estimatedMinutes: number;
}

export interface DailyTask {
  date: Date;
  subject: string;
  topic?: string;
  taskType: 'PRACTICE' | 'REVIEW' | 'MOCK_TEST' | 'CONCEPT_LEARNING';
  durationMinutes: number;
  questionCount?: number;
  priority: 'HIGH' | 'MEDIUM' | 'LOW';
  completed: boolean;
}

export interface StudyGoal {
  id: string;
  userId: string;
  type: 'SCORE_TARGET' | 'TOPIC_MASTERY' | 'PRACTICE_HOURS' | 'STREAK';
  targetValue: number;
  currentValue: number;
  unit: string;
  deadline?: Date;
  status: 'ACTIVE' | 'ACHIEVED' | 'MISSED' | 'ABANDONED';
  createdAt: Date;
  achievedAt?: Date;
}

export interface ProgressReport {
  userId: string;
  period: 'DAILY' | 'WEEKLY' | 'MONTHLY';
  startDate: Date;
  endDate: Date;
  totalStudyMinutes: number;
  questionsAttempted: number;
  averageAccuracy: number;
  accuracyChange: number;
  topicsCovered: string[];
  goalsAchieved: number;
  goalsMissed: number;
  streak: number;
  recommendations: string[];
}

export interface ExamCountdown {
  daysUntilExam: number;
  studyDaysRemaining: number;
  hoursNeeded: number;
  hoursAvailable: number;
  onTrack: boolean;
  urgencyLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  dailyRecommendation: number; // minutes per day
}
