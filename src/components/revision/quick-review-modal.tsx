"use client";

import { useState } from "react";
import { format } from "date-fns";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  BookOpen,
  CheckCircle2,
  Clock,
  Download,
  FileText,
  Sparkles,
  ExternalLink,
} from "lucide-react";
import { RevisionTopicItem } from "./todays-revision-list";

export interface QuickReviewModalProps {
  topic: RevisionTopicItem | null;
  onClose: () => void;
  onMarkRevised: (id: string, retention?: string) => Promise<void>;
}

const RETENTION_OPTIONS = [
  { key: "EASY", label: "Easy", icon: "😃", color: "text-emerald-400 border-emerald-500/30 bg-emerald-500/10" },
  { key: "GOOD", label: "Good", icon: "🙂", color: "text-sky-400 border-sky-500/30 bg-sky-500/10" },
  { key: "PARTIAL", label: "Partial", icon: "😐", color: "text-amber-400 border-amber-500/30 bg-amber-500/10" },
  { key: "FORGOT", label: "Forgot", icon: "😟", color: "text-rose-400 border-rose-500/30 bg-rose-500/10" },
];

export function QuickReviewModal({
  topic,
  onClose,
  onMarkRevised,
}: QuickReviewModalProps) {
  const [selectedRetention, setSelectedRetention] = useState<string>("GOOD");
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!topic) return null;

  const handleConfirm = async () => {
    setIsSubmitting(true);
    try {
      await onMarkRevised(topic.id, selectedRetention);
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  const isPdf = topic.filePath?.endsWith(".pdf") || topic.fileType?.includes("pdf");
  const isImage = topic.fileType?.startsWith("image/") || /\.(jpg|jpeg|png|webp|gif)$/i.test(topic.filePath || "");

  return (
    <Dialog open={!!topic} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl">
            <Sparkles className="h-5 w-5 text-amber-400" />
            Quick Review: {topic.title}
          </DialogTitle>
          <DialogDescription asChild>
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Badge variant="outline">{topic.subject}</Badge>
              <span>·</span>
              <span>Studied {format(new Date(topic.studyDate), "MMM d, yyyy")} (Day {topic.dayNumber})</span>
            </div>
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5 py-3">
          {/* Notes */}
          {topic.notes && (
            <div className="space-y-1.5">
              <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                <BookOpen className="h-3.5 w-3.5 text-primary" />
                Study Notes & Key Formulas
              </h4>
              <div className="p-3.5 rounded-xl bg-card/60 border border-border/60 text-sm whitespace-pre-wrap leading-relaxed">
                {topic.notes}
              </div>
            </div>
          )}

          {/* Attached Material Preview */}
          {topic.filePath && (
            <div className="space-y-2">
              <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <FileText className="h-3.5 w-3.5 text-sky-400" />
                  Attached Material ({topic.fileName})
                </span>
                <a
                  href={topic.filePath}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary hover:underline flex items-center gap-1 text-xs font-normal"
                >
                  <Download className="h-3.5 w-3.5" /> Download
                </a>
              </h4>

              {/* Preview Box */}
              <div className="rounded-xl border border-border/60 overflow-hidden bg-background/50 max-h-72">
                {isPdf ? (
                  <iframe
                    src={topic.filePath}
                    className="w-full h-72 border-none"
                    title="PDF Preview"
                  />
                ) : isImage ? (
                  <div className="p-2 flex justify-center bg-black/20">
                    <img
                      src={topic.filePath}
                      alt={topic.fileName || "Study Material"}
                      className="max-h-64 object-contain rounded"
                    />
                  </div>
                ) : (
                  <div className="p-6 text-center text-xs text-muted-foreground">
                    <FileText className="h-8 w-8 mx-auto mb-2 text-muted-foreground/60" />
                    <span>Document preview not available inline.</span>
                    <a
                      href={topic.filePath}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2 inline-flex items-center gap-1 text-primary hover:underline font-semibold block"
                    >
                      <ExternalLink className="h-3.5 w-3.5" /> Download / Open File
                    </a>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Retention Rating Selector */}
          <div className="space-y-2 pt-2 border-t border-border/40">
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block">
              How well did you remember this topic?
            </label>
            <div className="grid grid-cols-4 gap-2">
              {RETENTION_OPTIONS.map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setSelectedRetention(opt.key)}
                  className={`flex flex-col items-center justify-center p-3 rounded-xl border transition-all text-xs font-medium ${
                    selectedRetention === opt.key
                      ? `${opt.color} ring-2 ring-primary/40 font-bold scale-[1.02]`
                      : "bg-card/40 border-border/40 text-muted-foreground hover:bg-card"
                  }`}
                >
                  <span className="text-2xl mb-1">{opt.icon}</span>
                  <span>{opt.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Complete Action Button */}
          <Button
            onClick={handleConfirm}
            disabled={isSubmitting}
            className="w-full py-5 font-semibold bg-emerald-600 hover:bg-emerald-700 text-white gap-2"
          >
            <CheckCircle2 className="h-4 w-4" />
            Complete Revision & Schedule Next Step
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
