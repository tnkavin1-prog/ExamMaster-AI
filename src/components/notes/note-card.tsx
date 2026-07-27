"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FileText, FileType, Trash2, Loader2, Layers } from "lucide-react";
import { toast } from "sonner";
import { deleteNote } from "@/server/actions/notes";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogClose,
} from "@/components/ui/dialog";

export interface NoteCardData {
  id: string;
  title: string;
  sourceType: string;
  extractionStatus: string;
  itemCount: number;
  createdAt: string;
}

function sourceIcon(sourceType: string) {
  if (sourceType === "PDF") return FileType;
  if (sourceType === "DOCX") return FileText;
  return Layers;
}

export function NoteCard({ note, slug }: { note: NoteCardData; slug: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const Icon = sourceIcon(note.sourceType);

  function onDelete() {
    startTransition(async () => {
      const res = await deleteNote(note.id);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success("Note deleted.");
      setOpen(false);
      router.refresh();
    });
  }

  return (
    <Card className="transition-all hover:shadow-md">
      <CardContent className="flex items-center gap-4 p-4">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <Icon className="h-5 w-5" />
        </span>
        <Link href={`/subjects/${slug}/notes/${note.id}`} className="min-w-0 flex-1">
          <p className="truncate font-medium hover:underline">{note.title}</p>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <Badge variant="outline">{note.sourceType}</Badge>
            <span>{note.itemCount} items</span>
            {note.extractionStatus === "PROCESSING" && <span>· processing…</span>}
            {note.extractionStatus === "FAILED" && (
              <span className="text-destructive">· extraction failed</span>
            )}
            <span>· {new Date(note.createdAt).toLocaleDateString("en-IN")}</span>
          </div>
        </Link>

        <Button
          variant="ghost"
          size="icon"
          aria-label="Delete note"
          onClick={() => setOpen(true)}
          className="text-muted-foreground hover:text-destructive"
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </CardContent>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete this note?</DialogTitle>
            <DialogDescription>
              &ldquo;{note.title}&rdquo; and all of its extracted items will be permanently removed.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline">Cancel</Button>
            </DialogClose>
            <Button variant="destructive" onClick={onDelete} disabled={pending}>
              {pending && <Loader2 className="h-4 w-4 animate-spin" />}
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
