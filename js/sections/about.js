import { prefersReducedMotion } from "../core/motion.js";
import { stageIn } from "../core/stageIn.js";

/* Phase 8: the About markup is static (tools/sections-static.mjs). This module only runs the
   principle tiles: disclosure buttons, one open at a time. Click, Enter or Space toggles a tile;
   Esc closes the open one and returns focus to its tile; arrow keys move between tiles.
   The line marks animate in CSS (no GSAP, no loops), and the region opens on a grid-rows
   transition that is skipped under reduced motion. */
const CLOSE_MS = 360;

export function initAbout() {
  const section = document.getElementById("about");
  if (!section) return;

  const tiles = [...section.querySelectorAll(".tile")];
  const panelOf = (tile) => document.getElementById(tile.getAttribute("aria-controls"));
  const timers = new WeakMap();

  function set(tile, open) {
    const panel = panelOf(tile);
    if (!panel) return;
    const wrap = tile.closest(".tile-wrap");
    clearTimeout(timers.get(panel));
    tile.setAttribute("aria-expanded", String(open));
    wrap?.classList.toggle("is-open", open);
    if (open) {
      panel.hidden = false;
      void panel.offsetHeight; // commit the closed state so the open transition runs
      panel.classList.add("is-open");
      return;
    }
    panel.classList.remove("is-open");
    if (prefersReducedMotion()) panel.hidden = true;
    else timers.set(panel, setTimeout(() => (panel.hidden = true), CLOSE_MS));
  }

  function openOnly(tile) {
    for (const other of tiles) {
      if (other !== tile && other.getAttribute("aria-expanded") === "true") set(other, false);
    }
    set(tile, true);
  }

  section.classList.add("has-tiles");
  const phone = window.matchMedia("(max-width: 719px)").matches;
  const start = phone ? tiles.find((tile) => tile.id === "principle-tile-latency") : tiles[0];
  if (start) openOnly(start);

  tiles.forEach((tile, index) => {
    tile.addEventListener("click", () => {
      if (tile.getAttribute("aria-expanded") === "true") set(tile, false);
      else openOnly(tile);
    });
    tile.addEventListener("keydown", (event) => {
      const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
      let next = null;
      if (step) next = tiles[(index + step + tiles.length) % tiles.length];
      else if (event.key === "Home") next = tiles[0];
      else if (event.key === "End") next = tiles[tiles.length - 1];
      if (!next) return;
      event.preventDefault();
      next.focus();
    });
  });

  section.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    const open = tiles.find((t) => t.getAttribute("aria-expanded") === "true");
    if (!open) return;
    const inside = open === document.activeElement || panelOf(open)?.contains(document.activeElement);
    if (!inside) return;
    set(open, false);
    open.focus();
  });

  stageIn(
    section.querySelectorAll(
      ".about-intro, .about-interests, .about-focus, .about-fact, .about-journey-title, .about-milestone, .about-optimise-head, .tile-wrap",
    ),
  );
  section.querySelectorAll("[data-stage]").forEach((node) => {
    node.style.setProperty("--stage-i", "0");
  });
}
