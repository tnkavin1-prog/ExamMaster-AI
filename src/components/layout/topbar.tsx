"use client";

import { useRouter } from "next/navigation";
import { signOut } from "next-auth/react";
import { Menu, LogOut, User as UserIcon, Flame, Search, Zap } from "lucide-react";
import { useUIStore } from "@/stores/ui";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export interface TopbarUser {
  name: string | null;
  email: string;
  level: number;
  xp: number;
  currentStreak: number;
}

export function Topbar({ user }: { user: TopbarUser }) {
  const router = useRouter();
  const { toggleSidebar, toggleCommand } = useUIStore();

  const initials =
    (user.name ?? user.email)
      .split(" ")
      .map((p) => p[0])
      .slice(0, 2)
      .join("")
      .toUpperCase() || "U";

  return (
    <header className="glass-panel sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-border/60 px-4 lg:px-6">
      <Button variant="ghost" size="icon" className="lg:hidden" onClick={toggleSidebar}>
        <Menu className="h-5 w-5" />
      </Button>

      {/* ⌘K command palette trigger — the centrepiece of the shell */}
      <button
        onClick={toggleCommand}
        className="group flex h-9 items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 text-sm text-muted-foreground transition-all hover:border-primary/40 hover:text-foreground"
      >
        <Search className="h-4 w-4" />
        <span className="hidden sm:inline">Search or jump to…</span>
        <span className="ml-1 hidden items-center gap-0.5 sm:flex">
          <kbd className="rounded border border-white/10 bg-white/5 px-1.5 py-0.5 text-[10px] font-medium">
            ⌘
          </kbd>
          <kbd className="rounded border border-white/10 bg-white/5 px-1.5 py-0.5 text-[10px] font-medium">
            K
          </kbd>
        </span>
      </button>

      <div className="ml-auto flex items-center gap-2 sm:gap-3">
        <Badge
          variant="secondary"
          className="hidden gap-1 border-orange-500/20 bg-orange-500/10 text-orange-300 sm:flex"
        >
          <Flame className="h-3.5 w-3.5 text-orange-500" />
          {user.currentStreak} day streak
        </Badge>
        <Badge
          variant="outline"
          className="hidden gap-1 border-primary/30 bg-primary/5 text-primary sm:flex"
        >
          <Zap className="h-3.5 w-3.5" />
          Lvl {user.level} · {user.xp} XP
        </Badge>

        <ThemeToggle />

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="rounded-full outline-none ring-offset-background focus-visible:ring-2 focus-visible:ring-ring">
              <Avatar>
                <AvatarFallback className="bg-primary/10 text-primary">{initials}</AvatarFallback>
              </Avatar>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel>
              <div className="flex flex-col">
                <span className="text-sm font-medium">{user.name ?? "Student"}</span>
                <span className="text-xs font-normal text-muted-foreground">{user.email}</span>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => router.push("/profile")}>
              <UserIcon className="h-4 w-4" />
              Profile
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() => signOut({ callbackUrl: "/login" })}
              className="text-destructive focus:text-destructive"
            >
              <LogOut className="h-4 w-4" />
              Log out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
