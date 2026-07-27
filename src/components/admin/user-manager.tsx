"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Shield, ShieldOff, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { setUserRole, deleteUser } from "@/server/actions/admin";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export interface AdminUser {
  id: string;
  name: string | null;
  email: string;
  role: string;
  xp: number;
  level: number;
  isSelf: boolean;
}

export function UserManager({ users }: { users: AdminUser[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function toggleRole(u: AdminUser) {
    startTransition(async () => {
      const res = await setUserRole({ userId: u.id, role: u.role === "ADMIN" ? "USER" : "ADMIN" });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success("Role updated.");
      router.refresh();
    });
  }

  function remove(u: AdminUser) {
    if (!confirm(`Delete ${u.email}? This removes all their data.`)) return;
    startTransition(async () => {
      const res = await deleteUser(u.id);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success("User deleted.");
      router.refresh();
    });
  }

  return (
    <div className="space-y-2">
      {users.map((u) => (
        <Card key={u.id}>
          <CardContent className="flex items-center gap-3 p-4">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <p className="truncate font-medium">{u.name ?? "Unnamed"}</p>
                <Badge variant={u.role === "ADMIN" ? "default" : "secondary"}>{u.role}</Badge>
                {u.isSelf && <Badge variant="outline">you</Badge>}
              </div>
              <p className="truncate text-sm text-muted-foreground">{u.email}</p>
            </div>
            <span className="hidden text-xs text-muted-foreground sm:block">
              Lvl {u.level} · {u.xp} XP
            </span>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => toggleRole(u)}
              disabled={pending || u.isSelf}
              aria-label="Toggle admin"
            >
              {u.role === "ADMIN" ? <ShieldOff className="h-4 w-4" /> : <Shield className="h-4 w-4" />}
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="hover:text-destructive"
              onClick={() => remove(u)}
              disabled={pending || u.isSelf}
              aria-label="Delete user"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
