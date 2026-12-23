"use strict";

// The rest of the page works independently of the decorative layer.
(() => {
  const html = document.documentElement;
  const hero = document.querySelector("#home");
  const stage = hero.querySelector(".profile-stage");
  const card = stage.querySelector(".profile-card");
  const sky = document.querySelector("#sky");
  const planet = document.querySelector("#planet");
  const button = document.querySelector("#motionBtn");
  const systemMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const clamp = (n, low = 0, high = 1) => Math.min(high, Math.max(low, n));
  const tau = 2 * Math.PI;

  // Build the ringed planet once at 3x display resolution. An orthographic
  // ray meets either the sphere or its inclined ring plane. Both cast shadows.
  function drawPlanet() {
    const brush = planet.getContext("2d");
    if (!brush) return;
    // Prefilter the narrow rings before rotating them on high-DPI screens.
    const buffer = document.createElement("canvas");
    const width = buffer.width = 2 * planet.width;
    const height = buffer.height = 2 * planet.height;
    const image = brush.createImageData(width, height);
    const px = image.data;
    const radius = width / 5.1;
    const sin = .235, cos = Math.sqrt(1 - sin * sin);
    const lx = -.72, ly = .56, lz = Math.sqrt(1 - lx * lx - ly * ly);
    const bands = r => (r > 1.24 && r < 1.45) || (r > 1.48 && r < 1.96) ||
      (r > 2.015 && r < 2.31) || (r > 2.34 && r < 2.378);
    for (let i = 0; i < px.length; i += 4) {
      const x = ((i / 4) % width - width / 2) / radius;
      const y = (height / 2 - Math.floor(i / 4 / width)) / radius;
      const d = x*x + y*y;
      const r = Math.sqrt(x*x + (y/sin)**2);
      if (bands(r) && (d > 1 || y < 0)) {
        const alongLight = x * lx + y * ly - y * cos / sin * lz;
        const shadow = alongLight < 0 ? clamp((r*r - alongLight**2 - .94) * 8) : 1;
        const grain = Math.sin(r*45) + .5*Math.sin(r*98) + .3*Math.cos(r*161);
        const k = (.72 + .14 * grain - (r > 2 ? .17 : 0)) * (.32 + .68 * shadow);
        px[i] = k * 184;
        px[i+1] = 37 + k * 180;
        px[i+2] = 113 + k * 161;
        px[i+3] = r < 1.45 ? 113 : 216 + 23 * grain;
      } else if (d < 1) {
        const z = Math.sqrt(1 - d);
        const lat = y * cos + z * sin;
        const t = -lat / (ly*cos + lz*sin);
        const shadow = t > 0 && bands(Math.hypot(x+t*lx, y+t*ly, z+t*lz));
        const light = Math.max(0, x*lx + y*ly + z*lz);
        const u = lat + .003 * Math.sin(10*x + 21*lat) + .0015 * Math.sin(38*x - 29*lat);
        const stripes = .12 * Math.sin(18*u) + .06 * Math.cos(67*u) + .032 * Math.sin(133*u);
        const k = Math.pow(light, .76) * (1 + stripes) * (shadow ? .52 : 1);
        const rim = Math.pow(1 - z, 3.5);
        const ice = Math.pow(Math.max(0, lat), 3) * light;
        px[i]   = 4  + 61*k*k + 85*ice + 110*rim;
        px[i+1] = 19 + 132*k + 86*ice + 137*rim;
        px[i+2] = 61 + 208*k + 146*rim;
        px[i+3] = 255;
      }
    }
    const source = buffer.getContext("2d");
    if (!source) return;
    source.putImageData(image, 0, 0);
    brush.imageSmoothingQuality = "high";
    brush.drawImage(buffer, 0, 0, planet.width, planet.height);
  }

  // A stable star map prevents the stars from jumping on a resize or rotation.
  let seed = 2197;
  function random() {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  const stars = Array.from({ length: 630 }, (_, i) => ({
    u: random(), v: random(), distance: .25 + random() * .75, phase: random()*tau,
    size: .35 + random()**4 * 1.15, flare: i % 29 === 0,
  }));

  // Layer several scales of dust into a small static texture. No per-frame noise.
  function drawNebula() {
    const nebula = document.querySelector("#nebula");
    const brush = nebula.getContext("2d");
    const tile = document.createElement("canvas");
    const noise = tile.getContext("2d");
    if (!brush || !noise) return;
    const { width, height } = nebula;
    brush.globalCompositeOperation = "lighter";
    for (let i = 0; i < 6; i++) {
      tile.width = 11 << i;
      tile.height = 7 << i;
      const grain = noise.createImageData(tile.width, tile.height);
      for (let j = 0; j < grain.data.length; j += 4) {
        grain.data[j] = Math.floor(random()*256);
        grain.data[j+3] = 255;
      }
      noise.putImageData(grain, 0, 0);
      brush.globalAlpha = .28 - .045*i;
      brush.drawImage(tile, 0, 0, width, height);
    }
    const image = brush.getImageData(0, 0, width, height);
    const px = image.data;
    for (let i = 0; i < px.length; i += 4) {
      const u = (i/4 % width) / width, v = Math.floor(i/4 / width) / height;
      const dust = px[i] / 255;
      const band = v - .73 + .68*u + (dust - .5)*.32;
      const density = Math.exp(-40*band*band) * clamp((u - .2)*3) * clamp(dust*2.8 - .82);
      px[i] = 40 + dust*95;
      px[i+1] = 68 + dust*137;
      px[i+2] = 255;
      px[i+3] = 115*density*density;
    }
    brush.putImageData(image, 0, 0);
  }

  let ctx, width, height, centerX, centerY, radius, edge;
  let skyTime = 0;
  let meteorAt = -1;
  const sparks = [];
  const angle = -.53, cos = Math.cos(angle), sin = Math.sin(angle);

  function flare(x, y, r) {
    ctx.beginPath();
    ctx.moveTo(x, y - r);
    ctx.quadraticCurveTo(x + r*.09, y - r*.09, x + r*.78, y);
    ctx.quadraticCurveTo(x + r*.09, y + r*.09, x, y + r);
    ctx.quadraticCurveTo(x - r*.09, y + r*.09, x - r*.78, y);
    ctx.quadraticCurveTo(x - r*.09, y - r*.09, x, y - r);
    ctx.fill();
  }

  function drawOrbits(dark) {
    // The tilted orbits are centred on the card, including in the stacked layout.
    ctx.save();
    const fade = width > 980 ? ctx.createLinearGradient(edge, 0, edge + 90, 0)
      : ctx.createLinearGradient(0, edge, 0, edge + 50);
    fade.addColorStop(0, dark ? "#8cbdff00" : "#316ada00");
    fade.addColorStop(1, dark ? "#8cbdff" : "#316ada");
    ctx.strokeStyle = fade;
    ctx.lineWidth = .85;
    for (let i = 0; i < 3; i++) {
      const rx = radius * (1 + i*.23), ry = radius * (.52 + i*.095);
      ctx.globalAlpha = (dark ? .33 : .29) - i*.063;
      ctx.beginPath();
      ctx.ellipse(centerX, centerY, rx, ry, angle, 0, tau);
      ctx.stroke();
      const phi = [4.03, .64, 1.94][i] + skyTime * (.08 - i*.018);
      const dx = rx * Math.cos(phi), dy = ry * Math.sin(phi);
      const x = centerX + cos*dx - sin*dy, y = centerY + sin*dx + cos*dy;
      const opacity = clamp(width > 980 ? (x - edge)/90 : (y - edge)/50);
      if (!opacity || x > width+10 || y < 76 || y > height+10) continue;
      const size = (i === 1 ? 6 : 4) * clamp(width / 660, .7, 1);
      const light = ctx.createRadialGradient(x-size*.25,y-size*.5,0,x,y,size);
      light.addColorStop(0, "#f7feff");
      light.addColorStop(.43, i === 2 ? "#ff8373" : "#609cff");
      light.addColorStop(1, i === 2 ? "#be2a29" : "#043aaf");
      ctx.globalAlpha = opacity;
      ctx.fillStyle = light;
      ctx.beginPath();
      ctx.arc(x,y,size,0,tau);
      ctx.fill();
    }
    ctx.restore();
  }

  function paintSky() {
    if (!ctx || !width) return;
    const dark = html.dataset.theme === "dark";
    const count = Math.round(clamp(width*height/1550, 180, stars.length));
    ctx.clearRect(0,0,width,height);
    drawOrbits(dark);
    for (let i = 0; i < count; i++) {
      const star = stars[i];
      const depth = star.distance;
      const x = (star.u*width + depth*skyTime*1.5 + tilt.x*depth*12) % width;
      const y = star.v*height + Math.sin(skyTime*.14 + star.phase)*depth*6 + tilt.y*depth*7;
      const nearCopy = width > 980 ? x < edge && y > height*.23 && y < height*.85
        : y < edge && y > 250;
      const pulse = .72 + .28*Math.sin(star.phase + skyTime*(.85+depth));
      const dim = nearCopy || y < 76 ? .16 : 1;
      ctx.globalAlpha = clamp(dim * pulse * (dark ? .98 : .64) * (star.flare ? 1.18 : .4 + .7*depth));
      ctx.fillStyle = dark ? (i%3 ? "#ffffff" : "#a2dcff") : (i%4 ? "#195af7" : "#5777ac");
      if (star.flare) {
        flare(x,y, (3 + 4*depth)*pulse);
      } else {
        ctx.beginPath();
        ctx.arc(x,y,star.size,0,tau);
        ctx.fill();
      }
    }
    if (moving) drawMeteors(dark);
    ctx.globalAlpha = 1;
  }

  function drawMeteors(dark) {
    const age = skyTime - meteorAt;
    if (age >= 4.8) meteorAt = skyTime;
    if (age > 0 && age < 1.8) {
      const phase = age/1.8;
      const side = Math.floor((meteorAt + 1)/4.8) % 3;
      const distance = Math.min(width * .33, 390);
      const x = width * [.61, .98, .48][side] - distance * phase;
      const y = 30 + phase * distance * .48;
      const length = Math.min(142, width*.21);
      const trail = ctx.createLinearGradient(x,y,x+length,y-length*.48);
      trail.addColorStop(0, dark ? "#ebf9ff" : "#236bff");
      trail.addColorStop(1, "rgba(55,138,255,0)");
      ctx.globalAlpha = Math.sin(phase*Math.PI) * (dark ? .94 : .66) * clamp((y-44)/42);
      ctx.strokeStyle = trail;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(x,y);
      ctx.lineTo(x+length, y-length*.48);
      ctx.stroke();
      ctx.fillStyle = dark ? "#fff" : "#3678ff";
      flare(x, y, 4);
    }
    for (let i = sparks.length - 1; i >= 0; i--) {
      const p = sparks[i], a = skyTime - p.born;
      if (a >= 1) { sparks.splice(i,1); continue; }
      const speed = 1 - (1-a)**3;
      ctx.globalAlpha = 1-a;
      ctx.fillStyle = dark ? "#b8e6ff" : "#1b68fe";
      flare(p.x + p.dx*speed, p.y + p.dy*speed + 23*a*a, 4*(1-a) + 1);
    }
  }


  const tilt = { x:0, y:0, vx:0, vy:0, targetX:0, targetY:0 };
  let moving = html.dataset.motion === "on";
  let inView = false;
  let frameId = 0, lastTime = 0, lastPaint = 0;
  let following = false;
  let tap;

  function rebound(element, amount) {
    if (!element.animate) return;
    tap?.cancel();
    tap = element.animate([
      { scale: String(1-amount) },
      { scale: String(1+amount*.8), offset: .36 },
      { scale: String(1-amount*.25), offset: .67 },
      { scale: "1" }
    ], { duration: 425, easing: "ease-out" });
  }

  function setCard() {
    card.style.setProperty("--tilt-x", (-tilt.y * 5).toFixed(2) + "deg");
    card.style.setProperty("--tilt-y", (tilt.x * 6).toFixed(2) + "deg");
    card.style.setProperty("--shine-x", (15 + tilt.x*55).toFixed(1) + "%");
    card.style.setProperty("--shine-y", (5 + tilt.y*52).toFixed(1) + "%");
    stage.style.setProperty("--slide", (-tilt.x * 5).toFixed(2) + "px");
  }

  function resetCard() {
    if (!following && !tilt.x && !tilt.y) return;
    following = false;
    for (const key in tilt) tilt[key] = 0;
    setCard();
  }

  function spring(seconds) {
    // Integrate in small steps so the spring behaves the same at 30 and 120 Hz.
    for (let left = seconds; left > 0; left -= 1/120) {
      const dt = Math.min(left, 1/120);
      tilt.vx += ((tilt.targetX - tilt.x)*205 - tilt.vx*17)*dt;
      tilt.vy += ((tilt.targetY - tilt.y)*205 - tilt.vy*17)*dt;
      tilt.x += tilt.vx*dt;
      tilt.y += tilt.vy*dt;
    }
    if (Math.hypot(tilt.x-tilt.targetX, tilt.y-tilt.targetY, tilt.vx, tilt.vy) < .003) {
      tilt.x = tilt.targetX;
      tilt.y = tilt.targetY;
      tilt.vx = tilt.vy = 0;
      following = false;
    }
    setCard();
  }

  function tick(now) {
    const seconds = lastTime ? Math.min(.06, (now-lastTime)/1000) : 0;
    lastTime = now;
    skyTime += seconds;
    if (following) spring(seconds);
    // A lower paint rate is enough for the distant stars. Card feedback
    // follows the display refresh rate and stops once the spring settles.
    if (now - lastPaint >= 1000/30 - 1) {
      lastPaint = now;
      paintSky();
    }
    frameId = requestAnimationFrame(tick);
  }

  function syncLoop() {
    const active = moving && inView && !document.hidden && !html.dataset.scene && !document.querySelector("dialog[open]");
    html.classList.toggle("sky-paused", !active);
    if (!active) {
      cancelAnimationFrame(frameId);
      frameId = lastTime = 0;
      resetCard();
      sparks.length = 0;
      paintSky();
    } else if (!frameId) {
      frameId = requestAnimationFrame(tick);
    }
  }

  function measure() {
    width = hero.clientWidth;
    height = hero.clientHeight;
    if (!width || !height || !ctx) return;
    const scale = Math.min(devicePixelRatio || 1, 2, Math.sqrt(2600000/(width*height)));
    sky.width = Math.round(width*scale);
    sky.height = Math.round(height*scale);
    ctx.setTransform(scale,0,0,scale,0,0);
    const bounds = hero.getBoundingClientRect(), box = stage.getBoundingClientRect();
    const copy = hero.querySelector(".hero-copy");
    edge = width > 980 ? copy.offsetLeft + copy.offsetWidth + 4 : copy.offsetTop + copy.offsetHeight;
    centerX = box.left-bounds.left + box.width/2;
    centerY = stage.offsetTop + stage.offsetHeight/2;
    radius = Math.min(422, card.offsetWidth * 1.02);
    paintSky();
  }

  function motionLabel() {
    button.setAttribute("aria-checked", String(moving));
    button.title = html.lang === "vi" ? (moving ? "Tắt chuyển động" : "Bật chuyển động")
      : (moving ? "Pause motion" : "Enable motion");
  }
  function setMotion(on) {
    moving = on;
    if (!moving) tap?.cancel();
    html.dataset.motion = moving ? "on" : "off";
    motionLabel();
    syncLoop();
  }
  button.addEventListener("click", () => {
    setMotion(!moving);
    try { localStorage.setItem("trong-motion", html.dataset.motion); }
    catch { /* The switch still works in a private tab. */ }
  });
  systemMotion.addEventListener?.("change", event => {
    if (event.matches) setMotion(false);
    else {
      let saved;
      try { saved = localStorage.getItem("trong-motion"); } catch {}
      setMotion(saved !== "off");
    }
  });
  document.addEventListener("profilelanguage", motionLabel);
  button.hidden = false;
  motionLabel();

  const glass = ".quick-tags a, .hero .btn-ghost, .nav-actions .icon-btn, .nav-actions .menu-btn";
  document.querySelectorAll(glass).forEach(control => {
    control.addEventListener("pointermove", event => {
      if (!moving || event.pointerType === "touch") return;
      const box = control.getBoundingClientRect();
      control.style.setProperty("--glow-x", (event.clientX - box.left) + "px");
    }, { passive:true });
  });

  // Quick taps often end before the CSS press transition has finished.
  document.addEventListener("pointerup", event => {
    if (!moving || event.pointerType !== "touch") return;
    const target = event.target.closest(".btn, .quick-tags a, .icon-btn, .menu-btn, .filter, .hobby-link, #language");
    if (target && target !== button) rebound(target, .09);
  }, { passive:true });

  stage.addEventListener("pointermove", event => {
    if (!moving || event.pointerType === "touch" || stage.classList.contains("show-qr")) return;
    const box = stage.getBoundingClientRect();
    tilt.targetX = clamp(2*(event.clientX-box.left)/box.width - 1, -1, 1);
    tilt.targetY = clamp(2*(event.clientY-box.top)/box.height - 1, -1, 1);
    following = true;
  }, { passive:true });
  stage.addEventListener("pointerleave", () => {
    if (!moving) return;
    tilt.targetX = tilt.targetY = 0;
    following = true;
  });
  hero.addEventListener("click", event => {
    if (!moving || event.target.closest("button, a") || window.getSelection()?.toString()) return;
    if (card.contains(event.target)) {
      if (!stage.classList.contains("show-qr")) {
        rebound(card, .025);
        tilt.vy = -13;
        tilt.vx = 6;
        following = true;
      }
      return;
    }
    const bounds = hero.getBoundingClientRect();
    const ring = planet.getBoundingClientRect();
    const cx = ring.left + ring.width/2, cy = ring.top + ring.height/2;
    const hit = Math.hypot(event.clientX-cx, event.clientY-cy) < planet.offsetWidth*.48;
    if (hit) rebound(planet, .17);
    if (sparks.length >= 48) sparks.splice(0, 12);
    for (let i=0; i<12; i++) {
      const a = i*tau/12, r = (hit ? planet.offsetWidth*.45 : 25) + random()*46;
      sparks.push({ x:(hit ? cx : event.clientX)-bounds.left, y:(hit ? cy : event.clientY)-bounds.top,
        dx:r*Math.cos(a), dy:r*Math.sin(a), born:skyTime });
    }
  });

  ctx = sky.getContext("2d");
  drawPlanet();
  drawNebula();
  measure();
  new MutationObserver(paintSky).observe(html, { attributes:true, attributeFilter:["data-theme"] });
  const visibility = new MutationObserver(syncLoop);
  visibility.observe(html, { attributes:true, attributeFilter:["data-scene"] });
  document.querySelectorAll("dialog").forEach(dialog =>
    visibility.observe(dialog, { attributes:true, attributeFilter:["open"] }));
  new MutationObserver(() => {
    if (stage.classList.contains("show-qr")) {
      if (tap?.effect?.target === card) tap.cancel();
      resetCard();
    }
  }).observe(stage, { attributes:true, attributeFilter:["class"] });
  if ("ResizeObserver" in window) new ResizeObserver(measure).observe(hero);
  else window.addEventListener("resize", measure);
  document.addEventListener("visibilitychange", syncLoop);
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      syncLoop();
    }).observe(hero);
  } else {
    inView = true;
    syncLoop();
  }
})();
