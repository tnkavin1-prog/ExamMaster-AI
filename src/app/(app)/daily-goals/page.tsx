import { Metadata } from "next";
import { DailyGoalsClient } from "./DailyGoalsClient";

export const metadata: Metadata = {
  title: "Daily Goals | ExamMaster AI",
  description: "Track your daily study progress for each subject.",
};

export default function DailyGoalsPage() {
  return (
    <div className="container mx-auto p-4 md:p-8 max-w-3xl space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Daily Goals</h1>
        <p className="text-muted-foreground mt-2">
          Check off the subjects you've studied today to maintain your streak and monitor your progress.
        </p>
      </div>
      <DailyGoalsClient />
    </div>
  );
}
