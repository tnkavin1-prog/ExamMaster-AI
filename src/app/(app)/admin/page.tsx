import { redirect } from "next/navigation";
import { Users, BookOpen, FileText, ListChecks, Shield, BookMarked, Zap } from "lucide-react";
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SubjectManager } from "@/components/admin/subject-manager";
import { UserManager } from "@/components/admin/user-manager";
import { DataTools } from "@/components/admin/data-tools";
import { CpriContentManager } from "@/components/admin/cpri-content-manager";

export default async function AdminPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "ADMIN") redirect("/dashboard");

  const [users, subjects, notes, questions, words, cpriModules, cpriQuestions, caCount] = await Promise.all([
    prisma.user.findMany({ orderBy: { createdAt: "asc" } }),
    prisma.subject.findMany({
      orderBy: { order: "asc" },
      include: { _count: { select: { notes: true } } },
    }),
    prisma.note.count(),
    prisma.question.count(),
    prisma.vocabularyWord.count(),
    prisma.cPRIModule.findMany({
      orderBy: { order: "asc" },
      include: {
        topics: {
          orderBy: { order: "asc" },
          include: {
            knowledgePoints: {
              orderBy: { createdAt: "asc" },
              include: { questions: { orderBy: { updatedAt: "desc" } } },
            },
          },
        },
      },
    }),
    prisma.cPRIQuestion.count(),
    prisma.currentAffair.count({ where: { status: "ACTIVE" } }),
  ]);

  const stats = [
    { label: "Users", value: users.length, icon: Users },
    { label: "Subjects", value: subjects.length, icon: BookOpen },
    { label: "Notes", value: notes, icon: FileText },
    { label: "Questions", value: questions, icon: ListChecks },
    { label: "Vocab words", value: words, icon: BookMarked },
  ];

  const cpriModulesData = cpriModules.map((m) => ({
    id: m.id,
    code: m.code,
    name: m.name,
    description: m.description,
    order: m.order,
    topics: m.topics.map((t) => ({
      id: t.id,
      code: t.code,
      name: t.name,
      order: t.order,
      kps: t.knowledgePoints.map((kp) => ({
        id: kp.id,
        code: kp.code,
        title: kp.title,
        status: kp.status,
        questions: kp.questions.map((q) => ({
          id: q.id,
          text: q.text,
          verificationStatus: q.verificationStatus,
        })),
      })),
    })),
  }));

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <Shield className="h-5 w-5" />
        </span>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Admin Panel</h1>
          <p className="text-muted-foreground">Manage subjects, users and data.</p>
        </div>
        <Badge variant="secondary" className="ml-auto">
          ADMIN
        </Badge>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        {stats.map((s) => (
          <Card key={s.label}>
            <CardContent className="flex items-center gap-3 p-4">
              <s.icon className="h-7 w-7 text-primary" />
              <div>
                <p className="text-xl font-bold">{s.value}</p>
                <p className="text-xs text-muted-foreground">{s.label}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Tabs defaultValue="subjects">
        <TabsList>
          <TabsTrigger value="subjects">Subjects</TabsTrigger>
          <TabsTrigger value="users">Users</TabsTrigger>
          <TabsTrigger value="data">Data</TabsTrigger>
          <TabsTrigger value="cpri">CPRI GA Content</TabsTrigger>
        </TabsList>

        <TabsContent value="subjects">
          <SubjectManager
            subjects={subjects.map((s) => ({
              id: s.id,
              name: s.name,
              slug: s.slug,
              description: s.description,
              icon: s.icon,
              color: s.color,
              isActive: s.isActive,
              noteCount: s._count.notes,
            }))}
          />
        </TabsContent>

        <TabsContent value="users">
          <UserManager
            users={users.map((u) => ({
              id: u.id,
              name: u.name,
              email: u.email,
              role: u.role,
              xp: u.xp,
              level: u.level,
              isSelf: u.id === user.id,
            }))}
          />
        </TabsContent>

        <TabsContent value="data">
          <Card>
            <CardContent className="space-y-3 p-6">
              <p className="text-sm text-muted-foreground">
                Export all of your notes, vocabulary and quizzes to a JSON file, or import them back.
              </p>
              <DataTools />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="cpri">
          <Card>
            <CardContent className="p-4">
              <div className="mb-3 flex flex-wrap items-center gap-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Zap className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-sm font-semibold">CPRI GA Content Control Center</p>
                  <p className="text-xs text-muted-foreground">
                    {cpriModules.length} modules · {cpriQuestions} questions · {caCount} current-affairs items
                  </p>
                </div>
              </div>
              <CpriContentManager initialModules={cpriModulesData} />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
