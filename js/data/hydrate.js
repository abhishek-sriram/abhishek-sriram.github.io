import {
  about,
  profile,
  projects,
  proof,
  publication,
  roles,
  systemsMeta,
  toolkitLayers,
  toolkitTools,
} from "./content.js";

function setText(node, text) {
  if (node) node.textContent = text;
}

function hydrateHero() {
  const section = document.getElementById("hero");
  if (!section) return;

  setText(section.querySelector(".hero-support"), profile.support);

  const list = section.querySelector(".hero-proof");
  if (!list) return;
  list.replaceChildren();
  for (const item of proof) {
    const li = document.createElement("li");
    if (item.kind === "count") {
      const value = document.createElement("span");
      value.className = "hero-proof-value";
      value.setAttribute("role", "group");
      value.setAttribute("aria-label", `${item.value}${item.suffix || ""}`);
      const count = document.createElement("span");
      count.dataset.count = String(item.value);
      count.dataset.suffix = item.suffix || "";
      count.setAttribute("aria-hidden", "true");
      count.textContent = `${item.value}${item.suffix || ""}`;
      value.append(count);
      const caption = document.createElement("span");
      caption.className = "hero-proof-caption hero-read";
      caption.textContent = item.caption;
      li.append(value, caption);
    } else {
      const link = document.createElement("a");
      link.className = "hero-proof-value";
      link.href = item.href;
      link.target = "_blank";
      link.rel = "noopener";
      link.dataset.cursor = "Open";
      link.textContent = item.label;
      const caption = document.createElement("span");
      caption.className = "hero-proof-caption hero-read";
      caption.textContent = item.caption;
      li.append(link, caption);
    }
    list.append(li);
  }
}

function hydrateSystems() {
  const section = document.getElementById("systems");
  if (!section) return;
  setText(section.querySelector("#systems-title"), systemsMeta.title);
  setText(section.querySelector(".workbench-lead"), systemsMeta.lead);
}

function monthIndex(value) {
  const match = /^(\d{4})-(\d{2})$/.exec(value || "");
  if (!match) return null;
  return Number(match[1]) * 12 + (Number(match[2]) - 1);
}

function roleWeight(role) {
  const start = monthIndex(role.startMonth || role.datetime);
  let end = role.endMonth ? monthIndex(role.endMonth) : null;
  if (end === null) {
    const now = new Date();
    end = now.getFullYear() * 12 + now.getMonth();
  }
  if (start === null || end === null) return 1;
  return Math.max(1, end - start + 1);
}

function slabTags(stack) {
  const line = document.createElement("p");
  line.className = "slab-tags";
  line.textContent = stack.join(" · ");
  return line;
}

function projectSlab(item, face = "ink") {
  const root = document.createElement("div");
  root.className = "project-slab";
  root.id = item.id;
  root.dataset.card = "";
  root.dataset.flip = "";
  root.dataset.throwable = "";
  root.dataset.face = item.metric ? (item.id === "agentic-fabric" ? "cobalt" : face) : face;
  root.dataset.back = "paper";
  root.dataset.edge = "ink";

  const front = document.createElement("div");
  front.dataset.cardFront = "";

  if (item.metric) {
    const numeral = document.createElement("p");
    numeral.className = "card3d-numeral card3d-layer";
    numeral.dataset.depth = "60";
    const count = document.createElement("span");
    count.dataset.count = String(item.metric.value);
    count.dataset.suffix = item.metric.suffix || "";
    count.textContent = `${item.metric.value}${item.metric.suffix || ""}`;
    numeral.append(count);
    front.append(numeral);
  }

  const title = document.createElement("h4");
  title.className = "card3d-title card3d-layer";
  title.dataset.depth = "40";
  title.textContent = item.title;
  front.append(title);

  const summary = document.createElement("p");
  summary.className = "card3d-body";
  summary.textContent = item.metric ? item.metric.caption : item.summary;
  front.append(summary, slabTags(item.stack));

  const frontFoot = document.createElement("div");
  frontFoot.className = "card3d-face-foot";
  front.append(frontFoot);

  const back = document.createElement("div");
  back.dataset.cardBack = "";
  const body = document.createElement("p");
  body.className = "card3d-body";
  body.textContent = item.body;
  const backFoot = document.createElement("div");
  backFoot.className = "card3d-face-foot";
  back.append(body, slabTags(item.stack), backFoot);

  root.append(front, back);
  return root;
}

function roleBand(role, enter) {
  const li = document.createElement("li");
  li.className = "experience-band";
  li.dataset.role = role.id;
  li.dataset.enter = enter;

  const article = document.createElement("article");
  article.id = `experience-${role.id}`;

  const header = document.createElement("header");
  header.className = "band-meta";

  const org = document.createElement("h3");
  org.className = "band-org";
  org.textContent = role.org;

  const title = document.createElement("p");
  title.className = "band-role";
  title.textContent = role.title;

  const place = document.createElement("p");
  place.className = "band-place";
  place.textContent = role.place;

  const when = document.createElement("p");
  when.className = "band-when";
  const time = document.createElement("time");
  time.dateTime = role.datetime;
  time.textContent = role.when;
  when.append(time);
  if (role.current) {
    when.append(document.createTextNode(" "));
    const current = document.createElement("span");
    current.className = "label band-current";
    current.textContent = "CURRENT";
    when.append(current);
  }

  header.append(org, title, place, when);

  const shelf = document.createElement("div");
  shelf.className = "band-shelf";
  shelf.dataset.shelf = role.id;
  const track = document.createElement("div");
  track.className = "shelf-track";
  for (const item of role.items) track.append(projectSlab(item));
  shelf.append(track);

  article.append(header, shelf);
  li.append(article);
  return li;
}

function hydrateCareerBar(bar) {
  if (!bar) return;
  const chronological = [...roles].sort((a, b) => {
    const left = monthIndex(a.startMonth || a.datetime) ?? 0;
    const right = monthIndex(b.startMonth || b.datetime) ?? 0;
    return left - right;
  });
  bar.replaceChildren();
  for (const role of chronological) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "career-segment";
    button.dataset.role = role.id;
    button.style.setProperty("--weight", String(roleWeight(role)));
    button.setAttribute("aria-controls", `experience-${role.id}`);

    const label = document.createElement("span");
    label.className = "career-label";
    label.textContent = role.barLabel || role.org;

    const time = document.createElement("time");
    time.dateTime = role.datetime;
    time.textContent = role.barWhen || role.when;

    button.append(label, time);
    bar.append(button);
  }
}

function hydrateExperience() {
  const section = document.querySelector(".experience");
  if (!section) return;

  hydrateCareerBar(section.querySelector(".career-bar"));

  const log = section.querySelector(".experience-log");
  if (!log) return;
  log.replaceChildren();
  const enters = ["rise", "slide"];
  roles.forEach((role, index) => {
    log.append(roleBand(role, enters[index % enters.length]));
  });
}

const COVER_FACES = ["cobalt", "paper", "acid"];

function stackLine(stack, className = "slab-tags") {
  const line = document.createElement("p");
  line.className = className;
  line.textContent = (stack || []).join(" · ");
  return line;
}

function bulletList(bullets, className = "project-bullets") {
  const list = document.createElement("ul");
  list.className = className;
  for (const bullet of bullets || []) {
    const item = document.createElement("li");
    item.textContent = bullet;
    list.append(item);
  }
  return list;
}

function projectLinks(project) {
  const links = document.createElement("ul");
  links.className = "project-links";
  for (const link of project.links || []) {
    const item = document.createElement("li");
    const a = document.createElement("a");
    a.href = link.href;
    if (link.href.startsWith("http")) {
      a.target = "_blank";
      a.rel = "noopener";
      a.dataset.cursor = "Open";
    }
    a.textContent = link.label;
    item.append(a);
    links.append(item);
  }
  return links;
}

function projectDossier(project) {
  const dossier = document.createElement("div");
  dossier.className = "project-dossier";
  dossier.dataset.project = project.id;

  const head = document.createElement("div");
  head.className = "case-head";
  const top = document.createElement("div");
  top.className = "case-top";
  if (project.lead) {
    const kicker = document.createElement("p");
    kicker.className = "label case-kicker";
    kicker.textContent = "Lead case file";
    top.append(kicker);
  }
  const close = document.createElement("button");
  close.type = "button";
  close.className = "case-close";
  close.textContent = "Close";
  top.append(close);

  const caseTitle = document.createElement("h3");
  caseTitle.className = "case-title";
  caseTitle.id = `case-${project.id}-title`;
  caseTitle.tabIndex = -1;
  caseTitle.textContent = project.title;
  head.append(top, caseTitle);

  const layout = document.createElement("div");
  layout.className = "case-layout";

  const copy = document.createElement("div");
  copy.className = "project-copy";
  copy.append(bulletList(project.bullets));

  if (project.publication) {
    const pub = document.createElement("div");
    pub.className = "case-publication";
    const pubTitle = document.createElement("h4");
    pubTitle.textContent = "Publication";
    const body = document.createElement("p");
    body.append(document.createTextNode(`${publication.authors}, `));
    const cite = document.createElement("cite");
    cite.textContent = publication.title;
    body.append(cite);
    body.append(document.createTextNode(`. ${publication.venue}. DOI `));
    const doi = document.createElement("a");
    doi.href = publication.href;
    doi.target = "_blank";
    doi.rel = "noopener";
    doi.dataset.cursor = "Open";
    doi.textContent = publication.doi;
    body.append(doi);
    body.append(document.createTextNode("."));
    pub.append(pubTitle, body);
    copy.append(pub);
  }

  const spec = document.createElement("div");
  spec.className = "project-spec";
  const specTitle = document.createElement("h4");
  specTitle.textContent = "Case data";
  const dl = document.createElement("dl");

  function field(term, detail) {
    if (!detail) return;
    const dt = document.createElement("dt");
    dt.textContent = term;
    const dd = document.createElement("dd");
    dd.textContent = detail;
    dl.append(dt, dd);
  }

  if (project.result) field("Result", project.result);
  field("Stack", (project.stack || []).join(" · "));
  field("Dates", project.dates);

  spec.append(specTitle, dl, projectLinks(project));
  layout.append(copy, spec);
  dossier.append(head, layout);
  return dossier;
}

function projectRow(project) {
  const li = document.createElement("li");
  li.className = project.lead ? "project-row project-row-lead" : "project-row";
  li.id = `project-${project.id}`;
  li.dataset.project = project.id;

  const details = document.createElement("details");
  details.className = "project-details";

  const summary = document.createElement("summary");
  summary.className = "project-summary";
  summary.setAttribute("aria-controls", "case-file");
  summary.setAttribute("aria-haspopup", "dialog");

  const line = document.createElement("span");
  line.className = "project-line";

  const no = document.createElement("span");
  no.className = "project-no";
  no.textContent = project.no;

  const title = document.createElement("span");
  title.className = "project-title";
  title.textContent = project.title;

  const tags = document.createElement("span");
  tags.className = "project-tags";
  for (const tag of project.stack || []) {
    const chip = document.createElement("span");
    chip.className = "project-tag";
    chip.textContent = tag;
    tags.append(chip);
  }

  const result = document.createElement("span");
  result.className = "project-result";
  result.textContent = project.result || (project.stack || []).join(" · ");

  const mark = document.createElement("span");
  mark.className = "project-mark";
  mark.setAttribute("aria-hidden", "true");

  line.append(no, title, tags, result, mark);
  summary.append(line);
  details.append(summary, projectDossier(project));
  li.append(details);
  return li;
}

function coverflowCard(project, index) {
  const face = COVER_FACES[index % COVER_FACES.length];
  const item = document.createElement("div");
  item.className = "coverflow-item";
  item.setAttribute("role", "listitem");
  item.dataset.project = project.id;
  item.dataset.index = String(index);

  const slab = document.createElement("div");
  slab.className = "project-slab cover-slab";
  slab.dataset.card = "";
  slab.dataset.flip = "";
  slab.dataset.face = face;
  slab.dataset.back = "paper";
  slab.dataset.edge = face === "paper" ? "ink" : "ink";

  const front = document.createElement("div");
  front.dataset.cardFront = "";

  if (project.lead) {
    const lead = document.createElement("p");
    lead.className = "card3d-kicker";
    lead.textContent = "Lead";
    front.append(lead);
  }

  const no = document.createElement("p");
  no.className = "card3d-numeral card3d-layer";
  no.dataset.depth = "40";
  no.textContent = project.no;
  front.append(no);

  const title = document.createElement("h3");
  title.className = "card3d-title card3d-layer";
  title.dataset.depth = "40";
  title.textContent = project.title;
  front.append(title);

  if (project.result) {
    const result = document.createElement("p");
    result.className = "cover-result card3d-layer";
    result.dataset.depth = "20";
    result.textContent = project.result;
    front.append(result);
  } else {
    const tags = stackLine(project.stack, "slab-tags card3d-layer");
    tags.dataset.depth = "20";
    front.append(tags);
  }

  const dates = document.createElement("p");
  dates.className = "cover-dates card3d-layer";
  dates.dataset.depth = "20";
  dates.textContent = project.dates || "";
  front.append(dates);

  const motif = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  motif.setAttribute("class", "project-motif card3d-layer");
  motif.dataset.depth = "0";
  motif.setAttribute("aria-hidden", "true");
  front.append(motif);

  const frontFoot = document.createElement("div");
  frontFoot.className = "card3d-face-foot";
  front.append(frontFoot);

  const back = document.createElement("div");
  back.dataset.cardBack = "";
  back.append(bulletList(project.bullets, "project-bullets card3d-body"));
  back.append(stackLine(project.stack));
  const backFoot = document.createElement("div");
  backFoot.className = "card3d-face-foot";
  back.append(backFoot);

  slab.append(front, back);
  item.append(slab);
  return item;
}

function hydrateProjects() {
  const section = document.getElementById("projects");
  if (!section) return;

  const stage = section.querySelector(".coverflow-stage");
  if (stage) {
    stage.replaceChildren();
    projects.forEach((project, index) => stage.append(coverflowCard(project, index)));
  }

  const index = section.querySelector(".project-index");
  if (index) {
    const list = document.createElement("ol");
    list.className = "project-rows";
    for (const project of projects) list.append(projectRow(project));
    index.replaceChildren(list);
  }
}

function hydrateToolkitStatic() {
  const board = document.querySelector(".toolkit-static");
  if (!board) return;
  board.replaceChildren();
  for (const layer of toolkitLayers) {
    const heading = document.createElement("h3");
    heading.textContent = layer.name;
    const ul = document.createElement("ul");
    for (const tool of toolkitTools.filter((item) => item.layer === layer.id)) {
      const li = document.createElement("li");
      li.textContent = tool.name;
      ul.append(li);
    }
    board.append(heading, ul);
  }
}

function hydrateAbout() {
  const section = document.getElementById("about");
  if (!section) return;
  setText(section.querySelector(".about-lede"), about.lede);
  const life = section.querySelector(".about-life");
  if (life) life.textContent = about.body;

  const facts = section.querySelector(".about-facts");
  if (facts && about.facts?.length) {
    facts.replaceChildren();
    for (const fact of about.facts) {
      const row = document.createElement("div");
      row.className = "about-fact";
      const dt = document.createElement("dt");
      dt.textContent = fact.term;
      const dd = document.createElement("dd");
      dd.textContent = fact.detail;
      row.append(dt, dd);
      facts.append(row);
    }
  }

  const principles = about.principles || [];
  for (const principle of principles) {
    const item = section.querySelector(`[data-principle="${principle.id}"]`);
    if (!item) continue;
    setText(item.querySelector("dt"), principle.title);
    setText(item.querySelector("dd"), principle.body);
  }
}

export function hydratePage() {
  hydrateHero();
  hydrateSystems();
  hydrateExperience();
  hydrateProjects();
  hydrateToolkitStatic();
  hydrateAbout();
}
