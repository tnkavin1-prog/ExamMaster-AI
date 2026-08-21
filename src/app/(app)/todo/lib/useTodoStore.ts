// To-Do Store - Zustand state management
"use client";

import { create } from "zustand";
import {
  type TodoPersistenceState,
  type CustomTask,
  type DailyCoverageState,
  type DailyMockState,
  type DailyRevisionState,
  type WeeklyMockState,
  type ProficiencyLevel,
} from "../types";
import {
  loadTodoState,
  saveTodoState,
  setDayProgress as storageSetDayProgress,
  setDailyMock as storageSetDailyMock,
  setRevision as storageSetRevision,
  setWeeklyMock as storageSetWeeklyMock,
  setProficiency as storageSetProficiency,
  toggleTopicExpanded,
} from "../lib/todo-storage";

interface TodoState extends TodoPersistenceState {
  // Custom Tasks
  addTask: (text: string) => void;
  updateTask: (id: string, text: string) => void;
  deleteTask: (id: string) => void;
  toggleTask: (id: string) => void;

  // Tab Management
  setActiveTab: (tab: string) => void;

  // Day Progress
  setDayCompleted: (subject: keyof DailyCoverageState, day: number, completed: boolean) => void;
  setDayNotes: (subject: keyof DailyCoverageState, day: number, notes: string) => void;

  // Daily Mock
  setDailyMockCompleted: (day: number, completed: boolean) => void;
  setDailyMockScore: (day: number, score: string) => void;
  setDailyMockTarget: (day: number, target: string) => void;
  setDailyMockReflection: (day: number, reflection: string) => void;

  // Revision
  setRevisionCompleted: (day: number, completed: boolean) => void;
  setFactsRevised: (day: number, facts: string) => void;
  setWeakAreas: (day: number, areas: string) => void;
  setNeedsReRevision: (day: number, needs: string) => void;

  // Weekly Mock
  setWeeklyMockCompleted: (weekNumber: number, completed: boolean) => void;
  setWeeklyMockScore: (weekNumber: number, score: string) => void;
  setWeeklyMockAccuracy: (weekNumber: number, accuracy: string) => void;
  setWeeklyMockTime: (weekNumber: number, time: string) => void;
  setWeeklyMockWeakAreas: (weekNumber: number, weakAreas: string) => void;
  setWeeklyMockRemarks: (weekNumber: number, remarks: string) => void;

  // Proficiency
  setProficiency: (subtopicId: string, level: ProficiencyLevel) => void;

  // Topic Expansion
  toggleTopicExpanded: (topicId: string) => void;

  // Reset
  resetAllData: () => void;
}

const initialState = loadTodoState();

export const useTodoStore = create<TodoState>((set, get) => ({
  ...initialState,

  // Custom Tasks
  addTask: (text: string) => {
    const newTask: CustomTask = {
      id: crypto.randomUUID(),
      text,
      completed: false,
      createdAt: Date.now(),
    };
    const newState = {
      ...get(),
      customTasks: [...get().customTasks, newTask],
    };
    set(newState);
    saveTodoState(newState);
  },

  updateTask: (id: string, text: string) => {
    const newState = {
      ...get(),
      customTasks: get().customTasks.map((t) =>
        t.id === id ? { ...t, text } : t
      ),
    };
    set(newState);
    saveTodoState(newState);
  },

  deleteTask: (id: string) => {
    const newState = {
      ...get(),
      customTasks: get().customTasks.filter((t) => t.id !== id),
    };
    set(newState);
    saveTodoState(newState);
  },

  toggleTask: (id: string) => {
    const newState = {
      ...get(),
      customTasks: get().customTasks.map((t) =>
        t.id === id ? { ...t, completed: !t.completed } : t
      ),
    };
    set(newState);
    saveTodoState(newState);
  },

  // Tab Management
  setActiveTab: (tab: string) => {
    const newState = { ...get(), activeTab: tab };
    set(newState);
    saveTodoState(newState);
  },

  // Day Progress
  setDayCompleted: (subject, day, completed) => {
    const current = get().dailyCoverage[subject][day] || { completed: false, notes: "" };
    const newState = {
      ...get(),
      dailyCoverage: storageSetDayProgress(
        get().dailyCoverage,
        subject,
        day,
        { completed, notes: current.notes }
      ),
    };
    set(newState);
    saveTodoState(newState);
  },

  setDayNotes: (subject, day, notes) => {
    const current = get().dailyCoverage[subject][day] || { completed: false, notes: "" };
    const newState = {
      ...get(),
      dailyCoverage: storageSetDayProgress(
        get().dailyCoverage,
        subject,
        day,
        { completed: current.completed, notes }
      ),
    };
    set(newState);
    saveTodoState(newState);
  },

  // Daily Mock
  setDailyMockCompleted: (day, completed) => {
    const current = storageGetDailyMock(get().dailyMock, day);
    const newState = {
      ...get(),
      dailyMock: storageSetDailyMock(get().dailyMock, day, { ...current, completed }),
    };
    set(newState);
    saveTodoState(newState);
  },

  setDailyMockScore: (day, score) => {
    const current = storageGetDailyMock(get().dailyMock, day);
    const newState = {
      ...get(),
      dailyMock: storageSetDailyMock(get().dailyMock, day, { ...current, score }),
    };
    set(newState);
    saveTodoState(newState);
  },

  setDailyMockTarget: (day, target) => {
    const current = storageGetDailyMock(get().dailyMock, day);
    const newState = {
      ...get(),
      dailyMock: storageSetDailyMock(get().dailyMock, day, { ...current, target }),
    };
    set(newState);
    saveTodoState(newState);
  },

  setDailyMockReflection: (day, reflection) => {
    const current = storageGetDailyMock(get().dailyMock, day);
    const newState = {
      ...get(),
      dailyMock: storageSetDailyMock(get().dailyMock, day, { ...current, reflection }),
    };
    set(newState);
    saveTodoState(newState);
  },

  // Revision
  setRevisionCompleted: (day, completed) => {
    const current = storageGetRevision(get().revision, day);
    const newState = {
      ...get(),
      revision: storageSetRevision(get().revision, day, { ...current, completed }),
    };
    set(newState);
    saveTodoState(newState);
  },

  setFactsRevised: (day, factsRevised) => {
    const current = storageGetRevision(get().revision, day);
    const newState = {
      ...get(),
      revision: storageSetRevision(get().revision, day, { ...current, factsRevised }),
    };
    set(newState);
    saveTodoState(newState);
  },

  setWeakAreas: (day, weakAreas) => {
    const current = storageGetRevision(get().revision, day);
    const newState = {
      ...get(),
      revision: storageSetRevision(get().revision, day, { ...current, weakAreas }),
    };
    set(newState);
    saveTodoState(newState);
  },

  setNeedsReRevision: (day, needsReRevision) => {
    const current = storageGetRevision(get().revision, day);
    const newState = {
      ...get(),
      revision: storageSetRevision(get().revision, day, { ...current, needsReRevision }),
    };
    set(newState);
    saveTodoState(newState);
  },

  // Weekly Mock
  setWeeklyMockCompleted: (weekNumber, completed) => {
    const updated = storageSetWeeklyMock(get().weeklyMocks, weekNumber, {
      ...storageGetWeeklyMock(get().weeklyMocks, weekNumber),
      completed,
    });
    const newState = { ...get(), weeklyMocks: updated };
    set(newState);
    saveTodoState(newState);
  },

  setWeeklyMockScore: (weekNumber, score) => {
    const current = storageGetWeeklyMock(get().weeklyMocks, weekNumber);
    const updated = storageSetWeeklyMock(get().weeklyMocks, weekNumber, {
      ...current,
      score,
    });
    const newState = { ...get(), weeklyMocks: updated };
    set(newState);
    saveTodoState(newState);
  },

  setWeeklyMockAccuracy: (weekNumber, accuracy) => {
    const current = storageGetWeeklyMock(get().weeklyMocks, weekNumber);
    const updated = storageSetWeeklyMock(get().weeklyMocks, weekNumber, {
      ...current,
      accuracy,
    });
    const newState = { ...get(), weeklyMocks: updated };
    set(newState);
    saveTodoState(newState);
  },

  setWeeklyMockTime: (weekNumber, time) => {
    const current = storageGetWeeklyMock(get().weeklyMocks, weekNumber);
    const updated = storageSetWeeklyMock(get().weeklyMocks, weekNumber, {
      ...current,
      time,
    });
    const newState = { ...get(), weeklyMocks: updated };
    set(newState);
    saveTodoState(newState);
  },

  setWeeklyMockWeakAreas: (weekNumber, weakAreas) => {
    const current = storageGetWeeklyMock(get().weeklyMocks, weekNumber);
    const updated = storageSetWeeklyMock(get().weeklyMocks, weekNumber, {
      ...current,
      weakAreas,
    });
    const newState = { ...get(), weeklyMocks: updated };
    set(newState);
    saveTodoState(newState);
  },

  setWeeklyMockRemarks: (weekNumber, remarks) => {
    const current = storageGetWeeklyMock(get().weeklyMocks, weekNumber);
    const updated = storageSetWeeklyMock(get().weeklyMocks, weekNumber, {
      ...current,
      remarks,
    });
    const newState = { ...get(), weeklyMocks: updated };
    set(newState);
    saveTodoState(newState);
  },

  // Proficiency
  setProficiency: (subtopicId, level) => {
    const newState = {
      ...get(),
      proficiency: storageSetProficiency(get().proficiency, subtopicId, level),
    };
    set(newState);
    saveTodoState(newState);
  },

  // Topic Expansion
  toggleTopicExpanded: (topicId) => {
    const newState = {
      ...get(),
      expandedTopics: toggleTopicExpanded(get().expandedTopics, topicId),
    };
    set(newState);
    saveTodoState(newState);
  },

  // Reset All Data
  resetAllData: () => {
    const defaultState = loadTodoState();
    set(defaultState);
    saveTodoState(defaultState);
  },
}));

// Helper functions that work with the store's state shape
function storageGetDailyMock(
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

function storageGetRevision(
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

function storageGetWeeklyMock(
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
