"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, Pencil, Trash2, Loader2, Check } from "lucide-react";
import { toast } from "sonner";
import { createSubject, updateSubject, deleteSubject } from "@/server/actions/admin";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export interface AdminSubject {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  icon: string | null;
  color: string | null;
  isActive: boolean;
  noteCount: number;
}

const EMPTY = { name: "", description: "", icon: "BookOpen", color: "#6366f1" };

export function SubjectManager({ subjects }: { subjects: AdminSubject[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [creating, setCreating] = useState(false);
  const [draft, setDraft] = useState(EMPTY);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [edit, setEdit] = useState(EMPTY);

  function add() {
    if (draft.name.trim().length < 2) return toast.error("Name is too short.");
    startTransition(async () => {
      const res = await createSubject(draft);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success("Subject created.");
      setDraft(EMPTY);
      setCreating(false);
      router.refresh();
    });
  }

  function startEdit(s: AdminSubject) {
    setEditingId(s.id);
    setEdit({ name: s.name, description: s.description ?? "", icon: s.icon ?? "BookOpen", color: s.color ?? "#6366f1" });
  }

  function saveEdit(id: string) {
    startTransition(async () => {
      const res = await updateSubject({ id, ...edit });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success("Subject updated.");
      setEditingId(null);
      router.refresh();
    });
  }

  function remove(id: string, noteCount: number) {
    if (noteCount > 0 && !confirm("This subject has notes. Deleting it removes them too. Continue?")) return;
    startTransition(async () => {
      const res = await deleteSubject(id);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success("Subject deleted.");
      router.refresh();
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button variant="outline" size="sm" onClick={() => setCreating((v) => !v)}>
          <Plus className="h-4 w-4" /> Add subject
        </Button>
      </div>

      {creating && (
        <Card>
          <CardContent className="grid gap-3 p-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Name</Label>
              <Input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label>Lucide icon name</Label>
              <Input value={draft.icon} onChange={(e) => setDraft({ ...draft, icon: e.target.value })} />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label>Description</Label>
              <Input value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label>Color</Label>
              <Input type="color" value={draft.color} onChange={(e) => setDraft({ ...draft, color: e.target.value })} />
            </div>
            <div className="flex items-end">
              <Button onClick={add} disabled={pending}>
                {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                Create
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="space-y-2">
        {subjects.map((s) => (
          <Card key={s.id}>
            <CardContent className="p-4">
              {editingId === s.id ? (
                <div className="grid gap-3 sm:grid-cols-2">
                  <Input value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} />
                  <Input value={edit.icon} onChange={(e) => setEdit({ ...edit, icon: e.target.value })} />
                  <Input
                    className="sm:col-span-2"
                    value={edit.description}
                    onChange={(e) => setEdit({ ...edit, description: e.target.value })}
                  />
                  <Input type="color" value={edit.color} onChange={(e) => setEdit({ ...edit, color: e.target.value })} />
                  <div className="flex gap-2">
                    <Button size="sm" onClick={() => saveEdit(s.id)} disabled={pending}>
                      <Check className="h-4 w-4" /> Save
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => setEditingId(null)}>
                      Cancel
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-3">
                  <span
                    className="h-8 w-8 shrink-0 rounded-lg"
                    style={{ backgroundColor: s.color ?? "#6366f1" }}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="truncate font-medium">{s.name}</p>
                      {!s.isActive && <Badge variant="outline">hidden</Badge>}
                      <Badge variant="secondary">{s.noteCount} notes</Badge>
                    </div>
                    <p className="truncate text-sm text-muted-foreground">{s.description}</p>
                  </div>
                  <Button variant="ghost" size="icon" onClick={() => startEdit(s)} aria-label="Edit">
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="hover:text-destructive"
                    onClick={() => remove(s.id, s.noteCount)}
                    disabled={pending}
                    aria-label="Delete"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
