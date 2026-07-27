import mammoth from "mammoth";

export const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB

export const ACCEPTED_MIME: Record<string, "PDF" | "DOCX" | "TXT"> = {
  "application/pdf": "PDF",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "DOCX",
  "text/plain": "TXT",
};

export const ACCEPTED_EXT: Record<string, "PDF" | "DOCX" | "TXT"> = {
  ".pdf": "PDF",
  ".docx": "DOCX",
  ".txt": "TXT",
};

export class ParseError extends Error {}

/** Resolve a source type from mime + filename (mime is unreliable across browsers). */
export function resolveSourceType(
  mime: string,
  fileName: string
): "PDF" | "DOCX" | "TXT" | null {
  if (ACCEPTED_MIME[mime]) return ACCEPTED_MIME[mime];
  const lower = fileName.toLowerCase();
  for (const ext of Object.keys(ACCEPTED_EXT)) {
    if (lower.endsWith(ext)) return ACCEPTED_EXT[ext];
  }
  return null;
}

async function parsePdf(buffer: Buffer): Promise<string> {
  // Import the implementation directly to avoid pdf-parse's debug test-file read.
  const pdfParse = (await import("pdf-parse/lib/pdf-parse.js")).default as (
    b: Buffer
  ) => Promise<{ text: string }>;
  const data = await pdfParse(buffer);
  return data.text ?? "";
}

async function parseDocx(buffer: Buffer): Promise<string> {
  const result = await mammoth.extractRawText({ buffer });
  return result.value ?? "";
}

function parseTxt(buffer: Buffer): string {
  return buffer.toString("utf-8");
}

/** Parse a supported file buffer into plain text. Throws ParseError on failure. */
export async function parseFileToText(
  buffer: Buffer,
  mime: string,
  fileName: string
): Promise<{ text: string; sourceType: "PDF" | "DOCX" | "TXT" }> {
  const sourceType = resolveSourceType(mime, fileName);
  if (!sourceType) {
    throw new ParseError("Unsupported file type. Please upload a PDF, DOCX, or TXT file.");
  }

  try {
    let text = "";
    if (sourceType === "PDF") text = await parsePdf(buffer);
    else if (sourceType === "DOCX") text = await parseDocx(buffer);
    else text = parseTxt(buffer);

    text = text.replace(/\r\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();

    if (!text) {
      throw new ParseError(
        "No readable text found in the file. Scanned/image-only PDFs are not supported."
      );
    }
    return { text, sourceType };
  } catch (err) {
    if (err instanceof ParseError) throw err;
    throw new ParseError(
      `Could not read the ${sourceType} file. It may be corrupted or password-protected.`
    );
  }
}
