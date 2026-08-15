import { prisma } from './prisma';
import type { Difficulty } from './types';

export interface GeneratedQuestionInput {
  subject: string;
  topic: string;
  difficulty: Difficulty;
  text: string;
  correctOptionIndex: number;
  explanation: string | null;
  options: string[];
}

export interface GeneratedExamInput {
  title: string;
  description: string;
  durationMinutes: number;
  marksPerCorrect: number;
  negativePerWrong: number;
  questions: GeneratedQuestionInput[];
}

function buildInstructions(count: number, minutes: number, marks: number, neg: number): string {
  return [
    `This test contains ${count} multiple-choice questions to be completed in ${minutes} minutes.`,
    `Each correct answer earns ${marks} mark(s). Each incorrect answer deducts ${neg} mark(s). Unattempted questions score 0.`,
    'Questions and options are shuffled uniquely for this attempt.',
    'The test auto-submits when the timer reaches zero.',
    'A detailed scorecard with analysis and solutions is shown after submission.',
  ].join('\n');
}

/** Creates a self-contained generated exam (used by Blueprint Generator and Retry-Wrong). */
export async function createGeneratedExam(input: GeneratedExamInput): Promise<string> {
  const slug = `gen-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  const exam = await prisma.exam.create({
    data: {
      slug,
      title: input.title,
      description: input.description,
      durationMinutes: input.durationMinutes,
      marksPerCorrect: input.marksPerCorrect,
      negativePerWrong: input.negativePerWrong,
      totalMarks: input.questions.length * input.marksPerCorrect,
      generated: true,
      shuffleQuestions: true,
      shuffleOptions: true,
      instructions: buildInstructions(
        input.questions.length,
        input.durationMinutes,
        input.marksPerCorrect,
        input.negativePerWrong,
      ),
      questions: {
        create: input.questions.map((q, i) => ({
          subject: q.subject,
          topic: q.topic,
          difficulty: q.difficulty,
          text: q.text,
          correctOptionIndex: q.correctOptionIndex,
          explanation: q.explanation,
          order: i + 1,
          options: { create: q.options.map((text, idx) => ({ text, order: idx })) },
        })),
      },
    },
  });

  return exam.id;
}