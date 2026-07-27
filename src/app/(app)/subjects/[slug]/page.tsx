import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  LayoutDashboard,
  Upload,
  BookMarked,
  ListChecks,
  RotateCcw,
  BarChart3,
  Archive,
  ArrowRight,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { getSubjectIcon } from "@/lib/icons";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function SubjectPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const subject = await prisma.subject.findUnique({ where: { slug } });
  if (!subject || !subject.isActive) notFound();

  const Icon = getSubjectIcon(subject.icon);

  const [noteCount, wordCount, quizCount] = await Promise.all([
    prisma.note.count({ where: { userId: user.id, subjectId: subject.id } }),
    prisma.vocabularyWord.count({ where: { userId: user.id, subjectId: subject.id } }),
    prisma.quiz.count({ where: { userId: user.id, subjectId: subject.id } }),
  ]);

  const sections = [
    {
      key: "notes",
      label: "Notes Upload",
      icon: Upload,
      href: `/subjects/${slug}/notes`,
      desc: `${noteCount} note${noteCount === 1 ? "" : "s"} · upload files or paste text`,
    },
    {
      key: "vocabulary",
      label: "Vocabulary",
      icon: BookMarked,
      href: `/subjects/${slug}/vocabulary`,
      desc: `${wordCount} word${wordCount === 1 ? "" : "s"} · flashcards & spaced repetition`,
    },
    {
      key: "quiz",
      label: "Quiz",
      icon: ListChecks,
      href: `/subjects/${slug}/quiz`,
      desc: `${quizCount} quiz${quizCount === 1 ? "" : "zes"} · generate with full explanations`,
    },
    {
      key: "archive",
      label: "Archive",
      icon: Archive,
      href: `/subjects/${slug}/archive`,
      desc: "Everything you've created for this subject",
    },
    {
      key: "revision",
      label: "Revision",
      icon: RotateCcw,
      href: `/revision`,
      desc: "Daily, weekly, weak-area & rapid revision",
    },
    {
      key: "analytics",
      label: "Analytics",
      icon: BarChart3,
      href: `/analytics`,
      desc: "Accuracy, study time & weak areas",
    },
    {
      key: "dashboard",
      label: "Dashboard",
      icon: LayoutDashboard,
      href: `/dashboard`,
      desc: "Your overall progress at a glance",
    },
  ];

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex items-center gap-4">
        <span
          className="flex h-14 w-14 items-center justify-center rounded-2xl"
          style={{ backgroundColor: `${subject.color ?? "#6366f1"}1a`, color: subject.color ?? "#6366f1" }}
        >
          <Icon className="h-7 w-7" />
        </span>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{subject.name}</h1>
          <p className="text-muted-foreground">{subject.description}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {sections.map((s) => (
          <Link key={s.key} href={s.href}>
            <Card className="group h-full transition-all hover:-translate-y-0.5 hover:shadow-md">
              <CardHeader className="flex flex-row items-center justify-between space-y-0">
                <CardTitle className="flex items-center gap-2 text-base">
                  <s.icon className="h-5 w-5 text-primary" />
                  {s.label}
                </CardTitle>
                <ArrowRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-1" />
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">{s.desc}</p>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
