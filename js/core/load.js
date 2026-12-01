import { duration, ease } from "./motion.config.js";
import { prefersReducedMotion } from "./motion.js";

const SEEN = "index-directed";

function deepLink() {
  const hash = location.hash;
  return Boolean(hash && hash !== "#" && hash !== "#hero");
}

export function shouldPlayLoad() {
  if (prefersReducedMotion() || deepLink()) return false;
  try {
    return localStorage.getItem(SEEN) !== "1";
  } catch {
    return true;
  }
}

function markSeen() {
  try {
    localStorage.setItem(SEEN, "1");
  } catch {
    /* Private mode can refuse storage. The sequence still played. */
  }
}

export function initLoad(hero) {
  const root = document.documentElement;
  const release = () => hero?.releaseIntro?.();
  const painted = performance.getEntriesByType("paint").length > 0;
  if (!shouldPlayLoad() || painted) {
    root.classList.remove("is-pending");
    if (painted) release();
    return;
  }
  const gsap = window.gsap;
  if (!gsap) {
    root.classList.remove("is-pending");
    release();
    return;
  }

  const chrome = [...document.querySelectorAll(".wordmark, .mast-nav")];
  if (chrome.length) gsap.set(chrome, { yPercent: -120 });
  root.classList.remove("is-pending");

  const timeline = gsap.timeline({
    onComplete() {
      gsap.set(chrome, { clearProps: "transform,opacity,visibility" });
      markSeen();
    },
  });

  if (chrome.length) {
    timeline.to(chrome, { yPercent: 0, duration: duration.loadNav, ease: ease.snap }, 0);
  }
  timeline.call(release, null, 0.12);
}
