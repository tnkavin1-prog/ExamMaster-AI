"use client";

import { useState } from "react";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Upload, FileText, CheckCircle2, Loader2, Plus, Sparkles, X } from "lucide-react";
import { createStudyTopic, CreateStudyTopicInput } from "@/server/actions/revision-topics";
import { calculateDayNumber } from "@/lib/spaced-repetition/topic-scheduler";

const SUBJECTS = [
  "Mathematics",
  "Reasoning",
  "English",
  "General Intelligence",
  "General Awareness",
  "Other",
];

export interface AddTopicFormProps {
  programStartDate?: string;
  onSuccess?: () => void;
}

export function AddTopicForm({ programStartDate, onSuccess }: AddTopicFormProps) {
  const todayStr = format(new Date(), "yyyy-MM-dd");

  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState("Mathematics");
  const [studyDate, setStudyDate] = useState(todayStr);
  const [dayNumber, setDayNumber] = useState<number>(() => {
    return calculateDayNumber(
      new Date(),
      programStartDate ? new Date(programStartDate) : new Date()
    );
  });
  const [notes, setNotes] = useState("");
  const [difficulty, setDifficulty] = useState<"EASY" | "MEDIUM" | "HARD">("MEDIUM");

  // File upload state
  const [uploading, setUploading] = useState(false);
  const [uploadedFile, setUploadedFile] = useState<{
    filePath: string;
    fileName: string;
    fileSize: number;
    fileType: string;
  } | null>(null);

  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Recalculate day number if study date changes manually
  const handleDateChange = (newDateStr: string) => {
    setStudyDate(newDateStr);
    if (newDateStr) {
      const parsed = new Date(newDateStr);
      if (!isNaN(parsed.getTime())) {
        const calculated = calculateDayNumber(
          parsed,
          programStartDate ? new Date(programStartDate) : parsed
        );
        setDayNumber(calculated);
      }
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setError(null);

    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch("/api/revision/upload", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "File upload failed");
      }

      setUploadedFile({
        filePath: data.filePath,
        fileName: data.fileName,
        fileSize: data.fileSize,
        fileType: data.fileType,
      });
    } catch (err: any) {
      setError(err.message || "Failed to upload file");
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError("Please enter a topic title");
      return;
    }

    setLoading(true);
    setError(null);
    setSuccessMsg(null);

    try {
      const payload: CreateStudyTopicInput = {
        title: title.trim(),
        subject,
        studyDate,
        dayNumber: Number(dayNumber) || 1,
        notes: notes.trim() || undefined,
        difficulty,
        filePath: uploadedFile?.filePath,
        fileName: uploadedFile?.fileName,
        fileSize: uploadedFile?.fileSize,
        fileType: uploadedFile?.fileType,
      };

      const res = await createStudyTopic(payload);
      if (!res.success) {
        throw new Error(res.error || "Failed to save topic");
      }

      setSuccessMsg(`Topic "${title}" added successfully! Revision 1 scheduled for tomorrow.`);
      setTitle("");
      setNotes("");
      setUploadedFile(null);
      if (onSuccess) onSuccess();
    } catch (err: any) {
      setError(err.message || "An error occurred");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="max-w-2xl mx-auto border-border/80 bg-card/60 shadow-lg">
      <CardHeader>
        <CardTitle className="text-xl font-bold flex items-center gap-2">
          <Plus className="h-5 w-5 text-primary" />
          Add Study Topic
        </CardTitle>
        <CardDescription>
          Record what you studied today. The Spaced Repetition engine will automatically calculate your 7 revision dates (+1d, +3d, +7d, +14d, +30d, +60d, +90d).
        </CardDescription>
      </CardHeader>

      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-5">
          {error && (
            <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/30 text-destructive text-sm">
              {error}
            </div>
          )}

          {successMsg && (
            <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-sm flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              {successMsg}
            </div>
          )}

          {/* Title */}
          <div className="space-y-2">
            <Label htmlFor="title" className="font-medium text-sm">
              Topic Title <span className="text-destructive">*</span>
            </Label>
            <Input
              id="title"
              placeholder="e.g. Approximation, HCF & LCM, Active & Passive Voice"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              className="bg-background/50"
            />
          </div>

          {/* Subject & Difficulty */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="subject" className="font-medium text-sm">
                Subject <span className="text-destructive">*</span>
              </Label>
              <Select value={subject} onValueChange={setSubject}>
                <SelectTrigger id="subject" className="bg-background/50">
                  <SelectValue placeholder="Select subject" />
                </SelectTrigger>
                <SelectContent>
                  {SUBJECTS.map((s) => (
                    <SelectItem key={s} value={s}>
                      {s}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="difficulty" className="font-medium text-sm">
                Priority / Difficulty
              </Label>
              <Select
                value={difficulty}
                onValueChange={(val: any) => setDifficulty(val)}
              >
                <SelectTrigger id="difficulty" className="bg-background/50">
                  <SelectValue placeholder="Select difficulty" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="EASY">Easy</SelectItem>
                  <SelectItem value="MEDIUM">Medium (Default)</SelectItem>
                  <SelectItem value="HARD">Hard (High Priority)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Study Date & Day Number */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="studyDate" className="font-medium text-sm">
                Study Date
              </Label>
              <Input
                id="studyDate"
                type="date"
                value={studyDate}
                onChange={(e) => handleDateChange(e.target.value)}
                className="bg-background/50"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="dayNumber" className="font-medium text-sm">
                Program Study Day Number
              </Label>
              <Input
                id="dayNumber"
                type="number"
                min={1}
                max={90}
                value={dayNumber}
                onChange={(e) => setDayNumber(parseInt(e.target.value) || 1)}
                className="bg-background/50"
              />
            </div>
          </div>

          {/* Notes */}
          <div className="space-y-2">
            <Label htmlFor="notes" className="font-medium text-sm">
              Study Notes / Formulas (Optional)
            </Label>
            <Textarea
              id="notes"
              rows={3}
              placeholder="Key concepts, important formulas, rules, memory tricks..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="bg-background/50 resize-y"
            />
          </div>

          {/* File Upload */}
          <div className="space-y-2">
            <Label className="font-medium text-sm">
              Upload Study Material (PDF, DOCX, PPTX, XLSX, TXT, Images)
            </Label>
            {uploadedFile ? (
              <div className="flex items-center justify-between p-3 rounded-lg border border-primary/30 bg-primary/5">
                <div className="flex items-center gap-2 truncate">
                  <FileText className="h-5 w-5 text-primary shrink-0" />
                  <span className="text-sm font-medium truncate">{uploadedFile.fileName}</span>
                  <span className="text-xs text-muted-foreground">
                    ({(uploadedFile.fileSize / 1024).toFixed(1)} KB)
                  </span>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 text-muted-foreground hover:text-destructive"
                  onClick={() => setUploadedFile(null)}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            ) : (
              <div className="relative flex flex-col items-center justify-center p-6 border-2 border-dashed border-border/60 rounded-xl bg-background/30 hover:border-primary/50 transition-all text-center">
                <Upload className="h-8 w-8 text-muted-foreground mb-2" />
                <p className="text-xs font-medium">
                  {uploading ? "Uploading file..." : "Click or drag file to attach study material"}
                </p>
                <p className="text-[11px] text-muted-foreground mt-1">
                  Supported formats: PDF, DOCX, PPTX, XLSX, TXT, JPG, PNG (Max 50MB)
                </p>
                <input
                  type="file"
                  onChange={handleFileUpload}
                  disabled={uploading}
                  accept=".pdf,.docx,.doc,.pptx,.ppt,.xlsx,.xls,.txt,.jpg,.jpeg,.png,.webp"
                  className="absolute inset-0 opacity-0 cursor-pointer"
                />
              </div>
            )}
          </div>

          {/* Submit */}
          <Button
            type="submit"
            disabled={loading || uploading}
            className="w-full font-semibold gap-2 py-5"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Saving Topic...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" /> Add Topic & Schedule Revisions
              </>
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
