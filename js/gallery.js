"use strict";

// A strip of three pictures wraps around. Swiping, arrows and buttons use the
// same strip, so touching it midway through a slide picks it up where it is.
(() => {
  if (typeof viewer.showModal !== "function") return;
  const shots = all(".shot");
  const frame = find(".photo-frame");
  const track = find(".photo-track");
  const images = all(".photo-track img");
  const caption = find("#caption");
  let index = 0;
  let slide, gesture;

  function render() {
    images.forEach((image, slot) => {
      const source = shots[(index + slot - 1 + shots.length) % shots.length];
      image.src = source.href;
      if (slot === 1) image.alt = source.querySelector("img").alt;
    });
    caption.textContent = shots[index].querySelector(".shot-title").textContent +
      " · " + (index + 1) + "/" + shots.length;
  }

  function offset() {
    const transform = getComputedStyle(track).transform;
    return transform === "none" ? 0 : new DOMMatrixReadOnly(transform).m41;
  }

  function reset() {
    gesture = null;
    slide?.cancel();
    slide = null;
    track.style.removeProperty("transform");
  }

  function move(step) {
    const width = frame.clientWidth;
    const start = Math.max(-width, Math.min(width, step * width + offset()));
    reset();
    if (step) {
      index = (index + step + shots.length) % shots.length;
      render();
      animateUI(caption, [{ opacity: .2, translate: step * 12 + "px 0" },
        { opacity: 1, translate: "0 0" }], 280);
    }
    slide = animateUI(track, [
      { transform: "translateX(" + start + "px)" }, { transform: "translateX(0)" }
    ], step ? 395 : 290);
  }

  shots.forEach((shot, i) => {
    shot.addEventListener("click", event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      reset();
      index = i;
      render();
      openDialog(viewer, shot);
    });
  });

  find("#previous").addEventListener("click", () => move(-1));
  find("#next").addEventListener("click", () => move(1));
  viewer.addEventListener("close", reset);
  viewer.addEventListener("keydown", event => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    move(event.key === "ArrowRight" ? 1 : -1);
  });

  frame.addEventListener("touchstart", event => {
    if (event.touches.length !== 1) return reset();
    const touch = event.touches[0];
    gesture = { x: touch.clientX, y: touch.clientY, time: event.timeStamp };
  }, { passive: true });
  frame.addEventListener("touchmove", event => {
    if (!gesture || !motionOn()) return;
    const dx = event.touches[0].clientX - gesture.x;
    const dy = event.touches[0].clientY - gesture.y;
    if (gesture.base === undefined) {
      if (Math.hypot(dx, dy) < 6) return;
      if (Math.abs(dy) > Math.abs(dx)) { gesture = null; return; }
      gesture.base = offset();
      slide?.cancel();
    }
    const width = frame.clientWidth;
    const distance = Math.max(-width, Math.min(width, gesture.base + dx));
    track.style.transform = "translateX(" + distance + "px)";
  }, { passive: true });
  frame.addEventListener("touchend", event => {
    if (!gesture) return;
    const dx = event.changedTouches[0].clientX - gesture.x;
    const dy = event.changedTouches[0].clientY - gesture.y;
    const threshold = event.timeStamp - gesture.time < 220 ? 32 : Math.min(90, frame.clientWidth * .22);
    if (Math.abs(dx) > threshold && Math.abs(dx) > Math.abs(dy) * 1.3) {
      move(dx < 0 ? 1 : -1);
    } else if (gesture.base !== undefined) {
      move(0);
    } else {
      gesture = null;
    }
  }, { passive: true });
  frame.addEventListener("touchcancel", reset);
})();
