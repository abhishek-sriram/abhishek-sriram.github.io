/* Phase 9: the closing octahedron. Pure geometry plus a string renderer, so the same code writes the
   static SVG into index.html (tools/sections-static.mjs) and redraws it live (contact.js).
   An outer octahedron (6 vertices, 12 edges), a smaller inner one turning the other way, and one
   equatorial orbit. Projection and depth cues are shared with the hero model. */
import { depthAlpha, project, rotate } from "../hero/model.js";

const OUTER = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
const EDGES = [];
for (let i = 0; i < 6; i += 1) {
  for (let j = i + 1; j < 6; j += 1) {
    // Opposite vertices are the only non-adjacent pairs.
    if (OUTER[i].some((v, k) => v !== 0 && OUTER[j][k] === -v)) continue;
    EDGES.push([i, j]);
  }
}
export const OCTA_EDGES = EDGES; // 12

const R_OUT = 118;
const R_IN = 46;
const R_ORBIT = 150;
const ORBIT_N = 48;
export const VIEW = 340; // viewBox -170..170
export const APEX = 2; // top vertex, drawn in sage
export const MARK = 4; // one front vertex, drawn in violet
export const START = { ax: -0.38, ay: 0.62, spin: 0 };

const ORBIT = Array.from({ length: ORBIT_N }, (_, i) => {
  const a = (i / ORBIT_N) * Math.PI * 2;
  return [Math.cos(a), 0, Math.sin(a)];
});

export function octaFrame(ax, ay, spin) {
  return {
    outer: OUTER.map((p) => project(rotate(p, ax, ay), R_OUT)),
    inner: OUTER.map((p) => project(rotate(p, ax * 0.7 + 0.5, -ay * 1.3 + spin), R_IN)),
    orbit: ORBIT.map((p) => project(rotate(p, ax + 0.22, ay * 0.5), R_ORBIT)),
  };
}

const f1 = (n) => n.toFixed(1);
const f2 = (n) => n.toFixed(2);

function lineAttrs(a, b) {
  const z = (a.z + b.z) / 2;
  return `x1="${f1(a.x)}" y1="${f1(a.y)}" x2="${f1(b.x)}" y2="${f1(b.y)}" stroke-opacity="${f2(depthAlpha(z))}"`;
}

function orbitPath(points) {
  return points.map((p, i) => `${i ? "L" : "M"}${f1(p.x)} ${f1(p.y)}`).join("") + "Z";
}

/* Static markup for the first frame. Element order is fixed so the live renderer can update in place. */
export function octaSvg() {
  const fr = octaFrame(START.ax, START.ay, START.spin);
  const h = VIEW / 2;
  const outer = EDGES.map(([i, j]) => `<line class="oc-edge" ${lineAttrs(fr.outer[i], fr.outer[j])}/>`).join("");
  const inner = EDGES.map(([i, j]) => `<line class="oc-inner" ${lineAttrs(fr.inner[i], fr.inner[j])}/>`).join("");
  const dots = fr.outer
    .map((p, i) => {
      const cls = i === APEX ? "oc-dot oc-apex" : i === MARK ? "oc-dot oc-mark" : "oc-dot";
      return `<circle class="${cls}" cx="${f1(p.x)}" cy="${f1(p.y)}" r="${i === APEX || i === MARK ? 4 : 2.6}" fill-opacity="${f2(depthAlpha(p.z))}"/>`;
    })
    .join("");
  return `<svg class="oc-svg" viewBox="${-h} ${-h} ${VIEW} ${VIEW}" focusable="false" aria-hidden="true"><path class="oc-orbit" d="${orbitPath(fr.orbit)}"/><g class="oc-inner-g">${inner}</g><g class="oc-outer-g">${outer}</g><g class="oc-dots">${dots}</g></svg>`;
}

/* Element lists for the live renderer, collected once. */
export function octaParts(svg) {
  return {
    edges: [...svg.querySelectorAll(".oc-edge")],
    inner: [...svg.querySelectorAll(".oc-inner")],
    dots: [...svg.querySelectorAll(".oc-dot")],
    orbit: svg.querySelector(".oc-orbit"),
  };
}

/* Live redraw: updates the existing elements in place. */
export function drawOcta(parts, ax, ay, spin) {
  const fr = octaFrame(ax, ay, spin);
  const set = (el, a, b) => {
    el.setAttribute("x1", f1(a.x));
    el.setAttribute("y1", f1(a.y));
    el.setAttribute("x2", f1(b.x));
    el.setAttribute("y2", f1(b.y));
    el.setAttribute("stroke-opacity", f2(depthAlpha((a.z + b.z) / 2)));
  };
  parts.edges.forEach((el, k) => set(el, fr.outer[EDGES[k][0]], fr.outer[EDGES[k][1]]));
  parts.inner.forEach((el, k) => set(el, fr.inner[EDGES[k][0]], fr.inner[EDGES[k][1]]));
  parts.dots.forEach((el, i) => {
    el.setAttribute("cx", f1(fr.outer[i].x));
    el.setAttribute("cy", f1(fr.outer[i].y));
    el.setAttribute("fill-opacity", f2(depthAlpha(fr.outer[i].z)));
  });
  parts.orbit?.setAttribute("d", orbitPath(fr.orbit));
}
