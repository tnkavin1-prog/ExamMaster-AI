import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { createGeneratedExam } from '@/lib/generator';
import type { Difficulty } from '@/lib/types';

export async function POST(_req: Request, { params }: { params: Promise<{ attemptId: string }> }) {
  const { attemptId } = await params;
  const attempt = await prisma.examAttempt.findUnique({
    where: { id: attemptId },
    include: {
      exam: true,
      answers: {
        include: { question: { include: { options: { orderBy: { order: 'asc' } } } } },
      },
    },
  });

  if (!attempt) {
    return NextResponse.json({ error: 'Attempt not found' }, { status: 404 });
  }
  if (attempt.status === 'IN_PROGRESS') {
    return NextResponse.json({ error: 'Attempt is still in progress.' }, { status: 400 });
  }

  const wrongAnswers = attempt.answers.filter((a) => a.markedCorrect === false);
  if (wrongAnswers.length === 0) {
    return NextResponse.json({ error: 'No incorrect questions to retry — great job!' }, { status: 400 });
  }

  const duration = Math.max(
    10,
    Math.ceil((wrongAnswers.length * attempt.exam.durationMinutes) / Math.max(attempt.answers.length, 1)),
  );

  const examId = await createGeneratedExam({
    title: `Retry — ${attempt.exam.title}`,
    description: `Only the ${wrongAnswers.length} question(s) you answered incorrectly in your previous attempt.`,
    durationMinutes: duration,
    marksPerCorrect: attempt.exam.marksPerCorrect,
    negativePerWrong: attempt.exam.negativePerWrong,
    questions: wrongAnswers.map((a) => ({
      subject: a.question.subject,
      topic: a.question.topic,
      difficulty: a.question.difficulty as Difficulty,
      text: a.question.text,
      correctOptionIndex: a.question.correctOptionIndex,
      explanation: a.question.explanation,
      options: a.question.options.map((o) => o.text),
    })),
  });

  return NextResponse.json({ examId, questionCount: wrongAnswers.length });
}