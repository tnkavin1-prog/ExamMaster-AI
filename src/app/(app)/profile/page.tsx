import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ProfileForm } from "@/components/profile/profile-form";

export default async function ProfilePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const examDate = user.examDate ? new Date(user.examDate).toISOString().slice(0, 10) : "";

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold tracking-tight">Profile</h1>
        <Badge variant="secondary">
          Level {user.level} · {user.xp} XP
        </Badge>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Your details & goals</CardTitle>
        </CardHeader>
        <CardContent>
          <ProfileForm
            initial={{
              name: user.name ?? "",
              targetExam: user.targetExam ?? "",
              examDate,
              dailyGoalMinutes: user.dailyGoalMinutes,
              weeklyGoalMinutes: user.weeklyGoalMinutes,
              languagePreference: user.languagePreference,
            }}
          />
        </CardContent>
      </Card>
    </div>
  );
}
