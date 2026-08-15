import { NextResponse } from 'next/server';
import type { ExamQuestion, ExamOption } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { getSessionUser } from '@/lib/auth';
import { randomSeed, seededShuffle } from '@/lib/shuffle';
import { createGeneratedExam, type GeneratedQuestionInput } from '@/lib/generator';
import type { BlueprintRequest, Difficulty } from '@/lib/types';

export async function POST(req: Request) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: 'Sign in to generate adaptive mocks.' }, { status: 401 });
  }

  let body: BlueprintRequest;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const perSubject = body.questionsPerSubject ?? {};
  const mix = body.difficultyMix ?? { EASY: 0.3, MEDIUM: 0.5, HARD: 0.2 };
  const duration = Math.min(180, Math.max(5, Math.floor(body.durationMinutes || 30)));

  const entries = Object.entries(perSubject).filter(([, n]) => Number(n) > 0);
  if (entries.length === 0) {
    return NextResponse.json({ error: 'Pick at least one question.' }, { status: 400 });
  }

  const picked: GeneratedQuestionInput[] = [];

  for (const [subject, rawCount] of entries) {
    const count = Math.min(200, Math.floor(Number(rawCount)));
    const pool: (ExamQuestion & { options: ExamOption[] })[] = await prisma.examQuestion.findMany({
      where: { subject, exam: { generated: false, published: true } },
      include: { options: { orderBy: { order: 'asc' } } },
    });
    if (pool.length === 0) continue;

    const shuffled = seededShuffle(pool, randomSeed());
    const target: Record<Difficulty, number> = {
      EASY: Math.round(count * (mix.EASY ?? 0)),
      HARD: Math.round(count * (mix.HARD ?? 0)),
      MEDIUM: 0,
    };
    target.MEDIUM = Math.max(0, count - target.EASY - target.HARD);

    const chosen: (ExamQuestion & { options: ExamOption[] })[] = [];
    (['EASY', 'MEDIUM', 'HARD'] as Difficulty[]).forEach((diff) => {
      let need = target[diff];
      while (need > 0 && shuffled.length > 0) {
        const idx = shuffled.findIndex((q) => q.difficulty === diff);
        chosen.push(shuffled.splice(idx >= 0 ? idx : 0, 1)[0]);
        need -= 1;
      }
    });

    picked.push(
      ...chosen.map((q) => ({
        subject: q.subject,
        topic: q.topic,
        difficulty: q.difficulty as Difficulty,
        text: q.text,
        correctOptionIndex: q.correctOptionIndex,
        explanation: q.explanation,
        options: q.options.map((o) => o.text),
      })),
    );
  }

  if (picked.length === 0) {
    return NextResponse.json(
      { error: 'Not enough questions in the bank for this blueprint.' },
      { status: 400 },
    );
  }

  const examId = await createGeneratedExam({
    title: `Adaptive Mock — ${new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}`,
    description: `Generated from the question bank: ${picked.length} questions matched to your blueprint.`,
    durationMinutes: duration,
    marksPerCorrect: 1,
    negativePerWrong: 0.25,
    questions: picked,
  });

  return NextResponse.json({ examId, questionCount: picked.length });
}