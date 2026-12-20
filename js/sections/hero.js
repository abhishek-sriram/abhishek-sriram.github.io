/* Phase 6: Hero. Static, readable markup first (index.html); this module adds:
   - the capability index tabs (roving tabindex, arrows / Home / End, automatic activation);
   - the SVG capability model (figure.js), mounted after first paint on idle;
   - the existing roles-and-projects search (query.js), whose matches light index tabs and model nodes.
   No count-ups, no word splitting, no tilt (HANDOFF.v2 §0.11). */
import { capabilities, confirmed } from "../data/content.js";
import { prefersReducedMotion } from "../core/motion.js";
import { initHeroQuery } from "./hero/query.js";

const liveCaps = confirmed(capabilities);

function idle(fn) {
  if ("requestIdleCallback" in window) window.requestIdleCallback(fn, { timeout: 600 });
  else window.setTimeout(fn, 200);
}

function initIndex(section, onSelect) {
  const tablist = section.querySelector(".hero-tabs");
  const tabs = tablist ? [...tablist.querySelectorAll('[role="tab"]')] : [];
  if (!tabs.length) return null;
  const panels = tabs.map((tab) => document.getElementById(tab.getAttribute("aria-controls")));
  let current = Math.max(0, tabs.findIndex((tab) => tab.getAttribute("aria-selected") === "true"));

  function select(index, { focus = false, fromFigure = false } = {}) {
    current = (index + tabs.length) % tabs.length;
    tabs.forEach((tab, i) => {
      const on = i === current;
      tab.setAttribute("aria-selected", on ? "true" : "false");
      tab.tabIndex = on ? 0 : -1;
      if (panels[i]) panels[i].hidden = !on;
    });
    if (focus) tabs[current].focus();
    onSelect?.(current, { fromFigure });
  }

  tabs.forEach((tab, i) => {
    tab.addEventListener("click", () => select(i));
    tab.addEventListener("keydown", (event) => {
      const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
      let next = null;
      if (step) next = i + step;
      else if (event.key === "Home") next = 0;
      else if (event.key === "End") next = tabs.length - 1;
      if (next === null) return;
      event.preventDefault();
      select(next, { focus: true });
    });
  });

  return {
    select,
    current: () => current,
    light(indices) {
      const set = new Set(indices);
      tablist.classList.toggle("is-filtered", set.size > 0);
      tabs.forEach((tab, i) => tab.classList.toggle("is-match", set.has(i)));
    },
  };
}

export function initHero(queryIndex) {
  const section = document.getElementById("hero");
  if (!section) return null;
  const reduced = prefersReducedMotion();
  let figure = null;

  const index = initIndex(section, (i, { fromFigure } = {}) => {
    figure?.select(i);
    if (section.classList.contains("is-querying") && !fromFigure) {
      // Choosing an area leaves search mode so its description shows.
      const reset = section.querySelector(".hero-reset");
      const focused = document.activeElement;
      reset?.click();
      if (focused instanceof HTMLElement) focused.focus();
    }
  });

  /* The search lights the areas whose tags match the ranked roles and projects. */
  const deck = {
    retrieve(tags = []) {
      const set = new Set(tags.map((t) => String(t).toLowerCase()));
      const hits = liveCaps.flatMap((cap, i) => (cap.tags.some((t) => set.has(t)) ? [i] : []));
      index?.light(hits);
      figure?.light(hits);
    },
    reset() {
      index?.light([]);
      figure?.light([]);
    },
  };
  if (queryIndex?.length) initHeroQuery(section, queryIndex, deck, { reduced });

  const host = section.querySelector(".hero-model");
  if (host && !host.classList.contains("hero-stack")) {
    idle(async () => {
      const { mountHeroFigure } = await import("./hero/figure.js");
      figure = mountHeroFigure(host, {
        labels: liveCaps.map((cap) => cap.label),
        selected: index ? index.current() : 0,
        onPick: (i) => index?.select(i, { fromFigure: true }),
      });
      globalThis.__heroFigure = figure; // test hook
    });
  }

  section.classList.add("is-ready");
  return {
    releaseIntro() {},
    dispose() {
      figure?.dispose();
    },
  };
}
