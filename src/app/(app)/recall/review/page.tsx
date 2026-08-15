import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { RecallNav } from "@/components/recall/recall-nav";
import { ReviewClient } from "@/components/recall/review-client";

export const metadata = {
  title: "Review · Recall · Examverse",
};

export default async function RecallReviewPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Review</h1>
          <p className="text-muted-foreground">
            Self-test against a bucket of your bank without a fixed session shell.
          </p>
        </div>
        <RecallNav />
      </div>
      <ReviewClient />
    </div>
  );
}