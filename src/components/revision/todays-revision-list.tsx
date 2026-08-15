"use client";

import { useState } from "react";
import { format, formatDistanceToNow } from "date-fns";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  BookOpen,
  CheckCircle2,
  Clock,
  Play,
  RotateCcw,
  Sparkles,
  AlertCircle,
  FileText,
  Smile,
  Meh,
  Frown,
  Check,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export interface RevisionTopicItem {
  id: string;
  title: string;
  subject: string;
  studyDate: string;
  dayNumber: number;
  notes?: string | null;
  difficulty: string;
  filePath?: string | null;
  fileName?: string | null;
  fileSize?: number | null;
  fileType?: string | null;
  currentStep: number;
  nextRevisionDate: string;
  status: string;
  snoozedUntil?: string | null;
  lastRetention?: string | null;
  revisionLogs?: Array<{
    id: string;
    revisionStep: number;
    completedAt: string;
    retention?: string | null;
  }>;
}

export interface TodaysRevisionListProps {
  topics: RevisionTopicItem[];
  onStartRevision: (topic: RevisionTopicItem) => void;
  onMarkRevised: (id: string, retention?: string) => Promise<void>;
  onSnooze: (id: string, hoursOrDays: { hours?: number; days?: number }) => Promise<void>;
}

const RETENTION_OPTIONS = [
  { key: "EASY", label: "Easy", icon: "😃", color: "text-emerald-400 bg-emerald-500/10 border-emerald-500/30" },
  { key: "GOOD", label: "Good", icon: "🙂", color: "text-sky-400 bg-sky-500/10 border-sky-500/30" },
  { key: "PARTIAL", label: "Partial", icon: "😐", color: "text-amber-400 bg-amber-500/10 border-amber-500/30" },
  { key: "FORGOT", label: "Forgot", icon: "😟", color: "text-rose-400 bg-rose-500/10 border-rose-500/30" },
];

export function TodaysRevisionList({
  topics,
  onStartRevision,
  onMarkRevised,
  onSnooze,
}: TodaysRevisionListProps) {
  const [localTopics, setLocalTopics] = useState(topics);
  const [activeRatingTopic, setActiveRatingTopic] = useState<RevisionTopicItem | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Sync if props update
  if (topics !== localTopics && topics.length !== localTopics.length) {
    setLocalTopics(topics);
  }

  const handleReviewLater = (id: string) => {
    setLocalTopics((prev) => {
      const targetIndex = prev.findIndex((t) => t.id === id);
      if (targetIndex === -1) return prev;
      const item = prev[targetIndex];
      const rest = prev.filter((t) => t.id !== id);
      return [...rest, item];
    });
  };

  const handleConfirmMarkRevised = async (retention: string) => {
    if (!activeRatingTopic) return;
    setIsSubmitting(true);
    try {
      await onMarkRevised(activeRatingTopic.id, retention);
      setLocalTopics((prev) => prev.filter((t) => t.id !== activeRatingTopic.id));
      setActiveRatingTopic(null);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (localTopics.length === 0) {
    return (
      <Card className="border-dashed bg-card/40 text-center p-8">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-400 mb-3">
          <CheckCircle2 className="h-6 w-6" />
        </div>
        <h3 className="text-lg font-semibold">No revisions due today!</h3>
        <p className="text-sm text-muted-foreground max-w-md mx-auto mt-1">
          Great job! You have completed all scheduled revisions for today. Add a new study topic to build your 90-day retention schedule.
        </p>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-amber-400" />
            Today's Revision
          </h2>
          <p className="text-xs text-muted-foreground">
            Smart Spaced Repetition Queue ({localTopics.length} topic{localTopics.length === 1 ? "" : "s"})
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {localTopics.map((topic) => {
          const isOverdue = topic.status === "OVERDUE";
          const formattedStudyDate = format(new Date(topic.studyDate), "MMM d, yyyy");
          const formattedDueDate = format(new Date(topic.nextRevisionDate), "MMM d");
          const nextStepNum = Math.min(7, topic.currentStep + 1);

          return (
            <Card
              key={topic.id}
              className={`transition-all hover:shadow-md ${
                isOverdue
                  ? "border-destructive/40 bg-destructive/5"
                  : "border-border/80 bg-card/60"
              }`}
            >
              <CardContent className="p-4 sm:p-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-2 flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-base text-foreground truncate">
                      {topic.title}
                    </span>
                    <Badge variant="outline" className="text-xs font-normal">
                      {topic.subject}
                    </Badge>
                    {isOverdue ? (
                      <Badge variant="destructive" className="flex items-center gap-1 text-[11px]">
                        <AlertCircle className="h-3 w-3" />
                        Overdue
                      </Badge>
                    ) : (
                      <Badge className="bg-primary/20 text-primary border-primary/30 text-[11px]">
                        Due Today
                      </Badge>
                    )}
                    <Badge
                      variant="secondary"
                      className={`text-[11px] ${
                        topic.difficulty === "HARD"
                          ? "text-rose-400 bg-rose-500/10"
                          : topic.difficulty === "EASY"
                          ? "text-emerald-400 bg-emerald-500/10"
                          : "text-amber-400 bg-amber-500/10"
                      }`}
                    >
                      {topic.difficulty}
                    </Badge>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <RotateCcw className="h-3.5 w-3.5 text-primary" />
                      Revision <strong className="text-foreground">{nextStepNum} of 7</strong>
                    </span>
                    <span className="flex items-center gap-1">
                      <BookOpen className="h-3.5 w-3.5" />
                      Studied: {formattedStudyDate} (Day {topic.dayNumber})
                    </span>
                    {topic.fileName && (
                      <span className="flex items-center gap-1 text-sky-400 font-medium">
                        <FileText className="h-3.5 w-3.5" />
                        {topic.fileName}
                      </span>
                    )}
                  </div>

                  {topic.notes && (
                    <p className="text-xs text-muted-foreground/90 line-clamp-2 italic bg-background/40 p-2 rounded border border-border/40">
                      "{topic.notes}"
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-2 sm:pt-0 shrink-0">
                  <Button
                    size="sm"
                    variant="outline"
                    className="gap-1 text-xs"
                    onClick={() => onStartRevision(topic)}
                  >
                    <Play className="h-3.5 w-3.5 text-primary" />
                    Start Revision
                  </Button>

                  <Button
                    size="sm"
                    className="gap-1 text-xs bg-emerald-600 hover:bg-emerald-700 text-white"
                    onClick={() => setActiveRatingTopic(topic)}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Mark as Revised
                  </Button>

                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button size="sm" variant="ghost" className="text-xs gap-1">
                        <Clock className="h-3.5 w-3.5" />
                        Options
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => onSnooze(topic.id, { days: 1 })}>
                        Snooze 1 Day
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => onSnooze(topic.id, { hours: 4 })}>
                        Snooze 4 Hours
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => handleReviewLater(topic.id)}>
                        Review Later Today
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Retention Rating Modal */}
      <Dialog open={!!activeRatingTopic} onOpenChange={(open) => !open && setActiveRatingTopic(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-amber-400" />
              How well did you remember this?
            </DialogTitle>
            <DialogDescription>
              Topic: <strong className="text-foreground">{activeRatingTopic?.title}</strong> (Subject: {activeRatingTopic?.subject})
            </DialogDescription>
          </DialogHeader>

          <div className="grid grid-cols-2 gap-3 py-4">
            {RETENTION_OPTIONS.map((opt) => (
              <button
                key={opt.key}
                disabled={isSubmitting}
                onClick={() => handleConfirmMarkRevised(opt.key)}
                className={`flex flex-col items-center justify-center p-4 rounded-xl border transition-all hover:scale-105 active:scale-95 ${opt.color}`}
              >
                <span className="text-3xl mb-1">{opt.icon}</span>
                <span className="text-sm font-semibold">{opt.label}</span>
              </button>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
