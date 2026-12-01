import { svgElement } from "../../core/svg.js";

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

function line(svg, x1, y1, x2, y2) {
  svg.append(
    svgElement("line", {
      x1,
      y1,
      x2,
      y2,
      stroke: "currentColor",
      "stroke-width": STROKE,
      "stroke-linecap": "square",
    }),
  );
}

function rect(svg, x, y, w, h) {
  svg.append(
    svgElement("rect", {
      x,
      y,
      width: w,
      height: h,
      stroke: "currentColor",
      "stroke-width": STROKE,
      fill: "none",
    }),
  );
}

function circle(svg, cx, cy, r, filled = false) {
  svg.append(
    svgElement("circle", {
      cx,
      cy,
      r,
      stroke: "currentColor",
      "stroke-width": STROKE,
      fill: filled ? "currentColor" : "none",
    }),
  );
}

function node(svg, x, y, r = 3) {
  circle(svg, x, y, r, true);
}

/** Questionnaire sheet → model blocks → gauge. */
function mindpulseThumb() {
  const svg = baseSvg();
  rect(svg, 24, 36, 56, 108);
  line(svg, 36, 56, 68, 56);
  line(svg, 36, 72, 68, 72);
  line(svg, 36, 88, 60, 88);
  line(svg, 36, 104, 68, 104);
  line(svg, 36, 120, 52, 120);
  node(svg, 80, 90);

  line(svg, 80, 90, 112, 90);
  node(svg, 112, 90);
  rect(svg, 112, 48, 44, 28);
  rect(svg, 112, 88, 44, 28);
  rect(svg, 168, 68, 44, 28);
  line(svg, 156, 62, 168, 82);
  line(svg, 156, 102, 168, 82);
  node(svg, 156, 62);
  node(svg, 156, 102);
  node(svg, 190, 82);

  line(svg, 212, 82, 244, 82);
  node(svg, 244, 82);
  circle(svg, 276, 82, 28);
  line(svg, 276, 82, 276, 58);
  line(svg, 252, 82, 300, 82);
  node(svg, 276, 58);
  return svg;
}

/** Document → chunks → answer. */
function ragThumb() {
  const svg = baseSvg();
  rect(svg, 28, 40, 52, 100);
  line(svg, 40, 60, 68, 60);
  line(svg, 40, 76, 68, 76);
  line(svg, 40, 92, 60, 92);
  line(svg, 40, 108, 68, 108);
  node(svg, 80, 90);

  line(svg, 80, 90, 116, 58);
  line(svg, 80, 90, 116, 90);
  line(svg, 80, 90, 116, 122);
  rect(svg, 116, 44, 40, 28);
  rect(svg, 116, 76, 40, 28);
  rect(svg, 116, 108, 40, 28);
  node(svg, 136, 58);
  node(svg, 136, 90);
  node(svg, 136, 122);

  line(svg, 156, 58, 196, 90);
  line(svg, 156, 90, 196, 90);
  line(svg, 156, 122, 196, 90);
  node(svg, 196, 90);
  rect(svg, 220, 62, 72, 56);
  line(svg, 236, 84, 276, 84);
  line(svg, 236, 100, 264, 100);
  node(svg, 256, 90);
  return svg;
}

/** Signal traces → network layers → score. */
function stressThumb() {
  const svg = baseSvg();
  line(svg, 24, 52, 48, 40);
  line(svg, 48, 40, 72, 64);
  line(svg, 72, 64, 96, 48);
  line(svg, 24, 88, 48, 100);
  line(svg, 48, 100, 72, 76);
  line(svg, 72, 76, 96, 92);
  line(svg, 24, 124, 48, 112);
  line(svg, 48, 112, 72, 132);
  line(svg, 72, 132, 96, 116);
  node(svg, 96, 48);
  node(svg, 96, 92);
  node(svg, 96, 116);

  line(svg, 96, 48, 132, 64);
  line(svg, 96, 92, 132, 64);
  line(svg, 96, 92, 132, 100);
  line(svg, 96, 116, 132, 100);
  node(svg, 132, 64);
  node(svg, 132, 100);
  line(svg, 132, 64, 168, 82);
  line(svg, 132, 100, 168, 82);
  node(svg, 168, 82);

  line(svg, 168, 82, 212, 82);
  node(svg, 212, 82);
  rect(svg, 228, 54, 68, 56);
  line(svg, 244, 78, 280, 78);
  line(svg, 244, 94, 268, 94);
  node(svg, 262, 82);
  return svg;
}

/** Learners → clusters → ranked list. */
function coursesThumb() {
  const svg = baseSvg();
  node(svg, 36, 48);
  node(svg, 56, 72);
  node(svg, 40, 100);
  node(svg, 64, 124);
  node(svg, 72, 52);
  line(svg, 36, 48, 112, 64);
  line(svg, 56, 72, 112, 64);
  line(svg, 72, 52, 112, 64);
  line(svg, 40, 100, 112, 116);
  line(svg, 64, 124, 112, 116);

  circle(svg, 128, 64, 22);
  circle(svg, 128, 116, 22);
  node(svg, 128, 64);
  node(svg, 128, 116);

  line(svg, 150, 64, 196, 64);
  line(svg, 150, 116, 196, 116);
  line(svg, 196, 64, 196, 90);
  line(svg, 196, 116, 196, 90);
  node(svg, 196, 90);

  line(svg, 196, 90, 232, 90);
  node(svg, 232, 90);
  rect(svg, 248, 44, 48, 92);
  line(svg, 260, 64, 284, 64);
  line(svg, 260, 80, 280, 80);
  line(svg, 260, 96, 284, 96);
  line(svg, 260, 112, 276, 112);
  node(svg, 272, 80);
  return svg;
}

/** Launch data → models → landing score. */
function spacexThumb() {
  const svg = baseSvg();
  line(svg, 48, 140, 48, 48);
  line(svg, 40, 48, 56, 48);
  node(svg, 48, 140);
  line(svg, 48, 100, 96, 72);
  line(svg, 48, 120, 96, 108);
  rect(svg, 96, 52, 52, 36);
  rect(svg, 96, 96, 52, 36);
  line(svg, 148, 70, 188, 90);
  line(svg, 148, 114, 188, 90);
  node(svg, 188, 90);
  line(svg, 188, 90, 228, 90);
  node(svg, 228, 90);
  rect(svg, 244, 54, 48, 72);
  line(svg, 256, 74, 280, 74);
  line(svg, 256, 90, 276, 90);
  line(svg, 256, 106, 280, 106);
  return svg;
}

/** Review corpus → clean → LSTM → score. */
function sentimentThumb() {
  const svg = baseSvg();
  rect(svg, 28, 40, 64, 100);
  line(svg, 40, 60, 76, 60);
  line(svg, 40, 76, 72, 76);
  line(svg, 40, 92, 76, 92);
  line(svg, 40, 108, 64, 108);
  line(svg, 40, 124, 72, 124);
  node(svg, 92, 90);
  line(svg, 92, 90, 120, 90);
  rect(svg, 120, 66, 40, 48);
  line(svg, 160, 90, 188, 90);
  node(svg, 188, 90);
  rect(svg, 188, 58, 56, 64);
  line(svg, 200, 78, 232, 78);
  line(svg, 200, 94, 228, 94);
  line(svg, 200, 110, 232, 110);
  line(svg, 244, 90, 272, 90);
  node(svg, 272, 90);
  rect(svg, 280, 70, 20, 40);
  return svg;
}

const thumbs = {
  mindpulse: mindpulseThumb,
  "rag-qa": ragThumb,
  stress: stressThumb,
  courses: coursesThumb,
  spacex: spacexThumb,
  sentiment: sentimentThumb,
};

export function projectThumb(id) {
  const build = thumbs[id];
  return build ? build() : null;
}
