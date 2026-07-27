import { create } from "zustand";
import { persist } from "zustand/middleware";
import { IDIOMS } from "@/data/idioms-data";

export interface IdiomProgress {
  idiomId: number;
  correct: number;
  wrong: number;
  lastSeen: number;
}

export interface QuizRecord {
  date: string;
  score: number;
  total: number;
  mode: string;
}

interface IdiomsState {
  currentDay: number;
  progress: Record<number, IdiomProgress>;
  quizHistory: QuizRecord[];
  setIdiomDay: (day: number) => void;
  recordAnswer: (idiomId: number, isCorrect: boolean) => void;
  addQuizRecord: (record: QuizRecord) => void;
  resetAll: () => void;
}

function getDefaultDay(): number {
  const start = new Date(0);
  const now = new Date();
  const diff = Math.floor((now.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
  return Math.min(Math.max(diff + 1, 1), 75);
}

export const useIdiomsStore = create<IdiomsState>()(
  persist(
    (set) => ({
      currentDay: getDefaultDay(),
      progress: {},
      quizHistory: [],

      setIdiomDay: (day) => set({ currentDay: Math.max(1, Math.min(75, day)) }),

      recordAnswer: (idiomId, isCorrect) =>
        set((state) => {
          const prev = state.progress[idiomId] || { idiomId, correct: 0, wrong: 0, lastSeen: 0 };
          return {
            progress: {
              ...state.progress,
              [idiomId]: {
                ...prev,
                correct: prev.correct + (isCorrect ? 1 : 0),
                wrong: prev.wrong + (isCorrect ? 0 : 1),
                lastSeen: Date.now(),
              },
            },
          };
        }),

      addQuizRecord: (record) =>
        set((state) => ({
          quizHistory: [...state.quizHistory, record],
        })),

      resetAll: () =>
        set({ currentDay: 1, progress: {}, quizHistory: [] }),
    }),
    { name: "idioms-progress" }
  )
);

export function getIdiomsForDay(day: number) {
  const start = (day - 1) * 4;
  return IDIOMS.slice(start, start + 4);
}

export function getLearnedIds(progress: Record<number, IdiomProgress>): number[] {
  return Object.keys(progress).map(Number);
}

export function getMaxDay(): number {
  return Math.ceil(IDIOMS.length / 4);
}

export function getDayForIdiom(idiomId: number): number {
  return Math.ceil(idiomId / 4);
}
