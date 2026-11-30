import { stepSpring } from "../core/spring.js";
import { prefersReducedMotion } from "../core/motion.js";
import { onPageVisibility, pageHidden, qualityTier } from "../core/quality.js";

const REACH = 120;
const PUSH = 10;

function channel() {
  return { value: 0, velocity: 0 };
}

function splitGlyphs(node) {
  const text = node.textContent;
  const fragment = document.createDocumentFragment();
  for (const char of text) {
    const glyph = document.createElement("span");
    glyph.className = "contact-glyph";
    glyph.textContent = char;
    fragment.append(glyph);
  }
  node.replaceChildren(fragment);
}

function resting(glyph, tx, ty) {
  return Math.abs(glyph.x.value - tx) < 0.08
    && Math.abs(glyph.y.value - ty) < 0.08
    && Math.abs(glyph.x.velocity) < 0.08
    && Math.abs(glyph.y.velocity) < 0.08;
}

function paint(glyph) {
  const x = glyph.x.value;
  const y = glyph.y.value;
  if (Math.abs(x) < 0.08 && Math.abs(y) < 0.08) {
    if (glyph.drawn) {
      glyph.el.style.transform = "";
      glyph.drawn = false;
    }
    return;
  }
  glyph.drawn = true;
  glyph.el.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0)`;
}

function clampToBox(glyph, titleBox, tx, ty) {
  const rect = glyph.el.getBoundingClientRect();
  const halfW = rect.width * 0.5;
  const halfH = rect.height * 0.5;
  const restX = rect.left + halfW - glyph.x.value;
  const restY = rect.top + halfH - glyph.y.value;
  const minX = titleBox.left + halfW - restX;
  const maxX = titleBox.right - halfW - restX;
  const minY = titleBox.top + halfH - restY;
  const maxY = titleBox.bottom - halfH - restY;
  return {
    x: Math.min(maxX, Math.max(minX, tx)),
    y: Math.min(maxY, Math.max(minY, ty)),
  };
}

export function initContactGlyphs(section) {
  const title = section.querySelector(".contact-title");
  if (!title) return;
  splitGlyphs(title);

  const glyphs = [...title.querySelectorAll(".contact-glyph")].map((el) => ({
    el,
    x: channel(),
    y: channel(),
    drawn: false,
  }));
  if (!glyphs.length || prefersReducedMotion() || qualityTier() === "low") return;

  let pointerX = 0;
  let pointerY = 0;
  let tracking = false;
  let titleBox = title.getBoundingClientRect();
  let raf = 0;
  let last = 0;
  let wasNear = false;

  const inside = () => tracking
    && pointerX >= titleBox.left - REACH
    && pointerX <= titleBox.right + REACH
    && pointerY >= titleBox.top - REACH
    && pointerY <= titleBox.bottom + REACH;

  const poke = () => {
    if (!raf) raf = requestAnimationFrame(frame);
  };

  onPageVisibility((isHidden) => {
    if (!isHidden) poke();
  });

  function placeBounds() {
    titleBox = title.getBoundingClientRect();
  }

  function frame(now) {
    raf = 0;
    if (pageHidden()) return;
    const dt = Math.min(0.032, last ? (now - last) / 1000 : 0.016);
    last = now;

    if (inside()) placeBounds();
    const near = inside();
    const centers = near
      ? glyphs.map((glyph) => {
        const rect = glyph.el.getBoundingClientRect();
        return {
          x: rect.left + rect.width * 0.5 - glyph.x.value,
          y: rect.top + rect.height * 0.5 - glyph.y.value,
        };
      })
      : null;

    let moving = false;
    for (let i = 0; i < glyphs.length; i += 1) {
      const glyph = glyphs[i];
      let tx = 0;
      let ty = 0;
      if (centers) {
        const dx = centers[i].x - pointerX;
        const dy = centers[i].y - pointerY;
        const dist = Math.hypot(dx, dy);
        if (dist < REACH && dist > 0.01) {
          const fall = 1 - dist / REACH;
          const shaped = fall * fall * (3 - 2 * fall);
          const inv = shaped / dist;
          tx = dx * inv * PUSH;
          ty = dy * inv * PUSH;
          const clamped = clampToBox(glyph, titleBox, tx, ty);
          tx = clamped.x;
          ty = clamped.y;
        }
      }
      stepSpring(glyph.x, tx, dt);
      stepSpring(glyph.y, ty, dt);
      const live = clampToBox(glyph, titleBox, glyph.x.value, glyph.y.value);
      glyph.x.value = live.x;
      glyph.y.value = live.y;
      paint(glyph);
      if (!resting(glyph, tx, ty)) moving = true;
    }

    if (moving) raf = requestAnimationFrame(frame);
    else last = 0;
  }

  window.addEventListener("pointermove", (event) => {
    if (event.pointerType === "touch") return;
    pointerX = event.clientX;
    pointerY = event.clientY;
    tracking = true;
    const near = inside();
    if (near || wasNear) poke();
    wasNear = near;
  }, { passive: true });

  document.documentElement.addEventListener("pointerleave", () => {
    tracking = false;
    if (wasNear) poke();
    wasNear = false;
  });

  window.addEventListener("scroll", () => {
    placeBounds();
    const near = inside();
    if (near || wasNear) poke();
    wasNear = near;
  }, { passive: true });

  window.addEventListener("resize", placeBounds, { passive: true });
  document.fonts?.ready?.then(placeBounds);
}
