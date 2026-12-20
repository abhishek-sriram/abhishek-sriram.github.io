/* Phase 7-8: writes the static Experience, Toolkit, About and Credentials markup into index.html from the
   data modules. Run after changing any of that data:  node tools/sections-static.mjs  */
import { readFileSync, writeFileSync } from "node:fs";
import { about, certificates, confirmed, education, projects, publication, roles } from "../js/data/content.js";
import { displayGroups, shortName, toolsFor, tools } from "../js/data/toolkit.js";
import { quickIndexHtml, timelineHtml } from "../js/sections/experience/markup.js";
import { checkEvidence, factsHtml, journeyHtml, principlesHtml } from "../js/sections/about/markup.js";
import { certificatesHtml, educationHtml, publicationCardHtml, publicationDrawerHtml } from "../js/sections/credentials/markup.js";
import { fullListHtml, networkSvg, panelsHtml, tabsHtml } from "../js/sections/toolkit/markup.js";

const liveRoles = confirmed(roles);
const groups = displayGroups;
const first = groups.find((group) => group.id === "genai")?.id || groups[0]?.id;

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
html = html.replace(/<span class="tk-all-count">[^<]*<\/span>/, `<span class="tk-all-count">: ${tools.length} tools in ${groups.length} areas</span>`);
const principles = confirmed(about.principles);
const liveProjects = confirmed(projects);
checkEvidence(principles, liveRoles, liveProjects);
html = inject(html, "about-facts", factsHtml(about.facts));
html = inject(html, "about-journey", journeyHtml(confirmed(about.journey)));
html = inject(html, "about-principles", principlesHtml(principles, liveRoles, liveProjects));
const pub = publication.status === "confirmed" ? publication : null;
html = inject(html, "cred-publication", pub ? publicationCardHtml(pub) : "");
html = inject(html, "pub-drawer", pub ? publicationDrawerHtml(pub, liveProjects.find((p) => p.id === pub.projectId)) : "");
html = inject(html, "cred-education", educationHtml(confirmed(education)));
html = inject(html, "cred-certs", certificatesHtml(confirmed(certificates)));
html = inject(
  html,
  "contact-figure",
  `<svg class="contact-cube" viewBox="0 0 240 240" focusable="false" aria-hidden="true"><g fill="none" stroke="#60A5FA" stroke-width="1.4"><path d="M120 36 L188 76 L120 116 L52 76 Z"/><path d="M52 76 L52 156 L120 196 L120 116"/><path d="M188 76 L188 156 L120 196"/><path d="M86 96 L120 116 L154 96 L120 76 Z" opacity=".55"/><path d="M86 96 L86 136 L120 156 L120 116" opacity=".55"/><path d="M154 96 L154 136 L120 156" opacity=".55"/></g><g fill="#22D3EE"><circle cx="120" cy="36" r="3.2"/><circle cx="188" cy="76" r="3.2"/><circle cx="52" cy="76" r="3.2"/><circle cx="120" cy="116" r="3.2"/><circle cx="52" cy="156" r="3.2"/><circle cx="188" cy="156" r="3.2"/><circle cx="120" cy="196" r="3.2"/></g></svg>`,
);
writeFileSync(path, html);
console.log(`about: ${principles.length} principles; credentials: ${pub ? 1 : 0} publication, ${confirmed(education).length} education, ${confirmed(certificates).length} certificates`);
console.log(`experience: ${liveRoles.length} roles; toolkit: ${groups.length} groups, ${tools.length} tools`);
