"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Loader2,
  RefreshCw,
  CheckCircle2,
  XCircle,
  ArrowRight,
  Scissors,
  Sparkles,
  ShieldCheck,
  Pencil,
  Flag,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import {
  getReviewQueues,
  verifyReviewQuestion,
  editReviewQuestion,
  rejectReviewQuestion,
  splitReviewQuestion,
  regenerateQuestionOptions,
  runVerification,
  resolveSourceConflict,
  getReviewQueue,
  submitReviewAnswer,
  type ReviewQueueItem,
} from "@/server/actions/reasoning-recall";

const QUEUE_TABS = [
  { id: "needsReview", label: "Needs Review" },
  { id: "conflicts", label: "Conflicts" },
  { id: "rejected", label: "Rejected" },
  { id: "selfTest", label: "Test yourself" },
] as const;

/** Max source verification passes running concurrently. */
const VERIFICATION_SOURCE_CONCURRENCY = 3;

type QueueTab = (typeof QUEUE_TABS)[number]["id"];

const SELF_KINDS = [
  { id: "due", label: "Due now" },
  { id: "weak", label: "Weak" },
  { id: "unseen", label: "Unseen" },
  { id: "recentlyWrong", label: "Recently wrong" },
] as const;

interface SelfItem {
  id: string;
  text: string;
  options: string[];
  difficulty: string;
  topic: string | null;
  correctAnswerIndex: number | null;
}

interface EditingState {
  questionId: string;
  originalText: string;
  options: string[];
  correctAnswerIndex: number | null;
  topic: string;
  explanation: string;
}

const STATUS_BADGE: Record<string, { label: string; className: string }> = {
  NEEDS_REVIEW: { label: "Needs review", className: "bg-amber-500/15 text-amber-400 ring-amber-400/30" },
  NEEDS_VERIFICATION: { label: "Needs verification", className: "bg-sky-500/15 text-sky-400 ring-sky-400/30" },
  REJECTED: { label: "Rejected", className: "bg-red-500/15 text-red-400 ring-red-400/30" },
  VERIFIED: { label: "Verified", className: "bg-emerald-500/15 text-emerald-400 ring-emerald-400/30" },
};

export function ReviewClient() {
  const [tab, setTab] = useState<QueueTab>("needsReview");
  const [queues, setQueues] = useState<{
    needsReview: ReviewQueueItem[];
    needsVerification: ReviewQueueItem[];
    rejected: ReviewQueueItem[];
    conflicts: ReviewQueueItem[];
  }>({ needsReview: [], needsVerification: [], rejected: [], conflicts: [] });
  const [loading, setLoading] = useState(false);
  const [workingId, setWorkingId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<EditingState | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [selfKind, setSelfKind] = useState<(typeof SELF_KINDS)[number]["id"]>("due");
  const [selfItems, setSelfItems] = useState<SelfItem[]>([]);
  const [selfLoading, setSelfLoading] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [answers, setAnswers] = useState<Record<string, { selectedIndex: number; isCorrect: boolean | null; correctIndex: number | null }>>({});
  const startRef = useRef(Date.now());

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getReviewQueues();
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      setQueues(res.data!);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const loadSelf = async (kind: (typeof SELF_KINDS)[number]["id"]) => {
    setSelfLoading(true);
    setAnswers({});
    try {
      const res = await getReviewQueue({ kind, count: 25 });
      if (!res.ok) {
        toast.error(res.error);
        setSelfItems([]);
        return;
      }
      setSelfItems(res.data ?? []);
      startRef.current = Date.now();
    } finally {
      setSelfLoading(false);
    }
  };

  const run = async (fn: () => Promise<{ ok: boolean; error?: string }>, successMsg: string, id: string) => {
    setWorkingId(id);
    try {
      const res = await fn();
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success(successMsg);
      await refresh();
    } finally {
      setWorkingId(null);
    }
  };

  const onVerify = (id: string) =>
    void run(() => verifyReviewQuestion(id), "Verified", id);

  const onRegenerate = (id: string) =>
    void run(() => regenerateQuestionOptions(id), "Options regenerated", id);

  const onSplit = (id: string) =>
    void run(() => splitReviewQuestion(id), "Split into atomic questions", id);

  const onReject = (id: string) => {
    void run(() => rejectReviewQuestion({ kind: "reject", questionId: id, reason: rejectReason || undefined }), "Rejected", id);
    setRejectReason("");
    setRejectingId(null);
  };

  const onRunVerification = async () => {
    const sourceIds = [...new Set(queues.needsVerification.flatMap((q) => q.sources.map((s) => s.sourceId)))];
    if (sourceIds.length === 0) {
      toast.error("No questions awaiting verification.");
      return;
    }
    setVerifying(true);
    try {
      let processed = 0;
      let next = 0;
      await Promise.all(
        Array.from(
          { length: Math.min(VERIFICATION_SOURCE_CONCURRENCY, sourceIds.length) },
          async () => {
            while (next < sourceIds.length) {
              const sourceId = sourceIds[next++];
              const res = await runVerification({ sourceId });
              if (!res.ok) {
                toast.error(res.error);
                continue;
              }
              processed += res.data?.processed ?? 0;
            }
          },
        ),
      );
      toast.success(`Verification run finished — ${processed} question(s) processed.`);
      await refresh();
    } finally {
      setVerifying(false);
    }
  };

  const beginEdit = (q: ReviewQueueItem) => {
    setEditingId(q.questionId);
    setEditForm({
      questionId: q.questionId,
      originalText: q.text,
      options: q.options,
      correctAnswerIndex: q.correctAnswerIndex,
      topic: q.topic ?? "",
      explanation: "",
    });
  };

  const saveEdit = async () => {
    if (!editForm) return;
    setWorkingId(editForm.questionId);
    try {
      const res = await editReviewQuestion({
        kind: "edit",
        questionId: editForm.questionId,
        originalText: editForm.originalText,
        options: editForm.options,
        correctAnswerIndex: editForm.correctAnswerIndex,
        topic: editForm.topic || undefined,
      });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success("Changes saved — question verified.");
      setEditingId(null);
      setEditForm(null);
      await refresh();
    } finally {
      setWorkingId(null);
    }
  };

  const answerSelf = async (item: SelfItem, selectedIndex: number) => {
    if (answers[item.id]) return;
    setWorkingId(item.id);
    try {
      const res = await submitReviewAnswer({ questionId: item.id, selectedIndex, responseTimeMs: Date.now() - startRef.current });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      setAnswers((prev) => ({
        ...prev,
        [item.id]: { selectedIndex, isCorrect: res.data!.isCorrect, correctIndex: res.data!.correctIndex },
      }));
    } finally {
      setWorkingId(null);
    }
  };

  const current: ReviewQueueItem[] =
    tab === "needsReview"
      ? queues.needsReview
      : tab === "conflicts"
        ? queues.conflicts
        : queues.rejected;

  const renderQueueItem = (q: ReviewQueueItem) => {
    const status = STATUS_BADGE[q.verificationStatus];
    const conflict = q.sources.find((s) => s.conflictStatus === "CONFLICT");
    const conflictInfo = conflict?.conflictInfo as { sourceAnswerIndex?: number; existingAnswerIndex?: number; reason?: string } | undefined;

    if (editingId === q.questionId && editForm) {
      return (
        <Card key={q.questionId} className="border-primary/40">
          <CardContent className="space-y-3 pt-6">
            <p className="text-sm font-medium">Editing — changes mark the question VERIFIED</p>
            <Textarea
              value={editForm.originalText}
              onChange={(e) => setEditForm({ ...editForm, originalText: e.target.value })}
              rows={4}
            />
            <div className="grid gap-2 sm:grid-cols-2">
              {editForm.options.map((opt, i) => (
                <div key={i} className="flex items-center gap-2">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-white/10 text-xs font-semibold">
                    {String.fromCharCode(65 + i)}
                  </span>
                  <Input value={opt} onChange={(e) => setEditForm({ ...editForm, options: editForm.options.map((o, j) => (j === i ? e.target.value : o)) })} />
                </div>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground">Correct answer</p>
                <Select
                  value={String(editForm.correctAnswerIndex ?? -1)}
                  onValueChange={(v) => setEditForm({ ...editForm, correctAnswerIndex: v === "-1" ? null : Number(v) })}
                >
                  <SelectTrigger className="w-44">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="-1">No answer</SelectItem>
                    {editForm.options.map((_, i) => (
                      <SelectItem key={i} value={String(i)}>
                        {String.fromCharCode(65 + i)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex-1 space-y-1">
                <p className="text-xs text-muted-foreground">Topic</p>
                <Input value={editForm.topic} onChange={(e) => setEditForm({ ...editForm, topic: e.target.value })} placeholder="e.g. Syllogism" />
              </div>
            </div>
            <div className="flex gap-2">
              <Button size="sm" disabled={workingId !== null} onClick={() => void saveEdit()}>
                {workingId ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                Save
              </Button>
              <Button size="sm" variant="outline" onClick={() => { setEditingId(null); setEditForm(null); }}>
                Cancel
              </Button>
            </div>
          </CardContent>
        </Card>
      );
    }

    return (
      <Card key={q.questionId}>
        <CardContent className="space-y-3 pt-6">
          <div className="flex flex-wrap items-center gap-2">
            {status && <Badge className={status.className}>{status.label}</Badge>}
            {q.difficulty && <Badge variant="outline">{q.difficulty}</Badge>}
            {q.topic && <Badge variant="outline">{q.topic}</Badge>}
          </div>
          <p className="text-sm font-medium leading-relaxed">{q.text}</p>

          {conflict && conflictInfo && (
            <div className="rounded-xl border border-amber-400/30 bg-amber-500/10 px-4 py-3 text-xs leading-relaxed text-amber-300">
              Source answer conflict — source says{" "}
              <span className="font-semibold">{conflictInfo.sourceAnswerIndex != null ? String.fromCharCode(65 + conflictInfo.sourceAnswerIndex) : "?"}</span>
              , verified twin is{" "}
              <span className="font-semibold">{conflictInfo.existingAnswerIndex != null ? String.fromCharCode(65 + conflictInfo.existingAnswerIndex) : "?"}</span>.
              {conflictInfo.reason ? ` ${conflictInfo.reason}.` : ""} Resolve below or via edit.
            </div>
          )}

          {q.verificationNote && (
            <p className="rounded-xl bg-white/5 px-3 py-2 text-xs text-muted-foreground">{q.verificationNote}</p>
          )}

          {q.options.length > 0 && (
            <div className="grid gap-1.5 sm:grid-cols-2">
              {q.options.map((opt, i) => (
                <div key={i} className="flex items-center gap-2 rounded-lg border border-border/40 bg-white/5 px-3 py-1.5 text-xs">
                  <span className="font-semibold text-muted-foreground">{String.fromCharCode(65 + i)}</span>
                  <span className="flex-1">{opt}</span>
                  {i === q.correctAnswerIndex && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />}
                </div>
              ))}
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            {q.options.length < 4 && (
              <Button size="sm" variant="outline" disabled={workingId !== null} onClick={() => onRegenerate(q.questionId)} title="Generate missing options via AI">
                <Sparkles className="h-4 w-4" /> Regenerate
              </Button>
            )}
            <Button size="sm" variant="outline" disabled={workingId !== null} onClick={() => beginEdit(q)}>
              <Pencil className="h-4 w-4" /> Edit
            </Button>
            <Button size="sm" variant="outline" disabled={workingId !== null} onClick={() => onSplit(q.questionId)} title="Split concatenated question blocks into atomic questions">
              <Scissors className="h-4 w-4" /> Split
            </Button>
            <div className="ml-auto flex items-center gap-2">
              {tab === "conflicts" && conflict && (
                <>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={workingId !== null}
                    onClick={() => void run(() => resolveSourceConflict({ linkId: conflict.id, acceptSourceAnswer: false }), "Kept existing answer", q.questionId)}
                    title="Reject the new source's answer; question stays as verified"
                  >
                    <ShieldCheck className="h-4 w-4" /> Keep existing
                  </Button>
                  <Button
                    size="sm"
                    disabled={workingId !== null}
                    onClick={() => void run(() => resolveSourceConflict({ linkId: conflict.id, acceptSourceAnswer: true }), "Accepted source answer", q.questionId)}
                    title="Apply the new source's answer to this question"
                  >
                    <CheckCircle2 className="h-4 w-4" /> Accept source
                  </Button>
                </>
              )}
              {rejectingId === q.questionId && (
                <>
                  <Input
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    placeholder="Reject reason (optional)"
                    className="h-8 w-48 text-xs"
                    autoFocus
                  />
                  <Button size="sm" disabled={workingId !== null} onClick={() => onReject(q.questionId)}>
                    {workingId === q.questionId ? <Loader2 className="h-4 w-4 animate-spin" /> : <Flag className="h-4 w-4" />}
                    Confirm
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => { setRejectingId(null); setRejectReason(""); }}>
                    Cancel
                  </Button>
                </>
              )}
              {rejectingId !== q.questionId && (
                <Button
                  size="sm"
                  variant="outline"
                  className="text-red-400 hover:text-red-300"
                  disabled={workingId !== null}
                  onClick={() => setRejectingId(q.questionId)}
                >
                  <Flag className="h-4 w-4" /> Reject
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    );
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardContent className="flex flex-wrap items-center gap-3 py-4">
          <div className="flex flex-wrap gap-2">
            {QUEUE_TABS.map((t) => (
              <Button
                key={t.id}
                variant={tab === t.id ? "default" : "outline"}
                size="sm"
                onClick={() => {
                  setTab(t.id);
                  if (t.id === "selfTest") void loadSelf(selfKind);
                }}
              >
                {t.label}
                {t.id !== "selfTest" && queues[t.id].length > 0 && (
                  <span className="ml-1.5 rounded-full bg-white/20 px-1.5 text-xs">{queues[t.id].length}</span>
                )}
              </Button>
            ))}
          </div>
          <div className="ml-auto flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => void refresh()} disabled={loading}>
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
              Refresh
            </Button>
          </div>
        </CardContent>
      </Card>

      {tab === "selfTest" ? (
        <>
          <Card>
            <CardContent className="flex flex-wrap items-center gap-3 py-4">
              <Select
                value={selfKind}
                onValueChange={(v) => {
                  setSelfKind(v as (typeof SELF_KINDS)[number]["id"]);
                  void loadSelf(v as (typeof SELF_KINDS)[number]["id"]);
                }}
              >
                <SelectTrigger className="w-52">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {SELF_KINDS.map((k) => (
                    <SelectItem key={k.id} value={k.id}>
                      {k.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button variant="outline" size="sm" onClick={() => void loadSelf(selfKind)} disabled={selfLoading}>
                {selfLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
                Load batch
              </Button>
              <span className="ml-auto text-sm text-muted-foreground">{selfItems.length} questions</span>
            </CardContent>
          </Card>

          {selfItems.length === 0 && !selfLoading && (
            <Card>
              <CardContent className="py-12 text-center text-sm text-muted-foreground">
                Nothing here — pick another bucket or import more sources.
              </CardContent>
            </Card>
          )}

          <div className="space-y-4">
            {selfItems.map((item) => {
              const a = answers[item.id];
              return (
                <Card key={item.id}>
                  <CardContent className="space-y-3 pt-6">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="outline">{item.difficulty}</Badge>
                      {item.topic && <Badge variant="outline">{item.topic}</Badge>}
                      {item.correctAnswerIndex == null && (
                        <Badge className="bg-amber-500/15 text-amber-400 ring-amber-400/30">No official answer</Badge>
                      )}
                    </div>
                    <p className="text-sm font-medium leading-relaxed">{item.text}</p>
                    <div className="space-y-2">
                      {item.options.map((opt, i) => {
                        const picked = a?.selectedIndex === i;
                        const correct = a?.correctIndex === i;
                        return (
                          <button
                            key={i}
                            disabled={!!a || workingId === item.id}
                            onClick={() => void answerSelf(item, i)}
                            className={cn(
                              "flex w-full items-center gap-3 rounded-xl border px-4 py-2.5 text-left text-sm transition-all",
                              !a && "border-border/60 bg-white/5 hover:border-primary/40 hover:bg-primary/5",
                              a && picked && a.isCorrect && "border-emerald-400/50 bg-emerald-500/10",
                              a && picked && !a.isCorrect && "border-red-400/50 bg-red-500/10",
                              a && !picked && correct && "border-emerald-400/50 bg-emerald-500/10",
                              a && !picked && !correct && "border-border/40 opacity-50",
                            )}
                          >
                            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-white/10 text-xs font-semibold">
                              {String.fromCharCode(65 + i)}
                            </span>
                            <span className="flex-1">{opt}</span>
                            {a && picked && a.isCorrect && <CheckCircle2 className="h-4 w-4 text-emerald-400" />}
                            {a && picked && !a.isCorrect && <XCircle className="h-4 w-4 text-red-400" />}
                          </button>
                        );
                      })}
                    </div>
                    {a && (
                      <p className={cn("text-sm", a.isCorrect ? "text-emerald-400" : "text-red-400")}>
                        {a.isCorrect
                          ? "Correct"
                          : `Incorrect — answer ${a.correctIndex != null ? String.fromCharCode(65 + a.correctIndex) : "unlisted"}`}
                      </p>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {selfItems.length > 0 && (
            <div className="flex justify-center">
              <Button variant="outline" onClick={() => void loadSelf(selfKind)}>
                <ArrowRight className="h-4 w-4" /> Next batch
              </Button>
            </div>
          )}
        </>
      ) : (
        <>
          {loading && (
            <Card>
              <CardContent className="flex items-center justify-center gap-2 py-10 text-muted-foreground">
                <Loader2 className="h-5 w-5 animate-spin" /> Loading…
              </CardContent>
            </Card>
          )}
          {!loading && current.length === 0 && (
            <Card>
              <CardContent className="py-12 text-center text-sm text-muted-foreground">
                {tab === "needsReview"
                  ? "Nothing needs review right now."
                  : tab === "conflicts"
                    ? "No source-answer conflicts."
                    : "No rejected questions."}
              </CardContent>
            </Card>
          )}
          <div className="space-y-4">{current.map(renderQueueItem)}</div>
        </>
      )}
    </div>
  );
}