import { prefersReducedMotion } from "./motion.js";

/**
 * Shared motion foundation (Phase 3).
 *
 * initReveal(): any element with [data-reveal] gets .is-in once it enters the
 * viewport. base.css animates opacity and transform only. Under reduced motion
 * everything is shown at once. No scroll listeners, no scroll-jacking.
 *
 * whileVisible(el, start, stop): run an animation loop only while `el` is on
 * screen and the tab is visible. Section loops in Phase 4 use this.
 */
export function initReveal(root = document) {
  const nodes = [...root.querySelectorAll("[data-reveal]:not(.is-in)")];
  if (!nodes.length) return () => {};
  if (prefersReducedMotion() || !("IntersectionObserver" in window)) {
    nodes.forEach((node) => node.classList.add("is-in"));
    return () => {};
  }
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add("is-in");
        observer.unobserve(entry.target);
      }
    },
    { threshold: 0.12, rootMargin: "0px 0px -6% 0px" },
  );
  nodes.forEach((node) => observer.observe(node));
  return () => observer.disconnect();
}

export function whileVisible(element, start, stop) {
  if (!element) return () => {};
  let onScreen = false;
  let running = false;
  const sync = () => {
    const want = onScreen && !document.hidden;
    if (want === running) return;
    running = want;
    if (want) start();
    else stop();
  };
  const observer = new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    sync();
  });
  observer.observe(element);
  document.addEventListener("visibilitychange", sync);
  return () => {
    observer.disconnect();
    document.removeEventListener("visibilitychange", sync);
    if (running) stop();
    running = false;
  };
}
