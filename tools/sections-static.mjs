/* Phase 7-8: writes the static Experience, Toolkit, About and Credentials markup into index.html from the
   data modules. Run after changing any of that data:  node tools/sections-static.mjs  */
import { readFileSync, writeFileSync } from "node:fs";
import { about, certificates, confirmed, education, projects, publication, roles } from "../js/data/content.js";
import { groups, shortName, toolsFor, tools } from "../js/data/toolkit.js";
import { quickIndexHtml, timelineHtml } from "../js/sections/experience/markup.js";
import { checkEvidence, factsHtml, journeyHtml, principlesHtml } from "../js/sections/about/markup.js";
import { certificatesHtml, educationHtml, publicationCardHtml, publicationDrawerHtml } from "../js/sections/credentials/markup.js";
import { octaSvg } from "../js/sections/contact/octa.js";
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
html = inject(html, "contact-figure", octaSvg());
writeFileSync(path, html);
console.log(`about: ${principles.length} principles; credentials: ${pub ? 1 : 0} publication, ${confirmed(education).length} education, ${confirmed(certificates).length} certificates`);
console.log(`experience: ${liveRoles.length} roles; toolkit: ${groups.length} groups, ${tools.length} tools`);
