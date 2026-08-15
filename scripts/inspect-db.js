const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const modules = await prisma.cPRIModule.findMany({
    select: { id: true, name: true, code: true },
  });
  const topics = await prisma.cPRITopic.findMany({
    select: { id: true, name: true, code: true, moduleId: true },
  });
  const kpCount = await prisma.knowledgePoint.count();
  const qCount = await prisma.cPRIQuestion.count();
  console.log('CPRI Modules:', modules);
  console.log('CPRI Topics Count:', topics.length);
  console.log('KnowledgePoint Count:', kpCount);
  console.log('CPRIQuestion Count:', qCount);
}

main().finally(() => prisma.$disconnect());
