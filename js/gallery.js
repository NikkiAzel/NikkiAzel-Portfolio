/* =========================================================
   CATEGORY GALLERY — reads ?cat=slug from the URL
   Left: photo grid (hover scale + highlight, click → lightbox)
   Right: before / after slider
   ========================================================= */
(function () {
  const cats = window.PORTFOLIO.categories;
  const slug = new URLSearchParams(location.search).get("cat");
  const cat = cats.find((c) => c.slug === slug) || cats[0];

  // Sub-categories (Real Estate: Interiors / Exteriors / Drone)
  const subs = cat.slug === "real-estate" ? (window.PORTFOLIO.realEstateSubs || []) : [];
  const subId = new URLSearchParams(location.search).get("sub");
  const sub = subs.find((s) => s.id === subId);
  const showSubCards = subs.length && !sub;

  // Mix the photos up: a fresh random order on every visit
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const isDrone = !!(sub && sub.pairs); // before/after-only sub-categories
  const photos = showSubCards || isDrone ? [] : shuffle(sub ? cat.photos.filter((p) => p.sub === sub.id) : cat.photos);

  document.title = `NIKKI ANDAYA | ${cat.name}${sub ? " — " + sub.name : ""}`;
  document.querySelector(".gallery-title").textContent = sub ? sub.name : cat.name;
  if (sub) {
    const back = document.querySelector(".back-link");
    back.href = `gallery.html?cat=${cat.slug}`; back.textContent = `← ${cat.name}`;
  }
  document.querySelector(".gallery-blurb").textContent = cat.blurb || "";

  /* ---------- Category chips ---------- */
  document.querySelector(".gallery-head .chips").innerHTML = cats
    .map((c) => `<a class="chip${c === cat ? " active" : ""}" href="gallery.html?cat=${c.slug}">${c.name}</a>`)
    .join("");

  /* ---------- Photo grid ---------- */
  const grid = document.querySelector(".photo-grid");
  grid.classList.add(cat.layout === "grid" ? "ratio-grid" : "masonry"); // grid = even 3:2 tiles, masonry = each photo keeps its shape
  document.querySelector(".photo-count").textContent = showSubCards ? "" : `${photos.length} photos`;
  if (isDrone) {
    document.querySelector(".gallery-layout").classList.add("ba-only");
    document.querySelector(".gallery-layout > div:first-child").style.display = "none";
  }
  if (showSubCards) {
    document.querySelector(".section-label").firstChild.textContent = "Choose a category ";
    const wrapSubs = document.createElement("div");
    wrapSubs.className = "sub-cards";
    wrapSubs.innerHTML = subs.map((s, i) => {
      const n = cat.photos.filter((p) => p.sub === s.id).length;
      return `<a class="sub-card reveal-clip" data-reveal style="--d:${i * 110}ms" href="gallery.html?cat=${cat.slug}&sub=${s.id}">
        <img src="${s.cover}" alt="${s.name}"><span class="sub-name display">${s.name}</span><span class="sub-count">${s.pairs ? (window[s.pairs] || []).length + " before & after" : n + " photos"}</span></a>`;
    }).join("");
    grid.before(wrapSubs);
    document.querySelector(".gallery-layout").classList.add("subs-only");
    observeReveal(wrapSubs);
  }
  // Show photos in batches so big galleries (e.g. 187 food photos) load quickly
  const BATCH = 24;
  let shown = 0;
  const thumbHTML = (p, i) => `
      <button class="thumb reveal-clip" data-i="${i}" data-reveal style="--d:${(i % 4) * 70}ms" aria-label="View ${p.caption}">
        <img src="${p.thumb}" alt="${p.caption}" loading="lazy" width="${p.w || 1}" height="${p.h || 1}">
      </button>`;
  const moreWrap = document.createElement("div");
  moreWrap.className = "show-more";
  moreWrap.innerHTML = `<button class="btn ghost" type="button"></button>`;
  const moreBtn = moreWrap.querySelector("button");
  grid.after(moreWrap);

  function showMore() {
    const next = photos.slice(shown, shown + BATCH);
    grid.insertAdjacentHTML("beforeend", next.map((p, k) => thumbHTML(p, shown + k)).join(""));
    shown += next.length;
    observeReveal(grid);
    const left = photos.length - shown;
    moreWrap.hidden = left <= 0;
    moreBtn.textContent = `Show more (${left} left)`;
  }
  moreBtn.addEventListener("click", showMore);
  showMore();

  const lbItems = photos.map((p) => ({ src: p.src, caption: p.caption }));
  grid.addEventListener("click", (e) => {
    const t = e.target.closest(".thumb");
    if (t) Lightbox.open(lbItems, +t.dataset.i, t);
  });

  /* ---------- Before / After ---------- */
  const ba = document.querySelector(".ba");
  const beforeImg = ba.querySelector(".ba-before");
  const afterImg = ba.querySelector(".ba-after");
  const range = ba.querySelector(".ba-range");
  const pairsWrap = document.querySelector(".ba-pairs");
  ba.dataset.wm = window.PORTFOLIO.watermark || "";
  const pairs = isDrone ? (window[sub.pairs] || []) : showSubCards ? [] : (cat.beforeAfter || []);

  const setPos = (v) => ba.style.setProperty("--pos", v + "%");
  range.addEventListener("input", () => setPos(range.value));

  function loadPair(i) {
    const p = pairs[i];
    afterImg.src = p.after;
    beforeImg.src = p.before || p.after;
    beforeImg.classList.toggle("fake", !p.before); // placeholder "before" = desaturated
    [afterImg, beforeImg].forEach((im) => { im.classList.remove("ba-swap"); void im.offsetWidth; im.classList.add("ba-swap"); });
    pairsWrap.querySelectorAll("button").forEach((b, j) => b.classList.toggle("active", j === i));
    sweep();
  }

  // Small intro sweep so people notice it's draggable
  function sweep() {
    const keys = [50, 72, 30, 50];
    let k = 0;
    const tick = () => {
      if (k >= keys.length) return;
      range.value = keys[k]; setPos(keys[k]); k++;
      setTimeout(tick, 420);
    };
    ba.querySelectorAll(".ba-before, .ba-handle").forEach((el) => (el.style.transition = "clip-path .45s ease, left .45s ease"));
    tick();
    setTimeout(() => ba.querySelectorAll(".ba-before, .ba-handle").forEach((el) => (el.style.transition = "")), 1800);
  }

  if (pairs.length) {
    pairsWrap.innerHTML = pairs
      .map((p, i) => `<button type="button" aria-label="Comparison ${i + 1}"><img src="${p.thumb || p.after}" alt=""></button>`)
      .join("");
    pairsWrap.querySelectorAll("button").forEach((b, i) => b.addEventListener("click", () => loadPair(i)));
    if (pairs.length < 2) pairsWrap.style.display = "none";
    loadPair(0);
  } else {
    document.querySelector(".ba-col").remove();
    document.querySelector(".gallery-layout").classList.add("no-ba");
  }
})();
