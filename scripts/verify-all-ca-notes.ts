import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const notes = await prisma.note.findMany({
    where: {
      subject: {
        slug: "current-affairs",
      },
    },
    include: {
      extractedItems: true,
      user: {
        select: { email: true, name: true }
      }
    },
    orderBy: { originalFileName: "asc" },
  });

  console.log(`Total Current Affairs Notes in DB: ${notes.length}`);

  // Group by user email
  const byUser: Record<string, typeof notes> = {};
  for (const n of notes) {
    const email = n.user.email;
    if (!byUser[email]) byUser[email] = [];
    byUser[email].push(n);
  }

  for (const [email, userNotes] of Object.entries(byUser)) {
    console.log(`\nUser: ${email} (${userNotes.length} notes)`);
    for (const n of userNotes.slice(0, 5)) {
      console.log(`  - ${n.title} (${n.originalFileName}): contentLen=${n.content.length}, status=${n.extractionStatus}, items=${n.extractedItems.length}`);
    }
    if (userNotes.length > 5) {
      console.log(`  ... and ${userNotes.length - 5} more notes`);
    }
  }

  // Check unique titles for tnkavin1@gmail.com
  const userNotes = notes.filter(n => n.user.email === "tnkavin1@gmail.com");
  console.log(`\n=== Verification for logged in user (tnkavin1@gmail.com) ===`);
  console.log(`Total Notes: ${userNotes.length}`);
  const emptyContent = userNotes.filter(n => n.content.length < 100);
  const zeroItems = userNotes.filter(n => n.extractedItems.length === 0);
  console.log(`Notes with empty/short content: ${emptyContent.length}`);
  console.log(`Notes with 0 extracted items: ${zeroItems.length}`);
}

main()
  .catch(e => console.error(e))
  .finally(() => prisma.$disconnect());
