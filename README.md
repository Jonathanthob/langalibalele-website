# Langalibalele Commuter Services: landing page

A one-page website for Langalibalele Commuter Services (LCS), a bus hire and commuter company in Pretoria and Soshanguve. Built by Yonatech.

It's a static site (plain HTML, CSS and JavaScript) with no build step.

```
index.html            the page
assets/css/styles.css styles
assets/js/main.js     interactions: quote form, menu, scroll effects
assets/img/           LCS photos and logo
assets/img/stock/     Unsplash stock photos (credits in CREDITS.txt)
```

## Live preview

https://jonathanthob.github.io/langalibalele-website/ (GitHub Pages, updates on every push to `main`).

## Preview locally

```
python3 -m http.server 8000
```

Then open http://localhost:8000/.

## Editing

When you change the CSS or JS, update the `?v=` tag on the two links in `index.html` so browsers load the new files.

The "How it works" film is not a video file. It is drawn in HTML and SVG inside `.film-stage` in `index.html`, styled in the "How it works" part of `styles.css`, and played by the timeline in `main.js` (search for "explainer film"). Each cue gives a start time and a length in seconds. To inspect a moment, open the browser console and run `lcsFilm.seek(12)` (pauses on second 12), then `lcsFilm.play()`.

The coach in the film comes from the supplied LCS bus image (`assets/img/file_0000000018a89211a4ed6bb358c5e7bd.png`, not loaded by the page). It was cut into `lcs-bus-1200.webp` and `lcs-bus-640.webp`, plus two wheel discs, `lcs-bus-wheel-rear.webp` and `lcs-bus-wheel-front.webp`, that turn as the bus drives. If the bus image changes, those four files need to be made again.

## Before launch

- Remove the `noindex` robots tag from `index.html`. It keeps the preview out of search results.
- Confirm the phone number, email address and physical address with LCS.
- Get the PUTCO logo file from LCS, with permission to use it.
- Replace the stock photos with LCS's own photos when they're available.
