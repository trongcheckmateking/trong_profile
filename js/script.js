const body = document.body;
const topbar = document.getElementById("topbar");
const menuBtn = document.getElementById("menuBtn");
const mobileMenu = document.getElementById("mobileMenu");
const themeBtn = document.getElementById("themeBtn");
const shareBtn = document.getElementById("shareBtn");
const copyBtn = document.getElementById("copyBtn");
const toast = document.getElementById("toast");

document.getElementById("year").textContent = new Date().getFullYear();

window.addEventListener("scroll", () => {
  topbar.classList.toggle("scrolled", window.scrollY > 12);
});

menuBtn.addEventListener("click", () => {
  const open = mobileMenu.classList.toggle("show");
  menuBtn.classList.toggle("active", open);
  menuBtn.setAttribute("aria-expanded", String(open));
});

document.querySelectorAll(".mobile-menu a").forEach(link => {
  link.addEventListener("click", () => {
    mobileMenu.classList.remove("show");
    menuBtn.classList.remove("active");
    menuBtn.setAttribute("aria-expanded", "false");
  });
});

const savedTheme = localStorage.getItem("trong-theme");
if (savedTheme === "dark") {
  body.classList.add("dark-mode");
  themeBtn.textContent = "☀";
}

themeBtn.addEventListener("click", () => {
  body.classList.toggle("dark-mode");
  const isDark = body.classList.contains("dark-mode");
  themeBtn.textContent = isDark ? "☀" : "☾";
  localStorage.setItem("trong-theme", isDark ? "dark" : "light");
});

const revealObserver = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add("visible");
      revealObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.11 });

document.querySelectorAll(".reveal").forEach(el => revealObserver.observe(el));

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 1800);
}

async function copyPageUrl() {
  try {
    await navigator.clipboard.writeText(window.location.href);
    showToast("Đã sao chép liên kết");
  } catch {
    showToast("Không thể sao chép tự động");
  }
}

shareBtn.addEventListener("click", async () => {
  if (navigator.share) {
    try {
      await navigator.share({
        title: "Trọng Personal Space",
        text: "Xem trang giới thiệu của Trọng",
        url: window.location.href
      });
    } catch (_) {}
  } else {
    copyPageUrl();
  }
});

copyBtn.addEventListener("click", copyPageUrl);

const posts = {
  1: {
    category: "HỌC TẬP",
    title: "Học chậm không có nghĩa là đứng yên.",
    body: `
      <p>Có những bài mình cần đọc lại nhiều lần mới hiểu. Trước đây mình khá sốt ruột vì điều đó, nhưng sau này mình nhận ra tốc độ không quan trọng bằng việc thật sự hiểu vấn đề.</p>
      <p>Mình bắt đầu chia những phần khó thành các bước nhỏ hơn, tự giải thích lại bằng lời của mình và thử làm lại mà không nhìn tài liệu.</p>
      <p>Tiến bộ đôi khi không rõ trong một ngày. Nhưng nếu nhìn lại sau vài tuần, những thứ từng rất khó có thể đã trở thành điều quen thuộc.</p>
    `
  },
  2: {
    category: "SỞ THÍCH",
    title: "Cờ vua dạy mình kiên nhẫn như thế nào?",
    body: `
      <p>Một nước đi nhìn có vẻ hay chưa chắc là nước đi tốt nhất. Cờ vua khiến mình tập thói quen quan sát kỹ hơn trước khi quyết định.</p>
      <p>Mình thích cảm giác phải nghĩ xem đối thủ đang đe dọa gì, quân nào chưa được bảo vệ và điều gì sẽ xảy ra sau vài nước tiếp theo.</p>
      <p>Sau mỗi ván, đặc biệt là những ván thua, xem lại sai lầm luôn là phần khiến mình học được nhiều nhất.</p>
    `
  },
  3: {
    category: "CUỘC SỐNG",
    title: "Một ngày bình thường cũng đáng để nhớ.",
    body: `
      <p>Không phải ngày nào cũng cần có thành tích lớn. Đôi khi một ngày tốt chỉ đơn giản là hoàn thành được một bài tập, nghe một bài hát hay hoặc có một cuộc trò chuyện vui.</p>
      <p>Mình muốn dùng trang web này để giữ lại những điều nhỏ như vậy. Chúng không quá đặc biệt, nhưng lại là những thứ tạo nên cuộc sống mỗi ngày.</p>
      <p>Có lẽ sau này khi nhìn lại, chính những khoảnh khắc bình thường ấy mới là thứ khiến mình thấy đáng nhớ.</p>
    `
  }
};

const postModal = document.getElementById("postModal");
const postCategory = document.getElementById("postCategory");
const postTitle = document.getElementById("postTitle");
const postBody = document.getElementById("postBody");

document.querySelectorAll(".post-row").forEach(row => {
  row.addEventListener("click", () => {
    const post = posts[row.dataset.post];
    postCategory.textContent = post.category;
    postTitle.textContent = post.title;
    postBody.innerHTML = post.body;
    postModal.classList.add("show");
    postModal.setAttribute("aria-hidden", "false");
    body.classList.add("modal-open");
  });
});

document.querySelectorAll("[data-close-post]").forEach(el => {
  el.addEventListener("click", closePost);
});

function closePost() {
  postModal.classList.remove("show");
  postModal.setAttribute("aria-hidden", "true");
  body.classList.remove("modal-open");
}

document.querySelectorAll(".filter").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".filter").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");

    const filter = btn.dataset.filter;
    let visibleCount = 0;

    document.querySelectorAll(".post-row").forEach(row => {
      const visible = filter === "all" || row.dataset.category === filter;
      row.classList.toggle("hidden", !visible);
      if (visible) visibleCount++;
    });

    document.querySelector(".blog-count").textContent =
      `${String(visibleCount).padStart(2, "0")} bài viết`;
  });
});

const imageModal = document.getElementById("imageModal");
const modalImage = document.getElementById("modalImage");

document.querySelectorAll(".shot").forEach(shot => {
  shot.addEventListener("click", () => {
    modalImage.src = shot.dataset.image;
    modalImage.alt = shot.querySelector("img").alt;
    imageModal.classList.add("show");
    imageModal.setAttribute("aria-hidden", "false");
    body.classList.add("modal-open");
  });
});

document.querySelectorAll("[data-close-image]").forEach(el => {
  el.addEventListener("click", closeImage);
});

function closeImage() {
  imageModal.classList.remove("show");
  imageModal.setAttribute("aria-hidden", "true");
  body.classList.remove("modal-open");
}

document.addEventListener("keydown", event => {
  if (event.key === "Escape") {
    closePost();
    closeImage();
  }
});
