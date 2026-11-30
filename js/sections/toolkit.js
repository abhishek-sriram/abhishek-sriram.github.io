import { onArrive } from "../core/arrive.js";
import { delay, duration, ease } from "../core/motion.config.js";
import { prefersReducedMotion } from "../core/motion.js";
import { layers, tools, uses } from "../data/toolkit.js";

const RING_QUERY = "(min-width: 900px)";
const TOKEN_GAP = 15;
const MAX_SCALE = 1.2;
const DRIFT = 0.012;
const FRICTION = 0.94;
const STOP = 0.0004;
const KEY_STEP = 8;
const TILT = 58;

const glideEase = unitBezier(...bezierStops(ease.glide));

function bezierStops(timing) {
  const values = timing.match(/[\d.]+/g).map(Number);
  return values.length === 4 ? values : [0.65, 0, 0.35, 1];
}

function unitBezier(x1, y1, x2, y2) {
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;

  const sampleX = (t) => ((ax * t + bx) * t + cx) * t;
  const sampleY = (t) => ((ay * t + by) * t + cy) * t;
  const slopeX = (t) => (3 * ax * t + 2 * bx) * t + cx;

  function solveX(x) {
    let t = x;
    for (let i = 0; i < 8; i += 1) {
      const error = sampleX(t) - x;
      if (Math.abs(error) < 1e-6) return t;
      const slope = slopeX(t);
      if (Math.abs(slope) < 1e-6) break;
      t -= error / slope;
    }
    let lo = 0;
    let hi = 1;
    t = x;
    for (let i = 0; i < 24; i += 1) {
      const estimate = sampleX(t);
      if (Math.abs(estimate - x) < 1e-6) return t;
      if (estimate < x) lo = t;
      else hi = t;
      t = (lo + hi) / 2;
    }
    return t;
  }

  return (progress) => {
    if (progress <= 0) return 0;
    if (progress >= 1) return 1;
    return sampleY(solveX(progress));
  };
}

function members(mode, groupId) {
  const key = mode === "layer" ? "layer" : "use";
  const list = tools.filter((tool) => tool[key] === groupId);
  if (mode === "use") list.sort((a, b) => a.useIndex - b.useIndex);
  return list;
}

function groupsFor(mode) {
  return (mode === "layer" ? layers : uses).filter((group) => members(mode, group.id).length);
}

function createToken(tool, tag = "li") {
  const item = document.createElement(tag);
  item.className = "toolkit-token";
  item.dataset.tool = tool.id;
  const face = document.createElement("span");
  face.className = "toolkit-face";
  const mark = document.createElement("span");
  mark.className = "toolkit-mark";
  mark.setAttribute("aria-hidden", "true");
  const name = document.createElement("span");
  name.className = "toolkit-name";
  name.textContent = tool.name;
  face.append(mark, name);
  item.append(face);
  return item;
}

export function initToolkit() {
  const section = document.getElementById("toolkit");
  const board = document.getElementById("toolkit-board");
  const ringsHost = document.getElementById("toolkit-rings");
  const listToggle = document.getElementById("toolkit-list-toggle");
  const switcher = section?.querySelector(".toolkit-switch");
  const live = section?.querySelector(".toolkit-live");
  if (!section || !board || !switcher || !ringsHost) return;

  const gsap = window.gsap;
  const Flip = window.Flip;
  if (gsap && Flip) gsap.registerPlugin(Flip);
  section.style.setProperty("--duration-slit", `${duration.slit}s`);
  section.style.setProperty("--delay-group", `${delay.group}s`);
  section.style.setProperty("--tilt", `${TILT}deg`);

  const ringTokenById = new Map(tools.map((tool) => [tool.id, createToken(tool, "div")]));
  const ringQuery = window.matchMedia(RING_QUERY);
  let mode = "layer";
  let flipping = false;
  let flipTween = null;
  let listOpen = false;
  let ringMode = false;
  let tower = null;
  let stack = null;
  let ringStates = [];
  let raf = 0;
  let lastTs = 0;
  let drag = null;

  function ringTokens() {
    return tools.map((tool) => ringTokenById.get(tool.id));
  }

  function ringsAllowed() {
    return ringQuery.matches && !prefersReducedMotion();
  }

  function syncChrome() {
    const allow = ringsAllowed();
    ringMode = allow;
    section.dataset.rings = allow ? "on" : "off";
    ringsHost.hidden = !allow;
    if (listToggle) {
      listToggle.hidden = !allow;
      listToggle.setAttribute("aria-expanded", listOpen ? "true" : "false");
      listToggle.textContent = listOpen ? "Hide list" : "Show as list";
    }
    if (!allow) {
      listOpen = true;
      board.dataset.collapsed = "false";
    } else {
      board.dataset.collapsed = listOpen ? "false" : "true";
    }
  }

  function paintList(next) {
    const groups = groupsFor(next);
    const fragment = document.createDocumentFragment();
    groups.forEach((group, index) => {
      const items = members(next, group.id);
      const block = document.createElement("div");
      block.className = "toolkit-group";
      block.dataset.group = group.id;
      block.style.setProperty("--i", String(index));
      const heading = document.createElement("h3");
      heading.className = "toolkit-group-heading";
      const name = document.createElement("button");
      name.type = "button";
      name.className = "toolkit-group-name";
      name.textContent = group.name;
      heading.append(name);
      const list = document.createElement("ul");
      list.className = "toolkit-tokens";
      for (const tool of items) list.append(createToken(tool, "li"));
      block.append(heading, list);
      fragment.append(block);
    });
    board.replaceChildren(fragment);
  }

  function measureWidths(items) {
    const probe = document.createElement("ul");
    probe.className = "toolkit-tokens toolkit-measure";
    probe.style.cssText = "position:absolute;visibility:hidden;pointer-events:none;left:-9999px;top:0";
    const clones = items.map((tool) => {
      const token = createToken(tool, "li");
      probe.append(token);
      return token;
    });
    document.body.append(probe);
    const widths = clones.map((token) => token.getBoundingClientRect().width);
    probe.remove();
    return widths;
  }

  function radiusFor(items) {
    const widths = measureWidths(items);
    const arc = widths.reduce((sum, width) => sum + width + TOKEN_GAP, 0);
    return Math.max(88, arc / (2 * Math.PI));
  }

  function stopLoop() {
    if (!raf) return;
    cancelAnimationFrame(raf);
    raf = 0;
    lastTs = 0;
  }

  function clearRings() {
    stopLoop();
    ringStates = [];
    tower = null;
    stack = null;
    ringsHost.replaceChildren();
  }

  function placeToken(token, angle, radius, scale = 1) {
    token.style.transform = [
      `rotateY(${angle}deg)`,
      `translateZ(${radius}px)`,
      `rotateY(${-angle}deg)`,
      `rotateX(${-TILT}deg)`,
      `translate(-50%, -50%)`,
      `scale(${scale})`,
    ].join(" ");
  }

  function paintRings(next) {
    const groups = groupsFor(next);
    clearRings();
    tower = document.createElement("div");
    tower.className = "toolkit-tower";
    stack = document.createElement("div");
    stack.className = "toolkit-stack";
    stack.style.setProperty("--ring-count", String(groups.length));
    tower.append(stack);
    ringsHost.append(tower);

    const mid = (groups.length - 1) / 2;
    ringStates = groups.map((group, index) => {
      const items = members(next, group.id);
      const radius = radiusFor(items);
      const ring = document.createElement("div");
      ring.className = "toolkit-ring";
      ring.dataset.group = group.id;
      ring.tabIndex = 0;
      ring.setAttribute("role", "group");
      ring.setAttribute("aria-label", `${group.name} tools. Drag or use arrow keys to spin.`);
      ring.style.setProperty("--radius", `${radius.toFixed(1)}px`);
      ring.style.setProperty("--lift", `${((index - mid) * 74).toFixed(1)}px`);

      const spin = document.createElement("div");
      spin.className = "toolkit-ring-spin";
      const track = document.createElement("div");
      track.className = "toolkit-ring-track";
      track.setAttribute("aria-hidden", "true");
      const label = document.createElement("p");
      label.className = "toolkit-ring-label";
      label.textContent = group.name;

      const step = items.length ? 360 / items.length : 0;
      const entries = items.map((tool, toolIndex) => {
        const token = ringTokenById.get(tool.id);
        token.classList.remove("is-hot");
        token.style.zIndex = "";
        const base = toolIndex * step;
        placeToken(token, base, radius, 1);
        spin.append(token);
        return { token, base, scale: 1 };
      });

      ring.append(spin, track, label);
      stack.append(ring);

      return {
        id: group.id,
        ring,
        spin,
        radius,
        tokens: entries,
        angle: (index % 2 === 0 ? 1 : -1) * index * 12,
        velocity: 0,
        paused: false,
        hovering: false,
      };
    });

    fitTower();
    paintSpin();
    startLoop();
  }

  function fitTower() {
    if (!tower || !stack || !ringStates.length) return;
    const maxRadius = Math.max(...ringStates.map((state) => state.radius));
    const need = maxRadius * 2 + 64;
    const have = Math.max(tower.clientWidth || 0, ringsHost.clientWidth || 0, 320);
    const scale = Math.min(1, have / need);
    stack.style.transform = `scale(${scale}) rotateX(var(--tilt))`;
  }

  function paintSpin() {
    for (const state of ringStates) {
      for (const entry of state.tokens) {
        placeToken(entry.token, entry.base + state.angle, state.radius, entry.scale);
      }
    }
  }

  function magnifyRing(state, clientX, clientY) {
    let nearest = Infinity;
    const distances = state.tokens.map(({ token }) => {
      const rect = token.getBoundingClientRect();
      const distance = Math.hypot(rect.left + rect.width / 2 - clientX, rect.top + rect.height / 2 - clientY);
      if (distance < nearest) nearest = distance;
      return distance;
    });
    state.tokens.forEach((entry, index) => {
      const influence = Math.min(Math.max((distances[index] - nearest) / 120, 0), 1);
      entry.scale = 1 + (MAX_SCALE - 1) * Math.cos((influence * Math.PI) / 2);
      entry.token.classList.toggle("is-hot", entry.scale > 1.04);
      placeToken(entry.token, entry.base + state.angle, state.radius, entry.scale);
      entry.token.style.zIndex = String(Math.round(entry.scale * 100));
    });
  }

  function resetMagnify(state) {
    state.tokens.forEach((entry) => {
      entry.scale = 1;
      entry.token.classList.remove("is-hot");
      placeToken(entry.token, entry.base + state.angle, state.radius, 1);
      entry.token.style.zIndex = "";
    });
  }

  function tick(ts) {
    raf = requestAnimationFrame(tick);
    if (!ringMode || flipping) return;
    const dt = lastTs ? Math.min(32, ts - lastTs) : 16;
    lastTs = ts;
    let dirty = false;
    for (const state of ringStates) {
      if (drag?.state === state) continue;
      if (state.paused || state.hovering) {
        if (Math.abs(state.velocity) > STOP) {
          state.velocity *= FRICTION;
          state.angle += state.velocity * dt;
          dirty = true;
        }
        continue;
      }
      if (Math.abs(state.velocity) > STOP) {
        state.velocity *= FRICTION;
        state.angle += state.velocity * dt;
        dirty = true;
      } else {
        state.velocity = 0;
        state.angle += DRIFT * (state.id.charCodeAt(0) % 2 === 0 ? 1 : -1) * dt;
        dirty = true;
      }
    }
    if (dirty) paintSpin();
  }

  function startLoop() {
    if (raf || !ringMode) return;
    lastTs = 0;
    raf = requestAnimationFrame(tick);
  }

  function syncSwitch() {
    section.dataset.mode = mode;
    for (const button of switcher.querySelectorAll("[data-mode]")) {
      const on = button.dataset.mode === mode;
      button.setAttribute("aria-checked", on ? "true" : "false");
      button.tabIndex = on ? 0 : -1;
    }
  }

  function render() {
    syncChrome();
    if (ringMode) {
      paintRings(mode);
      if (listOpen) paintList(mode);
      else board.replaceChildren();
    } else {
      clearRings();
      paintList(mode);
    }
    syncSwitch();
  }

  function endFlip() {
    flipTween = null;
    flipping = false;
    if (gsap) gsap.set(ringTokens(), { clearProps: "transform" });
    for (const state of ringStates) {
      state.tokens.forEach((entry) => {
        entry.scale = 1;
        placeToken(entry.token, entry.base + state.angle, state.radius, 1);
      });
    }
  }

  function stopFlip() {
    const tween = flipTween;
    flipTween = null;
    flipping = false;
    if (!tween) return;
    tween.eventCallback("onComplete", null);
    tween.eventCallback("onInterrupt", null);
    tween.progress(1);
    tween.kill();
  }

  function regroup(next, fromUser) {
    if (next !== "layer" && next !== "use") return;
    if (next === mode) return;
    stopFlip();

    const instant = prefersReducedMotion() || !gsap || !Flip || !ringMode;
    if (instant) {
      mode = next;
      render();
      if (fromUser && live) live.textContent = next === "layer" ? "By layer" : "By use";
      return;
    }

    flipping = true;
    const state = Flip.getState(ringTokens());
    mode = next;
    syncSwitch();
    if (fromUser && live) live.textContent = next === "layer" ? "By layer" : "By use";

    paintRings(mode);
    if (listOpen) paintList(mode);
    else board.replaceChildren();

    flipTween = Flip.from(state, {
      duration: duration.reveal,
      ease: glideEase,
      absolute: true,
      scale: false,
      prune: true,
      onComplete: endFlip,
      onInterrupt: endFlip,
    });
  }

  function onPointerDown(event) {
    if (!ringMode || event.button) return;
    const ring = event.target.closest(".toolkit-ring");
    if (!ring || !ringsHost.contains(ring)) return;
    const state = ringStates.find((entry) => entry.ring === ring);
    if (!state) return;
    event.preventDefault();
    ring.focus({ preventScroll: true });
    drag = {
      state,
      pointerId: event.pointerId,
      x: event.clientX,
      angle: state.angle,
      lastX: event.clientX,
      lastT: performance.now(),
    };
    state.velocity = 0;
    state.paused = true;
    ring.setPointerCapture?.(event.pointerId);
  }

  function onPointerMove(event) {
    if (drag && event.pointerId === drag.pointerId) {
      const now = performance.now();
      const dx = event.clientX - drag.x;
      drag.state.angle = drag.angle + dx * 0.28;
      const dt = Math.max(1, now - drag.lastT);
      drag.state.velocity = ((event.clientX - drag.lastX) * 0.28) / dt;
      drag.lastX = event.clientX;
      drag.lastT = now;
      paintSpin();
      return;
    }

    if (!ringMode || flipping) return;
    const ring = event.target.closest(".toolkit-ring");
    for (const state of ringStates) {
      const over = state.ring === ring;
      if (state.hovering && !over) resetMagnify(state);
      state.hovering = over;
    }
    if (ring) {
      const state = ringStates.find((entry) => entry.ring === ring);
      if (state) magnifyRing(state, event.clientX, event.clientY);
    }
  }

  function onPointerUp(event) {
    if (!drag || event.pointerId !== drag.pointerId) return;
    drag.state.paused = false;
    drag.state.ring.releasePointerCapture?.(event.pointerId);
    drag = null;
  }

  function onPointerLeave() {
    for (const state of ringStates) {
      state.hovering = false;
      resetMagnify(state);
    }
  }

  switcher.addEventListener("click", (event) => {
    const button = event.target.closest("[data-mode]");
    if (!button || !switcher.contains(button)) return;
    regroup(button.dataset.mode, true);
  });

  switcher.addEventListener("keydown", (event) => {
    const buttons = [...switcher.querySelectorAll("[data-mode]")];
    const index = buttons.indexOf(document.activeElement);
    if (index < 0) return;
    let next = index;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") next = (index + 1) % buttons.length;
    else if (event.key === "ArrowLeft" || event.key === "ArrowUp") next = (index - 1 + buttons.length) % buttons.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = buttons.length - 1;
    else return;
    event.preventDefault();
    buttons[next].focus();
    regroup(buttons[next].dataset.mode, true);
  });

  board.addEventListener("keydown", (event) => {
    const names = [...board.querySelectorAll(".toolkit-group-name")];
    const index = names.indexOf(document.activeElement);
    if (index < 0) return;
    let next = index;
    if (event.key === "ArrowDown") next = Math.min(names.length - 1, index + 1);
    else if (event.key === "ArrowUp") next = Math.max(0, index - 1);
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = names.length - 1;
    else return;
    event.preventDefault();
    names[next].focus();
  });

  ringsHost.addEventListener("pointerdown", onPointerDown);
  ringsHost.addEventListener("pointermove", onPointerMove);
  ringsHost.addEventListener("pointerup", onPointerUp);
  ringsHost.addEventListener("pointercancel", onPointerUp);
  ringsHost.addEventListener("pointerleave", onPointerLeave);

  ringsHost.addEventListener("keydown", (event) => {
    const ring = event.target.closest(".toolkit-ring");
    if (!ring || !ringsHost.contains(ring)) return;
    const state = ringStates.find((entry) => entry.ring === ring);
    if (!state) return;
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      state.velocity -= KEY_STEP * 0.02;
      state.angle -= KEY_STEP;
      paintSpin();
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      state.velocity += KEY_STEP * 0.02;
      state.angle += KEY_STEP;
      paintSpin();
    }
  });

  listToggle?.addEventListener("click", () => {
    if (!ringsAllowed()) return;
    listOpen = !listOpen;
    syncChrome();
    if (listOpen) paintList(mode);
    else board.replaceChildren();
  });

  const onCapability = () => {
    stopFlip();
    listOpen = !ringsAllowed();
    render();
  };
  ringQuery.addEventListener("change", onCapability);
  window.matchMedia("(prefers-reduced-motion: reduce)").addEventListener("change", onCapability);

  const resizeWatch = new ResizeObserver(() => {
    if (ringMode) fitTower();
  });
  resizeWatch.observe(ringsHost);

  render();
  onArrive(section, "top 78%", () => {
    section.classList.add("is-in");
  });

  document.fonts?.ready?.then(() => {
    if (ringMode) {
      paintRings(mode);
      if (listOpen) paintList(mode);
    }
  });
}
