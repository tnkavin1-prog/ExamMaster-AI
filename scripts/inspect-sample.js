const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const q = await prisma.cPRIQuestion.findFirst({
    include: { knowledgePoint: true },
  });
  console.log('SAMPLE QUESTION:');
  console.log(JSON.stringify(q, null, 2));
}

main().finally(() => prisma.$disconnect());
