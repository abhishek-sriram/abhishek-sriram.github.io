import {
  about,
  confirmed,
  profile,
  projects,
  proof,
  roles,
  systemsMeta,
  toolkitGroups,
  toolkitTools,
} from "./content.js";
import { renderProjects } from "../sections/projects/render.js";

const liveRoles = confirmed(roles);
const liveProjects = confirmed(projects);
const liveProof = confirmed(proof);
const liveTools = confirmed(toolkitTools);
const liveGroups = confirmed(toolkitGroups);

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

function hydrateProjects() {
  const section = document.getElementById("projects");
  if (!section) return;
  renderProjects(section, liveProjects);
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
