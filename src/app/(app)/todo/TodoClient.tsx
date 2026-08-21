"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { ListTodo, Plus, Trash2, Edit2, Check, X } from "lucide-react";
import { useTodoStore } from "./lib/useTodoStore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import DailyConceptCoverage from "./components/DailyConceptCoverage";
import DailyMockTest from "./components/DailyMockTest";
import DailyRevision from "./components/DailyRevision";
import WeeklyMock from "./components/WeeklyMock";
import CoverageDashboard from "./components/CoverageDashboard";
import type { CustomTask } from "./types";

const TABS = [
  { id: "daily-concept", label: "Daily Concept Coverage" },
  { id: "daily-mock", label: "Daily Mock Test" },
  { id: "revision", label: "Daily Revision" },
  { id: "weekly-mock", label: "Weekly Mock" },
  { id: "coverage", label: "Coverage Dashboard" },
];

export default function TodoClient() {
  const {
    customTasks,
    activeTab,
    setActiveTab,
    addTask,
    updateTask,
    deleteTask,
    toggleTask,
    resetAllData,
  } = useTodoStore();

  const [newTaskText, setNewTaskText] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState("");
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  const handleAddTask = () => {
    if (newTaskText.trim()) {
      addTask(newTaskText.trim());
      setNewTaskText("");
    }
  };

  const handleStartEdit = (task: CustomTask) => {
    setEditingId(task.id);
    setEditText(task.text);
  };

  const handleSaveEdit = (id: string) => {
    if (editText.trim()) {
      updateTask(id, editText.trim());
    }
    setEditingId(null);
    setEditText("");
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditText("");
  };

  const handleResetAll = () => {
    if (confirm("Are you sure you want to reset all To-Do data? This cannot be undone.")) {
      resetAllData();
    }
  };

  if (!isClient) {
    return (
      <div className="min-h-screen p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 w-64 bg-white/10 rounded" />
          <div className="h-4 w-96 bg-white/10 rounded" />
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-4 md:p-6 lg:p-8 max-w-7xl space-y-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-2"
      >
        <div className="flex items-center gap-3">
          <ListTodo className="h-8 w-8 text-primary" />
          <h1 className="text-3xl font-bold tracking-tight">To-Do List</h1>
        </div>
        <p className="text-muted-foreground">Your 60-day preparation command center</p>
      </motion.div>

      {/* Custom Tasks Input */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex gap-2">
            <Input
              placeholder="What do you need to do?"
              value={newTaskText}
              onChange={(e) => setNewTaskText(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleAddTask()}
              className="flex-1"
            />
            <Button onClick={handleAddTask} size="icon">
              <Plus className="h-5 w-5" />
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Custom Tasks List */}
      {customTasks.length > 0 && (
        <Card>
          <CardHeader className="py-4">
            <CardTitle className="text-lg">Custom Tasks</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {customTasks.map((task) => (
                <motion.div
                  key={task.id}
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`flex items-center gap-3 p-3 rounded-lg border ${
                    task.completed ? "bg-green-500/10 border-green-500/20" : "bg-white/5"
                  }`}
                >
                  <button
                    onClick={() => toggleTask(task.id)}
                    className={`flex h-5 w-5 items-center justify-center rounded border ${
                      task.completed
                        ? "bg-green-500 border-green-500 text-white"
                        : "border-muted-foreground hover:border-primary"
                    }`}
                    aria-label={task.completed ? "Mark as incomplete" : "Mark as complete"}
                  >
                    {task.completed && <Check className="h-3 w-3" />}
                  </button>

                  {editingId === task.id ? (
                    <div className="flex flex-1 items-center gap-2">
                      <Input
                        value={editText}
                        onChange={(e) => setEditText(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") handleSaveEdit(task.id);
                          if (e.key === "Escape") handleCancelEdit();
                        }}
                        className="flex-1 h-8"
                        autoFocus
                      />
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => handleSaveEdit(task.id)}
                      >
                        <Check className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={handleCancelEdit}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  ) : (
                    <>
                      <span
                        className={`flex-1 ${task.completed ? "line-through text-muted-foreground" : ""}`}
                      >
                        {task.text}
                      </span>
                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => handleStartEdit(task)}
                          aria-label="Edit task"
                        >
                          <Edit2 className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-destructive hover:text-destructive"
                          onClick={() => deleteTask(task.id)}
                          aria-label="Delete task"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </>
                  )}
                </motion.div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Main Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="w-full overflow-x-auto justify-start h-auto py-2 gap-2">
          {TABS.map((tab) => (
            <TabsTrigger
              key={tab.id}
              value={tab.id}
              className="whitespace-nowrap px-4 py-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
            >
              {tab.label}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value="daily-concept" className="mt-0">
          <DailyConceptCoverage />
        </TabsContent>

        <TabsContent value="daily-mock" className="mt-0">
          <DailyMockTest />
        </TabsContent>

        <TabsContent value="revision" className="mt-0">
          <DailyRevision />
        </TabsContent>

        <TabsContent value="weekly-mock" className="mt-0">
          <WeeklyMock />
        </TabsContent>

        <TabsContent value="coverage" className="mt-0">
          <CoverageDashboard onResetAll={handleResetAll} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
