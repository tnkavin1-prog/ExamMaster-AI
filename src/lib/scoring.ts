import type { QuestionStatus } from './types';

interface GradeInput {
  selectedIndex: number | null;
  status: QuestionStatus;
  correctOptionIndex: number;
  marksPerCorrect: number;
  negativePerWrong: number;
}

interface GradeResult {
  evaluated: boolean;
  isCorrect: boolean;
  marksAwarded: number;
}

export function gradeAnswer(input: GradeInput): GradeResult {
  const { selectedIndex, status, correctOptionIndex, marksPerCorrect, negativePerWrong } = input;

  if (status !== 'ANSWERED' && status !== 'ANSWERED_AND_MARKED') {
    return { evaluated: false, isCorrect: false, marksAwarded: 0 };
  }
  if (selectedIndex === null) {
    return { evaluated: false, isCorrect: false, marksAwarded: 0 };
  }
  if (selectedIndex === correctOptionIndex) {
    return { evaluated: true, isCorrect: true, marksAwarded: marksPerCorrect };
  }
  return { evaluated: true, isCorrect: false, marksAwarded: -negativePerWrong };
}
