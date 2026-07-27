import { promises as fs } from "fs";
import path from "path";
import crypto from "crypto";

const UPLOAD_ROOT = path.join(process.cwd(), "uploads");

/** Make a filesystem-safe version of a filename. */
function sanitizeFileName(name: string): string {
  const base = path.basename(name).replace(/[^a-zA-Z0-9._-]/g, "_");
  return base.slice(0, 120) || "file";
}

/**
 * Persist an uploaded file buffer under uploads/<userId>/.
 * Returns the path relative to the project root (stored on the Note).
 */
export async function saveUploadedFile(
  userId: string,
  originalName: string,
  buffer: Buffer
): Promise<string> {
  const dir = path.join(UPLOAD_ROOT, userId);
  await fs.mkdir(dir, { recursive: true });

  const unique = crypto.randomBytes(8).toString("hex");
  const safe = sanitizeFileName(originalName);
  const fileName = `${unique}-${safe}`;
  const absPath = path.join(dir, fileName);

  await fs.writeFile(absPath, buffer);

  return path.relative(process.cwd(), absPath).split(path.sep).join("/");
}

/** Delete a stored file by its project-relative path. Never throws. */
export async function deleteStoredFile(relPath: string | null | undefined): Promise<void> {
  if (!relPath) return;
  try {
    const abs = path.join(process.cwd(), relPath);
    // Guard against path traversal outside the uploads directory.
    if (!abs.startsWith(UPLOAD_ROOT)) return;
    await fs.unlink(abs);
  } catch {
    // file already gone — ignore
  }
}
