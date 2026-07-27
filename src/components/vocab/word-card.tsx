"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Volume2, Pencil, Trash2, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { deleteVocabWord } from "@/server/actions/vocabulary";
import type { VocabWordData } from "@/types/vocab";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { VocabEditDialog } from "@/components/vocab/vocab-edit-dialog";

function speak(text: string) {
  if (typeof window === "undefined" || !window.speechSynthesis) return;
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "en-US";
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(u);
}

export function WordCard({ word }: { word: VocabWordData }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [pending, startTransition] = useTransition();

  const accuracy =
    word.timesSeen > 0 ? Math.round((word.timesCorrect / word.timesSeen) * 100) : null;

  function onDelete() {
    startTransition(async () => {
      const res = await deleteVocabWord(word.id);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success("Word deleted.");
      router.refresh();
    });
  }

  return (
    <>
      <Card className="transition-shadow hover:shadow-md">
        <CardContent className="space-y-3 p-4">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-semibold">{word.word}</h3>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7"
                  onClick={() => speak(word.word)}
                  aria-label="Pronounce"
                >
                  <Volume2 className="h-4 w-4" />
                </Button>
                {word.partOfSpeech && <Badge variant="secondary">{word.partOfSpeech}</Badge>}
                {word.repetitions >= 3 && <Badge variant="success">Mastered</Badge>}
              </div>
              {word.pronunciation && (
                <p className="text-sm text-muted-foreground">/{word.pronunciation}/</p>
              )}
            </div>
            <div className="flex shrink-0 gap-1">
              <Button variant="ghost" size="icon" onClick={() => setEditing(true)} aria-label="Edit">
                <Pencil className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={onDelete}
                disabled={pending}
                aria-label="Delete"
                className="hover:text-destructive"
              >
                {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
              </Button>
            </div>
          </div>

          <p className="text-sm">{word.meaning}</p>

          <div className="grid grid-cols-1 gap-x-4 gap-y-1 text-sm sm:grid-cols-2">
            {word.tamilMeaning && <Row label="Tamil" value={word.tamilMeaning} />}
            {word.hindiMeaning && <Row label="Hindi" value={word.hindiMeaning} />}
            {word.synonyms.length > 0 && <Row label="Synonyms" value={word.synonyms.join(", ")} />}
            {word.antonyms.length > 0 && <Row label="Antonyms" value={word.antonyms.join(", ")} />}
          </div>

          {word.exampleSentence && (
            <p className="text-sm italic text-muted-foreground">&ldquo;{word.exampleSentence}&rdquo;</p>
          )}
          {word.memoryTrick && (
            <div className="rounded-md bg-primary/5 px-3 py-2 text-sm">
              💡 {word.memoryTrick}
            </div>
          )}

          {accuracy !== null && (
            <p className="text-xs text-muted-foreground">
              Reviewed {word.timesSeen}× · {accuracy}% correct
            </p>
          )}
        </CardContent>
      </Card>

      <VocabEditDialog word={word} open={editing} onOpenChange={setEditing} />
    </>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <p>
      <span className="text-muted-foreground">{label}: </span>
      {value}
    </p>
  );
}
