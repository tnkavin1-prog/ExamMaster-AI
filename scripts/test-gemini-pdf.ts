import fs from "fs";
import { GoogleGenerativeAI } from "@google/generative-ai";
import dotenv from "dotenv";

dotenv.config();

const apiKey = process.env.GEMINI_API_KEY || "";
const modelName = process.env.GEMINI_MODEL || "gemini-2.5-flash";

async function testPdfVision() {
  console.log("Testing Gemini PDF Vision on Day23Notes.pdf...");
  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({ model: modelName });

  const pdfPath = "E:\\CPRI\\Current affairs\\Day23Notes.pdf";
  const buffer = fs.readFileSync(pdfPath);

  const prompt = `Extract all text, notes, facts, current affairs events, names, dates, and concepts from this PDF document into structured Markdown text. Provide full comprehensive text content.`;

  const response = await model.generateContent([
    prompt,
    {
      inlineData: {
        data: buffer.toString("base64"),
        mimeType: "application/pdf",
      },
    },
  ]);

  const text = response.response.text();
  console.log("=== GEMINI EXTRACTED TEXT (First 1000 chars) ===");
  console.log(text.slice(0, 1000));
  console.log(`Total extracted text length: ${text.length} chars`);
}

testPdfVision().catch(console.error);
