import { PrismaAdapter } from "@next-auth/prisma-adapter";
import type { NextAuthOptions } from "next-auth";
import { getServerSession } from "next-auth";
import { encode } from "next-auth/jwt";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { loginSchema } from "@/schemas/auth";

/** Hash a password using bcrypt. */
export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

/** Verify a password against a bcrypt hash. */
export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

/** Duration of a session JWT, matching NextAuth's default (30 days). */
const SESSION_MAX_AGE = 30 * 24 * 60 * 60;

/**
 * NextAuth v4 names its JWT session cookie `__Secure-next-auth.session-token`
 * over HTTPS and `next-auth.session-token` over plain HTTP (localhost).
 */
export function sessionCookieName(): string {
  const url = process.env.NEXTAUTH_URL ?? "";
  const secure = url.startsWith("https://");
  return secure ? "__Secure-next-auth.session-token" : "next-auth.session-token";
}

/**
 * Create a session by issuing the NextAuth JWT session cookie directly.
 * This is the server-side equivalent of signing in via the CredentialsProvider:
 * it encodes the same token claims the `jwt`/`session` callbacks would, so
 * `getServerSession` and middleware read it as a fully valid session.
 *
 * (The previous stub was a no-op, so `/api/auth/login` and `/api/auth/signup`
 * returned 200 and then redirected users back to /login because no cookie was
 * ever set — sign-in was completely broken.)
 */
export async function createSession(userId: string): Promise<void> {
  const secret = process.env.NEXTAUTH_SECRET;
  if (!secret) {
    // Without a secret we cannot issue a verifiable JWT; fail closed.
    return;
  }
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) return;
  const now = Math.floor(Date.now() / 1000);
  const token = await encode({
    token: {
      sub: user.id,
      id: user.id,
      role: user.role ?? "USER",
      name: user.name ?? null,
      email: user.email ?? null,
      picture: user.image ?? undefined,
    },
    secret,
    maxAge: SESSION_MAX_AGE,
    // iat/exp are set so getToken()'s expiry check (30d) matches NextAuth.
    iat: now,
    exp: now + SESSION_MAX_AGE,
  } as any);
  if (!token) return;
  const jar = await cookies();
  jar.set(sessionCookieName(), token, {
    httpOnly: true,
    sameSite: "lax",
    secure: sessionCookieName().startsWith("__Secure-"),
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
}

/** Destroy the current session by deleting the NextAuth session cookie. */
export async function destroySession(): Promise<void> {
  const jar = await cookies();
  jar.set(sessionCookieName(), "", {
    httpOnly: true,
    sameSite: "lax",
    secure: sessionCookieName().startsWith("__Secure-"),
    path: "/",
    maxAge: 0,
  });
}

export const authOptions: NextAuthOptions = {
  adapter: PrismaAdapter(prisma),
  session: { strategy: "jwt" },
  pages: {
    signIn: "/login",
  },
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const parsed = loginSchema.safeParse(credentials);
        if (!parsed.success) return null;

        const { email, password } = parsed.data;
        const user = await prisma.user.findUnique({ where: { email } });
        if (!user || !user.hashedPassword) return null;

        const valid = await bcrypt.compare(password, user.hashedPassword);
        if (!valid) return null;

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          image: user.image,
          role: user.role,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = (user as { role?: string }).role ?? "USER";
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.role = (token.role as string) ?? "USER";
      }
      return session;
    },
  },
  secret: process.env.NEXTAUTH_SECRET,
};

/**
 * Get the current session user (works with NextAuth).
 * Used by both old pages (via getServerSession) and new AI engine pages.
 */
export async function getSessionUser() {
  const session = await getServerSession(authOptions);
  if (!session?.user) return null;
  return prisma.user.findUnique({ where: { id: session.user.id as string } });
}
