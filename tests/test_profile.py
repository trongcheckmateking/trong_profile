"""Browser checks for the personal page. See README.md for setup."""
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

    def open_page(self, width=1280, height=800, init="", js=True, motion=False, touch=False):
        page = self.browser.new_page(viewport={"width": width, "height": height},
                                     reduced_motion="no-preference" if motion else "reduce",
                                     java_script_enabled=js, has_touch=touch)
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
            for width in (320, 360, 390, 430, 480, 481, 600, 650, 700, 701, 720, 768, 900, 980, 981, 1024, 1149, 1150, 1280, 1440, 1920):
                with self.subTest(language=language, width=width):
                    p.set_viewport_size({"width": width, "height": 844})
                    self.assertEqual(p.evaluate("document.documentElement.scrollWidth"), width)
                    self.assertEqual(p.locator("#menuBtn").is_visible(), width <= 980)
                    overlap = p.evaluate("""() => {
                      const note = document.querySelector('.floating-one').getBoundingClientRect();
                      return [...document.querySelectorAll('.profile-info p, .profile-stats span, .profile-stats strong')]
                        .some(el => {
                          const range = new Range();
                          range.selectNodeContents(el);
                          const box = range.getBoundingClientRect();
                          return box.left < note.right && box.right > note.left &&
                            box.top < note.bottom && box.bottom > note.top;
                        });
                    }""")
                    self.assertFalse(overlap, "Note obscures the profile text")
            self.assertTrue(p.evaluate("""url => [...document.links].every(link =>
              link.getAttribute('href').startsWith('#') ? document.getElementById(link.hash.slice(1)) :
              link.origin === location.origin || link.href.startsWith(url) ||
              (link.origin === 'https://github.com' && link.pathname.split('/')[1] === 'trongcheckmateking'))""", URL))
        self.assertEqual(p.locator(".project").count(), 3)
        self.assertTrue(p.evaluate("new Set([...document.querySelectorAll('[id]')].map(el=>el.id)).size === document.querySelectorAll('[id]').length"))
        p.locator("#gallery").scroll_into_view_if_needed()
        p.evaluate("Promise.all([...document.querySelectorAll('img[src]')].map(i => i.decode()))")
        self.assertIn("Times New Roman", p.locator("#name").evaluate("h => getComputedStyle(h).fontFamily"))

    def test_original_personal_space(self):
        p = self.open_page()
        self.assertEqual(p.title(), "Trọng Personal Space")
        self.assertEqual(p.inner_text("#name").strip(), "Trọng.")
        self.assertIn("One move at a time.", p.inner_text(".floating-one"))
        self.assertEqual(p.get_attribute(".avatar-shell img", "src"), "images/avatar.svg")
        self.assertEqual(p.locator("main > section").evaluate_all("a => a.map(s => s.id)"),
                         ["home", "about", "hobbies", "blog", "gallery", "contact"])
        self.assertEqual(p.locator("#contact a").evaluate_all("a => a.map(s => s.href)"),
                         ["https://github.com/trongcheckmateking"])
        self.assertEqual(p.locator(".post time").all_inner_texts(), ["10.08.2026", "16.08.2026", "22.08.2026"])
        self.assertFalse(p.is_visible(".projects"))
        self.assertEqual(p.locator("main img[src$='.webp']").count(), 0)

    def test_profile_card(self):
        p = self.open_page(360, 700)
        p.click("#showQR")
        self.assertTrue(p.is_visible("#profileQR"))
        self.assertFalse(p.is_visible(".avatar-shell"))
        self.assertEqual(p.get_attribute("#profileQR img", "src"), "images/qr-vi.svg")
        p.click("#language")
        self.assertEqual(p.get_attribute("#profileQR img", "src"), "images/qr-en.svg")
        p.click("#hideQR")
        self.assertTrue(p.is_visible(".avatar-shell"))
        self.assertTrue(p.evaluate("document.activeElement.id === 'showQR'"))
        p.keyboard.press("Enter")
        self.assertEqual(p.get_attribute("#showQR", "aria-expanded"), "true")
        p.keyboard.press("Escape")
        self.assertFalse(p.is_visible("#profileQR"))

    def test_motion_switch(self):
        p = self.open_page(320, 690, touch=True)
        button = p.locator("#motionBtn")
        self.assertEqual(button.get_attribute("aria-checked"), "false")
        self.assertEqual(p.locator("#planet").evaluate("el => getComputedStyle(el).animationName"), "none")
        button.tap()
        self.assertEqual(button.get_attribute("aria-checked"), "true")
        p.tap("#language")
        self.assertEqual(button.get_attribute("aria-label"), "Motion effects")
        self.assertEqual(button.get_attribute("title"), "Pause motion")
        self.assertEqual(p.evaluate("document.documentElement.scrollWidth"), 320)
        button.press("Space")
        p.emulate_media(reduced_motion="no-preference")
        p.reload()
        self.assertEqual(button.get_attribute("aria-checked"), "false")
        self.assertEqual(p.evaluate("localStorage.getItem('trong-motion')"), "off")
        button.tap()
        p.emulate_media(reduced_motion="reduce")
        p.wait_for_selector('html[data-motion="off"]')
        p.reload()
        self.assertEqual(button.get_attribute("aria-checked"), "false")

    def test_sky_stops_and_resumes(self):
        p = self.open_page(390, 800, motion=True)
        p.wait_for_selector("html:not(.sky-paused)")
        self.assertTrue(p.locator("#planet").evaluate("""el =>
            el.getContext('2d').getImageData(el.width/2, el.height/2, 1, 1).data[3] > 0"""))
        p.evaluate("""() => {
          const sky = document.querySelector('#sky');
          window.lastSky = sky.toDataURL();
          window.skyChanged = () => sky.toDataURL() !== lastSky;
        }""")
        p.wait_for_function("skyChanged()")
        p.evaluate("window.scrollTo({top: document.body.scrollHeight, behavior: 'instant'})")
        p.wait_for_selector("html.sky-paused")
        p.evaluate("window.scrollTo({top: 0, behavior: 'instant'})")
        p.wait_for_selector("html:not(.sky-paused)")
        p.click("#motionBtn")
        p.evaluate("window.lastSky = document.querySelector('#sky').toDataURL()")
        p.evaluate("new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))")
        self.assertFalse(p.evaluate("skyChanged()"))

    def test_card_tilt_stops_for_qr(self):
        p = self.open_page(motion=True)
        card = p.locator(".profile-card")
        box = card.bounding_box()
        p.mouse.move(box["x"] + .8*box["width"], box["y"] + .3*box["height"])
        p.wait_for_function("""Math.abs(parseFloat(document.querySelector('.profile-card')
            .style.getPropertyValue('--tilt-y'))) > 0.5""")
        p.click("#showQR")
        self.assertTrue(p.is_visible("#profileQR"))
        p.mouse.move(box["x"] + 50, box["y"] + 130)
        self.assertEqual(card.evaluate("el => getComputedStyle(el).transform"), "none")
        self.assertEqual(card.evaluate("el => parseFloat(getComputedStyle(el).getPropertyValue('--tilt-y'))"), 0)
        p.click("#hideQR")
        self.assertTrue(p.is_visible(".avatar-shell"))

    def test_menu_and_theme(self):
        p = self.open_page(390)
        self.assertEqual(p.locator("html").get_attribute("data-theme"), "light")
        p.click("#themeBtn")
        p.reload()
        self.assertEqual(p.locator("html").get_attribute("data-theme"), "dark")
        p.click("#menuBtn")
        self.assertTrue(p.is_visible("#nav"))
        self.assertEqual(p.get_attribute("#menuBtn", "aria-expanded"), "true")
        p.keyboard.press("Escape")
        self.assertTrue(p.evaluate("document.activeElement.id === 'menuBtn'"))
        p.click("#menuBtn")
        p.click("nav a[href='#blog']")
        self.assertFalse(p.is_visible("#nav"))
        self.assertTrue(p.url.endswith("#blog"))
        self.assertGreaterEqual(p.locator("#blog h2").bounding_box()["y"], 65)

    def test_scene_navigation_and_history(self):
        p = self.open_page(390, 844, motion=True, touch=True)
        p.tap("#themeBtn")
        p.wait_for_selector('html[data-theme="dark"]:not([data-scene])')
        for name in ("hobbies", "about"):
            p.tap("#menuBtn")
            p.tap(f'#nav a[href="#{name}"]')
            p.wait_for_url(self.url + "#" + name)
            p.wait_for_selector('html:not([data-scene])')
            p.wait_for_selector(f'#nav a[href="#{name}"][aria-current]', state="attached")
            self.assertFalse(p.is_visible("#nav"))
            p.wait_for_function("name => Math.abs(document.getElementById(name).getBoundingClientRect().top - 68) < 3", arg=name)
        p.go_back()
        p.wait_for_url(self.url + "#hobbies")
        p.wait_for_function("Math.abs(document.querySelector('#hobbies').getBoundingClientRect().top - 68) < 3")
        self.assertEqual(p.evaluate("document.documentElement.scrollWidth"), 390)

    def test_motion_without_view_transitions(self):
        p = self.open_page(1024, 768, motion=True, init="document.startViewTransition = undefined")
        p.click("#themeBtn")
        self.assertEqual(p.get_attribute("html", "data-theme"), "dark")
        p.click('.quick-tags a[href="#coding"]')
        p.wait_for_function("Math.abs(document.querySelector('#coding').getBoundingClientRect().top - 78) < 3")
        p.click("#projects > summary")
        p.locator(".case summary").last.click()
        p.locator(".case[open] .source-links a").first.wait_for(state="visible")
        self.assertEqual(p.locator(".case[open] .source-links a:visible").count(), 2)
        self.assertIsNone(p.get_attribute("html", "data-scene"))

    def test_swipe_gallery(self):
        p = self.open_page(390, 844, motion=True, touch=True)
        shot = p.locator(".shot").first
        shot.tap()
        p.wait_for_selector("#viewer[open]")
        frame = p.locator(".photo-frame")

        def swipe(dx):
            frame.evaluate("""(node, dx) => {
              for (const type of ["touchstart", "touchmove", "touchend"]) {
                const touch = new Touch({identifier: 0, target: node,
                  clientX: 190 + (type === "touchstart" ? 0 : dx), clientY: 240});
                node.dispatchEvent(new TouchEvent(type, {
                  changedTouches: [touch], touches: type === "touchend" ? [] : [touch], bubbles: true
                }));
              }
            }""", dx)
            p.wait_for_function("document.querySelector('.photo-track').getAnimations().length === 0")

        swipe(-15)
        self.assertIn("1/4", p.inner_text("#caption"))
        swipe(-130)
        self.assertIn("2/4", p.inner_text("#caption"))
        swipe(140)
        self.assertIn("1/4", p.inner_text("#caption"))
        p.keyboard.press("ArrowLeft")
        self.assertIn("4/4", p.inner_text("#caption"))
        p.keyboard.press("Escape")
        p.wait_for_selector("#viewer", state="hidden")
        self.assertTrue(shot.evaluate("el => document.activeElement === el"))
        self.assertEqual(p.evaluate("document.documentElement.scrollWidth"), 390)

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
        self.assertIn("gallery-chess.svg", p.get_attribute("#fullImage", "src"))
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
        self.assertEqual(p.locator("#toast").evaluate("t => getComputedStyle(t).position"), "fixed")
        self.assertEqual(p.locator("#toast").evaluate("t => getComputedStyle(t).opacity"), "1")
        p.click("#language")
        p.click("#shareBtn")
        p.click("#copyBtn")
        self.assertEqual(p.evaluate("window.shared.url"), URL + "?lang=en")
        self.assertEqual(p.evaluate("window.shared.title"), p.title())
        self.assertEqual(p.evaluate("window.copied"), URL + "?lang=en")

    def test_language_switch_preserves_state(self):
        p = self.open_page(390)
        p.goto(self.url + "#about")
        p.click("#openPuzzle")
        p.locator("#board button:enabled").first.click()
        p.keyboard.press("Escape")
        p.click('[data-filter="study"]')
        p.click("#language")
        self.assertEqual(p.url, self.url + "?lang=en#about")
        self.assertEqual(p.get_attribute("html", "lang"), "en")
        p.click("#openPuzzle")
        self.assertIn("1/3 moves", p.inner_text("#moves"))
        p.keyboard.press("Escape")
        self.assertIn("1 post", p.inner_text("#count"))
        self.assertEqual(p.locator(".post:visible").count(), 1)
        self.assertEqual(p.get_attribute("#menuBtn", "aria-label"), "Open menu")
        self.assertIn("avatar", p.get_attribute(".avatar-shell img", "alt"))
        p.click(".post:visible summary")
        self.assertTrue(p.locator("#reader .article-body p").evaluate_all(
            "ps => ps.length === 3 && ps.every(p => p.textContent === p.dataset.en)"))
        p.keyboard.press("Escape")
        p.reload()
        self.assertIn("I’m a student", p.inner_text(".hero-lead"))
        p.click("#language")
        self.assertEqual(p.url, self.url + "#about")
        self.assertIn("Sinh viên", p.inner_text(".hero-lead"))

    def test_project_notes(self):
        p = self.open_page(320, 630)
        self.assertFalse(p.is_visible(".projects"))
        p.click("#projects > summary")
        for language in ("vi", "en"):
            if language == "en":
                p.click("#language")
            for i, repo in enumerate(("MewLanguages", "Aura-music", "Website_Food")):
                summary = p.locator(".case summary").nth(i)
                summary.press("Enter")
                note = p.locator(".case").nth(i)
                self.assertTrue(note.locator(".solution").is_visible())
                self.assertTrue(note.locator(".evidence").is_visible())
                self.assertEqual(p.evaluate("document.documentElement.scrollWidth"), 320)
                links = note.locator(".source-links a:visible")
                self.assertEqual(links.count(), 2)
                for link in links.all():
                    self.assertRegex(link.get_attribute("href"),
                                     rf"^https://github\.com/trongcheckmateking/{repo}/blob/[a-f0-9]{{40}}/.+#L\d+-L\d+$")
                summary.press("Enter")
                self.assertFalse(note.locator(".solution").is_visible())

    def test_print_and_pdf(self):
        p = self.open_page()
        p.goto(self.url + "#projects")
        self.assertTrue(p.is_visible(".projects"))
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
        p.click("#shareBtn")
        self.assertTrue(p.is_visible("#manualCopy"))
        p.keyboard.press("Escape")
        p.click("#themeBtn")
        p.click("#copyBtn")
        self.assertEqual(p.input_value("#manualCopy input"), URL)
        self.assertTrue(p.is_visible("#manualCopy"))

    def test_no_script(self):
        p = self.open_page(390, js=False)
        self.assertTrue(p.is_visible("#nav"))
        self.assertFalse(p.is_visible(".puzzle"))
        p.click("#projects > summary")
        p.locator(".case summary").first.click()
        self.assertTrue(p.is_visible(".case[open] .source-links"))
        self.assertEqual(p.locator("a[download]:visible").count(), 2)
        p.locator(".post summary").first.click()
        self.assertTrue(p.is_visible("details[open] .article-body"))

    def test_knight_puzzles(self):
        p = self.open_page(390)
        p.click("#openPuzzle")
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
