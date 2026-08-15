const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const modules = await prisma.cPRIModule.findMany({
    include: {
      topics: {
        include: {
          knowledgePoints: true,
        },
      },
    },
  });

  for (const m of modules) {
    const kps = m.topics.flatMap((t) => t.knowledgePoints);
    console.log(`Module: [${m.code}] ${m.name} -> Topics: ${m.topics.length}, KnowledgePoints: ${kps.length}`);
  }
}

main().finally(() => prisma.$disconnect());
