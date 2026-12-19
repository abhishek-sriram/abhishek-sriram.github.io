# Abhishek Sriram

Personal site. Static HTML, CSS, and ES modules. No build step and no npm dependencies for the site.

Live: [https://abhishek-sriram.github.io/](https://abhishek-sriram.github.io/)

## Run locally

From the repo root:

```bash
npx --yes serve -l 8080
```

Open the local URL `serve` prints. Modules use ES imports, so opening `index.html` via `file://` will not load the scripts.

## Edit

Visible copy lives in `index.html`.

System diagrams live in `js/data/systems.js` (MindPulse only). Each node needs `label`, `kind`, `status` (`confirmed` or `needs-review`), plus optional `what`, `why`, `technologies`, `inputs`, `outputs`, and `considerations`. Omit unknown fields (`null`) and mark the gap with a `TODO(owner)` comment. Only confirmed items render. Deep-link a node with `#systems/<node>`.

The hero search index lives in `js/data/index.js`. Copy each entry from `index.html`.

Toolkit names live in two places that must stay in step: the list in `index.html`, and `js/data/content.js` (`toolkitGroups` / `toolkitTools`). Each tool appears once.

Colour, type, and radius live in `css/tokens.css`. Motion durations live in `js/core/motion.config.js`.

Some section markup is generated from `js/data/content.js` and written into `index.html` between `<!-- name:start -->` and `<!-- name:end -->` markers. After changing that data, run `node tools/sections-static.mjs` (and `node tools/hero-static.mjs` for the hero). `css/critical.css` is `tokens.css`, `base.css`, `type.css` and `layout.css` joined in that order; regenerate it when any of the four change.

## Deploy

GitHub Pages serves the `main` branch from the repository root. Push to `main`, wait for the Pages build to finish, then check the live URL.
