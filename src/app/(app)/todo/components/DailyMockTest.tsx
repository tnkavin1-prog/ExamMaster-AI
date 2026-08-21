"use client";

import { useState } from "react";
import { CheckSquare, Square } from "lucide-react";
import { useTodoStore } from "../lib/useTodoStore";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import SixtyDayTracker from "./SixtyDayTracker";

export default function DailyMockTest() {
  const [selectedDay, setSelectedDay] = useState(1);
  const { dailyMock, setDailyMockCompleted, setDailyMockScore, setDailyMockTarget, setDailyMockReflection } =
    useTodoStore();

  const mockState = dailyMock[selectedDay] || {
    completed: false,
    score: "",
    target: "",
    reflection: "",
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

      {/* Daily Mock Test Form */}
      <Card>
        <CardHeader className="py-4">
          <CardTitle className="text-lg">Today's Mock Test - Day {selectedDay}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Completion Checkbox */}
          <div className="flex items-center gap-3 p-4 rounded-lg border bg-white/5">
            <button
              onClick={() => setDailyMockCompleted(selectedDay, !mockState.completed)}
              className="flex h-6 w-6 items-center justify-center rounded border transition-colors"
              aria-label={mockState.completed ? "Mark as incomplete" : "Mark as complete"}
            >
              {mockState.completed ? (
                <CheckSquare className="h-5 w-5 text-green-500" />
              ) : (
                <Square className="h-5 w-5 text-muted-foreground" />
              )}
            </button>
            <span className="font-medium">Mock Test Completed</span>
          </div>

          {/* Score and Target */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Score</label>
              <Input
                placeholder="e.g., 85/100"
                value={mockState.score}
                onChange={(e) => setDailyMockScore(selectedDay, e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Target</label>
              <Input
                placeholder="e.g., 90/100"
                value={mockState.target}
                onChange={(e) => setDailyMockTarget(selectedDay, e.target.value)}
              />
            </div>
          </div>

          {/* Reflection */}
          <div className="space-y-2">
            <label className="text-sm font-medium">Reflection</label>
            <Textarea
              placeholder="What went well? What needs improvement?"
              value={mockState.reflection}
              onChange={(e) => setDailyMockReflection(selectedDay, e.target.value)}
              className="min-h-[100px]"
            />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
