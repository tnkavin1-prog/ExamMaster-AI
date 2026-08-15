import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import {
  generateStudySchedule,
  createStudyGoal,
  updateGoalProgress,
  getActiveGoals,
  generateProgressReport,
  getExamCountdown,
} from '@/lib/planning';

const VALID_GOAL_TYPES = ['SCORE_TARGET', 'TOPIC_MASTERY', 'PRACTICE_HOURS', 'STREAK'];
const VALID_PERIODS = ['DAILY', 'WEEKLY', 'MONTHLY'];

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { action, userId } = body;

    if (!userId || typeof userId !== 'string') {
      return NextResponse.json({ error: 'userId is required' }, { status: 400 });
    }

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    if (action === 'schedule') {
      const { examDate, dailyTargetMinutes } = body;
      const parsedExamDate = examDate ? new Date(examDate) : undefined;
      if (examDate && (!parsedExamDate || isNaN(parsedExamDate.getTime()))) {
        return NextResponse.json({ error: 'Invalid examDate' }, { status: 400 });
      }
      const schedule = await generateStudySchedule(
        userId,
        parsedExamDate,
        typeof dailyTargetMinutes === 'number' ? dailyTargetMinutes : 120,
      );
      return NextResponse.json({ schedule });
    }

    if (action === 'create-goal') {
      const { type, targetValue, unit, deadline } = body;
      if (!type || !VALID_GOAL_TYPES.includes(type)) {
        return NextResponse.json({ error: `type must be one of: ${VALID_GOAL_TYPES.join(', ')}` }, { status: 400 });
      }
      if (typeof targetValue !== 'number' || targetValue <= 0) {
        return NextResponse.json({ error: 'targetValue must be a positive number' }, { status: 400 });
      }
      if (!unit || typeof unit !== 'string') {
        return NextResponse.json({ error: 'unit is required' }, { status: 400 });
      }
      const parsedDeadline = deadline ? new Date(deadline) : undefined;
      if (deadline && (!parsedDeadline || isNaN(parsedDeadline.getTime()))) {
        return NextResponse.json({ error: 'Invalid deadline' }, { status: 400 });
      }
      const goal = await createStudyGoal(userId, type, targetValue, unit, parsedDeadline);
      return NextResponse.json({ goal });
    }

    if (action === 'update-goal') {
      const { goalId, increment } = body;
      if (!goalId || typeof goalId !== 'string') {
        return NextResponse.json({ error: 'goalId is required' }, { status: 400 });
      }
      if (typeof increment !== 'number') {
        return NextResponse.json({ error: 'increment must be a number' }, { status: 400 });
      }
      const goal = await updateGoalProgress(goalId, increment);
      return NextResponse.json({ goal });
    }

    if (action === 'goals') {
      const goals = await getActiveGoals(userId);
      return NextResponse.json({ goals });
    }

    if (action === 'progress') {
      const { period } = body;
      const validPeriod = VALID_PERIODS.includes(period) ? period : 'WEEKLY';
      const report = await generateProgressReport(userId, validPeriod);
      return NextResponse.json({ report });
    }

    if (action === 'countdown') {
      const { examDate } = body;
      if (!examDate) {
        return NextResponse.json({ error: 'examDate required' }, { status: 400 });
      }
      const parsedDate = new Date(examDate);
      if (isNaN(parsedDate.getTime())) {
        return NextResponse.json({ error: 'Invalid examDate' }, { status: 400 });
      }
      const countdown = await getExamCountdown(userId, parsedDate);
      return NextResponse.json({ countdown });
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  } catch (error) {
    console.error('Planning API error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
