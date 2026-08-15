"use client";

import { format } from "date-fns";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { BookOpen, Calendar, CheckCircle2, Clock, FileText } from "lucide-react";
import { RevisionTopicItem } from "./todays-revision-list";

export interface DayDetailModalProps {
  dayNumber: number | null;
  topics: RevisionTopicItem[];
  programStartDate?: string;
  onClose: () => void;
  onStartRevision?: (topic: RevisionTopicItem) => void;
}

export function DayDetailModal({
  dayNumber,
  topics,
  programStartDate,
  onClose,
  onStartRevision,
}: DayDetailModalProps) {
  if (dayNumber === null) return null;

  // Filter topics for this study day
  const dayTopics = topics.filter((t) => t.dayNumber === dayNumber);

  // Compute calculated calendar date for Day N
  let calendarDateStr = "";
  if (dayTopics.length > 0) {
    calendarDateStr = format(new Date(dayTopics[0].studyDate), "MMMM d, yyyy");
  } else if (programStartDate) {
    const start = new Date(programStartDate);
    start.setDate(start.getDate() + (dayNumber - 1));
    calendarDateStr = format(start, "MMMM d, yyyy");
  }

  return (
    <Dialog open={dayNumber !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between text-xl">
            <span className="flex items-center gap-2">
              <Calendar className="h-5 w-5 text-purple-400" />
              Day {dayNumber} Tracker
            </span>
            {dayTopics.length > 0 && (
              <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/30">
                Active Day (✓)
              </Badge>
            )}
          </DialogTitle>
          <DialogDescription className="text-xs">
            {calendarDateStr ? `Calendar Date: ${calendarDateStr}` : `Program Day ${dayNumber}`}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-3">
          {dayTopics.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground bg-card/30 rounded-xl border border-dashed border-border/60">
              <p className="text-sm font-medium">No topics recorded on Day {dayNumber}.</p>
              <p className="text-xs mt-1">You can add study topics for any day from the Add Topic tab.</p>
            </div>
          ) : (
            <div className="space-y-3">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <BookOpen className="h-3.5 w-3.5 text-primary" />
                Topics Studied on Day {dayNumber} ({dayTopics.length})
              </h4>

              {dayTopics.map((topic) => {
                const totalLogs = topic.revisionLogs?.length || 0;

                return (
                  <div
                    key={topic.id}
                    className="p-4 rounded-xl border border-border/60 bg-card/50 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm">{topic.title}</span>
                        <Badge variant="outline" className="text-[11px]">
                          {topic.subject}
                        </Badge>
                      </div>
                      <Badge
                        variant="secondary"
                        className={`text-[11px] ${
                          topic.status === "COMPLETED"
                            ? "bg-emerald-500/20 text-emerald-400"
                            : topic.status === "OVERDUE"
                            ? "bg-rose-500/20 text-rose-400"
                            : "bg-sky-500/20 text-sky-400"
                        }`}
                      >
                        {topic.status.replace("_", " ")}
                      </Badge>
                    </div>

                    {topic.notes && (
                      <p className="text-xs text-muted-foreground/90 bg-background/50 p-2 rounded">
                        "{topic.notes}"
                      </p>
                    )}

                    {topic.fileName && (
                      <div className="flex items-center gap-1.5 text-xs text-sky-400">
                        <FileText className="h-3.5 w-3.5" />
                        <span>Attached file: {topic.fileName}</span>
                      </div>
                    )}

                    {/* Revision Schedule Timeline */}
                    <div className="pt-2 border-t border-border/40">
                      <span className="text-[11px] font-semibold text-muted-foreground block mb-2">
                        Spaced Repetition Schedule ({topic.currentStep} of 7 completed):
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {[1, 2, 3, 4, 5, 6, 7].map((step) => {
                          const isDone = step <= topic.currentStep;
                          const isCurrent = step === topic.currentStep + 1 && topic.status !== "COMPLETED";

                          return (
                            <div
                              key={step}
                              className={`flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium border ${
                                isDone
                                  ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"
                                  : isCurrent
                                  ? "bg-primary/20 border-primary/40 text-primary font-bold animate-pulse"
                                  : "bg-background/40 border-border/40 text-muted-foreground/60"
                              }`}
                            >
                              {isDone ? <CheckCircle2 className="h-3 w-3" /> : <Clock className="h-3 w-3" />}
                              <span>R{step}</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
