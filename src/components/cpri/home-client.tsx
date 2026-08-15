// ============================================================================
// CPRI GA Engine - Home Dashboard (client)
// Readiness, today's plan, quick actions, weak topics, recent activity.
// ============================================================================

"use client";

import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Brain,
  CalendarClock,
  Flame,
  ListChecks,
  Newspaper,
  Play,
  RotateCcw,
  Target,
  TrendingDown,
  Trophy,
} from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { readinessBar, readinessLabel } from "@/lib/cpri/ui";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export interface HomeStats {
  readiness: number;
  readinessLabel: string;
  streak: number;
  kpsLearned: number;
  kpsMastered: number;
  questionsAttempted: number;
  questionsCorrect: number;
  accuracy: number;
  dueToday: number;
  overdue: number;
  weakTopics: Array<{ topicId: string; topicName: string; moduleName: string; accuracy: number; masteryScore: number }>;
  recentScores: Array<{ date: string; score: number; count: number }>;
  pendingRevisions: number;
  caUnread: number;
}

export function HomeClient({ stats }: { stats: HomeStats }) {
  const plan = [
    { label: "Due revision cards", value: stats.dueToday, href: "/cpri-ga/revision-center", icon: RotateCcw },
    { label: "Practice questions", value: 25, href: "/cpri-ga/practice", icon: ListChecks },
    { label: "Current affairs unread", value: stats.caUnread, href: "/cpri-ga/current-affairs", icon: Newspaper },
    { label: "Weak topics", value: stats.weakTopics.length, href: "/cpri-ga/weakness", icon: TrendingDown },
  ];

  return (
    <div className="space-y-6">
      {/* Readiness hero */}
      <Card className="relative overflow-hidden">
        <CardContent className="p-6">
          <div className="flex flex-wrap items-center gap-6">
            <div className="min-w-[140px]">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                GA Readiness
              </p>
              <p className={cn("text-5xl font-bold tabular-nums", readinessLabel(stats.readiness).color)}>
                {stats.readiness}%
              </p>
              <Badge variant="secondary" className="mt-1">
                {stats.readinessLabel}
              </Badge>
              <p className="mt-2 max-w-[220px] text-[10px] leading-relaxed text-muted-foreground">
                Internal preparation metric — not a guarantee of selection.
              </p>
            </div>

            <div className="min-w-[260px] flex-1">
              <div className="h-3 w-full overflow-hidden rounded-full bg-white/10">
                <div className={readinessBar(stats.readiness)} style={{ width: `${stats.readiness}%` }} />
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div>
                  <p className="text-lg font-bold">{stats.kpsLearned}</p>
                  <p className="text-[11px] text-muted-foreground">Facts learned</p>
                </div>
                <div>
                  <p className="text-lg font-bold">{stats.kpsMastered}</p>
                  <p className="text-[11px] text-muted-foreground">Facts mastered</p>
                </div>
                <div>
                  <p className="text-lg font-bold">{stats.questionsAttempted}</p>
                  <p className="text-[11px] text-muted-foreground">Questions</p>
                </div>
                <div>
                  <p className="text-lg font-bold">{stats.accuracy}%</p>
                  <p className="text-[11px] text-muted-foreground">Accuracy</p>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                <Link href="/cpri-ga/learn">
                  <Button>
                    <Play className="mr-1.5 h-4 w-4" /> Continue Learning
                  </Button>
                </Link>
                <Link href="/cpri-ga/revision-center">
                  <Button variant="outline">
                    <CalendarClock className="mr-1.5 h-4 w-4" />
                    Today's Revision
                    {stats.dueToday > 0 && (
                      <Badge variant="secondary" className="ml-2">{stats.dueToday}</Badge>
                    )}
                  </Button>
                </Link>
                <Link href="/cpri-ga/practice">
                  <Button variant="outline">
                    <ListChecks className="mr-1.5 h-4 w-4" /> Practice GA
                  </Button>
                </Link>
                <Link href="/cpri-ga/current-affairs">
                  <Button variant="outline">
                    <Newspaper className="mr-1.5 h-4 w-4" /> Current Affairs
                  </Button>
                </Link>
                <Link href="/cpri-ga/weakness">
                  <Button variant="outline">
                    <Target className="mr-1.5 h-4 w-4" /> Weak Areas
                  </Button>
                </Link>
                <Link href="/cpri-ga/mock">
                  <Button variant="outline">
                    <Brain className="mr-1.5 h-4 w-4" /> Mock Test
                  </Button>
                </Link>
                <Link href="/cpri-ga/syllabus">
                  <Button variant="ghost">
                    Full Syllabus <ArrowRight className="ml-1.5 h-4 w-4" />
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Today's plan */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {plan.map((p) => (
          <Link key={p.label} href={p.href} className="group">
            <Card className="h-full transition-colors hover:border-primary/40">
              <CardContent className="flex items-center gap-3 p-5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <p.icon className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <p className="text-xl font-bold">{p.value}</p>
                  <p className="truncate text-xs text-muted-foreground">{p.label}</p>
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Weak topics */}
        <Card>
          <CardContent className="p-5">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-semibold">Weak topics</h3>
              <Link href="/cpri-ga/weakness" className="text-xs text-primary hover:underline">
                View all
              </Link>
            </div>
            {stats.weakTopics.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">
                No weak topics yet — practice to build your profile.
              </p>
            ) : (
              <div className="space-y-2">
                {stats.weakTopics.slice(0, 5).map((t, idx) => (
                  <div key={t.topicId || `weak-topic-${idx}`} className="flex items-center gap-3 rounded-lg bg-white/5 px-3 py-2">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{t.topicName}</p>
                      <p className="text-[11px] text-muted-foreground">{t.moduleName}</p>
                    </div>
                    <div className="h-1.5 w-20 overflow-hidden rounded-full bg-white/10">
                      <div
                        className={cn("h-full rounded-full", t.accuracy < 40 ? "bg-red-500" : "bg-amber-500")}
                        style={{ width: `${t.accuracy}%` }}
                      />
                    </div>
                    <span className="w-12 text-right text-xs tabular-nums text-muted-foreground">
                      {t.accuracy}%
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent scores */}
        <Card>
          <CardContent className="p-5">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-semibold">Recent activity</h3>
              <Link href="/cpri-ga/analytics" className="text-xs text-primary hover:underline">
                Analytics
              </Link>
            </div>
            {stats.recentScores.length === 0 ? (
              <div className="flex flex-col items-center gap-2 py-6 text-center">
                <Trophy className="h-8 w-8 text-muted-foreground/40" />
                <p className="text-sm text-muted-foreground">No attempts yet. Start practicing.</p>
              </div>
            ) : (
              <div className="space-y-2">
                {stats.recentScores.slice(0, 8).map((s, i) => (
                  <div key={i} className="flex items-center justify-between rounded-lg bg-white/5 px-3 py-2 text-sm">
                    <span className="text-muted-foreground">
                      {format(new Date(s.date), "MMM d")}
                    </span>
                    <span className="text-xs text-muted-foreground">{s.count} questions</span>
                    <span className={cn("font-semibold tabular-nums", s.score >= 70 ? "text-green-500" : s.score >= 50 ? "text-amber-500" : "text-red-500")}>
                      {s.score}%
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Streak + revision bar */}
      <div className="flex flex-wrap items-center gap-3">
        <Badge variant="secondary" className="gap-1 border-orange-500/20 bg-orange-500/10 text-orange-500">
          <Flame className="h-3.5 w-3.5" /> {stats.streak} day streak
        </Badge>
        <Badge variant="outline" className="gap-1">
          <BookOpen className="h-3.5 w-3.5" /> {stats.kpsLearned} facts learned
        </Badge>
        <Link href="/cpri-ga/revision-center" className="text-xs text-primary hover:underline">
          {stats.overdue > 0
            ? `${stats.overdue} revisions overdue — clear them first`
            : `${stats.pendingRevisions} revisions scheduled`}
        </Link>
      </div>
    </div>
  );
}