import { redirect } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { CpriHeader } from "@/components/cpri/cpri-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ShieldCheck, ShieldQuestion, BookOpenCheck } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function CpriPyqPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const [verified, unverified] = await Promise.all([
    prisma.cPRIQuestion.count({
      where: { sourceType: "OFFICIAL_PYQ", verificationStatus: "VERIFIED" },
    }),
    prisma.cPRIQuestion.count({
      where: { sourceType: "PYQ_BASED", verificationStatus: { in: ["VERIFIED", "PENDING"] } },
    }),
  ]);

  const byYear = await prisma.cPRIQuestion.groupBy({
    by: ["sourceReference"],
    where: { OR: [{ sourceType: "OFFICIAL_PYQ" }, { sourceType: "PYQ_BASED" }] },
    _count: true,
  });

  return (
    <div>
      <CpriHeader
        title="PYQ Center"
        description="Past-paper questions. Every question is explicitly labelled — nothing is passed off as a real PYQ without verification."
        crumb="PYQ"
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="flex items-center gap-3 p-5">
            <ShieldCheck className="h-6 w-6 text-green-500" />
            <div>
              <p className="text-2xl font-bold">{verified}</p>
              <p className="text-xs text-muted-foreground">Verified actual PYQs</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 p-5">
            <ShieldQuestion className="h-6 w-6 text-amber-500" />
            <div>
              <p className="text-2xl font-bold">{unverified}</p>
              <p className="text-xs text-muted-foreground">PYQ-based / model questions</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 p-5">
            <BookOpenCheck className="h-6 w-6 text-primary" />
            <div>
              <p className="text-2xl font-bold">{byYear.length}</p>
              <p className="text-xs text-muted-foreground">Source references</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="mt-6 rounded-2xl border border-amber-500/20 bg-amber-500/5 p-5">
        <p className="text-sm font-semibold text-amber-500">Honest labelling policy</p>
        <p className="mt-1 text-sm text-muted-foreground">
          No questions are fabricated as PYQs. Sources are classified as{" "}
          <span className="font-medium text-foreground">Actual PYQ</span> (verified against a reliable source),{" "}
          <span className="font-medium text-foreground">PYQ-based</span> (modelled on the official pattern),
          or <span className="font-medium text-foreground">Original practice</span> questions.
          If actual CPRI GA PYQs are unavailable, model questions are clearly shown as such.
        </p>
      </div>

      <div className="mt-6 flex flex-wrap gap-3">
        <Link href="/cpri-ga/practice?scope=pyq">
          <Button>Practice PYQ-labelled questions</Button>
        </Link>
        <Link href="/cpri-ga/practice?scope=all">
          <Button variant="outline">Practice everything</Button>
        </Link>
      </div>

      {byYear.length > 0 && (
        <div className="mt-6">
          <h3 className="mb-2 text-sm font-semibold">By source reference</h3>
          <div className="flex flex-wrap gap-2">
            {byYear.map((b) => (
              <Badge key={b.sourceReference} variant="outline">
                {b.sourceReference ?? "Unknown"} · {b._count}
              </Badge>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}