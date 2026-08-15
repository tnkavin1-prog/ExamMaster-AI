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
  CheckCircle2,
  Zap,
  Brain,
  Star,
  Quote,
  FileText,
  Target,
  TrendingUp,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/layout/theme-toggle";

const FEATURES = [
  {
    icon: Upload,
    title: "Smart Notes",
    desc: "Upload PDF, DOCX or TXT — or paste text. AI extracts facts, dates, names, definitions, concepts & formulas automatically.",
    accent: "from-teal-500/25 to-teal-500/5 text-teal-400",
  },
  {
    icon: Languages,
    title: "Vocabulary in Tamil & Hindi",
    desc: "Auto-built flashcards with meaning, pronunciation, synonyms, memory tricks and Tamil/Hindi translations.",
    accent: "from-violet-500/25 to-violet-500/5 text-violet-400",
  },
  {
    icon: ListChecks,
    title: "AI Quizzes",
    desc: "Generate 10–100 unique questions from your own notes across 7 question types and 4 difficulty levels.",
    accent: "from-amber-500/25 to-amber-500/5 text-amber-400",
  },
  {
    icon: Brain,
    title: "Spaced Repetition",
    desc: "The SM-2 algorithm resurfaces the words and topics you get wrong, so you remember more in less time.",
    accent: "from-sky-500/25 to-sky-500/5 text-sky-400",
  },
  {
    icon: BarChart3,
    title: "Analytics & Streaks",
    desc: "Track accuracy, weak areas, study time and daily streaks with clear charts and insights.",
    accent: "from-emerald-500/25 to-emerald-500/5 text-emerald-400",
  },
  {
    icon: Flame,
    title: "Gamified Prep",
    desc: "Earn XP, level up, unlock badges and keep your streak alive — studying that actually feels rewarding.",
    accent: "from-rose-500/25 to-rose-500/5 text-rose-400",
  },
];

const STEPS = [
  {
    icon: Upload,
    step: "01",
    title: "Upload your material",
    desc: "Drop in your PDFs, DOCX, or pasted notes. Examverse reads them instantly — offline extractor included.",
  },
  {
    icon: Brain,
    step: "02",
    title: "AI builds your study kit",
    desc: "Facts, vocabulary with regional languages, quizzes and revision plans are generated from your own notes.",
  },
  {
    icon: Target,
    step: "03",
    title: "Master with spaced repetition",
    desc: "Weak topics resurface automatically. Track your accuracy, streaks and XP as you climb to exam day.",
  },
];

const EXAMS = [
  "SSC CGL",
  "SSC CHSL",
  "RRB NTPC",
  "IBPS PO",
  "SBI Clerk",
  "UPSC Foundation",
  "State PSC",
  "MTS",
  "Insurance",
  "Railways",
];

const TESTIMONIALS = [
  {
    name: "Priya S.",
    exam: "SSC CGL aspirant",
    quote:
      "I uploaded my class notes and had a full quiz bank with explanations in minutes. The Tamil meanings for vocabulary were a game changer.",
  },
  {
    name: "Arun K.",
    exam: "RRB NTPC aspirant",
    quote:
      "The spaced repetition actually works — topics I kept failing kept resurfacing until I got them right. My accuracy jumped from 58% to 82%.",
  },
  {
    name: "Divya R.",
    exam: "IBPS PO aspirant",
    quote:
      "Streaks and XP keep me coming back every single day. It feels like a game, but I'm genuinely remembering more.",
  },
];

const STATS = [
  { value: "7+", label: "Question types" },
  { value: "192", label: "Exam topics" },
  { value: "24/7", label: "AI assistance" },
  { value: "100%", label: "From your notes" },
];

export function LandingPage() {
  return (
    <div className="relative min-h-screen overflow-hidden bg-transparent">
      {/* Ambient mesh background */}
      <div aria-hidden className="ambient-glow pointer-events-none fixed inset-0 -z-10" />

      {/* Announcement */}
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="mx-auto mt-4 flex max-w-6xl justify-center px-4"
      >
        <Link
          href="/register"
          className="glass group inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground"
        >
          <Sparkles className="h-3.5 w-3.5 text-primary" />
          New · AI quiz generation from your own notes
          <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
        </Link>
      </motion.div>

      {/* Nav */}
      <header className="sticky top-0 z-20">
        <div className="glass-panel mx-auto mt-4 flex max-w-6xl items-center justify-between rounded-2xl border border-border/60 px-4 py-3 sm:px-5">
          <Link href="/" className="flex items-center gap-2 font-semibold">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-teal-400 to-violet-500 text-white shadow-glow">
              <GraduationCap className="h-5 w-5" />
            </span>
            <span className="font-display text-[15px] tracking-tight">Examverse</span>
          </Link>
          <nav className="hidden items-center gap-6 text-sm text-muted-foreground md:flex">
            <a href="#features" className="transition-colors hover:text-foreground">Features</a>
            <a href="#how-it-works" className="transition-colors hover:text-foreground">How it works</a>
            <a href="#reviews" className="transition-colors hover:text-foreground">Reviews</a>
          </nav>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Button asChild variant="ghost" className="hidden sm:inline-flex">
              <Link href="/login">Sign in</Link>
            </Button>
            <Button asChild>
              <Link href="/register">
                Get started <ArrowRight className="ml-1 h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="mx-auto max-w-6xl px-4 pb-16 pt-12 text-center sm:pt-16">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <h1 className="font-display mx-auto max-w-3xl text-4xl font-bold tracking-tight sm:text-6xl">
            Turn your notes into{" "}
            <span className="text-gradient-animated">exam-ready mastery</span>
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-lg text-muted-foreground">
            Upload your study material and let Examverse build vocabulary, quizzes,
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
              <span
                key={e}
                className="glass rounded-full px-3 py-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
              >
                {e}
              </span>
            ))}
          </div>
        </motion.div>

        {/* Hero product preview */}
        <motion.div
          initial={{ opacity: 0, y: 32 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.25 }}
          className="relative mx-auto mt-14 max-w-3xl"
        >
          <div className="pointer-events-none absolute -inset-x-8 -top-8 h-40 bg-gradient-to-b from-primary/20 to-transparent blur-3xl" />
          <div className="premium-card relative text-left">
            <div className="flex items-center gap-2 border-b border-border/50 px-5 py-3.5">
              <span className="h-2.5 w-2.5 rounded-full bg-rose-400/70" />
              <span className="h-2.5 w-2.5 rounded-full bg-amber-400/70" />
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/70" />
              <span className="ml-3 flex items-center gap-1.5 text-xs text-muted-foreground">
                <Sparkles className="h-3 w-3 text-primary" /> AI quiz · generated from your notes
              </span>
            </div>
            <div className="space-y-4 p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-[11px] font-medium uppercase tracking-wider text-primary">
                    General Awareness · Polity
                  </p>
                  <h3 className="font-display mt-1 text-lg font-semibold sm:text-xl">
                    Which article of the Indian Constitution deals with the Right to Equality?
                  </h3>
                </div>
                <span className="glass shrink-0 rounded-lg px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
                  Q 7 / 25
                </span>
              </div>
              <div className="space-y-2.5">
                {[
                  { t: "Article 14", s: "correct" },
                  { t: "Article 19", s: "" },
                  { t: "Article 21", s: "" },
                  { t: "Article 32", s: "" },
                ].map((o) => (
                  <div
                    key={o.t}
                    className={
                      o.s === "correct"
                        ? "flex items-center justify-between rounded-xl border border-emerald-400/40 bg-emerald-400/10 px-4 py-3 text-sm"
                        : "flex items-center justify-between rounded-xl border border-border/60 bg-white/[0.03] px-4 py-3 text-sm text-muted-foreground"
                    }
                  >
                    <span className="flex items-center gap-3">
                      <span className="flex h-5 w-5 items-center justify-center rounded-full border border-current/30 text-[10px]">
                        {o.t.charAt(0)}
                      </span>
                      {o.t}
                    </span>
                    {o.s === "correct" && (
                      <span className="flex items-center gap-1 text-xs font-medium text-emerald-400">
                        <CheckCircle2 className="h-4 w-4" /> Correct
                      </span>
                    )}
                  </div>
                ))}
              </div>
              <div className="flex items-center justify-between border-t border-border/50 pt-4">
                <span className="flex items-center gap-2 text-xs text-muted-foreground">
                  <TrendingUp className="h-4 w-4 text-primary" /> Accuracy 78% · Difficulty Medium
                </span>
                <Button size="sm" asChild>
                  <Link href="/register">
                    Continue <ArrowRight className="ml-1 h-3.5 w-3.5" />
                  </Link>
                </Button>
              </div>
            </div>
          </div>

          {/* Floating cards */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.6 }}
            className="glass-card absolute -left-4 -top-8 hidden animate-float items-center gap-3 p-3.5 sm:flex lg:-left-16"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-500/15 text-orange-400 ring-1 ring-orange-500/25">
              <Flame className="h-5 w-5" />
            </span>
            <div className="text-left">
              <p className="text-sm font-bold">14-day streak</p>
              <p className="text-[11px] text-muted-foreground">Keep it alive today</p>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.75 }}
            className="glass-card absolute -bottom-8 -right-4 hidden animate-float items-center gap-3 p-3.5 sm:flex lg:-right-16"
            style={{ animationDelay: "1.5s" }}
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/15 text-violet-400 ring-1 ring-violet-500/25">
              <Languages className="h-5 w-5" />
            </span>
            <div className="text-left">
              <p className="text-sm font-bold">Vocabulary card</p>
              <p className="text-[11px] text-muted-foreground">சரத்து (saarathu) · Hindi: धारा</p>
            </div>
          </motion.div>
        </motion.div>

        {/* Stats bar */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.5 }}
          className="mx-auto mt-20 grid max-w-3xl grid-cols-2 gap-4 sm:grid-cols-4"
        >
          {STATS.map((s) => (
            <div key={s.label} className="glass-card p-4">
              <p className="font-display text-2xl font-bold text-gradient">{s.value}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">{s.label}</p>
            </div>
          ))}
        </motion.div>
      </section>

      {/* Features */}
      <section id="features" className="mx-auto max-w-6xl scroll-mt-24 px-4 pb-24">
        <div className="mx-auto max-w-2xl text-center">
          <span className="glass inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-sm text-muted-foreground">
            <Zap className="h-4 w-4 text-primary" /> Everything you need to crack the exam
          </span>
          <h2 className="font-display mt-4 text-3xl font-bold tracking-tight sm:text-4xl">
            One platform, your complete{" "}
            <span className="text-gradient">study system</span>
          </h2>
          <p className="mt-3 text-muted-foreground">
            From raw notes to exam-day readiness — notes, vocabulary, quizzes and analytics in one place.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: i * 0.05 }}
              className="premium-card group p-6"
            >
              <span
                className={`flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br ${f.accent} ring-1 ring-white/10 transition-transform duration-300 group-hover:scale-110`}
              >
                <f.icon className="h-5 w-5" />
              </span>
              <h3 className="font-display mt-4 font-semibold">{f.title}</h3>
              <p className="mt-1.5 text-sm text-muted-foreground">{f.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="mx-auto max-w-6xl scroll-mt-24 px-4 pb-24">
        <div className="mx-auto max-w-2xl text-center">
          <span className="glass inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-sm text-muted-foreground">
            <Sparkles className="h-4 w-4 text-primary" /> Three simple steps
          </span>
          <h2 className="font-display mt-4 text-3xl font-bold tracking-tight sm:text-4xl">
            From notes to mastery in{" "}
            <span className="text-gradient-animated">minutes</span>
          </h2>
        </div>

        <div className="relative mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
          <div
            aria-hidden
            className="absolute left-0 right-0 top-14 hidden h-px bg-gradient-to-r from-transparent via-border to-transparent md:block"
          />
          {STEPS.map((s, i) => (
            <motion.div
              key={s.step}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: i * 0.1 }}
              className="relative"
            >
              <div className="glass-card relative h-full p-6">
                <div className="flex items-center justify-between">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-primary/25 to-violet-500/15 text-primary ring-1 ring-primary/25">
                    <s.icon className="h-6 w-6" />
                  </span>
                  <span className="font-display text-4xl font-bold text-border/70">{s.step}</span>
                </div>
                <h3 className="font-display mt-4 font-semibold">{s.title}</h3>
                <p className="mt-1.5 text-sm text-muted-foreground">{s.desc}</p>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Language banner */}
        <div className="premium-card mt-14 flex flex-col items-center gap-6 overflow-hidden p-8 text-center sm:p-10 md:flex-row md:text-left">
          <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-400 to-violet-500 text-white shadow-glow">
            <Languages className="h-8 w-8" />
          </span>
          <div className="flex-1">
            <h3 className="font-display text-2xl font-bold">
              Study in the language you think in
            </h3>
            <p className="mt-1.5 text-muted-foreground">
              Every vocabulary card includes Tamil and Hindi meanings — so aspirants from every
              corner of India learn faster and remember longer.
            </p>
          </div>
          <Button asChild size="lg">
            <Link href="/register">
              Create your free account <ArrowRight className="ml-1 h-4 w-4" />
            </Link>
          </Button>
        </div>
      </section>

      {/* Testimonials */}
      <section id="reviews" className="mx-auto max-w-6xl scroll-mt-24 px-4 pb-24">
        <div className="mx-auto max-w-2xl text-center">
          <span className="glass inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-sm text-muted-foreground">
            <Star className="h-4 w-4 text-amber-400" /> Loved by aspirants
          </span>
          <h2 className="font-display mt-4 text-3xl font-bold tracking-tight sm:text-4xl">
            Built for serious <span className="text-gradient">aspirants</span>
          </h2>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-3">
          {TESTIMONIALS.map((t, i) => (
            <motion.div
              key={t.name}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: i * 0.08 }}
              className="premium-card p-6"
            >
              <Quote className="h-6 w-6 text-primary/60" />
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">"{t.quote}"</p>
              <div className="mt-5 flex items-center gap-3 border-t border-border/50 pt-4">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-primary/30 to-violet-500/20 text-xs font-bold text-primary ring-1 ring-primary/25">
                  {t.name.charAt(0)}
                </span>
                <div>
                  <p className="text-sm font-medium">{t.name}</p>
                  <p className="text-xs text-muted-foreground">{t.exam}</p>
                </div>
                <span className="ml-auto flex gap-0.5">
                  {Array.from({ length: 5 }).map((_, j) => (
                    <Star key={j} className="h-3 w-3 fill-amber-400 text-amber-400" />
                  ))}
                </span>
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Final CTA */}
      <section className="mx-auto max-w-6xl px-4 pb-24">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="glass relative overflow-hidden rounded-3xl border border-border/60 p-10 text-center sm:p-14"
        >
          <div aria-hidden className="pointer-events-none absolute -left-24 -top-24 h-64 w-64 rounded-full bg-primary/20 blur-3xl" />
          <div aria-hidden className="pointer-events-none absolute -bottom-24 -right-24 h-64 w-64 rounded-full bg-violet-500/20 blur-3xl" />
          <div className="relative">
            <span className="glass inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-sm text-muted-foreground">
              <FileText className="h-4 w-4 text-primary" /> Free forever for aspirants
            </span>
            <h2 className="font-display mx-auto mt-4 max-w-2xl text-3xl font-bold tracking-tight sm:text-5xl">
              Your exam date is closer than{" "}
              <span className="text-gradient-animated">you think</span>
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-muted-foreground">
              Start uploading your notes today. In the next hour you'll have vocabulary cards,
              quizzes and a revision plan — ready to use.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Button asChild size="lg" className="w-full sm:w-auto">
                <Link href="/register">
                  Start free — no card needed <ArrowRight className="ml-1 h-4 w-4" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="w-full sm:w-auto">
                <Link href="/login">Sign in to your account</Link>
              </Button>
            </div>
          </div>
        </motion.div>
      </section>

      <footer className="border-t border-border/50 py-8 text-center text-sm text-muted-foreground">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 sm:flex-row">
          <div className="flex items-center gap-2 font-semibold">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-teal-400 to-violet-500 text-white">
              <GraduationCap className="h-4 w-4" />
            </span>
            <span className="font-display text-sm">Examverse</span>
          </div>
          <p>Built for SSC, RRB, Banking, UPSC & State PSC aspirants</p>
        </div>
      </footer>
    </div>
  );
}
