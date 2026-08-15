import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { CpriHeader } from "@/components/cpri/cpri-header";
import { MockClient } from "@/components/cpri/mock-client";

export const dynamic = "force-dynamic";

export default async function CpriMockPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  return (
    <div>
      <CpriHeader
        title="Mock Tests"
        description="GA mini / standard / full mocks and the full CPRI simulation (100 questions, 4 sections, -0.25 per wrong)."
        crumb="Mock Test"
      />
      <MockClient />
    </div>
  );
}