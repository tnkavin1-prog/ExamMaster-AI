"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { updateProfile } from "@/server/actions/profile";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const EXAMS = ["SSC CGL", "SSC CHSL", "SSC MTS", "RRB NTPC", "RRB Group D", "IBPS PO", "IBPS Clerk", "SBI PO", "SBI Clerk", "LIC AAO", "UPSC Foundation", "State PSC"];

export function ProfileForm({
  initial,
}: {
  initial: {
    name: string;
    targetExam: string;
    examDate: string;
    dailyGoalMinutes: number;
    weeklyGoalMinutes: number;
    languagePreference: string;
  };
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [form, setForm] = useState(initial);

  function set<K extends keyof typeof form>(k: K, v: (typeof form)[K]) {
    setForm((f) => ({ ...f, [k]: v }));
  }

  function save() {
    startTransition(async () => {
      const res = await updateProfile({
        name: form.name,
        targetExam: form.targetExam || null,
        examDate: form.examDate || null,
        dailyGoalMinutes: Number(form.dailyGoalMinutes),
        weeklyGoalMinutes: Number(form.weeklyGoalMinutes),
        languagePreference: form.languagePreference,
      });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success("Profile updated.");
      router.refresh();
    });
  }

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <div className="space-y-1.5">
        <Label>Name</Label>
        <Input value={form.name} onChange={(e) => set("name", e.target.value)} />
      </div>
      <div className="space-y-1.5">
        <Label>Target exam</Label>
        <Select value={form.targetExam} onValueChange={(v) => set("targetExam", v)}>
          <SelectTrigger>
            <SelectValue placeholder="Choose an exam" />
          </SelectTrigger>
          <SelectContent>
            {EXAMS.map((e) => (
              <SelectItem key={e} value={e}>
                {e}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-1.5">
        <Label>Exam date</Label>
        <Input type="date" value={form.examDate} onChange={(e) => set("examDate", e.target.value)} />
      </div>
      <div className="space-y-1.5">
        <Label>Language</Label>
        <Select value={form.languagePreference} onValueChange={(v) => set("languagePreference", v)}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="en">English</SelectItem>
            <SelectItem value="ta">Tamil</SelectItem>
            <SelectItem value="hi">Hindi</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-1.5">
        <Label>Daily goal (minutes)</Label>
        <Input
          type="number"
          value={form.dailyGoalMinutes}
          onChange={(e) => set("dailyGoalMinutes", Number(e.target.value))}
        />
      </div>
      <div className="space-y-1.5">
        <Label>Weekly goal (minutes)</Label>
        <Input
          type="number"
          value={form.weeklyGoalMinutes}
          onChange={(e) => set("weeklyGoalMinutes", Number(e.target.value))}
        />
      </div>
      <div className="sm:col-span-2">
        <Button onClick={save} disabled={pending}>
          {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          Save profile
        </Button>
      </div>
    </div>
  );
}
