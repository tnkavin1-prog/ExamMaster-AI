// ============================================================================
// CPRI GA Engine - Settings (client)
// ============================================================================

"use client";

import { useState } from "react";
import { saveCpriSettings } from "@/server/actions/cpri-ga";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

export function SettingsClient() {
  const [dailyQuestions, setDailyQuestions] = useState(25);
  const [dailyRevision, setDailyRevision] = useState(25);
  const [caWindow, setCaWindow] = useState("MONTHLY");

  const save = async () => {
    const res = await saveCpriSettings({
      dailyQuestionTarget: dailyQuestions,
      dailyRevisionTarget: dailyRevision,
      currentAffairsWindow: caWindow,
    });
    if (res.ok) toast.success("Settings saved.");
    else toast.error(res.error);
  };

  return (
    <div className="mx-auto max-w-xl space-y-4">
      <Card>
        <CardContent className="space-y-4 p-6">
          <div className="space-y-2">
            <Label htmlFor="dq">Daily question target</Label>
            <Input
              id="dq"
              type="number"
              min={0}
              max={300}
              value={dailyQuestions}
              onChange={(e) => setDailyQuestions(parseInt(e.target.value) || 0)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="dr">Daily revision target</Label>
            <Input
              id="dr"
              type="number"
              min={0}
              max={200}
              value={dailyRevision}
              onChange={(e) => setDailyRevision(parseInt(e.target.value) || 0)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="ca">Current-affairs window</Label>
            <select
              id="ca"
              value={caWindow}
              onChange={(e) => setCaWindow(e.target.value)}
              className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm"
            >
              <option value="DAILY">Daily</option>
              <option value="WEEKLY">Weekly</option>
              <option value="MONTHLY">Monthly</option>
              <option value="QUARTERLY">3 months</option>
              <option value="HALF_YEARLY">6 months</option>
              <option value="YEARLY">12 months</option>
            </select>
          </div>

          <Button onClick={save} className="w-full">
            Save settings
          </Button>
        </CardContent>
      </Card>

      <p className="text-xs text-muted-foreground">
        These targets shape your daily plan on the CPRI GA home screen.
      </p>
    </div>
  );
}