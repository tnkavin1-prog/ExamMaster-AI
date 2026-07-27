import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, FileText, BookMarked, ListChecks } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default async function SubjectArchivePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const subject = await prisma.subject.findUnique({ where: { slug } });
  if (!subject || !subject.isActive) notFound();

  const [notes, words, quizzes] = await Promise.all([
    prisma.note.findMany({
      where: { userId: user.id, subjectId: subject.id },
      orderBy: { createdAt: "desc" },
      include: { _count: { select: { extractedItems: true } } },
    }),
    prisma.vocabularyWord.findMany({
      where: { userId: user.id, subjectId: subject.id },
      orderBy: { createdAt: "desc" },
    }),
    prisma.quiz.findMany({
      where: { userId: user.id, subjectId: subject.id },
      orderBy: { createdAt: "desc" },
      include: { _count: { select: { questions: true } } },
    }),
  ]);

  const empty = notes.length === 0 && words.length === 0 && quizzes.length === 0;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <Link
          href={`/subjects/${slug}`}
          className="mb-2 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" /> {subject.name}
        </Link>
        <h1 className="text-2xl font-bold tracking-tight">{subject.name} — Archive</h1>
        <p className="text-muted-foreground">Everything you&apos;ve created for this subject.</p>
      </div>

      {empty ? (
        <p className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
          Nothing here yet. Add notes, vocabulary or quizzes to build your archive.
        </p>
      ) : (
        <>
          <Section title="Notes" count={notes.length} icon={FileText}>
            {notes.map((n) => (
              <Link key={n.id} href={`/subjects/${slug}/notes/${n.id}`}>
                <Row title={n.title} meta={`${n._count.extractedItems} items · ${new Date(n.createdAt).toLocaleDateString("en-IN")}`} />
              </Link>
            ))}
          </Section>

          <Section title="Vocabulary" count={words.length} icon={BookMarked}>
            {words.map((w) => (
              <Link key={w.id} href="/vocabulary">
                <Row title={w.word} meta={w.meaning.slice(0, 70)} />
              </Link>
            ))}
          </Section>

          <Section title="Quizzes" count={quizzes.length} icon={ListChecks}>
            {quizzes.map((q) => (
              <Link key={q.id} href={`/quiz/${q.id}`}>
                <Row title={q.title} meta={`${q._count.questions} questions · ${q.difficulty.toLowerCase()}`} />
              </Link>
            ))}
          </Section>
        </>
      )}
    </div>
  );
}

function Section({
  title,
  count,
  icon: Icon,
  children,
}: {
  title: string;
  count: number;
  icon: typeof FileText;
  children: React.ReactNode;
}) {
  if (count === 0) return null;
  return (
    <div>
      <div className="mb-2 flex items-center gap-2">
        <Icon className="h-5 w-5 text-primary" />
        <h2 className="text-lg font-semibold">{title}</h2>
        <Badge variant="secondary">{count}</Badge>
      </div>
      <div className="space-y-2">{children}</div>
    </div>
  );
}

function Row({ title, meta }: { title: string; meta: string }) {
  return (
    <Card className="transition-shadow hover:shadow-md">
      <CardContent className="p-3">
        <p className="truncate font-medium">{title}</p>
        <p className="truncate text-sm text-muted-foreground">{meta}</p>
      </CardContent>
    </Card>
  );
}
