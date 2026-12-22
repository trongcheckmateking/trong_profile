"""Print both website languages to A4. Only needed when updating the PDFs."""
import os
from io import BytesIO
from pathlib import Path

import pymupdf
from playwright.sync_api import sync_playwright
from pypdf import PdfReader

ROOT = Path(__file__).resolve().parents[1]


def export(page, language):
    page.goto((ROOT / "index.html").as_uri() + "?lang=" + language)
    page.emulate_media(media="print")
    page.wait_for_selector("#printProjects article")
    page.evaluate("document.fonts.ready")
    page.evaluate("Promise.all([...document.querySelectorAll('#sheet img')].map(i => i.decode()))")
    assert page.locator("html").get_attribute("lang") == language
    pdf = page.pdf(format="A4", print_background=True, prefer_css_page_size=True,
                   display_header_footer=False, tagged=True)
    # Chromium embeds lossless copies of the covers. Compress only the high-DPI
    # illustrations, leaving the text, QR vectors and link annotations intact.
    with pymupdf.open(stream=pdf, filetype="pdf") as doc:
        doc.rewrite_images(dpi_threshold=350, dpi_target=200, quality=85)
        pdf = doc.tobytes(garbage=4, deflate=True)
    reader = PdfReader(BytesIO(pdf))
    if len(reader.pages) != 1:
        raise ValueError(f"{language} uses {len(reader.pages)} pages. Adjust the print layout first.")
    content = reader.pages[0].extract_text()
    if not all(title in content for title in ("Trọng", "MEW Languages", "AURA Music", "Bếp nhà Dì")):
        raise ValueError(f"Missing project or profile text in {language}")
    links = {a.get_object()["/A"]["/URI"] for a in reader.pages[0]["/Annots"]}
    expected = set(page.locator("#sheet a").evaluate_all("links => links.map(a => a.href)"))
    if links != expected or any(not url.startswith("https://") for url in links):
        raise ValueError(f"Unexpected links in {language} PDF")
    dest = ROOT / "profiles" / f"Trong-{language.upper()}.pdf"
    dest.parent.mkdir(exist_ok=True)
    dest.write_bytes(pdf)
    print(f"{dest.name} · {len(pdf)} bytes")


if __name__ == "__main__":
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"))
        page = browser.new_page(reduced_motion="reduce")
        for language in ("vi", "en"):
            export(page, language)
        browser.close()
