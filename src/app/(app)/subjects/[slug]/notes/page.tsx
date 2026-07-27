import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, Upload, Type } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { UploadDropzone } from "@/components/notes/upload-dropzone";
import { TextNoteForm } from "@/components/notes/text-note-form";
import { NoteCard } from "@/components/notes/note-card";

export default async function SubjectNotesPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const subject = await prisma.subject.findUnique({ where: { slug } });
  if (!subject || !subject.isActive) notFound();

  const notes = await prisma.note.findMany({
    where: { userId: user.id, subjectId: subject.id },
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { extractedItems: true } } },
  });

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <Link
          href={`/subjects/${slug}`}
          className="mb-2 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" /> {subject.name}
        </Link>
        <h1 className="text-2xl font-bold tracking-tight">Notes</h1>
        <p className="text-muted-foreground">
          Upload files or paste text. We extract facts, dates, names, definitions, concepts and formulas.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Add notes</CardTitle>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="upload">
            <TabsList>
              <TabsTrigger value="upload">
                <Upload className="h-4 w-4" /> Upload file
              </TabsTrigger>
              <TabsTrigger value="text">
                <Type className="h-4 w-4" /> Paste text
              </TabsTrigger>
            </TabsList>
            <TabsContent value="upload">
              <UploadDropzone subjectId={subject.id} />
            </TabsContent>
            <TabsContent value="text">
              <TextNoteForm subjectId={subject.id} />
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      <div>
        <h2 className="mb-3 text-lg font-semibold">Your notes ({notes.length})</h2>
        {notes.length === 0 ? (
          <p className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
            No notes yet. Upload a file or paste some text to get started.
          </p>
        ) : (
          <div className="space-y-3">
            {notes.map((n) => (
              <NoteCard
                key={n.id}
                slug={slug}
                note={{
                  id: n.id,
                  title: n.title,
                  sourceType: n.sourceType,
                  extractionStatus: n.extractionStatus,
                  itemCount: n._count.extractedItems,
                  createdAt: n.createdAt.toISOString(),
                }}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
