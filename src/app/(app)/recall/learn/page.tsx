import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { RecallNav } from "@/components/recall/recall-nav";
import { LearnClient } from "@/components/recall/learn-client";
import { getSources } from "@/server/actions/reasoning-recall";
import { CANONICAL_SUBJECTS } from "@/lib/reasoning-recall/config";

export const metadata = {
  title: "Learn · Recall · Examverse",
};

export default async function RecallLearnPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const res = await getSources();
  const sources = res.ok ? (res.data ?? []) : [];

  const sourceSubjects = await prisma.questionSource.findMany({
    where: { userId: user.id, subject: { not: null } },
    select: { subject: true },
    distinct: ["subject"],
  });
  const subjects = [...new Set([
    ...CANONICAL_SUBJECTS,
    ...sourceSubjects.map((s) => s.subject as string),
  ])];

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Learn</h1>
          <p className="text-muted-foreground">
            Pick a mode — the engine ranks questions by spaced-repetition dueness, weakness and importance.
          </p>
        </div>
        <RecallNav />
      </div>
      <LearnClient sources={sources} subjects={subjects} />
    </div>
  );
}