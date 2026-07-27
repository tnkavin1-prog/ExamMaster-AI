import Link from "next/link";
import { redirect } from "next/navigation";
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
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { getVocabStats } from "@/lib/vocab-queries";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default async function RevisionPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const [vocabStats, weakWords, recentQuizzes] = await Promise.all([
    getVocabStats(user.id),
    prisma.vocabularyWord.count({ where: { userId: user.id, timesWrong: { gt: 0 } } }),
    prisma.quiz.count({ where: { userId: user.id } }),
  ]);

  const modes = [
    {
      key: "daily",
      title: "Daily Revision",
      desc: "Review everything due today.",
      icon: CalendarDays,
      href: "/vocabulary/flashcards",
      badge: `${vocabStats.due} due`,
      tint: "#6366f1",
    },
    {
      key: "weekly",
      title: "Weekly Revision",
      desc: "Consolidate the past week's learning.",
      icon: CalendarRange,
      href: "/vocabulary/flashcards",
      badge: `${vocabStats.learning} learning`,
      tint: "#0ea5e9",
    },
    {
      key: "monthly",
      title: "Monthly Revision",
      desc: "Big-picture review of all your words.",
      icon: CalendarClock,
      href: "/vocabulary",
      badge: `${vocabStats.total} total`,
      tint: "#8b5cf6",
    },
    {
      key: "weak",
      title: "Weak Area Revision",
      desc: "Focus on words you've gotten wrong.",
      icon: Target,
      href: "/vocabulary/flashcards",
      badge: `${weakWords} weak`,
      tint: "#ef4444",
    },
    {
      key: "vocab",
      title: "Vocabulary Revision",
      desc: "Go through your full vocabulary list.",
      icon: BookMarked,
      href: "/vocabulary",
      badge: `${vocabStats.total} words`,
      tint: "#10b981",
    },
    {
      key: "flashcard",
      title: "Flashcard Revision",
      desc: "Classic flip-card practice.",
      icon: Layers,
      href: "/vocabulary/flashcards",
      badge: "Flip mode",
      tint: "#f59e0b",
    },
    {
      key: "rapid",
      title: "Rapid Revision",
      desc: "Quick-fire quiz from your notes.",
      icon: Zap,
      href: "/quiz",
      badge: `${recentQuizzes} quizzes`,
      tint: "#ec4899",
    },
  ];

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Revision</h1>
        <p className="text-muted-foreground">
          Pick a revision mode. Spaced repetition keeps the hardest material in front of you.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {modes.map((m) => (
          <Link key={m.key} href={m.href}>
            <Card className="group h-full transition-all hover:-translate-y-0.5 hover:shadow-md">
              <CardHeader className="flex flex-row items-center justify-between space-y-0">
                <CardTitle className="flex items-center gap-2 text-base">
                  <span
                    className="flex h-9 w-9 items-center justify-center rounded-lg"
                    style={{ backgroundColor: `${m.tint}1a`, color: m.tint }}
                  >
                    <m.icon className="h-5 w-5" />
                  </span>
                  {m.title}
                </CardTitle>
                <ArrowRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-1" />
              </CardHeader>
              <CardContent className="space-y-2">
                <p className="text-sm text-muted-foreground">{m.desc}</p>
                <Badge variant="secondary">{m.badge}</Badge>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
