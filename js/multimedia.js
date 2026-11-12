/* =========================================================
   MULTIMEDIA — three sections (Studio Arts, Graphic Design, Videos)
   Each section has its own grid; clicking opens the lightbox
   and lets you browse within that section.
   ========================================================= */
(function () {
  const sections = window.PORTFOLIO.multimedia;
  const jump = document.querySelector(".section-jump");
  const wrap = document.querySelector(".mm-sections");

  jump.innerHTML = sections
    .map((s, i) => `<a class="chip${i === 0 ? " active" : ""}" href="#${s.id}">${s.title}</a>`)
    .join("");

  wrap.innerHTML = sections
    .map((s, si) => `
      <section class="mm-section" id="${s.id}">
        <header class="mm-section-head" data-reveal>
          <span class="mm-index">${String(si + 1).padStart(2, "0")}</span>
          <div>
            <h2 class="display">${s.title}</h2>
            <p>${s.subtitle || ""}</p>
          </div>
          <span class="mm-count">${s.items.length} works</span>
        </header>
        <div class="mm-grid layout-${s.layout || "square"}">
          ${s.items.map((m, i) => `
            <button class="mm-card reveal-clip" data-s="${si}" data-i="${i}" data-reveal style="--d:${(i % 3) * 90}ms" aria-label="View ${m.title}">
              <div class="mm-media">
                <img src="${m.thumb}" alt="${m.title}" loading="lazy"${m.w ? ` width="${m.w}" height="${m.h}"` : ""}>
                ${m.link ? `<span class="play" aria-hidden="true">▶</span>
                <div class="mm-details"><p>${m.details || ""}</p>${m.award ? `<p class="mm-award">🏆 ${m.award}</p>` : ""}<span class="mm-open">Watch on Google Drive ↗</span></div>` : ""}
              </div>
              ${m.title ? `<div class="mm-meta"><h3>${m.title}</h3><span>${m.tag || ""}</span></div>` : ""}
            </button>`).join("")}
        </div>
      </section>`)
    .join("");
  observeReveal(wrap);

  // Lightbox per section
  wrap.addEventListener("click", (e) => {
    const c = e.target.closest(".mm-card");
    if (!c) return;
    const s = sections[+c.dataset.s];
    const item = s.items[+c.dataset.i];
    if (item.link) { window.open(item.link, "_blank", "noopener"); return; }
    const list = s.items.map((m) => ({ src: m.src || m.thumb, embed: m.embed, caption: m.title }));
    Lightbox.open(list, +c.dataset.i, c.querySelector(".mm-media"));
  });

  // Highlight the section-jump chip for the section in view
  const chips = [...jump.querySelectorAll(".chip")];
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      chips.forEach((ch) => ch.classList.toggle("active", ch.getAttribute("href") === "#" + en.target.id));
    });
  }, { rootMargin: "-45% 0px -50% 0px" });
  wrap.querySelectorAll(".mm-section").forEach((sec) => io.observe(sec));
})();
