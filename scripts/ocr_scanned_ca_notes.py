import os
import io
import sys
import fitz
from PIL import Image
import google.generativeai as genai

api_key = os.environ.get("GEMINI_API_KEY", "AIzaSyBX0YTx_WaPUK9M5--chL8lzsF4kcX824A")
genai.configure(api_key=api_key)
model = genai.GenerativeModel("gemini-2.5-flash")

CA_FOLDER = r"E:\CPRI\Current affairs"

def ocr_pdf(pdf_filename):
    pdf_path = os.path.join(CA_FOLDER, pdf_filename)
    if not os.path.exists(pdf_path):
        print(f"File not found: {pdf_path}")
        return ""

    doc = fitz.open(pdf_path)
    print(f"Reading {pdf_filename} ({len(doc)} pages)...")
    full_text_pages = []

    for i in range(len(doc)):
        page = doc[i]
        pix = page.get_pixmap(dpi=150)
        img_bytes = pix.tobytes("png")
        image = Image.open(io.BytesIO(img_bytes))

        prompt = (
            f"You are extracting current affairs study material for competitive exams from page {i+1} of {pdf_filename}. "
            "Extract all headings, text, facts, dates, names, schemes, reports, events, and definitions clearly and completely. "
            "Format cleanly as Markdown without skipping any details."
        )

        success = False
        for attempt in range(3):
            try:
                res = model.generate_content([prompt, image])
                page_text = res.text.strip()
                full_text_pages.append(f"## Page {i+1}\n\n" + page_text)
                print(f"  Page {i+1}/{len(doc)} extracted ({len(page_text)} chars)")
                success = True
                break
            except Exception as e:
                print(f"  Attempt {attempt+1} failed for page {i+1}: {e}")

        if not success:
            full_text_pages.append(f"## Page {i+1}\n\n[Scanned Page Content]")

    full_document_text = "\n\n---\n\n".join(full_text_pages)
    return full_document_text

if __name__ == "__main__":
    if len(sys.argv) > 1:
        target_file = sys.argv[1]
        text = ocr_pdf(target_file)
        out_file = f"temp_ocr_{target_file}.txt"
        with open(out_file, "w", encoding="utf-8") as f:
            f.write(text)
        print(f"Wrote extracted OCR text to {out_file}")
