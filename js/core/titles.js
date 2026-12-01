import { onArrive } from "./arrive.js";
import { delay, duration, ease } from "./motion.config.js";
import { prefersReducedMotion } from "./motion.js";
import { qualityTier } from "./quality.js";

const PLAN = [
  { title: "systems-title", lede: ".workbench-lead" },
  { title: "experience-title", lede: null },
  { title: "projects-title", lede: ".projects-lede" },
  { title: "toolkit-title", lede: null },
  { title: "about-title", lede: ".about-lede" },
  { title: "credentials-title", lede: null },
  { title: "contact-title", lede: ".contact-open" },
];

function reducedMotion() {
  return prefersReducedMotion() || qualityTier() === "low";
}

function prepare(node) {
  if (!node) return;
  node.style.opacity = "0";
  node.style.transform = "translate3d(0, 0.4rem, 0)";
}

function play(node, { lag = 0 } = {}) {
  if (!node) return;
  if (window.gsap) {
    window.gsap.to(node, {
      opacity: 1,
      y: 0,
      duration: duration.titleIn,
      delay: lag,
      ease: ease.settle,
      overwrite: true,
    });
    return;
  }
  node.animate(
    [
      { opacity: 0, transform: "translate3d(0, 0.4rem, 0)" },
      { opacity: 1, transform: "translate3d(0, 0, 0)" },
    ],
    {
      duration: duration.titleIn * 1000,
      delay: lag * 1000,
      easing: "cubic-bezier(.2,.9,.1,1)",
      fill: "forwards",
    },
  );
}

function stageSection(plan) {
  const title = document.getElementById(plan.title);
  if (!title) return;
  const section = title.closest("section") || title;
  const lede = plan.lede ? section.querySelector(plan.lede) : null;

  if (reducedMotion()) {
    title.style.opacity = "1";
    if (lede) lede.style.opacity = "1";
    return;
  }

  prepare(title);
  prepare(lede);

  onArrive(section, "top 78%", () => {
    play(title);
    play(lede, { lag: delay.group });
  });
}

export function initTitles() {
  for (const plan of PLAN) stageSection(plan);
}
