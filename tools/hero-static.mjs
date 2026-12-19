/* Phase 6: writes the hero's static, no-JS markup into index.html from the same sources the page uses:
   - the capability model's first frame (js/sections/hero/model.js) as a static SVG fallback;
   - the capability index tabs and panels (capabilities in js/data/content.js).
   Run after changing either:  node tools/hero-static.mjs  */
import { readFileSync, writeFileSync } from "node:fs";
import { CAPABILITY_VERTS, CORE_EDGES, SHELL, SHELL_EDGES, START, depthAlpha, faceYaw, frame } from "../js/sections/hero/model.js";
import { capabilities, confirmed } from "../js/data/content.js";

const caps = confirmed(capabilities);
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const f1 = (n) => n.toFixed(1);

function svg() {
  const ay = faceYaw(CAPABILITY_VERTS[0]) + 0.45;
  const { shell, core } = frame(START.ax, ay, 0);
  const hot = CAPABILITY_VERTS[0];
  const out = [];
  out.push('<svg class="hero-model-svg" viewBox="-200 -200 400 400" focusable="false" aria-hidden="true">');
  out.push('<g class="hm-core">');
  CORE_EDGES.forEach(([a, b]) => out.push(`<line class="hm-edge hm-edge-core" x1="${f1(core[a].x)}" y1="${f1(core[a].y)}" x2="${f1(core[b].x)}" y2="${f1(core[b].y)}"/>`));
  CORE_EDGES.forEach(([a]) => out.push(`<circle class="hm-dot hm-dot-core" r="2" cx="${f1(core[a].x)}" cy="${f1(core[a].y)}"/>`));
  out.push('</g><g class="hm-shell">');
  SHELL_EDGES.forEach(([a, b]) => {
    const isHot = a === hot || b === hot;
    const op = isHot ? 1 : depthAlpha((shell[a].z + shell[b].z) / 2);
    out.push(`<line class="hm-edge${isHot ? " is-hot" : ""}" x1="${f1(shell[a].x)}" y1="${f1(shell[a].y)}" x2="${f1(shell[b].x)}" y2="${f1(shell[b].y)}" style="opacity:${op.toFixed(2)}"/>`);
  });
  out.push('</g><g class="hm-dots">');
  SHELL.forEach((_, i) => {
    const cap = CAPABILITY_VERTS.indexOf(i);
    const cls = cap === 0 ? "hm-dot hm-cap is-selected" : cap >= 0 ? "hm-dot hm-cap" : "hm-dot";
    const op = cap === 0 ? 1 : depthAlpha(shell[i].z);
    out.push(`<circle class="${cls}" r="${cap >= 0 ? 4.5 : 2.25}" cx="${f1(shell[i].x)}" cy="${f1(shell[i].y)}" style="opacity:${op.toFixed(2)}"/>`);
  });
  out.push('</g><g class="hm-labels">');
  const p = shell[hot];
  const right = p.x >= 0;
  out.push(`<text class="hm-label is-shown is-selected" x="${f1(p.x + (right ? 10 : -10))}" y="${f1(p.y + 4)}" text-anchor="${right ? "start" : "end"}">${esc(caps[0].label)}</text>`);
  out.push("</g></svg>");
  return out.join("");
}

function index() {
  const n = (i) => String(i + 1).padStart(2, "0");
  const tabs = caps
    .map((c, i) => `        <button type="button" class="hero-tab" role="tab" id="cap-tab-${c.id}" aria-controls="cap-panel-${c.id}" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}" data-cap="${i}"><span class="hero-tab-no" aria-hidden="true">${n(i)}</span><span class="hero-tab-label">${esc(c.label)}</span></button>`)
    .join("\n");
  const panels = caps
    .map((c, i) => {
      const links = c.evidence.map((e) => `<li><a href="${esc(e.href)}">${esc(e.label)}</a></li>`).join("");
      return `        <div class="hero-panel" role="tabpanel" id="cap-panel-${c.id}" aria-labelledby="cap-tab-${c.id}" tabindex="0"${i === 0 ? "" : " hidden"}>
          <p class="hero-panel-kicker label" aria-hidden="true">${n(i)} / ${n(caps.length - 1)}</p>
          <p class="hero-panel-body">${esc(c.body)}</p>
          <div class="hero-panel-evidence"><p class="label">Evidence</p><ul>${links}</ul></div>
        </div>`;
    })
    .join("\n");
  return `      <div class="hero-tabs" role="tablist" aria-label="Capabilities" data-count="${caps.length}">\n${tabs}\n      </div>\n      <div class="hero-panels">\n${panels}\n        <div id="hero-results" class="hero-results" aria-live="polite" aria-atomic="true" aria-label="Search results"></div>\n      </div>`;
}

function inject(html, name, body) {
  const a = `<!-- ${name}:start -->`;
  const b = `<!-- ${name}:end -->`;
  const i = html.indexOf(a);
  const j = html.indexOf(b);
  if (i < 0 || j < i) throw new Error(`markers for ${name} not found`);
  return html.slice(0, i + a.length) + "\n" + body + "\n" + html.slice(j);
}

const path = new URL("../index.html", import.meta.url);
let html = readFileSync(path, "utf8");
html = inject(html, "hero-model", svg());
html = inject(html, "hero-index", index());
writeFileSync(path, html);
console.log(`hero static markup written: ${caps.length} capabilities, ${SHELL.length + 6} vertices, ${SHELL_EDGES.length + CORE_EDGES.length} edges`);
