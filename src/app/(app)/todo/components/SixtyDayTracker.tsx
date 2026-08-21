"use client";

import { useMemo } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { TOTAL_DAYS } from "../types";
import { Button } from "@/components/ui/button";

interface SixtyDayTrackerProps {
  selectedDay: number;
  onSelectDay: (day: number) => void;
}

export default function SixtyDayTracker({ selectedDay, onSelectDay }: SixtyDayTrackerProps) {
  const days = useMemo(() => Array.from({ length: TOTAL_DAYS }, (_, i) => i + 1), []);

  const handlePrevious = () => {
    if (selectedDay > 1) onSelectDay(selectedDay - 1);
  };

  const handleNext = () => {
    if (selectedDay < TOTAL_DAYS) onSelectDay(selectedDay + 1);
  };

  const visibleDays = useMemo(() => {
    const start = Math.max(1, selectedDay - 5);
    const end = Math.min(TOTAL_DAYS, start + 11);
    return days.slice(start - 1, end);
  }, [selectedDay, days]);

  return (
    <div className="space-y-4">
      {/* Navigation Controls */}
      <div className="flex items-center justify-between">
        <Button
          variant="outline"
          size="icon"
          onClick={handlePrevious}
          disabled={selectedDay === 1}
          aria-label="Previous day"
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>

        <span className="text-sm font-medium">
          Day {selectedDay} / {TOTAL_DAYS}
        </span>

        <Button
          variant="outline"
          size="icon"
          onClick={handleNext}
          disabled={selectedDay === TOTAL_DAYS}
          aria-label="Next day"
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>

      {/* Day Selector - Horizontal Scroll */}
      <div className="relative">
        <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-thin scrollbar-thumb-white/20 scrollbar-track-transparent">
          {visibleDays.map((day) => (
            <button
              key={day}
              onClick={() => onSelectDay(day)}
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-sm font-medium transition-all ${
                day === selectedDay
                  ? "bg-primary text-primary-foreground shadow-glow"
                  : "bg-white/5 hover:bg-white/10 text-muted-foreground hover:text-foreground"
              }`}
              aria-label={`Select day ${day}`}
              aria-current={day === selectedDay ? "step" : undefined}
            >
              {day}
            </button>
          ))}
        </div>
      </div>

      {/* Quick Jump */}
      <div className="flex flex-wrap gap-1">
        {[1, 15, 30, 45, 60].map((day) => (
          <button
            key={day}
            onClick={() => onSelectDay(day)}
            className={`px-3 py-1 rounded text-xs font-medium transition-colors ${
              day === selectedDay
                ? "bg-primary/20 text-primary"
                : "bg-white/5 text-muted-foreground hover:bg-white/10"
            }`}
          >
            Day {day}
          </button>
        ))}
      </div>
    </div>
  );
}
