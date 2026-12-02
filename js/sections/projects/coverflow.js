import { prefersReducedMotion } from "../../core/motion.js";

const desktopQuery = window.matchMedia("(min-width: 900px)");
const finePointer = window.matchMedia("(pointer: fine)");

const STEP_X = 312;
const STEP_Z = 120;
const STEP_RY = 20;
const STEP_SCALE = 0.07;
const WHEEL_STEP = 56;
const DRAG_STEP = 72;
const STEP_COOLDOWN_MS = 280;
const VISIBLE_SPAN = 2;

export function canCoverflow() {
  if (prefersReducedMotion()) return false;
  if (!desktopQuery.matches) return false;
  if (!finePointer.matches) return false;
  return true;
}

export function initCoverflow({
  section,
  gallery,
  getCards,
  controls,
  status,
  prevButton,
  nextButton,
  onIndexChange,
}) {
  let armed = false;
  let index = 0;
  let wheelAcc = 0;
  let drag = null;
  let skipClick = false;
  let stepLockUntil = 0;
  let pendingStep = 0;
  let scrubX = 0;

  function visibleCards() {
    return getCards().filter((card) => !card.hidden);
  }

  function setControls(show) {
    if (!controls) return;
    controls.hidden = !show;
  }

  function announce() {
    if (!status) return;
    const list = visibleCards();
    const card = list[index];
    if (!card || !list.length) {
      status.textContent = "";
      return;
    }
    const title = card.querySelector(".project-card-title")?.textContent?.trim() || "Case file";
    status.textContent = `${index + 1} of ${list.length}: ${title}`;
  }

  function paint() {
    const list = visibleCards();
    if (!list.length) {
      announce();
      return;
    }
    if (index > list.length - 1) index = list.length - 1;
    if (index < 0) index = 0;

    list.forEach((card, i) => {
      const delta = i - index;
      const abs = Math.abs(delta);
      const far = abs > VISIBLE_SPAN;
      const x = delta * STEP_X + scrubX;
      card.style.setProperty("--deck-x", `${x.toFixed(1)}px`);
      card.style.setProperty("--deck-z", `${(-abs * STEP_Z).toFixed(1)}px`);
      card.style.setProperty("--deck-ry", `${(delta * -STEP_RY).toFixed(1)}deg`);
      card.style.setProperty("--deck-scale", `${Math.max(0.78, 1 - abs * STEP_SCALE).toFixed(3)}`);
      card.style.setProperty("--deck-opacity", far ? "0" : abs === VISIBLE_SPAN ? "0.65" : "1");
      card.style.zIndex = String(60 - abs * 2 + (delta === 0 ? 2 : 0));
      card.style.pointerEvents = far || abs > 1 ? "none" : "auto";
      card.style.visibility = abs > VISIBLE_SPAN + 1 ? "hidden" : "visible";
      card.classList.toggle("is-deck-active", delta === 0);
      card.classList.toggle("is-deck-side", delta !== 0);
      card.classList.toggle("is-deck-far", far);
      if (delta === 0) card.setAttribute("aria-current", "true");
      else card.removeAttribute("aria-current");
      card.tabIndex = delta === 0 ? 0 : -1;
    });

    getCards().forEach((card) => {
      if (list.includes(card)) return;
      card.classList.remove("is-deck-active", "is-deck-side", "is-deck-far");
      card.removeAttribute("aria-current");
      card.style.removeProperty("--deck-x");
      card.style.removeProperty("--deck-z");
      card.style.removeProperty("--deck-ry");
      card.style.removeProperty("--deck-scale");
      card.style.removeProperty("--deck-opacity");
      card.style.zIndex = "";
      card.style.pointerEvents = "";
      card.style.visibility = "";
      card.tabIndex = -1;
    });

    if (prevButton) prevButton.disabled = index <= 0;
    if (nextButton) nextButton.disabled = index >= list.length - 1;
    announce();
    onIndexChange?.(index, list[index] || null);
  }

  function clearDeckStyles() {
    getCards().forEach((card) => {
      card.classList.remove("is-deck-active", "is-deck-side", "is-deck-far");
      card.removeAttribute("aria-current");
      card.style.removeProperty("--deck-x");
      card.style.removeProperty("--deck-z");
      card.style.removeProperty("--deck-ry");
      card.style.removeProperty("--deck-scale");
      card.style.removeProperty("--deck-opacity");
      card.style.zIndex = "";
      card.style.pointerEvents = "";
      card.style.visibility = "";
      card.tabIndex = 0;
    });
    if (prevButton) prevButton.disabled = false;
    if (nextButton) nextButton.disabled = false;
    if (status) status.textContent = "";
  }

  function enable() {
    if (armed) {
      paint();
      return;
    }
    armed = true;
    section?.setAttribute("data-deck", "coverflow");
    gallery?.classList.add("is-coverflow");
    if (gallery) {
      gallery.tabIndex = 0;
      gallery.setAttribute("aria-roledescription", "carousel");
    }
    setControls(true);
    paint();
  }

  function disable() {
    armed = false;
    wheelAcc = 0;
    drag = null;
    skipClick = false;
    pendingStep = 0;
    scrubX = 0;
    stepLockUntil = 0;
    section?.removeAttribute("data-deck");
    gallery?.classList.remove("is-coverflow", "is-dragging", "is-deck-scrubbing");
    if (gallery) {
      gallery.removeAttribute("tabindex");
      gallery.removeAttribute("aria-roledescription");
    }
    setControls(false);
    clearDeckStyles();
  }

  function syncCapability() {
    if (canCoverflow()) enable();
    else disable();
  }

  function setIndex(next, { focus = false, scrub = false } = {}) {
    const list = visibleCards();
    if (!list.length) return;
    const clamped = Math.max(0, Math.min(list.length - 1, next));
    if (!scrub) scrubX = 0;
    index = clamped;
    paint();
    if (focus) list[index]?.focus({ preventScroll: true });
  }

  function flushPendingStep() {
    if (!pendingStep) return;
    const dir = pendingStep;
    pendingStep = 0;
    step(dir);
  }

  function step(dir, { focus = false } = {}) {
    if (!dir) return;
    const now = performance.now();
    if (now < stepLockUntil) {
      pendingStep = dir;
      return;
    }
    const before = index;
    setIndex(index + dir, { focus });
    if (index === before) {
      pendingStep = 0;
      return;
    }
    stepLockUntil = now + STEP_COOLDOWN_MS;
    window.setTimeout(flushPendingStep, STEP_COOLDOWN_MS);
  }

  function indexOfCard(card) {
    return visibleCards().indexOf(card);
  }

  function onKeydown(event) {
    if (!armed) return;
    if (event.key === "ArrowRight") {
      event.preventDefault();
      step(1, { focus: true });
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      step(-1, { focus: true });
    } else if (event.key === "Home") {
      event.preventDefault();
      setIndex(0, { focus: true });
    } else if (event.key === "End") {
      event.preventDefault();
      setIndex(visibleCards().length - 1, { focus: true });
    }
  }

  function onWheel(event) {
    if (!armed || !gallery) return;
    const horizontal = Math.abs(event.deltaX) > Math.abs(event.deltaY) || event.shiftKey;
    if (!horizontal) return;

    const delta = event.shiftKey && Math.abs(event.deltaX) < 1 ? event.deltaY : event.deltaX;
    if (!delta) return;

    event.preventDefault();
    wheelAcc += delta;
    while (Math.abs(wheelAcc) >= WHEEL_STEP) {
      const dir = wheelAcc > 0 ? 1 : -1;
      wheelAcc -= dir * WHEEL_STEP;
      step(dir);
    }
  }

  function onPointerDown(event) {
    if (!armed || !gallery || event.button !== 0) return;
    if (event.target.closest("a, button")) return;
    drag = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      moved: false,
    };
    skipClick = false;
    scrubX = 0;
    gallery.classList.add("is-dragging");
    gallery.setPointerCapture?.(event.pointerId);
  }

  function onPointerMove(event) {
    if (!drag || event.pointerId !== drag.id) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) drag.moved = true;
    if (!drag.moved) return;
    scrubX = Math.max(-STEP_X * 0.92, Math.min(STEP_X * 0.92, dx));
    gallery?.classList.add("is-deck-scrubbing");
    paint();
  }

  function endDrag(event) {
    if (!drag || event.pointerId !== drag.id) return;
    const dx = event.clientX - drag.x;
    const moved = drag.moved || Math.abs(dx) > DRAG_STEP * 0.45;
    gallery?.classList.remove("is-dragging", "is-deck-scrubbing");
    gallery?.releasePointerCapture?.(event.pointerId);
    drag = null;

    const commit = moved && Math.abs(dx) >= DRAG_STEP * 0.45;
    scrubX = 0;
    if (!commit) {
      paint();
      return;
    }
    skipClick = true;
    stepLockUntil = 0;
    pendingStep = 0;
    setIndex(index + (dx < 0 ? 1 : -1));
  }

  function onGalleryClick(event) {
    if (!armed) return;
    if (skipClick) {
      skipClick = false;
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    const card = event.target.closest(".project-card");
    if (!card || !gallery.contains(card)) return;
    const next = indexOfCard(card);
    if (next < 0) return;
    if (next === index) return;
    const interactive = event.target.closest("a, button");
    if (interactive) event.preventDefault();
    setIndex(next, { focus: true });
  }

  prevButton?.addEventListener("click", () => step(-1, { focus: true }));
  nextButton?.addEventListener("click", () => step(1, { focus: true }));
  gallery?.addEventListener("keydown", onKeydown);
  gallery?.addEventListener("click", onGalleryClick);
  gallery?.addEventListener("wheel", onWheel, { passive: false });
  gallery?.addEventListener("pointerdown", onPointerDown);
  gallery?.addEventListener("pointermove", onPointerMove);
  gallery?.addEventListener("pointerup", endDrag);
  gallery?.addEventListener("pointercancel", endDrag);
  desktopQuery.addEventListener("change", syncCapability);
  finePointer.addEventListener("change", syncCapability);

  syncCapability();

  return {
    isArmed: () => armed,
    index: () => index,
    setIndex,
    refresh() {
      if (armed) paint();
      else syncCapability();
    },
    destroy() {
      gallery?.removeEventListener("keydown", onKeydown);
      gallery?.removeEventListener("click", onGalleryClick);
      gallery?.removeEventListener("wheel", onWheel);
      gallery?.removeEventListener("pointerdown", onPointerDown);
      gallery?.removeEventListener("pointermove", onPointerMove);
      gallery?.removeEventListener("pointerup", endDrag);
      gallery?.removeEventListener("pointercancel", endDrag);
      desktopQuery.removeEventListener("change", syncCapability);
      finePointer.removeEventListener("change", syncCapability);
      disable();
    },
  };
}
