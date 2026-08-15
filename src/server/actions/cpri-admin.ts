// ============================================================================
// CPRI GA Engine — Admin Server Actions (content management)
// ============================================================================

"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";

type ActionResult<T = undefined> =
  | { ok: true; data?: T }
  | { ok: false; error: string };

async function requireAdmin() {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") return null;
  return user;
}

const revalidateAll = () => {
  revalidatePath("/admin", "layout");
  revalidatePath("/cpri-ga", "layout");
};

// ============================================================================
// MODULES / TOPICS / SUBTOPICS
// ============================================================================

const moduleSchema = z.object({
  id: z.string().optional(),
  code: z.string().min(1).max(10),
  name: z.string().min(1).max(200),
  description: z.string().max(1000).optional(),
  order: z.number().int().min(0).default(0),
  icon: z.string().max(50).optional(),
  color: z.string().max(20).optional(),
});

export async function saveModule(input: unknown): Promise<ActionResult<{ id: string }>> {
  const admin = await requireAdmin();
  if (!admin) return { ok: false, error: "Admin only." };
  const parsed = moduleSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid module." };

  const d = parsed.data;
  if (d.id) {
    await prisma.cPRIModule.update({ where: { id: d.id }, data: { ...d, id: undefined } });
    revalidateAll();
    return { ok: true, data: { id: d.id } };
  }
  const mod = await prisma.cPRIModule.create({
    data: {
      code: d.code,
      name: d.name,
      description: d.description,
      order: d.order,
      icon: d.icon,
      color: d.color,
    },
  });
  revalidateAll();
  return { ok: true, data: { id: mod.id } };
}

export async function deleteModule(id: string): Promise<ActionResult> {
  const admin = await requireAdmin();
  if (!admin) return { ok: false, error: "Admin only." };
  await prisma.cPRIModule.delete({ where: { id } }).catch(() => undefined);
  revalidateAll();
  return { ok: true };
}

const topicSchema = z.object({
  id: z.string().optional(),
  moduleId: z.string(),
  code: z.string().min(1).max(20),
  name: z.string().min(1).max(200),
  description: z.string().max(1000).optional(),
  order: z.number().int().min(0).default(0),
});

export async function saveTopic(input: unknown): Promise<ActionResult<{ id: string }>> {
  const admin = await requireAdmin();
  if (!admin) return { ok: false, error: "Admin only." };
  const parsed = topicSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid topic." };

  const d = parsed.data;
  if (d.id) {
    await prisma.cPRITopic.update({ where: { id: d.id }, data: { ...d, id: undefined } });
    revalidateAll();
    return { ok: true, data: { id: d.id } };
  }
  const t = await prisma.cPRITopic.create({
    data: { moduleId: d.moduleId, code: d.code, name: d.name, description: d.description, order: d.order },
  });
  revalidateAll();
  return { ok: true, data: { id: t.id } };
}

export async function deleteTopic(id: string): Promise<ActionResult> {
  const admin = await requireAdmin();
  if (!admin) return { ok: false, error: "Admin only." };
  await prisma.cPRITopic.delete({ where: { id } }).catch(() => undefined);
  revalidateAll();
  return { ok: true };
}

// ============================================================================
// KNOWLEDGE POINTS
// ============================================================================

const kpSchema = z.object({
  id: z.string().optional(),
  moduleId: z.string(),
  topicId: z.string().nullish(),
  subtopicId: z.string().nullish(),
  code: z.string().min(1).max(30),
  title: z.string().min(1).max(200),
  coreFact: z.string().min(1).max(3000),
  explanation: z.string().max(4000).optional(),
  relatedFacts: z.array(z.string()).max(20).optional(),
  memoryHook: z.string().max(500).optional(),
  examTrap: z.string().max(500).optional(),
  whyItMatters: z.string().max(500).optional(),
  difficulty: z.enum(["EASY", "MEDIUM", "HARD", "VERY_HARD"]).default("MEDIUM"),
  importance: z.number().int().min(1).max(5).default(3),
  cpriRelevance: z.number().int().min(1).max(5).default(3),
  sourceType: z.enum(["OFFICIAL_PYQ", "VERIFIED_SOURCE", "PYQ_BASED", "ORIGINAL", "AI_GENERATED_PENDING_REVIEW"]).default("ORIGINAL"),
  sourceReference: z.string().max(500).optional(),
  status: z.enum(["DRAFT", "PENDING_REVIEW", "APPROVED", "REJECTED", "ARCHIVED"]).default("APPROVED"),
  tags: z.array(z.string()).max(20).optional(),
});

export async function saveKnowledgePoint(input: unknown): Promise<ActionResult<{ id: string }>> {
  const admin = await requireAdmin();
  if (!admin) return { ok: false, error: "Admin only." };
  const parsed = kpSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid knowledge point." };

  const d = parsed.data;
  const data = {
    moduleId: d.moduleId,
    topicId: d.topicId ?? null,
    subtopicId: d.subtopicId ?? null,
    code: d.code,
    title: d.title,
    coreFact: d.coreFact,
    explanation: d.explanation,
    relatedFacts: d.relatedFacts ?? [],
    memoryHook: d.memoryHook,
    examTrap: d.examTrap,
    whyItMatters: d.whyItMatters,
    difficulty: d.difficulty,
    importance: d.importance,
    cpriRelevance: d.cpriRelevance,
    sourceType: d.sourceType,
    sourceReference: d.sourceReference,
    status: d.status,
    tags: d.tags ?? [],
  };

  if (d.id) {
    await prisma.knowledgePoint.update({ where: { id: d.id }, data });
    revalidateAll();
    return { ok: true, data: { id: d.id } };
  }
  const kp = await prisma.knowledgePoint.create({ data });
  revalidateAll();
  return { ok: true, data: { id: kp.id } };
}

export async function setKnowledgePointStatus(id: string, status: string): Promise<ActionResult> {
  const admin = await requireAdmin();
  if (!admin) return { ok: false, error: "Admin only." };
  await prisma.knowledgePoint.update({
    where: { id },
    data: { status: status as never },
  });
  revalidateAll();
  return { ok: true };
}

export async function deleteKnowledgePoint(id: string): Promise<ActionResult> {
  const admin = await requireAdmin();
  if (!admin) return { ok: false, error: "Admin only." };
  await prisma.knowledgePoint.delete({ where: { id } }).catch(() => undefined);
  revalidateAll();
  return { ok: true };
}

// ============================================================================
// QUESTIONS
// ============================================================================

const questionSchema = z.object({
  id: z.string().optional(),
  knowledgePointId: z.string(),
  text: z.string().min(1).max(2000),
  options: z.array(z.string()).length(4),
  correctOptionIndex: z.number().int().min(0).max(3),
  explanation: z.string().max(3000).optional(),
  whyOthersWrong: z.array(z.string()).max(4).optional(),
  questionType: z.enum(["MCQ", "ASSERTION_REASON", "MATCH_FOLLOWING", "STATEMENT_BASED", "MULTIPLE_CORRECT"]).default("MCQ"),
  difficulty: z.enum(["EASY", "MEDIUM", "HARD", "VERY_HARD"]).default("MEDIUM"),
  sourceType: z.enum(["OFFICIAL_PYQ", "VERIFIED_SOURCE", "PYQ_BASED", "ORIGINAL", "AI_GENERATED_PENDING_REVIEW"]).default("ORIGINAL"),
  sourceReference: z.string().max(500).optional(),
  cpriRelevance: z.number().int().min(1).max(5).default(3),
  verificationStatus: z.enum(["PENDING", "VERIFIED", "FLAGGED", "REJECTED"]).default("PENDING"),
});

export async function saveQuestion(input: unknown): Promise<ActionResult<{ id: string }>> {
  const admin = await requireAdmin();
  if (!admin) return { ok: false, error: "Admin only." };
  const parsed = questionSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid question." };

  const d = parsed.data;
  const data = {
    knowledgePointId: d.knowledgePointId,
    text: d.text,
    options: d.options,
    correctOptionIndex: d.correctOptionIndex,
    explanation: d.explanation,
    whyOthersWrong: d.whyOthersWrong ?? [],
    questionType: d.questionType,
    difficulty: d.difficulty,
    sourceType: d.sourceType,
    sourceReference: d.sourceReference,
    cpriRelevance: d.cpriRelevance,
    verificationStatus: d.verificationStatus,
  };

  if (d.id) {
    await prisma.cPRIQuestion.update({ where: { id: d.id }, data });
    revalidateAll();
    return { ok: true, data: { id: d.id } };
  }
  const q = await prisma.cPRIQuestion.create({
    data: { ...data, createdById: admin.id },
  });
  revalidateAll();
  return { ok: true, data: { id: q.id } };
}

export async function setQuestionStatus(id: string, status: string): Promise<ActionResult> {
  const admin = await requireAdmin();
  if (!admin) return { ok: false, error: "Admin only." };
  await prisma.cPRIQuestion.update({
    where: { id },
    data: {
      verificationStatus: status as never,
      ...(status === "VERIFIED" ? { approvedAt: new Date(), approvedById: admin.id } : {}),
    },
  });
  revalidateAll();
  return { ok: true };
}

export async function deleteQuestion(id: string): Promise<ActionResult> {
  const admin = await requireAdmin();
  if (!admin) return { ok: false, error: "Admin only." };
  await prisma.cPRIQuestion.delete({ where: { id } }).catch(() => undefined);
  revalidateAll();
  return { ok: true };
}

export async function getQuestionReports(): Promise<ActionResult<Array<{ id: string; text: string; verificationStatus: string }>>> {
  const admin = await requireAdmin();
  if (!admin) return { ok: false, error: "Admin only." };
  const flagged = await prisma.cPRIQuestion.findMany({
    where: { verificationStatus: "FLAGGED" },
    take: 100,
    orderBy: { updatedAt: "desc" },
    select: { id: true, text: true, verificationStatus: true },
  });
  return { ok: true, data: flagged };
}

// ============================================================================
// CURRENT AFFAIRS
// ============================================================================

const caSchema = z.object({
  id: z.string().optional(),
  title: z.string().min(1).max(300),
  eventDate: z.coerce.date(),
  category: z.string().min(1).max(50),
  subcategory: z.string().max(100).optional(),
  summary: z.string().min(1).max(3000),
  whyImportant: z.string().max(1000).optional(),
  examFacts: z.array(z.string()).max(20).optional(),
  possibleMCQ: z.string().max(1000).optional(),
  relatedStaticKP: z.string().max(50).optional(),
  source: z.string().min(1).max(300),
  sourceUrl: z.string().max(500).optional(),
  cpriPriority: z.number().int().min(1).max(10).default(5),
  isDaily: z.boolean().default(false),
  isWeekly: z.boolean().default(false),
  isMonthly: z.boolean().default(false),
  isQuarterly: z.boolean().default(false),
  isHalfYearly: z.boolean().default(false),
  isYearly: z.boolean().default(false),
  tags: z.array(z.string()).max(20).optional(),
});

export async function saveCurrentAffair(input: unknown): Promise<ActionResult<{ id: string }>> {
  const admin = await requireAdmin();
  if (!admin) return { ok: false, error: "Admin only." };
  const parsed = caSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid current affair." };

  const d = parsed.data;
  const data = {
    title: d.title,
    eventDate: d.eventDate,
    category: d.category,
    subcategory: d.subcategory,
    summary: d.summary,
    whyImportant: d.whyImportant,
    examFacts: d.examFacts ?? [],
    possibleMCQ: d.possibleMCQ,
    relatedStaticKP: d.relatedStaticKP,
    source: d.source,
    sourceUrl: d.sourceUrl,
    cpriPriority: d.cpriPriority,
    isDaily: d.isDaily,
    isWeekly: d.isWeekly,
    isMonthly: d.isMonthly,
    isQuarterly: d.isQuarterly,
    isHalfYearly: d.isHalfYearly,
    isYearly: d.isYearly,
    tags: d.tags ?? [],
  };

  if (d.id) {
    await prisma.currentAffair.update({ where: { id: d.id }, data });
  } else {
    await prisma.currentAffair.create({ data });
  }
  revalidatePath("/cpri-ga/current-affairs");
  revalidateAll();
  return { ok: true, data: { id: d.id ?? "" } };
}

export async function deleteCurrentAffair(id: string): Promise<ActionResult> {
  const admin = await requireAdmin();
  if (!admin) return { ok: false, error: "Admin only." };
  await prisma.currentAffair.delete({ where: { id } }).catch(() => undefined);
  revalidateAll();
  return { ok: true };
}