import { Suspense } from "react";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { CpriHeader } from "@/components/cpri/cpri-header";
import { PracticeClient } from "@/components/cpri/practice-client";
import { PracticeFilters } from "@/components/cpri/practice-filters";
import { Card, CardContent } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function CpriPracticePage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | undefined }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const params = await searchParams;

  const modules = await prisma.cPRIModule.findMany({
    where: { isActive: true },
    orderBy: { order: "asc" },
    select: { id: true, name: true },
  });
  const topics = params.moduleId
    ? await prisma.cPRITopic.findMany({
        where: { moduleId: params.moduleId, isActive: true },
        orderBy: { order: "asc" },
        select: { id: true, name: true },
      })
    : [];

  const initialParams = {
    count: params.count ?? "25",
    moduleId: params.moduleId ?? null,
    topicId: params.topicId ?? null,
    difficulty: params.difficulty ?? null,
    scope: params.scope ?? null,
  };

  return (
    <div>
      <CpriHeader
        title="Practice"
        description="MCQ practice with explanations, bookmarks and reporting."
        crumb="Practice"
      />
      <div className="space-y-4">
        <PracticeFilters modules={modules} topics={topics} initialParams={initialParams} />
        <Suspense
          fallback={
            <Card>
              <CardContent className="flex min-h-[40vh] items-center justify-center">
                <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
              </CardContent>
            </Card>
          }
        >
          <PracticeClient initialParams={initialParams} />
        </Suspense>
      </div>
    </div>
  );
}