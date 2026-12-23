"use strict";

const find = (selector) => document.querySelector(selector);
const all = (selector) => [...document.querySelectorAll(selector)];
const root = document.documentElement;
root.classList.add("js");

// The URL, copied links and the PDF use the same language.
const language = find("#language");
const translate = (vi, en) => root.lang === "en" ? en : vi;
const pageUrl = find('link[rel="canonical"]').href;
const profileUrl = () => pageUrl + translate("", "?lang=en");
const titleVI = document.title;
const description = find('meta[name="description"]');
const descriptionVI = description.content;
const texts = all("[data-en]").map(node => [node, node.textContent]);
const labels = all("[data-en-label]").map(node => [node, node.getAttribute("aria-label")]);
const alternatives = all("[data-en-alt]").map(node => [node, node.alt]);

function setLanguage(lang) {
  root.lang = lang === "en" ? "en" : "vi";
  texts.forEach(([node, vi]) => { node.textContent = translate(vi, node.dataset.en); });
  labels.forEach(([node, vi]) => {
    const label = translate(vi, node.dataset.enLabel);
    node.setAttribute("aria-label", label);
    if (node.hasAttribute("title")) node.title = label;
  });
  alternatives.forEach(([node, vi]) => { node.alt = translate(vi, node.dataset.enAlt); });
  document.title = translate(titleVI, "Trọng’s Personal Space");
  description.content = translate(descriptionVI, "Trọng’s personal page. A student who loves technology, chess and music.");
  language.textContent = translate("EN", "VI");
  language.lang = translate("en", "vi");
  language.title = translate("Switch to English", "Chuyển sang tiếng Việt");
  language.setAttribute("aria-label", language.title);
  find("#profilePdf").href = "profiles/Trong-" + root.lang.toUpperCase() + ".pdf";
  find("#toast").textContent = "";
  find("#profileQR img").src = "images/qr-" + root.lang + ".svg";
  syncQR();
}
// Keep the original profile card on the front. Its back shares the page by QR.
const qrButton = find("#showQR");
const qrPanel = find("#profileQR");
function syncQR() {
  const open = !qrPanel.hidden;
  find(".profile-stage").classList.toggle("show-qr", open);
  qrButton.setAttribute("aria-expanded", String(open));
  qrButton.title = open ? translate("Trở về thẻ cá nhân", "Back to my card") : translate("Hiện mã QR", "Show QR code");
  qrButton.setAttribute("aria-label", qrButton.title);
}
qrButton.addEventListener("click", () => {
  qrPanel.hidden = !qrPanel.hidden;
  syncQR();
});
function closeQR() {
  qrPanel.hidden = true;
  syncQR();
  qrButton.focus();
}
find("#hideQR").addEventListener("click", closeQR);
find(".profile-card").addEventListener("keydown", event => {
  if (event.key === "Escape" && !qrPanel.hidden) closeQR();
});

setLanguage(new URLSearchParams(location.search).get("lang"));

find("#year").textContent = new Date().getFullYear();

let toastTimeout;
function notify(message) {
  const toast = find("#toast");
  clearTimeout(toastTimeout);
  toast.textContent = message;
  toastTimeout = setTimeout(() => { toast.textContent = ""; }, 2600);
}

// Optional effects never own the content or the URL. Fall back to the same
// updates synchronously if the browser or the visitor disables motion.
const motionOn = () => root.dataset.motion === "on";
const effects = new Set();
function animateUI(node, frames, duration, delay = 0) {
  if (!motionOn() || !node.animate) return;
  const animation = node.animate(frames, {
    duration, delay, fill: "backwards", easing: "cubic-bezier(.2,.78,.24,1)"
  });
  effects.add(animation);
  const remove = () => effects.delete(animation);
  animation.finished.then(remove, remove);
  return animation;
}

let scene;
function changeScene(kind, update) {
  if (!motionOn() || !document.startViewTransition) return update();
  scene?.skipTransition();
  root.dataset.scene = kind;
  let current;
  try {
    current = document.startViewTransition(update);
  } catch {
    delete root.dataset.scene;
    return update();
  }
  scene = current;
  current.ready.catch(() => {}); // A second gesture can skip the snapshot.
  const finish = () => {
    if (scene !== current) return;
    delete root.dataset.scene;
    scene = null;
  };
  current.finished.then(finish, finish);
}
new MutationObserver(() => {
  if (motionOn()) return;
  scene?.skipTransition();
  for (const effect of effects) effect.cancel();
}).observe(root, { attributes: true, attributeFilter: ["data-motion"] });
for (const event of ["wheel", "touchmove"]) {
  window.addEventListener(event, () => scene?.skipTransition(), { passive: true });
}

// Reuse the preference from the previous version, even on a file:// preview.
const themeBtn = find("#themeBtn");
function syncTheme() {
  const dark = root.dataset.theme === "dark";
  themeBtn.title = dark ? translate("Bật giao diện sáng", "Switch to light mode")
    : translate("Bật giao diện tối", "Switch to dark mode");
  themeBtn.setAttribute("aria-label", themeBtn.title);
  find('meta[name="theme-color"]').content = getComputedStyle(root).getPropertyValue("--bg").trim();
}
syncTheme();
themeBtn.addEventListener("click", () => {
  const box = themeBtn.getBoundingClientRect();
  const x = box.left + box.width / 2, y = box.top + box.height / 2;
  const radius = Math.hypot(Math.max(x, innerWidth-x), Math.max(y, innerHeight-y));
  root.style.setProperty("--sun", x + "px " + y + "px");
  root.style.setProperty("--reach", Math.ceil(radius) + "px");
  changeScene("eclipse", () => {
    root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
    syncTheme();
    try {
      localStorage.setItem("trong-theme", root.dataset.theme);
    } catch { /* Persistence is optional in private browsing. */ }
  });
});

// Navigation
const menu = find("#nav");
const menuBtn = find("#menuBtn");
const header = find("#topbar");
const navLinks = all("#nav a");
const sections = navLinks.map(link => find(link.hash));

function setOpen(open) {
  menu.classList.toggle("open", open);
  menuBtn.setAttribute("aria-expanded", String(open));
  menuBtn.setAttribute("aria-label", open ? translate("Đóng menu", "Close menu") : translate("Mở menu", "Open menu"));
  if (open) menu.querySelector("a").focus({ preventScroll: true });
}

setOpen(false);
menuBtn.addEventListener("click", () => setOpen(!menu.classList.contains("open")));
document.addEventListener("click", event => {
  if (menu.classList.contains("open") && !menuBtn.contains(event.target)) setOpen(false);
});
document.addEventListener("focusin", event => {
  if (menu.classList.contains("open") && !header.contains(event.target)) setOpen(false);
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && menu.classList.contains("open")) {
    setOpen(false);
    menuBtn.focus();
  }
});
matchMedia("(max-width: 980px)").addEventListener("change", () => setOpen(false));

function markSection() {
  const cutoff = header.offsetHeight + Math.min(innerHeight * 0.28, 240);
  header.classList.toggle("scrolled", scrollY > 12);
  let current = -1;
  sections.forEach((section, i) => {
    if (section.getBoundingClientRect().top <= cutoff) current = i;
  });
  // Near the bottom, the final anchors may not be able to reach the header.
  if (scrollY + innerHeight >= root.scrollHeight - 2) {
    current = location.hash === "#gallery" ? sections.indexOf(find("#gallery")) : sections.length - 1;
  }
  navLinks.forEach((link, i) => {
    if (link.hasAttribute("aria-current") !== (current === i)) {
      if (current === i) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    }
  });
}
let scheduled = false;
function queueMark() {
  if (scheduled) return;
  scheduled = true;
  requestAnimationFrame(() => { markSection(); scheduled = false; });
}
window.addEventListener("scroll", queueMark, { passive: true });
window.addEventListener("resize", queueMark);
window.addEventListener("hashchange", queueMark);
window.addEventListener("load", markSection);
markSection();

// Leave short hops and normal scrolling to the browser. Long jumps keep the
// native fragment history, but skip flying past all the intervening sections.
document.addEventListener("click", event => {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey ||
      event.altKey || event.shiftKey || !motionOn() || !document.startViewTransition) return;
  const link = event.target.closest('a[href^="#"]:not(.skip)');
  if (!link) return;
  const target = document.getElementById(link.hash.slice(1));
  if (!target) return;
  const distance = target.getBoundingClientRect().top - header.offsetHeight;
  if (Math.abs(distance) < innerHeight * .72) return;
  event.preventDefault();
  changeScene(distance > 0 ? "forward" : "back", () => {
    if (location.hash !== link.hash) location.hash = link.hash;
    target.scrollIntoView({ block: "start", behavior: "instant" });
    markSection();
  });
});

// Introduce the name and portrait once, without covering the page on load.
if (motionOn() && !location.hash) {
  all(".hero-copy > *").forEach((node, i) => {
    animateUI(node, [{ opacity: .18, translate: "0 16px" }, { opacity: 1, translate: "0 0" }], 550, i * 42);
  });
  animateUI(find(".portrait"), [
    { opacity: .45, transform: "scale(.89) rotate(-7deg)" },
    { opacity: 1, transform: "scale(1) rotate(0)" }
  ], 720);
}

// Reveal rows in either direction without keeping offscreen text hidden.
if ("IntersectionObserver" in window) {
  const lastEntry = new WeakMap();
  const observer = new IntersectionObserver(entries => {
    let delay = 0;
    for (const entry of entries) {
      const el = entry.target;
      if (!entry.isIntersecting || scene || !motionOn() || el.matches(":focus-within")) continue;
      const { top, bottom } = entry.boundingClientRect;
      const direction = top >= innerHeight * .75 ? 1 : bottom <= innerHeight * .25 ? -1 : 0;
      if (!direction || entry.time - (lastEntry.get(el) ?? -Infinity) < 850) continue;
      lastEntry.set(el, entry.time);
      const lift = direction * (el.matches(".section-head, .contact-card") ? 34 : 22);
      animateUI(el, [
        { opacity: .08, translate: "0 " + lift + "px" },
        { opacity: 1, translate: "0 0" }
      ], 580, delay);
      delay = Math.min(105, delay + 55);
    }
  });
  all(".reveal").forEach(el => observer.observe(el));
}

// The loop is loaded only on request. The real audio events drive the UI.
const player = find("#player");
const track = find("#lofi");
function syncPlayer() {
  player.setAttribute("aria-pressed", String(!track.paused));
  const action = track.paused ? translate("Nghe", "Play") : translate("Tạm dừng", "Pause");
  player.querySelector("span").textContent = action + " Đêm Sài Gòn";
}
syncPlayer();
track.addEventListener("play", syncPlayer);
track.addEventListener("pause", syncPlayer);
player.addEventListener("click", async () => {
  if (!track.paused) {
    track.pause();
    return;
  }
  try {
    await track.play();
  } catch (error) {
    syncPlayer();
    if (error.name !== "AbortError") notify(translate("Chưa phát được nhạc. Bạn thử lại nhé.", "Couldn’t play the track. Please try again."));
  }
});

// Share the published address rather than a local path or a section fragment.
const manualCopy = find("#manualCopy");
async function copyProfile() {
  try {
    await navigator.clipboard.writeText(profileUrl());
    notify(translate("Đã sao chép liên kết hồ sơ", "Profile link copied"));
  } catch {
    const input = manualCopy.querySelector("input");
    if (typeof manualCopy.showModal !== "function") {
      window.prompt(translate("Sao chép link", "Copy link"), profileUrl());
      return;
    }
    openDialog(manualCopy, document.activeElement);
    input.value = profileUrl();
    input.focus();
    input.select();
  }
}
find("#copyBtn").addEventListener("click", copyProfile);
find("#shareBtn").addEventListener("click", async () => {
  if (!navigator.share) return copyProfile();
  try {
    await navigator.share({ title: document.title, url: profileUrl() });
  } catch (error) {
    if (error.name !== "AbortError") await copyProfile();
  }
});

// Honor bookmarks from existing links to project notes.
function openProjects() {
  if (location.hash === "#projects") find("#projects").open = true;
}
openProjects();
window.addEventListener("hashchange", openProjects);

// Reading and filtering
const filters = all("[data-filter]");
const posts = all(".post");
const count = find("#count");
function announceCount() {
  const total = posts.filter(post => !post.hidden).length;
  count.textContent = String(total).padStart(2, "0") + translate(" bài viết", total === 1 ? " post" : " posts");
}
announceCount();
filters.forEach(button => {
  button.addEventListener("click", () => {
    if (button.getAttribute("aria-pressed") === "true") return;
    const positions = posts.map(post => post.hidden ? null : post.getBoundingClientRect().top);
    filters.forEach(item => item.setAttribute("aria-pressed", String(item === button)));
    const category = button.dataset.filter;
    posts.forEach(post => {
      post.hidden = category !== "all" && post.dataset.category !== category;
    });
    posts.forEach((post, i) => {
      if (post.hidden) return;
      const dy = positions[i] === null ? 18 : positions[i] - post.getBoundingClientRect().top;
      animateUI(post.querySelector("summary"), [
        { opacity: positions[i] === null ? 0 : .65, translate: "0 " + dy + "px" },
        { opacity: 1, translate: "0 0" }
      ], 375, positions[i] === null ? i * 40 : 0);
    });
    announceCount();
    queueMark();
  });
});

const puzzle = find("#puzzle");
const reader = find("#reader");
const viewer = find("#viewer");

function openDialog(dialog, source) {
  // Preserve an existing scrollbar gap only on platforms that use one.
  root.classList.toggle("has-scrollbar", innerWidth > root.clientWidth);
  const box = source.getBoundingClientRect();
  const factor = dialog === viewer ? .85 : .25;
  dialog.style.setProperty("--from-x", (box.left + box.width/2 - innerWidth/2) * factor + "px");
  dialog.style.setProperty("--from-y", (box.top + box.height/2 - innerHeight/2) * factor + "px");
  dialog.showModal();
}

// Leave details and direct image links intact on older browsers.
if (typeof reader.showModal === "function") {
  for (const dialog of [reader, viewer, puzzle, manualCopy]) {
    dialog.querySelector(".close").addEventListener("click", () => dialog.close());
    dialog.addEventListener("click", event => {
      if (event.target === dialog) dialog.close();
    });
  }
  find("#openPuzzle").addEventListener("click", event => openDialog(puzzle, event.currentTarget));
  all(".post summary").forEach(summary => summary.setAttribute("aria-haspopup", "dialog"));
  posts.forEach(post => {
    post.querySelector("summary").addEventListener("click", event => {
      event.preventDefault();
      find("#articleTitle").textContent = post.querySelector(".post-title").textContent;
      find(".byline").textContent = post.querySelector(".category").textContent + " · " + post.querySelector("time").textContent;
      reader.querySelector(".article-body").replaceWith(post.querySelector(".article-body").cloneNode(true));
      openDialog(reader, post);
      reader.scrollTop = 0;
    });
  });
} else {
  find("#openPuzzle").hidden = true;
}

// A 5×5 knight puzzle. Squares are numbered by row from a5 to e1.
function setupPuzzle() {
  const puzzles = [
    { from: 20, to: 3, limit: 3 },
    { from: 22, to: 14, limit: 4 },
    { from: 6, to: 0, limit: 4 },
    { from: 16, to: 9, limit: 3 },
  ];
  const board = find("#board");
  const reset = find("#reset");
  const next = find("#nextPuzzle");
  const moves = find("#moves");
  const hint = find("#hint");
  const squareName = i => "abcde"[i % 5] + (5 - Math.floor(i / 5));
  const knight = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  knight.setAttribute("aria-hidden", "true");
  const piece = document.createElementNS(knight.namespaceURI, "use");
  piece.setAttribute("href", "#knight");
  knight.append(piece);
  let round = 0;
  let position;
  let taken;

  const cells = Array.from({ length: 25 }, (_, i) => {
    const cell = document.createElement("button");
    board.append(cell);
    cell.addEventListener("click", event => {
      position = i;
      taken++;
      render();
      // Restore keyboard focus after the current square becomes disabled.
      if (event.detail === 0) {
        const target = board.querySelector(":enabled") || (position === puzzles[round].to ? next : reset);
        target.focus({ preventScroll: true });
      }
    });
    return cell;
  });

  function render() {
    const { to, limit } = puzzles[round];
    const won = position === to;
    const over = won || taken >= limit;
    cells[position].append(knight);
    cells.forEach((cell, i) => {
      const dx = Math.abs(i % 5 - position % 5);
      const dy = Math.abs(Math.floor(i / 5) - Math.floor(position / 5));
      cell.disabled = over || dx * dy !== 2;
      cell.classList.toggle("goal", i === to && !won);
      cell.classList.toggle("solved", i === to && won);
      const label = i === position ? translate("Quân mã tại ", "Knight on ")
        : i === to ? translate("Ngôi sao tại ", "Star on ") : translate("Ô ", "Square ");
      cell.setAttribute("aria-label", label + squareName(i));
    });
    const from = squareName(position);
    const goal = squareName(to);
    hint.textContent = translate(
      `Đưa mã từ ${from} tới ngôi sao ở ${goal}. Chọn ô có chấm hoặc ngôi sao được viền vàng.`,
      `Move from ${from} to the star on ${goal}. Choose a dotted square or a star outlined in gold.`
    );
    moves.textContent = translate(`Đã đi ${taken}/${limit} nước`, `${taken}/${limit} moves`);
    if (over) {
      hint.textContent = won
        ? translate(`Bạn đã lấy được ngôi sao ở ${goal}. Thử thế cờ tiếp theo nhé!`, `You reached ${goal}! Try the next puzzle.`)
        : translate(`Mã chưa tới ${goal}. Bấm nút chơi lại để thử đường đi khác.`, `You didn’t reach ${goal}. Restart to try another route.`);
      moves.textContent = won ? translate(`Đã giải sau ${taken} nước!`, `Solved in ${taken} moves!`)
        : translate("Hết lượt đi", "Out of moves");
    }
  }

  function restart() {
    position = puzzles[round].from;
    taken = 0;
    render();
  }
  reset.addEventListener("click", restart);
  next.addEventListener("click", () => {
    round = (round + 1) % puzzles.length;
    restart();
  });
  restart();
  return render;
}
const refreshPuzzle = setupPuzzle();

function refreshLanguage(lang) {
  setLanguage(lang);
  syncTheme();
  syncPlayer();
  setOpen(false);
  refreshPuzzle();
  document.dispatchEvent(new Event("profilelanguage"));
  announceCount();
  queueMark();
}
language.addEventListener("click", () => {
  const next = language.lang;
  const url = new URL(location.href);
  if (next === "en") url.searchParams.set("lang", next);
  else url.searchParams.delete("lang");
  try {
    history.replaceState(history.state, "", url);
  } catch { /* Some file:// contexts cannot change their query string. */ }
  refreshLanguage(next);
});
window.addEventListener("popstate", () => {
  const lang = new URLSearchParams(location.search).get("lang") === "en" ? "en" : "vi";
  if (root.lang !== lang) refreshLanguage(lang);
});
