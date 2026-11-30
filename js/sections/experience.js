import { initCards } from "../core/card3d.js";
import { duration } from "../core/motion.config.js";
import { prefersReducedMotion } from "../core/motion.js";
import { settleUnit } from "../core/settle.js";

function initCounts(section) {
  const nodes = [...section.querySelectorAll("[data-count]")];
  if (!nodes.length) return;

  function countUp(node) {
    const target = Number(node.dataset.count);
    const decimals = Number(node.dataset.decimals || 0);
    const suffix = node.dataset.suffix || "";
    const finalText = `${target.toFixed(decimals)}${suffix}`;
    const started = performance.now();
    node.textContent = `${(0).toFixed(decimals)}${suffix}`;

    function tick(now) {
      const progress = Math.min(1, (now - started) / (duration.count * 1000));
      if (prefersReducedMotion() || progress >= 1) {
        node.textContent = finalText;
        return;
      }
      node.textContent = `${(target * settleUnit(progress)).toFixed(decimals)}${suffix}`;
      requestAnimationFrame(tick);
    }

    requestAnimationFrame(tick);
  }

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        observer.unobserve(entry.target);
        countUp(entry.target);
      }
    },
    { threshold: 0.55 },
  );
  nodes.forEach((node) => observer.observe(node));
}

function initCareerBar(section) {
  const bar = section.querySelector(".career-bar");
  if (!bar) return;

  const segments = [...bar.querySelectorAll(".career-segment")];
  const bands = [...section.querySelectorAll(".experience-band")];

  function setLit(roleId, on) {
    for (const segment of segments) {
      segment.classList.toggle("is-lit", on && segment.dataset.role === roleId);
    }
    for (const band of bands) {
      band.classList.toggle("is-lit", on && band.dataset.role === roleId);
    }
  }

  for (const segment of segments) {
    const roleId = segment.dataset.role;
    segment.addEventListener("pointerenter", () => setLit(roleId, true));
    segment.addEventListener("pointerleave", () => setLit(roleId, false));
    segment.addEventListener("focus", () => setLit(roleId, true));
    segment.addEventListener("blur", () => setLit(roleId, false));
    segment.addEventListener("click", () => {
      const target = section.querySelector(`#experience-${roleId}`);
      target?.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" });
    });
  }

  for (const band of bands) {
    const roleId = band.dataset.role;
    const shelf = band.querySelector(".band-shelf");
    if (!shelf) continue;
    shelf.addEventListener("pointerenter", () => setLit(roleId, true));
    shelf.addEventListener("pointerleave", () => setLit(roleId, false));
  }
}

function initEntrances(section) {
  const bands = [...section.querySelectorAll(".experience-band[data-enter]")];
  if (!bands.length) return;

  if (prefersReducedMotion()) {
    bands.forEach((band) => band.classList.add("is-in"));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add("is-in");
        observer.unobserve(entry.target);
      }
    },
    { threshold: 0.18, rootMargin: "0px 0px -12% 0px" },
  );
  bands.forEach((band) => observer.observe(band));
}

function armThrowables(section) {
  const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  for (const slab of section.querySelectorAll(".project-slab")) {
    if (fine) slab.setAttribute("data-throwable", "");
    else slab.removeAttribute("data-throwable");
  }
}

export function initExperience() {
  const section = document.querySelector(".experience");
  if (!section) return;

  armThrowables(section);
  initCards(section);
  initCounts(section);
  initCareerBar(section);
  initEntrances(section);
}
