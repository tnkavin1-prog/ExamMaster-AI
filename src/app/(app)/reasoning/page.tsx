import { redirect } from "next/navigation";
import { Brain } from "lucide-react";
import { getCurrentUser } from "@/lib/session";
import { ReasoningQuiz } from "@/components/reasoning/reasoning-quiz";

export const metadata = {
  title: "Reasoning Practice · ExamMaster AI",
  description: "Unlimited procedurally-generated General Intelligence & Reasoning questions.",
};

export default async function ReasoningPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
          <Brain className="h-6 w-6 text-primary" /> Reasoning
        </h1>
        <p className="text-muted-foreground">
          General Intelligence &amp; Reasoning for SSC, RRB, Banking, CPRI &amp; State PSC — every question
          generated fresh by algorithm, never from a fixed bank.
        </p>
      </div>
      <ReasoningQuiz />
    </div>
  );
}
