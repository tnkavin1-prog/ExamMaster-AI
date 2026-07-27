import { redirect } from "next/navigation";
import { Bookmark, FileText, BookMarked, ListChecks } from "lucide-react";
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default async function BookmarksPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const bookmarks = await prisma.bookmark.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    include: {
      question: true,
      noteRef: true,
      vocabularyWord: true,
      extractedItem: true,
    },
  });

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Bookmarks</h1>
        <p className="text-muted-foreground">Everything you&apos;ve saved for quick revision.</p>
      </div>

      {bookmarks.length === 0 ? (
        <p className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
          No bookmarks yet. Tap the bookmark icon on questions, words, notes or explanations to save them here.
        </p>
      ) : (
        <div className="space-y-3">
          {bookmarks.map((b) => {
            let icon = Bookmark;
            let title = "Bookmark";
            let body = "";
            if (b.question) {
              icon = ListChecks;
              title = "Question";
              body = b.question.text;
            } else if (b.vocabularyWord) {
              icon = BookMarked;
              title = b.vocabularyWord.word;
              body = b.vocabularyWord.meaning;
            } else if (b.noteRef) {
              icon = FileText;
              title = b.noteRef.title;
              body = b.noteRef.content.slice(0, 160);
            } else if (b.extractedItem) {
              icon = FileText;
              title = b.extractedItem.term ?? "Note item";
              body = b.extractedItem.content;
            }
            const Icon = icon;
            return (
              <Card key={b.id}>
                <CardContent className="flex items-start gap-3 p-4">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <Icon className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="truncate font-medium">{title}</p>
                      <Badge variant="outline">{b.type}</Badge>
                    </div>
                    <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{body}</p>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
