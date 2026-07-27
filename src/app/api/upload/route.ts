import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { saveUploadedFile } from "@/lib/storage";
import { parseFileToText, ParseError, MAX_FILE_BYTES, resolveSourceType } from "@/lib/extraction/parse";
import { extractItems } from "@/lib/extraction/extract";

export const runtime = "nodejs";

interface UploadOutcome {
  fileName: string;
  ok: boolean;
  noteId?: string;
  error?: string;
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const userId = session.user.id;

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ error: "Invalid form data." }, { status: 400 });
  }

  const subjectId = String(form.get("subjectId") ?? "");
  const subject = subjectId ? await prisma.subject.findUnique({ where: { id: subjectId } }) : null;
  if (!subject) {
    return NextResponse.json({ error: "Subject not found." }, { status: 400 });
  }

  const files = form.getAll("files").filter((f): f is File => f instanceof File);
  if (files.length === 0) {
    return NextResponse.json({ error: "No files provided." }, { status: 400 });
  }

  const outcomes: UploadOutcome[] = [];

  for (const file of files) {
    const name = file.name || "upload";
    try {
      if (file.size === 0) throw new ParseError("File is empty.");
      if (file.size > MAX_FILE_BYTES) throw new ParseError("File exceeds the 10 MB limit.");
      if (!resolveSourceType(file.type, name)) {
        throw new ParseError("Unsupported type. Use PDF, DOCX, or TXT.");
      }

      const buffer = Buffer.from(await file.arrayBuffer());
      const { text, sourceType } = await parseFileToText(buffer, file.type, name);
      const storedFilePath = await saveUploadedFile(userId, name, buffer);

      const title = name.replace(/\.[^.]+$/, "").slice(0, 150) || "Untitled note";

      const note = await prisma.note.create({
        data: {
          userId,
          subjectId: subject.id,
          title,
          content: text,
          sourceType,
          originalFileName: name,
          fileSizeBytes: file.size,
          storedFilePath,
          extractionStatus: "PROCESSING",
        },
      });

      try {
        const { items } = await extractItems(text);
        if (items.length > 0) {
          await prisma.extractedItem.createMany({
            data: items.map((i) => ({
              noteId: note.id,
              type: i.type,
              term: i.term,
              content: i.content,
              context: i.context,
            })),
          });
        }
        await prisma.note.update({ where: { id: note.id }, data: { extractionStatus: "DONE" } });
      } catch {
        await prisma.note.update({
          where: { id: note.id },
          data: { extractionStatus: "FAILED", extractionError: "Extraction failed." },
        });
      }

      outcomes.push({ fileName: name, ok: true, noteId: note.id });
    } catch (err) {
      const message = err instanceof ParseError ? err.message : "Could not process this file.";
      outcomes.push({ fileName: name, ok: false, error: message });
    }
  }

  const created = outcomes.filter((o) => o.ok).length;
  return NextResponse.json({ created, outcomes });
}
