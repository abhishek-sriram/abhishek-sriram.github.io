import { duration } from "../core/motion.config.js";
import { prefersReducedMotion } from "../core/motion.js";
import { attachTilt } from "../core/tilt.js";
import { initHeroCopy } from "./hero/copy.js";
import { initHeroQuery } from "./hero/query.js";

const idleField = {
  retrieve() {},
  reset() {},
  frameMs() {
    return { n: 0, median: 0, p95: 0, max: 0, count: 0, mode: "none", draws: 0 };
  },
  releaseIntro() {},
  dispose() {},
};

const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");

function settleEase(amount) {
  return amount >= 1 ? 1 : 1 - 2 ** (-10 * amount);
}

function initHeroProof(section, { reduced }) {
  const items = [...section.querySelectorAll(".hero-proof > li")];
  if (!items.length) return;

  items.forEach((item, index) => {
    item.style.setProperty("--proof-i", String(index));
  });

  if (!reduced && finePointer.matches) {
    items.forEach((item) => {
      const link = item.querySelector(".hero-proof-link");
      if (link) attachTilt(link, { max: 7, shadowBase: 3, shadowReach: 4 });
    });
  }

  if (reduced) {
    items.forEach((item) => item.classList.add("is-proof-live"));
    return;
  }

  function countUp(node) {
    const target = Number(node.dataset.count);
    const decimals = Number(node.dataset.decimals || 0);
    const suffix = node.dataset.suffix || "";
    const started = performance.now();
    node.textContent = `${(0).toFixed(decimals)}${suffix}`;
    function tick(now) {
      const progress = Math.min(1, (now - started) / (duration.count * 1000));
      const value = target * settleEase(progress);
      node.textContent = `${(progress >= 1 ? target : value).toFixed(decimals)}${suffix}`;
      if (progress < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  function playItem(item) {
    if (item.classList.contains("is-proof-live")) return;
    item.classList.add("is-proof-live");
    const counter = item.querySelector("[data-count]");
    if (counter) countUp(counter);
  }

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        observer.unobserve(entry.target);
        const delayMs = Number(entry.target.style.getPropertyValue("--proof-i") || 0) * 90;
        window.setTimeout(() => playItem(entry.target), delayMs);
      }
    },
    { threshold: 0.45, rootMargin: "0px 0px -6% 0px" },
  );
  items.forEach((item) => observer.observe(item));
}

function initHeroSurface(section, { reduced }) {
  const panel = section.querySelector(".hero-query-panel");
  const chips = section.querySelectorAll(".hero-chip");

  chips.forEach((chip, index) => {
    chip.style.setProperty("--chip-i", String(index));
  });

  if (reduced) {
    panel?.classList.add("is-in");
    return;
  }

  if (panel) {
    panel.classList.add("hero-rise", "hero-rise-fade");
    window.setTimeout(() => panel.classList.add("is-in"), 120);
  }
}

export function initHero(index) {
  const section = document.querySelector(".hero");
  if (!section || !index?.length) return idleField;
  const reduced = prefersReducedMotion();
  initHeroCopy(section, { reduced });
  globalThis.__heroFrameMs = () => idleField.frameMs();
  initHeroQuery(section, index, idleField, { reduced });
  initHeroProof(section, { reduced });
  initHeroSurface(section, { reduced });
  return idleField;
}
