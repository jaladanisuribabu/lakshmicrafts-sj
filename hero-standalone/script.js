/**
 * lakshmicrafts.sj — Interactive Crimson Editorial Hero Engine (Fluid Metaball Edition)
 *
 * Features:
 * 1. Pixel-aligned base + reveal portrait rendering (works on both file:// and http://)
 * 2. Smooth offscreen metaball mask + GPU-composited molten ember rim (zero self-intersection,
 *    zero sharp kinks at any speed or turn angle!)
 * 3. Multi-layered incandescent edge glow (deep crimson smoke -> fiery orange bloom -> bright amber -> white core)
 * 4. Shimmering editor & designer micro-glyph cloud reacting dynamically to the portal
 * 5. Flying ember shards & graceful autonomous showcase sweep before user interaction
 */

(() => {
  "use strict";

  const hero = document.getElementById("hero");
  const revealCanvas = document.getElementById("reveal-canvas");
  const glyphCanvas = document.getElementById("glyph-canvas");
  const hintEl = document.getElementById("hero-hint");

  const rCtx = revealCanvas.getContext("2d", { alpha: false });
  const gCtx = glyphCanvas.getContext("2d");

  // Offscreen canvases for liquid metaball reveal & smooth glowing rim
  const maskCanvas = document.createElement("canvas");
  const mCtx = maskCanvas.getContext("2d");

  const revBufCanvas = document.createElement("canvas");
  const revCtx = revBufCanvas.getContext("2d");

  const rimCanvas = document.createElement("canvas");
  const rimCtx = rimCanvas.getContext("2d");

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Load both pixel-aligned 1344x756 images
  const baseImg = new Image();
  const revealImg = new Image();
  let baseLoaded = false;
  let revealLoaded = false;

  baseImg.onload = () => {
    baseLoaded = true;
    hero.classList.add("has-canvas-base");
  };
  revealImg.onload = () => {
    revealLoaded = true;
  };

  baseImg.src = "assets/hero-base.jpg";
  revealImg.src = "assets/hero-reveal.jpg";

  // Viewport & offscreen resolution state
  let width = 0;
  let height = 0;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);
  let maskScale = 0.5; // half-res metaball buffers for buttery 60fps silky glow

  function getFocalX() {
    if (width < 720) return 0.7;
    if (width < 1100) return 0.66;
    return 0.62;
  }

  function computeCoverRect(img, targetW, targetH, focalX = 0.62, focalY = 0.44) {
    const iw = img.naturalWidth || 1344;
    const ih = img.naturalHeight || 756;
    const imgRatio = iw / ih;
    const viewRatio = targetW / targetH;
    let drawW, drawH, offsetX, offsetY;

    if (viewRatio > imgRatio) {
      drawW = targetW;
      drawH = targetW / imgRatio;
      offsetX = 0;
      offsetY = (targetH - drawH) * focalY;
    } else {
      drawH = targetH;
      drawW = targetH * imgRatio;
      offsetX = (targetW - drawW) * focalX;
      offsetY = 0;
    }
    return { x: offsetX, y: offsetY, w: drawW, h: drawH };
  }

  // -------------------------------------------------------------------------
  // Floating Editor / Designer Micro-Glyph Cloud
  // Positioned cleanly around the subject silhouette, staying clear of stats
  // -------------------------------------------------------------------------
  const GLYPH_SET = [
    "|", "─", "═", "┼", "¦", "⋮", "▪", "◆", "◇", "▸",
    "0", "1", "2", "4", "8", "K", "F", "S", "V", "X",
    "ノ", "ニ", "ミ", "シ", "カ", "リ", "レ", "ー", "÷", "×"
  ];

  let glyphs = [];

  function initGlyphs() {
    glyphs = [];
    const count = width < 720 ? 130 : 300;
    const focalX = getFocalX();

    for (let i = 0; i < count; i++) {
      let nx, ny;
      const roll = Math.random();

      if (roll < 0.62) {
        // Dense vertical matrix draped across the subject's torso & shoulders
        nx = (width < 720 ? 0.56 : 0.52) + (Math.random() - 0.5) * 0.25 + (focalX - 0.62) * 0.2;
        ny = 0.22 + Math.random() * 0.68;
      } else if (roll < 0.86) {
        // Organic diagonal drift toward bottom-center (strictly clear of the 48h stat label)
        const t = Math.random();
        nx = 0.44 + t * 0.24 + (Math.random() - 0.5) * 0.1;
        ny = 0.66 + (1 - t) * 0.18 + (Math.random() - 0.5) * 0.08;
      } else {
        // Sparse delicate accents around hair & lens
        nx = 0.52 + Math.random() * 0.24;
        ny = 0.18 + Math.random() * 0.44;
      }

      glyphs.push({
        baseX: nx * width,
        baseY: ny * height,
        char: GLYPH_SET[Math.floor(Math.random() * GLYPH_SET.length)],
        size: 8.5 + Math.random() * 5.0,
        baseAlpha: 0.14 + Math.random() * 0.42,
        phase: Math.random() * Math.PI * 2,
        speed: 0.6 + Math.random() * 1.4,
        swapTimer: 1.5 + Math.random() * 4.5,
        bright: Math.random() < 0.18
      });
    }
  }

  // -------------------------------------------------------------------------
  // Pointer, Autonomous Showcase & Fluid Metaball Trail
  // -------------------------------------------------------------------------
  let userActive = false;
  let lastPointerMove = -10;
  let pointer = {
    x: 0,
    y: 0,
    tx: 0,
    ty: 0,
    vx: 0,
    vy: 0,
    inside: false
  };

  const trail = [];
  const MAX_TRAIL = 34;
  const TRAIL_LIFE = 0.92; // silky persistent organic liquid fade
  const sparks = [];

  function spawnSpark(x, y, vx, vy, scale = 1) {
    if (sparks.length > 90) return;
    const angle = Math.random() * Math.PI * 2;
    const speed = (28 + Math.random() * 92) * scale;
    sparks.push({
      x: x + (Math.random() - 0.5) * 26,
      y: y + (Math.random() - 0.5) * 26,
      vx: Math.cos(angle) * speed - vx * 0.16,
      vy: Math.sin(angle) * speed - vy * 0.16 - 18,
      life: 0,
      maxLife: 0.42 + Math.random() * 0.58,
      size: 2.2 + Math.random() * 4.4,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 7,
      isShard: Math.random() < 0.62
    });
  }

  function resize() {
    width = hero.clientWidth || window.innerWidth;
    height = hero.clientHeight || window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);

    revealCanvas.width = Math.round(width * dpr);
    revealCanvas.height = Math.round(height * dpr);
    glyphCanvas.width = Math.round(width * dpr);
    glyphCanvas.height = Math.round(height * dpr);

    rCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    gCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Offscreen mask & rim canvases at half CSS resolution (super smooth, zero lag)
    const mw = Math.max(2, Math.round(width * maskScale));
    const mh = Math.max(2, Math.round(height * maskScale));
    maskCanvas.width = mw;
    maskCanvas.height = mh;
    rimCanvas.width = mw;
    rimCanvas.height = mh;

    revBufCanvas.width = Math.round(width * dpr);
    revBufCanvas.height = Math.round(height * dpr);
    revCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    if (!userActive) {
      pointer.x = pointer.tx = width * 0.65;
      pointer.y = pointer.ty = height * 0.5;
    }

    initGlyphs();
  }

  window.addEventListener("resize", resize);

  function setUserPointer(clientX, clientY) {
    const rect = hero.getBoundingClientRect();
    pointer.tx = clientX - rect.left;
    pointer.ty = clientY - rect.top;
    pointer.inside = true;

    if (!userActive) {
      userActive = true;
      pointer.x = pointer.tx;
      pointer.y = pointer.ty;
      if (hintEl) hintEl.classList.add("is-hidden");
    }
    lastPointerMove = performance.now() / 1000;
  }

  hero.addEventListener("pointermove", (e) => setUserPointer(e.clientX, e.clientY));
  hero.addEventListener("pointerenter", (e) => setUserPointer(e.clientX, e.clientY));
  hero.addEventListener("pointerleave", () => {
    pointer.inside = false;
  });
  hero.addEventListener(
    "touchmove",
    (e) => {
      if (e.touches && e.touches[0]) {
        setUserPointer(e.touches[0].clientX, e.touches[0].clientY);
      }
    },
    { passive: true }
  );

  // -------------------------------------------------------------------------
  // Render Smooth Organic Liquid Mask & Molten Ember Rim
  // -------------------------------------------------------------------------
  function drawOrganicMetaball(ctx, nodes, scale, now, radiusBoost = 0, softEdge = false) {
    for (let i = 0; i < nodes.length; i++) {
      const n = nodes[i];
      const life = Math.max(0, 1 - n.age / TRAIL_LIFE);
      if (life <= 0.01) continue;

      // Smooth organic breathing ripple along each fluid node
      const wobble = 1 + Math.sin(now * 3.1 + n.seed) * 0.08 + Math.cos(now * 5.2 + n.seed * 1.7) * 0.05;
      const r = Math.max(2, (n.r * Math.pow(life, 0.58) * wobble + radiusBoost) * scale);
      const ox = Math.sin(now * 2.4 + n.seed) * 6 * (1 - life) * scale;
      const oy = Math.cos(now * 2.1 + n.seed * 1.3) * 6 * (1 - life) * scale;
      const cx = n.x * scale + ox;
      const cy = n.y * scale + oy;

      if (softEdge) {
        const grad = ctx.createRadialGradient(cx, cy, r * 0.25, cx, cy, r);
        grad.addColorStop(0, "rgba(255,255,255,1)");
        grad.addColorStop(0.76, "rgba(255,255,255,0.92)");
        grad.addColorStop(1, "rgba(255,255,255,0)");
        ctx.fillStyle = grad;
      } else {
        ctx.fillStyle = "rgba(255,255,255,1)";
      }

      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Draws a clean glowing molten outline ONLY around the outer union of the metaball shape
  function renderGlowingRimBand(color, outerBoost, innerBoost, blurPx, alpha, nodes, now) {
    const mw = rimCanvas.width;
    const mh = rimCanvas.height;
    rimCtx.save();
    rimCtx.clearRect(0, 0, mw, mh);

    // 1. Fill expanded unified silhouette in solid white
    rimCtx.globalCompositeOperation = "source-over";
    rimCtx.filter = blurPx > 0 ? `blur(${blurPx}px)` : "none";
    drawOrganicMetaball(rimCtx, nodes, maskScale, now, outerBoost, false);

    // 2. Punch out the inner silhouette (creates a seamless, zero-kink outer ring band!)
    rimCtx.filter = "blur(1.5px)";
    rimCtx.globalCompositeOperation = "destination-out";
    drawOrganicMetaball(rimCtx, nodes, maskScale, now, innerBoost, false);

    // 3. Tint the remaining organic fire ring band with molten ember color
    rimCtx.filter = "none";
    rimCtx.globalCompositeOperation = "source-in";
    rimCtx.fillStyle = color;
    rimCtx.fillRect(0, 0, mw, mh);
    rimCtx.restore();

    // Composite onto main canvas with luminous screen blend
    rCtx.save();
    rCtx.globalCompositeOperation = "screen";
    rCtx.globalAlpha = alpha;
    rCtx.drawImage(rimCanvas, 0, 0, width, height);
    rCtx.restore();
  }

  // -------------------------------------------------------------------------
  // Main Render Loop
  // -------------------------------------------------------------------------
  let lastTime = performance.now() / 1000;
  let lastTrailX = 0;
  let lastTrailY = 0;

  function render(nowMs) {
    const now = nowMs / 1000;
    const dt = Math.min(0.05, Math.max(0.001, now - lastTime));
    lastTime = now;

    // 1. Autonomous showcase sweep before first mouse interaction (or after idle leave)
    const idleFor = now - lastPointerMove;
    const runAuto = !prefersReducedMotion && (!userActive || (!pointer.inside && idleFor > 4.2));

    if (runAuto) {
      const cx = width * (width < 720 ? 0.62 : 0.66);
      const cy = height * 0.50;
      const ampX = Math.min(width * 0.11, 145);
      const ampY = Math.min(height * 0.22, 185);
      pointer.tx = cx + Math.sin(now * 0.85) * ampX + Math.sin(now * 1.7) * 26;
      pointer.ty = cy + Math.sin(now * 0.56 + 0.5) * ampY + Math.cos(now * 1.25) * 18;
    }

    // Spring-damped fluid cursor follow
    const prevX = pointer.x;
    const prevY = pointer.y;
    const lerp = 1 - Math.exp(-12.5 * dt);
    pointer.x += (pointer.tx - pointer.x) * lerp;
    pointer.y += (pointer.ty - pointer.y) * lerp;
    pointer.vx = (pointer.x - prevX) / dt;
    pointer.vy = (pointer.y - prevY) / dt;
    const speed = Math.hypot(pointer.vx, pointer.vy);

    // 2. Push trail metaball nodes along cursor path
    const distFromLast = Math.hypot(pointer.x - lastTrailX, pointer.y - lastTrailY);
    const baseRadius = Math.max(82, Math.min(148, Math.min(width, height) * 0.165));
    const activeRadius = baseRadius + Math.min(34, speed * 0.025);

    const shouldAdd =
      (runAuto || pointer.inside || speed > 22) &&
      (distFromLast > 9 || trail.length === 0 || trail[0].age > 0.032);

    if (shouldAdd && !prefersReducedMotion) {
      trail.unshift({
        x: pointer.x,
        y: pointer.y,
        age: 0,
        r: activeRadius,
        seed: Math.random() * 100
      });
      lastTrailX = pointer.x;
      lastTrailY = pointer.y;
      if (trail.length > MAX_TRAIL) trail.pop();

      if (speed > 40 || (runAuto && Math.random() < 0.38)) {
        const emitCount = speed > 260 ? 2 : 1;
        for (let k = 0; k < emitCount; k++) {
          const angle = Math.random() * Math.PI * 2;
          spawnSpark(
            pointer.x + Math.cos(angle) * activeRadius * 0.85,
            pointer.y + Math.sin(angle) * activeRadius * 0.85,
            pointer.vx,
            pointer.vy,
            runAuto ? 0.65 : 1.0
          );
        }
      }
    }

    // Age & expire trail nodes
    for (let i = trail.length - 1; i >= 0; i--) {
      trail[i].age += dt;
      if (trail[i].age >= TRAIL_LIFE) {
        trail.splice(i, 1);
      }
    }

    // 3. Draw Base Portrait Scene
    rCtx.fillStyle = "#0b0202";
    rCtx.fillRect(0, 0, width, height);

    const focalX = getFocalX();
    if (baseLoaded) {
      const rect = computeCoverRect(baseImg, width, height, focalX, 0.44);
      rCtx.drawImage(baseImg, rect.x, rect.y, rect.w, rect.h);
    }

    // 4. Composite Organic Liquid Reveal Layer + Seamless 4-Pass Molten Ember Rim
    if (revealLoaded && !prefersReducedMotion && trail.length > 0) {
      // (a) Soft outer dark crimson smoky aura underneath the portal rim
      renderGlowingRimBand("rgba(165, 22, 10, 1)", 20, -4, 16, 0.68, trail, now);

      // (b) Build soft inner metaball alpha mask on maskCanvas
      mCtx.clearRect(0, 0, maskCanvas.width, maskCanvas.height);
      mCtx.filter = "blur(3px)";
      drawOrganicMetaball(mCtx, trail, maskScale, now, 0, true);
      mCtx.filter = "none";

      // (c) Draw pixel-aligned reveal image masked cleanly inside the organic liquid union
      const revRect = computeCoverRect(revealImg, width, height, focalX, 0.44);
      revCtx.save();
      revCtx.globalCompositeOperation = "source-over";
      revCtx.clearRect(0, 0, width, height);
      revCtx.drawImage(revealImg, revRect.x, revRect.y, revRect.w, revRect.h);
      revCtx.globalCompositeOperation = "destination-in";
      revCtx.drawImage(maskCanvas, 0, 0, width, height);
      revCtx.restore();

      rCtx.drawImage(revBufCanvas, 0, 0, width, height);

      // (d) Seamless fiery rim rings strictly hugging the outer metaball boundary
      renderGlowingRimBand("rgba(255, 76, 22, 1)", 9.5, -2.5, 8, 0.78, trail, now);
      renderGlowingRimBand("rgba(255, 164, 84, 1)", 4.2, -1.0, 2.5, 0.9, trail, now);
      renderGlowingRimBand("rgba(255, 238, 218, 1)", 2.2, 0.1, 0.8, 0.82, trail, now);
    }

    // 5. Render Shimmering Micro-Glyph Cloud & Ember Shards on Top Canvas
    gCtx.clearRect(0, 0, width, height);
    gCtx.textAlign = "center";
    gCtx.textBaseline = "middle";

    for (let i = 0; i < glyphs.length; i++) {
      const gl = glyphs[i];
      gl.swapTimer -= dt;
      if (gl.swapTimer <= 0) {
        gl.char = GLYPH_SET[Math.floor(Math.random() * GLYPH_SET.length)];
        gl.swapTimer = 1.4 + Math.random() * 5.0;
      }

      const dxCursor = gl.baseX - pointer.x;
      const dyCursor = gl.baseY - pointer.y;
      const dist = Math.hypot(dxCursor, dyCursor);
      const proximity = dist < 190 ? Math.pow(1 - dist / 190, 1.5) : 0;

      const pushX = proximity > 0 && dist > 1 ? (dxCursor / dist) * proximity * 14 : 0;
      const pushY = proximity > 0 && dist > 1 ? (dyCursor / dist) * proximity * 10 : 0;

      const drawX = gl.baseX + pushX + Math.sin(now * 0.45 + gl.phase) * 3;
      const drawY = gl.baseY + pushY + Math.cos(now * 0.38 + gl.phase) * 4;

      const shimmer = 0.58 + 0.42 * Math.sin(now * gl.speed + gl.phase);
      const alpha = Math.min(0.92, gl.baseAlpha * shimmer + proximity * 0.55);

      gCtx.font = `${gl.bright ? 500 : 400} ${gl.size}px "Inter", monospace`;

      if (proximity > 0.22) {
        gCtx.fillStyle = `rgba(255, ${Math.round(218 - proximity * 75)}, ${Math.round(188 - proximity * 115)}, ${alpha})`;
      } else {
        gCtx.fillStyle = `rgba(240, 232, 224, ${alpha})`;
      }
      gCtx.fillText(gl.char, drawX, drawY);
    }

    // Update & render glowing ember shards peeling off the portal rim
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.life += dt;
      if (s.life >= s.maxLife) {
        sparks.splice(i, 1);
        continue;
      }
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vx *= 0.96;
      s.vy *= 0.96;
      s.vy -= 14 * dt;
      s.rot += s.vrot * dt;

      const p = 1 - s.life / s.maxLife;
      gCtx.save();
      gCtx.translate(s.x, s.y);
      gCtx.rotate(s.rot);
      gCtx.globalAlpha = p * 0.92;
      gCtx.shadowColor = "rgba(255, 92, 32, 0.9)";
      gCtx.shadowBlur = 10;

      if (s.isShard) {
        gCtx.fillStyle = p > 0.55 ? "#ffdfaa" : "#ff6b2b";
        gCtx.beginPath();
        gCtx.moveTo(0, -s.size);
        gCtx.lineTo(s.size * 0.72, 0);
        gCtx.lineTo(0, s.size * 1.15);
        gCtx.lineTo(-s.size * 0.52, 0);
        gCtx.closePath();
        gCtx.fill();
      } else {
        gCtx.fillStyle = p > 0.5 ? "#fff0d8" : "#ff863d";
        gCtx.beginPath();
        gCtx.arc(0, 0, s.size * 0.42, 0, Math.PI * 2);
        gCtx.fill();
      }
      gCtx.restore();
    }

    requestAnimationFrame(render);
  }

  resize();
  requestAnimationFrame(render);

  // -------------------------------------------------------------------------
  // Navigation Dropdowns, Mobile Drawer & Interactive Modals
  // -------------------------------------------------------------------------
  const mobileToggle = document.getElementById("mobile-toggle");
  const mobileNav = document.getElementById("mobile-nav");

  if (mobileToggle && mobileNav) {
    mobileToggle.addEventListener("click", () => {
      const open = mobileToggle.classList.toggle("is-open");
      mobileNav.classList.toggle("is-open", open);
      mobileToggle.setAttribute("aria-expanded", String(open));
      mobileNav.setAttribute("aria-hidden", String(!open));
    });
  }

  document.querySelectorAll(".nav__dropdown-toggle").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const parent = btn.closest(".nav__item");
      const willOpen = !parent.classList.contains("is-open");
      document.querySelectorAll(".nav__item.is-open").forEach((el) => {
        el.classList.remove("is-open");
        const b = el.querySelector(".nav__dropdown-toggle");
        if (b) b.setAttribute("aria-expanded", "false");
      });
      parent.classList.toggle("is-open", willOpen);
      btn.setAttribute("aria-expanded", String(willOpen));
    });
  });

  document.addEventListener("click", () => {
    document.querySelectorAll(".nav__item.is-open").forEach((el) => {
      el.classList.remove("is-open");
      const b = el.querySelector(".nav__dropdown-toggle");
      if (b) b.setAttribute("aria-expanded", "false");
    });
  });

  function openModal(id) {
    const modal = document.getElementById(id);
    if (!modal) return;
    if (mobileNav && mobileNav.classList.contains("is-open")) {
      mobileToggle.classList.remove("is-open");
      mobileNav.classList.remove("is-open");
      mobileToggle.setAttribute("aria-expanded", "false");
      mobileNav.setAttribute("aria-hidden", "true");
    }
    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
  }

  function closeAllModals() {
    document.querySelectorAll(".modal.is-open").forEach((modal) => {
      modal.classList.remove("is-open");
      modal.setAttribute("aria-hidden", "true");
    });
  }

  document.querySelectorAll("[data-open-modal]").forEach((trigger) => {
    trigger.addEventListener("click", (e) => {
      e.preventDefault();
      openModal(trigger.getAttribute("data-open-modal"));
    });
  });

  document.querySelectorAll("[data-close-modal]").forEach((el) => {
    el.addEventListener("click", closeAllModals);
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeAllModals();
  });

  const form = document.getElementById("project-form");
  const statusEl = document.getElementById("form-status");
  if (form && statusEl) {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = form.elements.name.value.trim() || "there";
      statusEl.textContent = `Thanks, ${name}! Inquiry captured — connect your email backend to receive submissions.`;
      form.reset();
    });
  }
})();
