import { clamp } from "./clamp.js";
import { duration } from "./motion.config.js";
import { prefersReducedMotion } from "./motion.js";
import { pageHidden } from "./quality.js";
import { stepSpring } from "./spring.js";

const MAX_TILT = 10;
const PERSPECTIVE = 1000;
const SHADOW_SPAN = 18;
const SHEEN_SPAN = 28;
const SHEEN_MAX_MS = duration.cardSheen * 1000;
const THROW_FRICTION = 0.92;
const THROW_STOP = 0.08;
const TAP_PX = 10;

const active = new Set();
let raf = 0;
let lastTime = 0;

function channel(value = 0) {
  return { value, velocity: 0 };
}

function wake(card) {
  if (!card.visible || pageHidden()) return;
  active.add(card);
  if (!raf) {
    lastTime = performance.now();
    raf = requestAnimationFrame(frame);
  }
}

function sleep(card) {
  active.delete(card);
}

function frame(now) {
  if (pageHidden()) {
    raf = 0;
    return;
  }
  const dt = Math.min(0.033, (now - lastTime) / 1000) || 0.016;
  lastTime = now;
  for (const card of [...active]) {
    card.step(dt, now);
    if (!card.busy()) sleep(card);
  }
  raf = active.size ? requestAnimationFrame(frame) : 0;
}

function measure(card) {
  const rect = card.root.getBoundingClientRect();
  if (!(rect.width > 0) || !(rect.height > 0)) return;
  card.root.style.setProperty("--card-w", `${rect.width}px`);
  card.root.style.setProperty("--card-h", `${rect.height}px`);
  card.width = rect.width;
  card.height = rect.height;
}

function setFaceInert(card, flipped) {
  const front = card.front;
  const back = card.back;
  if (!front || !back) return;
  if (flipped) {
    front.setAttribute("inert", "");
    front.setAttribute("aria-hidden", "true");
    back.removeAttribute("inert");
    back.removeAttribute("aria-hidden");
  } else {
    back.setAttribute("inert", "");
    back.setAttribute("aria-hidden", "true");
    front.removeAttribute("inert");
    front.removeAttribute("aria-hidden");
  }
}

function ensureChrome(root) {
  if (root.querySelector(".card3d-slab")) return;

  root.classList.add("card3d");
  const frontSlot = root.querySelector("[data-card-front]");
  const backSlot = root.querySelector("[data-card-back]");

  const ground = document.createElement("div");
  ground.className = "card3d-ground";
  ground.setAttribute("aria-hidden", "true");
  const shadow = document.createElement("div");
  shadow.className = "card3d-shadow";
  ground.append(shadow);

  const scene = document.createElement("div");
  scene.className = "card3d-scene";
  const tilt = document.createElement("div");
  tilt.className = "card3d-tilt";
  const flipper = document.createElement("div");
  flipper.className = "card3d-flipper";
  const slab = document.createElement("div");
  slab.className = "card3d-slab";

  const front = document.createElement("div");
  front.className = "card3d-face card3d-face--front";
  if (frontSlot) {
    while (frontSlot.firstChild) front.append(frontSlot.firstChild);
    frontSlot.remove();
  }

  const back = document.createElement("div");
  back.className = "card3d-face card3d-face--back";
  if (backSlot) {
    while (backSlot.firstChild) back.append(backSlot.firstChild);
    backSlot.remove();
  }

  const sheen = document.createElement("div");
  sheen.className = "card3d-sheen";
  sheen.setAttribute("aria-hidden", "true");
  front.append(sheen);

  for (const side of ["top", "bottom", "left", "right"]) {
    const edge = document.createElement("div");
    edge.className = `card3d-edge card3d-edge--${side}`;
    edge.setAttribute("aria-hidden", "true");
    slab.append(edge);
  }

  slab.prepend(front, back);
  flipper.append(slab);
  tilt.append(flipper);
  scene.append(tilt);
  root.prepend(ground, scene);
}

function mountFlipControl(card) {
  if (!card.root.hasAttribute("data-flip")) return;
  let button = card.front?.querySelector(".card3d-flip");
  if (!button) {
    button = document.createElement("button");
    button.type = "button";
    button.className = "card3d-flip";
    button.textContent = "Details";
    const foot = card.front?.querySelector(".card3d-face-foot") || card.front;
    foot?.append(button);
  }
  const title = (card.front?.querySelector(".card3d-title")?.textContent || "").trim();
  button.setAttribute("aria-pressed", card.flipped ? "true" : "false");
  if (title) button.setAttribute("aria-label", `Details, ${title}`);
  button.addEventListener("click", (event) => {
    event.preventDefault();
    card.toggleFlip(button);
  });
  card.flipButton = button;

  let backClose = card.back?.querySelector(".card3d-flip");
  if (!backClose && card.back) {
    backClose = document.createElement("button");
    backClose.type = "button";
    backClose.className = "card3d-flip";
    backClose.textContent = "Back";
    const foot = card.back.querySelector(".card3d-face-foot") || card.back;
    foot.append(backClose);
  }
  if (backClose) {
    if (title) backClose.setAttribute("aria-label", `Back, ${title}`);
    backClose.addEventListener("click", (event) => {
      event.preventDefault();
      card.toggleFlip(backClose);
    });
    card.backButton = backClose;
  }
}

function createCard(root) {
  ensureChrome(root);
  root.classList.add("card3d");
  root.style.setProperty("--perspective", `${PERSPECTIVE}px`);
  root.style.perspective = `${PERSPECTIVE}px`;
  root.style.setProperty("--duration-card-flip", `${duration.cardFlip}s`);

  const reduced = prefersReducedMotion();
  const throwable = root.hasAttribute("data-throwable");

  const card = {
    root,
    front: root.querySelector(".card3d-face--front"),
    back: root.querySelector(".card3d-face--back"),
    flipButton: null,
    backButton: null,
    visible: false,
    reduced,
    throwable,
    flipped: false,
    flipping: false,
    width: 0,
    height: 0,
    pointerInside: false,
    dragging: false,
    throwArmed: false,
    dragPointer: null,
    originX: 0,
    originY: 0,
    startThrowX: 0,
    startThrowY: 0,
    lastPointerX: 0,
    lastPointerY: 0,
    lastPointerT: 0,
    moved: 0,
    tiltX: channel(0),
    tiltY: channel(0),
    throwX: channel(0),
    throwY: channel(0),
    aimTiltX: 0,
    aimTiltY: 0,
    aimThrowX: 0,
    aimThrowY: 0,
    throwVX: 0,
    throwVY: 0,
    coasting: false,
    sheenA: channel(0),
    aimSheenA: 0,
    sheenOverTextSince: 0,
    sheenLocked: false,
    lastSheenKey: "",

    busy() {
      if (this.dragging || this.coasting || this.flipping) return true;
      const unsettled = (ch, aim) =>
        Math.abs(ch.value - aim) > 0.02 || Math.abs(ch.velocity) > 0.02;
      if (unsettled(this.tiltX, this.aimTiltX) || unsettled(this.tiltY, this.aimTiltY)) return true;
      if (unsettled(this.throwX, this.aimThrowX) || unsettled(this.throwY, this.aimThrowY)) return true;
      if (unsettled(this.sheenA, this.aimSheenA)) return true;
      return false;
    },

    apply() {
      const rx = this.reduced ? 0 : this.tiltX.value;
      const ry = this.reduced ? 0 : this.tiltY.value;
      this.root.style.setProperty("--card-tilt-x", `${rx.toFixed(3)}deg`);
      this.root.style.setProperty("--card-tilt-y", `${ry.toFixed(3)}deg`);
      this.root.style.setProperty("--card-flip", this.flipped ? "180deg" : "0deg");
      this.root.style.setProperty("--card-throw-x", `${this.throwX.value.toFixed(2)}px`);
      this.root.style.setProperty("--card-throw-y", `${this.throwY.value.toFixed(2)}px`);

      const shadowX = this.reduced ? 0 : (-ry / MAX_TILT) * SHADOW_SPAN;
      const shadowY = this.reduced ? 10 : 10 + (rx / MAX_TILT) * SHADOW_SPAN;
      this.root.style.setProperty("--card-shadow-x", `${shadowX.toFixed(2)}px`);
      this.root.style.setProperty("--card-shadow-y", `${shadowY.toFixed(2)}px`);

      if (this.reduced) {
        this.root.style.setProperty("--card-sheen-a", "0");
        return;
      }

      const sheenX = (ry / MAX_TILT) * SHEEN_SPAN;
      const sheenY = (-rx / MAX_TILT) * SHEEN_SPAN;
      this.root.style.setProperty("--card-sheen-x", `${sheenX.toFixed(2)}%`);
      this.root.style.setProperty("--card-sheen-y", `${sheenY.toFixed(2)}%`);
      this.root.style.setProperty("--card-sheen-a", this.sheenA.value.toFixed(3));
    },

    setPointerTilt(clientX, clientY) {
      if (this.reduced || this.dragging) return;
      const rect = this.root.getBoundingClientRect();
      if (!(rect.width > 0) || !(rect.height > 0)) return;
      const nx = (clientX - rect.left) / rect.width - 0.5;
      const ny = (clientY - rect.top) / rect.height - 0.5;
      this.aimTiltX = clamp(-ny * 2 * MAX_TILT, -MAX_TILT, MAX_TILT);
      this.aimTiltY = clamp(nx * 2 * MAX_TILT, -MAX_TILT, MAX_TILT);
      this.pulseSheen();
      wake(this);
    },

    clearTilt() {
      this.aimTiltX = 0;
      this.aimTiltY = 0;
      this.aimSheenA = 0;
      this.sheenLocked = false;
      this.sheenOverTextSince = 0;
      wake(this);
    },

    pulseSheen() {
      if (this.reduced) return;
      const key = `${this.aimTiltX.toFixed(0)}:${this.aimTiltY.toFixed(0)}`;
      if (key === this.lastSheenKey) return;
      this.lastSheenKey = key;
      this.sheenLocked = false;
      this.sheenOverTextSince = performance.now();
      this.aimSheenA = 1;
    },

    toggleFlip(fromControl) {
      if (!this.root.hasAttribute("data-flip")) return;
      this.flipped = !this.flipped;
      this.root.classList.toggle("is-flipped", this.flipped);
      this.flipButton?.setAttribute("aria-pressed", this.flipped ? "true" : "false");
      setFaceInert(this, this.flipped);
      this.focusAfterFlip(fromControl);

      if (this.reduced) {
        this.root.classList.remove("is-flipping");
        this.apply();
        return;
      }

      this.flipping = true;
      this.root.classList.add("is-flipping");
      this.apply();
      wake(this);

      window.setTimeout(() => {
        this.flipping = false;
        this.root.classList.remove("is-flipping");
        if (!this.busy()) sleep(this);
      }, duration.cardFlip * 1000);
    },

    focusAfterFlip(fromControl) {
      const target = this.flipped
        ? this.backButton || this.back?.querySelector("button, a, [href], [tabindex]:not([tabindex='-1'])")
        : this.flipButton;
      if (target && typeof target.focus === "function") {
        target.focus({ preventScroll: true });
        return;
      }
      if (fromControl && this.root.contains(document.activeElement)) {
        fromControl.blur?.();
      }
    },

    step(dt, now) {
      if (this.coasting && !this.dragging) {
        this.throwVX *= THROW_FRICTION;
        this.throwVY *= THROW_FRICTION;
        this.aimThrowX += this.throwVX * dt * 60;
        this.aimThrowY += this.throwVY * dt * 60;
        if (Math.hypot(this.throwVX, this.throwVY) < THROW_STOP) {
          this.coasting = false;
          this.throwVX = 0;
          this.throwVY = 0;
          this.aimThrowX = 0;
          this.aimThrowY = 0;
        }
      }

      if (!this.reduced) {
        stepSpring(this.tiltX, this.aimTiltX, dt);
        stepSpring(this.tiltY, this.aimTiltY, dt);
      } else {
        this.tiltX.value = 0;
        this.tiltY.value = 0;
        this.tiltX.velocity = 0;
        this.tiltY.velocity = 0;
      }

      stepSpring(this.throwX, this.aimThrowX, dt);
      stepSpring(this.throwY, this.aimThrowY, dt);

      if (!this.reduced) {
        if (!this.sheenLocked && this.aimSheenA > 0.5) {
          if (!this.sheenOverTextSince) this.sheenOverTextSince = now;
          if (now - this.sheenOverTextSince >= SHEEN_MAX_MS) {
            this.aimSheenA = 0;
            this.sheenLocked = true;
          }
        }
        stepSpring(this.sheenA, this.aimSheenA, dt);
        if (this.sheenLocked && Math.abs(this.sheenA.value) < 0.02) {
          this.sheenA.value = 0;
          this.sheenA.velocity = 0;
        }
      }

      this.apply();
    },
  };

  setFaceInert(card, false);
  mountFlipControl(card);
  measure(card);
  card.apply();

  const resize = new ResizeObserver(() => measure(card));
  resize.observe(root);

  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        card.visible = entry.isIntersecting && entry.intersectionRatio > 0;
        if (!card.visible) {
          card.pointerInside = false;
          card.clearTilt();
          sleep(card);
        } else if (card.busy()) {
          wake(card);
        }
      }
    },
    { root: null, threshold: [0, 0.01] },
  );
  io.observe(root);

  const coverflowBound = Boolean(root.closest(".coverflow-item"));

  root.addEventListener("pointerenter", (event) => {
    if (!card.visible || card.reduced) return;
    if (event.pointerType === "touch") return;
    if (coverflowBound && !root.closest(".coverflow-item.is-active")) return;
    card.pointerInside = true;
    card.sheenLocked = false;
    card.setPointerTilt(event.clientX, event.clientY);
  });

  root.addEventListener("pointermove", (event) => {
    if (!card.visible || card.reduced) return;
    if (card.dragging) return;
    if (event.pointerType === "touch") return;
    if (coverflowBound && !root.closest(".coverflow-item.is-active")) return;
    card.setPointerTilt(event.clientX, event.clientY);
  });

  root.addEventListener("pointerleave", (event) => {
    if (event.pointerType === "touch") return;
    if (card.dragging) return;
    card.pointerInside = false;
    card.clearTilt();
  });

  root.addEventListener("pointerdown", (event) => {
    if (!card.visible) return;
    if (coverflowBound) return;
    if (event.target instanceof Element && event.target.closest(".card3d-flip, a, button, input, textarea, select")) {
      return;
    }

    card.dragPointer = event.pointerId;
    card.originX = event.clientX;
    card.originY = event.clientY;
    card.startThrowX = card.throwX.value;
    card.startThrowY = card.throwY.value;
    card.lastPointerX = event.clientX;
    card.lastPointerY = event.clientY;
    card.lastPointerT = performance.now();
    card.moved = 0;
    card.throwArmed = throwable;
    card.coasting = false;
    card.sheenLocked = false;

    if (throwable) {
      card.dragging = true;
      root.classList.add("is-dragging");
      root.setPointerCapture?.(event.pointerId);
    } else if (event.pointerType === "touch") {
      card.dragging = true;
      root.setPointerCapture?.(event.pointerId);
    }
    wake(card);
  });

  root.addEventListener("pointermove", (event) => {
    if (!card.dragging || event.pointerId !== card.dragPointer) return;
    const dx = event.clientX - card.originX;
    const dy = event.clientY - card.originY;
    card.moved = Math.max(card.moved, Math.hypot(dx, dy));

    const now = performance.now();
    const dt = Math.max(1, now - card.lastPointerT);
    const vx = (event.clientX - card.lastPointerX) / dt;
    const vy = (event.clientY - card.lastPointerY) / dt;
    card.lastPointerX = event.clientX;
    card.lastPointerY = event.clientY;
    card.lastPointerT = now;

    if (card.throwArmed) {
      card.aimThrowX = card.startThrowX + dx;
      card.aimThrowY = card.startThrowY + dy;
      card.throwVX = vx * 16;
      card.throwVY = vy * 16;
      card.aimTiltX = clamp((-dy / (card.height || 360)) * MAX_TILT, -MAX_TILT, MAX_TILT);
      card.aimTiltY = clamp((dx / (card.width || 280)) * MAX_TILT, -MAX_TILT, MAX_TILT);
      card.pulseSheen();
      wake(card);
      return;
    }

    if (event.pointerType === "touch" && !card.reduced) {
      card.setPointerTilt(event.clientX, event.clientY);
    }
  });

  const endPointer = (event) => {
    if (event.pointerId !== card.dragPointer) return;
    const wasDragging = card.dragging;
    const moved = card.moved;
    card.dragging = false;
    card.dragPointer = null;
    root.classList.remove("is-dragging");
    try {
      root.releasePointerCapture?.(event.pointerId);
    } catch {
      /* already released */
    }

    if (!wasDragging) return;

    if (card.throwArmed) {
      card.throwArmed = false;
      if (Math.hypot(card.throwVX, card.throwVY) > 0.4) {
        card.coasting = true;
      } else {
        card.aimThrowX = 0;
        card.aimThrowY = 0;
      }
      card.aimTiltX = 0;
      card.aimTiltY = 0;
      wake(card);
      return;
    }

    if (
      event.pointerType === "touch" &&
      moved < TAP_PX &&
      root.hasAttribute("data-flip") &&
      !(event.target instanceof Element && event.target.closest(".card3d-flip"))
    ) {
      card.toggleFlip(card.flipped ? card.backButton : card.flipButton);
    }
    card.pointerInside = false;
    card.clearTilt();
  };

  root.addEventListener("pointerup", endPointer);
  root.addEventListener("pointercancel", endPointer);

  return card;
}

export function attachCard(element) {
  if (!element || element.dataset.cardBound === "1") return null;
  element.dataset.cardBound = "1";
  return createCard(element);
}

export function initCards(root = document) {
  root.querySelectorAll("[data-card]").forEach((element) => {
    attachCard(element);
  });
}
