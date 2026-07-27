"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Save, RefreshCw, Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { updateNote, reExtractNote } from "@/server/actions/notes";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  ExtractedItemsManager,
  type ExtractedItemData,
} from "@/components/notes/extracted-items-manager";

interface NoteEditorProps {
  note: {
    id: string;
    title: string;
    content: string;
    sourceType: string;
    extractionStatus: string;
  };
  items: ExtractedItemData[];
  aiEnabled: boolean;
}

export function NoteEditor({ note, items, aiEnabled }: NoteEditorProps) {
  const router = useRouter();
  const [title, setTitle] = useState(note.title);
  const [content, setContent] = useState(note.content);
  const [saving, startSaving] = useTransition();
  const [reextracting, startReextract] = useTransition();

  const dirty = title !== note.title || content !== note.content;

  function save() {
    if (title.trim().length < 2) return toast.error("Title must be at least 2 characters.");
    startSaving(async () => {
      const res = await updateNote({ noteId: note.id, title, content });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success("Note saved.");
      router.refresh();
    });
  }

  function reextract() {
    startReextract(async () => {
      const res = await reExtractNote(note.id);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success("Extraction re-run complete.");
      router.refresh();
    });
  }

  return (
    <Tabs defaultValue="content" className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <TabsList>
          <TabsTrigger value="content">Note</TabsTrigger>
          <TabsTrigger value="items">Extracted items ({items.length})</TabsTrigger>
        </TabsList>
        <Badge variant="outline" className="gap-1">
          <Sparkles className="h-3 w-3" />
          {aiEnabled ? "Gemini AI" : "Offline extraction"}
        </Badge>
      </div>

      <TabsContent value="content" className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="note-title">Title</Label>
          <Input id="note-title" value={title} onChange={(e) => setTitle(e.target.value)} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="note-content">Content</Label>
          <Textarea
            id="note-content"
            rows={16}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            className="font-mono text-sm leading-relaxed"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <Button onClick={save} disabled={saving || !dirty}>
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Save changes
          </Button>
          <Button variant="outline" onClick={reextract} disabled={reextracting}>
            {reextracting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <RefreshCw className="h-4 w-4" />
            )}
            Re-run extraction
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">
          Re-running extraction replaces the current extracted items based on the latest content.
        </p>
      </TabsContent>

      <TabsContent value="items">
        <ExtractedItemsManager noteId={note.id} items={items} />
      </TabsContent>
    </Tabs>
  );
}
