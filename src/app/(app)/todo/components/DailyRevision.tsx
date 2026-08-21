"use client";

import { useState } from "react";
import { CheckSquare, Square } from "lucide-react";
import { useTodoStore } from "../lib/useTodoStore";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import SixtyDayTracker from "./SixtyDayTracker";

export default function DailyRevision() {
  const [selectedDay, setSelectedDay] = useState(1);
  const { revision, setRevisionCompleted, setFactsRevised, setWeakAreas, setNeedsReRevision } =
    useTodoStore();

  const revisionState = revision[selectedDay] || {
    completed: false,
    factsRevised: "",
    weakAreas: "",
    needsReRevision: "",
  };

  return (
    <div className="space-y-6">
      {/* Day Navigation */}
      <Card>
        <CardHeader className="py-4">
          <CardTitle className="text-lg">Select Day</CardTitle>
        </CardHeader>
        <CardContent>
          <SixtyDayTracker selectedDay={selectedDay} onSelectDay={setSelectedDay} />
        </CardContent>
      </Card>

      {/* Daily Revision Form */}
      <Card>
        <CardHeader className="py-4">
          <CardTitle className="text-lg">Daily Revision - Day {selectedDay}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Completion Checkbox */}
          <div className="flex items-center gap-3 p-4 rounded-lg border bg-white/5">
            <button
              onClick={() => setRevisionCompleted(selectedDay, !revisionState.completed)}
              className="flex h-6 w-6 items-center justify-center rounded border transition-colors"
              aria-label={revisionState.completed ? "Mark as incomplete" : "Mark as complete"}
            >
              {revisionState.completed ? (
                <CheckSquare className="h-5 w-5 text-green-500" />
              ) : (
                <Square className="h-5 w-5 text-muted-foreground" />
              )}
            </button>
            <span className="font-medium">Revision Completed Today</span>
          </div>

          {/* Facts Revised */}
          <div className="space-y-2">
            <label className="text-sm font-medium">Facts/Topics Revised</label>
            <Textarea
              placeholder="List the facts or topics you revised today..."
              value={revisionState.factsRevised}
              onChange={(e) => setFactsRevised(selectedDay, e.target.value)}
              className="min-h-[80px]"
            />
          </div>

          {/* Weak Areas */}
          <div className="space-y-2">
            <label className="text-sm font-medium">Weak Areas Noticed</label>
            <Textarea
              placeholder="What areas need more attention?"
              value={revisionState.weakAreas}
              onChange={(e) => setWeakAreas(selectedDay, e.target.value)}
              className="min-h-[80px]"
            />
          </div>

          {/* Needs Re-Revision */}
          <div className="space-y-2">
            <label className="text-sm font-medium">Needs Re-Revision</label>
            <Textarea
              placeholder="Topics that need another round of revision..."
              value={revisionState.needsReRevision}
              onChange={(e) => setNeedsReRevision(selectedDay, e.target.value)}
              className="min-h-[80px]"
            />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
