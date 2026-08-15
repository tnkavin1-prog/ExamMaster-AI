import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { RecallNav } from "@/components/recall/recall-nav";
import { SettingsClient } from "@/components/recall/settings-client";
import { getRecallSettings } from "@/server/actions/reasoning-recall";

export const metadata = {
  title: "Settings · Recall · Examverse",
};

export default async function RecallSettingsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const res = await getRecallSettings();
  const initial = res.ok && res.data ? res.data : { dailyTarget: 20, sessionSize: 10 };

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
          <p className="text-muted-foreground">Tune how the recall engine schedules your day.</p>
        </div>
        <RecallNav />
      </div>
      <SettingsClient initial={initial} />
    </div>
  );
}