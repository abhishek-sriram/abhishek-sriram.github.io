import { clamp } from "../../core/clamp.js";
import { duration, ease } from "../../core/motion.config.js";
import { prefersReducedMotion } from "../../core/motion.js";
import { onPageVisibility, pageHidden } from "../../core/quality.js";
import { paintMotif } from "./motif.js";

const ANGLE = 38;
const SCALE = 0.82;
const DEPTH = 240;
const MIN_OPACITY = 0.7;
const VISIBLE = 2;
const FRICTION = 0.92;
const STOP = 0.002;
const GLIDE_MS = duration.reveal * 1000;

function pad(n) {
  return String(n).padStart(2, "0");
}

export function createCoverflow(root) {
  const stage = root.querySelector(".coverflow-stage");
  const live = root.querySelector(".coverflow-live");
  const count = root.querySelector(".coverflow-count");
  const prev = root.querySelector(".coverflow-prev");
  const next = root.querySelector(".coverflow-next");
  if (!stage) return null;

  const items = [...stage.querySelectorAll(".coverflow-item")];
  const total = items.length;
  if (!total) return null;

  let index = 0;
  let offset = 0;
  let velocity = 0;
  let dragging = false;
  let pointerId = null;
  const origin = { x: 0, offset: 0 };
  let lastX = 0;
  let lastT = 0;
  let raf = 0;
  let glideFrom = 0;
  let glideTo = 0;
  let glideStart = 0;
  let gliding = false;
  let spacing = 220;

  stage.tabIndex = 0;

  items.forEach((item) => {
    const svg = item.querySelector(".project-motif");
    const title = item.querySelector(".card3d-title")?.textContent.trim() || "";
    if (svg && title) paintMotif(svg, title);
  });

  function measure() {
    const sample = items[0]?.querySelector(".cover-slab") || items[0];
    const width = sample?.getBoundingClientRect().width || 280;
    spacing = Math.max(160, width * 0.62);
  }

  function announce() {
    const label = `Project ${index + 1} of ${total}`;
    if (live) live.textContent = label;
    if (count) count.textContent = `${pad(index + 1)} / ${pad(total)}`;
    stage.setAttribute("aria-label", `Project case files, ${label}`);
  }

  function paint(instant) {
    const reduce = prefersReducedMotion() || instant;
    const transition = reduce ? "none" : `transform ${duration.reveal}s ${ease.glide}, opacity ${duration.reveal}s ${ease.glide}`;
    items.forEach((item, i) => {
      const delta = i - offset;
      const abs = Math.abs(delta);
      const hidden = abs > VISIBLE + 0.51;
      const rotate = clamp(delta, -1, 1) * -ANGLE;
      const scale = abs < 0.001 ? 1 : SCALE + (1 - SCALE) * Math.max(0, 1 - abs);
      const z = -Math.min(abs, 1) * DEPTH;
      const x = delta * spacing;
      const opacity = hidden ? 0 : Math.max(MIN_OPACITY, 1 - abs * 0.12);
      const active = Math.round(offset) === i;
      item.style.transition = dragging || gliding ? (reduce ? "none" : "none") : transition;
      if (dragging || gliding) item.style.transition = "none";
      item.style.transform = `translate3d(${x.toFixed(2)}px, 0, ${z.toFixed(2)}px) rotateY(${rotate.toFixed(2)}deg) scale(${scale.toFixed(3)})`;
      item.style.opacity = opacity.toFixed(3);
      item.style.zIndex = String(100 - Math.round(abs * 10));
      item.style.pointerEvents = hidden ? "none" : "auto";
      item.classList.toggle("is-active", active);
      const conceal = hidden && !active;
      item.setAttribute("aria-hidden", conceal ? "true" : "false");
      item.toggleAttribute("inert", conceal);
      const focusable = item.querySelectorAll("a, button, [tabindex], .cover-slab");
      for (const node of focusable) node.tabIndex = active ? 0 : -1;
    });
  }

  function settleTo(nextIndex, instant) {
    index = clamp(nextIndex, 0, total - 1);
    announce();
    if (instant || prefersReducedMotion()) {
      gliding = false;
      offset = index;
      paint(true);
      return;
    }
    glideFrom = offset;
    glideTo = index;
    glideStart = performance.now();
    gliding = true;
    wake();
  }

  function snapNearest() {
    settleTo(Math.round(offset), false);
  }

  function step(now) {
    if (pageHidden()) {
      raf = 0;
      return;
    }
    if (gliding) {
      const t = clamp((now - glideStart) / GLIDE_MS, 0, 1);
      const eased = t * t * (3 - 2 * t);
      offset = glideFrom + (glideTo - glideFrom) * eased;
      paint(false);
      if (t >= 1) {
        gliding = false;
        offset = glideTo;
        paint(false);
      } else {
        raf = requestAnimationFrame(step);
        return;
      }
    } else if (!dragging && Math.abs(velocity) > STOP) {
      offset += velocity;
      velocity *= FRICTION;
      if (offset < 0) {
        offset = 0;
        velocity = 0;
      } else if (offset > total - 1) {
        offset = total - 1;
        velocity = 0;
      }
      paint(false);
      if (Math.abs(velocity) <= STOP) {
        velocity = 0;
        snapNearest();
      } else {
        raf = requestAnimationFrame(step);
        return;
      }
    }
    raf = 0;
  }

  function wake() {
    if (!raf) raf = requestAnimationFrame(step);
  }

  function go(delta) {
    velocity = 0;
    settleTo(index + delta, prefersReducedMotion());
  }

  function focusIndex(next, instant) {
    velocity = 0;
    settleTo(next, instant || prefersReducedMotion());
  }

  prev?.addEventListener("click", () => go(-1));
  next?.addEventListener("click", () => go(1));

  stage.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) return;
    if (event.target instanceof Element && event.target.closest(".card3d-flip, a, button")) return;
    dragging = true;
    gliding = false;
    velocity = 0;
    pointerId = event.pointerId;
    origin.x = event.clientX;
    origin.offset = offset;
    lastX = event.clientX;
    lastT = performance.now();
    stage.setPointerCapture?.(event.pointerId);
    stage.classList.add("is-dragging");
  });

  stage.addEventListener("pointermove", (event) => {
    if (!dragging || event.pointerId !== pointerId) return;
    const dx = event.clientX - origin.x;
    offset = origin.offset - dx / spacing;
    offset = clamp(offset, -0.15, total - 1 + 0.15);
    const now = performance.now();
    const dt = Math.max(1, now - lastT);
    velocity = ((lastX - event.clientX) / spacing) * (16 / dt);
    lastX = event.clientX;
    lastT = now;
    paint(true);
  });

  const endDrag = (event) => {
    if (!dragging || event.pointerId !== pointerId) return;
    dragging = false;
    pointerId = null;
    stage.classList.remove("is-dragging");
    try {
      stage.releasePointerCapture?.(event.pointerId);
    } catch {
      /* released */
    }
    if (Math.abs(velocity) > 0.04) wake();
    else snapNearest();
  };

  stage.addEventListener("pointerup", endDrag);
  stage.addEventListener("pointercancel", endDrag);

  items.forEach((item, i) => {
    item.addEventListener("click", (event) => {
      if (event.target instanceof Element && event.target.closest(".card3d-flip, a, button")) return;
      if (i !== index) {
        event.preventDefault();
        focusIndex(i, false);
      }
    });
  });

  root.addEventListener("keydown", (event) => {
    if (root.hidden || root.hasAttribute("hidden")) return;
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      go(-1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      go(1);
    } else if (event.key === "Home") {
      event.preventDefault();
      focusIndex(0, false);
    } else if (event.key === "End") {
      event.preventDefault();
      focusIndex(total - 1, false);
    }
  });

  const onResize = () => {
    measure();
    paint(true);
  };
  window.addEventListener("resize", onResize);
  onPageVisibility((hidden) => {
    if (!hidden && (gliding || Math.abs(velocity) > STOP) && !raf) wake();
  });

  measure();
  offset = 0;
  announce();
  paint(true);

  return {
    root,
    get index() {
      return index;
    },
    get id() {
      return items[index]?.dataset.project || null;
    },
    focusId(id, instant) {
      const nextIndex = items.findIndex((item) => item.dataset.project === id);
      if (nextIndex < 0) return false;
      focusIndex(nextIndex, instant);
      return true;
    },
    refresh() {
      measure();
      paint(true);
    },
  };
}
