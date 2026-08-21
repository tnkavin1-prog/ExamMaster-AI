// To-Do Page - 60-Day Preparation Command Center
import { Metadata } from "next";
import TodoClient from "./TodoClient";

export const metadata: Metadata = {
  title: "To-Do List | ExamMaster AI",
  description: "Your 60-day preparation command center with concept coverage, mock tests, and revision tracking.",
};

export default function TodoPage() {
  return <TodoClient />;
}
