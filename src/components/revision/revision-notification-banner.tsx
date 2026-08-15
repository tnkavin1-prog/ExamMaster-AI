"use client";

import { useState, useEffect } from "react";
import { Bell, BellRing, Sparkles, X, Check } from "lucide-react";
import { Button } from "@/components/ui/button";

export interface RevisionNotificationBannerProps {
  todaysCount: number;
  overdueCount: number;
  onOpenTodaysRevision: () => void;
}

export function RevisionNotificationBanner({
  todaysCount,
  overdueCount,
  onOpenTodaysRevision,
}: RevisionNotificationBannerProps) {
  const [dismissed, setDismissed] = useState(false);
  const [notificationPermission, setNotificationPermission] = useState<NotificationPermission | "unsupported">("default");

  useEffect(() => {
    if (typeof window !== "undefined" && "Notification" in window) {
      setNotificationPermission(Notification.permission);
    } else {
      setNotificationPermission("unsupported");
    }
  }, []);

  const requestBrowserNotificationPermission = async () => {
    if (typeof window !== "undefined" && "Notification" in window) {
      try {
        const perm = await Notification.requestPermission();
        setNotificationPermission(perm);
        if (perm === "granted" && todaysCount > 0) {
          new Notification("Examverse Revision Reminder", {
            body: `You have ${todaysCount} topic(s) due for revision today!`,
            icon: "/favicon.ico",
          });
        }
      } catch (err) {
        console.error("Browser notification request error:", err);
      }
    }
  };

  if (dismissed || todaysCount === 0) return null;

  return (
    <div className="relative overflow-hidden rounded-xl border border-amber-500/30 bg-gradient-to-r from-amber-500/10 via-purple-500/10 to-teal-500/10 p-4 shadow-sm transition-all">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-500/20 text-amber-300">
            <BellRing className="h-5 w-5 animate-pulse" />
          </div>
          <div>
            <h4 className="text-sm font-bold flex items-center gap-1.5">
              🔔 You have {todaysCount} topic{todaysCount === 1 ? "" : "s"} to revise today!
              {overdueCount > 0 && (
                <span className="text-xs font-semibold text-rose-400">
                  ({overdueCount} overdue)
                </span>
              )}
            </h4>
            <p className="text-xs text-muted-foreground mt-0.5">
              Spaced repetition works best when completed daily. Keep your streak alive!
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {notificationPermission === "default" && (
            <Button
              size="sm"
              variant="outline"
              className="text-xs gap-1 border-white/20"
              onClick={requestBrowserNotificationPermission}
            >
              <Bell className="h-3.5 w-3.5 text-amber-400" />
              Enable Reminders
            </Button>
          )}

          {notificationPermission === "granted" && (
            <span className="text-[11px] text-emerald-400 flex items-center gap-1">
              <Check className="h-3 w-3" /> Reminders Active
            </span>
          )}

          <Button
            size="sm"
            className="text-xs font-semibold bg-primary hover:bg-primary/90 text-primary-foreground gap-1"
            onClick={onOpenTodaysRevision}
          >
            <Sparkles className="h-3.5 w-3.5" />
            Revise Now
          </Button>

          <Button
            size="icon"
            variant="ghost"
            className="h-8 w-8 text-muted-foreground hover:text-foreground"
            onClick={() => setDismissed(true)}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
