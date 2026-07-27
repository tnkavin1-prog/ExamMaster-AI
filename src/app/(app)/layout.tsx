import { redirect } from "next/navigation";
import { getCurrentUser, getActiveSubjects } from "@/lib/session";
import { Sidebar } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";
import { AmbientBackground } from "@/components/layout/ambient-background";
import { CommandPalette } from "@/components/layout/command-palette";
import { PageTransition } from "@/components/layout/page-transition";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const subjects = await getActiveSubjects();
  const sidebarSubjects = subjects.map((s) => ({
    id: s.id,
    name: s.name,
    slug: s.slug,
    icon: s.icon,
    color: s.color,
  }));

  return (
    <div className="relative flex min-h-screen bg-transparent">
      {/* Dramatic animated backdrop */}
      <AmbientBackground />

      {/* ⌘K command palette (portal-rendered) */}
      <CommandPalette subjects={sidebarSubjects} />

      <Sidebar isAdmin={user.role === "ADMIN"} subjects={sidebarSubjects} />

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar
          user={{
            name: user.name,
            email: user.email,
            level: user.level,
            xp: user.xp,
            currentStreak: user.currentStreak,
          }}
        />
        <main className="flex-1 p-4 lg:p-6">
          <PageTransition>{children}</PageTransition>
        </main>
      </div>
    </div>
  );
}
