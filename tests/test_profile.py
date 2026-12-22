"""Browser checks for the static portfolio. See README.md for setup."""
import os
import unittest
from collections import deque
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
URL = "https://trongcheckmateking.github.io/trong_profile/"


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


class ProfileTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        handler = partial(QuietHandler, directory=str(ROOT))
        server = ThreadingHTTPServer(("127.0.0.1", 0), handler)
        Thread(target=server.serve_forever, daemon=True).start()
        cls.addClassCleanup(server.server_close)
        cls.addClassCleanup(server.shutdown)
        cls.url = f"http://127.0.0.1:{server.server_port}/"
        playwright = sync_playwright().start()
        cls.addClassCleanup(playwright.stop)
        cls.browser = playwright.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"))
        cls.addClassCleanup(cls.browser.close)

    def open_page(self, width=1280, height=800, init="", js=True):
        page = self.browser.new_page(viewport={"width": width, "height": height},
                                     reduced_motion="reduce", java_script_enabled=js)
        self.addCleanup(page.close)
        errors = []
        page.on("pageerror", lambda err: errors.append(str(err)))
        page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
        self.addCleanup(self.assertEqual, errors, [])
        page.set_default_timeout(4500)
        if init:
            page.add_init_script(init)
        page.goto(self.url)
        return page

    def test_layout_and_links(self):
        p = self.open_page()
        p.evaluate("document.fonts.ready")
        for language in ("vi", "en"):
            if language == "en":
                p.click("#language")
            for width in (320, 360, 390, 430, 600, 650, 720, 768, 900, 901, 920, 1024, 1280, 1440, 1920):
                with self.subTest(language=language, width=width):
                    p.set_viewport_size({"width": width, "height": 844})
                    self.assertEqual(p.evaluate("document.documentElement.scrollWidth"), width)
                    self.assertEqual(p.locator("#menuBtn").is_visible(), width <= 900)
            self.assertTrue(p.evaluate("""url => [...document.links].every(link =>
              link.getAttribute('href').startsWith('#') ? document.getElementById(link.hash.slice(1)) :
              link.origin === location.origin || link.href.startsWith(url) ||
              (link.origin === 'https://github.com' && link.pathname.split('/')[1] === 'trongcheckmateking'))""", URL))
        self.assertEqual(p.locator(".project").count(), 3)
        self.assertTrue(p.evaluate("new Set([...document.querySelectorAll('[id]')].map(el=>el.id)).size === document.querySelectorAll('[id]').length"))
        p.locator("#gallery").scroll_into_view_if_needed()
        p.evaluate("Promise.all([...document.querySelectorAll('img[src]')].map(i => i.decode()))")
        self.assertTrue(p.evaluate("document.fonts.check('bold 16px Manrope')"))

    def test_menu_and_theme(self):
        p = self.open_page(390)
        p.click("#themeBtn")
        p.reload()
        self.assertEqual(p.locator("html").get_attribute("data-theme"), "light")
        p.click("#themeBtn")
        self.assertEqual(p.locator("html").get_attribute("data-theme"), "dark")
        p.click("#menuBtn")
        self.assertTrue(p.is_visible("#nav"))
        p.keyboard.press("Escape")
        self.assertTrue(p.evaluate("document.activeElement.id === 'menuBtn'"))
        p.click("#menuBtn")
        p.click("nav a[href='#blog']")
        self.assertFalse(p.is_visible("#nav"))
        self.assertTrue(p.url.endswith("#blog"))
        self.assertGreaterEqual(p.locator("#blog h2").bounding_box()["y"], 65)

    def test_read_and_filter(self):
        p = self.open_page(360, 640)
        for category in ("study", "life", "hobby"):
            p.click(f'[data-filter="{category}"]')
            self.assertEqual(p.locator(".post:visible").count(), 1)
            summary = p.locator(".post summary:visible")
            summary.focus()
            p.keyboard.press("Enter")
            self.assertTrue(p.is_visible("#reader"))
            self.assertEqual(p.locator("#reader .article-body p").count(), 3)
            self.assertEqual(p.inner_text("#articleTitle"), summary.locator(".post-title").inner_text())
            p.keyboard.press("Escape")
            self.assertTrue(p.evaluate("document.activeElement.matches('summary')"))
        p.click('[data-filter="all"]')
        self.assertEqual(p.locator(".post:visible").count(), 3)

    def test_photos(self):
        p = self.open_page()
        p.locator(".shot").first.click()
        p.keyboard.press("ArrowLeft")
        self.assertIn("4/4", p.inner_text("#caption"))
        p.click("#next")
        self.assertIn("1/4", p.inner_text("#caption"))
        p.keyboard.press("ArrowRight")
        p.evaluate("document.querySelector('#fullImage').decode()")
        self.assertIn("chess.webp", p.get_attribute("#fullImage", "src"))
        p.click("#viewer .close")
        self.assertFalse(p.is_visible("#viewer"))

    def test_music(self):
        p = self.open_page()
        self.assertTrue(p.evaluate("document.querySelector('audio').paused"))
        p.click("#player")
        p.wait_for_function("document.querySelector('audio').currentTime > .05")
        self.assertEqual(p.get_attribute("#player", "aria-pressed"), "true")
        p.click("#player")
        p.wait_for_selector('#player[aria-pressed="false"]')
        self.assertTrue(p.evaluate("document.querySelector('audio').paused"))

    def test_share_and_copy(self):
        p = self.open_page(init="""navigator.share = async data => {window.shared = data};
            Object.defineProperty(navigator,'clipboard',{value:{writeText: async url=>{window.copied=url}}});""")
        p.click("#shareBtn")
        self.assertEqual(p.evaluate("window.shared.url"), URL)
        p.click("#copyBtn")
        self.assertEqual(p.evaluate("window.copied"), URL)
        p.click("#language")
        p.click("#shareBtn")
        p.click("#copyBtn")
        self.assertEqual(p.evaluate("window.shared.url"), URL + "?lang=en")
        self.assertEqual(p.evaluate("window.shared.title"), p.title())
        self.assertEqual(p.evaluate("window.copied"), URL + "?lang=en")

    def test_language_switch_preserves_state(self):
        p = self.open_page(390)
        p.goto(self.url + "#about")
        p.locator("#board button:enabled").first.click()
        p.click('[data-filter="study"]')
        p.click("#language")
        self.assertEqual(p.url, self.url + "?lang=en#about")
        self.assertEqual(p.get_attribute("html", "lang"), "en")
        self.assertIn("1/3 moves", p.inner_text("#moves"))
        self.assertIn("1 post", p.inner_text("#count"))
        self.assertEqual(p.locator(".post:visible").count(), 1)
        self.assertEqual(p.get_attribute("#menuBtn", "aria-label"), "Open menu")
        self.assertIn("Pixel art", p.get_attribute(".scene img", "alt"))
        p.click(".post:visible summary")
        self.assertTrue(p.locator("#reader .article-body p").evaluate_all(
            "ps => ps.length === 3 && ps.every(p => p.textContent === p.dataset.en)"))
        p.keyboard.press("Escape")
        p.reload()
        self.assertIn("Hi there!", p.inner_text("#name"))
        p.click("#language")
        self.assertEqual(p.url, self.url + "#about")
        self.assertIn("Xin chào!", p.inner_text("#name"))

    def test_project_notes(self):
        p = self.open_page(320, 630)
        for language in ("vi", "en"):
            if language == "en":
                p.click("#language")
            for i, repo in enumerate(("MewLanguages", "Aura-music", "Website_Food")):
                summary = p.locator(".case summary").nth(i)
                summary.press("Enter")
                self.assertTrue(p.is_visible("#caseViewer"))
                self.assertEqual(p.inner_text("#caseTitle"), p.locator(".case h3").nth(i).text_content())
                self.assertTrue(p.locator("#caseViewer").evaluate("d => d.scrollWidth <= d.clientWidth"))
                links = p.locator("#caseViewer .source-links a")
                self.assertEqual(links.count(), 2)
                for link in links.all():
                    self.assertRegex(link.get_attribute("href"),
                                     rf"^https://github\.com/trongcheckmateking/{repo}/blob/[a-f0-9]{{40}}/.+#L\d+-L\d+$")
                p.keyboard.press("Escape")
                self.assertTrue(summary.evaluate("s => s === document.activeElement"))

    def test_print_and_pdf(self):
        p = self.open_page()
        for lang in ("vi", "en"):
            if lang == "en":
                p.click("#language")
            self.assertFalse(p.is_visible("#sheet"))
            with p.expect_download() as download:
                p.click("#profilePdf")
            self.assertEqual(download.value.suggested_filename, f"Trong-{lang.upper()}.pdf")
            self.assertTrue(download.value.path().read_bytes().startswith(b"%PDF-"))
            p.emulate_media(media="print")
            self.assertTrue(p.is_visible("#sheet"))
            self.assertFalse(p.is_visible("#main"))
            self.assertEqual(p.locator("#printProjects article").count(), 3)
            self.assertEqual(p.locator("#sheet .source-links a").count(), 6)
            self.assertEqual(p.get_attribute(".qr img", "src"), f"images/qr-{lang}.svg")
            self.assertEqual(p.get_attribute(".qr", "href"), URL + ("?lang=en" if lang == "en" else ""))
            p.emulate_media(media="screen")

    def test_restricted_browser(self):
        p = self.open_page(init="""Object.defineProperty(window,'localStorage',{get(){throw Error('blocked')}});
            Object.defineProperty(navigator,'clipboard',{value:undefined});
            Object.defineProperty(navigator,'share',{value:undefined});""")
        self.assertFalse(p.is_visible("#shareBtn"))
        p.click("#themeBtn")
        p.click("#copyBtn")
        self.assertEqual(p.input_value("#manualCopy input"), URL)
        self.assertTrue(p.is_visible("#manualCopy"))

    def test_no_script(self):
        p = self.open_page(390, js=False)
        self.assertTrue(p.is_visible("#nav"))
        self.assertFalse(p.is_visible(".puzzle"))
        p.locator(".case summary").first.click()
        self.assertTrue(p.is_visible(".case[open] .source-links"))
        self.assertEqual(p.locator("a[download]:visible").count(), 2)
        p.locator(".post summary").first.click()
        self.assertTrue(p.is_visible("details[open] .article-body"))

    def test_knight_puzzles(self):
        p = self.open_page(390)
        cells = p.locator("#board button")
        p.locator("#board button:enabled").first.click()
        p.click("#reset")
        for _ in range(4):
            start = cells.evaluate_all("a=>a.findIndex(b=>b.querySelector('svg'))")
            goal = cells.evaluate_all("a=>a.findIndex(b=>b.classList.contains('goal'))")
            route = shortest_route(start, goal)
            self.assertIn(f"0/{len(route)}", p.inner_text("#moves"))
            for destination in route:
                button = cells.nth(destination)
                self.assertTrue(button.is_enabled())
                button.press("Enter")
            self.assertTrue(p.is_visible("#board .solved"))
            p.click("#nextPuzzle")
        for _ in range(3):
            p.locator("#board button:enabled:not(.goal)").first.click()
        self.assertEqual(p.inner_text("#moves"), "Hết lượt đi")
        p.click("#reset")
        self.assertTrue(p.is_visible("#board button:enabled"))


def shortest_route(start, goal):
    """Independent breadth-first search to check every puzzle's move budget."""
    pending = deque([(start, [])])
    visited = {start}
    while pending:
        current, path = pending.popleft()
        if current == goal:
            return path
        row, col = divmod(current, 5)
        for index in range(25):
            r, c = divmod(index, 5)
            if index not in visited and sorted([abs(r-row), abs(c-col)]) == [1, 2]:
                visited.add(index)
                pending.append((index, path + [index]))
    raise ValueError("Unreachable target")


if __name__ == "__main__":
    unittest.main(verbosity=2)
