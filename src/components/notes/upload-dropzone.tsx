"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { UploadCloud, FileText, Loader2, CheckCircle2, XCircle } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

const ACCEPT = ".pdf,.docx,.txt";
const MAX_BYTES = 10 * 1024 * 1024;
const ALLOWED_EXT = [".pdf", ".docx", ".txt"];

interface Outcome {
  fileName: string;
  ok: boolean;
  noteId?: string;
  error?: string;
}

function isAllowed(file: File): string | null {
  const lower = file.name.toLowerCase();
  if (!ALLOWED_EXT.some((e) => lower.endsWith(e))) return "Only PDF, DOCX, or TXT files are allowed.";
  if (file.size > MAX_BYTES) return "File exceeds the 10 MB limit.";
  if (file.size === 0) return "File is empty.";
  return null;
}

export function UploadDropzone({ subjectId }: { subjectId: string }) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [outcomes, setOutcomes] = useState<Outcome[]>([]);

  async function handleFiles(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList);

    // Client-side validation first.
    for (const f of files) {
      const err = isAllowed(f);
      if (err) {
        toast.error(`${f.name}: ${err}`);
        return;
      }
    }

    setUploading(true);
    setOutcomes([]);
    try {
      const fd = new FormData();
      fd.append("subjectId", subjectId);
      files.forEach((f) => fd.append("files", f));

      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();

      if (!res.ok) {
        toast.error(data.error ?? "Upload failed.");
        return;
      }
      setOutcomes(data.outcomes ?? []);
      if (data.created > 0) {
        toast.success(`${data.created} note${data.created > 1 ? "s" : ""} created and processed.`);
        router.refresh();
      }
      const failed = (data.outcomes ?? []).filter((o: Outcome) => !o.ok);
      if (failed.length > 0) toast.error(`${failed.length} file(s) could not be processed.`);
    } catch {
      toast.error("Something went wrong during upload.");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div className="space-y-4">
      <motion.div
        whileHover={{ scale: 1.005 }}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          if (!uploading) handleFiles(e.dataTransfer.files);
        }}
        onClick={() => !uploading && inputRef.current?.click()}
        className={cn(
          "flex cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed p-10 text-center transition-colors",
          dragging ? "border-primary bg-primary/5" : "border-border hover:border-primary/50",
          uploading && "pointer-events-none opacity-70"
        )}
      >
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          {uploading ? <Loader2 className="h-7 w-7 animate-spin" /> : <UploadCloud className="h-7 w-7" />}
        </span>
        <div>
          <p className="font-medium">
            {uploading ? "Processing your files…" : "Drag & drop files here, or click to browse"}
          </p>
          <p className="text-sm text-muted-foreground">PDF, DOCX or TXT · up to 10 MB · multiple files</p>
        </div>
        <Button type="button" variant="outline" size="sm" disabled={uploading}>
          <FileText className="h-4 w-4" />
          Choose files
        </Button>
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPT}
          multiple
          className="hidden"
          onChange={(e) => handleFiles(e.target.files)}
        />
      </motion.div>

      {outcomes.length > 0 && (
        <ul className="space-y-1 text-sm">
          {outcomes.map((o, i) => (
            <li key={i} className="flex items-center gap-2">
              {o.ok ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
              ) : (
                <XCircle className="h-4 w-4 text-destructive" />
              )}
              <span className="font-medium">{o.fileName}</span>
              {!o.ok && <span className="text-muted-foreground">— {o.error}</span>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
