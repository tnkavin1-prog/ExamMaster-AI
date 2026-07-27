import Link from "next/link";
import { redirect } from "next/navigation";
import { BookMarked, Layers, Trophy, Clock, Sparkles, Play } from "lucide-react";
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { getVocabWords, getVocabStats } from "@/lib/vocab-queries";
import { isGeminiEnabled } from "@/lib/ai/gemini";
import { toVocabWordData } from "@/types/vocab";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { WordCard } from "@/components/vocab/word-card";
import { GenerateVocabPanel } from "@/components/vocab/generate-vocab-panel";

export default async function VocabularyPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const [stats, words, notes] = await Promise.all([
    getVocabStats(user.id),
    getVocabWords({ userId: user.id }),
    prisma.note.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      include: { subject: true },
    }),
  ]);

  const noteOptions = notes.map((n) => ({
    id: n.id,
    title: n.title,
    subjectName: n.subject.name,
  }));

  const statCards = [
    { label: "Total words", value: stats.total, icon: BookMarked, tint: "text-indigo-500" },
    { label: "Due now", value: stats.due, icon: Clock, tint: "text-red-500" },
    { label: "Learning", value: stats.learning, icon: Layers, tint: "text-amber-500" },
    { label: "Mastered", value: stats.mastered, icon: Trophy, tint: "text-emerald-500" },
  ];

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Vocabulary</h1>
          <p className="text-muted-foreground">
            Flashcards with spaced repetition — wrong words come back more often.
          </p>
        </div>
        <Button asChild size="lg" disabled={stats.due === 0}>
          <Link href="/vocabulary/flashcards">
            <Play className="h-4 w-4" />
            Review {stats.due > 0 ? `(${stats.due} due)` : ""}
          </Link>
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {statCards.map((s) => (
          <Card key={s.label}>
            <CardContent className="flex items-center gap-3 p-5">
              <s.icon className={`h-8 w-8 ${s.tint}`} />
              <div>
                <p className="text-2xl font-bold">{s.value}</p>
                <p className="text-xs text-muted-foreground">{s.label}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0">
          <CardTitle className="flex items-center gap-2 text-base">
            <Sparkles className="h-5 w-5 text-primary" />
            Generate from your notes
          </CardTitle>
          <Badge variant="outline" className="gap-1">
            {isGeminiEnabled() ? "Gemini AI" : "Offline mode"}
          </Badge>
        </CardHeader>
        <CardContent>
          <GenerateVocabPanel notes={noteOptions} />
          {!isGeminiEnabled() && (
            <p className="mt-3 text-xs text-muted-foreground">
              Add a Gemini API key in <code>.env</code> for rich meanings, Tamil/Hindi translations, and memory tricks.
            </p>
          )}
        </CardContent>
      </Card>

      <div>
        <h2 className="mb-3 text-lg font-semibold">All words ({words.length})</h2>
        {words.length === 0 ? (
          <p className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
            No words yet. Generate some from your notes above.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {words.map((w) => (
              <WordCard key={w.id} word={toVocabWordData(w)} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
