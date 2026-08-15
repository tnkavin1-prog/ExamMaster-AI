import type { StudySchedule, WeeklyPlan, DailyTask } from './types';
import { detectWeaknesses } from '@/lib/student-intelligence/weakness';

const MINUTES_PER_QUESTION = 2;

/**
 * Generate a personalized study schedule.
 */
export async function generateStudySchedule(
  userId: string,
  examDate?: Date,
  dailyTargetMinutes: number = 120,
): Promise<StudySchedule> {
  const weaknesses = await detectWeaknesses(userId);
  const allWeaknesses = [
    ...weaknesses.criticalWeaknesses,
    ...weaknesses.moderateWeaknesses,
  ];

  // Calculate days until exam
  const now = new Date();
  const exam = examDate ?? new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
  const totalDays = Math.ceil((exam.getTime() - now.getTime()) / (24 * 60 * 60 * 1000));
  const studyDays = Math.max(1, Math.floor(totalDays * 0.85)); // 85% of days are study days

  // Generate weekly plans
  const weeklyPlans: WeeklyPlan[] = [];
  let currentDate = new Date(now);
  let weekNumber = 1;

  while (currentDate < exam && weekNumber <= Math.ceil(totalDays / 7)) {
    const weekEnd = new Date(currentDate);
    weekEnd.setDate(weekEnd.getDate() + 6);

    const dailyTasks: DailyTask[] = [];

    // Generate tasks for each day of the week
    for (let day = 0; day < 7; day++) {
      const taskDate = new Date(currentDate);
      taskDate.setDate(taskDate.getDate() + day);

      if (taskDate >= exam) break;

      // Skip rest days (every 7th day)
      if (day === 6) {
        dailyTasks.push({
          date: taskDate,
          subject: 'Rest',
          taskType: 'REVIEW',
          durationMinutes: 0,
          priority: 'LOW',
          completed: false,
        });
        continue;
      }

      // Assign subjects based on weaknesses
      const subjects = distributeSubjects(allWeaknesses, dailyTargetMinutes);

      for (const subject of subjects) {
        dailyTasks.push({
          date: taskDate,
          subject: subject.name,
          topic: subject.topic,
          taskType: subject.priority === 'HIGH' ? 'PRACTICE' : 'REVIEW',
          durationMinutes: subject.minutes,
          questionCount: Math.floor(subject.minutes / MINUTES_PER_QUESTION),
          priority: subject.priority,
          completed: false,
        });
      }
    }

    const weekMinutes = dailyTasks.reduce((s, t) => s + t.durationMinutes, 0);

    weeklyPlans.push({
      weekNumber,
      startDate: new Date(currentDate),
      endDate: weekEnd,
      dailyTasks,
      weeklyGoal: generateWeeklyGoal(weekNumber, allWeaknesses),
      estimatedMinutes: weekMinutes,
    });

    currentDate.setDate(currentDate.getDate() + 7);
    weekNumber++;
  }

  // Calculate progress
  const completedTasks = weeklyPlans
    .flatMap((w) => w.dailyTasks)
    .filter((t) => t.completed).length;
  const totalTasks = weeklyPlans
    .flatMap((w) => w.dailyTasks)
    .filter((t) => t.durationMinutes > 0).length;

  return {
    userId,
    weeklyPlan: weeklyPlans,
    dailyTargetMinutes,
    examDate: exam,
    totalDaysUntilExam: totalDays,
    currentProgress: totalTasks > 0 ? completedTasks / totalTasks : 0,
    onTrack: completedTasks / Math.max(totalTasks, 1) >= 0.7,
  };
}

interface SubjectDistribution {
  name: string;
  topic?: string;
  minutes: number;
  priority: 'HIGH' | 'MEDIUM' | 'LOW';
}

function distributeSubjects(
  weaknesses: { subject: string; topic?: string; severity: string }[],
  totalMinutes: number,
): SubjectDistribution[] {
  const distribution: SubjectDistribution[] = [];

  // If no weaknesses, create balanced review of all core subjects
  if (weaknesses.length === 0) {
    const defaultSubjects = ['Reasoning', 'General Awareness', 'Quantitative Aptitude', 'English'];
    const minutesPerSubject = Math.floor(totalMinutes / defaultSubjects.length);
    for (const subject of defaultSubjects) {
      distribution.push({
        name: subject,
        minutes: minutesPerSubject,
        priority: 'MEDIUM',
      });
    }
    return distribution;
  }

  // Group by subject
  const subjectMap = new Map<string, { topics: string[]; severity: string }>();
  for (const w of weaknesses) {
    if (!subjectMap.has(w.subject)) {
      subjectMap.set(w.subject, { topics: [], severity: w.severity });
    }
    const s = subjectMap.get(w.subject)!;
    if (w.topic) s.topics.push(w.topic);
  }

  // Allocate time based on severity
  const subjects = Array.from(subjectMap.entries());
  const totalSeverity = subjects.reduce(
    (s, [, v]) => s + (v.severity === 'CRITICAL' ? 3 : v.severity === 'MODERATE' ? 2 : 1),
    0,
  );

  for (const [subject, info] of subjects) {
    const severityWeight = info.severity === 'CRITICAL' ? 3 : info.severity === 'MODERATE' ? 2 : 1;
    const minutes = Math.floor((severityWeight / totalSeverity) * totalMinutes);

    distribution.push({
      name: subject,
      topic: info.topics[0],
      minutes,
      priority: info.severity === 'CRITICAL' ? 'HIGH' : info.severity === 'MODERATE' ? 'MEDIUM' : 'LOW',
    });
  }

  return distribution;
}

function generateWeeklyGoal(
  weekNumber: number,
  weaknesses: { subject: string; severity: string }[],
): string {
  const critical = weaknesses.filter((w) => w.severity === 'CRITICAL');
  const moderate = weaknesses.filter((w) => w.severity === 'MODERATE');

  if (weekNumber <= 2 && critical.length > 0) {
    return `Focus on critical areas: ${critical.map((w) => w.subject).join(', ')}`;
  }
  if (weekNumber <= 4 && moderate.length > 0) {
    return `Strengthen moderate weaknesses: ${moderate.map((w) => w.subject).join(', ')}`;
  }
  return `Practice full mock tests and review weak areas`;
}
