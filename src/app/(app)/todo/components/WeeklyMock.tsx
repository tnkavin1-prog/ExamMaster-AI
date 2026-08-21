"use client";

import { CheckSquare, Square } from "lucide-react";
import { useTodoStore } from "../lib/useTodoStore";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

export default function WeeklyMock() {
  const { weeklyMocks, setWeeklyMockCompleted, setWeeklyMockScore, setWeeklyMockAccuracy, setWeeklyMockTime, setWeeklyMockWeakAreas, setWeeklyMockRemarks } =
    useTodoStore();

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">Weekly Mock Tests</h2>
        <p className="text-sm text-muted-foreground">Track your full mock tests across the 60-day period</p>
      </div>

      <div className="grid gap-4">
        {weeklyMocks.map((mock) => (
          <Card key={mock.weekNumber}>
            <CardHeader className="py-4">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setWeeklyMockCompleted(mock.weekNumber, !mock.completed)}
                  className="flex h-6 w-6 items-center justify-center rounded border transition-colors"
                  aria-label={mock.completed ? "Mark as incomplete" : "Mark as complete"}
                >
                  {mock.completed ? (
                    <CheckSquare className="h-5 w-5 text-green-500" />
                  ) : (
                    <Square className="h-5 w-5 text-muted-foreground" />
                  )}
                </button>
                <CardTitle className="text-lg">Week {mock.weekNumber}</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Score</label>
                  <Input
                    placeholder="e.g., 85/100"
                    value={mock.score}
                    onChange={(e) => setWeeklyMockScore(mock.weekNumber, e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Accuracy</label>
                  <Input
                    placeholder="e.g., 92%"
                    value={mock.accuracy}
                    onChange={(e) => setWeeklyMockAccuracy(mock.weekNumber, e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Time Taken</label>
                  <Input
                    placeholder="e.g., 55 min"
                    value={mock.time}
                    onChange={(e) => setWeeklyMockTime(mock.weekNumber, e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Weak Areas</label>
                <Textarea
                  placeholder="Topics that need improvement..."
                  value={mock.weakAreas}
                  onChange={(e) => setWeeklyMockWeakAreas(mock.weekNumber, e.target.value)}
                  className="min-h-[60px]"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Remarks</label>
                <Textarea
                  placeholder="Overall performance notes..."
                  value={mock.remarks}
                  onChange={(e) => setWeeklyMockRemarks(mock.weekNumber, e.target.value)}
                  className="min-h-[60px]"
                />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
