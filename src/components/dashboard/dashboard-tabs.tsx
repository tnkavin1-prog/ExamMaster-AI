"use client";

import Link from "next/link";
import {
  Flame,
  Trophy,
  BookMarked,
  ListChecks,
  CalendarClock,
  ArrowRight,
  LayoutDashboard,
  Layers,
  Activity,
  Sparkles,
} from "lucide-react";
import { getSubjectIcon } from "@/lib/icons";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";

export interface DashboardSubject {
  id: string;
  name: string;
  slug: string;
  icon: string | null;
  color: string | null;
  description: string | null;
}

interface DashboardTabsProps {
  currentStreak: number;
  xp: number;
  wordCount: number;
  attemptCount: number;
  noteCount: number;
  examDays: number | null;
  subjects: DashboardSubject[];
}

export function DashboardTabs({
  currentStreak,
  xp,
  wordCount,
  attemptCount,
  noteCount,
  examDays,
  subjects,
}: DashboardTabsProps) {
  const stats = [
    { label: "Day Streak", value: currentStreak, icon: Flame, tint: "text-orange-400", glow: "from-orange-500/25", chip: "from-orange-500/20 to-orange-500/5 ring-orange-500/25" },
    { label: "Total XP", value: xp, icon: Trophy, tint: "text-amber-400", glow: "from-amber-500/25", chip: "from-amber-500/20 to-amber-500/5 ring-amber-500/25" },
    { label: "Words Learned", value: wordCount, icon: BookMarked, tint: "text-emerald-400", glow: "from-emerald-500/25", chip: "from-emerald-500/20 to-emerald-500/5 ring-emerald-500/25" },
    { label: "Quizzes Done", value: attemptCount, icon: ListChecks, tint: "text-sky-400", glow: "from-sky-500/25", chip: "from-sky-500/20 to-sky-500/5 ring-sky-500/25" },
  ];

  return (
    <Tabs defaultValue="overview" variant="pill">
      <TabsList>
        <TabsTrigger value="overview">
          <LayoutDashboard /> Overview
        </TabsTrigger>
        <TabsTrigger value="subjects">
          <Layers /> Subjects
        </TabsTrigger>
        <TabsTrigger value="activity">
          <Activity /> Activity
        </TabsTrigger>
      </TabsList>

      {/* ── Overview ── */}
      <TabsContent value="overview" className="space-y-6">
        {examDays !== null && (
          <div className="premium-card p-5">
            <div className="flex items-center gap-4">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary ring-1 ring-primary/25">
                <CalendarClock className="h-6 w-6" />
              </span>
              <div>
                <p className="text-sm text-muted-foreground">Exam countdown</p>
                <p className="text-lg font-semibold">
                  {examDays > 0
                    ? `${examDays} days until your exam`
                    : examDays === 0
                    ? "Your exam is today — good luck!"
                    : "Your set exam date has passed. Update it in your profile."}
                </p>
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {stats.map((s) => (
            <div key={s.label} className="premium-card group p-5">
              <div
                className={`pointer-events-none absolute -right-6 -top-6 h-24 w-24 rounded-full bg-gradient-to-br ${s.glow} to-transparent opacity-70 blur-2xl`}
              />
              <div className="relative flex items-center gap-3">
                <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ring-1 ${s.chip}`}>
                  <s.icon className={`h-6 w-6 ${s.tint}`} />
                </span>
                <div>
                  <p className="text-2xl font-bold tabular-nums">{s.value}</p>
                  <p className="text-xs text-muted-foreground">{s.label}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </TabsContent>

      {/* ── Subjects ── */}
      <TabsContent value="subjects" className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Your Subjects</h2>
          <span className="text-sm text-muted-foreground">{noteCount} notes uploaded</span>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {subjects.map((s) => {
            const Icon = getSubjectIcon(s.icon);
            return (
              <Link key={s.id} href={`/subjects/${s.slug}`} className="group">
                <div className="premium-card h-full p-5">
                  <div className="mb-3 flex items-center gap-3">
                    <span
                      className="flex h-10 w-10 items-center justify-center rounded-xl ring-1 ring-white/10"
                      style={{
                        backgroundColor: `${s.color ?? "#a1a1aa"}1a`,
                        color: s.color ?? "#a1a1aa",
                      }}
                    >
                      <Icon className="h-5 w-5" />
                    </span>
                    <CardTitle className="text-base">{s.name}</CardTitle>
                    <ArrowRight className="ml-auto h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-1" />
                  </div>
                  <p className="line-clamp-2 text-sm text-muted-foreground">{s.description}</p>
                </div>
              </Link>
            );
          })}
        </div>
      </TabsContent>

      {/* ── Activity ── */}
      <TabsContent value="activity">
        <Card className="border-dashed">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Sparkles className="h-4 w-4 text-primary" /> Recent activity
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col items-center justify-center gap-2 py-10 text-center">
              <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary ring-1 ring-primary/20">
                <Activity className="h-7 w-7" />
              </span>
              <p className="text-sm font-medium">
                {attemptCount > 0
                  ? `You've completed ${attemptCount} ${attemptCount === 1 ? "quiz" : "quizzes"}.`
                  : "No activity yet."}
              </p>
              <p className="max-w-sm text-sm text-muted-foreground">
                Take a quiz or learn some vocabulary and your recent activity timeline will show up
                here.
              </p>
              <Link
                href="/quiz"
                className="glow-ring mt-2 inline-flex items-center gap-2 rounded-xl bg-gradient-to-b from-primary to-primary/85 px-4 py-2 text-sm font-medium text-primary-foreground transition-transform hover:-translate-y-0.5"
              >
                <ListChecks className="h-4 w-4" /> Start a quiz
              </Link>
            </div>
          </CardContent>
        </Card>
      </TabsContent>
    </Tabs>
  );
}
