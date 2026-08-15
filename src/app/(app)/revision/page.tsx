import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { getRevisionDashboardData } from "@/server/actions/revision-topics";
import { RevisionDashboard } from "@/components/revision/revision-dashboard";
import { getVocabStats } from "@/lib/vocab-queries";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  CalendarDays,
  CalendarRange,
  CalendarClock,
  Target,
  BookMarked,
  Layers,
  Zap,
  ArrowRight,
} from "lucide-react";

export default async function RevisionPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const [res, vocabStats, weakWords, recentQuizzes] = await Promise.all([
    getRevisionDashboardData(),
    getVocabStats(user.id),
    prisma.vocabularyWord.count({ where: { userId: user.id, timesWrong: { gt: 0 } } }),
    prisma.quiz.count({ where: { userId: user.id } }),
  ]);

  const dashboardData = res.success && res.data ? res.data : {
    stats: {
      todaysCount: 0,
      overdueCount: 0,
      upcomingCount: 0,
      topicsStudied: 0,
      revisionsCompleted: 0,
      revisionsCompletedToday: 0,
      currentStudyDay: 1,
      todayProgressPercent: 100,
      completedTopicsCount: 0,
      currentStreak: 0,
      longestStreak: 0,
    },
    todaysTopics: [],
    allTopics: [],
    programStartDate: new Date().toISOString(),
  };

  const vocabModes = [
    {
      key: "daily",
      title: "Daily Flashcard Review",
      desc: "Review words due today.",
      icon: CalendarDays,
      href: "/vocabulary/flashcards",
      badge: `${vocabStats.due} due`,
      tint: "#6366f1",
    },
    {
      key: "weak",
      title: "Weak Words Revision",
      desc: "Focus on words you've gotten wrong.",
      icon: Target,
      href: "/vocabulary/flashcards",
      badge: `${weakWords} weak`,
      tint: "#ef4444",
    },
    {
      key: "flashcard",
      title: "Vocabulary Flashcards",
      desc: "Classic flip-card practice.",
      icon: Layers,
      href: "/vocabulary/flashcards",
      badge: "Flip mode",
      tint: "#f59e0b",
    },
    {
      key: "rapid",
      title: "Rapid Quiz Practice",
      desc: "Quick-fire quiz from your notes.",
      icon: Zap,
      href: "/quiz",
      badge: `${recentQuizzes} quizzes`,
      tint: "#ec4899",
    },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-8 pb-10">
      {/* Primary Revision Dashboard & Spaced Repetition Engine */}
      <RevisionDashboard initialData={dashboardData} />

      {/* Secondary Quick Links to Vocabulary & Quiz Flashcards */}
      <div className="pt-6 border-t border-border/40 space-y-4">
        <div>
          <h3 className="text-lg font-bold tracking-tight">Vocabulary & Quiz Flashcard Practice</h3>
          <p className="text-xs text-muted-foreground">
            Complement your study topics with vocabulary flashcards and automated subject quizzes.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {vocabModes.map((m) => (
            <Link key={m.key} href={m.href}>
              <Card className="group h-full transition-all hover:-translate-y-0.5 hover:shadow-md border-border/60 bg-card/40">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 p-4 pb-2">
                  <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                    <span
                      className="flex h-7 w-7 items-center justify-center rounded-lg"
                      style={{ backgroundColor: `${m.tint}1a`, color: m.tint }}
                    >
                      <m.icon className="h-4 w-4" />
                    </span>
                    {m.title}
                  </CardTitle>
                  <ArrowRight className="h-3.5 w-3.5 text-muted-foreground transition-transform group-hover:translate-x-1" />
                </CardHeader>
                <CardContent className="p-4 pt-0 space-y-1.5">
                  <p className="text-xs text-muted-foreground line-clamp-2">{m.desc}</p>
                  <Badge variant="secondary" className="text-[10px]">{m.badge}</Badge>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
