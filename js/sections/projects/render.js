/* Phase 5: Projects rendering. Data lives in js/data/content.js; this module only builds DOM from it.
   Anything with status "todo" (owner-pending) is filtered out before it reaches the page. */
import { confirmed, projectCategories, publication } from "../../data/content.js";
import { projectFigure, projectThumb } from "./thumbs.js";

const SOURCE_LABEL = {
  repo: "repo",
  publication: "publication",
  owner: "owner",
};

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

function externalLink(href, label, className) {
  const a = el("a", className, label);
  a.href = href;
  if (/^https?:/.test(href)) {
    a.target = "_blank";
    a.rel = "noopener";
    const hint = el("span", "visually-hidden", " (opens in a new tab)");
    a.append(hint);
  }
  return a;
}

function categoryLabel(id) {
  return projectCategories.find((c) => c.id === id)?.label || id;
}

/** Only categories with at least one live project; "All" first. */
export function liveFilters(list) {
  const counts = new Map();
  for (const p of list) for (const c of p.categories || []) counts.set(c, (counts.get(c) || 0) + 1);
  const out = [{ id: "all", label: "All", count: list.length }];
  for (const c of projectCategories) if (counts.get(c.id)) out.push({ ...c, count: counts.get(c.id) });
  return out;
}

function metaLine(project) {
  const parts = [project.kind || project.statusTag, project.dates].filter(Boolean);
  return parts.join(" · ");
}

function confirmedResults(project) {
  return confirmed(project.caseFile?.results || []);
}

function headline(project) {
  if (project.statusTag === "Published" && project.result) return `Published, ${project.result}`;
  return project.result || null;
}

function stackList(stack, className = "project-stack") {
  const list = el("ul", className);
  for (const tag of stack || []) list.append(el("li", "project-stack-tag", tag));
  return list;
}

function linkList(project, className = "project-actions") {
  const list = el("ul", className);
  for (const link of project.links || []) {
    const li = el("li");
    li.append(externalLink(link.href, link.label, "project-action"));
    list.append(li);
  }
  return list;
}

function projectCard(project) {
  const article = el("article", project.lead ? "project-card project-card-lead" : "project-card");
  article.id = `project-${project.id}`;
  article.dataset.project = project.id;
  article.dataset.categories = (project.categories || []).join(" ");

  const thumb = el("div", "project-thumb");
  thumb.setAttribute("aria-hidden", "true");
  const svg = projectThumb(project.id);
  if (svg) {
    svg.classList.add("project-thumb-card");
    thumb.append(svg);
  }
  const legacy = projectFigure(project.id);
  if (legacy) {
    legacy.classList.add("project-thumb-legacy");
    thumb.append(legacy);
  }

  const head = el("div", "project-card-head");
  const no = el("p", "project-no");
  const num = el("span", "project-no-num");
  num.append(el("span", "project-no-prefix", "No. "), document.createTextNode(project.no));
  no.append(num, el("span", "project-no-meta", metaLine(project)));
  const title = el("h3", "project-card-title");
  const open = el("a", "project-card-open", project.title);
  open.href = `#projects/${project.id}`;
  open.dataset.caseFile = project.id;
  open.setAttribute("aria-haspopup", "dialog");
  open.setAttribute("aria-controls", "case-file");
  title.append(open);
  head.append(no);
  if (project.result) head.append(el("p", "project-badge", project.result));
  head.append(title);

  const body = el("div", "project-card-body");
  body.append(el("p", "project-card-summary", project.summary || ""));
  const fact = headline(project);
  if (fact) body.append(el("p", "project-card-fact", fact));

  const cats = el("ul", "project-cats");
  cats.setAttribute("aria-label", "Categories");
  for (const c of project.categories || []) cats.append(el("li", "project-cat", categoryLabel(c)));
  body.append(cats, stackList(project.stack));

  const foot = el("div", "project-card-foot");
  const actions = linkList(project);
  const caseItem = el("li");
  const caseLink = el("a", "project-case", "Read case study");
  caseLink.href = `#projects/${project.id}`;
  caseLink.dataset.caseFile = project.id;
  caseLink.setAttribute("aria-haspopup", "dialog");
  caseLink.setAttribute("aria-controls", "case-file");
  caseItem.append(caseLink);
  actions.prepend(caseItem);
  foot.append(actions, el("span", "project-card-cue", "Open case file"));
  foot.lastChild.setAttribute("aria-hidden", "true");

  article.append(thumb, head, body, foot);
  return article;
}

function caseBlock(title, className = "case-section") {
  const block = el("section", className);
  block.append(el("h3", "case-h", title));
  return block;
}

function bulletList(items, className = "case-list") {
  const list = el("ul", className);
  for (const item of items) list.append(el("li", null, item));
  return list;
}

function flow(stages) {
  const list = el("ol", "case-flow");
  stages.forEach((stage, i) => {
    const li = el("li", "case-flow-step");
    li.append(
      el("span", "case-flow-no", String(i + 1)),
      el("span", "case-flow-label", stage.label),
      el("span", "case-flow-detail", stage.detail || ""),
    );
    list.append(li);
  });
  return list;
}

function publicationBlock() {
  if (publication?.status !== "confirmed") return null;
  const block = caseBlock("Publication");
  const body = el("p");
  body.append(document.createTextNode(`${publication.authors}, `));
  body.append(el("cite", null, publication.title));
  body.append(document.createTextNode(`. ${publication.venue}. DOI `));
  body.append(externalLink(publication.href, publication.doi));
  body.append(document.createTextNode("."));
  block.append(body);
  return block;
}

function chipList(items, className) {
  const list = el("ul", className);
  for (const item of items) list.append(el("li", null, item));
  return list;
}

function projectDossier(project) {
  const file = project.caseFile || {};
  const dossier = el("article", "project-dossier");
  dossier.dataset.project = project.id;
  dossier.hidden = true;

  const top = el("header", "case-head");
  const bar = el("div", "case-top");
  bar.append(el("p", "label case-kicker", `Case study ${project.no} / 05`));
  const close = el("button", "case-close");
  close.type = "button";
  close.setAttribute("aria-label", `Close ${project.title} case study`);
  close.append(el("span", null, "×"));
  close.lastChild.setAttribute("aria-hidden", "true");
  bar.append(close);
  const meta = el("p", "case-meta", metaLine(project));
  const title = el("h2", "case-title", project.title);
  title.id = `case-${project.id}-title`;
  title.tabIndex = -1;
  top.append(meta, title, el("p", "case-summary", project.summary || ""));

  const copy = el("div", "case-body");

  if (file.problem || file.objective) {
    const pair = el("div", "case-pair");
    if (file.problem) {
      const b = caseBlock("Problem", "case-section case-tile");
      b.append(el("p", null, file.problem));
      pair.append(b);
    }
    if (file.objective) {
      const b = caseBlock("Objective", "case-section case-tile");
      b.append(el("p", null, file.objective));
      pair.append(b);
    }
    copy.append(pair);
  }

  if (file.workflow?.length) {
    const b = caseBlock("Pipeline", "case-section case-architecture");
    b.append(flow(file.workflow));
    if (file.systemsLink) {
      const jump = el("a", "case-jump", "Explore the interactive architecture");
      jump.href = file.systemsLink;
      jump.dataset.caseJump = "";
      b.append(jump);
    }
    copy.append(b);
  }

  if (file.models?.length) {
    const b = caseBlock("Models");
    b.append(chipList(file.models, "case-chips"));
    copy.append(b);
  }

  const stack = caseBlock("Technology stack");
  stack.append(stackList(project.stack, "project-stack case-stack"));
  copy.append(stack);

  const results = confirmedResults(project);
  if (results.length) {
    const b = caseBlock("Results");
    const list = el("ul", "case-list case-results");
    for (const r of results) {
      const li = el("li");
      li.append(el("span", "case-result-text", r.text));
      if (SOURCE_LABEL[r.source]) li.append(el("span", "case-source", `source: ${SOURCE_LABEL[r.source]}`));
      list.append(li);
    }
    b.append(list);
    copy.append(b);
  }

  if (file.considerations?.length) {
    const b = caseBlock("Considerations");
    b.append(bulletList(file.considerations));
    copy.append(b);
  }

  if (project.publication) {
    const pub = publicationBlock();
    if (pub) copy.append(pub);
  }

  const links = caseBlock("Links", "case-section case-links");
  links.append(linkList(project, "project-actions case-actions"));
  copy.append(links);

  dossier.append(bar, top, copy);
  return dossier;
}

export function renderProjects(section, list) {
  const filters = section.querySelector(".project-filters");
  if (filters) {
    filters.replaceChildren();
    for (const f of liveFilters(list)) {
      const button = el("button", "project-filter chip");
      button.type = "button";
      button.dataset.filter = f.id;
      button.setAttribute("aria-pressed", f.id === "all" ? "true" : "false");
      button.append(el("span", "project-filter-label", f.label), el("span", "project-filter-count", String(f.count)));
      filters.append(button);
    }
  }

  const gallery = section.querySelector(".project-gallery");
  if (gallery) gallery.replaceChildren(...list.map(projectCard));

  const store = section.querySelector(".project-dossiers");
  if (store) store.replaceChildren(...list.map(projectDossier));
}
