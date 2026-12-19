import { prefersReducedMotion } from "./motion.js";

const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");

const PRESSABLES = [
  ".btn-primary",
  ".btn-secondary",
  ".trace-request",
  ".trace-prev",
  ".trace-next",
  ".read-as-text",
  ".project-filter",
  ".mast-connect",
  ".mast-drawer-connect",
  ".contact-copy",
  ".hero-chip",
  ".hero-submit",
  ".hero-reset",
  ".publication-copy",
  ".publication-view",
  ".credential-row",
  ".project-more-row",
  ".tk-tool",
  ".tk-tab",
].join(", ");

export function initPress(root = document) {
  if (!finePointer.matches || prefersReducedMotion()) return;

  root.querySelectorAll(PRESSABLES).forEach((element) => {
    if (element.dataset.pressBound) return;
    element.dataset.pressBound = "1";
    element.classList.add("is-pressable");
  });
}
