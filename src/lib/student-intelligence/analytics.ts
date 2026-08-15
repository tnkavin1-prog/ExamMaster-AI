import { prisma } from '@/lib/prisma';
import type { PerformanceMetrics, TimeDistribution } from './types';

/**
 * Calculate comprehensive performance metrics for a student.
 */
export async function calculatePerformanceMetrics(
  userId: string,
  examId?: string,
): Promise<PerformanceMetrics> {
  const where = {
    userId,
    status: 'SUBMITTED' as const,
    ...(examId ? { examId } : {}),
  };

  const attempts = await prisma.examAttempt.findMany({
    where,
    include: {
      exam: true,
      answers: { include: { question: true } },
    },
    orderBy: { submittedAt: 'desc' },
  });

  if (attempts.length === 0) {
    return createEmptyMetrics();
  }

  const totalAttempts = attempts.length;
  const averageScore =
    attempts.reduce((sum, a) => {
      const score = a.score ?? 0;
      return sum + score / (a.exam.totalMarks || 100);
    }, 0) / totalAttempts;

  // Accuracy by subject
  const accuracyBySubject: Record<string, number> = {};
  const subjectCounts: Record<string, { correct: number; total: number }> = {};

  for (const attempt of attempts) {
    for (const answer of attempt.answers) {
      const subject = answer.question.subject;
      if (!subjectCounts[subject]) subjectCounts[subject] = { correct: 0, total: 0 };
      subjectCounts[subject].total++;
      if (answer.markedCorrect) subjectCounts[subject].correct++;
    }
  }

  for (const [subject, counts] of Object.entries(subjectCounts)) {
    accuracyBySubject[subject] = counts.correct / counts.total;
  }

  // Accuracy by difficulty
  const accuracyByDifficulty: Record<string, number> = {};
  const diffCounts: Record<string, { correct: number; total: number }> = {};

  for (const attempt of attempts) {
    for (const answer of attempt.answers) {
      const diff = answer.question.difficulty;
      if (!diffCounts[diff]) diffCounts[diff] = { correct: 0, total: 0 };
      diffCounts[diff].total++;
      if (answer.markedCorrect) diffCounts[diff].correct++;
    }
  }

  for (const [diff, counts] of Object.entries(diffCounts)) {
    accuracyByDifficulty[diff] = counts.correct / counts.total;
  }

  // Accuracy by topic
  const accuracyByTopic: Record<string, number> = {};
  const topicCounts: Record<string, { correct: number; total: number }> = {};

  for (const attempt of attempts) {
    for (const answer of attempt.answers) {
      const topic = answer.question.topic || 'General';
      if (!topicCounts[topic]) topicCounts[topic] = { correct: 0, total: 0 };
      topicCounts[topic].total++;
      if (answer.markedCorrect) topicCounts[topic].correct++;
    }
  }

  for (const [topic, counts] of Object.entries(topicCounts)) {
    accuracyByTopic[topic] = counts.correct / counts.total;
  }

  // Time distribution
  const timeDistribution = calculateTimeDistribution(attempts);

  // Average time per question
  const totalTime = attempts.reduce(
    (sum, a) => sum + (a.timeTakenSeconds ?? 5400),
    0,
  );
  const totalQuestions = attempts.reduce(
    (sum, a) => sum + a.answers.length,
    0,
  );
  const averageTimePerQuestion = totalQuestions > 0 ? totalTime / totalQuestions : 0;

  // Consistency score (coefficient of variation of scores)
  const scores = attempts.map(
    (a) => (a.score ?? 0) / (a.exam.totalMarks || 100),
  );
  const consistencyScore = calculateConsistency(scores);

  // Improvement rate
  const improvementRate = calculateImprovementRate(scores);

  return {
    totalAttempts,
    averageScore,
    averageTimePerQuestion,
    accuracyBySubject,
    accuracyByDifficulty,
    accuracyByTopic,
    timeDistribution,
    consistencyScore,
    improvementRate,
  };
}

function createEmptyMetrics(): PerformanceMetrics {
  return {
    totalAttempts: 0,
    averageScore: 0,
    averageTimePerQuestion: 0,
    accuracyBySubject: {},
    accuracyByDifficulty: {},
    accuracyByTopic: {},
    timeDistribution: {
      fastCorrect: 0,
      slowCorrect: 0,
      fastIncorrect: 0,
      slowIncorrect: 0,
      optimalZone: 0,
    },
    consistencyScore: 0,
    improvementRate: 0,
  };
}

function calculateTimeDistribution(attempts: any[]): TimeDistribution {
  const allAnswers: { time: number; correct: boolean }[] = [];

  for (const attempt of attempts) {
    for (const answer of attempt.answers) {
      if (answer.timeSpentSeconds > 0) {
        allAnswers.push({
          time: answer.timeSpentSeconds,
          correct: answer.markedCorrect === true,
        });
      }
    }
  }

  if (allAnswers.length === 0) {
    return { fastCorrect: 0, slowCorrect: 0, fastIncorrect: 0, slowIncorrect: 0, optimalZone: 0 };
  }

  const avgTime =
    allAnswers.reduce((s, a) => s + a.time, 0) / allAnswers.length;

  let fastCorrect = 0, slowCorrect = 0, fastIncorrect = 0, slowIncorrect = 0;

  for (const a of allAnswers) {
    if (a.time < avgTime) {
      if (a.correct) fastCorrect++;
      else fastIncorrect++;
    } else {
      if (a.correct) slowCorrect++;
      else slowIncorrect++;
    }
  }

  const total = allAnswers.length;
  const optimalZone =
    (fastCorrect + slowCorrect) / total;

  return {
    fastCorrect: fastCorrect / total,
    slowCorrect: slowCorrect / total,
    fastIncorrect: fastIncorrect / total,
    slowIncorrect: slowIncorrect / total,
    optimalZone,
  };
}

function calculateConsistency(scores: number[]): number {
  if (scores.length < 2) return 1;

  const mean = scores.reduce((s, v) => s + v, 0) / scores.length;
  const variance =
    scores.reduce((s, v) => s + (v - mean) ** 2, 0) / scores.length;
  const stdDev = Math.sqrt(variance);

  // Coefficient of variation (lower = more consistent)
  const cv = mean > 0 ? stdDev / mean : 1;
  return Math.max(0, 1 - cv);
}

function calculateImprovementRate(scores: number[]): number {
  if (scores.length < 2) return 0;

  const n = scores.length;
  const xMean = (n - 1) / 2;
  const yMean = scores.reduce((s, v) => s + v, 0) / n;

  let numerator = 0;
  let denominator = 0;

  for (let i = 0; i < n; i++) {
    numerator += (i - xMean) * (scores[i] - yMean);
    denominator += (i - xMean) ** 2;
  }

  const slope = denominator > 0 ? numerator / denominator : 0;
  return slope * 100; // Percentage improvement per attempt
}
