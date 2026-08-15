// ============================================================================
// CPRI GA Rule-Based Quiz Engine — offline seeder
// ----------------------------------------------------------------------------
// Ingests KnowledgePoints from the DB, runs each through the deterministic
// rule-based engine (kpToProse -> generateCpriGa), maps to CPRIQuestion rows,
// and upserts them (dedup on text). No AI, no API, no network.
//
//   npx tsx scripts/seed-cpri-ga-engine.ts [--maxPerKp N]
//
// Re-runnable: deterministic seeds + text dedup make it idempotent.
// ============================================================================

import { PrismaClient } from "@prisma/client";
import { hashStringToSeed } from "@/reasoning/engine/rng";
import { generateCpriGa, mapToDbCpriQuestion } from "@/lib/cpri-ga-engine";

const prisma = new PrismaClient();

interface KpRow {
  id: string;
  title: string;
  coreFact: string;
  explanation: string | null;
  relatedFacts: unknown;
  examTrap: string | null;
  module: { code: string; name: string };
}

async function main() {
  const maxPerKp = parseInt(process.argv[2] === "--maxPerKp" ? process.argv[3] ?? "4" : "4", 10);
  console.log("CPRI GA Rule-Based Engine seeder");
  console.log(`maxPerKp = ${maxPerKp}\n`);

  const kps = (await prisma.knowledgePoint.findMany({
    include: { module: { select: { code: true, name: true } } },
  })) as unknown as KpRow[];

  console.log(`Found ${kps.length} KnowledgePoints`);

  const breakdown: Record<string, number> = {};
  let inserted = 0;
  let skippedDup = 0;
  let skippedNone = 0;
  let failed = 0;

  for (const kp of kps) {
    const out = generateCpriGa(
      {
        title: kp.title,
        coreFact: kp.coreFact,
        explanation: kp.explanation,
        relatedFacts: Array.isArray(kp.relatedFacts) ? (kp.relatedFacts as string[]) : undefined,
        examTrap: kp.examTrap,
      },
      { seed: hashStringToSeed(`${kp.module.code}:${kp.id}`), maxPerInput: maxPerKp },
    );

    for (const q of out.questions) {
      const existing = await prisma.cPRIQuestion.findFirst({ where: { text: q.question } });
      if (existing) {
        skippedDup++;
        continue;
      }
      try {
        const payload = mapToDbCpriQuestion(q, kp.id);
        await prisma.cPRIQuestion.create({ data: payload });
        inserted++;
        breakdown[q.archetype] = (breakdown[q.archetype] ?? 0) + 1;
      } catch (e) {
        failed++;
        console.error(`  [FAIL] KP ${kp.module.code} :: ${kp.title}:`, (e as Error).message);
      }
    }
    if (out.totalGenerated === 0) skippedNone++;
  }

  const total = await prisma.cPRIQuestion.count();
  console.log("\n=== RESULTS ===");
  console.log(`Inserted: ${inserted} | Dup-skipped: ${skippedDup} | KPs with 0 questions: ${skippedNone} | Failed: ${failed}`);
  console.log("Archetype breakdown:", breakdown);
  console.log(`Total CPRIQuestion pool: ${total}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());