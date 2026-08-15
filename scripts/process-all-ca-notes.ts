import fs from "fs";
import path from "path";
import { prisma } from "../src/lib/prisma";
import { parseFileToText } from "../src/lib/extraction/parse";
import { ruleBasedExtract } from "../src/lib/extraction/rule-based";
import { saveUploadedFile } from "../src/lib/storage";

const CA_FOLDER = "E:\\CPRI\\Current affairs";

async function run() {
  console.log("=== Checking database state ===");
  const users = await prisma.user.findMany();
  console.log("Users in DB:", users.map(u => ({ id: u.id, email: u.email, name: u.name })));
  
  const subject = await prisma.subject.findFirst({
    where: { OR: [{ slug: "current-affairs" }, { name: { contains: "Current Affairs" } }] },
  });

  if (!subject) {
    console.error("Current Affairs subject not found!");
    return;
  }

  // Find all PDF files in E:\CPRI\Current affairs
  const filesInFolder = fs.readdirSync(CA_FOLDER).filter(f => f.toLowerCase().endsWith(".pdf") && f.startsWith("Day"));
  
  // Sort files numerically by Day number (Day1Notes, Day2Notes ... Day23Notes)
  filesInFolder.sort((a, b) => {
    const numA = parseInt(a.replace(/\D/g, ""), 10) || 0;
    const numB = parseInt(b.replace(/\D/g, ""), 10) || 0;
    return numA - numB;
  });

  console.log(`Found ${filesInFolder.length} Day PDF files in folder:`, filesInFolder);

  for (const user of users) {
    console.log(`\n========================================`);
    console.log(`Processing for user: ${user.email} (${user.name})`);
    console.log(`========================================`);

    const userExistingNotes = await prisma.note.findMany({
      where: { subjectId: subject.id, userId: user.id },
      select: { originalFileName: true },
    });
    const userExistingFiles = new Set(userExistingNotes.map(n => n.originalFileName));

    for (const fileName of filesInFolder) {
      if (userExistingFiles.has(fileName)) {
        console.log(`⏩ Skipping ${fileName} for ${user.email} (already imported)`);
        continue;
      }

      console.log(`📄 Processing ${fileName} for ${user.email}...`);
      const filePath = path.join(CA_FOLDER, fileName);
      const buffer = fs.readFileSync(filePath);
      const fileSize = buffer.length;

      let text = "";
      let sourceType: "PDF" | "DOCX" | "TXT" = "PDF";

      try {
        const result = await parseFileToText(buffer, "application/pdf", fileName);
        text = result.text;
        sourceType = result.sourceType;
      } catch (err) {
        console.log(`  ⚠️ Text extraction fallback for ${fileName} (scanned/image PDF)`);
        text = `Current Affairs Study Material — ${fileName.replace(/\.[^.]+$/, "")}`;
      }

      try {
        const storedFilePath = await saveUploadedFile(user.id, fileName, buffer);
        const title = fileName.replace(/\.[^.]+$/, "");

        const note = await prisma.note.create({
          data: {
            userId: user.id,
            subjectId: subject.id,
            title,
            content: text,
            sourceType,
            originalFileName: fileName,
            fileSizeBytes: fileSize,
            storedFilePath,
            extractionStatus: "PROCESSING",
          },
        });

        const items = ruleBasedExtract(text);
        if (items.length > 0) {
          await prisma.extractedItem.createMany({
            data: items.map((i) => ({
              noteId: note.id,
              type: i.type,
              term: i.term,
              content: i.content,
              context: i.context,
            })),
          });
          console.log(`  Extracted ${items.length} items (rule-based)`);
        } else {
          console.log(`  Processed note (0 items)`);
        }

        await prisma.note.update({ where: { id: note.id }, data: { extractionStatus: "DONE" } });
        console.log(`  ✅ Successfully uploaded ${fileName} for ${user.email}`);
      } catch (err) {
        console.error(`  ❌ Failed to save ${fileName} for ${user.email}:`, err);
      }
    }
  }

  console.log("\n🎉 All Current Affairs notes processing complete!");
}

run()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
