"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Sparkles, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { generateVocabFromNote } from "@/server/actions/vocabulary";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export interface NoteOption {
  id: string;
  title: string;
  subjectName: string;
}

export function GenerateVocabPanel({ notes }: { notes: NoteOption[] }) {
  const router = useRouter();
  const [noteId, setNoteId] = useState<string>(notes[0]?.id ?? "");
  const [count, setCount] = useState("15");
  const [pending, startTransition] = useTransition();

  if (notes.length === 0) {
    return (
      <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
        Upload some notes first (in any subject), then generate vocabulary from them here.
      </p>
    );
  }

  function generate() {
    if (!noteId) {
      toast.error("Choose a note first.");
      return;
    }
    startTransition(async () => {
      const res = await generateVocabFromNote({ noteId, count: Number(count) });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success(
        `Added ${res.data?.added} word${res.data?.added === 1 ? "" : "s"} (${
          res.data?.mode === "gemini" ? "AI-generated" : "offline"
        }).`
      );
      router.refresh();
    });
  }

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
      <div className="flex-1 space-y-1.5">
        <label className="text-sm font-medium">From note</label>
        <Select value={noteId} onValueChange={setNoteId}>
          <SelectTrigger>
            <SelectValue placeholder="Choose a note" />
          </SelectTrigger>
          <SelectContent>
            {notes.map((n) => (
              <SelectItem key={n.id} value={n.id}>
                {n.subjectName} · {n.title}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="w-full space-y-1.5 sm:w-32">
        <label className="text-sm font-medium">Words</label>
        <Select value={count} onValueChange={setCount}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {["5", "10", "15", "20", "30"].map((c) => (
              <SelectItem key={c} value={c}>
                {c}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <Button onClick={generate} disabled={pending}>
        {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
        Generate
      </Button>
    </div>
  );
}
