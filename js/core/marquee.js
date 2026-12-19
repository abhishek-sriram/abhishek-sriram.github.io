import { prefersReducedMotion } from "./motion.js";
import { qualityTier } from "./quality.js";

/* Phase 8: the sage signal band is a CSS @keyframes loop over a static, duplicated track
   (HANDOFF §4.7). This module only decides when it may run: never under reduced motion or the
   low quality tier, only while the band is on screen and the tab is visible, and not after the
   reader presses Pause. Hover and keyboard focus inside the band pause it in CSS. */
export function initMarquee() {
  const band = document.querySelector(".signal-band");
  const button = band?.querySelector(".signal-pause");
  if (!band) return;
  if (prefersReducedMotion() || qualityTier() === "low") return;

  let visible = false;
  let paused = false;
  const update = () => band.classList.toggle("is-running", visible && !paused && !document.hidden);

  if (button) {
    button.hidden = false;
    button.addEventListener("click", () => {
      paused = !paused;
      button.classList.toggle("is-paused", paused);
      const text = button.querySelector(".signal-pause-text");
      if (text) text.textContent = paused ? "Play" : "Pause";
      update();
    });
  }

  band.classList.add("is-css-marquee");
  if ("IntersectionObserver" in window) {
    new IntersectionObserver((entries) => {
      visible = entries.some((e) => e.isIntersecting);
      update();
    }).observe(band);
  } else {
    visible = true;
  }
  document.addEventListener("visibilitychange", update);
  update();
}
