import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, Play } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { getVocabWords } from "@/lib/vocab-queries";
import { toVocabWordData } from "@/types/vocab";
import { Button } from "@/components/ui/button";
import { WordCard } from "@/components/vocab/word-card";
import { GenerateVocabPanel } from "@/components/vocab/generate-vocab-panel";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function SubjectVocabPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const subject = await prisma.subject.findUnique({ where: { slug } });
  if (!subject || !subject.isActive) notFound();

  const [words, notes] = await Promise.all([
    getVocabWords({ userId: user.id, subjectId: subject.id }),
    prisma.note.findMany({
      where: { userId: user.id, subjectId: subject.id },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const noteOptions = notes.map((n) => ({ id: n.id, title: n.title, subjectName: subject.name }));

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <Link
          href={`/subjects/${slug}`}
          className="mb-2 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" /> {subject.name}
        </Link>
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold tracking-tight">{subject.name} — Vocabulary</h1>
          <Button asChild>
            <Link href="/vocabulary/flashcards">
              <Play className="h-4 w-4" /> Review
            </Link>
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Generate from this subject&apos;s notes</CardTitle>
        </CardHeader>
        <CardContent>
          <GenerateVocabPanel notes={noteOptions} />
        </CardContent>
      </Card>

      <div>
        <h2 className="mb-3 text-lg font-semibold">Words ({words.length})</h2>
        {words.length === 0 ? (
          <p className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
            No words for this subject yet. Generate some from its notes above.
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
