import { NextResponse } from 'next/server';
import type { ExamAnswer, ExamAttempt, Exam, ExamOption, ExamQuestion } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { getSessionUser } from '@/lib/auth';
import { randomSeed, seededShuffle } from '@/lib/shuffle';
import type { ClientQuestion } from '@/lib/types';

type FullExam = Exam & { questions: (ExamQuestion & { options: ExamOption[] })[] };
type AttemptWithAnswers = ExamAttempt & { answers: ExamAnswer[] };

function buildQuestions(exam: FullExam, seed: number, mode: string): ClientQuestion[] {
  let questions = exam.questions;
  if (exam.shuffleQuestions) questions = seededShuffle(questions, seed);

  return questions.map((q, idx) => {
    let opts = q.options;
    if (exam.shuffleOptions) opts = seededShuffle(opts, seed + idx + 1);
    const practice = mode === 'PRACTICE';
    return {
      id: q.id,
      subject: q.subject,
      topic: q.topic,
      difficulty: q.difficulty as ClientQuestion['difficulty'],
      text: q.text,
      options: opts.map((o) => ({ id: o.id, text: o.text, order: o.order })),
      ...(practice
        ? { correctOptionIndex: q.correctOptionIndex, explanation: q.explanation }
        : {}),
    };
  });
}

export async function POST(req: Request, { params }: { params: Promise<{ examId: string }> }) {
  const session = await getSessionUser();
  const { examId } = await params;

  const exam = await prisma.exam.findUnique({
    where: { id: examId },
    include: {
      questions: { orderBy: { order: 'asc' }, include: { options: { orderBy: { order: 'asc' } } } },
    },
  });

  if (!exam || !exam.published) {
    return NextResponse.json({ error: 'Exam not found' }, { status: 404 });
  }

  let body: { attemptId?: string | null; mode?: string } = {};
  try {
    body = await req.json();
  } catch {
    /* empty body ok */
  }

  let attempt: AttemptWithAnswers | null = null;

  if (body.attemptId) {
    attempt = await prisma.examAttempt.findFirst({
      where: { id: body.attemptId, examId },
      include: { answers: true },
    });
  }

  if (!attempt || attempt.status !== 'IN_PROGRESS') {
    attempt = await prisma.examAttempt.findFirst({
      where: { examId, status: 'IN_PROGRESS', userId: session?.id ?? null },
      orderBy: { startedAt: 'desc' },
      include: { answers: true },
    });
  }

  if (attempt && attempt.status !== 'IN_PROGRESS') {
    return NextResponse.json({
      attemptId: attempt.id,
      status: attempt.status,
      startedAt: attempt.startedAt,
      mode: attempt.mode,
      resumeAnswers: null,
      questions: [],
    });
  }

  if (!attempt) {
    attempt = await prisma.examAttempt.create({
      data: {
        examId,
        userId: session?.id ?? null,
        mode: body.mode === 'PRACTICE' ? 'PRACTICE' : 'MOCK',
        seed: randomSeed(),
        answers: { create: exam.questions.map((q) => ({ questionId: q.id })) },
      },
      include: { answers: true },
    });
  }

  return NextResponse.json({
    attemptId: attempt.id,
    status: attempt.status,
    startedAt: attempt.startedAt,
    mode: attempt.mode,
    resumeAnswers: attempt.answers.map((a) => ({
      questionId: a.questionId,
      selectedIndex: a.selectedIndex,
      status: a.status,
      timeSpentSeconds: a.timeSpentSeconds,
    })),
    questions: buildQuestions(exam, attempt.seed, attempt.mode),
  });
}