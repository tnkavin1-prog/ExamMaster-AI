import { prisma } from '@/lib/prisma';
import type { WeaknessReport, Weakness } from './types';
import { estimateAbility } from '@/lib/psychometrics';
import type { ItemParameters, ItemResponse } from '@/lib/psychometrics';

const CRITICAL_THRESHOLD = 0.4;
const MODERATE_THRESHOLD = 0.6;
const MIN_QUESTIONS = 3;

/**
 * Detect and analyze student weaknesses.
 */
export async function detectWeaknesses(
  userId: string,
  examId?: string,
): Promise<WeaknessReport> {
  const where = {
    userId,
    status: 'SUBMITTED' as const,
    ...(examId ? { examId } : {}),
  };

  const attempts = await prisma.examAttempt.findMany({
    where,
    include: {
      answers: { include: { question: true } },
    },
    orderBy: { submittedAt: 'desc' },
  });

  // Group answers by subject and topic
  const subjectStats = new Map<string, { correct: number; total: number }>();
  const topicStats = new Map<string, { correct: number; total: number; subject: string }>();

  for (const attempt of attempts) {
    for (const answer of attempt.answers) {
      if (answer.selectedIndex === null) continue;

      const subject = answer.question.subject;
      const topic = answer.question.topic || 'General';

      // Subject stats
      if (!subjectStats.has(subject)) {
        subjectStats.set(subject, { correct: 0, total: 0 });
      }
      const ss = subjectStats.get(subject)!;
      ss.total++;
      if (answer.markedCorrect) ss.correct++;

      // Topic stats
      const topicKey = `${subject}::${topic}`;
      if (!topicStats.has(topicKey)) {
        topicStats.set(topicKey, { correct: 0, total: 0, subject });
      }
      const ts = topicStats.get(topicKey)!;
      ts.total++;
      if (answer.markedCorrect) ts.correct++;
    }
  }

  // Get IRT params for theta estimates (across all exams)
  const allExamIds = [...new Set(attempts.map((a) => a.examId))];
  const questions = await prisma.examQuestion.findMany({
    where: allExamIds.length > 0 ? { examId: { in: allExamIds } } : {},
    include: { irtparams: true },
  });

  // Build item params map for IRT estimation
  const itemParamsMap = new Map(
    questions.map((q) => [
      q.id,
      {
        questionId: q.id,
        model: '2PL' as const,
        discrimination: q.irtparams?.discrimination ?? 1.0,
        difficulty: q.irtparams?.irtDifficulty ?? 0,
        guessing: q.irtparams?.guessing ?? 0,
        sampleSize: q.irtparams?.sampleSize ?? 0,
        calibrationStatus: 'PROVISIONAL' as const,
      },
    ]),
  );

  // Estimate per-subject theta using IRT
  const subjectThetaMap = new Map<string, number>();
  for (const [subject, stats] of subjectStats.entries()) {
    const subjectResponses: ItemResponse[] = [];
    for (const attempt of attempts) {
      for (const answer of attempt.answers) {
        if (answer.question.subject === subject && answer.selectedIndex !== null) {
          subjectResponses.push({
            questionId: answer.questionId,
            correct: answer.markedCorrect === true,
            responseTimeMs: (answer.timeSpentSeconds ?? 0) * 1000,
          });
        }
      }
    }
    if (subjectResponses.length > 0) {
      const estimate = estimateAbility(subjectResponses, itemParamsMap);
      subjectThetaMap.set(subject, estimate.theta);
    }
  }

  // Analyze weaknesses
  const criticalWeaknesses: Weakness[] = [];
  const moderateWeaknesses: Weakness[] = [];
  const emergingWeaknesses: Weakness[] = [];
  const strongAreas: string[] = [];

  for (const [subject, stats] of subjectStats.entries()) {
    const accuracy = stats.correct / stats.total;

    if (stats.total < MIN_QUESTIONS) continue;

    if (accuracy < CRITICAL_THRESHOLD) {
      criticalWeaknesses.push({
        subject,
        accuracy,
        theta: subjectThetaMap.get(subject) ?? -1.5,
        confidence: Math.min(1, stats.total / 10),
        severity: 'CRITICAL',
        recommendation: `Focus on fundamental concepts in ${subject}. Start with basic topics.`,
        questionCount: stats.total,
      });
    } else if (accuracy < MODERATE_THRESHOLD) {
      moderateWeaknesses.push({
        subject,
        accuracy,
        theta: subjectThetaMap.get(subject) ?? -0.5,
        confidence: Math.min(1, stats.total / 10),
        severity: 'MODERATE',
        recommendation: `Review intermediate topics in ${subject}. Practice more problems.`,
        questionCount: stats.total,
      });
    } else if (accuracy >= 0.8) {
      strongAreas.push(subject);
    }
  }

  // Topic-level weaknesses
  for (const [topicKey, stats] of topicStats.entries()) {
    const [subject, topic] = topicKey.split('::');
    const accuracy = stats.correct / stats.total;

    if (stats.total < MIN_QUESTIONS) continue;

    if (accuracy < CRITICAL_THRESHOLD) {
      criticalWeaknesses.push({
        subject,
        topic,
        accuracy,
        theta: subjectThetaMap.get(subject) ?? -1.5,
        confidence: Math.min(1, stats.total / 10),
        severity: 'CRITICAL',
        recommendation: `Urgent: Review ${topic} in ${subject}.`,
        questionCount: stats.total,
      });
    } else if (accuracy < MODERATE_THRESHOLD) {
      moderateWeaknesses.push({
        subject,
        topic,
        accuracy,
        theta: subjectThetaMap.get(subject) ?? -0.5,
        confidence: Math.min(1, stats.total / 10),
        severity: 'MODERATE',
        recommendation: `Practice more questions on ${topic}.`,
        questionCount: stats.total,
      });
    }
  }

  // Emerging weaknesses (recent performance declining)
  const recentAttempts = attempts.slice(0, 3);
  const olderAttempts = attempts.slice(3);

  if (recentAttempts.length > 0 && olderAttempts.length > 0) {
    const recentAccuracy = getAccuracy(recentAttempts);
    const olderAccuracy = getAccuracy(olderAttempts);

    for (const [subject, recent] of recentAccuracy.entries()) {
      const older = olderAccuracy.get(subject) ?? recent;
      if (older - recent > 0.15) {
        emergingWeaknesses.push({
          subject,
          accuracy: recent,
          theta: 0,
          confidence: 0.6,
          severity: 'LOW',
          recommendation: `Performance in ${subject} is declining. Review recommended.`,
          questionCount: 0,
        });
      }
    }
  }

  return {
    userId,
    criticalWeaknesses,
    moderateWeaknesses,
    emergingWeaknesses,
    strongAreas,
    improvementAreas: [...moderateWeaknesses.map((w) => w.subject)],
    lastAnalyzed: new Date(),
  };
}

function getAccuracy(attempts: any[]): Map<string, number> {
  const map = new Map<string, { correct: number; total: number }>();

  for (const attempt of attempts) {
    for (const answer of attempt.answers) {
      const subject = answer.question.subject;
      if (!map.has(subject)) map.set(subject, { correct: 0, total: 0 });
      const s = map.get(subject)!;
      s.total++;
      if (answer.markedCorrect) s.correct++;
    }
  }

  const result = new Map<string, number>();
  for (const [subject, stats] of map.entries()) {
    result.set(subject, stats.correct / stats.total);
  }
  return result;
}
