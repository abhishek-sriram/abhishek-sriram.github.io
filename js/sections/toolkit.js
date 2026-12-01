import { onArrive } from "../core/arrive.js";
import { attachMagnet } from "../core/magnet.js";
import { delay, duration } from "../core/motion.config.js";
import { prefersReducedMotion } from "../core/motion.js";
import { initPress } from "../core/press.js";
import { stageIn } from "../core/stageIn.js";
import { svgElement } from "../core/svg.js";
import { attachTilt } from "../core/tilt.js";
import { groups, toolsFor } from "../data/toolkit.js";

const ACCORDION_QUERY = "(max-width: 719px)";
const FINE_POINTER = "(hover: hover) and (pointer: fine)";

const GROUP_ICONS = {
  programming: [
    ["path", { d: "M10 8 L6 12 L10 16" }],
    ["path", { d: "M14 8 L18 12 L14 16" }],
    ["path", { d: "M13 6 L11 18" }],
  ],
  genai: [
    ["circle", { cx: "12", cy: "12", r: "3.5" }],
    ["path", { d: "M12 4 V7.5" }],
    ["path", { d: "M12 16.5 V20" }],
    ["path", { d: "M4 12 H7.5" }],
    ["path", { d: "M16.5 12 H20" }],
    ["path", { d: "M6.2 6.2 L8.6 8.6" }],
    ["path", { d: "M15.4 15.4 L17.8 17.8" }],
    ["path", { d: "M17.8 6.2 L15.4 8.6" }],
    ["path", { d: "M8.6 15.4 L6.2 17.8" }],
  ],
  ml: [
    ["circle", { cx: "6", cy: "7", r: "1.6" }],
    ["circle", { cx: "6", cy: "17", r: "1.6" }],
    ["circle", { cx: "12", cy: "12", r: "1.6" }],
    ["circle", { cx: "18", cy: "8", r: "1.6" }],
    ["circle", { cx: "18", cy: "16", r: "1.6" }],
    ["path", { d: "M7.5 7.8 L10.5 11" }],
    ["path", { d: "M7.5 16.2 L10.5 13" }],
    ["path", { d: "M13.5 11.2 L16.5 8.6" }],
    ["path", { d: "M13.5 12.8 L16.5 15.4" }],
  ],
  backend: [
    ["rect", { x: "5", y: "5", width: "14", height: "5", rx: "0" }],
    ["rect", { x: "5", y: "14", width: "14", height: "5", rx: "0" }],
    ["path", { d: "M8 7.5 H8.01" }],
    ["path", { d: "M8 16.5 H8.01" }],
    ["path", { d: "M11 7.5 H16" }],
    ["path", { d: "M11 16.5 H16" }],
  ],
  infra: [
    ["path", { d: "M4 16 H20" }],
    ["path", { d: "M6 16 V10 H10 V16" }],
    ["path", { d: "M11 16 V7 H15 V16" }],
    ["path", { d: "M16 16 V12 H20 V16" }],
  ],
  observability: [
    ["circle", { cx: "12", cy: "12", r: "7" }],
    ["circle", { cx: "12", cy: "12", r: "2" }],
    ["path", { d: "M12 5 V7" }],
    ["path", { d: "M19 12 H17" }],
    ["path", { d: "M12 19 V17" }],
    ["path", { d: "M5 12 H7" }],
  ],
  databases: [
    ["ellipse", { cx: "12", cy: "6", rx: "7", ry: "2.5" }],
    ["path", { d: "M5 6 V14 C5 15.4 8.1 16.5 12 16.5 S19 15.4 19 14 V6" }],
    ["path", { d: "M5 10 C5 11.4 8.1 12.5 12 12.5 S19 11.4 19 10" }],
  ],
  "data-viz": [
    ["path", { d: "M4 19 H20" }],
    ["path", { d: "M7 19 V11" }],
    ["path", { d: "M12 19 V7" }],
    ["path", { d: "M17 19 V13" }],
  ],
};

function groupIcon(groupId) {
  const svg = svgElement("svg", {
    class: "toolkit-group-icon",
    viewBox: "0 0 24 24",
    width: "24",
    height: "24",
    "aria-hidden": "true",
    focusable: "false",
  });
  const shapes = GROUP_ICONS[groupId] || GROUP_ICONS.programming;
  for (const [tag, attrs] of shapes) {
    svg.append(
      svgElement(tag, {
        ...attrs,
        fill: "none",
        stroke: "currentColor",
        "stroke-width": "2",
        "stroke-linecap": "square",
        "stroke-linejoin": "miter",
      }),
    );
  }
  return svg;
}

function createTool(tool) {
  const item = document.createElement("li");
  item.className = "toolkit-tool";
  item.dataset.tool = tool.id;

  const button = document.createElement("button");
  button.type = "button";
  button.className = "toolkit-tool-hit";
  button.dataset.tool = tool.id;
  button.setAttribute("aria-pressed", "false");

  const mark = document.createElement("span");
  mark.className = "toolkit-mark";
  mark.setAttribute("aria-hidden", "true");

  const name = document.createElement("span");
  name.className = "toolkit-tool-name";
  name.textContent = tool.name;

  button.append(mark, name);
  item.append(button);

  if (tool.note) {
    const noteId = `toolkit-note-${tool.id}`;
    const note = document.createElement("span");
    note.className = "toolkit-note";
    note.id = noteId;
    note.textContent = tool.note;
    button.setAttribute("aria-describedby", noteId);
    item.append(note);
  }

  return item;
}

function createGroup(group, index, accordion, depth) {
  const tools = toolsFor(group.id);
  if (!tools.length) return null;

  const article = document.createElement("article");
  article.className = "toolkit-group";
  article.dataset.group = group.id;
  article.style.setProperty("--i", String(index));
  if (depth) {
    article.style.setProperty("--group-z", String(Math.max(0, 22 - index * 3)));
  }

  const headingId = `toolkit-group-${group.id}`;
  const panelId = `toolkit-panel-${group.id}`;
  const open = !accordion || index === 0;

  const header = document.createElement(accordion ? "button" : "div");
  if (accordion) {
    header.type = "button";
    header.className = "toolkit-group-toggle";
    header.setAttribute("aria-expanded", open ? "true" : "false");
    header.setAttribute("aria-controls", panelId);
  } else {
    header.className = "toolkit-group-head";
  }

  header.append(groupIcon(group.id));
  const title = document.createElement(accordion ? "span" : "h3");
  title.className = "toolkit-group-title";
  title.id = headingId;
  title.textContent = group.name;
  header.append(title);

  const panel = document.createElement("div");
  panel.className = "toolkit-group-panel";
  panel.id = panelId;
  panel.setAttribute("role", "region");
  panel.setAttribute("aria-labelledby", headingId);
  if (accordion && !open) panel.hidden = true;

  const list = document.createElement("ul");
  list.className = "toolkit-tools";
  tools.forEach((tool, toolIndex) => {
    const item = createTool(tool);
    item.style.setProperty("--tool-i", String(toolIndex));
    list.append(item);
  });
  panel.append(list);

  article.append(header, panel);
  article.dataset.open = open ? "true" : "false";
  return article;
}

function depthEnabled() {
  return window.matchMedia(FINE_POINTER).matches && !prefersReducedMotion();
}

function attachBoardLook(section, board) {
  if (!depthEnabled() || section.dataset.depth !== "on") return () => {};

  const onMove = (event) => {
    if (event.pointerType === "touch") return;
    const rect = board.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((event.clientY - rect.top) / rect.height) * 2 - 1;
    board.style.perspectiveOrigin = `${(50 + nx * 10).toFixed(1)}% ${(12 + ny * 14).toFixed(1)}%`;
  };

  const reset = () => {
    board.style.perspectiveOrigin = "";
  };

  board.addEventListener("pointermove", onMove);
  board.addEventListener("pointerleave", reset);
  return () => {
    board.removeEventListener("pointermove", onMove);
    board.removeEventListener("pointerleave", reset);
    reset();
  };
}

function paintBoard(section, board, accordion) {
  const depth = depthEnabled();
  section.dataset.depth = depth ? "on" : "off";
  section.dataset.interactive = depth ? "on" : "off";

  const fragment = document.createDocumentFragment();
  groups.forEach((group, index) => {
    const block = createGroup(group, index, accordion, depth);
    if (block) fragment.append(block);
  });
  board.replaceChildren(fragment);

  if (window.matchMedia(FINE_POINTER).matches && !prefersReducedMotion()) {
    board.querySelectorAll(".toolkit-tool").forEach((tool) => {
      attachTilt(tool, {
        max: depth ? 12 : 9,
        shadowBase: 4,
        shadowReach: depth ? 7 : 5,
        xVar: "--tilt-x",
        yVar: "--tilt-y",
      });
      attachMagnet(tool, 0.12);
    });
  }
  initPress(board);
  return attachBoardLook(section, board);
}

export function initToolkit() {
  const section = document.getElementById("toolkit");
  const board = document.getElementById("toolkit-board");
  if (!section || !board) return;

  section.style.setProperty("--duration-slit", `${duration.slit}s`);
  section.style.setProperty("--delay-group", `${delay.group}s`);

  const accordionQuery = window.matchMedia(ACCORDION_QUERY);
  let releaseLook = () => {};

  function render() {
    const accordion = accordionQuery.matches;
    section.dataset.layout = accordion ? "accordion" : "grid";
    releaseLook();
    releaseLook = paintBoard(section, board, accordion) || (() => {});
  }

  board.addEventListener("click", (event) => {
    const toggle = event.target.closest(".toolkit-group-toggle");
    if (toggle && board.contains(toggle)) {
      const group = toggle.closest(".toolkit-group");
      const panel = group?.querySelector(".toolkit-group-panel");
      if (!group || !panel) return;
      const willOpen = toggle.getAttribute("aria-expanded") !== "true";
      toggle.setAttribute("aria-expanded", willOpen ? "true" : "false");
      panel.hidden = !willOpen;
      group.dataset.open = willOpen ? "true" : "false";
      return;
    }

    const hit = event.target.closest(".toolkit-tool-hit");
    if (!hit || !board.contains(hit)) return;
    const tool = hit.closest(".toolkit-tool");
    if (!tool) return;
    const wasActive = tool.classList.contains("is-active");
    board.querySelectorAll(".toolkit-tool.is-active").forEach((node) => {
      node.classList.remove("is-active");
      node.querySelector(".toolkit-tool-hit")?.setAttribute("aria-pressed", "false");
    });
    if (!wasActive) {
      tool.classList.add("is-active");
      hit.setAttribute("aria-pressed", "true");
    }
  });

  accordionQuery.addEventListener("change", render);
  render();

  stageIn(section.querySelectorAll(".toolkit-intro-copy"));

  const markPaths = section.querySelectorAll(".toolkit-stack-mark path");
  markPaths.forEach((path, index) => {
    path.style.setProperty("--path-i", String(index));
  });

  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || event.defaultPrevented) return;
    if (!section.contains(document.activeElement) && !board.querySelector(".toolkit-tool.is-active")) return;
    board.querySelectorAll(".toolkit-tool.is-active").forEach((node) => {
      node.classList.remove("is-active");
      node.querySelector(".toolkit-tool-hit")?.setAttribute("aria-pressed", "false");
    });
  });

  onArrive(section, "top 78%", () => {
    section.classList.add("is-in");
  });
}
