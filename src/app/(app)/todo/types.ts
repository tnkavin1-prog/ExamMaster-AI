// To-Do List & 60-Day Tracker Types

export const TOTAL_DAYS = 60;

export type ExamTrack = "CPRI" | "SSC_CGL";

export type SubjectId =
  | "reasoning"
  | "mathematics"
  | "general-awareness"
  | "english";

export type ProficiencyLevel = "D" | "C" | "B" | "A" | null;

export interface SyllabusSubtopic {
  id: string;
  name: string;
}

export interface SyllabusTopic {
  id: string;
  name: string;
  subtopics: SyllabusSubtopic[];
}

export interface SyllabusExam {
  id: ExamTrack;
  label: string;
  topics: SyllabusTopic[];
}

export interface SyllabusSubject {
  id: SubjectId;
  label: string;
  exams: SyllabusExam[];
}

export interface DayProgress {
  completed: boolean;
  notes: string;
}

export type SubjectDayProgress = Record<number, DayProgress>;

export interface DailyCoverageState {
  mathematics: SubjectDayProgress;
  generalAwareness: SubjectDayProgress;
  reasoning: SubjectDayProgress;
  english: SubjectDayProgress;
  reasoningMandatoryMock: SubjectDayProgress;
}

export interface CustomTask {
  id: string;
  text: string;
  completed: boolean;
  createdAt: number;
}

export interface DailyMockState {
  completed: boolean;
  score: string;
  target: string;
  reflection: string;
}

export interface DailyRevisionState {
  completed: boolean;
  factsRevised: string;
  weakAreas: string;
  needsReRevision: string;
}

export interface WeeklyMockState {
  weekNumber: number;
  completed: boolean;
  score: string;
  accuracy: string;
  time: string;
  weakAreas: string;
  remarks: string;
}

export type ProficiencyMap = Record<string, ProficiencyLevel>;

export interface TodoPersistenceState {
  version: number;
  customTasks: CustomTask[];
  activeTab: string;
  dailyCoverage: DailyCoverageState;
  dailyMock: Record<number, DailyMockState>;
  revision: Record<number, DailyRevisionState>;
  weeklyMocks: WeeklyMockState[];
  proficiency: ProficiencyMap;
  expandedTopics: string[];
}

export interface CoverageSummary {
  notStarted: number;
  d: number;
  c: number;
  b: number;
  a: number;
  fullyCovered: number;
  total: number;
}

export interface ExamCoverageSummary {
  cpri: CoverageSummary;
  sscCgl: CoverageSummary;
}

export interface SubjectCoverageSummary {
  reasoning: ExamCoverageSummary;
  mathematics: ExamCoverageSummary;
  generalAwareness: ExamCoverageSummary;
  english: ExamCoverageSummary;
}
