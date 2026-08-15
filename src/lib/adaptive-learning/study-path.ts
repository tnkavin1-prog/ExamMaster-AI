import { prisma } from '@/lib/prisma';
import type { StudyPath, StudyPhase, StudyTopic, StudyResource } from './types';
import type { PerformanceMetrics } from '@/lib/student-intelligence/types';
import { detectWeaknesses } from '@/lib/student-intelligence/weakness';
import { calculatePerformanceMetrics } from '@/lib/student-intelligence/analytics';

/**
 * Generate an optimized study path based on student weaknesses and goals.
 */
export async function generateStudyPath(
  userId: string,
  targetScore: number = 80,
  availableMinutes: number = 600,
): Promise<StudyPath> {
  // Get weaknesses and performance
  const [weaknesses, metrics] = await Promise.all([
    detectWeaknesses(userId),
    calculatePerformanceMetrics(userId),
  ]);

  // Normalize target score to 0-1 scale for accuracy targets
  const targetAccuracy = Math.min(1, targetScore / 100);

  // Build phases based on severity
  const phases: StudyPhase[] = [];
  let currentMinutes = 0;
  let phaseOrder = 0;

  // Phase 1: Critical weaknesses (highest priority)
  if (weaknesses.criticalWeaknesses.length > 0) {
    const criticalTopics = weaknesses.criticalWeaknesses.map((w) => ({
      subject: w.subject,
      topic: w.topic ?? 'General',
      currentAccuracy: w.accuracy,
      targetAccuracy: Math.min(targetAccuracy, w.accuracy + 0.3),
      estimatedMinutes: Math.ceil((1 - w.accuracy) * 120),
      priority: 'HIGH' as const,
      resources: generateResources(w.subject, w.topic, 'HIGH'),
    }));

    const phaseMinutes = criticalTopics.reduce((s, t) => s + t.estimatedMinutes, 0);

    phases.push({
      id: `phase-critical-${phaseOrder}`,
      name: 'Critical Weakness Remediation',
      description: 'Address fundamental gaps in understanding',
      topics: criticalTopics,
      estimatedMinutes: phaseMinutes,
      order: phaseOrder++,
      prerequisites: [],
    });

    currentMinutes += phaseMinutes;
  }

  // Phase 2: Moderate weaknesses
  if (weaknesses.moderateWeaknesses.length > 0 && currentMinutes < availableMinutes) {
    const moderateTopics = weaknesses.moderateWeaknesses.map((w) => ({
      subject: w.subject,
      topic: w.topic ?? 'General',
      currentAccuracy: w.accuracy,
      targetAccuracy: Math.min(targetAccuracy, w.accuracy + 0.2),
      estimatedMinutes: Math.ceil((1 - w.accuracy) * 90),
      priority: 'MEDIUM' as const,
      resources: generateResources(w.subject, w.topic, 'MEDIUM'),
    }));

    const phaseMinutes = moderateTopics.reduce((s, t) => s + t.estimatedMinutes, 0);

    phases.push({
      id: `phase-moderate-${phaseOrder}`,
      name: 'Intermediate Skill Building',
      description: 'Strengthen understanding of moderate weakness areas',
      topics: moderateTopics,
      estimatedMinutes: phaseMinutes,
      order: phaseOrder++,
      prerequisites: phases.length > 0 ? [phases[phases.length - 1].id] : [],
    });

    currentMinutes += phaseMinutes;
  }

  // Phase 3: Strength maintenance
  if (weaknesses.strongAreas.length > 0 && currentMinutes < availableMinutes) {
    const strengthTopics = weaknesses.strongAreas.slice(0, 3).map((subject) => ({
      subject,
      topic: 'All Topics',
      currentAccuracy: metrics.accuracyBySubject[subject] ?? 0.8,
      targetAccuracy: 0.9,
      estimatedMinutes: 30,
      priority: 'LOW' as const,
      resources: generateResources(subject, undefined, 'LOW'),
    }));

    const phaseMinutes = strengthTopics.reduce((s, t) => s + t.estimatedMinutes, 0);

    phases.push({
      id: `phase-strength-${phaseOrder}`,
      name: 'Strength Maintenance',
      description: 'Maintain proficiency in strong areas',
      topics: strengthTopics,
      estimatedMinutes: phaseMinutes,
      order: phaseOrder++,
      prerequisites: phases.length > 0 ? [phases[phases.length - 1].id] : [],
    });

    currentMinutes += phaseMinutes;
  }

  // Phase 4: Mock test practice
  if (currentMinutes < availableMinutes) {
    const mockMinutes = Math.min(120, availableMinutes - currentMinutes);

    phases.push({
      id: `phase-mock-${phaseOrder}`,
      name: 'Full Mock Test Practice',
      description: 'Apply skills in exam conditions',
      topics: [],
      estimatedMinutes: mockMinutes,
      order: phaseOrder++,
      prerequisites: phases.length > 0 ? [phases[phases.length - 1].id] : [],
    });
  }

  const totalEstimatedMinutes = phases.reduce((s, p) => s + p.estimatedMinutes, 0);

  return {
    userId,
    phases,
    totalEstimatedMinutes,
    expectedImprovement: calculateExpectedImprovement(phases, metrics),
    focusAreas: [...new Set([
      ...weaknesses.criticalWeaknesses.map((w) => w.subject),
      ...weaknesses.moderateWeaknesses.map((w) => w.subject),
    ])],
    generatedAt: new Date(),
  };
}

function generateResources(
  subject: string,
  topic: string | undefined,
  priority: 'HIGH' | 'MEDIUM' | 'LOW',
): StudyResource[] {
  const resources: StudyResource[] = [];

  if (priority === 'HIGH') {
    resources.push({
      type: 'CONCEPT',
      description: `Review core concepts of ${topic ?? subject}`,
      estimatedMinutes: 20,
    });
    resources.push({
      type: 'PRACTICE',
      description: `Practice 20+ questions on ${topic ?? subject}`,
      questionCount: 20,
      estimatedMinutes: 40,
    });
  } else if (priority === 'MEDIUM') {
    resources.push({
      type: 'PRACTICE',
      description: `Practice 15 questions on ${topic ?? subject}`,
      questionCount: 15,
      estimatedMinutes: 30,
    });
  } else {
    resources.push({
      type: 'REVIEW',
      description: `Quick review of ${topic ?? subject}`,
      estimatedMinutes: 15,
    });
  }

  return resources;
}

function calculateExpectedImprovement(
  phases: StudyPhase[],
  metrics: PerformanceMetrics,
): number {
  // Estimate improvement based on study hours and current performance
  const totalHours = phases.reduce((s, p) => s + p.estimatedMinutes, 0) / 60;
  const currentScore = metrics.averageScore;

  // Rough model: 2-5% improvement per hour of focused study
  const improvementPerHour = 0.03;
  const maxImprovement = 1 - currentScore;

  return Math.min(maxImprovement, totalHours * improvementPerHour);
}
