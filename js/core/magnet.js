import { duration, ease } from "./motion.config.js";
import { prefersReducedMotion } from "./motion.js";

export function attachMagnet(element, strength = 0.35) {
  if (!element) return;
  const pull = Number.isFinite(strength) ? strength : 0.35;
  const snap = ease.snap;
  const tilt = Math.min(10, 18 * pull);

  element.style.setProperty("--magnet-x", "0px");
  element.style.setProperty("--magnet-y", "0px");
  element.style.setProperty("--btn-tilt-x", "0deg");
  element.style.setProperty("--btn-tilt-y", "0deg");
  element.classList.add("is-magnetic");

  element.addEventListener("pointerenter", (event) => {
    if (event.pointerType === "touch") return;
    element.style.transition = "none";
  });

  element.addEventListener("pointermove", (event) => {
    if (event.pointerType === "touch") return;
    const rect = element.getBoundingClientRect();
    const dx = event.clientX - (rect.left + rect.width / 2);
    const dy = event.clientY - (rect.top + rect.height / 2);
    const nx = rect.width ? dx / (rect.width * 0.5) : 0;
    const ny = rect.height ? dy / (rect.height * 0.5) : 0;
    element.style.setProperty("--magnet-x", `${(dx * pull).toFixed(2)}px`);
    element.style.setProperty("--magnet-y", `${(dy * pull).toFixed(2)}px`);
    element.style.setProperty("--btn-tilt-y", `${(nx * tilt).toFixed(2)}deg`);
    element.style.setProperty("--btn-tilt-x", `${(-ny * tilt).toFixed(2)}deg`);
  });

  element.addEventListener("pointerleave", (event) => {
    if (event.pointerType === "touch") return;
    element.style.transition = `transform ${duration.magnet}s ${snap}`;
    element.style.setProperty("--magnet-x", "0px");
    element.style.setProperty("--magnet-y", "0px");
    element.style.setProperty("--btn-tilt-x", "0deg");
    element.style.setProperty("--btn-tilt-y", "0deg");
  });
}

export function initMagnet(root = document) {
  const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
  if (!fine.matches || prefersReducedMotion()) return;
  root.querySelectorAll("[data-magnet]").forEach((element) => {
    const raw = element.getAttribute("data-magnet");
    const strength = raw === "" || raw == null ? 0.35 : Number(raw);
    attachMagnet(element, strength);
  });
}
