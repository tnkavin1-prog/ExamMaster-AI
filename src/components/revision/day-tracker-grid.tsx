"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Calendar, CheckCircle2, Flame, Layers } from "lucide-react";
import { RevisionTopicItem } from "./todays-revision-list";
import { DayDetailModal } from "./day-detail-modal";

export interface DayTrackerGridProps {
  topics: RevisionTopicItem[];
  currentStudyDay: number;
  programStartDate?: string;
}

export function DayTrackerGrid({
  topics,
  currentStudyDay,
  programStartDate,
}: DayTrackerGridProps) {
  const [selectedDay, setSelectedDay] = useState<number | null>(null);

  // Build map of dayNumber -> topics studied on that day
  const dayTopicMap = new Map<number, RevisionTopicItem[]>();
  topics.forEach((t) => {
    const existing = dayTopicMap.get(t.dayNumber) || [];
    existing.push(t);
    dayTopicMap.set(t.dayNumber, existing);
  });

  const activeDaysCount = dayTopicMap.size;
  const totalDays = 90;
  const daysArray = Array.from({ length: totalDays }, (_, i) => i + 1);

  return (
    <div className="space-y-4">
      <Card className="border-border/80 bg-card/60">
        <CardHeader className="pb-3">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <CardTitle className="text-xl font-bold flex items-center gap-2">
                <Calendar className="h-5 w-5 text-purple-400" />
                Day 1 – Day 90 Revision Tracker
              </CardTitle>
              <CardDescription>
                Visual progress of your 90-day competitive exam study program. Active study days display a checkmark (✓). Click any day to inspect topics and revision timelines.
              </CardDescription>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <Badge variant="outline" className="gap-1 border-purple-500/30 bg-purple-500/10 text-purple-300">
                <Flame className="h-3.5 w-3.5 text-purple-400" />
                {activeDaysCount} / 90 Active Days
              </Badge>
              <Badge variant="secondary" className="gap-1">
                <Layers className="h-3.5 w-3.5" />
                Current: Day {currentStudyDay}
              </Badge>
            </div>
          </div>
        </CardHeader>

        <CardContent>
          <div className="grid grid-cols-5 sm:grid-cols-9 lg:grid-cols-10 gap-2">
            {daysArray.map((dayNum) => {
              const dayTopicsList = dayTopicMap.get(dayNum) || [];
              const isActive = dayTopicsList.length > 0;
              const isCurrent = dayNum === currentStudyDay;

              return (
                <button
                  key={dayNum}
                  onClick={() => setSelectedDay(dayNum)}
                  className={`relative flex flex-col items-center justify-center p-2 rounded-xl border text-xs font-semibold transition-all hover:scale-105 active:scale-95 min-h-[58px] ${
                    isActive
                      ? "bg-emerald-500/10 border-emerald-500/40 text-emerald-300 shadow-[0_0_12px_-4px_rgba(16,185,129,0.3)]"
                      : isCurrent
                      ? "bg-purple-500/20 border-purple-500/60 text-purple-200 ring-2 ring-purple-500/40"
                      : "bg-background/40 border-border/40 text-muted-foreground/70 hover:border-primary/40 hover:text-foreground"
                  }`}
                >
                  <span className="text-[10px] text-muted-foreground">Day</span>
                  <span className="text-sm font-bold">{dayNum}</span>

                  {isActive ? (
                    <span className="flex items-center gap-0.5 text-[10px] font-bold text-emerald-400 mt-0.5">
                      <CheckCircle2 className="h-3 w-3" />
                      {dayTopicsList.length}
                    </span>
                  ) : (
                    <span className="text-[10px] text-muted-foreground/40 mt-0.5">—</span>
                  )}
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Inspector Modal */}
      <DayDetailModal
        dayNumber={selectedDay}
        topics={topics}
        programStartDate={programStartDate}
        onClose={() => setSelectedDay(null)}
      />
    </div>
  );
}
