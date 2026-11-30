import { clamp } from "../core/clamp.js";
import { delay, duration, ease } from "../core/motion.config.js";
import { prefersReducedMotion } from "../core/motion.js";
import { onPageVisibility, pageHidden } from "../core/quality.js";
import { getLenis } from "../core/scroll.js";
import { svgElement } from "../core/svg.js";

const mobileQuery = window.matchMedia("(max-width: 719px)");
const nodePad = 16;
const nodeGap = 48;
const minFont = 14;
const planeGap = 120;
const planeLift = 60;
const storySplit = 0.88;
const orbitX = { min: 35, max: 70, iso: 55, front: 38, top: 68 };
const orbitZ = { min: -60, max: 0, iso: -32, front: 0, top: -18 };
const kindOrder = [
  { id: "io", label: "Inputs / outputs", kinds: ["input", "output"] },
  { id: "service", label: "Services", kinds: ["service"] },
  { id: "model", label: "Models", kinds: ["model"] },
  { id: "store", label: "Stores", kinds: ["store"] },
  { id: "monitor", label: "Monitors", kinds: ["monitor"] },
];

const componentFacts = [
  ["what", "What"],
  ["why", "Why"],
  ["tradeoff", "Trade-off"],
  ["metric", "Metric"],
];

/* glide is the CSS timing function. GSAP cannot parse cubic-bezier. */
function glideUnit(amount) {
  if (amount <= 0) return 0;
  if (amount >= 1) return 1;
  const stops = ease.glide.match(/[\d.]+/g).map(Number);
  const [x1, y1, x2, y2] = stops.length === 4 ? stops : [0.65, 0, 0.35, 1];
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;
  const sampleX = (unit) => ((ax * unit + bx) * unit + cx) * unit;
  const sampleY = (unit) => ((ay * unit + by) * unit + cy) * unit;
  const slopeX = (unit) => (3 * ax * unit + 2 * bx) * unit + cx;
  let unit = amount;
  for (let i = 0; i < 6; i += 1) {
    const error = sampleX(unit) - amount;
    if (Math.abs(error) < 1e-5) break;
    const slope = slopeX(unit);
    if (Math.abs(slope) < 1e-5) break;
    unit = clamp(unit - error / slope, 0, 1);
  }
  return sampleY(unit);
}

function planeKey(kind) {
  if (kind === "input" || kind === "output") return "io";
  return kind;
}

function twoDigit(value) {
  return String(value).padStart(2, "0");
}

function stepLabel(index, total) {
  return `${twoDigit(index + 1)} / ${twoDigit(total)}`;
}

function appendComponentFacts(list, node) {
  componentFacts.forEach(([keyName, label]) => {
    if (!node[keyName]) return;
    const term = document.createElement("dt");
    term.textContent = label;
    const detail = document.createElement("dd");
    detail.textContent = node[keyName];
    list.append(term, detail);
  });
}

function settleAt(amount) {
  const gsap = window.gsap;
  if (!gsap?.parseEase) return amount;
  return gsap.parseEase(ease.settle)(amount);
}

export function initSystems(systems) {
  const section = document.getElementById("systems");
  const workbench = section?.querySelector(".workbench");
  if (!section || !workbench || !systems?.length) return;

  const gsap = window.gsap;
  const ScrollTrigger = window.ScrollTrigger;
  const published = systems.find((system) => system.status === "published") || systems[0];
  const diagramColumn = workbench.querySelector(".diagram-column");
  const diagram = workbench.querySelector(".diagram");
  const stack = workbench.querySelector(".stack");
  const pivot = workbench.querySelector(".stack-pivot");
  const planesRoot = workbench.querySelector(".planes");
  const risersRoot = workbench.querySelector(".risers");
  const traceCube = workbench.querySelector(".trace-cube");
  const viewSwitch = workbench.querySelector(".view-switch");
  const orbitPresets = workbench.querySelector(".orbit-presets");
  const layerList = workbench.querySelector(".layer-list");
  const svg = workbench.querySelector(".diagram-draw");
  const nodesRoot = workbench.querySelector(".diagram-nodes");
  const stepper = workbench.querySelector(".stepper");
  const storyCount = workbench.querySelector(".story-count");
  const connections = workbench.querySelector(".system-connections");
  const kind = workbench.querySelector(".brief-kind");
  const title = workbench.querySelector(".brief-title");
  const briefFields = workbench.querySelector(".brief-fields");
  const traceStep = workbench.querySelector(".trace-step");
  const readBody = workbench.querySelector(".system-read-body");
  const toolbar = workbench.querySelector(".workbench-toolbar");
  const traceButton = workbench.querySelector(".trace-request");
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
  let travelPaths = [];
  let planeList = [];
  let planeById = new Map();
  let riserEntries = [];
  let crossGroup = null;
  let spinAmount = 0;
  let view = "flat";
  let spreadFrame = 0;
  let rotateX = orbitX.iso;
  let rotateZ = orbitZ.iso;
  let velX = 0;
  let velZ = 0;
  let drag = null;
  let inertiaFrame = 0;
  let tiltX = 0;
  let tiltY = 0;
  let aimX = 0;
  let aimY = 0;
  let tiltFrame = 0;
  let tiltStamp = 0;
  let fitMemo = { key: "", scale: 1, x: 0, y: 0 };
  let layoutPad = { x: 12, y: 16 };
  let boardSize = { w: 0, h: 0 };
  let isolatedPlane = "";
  let activePreset = "iso";

  let current = null;
  let selectedId = null;
  let mode = "story";
  let storyLive = false;
  let storyTween = null;
  let traceTween = null;
  let briefKey = "";
  let traceDot = null;
  let layoutFrame = 0;
  let holdExplore = false;
  let linedSystem = null;
  let lastLayoutWidth = 0;

  systems.forEach((system) => {
    if (document.getElementById(system.id)) return;
    const anchor = document.createElement("span");
    anchor.id = system.id;
    anchor.className = "system-anchor";
    anchor.setAttribute("aria-hidden", "true");
    section.append(anchor);
  });

  function reduced() {
    return prefersReducedMotion();
  }

  function canSpatial() {
    return Boolean(stack && pivot && planesRoot) && !mobileQuery.matches && !reduced();
  }

  function storyWanted() {
    return Boolean(published) && !mobileQuery.matches && !reduced() && !parseHash(location.hash) && Boolean(gsap && ScrollTrigger);
  }

  function parseHash(hash) {
    if (!hash || hash === "#") return null;
    let raw;
    try {
      raw = decodeURIComponent(hash.slice(1));
    } catch {
      return null;
    }
    const ids = new Set(systems.map((system) => system.id));
    if (raw.startsWith("systems/")) {
      const [, systemId, nodeId] = raw.split("/");
      if (!ids.has(systemId)) return null;
      return { systemId, nodeId: nodeId || null };
    }
    if (ids.has(raw)) return { systemId: raw, nodeId: null };
    return null;
  }

  function scrollToY(y, immediate) {
    const lenis = getLenis();
    if (lenis) {
      lenis.scrollTo(y, { immediate, force: true });
      return;
    }
    window.scrollTo({ top: y, behavior: immediate ? "auto" : "smooth" });
  }

  function nodeById(id) {
    return current?.nodes.find((node) => node.id === id) || null;
  }

  function labelFor(id) {
    return current?.nodes.find((node) => node.id === id)?.label || id;
  }

  function setMode(next) {
    mode = next;
    workbench.dataset.mode = next;
    const open = next === "explore";
    toolbar?.toggleAttribute("inert", !open);
    if (storyCount) {
      if (next === "story") storyCount.hidden = false;
      else storyCount.hidden = true;
    }
    traceButton.disabled = !open;
    if (traceStep && next !== "explore") {
      traceStep.hidden = true;
      traceStep.textContent = "";
    }
  }

  function hashFor(system, nodeId) {
    return `#systems/${system.id}/${nodeId}`;
  }

  function writeHash(system, nodeId) {
    const next = hashFor(system, nodeId);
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
    let lineWidth = Math.max(...lines.map((line) => measureText(line)), 1);
    const words = label.split(/\s+/).filter(Boolean);
    if (words.length > 2 && lines.length < 2) {
      const tighter = Math.max(measureText(words[0]), wrapAt * 0.7);
      lines = wrapLabel(label, tighter);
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

  function layoutBoard(system, maxWidth = 0) {
    const cols = Math.max(...system.nodes.map((node) => node.col)) + 1;
    const rows = Math.max(...system.nodes.map((node) => node.row)) + 1;
    const budget = maxWidth > 0 ? maxWidth : Number.POSITIVE_INFINITY;
    let wrapAt = 150;
    let boxes = new Map();
    for (let attempt = 0; attempt < 12; attempt += 1) {
      const sizes = new Map();
      system.nodes.forEach((node) => sizes.set(node.id, sizeNode(node.label, wrapAt)));
      const colWidths = Array.from({ length: cols }, () => 0);
      const rowHeights = Array.from({ length: rows }, () => 0);
      system.nodes.forEach((node) => {
        const size = sizes.get(node.id);
        colWidths[node.col] = Math.max(colWidths[node.col], size.w);
        rowHeights[node.row] = Math.max(rowHeights[node.row], size.h);
      });
      const colX = [];
      let x = layoutPad.x;
      colWidths.forEach((width) => {
        colX.push(x);
        x += width + nodeGap;
      });
      const rowY = [];
      let y = layoutPad.y;
      rowHeights.forEach((height) => {
        rowY.push(y);
        y += height + nodeGap;
      });
      const width = Math.ceil(x - nodeGap + layoutPad.x);
      const height = Math.ceil(y - nodeGap + layoutPad.y);
      boxes = new Map();
      system.nodes.forEach((node) => {
        const size = sizes.get(node.id);
        const bw = colWidths[node.col];
        const bh = rowHeights[node.row];
        const left = colX[node.col] + (bw - size.w) / 2;
        const top = rowY[node.row] + (bh - size.h) / 2;
        boxes.set(node.id, {
          x: left,
          y: top,
          w: size.w,
          h: size.h,
          cx: left + size.w / 2,
          cy: top + size.h / 2,
          text: size.text,
        });
      });
      boardSize = { w: width, h: height };
      if (width <= budget || wrapAt <= 64) break;
      wrapAt -= 8;
    }
    return boxes;
  }

  function fillBrief(node) {
    const key = `${current?.id || ""}:${node?.id || ""}`;
    if (key === briefKey) return;
    briefKey = key;
    kind.textContent = node?.kind || "";
    title.textContent = node?.label || "";
    briefFields.replaceChildren();
    if (!node) return;
    appendComponentFacts(briefFields, node);
  }

  function fillRead(system) {
    if (!readBody) return;
    readBody.replaceChildren();
    const status = document.createElement("p");
    status.className = "system-status label";
    status.textContent = system.status;
    readBody.append(status);
    if (system.note) {
      const note = document.createElement("p");
      note.className = "system-note";
      note.textContent = system.note;
      readBody.append(note);
    }
    const summary = document.createElement("p");
    summary.textContent = system.summary;
    readBody.append(summary);
    const links = document.createElement("ul");
    links.className = "system-links";
    system.links.forEach((link) => {
      const item = document.createElement("li");
      const anchor = document.createElement("a");
      anchor.href = link.href;
      anchor.target = "_blank";
      anchor.rel = "noopener";
      anchor.dataset.cursor = "Open";
      anchor.textContent = link.label;
      item.append(anchor);
      links.append(item);
    });
    readBody.append(links);
  }

  function fieldList(node) {
    const list = document.createElement("dl");
    appendComponentFacts(list, node);
    return list;
  }

  function clearDraw() {
    cancelSpread();
    stopInertia();
    svg.replaceChildren();
    nodesRoot.replaceChildren();
    planesRoot?.replaceChildren();
    risersRoot?.replaceChildren();
    stepper.replaceChildren();
    layerList?.replaceChildren();
    nodeButtons.clear();
    nodeBoxes.clear();
    outlinePaths.clear();
    edgePaths.clear();
    edgeTags.clear();
    planeList = [];
    planeById = new Map();
    riserEntries = [];
    crossGroup = null;
    traceDot = null;
    travelPaths = [];
    isolatedPlane = "";
    if (traceCube) {
      traceCube.style.opacity = "0";
      traceCube.hidden = true;
    }
  }

  function buildPlanes() {
    const visible = current?.nodes || [];
    kindOrder.forEach((group) => {
      if (!visible.some((node) => group.kinds.includes(node.kind))) return;
      const plane = document.createElement("div");
      plane.className = "plane";
      plane.dataset.plane = group.id;
      const slab = document.createElement("div");
      slab.className = "plane-slab";
      const south = document.createElement("div");
      south.className = "plane-face plane-face-south";
      const east = document.createElement("div");
      east.className = "plane-face plane-face-east";
      const draw = svgElement("svg");
      draw.setAttribute("class", "plane-draw");
      draw.setAttribute("aria-hidden", "true");
      const edges = svgElement("g");
      const labels = svgElement("g");
      draw.append(edges, labels);
      plane.append(slab, south, east, draw);
      planesRoot.append(plane);
      const record = {
        id: group.id,
        label: group.label,
        element: plane,
        slab,
        faces: [south, east],
        draw,
        edges,
        labels,
        amount: spinAmount,
        z: 0,
      };
      planeList.push(record);
      planeById.set(group.id, record);
    });
    if (!layerList) return;
    layerList.replaceChildren();
    const all = document.createElement("button");
    all.type = "button";
    all.dataset.plane = "";
    all.textContent = "All planes";
    all.setAttribute("aria-pressed", isolatedPlane ? "false" : "true");
    layerList.append(all);
    planeList.forEach((plane) => {
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.plane = plane.id;
      button.textContent = plane.label;
      button.setAttribute("aria-pressed", isolatedPlane === plane.id ? "true" : "false");
      layerList.append(button);
    });
  }

  function makePath(className) {
    const path = svgElement("path");
    path.setAttribute("class", className);
    path.setAttribute("pathLength", "1");
    path.setAttribute("stroke-dasharray", "1");
    path.setAttribute("stroke-dashoffset", "1");
    return path;
  }

  function makeEdgeTag(label) {
    const group = svgElement("g");
    group.setAttribute("class", "edge-tag");
    group.setAttribute("opacity", "0");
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

  function mount(system) {
    cancelTrace();
    clearDraw();
    current = system;
    const avail = Math.max(320, (diagram?.clientWidth || 960) - 4);
    const boxes = layoutBoard(system, avail);
    boxes.forEach((box, id) => nodeBoxes.set(id, box));
    nodesRoot.style.width = `${boardSize.w}px`;
    nodesRoot.style.height = `${boardSize.h}px`;
    diagram.setAttribute("aria-label", `${system.title} architecture`);
    stepper.setAttribute("aria-label", `${system.title} components`);
    const drawLine = mobileQuery.matches && !reduced() && gsap && linedSystem !== system.id;
    linedSystem = system.id;
    stepper.style.setProperty("--line", drawLine ? "0" : "1");

    buildPlanes();
    crossGroup = svgElement("g");
    crossGroup.setAttribute("class", "cross-edges");
    const crossLabels = svgElement("g");
    crossGroup.append(crossLabels);
    const crumbGroup = svgElement("g");
    crumbGroup.setAttribute("class", "trace-crumbs");
    traceDot = svgElement("circle");
    traceDot.setAttribute("class", "trace-dot");
    traceDot.setAttribute("r", "3.5");
    traceDot.setAttribute("opacity", "0");

    system.nodes.forEach((node) => {
      const box = boxes.get(node.id);
      const button = document.createElement("button");
      button.type = "button";
      button.className = "node";
      button.dataset.id = node.id;
      button.dataset.plane = planeKey(node.kind);
      button.dataset.depth = "0";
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
      name.style.opacity = "0";
      const stampMark = document.createElement("span");
      stampMark.className = "node-stamp";
      stampMark.setAttribute("aria-hidden", "true");
      button.append(frame, name, stampMark);
      nodesRoot.append(button);
      nodeButtons.set(node.id, button);
      outlinePaths.set(node.id, outline);
    });

    system.edges.forEach((edge, index) => {
      const from = system.nodes.find((node) => node.id === edge.from);
      const to = system.nodes.find((node) => node.id === edge.to);
      const shared = from && to && planeKey(from.kind) === planeKey(to.kind);
      const plane = shared ? planeById.get(planeKey(from.kind)) : null;
      const path = makePath("edge-line");
      path.dataset.from = edge.from;
      path.dataset.to = edge.to;
      path.dataset.index = String(index);
      (plane ? plane.edges : crossGroup).append(path);
      edgePaths.set(index, path);
      if (edge.label) {
        const tag = makeEdgeTag(edge.label);
        (plane ? plane.labels : crossLabels).append(tag.group);
        edgeTags.set(index, tag);
      }
      if (plane || !from || !to) return;
      const vertical = document.createElement("span");
      vertical.className = "riser";
      const across = document.createElement("span");
      across.className = "riser";
      risersRoot.append(vertical, across);
      let anchor = null;
      if (edge.label) {
        anchor = document.createElement("span");
        anchor.className = "riser-anchor";
        const label = document.createElement("span");
        label.className = "riser-label";
        label.textContent = edge.label;
        anchor.append(label);
        risersRoot.append(anchor);
      }
      riserEntries.push({ edge, vertical, across, anchor });
    });

    svg.append(crossGroup, crumbGroup, traceDot);
    if (mode !== "story") {
      const settled = view === "exploded" && canSpatial() ? 1 : 0;
      spinAmount = settled;
      planeList.forEach((plane) => {
        plane.amount = settled;
      });
    }

    system.nodes.forEach((node, index) => {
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
      indexText.textContent = twoDigit(index + 1);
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

    if (drawLine) {
      requestAnimationFrame(() => {
        gsap.to(stepper, { "--line": 1, duration: duration.stepper, ease: ease.settle });
      });
    }

    fillRead(system);
    connections.replaceChildren();
    connections.setAttribute("aria-label", "Connections");
    system.edges.forEach((edge) => {
      const item = document.createElement("li");
      const from = labelFor(edge.from);
      const to = labelFor(edge.to);
      item.textContent = edge.label ? `${from} to ${to} (${edge.label})` : `${from} to ${to}`;
      connections.append(item);
    });
    syncLayerControl();
    syncPresetControl();
  }

  function routeEdge(a, b, lane) {
    const shift = lane * 14;
    const dx = b.cx - a.cx;
    const dy = b.cy - a.cy;
    if (Math.abs(dx) >= Math.abs(dy)) {
      const sx = dx >= 0 ? a.x + a.w : a.x;
      const ex = dx >= 0 ? b.x : b.x + b.w;
      const sy = a.cy + shift;
      const ey = b.cy + shift;
      if (Math.abs(sy - ey) < 1.5) return `M${sx} ${sy}H${ex}`;
      const mid = sx + (ex - sx) * 0.5;
      return `M${sx} ${sy}H${mid}V${ey}H${ex}`;
    }
    const sy = dy >= 0 ? a.y + a.h : a.y;
    const ey = dy >= 0 ? b.y : b.y + b.h;
    const sx = a.cx + shift;
    const ex = b.cx + shift;
    if (Math.abs(sx - ex) < 1.5) return `M${sx} ${sy}V${ey}`;
    const mid = sy + (ey - sy) * 0.5;
    return `M${sx} ${sy}V${mid}H${ex}V${ey}`;
  }

  function laneFor(edges) {
    const pairs = new Map();
    edges.forEach((edge) => {
      const key = [edge.from, edge.to].sort().join("~");
      if (!pairs.has(key)) pairs.set(key, []);
      pairs.get(key).push(edge);
    });
    const lanes = new Map();
    pairs.forEach((list) => {
      if (list.length < 2) return;
      list.forEach((edge, index) => lanes.set(edge, index - (list.length - 1) / 2));
    });
    const byTarget = new Map();
    edges.forEach((edge) => {
      if (lanes.has(edge)) return;
      if (!byTarget.has(edge.to)) byTarget.set(edge.to, []);
      byTarget.get(edge.to).push(edge);
    });
    byTarget.forEach((list) => {
      list.forEach((edge, index) => lanes.set(edge, index - (list.length - 1) / 2));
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
    const textWidth = Math.max(measureText(tag.label, 11), 24);
    const tw = textWidth + 14;
    const th = 18;
    let x = point.x;
    let y = point.y;
    const candidates = [
      [0, 0],
      [0, -16],
      [0, 16],
      [18, 0],
      [-18, 0],
      [14, -14],
      [-14, -14],
      [14, 14],
      [-14, 14],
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
    const availW = diagram.clientWidth || 1;
    const availH = diagram.clientHeight || 1;
    /* Prefer fitting width by reflow; only scale if height overflows. Never shrink below readable 14px. */
    const scale = boardSize.h > availH ? Math.min(1, availH / boardSize.h) : 1;
    const ox = Math.max(0, (availW - boardSize.w * scale) / 2);
    const oy = Math.max(0, (availH - boardSize.h * scale) / 2);
    return { scale, ox, oy, w: boardSize.w, h: boardSize.h };
  }

  function placeBoard(fit) {
    if (!fit) return;
    const width = `${fit.w}px`;
    const height = `${fit.h}px`;
    nodesRoot.style.width = width;
    nodesRoot.style.height = height;
    nodesRoot.style.left = "0";
    nodesRoot.style.top = "0";
    const viewBox = `0 0 ${fit.w} ${fit.h}`;
    const syncDraw = (draw) => {
      draw.setAttribute("viewBox", viewBox);
      draw.style.width = width;
      draw.style.height = height;
      draw.style.left = "0";
      draw.style.top = "0";
    };
    syncDraw(svg);
    planeList.forEach((plane) => syncDraw(plane.draw));
    if (spinAmount < 0.08) {
      pivot.style.transform = `translate(${fit.ox}px, ${fit.oy}px) scale(${fit.scale})`;
      pivot.style.transformOrigin = "0 0";
    }
  }

  function layoutGeometry() {
    if (!svg || mobileQuery.matches) return;
    const fit = boardFit();
    if (!fit) return;
    if (diagram.clientWidth < 2 || diagram.clientHeight < 2) return;
    placeBoard(fit);
    const boxes = nodeBoxes;
    const edges = current?.edges || [];
    const lanes = laneFor(edges);
    edgePaths.forEach((path, index) => {
      const edge = current.edges[index];
      const from = boxes.get(edge.from);
      const to = boxes.get(edge.to);
      if (!from || !to) {
        path.setAttribute("d", "");
        return;
      }
      path.setAttribute("d", routeEdge(from, to, lanes.get(edge) || 0));
      const tag = edgeTags.get(index);
      if (tag) placeTag(tag, path, boxes);
    });
    applySpatial();
  }

  function cancelSpread() {
    if (spreadFrame) cancelAnimationFrame(spreadFrame);
    spreadFrame = 0;
    stack?.classList.remove("is-moving");
  }

  function syncViewControl() {
    workbench.dataset.view = view;
    viewSwitch?.querySelectorAll("button").forEach((button) => {
      button.setAttribute("aria-pressed", button.dataset.view === view ? "true" : "false");
    });
    if (orbitPresets) orbitPresets.hidden = !(view === "exploded" && canSpatial());
    if (layerList) layerList.hidden = !(view === "exploded" && canSpatial() && mode === "explore");
  }

  function syncPresetControl() {
    orbitPresets?.querySelectorAll("button").forEach((button) => {
      button.setAttribute("aria-pressed", button.dataset.preset === activePreset ? "true" : "false");
    });
  }

  function syncLayerControl() {
    layerList?.querySelectorAll("button").forEach((button) => {
      const value = button.dataset.plane || "";
      button.setAttribute("aria-pressed", value === isolatedPlane ? "true" : "false");
    });
  }

  function stackScale() {
    if (!canSpatial() || spinAmount < 0.08 || !diagram) return 1;
    const width = boardSize.w || nodesRoot.clientWidth || 1;
    const height = boardSize.h || nodesRoot.clientHeight || 1;
    const bounds = diagram.getBoundingClientRect();
    const radX = ((rotateX * Math.PI) / 180) * spinAmount;
    const radZ = ((Math.abs(rotateZ) * Math.PI) / 180) * spinAmount;
    const zSpan = Math.max(planeList.length - 1, 0) * planeGap * spinAmount;
    const boost = 1.28;
    const projectedH = (Math.abs(height * Math.cos(radX)) + Math.abs(zSpan * Math.sin(radX))) * boost;
    const projectedW = (Math.abs(width * Math.cos(radZ)) + Math.abs(height * Math.sin(radZ))) * boost;
    const fit = Math.min((bounds.width || width) / projectedW, (bounds.height || height) / projectedH);
    return clamp(fit, 0.55, 1);
  }

  function fitKey() {
    return `${planeList.length}:${Math.round(spinAmount * 20)}:${Math.round(rotateX)}:${Math.round(rotateZ)}:${diagram?.clientWidth || 0}:${diagram?.clientHeight || 0}`;
  }

  function rememberFit(scale) {
    const key = fitKey();
    if (fitMemo.key === key) return fitMemo;
    const box = diagram.getBoundingClientRect();
    const rects = planeList.map((plane) => plane.slab.getBoundingClientRect());
    if (!rects.length || box.width < 2 || box.height < 2) return { key, scale, x: 0, y: 0 };
    const left = Math.min(...rects.map((rect) => rect.left));
    const right = Math.max(...rects.map((rect) => rect.right));
    const top = Math.min(...rects.map((rect) => rect.top));
    const bottom = Math.max(...rects.map((rect) => rect.bottom));
    const fit = Math.min(box.width / (right - left || 1), box.height / (bottom - top || 1), 1);
    const next = clamp(scale * fit * 0.9, 0.55, 1);
    const ratio = scale ? next / scale : 1;
    const x = (box.left + box.width / 2 - (left + right) / 2) * ratio;
    const y = (box.top + box.height / 2 - (top + bottom) / 2) * ratio;
    fitMemo = { key, scale: next, x, y };
    return fitMemo;
  }

  function labelSharp(depth, scale) {
    const rad = ((rotateX * spinAmount) * Math.PI) / 180;
    const viewZ = scale * depth * Math.cos(rad);
    const persp = 1600 / (1600 - viewZ || 1600);
    const screen = scale * persp;
    if (!Number.isFinite(screen) || screen < 0.2) return 1;
    return Math.max(1 / screen, 13 / 14);
  }

  function placeSegment(el, x1, y1, z1, x2, y2, z2, alpha, hot) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const dz = z2 - z1;
    const length = Math.hypot(dx, dy, dz);
    if (!el) return;
    if (length < 1.5 || alpha <= 0) {
      el.style.opacity = "0";
      return;
    }
    const yaw = Math.atan2(dy, dx);
    const pitch = Math.atan2(dz, Math.hypot(dx, dy));
    el.style.opacity = String(alpha);
    el.classList.toggle("is-hot", hot);
    el.style.width = `${length}px`;
    el.style.transform = `translate3d(${x1}px, ${y1}px, ${z1}px) rotateY(${-pitch}rad) rotateZ(${yaw}rad)`;
  }

  function endpoint(id) {
    const box = nodeBoxes.get(id);
    const button = nodeButtons.get(id);
    if (!box || !button || button.hidden) return null;
    return {
      x: box.cx,
      y: box.cy,
      z: Number(button.dataset.depth || 0),
      plane: button.dataset.plane || "",
    };
  }

  function paintPlanes() {
    const focus = canSpatial() && mode === "explore" && spinAmount > 0.55 && isolatedPlane;
    planeList.forEach((plane) => {
      const on = plane.id === isolatedPlane;
      plane.element.classList.toggle("is-chosen", Boolean(focus && on));
      if (focus) {
        plane.element.style.opacity = on ? "1" : "0.6";
      } else {
        plane.element.style.opacity = "1";
      }
    });
    nodeButtons.forEach((button) => {
      if (!focus) {
        button.style.opacity = "";
        return;
      }
      const on = button.dataset.plane === isolatedPlane;
      button.style.opacity = on ? "" : "0.6";
    });
  }

  function applySpatial() {
    if (!stack || !pivot) return;
    const open = canSpatial() && (spinAmount > 0.001 || planeList.some((plane) => plane.amount > 0.001));
    stack.classList.toggle("is-spatial", open);
    const fit = boardFit();
    if (!open) {
      fitMemo = { key: "", scale: 1, x: 0, y: 0 };
      pivot.style.removeProperty("--spin-x");
      pivot.style.removeProperty("--spin-y");
      pivot.style.removeProperty("--spin-z");
      if (fit) {
        pivot.style.transform = `translate(${fit.ox}px, ${fit.oy}px) scale(${fit.scale})`;
        pivot.style.transformOrigin = "0 0";
      } else {
        pivot.style.transform = "none";
      }
      planeList.forEach((plane) => {
        plane.z = 0;
        plane.element.style.transform = "none";
        plane.slab.style.opacity = "0";
        plane.faces.forEach((face) => {
          face.style.opacity = "0";
        });
        plane.element.style.opacity = "1";
      });
      nodeButtons.forEach((button) => {
        const box = nodeBoxes.get(button.dataset.id);
        button.style.transform = "none";
        button.dataset.depth = "0";
        button.style.opacity = "";
        if (box) {
          button.style.left = `${box.x}px`;
          button.style.top = `${box.y}px`;
        }
      });
      if (crossGroup) crossGroup.style.opacity = "1";
      riserEntries.forEach((entry) => {
        entry.vertical.style.opacity = "0";
        entry.across.style.opacity = "0";
        if (entry.anchor) entry.anchor.style.opacity = "0";
      });
      return;
    }

    const tilt = spinAmount > 0.35 ? { x: tiltX, y: tiltY } : { x: 0, y: 0 };
    const spinX = rotateX * spinAmount + tilt.x;
    const spinY = tilt.y;
    const spinZ = rotateZ * spinAmount;
    let scale = stackScale();
    let shiftX = 0;
    let shiftY = 0;
    if (fitMemo.key === fitKey()) {
      scale = fitMemo.scale;
      shiftX = fitMemo.x;
      shiftY = fitMemo.y;
    }
    const writePivot = (nextScale, x, y) => {
      pivot.style.setProperty("--fit", String(nextScale));
      pivot.style.transformOrigin = "center center";
      pivot.style.transform = `translate(${x}px, ${y}px) scale(${nextScale}) rotateX(${spinX}deg) rotateY(${spinY}deg) rotateZ(${spinZ}deg)`;
    };
    pivot.style.setProperty("--spin-x", `${spinX}deg`);
    pivot.style.setProperty("--spin-y", `${spinY}deg`);
    pivot.style.setProperty("--spin-z", `${spinZ}deg`);
    const mid = (planeList.length - 1) / 2;
    planeList.forEach((plane, index) => {
      const isolateBoost = isolatedPlane === plane.id && mode === "explore" ? planeLift : 0;
      const z = (mid - index) * planeGap * plane.amount + isolateBoost * plane.amount;
      plane.z = z;
      plane.element.style.transform = `translateZ(${z}px)`;
      plane.slab.style.opacity = String(plane.amount);
      plane.faces.forEach((face) => {
        face.style.opacity = String(plane.amount * 0.9);
      });
    });
    writePivot(scale, shiftX, shiftY);
    if (spinAmount > 0.2 && fitMemo.key !== fitKey()) {
      const fitted = rememberFit(scale);
      scale = fitted.scale;
      shiftX = fitted.x;
      shiftY = fitted.y;
      writePivot(scale, shiftX, shiftY);
    }
    nodeButtons.forEach((button, id) => {
      const plane = planeById.get(button.dataset.plane);
      const box = nodeBoxes.get(id);
      const z = plane?.z || 0;
      button.dataset.depth = String(z);
      button.style.transform = `translateZ(${z}px)`;
      button.style.setProperty("--label-sharp", labelSharp(z, scale).toFixed(4));
      if (box) {
        button.style.left = `${box.x}px`;
        button.style.top = `${box.y}px`;
      }
    });
    const fade = clamp(spinAmount / 0.28, 0, 1);
    if (crossGroup) crossGroup.style.opacity = String(1 - fade);
    const dimming = mode === "explore" && spinAmount > 0.55;
    riserEntries.forEach((entry) => {
      const from = endpoint(entry.edge.from);
      const to = endpoint(entry.edge.to);
      if (!from || !to || fade <= 0) {
        entry.vertical.style.opacity = "0";
        entry.across.style.opacity = "0";
        if (entry.anchor) entry.anchor.style.opacity = "0";
        return;
      }
      const hot = entry.edge.from === selectedId || entry.edge.to === selectedId;
      const alpha = dimming && !hot ? fade * 0.6 : fade;
      placeSegment(entry.vertical, from.x, from.y, from.z, from.x, from.y, to.z, alpha, hot && dimming);
      placeSegment(entry.across, from.x, from.y, to.z, to.x, to.y, to.z, alpha, hot && dimming);
      if (!entry.anchor) return;
      const show = alpha > 0.2 && spinAmount > 0.45;
      entry.anchor.style.opacity = show ? String(Math.min(1, alpha)) : "0";
      entry.anchor.style.transform = `translate3d(${from.x}px, ${from.y}px, ${(from.z + to.z) / 2}px)`;
    });
    paintPlanes();
  }

  function writeSpread(spread, { staggered = false } = {}) {
    cancelSpread();
    const eased = glideUnit(clamp(spread, 0, 1));
    spinAmount = eased;
    const lead = staggered ? 0.38 : 0;
    const count = planeList.length;
    planeList.forEach((plane, index) => {
      const start = !staggered || count <= 1 ? 0 : (index / (count - 1)) * lead;
      plane.amount = clamp((eased - start) / (1 - lead || 1), 0, 1);
    });
    view = eased > 0.5 ? "exploded" : "flat";
    if (eased < 0.04) {
      aimX = 0;
      aimY = 0;
      tiltX = 0;
      tiltY = 0;
    }
    syncViewControl();
    applySpatial();
  }

  function animateSpread(target) {
    if (!canSpatial()) {
      view = "flat";
      spinAmount = 0;
      planeList.forEach((plane) => {
        plane.amount = 0;
      });
      syncViewControl();
      applySpatial();
      return;
    }
    cancelSpread();
    const originSpin = spinAmount;
    const originPlanes = planeList.map((plane) => plane.amount);
    const opening = target >= originSpin;
    const started = performance.now();
    const durationMs = duration.explode * 1000;
    const staggerMs = delay.explode * 1000;
    stack?.classList.add("is-moving");
    const step = (now) => {
      if (pageHidden()) {
        spreadFrame = 0;
        return;
      }
      const elapsed = now - started;
      let pending = false;
      const spinT = clamp(elapsed / durationMs, 0, 1);
      if (spinT < 1) pending = true;
      spinAmount = originSpin + (target - originSpin) * glideUnit(spinT);
      planeList.forEach((plane, index) => {
        const wait = (opening ? index : planeList.length - 1 - index) * staggerMs;
        const local = clamp((elapsed - wait) / durationMs, 0, 1);
        if (elapsed < wait + durationMs) pending = true;
        plane.amount = originPlanes[index] + (target - originPlanes[index]) * glideUnit(local);
      });
      view = target === 1 ? "exploded" : "flat";
      syncViewControl();
      applySpatial();
      if (pending) {
        spreadFrame = requestAnimationFrame(step);
        return;
      }
      spreadFrame = 0;
      spinAmount = target;
      planeList.forEach((plane) => {
        plane.amount = target;
      });
      if (target === 0) {
        aimX = 0;
        aimY = 0;
        tiltX = 0;
        tiltY = 0;
      }
      stack?.classList.remove("is-moving");
      applySpatial();
      paintPlanes();
    };
    spreadFrame = requestAnimationFrame(step);
  }

  function setView(next, { animate = true } = {}) {
    if (!canSpatial()) {
      view = "flat";
      spinAmount = 0;
      planeList.forEach((plane) => {
        plane.amount = 0;
      });
      syncViewControl();
      applySpatial();
      return;
    }
    view = next;
    syncViewControl();
    const target = next === "exploded" ? 1 : 0;
    if (!animate || reduced() || pageHidden()) {
      cancelSpread();
      spinAmount = target;
      planeList.forEach((plane) => {
        plane.amount = target;
      });
      if (target === 0) {
        aimX = 0;
        aimY = 0;
        tiltX = 0;
        tiltY = 0;
      }
      applySpatial();
      return;
    }
    animateSpread(target);
  }

  function applyPreset(name, { animate = true } = {}) {
    const map = {
      front: { x: orbitX.front, z: orbitZ.front },
      iso: { x: orbitX.iso, z: orbitZ.iso },
      top: { x: orbitX.top, z: orbitZ.top },
    };
    const next = map[name] || map.iso;
    activePreset = map[name] ? name : "iso";
    syncPresetControl();
    if (!animate || reduced()) {
      rotateX = next.x;
      rotateZ = next.z;
      velX = 0;
      velZ = 0;
      applySpatial();
      return;
    }
    const fromX = rotateX;
    const fromZ = rotateZ;
    const started = performance.now();
    const durationMs = 420;
    cancelSpread();
    const step = (now) => {
      const t = glideUnit(clamp((now - started) / durationMs, 0, 1));
      rotateX = fromX + (next.x - fromX) * t;
      rotateZ = fromZ + (next.z - fromZ) * t;
      applySpatial();
      if (t < 1) {
        spreadFrame = requestAnimationFrame(step);
        return;
      }
      spreadFrame = 0;
      rotateX = next.x;
      rotateZ = next.z;
      applySpatial();
    };
    spreadFrame = requestAnimationFrame(step);
  }

  function stopInertia() {
    if (inertiaFrame) cancelAnimationFrame(inertiaFrame);
    inertiaFrame = 0;
  }

  function kickInertia() {
    stopInertia();
    let last = performance.now();
    const step = (now) => {
      if (pageHidden()) {
        inertiaFrame = 0;
        return;
      }
      const dt = Math.min(32, now - last) / 16.67;
      last = now;
      rotateX = clamp(rotateX + velX * dt, orbitX.min, orbitX.max);
      rotateZ = clamp(rotateZ + velZ * dt, orbitZ.min, orbitZ.max);
      velX *= 0.92;
      velZ *= 0.92;
      applySpatial();
      if (Math.abs(velX) < 0.02 && Math.abs(velZ) < 0.02) {
        velX = 0;
        velZ = 0;
        inertiaFrame = 0;
        return;
      }
      inertiaFrame = requestAnimationFrame(step);
    };
    inertiaFrame = requestAnimationFrame(step);
  }

  function kickTilt() {
    if (tiltFrame || !canSpatial()) return;
    tiltStamp = performance.now();
    const step = (now) => {
      if (pageHidden()) {
        tiltFrame = 0;
        return;
      }
      const dt = Math.min(48, now - tiltStamp);
      tiltStamp = now;
      const blend = 1 - Math.exp(-dt / 140);
      tiltX += (aimX - tiltX) * blend;
      tiltY += (aimY - tiltY) * blend;
      applySpatial();
      if (Math.abs(aimX - tiltX) < 0.02 && Math.abs(aimY - tiltY) < 0.02) {
        tiltX = aimX;
        tiltY = aimY;
        applySpatial();
        tiltFrame = 0;
        return;
      }
      tiltFrame = requestAnimationFrame(step);
    };
    tiltFrame = requestAnimationFrame(step);
  }

  onPageVisibility((isHidden) => {
    if (isHidden) return;
    if (!spreadFrame && stack?.classList.contains("is-moving")) animateSpread(view === "exploded" ? 1 : 0);
    if (!tiltFrame && (Math.abs(aimX - tiltX) > 0.02 || Math.abs(aimY - tiltY) > 0.02)) kickTilt();
  });

  function paintOffset(path, progress) {
    path.style.strokeDashoffset = String(1 - clamp(progress, 0, 1));
  }

  function paintLabel(id, progress) {
    const button = nodeButtons.get(id);
    const name = button?.querySelector(".node-name");
    if (!name) return;
    name.style.opacity = String(clamp(progress, 0, 1));
  }

  function storyPosition(progress, steps) {
    if (progress >= 1) return { active: steps - 1, local: 1 };
    const scaled = progress * steps;
    const active = Math.floor(scaled);
    return { active, local: scaled - active };
  }

  function sourceSettle(index, active, local) {
    if (index >= active) return 0;
    if (index < active - 1) return 1;
    return settleAt(clamp(local / 0.22, 0, 1));
  }

  function applyStory(progress) {
    if (!published || !current || current.id !== published.id) return;
    const nodes = published.nodes;
    const steps = nodes.length;
    const reveal = clamp(progress / storySplit, 0, 1);
    const { active, local } = storyPosition(reveal, steps);
    const activeNode = nodes[active];
    selectedId = activeNode.id;
    if (storyCount) {
      storyCount.hidden = false;
      storyCount.textContent = stepLabel(active, steps);
    }
    nodes.forEach((node, index) => {
      const button = nodeButtons.get(node.id);
      const outline = outlinePaths.get(node.id);
      if (!button || !outline) return;
      const pending = index > active;
      button.setAttribute("aria-hidden", pending ? "true" : "false");
      button.setAttribute("aria-disabled", "true");
      button.tabIndex = -1;
      button.setAttribute("aria-pressed", "false");
      button.classList.toggle("is-active", index === active);
      button.classList.toggle("is-path", false);
      button.classList.toggle("is-idle", index < active);
      button.classList.toggle("is-pending", pending);
      const typed = index < active ? 1 : index > active ? 0 : clamp((local - 0.34) / 0.34, 0, 1);
      paintOffset(outline, 1);
      paintLabel(node.id, index === active ? 0.6 + 0.4 * typed : 1);
      outline.style.stroke = pending ? "var(--grey)" : index === active ? "var(--acid)" : "color-mix(in srgb, var(--paper) 72%, var(--ink))";
      outline.style.opacity = "1";
      button.style.color = "";
    });
    published.edges.forEach((edge, index) => {
      const path = edgePaths.get(index);
      if (!path) return;
      const source = nodes.findIndex((node) => node.id === edge.from);
      const drawn = source < active ? 1 : source > active ? 0 : clamp((local - 0.68) / 0.32, 0, 1);
      paintOffset(path, 1);
      path.style.stroke = drawn === 0 ? "var(--grey)" : source === active ? "var(--acid)" : "#fff";
      path.style.opacity = "1";
      const tag = edgeTags.get(index);
      if (tag) tag.group.setAttribute("opacity", "1");
    });
    fillBrief(activeNode);
    if (canSpatial()) {
      writeSpread(clamp((progress - storySplit) / (1 - storySplit), 0, 1), { staggered: true });
    }
  }

  function connectedIds(id) {
    const ids = new Set([id]);
    (current?.edges || []).forEach((edge) => {
      if (edge.from === id || edge.to === id) {
        ids.add(edge.from);
        ids.add(edge.to);
      }
    });
    return ids;
  }

  function showDrawn() {
    if (!current) return;
    const nodes = current.nodes;
    const selected = nodes.some((node) => node.id === selectedId) ? selectedId : nodes[0]?.id || null;
    selectedId = selected;
    const hot = connectedIds(selected);
    const hotEdges = new Set();
    current.edges.forEach((edge) => {
      if (edge.from === selected || edge.to === selected) hotEdges.add(edge);
    });
    nodeButtons.forEach((button, id) => {
      const on = id === selected;
      const onPath = !on && hot.has(id);
      paintLabel(id, 1);
      button.classList.toggle("is-active", on);
      button.classList.toggle("is-path", onPath);
      button.classList.toggle("is-idle", !on && !onPath);
      button.classList.remove("is-pending");
      button.classList.toggle("is-stamped", stamped.has(id));
      button.style.color = "";
      button.setAttribute("aria-pressed", on ? "true" : "false");
      button.setAttribute("aria-disabled", mode === "explore" ? "false" : "true");
      button.removeAttribute("aria-hidden");
      button.tabIndex = mode === "explore" && on ? 0 : -1;
      const outline = outlinePaths.get(id);
      if (!outline) return;
      paintOffset(outline, 1);
      outline.style.opacity = "1";
      if (on) outline.style.stroke = "var(--acid)";
      else if (onPath) outline.style.stroke = "var(--acid)";
      else outline.style.stroke = "color-mix(in srgb, var(--paper) 72%, var(--ink))";
    });
    edgePaths.forEach((path, index) => {
      const edge = current.edges[index];
      const active = hotEdges.has(edge);
      paintOffset(path, 1);
      path.style.stroke = active ? "var(--acid)" : "#fff";
      path.style.opacity = "1";
      const tag = edgeTags.get(index);
      if (tag) {
        tag.group.setAttribute("opacity", "1");
        tag.group.classList.toggle("is-hot", active);
      }
    });
    fillBrief(nodeById(selected));
    if (isolatedPlane && mode === "explore" && view === "exploded") {
      const planeNodes = nodes.filter((node) => planeKey(node.kind) === isolatedPlane);
      if (planeNodes.length && !planeNodes.some((node) => node.id === selected)) {
        selectedId = planeNodes[0].id;
        fillBrief(planeNodes[0]);
      }
    }
    applySpatial();
  }

  function syncView() {
    const width = diagram?.clientWidth || 0;
    if (current && width > 0 && Math.abs(width - lastLayoutWidth) > 24) {
      lastLayoutWidth = width;
      const keep = selectedId;
      const paint = mode === "story" && storyLive ? "story" : "explore";
      mount(current);
      selectedId = keep;
      layoutGeometry();
      if (paint === "story") applyStory(storyTween?.scrollTrigger?.progress || 0);
      else showDrawn();
      return;
    }
    layoutGeometry();
    if (mode === "story" && storyLive) {
      applyStory(storyTween?.scrollTrigger?.progress || 0);
      return;
    }
    if (mode === "explore") showDrawn();
  }

  function scheduleLayout() {
    cancelAnimationFrame(layoutFrame);
    layoutFrame = requestAnimationFrame(syncView);
  }

  function selectSystem(system, nodeId, { paint = "explore" } = {}) {
    if (!system) return;
    const match = system.nodes.some((node) => node.id === nodeId);
    selectedId = match ? nodeId : system.nodes[0]?.id || null;
    briefKey = "";
    lastLayoutWidth = diagram?.clientWidth || 0;
    mount(system);
    layoutGeometry();
    if (paint === "story" && mode === "story") applyStory(storyTween?.scrollTrigger?.progress || 0);
    else showDrawn();
  }

  function choose(id, { hash = false, focus = false } = {}) {
    if (mode !== "explore" || !nodeById(id)) return;
    selectedId = id;
    showDrawn();
    if (hash) writeHash(current, id);
    if (focus) nodeButtons.get(id)?.focus({ preventScroll: true });
  }

  function nearestNode(key) {
    const nodes = current?.nodes || [];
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

  function unlockExplore() {
    storyLive = false;
    setMode("explore");
    if (storyCount) storyCount.hidden = true;
    if (canSpatial()) {
      cancelSpread();
      view = "exploded";
      spinAmount = 1;
      planeList.forEach((plane) => {
        plane.amount = 1;
      });
      syncViewControl();
    }
    showDrawn();
  }

  function resumeStory(progress) {
    storyLive = true;
    setMode("story");
    if (current?.id !== published.id) {
      selectSystem(published, published.nodes[0].id, { paint: "story" });
    }
    applyStory(progress);
  }

  function createStory() {
    if (!gsap || !ScrollTrigger) return;
    gsap.registerPlugin(ScrollTrigger);
    document.documentElement.dataset.story = "1";
    storyLive = true;
    setMode("story");
    storyTween = gsap.to(
      { progress: 0 },
      {
        progress: 1,
        ease: ease.none,
        scrollTrigger: {
          trigger: section,
          start: "top top",
          end: "bottom bottom",
          pin: false,
          scrub: true,
          onEnter(self) {
            if (holdExplore) return;
            storyLive = true;
            setMode("story");
            applyStory(self.progress);
          },
          onEnterBack(self) {
            if (holdExplore) return;
            resumeStory(self.progress);
          },
          onLeave() {
            if (holdExplore) return;
            unlockExplore();
          },
          onLeaveBack() {
            if (holdExplore) return;
            storyLive = true;
            setMode("story");
            applyStory(0);
          },
          onUpdate(self) {
            if (holdExplore || !storyLive) return;
            applyStory(self.progress);
          },
        },
      },
    );
  }

  function stopStoryPin() {
    storyLive = false;
    delete document.documentElement.dataset.story;
    if (!storyTween) return;
    storyTween.scrollTrigger?.kill(true);
    storyTween.kill();
    storyTween = null;
    ScrollTrigger?.refresh();
  }

  function cancelTrace() {
    traceTween?.kill();
    traceTween = null;
    travelPaths.forEach((path) => path.remove());
    travelPaths = [];
    svg.querySelectorAll(".trace-crumb").forEach((crumb) => crumb.remove());
    risersRoot?.querySelectorAll(".pulse-crumb").forEach((crumb) => crumb.remove());
    if (traceDot) traceDot.setAttribute("opacity", "0");
    if (traceCube) {
      traceCube.style.opacity = "0";
      traceCube.hidden = true;
    }
    if (traceStep) {
      traceStep.hidden = true;
      traceStep.textContent = "";
    }
    traceButton.disabled = mode !== "explore";
    diagram.removeAttribute("aria-busy");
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
    if (traceCube) {
      traceCube.hidden = true;
      traceCube.style.opacity = "0";
    }
    traceDot.setAttribute("cx", String(x));
    traceDot.setAttribute("cy", String(y));
    traceDot.setAttribute("opacity", "1");
  }

  function dropSpatialCrumb(x, y, z) {
    const crumb = document.createElement("span");
    crumb.className = "pulse-crumb";
    crumb.style.transform = `translate3d(${x}px, ${y}px, ${z}px)`;
    risersRoot?.append(crumb);
    gsap?.to(crumb, {
      opacity: 0,
      duration: duration.crumb,
      ease: ease.settle,
      onComplete: () => crumb.remove(),
    });
  }

  function moveCube(x, y, z) {
    if (!traceCube) return;
    if (traceDot) traceDot.setAttribute("opacity", "0");
    traceCube.hidden = false;
    traceCube.style.opacity = "1";
    traceCube.style.transform = `translate3d(${x}px, ${y}px, ${z}px)`;
  }

  function placeDot(id) {
    const point = endpoint(id);
    if (!point) return;
    if (canSpatial() && spinAmount > 0.4) {
      moveCube(point.x, point.y, point.z);
      return;
    }
    moveDot(point.x, point.y);
  }

  function followTrace(fromId, toId, progress, state) {
    const from = endpoint(fromId);
    const to = endpoint(toId);
    const spatial = canSpatial() && spinAmount > 0.4 && from && to;
    if (spatial && from.plane !== to.plane) {
      const zLen = Math.abs(to.z - from.z);
      const xyLen = Math.hypot(to.x - from.x, to.y - from.y);
      const total = zLen + xyLen || 1;
      const along = progress * total;
      let x;
      let y;
      let z;
      if (along <= zLen || xyLen < 1) {
        const local = zLen ? Math.min(1, along / zLen) : 1;
        x = from.x;
        y = from.y;
        z = from.z + (to.z - from.z) * local;
      } else {
        const local = (along - zLen) / xyLen;
        x = from.x + (to.x - from.x) * local;
        y = from.y + (to.y - from.y) * local;
        z = to.z;
      }
      moveCube(x, y, z);
      if (progress - state.crumb >= 0.14) {
        state.crumb = progress;
        dropSpatialCrumb(x, y, z);
      }
      return;
    }
    const travel = state.travel;
    if (!travel?.path?.getTotalLength) {
      placeDot(toId);
      return;
    }
    const length = travel.path.getTotalLength();
    if (!length) return;
    const distance = (travel.reverse ? 1 - progress : progress) * length;
    const point = travel.path.getPointAtLength(distance);
    if (spatial) {
      const z = from.z + (to.z - from.z) * progress;
      moveCube(point.x, point.y, z);
      if (progress - state.crumb >= 0.14) {
        state.crumb = progress;
        dropSpatialCrumb(point.x, point.y, z);
      }
      return;
    }
    moveDot(point.x, point.y);
    if (progress - state.crumb >= 0.14) {
      state.crumb = progress;
      dropCrumb(point.x, point.y);
    }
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

  function stamp(id, index, total) {
    stamped.add(id);
    nodeButtons.get(id)?.classList.add("is-stamped");
    stepper.querySelector(`[data-step="${id}"]`)?.classList.add("is-stamped");
    const node = nodeById(id);
    if (node) traceLive.textContent = `Tracing ${node.label}`;
    if (traceStep) {
      traceStep.hidden = false;
      traceStep.textContent = `Step ${index + 1} of ${total}`;
    }
  }

  function traceRequest() {
    if (mode !== "explore" || !current) return;
    cancelTrace();
    stamped.clear();
    nodeButtons.forEach((button) => button.classList.remove("is-stamped"));
    stepper.querySelectorAll(".step").forEach((step) => step.classList.remove("is-stamped"));
    const ids = current.nodes.map((node) => node.id);
    if (!ids.length) return;
    diagram.setAttribute("aria-busy", "true");
    traceButton.disabled = true;
    if (reduced() || !gsap) {
      ids.forEach((id, index) => stamp(id, index, ids.length));
      traceButton.disabled = false;
      diagram.removeAttribute("aria-busy");
      return;
    }
    const timeline = gsap.timeline({
      onComplete: () => {
        traceButton.disabled = mode !== "explore";
        diagram.removeAttribute("aria-busy");
        if (traceDot) gsap.to(traceDot, { opacity: 0, duration: duration.traceFade, ease: ease.settle });
        if (traceCube) gsap.to(traceCube, { opacity: 0, duration: duration.traceFade, ease: ease.settle });
      },
    });
    traceTween = timeline;
    if (mobileQuery.matches) {
      ids.forEach((id, index) => timeline.call(() => stamp(id, index, ids.length), null, index * duration.traceStamp));
      return;
    }
    ids.forEach((id, index) => {
      if (index === 0) {
        timeline.call(() => {
          placeDot(id);
          stamp(id, index, ids.length);
        });
        return;
      }
      const state = { p: 0, crumb: 0 };
      timeline.to(state, {
        p: 1,
        duration: duration.trace,
        ease: ease.none,
        onStart: () => {
          state.travel = travelPath(ids[index - 1], id);
          state.crumb = 0;
        },
        onUpdate: () => {
          followTrace(ids[index - 1], id, state.p, state);
        },
        onComplete: () => stamp(id, index, ids.length),
      });
    });
  }

  function alignExplore(immediate) {
    const trigger = storyTween?.scrollTrigger;
    if (trigger) {
      const above = window.scrollY + 2 < trigger.start;
      scrollToY(trigger.end + 1, immediate || above);
      return;
    }
    scrollToY(section.offsetTop, immediate);
  }

  function openDeep(parsed, immediate) {
    const system = systems.find((item) => item.id === parsed.systemId);
    if (!system) return;
    holdExplore = true;
    storyLive = false;
    setMode("explore");
    if (storyCount) storyCount.hidden = true;
    const node = system.nodes.find((item) => item.id === parsed.nodeId) || system.nodes[0];
    selectSystem(system, node?.id, { paint: "explore" });
    alignExplore(immediate);
    const focusTarget = nodeButtons.get(node?.id) || stepper.querySelector(`[data-step="${node?.id}"] .step-toggle`);
    focusTarget?.focus({ preventScroll: true });
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        window.ScrollTrigger?.update();
        holdExplore = false;
        storyLive = false;
        setMode("explore");
        showDrawn();
        focusTarget?.focus({ preventScroll: true });
      });
    });
  }

  layerList?.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-plane]");
    if (!button || mode !== "explore" || view !== "exploded") return;
    isolatedPlane = button.dataset.plane || "";
    syncLayerControl();
    showDrawn();
    paintPlanes();
    applySpatial();
  });

  nodesRoot.addEventListener("click", (event) => {
    const button = event.target.closest(".node");
    if (!button) return;
    choose(button.dataset.id, { hash: true });
  });

  diagram.addEventListener("keydown", (event) => {
    if (mode !== "explore") return;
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

  traceButton.addEventListener("click", traceRequest);

  viewSwitch?.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-view]");
    if (!button || mode !== "explore" || !canSpatial()) return;
    const next = button.dataset.view;
    if (next !== "flat" && next !== "exploded") return;
    if (next === "exploded" && spinAmount > 0.98) return;
    if (next === "flat" && spinAmount < 0.02) return;
    if (next === "flat") isolatedPlane = "";
    setView(next);
  });

  orbitPresets?.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-preset]");
    if (!button || mode !== "explore" || view !== "exploded") return;
    applyPreset(button.dataset.preset);
  });

  diagramColumn.addEventListener("pointerdown", (event) => {
    if (!canSpatial() || spinAmount < 0.5 || mode !== "explore" || view !== "exploded") return;
    if (event.button !== 0) return;
    if (event.target.closest(".node, button, a")) return;
    stopInertia();
    drag = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      lastX: event.clientX,
      lastY: event.clientY,
      t: performance.now(),
    };
    diagramColumn.setPointerCapture?.(event.pointerId);
  });

  diagramColumn.addEventListener("pointermove", (event) => {
    if (drag && drag.id === event.pointerId) {
      const now = performance.now();
      const dx = event.clientX - drag.x;
      const dy = event.clientY - drag.y;
      const dt = Math.max(1, now - drag.t);
      rotateZ = clamp(rotateZ + dx * 0.18, orbitZ.min, orbitZ.max);
      rotateX = clamp(rotateX - dy * 0.16, orbitX.min, orbitX.max);
      velZ = ((event.clientX - drag.lastX) / dt) * 12;
      velX = ((drag.lastY - event.clientY) / dt) * 12;
      drag.x = event.clientX;
      drag.y = event.clientY;
      drag.lastX = event.clientX;
      drag.lastY = event.clientY;
      drag.t = now;
      activePreset = "";
      syncPresetControl();
      applySpatial();
      return;
    }
    if (!canSpatial() || spinAmount < 0.35 || !stack || drag) return;
    const bounds = stack.getBoundingClientRect();
    if (bounds.width < 2 || bounds.height < 2) return;
    const nx = ((event.clientX - bounds.left) / bounds.width - 0.5) * 2;
    const ny = ((event.clientY - bounds.top) / bounds.height - 0.5) * 2;
    aimY = clamp(nx, -1, 1) * 6;
    aimX = clamp(-ny, -1, 1) * 6;
    kickTilt();
  });

  function endDrag(event) {
    if (!drag || drag.id !== event.pointerId) return;
    drag = null;
    kickInertia();
  }

  diagramColumn.addEventListener("pointerup", endDrag);
  diagramColumn.addEventListener("pointercancel", endDrag);

  diagramColumn.addEventListener("pointerleave", () => {
    if (drag) return;
    aimX = 0;
    aimY = 0;
    if (Math.abs(tiltX) < 0.02 && Math.abs(tiltY) < 0.02) return;
    kickTilt();
  });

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
      event.stopPropagation();
      if (location.hash !== href) history.pushState(null, "", href);
      openDeep(parsed, false);
    },
    true,
  );

  window.addEventListener("popstate", () => {
    const parsed = parseHash(location.hash);
    if (!parsed) return;
    openDeep(parsed, true);
  });

  mobileQuery.addEventListener("change", () => {
    if (mobileQuery.matches) {
      stopStoryPin();
      setMode("explore");
      setView("flat", { animate: false });
    }
    briefKey = "";
    if (current) {
      mount(current);
      scheduleLayout();
    }
  });

  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  motion.addEventListener("change", () => {
    if (motion.matches) {
      stopStoryPin();
      setMode("explore");
      setView("flat", { animate: false });
      showDrawn();
    }
  });

  if (typeof ResizeObserver !== "undefined") {
    const observer = new ResizeObserver(() => scheduleLayout());
    observer.observe(diagram);
  }
  document.fonts?.ready?.then(() => scheduleLayout());

  const opening = parseHash(location.hash);
  if (opening || !storyWanted()) {
    setMode("explore");
    if (storyCount) storyCount.hidden = true;
    const target = systems.find((item) => item.id === opening?.systemId) || published || systems[0];
    const node = target.nodes.find((item) => item.id === opening?.nodeId) || target.nodes[0];
    selectSystem(target, node?.id, { paint: "explore" });
    if (opening) {
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          alignExplore(true);
          const focusTarget = nodeButtons.get(node?.id) || stepper.querySelector(`[data-step="${node?.id}"] .step-toggle`);
          focusTarget?.focus({ preventScroll: true });
        });
      });
    }
  } else {
    setMode("story");
    selectSystem(published, published.nodes[0].id, { paint: "story" });
    createStory();
    applyStory(0);
  }
}
