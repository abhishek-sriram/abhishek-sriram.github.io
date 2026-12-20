import { svgElement } from "../../core/svg.js";

/* Phase 5: one line-drawn schematic per project, drawn from the pipeline its repository documents
   (see caseFile.workflow in js/data/content.js). No text inside the drawings: the case file lists each
   stage as real text, so these stay decorative (aria-hidden). Junction nodes carry .is-node for the accent. */

const VIEW_W = 320;
const VIEW_H = 180;
const STROKE = "1.25";

function baseSvg() {
  const svg = svgElement("svg", {
    viewBox: `0 0 ${VIEW_W} ${VIEW_H}`,
    fill: "none",
    "aria-hidden": "true",
    focusable: "false",
  });
  svg.setAttribute("class", "project-thumb-svg");
  return svg;
}

const stroke = { stroke: "currentColor", "stroke-width": STROKE, "stroke-linecap": "square", fill: "none" };

function line(svg, x1, y1, x2, y2) {
  svg.append(svgElement("line", { x1, y1, x2, y2, ...stroke }));
}

function rect(svg, x, y, width, height) {
  svg.append(svgElement("rect", { x, y, width, height, ...stroke }));
}

function path(svg, d) {
  svg.append(svgElement("path", { d, ...stroke, "stroke-linejoin": "miter" }));
}

function circle(svg, cx, cy, r) {
  svg.append(svgElement("circle", { cx, cy, r, ...stroke }));
}

function node(svg, cx, cy, r = 3, hollow = false) {
  const dot = svgElement("circle", {
    cx,
    cy,
    r,
    stroke: "currentColor",
    "stroke-width": STROKE,
    fill: hollow ? "none" : "currentColor",
  });
  dot.setAttribute("class", "is-node");
  svg.append(dot);
}

function sheet(svg, x, y, w, h, rows) {
  rect(svg, x, y, w, h);
  rows.forEach((len, i) => line(svg, x + 8, y + 16 + i * 14, x + 8 + len, y + 16 + i * 14));
}

function box(svg, x, y, width, height, kind) {
  const node = svgElement("rect", {
    x,
    y,
    width,
    height,
    rx: 8,
    stroke: "currentColor",
    "stroke-width": STROKE,
    fill: "none",
  });
  if (kind) node.setAttribute("class", kind);
  svg.append(node);
}

function caption(svg, x, y, text) {
  const node = svgElement("text", {
    x,
    y,
    fill: "currentColor",
    "font-size": "11",
    "font-family": "JetBrains Mono, ui-monospace, monospace",
    "text-anchor": "middle",
  });
  node.textContent = text;
  svg.append(node);
}

function cylinder(svg, cx, top, rx, h) {
  const ry = rx * 0.3;
  path(svg, `M${cx - rx} ${top} A${rx} ${ry} 0 0 0 ${cx + rx} ${top} A${rx} ${ry} 0 0 0 ${cx - rx} ${top} Z`);
  path(svg, `M${cx - rx} ${top} V${top + h} A${rx} ${ry} 0 0 0 ${cx + rx} ${top + h} V${top}`);
}

/** PHQ-9 + GAD-7 → severity → SHAP → LLaMA 3.3 70B. */
function mindpulseThumb() {
  const svg = baseSvg();
  const stages = [
    [8, 92, "PHQ-9 + GAD-7", "is-input"],
    [108, 62, "Severity", "is-model"],
    [178, 52, "SHAP", "is-service"],
    [238, 74, "LLaMA 3.3 70B", "is-output"],
  ];
  stages.forEach(([x, w], i) => {
    box(svg, x, 68, w, 36, stages[i][3]);
    caption(svg, x + w / 2, 90, stages[i][2]);
    if (i < stages.length - 1) line(svg, x + w, 86, stages[i + 1][0], 86);
  });
  line(svg, 198, 104, 198, 124);
  line(svg, 186, 128, 210, 128);
  line(svg, 190, 136, 206, 136);
  line(svg, 194, 144, 202, 144);
  return svg;
}

/** PDF source → chunks → retrieval graph → LLM. */
function ragThumb() {
  const svg = baseSvg();
  path(svg, "M36 46 H78 L96 64 V134 H36 Z");
  line(svg, 78, 46, 78, 64);
  line(svg, 78, 64, 96, 64);
  [112, 128, 144].forEach((x, i) => {
    const bar = svgElement("rect", { x, y: 70 + i * 2, width: 8, height: 40 - i * 6, rx: 2, fill: "currentColor" });
    bar.setAttribute("class", "is-bar");
    svg.append(bar);
  });
  circle(svg, 196, 90, 28);
  node(svg, 196, 90, 3);
  node(svg, 178, 76, 2.5);
  node(svg, 214, 78, 2.5);
  node(svg, 176, 106, 2.5);
  node(svg, 214, 104, 2.5);
  line(svg, 96, 90, 112, 90);
  line(svg, 154, 90, 168, 90);
  line(svg, 224, 90, 246, 90);
  box(svg, 246, 68, 46, 44, "is-output");
  caption(svg, 269, 94, "LLM");
  return svg;
}

/** Clustering groups used by the course recommender. */
function coursesThumb() {
  const svg = baseSvg();
  const clusters = [
    [92, 62, "is-input"],
    [196, 58, "is-model"],
    [148, 118, "is-service"],
  ];
  clusters.forEach(([cx, cy, kind]) => {
    const ring = svgElement("circle", {
      cx,
      cy,
      r: 28,
      stroke: "currentColor",
      "stroke-width": STROKE,
      "stroke-dasharray": "3 4",
      fill: "none",
    });
    ring.setAttribute("class", kind);
    svg.append(ring);
    node(svg, cx - 8, cy - 4, 2.5);
    node(svg, cx + 7, cy - 6, 2.5);
    node(svg, cx - 2, cy + 8, 2.5);
    node(svg, cx + 9, cy + 7, 2.5);
  });
  node(svg, 58, 128, 2, true);
  node(svg, 250, 108, 2, true);
  node(svg, 236, 42, 2, true);
  return svg;
}

/** payload, orbit and flight number → landed / lost. */
function spacexThumb() {
  const svg = baseSvg();
  box(svg, 128, 28, 64, 28, "is-input");
  caption(svg, 160, 46, "payload");
  line(svg, 160, 56, 160, 74);
  line(svg, 78, 74, 242, 74);
  line(svg, 78, 74, 78, 92);
  line(svg, 160, 74, 160, 92);
  line(svg, 242, 74, 242, 92);
  box(svg, 46, 92, 64, 28, "is-model");
  caption(svg, 78, 110, "orbit");
  box(svg, 128, 92, 64, 28, "is-model");
  caption(svg, 160, 110, "flight #");
  box(svg, 214, 92, 60, 28, "is-service");
  caption(svg, 244, 110, "landed");
  line(svg, 78, 120, 78, 138);
  line(svg, 160, 120, 160, 138);
  box(svg, 46, 138, 52, 26, "is-service");
  caption(svg, 72, 155, "landed");
  box(svg, 104, 138, 44, 26, "is-output");
  caption(svg, 126, 155, "lost");
  box(svg, 214, 138, 60, 26, "is-service");
  caption(svg, 244, 155, "landed");
  return svg;
}

/** LSTM sequence → positive / negative. */
function sentimentThumb() {
  const svg = baseSvg();
  box(svg, 28, 62, 52, 40, "is-input");
  caption(svg, 54, 86, "LSTM");
  [96, 136, 176, 216].forEach((x, i, all) => {
    box(svg, x, 66, 32, 32, "is-model");
    if (i < all.length - 1) line(svg, x + 32, 82, all[i + 1], 82);
  });
  line(svg, 80, 82, 96, 82);
  line(svg, 248, 82, 262, 82);
  line(svg, 262, 82, 262, 58);
  line(svg, 262, 82, 262, 112);
  box(svg, 262, 42, 46, 28, "is-service");
  caption(svg, 285, 60, "positive");
  box(svg, 262, 98, 46, 28, "is-output");
  caption(svg, 285, 116, "negative");
  return svg;
}

const thumbs = {
  mindpulse: mindpulseThumb,
  "rag-qa": ragThumb,
  courses: coursesThumb,
  spacex: spacexThumb,
  sentiment: sentimentThumb,
};

export function projectThumb(id) {
  const build = thumbs[id];
  return build ? build() : null;
}

/* Case-file figures stay the earlier pipeline drawings, so this card pass does not restyle the dialog. */
function mindpulseFigure() {
  const svg = baseSvg();
  sheet(svg, 16, 36, 44, 108, [28, 22, 28, 16, 24, 20]);
  rect(svg, 84, 40, 48, 28);
  line(svg, 94, 54, 122, 54);
  rect(svg, 84, 112, 48, 28);
  path(svg, "M94 132 A14 14 0 0 1 122 132");
  line(svg, 108, 132, 114, 122);
  rect(svg, 156, 40, 48, 28);
  line(svg, 166, 60, 166, 50);
  line(svg, 174, 60, 174, 46);
  line(svg, 182, 60, 182, 53);
  line(svg, 190, 60, 190, 49);
  path(svg, "M180 110 L196 126 L180 142 L164 126 Z");
  cylinder(svg, 180, 156, 12, 12);
  rect(svg, 228, 62, 48, 48);
  line(svg, 238, 76, 266, 76);
  line(svg, 238, 86, 262, 86);
  line(svg, 238, 96, 266, 96);
  sheet(svg, 288, 66, 22, 40, [6, 8]);
  line(svg, 60, 54, 84, 54);
  line(svg, 60, 126, 84, 126);
  line(svg, 132, 54, 156, 54);
  line(svg, 124, 68, 172, 118);
  line(svg, 132, 126, 164, 126);
  line(svg, 204, 54, 228, 72);
  line(svg, 196, 126, 228, 102);
  line(svg, 276, 86, 288, 86);
  line(svg, 180, 142, 180, 152);
  node(svg, 60, 54);
  node(svg, 60, 126);
  node(svg, 180, 126, 2.5);
  node(svg, 252, 86, 2.5, true);
  return svg;
}

function ragFigure() {
  const svg = baseSvg();
  sheet(svg, 16, 40, 40, 100, [24, 20, 24, 14, 22]);
  rect(svg, 76, 44, 30, 20);
  rect(svg, 76, 80, 30, 20);
  rect(svg, 76, 116, 30, 20);
  line(svg, 56, 90, 76, 54);
  line(svg, 56, 90, 76, 90);
  line(svg, 56, 90, 76, 126);
  line(svg, 106, 54, 130, 82);
  line(svg, 106, 90, 130, 90);
  line(svg, 106, 126, 130, 98);
  cylinder(svg, 150, 76, 20, 30);
  line(svg, 170, 90, 210, 90);
  rect(svg, 210, 64, 44, 52);
  line(svg, 220, 80, 244, 80);
  line(svg, 220, 90, 240, 90);
  line(svg, 220, 100, 244, 100);
  line(svg, 254, 90, 270, 90);
  rect(svg, 270, 52, 40, 76);
  line(svg, 270, 64, 310, 64);
  line(svg, 278, 78, 298, 78);
  line(svg, 284, 92, 304, 92);
  line(svg, 278, 106, 296, 106);
  path(svg, "M290 128 V160 H150 V112");
  node(svg, 56, 90);
  node(svg, 150, 160, 2.5);
  node(svg, 190, 90, 2.5, true);
  return svg;
}

function coursesFigure() {
  const svg = baseSvg();
  rect(svg, 16, 44, 48, 92);
  line(svg, 16, 60, 64, 60);
  line(svg, 32, 44, 32, 136);
  [76, 92, 108, 124].forEach((y) => line(svg, 38, y, 58, y));
  line(svg, 64, 90, 96, 48);
  line(svg, 64, 90, 112, 90);
  line(svg, 64, 90, 96, 132);
  rect(svg, 96, 40, 40, 16);
  rect(svg, 160, 40, 40, 16);
  line(svg, 116, 40, 116, 56);
  line(svg, 180, 40, 180, 56);
  line(svg, 136, 48, 160, 48);
  circle(svg, 126, 90, 14);
  circle(svg, 172, 90, 14);
  node(svg, 122, 86, 2);
  node(svg, 130, 94, 2);
  node(svg, 168, 94, 2);
  node(svg, 176, 86, 2);
  rect(svg, 96, 122, 104, 24);
  [122, 148, 174].forEach((x) => line(svg, x, 122, x, 146));
  line(svg, 96, 134, 200, 134);
  line(svg, 200, 48, 236, 90);
  line(svg, 186, 90, 236, 90);
  line(svg, 200, 134, 236, 90);
  line(svg, 236, 90, 264, 90);
  rect(svg, 264, 44, 44, 92);
  line(svg, 274, 60, 298, 60);
  line(svg, 274, 76, 294, 76);
  line(svg, 274, 92, 290, 92);
  line(svg, 274, 108, 286, 108);
  line(svg, 274, 124, 282, 124);
  node(svg, 64, 90);
  node(svg, 236, 90);
  node(svg, 148, 48, 2.5);
  return svg;
}

function spacexFigure() {
  const svg = baseSvg();
  rect(svg, 16, 40, 36, 28);
  path(svg, "M26 46 Q22 46 22 50 V52 Q22 54 20 54 Q22 54 22 56 V58 Q22 62 26 62");
  path(svg, "M42 46 Q46 46 46 50 V52 Q46 54 48 54 Q46 54 46 56 V58 Q46 62 42 62");
  rect(svg, 16, 108, 36, 32);
  line(svg, 16, 118, 52, 118);
  line(svg, 16, 128, 52, 128);
  line(svg, 30, 108, 30, 140);
  line(svg, 52, 54, 72, 90);
  line(svg, 52, 124, 72, 90);
  line(svg, 72, 90, 84, 90);
  rect(svg, 84, 66, 40, 48);
  [94, 104, 114].forEach((x) => line(svg, x, 66, x, 114));
  line(svg, 84, 78, 124, 78);
  line(svg, 124, 90, 136, 90);
  line(svg, 140, 58, 140, 120);
  line(svg, 140, 120, 186, 120);
  node(svg, 150, 108, 1.75);
  node(svg, 158, 96, 1.75);
  node(svg, 166, 100, 1.75);
  node(svg, 172, 80, 1.75);
  node(svg, 180, 70, 1.75);
  line(svg, 186, 90, 198, 90);
  [40, 66, 92, 118].forEach((y) => {
    rect(svg, 206, y, 32, 18);
    line(svg, 198, 90, 206, y + 9);
    line(svg, 238, y + 9, 252, 90);
  });
  line(svg, 252, 90, 276, 66);
  line(svg, 252, 90, 276, 114);
  node(svg, 282, 66, 5);
  node(svg, 282, 114, 5, true);
  line(svg, 268, 140, 306, 140);
  line(svg, 296, 126, 296, 140);
  line(svg, 290, 140, 296, 132);
  line(svg, 302, 140, 296, 132);
  node(svg, 72, 90);
  node(svg, 198, 90);
  node(svg, 252, 90);
  return svg;
}

function sentimentFigure() {
  const svg = baseSvg();
  rect(svg, 22, 34, 44, 96);
  sheet(svg, 16, 42, 44, 96, [26, 20, 28, 14, 22]);
  line(svg, 60, 90, 76, 90);
  path(svg, "M76 70 H108 L96 90 V108 H88 V90 Z");
  line(svg, 96, 90, 120, 90);
  rect(svg, 120, 58, 48, 64);
  [132, 144, 156].forEach((x) => line(svg, x, 58, x, 122));
  [74, 90, 106].forEach((y) => line(svg, 120, y, 168, y));
  node(svg, 126, 66, 2);
  node(svg, 150, 82, 2);
  node(svg, 138, 98, 2);
  node(svg, 162, 114, 2);
  line(svg, 168, 90, 180, 90);
  [180, 204, 228, 252].forEach((x, i, all) => {
    rect(svg, x, 78, 16, 24);
    path(svg, `M${x + 4} 78 V70 H${x + 12} V78`);
    if (i < all.length - 1) line(svg, x + 16, 90, x + 24, 90);
  });
  line(svg, 268, 90, 280, 90);
  line(svg, 280, 90, 292, 66);
  line(svg, 280, 90, 292, 114);
  node(svg, 298, 66, 5);
  node(svg, 298, 114, 5, true);
  node(svg, 280, 90);
  return svg;
}

const figures = {
  mindpulse: mindpulseFigure,
  "rag-qa": ragFigure,
  courses: coursesFigure,
  spacex: spacexFigure,
  sentiment: sentimentFigure,
};

export function projectFigure(id) {
  const build = figures[id];
  return build ? build() : null;
}
