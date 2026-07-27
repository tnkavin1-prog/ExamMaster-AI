"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { signOut } from "next-auth/react";
import {
  LayoutDashboard,
  BookMarked,
  ListChecks,
  RotateCcw,
  BarChart3,
  Bookmark,
  Search,
  Award,
  Brain,
  User as UserIcon,
  LogOut,
  Search as SearchIcon,
  CornerDownLeft,
  ArrowUp,
  ArrowDown,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { getSubjectIcon } from "@/lib/icons";
import { useUIStore } from "@/stores/ui";
import type { SidebarSubject } from "@/components/layout/sidebar";

interface CommandItem {
  id: string;
  label: string;
  group: string;
  icon: LucideIcon;
  keywords?: string;
  perform: (router: ReturnType<typeof useRouter>) => void;
  color?: string;
}

const NAV: Array<Omit<CommandItem, "perform"> & { href: string }> = [
  { id: "dashboard", label: "Dashboard", group: "Navigate", icon: LayoutDashboard, href: "/dashboard" },
  { id: "vocab", label: "Vocabulary", group: "Navigate", icon: BookMarked, href: "/vocabulary" },
  { id: "quiz", label: "Quizzes", group: "Navigate", icon: ListChecks, href: "/quiz" },
  { id: "reasoning", label: "Reasoning", group: "Navigate", icon: Brain, href: "/reasoning" },
  { id: "revision", label: "Revision", group: "Navigate", icon: RotateCcw, href: "/revision" },
  { id: "analytics", label: "Analytics", group: "Navigate", icon: BarChart3, href: "/analytics" },
  { id: "achievements", label: "Achievements", group: "Navigate", icon: Award, href: "/achievements" },
  { id: "bookmarks", label: "Bookmarks", group: "Navigate", icon: Bookmark, href: "/bookmarks" },
  { id: "search", label: "Search", group: "Navigate", icon: Search, href: "/search" },
];

export function CommandPalette({ subjects }: { subjects: SidebarSubject[] }) {
  const router = useRouter();
  const { commandOpen, setCommandOpen, toggleCommand } = useUIStore();
  const [query, setQuery] = React.useState("");
  const [activeIndex, setActiveIndex] = React.useState(0);
  const listRef = React.useRef<HTMLDivElement | null>(null);

  // Global ⌘K / Ctrl+K shortcut.
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        toggleCommand();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [toggleCommand]);

  // Reset query/selection whenever the palette opens.
  React.useEffect(() => {
    if (commandOpen) {
      setQuery("");
      setActiveIndex(0);
    }
  }, [commandOpen]);

  const items = React.useMemo<CommandItem[]>(() => {
    const nav: CommandItem[] = NAV.map((n) => ({
      ...n,
      perform: (r) => r.push(n.href),
    }));
    const subjectItems: CommandItem[] = subjects.map((s) => ({
      id: `subject-${s.id}`,
      label: s.name,
      group: "Subjects",
      icon: getSubjectIcon(s.icon),
      keywords: "subject",
      color: s.color ?? undefined,
      perform: (r) => r.push(`/subjects/${s.slug}`),
    }));
    const actions: CommandItem[] = [
      {
        id: "profile",
        label: "Open Profile",
        group: "Actions",
        icon: UserIcon,
        perform: (r) => r.push("/profile"),
      },
      {
        id: "logout",
        label: "Log out",
        group: "Actions",
        icon: LogOut,
        keywords: "sign out exit",
        perform: () => signOut({ callbackUrl: "/login" }),
      },
    ];
    return [...nav, ...subjectItems, ...actions];
  }, [subjects]);

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter((i) =>
      `${i.label} ${i.group} ${i.keywords ?? ""}`.toLowerCase().includes(q)
    );
  }, [items, query]);

  // Group filtered items in display order.
  const groups = React.useMemo(() => {
    const order = ["Navigate", "Subjects", "Actions"];
    const map = new Map<string, CommandItem[]>();
    for (const item of filtered) {
      if (!map.has(item.group)) map.set(item.group, []);
      map.get(item.group)!.push(item);
    }
    return order.filter((g) => map.has(g)).map((g) => ({ group: g, items: map.get(g)! }));
  }, [filtered]);

  // Flat list index → item, for keyboard nav.
  const flat = filtered;

  React.useEffect(() => {
    if (activeIndex >= flat.length) setActiveIndex(Math.max(0, flat.length - 1));
  }, [flat.length, activeIndex]);

  const run = (item: CommandItem | undefined) => {
    if (!item) return;
    setCommandOpen(false);
    item.perform(router);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((i) => Math.min(i + 1, flat.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      run(flat[activeIndex]);
    }
  };

  // Keep the active row scrolled into view.
  React.useEffect(() => {
    const el = listRef.current?.querySelector<HTMLElement>(`[data-idx="${activeIndex}"]`);
    el?.scrollIntoView({ block: "nearest" });
  }, [activeIndex]);

  let runningIndex = -1;

  return (
    <DialogPrimitive.Root open={commandOpen} onOpenChange={setCommandOpen}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/60 backdrop-blur-md data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
        <DialogPrimitive.Content
          onKeyDown={onKeyDown}
          className="glass-panel fixed left-1/2 top-[12vh] z-50 w-[92vw] max-w-xl -translate-x-1/2 overflow-hidden rounded-2xl border border-white/10 shadow-glow-lg data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95"
        >
          <DialogPrimitive.Title className="sr-only">Command palette</DialogPrimitive.Title>
          <DialogPrimitive.Description className="sr-only">
            Search and jump to any page, subject, or action.
          </DialogPrimitive.Description>

          {/* Search input */}
          <div className="flex items-center gap-3 border-b border-white/10 px-4">
            <SearchIcon className="h-4 w-4 shrink-0 text-muted-foreground" />
            <input
              autoFocus
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setActiveIndex(0);
              }}
              placeholder="Search pages, subjects, actions…"
              className="h-14 w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
            />
            <kbd className="hidden rounded-md border border-white/10 bg-white/5 px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground sm:inline-block">
              ESC
            </kbd>
          </div>

          {/* Results */}
          <div ref={listRef} className="max-h-[52vh] overflow-y-auto p-2">
            {groups.length === 0 && (
              <p className="px-3 py-8 text-center text-sm text-muted-foreground">
                No results for “{query}”.
              </p>
            )}
            {groups.map(({ group, items: groupItems }) => (
              <div key={group} className="mb-1">
                <p className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  {group}
                </p>
                {groupItems.map((item) => {
                  runningIndex += 1;
                  const idx = runningIndex;
                  const active = idx === activeIndex;
                  return (
                    <button
                      key={item.id}
                      data-idx={idx}
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => run(item)}
                      className={cn(
                        "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition-colors",
                        active ? "bg-primary/15 text-foreground ring-1 ring-primary/25" : "text-muted-foreground"
                      )}
                    >
                      <item.icon
                        className={cn("h-4 w-4 shrink-0", active && "text-primary")}
                        style={item.color ? { color: item.color } : undefined}
                      />
                      <span className="flex-1 truncate text-foreground/90">{item.label}</span>
                      {active && <CornerDownLeft className="h-3.5 w-3.5 text-muted-foreground" />}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>

          {/* Footer hint bar */}
          <div className="flex items-center gap-4 border-t border-white/10 px-4 py-2.5 text-[11px] text-muted-foreground">
            <span className="flex items-center gap-1">
              <ArrowUp className="h-3 w-3" />
              <ArrowDown className="h-3 w-3" /> navigate
            </span>
            <span className="flex items-center gap-1">
              <CornerDownLeft className="h-3 w-3" /> select
            </span>
            <span className="ml-auto flex items-center gap-1">
              <kbd className="rounded border border-white/10 bg-white/5 px-1 py-0.5">⌘</kbd>
              <kbd className="rounded border border-white/10 bg-white/5 px-1 py-0.5">K</kbd>
            </span>
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
