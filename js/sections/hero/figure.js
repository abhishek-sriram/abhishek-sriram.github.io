/* Phase 6: hero capability model, hand-projected into SVG (no WebGL, no libraries).

   - Geometry lives in model.js: 18 vertices, 36 edges. Seven shell vertices are the capability areas.
   - Decorative for assistive tech (the host is aria-hidden); the capability tabs are the accessible control.
     Clicking a node with a mouse selects the matching tab, as a shortcut.
   - Motion: a slow drift (one turn in about two minutes), a small pointer lean on fine pointers, and a
     short ease that turns the selected capability toward the reader. Nothing loops when it is idle.
   - Quality tier "low" and reduced motion: a still frame; selection snaps instead of turning.
   - The loop runs only while the hero is on screen and the tab is visible. dispose() removes everything. */

import { svgElement } from "../../core/svg.js";
import { qualityTier } from "../../core/quality.js";
import { prefersReducedMotion } from "../../core/motion.js";
import {
  CAPABILITY_VERTS,
  CORE_EDGES,
  SHELL,
  SHELL_EDGES,
  START,
  depthAlpha,
  faceYaw,
  frame,
} from "./model.js";

const DRIFT = 0.00005; // rad per ms
const TURN = 0.075; // ease factor per 16ms toward the selected yaw
const LEAN = 0.05; // pointer lean ease
const TAU = Math.PI * 2;

function wrap(a) {
  return ((((a + Math.PI) % TAU) + TAU) % TAU) - Math.PI;
}

const f1 = (n) => n.toFixed(1);

export function buildFigureSvg(labels) {
  const svg = svgElement("svg", { viewBox: "-200 -200 400 400", focusable: "false", "aria-hidden": "true" });
  svg.setAttribute("class", "hero-model-svg");
  const gCore = svgElement("g", { class: "hm-core" });
  const gShell = svgElement("g", { class: "hm-shell" });
  const gDots = svgElement("g", { class: "hm-dots" });
  const gLabels = svgElement("g", { class: "hm-labels" });
  const coreLines = CORE_EDGES.map(() => gCore.appendChild(svgElement("line", { class: "hm-edge hm-edge-core" })));
  const coreDots = CORE_EDGES.map(() => gCore.appendChild(svgElement("circle", { r: 2, class: "hm-dot hm-dot-core" })));
  const shellLines = SHELL_EDGES.map(([a, b]) =>
    gShell.appendChild(svgElement("line", { class: "hm-edge", "data-a": a, "data-b": b })),
  );
  const shellDots = SHELL.map((_, i) => {
    const cap = CAPABILITY_VERTS.indexOf(i);
    return gDots.appendChild(
      svgElement("circle", { r: cap >= 0 ? 4.5 : 2.25, class: cap >= 0 ? "hm-dot hm-cap" : "hm-dot" }),
    );
  });
  const hits = CAPABILITY_VERTS.map((_, i) =>
    gDots.appendChild(svgElement("circle", { r: 14, class: "hm-hit", "data-cap": i })),
  );
  const texts = CAPABILITY_VERTS.map((_, i) => {
    const t = gLabels.appendChild(svgElement("text", { class: "hm-label" }));
    t.textContent = labels[i] || "";
    return t;
  });
  svg.append(gCore, gShell, gDots, gLabels);
  return { svg, coreLines, coreDots, shellLines, shellDots, hits, texts };
}

export function drawFigure(parts, ax, ay, spin, state = {}) {
  const { shell, core } = frame(ax, ay, spin);
  const { selected = -1, hover = -1, lit = new Set() } = state;
  const hotVert = selected >= 0 ? CAPABILITY_VERTS[selected] : -1;
  const hoverVert = hover >= 0 ? CAPABILITY_VERTS[hover] : -1;

  SHELL_EDGES.forEach(([a, b], i) => {
    const line = parts.shellLines[i];
    line.setAttribute("x1", f1(shell[a].x));
    line.setAttribute("y1", f1(shell[a].y));
    line.setAttribute("x2", f1(shell[b].x));
    line.setAttribute("y2", f1(shell[b].y));
    const hot = a === hotVert || b === hotVert;
    const warm = a === hoverVert || b === hoverVert;
    line.classList.toggle("is-hot", hot);
    line.classList.toggle("is-warm", !hot && warm);
    line.style.opacity = hot || warm ? "1" : depthAlpha((shell[a].z + shell[b].z) / 2).toFixed(2);
  });
  CORE_EDGES.forEach(([a, b], i) => {
    const line = parts.coreLines[i];
    line.setAttribute("x1", f1(core[a].x));
    line.setAttribute("y1", f1(core[a].y));
    line.setAttribute("x2", f1(core[b].x));
    line.setAttribute("y2", f1(core[b].y));
    parts.coreDots[i].setAttribute("cx", f1(core[a].x));
    parts.coreDots[i].setAttribute("cy", f1(core[a].y));
  });
  shell.forEach((p, i) => {
    const dot = parts.shellDots[i];
    dot.setAttribute("cx", f1(p.x));
    dot.setAttribute("cy", f1(p.y));
    dot.style.opacity = depthAlpha(p.z).toFixed(2);
  });
  CAPABILITY_VERTS.forEach((v, i) => {
    const p = shell[v];
    const dot = parts.shellDots[v];
    const isSel = i === selected;
    const isLit = lit.has(i);
    dot.classList.toggle("is-selected", isSel);
    dot.classList.toggle("is-lit", isLit);
    dot.classList.toggle("is-hover", i === hover);
    if (isSel || isLit || i === hover) dot.style.opacity = "1";
    parts.hits[i].setAttribute("cx", f1(p.x));
    parts.hits[i].setAttribute("cy", f1(p.y));
    const text = parts.texts[i];
    const right = p.x >= 0;
    text.setAttribute("x", f1(p.x + (right ? 10 : -10)));
    text.setAttribute("y", f1(p.y + 4));
    text.setAttribute("text-anchor", right ? "start" : "end");
    text.classList.toggle("is-shown", isSel || i === hover || isLit);
    text.classList.toggle("is-selected", isSel);
  });
}

export function mountHeroFigure(host, { labels = [], selected = 0, onPick = null } = {}) {
  if (!host) return null;
  const still = prefersReducedMotion() || qualityTier() === "low";
  const parts = buildFigureSvg(labels);
  host.replaceChildren(parts.svg);
  host.classList.add("is-live");

  let ax = START.ax;
  let ay = faceYaw(CAPABILITY_VERTS[selected]) + 0.45;
  let spin = 0;
  let aimX = 0;
  let aimY = 0;
  let leanX = 0;
  let leanY = 0;
  let target = null; // yaw the model is turning toward
  const state = { selected, hover: -1, lit: new Set() };
  let raf = 0;
  let last = 0;
  let onScreen = true;
  let holding = false; // pointer over the model: hold still so nodes are easy to pick
  const cleanups = [];

  const draw = () => drawFigure(parts, ax + leanY, ay + leanX, spin, state);

  function tick(now) {
    raf = 0;
    if (!onScreen || document.hidden) return;
    const dt = last ? Math.min(48, now - last) : 16;
    last = now;
    const k = dt / 16;
    if (holding && target === null) {
      draw();
      raf = requestAnimationFrame(tick);
      return;
    }
    if (target !== null) {
      const d = wrap(target - ay);
      ay += d * Math.min(1, TURN * k);
      if (Math.abs(d) < 0.002) target = null;
    } else {
      ay += DRIFT * dt;
    }
    spin += DRIFT * 1.6 * dt;
    leanX += (aimX - leanX) * Math.min(1, LEAN * k);
    leanY += (aimY - leanY) * Math.min(1, LEAN * k);
    draw();
    raf = requestAnimationFrame(tick);
  }

  function start() {
    if (still || raf || !onScreen || document.hidden) return;
    last = 0;
    raf = requestAnimationFrame(tick);
  }

  function stop() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  }

  function listen(target_, type, fn, opts) {
    target_.addEventListener(type, fn, opts);
    cleanups.push(() => target_.removeEventListener(type, fn, opts));
  }

  draw();

  const io = new IntersectionObserver((entries) => {
    onScreen = entries.some((entry) => entry.isIntersecting);
    if (onScreen) start();
    else stop();
  });
  io.observe(host);
  cleanups.push(() => io.disconnect());
  listen(document, "visibilitychange", () => (document.hidden ? stop() : start()));

  const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  if (fine) {
    const zone = host.closest(".hero") || host;
    if (!still) {
      listen(
        zone,
        "pointermove",
        (event) => {
          aimX = (event.clientX / window.innerWidth - 0.5) * 0.35;
          aimY = (event.clientY / window.innerHeight - 0.5) * 0.2;
        },
        { passive: true },
      );
      listen(zone, "pointerleave", () => {
        aimX = 0;
        aimY = 0;
      });
    }
    listen(parts.svg, "pointerenter", () => {
      holding = true;
    });
    listen(parts.svg, "pointerover", (event) => {
      const hit = event.target.closest?.(".hm-hit");
      state.hover = hit ? Number(hit.dataset.cap) : -1;
      if (still || !raf) draw();
    });
    listen(parts.svg, "pointerleave", () => {
      holding = false;
      state.hover = -1;
      if (still || !raf) draw();
    });
  }
  /* A click or tap on a capability node picks the matching tab (a shortcut; the tabs stay the real control). */
  listen(parts.svg, "click", (event) => {
    const hit = event.target.closest?.(".hm-hit");
    if (hit && onPick) onPick(Number(hit.dataset.cap));
  });

  start();

  return {
    select(index) {
      state.selected = index;
      const yaw = faceYaw(CAPABILITY_VERTS[index]) + 0.45;
      if (still) {
        ay = yaw;
        draw();
      } else {
        target = ay + wrap(yaw - ay);
        if (!raf) draw();
        start();
      }
    },
    light(indices = []) {
      state.lit = new Set(indices);
      if (still || !raf) draw();
    },
    isRunning: () => Boolean(raf),
    dispose() {
      stop();
      cleanups.splice(0).forEach((fn) => fn());
      host.classList.remove("is-live");
    },
  };
}
