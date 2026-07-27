import { redirect } from "next/navigation";
import { Users, BookOpen, FileText, ListChecks, Shield, BookMarked } from "lucide-react";
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SubjectManager } from "@/components/admin/subject-manager";
import { UserManager } from "@/components/admin/user-manager";
import { DataTools } from "@/components/admin/data-tools";

export default async function AdminPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "ADMIN") redirect("/dashboard");

  const [users, subjects, notes, questions, words] = await Promise.all([
    prisma.user.findMany({ orderBy: { createdAt: "asc" } }),
    prisma.subject.findMany({
      orderBy: { order: "asc" },
      include: { _count: { select: { notes: true } } },
    }),
    prisma.note.count(),
    prisma.question.count(),
    prisma.vocabularyWord.count(),
  ]);

  const stats = [
    { label: "Users", value: users.length, icon: Users },
    { label: "Subjects", value: subjects.length, icon: BookOpen },
    { label: "Notes", value: notes, icon: FileText },
    { label: "Questions", value: questions, icon: ListChecks },
    { label: "Vocab words", value: words, icon: BookMarked },
  ];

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
      </Tabs>
    </div>
  );
}
