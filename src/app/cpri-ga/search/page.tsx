import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { CpriHeader } from "@/components/cpri/cpri-header";
import { SearchClient } from "@/components/cpri/search-client";

export const dynamic = "force-dynamic";

export default async function CpriSearchPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  return (
    <div>
      <CpriHeader
        title="Search"
        description="Find facts, questions, topics and current affairs across the CPRI GA engine."
        crumb="Search"
      />
      <SearchClient />
    </div>
  );
}