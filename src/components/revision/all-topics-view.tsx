"use client";

import { useState, useMemo } from "react";
import { format } from "date-fns";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Search,
  BookOpen,
  CheckCircle2,
  Clock,
  FileText,
  Trash2,
  Eye,
  RotateCcw,
  Sparkles,
  Filter,
} from "lucide-react";
import { RevisionTopicItem } from "./todays-revision-list";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";

export interface AllTopicsViewProps {
  topics: RevisionTopicItem[];
  onDeleteTopic: (id: string) => Promise<void>;
  onStartRevision: (topic: RevisionTopicItem) => void;
}

export function AllTopicsView({
  topics,
  onDeleteTopic,
  onStartRevision,
}: AllTopicsViewProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedSubject, setSelectedSubject] = useState("ALL");
  const [selectedStatus, setSelectedStatus] = useState("ALL");
  const [selectedDifficulty, setSelectedDifficulty] = useState("ALL");
  const [sortBy, setSortBy] = useState<"NEWEST" | "OLDEST" | "TITLE" | "NEXT_DUE">("NEWEST");

  const [historyModalTopic, setHistoryModalTopic] = useState<RevisionTopicItem | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Filter & Search Logic
  const filteredTopics = useMemo(() => {
    return topics
      .filter((t) => {
        // Search query
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const matchTitle = t.title.toLowerCase().includes(q);
          const matchNotes = t.notes?.toLowerCase().includes(q) || false;
          const matchSubject = t.subject.toLowerCase().includes(q);
          if (!matchTitle && !matchNotes && !matchSubject) return false;
        }

        // Subject filter
        if (selectedSubject !== "ALL" && t.subject !== selectedSubject) {
          return false;
        }

        // Status filter
        if (selectedStatus !== "ALL" && t.status !== selectedStatus) {
          return false;
        }

        // Difficulty filter
        if (selectedDifficulty !== "ALL" && t.difficulty !== selectedDifficulty) {
          return false;
        }

        return true;
      })
      .sort((a, b) => {
        if (sortBy === "NEWEST") {
          return new Date(b.studyDate).getTime() - new Date(a.studyDate).getTime();
        }
        if (sortBy === "OLDEST") {
          return new Date(a.studyDate).getTime() - new Date(b.studyDate).getTime();
        }
        if (sortBy === "TITLE") {
          return a.title.localeCompare(b.title);
        }
        if (sortBy === "NEXT_DUE") {
          return new Date(a.nextRevisionDate).getTime() - new Date(b.nextRevisionDate).getTime();
        }
        return 0;
      });
  }, [topics, searchQuery, selectedSubject, selectedStatus, selectedDifficulty, sortBy]);

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this topic and its revision history?")) return;
    setDeletingId(id);
    try {
      await onDeleteTopic(id);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-4">
      <Card className="border-border/80 bg-card/60">
        <CardHeader>
          <CardTitle className="text-xl font-bold flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-amber-400" />
            All Study Topics & Revision History
          </CardTitle>
          <CardDescription>
            Search, filter, and view the complete revision timeline for all recorded study topics.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          {/* Controls Bar */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {/* Search Input */}
            <div className="relative lg:col-span-2">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by topic title, subject, notes..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 bg-background/50"
              />
            </div>

            {/* Subject Filter */}
            <Select value={selectedSubject} onValueChange={setSelectedSubject}>
              <SelectTrigger className="bg-background/50">
                <SelectValue placeholder="Subject" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Subjects</SelectItem>
                <SelectItem value="Mathematics">Mathematics</SelectItem>
                <SelectItem value="Reasoning">Reasoning</SelectItem>
                <SelectItem value="English">English</SelectItem>
                <SelectItem value="General Intelligence">General Intelligence</SelectItem>
                <SelectItem value="General Awareness">General Awareness</SelectItem>
                <SelectItem value="Other">Other</SelectItem>
              </SelectContent>
            </Select>

            {/* Status Filter */}
            <Select value={selectedStatus} onValueChange={setSelectedStatus}>
              <SelectTrigger className="bg-background/50">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Statuses</SelectItem>
                <SelectItem value="DUE_TODAY">Due Today</SelectItem>
                <SelectItem value="OVERDUE">Overdue</SelectItem>
                <SelectItem value="NOT_DUE">Not Due</SelectItem>
                <SelectItem value="COMPLETED">Completed</SelectItem>
                <SelectItem value="SNOOZED">Snoozed</SelectItem>
              </SelectContent>
            </Select>

            {/* Sort Order */}
            <Select value={sortBy} onValueChange={(val: any) => setSortBy(val)}>
              <SelectTrigger className="bg-background/50">
                <SelectValue placeholder="Sort By" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="NEWEST">Newest Study Date</SelectItem>
                <SelectItem value="OLDEST">Oldest Study Date</SelectItem>
                <SelectItem value="NEXT_DUE">Next Revision Due</SelectItem>
                <SelectItem value="TITLE">Title (A-Z)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Results Count */}
          <div className="text-xs text-muted-foreground flex items-center justify-between pt-1">
            <span>
              Showing {filteredTopics.length} of {topics.length} topics
            </span>
          </div>

          {/* Topics List */}
          {filteredTopics.length === 0 ? (
            <div className="text-center py-10 border border-dashed border-border/60 rounded-xl bg-card/30 text-muted-foreground">
              <p className="text-sm font-semibold">No topics match your filters.</p>
              <p className="text-xs mt-1">Try clearing your search query or changing filters.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredTopics.map((topic) => {
                const formattedStudyDate = format(new Date(topic.studyDate), "MMM d, yyyy");
                const formattedNextDue = format(new Date(topic.nextRevisionDate), "MMM d, yyyy");

                return (
                  <div
                    key={topic.id}
                    className="p-4 rounded-xl border border-border/60 bg-card/40 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 transition-all hover:bg-card/70"
                  >
                    <div className="space-y-1.5 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-base text-foreground">{topic.title}</span>
                        <Badge variant="outline" className="text-xs font-normal">
                          {topic.subject}
                        </Badge>
                        <Badge
                          variant="secondary"
                          className={`text-[11px] ${
                            topic.status === "COMPLETED"
                              ? "text-emerald-400 bg-emerald-500/10"
                              : topic.status === "OVERDUE"
                              ? "text-rose-400 bg-rose-500/10"
                              : topic.status === "DUE_TODAY"
                              ? "text-amber-400 bg-amber-500/10"
                              : "text-sky-400 bg-sky-500/10"
                          }`}
                        >
                          {topic.status.replace("_", " ")}
                        </Badge>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                        <span>Studied: {formattedStudyDate} (Day {topic.dayNumber})</span>
                        <span>Revision: {topic.currentStep} / 7</span>
                        <span>Next due: {formattedNextDue}</span>
                        {topic.fileName && (
                          <span className="text-sky-400 font-medium">📎 {topic.fileName}</span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <Button
                        size="sm"
                        variant="outline"
                        className="text-xs gap-1"
                        onClick={() => setHistoryModalTopic(topic)}
                      >
                        <Eye className="h-3.5 w-3.5" />
                        History
                      </Button>

                      {topic.status !== "COMPLETED" && (
                        <Button
                          size="sm"
                          variant="secondary"
                          className="text-xs gap-1"
                          onClick={() => onStartRevision(topic)}
                        >
                          <RotateCcw className="h-3.5 w-3.5 text-primary" />
                          Revise
                        </Button>
                      )}

                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-8 w-8 text-muted-foreground hover:text-destructive p-0"
                        disabled={deletingId === topic.id}
                        onClick={() => handleDelete(topic.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* History Inspection Modal */}
      <Dialog open={!!historyModalTopic} onOpenChange={(open) => !open && setHistoryModalTopic(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-amber-400" />
              Topic Revision History
            </DialogTitle>
            <DialogDescription>
              Topic: <strong className="text-foreground">{historyModalTopic?.title}</strong> ({historyModalTopic?.subject})
            </DialogDescription>
          </DialogHeader>

          {historyModalTopic && (
            <div className="space-y-4 py-3">
              <div className="p-3 rounded-lg bg-background/50 border border-border/40 text-xs space-y-1">
                <div>Original Study Date: <strong>{format(new Date(historyModalTopic.studyDate), "PPP")}</strong></div>
                <div>Program Day: <strong>Day {historyModalTopic.dayNumber}</strong></div>
                {historyModalTopic.notes && <div>Notes: "{historyModalTopic.notes}"</div>}
                {historyModalTopic.fileName && <div>Attached file: {historyModalTopic.fileName}</div>}
              </div>

              <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                7-Step Repetition Schedule
              </h4>

              <div className="space-y-2">
                {[1, 2, 3, 4, 5, 6, 7].map((step) => {
                  const log = historyModalTopic.revisionLogs?.find((l) => l.revisionStep === step);
                  const isDone = step <= historyModalTopic.currentStep;

                  return (
                    <div
                      key={step}
                      className={`p-3 rounded-lg border flex items-center justify-between text-xs ${
                        isDone
                          ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
                          : "bg-card/40 border-border/40 text-muted-foreground"
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        {isDone ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                        ) : (
                          <Clock className="h-4 w-4 text-muted-foreground/60 shrink-0" />
                        )}
                        <span className="font-bold">Revision {step} of 7</span>
                      </div>

                      <div className="text-right">
                        {log ? (
                          <div>
                            <span className="block font-semibold">Completed: {format(new Date(log.completedAt), "MMM d, yyyy")}</span>
                            {log.retention && <span className="text-[10px] opacity-80">Retention: {log.retention}</span>}
                          </div>
                        ) : (
                          <span className="text-[11px]">Pending</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
