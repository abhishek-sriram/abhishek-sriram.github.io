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

function cylinder(svg, cx, top, rx, h) {
  const ry = rx * 0.3;
  path(svg, `M${cx - rx} ${top} A${rx} ${ry} 0 0 0 ${cx + rx} ${top} A${rx} ${ry} 0 0 0 ${cx - rx} ${top} Z`);
  path(svg, `M${cx - rx} ${top} V${top + h} A${rx} ${ry} 0 0 0 ${cx + rx} ${top + h} V${top}`);
}

/** Questionnaire → severity → SHAP; scores → MHI; both → escalation → LLaMA → guidance; escalation → store. */
function mindpulseThumb() {
  const svg = baseSvg();
  sheet(svg, 16, 36, 44, 108, [28, 22, 28, 16, 24, 20]);

  rect(svg, 84, 40, 48, 28); // severity model
  line(svg, 94, 54, 122, 54);
  rect(svg, 84, 112, 48, 28); // Mental Health Index
  path(svg, "M94 132 A14 14 0 0 1 122 132");
  line(svg, 108, 132, 114, 122);

  rect(svg, 156, 40, 48, 28); // SHAP bars
  line(svg, 166, 60, 166, 50);
  line(svg, 174, 60, 174, 46);
  line(svg, 182, 60, 182, 53);
  line(svg, 190, 60, 190, 49);

  path(svg, "M180 110 L196 126 L180 142 L164 126 Z"); // risk escalation
  cylinder(svg, 180, 156, 12, 12); // longitudinal tracking

  rect(svg, 228, 62, 48, 48); // LLaMA 3.3 70B
  line(svg, 238, 76, 266, 76);
  line(svg, 238, 86, 262, 86);
  line(svg, 238, 96, 266, 96);
  sheet(svg, 288, 66, 22, 40, [6, 8]); // guidance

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

/** PDF → chunks → embeddings in a vector store → LLM → Gradio; questions loop back through the retriever. */
function ragThumb() {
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
  cylinder(svg, 150, 76, 20, 30); // ChromaDB

  line(svg, 170, 90, 210, 90);
  rect(svg, 210, 64, 44, 52); // LLM
  line(svg, 220, 80, 244, 80);
  line(svg, 220, 90, 240, 90);
  line(svg, 220, 100, 244, 100);

  line(svg, 254, 90, 270, 90);
  rect(svg, 270, 52, 40, 76); // Gradio window
  line(svg, 270, 64, 310, 64);
  line(svg, 278, 78, 298, 78);
  line(svg, 284, 92, 304, 92);
  line(svg, 278, 106, 296, 106);

  path(svg, "M290 128 V160 H150 V112"); // question → retriever

  node(svg, 56, 90);
  node(svg, 150, 160, 2.5);
  node(svg, 190, 90, 2.5, true);
  return svg;
}

/** Course data → three approaches (content-based, clustering, collaborative filtering) → recommendations. */
function coursesThumb() {
  const svg = baseSvg();
  rect(svg, 16, 44, 48, 92);
  line(svg, 16, 60, 64, 60);
  line(svg, 32, 44, 32, 136);
  [76, 92, 108, 124].forEach((y) => line(svg, 38, y, 58, y));

  line(svg, 64, 90, 96, 48);
  line(svg, 64, 90, 112, 90);
  line(svg, 64, 90, 96, 132);

  rect(svg, 96, 40, 40, 16); // user profile vector
  rect(svg, 160, 40, 40, 16); // genre vector
  line(svg, 116, 40, 116, 56);
  line(svg, 180, 40, 180, 56);
  line(svg, 136, 48, 160, 48);

  circle(svg, 126, 90, 14); // clusters
  circle(svg, 172, 90, 14);
  node(svg, 122, 86, 2);
  node(svg, 130, 94, 2);
  node(svg, 168, 94, 2);
  node(svg, 176, 86, 2);

  rect(svg, 96, 122, 104, 24); // user × course matrix
  [122, 148, 174].forEach((x) => line(svg, x, 122, x, 146));
  line(svg, 96, 134, 200, 134);

  line(svg, 200, 48, 236, 90);
  line(svg, 186, 90, 236, 90);
  line(svg, 200, 134, 236, 90);
  line(svg, 236, 90, 264, 90);

  rect(svg, 264, 44, 44, 92); // ranked recommendations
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

/** SpaceX API + scraped launch tables → wrangling → EDA → four tuned classifiers → landed / not landed. */
function spacexThumb() {
  const svg = baseSvg();
  rect(svg, 16, 40, 36, 28); // API response
  path(svg, "M26 46 Q22 46 22 50 V52 Q22 54 20 54 Q22 54 22 56 V58 Q22 62 26 62");
  path(svg, "M42 46 Q46 46 46 50 V52 Q46 54 48 54 Q46 54 46 56 V58 Q46 62 42 62");
  rect(svg, 16, 108, 36, 32); // scraped table
  line(svg, 16, 118, 52, 118);
  line(svg, 16, 128, 52, 128);
  line(svg, 30, 108, 30, 140);

  line(svg, 52, 54, 72, 90);
  line(svg, 52, 124, 72, 90);
  line(svg, 72, 90, 84, 90);

  rect(svg, 84, 66, 40, 48); // wrangled, one-hot
  [94, 104, 114].forEach((x) => line(svg, x, 66, x, 114));
  line(svg, 84, 78, 124, 78);

  line(svg, 124, 90, 136, 90);
  line(svg, 140, 58, 140, 120); // EDA scatter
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
  node(svg, 282, 66, 5); // landed
  node(svg, 282, 114, 5, true); // not landed
  line(svg, 268, 140, 306, 140);
  line(svg, 296, 126, 296, 140);
  line(svg, 290, 140, 296, 132);
  line(svg, 302, 140, 296, 132);

  node(svg, 72, 90);
  node(svg, 198, 90);
  node(svg, 252, 90);
  return svg;
}

/** IMDB reviews → cleaning → Bag of Words → LSTM → positive / negative. */
function sentimentThumb() {
  const svg = baseSvg();
  rect(svg, 22, 34, 44, 96);
  sheet(svg, 16, 42, 44, 96, [26, 20, 28, 14, 22]);

  line(svg, 60, 90, 76, 90);
  path(svg, "M76 70 H108 L96 90 V108 H88 V90 Z"); // cleaning filter
  line(svg, 96, 90, 120, 90);

  rect(svg, 120, 58, 48, 64); // Bag of Words matrix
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
