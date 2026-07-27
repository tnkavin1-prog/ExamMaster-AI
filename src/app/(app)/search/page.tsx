import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { SearchClient } from "@/components/search/search-client";

export default async function SearchPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Search</h1>
        <p className="text-muted-foreground">Find anything across your notes, vocabulary, quizzes and subjects.</p>
      </div>
      <SearchClient />
    </div>
  );
}
