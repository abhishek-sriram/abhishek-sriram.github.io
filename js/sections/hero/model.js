/* Phase 6: geometry for the hero capability model. Pure maths, no DOM, so the same code renders the
   static SVG fallback in index.html (tools/hero-static.mjs) and drives the live figure (figure.js).

   18 vertices: an icosahedron shell (12) and a hexagonal core ring (6).
   36 edges: the shell's 30 edges and the ring's 6 edges.
   Seven shell vertices carry the capability areas from js/data/content.js (CAPABILITY_VERTS order). */

const PHI = (1 + Math.sqrt(5)) / 2;

export const SHELL = [
  [-1, PHI, 0], [1, PHI, 0], [-1, -PHI, 0], [1, -PHI, 0],
  [0, -1, PHI], [0, 1, PHI], [0, -1, -PHI], [0, 1, -PHI],
  [PHI, 0, -1], [PHI, 0, 1], [-PHI, 0, -1], [-PHI, 0, 1],
].map(([x, y, z]) => {
  const n = Math.hypot(x, y, z);
  return [x / n, y / n, z / n];
});

/* Core ring: six points on a circle, tilted so it reads as a separate inner plane. */
const TILT = 0.5;
export const CORE = Array.from({ length: 6 }, (_, i) => {
  const a = (i / 6) * Math.PI * 2;
  const x = Math.cos(a);
  const z = Math.sin(a);
  return [x, z * Math.sin(TILT), z * Math.cos(TILT)];
});

function shellEdges() {
  const out = [];
  const len = Math.hypot(SHELL[0][0] - SHELL[1][0], SHELL[0][1] - SHELL[1][1], SHELL[0][2] - SHELL[1][2]);
  for (let i = 0; i < SHELL.length; i += 1) {
    for (let j = i + 1; j < SHELL.length; j += 1) {
      const d = Math.hypot(SHELL[i][0] - SHELL[j][0], SHELL[i][1] - SHELL[j][1], SHELL[i][2] - SHELL[j][2]);
      if (Math.abs(d - len) < 1e-6) out.push([i, j]);
    }
  }
  return out;
}

export const SHELL_EDGES = shellEdges(); // 30
export const CORE_EDGES = CORE.map((_, i) => [i, (i + 1) % CORE.length]); // 6

/* Shell vertices that carry a capability, in the order of `capabilities` in content.js. */
export const CAPABILITY_VERTS = [5, 1, 9, 3, 10, 7, 2];

export const VIEW = 400; // viewBox is -200..200
export const R_SHELL = 132;
export const R_CORE = 52;
const FOCAL = 560;

export const START = { ax: -0.32, ay: 0.55 };

export function rotate([x, y, z], ax, ay) {
  const cy = Math.cos(ay);
  const sy = Math.sin(ay);
  const x1 = x * cy + z * sy;
  const z1 = -x * sy + z * cy;
  const cx = Math.cos(ax);
  const sx = Math.sin(ax);
  return [x1, y * cx - z1 * sx, y * sx + z1 * cx];
}

/** z < 0 is nearer the viewer. */
export function project([x, y, z], radius) {
  const s = FOCAL / (FOCAL + z * radius);
  return { x: x * radius * s, y: y * radius * s, z, s };
}

/** One frame: projected shell and core points. The core spins against the shell. */
export function frame(ax, ay, spin = 0) {
  return {
    shell: SHELL.map((p) => project(rotate(p, ax, ay), R_SHELL)),
    core: CORE.map((p) => project(rotate(p, ax * 0.6, -ay * 1.4 + spin), R_CORE)),
  };
}

/** Yaw that turns a shell vertex toward the viewer (most negative z after the Y rotation). */
export function faceYaw(vertex) {
  const [x, , z] = SHELL[vertex];
  return Math.atan2(x, -z);
}

/** Depth cue for strokes and dots, 0.25 (far) to 1 (near). */
export function depthAlpha(z) {
  return Math.max(0.25, Math.min(1, 0.62 - z * 0.38));
}
