import {
  about,
  confirmed,
  profile,
  projects,
  proof,
  publication,
  roles,
  systemsMeta,
  toolkitGroups,
  toolkitTools,
} from "./content.js";
import { projectThumb } from "../sections/projects/thumbs.js";

const liveRoles = confirmed(roles);
const liveProjects = confirmed(projects);
const liveProof = confirmed(proof);
const liveTools = confirmed(toolkitTools);
const liveGroups = confirmed(toolkitGroups);
const galleryProjects = liveProjects.filter((project) => project.tier === "gallery");
const moreProjects = liveProjects.filter((project) => project.tier === "more");

const FILTERS = [
  { id: "all", label: "All" },
  { id: "research", label: "Research" },
  { id: "genai", label: "GenAI" },
  { id: "ml", label: "Machine learning" },
];

const CASE_ORDER = [
  "problem",
  "approach",
  "architecture",
  "implementation",
  "trade-offs",
  "results",
  "lessons",
];

function setText(node, text) {
  if (!node || text == null) return;
  if (node.textContent === text) return;
  node.textContent = text;
}

function hydrateHero() {
  const section = document.getElementById("hero");
  if (!section) return;

  setText(section.querySelector(".hero-eyebrow"), profile.eyebrow);
  setText(section.querySelector(".hero-descriptor"), profile.descriptor);
  setText(section.querySelector(".hero-open"), profile.openTo);
  setText(section.querySelector(".hero-building-label"), profile.building?.label);
  setText(section.querySelector(".hero-building-title"), profile.building?.title);
  setText(section.querySelector(".hero-building-detail"), profile.building?.detail);
  setText(section.querySelector(".hero-building-employer"), profile.building?.employer);

  const title = section.querySelector("#hero-title");
  if (title && profile.headline && profile.headlineEmphasis) {
    const current = (title.textContent || "").replace(/\s+/g, " ").trim();
    const expected = profile.headline.replace(/\s+/g, " ").trim();
    if (current !== expected) {
      const stem = profile.headline.replace(profile.headlineEmphasis, "").trimEnd();
      title.replaceChildren();
      title.append(document.createTextNode(`${stem} `));
      const emphasis = document.createElement("em");
      emphasis.className = "hero-title-emphasis";
      emphasis.textContent = profile.headlineEmphasis;
      title.append(emphasis);
    }
  }

  const resume = section.querySelector(".hero-action-resume");
  if (resume && profile.resume) resume.href = profile.resume;

  const list = section.querySelector(".hero-proof");
  if (!list) return;
  list.replaceChildren();
  for (const item of liveProof) {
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

function roleEntry(role) {
  const open = Boolean(role.openByDefault);
  const li = document.createElement("li");
  li.className = open ? "role-entry is-open" : "role-entry";
  li.dataset.role = role.id;
  li.dataset.enter = "";
  li.dataset.group = role.group || "primary";

  const date = document.createElement("div");
  date.className = "role-date";
  const time = document.createElement("time");
  time.dateTime = role.datetime;
  time.textContent = role.when;
  date.append(time);
  if (role.current) {
    const current = document.createElement("span");
    current.className = "role-current";
    current.textContent = "[CURRENT]";
    date.append(current);
  }

  const rail = document.createElement("div");
  rail.className = "role-rail";
  rail.setAttribute("aria-hidden", "true");
  const node = document.createElement("span");
  node.className = role.current ? "role-node is-current" : "role-node";
  rail.append(node);

  const article = document.createElement("article");
  article.className = "role-card";
  article.id = `experience-${role.id}`;

  const toggle = document.createElement("button");
  toggle.type = "button";
  toggle.className = "role-toggle";
  toggle.id = `experience-toggle-${role.id}`;
  toggle.setAttribute("aria-expanded", open ? "true" : "false");
  toggle.setAttribute("aria-controls", `experience-panel-${role.id}`);

  const copy = document.createElement("span");
  copy.className = "role-toggle-copy";

  const org = document.createElement("span");
  org.className = "role-org";
  org.textContent = role.org;

  const title = document.createElement("span");
  title.className = "role-title";
  title.textContent = role.title;

  const meta = document.createElement("span");
  meta.className = "role-meta";
  const place = document.createElement("span");
  place.className = "role-place";
  place.textContent = role.place;
  meta.append(place);

  const summary = document.createElement("span");
  summary.className = "role-summary";
  summary.textContent = role.summary;

  const stack = document.createElement("span");
  stack.className = "role-stack";
  for (const tag of role.stack || []) {
    const chip = document.createElement("span");
    chip.className = "role-tag";
    chip.textContent = tag;
    stack.append(chip);
  }

  copy.append(org, title, meta, summary, stack);

  const chevron = document.createElement("span");
  chevron.className = "role-chevron";
  chevron.setAttribute("aria-hidden", "true");
  toggle.append(copy, chevron);

  const panel = document.createElement("div");
  panel.className = "role-reveal";
  panel.id = `experience-panel-${role.id}`;
  panel.setAttribute("role", "region");
  panel.setAttribute("aria-labelledby", toggle.id);
  if (!open) {
    panel.hidden = true;
    panel.inert = true;
  }

  const inner = document.createElement("div");
  inner.className = "role-reveal-inner";
  const list = document.createElement("ul");
  list.className = "role-points";
  for (const bullet of role.bullets || []) {
    const item = document.createElement("li");
    item.textContent = bullet;
    list.append(item);
  }
  inner.append(list);
  panel.append(inner);

  article.append(toggle, panel);
  li.append(date, rail, article);
  return li;
}

function earlierHeading() {
  const li = document.createElement("li");
  li.className = "experience-group";
  li.dataset.group = "earlier";
  const title = document.createElement("h3");
  title.className = "experience-group-title";
  title.textContent = "Earlier internships";
  li.append(title);
  return li;
}

function hydrateExperience() {
  const section = document.querySelector(".experience");
  if (!section) return;

  const timeline = section.querySelector(".experience-timeline");
  if (!timeline) return;
  timeline.replaceChildren();

  const ordered = [...liveRoles].sort((a, b) => {
    const left = a.startMonth || a.datetime || "";
    const right = b.startMonth || b.datetime || "";
    return right.localeCompare(left);
  });

  let earlierInserted = false;
  for (const role of ordered) {
    if (role.group === "earlier" && !earlierInserted) {
      timeline.append(earlierHeading());
      earlierInserted = true;
    }
    timeline.append(roleEntry(role));
  }
}

function caseSections(project) {
  const sections = confirmed(project.caseStudy || []);
  return sections.slice().sort((a, b) => {
    const ai = CASE_ORDER.indexOf(a.id);
    const bi = CASE_ORDER.indexOf(b.id);
    return (ai < 0 ? 99 : ai) - (bi < 0 ? 99 : bi);
  });
}

function hasCaseStudy(project) {
  return caseSections(project).length >= 2;
}

function repoHref(project) {
  const link = (project.links || []).find((item) => item.label === "Repository");
  return link?.href || "";
}

function primaryHref(project) {
  if (hasCaseStudy(project)) return `#projects/${project.id}`;
  return repoHref(project);
}

function stackList(stack, className = "project-stack") {
  const list = document.createElement("ul");
  list.className = className;
  for (const tag of stack || []) {
    const item = document.createElement("li");
    item.className = "project-stack-tag";
    item.textContent = tag;
    list.append(item);
  }
  return list;
}

function projectActions(project, { caseStudy = false } = {}) {
  const list = document.createElement("ul");
  list.className = "project-actions";
  for (const link of project.links || []) {
    const item = document.createElement("li");
    const a = document.createElement("a");
    a.className = "project-action";
    a.href = link.href;
    if (link.href.startsWith("http")) {
      a.target = "_blank";
      a.rel = "noopener";
    }
    a.textContent = link.label;
    item.append(a);
    list.append(item);
  }
  if (caseStudy && hasCaseStudy(project)) {
    const item = document.createElement("li");
    const button = document.createElement("button");
    button.type = "button";
    button.className = "project-action project-action-case";
    button.dataset.caseStudy = project.id;
    button.setAttribute("aria-controls", "case-file");
    button.setAttribute("aria-haspopup", "dialog");
    button.textContent = "Case study";
    item.append(button);
    list.append(item);
  }
  return list;
}

function projectCard(project) {
  const article = document.createElement("article");
  article.className = project.lead ? "project-card project-card-lead" : "project-card";
  article.dataset.project = project.id;
  article.dataset.filters = (project.filters || []).join(" ");
  article.id = `project-${project.id}`;

  const primary = document.createElement("a");
  primary.className = "project-card-primary";
  const href = primaryHref(project);
  primary.href = href;
  if (href.startsWith("http")) {
    primary.target = "_blank";
    primary.rel = "noopener";
  } else {
    primary.setAttribute("aria-controls", "case-file");
    primary.setAttribute("aria-haspopup", "dialog");
  }

  const media = document.createElement("div");
  media.className = "project-thumb";
  media.setAttribute("aria-hidden", "true");
  if (project.thumb) {
    const img = document.createElement("img");
    img.src = project.thumb;
    img.alt = "";
    img.loading = "lazy";
    img.decoding = "async";
    media.append(img);
  } else {
    const thumb = projectThumb(project.id);
    if (thumb) media.append(thumb);
  }

  const meta = document.createElement("div");
  meta.className = "project-card-meta";

  const no = document.createElement("p");
  no.className = "project-no";
  no.textContent = project.no;

  const title = document.createElement("h3");
  title.className = "project-card-title";
  title.textContent = project.title;

  const status = document.createElement("p");
  status.className = "project-status";
  status.textContent = project.statusTag || "Personal project";
  if (project.statusTag === "Published" && project.result) {
    status.textContent = `${project.statusTag}, ${project.result}`;
  }

  meta.append(no, title, status);
  primary.append(media, meta);

  const summary = document.createElement("p");
  summary.className = "project-card-summary";
  summary.textContent = project.summary || "";

  const details = [];
  details.push(summary);

  if (project.result && project.statusTag !== "Published") {
    const fact = document.createElement("p");
    fact.className = "project-card-fact";
    fact.textContent = project.result;
    details.push(fact);
  }

  details.push(stackList(project.stack), projectActions(project, { caseStudy: true }));

  if (project.lead) {
    const body = document.createElement("div");
    body.className = "project-card-body";
    body.append(...details);
    article.append(primary, body);
  } else {
    article.append(primary, ...details);
  }
  return article;
}

function moreRow(project) {
  const li = document.createElement("li");
  li.className = "project-more-row";
  li.dataset.project = project.id;
  li.dataset.filters = (project.filters || []).join(" ");
  li.id = `project-${project.id}`;

  const no = document.createElement("span");
  no.className = "project-no";
  no.textContent = project.no;

  const title = document.createElement("a");
  title.className = "project-more-title";
  title.href = repoHref(project);
  title.target = "_blank";
  title.rel = "noopener";
  title.textContent = project.title;

  const fact = document.createElement("span");
  fact.className = "project-more-fact";
  if (project.result) {
    fact.textContent = project.result;
  } else {
    fact.textContent = (project.stack || []).join(" · ");
  }

  const actions = projectActions(project);
  li.append(no, title, fact, actions);
  return li;
}

function projectDossier(project) {
  const dossier = document.createElement("div");
  dossier.className = "project-dossier";
  dossier.dataset.project = project.id;
  dossier.hidden = true;

  const head = document.createElement("div");
  head.className = "case-head";
  const top = document.createElement("div");
  top.className = "case-top";
  const kicker = document.createElement("p");
  kicker.className = "label case-kicker";
  kicker.textContent = "Case study";
  const close = document.createElement("button");
  close.type = "button";
  close.className = "case-close";
  close.textContent = "Close";
  top.append(kicker, close);

  const caseTitle = document.createElement("h3");
  caseTitle.className = "case-title";
  caseTitle.id = `case-${project.id}-title`;
  caseTitle.tabIndex = -1;
  caseTitle.textContent = project.title;
  head.append(top, caseTitle);

  const copy = document.createElement("div");
  copy.className = "project-copy";
  for (const section of caseSections(project)) {
    const block = document.createElement("section");
    block.className = "case-section";
    const heading = document.createElement("h4");
    heading.textContent = section.title;
    const body = document.createElement("p");
    body.textContent = section.body;
    block.append(heading, body);
    copy.append(block);
  }

  if (project.publication && publication.status === "confirmed") {
    const pub = document.createElement("section");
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
    doi.textContent = publication.doi;
    body.append(doi);
    body.append(document.createTextNode("."));
    pub.append(pubTitle, body);
    copy.append(pub);
  }

  const links = projectActions(project);
  dossier.append(head, copy, links);
  return dossier;
}

function hydrateProjects() {
  const section = document.getElementById("projects");
  if (!section) return;

  const filters = section.querySelector(".project-filters");
  if (filters) {
    filters.replaceChildren();
    for (const filter of FILTERS) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "project-filter";
      button.dataset.filter = filter.id;
      button.dataset.magnet = "0.14";
      button.setAttribute("aria-pressed", filter.id === "all" ? "true" : "false");
      button.textContent = filter.label;
      filters.append(button);
    }
  }

  const gallery = section.querySelector(".project-gallery");
  if (gallery) {
    gallery.replaceChildren();
    for (const project of galleryProjects) gallery.append(projectCard(project));
  }

  const moreWrap = section.querySelector(".project-more");
  const more = section.querySelector(".project-more-list");
  if (more) {
    more.replaceChildren();
    for (const project of moreProjects) more.append(moreRow(project));
  }
  if (moreWrap) {
    if (moreProjects.length) moreWrap.hidden = false;
    else moreWrap.hidden = true;
  }

  const dossiers = section.querySelector(".project-dossiers");
  if (dossiers) {
    dossiers.replaceChildren();
    for (const project of liveProjects) {
      if (!hasCaseStudy(project)) continue;
      dossiers.append(projectDossier(project));
    }
  }
}

function hydrateToolkitStatic() {
  const board = document.getElementById("toolkit-board");
  if (!board) return;
  board.replaceChildren();
  for (const group of liveGroups) {
    const tools = liveTools.filter((item) => item.group === group.id);
    if (!tools.length) continue;
    const article = document.createElement("article");
    article.className = "toolkit-group";
    article.dataset.group = group.id;
    const headingId = `toolkit-group-${group.id}`;
    const head = document.createElement("div");
    head.className = "toolkit-group-head";
    const title = document.createElement("h3");
    title.className = "toolkit-group-title";
    title.id = headingId;
    title.textContent = group.name;
    head.append(title);
    const panel = document.createElement("div");
    panel.className = "toolkit-group-panel";
    panel.setAttribute("role", "region");
    panel.setAttribute("aria-labelledby", headingId);
    const ul = document.createElement("ul");
    ul.className = "toolkit-tools";
    for (const tool of tools) {
      const li = document.createElement("li");
      li.className = "toolkit-tool";
      li.dataset.tool = tool.id;
      const hit = document.createElement("span");
      hit.className = "toolkit-tool-hit";
      const mark = document.createElement("span");
      mark.className = "toolkit-mark";
      mark.setAttribute("aria-hidden", "true");
      const name = document.createElement("span");
      name.className = "toolkit-tool-name";
      name.textContent = tool.name;
      hit.append(mark, name);
      li.append(hit);
      if (tool.note) {
        const note = document.createElement("span");
        note.className = "toolkit-note";
        note.textContent = tool.note;
        li.append(note);
      }
      ul.append(li);
    }
    panel.append(ul);
    article.append(head, panel);
    board.append(article);
  }
}

function hydrateAbout() {
  const section = document.getElementById("about");
  if (!section || about.status !== "confirmed") return;

  setText(section.querySelector(".about-lede"), about.lede);
  setText(section.querySelector(".about-intro"), about.intro);
  setText(section.querySelector(".about-interests"), about.interests);
  setText(section.querySelector(".about-focus"), about.focus);

  const learning = section.querySelector("[data-learning]");
  if (learning) {
    if (about.currentlyLearning) {
      learning.hidden = false;
      learning.textContent = about.currentlyLearning;
    } else {
      learning.hidden = true;
      learning.textContent = "";
    }
  }

  const portrait = section.querySelector("[data-portrait]");
  const portraitImg = portrait?.querySelector("img");
  if (portrait && portraitImg) {
    if (about.portrait) {
      portrait.hidden = false;
      portraitImg.src = about.portrait;
      portraitImg.alt = about.portraitAlt || `${profile.name}`;
    } else {
      portrait.hidden = true;
      portraitImg.removeAttribute("src");
      portraitImg.alt = "";
    }
  }

  const journey = section.querySelector("[data-journey]");
  const milestones = confirmed(about.journey);
  if (journey && milestones.length) {
    journey.replaceChildren();
    for (const step of milestones) {
      const li = document.createElement("li");
      li.className = "about-milestone";
      const when = document.createElement("span");
      when.className = "about-milestone-when";
      when.textContent = step.when;
      const title = document.createElement("span");
      title.className = "about-milestone-title";
      title.textContent = step.title;
      li.append(when, title);
      journey.append(li);
    }
  }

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

  for (const principle of confirmed(about.principles)) {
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
