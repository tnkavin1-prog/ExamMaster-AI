/**
 * Seed script — CPRI GA Engine (Modules, Topics, Knowledge Points, Questions).
 *
 * Idempotent — safe to run multiple times.
 * - Modules upsert by code.
 * - Topics upsert by (moduleId, code).
 * - KnowledgePoints upsert by code.
 * - Questions are deleted and recreated per knowledge point (no unique key).
 */
import { PrismaClient } from "@prisma/client";
import { MODULES_PART1 as part1 } from "./cpri-data/modules-part1";
import { part2 } from "./cpri-data/modules-part2";
import { part3 } from "./cpri-data/modules-part3";
import { part4 } from "./cpri-data/modules-part4";
import type { ModuleSeed } from "./cpri-data/types";

const prisma = new PrismaClient();

async function seedModules(modules: ModuleSeed[]) {
  for (const [moduleIndex, module] of modules.entries()) {
    const mod = await prisma.cPRIModule.upsert({
      where: { code: module.code },
      update: {
        name: module.name,
        description: module.description,
        icon: module.icon,
        color: module.color,
        order: moduleIndex + 1,
        isActive: true,
      },
      create: {
        code: module.code,
        name: module.name,
        description: module.description,
        icon: module.icon,
        color: module.color,
        order: moduleIndex + 1,
        isActive: true,
      },
    });

    for (const [topicIndex, topic] of module.topics.entries()) {
      const topicCode = `${module.code}.T${topicIndex + 1}`;
      const tpc = await prisma.cPRITopic.upsert({
        where: { moduleId_code: { moduleId: mod.id, code: topicCode } },
        update: {
          name: topic.name,
          description: undefined,
          order: topicIndex + 1,
          isActive: true,
        },
        create: {
          moduleId: mod.id,
          code: topicCode,
          name: topic.name,
          order: topicIndex + 1,
          isActive: true,
        },
      });

      for (const [kpIndex, kp] of topic.kps.entries()) {
        const kpCode = `${topicCode}.KP${kpIndex + 1}`;
        const createdKp = await prisma.knowledgePoint.upsert({
          where: { code: kpCode },
          update: {
            moduleId: mod.id,
            topicId: tpc.id,
            title: kp.title,
            coreFact: kp.coreFact,
            explanation: kp.explanation ?? null,
            relatedFacts: kp.relatedFacts ? JSON.parse(JSON.stringify(kp.relatedFacts)) : null,
            memoryHook: kp.memoryHook ?? null,
            examTrap: kp.examTrap ?? null,
            whyItMatters: kp.whyItMatters ?? null,
            difficulty: kp.difficulty ?? "MEDIUM",
            importance: kp.importance ?? 3,
            cpriRelevance: kp.cpriRelevance ?? 3,
            status: "APPROVED",
          },
          create: {
            moduleId: mod.id,
            topicId: tpc.id,
            code: kpCode,
            title: kp.title,
            coreFact: kp.coreFact,
            explanation: kp.explanation ?? null,
            relatedFacts: kp.relatedFacts ? JSON.parse(JSON.stringify(kp.relatedFacts)) : null,
            memoryHook: kp.memoryHook ?? null,
            examTrap: kp.examTrap ?? null,
            whyItMatters: kp.whyItMatters ?? null,
            difficulty: kp.difficulty ?? "MEDIUM",
            importance: kp.importance ?? 3,
            cpriRelevance: kp.cpriRelevance ?? 3,
            status: "APPROVED",
          },
        });

        // Questions: replace per-KP to stay idempotent
        if (kp.questions && kp.questions.length > 0) {
          await prisma.cPRIQuestion.deleteMany({ where: { knowledgePointId: createdKp.id } });
          for (const q of kp.questions) {
            await prisma.cPRIQuestion.create({
              data: {
                knowledgePointId: createdKp.id,
                text: q.text,
                options: JSON.parse(JSON.stringify(q.options)),
                correctOptionIndex: q.correct,
                explanation: q.explanation ?? null,
                whyOthersWrong: q.whyOthersWrong ? JSON.parse(JSON.stringify(q.whyOthersWrong)) : null,
                questionType: "MCQ",
                difficulty: q.difficulty ?? "MEDIUM",
                sourceType: q.sourceType ?? "ORIGINAL",
                cpriRelevance: kp.cpriRelevance ?? 3,
                verificationStatus: "VERIFIED",
              },
            });
          }
        }
      }
    }
  }
}

async function main() {
  const all = [...part1, ...part2, ...part3, ...part4];
  console.log(`Seeding ${all.length} CPRI GA modules...`);

  for (const module of all) {
    const qCount = module.topics.reduce(
      (sum, t) => sum + t.kps.reduce((s, k) => s + (k.questions?.length ?? 0), 0),
      0
    );
    const kpCount = module.topics.reduce((sum, t) => sum + t.kps.length, 0);
    await seedModules([module]);
    console.log(`  ${module.code} ${module.name}: ${module.topics.length} topics, ${kpCount} KPs, ${qCount} questions`);
  }

  const totals = await prisma.$transaction([
    prisma.cPRIModule.count(),
    prisma.cPRITopic.count(),
    prisma.knowledgePoint.count(),
    prisma.cPRIQuestion.count(),
  ]);
  console.log(
    `Done. Modules: ${totals[0]}, Topics: ${totals[1]}, Knowledge Points: ${totals[2]}, Questions: ${totals[3]}`
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
