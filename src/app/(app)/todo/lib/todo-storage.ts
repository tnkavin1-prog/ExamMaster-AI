// To-Do Storage Adapter - localStorage with versioning
// Designed for future migration to server persistence

import type { TodoPersistenceState, CustomTask, DailyCoverageState, DailyMockState, DailyRevisionState, WeeklyMockState, ProficiencyLevel } from "../types";

const STORAGE_KEY = "examMaster.todo.v1";
const SCHEMA_VERSION = 1;

function createDefaultState(): TodoPersistenceState {
  return {
    version: SCHEMA_VERSION,
    customTasks: [],
    activeTab: "daily-concept",
    dailyCoverage: {
      mathematics: {},
      generalAwareness: {},
      reasoning: {},
      english: {},
      reasoningMandatoryMock: {},
    },
    dailyMock: {},
    revision: {},
    weeklyMocks: Array.from({ length: 9 }, (_, i) => ({
      weekNumber: i + 1,
      completed: false,
      score: "",
      accuracy: "",
      time: "",
      weakAreas: "",
      remarks: "",
    })),
    proficiency: {},
    expandedTopics: [],
  };
}

function migrateState(state: unknown): TodoPersistenceState {
  const defaultState = createDefaultState();

  if (!state || typeof state !== "object") {
    return defaultState;
  }

  const stored = state as Partial<TodoPersistenceState> & { version?: number };

  // Version-based migration could go here
  // For now, merge with defaults
  return {
    ...defaultState,
    ...stored,
    dailyCoverage: {
      ...defaultState.dailyCoverage,
      ...(stored.dailyCoverage || {}),
    },
  };
}

export function loadTodoState(): TodoPersistenceState {
  if (typeof window === "undefined") {
    return createDefaultState();
  }

  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) {
      return createDefaultState();
    }

    const parsed = JSON.parse(stored);
    return migrateState(parsed);
  } catch (error) {
    console.error("Failed to load todo state:", error);
    return createDefaultState();
  }
}

export function saveTodoState(state: TodoPersistenceState): void {
  if (typeof window === "undefined") {
    return;
  }

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (error) {
    console.error("Failed to save todo state:", error);
  }
}

export function clearTodoState(): void {
  if (typeof window === "undefined") {
    return;
  }

  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (error) {
    console.error("Failed to clear todo state:", error);
  }
}

// Helper functions for specific operations
export function getDayProgress(
  coverage: DailyCoverageState,
  subject: keyof DailyCoverageState,
  day: number
): { completed: boolean; notes: string } {
  return coverage[subject][day] || { completed: false, notes: "" };
}

export function setDayProgress(
  coverage: DailyCoverageState,
  subject: keyof DailyCoverageState,
  day: number,
  progress: { completed: boolean; notes: string }
): DailyCoverageState {
  return {
    ...coverage,
    [subject]: {
      ...coverage[subject],
      [day]: progress,
    },
  };
}

export function getDailyMock(
  dailyMock: Record<number, DailyMockState>,
  day: number
): DailyMockState {
  return (
    dailyMock[day] || {
      completed: false,
      score: "",
      target: "",
      reflection: "",
    }
  );
}

export function setDailyMock(
  dailyMock: Record<number, DailyMockState>,
  day: number,
  state: DailyMockState
): Record<number, DailyMockState> {
  return {
    ...dailyMock,
    [day]: state,
  };
}

export function getRevision(
  revision: Record<number, DailyRevisionState>,
  day: number
): DailyRevisionState {
  return (
    revision[day] || {
      completed: false,
      factsRevised: "",
      weakAreas: "",
      needsReRevision: "",
    }
  );
}

export function setRevision(
  revision: Record<number, DailyRevisionState>,
  day: number,
  state: DailyRevisionState
): Record<number, DailyRevisionState> {
  return {
    ...revision,
    [day]: state,
  };
}

export function getWeeklyMock(
  weeklyMocks: WeeklyMockState[],
  weekNumber: number
): WeeklyMockState {
  return (
    weeklyMocks.find((w) => w.weekNumber === weekNumber) || {
      weekNumber,
      completed: false,
      score: "",
      accuracy: "",
      time: "",
      weakAreas: "",
      remarks: "",
    }
  );
}

export function setWeeklyMock(
  weeklyMocks: WeeklyMockState[],
  weekNumber: number,
  state: Omit<WeeklyMockState, "weekNumber">
): WeeklyMockState[] {
  const index = weeklyMocks.findIndex((w) => w.weekNumber === weekNumber);
  if (index === -1) {
    return [...weeklyMocks, { weekNumber, ...state }];
  }
  const updated = [...weeklyMocks];
  updated[index] = { weekNumber, ...state };
  return updated;
}

export function getProficiency(
  proficiency: Record<string, ProficiencyLevel>,
  subtopicId: string
): ProficiencyLevel {
  return proficiency[subtopicId] || null;
}

export function setProficiency(
  proficiency: Record<string, ProficiencyLevel>,
  subtopicId: string,
  level: ProficiencyLevel
): Record<string, ProficiencyLevel> {
  if (level === null) {
    const { [subtopicId]: _, ...rest } = proficiency;
    return rest;
  }
  return {
    ...proficiency,
    [subtopicId]: level,
  };
}

export function toggleTopicExpanded(
  expandedTopics: string[],
  topicId: string
): string[] {
  if (expandedTopics.includes(topicId)) {
    return expandedTopics.filter((id) => id !== topicId);
  }
  return [...expandedTopics, topicId];
}

export function isTopicExpanded(
  expandedTopics: string[],
  topicId: string
): boolean {
  return expandedTopics.includes(topicId);
}
