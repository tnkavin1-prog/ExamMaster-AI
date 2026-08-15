import type { QuestionStatus } from './types';

export const STATUS_ORDER: QuestionStatus[] = [
  'NOT_VISITED',
  'NOT_ANSWERED',
  'ANSWERED',
  'MARKED_FOR_REVIEW',
  'ANSWERED_AND_MARKED',
];

export const STATUS_LABELS: Record<QuestionStatus, string> = {
  NOT_VISITED: 'Not Visited',
  NOT_ANSWERED: 'Not Answered',
  ANSWERED: 'Answered',
  MARKED_FOR_REVIEW: 'Marked for Review',
  ANSWERED_AND_MARKED: 'Answered & Marked',
};

export const STATUS_COLORS: Record<QuestionStatus, string> = {
  NOT_VISITED: 'bg-slate-600 text-white',
  NOT_ANSWERED: 'bg-red-500 text-white',
  ANSWERED: 'bg-green-500 text-white',
  MARKED_FOR_REVIEW: 'bg-purple-500 text-white',
  ANSWERED_AND_MARKED: 'bg-purple-500 text-green-300',
};
