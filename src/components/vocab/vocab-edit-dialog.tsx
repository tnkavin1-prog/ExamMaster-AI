"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { updateVocabWord } from "@/server/actions/vocabulary";
import type { VocabWordData } from "@/types/vocab";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export function VocabEditDialog({
  word,
  open,
  onOpenChange,
}: {
  word: VocabWordData;
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [form, setForm] = useState({
    word: word.word,
    meaning: word.meaning,
    pronunciation: word.pronunciation ?? "",
    partOfSpeech: word.partOfSpeech ?? "",
    rootWord: word.rootWord ?? "",
    synonyms: word.synonyms.join(", "),
    antonyms: word.antonyms.join(", "),
    exampleSentence: word.exampleSentence ?? "",
    memoryTrick: word.memoryTrick ?? "",
    tamilMeaning: word.tamilMeaning ?? "",
    hindiMeaning: word.hindiMeaning ?? "",
  });

  function set<K extends keyof typeof form>(k: K, v: string) {
    setForm((f) => ({ ...f, [k]: v }));
  }

  function save() {
    if (form.word.trim().length === 0 || form.meaning.trim().length === 0) {
      toast.error("Word and meaning are required.");
      return;
    }
    startTransition(async () => {
      const res = await updateVocabWord({
        id: word.id,
        word: form.word,
        meaning: form.meaning,
        pronunciation: form.pronunciation || null,
        partOfSpeech: form.partOfSpeech || null,
        rootWord: form.rootWord || null,
        synonyms: form.synonyms.split(",").map((s) => s.trim()).filter(Boolean),
        antonyms: form.antonyms.split(",").map((s) => s.trim()).filter(Boolean),
        exampleSentence: form.exampleSentence || null,
        memoryTrick: form.memoryTrick || null,
        tamilMeaning: form.tamilMeaning || null,
        hindiMeaning: form.hindiMeaning || null,
      });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success("Word updated.");
      onOpenChange(false);
      router.refresh();
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit word</DialogTitle>
        </DialogHeader>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Word"><Input value={form.word} onChange={(e) => set("word", e.target.value)} /></Field>
          <Field label="Part of speech"><Input value={form.partOfSpeech} onChange={(e) => set("partOfSpeech", e.target.value)} /></Field>
          <div className="sm:col-span-2">
            <Field label="Meaning"><Textarea value={form.meaning} onChange={(e) => set("meaning", e.target.value)} /></Field>
          </div>
          <Field label="Pronunciation"><Input value={form.pronunciation} onChange={(e) => set("pronunciation", e.target.value)} /></Field>
          <Field label="Root word"><Input value={form.rootWord} onChange={(e) => set("rootWord", e.target.value)} /></Field>
          <Field label="Synonyms (comma-separated)"><Input value={form.synonyms} onChange={(e) => set("synonyms", e.target.value)} /></Field>
          <Field label="Antonyms (comma-separated)"><Input value={form.antonyms} onChange={(e) => set("antonyms", e.target.value)} /></Field>
          <Field label="Tamil meaning"><Input value={form.tamilMeaning} onChange={(e) => set("tamilMeaning", e.target.value)} /></Field>
          <Field label="Hindi meaning"><Input value={form.hindiMeaning} onChange={(e) => set("hindiMeaning", e.target.value)} /></Field>
          <div className="sm:col-span-2">
            <Field label="Example sentence"><Textarea value={form.exampleSentence} onChange={(e) => set("exampleSentence", e.target.value)} /></Field>
          </div>
          <div className="sm:col-span-2">
            <Field label="Memory trick"><Textarea value={form.memoryTrick} onChange={(e) => set("memoryTrick", e.target.value)} /></Field>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={save} disabled={pending}>
            {pending && <Loader2 className="h-4 w-4 animate-spin" />}
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      {children}
    </div>
  );
}
