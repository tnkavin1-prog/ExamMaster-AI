import Link from "next/link";
import { redirect } from "next/navigation";
import { ListChecks, Sparkles, Clock, Trophy, Trash2 } from "lucide-react";
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { isGeminiEnabled } from "@/lib/ai/gemini";
import { DIFFICULTY_META } from "@/lib/quiz-meta";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { QuizGenerator } from "@/components/quiz/quiz-generator";

export default async function QuizPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const [notes, quizzes] = await Promise.all([
    prisma.note.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      include: { subject: true },
    }),
    prisma.quiz.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      include: {
        subject: true,
        _count: { select: { questions: true } },
        attempts: { where: { completedAt: { not: null } }, orderBy: { completedAt: "desc" }, take: 1 },
      },
    }),
  ]);

  const noteOptions = notes.map((n) => ({
    id: n.id,
    title: n.title,
    subjectId: n.subjectId,
    subjectName: n.subject.name,
  }));

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Quizzes</h1>
        <p className="text-muted-foreground">
          Generate practice quizzes from your notes — 10 to 100 questions, four difficulty levels.
        </p>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0">
          <CardTitle className="flex items-center gap-2 text-base">
            <Sparkles className="h-5 w-5 text-primary" /> Create a quiz
          </CardTitle>
          <Badge variant="outline">{isGeminiEnabled() ? "Gemini AI" : "Offline mode"}</Badge>
        </CardHeader>
        <CardContent>
          <QuizGenerator notes={noteOptions} />
        </CardContent>
      </Card>

      <div>
        <h2 className="mb-3 text-lg font-semibold">Your quizzes ({quizzes.length})</h2>
        {quizzes.length === 0 ? (
          <p className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
            No quizzes yet. Generate one above.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {quizzes.map((qz) => {
              const last = qz.attempts[0];
              const diff = DIFFICULTY_META[qz.difficulty];
              return (
                <Card key={qz.id} className="transition-shadow hover:shadow-md">
                  <CardContent className="space-y-3 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate font-medium">{qz.title}</p>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs">
                          <Badge variant="outline">{qz.subject?.name}</Badge>
                          <Badge style={{ backgroundColor: diff?.color, color: "white" }}>
                            {diff?.label ?? qz.difficulty}
                          </Badge>
                          <span className="text-muted-foreground">{qz._count.questions} Qs</span>
                        </div>
                      </div>
                      <ListChecks className="h-5 w-5 shrink-0 text-primary" />
                    </div>

                    {last && (
                      <p className="flex items-center gap-1 text-xs text-muted-foreground">
                        <Trophy className="h-3.5 w-3.5 text-amber-500" />
                        Last: {last.correctCount}/{last.totalQuestions} ({Math.round(last.accuracy)}%)
                      </p>
                    )}

                    <div className="flex gap-2">
                      <Button asChild size="sm" className="flex-1">
                        <Link href={`/quiz/${qz.id}`}>{last ? "Retake" : "Start"}</Link>
                      </Button>
                    </div>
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
