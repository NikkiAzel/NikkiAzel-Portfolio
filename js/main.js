/* =========================================================
   Shared site behaviour
   - page transitions (fast + prefetch)
   - smooth scrolling (Lenis) + reveal on scroll
   - blurred image loading
   - right-click / drag protection on images
   - lightbox with zoom + watermark
   ========================================================= */
(function () {
  const html = document.documentElement;
  const body = document.body;
  const useVT = html.classList.contains("vt"); // browser does native cross-page fades

  /* ---------- Page transitions ---------- */
  window.navigateTo = function (url) {
    if (useVT) { window.location.href = url; return; }
    body.classList.add("is-leaving");
    setTimeout(() => (window.location.href = url), 180);
  };
  window.addEventListener("pageshow", (e) => {
    if (e.persisted) body.classList.remove("is-leaving", "menu-open");
  });

  const isInternal = (a) => {
    const href = a.getAttribute("href");
    return href && !href.startsWith("#") && !/^(https?:|mailto:|tel:)/i.test(href) &&
      a.target !== "_blank" && !a.hasAttribute("download");
  };

  document.addEventListener("click", (e) => {
    const a = e.target.closest("a[href]");
    if (!a) return;
    const href = a.getAttribute("href");

    // In-page anchors (e.g. Multimedia section buttons) → smooth scroll
    if (href.startsWith("#") && href.length > 1) {
      const target = document.querySelector(href);
      if (!target) return;
      e.preventDefault();
      const offset = -(document.querySelector(".site-header")?.offsetHeight || 0) - 10;
      if (window.lenis) window.lenis.scrollTo(target, { offset });
      else window.scrollTo({ top: target.getBoundingClientRect().top + window.scrollY + offset, behavior: "smooth" });
      return;
    }
    if (!isInternal(a) || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    if (useVT) return; // let the browser handle it natively — no delay at all
    e.preventDefault();
    navigateTo(a.href);
  });

  // Prefetch pages when a link is hovered/touched so the next page opens instantly
  const prefetched = new Set();
  window.prefetch = (url) => {
    if (prefetched.has(url)) return;
    prefetched.add(url);
    const l = document.createElement("link");
    l.rel = "prefetch"; l.href = url;
    document.head.appendChild(l);
  };
  ["mouseover", "touchstart"].forEach((ev) =>
    document.addEventListener(ev, (e) => {
      const a = e.target.closest && e.target.closest("a[href]");
      if (a && isInternal(a)) prefetch(a.href);
    }, { passive: true })
  );

  /* ---------- Header ---------- */
  const header = document.querySelector(".site-header");
  const onScroll = () => header && header.classList.toggle("scrolled", window.scrollY > 10);
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  const menuBtn = document.querySelector(".menu-btn");
  if (menuBtn) {
    menuBtn.addEventListener("click", () => {
      const open = body.classList.toggle("menu-open");
      menuBtn.setAttribute("aria-expanded", open);
      html.classList.toggle("no-scroll", open);
      if (window.lenis) open ? window.lenis.stop() : window.lenis.start();
    });
  }

  const page = body.dataset.page;
  document.querySelectorAll(".nav a").forEach((a) => {
    if (a.dataset.page === page) a.classList.add("active");
  });

  /* ---------- Smooth scrolling (desktop mouse/trackpad only) ---------- */
  (function initSmoothScroll() {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fine = window.matchMedia("(pointer: fine)").matches;
    if (reduce || !fine || document.querySelector(".lobby")) return;
    const s = document.createElement("script");
    s.src = "https://unpkg.com/lenis@1.1.13/dist/lenis.min.js";
    s.async = true;
    s.onload = () => {
      if (!window.Lenis) return;
      const lenis = new window.Lenis({ lerp: 0.09, smoothWheel: true });
      window.lenis = lenis;
      const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); };
      requestAnimationFrame(raf);
    };
    document.head.appendChild(s); // if it fails to load, normal scrolling still works
  })();

  /* ---------- Reveal on scroll ---------- */
  const io = "IntersectionObserver" in window
    ? new IntersectionObserver((entries) => {
        entries.forEach((en) => {
          if (!en.isIntersecting) return;
          const el = en.target;
          el.classList.add("revealed");
          io.unobserve(el);
          if (el.classList.contains("reveal-clip")) setTimeout(() => el.classList.add("reveal-done"), 1700);
        });
      }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" })
    : null;
  window.observeReveal = (root = document) => {
    root.querySelectorAll("[data-reveal]:not(.revealed)").forEach((el) => {
      if (io) io.observe(el);
      else el.classList.add("revealed", "reveal-done");
    });
  };
  observeReveal();

  /* ---------- Blurred image loading ---------- */
  // Images start blurred/transparent (CSS) and sharpen in once loaded.
  document.addEventListener("load", (e) => { if (e.target.tagName === "IMG") e.target.classList.add("is-loaded"); }, true);
  document.addEventListener("error", (e) => { if (e.target.tagName === "IMG") e.target.classList.add("is-error"); }, true);
  window.markImages = (root = document) =>
    root.querySelectorAll("img").forEach((img) => {
      if (img.complete) img.classList.add(img.naturalWidth ? "is-loaded" : "is-error");
    });
  markImages();

  /* ---------- Image protection ---------- */
  // Blocks right-click "Save image" and dragging. (Determined people can still
  // screenshot — the watermark is the real deterrent.)
  document.addEventListener("contextmenu", (e) => {
    if (e.target.closest("img, .lb-frame, .ba, .lobby-bg")) e.preventDefault();
  });
  document.addEventListener("dragstart", (e) => { if (e.target.tagName === "IMG") e.preventDefault(); });

  /* ---------- Footer year ---------- */
  document.querySelectorAll("[data-year]").forEach((el) => (el.textContent = new Date().getFullYear()));

  /* ---------- Lightbox (75% of screen, blur, zoom, watermark) ---------- */
  window.Lightbox = (function () {
    let root, fig, media, cap, count, level, items = [], idx = 0, lastFocus = null, touchX = null;
    let z = 1, tx = 0, ty = 0;           // zoom + pan state
    const MAX_Z = 4;
    const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
    const wm = () => (window.PORTFOLIO && window.PORTFOLIO.watermark) || "";

    function build() {
      root = document.createElement("div");
      root.className = "lightbox";
      root.setAttribute("role", "dialog");
      root.setAttribute("aria-modal", "true");
      root.innerHTML = `
        <div class="lb-tools" role="toolbar" aria-label="Zoom">
          <button data-z="out" aria-label="Zoom out">−</button>
          <span class="lb-zoom-level">100%</span>
          <button data-z="in" aria-label="Zoom in">+</button>
          <button data-z="reset" aria-label="Reset zoom">⤢</button>
        </div>
        <button class="lb-close" aria-label="Close">✕</button>
        <button class="lb-nav lb-prev" aria-label="Previous">‹</button>
        <figure class="lb-figure">
          <div class="lb-media"></div>
          <figcaption><span class="lb-caption"></span><span class="lb-count"></span></figcaption>
        </figure>
        <button class="lb-nav lb-next" aria-label="Next">›</button>`;
      body.appendChild(root);
      fig = root.querySelector(".lb-figure");
      media = root.querySelector(".lb-media");
      cap = root.querySelector(".lb-caption");
      count = root.querySelector(".lb-count");
      level = root.querySelector(".lb-zoom-level");

      root.querySelector(".lb-close").addEventListener("click", close);
      root.querySelector(".lb-prev").addEventListener("click", () => step(-1));
      root.querySelector(".lb-next").addEventListener("click", () => step(1));
      root.querySelector(".lb-tools").addEventListener("click", (e) => {
        const b = e.target.closest("button");
        if (!b) return;
        if (b.dataset.z === "in") setZoom(z * 1.5);
        if (b.dataset.z === "out") setZoom(z / 1.5);
        if (b.dataset.z === "reset") setZoom(1);
      });
      root.addEventListener("click", (e) => {
        if (e.target === root || e.target === fig || e.target === media) close();
      });
      document.addEventListener("keydown", (e) => {
        if (!root.classList.contains("open")) return;
        if (e.key === "Escape") close();
        if (e.key === "ArrowRight" && z === 1) step(1);
        if (e.key === "ArrowLeft" && z === 1) step(-1);
        if (e.key === "+" || e.key === "=") setZoom(z * 1.5);
        if (e.key === "-") setZoom(z / 1.5);
        if (e.key === "0") setZoom(1);
      });

      // Swipe to change photo (only when not zoomed)
      root.addEventListener("touchstart", (e) => (touchX = e.touches[0].clientX), { passive: true });
      root.addEventListener("touchend", (e) => {
        if (touchX === null || z > 1) { touchX = null; return; }
        const dx = e.changedTouches[0].clientX - touchX;
        if (Math.abs(dx) > 50) step(dx < 0 ? 1 : -1);
        touchX = null;
      });

      // Zoom: double-click / double-tap toggles, wheel zooms at the cursor
      media.addEventListener("dblclick", (e) => {
        const p = pointInFrame(e);
        if (p) setZoom(z > 1 ? 1 : 2.5, p.x, p.y);
      });
      media.addEventListener("wheel", (e) => {
        const p = pointInFrame(e);
        if (!p) return;
        e.preventDefault();
        setZoom(z * (e.deltaY < 0 ? 1.2 : 1 / 1.2), p.x, p.y, false);
      }, { passive: false });

      // Drag to pan when zoomed
      let drag = null;
      media.addEventListener("pointerdown", (e) => {
        const img = e.target.closest(".lb-frame img");
        if (!img || z === 1) return;
        e.preventDefault();
        drag = { x: e.clientX, y: e.clientY, tx, ty };
        img.setPointerCapture(e.pointerId);
        root.classList.add("dragging");
      });
      media.addEventListener("pointermove", (e) => {
        if (!drag) return;
        tx = drag.tx + (e.clientX - drag.x);
        ty = drag.ty + (e.clientY - drag.y);
        applyZoom(false);
      });
      const endDrag = () => { drag = null; root.classList.remove("dragging"); };
      media.addEventListener("pointerup", endDrag);
      media.addEventListener("pointercancel", endDrag);
    }

    // Cursor position relative to the frame's centre
    function pointInFrame(e) {
      const f = media.querySelector(".lb-frame");
      if (!f) return null;
      const r = f.getBoundingClientRect();
      return { x: e.clientX - (r.left + r.width / 2), y: e.clientY - (r.top + r.height / 2) };
    }

    function setZoom(nz, cx = 0, cy = 0, animate = true) {
      nz = clamp(nz, 1, MAX_Z);
      const k = nz / z;
      tx = cx - (cx - tx) * k;  // keep the point under the cursor in place
      ty = cy - (cy - ty) * k;
      z = nz;
      if (z === 1) tx = ty = 0;
      applyZoom(animate);
    }

    function applyZoom(animate = true) {
      const img = media.querySelector(".lb-frame img");
      if (!img) return;
      const f = img.parentElement;
      const maxX = (f.clientWidth * (z - 1)) / 2, maxY = (f.clientHeight * (z - 1)) / 2;
      tx = clamp(tx, -maxX, maxX);
      ty = clamp(ty, -maxY, maxY);
      img.style.transition = animate ? "transform .35s cubic-bezier(.22,1,.36,1), opacity .5s" : "opacity .5s";
      img.style.transform = `translate(${tx}px, ${ty}px) scale(${z})`;
      root.classList.toggle("zoomed", z > 1);
      level.textContent = Math.round(z * 100) + "%";
    }

    function render() {
      const it = items[idx];
      z = 1; tx = ty = 0;
      root.classList.remove("zoomed");
      level.textContent = "100%";
      root.classList.toggle("is-video", !!it.embed);
      media.innerHTML = it.embed
        ? `<div class="lb-video"><iframe src="${it.embed}" title="${it.caption || "Video"}" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen></iframe></div>`
        : `<div class="lb-frame" data-wm="${wm()}"><img src="${it.src}" alt="${it.caption || ""}" draggable="false"></div>`;
      const frame = media.querySelector(".lb-frame");
      if (frame) {
        // Size the diagonal watermark to fit the photo's width
        const fit = () => frame.style.setProperty("--wm-size", Math.max(14, frame.clientWidth / 11) + "px");
        const im = frame.querySelector("img");
        im.complete ? fit() : im.addEventListener("load", fit, { once: true });
      }
      cap.textContent = it.caption || "";
      count.textContent = items.length > 1 ? `${idx + 1} / ${items.length}` : "";
      root.classList.toggle("single", items.length < 2);
    }

    function open(list, i = 0, originEl) {
      if (!root) build();
      items = list; idx = i;
      render();
      lastFocus = document.activeElement;
      if (originEl) {
        const r = originEl.getBoundingClientRect();
        const dx = r.left + r.width / 2 - window.innerWidth / 2;
        const dy = r.top + r.height / 2 - window.innerHeight / 2;
        const s = Math.max(r.width / fig.offsetWidth, 0.12);
        fig.style.transition = "none";
        fig.style.transform = `translate(${dx}px, ${dy}px) scale(${s})`;
        fig.offsetWidth;
        fig.style.transition = "";
      }
      root.classList.add("open");
      requestAnimationFrame(() => (fig.style.transform = ""));
      html.classList.add("no-scroll");
      if (window.lenis) window.lenis.stop();
      root.querySelector(".lb-close").focus({ preventScroll: true });
    }

    function close() {
      root.classList.remove("open", "zoomed");
      html.classList.remove("no-scroll");
      if (window.lenis) window.lenis.start();
      setTimeout(() => { if (!root.classList.contains("open")) media.innerHTML = ""; }, 450);
      if (lastFocus) lastFocus.focus({ preventScroll: true });
    }

    function step(d) {
      if (items.length < 2) return;
      idx = (idx + d + items.length) % items.length;
      render();
    }

    return { open, close };
  })();
})();
