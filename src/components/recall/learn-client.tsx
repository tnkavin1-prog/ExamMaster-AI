"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, PlayCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RECALL_MODES, type RecallMode } from "@/lib/reasoning-recall/config";
import { startRecallSession } from "@/server/actions/reasoning-recall";
import type { SourceRow } from "@/server/actions/reasoning-recall";

const SIZES = [10, 20, 30, 50, 100];

export function LearnClient({ sources, subjects }: { sources: SourceRow[]; subjects: string[] }) {
  const router = useRouter();
  const [mode, setMode] = useState<RecallMode>("TODAYS_RECALL");
  const [size, setSize] = useState("10");
  const [sourceId, setSourceId] = useState<string>("");
  const [cutoffDay, setCutoffDay] = useState("");
  const [subject, setSubject] = useState("ALL");
  const [starting, setStarting] = useState(false);

  const start = async () => {
    setStarting(true);
    try {
      const res = await startRecallSession({
        mode,
        size: Number(size) || 10,
        subject,
        ...(mode === "SOURCE_REVIEW" && sourceId ? { sourceId } : {}),
        ...(cutoffDay ? { cutoffDay: Number(cutoffDay) } : {}),
      });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      router.push(`/recall/quiz/${res.data!.sessionId}`);
    } finally {
      setStarting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {RECALL_MODES.map((m) => (
          <Card
            key={m.id}
            role="button"
            tabIndex={0}
            onClick={() => {
              setMode(m.id);
              if (m.id !== "SOURCE_REVIEW") setSourceId("");
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                setMode(m.id);
                if (m.id !== "SOURCE_REVIEW") setSourceId("");
              }
            }}
            className={`cursor-pointer transition-all hover:-translate-y-0.5 hover:border-primary/40 ${
              mode === m.id ? "border-primary/60 bg-primary/10 ring-1 ring-primary/30" : ""
            }`}
          >
            <CardHeader>
              <CardTitle className="text-base">{m.label}</CardTitle>
              <CardDescription>{m.hint}</CardDescription>
            </CardHeader>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Scope &amp; filters</CardTitle>
          <CardDescription>
            Subject scoping tracks a separate coverage cycle per subject. Cutoff applies to every mode.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="space-y-2">
            <p className="text-sm font-medium">Subject</p>
            <Select value={subject} onValueChange={setSubject}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All subjects (mixed)</SelectItem>
                {subjects.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <p className="text-sm font-medium">Up to cohort day</p>
            <Select value={cutoffDay} onValueChange={setCutoffDay}>
              <SelectTrigger>
                <SelectValue placeholder="All days" />
              </SelectTrigger>
              <SelectContent>
                {[...new Set(sources.map((s) => s.cohortDay))].sort((a, b) => a - b).map((d) => (
                  <SelectItem key={d} value={String(d)}>
                    Up to Day {d}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {mode === "SOURCE_REVIEW" && (
            <div className="space-y-2">
              <p className="text-sm font-medium">Source set</p>
              <Select value={sourceId} onValueChange={setSourceId}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose a set…" />
                </SelectTrigger>
                <SelectContent>
                  {sources.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      Day {s.cohortDay} — {s.name}
                      {s.subject ? ` · ${s.subject}` : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="flex flex-wrap items-center gap-4 py-5">
          <div className="space-y-2">
            <p className="text-sm font-medium">Questions</p>
            <Select value={size} onValueChange={setSize}>
              <SelectTrigger className="w-36">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SIZES.map((s) => (
                  <SelectItem key={s} value={String(s)}>
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Button
            className="ml-auto"
            size="lg"
            disabled={starting}
            onClick={start}
          >
            {starting ? <Loader2 className="h-5 w-5 animate-spin" /> : <PlayCircle className="h-5 w-5" />}
            Start session
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}