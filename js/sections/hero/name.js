const REACH = 300;
const REST_WDTH = 100;
const REST_WGHT = 700;
const WDTH_MIN = 90;
const WDTH_MAX = 112;

export function initHeroName(section, { reduced }) {
  const letters = [...section.querySelectorAll(".hero-letter")];
  if (!letters.length || reduced) return;

  const state = letters.map(() => ({ wdth: REST_WDTH, wght: REST_WGHT }));
  const targets = letters.map(() => ({ wdth: REST_WDTH, wght: REST_WGHT }));
  let pointer = null;
  let mode = "rest";
  let dirty = false;
  let visible = true;
  let hidden = document.hidden;
  let raf = 0;
  let lastNow = 0;

  function aim() {
    if (mode === "track") {
      if (!pointer || !dirty) return;
      for (let i = 0; i < letters.length; i += 1) {
        const rect = letters[i].getBoundingClientRect();
        const dx = pointer.x - (rect.left + rect.width * 0.5);
        const dy = pointer.y - (rect.top + rect.height * 0.5);
        const influence = Math.max(0, 1 - Math.hypot(dx, dy) / REACH);
        const eased = influence * influence * (3 - 2 * influence);
        targets[i].wdth = REST_WDTH + eased * (WDTH_MAX - REST_WDTH);
        targets[i].wght = REST_WGHT;
      }
      dirty = false;
      return;
    }
    for (let i = 0; i < letters.length; i += 1) {
      targets[i].wdth = REST_WDTH;
      targets[i].wght = REST_WGHT;
    }
  }

  function frame(now) {
    raf = 0;
    const dt = lastNow ? Math.min(34, now - lastNow) : 16;
    lastNow = now;
    aim();
    const blend = 1 - Math.exp(-dt / 70);
    let moving = false;
    for (let i = 0; i < letters.length; i += 1) {
      state[i].wdth += (targets[i].wdth - state[i].wdth) * blend;
      state[i].wght = REST_WGHT;
      const wdth = Math.min(WDTH_MAX, Math.max(WDTH_MIN, state[i].wdth));
      if (Math.abs(targets[i].wdth - state[i].wdth) > 0.15) moving = true;
      letters[i].style.setProperty("--wdth", wdth.toFixed(2));
      letters[i].style.setProperty("--wght", String(REST_WGHT));
      const lift = (wdth - REST_WDTH) / (WDTH_MAX - REST_WDTH);
      const pending = document.documentElement.classList.contains("is-pending");
      const flat = Math.abs(lift) < 0.01;
      letters[i].style.transform = pending || flat ? "" : `translate3d(0, ${(-lift * 2).toFixed(2)}px, 0)`;
      if (pending) moving = true;
    }
    if (moving && visible && !hidden) raf = requestAnimationFrame(frame);
  }

  function poke() {
    if (!raf && visible && !hidden) raf = requestAnimationFrame(frame);
  }

  section.addEventListener("pointermove", (event) => {
    if (event.pointerType === "touch") return;
    pointer = { x: event.clientX, y: event.clientY };
    mode = "track";
    dirty = true;
    poke();
  }, { passive: true });

  section.addEventListener("pointerleave", () => {
    pointer = null;
    dirty = false;
    mode = "rest";
    poke();
  });

  document.addEventListener("visibilitychange", () => {
    hidden = document.hidden;
    if (!hidden) poke();
  });

  const observer = new IntersectionObserver((entries) => {
    visible = entries.some((entry) => entry.isIntersecting);
    if (visible) poke();
  }, { threshold: 0.05 });
  observer.observe(section);
}
