"use client";

import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SummaryHeader } from "./summary-header";
import { TodaysRevisionList, RevisionTopicItem } from "./todays-revision-list";
import { AddTopicForm } from "./add-topic-form";
import { DayTrackerGrid } from "./day-tracker-grid";
import { RevisionCalendarView } from "./revision-calendar-view";
import { AllTopicsView } from "./all-topics-view";
import { QuickReviewModal } from "./quick-review-modal";
import { RevisionNotificationBanner } from "./revision-notification-banner";
import {
  markTopicRevised,
  snoozeTopic,
  deleteStudyTopic,
} from "@/server/actions/revision-topics";
import {
  Sparkles,
  Plus,
  Calendar,
  CalendarDays,
  BookOpen,
  RotateCcw,
} from "lucide-react";

export interface RevisionDashboardProps {
  initialData: {
    stats: {
      todaysCount: number;
      overdueCount: number;
      upcomingCount: number;
      topicsStudied: number;
      revisionsCompleted: number;
      revisionsCompletedToday: number;
      currentStudyDay: number;
      todayProgressPercent: number;
      completedTopicsCount: number;
      currentStreak: number;
      longestStreak: number;
    };
    todaysTopics: RevisionTopicItem[];
    allTopics: RevisionTopicItem[];
    programStartDate?: string;
  };
}

export function RevisionDashboard({ initialData }: RevisionDashboardProps) {
  const [activeTab, setActiveTab] = useState("overview");
  const [quickReviewTopic, setQuickReviewTopic] = useState<RevisionTopicItem | null>(null);

  // Handlers wrapper
  const handleMarkRevised = async (id: string, retention?: string) => {
    await markTopicRevised(id, retention);
  };

  const handleSnooze = async (id: string, hoursOrDays: { hours?: number; days?: number }) => {
    await snoozeTopic(id, hoursOrDays);
  };

  const handleDelete = async (id: string) => {
    await deleteStudyTopic(id);
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Title & Introduction */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <RotateCcw className="h-6 w-6 text-primary" />
            Revision Dashboard
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Spaced Repetition engine for competitive exams (1, 3, 7, 14, 30, 60, 90 days retention schedule).
          </p>
        </div>
      </div>

      {/* Notification Banner */}
      <RevisionNotificationBanner
        todaysCount={initialData.stats.todaysCount}
        overdueCount={initialData.stats.overdueCount}
        onOpenTodaysRevision={() => setActiveTab("overview")}
      />

      {/* Summary Header Metrics */}
      <SummaryHeader stats={initialData.stats} />

      {/* Tabs Navigation */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid grid-cols-2 sm:grid-cols-5 gap-1 h-auto p-1 bg-card/60 backdrop-blur-sm border border-border/60 rounded-xl">
          <TabsTrigger value="overview" className="gap-2 py-2.5 text-xs font-medium">
            <Sparkles className="h-4 w-4 text-amber-400" />
            Today's Revision
            {initialData.stats.todaysCount > 0 && (
              <span className="ml-1 px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-primary text-primary-foreground">
                {initialData.stats.todaysCount}
              </span>
            )}
          </TabsTrigger>

          <TabsTrigger value="add-topic" className="gap-2 py-2.5 text-xs font-medium">
            <Plus className="h-4 w-4 text-emerald-400" />
            Add Study Topic
          </TabsTrigger>

          <TabsTrigger value="day-tracker" className="gap-2 py-2.5 text-xs font-medium">
            <Calendar className="h-4 w-4 text-purple-400" />
            90-Day Tracker
          </TabsTrigger>

          <TabsTrigger value="calendar" className="gap-2 py-2.5 text-xs font-medium">
            <CalendarDays className="h-4 w-4 text-sky-400" />
            Calendar
          </TabsTrigger>

          <TabsTrigger value="all-topics" className="gap-2 py-2.5 text-xs font-medium">
            <BookOpen className="h-4 w-4 text-amber-400" />
            All Topics ({initialData.stats.topicsStudied})
          </TabsTrigger>
        </TabsList>

        {/* Tab 1: Today's Revision */}
        <TabsContent value="overview" className="space-y-6">
          <TodaysRevisionList
            topics={initialData.todaysTopics}
            onStartRevision={(topic) => setQuickReviewTopic(topic)}
            onMarkRevised={handleMarkRevised}
            onSnooze={handleSnooze}
          />
        </TabsContent>

        {/* Tab 2: Add Study Topic Form */}
        <TabsContent value="add-topic" className="space-y-6">
          <AddTopicForm
            programStartDate={initialData.programStartDate}
            onSuccess={() => setActiveTab("overview")}
          />
        </TabsContent>

        {/* Tab 3: Day 1 - Day 90 Tracker */}
        <TabsContent value="day-tracker" className="space-y-6">
          <DayTrackerGrid
            topics={initialData.allTopics}
            currentStudyDay={initialData.stats.currentStudyDay}
            programStartDate={initialData.programStartDate}
          />
        </TabsContent>

        {/* Tab 4: Calendar */}
        <TabsContent value="calendar" className="space-y-6">
          <RevisionCalendarView
            topics={initialData.allTopics}
            onStartRevision={(topic) => setQuickReviewTopic(topic)}
            onMarkRevised={handleMarkRevised}
          />
        </TabsContent>

        {/* Tab 5: All Topics & Search */}
        <TabsContent value="all-topics" className="space-y-6">
          <AllTopicsView
            topics={initialData.allTopics}
            onDeleteTopic={handleDelete}
            onStartRevision={(topic) => setQuickReviewTopic(topic)}
          />
        </TabsContent>
      </Tabs>

      {/* Quick Review Modal */}
      <QuickReviewModal
        topic={quickReviewTopic}
        onClose={() => setQuickReviewTopic(null)}
        onMarkRevised={handleMarkRevised}
      />
    </div>
  );
}
