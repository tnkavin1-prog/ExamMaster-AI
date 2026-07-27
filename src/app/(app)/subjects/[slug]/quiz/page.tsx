import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, ListChecks, Trophy } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { DIFFICULTY_META } from "@/lib/quiz-meta";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { QuizGenerator } from "@/components/quiz/quiz-generator";

export default async function SubjectQuizPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const subject = await prisma.subject.findUnique({ where: { slug } });
  if (!subject || !subject.isActive) notFound();

  const [notes, quizzes] = await Promise.all([
    prisma.note.findMany({ where: { userId: user.id, subjectId: subject.id }, orderBy: { createdAt: "desc" } }),
    prisma.quiz.findMany({
      where: { userId: user.id, subjectId: subject.id },
      orderBy: { createdAt: "desc" },
      include: { _count: { select: { questions: true } } },
    }),
  ]);

  const noteOptions = notes.map((n) => ({
    id: n.id,
    title: n.title,
    subjectId: subject.id,
    subjectName: subject.name,
  }));

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <Link
          href={`/subjects/${slug}`}
          className="mb-2 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" /> {subject.name}
        </Link>
        <h1 className="text-2xl font-bold tracking-tight">{subject.name} — Quizzes</h1>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Create a quiz from this subject&apos;s notes</CardTitle>
        </CardHeader>
        <CardContent>
          <QuizGenerator notes={noteOptions} />
        </CardContent>
      </Card>

      <div>
        <h2 className="mb-3 text-lg font-semibold">Quizzes ({quizzes.length})</h2>
        {quizzes.length === 0 ? (
          <p className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
            No quizzes for this subject yet.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {quizzes.map((qz) => {
              const diff = DIFFICULTY_META[qz.difficulty];
              return (
                <Card key={qz.id} className="transition-shadow hover:shadow-md">
                  <CardContent className="space-y-3 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <p className="truncate font-medium">{qz.title}</p>
                      <ListChecks className="h-5 w-5 shrink-0 text-primary" />
                    </div>
                    <div className="flex items-center gap-1.5 text-xs">
                      <Badge style={{ backgroundColor: diff?.color, color: "white" }}>
                        {diff?.label ?? qz.difficulty}
                      </Badge>
                      <span className="text-muted-foreground">{qz._count.questions} Qs</span>
                    </div>
                    <Button asChild size="sm" className="w-full">
                      <Link href={`/quiz/${qz.id}`}>Start</Link>
                    </Button>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
