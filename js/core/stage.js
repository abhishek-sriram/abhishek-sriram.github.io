import { Renderer } from "../../vendor/ogl.mjs";
import { onPageVisibility, pageHidden, qualityProfile } from "./quality.js";

const TIER_RANK = { low: 0, medium: 1, high: 2 };
const SURFACES = ["charcoal", "charcoal-2", "ivory", "sage"];

const colors = new Map();
let renderer = null;
let canvas = null;
let gl = null;
let raf = 0;
let running = false;
let disposed = false;
let lost = false;
let needsResize = true;
let mounted = false;
let debug = false;
let debugRoot = null;
let lastNow = 0;
let lastDraws = 0;
let lastPrint = 0;
let fault = null;
const samples = [];
const slots = new Set();
const byEl = new Map();
let observer = null;
let resizeObserver = null;
let stopVisibility = null;
let abort = null;

function tokenColor(name) {
  const known = colors.get(name);
  if (known) return known;
  const raw = getComputedStyle(document.documentElement).getPropertyValue(`--${name}`).trim();
  const hex = raw.startsWith("#") ? raw.slice(1) : "";
  const bits = Number.parseInt(hex, 16);
  const channels = Number.isFinite(bits)
    ? [((bits >> 16) & 255) / 255, ((bits >> 8) & 255) / 255, (bits & 255) / 255, 1]
    : [0.949, 0.957, 0.969, 1];
  colors.set(name, channels);
  return channels;
}

function bands() {
  const sections = [...document.querySelectorAll("main > section[data-surface], body > footer[data-surface]")];
  const signals = [...document.querySelectorAll("main > .signal-band[data-surface]")];
  return [...sections, ...signals];
}

function clippedSpan(el) {
  const clip = el.style?.clipPath || "";
  if (!clip || clip === "none") return null;
  const match = /100%\s*([+-])\s*([\d.]+)px/.exec(clip);
  if (!match) return null;
  const shown = match[1] === "-" ? Number(match[2]) : -Number(match[2]);
  return Math.max(0, shown);
}

function cssBox(el) {
  const raw = el.getBoundingClientRect();
  let left = raw.left;
  let top = raw.top;
  let right = raw.right;
  let bottom = raw.bottom;
  const own = clippedSpan(el);
  if (own != null) bottom = Math.min(bottom, top + own);
  let node = el.parentElement;
  while (node && node !== document.documentElement) {
    const span = clippedSpan(node);
    if (span != null) {
      const parent = node.getBoundingClientRect();
      left = Math.max(left, parent.left);
      right = Math.min(right, parent.right);
      top = Math.max(top, parent.top);
      bottom = Math.min(bottom, parent.top + span);
    }
    node = node.parentElement;
  }
  return {
    left,
    top,
    right,
    bottom,
    width: Math.max(0, right - left),
    height: Math.max(0, bottom - top),
  };
}

function deviceRect(box, canvasBox, dpr, bufferH) {
  const left = Math.floor((box.left - canvasBox.left) * dpr);
  const right = Math.ceil((box.right - canvasBox.left) * dpr);
  const top = Math.floor((box.top - canvasBox.top) * dpr);
  const bottom = Math.ceil((box.bottom - canvasBox.top) * dpr);
  return {
    x: left,
    y: bufferH - bottom,
    w: right - left,
    h: bottom - top,
  };
}

function scissorOf(rect, bufferW, bufferH) {
  const x0 = Math.max(0, rect.x);
  const y0 = Math.max(0, rect.y);
  const x1 = Math.min(bufferW, rect.x + rect.w);
  const y1 = Math.min(bufferH, rect.y + rect.h);
  const w = x1 - x0;
  const h = y1 - y0;
  if (w < 1 || h < 1) return null;
  return { x: x0 | 0, y: y0 | 0, w: w | 0, h: h | 0 };
}

function tierAllows(minTier) {
  if (!minTier) return true;
  const current = qualityProfile().tier;
  return (TIER_RANK[current] ?? 0) >= (TIER_RANK[minTier] ?? 0);
}

function summarise(values) {
  if (!values.length) return { median: 0, p95: 0, max: 0 };
  const ordered = values.slice().sort((a, b) => a - b);
  const last = ordered.length - 1;
  return {
    median: ordered[ordered.length >> 1],
    p95: ordered[Math.min(last, Math.ceil(ordered.length * 0.95) - 1)],
    max: ordered[last],
  };
}

export function stageFrameMs() {
  const stats = summarise(samples);
  return {
    n: samples.length,
    median: stats.median,
    p95: stats.p95,
    max: stats.max,
    draws: lastDraws,
    slots: slots.size,
    fault,
  };
}

function resetRendererState() {
  if (!renderer || !gl) return;
  const state = renderer.state;
  state.currentProgram = null;
  state.boundBuffer = null;
  state.framebuffer = null;
  state.viewport.width = null;
  state.viewport.height = null;
  state.blendFunc = { src: gl.ONE, dst: gl.ZERO };
  state.blendEquation = { modeRGB: gl.FUNC_ADD };
  state.depthMask = true;
  state.depthFunc = gl.LEQUAL;
  state.cullFace = false;
  state.uniformLocations = new Map();
  state[gl.BLEND] = undefined;
  state[gl.DEPTH_TEST] = undefined;
  state[gl.CULL_FACE] = undefined;
  state[gl.SCISSOR_TEST] = undefined;
  renderer.currentGeometry = null;
}

function resize() {
  if (!renderer || !canvas) return;
  const box = canvas.getBoundingClientRect();
  let cssW = Math.max(1, box.width);
  let cssH = Math.max(1, box.height);
  if (cssW < 2 || cssH < 2) {
    cssW = Math.max(cssW, window.innerWidth || document.documentElement.clientWidth || 1);
    cssH = Math.max(cssH, window.innerHeight || document.documentElement.clientHeight || 1);
  }
  const cap = qualityProfile().dprCap || 1;
  const raw = Math.min(cap, window.devicePixelRatio || 1);
  const bufferW = Math.max(1, Math.round(cssW * raw));
  const bufferH = Math.max(1, Math.round(cssH * raw));
  if (canvas.width === bufferW && canvas.height === bufferH) {
    needsResize = false;
    return;
  }
  renderer.dpr = bufferW / cssW;
  renderer.setSize(cssW, cssH);
  canvas.style.width = "100%";
  canvas.style.height = "100%";
  needsResize = false;
}

function withSlotViewport(rect, draw) {
  const previous = renderer.setViewport;
  renderer.setViewport = () => {
    renderer.state.viewport.x = rect.x;
    renderer.state.viewport.y = rect.y;
    renderer.state.viewport.width = rect.w;
    renderer.state.viewport.height = rect.h;
    gl.viewport(rect.x, rect.y, rect.w, rect.h);
  };
  try {
    draw();
  } finally {
    renderer.setViewport = previous;
  }
}

function paintColor(rect, scissor, channels) {
  gl.enable(gl.SCISSOR_TEST);
  gl.scissor(scissor.x, scissor.y, scissor.w, scissor.h);
  gl.clearColor(channels[0], channels[1], channels[2], channels[3]);
  gl.clear(gl.COLOR_BUFFER_BIT);
}

function paintFrame() {
  if (!gl || gl.isContextLost()) return 0;
  resize();
  const bufferW = canvas.width;
  const bufferH = canvas.height;
  const dpr = renderer.dpr || 1;
  const canvasBox = canvas.getBoundingClientRect();

  gl.colorMask(true, true, true, true);
  gl.depthMask(true);
  gl.disable(gl.SCISSOR_TEST);
  gl.viewport(0, 0, bufferW, bufferH);
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

  for (const band of bands()) {
    const box = cssBox(band);
    if (box.width < 1 || box.height < 1) continue;
    const rect = deviceRect(box, canvasBox, dpr, bufferH);
    const scissor = scissorOf(rect, bufferW, bufferH);
    if (!scissor) continue;
    const name = SURFACES.includes(band.dataset.surface) ? band.dataset.surface : "paper";
    paintColor(rect, scissor, tokenColor(name));
  }

  let draws = 0;
  for (const slot of slots) {
    const layout = slot.el.getBoundingClientRect();
    if (debug) {
      slot.visible = layout.bottom > 0 && layout.top < window.innerHeight && layout.right > 0 && layout.left < window.innerWidth;
    }
    if (!slot.visible || !tierAllows(slot.minTier) || !slot.scene || !slot.camera) continue;
    const visible = cssBox(slot.el);
    if (layout.width < 2 || layout.height < 2 || visible.width < 1 || visible.height < 1) continue;
    const view = deviceRect(layout, canvasBox, dpr, bufferH);
    const scissor = scissorOf(deviceRect(visible, canvasBox, dpr, bufferH), bufferW, bufferH);
    if (!scissor || view.w < 1 || view.h < 1) continue;
    if (slot.camera.type === "perspective") {
      const aspect = layout.width / layout.height;
      if (Math.abs(slot.camera.aspect - aspect) > 0.0005) slot.camera.perspective({ aspect });
    }
    slot.onFrame?.(slot.dt, { rect: layout, dpr, gl });
    gl.enable(gl.SCISSOR_TEST);
    gl.scissor(scissor.x, scissor.y, scissor.w, scissor.h);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    withSlotViewport(view, () => {
      renderer.render({ scene: slot.scene, camera: slot.camera, clear: false });
    });
    draws += 1;
  }

  gl.disable(gl.SCISSOR_TEST);
  if (debug) paintDebug();
  return draws;
}

function ensureDebug() {
  if (debugRoot) return;
  debugRoot = document.createElement("div");
  debugRoot.className = "stage-debug";
  debugRoot.setAttribute("aria-hidden", "true");
  debugRoot.style.cssText = "position:fixed;inset:0;z-index:60;pointer-events:none;";
  document.body.appendChild(debugRoot);
}

function paintDebug() {
  ensureDebug();
  const stats = stageFrameMs();
  let time = debugRoot.querySelector(".stage-debug-time");
  if (!time) {
    time = document.createElement("p");
    time.className = "stage-debug-time";
    time.style.cssText = "position:fixed;left:12px;bottom:12px;margin:0;padding:0.35rem 0.5rem;background:var(--sage);color:var(--charcoal);font:450 12px/1.3 var(--font-mono, ui-monospace, monospace);";
    debugRoot.appendChild(time);
  }
  time.textContent = `frame ${stats.median.toFixed(1)}ms · ${lastDraws} slots`;
  const marks = [];
  for (const slot of slots) {
    let mark = slot.mark;
    if (!mark) {
      mark = document.createElement("div");
      mark.style.cssText = "position:fixed;border:1px solid var(--sage);box-shadow:inset 0 0 0 1px var(--charcoal);pointer-events:none;";
      debugRoot.appendChild(mark);
      slot.mark = mark;
    }
    const box = slot.el.getBoundingClientRect();
    mark.style.left = `${box.left}px`;
    mark.style.top = `${box.top}px`;
    mark.style.width = `${box.width}px`;
    mark.style.height = `${box.height}px`;
    marks.push(mark);
  }
  for (const child of [...debugRoot.children]) {
    if (child !== time && !marks.includes(child)) child.remove();
  }
}

function frame(now) {
  if (!running || disposed) return;
  const raw = lastNow > 0 ? now - lastNow : 16.7;
  const dt = Math.min(48, Math.max(0, raw));
  lastNow = now;
  for (const slot of slots) slot.dt = dt;
  try {
    if (!lost && !pageHidden()) {
      lastDraws = paintFrame();
      fault = null;
    }
  } catch (error) {
    fault = String(error && error.stack || error);
    lastDraws = 0;
  }
  if (lastNow > 0 && raw > 0 && raw < 80) {
    samples.push(raw);
    if (samples.length > 240) samples.shift();
  }
  if (debug && now - lastPrint > 1000) {
    const stats = stageFrameMs();
    console.info(`frame ${stats.median.toFixed(1)}ms`);
    lastPrint = now;
  }
  if (running && !disposed) raf = requestAnimationFrame(frame);
}

function start() {
  if (running || disposed || pageHidden()) return;
  running = true;
  lastNow = 0;
  raf = requestAnimationFrame(frame);
}

function stop() {
  running = false;
  if (raf) cancelAnimationFrame(raf);
  raf = 0;
}

function bind() {
  abort = new AbortController();
  const signal = abort.signal;
  SURFACES.forEach((name) => tokenColor(name));
  observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      const slot = byEl.get(entry.target);
      if (slot) slot.visible = entry.isIntersecting;
    }
  });
  resizeObserver = new ResizeObserver(() => {
    needsResize = true;
  });
  resizeObserver.observe(document.documentElement);
  window.addEventListener("resize", () => {
    needsResize = true;
  }, { signal });
  window.visualViewport?.addEventListener("resize", () => {
    needsResize = true;
  }, { signal });
  canvas.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
    lost = true;
    document.documentElement.classList.remove("has-stage");
  }, { signal });
  canvas.addEventListener("webglcontextrestored", () => {
    if (disposed) return;
    lost = false;
    resetRendererState();
    needsResize = true;
    document.documentElement.classList.add("has-stage");
    for (const slot of slots) slot.onRestore?.();
  }, { signal });
  window.addEventListener("pagehide", (event) => {
    if (!event.persisted) dispose();
  }, { signal });
  stopVisibility = onPageVisibility((hidden) => {
    if (hidden) stop();
    else start();
  });
}

function webglAvailable(probe) {
  try {
    const attrs = {
      alpha: true,
      antialias: false,
      depth: true,
      stencil: false,
      premultipliedAlpha: false,
    };
    if (probe.getContext("webgl2", attrs)) return true;
    return Boolean(probe.getContext("webgl", attrs));
  } catch {
    return false;
  }
}

function createCanvas() {
  canvas = document.createElement("canvas");
  canvas.className = "stage-canvas";
  canvas.setAttribute("aria-hidden", "true");
  canvas.width = 1;
  canvas.height = 1;
  canvas.style.position = "fixed";
  canvas.style.inset = "0";
  canvas.style.width = "100%";
  canvas.style.height = "100%";
  canvas.style.maxWidth = "100vw";
  canvas.style.zIndex = "-1";
  canvas.style.pointerEvents = "none";
  canvas.style.display = "block";
  if (!webglAvailable(canvas)) {
    canvas.remove();
    canvas = null;
    return false;
  }
  document.body.prepend(canvas);
  try {
    debug = new URLSearchParams(window.location.search).get("debug") === "slots";
  } catch {
    debug = false;
  }
  try {
    renderer = new Renderer({
      canvas,
      width: 1,
      height: 1,
      dpr: 1,
      alpha: true,
      antialias: false,
      depth: true,
      stencil: false,
      premultipliedAlpha: false,
      autoClear: false,
    });
  } catch {
    canvas.remove();
    canvas = null;
    return false;
  }
  gl = renderer.gl;
  if (!gl) {
    canvas.remove();
    canvas = null;
    renderer = null;
    return false;
  }
  renderer.autoClear = false;
  gl.clearColor(0, 0, 0, 0);
  bind();
  resize();
  paintFrame();
  document.documentElement.classList.add("has-stage");
  globalThis.__stageFrameMs = stageFrameMs;
  start();
  return true;
}

export function mountStage() {
  if (mounted) return Boolean(gl);
  mounted = true;
  if (disposed) return false;
  return createCanvas();
}

function unregisterSlot(slot) {
  if (slot.dead) return;
  slot.dead = true;
  slots.delete(slot);
  byEl.delete(slot.el);
  observer?.unobserve(slot.el);
  slot.mark?.remove();
  slot.onDispose?.();
}

export function register({ el, scene, camera, onFrame, minTier, onRestore, onDispose } = {}) {
  if (!el || disposed) return { unregister() {} };
  if (!mounted) mountStage();
  if (!gl) return { unregister() {} };
  const slot = {
    el,
    scene,
    camera,
    onFrame,
    minTier,
    onRestore,
    onDispose,
    visible: true,
    dead: false,
    dt: 16.7,
  };
  slots.add(slot);
  byEl.set(el, slot);
  observer.observe(el);
  needsResize = true;
  return {
    unregister() {
      unregisterSlot(slot);
    },
  };
}

export function dispose() {
  if (disposed) return;
  disposed = true;
  stop();
  for (const slot of [...slots]) unregisterSlot(slot);
  observer?.disconnect();
  observer = null;
  resizeObserver?.disconnect();
  resizeObserver = null;
  stopVisibility?.();
  stopVisibility = null;
  abort?.abort();
  abort = null;
  debugRoot?.remove();
  debugRoot = null;
  document.documentElement.classList.remove("has-stage");
  if (gl && !gl.isContextLost()) {
    const lose = gl.getExtension("WEBGL_lose_context");
    if (lose) lose.loseContext();
  }
  canvas?.remove();
  canvas = null;
  gl = null;
  renderer = null;
  mounted = false;
}

export const stage = {
  register,
  dispose,
  get canvas() {
    return canvas;
  },
  get gl() {
    return gl;
  },
};
