/* Phase 6: writes the hero's static, no-JS markup into index.html from the same sources the page uses:
   - the capability model's first frame (js/sections/hero/model.js) as a static SVG fallback;
   - the capability index tabs and panels (capabilities in js/data/content.js).
   Run after changing either:  node tools/hero-static.mjs  */
import { readFileSync, writeFileSync } from "node:fs";
import { capabilities, confirmed } from "../js/data/content.js";

const caps = confirmed(capabilities);
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function svg() {
  return `<svg class="hero-stack-svg" viewBox="0 0 760 460" focusable="false" aria-hidden="true">
  <g class="hero-stack-plates">
    <polygon class="hero-plate" points="236,286 430,356 236,426 42,356"/>
    <text class="hero-plate-code" x="236" y="408">L1 DATA</text>
    <polygon class="hero-plate" points="236,252 430,322 236,392 42,322"/>
    <text class="hero-plate-code" x="236" y="374">L2 RETRIEVAL</text>
    <polygon class="hero-plate" points="236,218 430,288 236,358 42,288"/>
    <text class="hero-plate-code" x="236" y="340">L3 MODELS</text>
    <polygon class="hero-plate" points="236,184 430,254 236,324 42,254"/>
    <text class="hero-plate-code" x="236" y="306">L4 AGENTS</text>
    <polygon class="hero-plate is-top" points="236,150 430,220 236,290 42,220"/>
    <path class="hero-plate-mark" d="M318 168h28"/>
    <text class="hero-plate-code" x="236" y="248">L5 OBSERVE</text>
  </g>
  <g class="hero-stack-legend">
    <line x1="430" y1="220" x2="468" y2="118"/>
    <text class="hero-legend-title" x="478" y="112">Observability and FinOps</text>
    <text class="hero-legend-meta" x="478" y="128">traces · metrics · cost</text>
    <rect class="hero-legend-dot is-amber" x="736" y="106" width="8" height="8" rx="1"/>
    <line x1="430" y1="254" x2="468" y2="186"/>
    <text class="hero-legend-title" x="478" y="180">Agents</text>
    <text class="hero-legend-meta" x="478" y="196">orchestration · tools · MCP</text>
    <rect class="hero-legend-dot is-green" x="736" y="174" width="8" height="8" rx="1"/>
    <line x1="430" y1="288" x2="468" y2="254"/>
    <text class="hero-legend-title" x="478" y="248">Models</text>
    <text class="hero-legend-meta" x="478" y="264">LLMs · ML · DL</text>
    <rect class="hero-legend-dot is-cyan" x="736" y="242" width="8" height="8" rx="1"/>
    <line x1="430" y1="322" x2="468" y2="322"/>
    <text class="hero-legend-title" x="478" y="316">Retrieval</text>
    <text class="hero-legend-meta" x="478" y="332">embeddings · vector search</text>
    <rect class="hero-legend-dot is-blue" x="736" y="310" width="8" height="8" rx="1"/>
    <line x1="430" y1="356" x2="468" y2="390"/>
    <text class="hero-legend-title" x="478" y="384">Data and documents</text>
    <text class="hero-legend-meta" x="478" y="400">PDFs · records · questionnaires</text>
    <rect class="hero-legend-dot is-slate" x="736" y="378" width="8" height="8" rx="1"/>
  </g>
</svg>`;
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
console.log(`hero static markup written: ${caps.length} capabilities`);
