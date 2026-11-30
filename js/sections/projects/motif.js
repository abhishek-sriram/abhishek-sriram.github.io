import { svgElement } from "../../core/svg.js";

const VIEW_W = 320;
const VIEW_H = 180;
const COLS = 4;
const ROWS = 3;
const PAD_X = 28;
const PAD_Y = 24;

function titleSeed(title) {
  let hash = 2166136261;
  for (let index = 0; index < title.length; index += 1) {
    hash ^= title.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function unitStream(seed) {
  let value = seed || 1;
  return () => {
    value = (Math.imul(value, 1664525) + 1013904223) >>> 0;
    return value / 4294967296;
  };
}

function gridPoint(col, row) {
  const spanX = VIEW_W - PAD_X * 2;
  const spanY = VIEW_H - PAD_Y * 2;
  return {
    x: PAD_X + (col / (COLS - 1)) * spanX,
    y: PAD_Y + (row / (ROWS - 1)) * spanY,
    col,
    row,
  };
}

/** Axis-aligned grid graph: nodes on a lattice, edges never cross. */
export function motifGraph(title) {
  const random = unitStream(titleSeed(title));
  const cells = [];
  for (let row = 0; row < ROWS; row += 1) {
    for (let col = 0; col < COLS; col += 1) {
      cells.push(gridPoint(col, row));
    }
  }

  const keep = new Array(cells.length).fill(false);
  const target = 6 + Math.floor(random() * 4);
  const order = cells.map((_, index) => index).sort((a, b) => {
    const da = random();
    const db = random();
    return da - db || a - b;
  });
  for (let index = 0; index < target && index < order.length; index += 1) {
    keep[order[index]] = true;
  }
  if (!keep.some(Boolean)) keep[0] = true;

  const nodes = [];
  const indexOf = new Map();
  cells.forEach((cell, index) => {
    if (!keep[index]) return;
    indexOf.set(index, nodes.length);
    nodes.push({ x: cell.x, y: cell.y });
  });

  const seen = new Set();
  const edges = [];
  const link = (a, b) => {
    if (a == null || b == null || a === b) return;
    const key = a < b ? `${a}-${b}` : `${b}-${a}`;
    if (seen.has(key)) return;
    seen.add(key);
    edges.push([a, b]);
  };

  for (let row = 0; row < ROWS; row += 1) {
    for (let col = 0; col < COLS; col += 1) {
      const here = row * COLS + col;
      if (!keep[here]) continue;
      if (col + 1 < COLS) {
        const right = here + 1;
        if (keep[right] && random() > 0.28) link(indexOf.get(here), indexOf.get(right));
      }
      if (row + 1 < ROWS) {
        const below = here + COLS;
        if (keep[below] && random() > 0.28) link(indexOf.get(here), indexOf.get(below));
      }
    }
  }

  if (!edges.length && nodes.length > 1) {
    for (let index = 0; index < nodes.length - 1; index += 1) link(index, index + 1);
  }

  return { nodes, edges };
}

function drawGraph(svg, nodes, edges, depth) {
  svg.replaceChildren();
  svg.setAttribute("viewBox", `0 0 ${VIEW_W} ${VIEW_H}`);
  svg.setAttribute("fill", "none");
  const keepNode = depth == null ? () => true : (index) => index % 3 === depth;
  const keepEdge = depth == null ? () => true : ([from]) => from % 3 === depth;

  edges.forEach((edge) => {
    if (!keepEdge(edge)) return;
    const [from, to] = edge;
    const a = nodes[from];
    const b = nodes[to];
    if (!a || !b) return;
    svg.append(
      svgElement("line", {
        x1: a.x.toFixed(1),
        y1: a.y.toFixed(1),
        x2: b.x.toFixed(1),
        y2: b.y.toFixed(1),
        "stroke-width": "1.25",
        "stroke-linecap": "square",
      }),
    );
  });

  nodes.forEach((node, index) => {
    if (!keepNode(index)) return;
    svg.append(
      svgElement("circle", {
        cx: node.x.toFixed(1),
        cy: node.y.toFixed(1),
        r: index === 0 ? "5" : "3",
      }),
    );
  });
}

export function paintMotif(svg, title) {
  const { nodes, edges } = motifGraph(title);
  drawGraph(svg, nodes, edges, null);
}

export function paintMotifLayer(svg, title, depth) {
  const { nodes, edges } = motifGraph(title);
  drawGraph(svg, nodes, edges, depth);
}
