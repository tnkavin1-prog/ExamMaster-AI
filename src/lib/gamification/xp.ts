import { prisma } from "@/lib/prisma";

/** XP required to reach a given level: simple escalating curve. */
export function xpForLevel(level: number): number {
  // Level 1 starts at 0; each level needs 100 * level cumulative-ish.
  return Math.floor(100 * Math.pow(level, 1.5));
}

/** Compute level from total XP. */
export function levelFromXp(xp: number): number {
  let level = 1;
  while (xp >= xpForLevel(level + 1)) level++;
  return level;
}

/** Progress (0-1) toward the next level. */
export function levelProgress(xp: number): { level: number; current: number; needed: number; pct: number } {
  const level = levelFromXp(xp);
  const base = xpForLevel(level);
  const next = xpForLevel(level + 1);
  const current = xp - base;
  const needed = next - base;
  return { level, current, needed, pct: needed > 0 ? Math.min(1, current / needed) : 1 };
}

/** Normalize a date to local midnight. */
export function startOfDay(d = new Date()): Date {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

interface AwardParams {
  userId: string;
  xp?: number;
  questionsAnswered?: number;
  correctAnswers?: number;
  wordsLearned?: number;
  studySeconds?: number;
}

/**
 * Award XP and roll up daily stats + streak in one place.
 * Returns the new total XP and level.
 */
export async function awardProgress(params: AwardParams): Promise<{ xp: number; level: number; leveledUp: boolean }> {
  const { userId } = params;
  const xpGain = params.xp ?? 0;

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) return { xp: 0, level: 1, leveledUp: false };

  const today = startOfDay();
  const prevLevel = user.level;

  // Streak: increment if last study was yesterday, keep if today, else reset to 1.
  let currentStreak = user.currentStreak;
  if (!user.lastStudyDate) {
    currentStreak = 1;
  } else {
    const last = startOfDay(user.lastStudyDate);
    const diffDays = Math.round((today.getTime() - last.getTime()) / 86400000);
    if (diffDays === 0) {
      // same day, no change
    } else if (diffDays === 1) {
      currentStreak += 1;
    } else {
      currentStreak = 1;
    }
  }
  const longestStreak = Math.max(user.longestStreak, currentStreak);

  const newXp = user.xp + xpGain;
  const newLevel = levelFromXp(newXp);

  await prisma.user.update({
    where: { id: userId },
    data: {
      xp: newXp,
      level: newLevel,
      currentStreak,
      longestStreak,
      lastStudyDate: new Date(),
    },
  });

  // Upsert today's DailyStat.
  await prisma.dailyStat.upsert({
    where: { userId_date: { userId, date: today } },
    update: {
      studySeconds: { increment: params.studySeconds ?? 0 },
      questionsAnswered: { increment: params.questionsAnswered ?? 0 },
      correctAnswers: { increment: params.correctAnswers ?? 0 },
      wordsLearned: { increment: params.wordsLearned ?? 0 },
      xpEarned: { increment: xpGain },
    },
    create: {
      userId,
      date: today,
      studySeconds: params.studySeconds ?? 0,
      questionsAnswered: params.questionsAnswered ?? 0,
      correctAnswers: params.correctAnswers ?? 0,
      wordsLearned: params.wordsLearned ?? 0,
      xpEarned: xpGain,
    },
  });

  return { xp: newXp, level: newLevel, leveledUp: newLevel > prevLevel };
}
