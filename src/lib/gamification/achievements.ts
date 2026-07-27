import { prisma } from "@/lib/prisma";

/**
 * Check all achievements against the user's current metrics, unlocking any
 * newly-earned ones. Returns the list of newly unlocked achievement names.
 */
export async function checkAchievements(userId: string): Promise<string[]> {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) return [];

  const [achievements, earned, quizzesCompleted, perfectScores, wordsLearned, notesUploaded, studySecondsAgg] =
    await Promise.all([
      prisma.achievement.findMany(),
      prisma.userAchievement.findMany({ where: { userId, earnedAt: { not: null } } }),
      prisma.quizAttempt.count({ where: { userId, completedAt: { not: null } } }),
      prisma.quizAttempt.count({ where: { userId, accuracy: 100, completedAt: { not: null } } }),
      prisma.vocabularyWord.count({ where: { userId } }),
      prisma.note.count({ where: { userId } }),
      prisma.dailyStat.aggregate({ where: { userId }, _sum: { studySeconds: true } }),
    ]);

  const earnedCodes = new Set(earned.map((e) => e.achievementId));
  const studyHours = (studySecondsAgg._sum.studySeconds ?? 0) / 3600;

  const metrics: Record<string, number> = {
    quizzesCompleted,
    perfectScores,
    wordsLearned,
    notesUploaded,
    studyHours,
    streak: user.currentStreak,
  };

  const newlyUnlocked: string[] = [];

  for (const a of achievements) {
    if (earnedCodes.has(a.id)) continue;
    const criteria = a.criteria as { metric?: string; gte?: number } | null;
    if (!criteria?.metric || criteria.gte === undefined) continue;

    const value = metrics[criteria.metric] ?? 0;
    if (value >= criteria.gte) {
      await prisma.userAchievement.upsert({
        where: { userId_achievementId: { userId, achievementId: a.id } },
        update: { earnedAt: new Date(), progress: 100 },
        create: { userId, achievementId: a.id, earnedAt: new Date(), progress: 100 },
      });
      // Award the achievement's XP bonus.
      if (a.xpReward > 0) {
        await prisma.user.update({ where: { id: userId }, data: { xp: { increment: a.xpReward } } });
      }
      newlyUnlocked.push(a.name);
    }
  }

  return newlyUnlocked;
}
