"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Trash2, Plus, Check, X, Loader2 } from "lucide-react";
import { toast } from "sonner";
import {
  addExtractedItem,
  updateExtractedItem,
  deleteExtractedItem,
} from "@/server/actions/notes";
import { EXTRACTED_TYPES, type ExtractedType } from "@/lib/extraction/extract";
import { EXTRACTED_TYPE_META, EXTRACTED_TYPE_ORDER } from "@/lib/extracted-type-meta";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export interface ExtractedItemData {
  id: string;
  type: string;
  term: string | null;
  content: string;
  context: string | null;
}

interface EditState {
  type: ExtractedType;
  term: string;
  content: string;
}

export function ExtractedItemsManager({
  noteId,
  items,
}: {
  noteId: string;
  items: ExtractedItemData[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [edit, setEdit] = useState<EditState | null>(null);
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState<EditState>({ type: "FACT", term: "", content: "" });

  const grouped = EXTRACTED_TYPE_ORDER.map((type) => ({
    type,
    meta: EXTRACTED_TYPE_META[type],
    items: items.filter((i) => i.type === type),
  })).filter((g) => g.items.length > 0);

  function startEdit(item: ExtractedItemData) {
    setEditingId(item.id);
    setEdit({
      type: (EXTRACTED_TYPES as readonly string[]).includes(item.type)
        ? (item.type as ExtractedType)
        : "FACT",
      term: item.term ?? "",
      content: item.content,
    });
  }

  function saveEdit(itemId: string) {
    if (!edit) return;
    if (edit.content.trim().length === 0) {
      toast.error("Content cannot be empty.");
      return;
    }
    startTransition(async () => {
      const res = await updateExtractedItem({
        itemId,
        type: edit.type,
        term: edit.term || null,
        content: edit.content,
        context: null,
      });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success("Item updated.");
      setEditingId(null);
      setEdit(null);
      router.refresh();
    });
  }

  function remove(itemId: string) {
    startTransition(async () => {
      const res = await deleteExtractedItem(itemId);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success("Item deleted.");
      router.refresh();
    });
  }

  function saveNew() {
    if (draft.content.trim().length === 0) {
      toast.error("Content is required.");
      return;
    }
    startTransition(async () => {
      const res = await addExtractedItem({
        noteId,
        type: draft.type,
        term: draft.term || null,
        content: draft.content,
        context: null,
      });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success("Item added.");
      setAdding(false);
      setDraft({ type: "FACT", term: "", content: "" });
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {items.length} extracted item{items.length === 1 ? "" : "s"}
        </p>
        <Button variant="outline" size="sm" onClick={() => setAdding((v) => !v)}>
          <Plus className="h-4 w-4" /> Add item
        </Button>
      </div>

      {adding && (
        <div className="space-y-3 rounded-lg border bg-muted/40 p-4">
          <div className="grid gap-3 sm:grid-cols-[180px_1fr]">
            <TypeSelect value={draft.type} onChange={(t) => setDraft({ ...draft, type: t })} />
            <Input
              placeholder="Term / label (optional)"
              value={draft.term}
              onChange={(e) => setDraft({ ...draft, term: e.target.value })}
            />
          </div>
          <Textarea
            placeholder="Content"
            value={draft.content}
            onChange={(e) => setDraft({ ...draft, content: e.target.value })}
          />
          <div className="flex gap-2">
            <Button size="sm" onClick={saveNew} disabled={pending}>
              {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
              Save
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setAdding(false)}>
              Cancel
            </Button>
          </div>
        </div>
      )}

      {grouped.length === 0 && !adding && (
        <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
          No items yet. Use &ldquo;Add item&rdquo;, or re-run extraction.
        </p>
      )}

      {grouped.map((group) => (
        <div key={group.type}>
          <div className="mb-2 flex items-center gap-2">
            <span
              className="inline-block h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: group.meta.color }}
            />
            <h3 className="text-sm font-semibold">{group.meta.label}</h3>
            <Badge variant="secondary">{group.items.length}</Badge>
          </div>
          <ul className="space-y-2">
            {group.items.map((item) => (
              <li key={item.id} className="rounded-lg border p-3">
                {editingId === item.id && edit ? (
                  <div className="space-y-3">
                    <div className="grid gap-3 sm:grid-cols-[180px_1fr]">
                      <TypeSelect value={edit.type} onChange={(t) => setEdit({ ...edit, type: t })} />
                      <Input
                        placeholder="Term / label (optional)"
                        value={edit.term}
                        onChange={(e) => setEdit({ ...edit, term: e.target.value })}
                      />
                    </div>
                    <Textarea
                      value={edit.content}
                      onChange={(e) => setEdit({ ...edit, content: e.target.value })}
                    />
                    <div className="flex gap-2">
                      <Button size="sm" onClick={() => saveEdit(item.id)} disabled={pending}>
                        {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                        Save
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          setEditingId(null);
                          setEdit(null);
                        }}
                      >
                        <X className="h-4 w-4" /> Cancel
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start gap-3">
                    <div className="min-w-0 flex-1">
                      {item.term && <p className="font-medium">{item.term}</p>}
                      <p className="text-sm text-muted-foreground">{item.content}</p>
                    </div>
                    <div className="flex shrink-0 gap-1">
                      <Button variant="ghost" size="icon" onClick={() => startEdit(item)} aria-label="Edit">
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => remove(item.id)}
                        disabled={pending}
                        aria-label="Delete"
                        className="hover:text-destructive"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

function TypeSelect({
  value,
  onChange,
}: {
  value: ExtractedType;
  onChange: (t: ExtractedType) => void;
}) {
  return (
    <Select value={value} onValueChange={(v) => onChange(v as ExtractedType)}>
      <SelectTrigger>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {EXTRACTED_TYPES.map((t) => (
          <SelectItem key={t} value={t}>
            {EXTRACTED_TYPE_META[t].label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
