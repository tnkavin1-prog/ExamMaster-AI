import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { gradeAnswer } from '@/lib/scoring';
import type { QuestionStatus, SubmitAnswerInput } from '@/lib/types';

const VALID_STATUSES: QuestionStatus[] = [
  'NOT_VISITED',
  'NOT_ANSWERED',
  'ANSWERED',
  'MARKED_FOR_REVIEW',
  'ANSWERED_AND_MARKED',
];

const isValidStatus = (s: string): s is QuestionStatus =>
  VALID_STATUSES.includes(s as QuestionStatus);

export async function POST(req: Request, { params }: { params: Promise<{ attemptId: string }> }) {
  const { attemptId } = await params;

  const attempt = await prisma.examAttempt.findUnique({
    where: { id: attemptId },
    include: {
      exam: { include: { questions: { select: { id: true, correctOptionIndex: true } } } },
    },
  });

  if (!attempt) {
    return NextResponse.json({ error: 'Attempt not found' }, { status: 404 });
  }

  if (attempt.status !== 'IN_PROGRESS') {
    return NextResponse.json({
      attemptId: attempt.id,
      score: attempt.score ?? 0,
      correctCount: attempt.correctCount ?? 0,
      wrongCount: attempt.wrongCount ?? 0,
      skippedCount: attempt.skippedCount ?? 0,
      percentile: attempt.percentile ?? null,
    });
  }

  let body: { answers?: SubmitAnswerInput[]; timeTakenSeconds?: number; autoSubmitted?: boolean };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const submitted = Array.isArray(body.answers) ? body.answers : [];
  const byQuestion = new Map(submitted.map((a) => [a.questionId, a]));
  const correctByQuestion = new Map(
    attempt.exam.questions.map((q) => [q.id, q.correctOptionIndex]),
  );

  let correct = 0;
  let wrong = 0;
  let skipped = 0;
  let score = 0;

  try {
    const updated = await prisma.$transaction(async (tx) => {
      const rows = await tx.examAnswer.findMany({ where: { attemptId } });

      for (const row of rows) {
        const correctOptionIndex = correctByQuestion.get(row.questionId);
        if (correctOptionIndex === undefined) continue;

        const input = byQuestion.get(row.questionId);
        const selectedIndex =
          input && Number.isInteger(input.selectedIndex) ? input.selectedIndex : null;
        const status: QuestionStatus =
          input && isValidStatus(input.status) ? input.status : (isValidStatus(row.status) ? row.status : 'NOT_VISITED');
        const timeSpentSeconds =
          input && Number.isFinite(input.timeSpentSeconds)
            ? Math.max(0, Math.floor(input.timeSpentSeconds))
            : row.timeSpentSeconds;

        const grade = gradeAnswer({
          selectedIndex,
          status,
          correctOptionIndex,
          marksPerCorrect: attempt.exam.marksPerCorrect,
          negativePerWrong: attempt.exam.negativePerWrong,
        });

        if (grade.evaluated) {
          if (grade.isCorrect) correct += 1;
          else wrong += 1;
        } else {
          skipped += 1;
        }
        score += grade.marksAwarded;

        await tx.examAnswer.update({
          where: { id: row.id },
          data: {
            selectedIndex,
            status,
            timeSpentSeconds,
            markedCorrect: grade.isCorrect,
            marksAwarded: grade.marksAwarded,
          },
        });
      }

      return tx.examAttempt.update({
        where: { id: attemptId },
        data: {
          status: body.autoSubmitted ? 'AUTO_SUBMITTED' : 'SUBMITTED',
          submittedAt: new Date(),
          score: Math.round(score * 100) / 100,
          correctCount: correct,
          wrongCount: wrong,
          skippedCount: skipped,
          timeTakenSeconds: Math.max(
            0,
            Math.min(
              Number.isFinite(body.timeTakenSeconds) ? Math.floor(body.timeTakenSeconds!) : 0,
              attempt.exam.durationMinutes * 60,
            ),
          ),
        },
      });
    });

    // Percentile — non-practice modes only, within same exam + mode cohort.
    let percentile: number | null = null;
    if (attempt.mode !== 'PRACTICE') {
      const peers = await prisma.examAttempt.findMany({
        where: {
          examId: attempt.examId,
          mode: attempt.mode,
          status: { in: ['SUBMITTED', 'AUTO_SUBMITTED'] },
          id: { not: attemptId },
        },
        select: { score: true },
      });
      const total = peers.length + 1;
      if (total >= 2) {
        const myScore = updated.score ?? 0;
        const below = peers.filter((p) => (p.score ?? 0) < myScore).length;
        const equal = peers.filter((p) => p.score === myScore).length;
        percentile = Math.round(((below + 0.5 * (equal + 1)) / total) * 100);
        await prisma.examAttempt.update({ where: { id: attemptId }, data: { percentile } });
      }
    }

    return NextResponse.json({
      attemptId,
      score: updated.score,
      correctCount: updated.correctCount,
      wrongCount: updated.wrongCount,
      skippedCount: updated.skippedCount,
      percentile,
    });
  } catch (err) {
    console.error('Failed to grade attempt', err);
    return NextResponse.json({ error: 'Failed to submit attempt' }, { status: 500 });
  }
}