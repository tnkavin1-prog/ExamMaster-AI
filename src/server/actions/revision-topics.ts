"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import {
  calculateNextRevisionDate,
  deriveTopicStatus,
  calculateDayNumber,
  sortTopicsBySmartPriority,
  REVISION_INTERVAL_DAYS,
  RevisionStatus,
} from "@/lib/spaced-repetition/topic-scheduler";
import { calculateRevisionStreak } from "@/lib/spaced-repetition/revision-streak";
import { addDays, addHours, startOfDay, endOfDay, isSameDay } from "date-fns";

export interface CreateStudyTopicInput {
  title: string;
  subject: string;
  studyDate?: string;
  dayNumber?: number;
  notes?: string;
  difficulty?: "EASY" | "MEDIUM" | "HARD";
  filePath?: string;
  fileName?: string;
  fileSize?: number;
  fileType?: string;
}

export interface UpdateStudyTopicInput {
  id: string;
  title?: string;
  subject?: string;
  notes?: string;
  difficulty?: "EASY" | "MEDIUM" | "HARD";
  studyDate?: string;
}

export async function getRevisionDashboardData() {
  const user = await getCurrentUser();
  if (!user) return { success: false, error: "Unauthorized" };

  const now = new Date();
  const todayStart = startOfDay(now);

  // Fetch all user topics
  const rawTopics = await prisma.studyTopic.findMany({
    where: { userId: user.id },
    include: {
      revisionLogs: {
        orderBy: { completedAt: "asc" },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  // Determine earliest study date for program start
  const firstStudyDate = rawTopics.length > 0
    ? new Date(Math.min(...rawTopics.map(t => new Date(t.studyDate).getTime())))
    : user.createdAt;

  const currentProgramDay = calculateDayNumber(now, firstStudyDate);

  // Process & update status if changed
  const topics = await Promise.all(
    rawTopics.map(async (topic) => {
      const derived = deriveTopicStatus(
        new Date(topic.nextRevisionDate),
        topic.currentStep,
        topic.snoozedUntil,
        now
      );

      if (derived !== topic.status) {
        await prisma.studyTopic.update({
          where: { id: topic.id },
          data: { status: derived },
        });
        return { ...topic, status: derived };
      }
      return topic;
    })
  );

  // Calculate metrics
  const todaysTopics = topics.filter(
    (t) => t.status === "DUE_TODAY" || t.status === "OVERDUE"
  );
  const overdueCount = topics.filter((t) => t.status === "OVERDUE").length;
  const upcomingTopics = topics.filter((t) => t.status === "NOT_DUE");
  const completedTopicsCount = topics.filter((t) => t.status === "COMPLETED").length;

  // Revisions completed today
  const revisionsCompletedToday = await prisma.topicRevisionLog.count({
    where: {
      userId: user.id,
      completedAt: {
        gte: todayStart,
        lte: endOfDay(now),
      },
    },
  });

  const totalRevisionsCompletedAllTime = await prisma.topicRevisionLog.count({
    where: { userId: user.id },
  });

  // Revision streak: derived from the completed-revision activity log so it
  // always reflects the source of truth (no persisted counters to drift).
  const streak = calculateRevisionStreak(
    rawTopics.flatMap((t) => t.revisionLogs.map((l) => l.completedAt)),
    now
  );

  // Today's completion ratio: completed today vs (due today + completed today)
  const dueOrCompletedToday = todaysTopics.length + revisionsCompletedToday;
  const todayProgressPercent = dueOrCompletedToday > 0
    ? Math.round((revisionsCompletedToday / dueOrCompletedToday) * 100)
    : 100;

  const serializedAllTopics = topics.map((t) => ({
    ...t,
    nextRevisionDate: t.nextRevisionDate.toISOString(),
    studyDate: t.studyDate.toISOString(),
    snoozedUntil: t.snoozedUntil ? t.snoozedUntil.toISOString() : null,
    createdAt: t.createdAt.toISOString(),
    updatedAt: t.updatedAt.toISOString(),
    revisionLogs: t.revisionLogs.map((l) => ({
      ...l,
      scheduledDate: l.scheduledDate.toISOString(),
      completedAt: l.completedAt.toISOString(),
    })),
  }));

  const sortedTodaysTopics = sortTopicsBySmartPriority(
    serializedAllTopics.filter((t) => t.status === "DUE_TODAY" || t.status === "OVERDUE")
  );

  return {
    success: true,
    data: {
      stats: {
        todaysCount: todaysTopics.length,
        overdueCount,
        upcomingCount: upcomingTopics.length,
        topicsStudied: topics.length,
        revisionsCompleted: totalRevisionsCompletedAllTime,
        revisionsCompletedToday,
        currentStudyDay: currentProgramDay,
        todayProgressPercent,
        completedTopicsCount,
        currentStreak: streak.currentStreak,
        longestStreak: streak.longestStreak,
      },
      todaysTopics: sortedTodaysTopics,
      allTopics: serializedAllTopics,
      programStartDate: firstStudyDate.toISOString(),
    },
  };
}

export async function createStudyTopic(input: CreateStudyTopicInput) {
  const user = await getCurrentUser();
  if (!user) return { success: false, error: "Unauthorized" };

  if (!input.title || !input.title.trim()) {
    return { success: false, error: "Topic title is required" };
  }

  const studyDate = input.studyDate ? new Date(input.studyDate) : new Date();

  // Find matching subject if available
  const matchingSubject = await prisma.subject.findFirst({
    where: {
      name: input.subject,
    },
  });

  // Program start date calculation for Day Number
  const firstTopic = await prisma.studyTopic.findFirst({
    where: { userId: user.id },
    orderBy: { studyDate: "asc" },
  });
  const programStartDate = firstTopic ? firstTopic.studyDate : studyDate;
  const dayNumber = input.dayNumber ?? calculateDayNumber(studyDate, programStartDate);

  // Compute Revision 1 date (+1 day from studyDate)
  const r1Result = calculateNextRevisionDate(studyDate, 0, new Date());
  const initialStatus = deriveTopicStatus(r1Result.nextRevisionDate, 0, null, new Date());

  const topic = await prisma.studyTopic.create({
    data: {
      userId: user.id,
      title: input.title.trim(),
      subject: input.subject || "Other",
      subjectId: matchingSubject?.id ?? null,
      studyDate,
      dayNumber,
      notes: input.notes?.trim() || null,
      difficulty: input.difficulty || "MEDIUM",
      filePath: input.filePath || null,
      fileName: input.fileName || null,
      fileSize: input.fileSize || null,
      fileType: input.fileType || null,
      currentStep: 0,
      nextRevisionDate: r1Result.nextRevisionDate,
      status: initialStatus,
    },
  });

  revalidatePath("/revision");
  return { success: true, topic };
}

export async function markTopicRevised(id: string, retentionRating?: string) {
  const user = await getCurrentUser();
  if (!user) return { success: false, error: "Unauthorized" };

  const topic = await prisma.studyTopic.findFirst({
    where: { id, userId: user.id },
  });

  if (!topic) return { success: false, error: "Topic not found" };

  const now = new Date();
  const nextStep = topic.currentStep + 1;

  // Record log
  await prisma.topicRevisionLog.create({
    data: {
      topicId: topic.id,
      userId: user.id,
      revisionStep: nextStep,
      scheduledDate: topic.nextRevisionDate,
      completedAt: now,
      retention: retentionRating || "GOOD",
    },
  });

  // Calculate next revision date
  const { nextStep: updatedStep, nextRevisionDate, isCompleted } = calculateNextRevisionDate(
    topic.studyDate,
    nextStep - 1,
    now
  );

  const nextStatus = isCompleted
    ? "COMPLETED"
    : deriveTopicStatus(nextRevisionDate, nextStep, null, now);

  const updatedTopic = await prisma.studyTopic.update({
    where: { id: topic.id },
    data: {
      currentStep: nextStep,
      nextRevisionDate,
      status: nextStatus,
      snoozedUntil: null,
      lastRetention: retentionRating || "GOOD",
    },
  });

  revalidatePath("/revision");
  return { success: true, topic: updatedTopic };
}

export async function snoozeTopic(id: string, hoursOrDays: { hours?: number; days?: number }) {
  const user = await getCurrentUser();
  if (!user) return { success: false, error: "Unauthorized" };

  const topic = await prisma.studyTopic.findFirst({
    where: { id, userId: user.id },
  });

  if (!topic) return { success: false, error: "Topic not found" };

  let snoozedUntil = new Date();
  if (hoursOrDays.days) {
    snoozedUntil = addDays(snoozedUntil, hoursOrDays.days);
  } else if (hoursOrDays.hours) {
    snoozedUntil = addHours(snoozedUntil, hoursOrDays.hours);
  } else {
    snoozedUntil = addDays(snoozedUntil, 1);
  }

  const updatedTopic = await prisma.studyTopic.update({
    where: { id: topic.id },
    data: {
      snoozedUntil,
      status: "SNOOZED",
    },
  });

  revalidatePath("/revision");
  return { success: true, topic: updatedTopic };
}

export async function deleteStudyTopic(id: string) {
  const user = await getCurrentUser();
  if (!user) return { success: false, error: "Unauthorized" };

  await prisma.studyTopic.deleteMany({
    where: { id, userId: user.id },
  });

  revalidatePath("/revision");
  return { success: true };
}

export async function updateStudyTopic(input: UpdateStudyTopicInput) {
  const user = await getCurrentUser();
  if (!user) return { success: false, error: "Unauthorized" };

  const existing = await prisma.studyTopic.findFirst({
    where: { id: input.id, userId: user.id },
  });

  if (!existing) return { success: false, error: "Topic not found" };

  const dataToUpdate: any = {};
  if (input.title) dataToUpdate.title = input.title.trim();
  if (input.subject) dataToUpdate.subject = input.subject;
  if (input.notes !== undefined) dataToUpdate.notes = input.notes?.trim() || null;
  if (input.difficulty) dataToUpdate.difficulty = input.difficulty;

  if (input.studyDate) {
    const newStudyDate = new Date(input.studyDate);
    dataToUpdate.studyDate = newStudyDate;
    // Recalculate next revision date
    const rRes = calculateNextRevisionDate(newStudyDate, existing.currentStep, new Date());
    dataToUpdate.nextRevisionDate = rRes.nextRevisionDate;
    dataToUpdate.status = deriveTopicStatus(rRes.nextRevisionDate, existing.currentStep, existing.snoozedUntil);
  }

  const updated = await prisma.studyTopic.update({
    where: { id: input.id },
    data: dataToUpdate,
  });

  revalidatePath("/revision");
  return { success: true, topic: updated };
}
