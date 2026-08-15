import sys
import os
import io
import sqlite3
import fitz
from PIL import Image
import google.generativeai as genai

sys.stdout.reconfigure(encoding='utf-8')

api_key = os.environ.get("GEMINI_API_KEY", "AIzaSyBX0YTx_WaPUK9M5--chL8lzsF4kcX824A")
genai.configure(api_key=api_key)
model = genai.GenerativeModel("gemini-2.5-flash")

DB_PATH = r"c:\Users\tnkav\ExamMaster-AI\prisma\dev.db"
CA_FOLDER = r"E:\CPRI\Current affairs"

SCANNED_FILES = [
    "Day6Notes.pdf",
    "Day14Notes.pdf",
    "Day15Notes.pdf",
    "Day16Notes.pdf",
    "Day17Notes.pdf",
    "Day18Notes.pdf",
    "Day19Notes.pdf",
    "Day20Notes.pdf",
    "Day21Notes.pdf",
    "Day22Notes.pdf",
    "Day23Notes.pdf",
]

def rule_based_extract(text):
    sentences = [s.strip() for s in text.replace("\r\n", "\n").split("\n") if len(s.strip()) > 15]
    items = []
    seen = set()

    for s in sentences:
        if len(items) >= 40:
            break
        # Simple extraction logic
        item_type = "FACT"
        term = s[:50]
        if any(w in s.lower() for w in ["defined as", "means", "is a", "refers to"]):
            item_type = "DEFINITION"
        elif any(w in s.lower() for w in ["launch", "scheme", "minister", "president", "pm ", "governor"]):
            item_type = "NAME"
        elif any(w in s.lower() for w in ["2025", "2026", "january", "february", "march", "april", "may", "june", "july", "august"]):
            item_type = "DATE"

        key = f"{item_type}:{s[:60]}"
        if key not in seen:
            seen.add(key)
            items.append({
                "type": item_type,
                "term": term,
                "content": s,
                "context": s
            })
    return items

def ocr_and_update_db():
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()

    for filename in SCANNED_FILES:
        pdf_path = os.path.join(CA_FOLDER, filename)
        if not os.path.exists(pdf_path):
            print(f"Skipping {filename} (not found)")
            continue

        doc = fitz.open(pdf_path)
        print(f"\n========================================")
        print(f"📄 Processing {filename} ({len(doc)} pages)...")
        print(f"========================================")

        page_texts = []
        for i in range(len(doc)):
            page = doc[i]
            pix = page.get_pixmap(dpi=120)
            img_bytes = pix.tobytes("png")
            image = Image.open(io.BytesIO(img_bytes))

            prompt = (
                f"Extract all readable notes, current affairs facts, headings, bullet points, dates, and definitions "
                f"from page {i+1} of {filename}. Format as clean, readable Markdown text without missing any information."
            )

            try:
                res = model.generate_content([prompt, image])
                p_text = res.text.strip()
                page_texts.append(f"### Page {i+1}\n\n{p_text}")
                print(f"  Page {i+1}/{len(doc)} OCR complete ({len(p_text)} chars)")
            except Exception as e:
                print(f"  Page {i+1}/{len(doc)} OCR error: {e}")
                page_texts.append(f"### Page {i+1}\n\n[Scanned content page {i+1}]")

        full_content = "\n\n---\n\n".join(page_texts)
        title = filename.rsplit('.', 1)[0]

        # Find all Note records matching originalFileName or title
        cursor.execute("SELECT id, userId FROM Note WHERE originalFileName = ? OR title = ?", (filename, title))
        notes = cursor.fetchall()
        print(f"Found {len(notes)} DB records to update for {filename}")

        items = rule_based_extract(full_content)

        for note_id, user_id in notes:
            cursor.execute("UPDATE Note SET content = ?, extractionStatus = 'DONE' WHERE id = ?", (full_content, note_id))
            
            # Delete old extracted items for this note
            cursor.execute("DELETE FROM ExtractedItem WHERE noteId = ?", (note_id,))
            
            # Insert new extracted items
            for item in items:
                item_id = f"ext_{note_id[:10]}_{os.urandom(4).hex()}"
                cursor.execute(
                    "INSERT INTO ExtractedItem (id, noteId, type, term, content, context, createdAt) VALUES (?, ?, ?, ?, ?, ?, datetime('now'))",
                    (item_id, note_id, item["type"], item["term"], item["content"], item["context"])
                )

            conn.commit()
            print(f"  ✅ Updated note {note_id} with {len(full_content)} chars content and {len(items)} extracted items.")

    conn.close()
    print("\n🎉 All scanned PDFs OCR and DB update complete!")

if __name__ == "__main__":
    ocr_and_update_db()
