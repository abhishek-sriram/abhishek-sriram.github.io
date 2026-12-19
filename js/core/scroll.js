import { prefersReducedMotion } from "./motion.js";

function anchorOffset(target) {
  const mast = document.querySelector(".mast");
  const height = mast ? mast.getBoundingClientRect().height : 0;
  // Sections meet the nav edge (matches their CSS scroll-margin); other anchors keep 12px of air.
  const gap = target?.matches?.("main > section[id]") ? 0 : 12;
  return -Math.ceil(height + gap);
}

export function focusDestination(target) {
  const labelledby = target.getAttribute("aria-labelledby");
  const node = (labelledby && document.getElementById(labelledby)) || target;
  if (!node.matches("a, button, input, textarea, select") && !node.hasAttribute("tabindex")) {
    node.setAttribute("tabindex", "-1");
  }
  node.focus({ preventScroll: true });
}

export function scrollToTarget(target, { immediate = false } = {}) {
  if (immediate) {
    const top = window.scrollY + target.getBoundingClientRect().top + anchorOffset(target);
    const root = document.documentElement;
    const previous = root.style.scrollBehavior;
    root.style.scrollBehavior = "auto";
    window.scrollTo({ top: Math.max(0, top), left: 0, behavior: "auto" });
    root.style.scrollBehavior = previous;
    return;
  }
  target.scrollIntoView({ block: "start" });
}

/* Keep an opening deep link on target while late content changes the page height.
   Stops after `ms`, or as soon as the reader scrolls themselves. */
export function settleOnTarget(target, ms = 2500) {
  if (!target || !("ResizeObserver" in window)) return;
  let user = false;
  const stopUser = () => {
    user = true;
  };
  const opts = { passive: true, once: true };
  window.addEventListener("wheel", stopUser, opts);
  window.addEventListener("touchstart", stopUser, opts);
  window.addEventListener("keydown", stopUser, opts);
  const observer = new ResizeObserver(() => {
    if (!user) scrollToTarget(target, { immediate: true });
  });
  observer.observe(document.body);
  setTimeout(() => observer.disconnect(), ms);
}

/* #systems/<node> is a workbench deep link, not a CSS id. */
export function elementFromHash(hash) {
  if (!hash || hash === "#") return null;
  let id = hash.slice(1);
  try {
    id = decodeURIComponent(id);
  } catch {
    return null;
  }
  if (id.startsWith("systems/")) return null;
  if (!/^[A-Za-z][\w:-]*$/.test(id)) return null;
  return document.getElementById(id);
}

function onAnchorClick(event) {
  if (event.defaultPrevented || event.button !== 0) return;
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const link = event.target.closest?.("a[href^='#']");
  if (!link) return;
  const href = link.getAttribute("href");
  if (!href || href === "#") return;
  const target = elementFromHash(href);
  if (!target) return;
  event.preventDefault();
  if (location.hash !== href) history.pushState(null, "", href);
  scrollToTarget(target);
  focusDestination(target);
}

let primed = false;

function activate(section) {
  const surface = section.dataset.surface;
  if (!surface) return;
  const root = document.documentElement;
  const changed = root.dataset.surface !== surface;
  if (!primed || changed) {
    if (!primed) root.classList.add("surface-immediate");
    root.dataset.surface = surface;
    document.body.dataset.surface = surface;
    if (!primed) {
      requestAnimationFrame(() => {
        requestAnimationFrame(() => root.classList.remove("surface-immediate"));
      });
    }
  }
  primed = true;
}

function surfaceSections() {
  return [...document.querySelectorAll("section[data-surface], footer[data-surface]")];
}

/* The section under the viewport's centre line sets the page surface. */
function setupSurfaces() {
  const sections = surfaceSections();
  if (!sections.length) return;
  const mid = window.innerHeight / 2;
  const current = sections.find((section) => {
    const rect = section.getBoundingClientRect();
    return rect.top <= mid && rect.bottom > mid;
  });
  if (current) activate(current);
  if (!("IntersectionObserver" in window)) return;
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) if (entry.isIntersecting) activate(entry.target);
    },
    { rootMargin: "-50% 0px -50% 0px" },
  );
  sections.forEach((section) => observer.observe(section));
}

export function initScroll() {
  const reduced = prefersReducedMotion();
  if (reduced) {
    document.documentElement.style.scrollBehavior = "auto";
  }

  setupSurfaces();

  document.addEventListener("click", onAnchorClick);
  window.addEventListener("popstate", () => {
    const target = elementFromHash(location.hash);
    if (target) scrollToTarget(target);
  });

  const opening = elementFromHash(location.hash);
  if (opening) {
    requestAnimationFrame(() => scrollToTarget(opening, { immediate: true }));
    settleOnTarget(opening);
  }
}
