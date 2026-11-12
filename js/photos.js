/* =========================================================
   PHOTOS LOBBY — category carousel (left / right)
   - Hover a card: it slides to the centre, scales up, its name shows below,
     and the page background fades to a random photo of that category.
   - Arrows / keyboard / swipe / trackpad: rotate left & right.
   - Click: opens that category's gallery.
   On touch screens: first tap brings a card to the centre, second tap opens it.
   ========================================================= */
(function () {
  const cats = window.PORTFOLIO.categories;
  const n = cats.length;
  const stage = document.querySelector(".stage");
  const label = document.querySelector(".cat-label span");
  const dotsWrap = document.querySelector(".dots");
  const layers = [...document.querySelectorAll(".lobby-bg .layer")];
  const canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  let active = Math.min(window.PORTFOLIO.lobbyStartIndex || 0, n - 1);
  let current = -1;        // category whose name/background is showing
  let layerIdx = 0;
  let bgToken = 0;
  const lastPhoto = {};

  /* ---------- Build cards + dots ---------- */
  const cards = cats.map((c, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "cat-card";
    b.setAttribute("aria-label", `Open ${c.name} gallery`);
    b.innerHTML = `<img src="${c.cover}" alt="" draggable="false"><span class="cat-num">${String(i + 1).padStart(2, "0")}</span>`;
    b.addEventListener("focus", () => show(i));
    b.addEventListener("click", () => {
      if (swiped) return;
      if (!canHover && i !== active) return setActive(i);
      launch(i);
    });
    stage.appendChild(b);
    return b;
  });

  const dots = cats.map((c, i) => {
    const d = document.createElement("button");
    d.type = "button";
    d.setAttribute("aria-label", c.name);
    d.addEventListener("click", () => setActive(i));
    dotsWrap.appendChild(d);
    return d;
  });

  /* ---------- Layout ---------- */
  function rel(i) {
    let o = (i - active) % n;
    if (o > n / 2) o -= n;
    if (o < -n / 2) o += n;
    return o;
  }
  function layout() {
    cards.forEach((c, i) => {
      const next = rel(i);
      const prev = c.dataset.pos === undefined ? next : +c.dataset.pos;
      // A card wrapping from one edge to the other fades out/in instead of flying across
      if (Math.abs(next - prev) > 2) {
        c.style.transition = "none";
        c.style.opacity = "0";
        c.dataset.pos = next;
        void c.offsetWidth;
        c.style.transition = "";
        setTimeout(() => (c.style.opacity = ""), 260);
      } else {
        c.dataset.pos = next;
      }
    });
    dots.forEach((d, i) => d.classList.toggle("active", i === active));
  }
  function setActive(i, keepHover = false, bgAlreadyShown = false) {
    active = (i + n) % n;
    cards.forEach((c, j) => c.classList.toggle("is-hover", keepHover && j === active));
    lockUntil = performance.now() + 650; // let the slide finish before reacting to hover again
    layout();
    show(active, !(bgAlreadyShown && current === active));
  }

  /* ---------- Hover / show ---------- */
  function hover(i) {
    cards.forEach((c, j) => c.classList.toggle("is-hover", j === i));
    show(i, true);
  }
  function show(i, withBg = true) {
    if (i !== current) {
      current = i;
      label.textContent = cats[i].name;
      label.classList.remove("in");
      void label.offsetWidth;
      label.classList.add("in");
    }
    if (withBg) setBg(i);
  }

  /* ---------- Hover → slide to centre (desktop) ---------- */
  // A short dwell + lock stops cards sliding under the cursor from chain-triggering.
  let lockUntil = 0, dwellTimer = null, dwellCard = -1;
  stage.addEventListener("mousemove", (e) => {
    if (!canHover) return;
    const card = e.target.closest(".cat-card");
    const i = card ? cards.indexOf(card) : -1;
    if (i === -1) { clearTimeout(dwellTimer); dwellCard = -1; return; }
    if (performance.now() < lockUntil) return;
    if (i === active) {
      if (!card.classList.contains("is-hover")) hover(i);
      return;
    }
    if (i === dwellCard) return;
    dwellCard = i;
    if (i !== current) show(i, true); // background + name change right away, in sync with the hover
    clearTimeout(dwellTimer);
    dwellTimer = setTimeout(() => { dwellCard = -1; setActive(i, true, true); }, 140);
  });
  stage.addEventListener("mouseleave", () => {
    clearTimeout(dwellTimer); dwellCard = -1;
    cards.forEach((c) => c.classList.remove("is-hover"));
  });

  /* ---------- Random background photo ---------- */
  // Each category always has one random photo already downloaded and waiting,
  // so the background swaps the instant you hover — no download delay.
  const ready = {};     // category index → { src, loaded }
  function queueNext(i) {
    const photos = cats[i].photos;
    if (!photos.length) return;
    let src;
    do { src = photos[Math.floor(Math.random() * photos.length)].src; }
    while (photos.length > 1 && src === lastPhoto[i]);
    const entry = { src, loaded: false };
    const img = new Image();
    img.onload = () => (entry.loaded = true);
    img.src = src;
    ready[i] = entry;
  }

  function paint(src) {
    const next = layers[(layerIdx + 1) % 2];
    const prev = layers[layerIdx];
    next.style.backgroundImage = `url("${src}")`;
    next.classList.add("show");
    prev.classList.remove("show");
    layerIdx = (layerIdx + 1) % 2;
    document.body.classList.add("has-bg");
  }

  function setBg(i) {
    const entry = ready[i];
    if (!entry) return;
    const token = ++bgToken;
    lastPhoto[i] = entry.src;
    if (entry.loaded) paint(entry.src);
    else { // first hover before the preload finished: show it as soon as it lands
      const img = new Image();
      img.onload = () => { if (token === bgToken) paint(entry.src); };
      img.src = entry.src;
    }
    queueNext(i); // get the next random photo ready for this category
  }

  /* ---------- Open a category ---------- */
  function launch(i) {
    cards[i].classList.add("is-launch");
    navigateTo(`gallery.html?cat=${encodeURIComponent(cats[i].slug)}`);
  }

  /* ---------- Controls: arrows, keys, swipe, trackpad ---------- */
  document.querySelector(".prev").addEventListener("click", () => setActive(active - 1));
  document.querySelector(".next").addEventListener("click", () => setActive(active + 1));
  document.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") setActive(active - 1);
    if (e.key === "ArrowRight") setActive(active + 1);
  });

  let startX = null, swiped = false;
  stage.addEventListener("touchstart", (e) => { startX = e.touches[0].clientX; swiped = false; }, { passive: true });
  stage.addEventListener("touchend", (e) => {
    if (startX === null) return;
    const dx = e.changedTouches[0].clientX - startX;
    if (Math.abs(dx) > 40) {
      swiped = true;
      setActive(active + (dx < 0 ? 1 : -1));
      setTimeout(() => (swiped = false), 350);
    }
    startX = null;
  });

  let wheelLock = false;
  stage.addEventListener("wheel", (e) => {
    if (Math.abs(e.deltaX) < 25 || Math.abs(e.deltaX) < Math.abs(e.deltaY)) return;
    e.preventDefault();
    if (wheelLock) return;
    wheelLock = true;
    setActive(active + (e.deltaX > 0 ? 1 : -1));
    setTimeout(() => (wheelLock = false), 600);
  }, { passive: false });

  /* ---------- Init ---------- */
  cats.forEach((_, i) => queueNext(i)); // preload one background per category
  if (window.prefetch) prefetch(new URL("gallery.html", location.href).href);
  layout();
  show(active, false); // name shows; background appears on first hover / move
  if (!canHover) document.querySelector(".lobby-hint").textContent = "Swipe to browse · Tap the centre card to open";
})();
