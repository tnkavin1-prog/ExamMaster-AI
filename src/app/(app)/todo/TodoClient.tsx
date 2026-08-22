"use client";

import { useState, useEffect, useCallback } from "react";
import { useSession } from "next-auth/react";
import { TodoItem } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { Plus, Trash2, Edit2, CheckCircle2, Circle, Calendar, Flag, Tag } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

type Priority = "LOW" | "MEDIUM" | "HIGH";
type Category = "STUDY" | "REVISION" | "QUIZ" | "PERSONAL" | string;

interface Subject {
  id: string;
  name: string;
  slug: string;
  icon: string | null;
  color: string | null;
}

export function TodoClient() {
  const { data: session } = useSession();
  const [todos, setTodos] = useState<TodoItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [newTitle, setNewTitle] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [newPriority, setNewPriority] = useState<Priority>("MEDIUM");
  const [newCategory, setNewCategory] = useState<Category>("STUDY");
  const [newDueDate, setNewDueDate] = useState("");
  const [newSubjectId, setNewSubjectId] = useState("");
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [filter, setFilter] = useState<"all" | "active" | "completed">("all");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDescription, setEditDescription] = useState("");

  // Fetch subjects for dropdown
  const fetchSubjects = useCallback(async () => {
    try {
      const res = await fetch("/api/subjects");
      if (res.ok) {
        const data = await res.json();
        setSubjects(data.subjects || []);
      }
    } catch (error) {
      console.error("[FETCH_SUBJECTS]", error);
    }
  }, []);

  // Fetch todos
  const fetchTodos = useCallback(async () => {
    if (!session?.user?.id) return;
    try {
      setLoading(true);
      const res = await fetch("/api/todo");
      if (res.ok) {
        const data = await res.json();
        setTodos(data.todos || []);
      } else if (res.status === 401) {
        toast.error("Please log in to access your to-do list");
      } else {
        toast.error("Failed to load todos");
      }
    } catch (error) {
      console.error("[FETCH_TODOS]", error);
      toast.error("Failed to load todos");
    } finally {
      setLoading(false);
    }
  }, [session?.user?.id]);

  useEffect(() => {
    fetchSubjects();
  }, [fetchSubjects]);

  useEffect(() => {
    fetchTodos();
  }, [fetchTodos]);

  // Create new todo
  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) {
      toast.error("Please enter a task title");
      return;
    }

    try {
      const res = await fetch("/api/todo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: newTitle.trim(),
          description: newDescription.trim() || null,
          priority: newPriority,
          category: newCategory,
          dueDate: newDueDate || null,
          subjectId: newSubjectId || null,
        }),
      });

      if (res.ok) {
        toast.success("Task created successfully");
        setNewTitle("");
        setNewDescription("");
        setNewPriority("MEDIUM");
        setNewCategory("STUDY");
        setNewDueDate("");
        setNewSubjectId("");
        fetchTodos();
      } else {
        const error = await res.text();
        toast.error(error || "Failed to create task");
      }
    } catch (error) {
      console.error("[CREATE_TODO]", error);
      toast.error("Failed to create task");
    }
  };

  // Toggle complete
  const handleToggle = async (todo: TodoItem) => {
    try {
      const res = await fetch(`/api/todo/${todo.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ completed: !todo.completed }),
      });

      if (res.ok) {
        setTodos((prev) =>
          prev.map((t) => (t.id === todo.id ? { ...t, completed: !t.completed } : t))
        );
        toast.success(todo.completed ? "Task marked as incomplete" : "Task completed!");
      } else {
        toast.error("Failed to update task");
      }
    } catch (error) {
      console.error("[TOGGLE_TODO]", error);
      toast.error("Failed to update task");
    }
  };

  // Delete todo
  const handleDelete = async (id: string) => {
    try {
      const res = await fetch(`/api/todo/${id}`, {
        method: "DELETE",
      });

      if (res.ok) {
        setTodos((prev) => prev.filter((t) => t.id !== id));
        toast.success("Task deleted");
      } else {
        toast.error("Failed to delete task");
      }
    } catch (error) {
      console.error("[DELETE_TODO]", error);
      toast.error("Failed to delete task");
    }
  };

  // Start editing
  const startEditing = (todo: TodoItem) => {
    setEditingId(todo.id);
    setEditTitle(todo.title);
    setEditDescription(todo.description || "");
  };

  // Save edit
  const handleSaveEdit = async (id: string) => {
    if (!editTitle.trim()) {
      toast.error("Title cannot be empty");
      return;
    }

    try {
      const res = await fetch(`/api/todo/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: editTitle.trim(),
          description: editDescription.trim() || null,
        }),
      });

      if (res.ok) {
        setTodos((prev) =>
          prev.map((t) =>
            t.id === id ? { ...t, title: editTitle.trim(), description: editDescription.trim() || null } : t
          )
        );
        setEditingId(null);
        toast.success("Task updated");
      } else {
        toast.error("Failed to update task");
      }
    } catch (error) {
      console.error("[UPDATE_TODO]", error);
      toast.error("Failed to update task");
    }
  };

  // Cancel edit
  const cancelEdit = () => {
    setEditingId(null);
    setEditTitle("");
    setEditDescription("");
  };

  const filteredTodos = todos.filter((todo) => {
    if (filter === "active") return !todo.completed;
    if (filter === "completed") return todo.completed;
    return true;
  });

  const sortedTodos = [...filteredTodos].sort((a, b) => {
    // Completed items go to the bottom
    if (a.completed !== b.completed) return a.completed ? 1 : -1;
    // Then by priority (HIGH > MEDIUM > LOW)
    const priorityOrder = { HIGH: 0, MEDIUM: 1, LOW: 2 };
    if (priorityOrder[a.priority as Priority] !== priorityOrder[b.priority as Priority]) {
      return priorityOrder[a.priority as Priority] - priorityOrder[b.priority as Priority];
    }
    // Then by due date
    if (a.dueDate && b.dueDate) {
      return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
    }
    return 0;
  });

  const stats = {
    total: todos.length,
    completed: todos.filter((t) => t.completed).length,
    active: todos.filter((t) => !t.completed).length,
  };

  const getPriorityColor = (priority: Priority) => {
    switch (priority) {
      case "HIGH":
        return "text-red-500 bg-red-500/10 border-red-500/20";
      case "MEDIUM":
        return "text-yellow-500 bg-yellow-500/10 border-yellow-500/20";
      case "LOW":
        return "text-green-500 bg-green-500/10 border-green-500/20";
      default:
        return "text-muted-foreground";
    }
  };

  const getCategoryColor = (category: string) => {
    switch (category) {
      case "STUDY":
        return "text-blue-500 bg-blue-500/10";
      case "REVISION":
        return "text-purple-500 bg-purple-500/10";
      case "QUIZ":
        return "text-orange-500 bg-orange-500/10";
      case "PERSONAL":
        return "text-pink-500 bg-pink-500/10";
      default:
        return "text-muted-foreground bg-muted";
    }
  };

  return (
    <div className="space-y-6">
      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        <Card className="glass-panel">
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold">{stats.total}</div>
            <div className="text-xs text-muted-foreground">Total Tasks</div>
          </CardContent>
        </Card>
        <Card className="glass-panel">
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-green-500">{stats.completed}</div>
            <div className="text-xs text-muted-foreground">Completed</div>
          </CardContent>
        </Card>
        <Card className="glass-panel">
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-yellow-500">{stats.active}</div>
            <div className="text-xs text-muted-foreground">Active</div>
          </CardContent>
        </Card>
      </div>

      {/* Create Form */}
      <Card className="glass-panel">
        <CardContent className="p-4">
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="flex flex-col gap-4 md:flex-row">
              <Input
                placeholder="What needs to be done?"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                className="flex-1"
              />
              <Button type="submit" size="icon">
                <Plus className="h-5 w-5" />
              </Button>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <Input
                placeholder="Description (optional)"
                value={newDescription}
                onChange={(e) => setNewDescription(e.target.value)}
              />
              <Select value={newPriority} onValueChange={(v) => setNewPriority(v as Priority)}>
                <SelectTrigger>
                  <SelectValue placeholder="Priority" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="LOW">Low Priority</SelectItem>
                  <SelectItem value="MEDIUM">Medium Priority</SelectItem>
                  <SelectItem value="HIGH">High Priority</SelectItem>
                </SelectContent>
              </Select>
              <Select value={newCategory} onValueChange={(v) => setNewCategory(v)}>
                <SelectTrigger>
                  <SelectValue placeholder="Category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="STUDY">Study</SelectItem>
                  <SelectItem value="REVISION">Revision</SelectItem>
                  <SelectItem value="QUIZ">Quiz</SelectItem>
                  <SelectItem value="PERSONAL">Personal</SelectItem>
                </SelectContent>
              </Select>
              <Input
                type="date"
                value={newDueDate}
                onChange={(e) => setNewDueDate(e.target.value)}
              />
            </div>
            {subjects.length > 0 && (
              <Select value={newSubjectId} onValueChange={setNewSubjectId}>
                <SelectTrigger>
                  <SelectValue placeholder="Link to subject (optional)" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">No subject</SelectItem>
                  {subjects.map((subject) => (
                    <SelectItem key={subject.id} value={subject.id}>
                      {subject.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </form>
        </CardContent>
      </Card>

      {/* Filter Tabs */}
      <div className="flex gap-2">
        {(["all", "active", "completed"] as const).map((f) => (
          <Button
            key={f}
            variant={filter === f ? "default" : "outline"}
            size="sm"
            onClick={() => setFilter(f)}
          >
            {f.charAt(0).toUpperCase() + f.slice(1)}
          </Button>
        ))}
      </div>

      {/* Todo List */}
      <div className="space-y-2">
        {loading ? (
          <div className="text-center py-8 text-muted-foreground">Loading tasks...</div>
        ) : sortedTodos.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            {filter === "all"
              ? "No tasks yet. Add one above!"
              : filter === "active"
              ? "No active tasks. Great job!"
              : "No completed tasks yet."}
          </div>
        ) : (
          sortedTodos.map((todo) => (
            <Card
              key={todo.id}
              className={cn(
                "glass-panel transition-all",
                todo.completed && "opacity-60"
              )}
            >
              <CardContent className="p-4">
                {editingId === todo.id ? (
                  <div className="space-y-3">
                    <Input
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      placeholder="Task title"
                    />
                    <Input
                      value={editDescription}
                      onChange={(e) => setEditDescription(e.target.value)}
                      placeholder="Description (optional)"
                    />
                    <div className="flex gap-2">
                      <Button size="sm" onClick={() => handleSaveEdit(todo.id)}>
                        Save
                      </Button>
                      <Button size="sm" variant="outline" onClick={cancelEdit}>
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start gap-3">
                    <Checkbox
                      checked={todo.completed}
                      onCheckedChange={() => handleToggle(todo)}
                      className="mt-1"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className={cn(
                            "font-medium",
                            todo.completed && "line-through text-muted-foreground"
                          )}
                        >
                          {todo.title}
                        </span>
                        {todo.priority && (
                          <span
                            className={cn(
                              "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs border",
                              getPriorityColor(todo.priority as Priority)
                            )}
                          >
                            <Flag className="h-3 w-3" />
                            {todo.priority}
                          </span>
                        )}
                        {todo.category && (
                          <span
                            className={cn(
                              "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs",
                              getCategoryColor(todo.category)
                            )}
                          >
                            <Tag className="h-3 w-3" />
                            {todo.category}
                          </span>
                        )}
                      </div>
                      {todo.description && (
                        <p className="text-sm text-muted-foreground mt-1">
                          {todo.description}
                        </p>
                      )}
                      <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                        {todo.dueDate && (
                          <span className="flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            {new Date(todo.dueDate).toLocaleDateString()}
                          </span>
                        )}
                        {todo.subjectId && subjects.find((s) => s.id === todo.subjectId) && (
                          <span className="flex items-center gap-1">
                            <BookIcon />
                            {subjects.find((s) => s.id === todo.subjectId)?.name}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => startEditing(todo)}
                      >
                        <Edit2 className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-destructive hover:text-destructive"
                        onClick={() => handleDelete(todo.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}

function BookIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="12"
      height="12"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
      <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
    </svg>
  );
}
