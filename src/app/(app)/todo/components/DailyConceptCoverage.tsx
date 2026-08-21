"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronDown, ChevronUp, CheckSquare, Square } from "lucide-react";
import { useTodoStore } from "../lib/useTodoStore";
import { syllabusSubjects } from "../data/syllabus";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import SixtyDayTracker from "./SixtyDayTracker";
import SyllabusExplorer from "./SyllabusExplorer";
import type { SubjectId } from "../types";

const SUBJECTS: Array<{ id: SubjectId; label: string }> = [
  { id: "mathematics", label: "Mathematics (Quantitative Aptitude)" },
  { id: "general-awareness", label: "General Awareness" },
  { id: "reasoning", label: "General Intelligence & Reasoning" },
  { id: "english", label: "English" },
];

export default function DailyConceptCoverage() {
  const [expandedSubjects, setExpandedSubjects] = useState<string[]>(["mathematics"]);
  const [selectedDay, setSelectedDay] = useState(1);

  const toggleSubject = (subjectId: string) => {
    setExpandedSubjects((prev) =>
      prev.includes(subjectId)
        ? prev.filter((id) => id !== subjectId)
        : [...prev, subjectId]
    );
  };

  return (
    <div className="space-y-6">
      {/* Day Navigation */}
      <Card>
        <CardHeader className="py-4">
          <CardTitle className="text-lg">60-Day Tracker</CardTitle>
        </CardHeader>
        <CardContent>
          <SixtyDayTracker selectedDay={selectedDay} onSelectDay={setSelectedDay} />
        </CardContent>
      </Card>

      {/* Subject Sections */}
      <div className="space-y-4">
        {SUBJECTS.map((subject) => {
          const isExpanded = expandedSubjects.includes(subject.id);
          const syllabusSubject = syllabusSubjects.find((s) => s.id === subject.id);

          return (
            <Card key={subject.id}>
              <CardHeader className="py-4">
                <div className="flex items-center justify-between">
                  <button
                    onClick={() => toggleSubject(subject.id)}
                    className="flex items-center gap-3 text-left flex-1"
                  >
                    {isExpanded ? (
                      <ChevronDown className="h-5 w-5 text-muted-foreground" />
                    ) : (
                      <ChevronUp className="h-5 w-5 text-muted-foreground" />
                    )}
                    <CardTitle className="text-lg">{subject.label}</CardTitle>
                  </button>
                </div>
              </CardHeader>

              <AnimatePresence>
                {isExpanded && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.2 }}
                  >
                    <CardContent className="space-y-6">
                      {/* Today's Completion */}
                      <DailyCompletion subjectId={subject.id} day={selectedDay} />

                      {/* 60-Day Progress for this subject */}
                      <Subject60DayProgress subjectId={subject.id} day={selectedDay} />

                      {/* Syllabus Explorer */}
                      {syllabusSubject && (
                        <SyllabusExplorer subject={syllabusSubject} />
                      )}
                    </CardContent>
                  </motion.div>
                )}
              </AnimatePresence>
            </Card>
          );
        })}

        {/* Mandatory Mock Test Section under Reasoning */}
        <Card>
          <CardHeader className="py-4">
            <CardTitle className="text-lg">Daily Mandatory Mock Test (Reasoning)</CardTitle>
          </CardHeader>
          <CardContent>
            <DailyCompletion subjectId="reasoningMandatoryMock" day={selectedDay} />
            <Subject60DayProgress subjectId="reasoningMandatoryMock" day={selectedDay} />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function DailyCompletion({ subjectId, day }: { subjectId: string; day: number }) {
  const { dailyCoverage, setDayCompleted, setDayNotes } = useTodoStore();
  const progress = dailyCoverage[subjectId as keyof typeof dailyCoverage]?.[day] || {
    completed: false,
    notes: "",
  };

  return (
    <div className="space-y-3 p-4 rounded-lg border bg-white/5">
      <div className="flex items-center gap-3">
        <button
          onClick={() =>
            setDayCompleted(subjectId as keyof typeof dailyCoverage, day, !progress.completed)
          }
          className="flex h-6 w-6 items-center justify-center rounded border transition-colors"
          aria-label={progress.completed ? "Mark as incomplete" : "Mark as complete"}
        >
          {progress.completed ? (
            <CheckSquare className="h-5 w-5 text-green-500" />
          ) : (
            <Square className="h-5 w-5 text-muted-foreground" />
          )}
        </button>
        <span className="font-medium">Today's Completion - Day {day}</span>
      </div>

      <div className="pl-9">
        <Textarea
          placeholder="Covered concepts today..."
          value={progress.notes}
          onChange={(e) => setDayNotes(subjectId as keyof typeof dailyCoverage, day, e.target.value)}
          className="min-h-[80px]"
        />
      </div>
    </div>
  );
}

function Subject60DayProgress({ subjectId, day }: { subjectId: string; day: number }) {
  const { dailyCoverage } = useTodoStore();
  const subjectData = dailyCoverage[subjectId as keyof typeof dailyCoverage] || {};

  const completedDays = Object.values(subjectData).filter((d) => d.completed).length;

  return (
    <div className="p-4 rounded-lg border bg-white/5">
      <div className="flex items-center justify-between mb-2">
        <span className="text-sm text-muted-foreground">60-Day Progress</span>
        <span className="text-sm font-medium">
          {completedDays} / 60 days
        </span>
      </div>
      <div className="h-2 rounded-full bg-white/10 overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-primary to-primary/60 transition-all duration-300"
          style={{ width: `${(completedDays / 60) * 100}%` }}
        />
      </div>
    </div>
  );
}
