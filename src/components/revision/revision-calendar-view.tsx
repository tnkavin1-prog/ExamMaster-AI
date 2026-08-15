"use client";

import { useState } from "react";
import {
  format,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  isSameMonth,
  isSameDay,
  addMonths,
  subMonths,
  isBefore,
  startOfDay,
} from "date-fns";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, Clock, CheckCircle2, AlertCircle } from "lucide-react";
import { RevisionTopicItem } from "./todays-revision-list";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";

export interface RevisionCalendarViewProps {
  topics: RevisionTopicItem[];
  onStartRevision?: (topic: RevisionTopicItem) => void;
  onMarkRevised?: (id: string) => Promise<void>;
}

export function RevisionCalendarView({
  topics,
  onStartRevision,
  onMarkRevised,
}: RevisionCalendarViewProps) {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);

  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(monthStart);
  const startDate = startOfWeek(monthStart, { weekStartsOn: 0 }); // Sunday
  const endDate = endOfWeek(monthEnd, { weekStartsOn: 0 });

  const daysGrid = eachDayOfInterval({ start: startDate, end: endDate });

  const nextMonth = () => setCurrentMonth(addMonths(currentMonth, 1));
  const prevMonth = () => setCurrentMonth(subMonths(currentMonth, 1));
  const todayMonth = () => setCurrentMonth(new Date());

  const today = startOfDay(new Date());

  // Group topics by scheduled nextRevisionDate
  const getTopicsForDate = (date: Date) => {
    return topics.filter((t) => {
      const topicDate = startOfDay(new Date(t.nextRevisionDate));
      return isSameDay(topicDate, startOfDay(date));
    });
  };

  const selectedDateTopics = selectedDate ? getTopicsForDate(selectedDate) : [];

  return (
    <div className="space-y-4">
      <Card className="border-border/80 bg-card/60">
        <CardHeader className="pb-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <CardTitle className="text-xl font-bold flex items-center gap-2">
              <CalendarIcon className="h-5 w-5 text-sky-400" />
              Revision Calendar
            </CardTitle>
            <CardDescription>
              View scheduled revision workload by date. Color indicators show Due Today, Overdue, Upcoming, and Completed revisions.
            </CardDescription>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Button size="sm" variant="outline" onClick={prevMonth}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button size="sm" variant="outline" onClick={todayMonth} className="text-xs font-semibold">
              Today
            </Button>
            <span className="text-sm font-bold w-32 text-center">
              {format(currentMonth, "MMMM yyyy")}
            </span>
            <Button size="sm" variant="outline" onClick={nextMonth}>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </CardHeader>

        <CardContent>
          {/* Legend */}
          <div className="flex flex-wrap items-center gap-3 text-xs mb-4 p-2.5 rounded-lg bg-background/40 border border-border/40">
            <span className="flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
              Overdue
            </span>
            <span className="flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
              Due Today
            </span>
            <span className="flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full bg-sky-400" />
              Upcoming
            </span>
            <span className="flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
              Completed
            </span>
          </div>

          {/* Days of week header */}
          <div className="grid grid-cols-7 gap-1 text-center text-xs font-semibold text-muted-foreground pb-2">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
              <div key={day}>{day}</div>
            ))}
          </div>

          {/* Calendar Grid */}
          <div className="grid grid-cols-7 gap-1.5">
            {daysGrid.map((dayItem) => {
              const dayTopics = getTopicsForDate(dayItem);
              const isToday = isSameDay(dayItem, today);
              const inCurrentMonth = isSameMonth(dayItem, currentMonth);

              const hasOverdue = dayTopics.some((t) => t.status === "OVERDUE");
              const hasDueToday = dayTopics.some((t) => t.status === "DUE_TODAY");
              const hasUpcoming = dayTopics.some((t) => t.status === "NOT_DUE");

              return (
                <button
                  key={dayItem.toISOString()}
                  onClick={() => setSelectedDate(dayItem)}
                  className={`min-h-[76px] p-2 rounded-xl border text-left flex flex-col justify-between transition-all hover:scale-[1.02] ${
                    !inCurrentMonth
                      ? "opacity-30 bg-background/20 border-border/20"
                      : isToday
                      ? "bg-primary/10 border-primary/50 text-foreground ring-1 ring-primary/40"
                      : "bg-card/40 border-border/40 hover:border-primary/40"
                  }`}
                >
                  <div className="flex items-center justify-between w-full">
                    <span
                      className={`text-xs font-bold ${
                        isToday
                          ? "h-6 w-6 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-[11px]"
                          : "text-muted-foreground"
                      }`}
                    >
                      {format(dayItem, "d")}
                    </span>

                    {dayTopics.length > 0 && (
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-white/10 text-foreground">
                        {dayTopics.length}
                      </span>
                    )}
                  </div>

                  {dayTopics.length > 0 && (
                    <div className="space-y-1 w-full mt-1">
                      {hasOverdue && (
                        <div className="h-1.5 w-full rounded-full bg-rose-500" />
                      )}
                      {hasDueToday && (
                        <div className="h-1.5 w-full rounded-full bg-amber-400" />
                      )}
                      {hasUpcoming && (
                        <div className="h-1.5 w-full rounded-full bg-sky-400" />
                      )}
                      <span className="text-[10px] text-muted-foreground truncate block">
                        {dayTopics[0].title}
                      </span>
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Date Inspection Modal */}
      <Dialog open={!!selectedDate} onOpenChange={(open) => !open && setSelectedDate(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CalendarIcon className="h-5 w-5 text-primary" />
              Revisions for {selectedDate ? format(selectedDate, "MMMM d, yyyy") : ""}
            </DialogTitle>
            <DialogDescription>
              {selectedDateTopics.length} topic{selectedDateTopics.length === 1 ? "" : "s"} scheduled on this date
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-3 max-h-[60vh] overflow-y-auto">
            {selectedDateTopics.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-6">
                No revisions scheduled for this date.
              </p>
            ) : (
              selectedDateTopics.map((topic) => (
                <div
                  key={topic.id}
                  className="p-3 rounded-lg border border-border/60 bg-card/50 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold text-sm truncate">{topic.title}</div>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5">
                      <span>{topic.subject}</span>
                      <span>·</span>
                      <span>Revision {topic.currentStep + 1} of 7</span>
                    </div>
                  </div>

                  {onStartRevision && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-xs shrink-0"
                      onClick={() => {
                        setSelectedDate(null);
                        onStartRevision(topic);
                      }}
                    >
                      Start
                    </Button>
                  )}
                </div>
              ))
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
