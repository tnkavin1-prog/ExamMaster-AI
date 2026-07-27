"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";

type ActionResult = { ok: true } | { ok: false; error: string };

const profileSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters.").max(60),
  targetExam: z.string().max(60).nullish(),
  examDate: z.string().nullish(), // ISO date string from <input type=date>
  dailyGoalMinutes: z.number().int().min(5).max(720),
  weeklyGoalMinutes: z.number().int().min(30).max(5040),
  languagePreference: z.enum(["en", "ta", "hi"]),
});

export async function updateProfile(input: unknown): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Not signed in." };

  const parsed = profileSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input." };
  const d = parsed.data;

  await prisma.user.update({
    where: { id: user.id },
    data: {
      name: d.name,
      targetExam: d.targetExam || null,
      examDate: d.examDate ? new Date(d.examDate) : null,
      dailyGoalMinutes: d.dailyGoalMinutes,
      weeklyGoalMinutes: d.weeklyGoalMinutes,
      languagePreference: d.languagePreference,
    },
  });

  revalidatePath("/profile");
  revalidatePath("/dashboard");
  return { ok: true };
}
