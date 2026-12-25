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

## Before launch

- Remove the `noindex` robots tag from `index.html`. It keeps the preview out of search results.
- Confirm the phone number, email address and physical address with LCS.
- Get the PUTCO logo file from LCS, with permission to use it.
- Replace the stock photos with LCS's own photos when they're available.
