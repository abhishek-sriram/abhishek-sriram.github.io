/* Phase 7: writes the static Experience and Toolkit markup into index.html from the data modules.
   Run after changing roles or toolkit data:  node tools/sections-static.mjs  */
import { readFileSync, writeFileSync } from "node:fs";
import { confirmed, roles } from "../js/data/content.js";
import { groups, shortName, toolsFor, tools } from "../js/data/toolkit.js";
import { quickIndexHtml, timelineHtml } from "../js/sections/experience/markup.js";
import { fullListHtml, networkSvg, panelsHtml, tabsHtml } from "../js/sections/toolkit/markup.js";

const liveRoles = confirmed(roles);
const first = groups[0]?.id;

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
html = inject(html, "exp-index", quickIndexHtml(liveRoles));
html = inject(html, "exp-timeline", timelineHtml(liveRoles));
html = inject(html, "tk-tabs", tabsHtml(groups, toolsFor, first));
html = inject(html, "tk-panels", panelsHtml(groups, toolsFor, first));
html = inject(html, "tk-network", networkSvg(groups, toolsFor, shortName));
html = inject(html, "tk-all", fullListHtml(groups, toolsFor));
html = html.replace(/<span class="tk-all-count">[^<]*<\/span>/, `<span class="tk-all-count">: ${tools.length} tools in ${groups.length} groups</span>`);
writeFileSync(path, html);
console.log(`experience: ${liveRoles.length} roles; toolkit: ${groups.length} groups, ${tools.length} tools`);
