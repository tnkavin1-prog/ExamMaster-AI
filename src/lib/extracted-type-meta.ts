import type { ExtractedType } from "@/lib/extraction/extract";

export const EXTRACTED_TYPE_META: Record<
  ExtractedType,
  { label: string; color: string; description: string }
> = {
  FACT: { label: "Facts", color: "#6366f1", description: "Exam-relevant facts" },
  DATE: { label: "Dates", color: "#ef4444", description: "Dates & timelines" },
  NAME: { label: "Names", color: "#0ea5e9", description: "People, places & orgs" },
  DEFINITION: { label: "Definitions", color: "#10b981", description: "Terms & meanings" },
  CONCEPT: { label: "Concepts", color: "#8b5cf6", description: "Principles, laws & theories" },
  FORMULA: { label: "Formulas", color: "#f59e0b", description: "Formulas & equations" },
  EXAM_INFO: { label: "Exam Tips", color: "#ec4899", description: "Tips & key takeaways" },
};

export const EXTRACTED_TYPE_ORDER: ExtractedType[] = [
  "DEFINITION",
  "CONCEPT",
  "FACT",
  "DATE",
  "NAME",
  "FORMULA",
  "EXAM_INFO",
];
