"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Upload, PlayCircle, ListOrdered, BarChart3, Settings, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

const NAV: Array<{ href: string; label: string; icon: LucideIcon }> = [
  { href: "/recall", label: "Dashboard", icon: LayoutDashboard },
  { href: "/recall/sources", label: "Import", icon: Upload },
  { href: "/recall/learn", label: "Learn", icon: PlayCircle },
  { href: "/recall/review", label: "Review", icon: ListOrdered },
  { href: "/recall/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/recall/settings", label: "Settings", icon: Settings },
];

export function RecallNav() {
  const pathname = usePathname();
  return (
    <div className="flex flex-wrap items-center gap-1 rounded-2xl border border-border/60 bg-white/5 p-1 backdrop-blur-md">
      {NAV.map((item) => {
        const active = pathname === item.href || pathname.startsWith(item.href + "/");
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "flex items-center gap-2 rounded-xl px-3 py-1.5 text-sm font-medium transition-colors",
              active
                ? "bg-primary/15 text-primary ring-1 ring-primary/25"
                : "text-muted-foreground hover:bg-white/5 hover:text-foreground"
            )}
          >
            <item.icon className="h-4 w-4" />
            {item.label}
          </Link>
        );
      })}
    </div>
  );
}