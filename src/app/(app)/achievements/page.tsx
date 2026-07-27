import { redirect } from "next/navigation";
import { Award, Lock, Flame, Trophy } from "lucide-react";
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { checkAchievements } from "@/lib/gamification/achievements";
import { levelProgress } from "@/lib/gamification/xp";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default async function AchievementsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  await checkAchievements(user.id);

  const [fresh, achievements, earned] = await Promise.all([
    prisma.user.findUnique({ where: { id: user.id } }),
    prisma.achievement.findMany({ orderBy: { category: "asc" } }),
    prisma.userAchievement.findMany({ where: { userId: user.id, earnedAt: { not: null } } }),
  ]);

  const earnedMap = new Map(earned.map((e) => [e.achievementId, e.earnedAt]));
  const xp = fresh?.xp ?? 0;
  const prog = levelProgress(xp);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Achievements</h1>
        <p className="text-muted-foreground">Earn XP, level up and unlock badges as you study.</p>
      </div>

      <Card>
        <CardContent className="space-y-3 p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary text-primary-foreground text-lg font-bold">
                {prog.level}
              </span>
              <div>
                <p className="font-semibold">Level {prog.level}</p>
                <p className="text-sm text-muted-foreground">{xp} XP total</p>
              </div>
            </div>
            <div className="flex gap-4 text-right">
              <div>
                <p className="flex items-center gap-1 text-xl font-bold">
                  <Flame className="h-5 w-5 text-orange-500" />
                  {fresh?.currentStreak ?? 0}
                </p>
                <p className="text-xs text-muted-foreground">streak</p>
              </div>
              <div>
                <p className="flex items-center gap-1 text-xl font-bold">
                  <Trophy className="h-5 w-5 text-amber-500" />
                  {earned.length}/{achievements.length}
                </p>
                <p className="text-xs text-muted-foreground">badges</p>
              </div>
            </div>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
            <div className="h-full bg-primary" style={{ width: `${Math.round(prog.pct * 100)}%` }} />
          </div>
          <p className="text-xs text-muted-foreground">
            {prog.current}/{prog.needed} XP to level {prog.level + 1}
          </p>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {achievements.map((a) => {
          const isEarned = earnedMap.has(a.id);
          return (
            <Card key={a.id} className={isEarned ? "border-primary/40" : "opacity-75"}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0">
                <CardTitle className="flex items-center gap-2 text-base">
                  <span
                    className={`flex h-9 w-9 items-center justify-center rounded-lg ${
                      isEarned ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"
                    }`}
                  >
                    {isEarned ? <Award className="h-5 w-5" /> : <Lock className="h-5 w-5" />}
                  </span>
                  {a.name}
                </CardTitle>
                {isEarned && <Badge variant="success">+{a.xpReward}</Badge>}
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">{a.description}</p>
                {isEarned && (
                  <p className="mt-2 text-xs text-muted-foreground">
                    Earned {new Date(earnedMap.get(a.id)!).toLocaleDateString("en-IN")}
                  </p>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
