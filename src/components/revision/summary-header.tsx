"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import {
  CalendarDays,
  AlertCircle,
  Clock,
  BookOpen,
  CheckCircle2,
  Calendar,
  Zap,
  Flame,
} from "lucide-react";

export interface SummaryHeaderProps {
  stats: {
    todaysCount: number;
    overdueCount: number;
    upcomingCount: number;
    topicsStudied: number;
    revisionsCompleted: number;
    currentStudyDay: number;
    todayProgressPercent: number;
    revisionsCompletedToday: number;
    completedTopicsCount: number;
    currentStreak: number;
    longestStreak: number;
  };
}

export function SummaryHeader({ stats }: SummaryHeaderProps) {
  return (
    <div className="space-y-4">
      {/* Metrics Row */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-7">
        <Card className="border-primary/20 bg-primary/5">
          <CardContent className="p-3 sm:p-4">
            <div className="flex items-center justify-between text-muted-foreground">
              <span className="text-xs font-medium">Due Today</span>
              <CalendarDays className="h-4 w-4 text-primary" />
            </div>
            <div className="mt-2 text-2xl font-bold text-primary">
              {stats.todaysCount}
            </div>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              {stats.todaysCount === 0 ? "All caught up!" : "Needs revision"}
            </p>
          </CardContent>
        </Card>

        <Card className="border-destructive/20 bg-destructive/5">
          <CardContent className="p-3 sm:p-4">
            <div className="flex items-center justify-between text-muted-foreground">
              <span className="text-xs font-medium">Overdue</span>
              <AlertCircle className="h-4 w-4 text-destructive" />
            </div>
            <div className="mt-2 text-2xl font-bold text-destructive">
              {stats.overdueCount}
            </div>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              {stats.overdueCount > 0 ? "High priority" : "None overdue"}
            </p>
          </CardContent>
        </Card>

        <Card className="border-sky-500/20 bg-sky-500/5">
          <CardContent className="p-3 sm:p-4">
            <div className="flex items-center justify-between text-muted-foreground">
              <span className="text-xs font-medium">Upcoming</span>
              <Clock className="h-4 w-4 text-sky-400" />
            </div>
            <div className="mt-2 text-2xl font-bold text-sky-400">
              {stats.upcomingCount}
            </div>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              Next 7–90 days
            </p>
          </CardContent>
        </Card>

        <Card className="border-amber-500/20 bg-amber-500/5">
          <CardContent className="p-3 sm:p-4">
            <div className="flex items-center justify-between text-muted-foreground">
              <span className="text-xs font-medium">Topics Studied</span>
              <BookOpen className="h-4 w-4 text-amber-400" />
            </div>
            <div className="mt-2 text-2xl font-bold text-amber-400">
              {stats.topicsStudied}
            </div>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              Total recorded
            </p>
          </CardContent>
        </Card>

        <Card className="border-emerald-500/20 bg-emerald-500/5">
          <CardContent className="p-3 sm:p-4">
            <div className="flex items-center justify-between text-muted-foreground">
              <span className="text-xs font-medium">Revisions Done</span>
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            </div>
            <div className="mt-2 text-2xl font-bold text-emerald-400">
              {stats.revisionsCompleted}
            </div>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              All-time sessions
            </p>
          </CardContent>
        </Card>

        <Card className="border-purple-500/20 bg-purple-500/5">
          <CardContent className="p-3 sm:p-4">
            <div className="flex items-center justify-between text-muted-foreground">
              <span className="text-xs font-medium">Study Day</span>
              <Calendar className="h-4 w-4 text-purple-400" />
            </div>
            <div className="mt-2 text-2xl font-bold text-purple-400">
              Day {stats.currentStudyDay}
            </div>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              90-day program
            </p>
          </CardContent>
        </Card>

        <Card className="border-orange-500/20 bg-orange-500/5">
          <CardContent className="p-3 sm:p-4">
            <div className="flex items-center justify-between text-muted-foreground">
              <span className="text-xs font-medium">Revision Streak</span>
              <Flame className="h-4 w-4 text-orange-500" />
            </div>
            <div className="mt-2 text-2xl font-bold text-orange-500">
              {stats.currentStreak}
            </div>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              {stats.currentStreak > 0
                ? `${stats.currentStreak === 1 ? "day" : "days"} streak · best ${stats.longestStreak}`
                : `Best ${stats.longestStreak} days`}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Today's Progress Bar */}
      <Card className="bg-card/60 backdrop-blur-sm">
        <CardContent className="p-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2">
              <Zap className="h-4 w-4 text-amber-400" />
              <span className="text-sm font-semibold">Today's Revision Progress</span>
            </div>
            <div className="text-xs text-muted-foreground">
              <span className="font-semibold text-foreground">{stats.revisionsCompletedToday}</span> completed today
              {stats.todaysCount > 0 && ` · ${stats.todaysCount} remaining`}
            </div>
          </div>
          <div className="mt-3 flex items-center gap-3">
            <Progress value={stats.todayProgressPercent} className="h-2.5 flex-1" />
            <span className="text-xs font-bold text-primary w-12 text-right">
              {stats.todayProgressPercent}%
            </span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
