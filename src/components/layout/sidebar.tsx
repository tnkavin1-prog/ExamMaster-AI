"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import {
  LayoutDashboard,
  BookMarked,
  ListChecks,
  RotateCcw,
  BarChart3,
  Bookmark,
  Search,
  Shield,
  GraduationCap,
  Award,
  Brain,
  PanelLeftClose,
  PanelLeftOpen,
  X,
  CheckSquare,
  Languages,
  Zap,
  Repeat2,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { getSubjectIcon } from "@/lib/icons";
import { useUIStore } from "@/stores/ui";
import { Button } from "@/components/ui/button";

export interface SidebarSubject {
  id: string;
  name: string;
  slug: string;
  icon: string | null;
  color: string | null;
}

const MAIN_NAV: Array<{ href: string; label: string; icon: LucideIcon }> = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/daily-goals", label: "Daily Goals", icon: CheckSquare },
  { href: "/cpri-ga", label: "CPRI GA", icon: Zap },
  { href: "/idioms", label: "Idioms", icon: Languages },
  { href: "/vocabulary", label: "Vocabulary", icon: BookMarked },
  { href: "/quiz", label: "Quizzes", icon: ListChecks },
  { href: "/reasoning", label: "Reasoning", icon: Brain },
  { href: "/recall", label: "Recall", icon: Repeat2 },
  { href: "/revision", label: "Revision", icon: RotateCcw },
  { href: "/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/achievements", label: "Achievements", icon: Award },
  { href: "/bookmarks", label: "Bookmarks", icon: Bookmark },
  { href: "/search", label: "Search", icon: Search },
];

export function Sidebar({
  subjects,
  isAdmin,
}: {
  subjects: SidebarSubject[];
  isAdmin: boolean;
}) {
  const pathname = usePathname();
  const { sidebarOpen, setSidebar, sidebarCollapsed, toggleCollapsed } = useUIStore();

  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(href + "/");

  const collapsed = sidebarCollapsed;

  return (
    <>
      {/* Mobile backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/50 backdrop-blur-sm lg:hidden"
          onClick={() => setSidebar(false)}
        />
      )}

      <aside
        className={cn(
          "glass-panel fixed inset-y-0 left-0 z-40 flex flex-col border-r border-white/10 transition-[width,transform] duration-300 lg:static lg:translate-x-0",
          collapsed ? "lg:w-[78px]" : "w-64",
          sidebarOpen ? "w-64 translate-x-0" : "-translate-x-full"
        )}
      >
        {/* Brand */}
        <div className="flex h-16 items-center justify-between gap-2 border-b border-white/10 px-4">
          <Link
            href="/dashboard"
            className={cn("flex items-center gap-2 font-semibold", collapsed && "lg:justify-center")}
          >
            <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-teal-400 to-violet-500 text-white shadow-glow">
              <GraduationCap className="h-5 w-5" />
              <span className="absolute inset-0 rounded-xl ring-1 ring-inset ring-white/25" />
            </span>
            {!collapsed && <span className="text-gradient text-[15px]">Examverse</span>}
          </Link>
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            onClick={() => setSidebar(false)}
          >
            <X className="h-5 w-5" />
          </Button>
        </div>

        <nav className="flex-1 space-y-6 overflow-y-auto overflow-x-hidden px-3 py-4">
          <div className="space-y-1">
            {MAIN_NAV.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  title={collapsed ? item.label : undefined}
                  onClick={() => setSidebar(false)}
                  className={cn(
                    "group/nav relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all",
                    collapsed && "lg:justify-center lg:px-0",
                    active
                      ? "text-primary"
                      : "text-muted-foreground hover:bg-white/5 hover:text-foreground"
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="sidebar-active"
                      className="absolute inset-0 -z-10 rounded-xl bg-primary/12 ring-1 ring-primary/25 shadow-[0_0_24px_-6px_hsl(var(--primary)/0.7)]"
                      transition={{ type: "spring", stiffness: 400, damping: 34 }}
                    />
                  )}
                  {active && !collapsed && (
                    <motion.span
                      layoutId="sidebar-bar"
                      className="absolute inset-y-2 left-0 w-0.5 rounded-r bg-gradient-to-b from-white to-white/40"
                    />
                  )}
                  <item.icon className="h-[18px] w-[18px] shrink-0" />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </Link>
              );
            })}
          </div>

          {subjects.length > 0 && (
            <div>
              {!collapsed && (
                <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Subjects
                </p>
              )}
              <div className="space-y-1">
                {subjects.map((s) => {
                  const Icon = getSubjectIcon(s.icon);
                  const href = `/subjects/${s.slug}`;
                  const active = isActive(href);
                  return (
                    <Link
                      key={s.id}
                      href={href}
                      title={collapsed ? s.name : undefined}
                      onClick={() => setSidebar(false)}
                      className={cn(
                        "flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition-colors",
                        collapsed && "lg:justify-center lg:px-0",
                        active
                          ? "bg-white/5 text-foreground ring-1 ring-white/10"
                          : "text-muted-foreground hover:bg-white/5 hover:text-foreground"
                      )}
                    >
                      <Icon
                        className="h-[18px] w-[18px] shrink-0"
                        style={{ color: s.color ?? undefined }}
                      />
                      {!collapsed && <span className="truncate">{s.name}</span>}
                    </Link>
                  );
                })}
              </div>
            </div>
          )}

          {isAdmin && (
            <div className="space-y-1">
              {!collapsed && (
                <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Admin
                </p>
              )}
              <Link
                href="/admin"
                title={collapsed ? "Admin Panel" : undefined}
                onClick={() => setSidebar(false)}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors",
                  collapsed && "lg:justify-center lg:px-0",
                  isActive("/admin")
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground hover:bg-white/5 hover:text-foreground"
                )}
              >
                <Shield className="h-[18px] w-[18px] shrink-0" />
                {!collapsed && "Admin Panel"}
              </Link>
            </div>
          )}
        </nav>

        {/* Desktop collapse toggle */}
        <div className="hidden border-t border-white/10 p-3 lg:block">
          <button
            onClick={toggleCollapsed}
            className={cn(
              "flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-white/5 hover:text-foreground",
              collapsed && "justify-center px-0"
            )}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? (
              <PanelLeftOpen className="h-[18px] w-[18px]" />
            ) : (
              <>
                <PanelLeftClose className="h-[18px] w-[18px]" />
                <span>Collapse</span>
              </>
            )}
          </button>
        </div>
      </aside>
    </>
  );
}
