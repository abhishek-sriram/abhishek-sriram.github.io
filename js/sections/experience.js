/* Phase 7: Experience timeline. Markup is static (tools/sections-static.mjs from content.js roles).
   - Single-open accordion (HANDOFF §4.9): opening one entry closes the others. Infobell IT starts open.
   - Each header is a real <button aria-expanded aria-controls>; panels animate grid rows 0fr→1fr and
     get `hidden` once closed, so closed content is out of the tab order and the accessibility tree.
   - #experience/<id> deep links, the intro quick index and links elsewhere on the page open an entry.
   - Reduced motion: open/close snaps (CSS) and jumps are instant. No loops, no observers left running. */
import { prefersReducedMotion } from "../core/motion.js";
import { focusDestination, scrollToTarget, settleOnTarget } from "../core/scroll.js";

const CLOSE_MS = 480;

function parseExperienceHash(hash) {
  if (!hash || hash === "#") return null;
  let raw = hash.slice(1);
  try {
    raw = decodeURIComponent(raw);
  } catch {
    return null;
  }
  const slash = /^experience\/([A-Za-z][\w-]*)$/.exec(raw);
  if (slash) return slash[1];
  const legacy = /^experience-([A-Za-z][\w-]*)$/.exec(raw);
  return legacy ? legacy[1] : null;
}

const desktopQuery = window.matchMedia("(min-width: 1024px)");

export function initExperience() {
  const section = document.getElementById("experience");
  if (!section) return;
  const entries = [...section.querySelectorAll(".role-entry[data-role]")];
  const byId = new Map(entries.map((entry) => [entry.dataset.role, entry]));
  const timers = new WeakMap();

  function desktopOpen() {
    return desktopQuery.matches;
  }

  function setOpen(entry, open) {
    const toggle = entry.querySelector(".role-toggle");
    const panel = entry.querySelector(".role-reveal");
    if (!toggle || !panel) return;
    window.clearTimeout(timers.get(panel));
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
    if (open) {
      panel.hidden = false;
      void panel.offsetHeight; // start the row transition from 0fr
      entry.classList.add("is-open");
      return;
    }
    entry.classList.remove("is-open");
    if (prefersReducedMotion()) {
      panel.hidden = true;
      return;
    }
    timers.set(
      panel,
      window.setTimeout(() => {
        if (toggle.getAttribute("aria-expanded") === "false") panel.hidden = true;
      }, CLOSE_MS),
    );
  }

  function openOnly(id) {
    for (const entry of entries) setOpen(entry, desktopOpen() || entry.dataset.role === id);
    section.querySelectorAll(".exp-jump").forEach((link) => {
      if (link.dataset.role === id) link.setAttribute("aria-current", "true");
      else link.removeAttribute("aria-current");
    });
  }

  function current() {
    return entries.find((entry) => entry.classList.contains("is-open"))?.dataset.role || null;
  }

  function goTo(id, { focus = true, push = true, immediate = prefersReducedMotion() } = {}) {
    const entry = byId.get(id);
    if (!entry) return false;
    openOnly(id);
    const href = `#experience/${id}`;
    if (push && location.hash !== href) history.pushState(null, "", href);
    const card = entry.querySelector(".role-card") || entry;
    scrollToTarget(card, { immediate });
    settleOnTarget(card);
    if (focus) focusDestination(entry.querySelector(".role-toggle") || card);
    return true;
  }

  for (const entry of entries) {
    const toggle = entry.querySelector(".role-toggle");
    toggle?.addEventListener("click", () => {
      const id = entry.dataset.role;
      if (desktopOpen()) {
        openOnly(id);
        const href = `#experience/${id}`;
        if (location.hash !== href) history.replaceState(null, "", href);
        return;
      }
      const opening = toggle.getAttribute("aria-expanded") !== "true";
      if (opening) openOnly(id);
      else {
        setOpen(entry, false);
        section.querySelectorAll(".exp-jump[aria-current]").forEach((l) => l.removeAttribute("aria-current"));
      }
      const next = opening ? `#experience/${id}` : "#experience";
      if (location.hash !== next) history.replaceState(null, "", next);
    });
  }

  /* Any in-page link to #experience/<id> (quick index, hero evidence, toolkit "Seen in") opens that entry. */
  document.addEventListener("click", (event) => {
    if (event.defaultPrevented || event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest?.("a[href^='#experience/']");
    if (!link) return;
    const id = parseExperienceHash(link.getAttribute("href"));
    if (!id || !byId.has(id)) return;
    event.preventDefault();
    goTo(id);
  });

  window.addEventListener("popstate", () => {
    const id = parseExperienceHash(location.hash);
    if (id && byId.has(id)) goTo(id, { push: false });
  });

  const initial = parseExperienceHash(location.hash);
  if (initial && byId.has(initial)) {
    goTo(initial, { push: false, immediate: true });
  } else {
    openOnly(current() || entries[0]?.dataset.role);
  }

  desktopQuery.addEventListener("change", () => {
    openOnly(parseExperienceHash(location.hash) || current() || entries[0]?.dataset.role);
  });
}
