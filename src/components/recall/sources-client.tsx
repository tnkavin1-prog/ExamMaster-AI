"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { UploadCloud, Trash2, FileText, RefreshCw, Sparkles, Loader2, CheckCircle2, AlertTriangle, Clock } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  importSource,
  getSources,
  deleteSource,
  reprocessSource,
  analyzeSource,
  type SourceRow,
} from "@/server/actions/reasoning-recall";

const STATUS_STYLES: Record<string, { label: string; className: string; icon?: "spin" | "ok" | "warn" }> = {
  PENDING: { label: "Queued", className: "bg-amber-500/15 text-amber-400 ring-amber-400/30", icon: "spin" },
  PROCESSING: { label: "Processing", className: "bg-sky-500/15 text-sky-400 ring-sky-400/30", icon: "spin" },
  COMPLETED: { label: "Processed", className: "bg-emerald-500/15 text-emerald-400 ring-emerald-400/30", icon: "ok" },
  PARTIALLY_PROCESSED: { label: "Partial", className: "bg-amber-500/15 text-amber-400 ring-amber-400/30", icon: "warn" },
  FAILED: { label: "Failed", className: "bg-red-500/15 text-red-400 ring-red-400/30", icon: "warn" },
};

export function SourcesClient({ initial, subjects }: { initial: SourceRow[]; subjects: string[] }) {
  const [sources, setSources] = useState<SourceRow[]>(initial);
  const [uploading, setUploading] = useState(false);
  const [name, setName] = useState("");
  const [day, setDay] = useState("1");
  const [subject, setSubject] = useState("");
  const [exam, setExam] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [workingId, setWorkingId] = useState<string | null>(null);
  const busy = sources.some((s) => s.status === "PENDING" || s.status === "PROCESSING");
  const busyRef = useRef(busy);
  busyRef.current = busy;

  const refresh = useCallback(async () => {
    const res = await getSources();
    if (res.ok) setSources(res.data ?? []);
  }, []);

  useEffect(() => {
    if (!busyRef.current) return;
    const t = setInterval(() => {
      void refresh();
    }, 2500);
    return () => clearInterval(t);
  }, [refresh]);

  const onUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      toast.error("Choose a file first.");
      return;
    }
    setUploading(true);
    const fd = new FormData();
    fd.set("file", file);
    fd.set("name", name.trim() || "Day " + day);
    fd.set("day", day);
    if (subject) fd.set("subject", subject);
    if (exam.trim()) fd.set("exam", exam.trim());
    try {
      const res = await importSource(fd);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success("Uploaded — processing started.");
      setFile(null);
      await refresh();
    } finally {
      setUploading(false);
    }
  };

  const onDelete = async (id: string) => {
    setWorkingId(id);
    try {
      const res = await deleteSource(id);
      if (!res.ok) toast.error(res.error);
      else {
        toast.success("Source deleted.");
        await refresh();
      }
    } finally {
      setWorkingId(null);
    }
  };

  const onReprocess = async (id: string) => {
    setWorkingId(id);
    try {
      const res = await reprocessSource(id);
      if (!res.ok) toast.error(res.error);
      else toast.success("Re-processing started.");
      await refresh();
    } finally {
      setWorkingId(null);
    }
  };

  const onAnalyze = async (id: string) => {
    setWorkingId(id);
    try {
      const res = await analyzeSource(id);
      if (!res.ok) toast.error(res.error);
      else toast.success("AI enrichment started — this runs in the background.");
    } finally {
      setWorkingId(null);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      {/* Upload */}
      <Card className="h-fit lg:col-span-1">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <UploadCloud className="h-5 w-5 text-primary" /> Import a question set
          </CardTitle>
          <CardDescription>
            PDF, DOCX or TXT — answers and explanations are auto-detected. The pipeline dedupes against
            your whole bank, links related questions, and schedules them.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={onUpload} className="space-y-4">
            <div className="space-y-2">
              <Label>File</Label>
              <Input
                type="file"
                accept=".pdf,.docx,.txt"
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                required
              />
              {file && (
                <p className="text-xs text-muted-foreground">
                  {file.name} · {(file.size / 1024).toFixed(0)} KB
                </p>
              )}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Set name</Label>
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={`Day ${day}`}
                />
              </div>
              <div className="space-y-2">
                <Label>Day number</Label>
                <Input
                  type="number"
                  min={1}
                  max={9999}
                  value={day}
                  onChange={(e) => setDay(e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Subject (optional)</Label>
              <Select value={subject === "" ? "NONE" : subject} onValueChange={(v) => setSubject(v === "NONE" ? "" : v)}>
                <SelectTrigger>
                  <SelectValue placeholder="No subject" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="NONE">No subject</SelectItem>
                  {subjects.map((s) => (
                    <SelectItem key={s} value={s}>
                      {s}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Exam / category (optional)</Label>
              <Input
                value={exam}
                onChange={(e) => setExam(e.target.value)}
                placeholder="e.g. SSC CGL"
                maxLength={60}
              />
            </div>
            <Button type="submit" disabled={uploading} className="w-full">
              {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <UploadCloud className="h-4 w-4" />}
              {uploading ? "Uploading…" : "Import"}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Source list */}
      <div className="space-y-4 lg:col-span-2">
        {busy && (
          <div className="flex items-center gap-3 rounded-2xl border border-sky-400/20 bg-sky-500/10 px-4 py-3 text-sm text-sky-300">
            <Loader2 className="h-4 w-4 animate-spin" />
            Processing sources — this page refreshes automatically.
          </div>
        )}

        {sources.length === 0 && (
          <Card>
            <CardContent className="flex flex-col items-center justify-center gap-3 py-16 text-center">
              <FileText className="h-10 w-10 text-muted-foreground/40" />
              <p className="text-sm text-muted-foreground">
                No sources yet. Upload your first daily question set to build your recall bank.
              </p>
            </CardContent>
          </Card>
        )}

        {sources.map((s) => {
          const st = STATUS_STYLES[s.status] ?? STATUS_STYLES.PENDING;
          const processing = s.status === "PENDING" || s.status === "PROCESSING";
          return (
            <Card key={s.id}>
              <CardHeader className="pb-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <CardTitle className="text-base">
                      Day {s.cohortDay} — {s.name}
                    </CardTitle>
                    <CardDescription className="mt-0.5">
                      {s.filename} · {s.fileType} · uploaded{" "}
                      {new Date(s.uploadedAt).toLocaleDateString("en-US", {
                        day: "numeric",
                        month: "short",
                      })}
                      {s.subject && <> · {s.subject}</>}
                      {s.exam && <> · {s.exam}</>}
                    </CardDescription>
                  </div>
                  <Badge className={st.className}>
                    {st.icon === "spin" && <Loader2 className="mr-1 h-3 w-3 animate-spin" />}
                    {st.icon === "ok" && <CheckCircle2 className="mr-1 h-3 w-3" />}
                    {st.icon === "warn" && <AlertTriangle className="mr-1 h-3 w-3" />}
                    {st.label}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                {processing && s.progressNote && (
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Clock className="h-4 w-4" /> {s.progressNote}
                  </div>
                )}
                {s.status === "FAILED" && (
                  <p className="rounded-xl border border-red-400/20 bg-red-500/10 px-3 py-2 text-sm text-red-300">
                    {s.errorMessage ?? "Processing failed."}
                  </p>
                )}
                {s.status === "PARTIALLY_PROCESSED" && (
                  <p className="rounded-xl border border-amber-400/20 bg-amber-500/10 px-3 py-2 text-sm text-amber-300">
                    {s.errorMessage ?? `${s.parseErrorCount} line(s) could not be parsed.`}
                  </p>
                )}
                <div className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
                  <div className="rounded-xl bg-white/5 px-3 py-2">
                    <p className="text-lg font-semibold">{s.questionCount}</p>
                    <p className="text-xs text-muted-foreground">Detected</p>
                  </div>
                  <div className="rounded-xl bg-white/5 px-3 py-2">
                    <p className="text-lg font-semibold text-emerald-400">{s.uniqueCount}</p>
                    <p className="text-xs text-muted-foreground">New to bank</p>
                  </div>
                  <div className="rounded-xl bg-white/5 px-3 py-2">
                    <p className="text-lg font-semibold text-amber-400">{s.duplicateCount}</p>
                    <p className="text-xs text-muted-foreground">Duplicates</p>
                  </div>
                  <div className="rounded-xl bg-white/5 px-3 py-2">
                    <p className="text-lg font-semibold text-sky-400">{s.relatedCount}</p>
                    <p className="text-xs text-muted-foreground">Related</p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={!!workingId || processing}
                    onClick={() => onReprocess(s.id)}
                  >
                    {workingId === s.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
                    Reprocess
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={!!workingId || processing || s.analyzed}
                    onClick={() => onAnalyze(s.id)}
                    title="Classify topic/difficulty with Gemini (optional)"
                  >
                    {workingId === s.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                    {s.analyzed ? "AI analyzed" : "AI enrich"}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="ml-auto text-red-400 hover:text-red-300"
                    disabled={!!workingId}
                    onClick={() => onDelete(s.id)}
                  >
                    <Trash2 className="h-4 w-4" /> Delete
                  </Button>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}