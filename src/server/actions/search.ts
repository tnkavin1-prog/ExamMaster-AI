"use server";

import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";

export interface SearchHit {
  kind: "note" | "word" | "question" | "subject" | "concept";
  id: string;
  title: string;
  snippet: string;
  href: string;
}

/**
 * Global search across the user's notes, vocabulary, questions, extracted
 * concepts, and the subject catalogue. SQLite `contains` is case-insensitive
 * for ASCII by default.
 */
export async function globalSearch(query: string): Promise<SearchHit[]> {
  const user = await getCurrentUser();
  if (!user) return [];
  const q = query.trim();
  if (q.length < 2) return [];

  const [notes, words, questions, items, subjects] = await Promise.all([
    prisma.note.findMany({
      where: { userId: user.id, OR: [{ title: { contains: q } }, { content: { contains: q } }] },
      include: { subject: true },
      take: 8,
    }),
    prisma.vocabularyWord.findMany({
      where: { userId: user.id, OR: [{ word: { contains: q } }, { meaning: { contains: q } }] },
      take: 8,
    }),
    prisma.question.findMany({
      where: { userId: user.id, text: { contains: q } },
      take: 8,
    }),
    prisma.extractedItem.findMany({
      where: { note: { userId: user.id }, OR: [{ term: { contains: q } }, { content: { contains: q } }] },
      include: { note: { include: { subject: true } } },
      take: 8,
    }),
    prisma.subject.findMany({
      where: { isActive: true, OR: [{ name: { contains: q } }, { description: { contains: q } }] },
      take: 5,
    }),
  ]);

  const hits: SearchHit[] = [];

  for (const n of notes) {
    hits.push({
      kind: "note",
      id: n.id,
      title: n.title,
      snippet: n.content.slice(0, 140),
      href: `/subjects/${n.subject.slug}/notes/${n.id}`,
    });
  }
  for (const w of words) {
    hits.push({ kind: "word", id: w.id, title: w.word, snippet: w.meaning, href: `/vocabulary` });
  }
  for (const qq of questions) {
    hits.push({
      kind: "question",
      id: qq.id,
      title: "Question",
      snippet: qq.text,
      href: qq.quizId ? `/quiz/${qq.quizId}` : "/quiz",
    });
  }
  for (const it of items) {
    hits.push({
      kind: "concept",
      id: it.id,
      title: it.term ?? "Note item",
      snippet: it.content,
      href: `/subjects/${it.note.subject.slug}/notes/${it.noteId}`,
    });
  }
  for (const s of subjects) {
    hits.push({
      kind: "subject",
      id: s.id,
      title: s.name,
      snippet: s.description ?? "",
      href: `/subjects/${s.slug}`,
    });
  }

  return hits;
}
