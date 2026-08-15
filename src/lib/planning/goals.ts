import { prisma } from '@/lib/prisma';
import type { StudyGoal, ProgressReport, ExamCountdown } from './types';

/**
 * Create a new study goal.
 */
export async function createStudyGoal(
  userId: string,
  type: StudyGoal['type'],
  targetValue: number,
  unit: string,
  deadline?: Date,
): Promise<StudyGoal> {
  const goal = await prisma.studyGoal.create({
    data: {
      userId,
      type,
      targetValue,
      currentValue: 0,
      unit,
      deadline,
      status: 'ACTIVE',
    },
  });

  return {
    id: goal.id,
    userId: goal.userId,
    type: goal.type as StudyGoal['type'],
    targetValue: goal.targetValue,
    currentValue: goal.currentValue,
    unit: goal.unit,
    deadline: goal.deadline ?? undefined,
    status: goal.status as StudyGoal['status'],
    createdAt: goal.createdAt,
    achievedAt: goal.achievedAt ?? undefined,
  };
}

/**
 * Update goal progress.
 */
export async function updateGoalProgress(
  goalId: string,
  increment: number,
): Promise<StudyGoal> {
  const goal = await prisma.studyGoal.findUnique({ where: { id: goalId } });
  if (!goal) throw new Error('Goal not found');

  const newValue = goal.currentValue + increment;
  const status = newValue >= goal.targetValue ? 'ACHIEVED' : goal.status;

  const updated = await prisma.studyGoal.update({
    where: { id: goalId },
    data: {
      currentValue: newValue,
      status,
      achievedAt: status === 'ACHIEVED' ? new Date() : undefined,
    },
  });

  return {
    id: updated.id,
    userId: updated.userId,
    type: updated.type as StudyGoal['type'],
    targetValue: updated.targetValue,
    currentValue: updated.currentValue,
    unit: updated.unit,
    deadline: updated.deadline ?? undefined,
    status: updated.status as StudyGoal['status'],
    createdAt: updated.createdAt,
    achievedAt: updated.achievedAt ?? undefined,
  };
}

/**
 * Get all active goals for a user.
 */
export async function getActiveGoals(userId: string): Promise<StudyGoal[]> {
  const goals = await prisma.studyGoal.findMany({
    where: { userId, status: 'ACTIVE' },
    orderBy: { createdAt: 'desc' },
  });

  return goals.map((g) => ({
    id: g.id,
    userId: g.userId,
    type: g.type as StudyGoal['type'],
    targetValue: g.targetValue,
    currentValue: g.currentValue,
    unit: g.unit,
    deadline: g.deadline ?? undefined,
    status: g.status as StudyGoal['status'],
    createdAt: g.createdAt,
    achievedAt: g.achievedAt ?? undefined,
  }));
}

/**
 * Generate a progress report for a given period.
 */
export async function generateProgressReport(
  userId: string,
  period: 'DAILY' | 'WEEKLY' | 'MONTHLY',
): Promise<ProgressReport> {
  const now = new Date();
  let startDate: Date;

  switch (period) {
    case 'DAILY':
      startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      break;
    case 'WEEKLY':
      startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      break;
    case 'MONTHLY':
      startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      break;
    default:
      startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  }

  // Get attempts in period
  const attempts = await prisma.examAttempt.findMany({
    where: {
      userId,
      status: 'SUBMITTED',
      submittedAt: { gte: startDate },
    },
    include: { answers: { include: { question: true } }, exam: true },
  });

  const totalStudyMinutes = attempts.reduce(
    (s, a) => s + (a.timeTakenSeconds ?? 0) / 60,
    0,
  );

  const questionsAttempted = attempts.reduce((s, a) => s + a.answers.length, 0);

  const correctAnswers = attempts.reduce(
    (s, a) => s + a.answers.filter((ans) => ans.markedCorrect).length,
    0,
  );

  const averageAccuracy = questionsAttempted > 0 ? correctAnswers / questionsAttempted : 0;

  // Get previous period for comparison
  const previousPeriodStart = new Date(startDate.getTime() - (now.getTime() - startDate.getTime()));
  const previousAttempts = await prisma.examAttempt.findMany({
    where: {
      userId,
      status: 'SUBMITTED',
      submittedAt: { gte: previousPeriodStart, lt: startDate },
    },
    include: { answers: true },
  });

  const prevQuestions = previousAttempts.reduce((s, a) => s + a.answers.length, 0);
  const prevCorrect = previousAttempts.reduce(
    (s, a) => s + a.answers.filter((ans) => ans.markedCorrect).length,
    0,
  );
  const prevAccuracy = prevQuestions > 0 ? prevCorrect / prevQuestions : 0;

  // Topics covered
  const topicsCovered = [
    ...new Set(
      attempts.flatMap((a) =>
        a.answers.map((ans) => ans.question.topic || 'General'),
      ),
    ),
  ];

  // Goals
  const goals = await prisma.studyGoal.findMany({
    where: {
      userId,
      createdAt: { gte: startDate },
    },
  });

  const goalsAchieved = goals.filter((g) => g.status === 'ACHIEVED').length;
  const goalsMissed = goals.filter(
    (g) => g.status === 'MISSED' || (g.status === 'ACTIVE' && g.deadline && g.deadline < now),
  ).length;

  // Streak calculation
  const streak = await calculateStreak(userId);

  // Recommendations
  const recommendations = generateRecommendations(
    averageAccuracy,
    totalStudyMinutes,
    attempts.length,
    streak,
  );

  return {
    userId,
    period,
    startDate,
    endDate: now,
    totalStudyMinutes,
    questionsAttempted,
    averageAccuracy,
    accuracyChange: averageAccuracy - prevAccuracy,
    topicsCovered,
    goalsAchieved,
    goalsMissed,
    streak,
    recommendations,
  };
}

async function calculateStreak(userId: string): Promise<number> {
  const attempts = await prisma.examAttempt.findMany({
    where: { userId, status: 'SUBMITTED' },
    orderBy: { submittedAt: 'desc' },
    take: 30,
  });

  if (attempts.length === 0) return 0;

  let streak = 0;
  let lastDate: Date | null = null;

  for (const attempt of attempts) {
    if (!attempt.submittedAt) continue;
    const attemptDate = new Date(attempt.submittedAt);
    const attemptDay = new Date(attemptDate.getFullYear(), attemptDate.getMonth(), attemptDate.getDate());

    if (!lastDate) {
      // First attempt: check if it's today or yesterday
      const today = new Date();
      const todayDay = new Date(today.getFullYear(), today.getMonth(), today.getDate());
      const diffDays = Math.floor((todayDay.getTime() - attemptDay.getTime()) / (24 * 60 * 60 * 1000));

      if (diffDays <= 1) {
        streak = 1;
        lastDate = attemptDay;
      } else {
        break;
      }
    } else {
      // Subsequent attempts: check if it's the day before lastDate
      const diffDays = Math.floor((lastDate.getTime() - attemptDay.getTime()) / (24 * 60 * 60 * 1000));

      if (diffDays === 1) {
        streak++;
        lastDate = attemptDay;
      } else if (diffDays === 0) {
        // Same day, don't increment streak
        continue;
      } else {
        break;
      }
    }
  }

  return streak;
}

function generateRecommendations(
  accuracy: number,
  studyMinutes: number,
  attempts: number,
  streak: number,
): string[] {
  const recs: string[] = [];

  if (accuracy < 0.5) {
    recs.push('Focus on understanding concepts before practicing more questions.');
  }
  if (studyMinutes < 60) {
    recs.push('Increase daily study time to at least 1 hour for better results.');
  }
  if (attempts < 3) {
    recs.push('Take more mock tests to build familiarity with exam format.');
  }
  if (streak < 3) {
    recs.push('Maintain a consistent study streak of at least 3 days.');
  }
  if (accuracy >= 0.8) {
    recs.push('Great performance! Focus on maintaining consistency.');
  }

  return recs;
}

/**
 * Get exam countdown information.
 */
export async function getExamCountdown(
  userId: string,
  examDate: Date,
): Promise<ExamCountdown> {
  const now = new Date();
  const daysUntilExam = Math.ceil(
    (examDate.getTime() - now.getTime()) / (24 * 60 * 60 * 1000),
  );

  const studyDaysRemaining = Math.max(1, Math.floor(daysUntilExam * 0.85));

  // Estimate hours needed based on weaknesses and syllabus coverage
  const attempts = await prisma.examAttempt.findMany({
    where: { userId, status: 'SUBMITTED', submittedAt: { gte: new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000) } },
    include: { answers: { include: { question: true } } },
  });

  // Calculate topics covered vs total unique topics
  const topicsCovered = new Set<string>();
  const allTopics = new Set<string>();
  for (const attempt of attempts) {
    for (const answer of attempt.answers) {
      const topic = `${answer.question.subject}::${answer.question.topic || 'General'}`;
      allTopics.add(topic);
      if (answer.markedCorrect) topicsCovered.add(topic);
    }
  }

  const syllabusCoverage = allTopics.size > 0 ? topicsCovered.size / allTopics.size : 0.5;

  const averageAccuracy =
    attempts.length > 0
      ? attempts.reduce(
          (s, a) =>
            s + a.answers.filter((ans) => ans.markedCorrect).length / Math.max(a.answers.length, 1),
          0,
        ) / attempts.length
      : 0.5;

  // Hours needed: accounts for both accuracy gaps and syllabus coverage
  const accuracyGap = 1 - averageAccuracy;
  const coverageGap = 1 - syllabusCoverage;
  const hoursNeeded = Math.ceil((accuracyGap * 50) + (coverageGap * 50));

  // Available hours (assuming 2-3 hours per study day)
  const hoursAvailable = studyDaysRemaining * 2.5;

  const onTrack = hoursAvailable >= hoursNeeded;
  const urgencyLevel = getUrgencyLevel(daysUntilExam, averageAccuracy);
  const dailyRecommendation = Math.ceil(hoursNeeded / studyDaysRemaining * 60);

  return {
    daysUntilExam,
    studyDaysRemaining,
    hoursNeeded,
    hoursAvailable,
    onTrack,
    urgencyLevel,
    dailyRecommendation,
  };
}

function getUrgencyLevel(days: number, accuracy: number): ExamCountdown['urgencyLevel'] {
  if (days <= 7 || accuracy < 0.4) return 'CRITICAL';
  if (days <= 14 || accuracy < 0.6) return 'HIGH';
  if (days <= 30) return 'MEDIUM';
  return 'LOW';
}
