import { prefersReducedMotion } from "./motion.js";

const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");

export function attachTilt(element, {
  max = 8,
  xVar = "--tilt-x",
  yVar = "--tilt-y",
  shadow = true,
  shadowBase = 4,
  shadowReach = 5,
  activeClass = "is-tilting",
  pause,
} = {}) {
  if (!element) return () => {};

  const onMove = (event) => {
    if (event.pointerType === "touch") return;
    if (pause?.()) {
      reset();
      return;
    }
    const rect = element.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((event.clientY - rect.top) / rect.height) * 2 - 1;
    element.classList.add(activeClass);
    element.style.setProperty(yVar, `${(nx * max).toFixed(2)}deg`);
    element.style.setProperty(xVar, `${(-ny * max).toFixed(2)}deg`);
    if (shadow) {
      element.style.setProperty("--shadow-x", `${(shadowBase + nx * shadowReach).toFixed(1)}px`);
      element.style.setProperty("--shadow-y", `${(shadowBase + ny * shadowReach).toFixed(1)}px`);
    }
  };

  const reset = () => {
    element.classList.remove(activeClass);
    element.style.setProperty(xVar, "0deg");
    element.style.setProperty(yVar, "0deg");
    if (shadow) {
      element.style.setProperty("--shadow-x", `${shadowBase}px`);
      element.style.setProperty("--shadow-y", `${shadowBase}px`);
    }
  };

  element.addEventListener("pointermove", onMove);
  element.addEventListener("pointerleave", reset);
  element.addEventListener("blur", reset, true);

  return () => {
    element.removeEventListener("pointermove", onMove);
    element.removeEventListener("pointerleave", reset);
    element.removeEventListener("blur", reset, true);
    reset();
  };
}

export function initTilt(selector, options = {}) {
  if (!finePointer.matches || prefersReducedMotion()) return;
  document.querySelectorAll(selector).forEach((element) => attachTilt(element, options));
}
