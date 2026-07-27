import {
  Brain,
  Landmark,
  ScrollText,
  BookOpenText,
  Globe2,
  Newspaper,
  Calculator,
  BookOpen,
  type LucideIcon,
} from "lucide-react";

/** Maps a subject's stored icon name to a Lucide component. */
const ICON_MAP: Record<string, LucideIcon> = {
  Brain,
  Landmark,
  ScrollText,
  BookOpenText,
  Globe2,
  Newspaper,
  Calculator,
};

export function getSubjectIcon(name?: string | null): LucideIcon {
  if (name && ICON_MAP[name]) return ICON_MAP[name];
  return BookOpen;
}
