import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

/** Returns the full DB user for the current session, or null. */
export async function getCurrentUser() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return null;
  return prisma.user.findUnique({ where: { id: session.user.id } });
}

/** Returns the active subjects ordered for navigation. */
export async function getActiveSubjects() {
  return prisma.subject.findMany({
    where: { isActive: true },
    orderBy: { order: "asc" },
  });
}
