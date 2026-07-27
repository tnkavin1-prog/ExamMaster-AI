"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { generateQuizFromNotes } from "@/server/actions/quiz";
import { DIFFICULTY_META } from "@/lib/quiz-meta";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export interface QuizNoteOption {
  id: string;
  title: string;
  subjectId: string;
  subjectName: string;
}

export function QuizGenerator({ notes }: { notes: QuizNoteOption[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [count, setCount] = useState("10");
  const [difficulty, setDifficulty] = useState("MEDIUM");
  const [title, setTitle] = useState("");

  if (notes.length === 0) {
    return (
      <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
        Upload some notes first — then generate quizzes from them here.
      </p>
    );
  }

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  const allSelected = notes.length > 0 && selected.size === notes.length;
  const someSelected = selected.size > 0 && !allSelected;

  function toggleAll() {
    setSelected(allSelected ? new Set() : new Set(notes.map((n) => n.id)));
  }

  function generate() {
    const noteIds = [...selected];
    if (noteIds.length === 0) {
      toast.error("Select at least one note.");
      return;
    }
    // All selected notes must share a subject (quiz belongs to one subject).
    const subjectIds = new Set(notes.filter((n) => selected.has(n.id)).map((n) => n.subjectId));
    if (subjectIds.size > 1) {
      toast.error("Please select notes from a single subject.");
      return;
    }
    const subjectId = [...subjectIds][0];

    startTransition(async () => {
      const res = await generateQuizFromNotes({
        subjectId,
        noteIds,
        count: Number(count),
        difficulty,
        title: title || undefined,
      });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success(`Generated ${res.data?.count} questions (${res.data?.mode === "gemini" ? "AI" : "offline"}).`);
      router.push(`/quiz/${res.data?.quizId}`);
    });
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-1.5">
          <Label>Questions</Label>
          <Select value={count} onValueChange={setCount}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {["10", "20", "30", "50", "100"].map((c) => (
                <SelectItem key={c} value={c}>
                  {c}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label>Difficulty</Label>
          <Select value={difficulty} onValueChange={setDifficulty}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(DIFFICULTY_META).map(([k, v]) => (
                <SelectItem key={k} value={k}>
                  {v.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label>Title (optional)</Label>
          <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="My quiz" />
        </div>
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <Label>Select notes ({selected.size} selected)</Label>
          <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-primary hover:underline">
            <input
              type="checkbox"
              checked={allSelected}
              ref={(el) => {
                if (el) el.indeterminate = someSelected;
              }}
              onChange={toggleAll}
              className="h-4 w-4 accent-[hsl(var(--primary))]"
            />
            {allSelected ? "Deselect all" : "Select all"}
          </label>
        </div>
        <div className="max-h-56 space-y-2 overflow-y-auto rounded-lg border p-2">
          {notes.map((n) => (
            <label
              key={n.id}
              className="flex cursor-pointer items-center gap-3 rounded-md p-2 text-sm hover:bg-accent"
            >
              <input
                type="checkbox"
                checked={selected.has(n.id)}
                onChange={() => toggle(n.id)}
                className="h-4 w-4 accent-[hsl(var(--primary))]"
              />
              <span className="flex-1">{n.title}</span>
              <Badge variant="outline">{n.subjectName}</Badge>
            </label>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">Tip: select notes from one subject per quiz.</p>
      </div>

      <Button onClick={generate} disabled={pending} size="lg">
        {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
        {pending ? "Generating…" : "Generate quiz"}
      </Button>
    </div>
  );
}
