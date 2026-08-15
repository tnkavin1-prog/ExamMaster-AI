"use client";

import { useState } from "react";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { saveRecallSettings } from "@/server/actions/reasoning-recall";

export function SettingsClient({ initial }: { initial: { dailyTarget: number; sessionSize: number } }) {
  const [dailyTarget, setDailyTarget] = useState(String(initial.dailyTarget));
  const [sessionSize, setSessionSize] = useState(String(initial.sessionSize));
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    try {
      const res = await saveRecallSettings({
        dailyTarget: Number(dailyTarget) || 20,
        sessionSize: Math.min(50, Math.max(5, Number(sessionSize) || 10)),
      });
      if (!res.ok) toast.error(res.error);
      else toast.success("Settings saved.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Daily recall targets</CardTitle>
          <CardDescription>
            The dashboard counts and modes are built around these defaults. Sessions can still be sized
            individually from the Learn page.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>Daily question target</Label>
            <Input
              type="number"
              min={1}
              max={300}
              value={dailyTarget}
              onChange={(e) => setDailyTarget(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label>Default session size</Label>
            <Input
              type="number"
              min={5}
              max={50}
              value={sessionSize}
              onChange={(e) => setSessionSize(e.target.value)}
            />
          </div>
          <Button className="sm:col-span-2" onClick={save} disabled={saving}>
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Save settings
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}