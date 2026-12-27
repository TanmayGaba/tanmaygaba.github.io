# tanmaygaba.github.io

Personal site with a scroll-driven 3D story: a product is assembled layer by layer
(data → insights → process → product) to show the move from business analyst to product manager.

- `index.html` – all page content (edit text here)
- `scene.js` – the Three.js scene; retime layers in `STEPS` at the top
- `style.css` – styles
- `site.js` – small extras (number counters, year)
- `paint.js` – brushes that paint the headline and section headings, and the sketch-to-shipped polaroid
- `vendor/` – Three.js r160, served locally so the site has no CDN dependency

No build step. To preview locally: `python3 -m http.server` and open http://localhost:8000
(ES modules don't load from `file://`).
