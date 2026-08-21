"use client";

import { useMemo } from "react";
import { RotateCcw, Trash2 } from "lucide-react";
import { useTodoStore } from "../lib/useTodoStore";
import { syllabusSubjects } from "../data/syllabus";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { ProficiencyLevel, ExamTrack, SubjectId } from "../types";

interface CoverageDashboardProps {
  onResetAll: () => void;
}

export default function CoverageDashboard({ onResetAll }: CoverageDashboardProps) {
  const { proficiency } = useTodoStore();

  const calculateCoverage = useMemo(() => {
    const result: Record<SubjectId, Record<ExamTrack, { notStarted: number; d: number; c: number; b: number; a: number; total: number }>> = {
      reasoning: { CPRI: { notStarted: 0, d: 0, c: 0, b: 0, a: 0, total: 0 }, SSC_CGL: { notStarted: 0, d: 0, c: 0, b: 0, a: 0, total: 0 } },
      mathematics: { CPRI: { notStarted: 0, d: 0, c: 0, b: 0, a: 0, total: 0 }, SSC_CGL: { notStarted: 0, d: 0, c: 0, b: 0, a: 0, total: 0 } },
      "general-awareness": { CPRI: { notStarted: 0, d: 0, c: 0, b: 0, a: 0, total: 0 }, SSC_CGL: { notStarted: 0, d: 0, c: 0, b: 0, a: 0, total: 0 } },
      english: { CPRI: { notStarted: 0, d: 0, c: 0, b: 0, a: 0, total: 0 }, SSC_CGL: { notStarted: 0, d: 0, c: 0, b: 0, a: 0, total: 0 } },
    };

    syllabusSubjects.forEach((subject) => {
      subject.exams.forEach((exam) => {
        exam.topics.forEach((topic) => {
          topic.subtopics.forEach((subtopic) => {
            const subtopicId = `${exam.id}-${topic.id}-${subtopic.id}`;
            const level = proficiency[subtopicId] || null;
            const examData = result[subject.id][exam.id];

            examData.total++;

            if (!level) {
              examData.notStarted++;
            } else if (level === "D") {
              examData.d++;
            } else if (level === "C") {
              examData.c++;
            } else if (level === "B") {
              examData.b++;
            } else if (level === "A") {
              examData.a++;
            }
          });
        });
      });
    });

    return result;
  }, [proficiency]);

  const totals = useMemo(() => {
    let totalNotStarted = 0;
    let totalD = 0;
    let totalC = 0;
    let totalB = 0;
    let totalA = 0;
    let grandTotal = 0;

    Object.values(calculateCoverage).forEach((subjectData) => {
      Object.values(subjectData).forEach((examData) => {
        totalNotStarted += examData.notStarted;
        totalD += examData.d;
        totalC += examData.c;
        totalB += examData.b;
        totalA += examData.a;
        grandTotal += examData.total;
      });
    });

    return { notStarted: totalNotStarted, d: totalD, c: totalC, b: totalB, a: totalA, total: grandTotal };
  }, [calculateCoverage]);

  return (
    <div className="space-y-6">
      {/* Header with Reset */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold">Coverage Dashboard</h2>
          <p className="text-sm text-muted-foreground">Track your syllabus coverage across all subjects and exams</p>
        </div>
        <Button variant="destructive" size="sm" onClick={onResetAll}>
          <RotateCcw className="h-4 w-4 mr-2" />
          Reset All Data
        </Button>
      </div>

      {/* Overall Summary */}
      <Card>
        <CardHeader className="py-4">
          <CardTitle className="text-lg">Overall Progress</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
            <SummaryCard label="Total Subtopics" value={totals.total} />
            <SummaryCard label="Not Started" value={totals.notStarted} color="text-muted-foreground" />
            <SummaryCard label="D Level" value={totals.d} color="text-blue-400" />
            <SummaryCard label="C Level" value={totals.c} color="text-yellow-400" />
            <SummaryCard label="B Level" value={totals.b} color="text-orange-400" />
            <SummaryCard label="A Level" value={totals.a} color="text-green-400" />
          </div>

          {/* Progress Bar */}
          <div className="mt-4">
            <div className="flex justify-between text-sm mb-2">
              <span className="text-muted-foreground">Overall Completion</span>
              <span className="font-medium">{((totals.a / totals.total) * 100).toFixed(1)}%</span>
            </div>
            <div className="h-3 rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-primary to-primary/60 transition-all duration-500"
                style={{ width: `${(totals.a / totals.total) * 100}%` }}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Subject-wise Breakdown */}
      <div className="grid gap-4 md:grid-cols-2">
        {(Object.keys(calculateCoverage) as SubjectId[]).map((subjectId) => {
          const subject = syllabusSubjects.find((s) => s.id === subjectId);
          const data = calculateCoverage[subjectId];

          return (
            <Card key={subjectId}>
              <CardHeader className="py-4">
                <CardTitle className="text-lg">{subject?.label || subjectId}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {Object.entries(data).map(([examId, examData]) => (
                  <div key={examId} className="space-y-2">
                    <div className="flex items-center gap-2">
                      <Badge variant={examId === "CPRI" ? "default" : "secondary"} className="text-xs">
                        {examId === "CPRI" ? "CPRI" : "SSC CGL"}
                      </Badge>
                      <span className="text-sm text-muted-foreground">
                        {examData.a} / {examData.total} mastered
                      </span>
                    </div>

                    <div className="grid grid-cols-5 gap-2 text-xs">
                      <div className="text-center p-2 rounded bg-white/5">
                        <div className="text-muted-foreground">Not Started</div>
                        <div className="font-bold">{examData.notStarted}</div>
                      </div>
                      <div className="text-center p-2 rounded bg-blue-500/10">
                        <div className="text-blue-400">D</div>
                        <div className="font-bold text-blue-400">{examData.d}</div>
                      </div>
                      <div className="text-center p-2 rounded bg-yellow-500/10">
                        <div className="text-yellow-400">C</div>
                        <div className="font-bold text-yellow-400">{examData.c}</div>
                      </div>
                      <div className="text-center p-2 rounded bg-orange-500/10">
                        <div className="text-orange-400">B</div>
                        <div className="font-bold text-orange-400">{examData.b}</div>
                      </div>
                      <div className="text-center p-2 rounded bg-green-500/10">
                        <div className="text-green-400">A</div>
                        <div className="font-bold text-green-400">{examData.a}</div>
                      </div>
                    </div>

                    {/* Remaining */}
                    <div className="flex justify-between text-xs text-muted-foreground pt-2 border-t border-white/10">
                      <span>{examId === "CPRI" ? "CPRI" : "SSC CGL"} Remaining: {examData.total - examData.a}</span>
                      <span>Coverage: {((examData.a / examData.total) * 100).toFixed(1)}%</span>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

function SummaryCard({ label, value, color = "text-foreground" }: { label: string; value: number; color?: string }) {
  return (
    <div className="text-center p-3 rounded-lg bg-white/5">
      <div className={`text-2xl font-bold ${color}`}>{value}</div>
      <div className="text-xs text-muted-foreground mt-1">{label}</div>
    </div>
  );
}
