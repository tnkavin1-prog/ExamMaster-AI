import { prisma } from '@/lib/prisma';
import type { AdaptiveQuestion, AdaptiveExam } from './types';
import { calculateItemInformation } from '@/lib/psychometrics/irt/information';
import type { ItemParameters } from '@/lib/psychometrics/types';
import type { Difficulty } from '@/lib/types';

/**
 * Select optimal next question based on student ability and information theory.
 */
export async function selectNextQuestion(
  examId: string,
  currentTheta: number,
  answeredQuestionIds: string[],
  targetSubjects?: string[],
): Promise<AdaptiveQuestion | null> {
  // Get available questions not yet answered
  const questions = await prisma.examQuestion.findMany({
    where: {
      examId,
      id: { notIn: answeredQuestionIds },
      ...(targetSubjects ? { subject: { in: targetSubjects } } : {}),
    },
    include: { irtparams: true },
  });

  if (questions.length === 0) return null;

  // Score each question by information value
  const scored: AdaptiveQuestion[] = [];

  for (const q of questions) {
    const params: ItemParameters = {
      questionId: q.id,
      model: '2PL',
      discrimination: q.irtparams?.discrimination ?? 1.0,
      difficulty: q.irtparams?.irtDifficulty ?? 0,
      guessing: q.irtparams?.guessing ?? 0,
      sampleSize: q.irtparams?.sampleSize ?? 0,
      calibrationStatus: 'PROVISIONAL',
    };

    const info = calculateItemInformation(params, currentTheta);

    // Expected time based on difficulty
    const baseTime = 60; // seconds
    const difficultyMultiplier = q.difficulty === 'EASY' ? 0.7 : q.difficulty === 'HARD' ? 1.5 : 1.0;
    const expectedTime = baseTime * difficultyMultiplier;

    // Priority: prefer questions near student's ability level
    const difficultyDistance = Math.abs(params.difficulty - currentTheta);
    const signedDiff = params.difficulty - currentTheta;
    const priority = info.information * (1 / (1 + difficultyDistance));

    scored.push({
      questionId: q.id,
      subject: q.subject,
      topic: q.topic,
      difficulty: q.difficulty as Difficulty,
      discrimination: params.discrimination,
      difficultyParam: params.difficulty,
      informationAtTheta: info.information,
      expectedTime,
      priority,
      reason: generateReason(info.information, difficultyDistance, signedDiff, q.difficulty),
    });
  }

  // Sort by priority (highest first)
  scored.sort((a, b) => b.priority - a.priority);

  return scored[0];
}

/**
 * Generate an adaptive exam with optimal question selection.
 */
export async function generateAdaptiveExam(
  userId: string,
  examId: string,
  targetTheta: number,
  questionCount: number = 25,
  timeLimitMinutes: number = 45,
): Promise<AdaptiveExam> {
  const questions = await prisma.examQuestion.findMany({
    where: { examId },
    include: { irtparams: true },
  });

  // Get student's current ability
  const studentAbility = await prisma.studentAbility.findUnique({
    where: { userId },
  });

  const currentTheta = studentAbility?.theta ?? targetTheta;

  // Score all questions
  const scored: AdaptiveQuestion[] = [];

  for (const q of questions) {
    const params: ItemParameters = {
      questionId: q.id,
      model: '2PL',
      discrimination: q.irtparams?.discrimination ?? 1.0,
      difficulty: q.irtparams?.irtDifficulty ?? 0,
      guessing: q.irtparams?.guessing ?? 0,
      sampleSize: q.irtparams?.sampleSize ?? 0,
      calibrationStatus: 'PROVISIONAL',
    };

    const info = calculateItemInformation(params, currentTheta);
    const difficultyDistance = Math.abs(params.difficulty - currentTheta);
    const priority = info.information * (1 / (1 + difficultyDistance * 0.5));

    scored.push({
      questionId: q.id,
      subject: q.subject,
      topic: q.topic,
      difficulty: q.difficulty as Difficulty,
      discrimination: params.discrimination,
      difficultyParam: params.difficulty,
      informationAtTheta: info.information,
      expectedTime: 90,
      priority,
      reason: `Information: ${info.information.toFixed(3)}`,
    });
  }

  // Sort by priority and select top questions
  scored.sort((a, b) => b.priority - a.priority);
  const selected = scored.slice(0, questionCount);

  // Balance difficulty distribution
  const easy = selected.filter((q) => q.difficulty === 'EASY').length;
  const medium = selected.filter((q) => q.difficulty === 'MEDIUM').length;
  const hard = selected.filter((q) => q.difficulty === 'HARD').length;

  return {
    examId,
    userId,
    questions: selected,
    targetTheta,
    estimatedDuration: timeLimitMinutes,
    difficultyDistribution: { easy, medium, hard },
  };
}

function generateReason(
  information: number,
  difficultyDistance: number,
  signedDiff: number,
  difficulty: string,
): string {
  if (difficultyDistance < 0.3) {
    return `Optimal difficulty match for current ability level. High information gain (${information.toFixed(3)}).`;
  }
  if (information > 0.2) {
    const position = signedDiff > 0 ? 'above' : 'below';
    return `Good information value (${information.toFixed(3)}). Slightly ${position} current level.`;
  }
  return `Moderate information (${information.toFixed(3)}). ${difficulty} difficulty question.`;
}
