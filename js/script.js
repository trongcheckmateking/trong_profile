"use strict";

const find = (selector) => document.querySelector(selector);
const all = (selector) => [...document.querySelectorAll(selector)];
const root = document.documentElement;

find("#year").textContent = new Date().getFullYear();

let toastTimeout;
function notify(message) {
  const toast = find("#toast");
  clearTimeout(toastTimeout);
  toast.textContent = message;
  toastTimeout = setTimeout(() => { toast.textContent = ""; }, 2600);
}

// Reuse the preference from the previous version, even on a file:// preview.
const themeBtn = find("#themeBtn");
function syncTheme() {
  const dark = root.dataset.theme === "dark";
  themeBtn.title = dark ? "Bật giao diện sáng" : "Bật giao diện tối";
  themeBtn.setAttribute("aria-label", themeBtn.title);
  find('meta[name="theme-color"]').content = getComputedStyle(root).getPropertyValue("--bg").trim();
}
syncTheme();
themeBtn.addEventListener("click", () => {
  root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
  syncTheme();
  try {
    localStorage.setItem("trong-theme", root.dataset.theme);
  } catch { /* Persistence is optional in private browsing. */ }
});

// Navigation
const menu = find("#nav");
const menuBtn = find("#menuBtn");
const header = find(".site-header");
const navLinks = all("#nav a, .contact-btn");
const sections = navLinks.map(link => find(link.hash));

function setOpen(open) {
  menu.classList.toggle("open", open);
  menuBtn.setAttribute("aria-expanded", String(open));
  menuBtn.setAttribute("aria-label", open ? "Đóng menu" : "Mở menu");
  if (open) menu.querySelector("a").focus({ preventScroll: true });
}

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
matchMedia("(max-width: 900px)").addEventListener("change", () => setOpen(false));

function markSection() {
  const cutoff = header.offsetHeight + Math.min(innerHeight * 0.28, 240);
  let current = 0;
  sections.forEach((section, i) => {
    if (section.getBoundingClientRect().top <= cutoff) current = i;
  });
  // Near the bottom, the final anchors may not be able to reach the header.
  if (scrollY + innerHeight >= root.scrollHeight - 2) {
    current = location.hash === "#gallery" ? sections.indexOf(find("#gallery")) : sections.length - 1;
  }
  navLinks.forEach((link, i) => {
    if (current === i) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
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

// The loop is loaded only on request. The real audio events drive the UI.
const player = find("#player");
const track = find("#lofi");
function syncPlayer() {
  player.setAttribute("aria-pressed", String(!track.paused));
  player.setAttribute("aria-label", (track.paused ? "Phát" : "Tạm dừng") + " nhạc Đêm Sài Gòn");
}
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
    if (error.name !== "AbortError") notify("Chưa phát được nhạc. Bạn thử lại nhé.");
  }
});

// Share the published address rather than a local path or a section fragment.
const profileUrl = find('link[rel="canonical"]').href;
const manualCopy = find("#manualCopy");
async function copyProfile() {
  try {
    await navigator.clipboard.writeText(profileUrl);
    manualCopy.hidden = true;
    notify("Đã sao chép liên kết hồ sơ");
  } catch {
    const input = manualCopy.querySelector("input");
    manualCopy.hidden = false;
    input.value = profileUrl;
    input.focus();
    input.select();
  }
}
find("#copyBtn").addEventListener("click", copyProfile);
if (navigator.share) {
  const shareBtn = find("#shareBtn");
  shareBtn.hidden = false;
  shareBtn.addEventListener("click", async () => {
    try {
      await navigator.share({ title: document.title, url: profileUrl });
    } catch (error) {
      if (error.name !== "AbortError") await copyProfile();
    }
  });
}

// Reading, filtering and photo navigation
const filters = all("[data-filter]");
const posts = all(".post");
const count = find("#count");
filters.forEach(button => {
  button.addEventListener("click", () => {
    filters.forEach(item => item.setAttribute("aria-pressed", String(item === button)));
    const category = button.dataset.filter;
    posts.forEach(post => {
      post.hidden = category !== "all" && post.dataset.category !== category;
    });
    count.textContent = posts.filter(post => !post.hidden).length + " bài viết";
    queueMark();
  });
});

const reader = find("#reader");
const viewer = find("#viewer");
const shots = all(".shot");
let photo = 0;
function showPhoto(index) {
  photo = (index + shots.length) % shots.length;
  const source = shots[photo];
  const image = find("#fullImage");
  image.src = source.href;
  image.alt = source.querySelector("img").alt;
  find("#caption").textContent = source.querySelector("span").textContent + " · " + (photo + 1) + "/" + shots.length;
}

// Leave details and direct image links intact on older browsers.
if (typeof reader.showModal === "function") {
  for (const dialog of [reader, viewer]) {
    dialog.querySelector(".close").addEventListener("click", () => dialog.close());
    dialog.addEventListener("click", event => {
      if (event.target === dialog) dialog.close();
    });
  }
  posts.forEach(post => {
    post.querySelector("summary").addEventListener("click", event => {
      event.preventDefault();
      find("#articleTitle").textContent = post.querySelector(".post-title").textContent;
      find(".byline").textContent = post.querySelector(".category").textContent + " · " + post.querySelector("time").textContent;
      reader.querySelector(".article-body").replaceWith(post.querySelector(".article-body").cloneNode(true));
      reader.showModal();
      reader.scrollTop = 0;
    });
  });
  shots.forEach((shot, index) => {
    shot.addEventListener("click", event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      showPhoto(index);
      viewer.showModal();
    });
  });
  find("#previous").addEventListener("click", () => showPhoto(photo - 1));
  find("#next").addEventListener("click", () => showPhoto(photo + 1));
  viewer.addEventListener("keydown", event => {
    if (event.key === "ArrowLeft") showPhoto(photo - 1);
    if (event.key === "ArrowRight") showPhoto(photo + 1);
  });
  let start;
  viewer.addEventListener("touchstart", event => {
    start = event.touches.length === 1 ? event.touches[0] : null;
  }, { passive: true });
  viewer.addEventListener("touchend", event => {
    if (!start) return;
    const dx = event.changedTouches[0].clientX - start.clientX;
    const dy = event.changedTouches[0].clientY - start.clientY;
    if (Math.abs(dx) > 50 && Math.abs(dx) > 1.5 * Math.abs(dy)) showPhoto(photo + (dx < 0 ? 1 : -1));
    start = null;
  }, { passive: true });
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
      const label = i === position ? "Quân mã tại " : i === to ? "Ngôi sao tại " : "Ô ";
      cell.setAttribute("aria-label", label + squareName(i));
    });
    hint.textContent = "Đưa mã từ " + squareName(position) + " tới ngôi sao ở " + squareName(to)
      + ". Chọn một ô có chấm để đi.";
    moves.textContent = "Đã đi " + taken + "/" + limit + " nước";
    if (over) {
      hint.textContent = won
        ? "Bạn đã lấy được ngôi sao ở " + squareName(to) + ". Thử thế cờ tiếp theo nhé!"
        : "Mã chưa tới " + squareName(to) + ". Bấm nút chơi lại để thử đường đi khác.";
      moves.textContent = won ? "Đã giải sau " + taken + " nước!" : "Hết lượt đi";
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
}
setupPuzzle();
