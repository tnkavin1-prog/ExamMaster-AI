import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { CpriHeader } from "@/components/cpri/cpri-header";
import { SettingsClient } from "@/components/cpri/settings-client";

export const dynamic = "force-dynamic";

export default async function CpriSettingsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  return (
    <div>
      <CpriHeader
        title="Settings"
        description="Daily targets and preferences for the CPRI GA engine."
        crumb="Settings"
      />
      <SettingsClient />
    </div>
  );
}