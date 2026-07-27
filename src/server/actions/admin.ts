"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";

type ActionResult<T = undefined> = { ok: true; data?: T } | { ok: false; error: string };

/** Throw unless the current user is an admin. */
async function requireAdmin() {
  const user = await getCurrentUser();
  if (!user) throw new Error("UNAUTHENTICATED");
  if (user.role !== "ADMIN") throw new Error("FORBIDDEN");
  return user;
}

function slugify(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const subjectSchema = z.object({
  name: z.string().min(2).max(60),
  description: z.string().max(300).optional(),
  icon: z.string().max(40).optional(),
  color: z.string().max(20).optional(),
});

export async function createSubject(input: unknown): Promise<ActionResult> {
  try {
    await requireAdmin();
  } catch {
    return { ok: false, error: "Admins only." };
  }
  const parsed = subjectSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input." };

  const slug = slugify(parsed.data.name);
  const exists = await prisma.subject.findFirst({ where: { OR: [{ slug }, { name: parsed.data.name }] } });
  if (exists) return { ok: false, error: "A subject with this name already exists." };

  const count = await prisma.subject.count();
  await prisma.subject.create({
    data: {
      name: parsed.data.name,
      slug,
      description: parsed.data.description ?? null,
      icon: parsed.data.icon ?? "BookOpen",
      color: parsed.data.color ?? "#6366f1",
      order: count,
    },
  });
  revalidatePath("/admin");
  revalidatePath("/dashboard");
  return { ok: true };
}

const updateSubjectSchema = subjectSchema.extend({
  id: z.string().min(1),
  isActive: z.boolean().optional(),
});

export async function updateSubject(input: unknown): Promise<ActionResult> {
  try {
    await requireAdmin();
  } catch {
    return { ok: false, error: "Admins only." };
  }
  const parsed = updateSubjectSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input." };
  const { id, name, description, icon, color, isActive } = parsed.data;

  const subject = await prisma.subject.findUnique({ where: { id } });
  if (!subject) return { ok: false, error: "Subject not found." };

  await prisma.subject.update({
    where: { id },
    data: {
      name,
      description: description ?? null,
      icon: icon ?? subject.icon,
      color: color ?? subject.color,
      isActive: isActive ?? subject.isActive,
    },
  });
  revalidatePath("/admin");
  revalidatePath("/dashboard");
  return { ok: true };
}

export async function deleteSubject(id: string): Promise<ActionResult> {
  try {
    await requireAdmin();
  } catch {
    return { ok: false, error: "Admins only." };
  }
  await prisma.subject.delete({ where: { id } });
  revalidatePath("/admin");
  revalidatePath("/dashboard");
  return { ok: true };
}

const roleSchema = z.object({ userId: z.string().min(1), role: z.enum(["USER", "ADMIN"]) });

export async function setUserRole(input: unknown): Promise<ActionResult> {
  const admin = await getCurrentUser();
  if (!admin || admin.role !== "ADMIN") return { ok: false, error: "Admins only." };
  const parsed = roleSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid input." };
  if (parsed.data.userId === admin.id) return { ok: false, error: "You cannot change your own role." };

  await prisma.user.update({ where: { id: parsed.data.userId }, data: { role: parsed.data.role } });
  revalidatePath("/admin/users");
  return { ok: true };
}

export async function deleteUser(userId: string): Promise<ActionResult> {
  const admin = await getCurrentUser();
  if (!admin || admin.role !== "ADMIN") return { ok: false, error: "Admins only." };
  if (userId === admin.id) return { ok: false, error: "You cannot delete your own account." };

  await prisma.user.delete({ where: { id: userId } });
  revalidatePath("/admin/users");
  return { ok: true };
}
