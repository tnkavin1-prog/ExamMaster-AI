import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { isGeminiEnabled } from "@/lib/ai/gemini";
import { EXTRACTED_TYPE_ORDER } from "@/lib/extracted-type-meta";
import { NoteEditor } from "@/components/notes/note-editor";

export default async function NoteDetailPage({
  params,
}: {
  params: Promise<{ slug: string; noteId: string }>;
}) {
  const { slug, noteId } = await params;
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const note = await prisma.note.findUnique({
    where: { id: noteId },
    include: { extractedItems: true, subject: true },
  });

  // Ownership + slug consistency check.
  if (!note || note.userId !== user.id || note.subject.slug !== slug) notFound();

  // Order items by type group then creation for a stable display.
  const orderIndex = (t: string) => {
    const i = EXTRACTED_TYPE_ORDER.indexOf(t as (typeof EXTRACTED_TYPE_ORDER)[number]);
    return i === -1 ? 999 : i;
  };
  const items = [...note.extractedItems]
    .sort((a, b) => orderIndex(a.type) - orderIndex(b.type))
    .map((i) => ({
      id: i.id,
      type: i.type,
      term: i.term,
      content: i.content,
      context: i.context,
    }));

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <Link
          href={`/subjects/${slug}/notes`}
          className="mb-2 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" /> Back to notes
        </Link>
        <h1 className="truncate text-2xl font-bold tracking-tight">{note.title}</h1>
        <p className="text-sm text-muted-foreground">
          {note.subject.name} · {note.sourceType}
          {note.originalFileName ? ` · ${note.originalFileName}` : ""}
        </p>
      </div>

      <NoteEditor
        note={{
          id: note.id,
          title: note.title,
          content: note.content,
          sourceType: note.sourceType,
          extractionStatus: note.extractionStatus,
        }}
        items={items}
        aiEnabled={isGeminiEnabled()}
      />
    </div>
  );
}
