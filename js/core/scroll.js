import { prefersReducedMotion } from "./motion.js";

function anchorOffset() {
  const mast = document.querySelector(".mast");
  const height = mast ? mast.getBoundingClientRect().height : 0;
  return -Math.ceil(height + 12);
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
    const top = window.scrollY + target.getBoundingClientRect().top + anchorOffset();
    const root = document.documentElement;
    const previous = root.style.scrollBehavior;
    root.style.scrollBehavior = "auto";
    window.scrollTo({ top: Math.max(0, top), left: 0, behavior: "auto" });
    root.style.scrollBehavior = previous;
    window.ScrollTrigger?.update();
    return;
  }
  target.scrollIntoView({ block: "start" });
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

function setupSurfaces(gsap, ScrollTrigger) {
  gsap.registerPlugin(ScrollTrigger);
  surfaceSections().forEach((section) => {
    ScrollTrigger.create({
      trigger: section,
      start: "top center",
      end: "bottom center",
      onToggle(self) {
        if (self.isActive) activate(section);
      },
    });
  });
  ScrollTrigger.refresh();
  const mid = window.innerHeight / 2;
  const current = surfaceSections().find((section) => {
    const rect = section.getBoundingClientRect();
    return rect.top <= mid && rect.bottom > mid;
  });
  if (current) activate(current);
  document.fonts?.ready?.then(() => ScrollTrigger.refresh());
}

export function initScroll() {
  const reduced = prefersReducedMotion();
  const gsap = window.gsap;
  const ScrollTrigger = window.ScrollTrigger;

  if (reduced) {
    document.documentElement.style.scrollBehavior = "auto";
  }

  if (gsap && ScrollTrigger) setupSurfaces(gsap, ScrollTrigger);

  document.addEventListener("click", onAnchorClick);
  window.addEventListener("popstate", () => {
    const target = elementFromHash(location.hash);
    if (target) scrollToTarget(target);
  });

  const opening = elementFromHash(location.hash);
  if (opening) requestAnimationFrame(() => scrollToTarget(opening));
}
