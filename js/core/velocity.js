import { duration, skewMax, velocity } from "./motion.config.js";
import { prefersReducedMotion } from "./motion.js";

let pace = 0;

export function scrollPace() {
  return pace;
}

export function initVelocity() {
  if (prefersReducedMotion()) {
    document.documentElement.style.setProperty("--scroll-skew", "0deg");
    return;
  }
  const gsap = window.gsap;
  if (!gsap) return;

  let sample = 0;
  let lastY = window.scrollY;
  let last = performance.now();

  window.addEventListener(
    "scroll",
    () => {
      const y = window.scrollY;
      const now = performance.now();
      const dt = Math.max(1, now - last);
      sample = ((y - lastY) / dt) * 16;
      lastY = y;
      last = now;
    },
    { passive: true },
  );

  gsap.ticker.add(() => {
    const now = performance.now();
    const dt = Math.min(48, now - last);
    const blend = 1 - Math.exp(-dt / (duration.skew * 1000));
    const speed = Math.abs(sample);
    const span = Math.max(1, velocity.ceil - velocity.deadzone);
    const amount = speed <= velocity.deadzone ? 0 : Math.min(1, (speed - velocity.deadzone) / span);
    pace += (amount - pace) * blend;
    sample *= 1 - blend;
    if (pace < 0.02 && amount < 0.02) pace = 0;
    document.documentElement.style.setProperty(
      "--scroll-skew",
      `${(pace * skewMax).toFixed(2)}deg`,
    );
  });
}
