"use client";

import { useState, useEffect } from "react";
import { format } from "date-fns";
import { motion } from "framer-motion";
import { Check, Loader2, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import { getSubjectIcon } from "@/lib/icons";

interface Subject {
  id: string;
  name: string;
  slug: string;
  icon: string | null;
  color: string | null;
}

interface ProgressItem {
  subjectId: string;
  completed: boolean;
}

export function DailyGoalsClient() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [progress, setProgress] = useState<ProgressItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [toggling, setToggling] = useState<string | null>(null);

  const dateStr = format(currentDate, "yyyy-MM-dd");

  useEffect(() => {
    async function fetchData() {
      setLoading(true);
      try {
        const res = await fetch(`/api/daily-goals?date=${dateStr}`);
        if (!res.ok) throw new Error("Failed to fetch");
        const data = await res.json();
        setSubjects(data.subjects);
        setProgress(data.progress);
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, [dateStr]);

  const toggleSubject = async (subjectId: string, currentCompleted: boolean) => {
    if (toggling) return;
    setToggling(subjectId);
    
    // Optimistic update
    const newCompleted = !currentCompleted;
    setProgress((prev) => {
      const existing = prev.find((p) => p.subjectId === subjectId);
      if (existing) {
        return prev.map((p) => p.subjectId === subjectId ? { ...p, completed: newCompleted } : p);
      }
      return [...prev, { subjectId, completed: newCompleted }];
    });

    try {
      await fetch("/api/daily-goals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subjectId,
          date: dateStr,
          completed: newCompleted,
        }),
      });
    } catch (error) {
      console.error(error);
      // Revert on error
      setProgress((prev) => {
        const existing = prev.find((p) => p.subjectId === subjectId);
        if (existing) {
          return prev.map((p) => p.subjectId === subjectId ? { ...p, completed: currentCompleted } : p);
        }
        return prev.filter((p) => p.subjectId !== subjectId);
      });
    } finally {
      setToggling(null);
    }
  };

  const changeDate = (days: number) => {
    setCurrentDate((prev) => {
      const newDate = new Date(prev);
      newDate.setDate(newDate.getDate() + days);
      return newDate;
    });
  };

  const isToday = dateStr === format(new Date(), "yyyy-MM-dd");

  const completedCount = progress.filter((p) => p.completed).length;
  const totalCount = subjects.length;
  const progressPercent = totalCount > 0 ? (completedCount / totalCount) * 100 : 0;

  if (loading && subjects.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-md">
        <Button variant="ghost" size="icon" onClick={() => changeDate(-1)}>
          <ChevronLeft className="h-5 w-5" />
        </Button>
        <div className="text-center">
          <h2 className="text-lg font-semibold">{isToday ? "Today" : format(currentDate, "EEEE, MMMM d")}</h2>
          <p className="text-sm text-muted-foreground">
            {completedCount} of {totalCount} goals completed
          </p>
        </div>
        <Button variant="ghost" size="icon" onClick={() => changeDate(1)} disabled={isToday}>
          <ChevronRight className="h-5 w-5" />
        </Button>
      </div>

      <div className="space-y-2">
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">Daily Progress</span>
          <span className="font-medium">{Math.round(progressPercent)}%</span>
        </div>
        <Progress value={progressPercent} className="h-2" />
      </div>

      <div className="grid gap-3 pt-4">
        {subjects.map((subject) => {
          const isCompleted = progress.find((p) => p.subjectId === subject.id)?.completed ?? false;
          const Icon = getSubjectIcon(subject.icon);
          const color = subject.color || "hsl(var(--primary))";

          return (
            <motion.div
              key={subject.id}
              layout
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={cn(
                "group relative flex cursor-pointer items-center justify-between overflow-hidden rounded-2xl border p-4 transition-all hover:shadow-md",
                isCompleted
                  ? "border-primary/20 bg-primary/5"
                  : "border-white/10 bg-white/5 hover:border-white/20 hover:bg-white/10"
              )}
              onClick={() => toggleSubject(subject.id, isCompleted)}
            >
              <div className="flex items-center gap-4 relative z-10">
                <div
                  className={cn(
                    "flex h-12 w-12 items-center justify-center rounded-xl transition-colors",
                    isCompleted ? "bg-primary text-primary-foreground" : "bg-black/20"
                  )}
                  style={!isCompleted ? { color } : undefined}
                >
                  <Icon className="h-6 w-6" />
                </div>
                <div>
                  <h3 className={cn("font-medium text-lg transition-colors", isCompleted && "text-primary/70 line-through")}>
                    {subject.name}
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    {isCompleted ? "Goal achieved!" : "Mark as studied today"}
                  </p>
                </div>
              </div>

              <div className="relative z-10 mr-2">
                <div
                  className={cn(
                    "flex h-8 w-8 items-center justify-center rounded-full border-2 transition-all duration-300",
                    isCompleted
                      ? "border-primary bg-primary text-primary-foreground scale-110 shadow-[0_0_15px_hsl(var(--primary)/0.5)]"
                      : "border-muted-foreground/30 text-transparent group-hover:border-primary/50"
                  )}
                >
                  <Check className="h-5 w-5" strokeWidth={3} />
                </div>
              </div>

              {/* Background fill animation */}
              {isCompleted && (
                <motion.div
                  layoutId={`bg-fill-${subject.id}`}
                  className="absolute inset-0 z-0 bg-gradient-to-r from-primary/5 to-transparent opacity-50"
                  initial={{ opacity: 0, scaleX: 0 }}
                  animate={{ opacity: 1, scaleX: 1 }}
                  transition={{ duration: 0.3 }}
                  style={{ transformOrigin: "left" }}
                />
              )}
            </motion.div>
          );
        })}
        {subjects.length === 0 && !loading && (
          <div className="text-center p-8 border rounded-2xl bg-white/5 border-white/10">
            <p className="text-muted-foreground">No subjects found. Create some subjects to set daily goals!</p>
          </div>
        )}
      </div>
    </div>
  );
}
