import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { IdiomsClient } from "@/components/idioms/idioms-client";

export default async function IdiomsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return <IdiomsClient />;
}
