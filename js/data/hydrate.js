import {
  about,
  confirmed,
  profile,
  projects,
  proof,
  systemsMeta,
} from "./content.js";
import { renderProjects } from "../sections/projects/render.js";

const liveProjects = confirmed(projects);
const liveProof = confirmed(proof);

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
    const link = document.createElement("a");
    link.className = "hero-proof-link";
    link.href = item.href || "#experience";
    const value = document.createElement("span");
    value.className = "hero-proof-value";
    value.textContent = item.kind === "count" ? `${item.value}${item.suffix || ""}` : item.label;
    const caption = document.createElement("span");
    caption.className = "hero-proof-caption";
    caption.textContent = item.caption;
    if (/^https?:/.test(link.href)) {
      link.target = "_blank";
      link.rel = "noopener";
      const hint = document.createElement("span");
      hint.className = "visually-hidden";
      hint.textContent = " (opens in a new tab)";
      caption.append(hint);
    }
    link.append(value, caption);
    li.append(link);
    list.append(li);
  }
}

function hydrateSystems() {
  const section = document.getElementById("systems");
  if (!section) return;
  setText(section.querySelector("#systems-title"), systemsMeta.title);
  setText(section.querySelector(".workbench-lead"), systemsMeta.lead);
}

function hydrateProjects() {
  const section = document.getElementById("projects");
  if (!section) return;
  renderProjects(section, liveProjects);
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
  hydrateProjects();
  hydrateAbout();
}
