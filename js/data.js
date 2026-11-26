/* =========================================================
   PORTFOLIO DATA
   ---------------------------------------------------------
   This is the only file you need to edit to add your work.
   Right now every image is a PLACEHOLDER from picsum.photos
   (random photos, not real category matches).

   To use your own photos:
   1. Put them in a folder, e.g.  images/real-estate/01.jpg
   2. Replace the placeholder lists below with real paths:
        photos: [
          { src: "images/real-estate/01.jpg",
            thumb: "images/real-estate/01-thumb.jpg",
            caption: "Living room, Makati condo" },
          ...
        ]
   3. For before/after pairs:
        beforeAfter: [
          { before: "images/real-estate/ba1-before.jpg",
            after:  "images/real-estate/ba1-after.jpg" }
        ]
   ========================================================= */

(function () {
  // Placeholder helper. The seed keeps the same image across sizes.
  const ph = (seed, w, h) => `https://picsum.photos/seed/${seed}/${w}/${h}`;

  // Placeholder photos in mixed shapes (landscape, portrait, square) so the
  // masonry gallery shows each photo uncropped. For your own photos, add
  // w and h (the photo's pixel width/height, or just its ratio like 3 and 2)
  // so the layout can reserve the right space while it loads.
  const shapes = [[3, 2], [2, 3], [4, 5], [1, 1], [3, 4], [16, 9], [4, 3], [2, 3]];
  const placeholderPhotos = (slug, name, count = 16, allLandscape = false) =>
    Array.from({ length: count }, (_, i) => {
      const [w, h] = allLandscape ? [3, 2] : shapes[i % shapes.length];
      return {
        src: ph(`${slug}-${i + 1}`, 1600, Math.round((1600 * h) / w)),
        thumb: ph(`${slug}-${i + 1}`, 600, Math.round((600 * h) / w)),
        w, h,
        caption: `${name} — ${String(i + 1).padStart(2, "0")}`,
      };
    });

  // before: null → the site fakes a "before" by desaturating the after image.
  const placeholderPairs = (slug, count = 3) =>
    Array.from({ length: count }, (_, i) => ({
      before: null,
      after: ph(`${slug}-ba-${i + 1}`, 1600, 1067),
    }));

  // Your real photos come from js/gallery-data.js (window.GALLERY_PHOTOS).
  const REAL = window.GALLERY_PHOTOS || {};
  const MM = window.MULTIMEDIA_PHOTOS || {};
  // Studio artwork names and years, in the same order as the photos.
  const STUDIO_TITLES = [["Mastermind", "2017"], ["Venom of Fear", "2017"], ["Shut-gun", "2017"], ["Ouroboros", "2016"], ["Jormungand", "2016"], ["Moon Eater", "2016"], ["Hydralisk", "2020"], ["Ages of Time", "2017"], ["Silence", "2016"], ["Tower", "2015"], ["Knight of Stone", "2015"], ["Halberd Knight", "2024"], ["Chest of Insight", "2015"], ["Durc the Orc", "2015"], ["Executioner Mask", "2015"], ["Gas Mask", "2014"], ["Steampunk Hat", "2014"], ["Fruits", "2014"], ["Beauty of Flowers", "2014"], ["Nature's Call", "2014"], ["Tuji Bunny", "2025"], ["Shooky", "2026"], ["Tata", "2025"], ["Cooky", "2025"], ["Chimmy", "2025"], ["Hornet", "2025"], ["Mudrock", "2025"], ["Koya", "2025"], ["Dodoco", "2025"], ["Mang", "2025"]];

  // layout: "grid"    = even 3:2 tiles (best when every photo is landscape)
  //         "masonry" = columns that keep each photo's own shape (mixed portrait/landscape)
  const make = (slug, name, blurb, layout = "masonry", withBeforeAfter = false) => {
    const real = REAL[slug] || [];
    const hasReal = real.length > 0;
    return {
      slug, name, blurb, layout,
      // Cover for the Photos lobby card (still a placeholder — swap in a real cover later).
      cover: `images/cards/${slug}.webp`,
      photos: hasReal ? real : placeholderPhotos(slug, name, 16, layout === "grid"),
      // Before/after pairs, e.g. { before: "images/real-estate/ba/kitchen-before.jpg", after: "images/real-estate/ba/kitchen-after.jpg" }
      // Empty list = no slider (gallery is centred). Placeholders only show for categories without real photos.
      beforeAfter: withBeforeAfter && !hasReal ? placeholderPairs(slug) : [],
    };
  };

  window.PORTFOLIO = {
    // Optional watermark over enlarged photos and the before/after slider.
    // Empty = no watermark. Put text back (e.g. "© NIKKI ANDAYA") to turn it on again.
    watermark: "",

    // Order here = order in the Photos lobby carousel.
    categories: [
      make("automotive", "Automotive", "Reflections, paint and motion — cars made to look their best.", "grid"),
      make("real-estate", "Real Estate", "Bright, true-to-life interiors and exteriors that help listings sell.", "grid", true),
      make("food", "Food", "Colour-rich, appetising edits for menus, socials and brands.", "grid"),
      make("wedding", "Wedding", "Soft, timeless tones for the moments that matter most.", "grid"),
      make("profile", "Profile", "Clean, natural retouching for headshots and personal brands.", "grid"),
    ],

    // Real Estate opens on 3 sub-categories first (cards are 3:2, in images/cards/).
    realEstateSubs: [
      { id: "interior", name: "Interiors", cover: "images/cards/re-interior.webp" },
      { id: "exterior", name: "Exteriors", cover: "images/cards/re-exterior.webp" },
      { id: "drone", name: "Drone Shots", cover: "images/cards/re-drone.webp", pairs: "DRONE_PAIRS" },
      { id: "comparison", name: "Before & After", cover: "images/cards/re-comparison.webp", pairs: "COMPARE_PAIRS" },
    ],

    // Which category sits in the middle of the lobby on page load (index above).
    lobbyStartIndex: 1,

    // MULTIMEDIA — three sections.
    // Each item: title, tag (small label), thumb (grid image), src (large image in viewer).
    // Videos: set `embed` to a YouTube/Vimeo embed URL, e.g.
    //   "https://www.youtube.com/embed/VIDEO_ID"  or  "https://player.vimeo.com/video/VIDEO_ID"
    // Leave embed "" to just show the thumbnail.
    multimedia: [
      {
        id: "studio-arts",
        title: "Studio Arts",
        subtitle: "Sculptures & Paintings",
        layout: "tiles",
        // Your studio photos (js/gallery-data.js). Rename titles / set tags here if you like.
        items: (MM["studio-arts"] || []).map((p, i) => ({
          title: (STUDIO_TITLES[i] || [`Studio Work ${i + 1}`])[0], tag: (STUDIO_TITLES[i] || ["", ""])[1],
          thumb: p.thumb, src: p.src, w: p.w, h: p.h,
        })),
      },
      {
        id: "graphic-design",
        title: "Graphic Design",
        subtitle: "Branding, posters & social media",
        layout: "masonry", // keeps each design's own shape
        // w / h = the design's shape (e.g. 4 and 5 for a 4:5 poster). Helps the layout reserve space while loading.
        // Your graphic design images (js/gallery-data.js).
        items: (MM["graphic-design"] || []).map((p, i) => ({
          title: "", tag: "", // no names shown for graphics
          thumb: p.thumb, src: p.src, w: p.w, h: p.h,
        })),
      },
      {
        id: "videos",
        title: "Videos",
        subtitle: "Edits, reels & motion",
        layout: "wide",
        // Clicking a video opens its Google Drive link in a new tab.
        items: [
          { title: "Lanog Katipanan: Tunay na Diwa ng Pasko", tag: "Music video · 2023", thumb: "images/videos/v-1.webp",
            link: "https://drive.google.com/file/d/1xUOENY7twR0dfjxNNxqkz6fVdhkTdD8g/view?usp=sharing",
            details: "A music video dedicated to the lives of soldiers stationed far away from their families.",
            award: "Won CMOR's Best Christmas Design for social media 2023, against 13 other CMO units." },
          { title: "Lupang Hinirang AVP", tag: "AVP · 2023", thumb: "images/videos/v-2.webp",
            link: "https://drive.google.com/file/d/1oDRqSoS8VwAId5CoLkXSmqcTboIK1iiG/view?usp=drive_link",
            details: "A competition entry for the best Lupang Hinirang video, played as the official National Anthem for CMOR and its branch units.",
            award: "Won CMOR's Best Lupang Hinirang AVP 2023." },
          { title: "Animated Wedding Monogram", tag: "Motion · 2024", thumb: "images/videos/v-3.webp",
            link: "https://drive.google.com/file/d/1WFwDFb3wuUv1blBbQgBIfewBBko9NLO8/view?usp=drive_link",
            details: "An animated wedding monogram made in After Effects." },
        ],
      },
    ],
  };
})();
