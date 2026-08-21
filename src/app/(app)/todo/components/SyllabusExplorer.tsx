"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronDown, ChevronUp, Target } from "lucide-react";
import { useTodoStore } from "../lib/useTodoStore";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { SyllabusSubject, SyllabusExam, SyllabusTopic, ProficiencyLevel } from "../types";

interface SyllabusExplorerProps {
  subject: SyllabusSubject;
}

export default function SyllabusExplorer({ subject }: SyllabusExplorerProps) {
  const [expandedExams, setExpandedExams] = useState<string[]>([]);
  const [expandedTopics, setExpandedTopics] = useState<string[]>([]);

  const toggleExam = (examId: string) => {
    setExpandedExams((prev) =>
      prev.includes(examId)
        ? prev.filter((id) => id !== examId)
        : [...prev, examId]
    );
  };

  const toggleTopic = (topicId: string) => {
    setExpandedTopics((prev) =>
      prev.includes(topicId)
        ? prev.filter((id) => id !== topicId)
        : [...prev, topicId]
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 text-sm font-medium">
        <Target className="h-4 w-4 text-muted-foreground" />
        <span>Syllabus Coverage</span>
      </div>

      <div className="space-y-3">
        {subject.exams.map((exam) => {
          const isExamExpanded = expandedExams.includes(exam.id);

          return (
            <Card key={exam.id}>
              <CardContent className="p-4">
                <button
                  onClick={() => toggleExam(exam.id)}
                  className="flex items-center gap-3 w-full text-left mb-3"
                >
                  {isExamExpanded ? (
                    <ChevronDown className="h-4 w-4 text-muted-foreground" />
                  ) : (
                    <ChevronUp className="h-4 w-4 text-muted-foreground" />
                  )}
                  <Badge
                    variant={exam.id === "CPRI" ? "default" : "secondary"}
                    className="text-xs"
                  >
                    {exam.label}
                  </Badge>
                </button>

                <AnimatePresence>
                  {isExamExpanded && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.2 }}
                      className="space-y-2 pl-7"
                    >
                      {exam.topics.map((topic) => (
                        <TopicAccordion
                          key={topic.id}
                          topic={topic}
                          examId={exam.id}
                          isExpanded={expandedTopics.includes(topic.id)}
                          onToggle={() => toggleTopic(topic.id)}
                        />
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

interface TopicAccordionProps {
  topic: SyllabusTopic;
  examId: string;
  isExpanded: boolean;
  onToggle: () => void;
}

function TopicAccordion({ topic, examId, isExpanded, onToggle }: TopicAccordionProps) {
  const { proficiency, setProficiency } = useTodoStore();

  return (
    <div className="space-y-2">
      <button
        onClick={onToggle}
        className="flex items-center gap-2 text-sm font-medium text-left w-full py-2"
      >
        {isExpanded ? (
          <ChevronDown className="h-4 w-4 text-muted-foreground" />
        ) : (
          <ChevronUp className="h-4 w-4 text-muted-foreground" />
        )}
        <span>{topic.name}</span>
      </button>

      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="space-y-2 pl-6"
          >
            {topic.subtopics.map((subtopic) => (
              <SubtopicRow
                key={subtopic.id}
                subtopicId={`${examId}-${topic.id}-${subtopic.id}`}
                subtopicName={subtopic.name}
                currentProficiency={proficiency[`${examId}-${topic.id}-${subtopic.id}`] || null}
                onSetProficiency={(level) => setProficiency(`${examId}-${topic.id}-${subtopic.id}`, level)}
              />
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

interface SubtopicRowProps {
  subtopicId: string;
  subtopicName: string;
  currentProficiency: ProficiencyLevel;
  onSetProficiency: (level: ProficiencyLevel) => void;
}

function SubtopicRow({ subtopicId, subtopicName, currentProficiency, onSetProficiency }: SubtopicRowProps) {
  const levels: Array<ProficiencyLevel & { label: string }> = [
    { level: "D", label: "D" },
    { level: "C", label: "C" },
    { level: "B", label: "B" },
    { level: "A", label: "A" },
  ] as any;

  const getLevelStyle = (level: ProficiencyLevel) => {
    if (!level) return "bg-white/5 text-muted-foreground border-white/10";
    switch (level) {
      case "D":
        return "bg-blue-500/20 text-blue-400 border-blue-500/30";
      case "C":
        return "bg-yellow-500/20 text-yellow-400 border-yellow-500/30";
      case "B":
        return "bg-orange-500/20 text-orange-400 border-orange-500/30";
      case "A":
        return "bg-green-500/20 text-green-400 border-green-500/30";
      default:
        return "bg-white/5 text-muted-foreground border-white/10";
    }
  };

  return (
    <div className="flex items-center justify-between py-2 px-3 rounded-lg bg-white/5 hover:bg-white/10 transition-colors">
      <span className="text-sm">{subtopicName}</span>
      <div className="flex items-center gap-1">
        {(["D", "C", "B", "A"] as ProficiencyLevel[]).map((level) => (
          <button
            key={level}
            onClick={() => onSetProficiency(currentProficiency === level ? null : level)}
            className={`flex h-7 w-7 items-center justify-center rounded border text-xs font-bold transition-all ${getLevelStyle(
              currentProficiency === level ? level : null
            )} ${currentProficiency === level ? "ring-2 ring-offset-2 ring-offset-background ring-primary/50" : ""}`}
            aria-label={`Set proficiency to ${level}`}
            aria-pressed={currentProficiency === level}
          >
            {level}
          </button>
        ))}
      </div>
    </div>
  );
}
