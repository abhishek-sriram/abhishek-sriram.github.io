import { clamp } from "../core/clamp.js";
import { duration, ease } from "../core/motion.config.js";
import { prefersReducedMotion } from "../core/motion.js";
import { scrollToTarget } from "../core/scroll.js";
import { stageIn } from "../core/stageIn.js";
import { svgElement } from "../core/svg.js";
import { initExplode } from "./systems/explode.js";

const mobileQuery = window.matchMedia("(max-width: 719px)");
const nodePad = 16;
const nodeGapMax = 48;
const nodeGapMin = 24;
const minFont = 14;

function confirmedOnly(items) {
  return (items || []).filter((item) => item && item.status === "confirmed");
}

function fieldText(value) {
  if (value == null || value === "") return "";
  if (Array.isArray(value)) return value.filter(Boolean).join(", ");
  return String(value);
}

function ioText(node) {
  const parts = [];
  const inputs = fieldText(node.inputs);
  const outputs = fieldText(node.outputs);
  if (inputs) parts.push(`In: ${inputs}`);
  if (outputs) parts.push(`Out: ${outputs}`);
  return parts.join(" ");
}

function appendBriefFields(list, node) {
  const rows = [
    ["What it does", fieldText(node.what)],
    ["Why it exists", fieldText(node.why)],
    ["Technologies", fieldText(node.technologies)],
    ["Inputs and outputs", ioText(node)],
    ["Engineering considerations", fieldText(node.considerations)],
  ];
  rows.forEach(([label, text]) => {
    if (!text) return;
    const term = document.createElement("dt");
    term.textContent = label;
    const detail = document.createElement("dd");
    detail.textContent = text;
    list.append(term, detail);
  });
}

export function initSystems(systems) {
  const section = document.getElementById("systems");
  const workbench = section?.querySelector(".workbench");
  if (!section || !workbench || !systems?.length) return;

  const gsap = window.gsap;
  const catalogue = confirmedOnly(systems);
  const system = catalogue[0];
  if (!system) return;

  const nodes = confirmedOnly(system.nodes);
  const nodeIds = new Set(nodes.map((node) => node.id));
  const edges = (system.edges || []).filter(
    (edge) => nodeIds.has(edge.from) && nodeIds.has(edge.to),
  );
  const pathIds = (system.path || nodes.map((node) => node.id)).filter((id) =>
    nodeIds.has(id),
  );

  const diagram = workbench.querySelector(".diagram");
  const pivot = workbench.querySelector(".stack-pivot");
  const svg = workbench.querySelector(".diagram-draw");
  const nodesRoot = workbench.querySelector(".diagram-nodes");
  const stepper = workbench.querySelector(".stepper");
  const connections = workbench.querySelector(".system-connections");
  const kind = workbench.querySelector(".brief-kind");
  const title = workbench.querySelector(".brief-title");
  const briefFieldsRoot = workbench.querySelector(".brief-fields");
  const brief = workbench.querySelector("#component-brief");
  const traceStep = workbench.querySelector(".trace-step");
  const textRoot = workbench.querySelector(".system-text");
  const traceButton = workbench.querySelector(".trace-request");
  const prevButton = workbench.querySelector(".trace-prev");
  const nextButton = workbench.querySelector(".trace-next");
  const readButton = workbench.querySelector(".read-as-text");
  const traceLive = workbench.querySelector(".systems-live");

  const probe = document.createElement("span");
  probe.className = "label-probe";
  probe.setAttribute("aria-hidden", "true");
  workbench.append(probe);

  const nodeButtons = new Map();
  const nodeBoxes = new Map();
  const outlinePaths = new Map();
  const edgePaths = new Map();
  const edgeTags = new Map();
  const stamped = new Set();

  let selectedId = pathIds[0] || nodes[0]?.id || null;
  let boardSize = { w: 0, h: 0 };
  let layoutPad = { x: 12, y: 16 };
  let layoutFrame = 0;
  let lastLayoutWidth = 0;
  let briefKey = "";
  let tracing = false;
  let traceIndex = 0;
  let traceTween = null;
  let travelPaths = [];
  let traceDot = null;
  let reading = false;
  let explode = null;

  function reduced() {
    return prefersReducedMotion();
  }

  function nodeById(id) {
    return nodes.find((node) => node.id === id) || null;
  }

  function labelFor(id) {
    return nodeById(id)?.label || id;
  }

  function parseHash(hash) {
    if (!hash || hash === "#") return null;
    let raw;
    try {
      raw = decodeURIComponent(hash.slice(1));
    } catch {
      return null;
    }
    if (raw === "systems") return { nodeId: null };
    if (raw.startsWith("systems/")) {
      const parts = raw.split("/");
      const maybeNode = parts[1] || null;
      if (maybeNode && nodeIds.has(maybeNode)) return { nodeId: maybeNode };
      if (maybeNode === system.id && parts[2] && nodeIds.has(parts[2])) {
        return { nodeId: parts[2] };
      }
      return { nodeId: null };
    }
    if (nodeIds.has(raw)) return { nodeId: raw };
    return null;
  }

  function hashFor(nodeId) {
    return `#systems/${nodeId}`;
  }

  function writeHash(nodeId) {
    const next = hashFor(nodeId);
    if (location.hash === next) return;
    history.pushState(null, "", next);
  }

  function measureText(text, fontSize = minFont) {
    probe.style.fontSize = `${fontSize}px`;
    probe.textContent = text;
    return probe.getBoundingClientRect().width;
  }

  function wrapLabel(label, maxWidth = 160) {
    const words = label.split(/\s+/).filter(Boolean);
    if (!words.length) return [""];
    if (words.length === 1 || measureText(label) <= maxWidth) return [label];
    let best = null;
    for (let split = 1; split < words.length; split += 1) {
      const first = words.slice(0, split).join(" ");
      const second = words.slice(split).join(" ");
      if (/^[+]/.test(second)) continue;
      const width = Math.max(measureText(first), measureText(second));
      if (!best || width < best.width) best = { lines: [first, second], width };
    }
    if (!best) {
      for (let split = 1; split < words.length; split += 1) {
        const first = words.slice(0, split).join(" ");
        const second = words.slice(split).join(" ");
        const width = Math.max(measureText(first), measureText(second));
        if (!best || width < best.width) best = { lines: [first, second], width };
      }
    }
    return best?.lines || [label];
  }

  function sizeNode(label, wrapAt = 140) {
    let lines = wrapLabel(label, wrapAt);
    if (lines.length > 2) {
      lines = [lines[0], lines.slice(1).join(" ")];
    }
    let lineWidth = Math.max(...lines.map((line) => measureText(line)), 1);
    const words = label.split(/\s+/).filter(Boolean);
    if (words.length > 2 && lines.length < 2) {
      const tighter = Math.max(measureText(words[0]), wrapAt * 0.7);
      lines = wrapLabel(label, tighter);
      if (lines.length > 2) lines = [lines[0], lines.slice(1).join(" ")];
      lineWidth = Math.max(...lines.map((line) => measureText(line)), 1);
    }
    const lineHeight = minFont * 1.3;
    return {
      lines,
      w: Math.ceil(lineWidth + nodePad * 2),
      h: Math.ceil(lines.length * lineHeight + nodePad * 2),
      text: lines.join("\n"),
    };
  }

  function layoutBoard(maxWidth = 0) {
    const cols = Math.max(...nodes.map((node) => node.col)) + 1;
    const rows = Math.max(...nodes.map((node) => node.row)) + 1;
    const budget = maxWidth > 0 ? maxWidth : Number.POSITIVE_INFINITY;
    let wrapAt = 150;
    let gap = nodeGapMax;
    let boxes = new Map();
    for (let attempt = 0; attempt < 20; attempt += 1) {
      const sizes = new Map();
      nodes.forEach((node) => sizes.set(node.id, sizeNode(node.label, wrapAt)));
      const colWidths = Array.from({ length: cols }, () => 0);
      const rowHeights = Array.from({ length: rows }, () => 0);
      nodes.forEach((node) => {
        const size = sizes.get(node.id);
        colWidths[node.col] = Math.max(colWidths[node.col], size.w);
        rowHeights[node.row] = Math.max(rowHeights[node.row], size.h);
      });
      const colX = [];
      let x = layoutPad.x;
      colWidths.forEach((width) => {
        colX.push(x);
        x += width + gap;
      });
      const rowY = [];
      let y = layoutPad.y;
      rowHeights.forEach((height) => {
        rowY.push(y);
        y += height + gap;
      });
      const width = Math.ceil(x - gap + layoutPad.x);
      const height = Math.ceil(y - gap + layoutPad.y);
      boxes = new Map();
      nodes.forEach((node) => {
        const size = sizes.get(node.id);
        const bw = colWidths[node.col];
        const bh = rowHeights[node.row];
        const left = colX[node.col] + (bw - size.w) / 2;
        const top = rowY[node.row];
        boxes.set(node.id, {
          x: left,
          y: top,
          w: size.w,
          h: bh,
          cx: left + size.w / 2,
          cy: top + bh / 2,
          text: size.text,
        });
      });
      boardSize = { w: width, h: height };
      if (width <= budget) break;
      if (wrapAt > 72) wrapAt -= 8;
      else if (gap > nodeGapMin) gap -= 4;
      else break;
    }
    return boxes;
  }

  function fillBrief(node) {
    const key = node?.id || "";
    if (key === briefKey) return;
    briefKey = key;

    const paint = () => {
      kind.textContent = node?.kind || "";
      title.textContent = node?.label || "";
      briefFieldsRoot.replaceChildren();
      if (node) appendBriefFields(briefFieldsRoot, node);
      if (traceLive && node && !tracing) {
        traceLive.textContent = `Selected ${node.label}`;
      }
    };

    if (reduced() || !brief || !window.gsap) {
      paint();
      return;
    }

    window.gsap.to(brief, {
      opacity: 0,
      y: 6,
      duration: duration.ui,
      ease: ease.snap,
      overwrite: true,
      onComplete: () => {
        paint();
        window.gsap.fromTo(
          brief,
          { opacity: 0, y: 8 },
          { opacity: 1, y: 0, duration: duration.surface, ease: ease.settle, overwrite: true },
        );
      },
    });
  }

  function makePath(className) {
    const path = svgElement("path");
    path.setAttribute("class", className);
    path.setAttribute("pathLength", "1");
    path.setAttribute("stroke-dasharray", "1");
    path.setAttribute("stroke-dashoffset", "0");
    return path;
  }

  function makeEdgeTag(label) {
    const group = svgElement("g");
    group.setAttribute("class", "edge-tag");
    const rect = svgElement("rect");
    rect.setAttribute("class", "edge-tag-fill");
    rect.setAttribute("rx", "0");
    rect.setAttribute("ry", "0");
    const text = svgElement("text");
    text.setAttribute("class", "edge-tag-text");
    text.setAttribute("text-anchor", "middle");
    text.setAttribute("dominant-baseline", "middle");
    text.textContent = label;
    group.append(rect, text);
    return { group, rect, text, label };
  }

  function fieldList(node) {
    const list = document.createElement("dl");
    appendBriefFields(list, node);
    return list;
  }

  function buildTextFallback() {
    if (!textRoot) return;
    textRoot.replaceChildren();
    const list = document.createElement("ol");
    nodes.forEach((node) => {
      const item = document.createElement("li");
      const name = document.createElement("strong");
      name.textContent = `${node.label}.`;
      item.append(name, " ");
      const parts = [node.what, node.why, fieldText(node.considerations)].filter(Boolean);
      item.append(document.createTextNode(parts.join(" ")));
      list.append(item);
    });
    textRoot.append(list);
  }

  function clearDraw() {
    svg.replaceChildren();
    nodesRoot.replaceChildren();
    stepper.replaceChildren();
    nodeButtons.clear();
    nodeBoxes.clear();
    outlinePaths.clear();
    edgePaths.clear();
    edgeTags.clear();
    travelPaths = [];
    traceDot = null;
  }

  function mount() {
    cancelTrace({ keepMode: true });
    clearDraw();
    const avail = Math.max(320, (diagram?.clientWidth || 960) - 4);
    const boxes = layoutBoard(avail);
    boxes.forEach((box, id) => nodeBoxes.set(id, box));
    nodesRoot.style.width = `${boardSize.w}px`;
    nodesRoot.style.height = `${boardSize.h}px`;
    diagram.setAttribute("aria-label", `${system.title} architecture`);
    stepper.setAttribute("aria-label", `${system.title} components`);

    const crumbGroup = svgElement("g");
    crumbGroup.setAttribute("class", "trace-crumbs");
    traceDot = svgElement("circle");
    traceDot.setAttribute("class", "trace-dot");
    traceDot.setAttribute("r", "3.5");
    traceDot.setAttribute("opacity", "0");

    nodes.forEach((node) => {
      const box = boxes.get(node.id);
      const button = document.createElement("button");
      button.type = "button";
      button.className = "node";
      button.dataset.id = node.id;
      button.style.left = `${box.x}px`;
      button.style.top = `${box.y}px`;
      button.style.width = `${box.w}px`;
      button.style.height = `${box.h}px`;
      button.setAttribute("aria-label", `${node.label}, ${node.kind}`);
      button.setAttribute("aria-pressed", "false");
      button.setAttribute("aria-controls", "component-brief");
      if (stamped.has(node.id)) button.classList.add("is-stamped");
      const frame = svgElement("svg");
      frame.setAttribute("class", "node-frame");
      frame.setAttribute("aria-hidden", "true");
      frame.setAttribute("viewBox", "0 0 100 100");
      frame.setAttribute("preserveAspectRatio", "none");
      const outline = makePath("node-outline");
      outline.dataset.node = node.id;
      outline.setAttribute("d", "M1 1H99V99H1Z");
      frame.append(outline);
      const name = document.createElement("span");
      name.className = "node-name";
      name.setAttribute("aria-hidden", "true");
      name.textContent = box.text;
      const stampMark = document.createElement("span");
      stampMark.className = "node-stamp";
      stampMark.setAttribute("aria-hidden", "true");
      button.append(frame, name, stampMark);
      nodesRoot.append(button);
      nodeButtons.set(node.id, button);
      outlinePaths.set(node.id, outline);
    });

    edges.forEach((edge, index) => {
      const path = makePath("edge-line");
      path.dataset.from = edge.from;
      path.dataset.to = edge.to;
      path.dataset.index = String(index);
      svg.append(path);
      edgePaths.set(index, path);
      if (edge.label) {
        const tag = makeEdgeTag(edge.label);
        svg.append(tag.group);
        edgeTags.set(index, tag);
      }
    });

    svg.append(crumbGroup, traceDot);

    nodes.forEach((node, index) => {
      const item = document.createElement("li");
      item.className = "step";
      item.dataset.step = node.id;
      if (stamped.has(node.id)) item.classList.add("is-stamped");
      const mark = document.createElement("span");
      mark.className = "step-mark";
      mark.setAttribute("aria-hidden", "true");
      const button = document.createElement("button");
      button.type = "button";
      button.className = "step-toggle";
      const panelId = `step-panel-${system.id}-${node.id}`;
      button.id = `step-trigger-${system.id}-${node.id}`;
      button.setAttribute("aria-controls", panelId);
      const open = node.id === selectedId;
      button.setAttribute("aria-expanded", open ? "true" : "false");
      const indexText = document.createElement("span");
      indexText.className = "step-index";
      indexText.textContent = String(index + 1).padStart(2, "0");
      const name = document.createElement("span");
      name.className = "step-name";
      name.textContent = node.label;
      button.append(indexText, name);
      const panel = document.createElement("div");
      panel.className = "step-panel";
      panel.id = panelId;
      panel.setAttribute("role", "region");
      panel.setAttribute("aria-labelledby", button.id);
      panel.hidden = !open;
      if (open) item.classList.add("is-open");
      const kindLabel = document.createElement("p");
      kindLabel.className = "label";
      kindLabel.textContent = node.kind;
      panel.append(kindLabel, fieldList(node));
      item.append(mark, button, panel);
      stepper.append(item);
    });

    buildTextFallback();
    connections.replaceChildren();
    connections.setAttribute("aria-label", "Connections");
    edges.forEach((edge) => {
      const item = document.createElement("li");
      const from = labelFor(edge.from);
      const to = labelFor(edge.to);
      item.textContent = edge.label ? `${from} to ${to} (${edge.label})` : `${from} to ${to}`;
      connections.append(item);
    });
  }

  function routeEdge(a, b, lane) {
    const shift = lane * 12;
    const dx = b.cx - a.cx;
    const dy = b.cy - a.cy;
    if (Math.abs(dy) < 1.5) {
      const sx = dx >= 0 ? a.x + a.w : a.x;
      const ex = dx >= 0 ? b.x : b.x + b.w;
      const y = a.cy + shift;
      return `M${sx} ${y}H${ex}`;
    }
    if (Math.abs(dx) < 1.5) {
      const sy = dy >= 0 ? a.y + a.h : a.y;
      const ey = dy >= 0 ? b.y : b.y + b.h;
      const x = a.cx + shift;
      return `M${x} ${sy}V${ey}`;
    }
    const sy = dy >= 0 ? a.y + a.h : a.y;
    const ey = dy >= 0 ? b.y : b.y + b.h;
    const sx = a.cx + shift;
    const ex = b.cx + shift;
    const mid = sy + (ey - sy) * 0.5;
    return `M${sx} ${sy}V${mid}H${ex}V${ey}`;
  }

  function screenToSvg(clientX, clientY) {
    if (!svg?.createSVGPoint || !svg.getScreenCTM) return null;
    const ctm = svg.getScreenCTM();
    if (!ctm) return null;
    const point = svg.createSVGPoint();
    point.x = clientX;
    point.y = clientY;
    const local = point.matrixTransform(ctm.inverse());
    return { x: local.x, y: local.y };
  }

  function measuredBox(id) {
    const button = nodeButtons.get(id);
    const fallback = nodeBoxes.get(id);
    if (!button) return fallback;
    const rect = button.getBoundingClientRect();
    if (rect.width < 2 || rect.height < 2) return fallback;
    const topLeft = screenToSvg(rect.left, rect.top);
    const bottomRight = screenToSvg(rect.right, rect.bottom);
    if (!topLeft || !bottomRight) return fallback;
    const x = Math.min(topLeft.x, bottomRight.x);
    const y = Math.min(topLeft.y, bottomRight.y);
    const w = Math.abs(bottomRight.x - topLeft.x);
    const h = Math.abs(bottomRight.y - topLeft.y);
    return { x, y, w, h, cx: x + w / 2, cy: y + h / 2 };
  }

  function routeAllEdges(offsetMap) {
    const lanes = laneFor(edges);
    const useMeasured = Boolean(offsetMap && offsetMap.size);
    const boxes = new Map();
    nodeBoxes.forEach((box, id) => {
      boxes.set(id, useMeasured ? measuredBox(id) || box : box);
    });
    edgePaths.forEach((path, index) => {
      const edge = edges[index];
      const from = boxes.get(edge.from);
      const to = boxes.get(edge.to);
      if (!from || !to) {
        path.setAttribute("d", "");
        path.style.removeProperty("transform");
        return;
      }
      path.setAttribute("d", routeEdge(from, to, lanes.get(edge) || 0));
      path.style.removeProperty("transform");
      const tag = edgeTags.get(index);
      if (tag) {
        tag.group.style.removeProperty("transform");
        placeTag(tag, path, boxes);
      }
    });
  }

  function laneFor(list) {
    const pairs = new Map();
    list.forEach((edge) => {
      const key = [edge.from, edge.to].sort().join("~");
      if (!pairs.has(key)) pairs.set(key, []);
      pairs.get(key).push(edge);
    });
    const lanes = new Map();
    pairs.forEach((group) => {
      if (group.length < 2) return;
      group.forEach((edge, index) => lanes.set(edge, index - (group.length - 1) / 2));
    });
    const byTarget = new Map();
    list.forEach((edge) => {
      if (lanes.has(edge)) return;
      if (!byTarget.has(edge.to)) byTarget.set(edge.to, []);
      byTarget.get(edge.to).push(edge);
    });
    byTarget.forEach((group) => {
      group.forEach((edge, index) => lanes.set(edge, index - (group.length - 1) / 2));
    });
    return lanes;
  }

  function overlapsBox(x, y, w, h, box, pad = 6) {
    return !(
      x + w / 2 + pad < box.x ||
      x - w / 2 - pad > box.x + box.w ||
      y + h / 2 + pad < box.y ||
      y - h / 2 - pad > box.y + box.h
    );
  }

  function placeTag(tag, path, boxes) {
    if (!tag || !path.getTotalLength) return;
    const length = path.getTotalLength();
    if (!length) return;
    const point = path.getPointAtLength(length / 2);
    const textWidth = Math.max(measureText(tag.label, 12), 24);
    const tw = textWidth + 14;
    const th = 20;
    let x = point.x;
    let y = point.y;
    const candidates = [
      [0, 0],
      [0, -18],
      [0, 18],
      [20, 0],
      [-20, 0],
      [16, -16],
      [-16, -16],
      [16, 16],
      [-16, 16],
    ];
    for (const [dx, dy] of candidates) {
      const cx = point.x + dx;
      const cy = point.y + dy;
      const hit = [...boxes.values()].some((box) => overlapsBox(cx, cy, tw, th, box));
      if (!hit) {
        x = cx;
        y = cy;
        break;
      }
    }
    tag.rect.setAttribute("x", String(x - tw / 2));
    tag.rect.setAttribute("y", String(y - th / 2));
    tag.rect.setAttribute("width", String(tw));
    tag.rect.setAttribute("height", String(th));
    tag.text.setAttribute("x", String(x));
    tag.text.setAttribute("y", String(y + 0.5));
  }

  function boardFit() {
    if (!diagram || boardSize.w < 2) return null;
    const availW = Math.max(1, diagram.clientWidth || diagram.getBoundingClientRect().width || 1);
    const armed = explode?.isArmed();
    // Explode + stack rotateY expands the right edge past the flat board box.
    const bleed = armed ? 1.28 : 1;
    const gutter = armed ? 36 : 8;
    const floor = armed ? 0.72 : 0.78;
    const scale = Math.min(1, Math.max(floor, (availW - gutter) / (boardSize.w * bleed)));
    const used = boardSize.w * scale;
    const slack = Math.max(0, availW - used);
    // Keep explode flush-left; rotateY expands the far edge past a centered board.
    const ox = armed ? 0 : slack / 2;
    const oy = 8;
    return { scale, ox, oy, w: boardSize.w, h: boardSize.h };
  }

  function placeBoard(fit) {
    if (!fit || !pivot) return;
    const width = `${fit.w}px`;
    const height = `${fit.h}px`;
    const depthPad = explode?.isArmed() ? 88 : 0;
    const frameH = fit.h * fit.scale + fit.oy * 2 + depthPad;
    diagram.style.height = `${frameH}px`;
    diagram.style.minHeight = `${frameH}px`;
    nodesRoot.style.width = width;
    nodesRoot.style.height = height;
    nodesRoot.style.left = "0";
    nodesRoot.style.top = "0";
    svg.setAttribute("viewBox", `0 0 ${fit.w} ${fit.h}`);
    svg.style.width = width;
    svg.style.height = height;
    svg.style.left = "0";
    svg.style.top = "0";
    pivot.style.transformOrigin = "50% 45%";
    pivot.style.setProperty("--board-scale", String(fit.scale));
    if (explode?.isArmed()) {
      pivot.style.transform = "";
      pivot.style.setProperty("--board-ox", `${fit.ox}px`);
      pivot.style.setProperty("--board-oy", `${fit.oy}px`);
    } else {
      pivot.style.removeProperty("--board-ox");
      pivot.style.removeProperty("--board-oy");
      pivot.style.transform = `translate(${fit.ox}px, ${fit.oy}px) scale(${fit.scale})`;
      pivot.style.transformOrigin = "0 0";
    }
  }

  function tightenExplodeFit() {
    if (!explode?.isArmed() || !diagram || !pivot || !nodesRoot) return;
    const frame = diagram.getBoundingClientRect();
    if (frame.width < 2) return;
    const nodes = nodesRoot.querySelectorAll(".node");
    if (!nodes.length) return;
    let minL = Infinity;
    let maxR = -Infinity;
    nodes.forEach((node) => {
      const box = node.getBoundingClientRect();
      minL = Math.min(minL, box.left);
      maxR = Math.max(maxR, box.right);
    });
    if (!Number.isFinite(minL)) return;
    const pad = 8;
    const overR = maxR - (frame.right - pad);
    const overL = frame.left + pad - minL;
    if (overR <= 0 && overL <= 0) return;

    const curScale = parseFloat(getComputedStyle(pivot).getPropertyValue("--board-scale")) || 1;
    const curOx = parseFloat(getComputedStyle(pivot).getPropertyValue("--board-ox")) || 0;
    if (overR > 0 && curOx > 0) {
      pivot.style.setProperty("--board-ox", `${Math.max(0, curOx - overR)}px`);
    }

    const span = maxR - minL;
    const limit = Math.max(1, frame.width - pad * 2);
    const room = overR > 0 ? span + Math.max(0, overR - curOx) : span;
    if (room > limit) {
      const next = Math.max(0.58, curScale * (limit / room));
      if (next < curScale - 0.0005) {
        pivot.style.setProperty("--board-scale", String(next));
        pivot.style.setProperty("--board-ox", "0px");
      }
    }
  }

  function layoutGeometry() {
    if (!svg || mobileQuery.matches) return;
    const fit = boardFit();
    if (!fit) return;
    if (diagram.clientWidth < 2 || diagram.clientHeight < 2) return;
    placeBoard(fit);
    if (explode?.isArmed()) {
      explode.onSelect();
      requestAnimationFrame(() => {
        tightenExplodeFit();
        requestAnimationFrame(tightenExplodeFit);
      });
      return;
    }
    routeAllEdges(null);
  }

  function connectedIds(id) {
    const ids = new Set([id]);
    edges.forEach((edge) => {
      if (edge.from === id || edge.to === id) {
        ids.add(edge.from);
        ids.add(edge.to);
      }
    });
    return ids;
  }

  function syncTraceControls() {
    const total = pathIds.length;
    if (traceStep) {
      if (tracing && total) {
        traceStep.hidden = false;
        traceStep.textContent = `Step ${traceIndex + 1} of ${total}`;
      } else {
        traceStep.hidden = true;
        traceStep.textContent = "";
      }
    }
    if (prevButton) prevButton.disabled = !total || (tracing && traceIndex <= 0);
    if (nextButton) nextButton.disabled = !total || (tracing && traceIndex >= total - 1);
    if (traceButton) traceButton.disabled = Boolean(traceTween);
  }

  function showDrawn() {
    const selected = nodeById(selectedId) ? selectedId : pathIds[0] || nodes[0]?.id || null;
    selectedId = selected;
    const hot = connectedIds(selected);
    const hotEdges = new Set();
    edges.forEach((edge) => {
      if (edge.from === selected || edge.to === selected) hotEdges.add(edge);
    });

    nodeButtons.forEach((button, id) => {
      const on = id === selected;
      const onPath = !on && hot.has(id);
      button.classList.toggle("is-active", on);
      button.classList.toggle("is-path", onPath);
      button.classList.toggle("is-idle", !on && !onPath);
      button.classList.toggle("is-stamped", stamped.has(id));
      button.setAttribute("aria-pressed", on ? "true" : "false");
      button.tabIndex = on ? 0 : -1;
      const outline = outlinePaths.get(id);
      if (!outline) return;
      if (on || onPath) outline.style.stroke = "var(--sage)";
      else outline.style.stroke = "";
    });

    edgePaths.forEach((path, index) => {
      const edge = edges[index];
      const active = hotEdges.has(edge);
      path.style.stroke = active ? "var(--sage)" : "";
      const tag = edgeTags.get(index);
      if (tag) tag.group.classList.toggle("is-hot", active);
    });

    fillBrief(nodeById(selected));
    syncTraceControls();
    explode?.onSelect();
  }

  function syncView() {
    const width = diagram?.clientWidth || 0;
    if (width > 0 && Math.abs(width - lastLayoutWidth) > 24) {
      lastLayoutWidth = width;
      const keep = selectedId;
      mount();
      selectedId = keep;
      layoutGeometry();
      showDrawn();
      explode?.refresh();
      return;
    }
    layoutGeometry();
    showDrawn();
  }

  function scheduleLayout() {
    cancelAnimationFrame(layoutFrame);
    layoutFrame = requestAnimationFrame(syncView);
  }

  function choose(id, { hash = false, focus = false } = {}) {
    if (!nodeById(id)) return;
    selectedId = id;
    showDrawn();
    if (hash) writeHash(id);
    if (focus) nodeButtons.get(id)?.focus({ preventScroll: true });
  }

  function nearestNode(key) {
    const origin = nodes.find((node) => node.id === selectedId) || nodes[0];
    if (!origin) return null;
    if (key === "Home") return nodes[0];
    if (key === "End") return nodes[nodes.length - 1];
    const pool = nodes.filter((node) => {
      if (node.id === origin.id) return false;
      if (key === "ArrowRight") return node.col > origin.col;
      if (key === "ArrowLeft") return node.col < origin.col;
      if (key === "ArrowDown") return node.row > origin.row;
      if (key === "ArrowUp") return node.row < origin.row;
      return false;
    });
    if (!pool.length) return null;
    const ranked = pool.slice();
    ranked.sort((a, b) => {
      const score = (node) => {
        if (key === "ArrowRight") return Math.abs(node.row - origin.row) * 8 + (node.col - origin.col);
        if (key === "ArrowLeft") return Math.abs(node.row - origin.row) * 8 + (origin.col - node.col);
        if (key === "ArrowDown") return Math.abs(node.col - origin.col) * 8 + (node.row - origin.row);
        return Math.abs(node.col - origin.col) * 8 + (origin.row - node.row);
      };
      return score(a) - score(b);
    });
    return ranked[0] || null;
  }

  function cancelTrace({ keepMode = false } = {}) {
    traceTween?.kill();
    traceTween = null;
    travelPaths.forEach((path) => path.remove());
    travelPaths = [];
    svg.querySelectorAll(".trace-crumb").forEach((crumb) => crumb.remove());
    if (traceDot) traceDot.setAttribute("opacity", "0");
    diagram?.removeAttribute("aria-busy");
    if (!keepMode) {
      tracing = false;
      traceIndex = 0;
      stamped.clear();
      nodeButtons.forEach((button) => button.classList.remove("is-stamped"));
      stepper.querySelectorAll(".step").forEach((step) => step.classList.remove("is-stamped"));
    }
    syncTraceControls();
  }

  function dropCrumb(x, y) {
    const crumb = svgElement("circle");
    crumb.setAttribute("class", "trace-crumb");
    crumb.setAttribute("cx", String(x));
    crumb.setAttribute("cy", String(y));
    crumb.setAttribute("r", "2.25");
    svg.querySelector(".trace-crumbs")?.append(crumb);
    gsap?.to(crumb, {
      opacity: 0,
      duration: duration.crumb,
      ease: ease.settle,
      onComplete: () => crumb.remove(),
    });
  }

  function moveDot(x, y) {
    if (!traceDot) return;
    traceDot.setAttribute("cx", String(x));
    traceDot.setAttribute("cy", String(y));
    traceDot.setAttribute("opacity", "1");
  }

  function placeDot(id) {
    const box = nodeBoxes.get(id);
    if (!box) return;
    moveDot(box.cx, box.cy);
  }

  function travelPath(fromId, toId) {
    for (const path of edgePaths.values()) {
      if (!path.getAttribute("d")) continue;
      if (path.dataset.from === fromId && path.dataset.to === toId) return { path, reverse: false };
      if (path.dataset.from === toId && path.dataset.to === fromId) return { path, reverse: true };
    }
    const from = nodeBoxes.get(fromId);
    const to = nodeBoxes.get(toId);
    if (!from || !to) return null;
    const path = svgElement("path");
    path.setAttribute("d", routeEdge(from, to, 0));
    path.setAttribute("fill", "none");
    path.setAttribute("stroke", "none");
    svg.append(path);
    travelPaths.push(path);
    return { path, reverse: false };
  }

  function followTrace(fromId, toId, progress, state) {
    const travel = state.travel;
    if (!travel?.path?.getTotalLength) {
      placeDot(toId);
      return;
    }
    const length = travel.path.getTotalLength();
    if (!length) return;
    const distance = (travel.reverse ? 1 - progress : progress) * length;
    const point = travel.path.getPointAtLength(distance);
    moveDot(point.x, point.y);
    if (progress - state.crumb >= 0.14) {
      state.crumb = progress;
      dropCrumb(point.x, point.y);
    }
  }

  function stamp(id, index) {
    stamped.add(id);
    nodeButtons.get(id)?.classList.add("is-stamped");
    stepper.querySelector(`[data-step="${id}"]`)?.classList.add("is-stamped");
    tracing = true;
    traceIndex = index;
    selectedId = id;
    showDrawn();
    const node = nodeById(id);
    if (node && traceLive) traceLive.textContent = `Tracing ${node.label}`;
  }

  function goToTraceStep(index) {
    if (!pathIds.length) return;
    const next = clamp(index, 0, pathIds.length - 1);
    tracing = true;
    stamp(pathIds[next], next);
    placeDot(pathIds[next]);
  }

  function startTrace() {
    if (!pathIds.length) return;
    cancelTrace();
    tracing = true;
    traceIndex = 0;
    stamped.clear();
    nodeButtons.forEach((button) => button.classList.remove("is-stamped"));
    stepper.querySelectorAll(".step").forEach((step) => step.classList.remove("is-stamped"));
    diagram.setAttribute("aria-busy", "true");
    syncTraceControls();

    if (reduced() || !gsap || mobileQuery.matches) {
      pathIds.forEach((id, index) => stamp(id, index));
      goToTraceStep(pathIds.length - 1);
      diagram.removeAttribute("aria-busy");
      return;
    }

    const timeline = gsap.timeline({
      onComplete: () => {
        traceTween = null;
        diagram.removeAttribute("aria-busy");
        if (traceDot) gsap.to(traceDot, { opacity: 0, duration: duration.traceFade, ease: ease.settle });
        syncTraceControls();
      },
    });
    traceTween = timeline;

    pathIds.forEach((id, index) => {
      if (index === 0) {
        timeline.call(() => {
          placeDot(id);
          stamp(id, index);
        });
        return;
      }
      const state = { p: 0, crumb: 0 };
      timeline.to(state, {
        p: 1,
        duration: duration.trace,
        ease: ease.none,
        onStart: () => {
          state.travel = travelPath(pathIds[index - 1], id);
          state.crumb = 0;
        },
        onUpdate: () => followTrace(pathIds[index - 1], id, state.p, state),
        onComplete: () => stamp(id, index),
      });
    });
  }

  function setReading(next) {
    reading = next;
    if (textRoot) textRoot.hidden = !reading;
    readButton?.setAttribute("aria-pressed", reading ? "true" : "false");
  }

  function openDeep(parsed) {
    const node = nodeById(parsed?.nodeId) || nodeById(pathIds[0]) || nodes[0];
    if (!node) return;
    scrollToTarget(section, { immediate: prefersReducedMotion() });
    choose(node.id, { hash: false, focus: true });
  }

  nodesRoot.addEventListener("click", (event) => {
    const button = event.target.closest(".node");
    if (!button) return;
    choose(button.dataset.id, { hash: true });
  });

  diagram.addEventListener("keydown", (event) => {
    if (!["ArrowRight", "ArrowLeft", "ArrowUp", "ArrowDown", "Home", "End"].includes(event.key)) return;
    const next = nearestNode(event.key);
    if (!next) return;
    event.preventDefault();
    choose(next.id, { hash: true, focus: true });
  });

  stepper.addEventListener("click", (event) => {
    const button = event.target.closest(".step-toggle");
    if (!button) return;
    const expanded = button.getAttribute("aria-expanded") === "true";
    button.setAttribute("aria-expanded", expanded ? "false" : "true");
    const panel = document.getElementById(button.getAttribute("aria-controls"));
    if (panel) panel.hidden = expanded;
    button.closest(".step")?.classList.toggle("is-open", !expanded);
    const step = button.closest(".step");
    if (!expanded && step?.dataset.step) choose(step.dataset.step, { hash: true });
  });

  stepper.addEventListener("keydown", (event) => {
    const buttons = [...stepper.querySelectorAll(".step-toggle")];
    const index = buttons.indexOf(document.activeElement);
    if (index < 0) return;
    let next = index;
    if (event.key === "ArrowDown") next = Math.min(buttons.length - 1, index + 1);
    else if (event.key === "ArrowUp") next = Math.max(0, index - 1);
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = buttons.length - 1;
    else return;
    event.preventDefault();
    buttons[next].focus();
  });

  traceButton?.addEventListener("click", startTrace);
  prevButton?.addEventListener("click", () => {
    if (!tracing) {
      cancelTrace();
      goToTraceStep(0);
      return;
    }
    cancelTrace({ keepMode: true });
    goToTraceStep(traceIndex - 1);
  });
  nextButton?.addEventListener("click", () => {
    if (!tracing) {
      cancelTrace();
      goToTraceStep(0);
      return;
    }
    cancelTrace({ keepMode: true });
    goToTraceStep(traceIndex + 1);
  });
  readButton?.addEventListener("click", () => setReading(!reading));

  document.addEventListener(
    "click",
    (event) => {
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target.closest?.("a[href^='#']");
      if (!link) return;
      const href = link.getAttribute("href");
      const parsed = parseHash(href || "");
      if (!parsed) return;
      event.preventDefault();
      if (location.hash !== href) history.pushState(null, "", href);
      openDeep(parsed);
    },
    true,
  );

  window.addEventListener("popstate", () => {
    const parsed = parseHash(location.hash);
    if (!parsed) return;
    openDeep(parsed);
  });

  mobileQuery.addEventListener("change", () => {
    briefKey = "";
    mount();
    scheduleLayout();
    explode?.refresh();
  });

  if (typeof ResizeObserver !== "undefined") {
    const observer = new ResizeObserver(() => scheduleLayout());
    observer.observe(diagram);
  }
  document.fonts?.ready?.then(() => scheduleLayout());

  const opening = parseHash(location.hash);
  selectedId = opening?.nodeId || pathIds[0] || nodes[0]?.id || null;
  lastLayoutWidth = diagram?.clientWidth || 0;
  mount();
  layoutGeometry();
  showDrawn();

  explode = initExplode({
    workbench,
    diagram,
    pivot,
    svg,
    getNodes: () => nodes,
    getBoxes: () => nodeBoxes,
    getButtons: () => nodeButtons,
    getSelectedId: () => selectedId,
    getBoardSize: () => boardSize,
    onModeChange: () => {
      layoutGeometry();
      showDrawn();
    },
    onPaint: (_progress, offsets) => {
      routeAllEdges(offsets);
      // Remeasure after style flush so perspective Z matches the blocks.
      requestAnimationFrame(() => routeAllEdges(offsets));
    },
  });
  layoutGeometry();
  showDrawn();

  stageIn(section.querySelectorAll(".workbench-head, .workbench-toolbar, .brief, .diagram-column"));

  if (opening?.nodeId) {
    requestAnimationFrame(() => {
      scrollToTarget(section, { immediate: true });
      nodeButtons.get(opening.nodeId)?.focus({ preventScroll: true });
    });
  }
}
