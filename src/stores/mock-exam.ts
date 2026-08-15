"use client";

import { create } from "zustand";

export interface MockAnswerState {
  selectedOption: number | null;
  markedForReview: boolean;
  timeSpent: number;
  saved: boolean;
}

interface MockExamState {
  attemptId: string | null;
  mockId: string | null;
  totalQuestions: number;
  durationSeconds: number;
  startEpochMs: number;
  remainingSeconds: number;
  answers: Record<string, MockAnswerState>;
  currentIndex: number;
  activeSection: string;
  order: string[];
  paused: boolean;

  init: (opts: {
    attemptId: string;
    mockId: string;
    totalQuestions: number;
    durationSeconds: number;
    startEpochMs: number;
    order: string[];
  }) => void;
  tick: () => void;
  setPaused: (paused: boolean) => void;
  selectOption: (questionId: string, option: number) => void;
  toggleReview: (questionId: string) => void;
  recordTime: (questionId: string, seconds: number) => void;
  markSaved: (questionId: string) => void;
  setCurrentIndex: (index: number) => void;
  setActiveSection: (section: string) => void;
  reset: () => void;
}

const fresh = (): MockAnswerState => ({
  selectedOption: null,
  markedForReview: false,
  timeSpent: 0,
  saved: false,
});

export const useMockExamStore = create<MockExamState>((set, get) => ({
  attemptId: null,
  mockId: null,
  totalQuestions: 0,
  durationSeconds: 0,
  startEpochMs: 0,
  remainingSeconds: 0,
  answers: {},
  currentIndex: 0,
  activeSection: "",
  order: [],
  paused: false,

  init: ({ attemptId, mockId, totalQuestions, durationSeconds, startEpochMs, order }) =>
    set({
      attemptId,
      mockId,
      totalQuestions,
      durationSeconds,
      startEpochMs,
      remainingSeconds: durationSeconds,
      order,
      answers: {},
      currentIndex: 0,
      activeSection: "",
      paused: false,
    }),

  tick: () => {
    const { startEpochMs, durationSeconds, paused } = get();
    if (paused) return;
    const elapsed = Math.floor((Date.now() - startEpochMs) / 1000);
    set({ remainingSeconds: Math.max(0, durationSeconds - elapsed) });
  },

  setPaused: (paused) => set({ paused }),

  selectOption: (questionId, option) =>
    set((s) => ({
      answers: { ...s.answers, [questionId]: { ...(s.answers[questionId] ?? fresh()), selectedOption: option, saved: false } },
    })),

  toggleReview: (questionId) =>
    set((s) => {
      const cur = s.answers[questionId] ?? fresh();
      return { answers: { ...s.answers, [questionId]: { ...cur, markedForReview: !cur.markedForReview, saved: false } } };
    }),

  recordTime: (questionId, seconds) =>
    set((s) => {
      const cur = s.answers[questionId] ?? fresh();
      return { answers: { ...s.answers, [questionId]: { ...cur, timeSpent: seconds } } };
    }),

  markSaved: (questionId) =>
    set((s) => {
      const cur = s.answers[questionId];
      if (!cur) return s;
      return { answers: { ...s.answers, [questionId]: { ...cur, saved: true } } };
    }),

  setCurrentIndex: (index) => set({ currentIndex: index }),
  setActiveSection: (section) => set({ activeSection: section }),
  reset: () =>
    set({
      attemptId: null,
      mockId: null,
      totalQuestions: 0,
      durationSeconds: 0,
      remainingSeconds: 0,
      answers: {},
      currentIndex: 0,
      activeSection: "",
      order: [],
      paused: false,
    }),
}));
