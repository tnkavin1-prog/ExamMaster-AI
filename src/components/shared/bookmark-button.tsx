"use client";

import { useState, useTransition } from "react";
import { Bookmark } from "lucide-react";
import { toast } from "sonner";
import { toggleBookmark } from "@/server/actions/bookmarks";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

type BookmarkType = "QUESTION" | "WORD" | "NOTE" | "CONCEPT" | "EXPLANATION";

interface Props {
  type: BookmarkType;
  questionId?: string;
  noteRefId?: string;
  vocabularyWordId?: string;
  extractedItemId?: string;
  initialBookmarked?: boolean;
}

export function BookmarkButton({ initialBookmarked = false, ...target }: Props) {
  const [bookmarked, setBookmarked] = useState(initialBookmarked);
  const [pending, startTransition] = useTransition();

  function onClick() {
    startTransition(async () => {
      const res = await toggleBookmark(target);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      setBookmarked(res.data?.bookmarked ?? false);
      toast.success(res.data?.bookmarked ? "Bookmarked." : "Bookmark removed.");
    });
  }

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={onClick}
      disabled={pending}
      aria-label="Bookmark"
      className={cn(bookmarked && "text-primary")}
    >
      <Bookmark className={cn("h-4 w-4", bookmarked && "fill-current")} />
    </Button>
  );
}
