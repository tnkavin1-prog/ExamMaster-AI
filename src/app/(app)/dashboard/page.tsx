import { redirect } from "next/navigation";
import { getCurrentUser, getActiveSubjects } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { greeting, daysUntil } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { DashboardTabs } from "@/components/dashboard/dashboard-tabs";

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const subjects = await getActiveSubjects();

  // Real aggregate counts (zero until later phases add content).
  const [noteCount, wordCount, attemptCount] = await Promise.all([
    prisma.note.count({ where: { userId: user.id } }),
    prisma.vocabularyWord.count({ where: { userId: user.id } }),
    prisma.quizAttempt.count({ where: { userId: user.id, completedAt: { not: null } } }),
  ]);

  const examDays = daysUntil(user.examDate);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Greeting */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            {greeting()},{" "}
            <span className="text-gradient-animated">{user.name?.split(" ")[0] ?? "there"}</span> 👋
          </h1>
          <p className="text-muted-foreground">
            {user.targetExam
              ? `Preparing for ${user.targetExam}. Keep the momentum going!`
              : "Set your target exam in your profile to personalise your prep."}
          </p>
        </div>
        <Badge variant="secondary" className="w-fit gap-1 border-primary/20 bg-primary/10 text-primary">
          Level {user.level}
        </Badge>
      </div>

      <DashboardTabs
        currentStreak={user.currentStreak}
        xp={user.xp}
        wordCount={wordCount}
        attemptCount={attemptCount}
        noteCount={noteCount}
        examDays={examDays}
        subjects={subjects.map((s) => ({
          id: s.id,
          name: s.name,
          slug: s.slug,
          icon: s.icon,
          color: s.color,
          description: s.description,
        }))}
      />
    </div>
  );
}
