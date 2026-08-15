import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { createSession, verifyPassword } from '@/lib/auth';

export async function POST(req: Request) {
  let body: { email?: string; password?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const email = body.email?.trim().toLowerCase();
  const password = body.password ?? '';

  if (!email || !password) {
        return NextResponse.json({ error: 'Email and password are required.' }, { status: 400 });
  }


  const user = await prisma.user.findUnique({ where: { email } });
  // `verifyPassword` is async — it MUST be awaited, otherwise the promise is
  // always truthy and the check becomes a no-op (any password accepted).
  if (
    !user ||
    !user.hashedPassword ||
    !(await verifyPassword(password, user.hashedPassword))
  ) {
    return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 });
  }

  await createSession(user.id);
  return NextResponse.json({ id: user.id, name: user.name, email: user.email, role: user.role });
}