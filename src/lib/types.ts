export type QuestionStatus =
  | 'NOT_VISITED'
  | 'NOT_ANSWERED'
  | 'ANSWERED'
  | 'MARKED_FOR_REVIEW'
  | 'ANSWERED_AND_MARKED';

export type Difficulty = 'EASY' | 'MEDIUM' | 'HARD';
export type AttemptMode = 'MOCK' | 'PRACTICE' | 'RETRY';
export type RunnerMode = 'MOCK' | 'PRACTICE';

export interface ExamMeta {
  id: string;
  title: string;
  durationMinutes: number;
  marksPerCorrect: number;
  negativePerWrong: number;
}

export interface ClientOption {
  id: string;
  text: string;
  /** Original (DB) index — answers are always stored in this space. */
  order: number;
}

export interface ClientQuestion {
  id: string;
  subject: string;
  topic: string;
  difficulty: Difficulty;
  text: string;
  options: ClientOption[];
  /** Present only in PRACTICE mode (instant feedback). Never sent for mocks. */
  correctOptionIndex?: number;
  explanation?: string | null;
}

export interface ResumeAnswer {
  questionId: string;
  selectedIndex: number | null;
  status: QuestionStatus;
  timeSpentSeconds: number;
}

export interface StartResponse {
  attemptId: string;
  status: 'IN_PROGRESS' | 'SUBMITTED' | 'AUTO_SUBMITTED';
  startedAt: string;
  mode: AttemptMode;
  resumeAnswers: ResumeAnswer[] | null;
  questions: ClientQuestion[];
}

export interface SubmitAnswerInput {
  questionId: string;
  selectedIndex: number | null;
  status: QuestionStatus;
  timeSpentSeconds: number;
}

export interface SubmitResponse {
  attemptId: string;
  score: number;
  correctCount: number;
  wrongCount: number;
  skippedCount: number;
  percentile: number | null;
}

export interface BlueprintRequest {
  durationMinutes: number;
  questionsPerSubject: Record<string, number>;
  difficultyMix: Record<Difficulty, number>; // fractions summing to ~1
}