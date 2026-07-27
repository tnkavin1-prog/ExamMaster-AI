"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  GraduationCap,
  Upload,
  BookMarked,
  ListChecks,
  BarChart3,
  Sparkles,
  Languages,
  Flame,
  ArrowRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/layout/theme-toggle";

const FEATURES = [
  { icon: Upload, title: "Smart Notes", desc: "Upload PDF, DOCX or TXT — or paste text. AI extracts facts, dates, names, definitions, concepts & formulas automatically." },
  { icon: BookMarked, title: "Vocabulary + Tamil & Hindi", desc: "Auto-built flashcards with meaning, pronunciation, synonyms, memory tricks and Tamil/Hindi translations." },
  { icon: ListChecks, title: "AI Quizzes", desc: "Generate 10–100 unique questions from your own notes across 7 question types and 4 difficulty levels." },
  { icon: Sparkles, title: "Spaced Repetition", desc: "The SM-2 algorithm resurfaces the words and topics you get wrong, so you remember more in less time." },
  { icon: BarChart3, title: "Analytics & Streaks", desc: "Track accuracy, weak areas, study time and daily streaks with clear charts." },
  { icon: Flame, title: "Gamified Prep", desc: "Earn XP, level up, unlock badges and keep your streak alive — studying that actually feels rewarding." },
];

const EXAMS = ["SSC CGL", "SSC CHSL", "RRB NTPC", "IBPS PO", "SBI Clerk", "UPSC Foundation", "State PSC", "MTS"];

export function LandingPage() {
  return (
    <div className="relative min-h-screen overflow-hidden bg-transparent">
      {/* Ambient mesh background */}
      <div aria-hidden className="ambient-glow pointer-events-none fixed inset-0 -z-10" />

      {/* Nav */}
      <header className="sticky top-0 z-20">
        <div className="glass-panel mx-auto mt-4 flex max-w-6xl items-center justify-between rounded-2xl border border-border/60 px-4 py-3 sm:px-5">
          <div className="flex items-center gap-2 font-semibold">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-primary to-violet-500 text-primary-foreground shadow-glow">
              <GraduationCap className="h-5 w-5" />
            </span>
            <span className="text-gradient">ExamMaster AI</span>
          </div>
          <div className="flex items-center gap-2">
          <ThemeToggle />
          <Button asChild variant="ghost">
            <Link href="/login">Sign in</Link>
          </Button>
            <Button asChild>
              <Link href="/register">Get started</Link>
            </Button>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="mx-auto max-w-4xl px-4 pb-16 pt-12 text-center sm:pt-20">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <span className="glass inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-sm text-muted-foreground">
            <Sparkles className="h-4 w-4 text-primary" />
            AI-powered prep for competitive exams
          </span>
          <h1 className="mt-6 text-4xl font-extrabold tracking-tight sm:text-6xl">
            Turn your notes into{" "}
            <span className="animate-gradient-pan bg-gradient-to-r from-primary via-violet-400 to-fuchsia-400 bg-[length:200%_auto] bg-clip-text text-transparent">
              exam-ready mastery
            </span>
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-lg text-muted-foreground">
            Upload your study material and let ExamMaster AI build vocabulary, quizzes,
            flashcards and revision plans — with spaced repetition that makes every
            minute count.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button asChild size="lg" className="w-full sm:w-auto">
              <Link href="/register">
                Start free <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="w-full sm:w-auto">
              <Link href="/login">I already have an account</Link>
            </Button>
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-2">
            {EXAMS.map((e) => (
              <span key={e} className="glass rounded-full px-3 py-1 text-xs text-muted-foreground">
                {e}
              </span>
            ))}
          </div>
        </motion.div>
      </section>

      {/* Features */}
      <section className="mx-auto max-w-6xl px-4 pb-24">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: i * 0.05 }}
              className="glass-card p-6"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-primary/20 to-violet-500/10 text-primary ring-1 ring-primary/20">
                <f.icon className="h-5 w-5" />
              </span>
              <h3 className="mt-4 font-semibold">{f.title}</h3>
              <p className="mt-1.5 text-sm text-muted-foreground">{f.desc}</p>
            </motion.div>
          ))}
        </div>

        {/* Bottom CTA */}
        <div className="glass relative mt-16 overflow-hidden rounded-3xl bg-gradient-to-br from-primary/15 to-violet-500/10 p-10 text-center">
          <Languages className="mx-auto h-8 w-8 text-primary" />
          <h2 className="mt-3 text-2xl font-bold sm:text-3xl">Study in your language</h2>
          <p className="mx-auto mt-2 max-w-xl text-muted-foreground">
            Vocabulary comes with Tamil and Hindi meanings, so you learn faster in the
            language you think in.
          </p>
          <Button asChild size="lg" className="mt-6">
            <Link href="/register">
              Create your free account <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>
      </section>

      <footer className="border-t py-8 text-center text-sm text-muted-foreground">
        ExamMaster AI · Built for SSC, RRB, Banking, UPSC & State PSC aspirants
      </footer>
    </div>
  );
}
