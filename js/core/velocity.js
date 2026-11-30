import { duration, velocity } from "./motion.config.js";
import { prefersReducedMotion } from "./motion.js";
import { getLenis } from "./scroll.js";

let pace = 0;

export function scrollPace() {
  return pace;
}

export function initVelocity() {
  if (prefersReducedMotion()) return;
  const gsap = window.gsap;
  const lenis = getLenis();
  if (!gsap || !lenis) return;

  let sample = 0;
  let last = performance.now();

  lenis.on("scroll", (event) => {
    sample = event.velocity || 0;
  });

  gsap.ticker.add(() => {
    const now = performance.now();
    const dt = Math.min(48, now - last);
    last = now;
    const blend = 1 - Math.exp(-dt / (duration.skew * 1000));
    const speed = Math.abs(sample);
    const span = Math.max(1, velocity.ceil - velocity.deadzone);
    const amount = speed <= velocity.deadzone ? 0 : Math.min(1, (speed - velocity.deadzone) / span);
    pace += (amount - pace) * blend;
    sample *= 1 - blend;
    if (pace < 0.02 && amount < 0.02) pace = 0;
  });
}
