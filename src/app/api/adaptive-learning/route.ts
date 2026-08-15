import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import {
  selectNextQuestion,
  generateAdaptiveExam,
  generateStudyPath,
} from '@/lib/adaptive-learning';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { action, userId, examId, questionCount, timeLimitMinutes, targetScore, availableMinutes } = body;

    if (!userId || typeof userId !== 'string') {
      return NextResponse.json({ error: 'userId is required' }, { status: 400 });
    }

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    if (action === 'next-question') {
      if (!examId || typeof examId !== 'string') {
        return NextResponse.json({ error: 'examId is required' }, { status: 400 });
      }

      const { currentTheta, answeredQuestionIds, targetSubjects } = body;

      const question = await selectNextQuestion(
        examId,
        currentTheta ?? 0,
        answeredQuestionIds ?? [],
        targetSubjects,
      );

      if (!question) {
        return NextResponse.json({ error: 'No more questions available' }, { status: 404 });
      }

      return NextResponse.json({ question });
    }

    if (action === 'generate-exam') {
      if (!examId || typeof examId !== 'string') {
        return NextResponse.json({ error: 'examId is required' }, { status: 400 });
      }

      const adaptiveExam = await generateAdaptiveExam(
        userId,
        examId,
        body.targetTheta ?? 0,
        questionCount ?? 25,
        timeLimitMinutes ?? 45,
      );

      return NextResponse.json({ exam: adaptiveExam });
    }

    if (action === 'study-path') {
      const studyPath = await generateStudyPath(
        userId,
        targetScore ?? 80,
        availableMinutes ?? 600,
      );

      return NextResponse.json({ studyPath });
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  } catch (error) {
    console.error('Adaptive learning API error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
