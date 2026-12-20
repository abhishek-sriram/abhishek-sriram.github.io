/* Toolkit markup for the eleven presentation areas, generated from js/data/toolkit.js.
   Static markup works without JS; toolkit.js adds the behaviour. */
import { describe, seenIn } from "../../data/toolkit.js";
import { esc } from "../markup-util.js";

export const NET = { size: 760, c: 380, rHub: 130, rTool: 230, rLabel: 248 };

const HUB_LABEL = {
  programming: "Programming",
  genai: "GenAI & LLM",
  ml: "ML & DL",
  backend: "Backend",
  infra: "Infra",
  observability: "Observability",
  databases: "Databases",
  "data-viz": "Data & viz",
};

/** Angles (radians, 0 = up, clockwise) for each category arc and each tool on it. */
export function layout(groups, toolsFor) {
  const counts = groups.map((g) => toolsFor(g.id).length);
  const gap = 1.6; // empty slots between categories
  const slots = counts.reduce((a, b) => a + b, 0) + gap * groups.length;
  const step = (Math.PI * 2) / slots;
  let cursor = gap / 2;
  return groups.map((group, gi) => {
    const tools = toolsFor(group.id);
    const start = cursor;
    const angles = tools.map((_, i) => (cursor + i + 0.5) * step);
    cursor += counts[gi] + gap;
    const mid = (start + counts[gi] / 2) * step;
    return { group, tools, angles, mid };
  });
}

const pt = (r, a) => [NET.c + r * Math.sin(a), NET.c - r * Math.cos(a)];
const f = (n) => n.toFixed(1);

export function networkSvg(groups, toolsFor, shortName) {
  const parts = [];
  parts.push(`<svg class="tk-net" viewBox="0 0 ${NET.size} ${NET.size}" focusable="false" aria-hidden="true">`);
  parts.push(`<circle class="tk-ring" cx="${NET.c}" cy="${NET.c}" r="${NET.rHub}"/><circle class="tk-ring" cx="${NET.c}" cy="${NET.c}" r="${NET.rTool}"/>`);
  for (const { group, tools, angles, mid } of layout(groups, toolsFor)) {
    const [hx, hy] = pt(NET.rHub, mid);
    // Hubs near the top or bottom take a label beside them, on the side away from the centre, so
    // neighbouring hubs never share space. Hubs near the horizontal axis take it above, which keeps
    // it clear of their own tool labels when the group is active.
    const nearAxis = Math.abs(hy - NET.c) < Math.abs(hx - NET.c) * 0.6;
    const right = hx >= NET.c;
    const lx = nearAxis ? hx : hx + (right ? 18 : -18);
    const ly = nearAxis ? hy - 22 : hy;
    const anchor = nearAxis ? "middle" : right ? "start" : "end";
    parts.push(`<g class="tk-net-group" data-group="${esc(group.id)}">`);
    parts.push(`<line class="tk-spoke" x1="${NET.c}" y1="${NET.c}" x2="${f(hx)}" y2="${f(hy)}"/>`);
    tools.forEach((tool, i) => {
      const [tx, ty] = pt(NET.rTool, angles[i]);
      parts.push(`<line class="tk-link" data-tool="${esc(tool.id)}" x1="${f(hx)}" y1="${f(hy)}" x2="${f(tx)}" y2="${f(ty)}"/>`);
    });
    tools.forEach((tool, i) => {
      const [tx, ty] = pt(NET.rTool, angles[i]);
      const [ax, ay] = pt(NET.rLabel, angles[i]);
      const deg = (angles[i] * 180) / Math.PI - 90; // text runs outward along the radius
      const flip = angles[i] > Math.PI;
      const rot = flip ? deg + 180 : deg;
      parts.push(`<circle class="tk-dot" data-tool="${esc(tool.id)}" cx="${f(tx)}" cy="${f(ty)}" r="5"/>`);
      parts.push(`<circle class="tk-dot-hit" data-tool="${esc(tool.id)}" data-group="${esc(group.id)}" cx="${f(tx)}" cy="${f(ty)}" r="11"/>`);
      parts.push(`<text class="tk-label" data-tool="${esc(tool.id)}" x="${f(ax)}" y="${f(ay)}" text-anchor="${flip ? "end" : "start"}" dominant-baseline="middle" transform="rotate(${f(rot)} ${f(ax)} ${f(ay)})">${esc(shortName(tool))}</text>`);
    });
    parts.push(`<circle class="tk-hub" data-group="${esc(group.id)}" cx="${f(hx)}" cy="${f(hy)}" r="9"/>`);
    parts.push(`<text class="tk-hub-label" x="${f(lx)}" y="${f(ly)}" text-anchor="${anchor}" dominant-baseline="middle">${esc(HUB_LABEL[group.id] || group.name)}</text>`);
    parts.push(`</g>`);
  }
  parts.push(`<circle class="tk-core" cx="${NET.c}" cy="${NET.c}" r="30"/><text class="tk-core-label" x="${NET.c}" y="${NET.c}" text-anchor="middle" dominant-baseline="middle">toolkit</text>`);
  parts.push(`</svg>`);
  return parts.join("");
}

export function tabsHtml(groups, toolsFor, active) {
  return groups
    .map((g) => {
      const on = g.id === active;
      return `        <button type="button" class="tk-tab" role="tab" id="tk-tab-${esc(g.id)}" aria-controls="tk-panel-${esc(g.id)}" aria-selected="${on}" aria-expanded="${on}" tabindex="${on ? 0 : -1}" data-group="${esc(g.id)}"><span class="tk-tab-count" data-area="${esc(g.id)}">${toolsFor(g.id).length}</span><span class="tk-tab-name">${esc(g.name)}</span><span class="tk-tab-sign" aria-hidden="true"></span></button>`;
    })
    .join("\n");
}

function seenLine(tool) {
  const refs = seenIn(tool);
  if (!refs.length) return "Listed in my toolkit";
  return `Seen in · ${refs.map((ref) => ref.label).join(" · ")}`;
}

export function panelsHtml(groups, toolsFor, active) {
  return groups
    .map((g) => {
      const chips = toolsFor(g.id)
        .map(
          (t) => `<li><button type="button" class="tk-tool" data-tool="${esc(t.id)}" data-group="${esc(g.id)}" aria-pressed="false"><span class="tk-tool-name">${esc(t.name)}</span><span class="tk-tool-desc">${esc(describe(t))}</span><span class="tk-tool-seen">${esc(seenLine(t))}</span></button></li>`,
        )
        .join("");
      const count = toolsFor(g.id).length;
      return `        <div class="tk-tabpanel" role="tabpanel" id="tk-panel-${esc(g.id)}" aria-labelledby="tk-tab-${esc(g.id)}" data-group="${esc(g.id)}"${g.id === active ? "" : " hidden"}>
          <div class="tk-panel-head">
            <h3 class="tk-group-title">${esc(g.name)}</h3>
            <p class="tk-panel-count">${count} tool${count === 1 ? "" : "s"}</p>
          </div>
          ${g.blurb ? `<p class="tk-panel-blurb">${esc(g.blurb)}</p>` : ""}
          <ul class="tk-tools">${chips}</ul>
        </div>`;
    })
    .join("\n");
}

export function fullListHtml(groups, toolsFor) {
  return groups
    .map((g) => `          <div class="tk-all-group"><dt>${esc(g.name)}</dt><dd>${toolsFor(g.id).map((t) => esc(t.name)).join(", ")}</dd></div>`)
    .join("\n");
}
