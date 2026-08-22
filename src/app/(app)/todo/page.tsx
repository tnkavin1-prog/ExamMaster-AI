import { Metadata } from "next";
import { TodoClient } from "./TodoClient";

export const metadata: Metadata = {
  title: "To-Do List | ExamMaster AI",
  description: "Manage your study tasks and to-do items.",
};

export default function TodoPage() {
  return (
    <div className="container mx-auto p-4 md:p-8 max-w-4xl space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">To-Do List</h1>
        <p className="text-muted-foreground mt-2">
          Organize your study tasks, track progress, and stay on top of your preparation.
        </p>
      </div>
      <TodoClient />
    </div>
  );
}
