import { onArrive } from "./arrive.js";
import { duration, ease } from "./motion.config.js";
import { prefersReducedMotion } from "./motion.js";
import { qualityTier } from "./quality.js";

const PLAN = [
  "systems-title",
  "experience-title",
  "projects-title",
  "toolkit-title",
  "about-title",
  "credentials-title",
  "contact-title",
];

function fadeIn(title) {
  const reduced = prefersReducedMotion() || qualityTier() === "low";
  if (reduced) {
    title.style.opacity = "1";
    return;
  }
  title.style.opacity = "0";
  title.style.transform = "translate3d(0, 0.4rem, 0)";
  onArrive(title.closest("section") || title, "top 78%", () => {
    if (window.gsap) {
      window.gsap.to(title, {
        opacity: 1,
        y: 0,
        duration: duration.titleIn,
        ease: ease.settle,
        overwrite: true,
      });
      return;
    }
    title.animate(
      [
        { opacity: 0, transform: "translate3d(0, 0.4rem, 0)" },
        { opacity: 1, transform: "translate3d(0, 0, 0)" },
      ],
      { duration: duration.titleIn * 1000, easing: "cubic-bezier(.2,.9,.1,1)", fill: "forwards" },
    );
  });
}

export function initTitles() {
  for (const id of PLAN) {
    const title = document.getElementById(id);
    if (!title) continue;
    fadeIn(title);
  }
}
