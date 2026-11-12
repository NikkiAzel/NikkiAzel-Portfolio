# Portfolio website

Open `index.html` in a browser. No build step is needed.

Pages: index (Home), about, multimedia, photos (category lobby), gallery (one page for every category, `gallery.html?cat=real-estate`).

## Adding your own work
Edit **js/data.js** only. It holds every category, photo, before/after pair and multimedia project.
The current images are random placeholders from picsum.photos.

## Files
- css/style.css: all styles and animations
- js/main.js: page transitions, mobile menu, scroll reveal, lightbox
- js/photos.js: category carousel (hover, random background, left/right)
- js/gallery.js: photo grid and before/after slider
- js/multimedia.js: the three multimedia sections (Studio Arts, Graphic Design, Videos)

## Design notes (v4)
- **Logo / favicon:** placeholder at images/logo.svg. Replace that file with your own logo and it updates the header logo and the browser-tab icon together.
- **Watermark text:** `watermark` at the top of js/data.js.
- **Photo shapes:** the gallery keeps each photo's real shape. Give each photo `w` and `h` (e.g. 3 and 2 for landscape, 2 and 3 for portrait) in js/data.js.
- **Intro screen:** plays once per browser session. To see it again, open the site in a new tab or window.

## Your photos (v6)
- Processed photos live in images/<category>/ (large, max 2000px) and images/<category>/thumbs/ (gallery size, 720px).
- The photo list is js/photos-data.js. Delete a line to remove a photo, or move lines to reorder them.
- Lobby card covers are images/<category>/cover.jpg (a tall crop).
- Studio Arts: s-18, s-19 and s-20 are tagged "Painting" and the rest "Sculpture". Add `title: "..."` to an entry in photos-data.js to name a piece.
- Profile still uses placeholders (no profile folder yet).
- Real Estate before/after is hidden until you send matched before/after pairs.
