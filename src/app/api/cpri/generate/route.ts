import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/session";
import { generateCpriGa } from "@/lib/cpri-ga-engine";

export const dynamic = "force-dynamic";

const bodySchema = z.object({
  text: z.string().min(30).max(10000),
  seed: z.number().int().min(0).max(2_147_483_647).optional(),
  maxPerInput: z.number().int().min(1).max(20).optional(),
});

// POST /api/cpri/generate — deterministic rule-based CPRI GA question generation
// from pasted prose/notes. No DB writes, no AI calls.
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid body", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const { text, seed, maxPerInput } = parsed.data;
  const out = generateCpriGa(text, { seed, maxPerInput });
  return NextResponse.json(out);
}