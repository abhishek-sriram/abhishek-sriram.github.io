import { shouldPlayLoad } from "../core/load.js";
import { duration } from "../core/motion.config.js";
import { prefersReducedMotion } from "../core/motion.js";
import { stageIn } from "../core/stageIn.js";
import { initHeroCopy } from "./hero/copy.js";
import { initHeroField } from "./hero/field.js";
import { initHeroQuery } from "./hero/query.js";

function settleEase(amount) {
  return amount >= 1 ? 1 : 1 - 2 ** (-10 * amount);
}

function initHeroProof(section, { reduced }) {
  const nodes = [...section.querySelectorAll("[data-count]")];
  if (!nodes.length || reduced) return;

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

  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      observer.unobserve(entry.target);
      countUp(entry.target);
    }
  }, { threshold: 0.6 });
  nodes.forEach((node) => observer.observe(node));
}

function initHeroSurface(section, { reduced }) {
  const stage = section.querySelector(".hero-stage");
  const panel = section.querySelector(".hero-query-panel");
  const proofItems = section.querySelectorAll(".hero-proof > li");
  const chips = section.querySelectorAll(".hero-chip");

  chips.forEach((chip, index) => {
    chip.style.setProperty("--chip-i", String(index));
  });

  if (reduced) {
    stage?.classList.add("is-in");
    panel?.classList.add("is-in");
    proofItems.forEach((item) => item.classList.add("is-in"));
    return;
  }

  if (stage) {
    stage.classList.add("hero-rise");
    requestAnimationFrame(() => stage.classList.add("is-in"));
  }
  if (panel) {
    panel.classList.add("hero-rise", "hero-rise-fade");
    window.setTimeout(() => panel.classList.add("is-in"), 120);
  }
  stageIn(proofItems, { rootMargin: "0px 0px -4% 0px" });
}

export function initHero(index) {
  const section = document.querySelector(".hero");
  if (!section || !index?.length) return;
  const reduced = prefersReducedMotion();
  initHeroCopy(section, { reduced });
  const field = initHeroField(section.querySelector(".hero-field"), index, {
    reduced,
    holdIntro: shouldPlayLoad(),
  });
  globalThis.__heroFrameMs = () => field.frameMs();
  initHeroQuery(section, index, field, { reduced });
  initHeroProof(section, { reduced });
  initHeroSurface(section, { reduced });
  return field;
}
