import { prisma } from '@/lib/prisma';
import type { LearningProfile, SubjectAbility, LearningStyle } from './types';
import { estimateAbility } from '@/lib/psychometrics';
import type { ItemParameters, ItemResponse } from '@/lib/psychometrics';

/**
 * Build comprehensive learning profile for a student.
 */
export async function buildLearningProfile(userId: string): Promise<LearningProfile> {
  // Get all submitted attempts
  const attempts = await prisma.examAttempt.findMany({
    where: { userId, status: 'SUBMITTED' },
    include: { exam: true, answers: { include: { question: true } } },
    orderBy: { submittedAt: 'desc' },
  });

  if (attempts.length === 0) {
    return createEmptyProfile(userId);
  }

  // Group by subject
  const subjectMap = new Map<string, ItemResponse[]>();
  const allResponses: ItemResponse[] = [];

  for (const attempt of attempts) {
    for (const answer of attempt.answers) {
      if (answer.selectedIndex !== null) {
        const response: ItemResponse = {
          questionId: answer.questionId,
          correct: answer.markedCorrect === true,
          responseTimeMs: answer.timeSpentSeconds * 1000,
          selectedIndex: answer.selectedIndex,
        };

        allResponses.push(response);

        const subject = answer.question.subject;
        if (!subjectMap.has(subject)) subjectMap.set(subject, []);
        subjectMap.get(subject)!.push(response);
      }
    }
  }

  // Get item parameters from ALL exams the student has taken
  const examIds = [...new Set(attempts.map((a) => a.examId))];
  const questions = await prisma.examQuestion.findMany({
    where: { examId: { in: examIds } },
    include: { irtparams: true },
  });

  const itemParamsMap = new Map<string, ItemParameters>();
  for (const q of questions) {
    itemParamsMap.set(q.id, {
      questionId: q.id,
      model: '2PL',
      discrimination: q.irtparams?.discrimination ?? 1.0,
      difficulty: q.irtparams?.irtDifficulty ?? 0,
      guessing: q.irtparams?.guessing ?? 0,
      sampleSize: q.irtparams?.sampleSize ?? 0,
      calibrationStatus: 'PROVISIONAL',
    });
  }

  // Estimate overall ability
  const overallEstimate = estimateAbility(allResponses, itemParamsMap);

  // Estimate subject abilities
  const subjectAbilities: SubjectAbility[] = [];
  for (const [subject, responses] of subjectMap.entries()) {
    const estimate = estimateAbility(responses, itemParamsMap);

    // Calculate trend
    const recentAttempts = attempts.slice(0, 3);
    const recentScores = recentAttempts
      .filter((a) =>
        a.answers.some((ans) => ans.question.subject === subject),
      )
      .map((a) => {
        const subjectAnswers = a.answers.filter(
          (ans) => ans.question.subject === subject,
        );
        return (
          subjectAnswers.filter((ans) => ans.markedCorrect).length /
          subjectAnswers.length
        );
      });

    const trend = calculateTrend(recentScores);

    subjectAbilities.push({
      subject,
      theta: estimate.theta,
      standardError: estimate.standardError,
      responseCount: responses.length,
      confidenceLevel: estimate.confidenceLevel ?? 0.8,
      trend,
      percentiles: {},
    });
  }

  // Detect learning style
  const learningStyle = detectLearningStyle(allResponses);

  // Identify strengths and weaknesses (no overlap)
  const sortedByTheta = [...subjectAbilities].sort((a, b) => b.theta - a.theta);
  const strengths: string[] = [];
  const weaknessesList: string[] = [];

  for (const s of sortedByTheta) {
    if (strengths.length < 2 && s.theta > 0) {
      strengths.push(s.subject);
    } else if (s.theta <= 0) {
      weaknessesList.push(s.subject);
    }
  }
  // If all positive, put lowest 2 as weaknesses
  if (weaknessesList.length === 0 && sortedByTheta.length >= 2) {
    weaknessesList.push(sortedByTheta[sortedByTheta.length - 1].subject);
    if (sortedByTheta.length >= 3) {
      weaknessesList.push(sortedByTheta[sortedByTheta.length - 2].subject);
    }
  }

  // Calculate study efficiency
  const studyEfficiency = calculateStudyEfficiency(attempts);

  return {
    userId,
    overallTheta: overallEstimate.theta,
    subjectAbilities,
    learningStyle,
    strengths,
    weaknesses: weaknessesList,
    recommendedFocus: weaknessesList,
    studyEfficiency,
    lastUpdated: new Date(),
  };
}

function createEmptyProfile(userId: string): LearningProfile {
  return {
    userId,
    overallTheta: 0,
    subjectAbilities: [],
    learningStyle: 'BALANCED',
    strengths: [],
    weaknesses: [],
    recommendedFocus: [],
    studyEfficiency: 0,
    lastUpdated: new Date(),
  };
}

function calculateTrend(scores: number[]): 'IMPROVING' | 'DECLINING' | 'STABLE' {
  if (scores.length < 2) return 'STABLE';

  const recent = scores.slice(0, Math.ceil(scores.length / 2));
  const older = scores.slice(Math.ceil(scores.length / 2));

  const recentAvg = recent.reduce((s, v) => s + v, 0) / recent.length;
  const olderAvg = older.reduce((s, v) => s + v, 0) / older.length;

  const diff = recentAvg - olderAvg;
  if (diff > 0.05) return 'IMPROVING';
  if (diff < -0.05) return 'DECLINING';
  return 'STABLE';
}

function detectLearningStyle(responses: ItemResponse[]): LearningStyle {
  if (responses.length < 10) return 'BALANCED';

  // Analyze time patterns
  const times = responses
    .filter((r) => r.responseTimeMs && r.responseTimeMs > 0)
    .map((r) => r.responseTimeMs!);

  if (times.length < 5) return 'BALANCED';

  const avgTime = times.reduce((s, v) => s + v, 0) / times.length;
  const correctTimes = responses
    .filter((r) => r.correct && r.responseTimeMs && r.responseTimeMs > 0)
    .map((r) => r.responseTimeMs!);

  const avgCorrectTime =
    correctTimes.length > 0
      ? correctTimes.reduce((s, v) => s + v, 0) / correctTimes.length
      : avgTime;

  // Fast correct answers suggest intuitive, slow suggests analytical
  if (avgCorrectTime < avgTime * 0.7) return 'INTUITIVE';
  if (avgCorrectTime > avgTime * 1.3) return 'ANALYTICAL';
  return 'BALANCED';
}

function calculateStudyEfficiency(attempts: any[]): number {
  if (attempts.length < 2) return 0.5;

  const scores = attempts.map((a) => (a.score ?? 0) / (a.exam.totalMarks || 100));
  const times = attempts.map((a) => (a.timeTakenSeconds ?? 5400) / 60); // minutes

  const avgScore = scores.reduce((s, v) => s + v, 0) / scores.length;
  const avgTime = times.reduce((s, v) => s + v, 0) / times.length;

  // Efficiency = score per minute, normalized to 0-1
  const rawEfficiency = avgScore / Math.max(avgTime, 1);
  return Math.min(1, rawEfficiency * 20); // Scale factor
}
