import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/session";
import { writeFile, mkdir } from "fs/promises";
import { join } from "path";

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const formData = await req.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    // Limit file size (50MB)
    const MAX_SIZE = 50 * 1024 * 1024;
    if (file.size > MAX_SIZE) {
      return NextResponse.json({ error: "File exceeds maximum size of 50MB" }, { status: 400 });
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // Ensure uploads/revision directory exists
    const targetDir = join(process.cwd(), "uploads", "revision");
    await mkdir(targetDir, { recursive: true });

    // Safe sanitized filename
    const sanitizedOriginalName = file.name.replace(/[^a-zA-Z0-9.-]/g, "_");
    const uniqueFilename = `${Date.now()}_${sanitizedOriginalName}`;
    const filePathOnDisk = join(targetDir, uniqueFilename);

    await writeFile(filePathOnDisk, buffer);

    const filePublicUrl = `/api/revision/files/${uniqueFilename}`;

    return NextResponse.json({
      success: true,
      filePath: filePublicUrl,
      fileName: file.name,
      fileSize: file.size,
      fileType: file.type || "application/octet-stream",
    });
  } catch (error: any) {
    console.error("File upload error:", error);
    return NextResponse.json({ error: error.message || "Upload failed" }, { status: 500 });
  }
}
