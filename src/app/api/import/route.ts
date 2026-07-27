import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

const importSchema = z.object({
  version: z.number().optional(),
  notes: z
    .array(
      z.object({
        title: z.string(),
        content: z.string(),
        sourceType: z.string().optional(),
        subjectId: z.string().optional(),
        extractedItems: z
          .array(z.object({ type: z.string(), term: z.string().nullish(), content: z.string(), context: z.string().nullish() }))
          .optional(),
      })
    )
    .optional(),
  vocabulary: z
    .array(
      z.object({
        word: z.string(),
        meaning: z.string(),
        pronunciation: z.string().nullish(),
        partOfSpeech: z.string().nullish(),
        rootWord: z.string().nullish(),
        synonyms: z.any().optional(),
        antonyms: z.any().optional(),
        exampleSentence: z.string().nullish(),
        memoryTrick: z.string().nullish(),
        tamilMeaning: z.string().nullish(),
        hindiMeaning: z.string().nullish(),
        subjectId: z.string().nullish(),
      })
    )
    .optional(),
});

/** Import notes + vocabulary from a previously-exported JSON file. */
export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const userId = session.user.id;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON file." }, { status: 400 });
  }

  const parsed = importSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Unrecognised export format." }, { status: 400 });

  const subjects = await prisma.subject.findMany();
  const fallbackSubject = subjects[0];
  if (!fallbackSubject) return NextResponse.json({ error: "No subjects exist to import into." }, { status: 400 });
  const validSubjectIds = new Set(subjects.map((s) => s.id));

  let notesImported = 0;
  let wordsImported = 0;

  for (const n of parsed.data.notes ?? []) {
    const subjectId = n.subjectId && validSubjectIds.has(n.subjectId) ? n.subjectId : fallbackSubject.id;
    await prisma.note.create({
      data: {
        userId,
        subjectId,
        title: n.title.slice(0, 150),
        content: n.content,
        sourceType: n.sourceType ?? "TEXT",
        extractionStatus: "DONE",
        extractedItems: n.extractedItems
          ? {
              create: n.extractedItems.map((i) => ({
                type: i.type,
                term: i.term ?? null,
                content: i.content,
                context: i.context ?? null,
              })),
            }
          : undefined,
      },
    });
    notesImported++;
  }

  for (const w of parsed.data.vocabulary ?? []) {
    const subjectId = w.subjectId && validSubjectIds.has(w.subjectId) ? w.subjectId : null;
    await prisma.vocabularyWord.create({
      data: {
        userId,
        subjectId,
        word: w.word,
        meaning: w.meaning,
        pronunciation: w.pronunciation ?? null,
        partOfSpeech: w.partOfSpeech ?? null,
        rootWord: w.rootWord ?? null,
        synonyms: Array.isArray(w.synonyms) ? w.synonyms : [],
        antonyms: Array.isArray(w.antonyms) ? w.antonyms : [],
        exampleSentence: w.exampleSentence ?? null,
        memoryTrick: w.memoryTrick ?? null,
        tamilMeaning: w.tamilMeaning ?? null,
        hindiMeaning: w.hindiMeaning ?? null,
      },
    });
    wordsImported++;
  }

  return NextResponse.json({ notesImported, wordsImported });
}
