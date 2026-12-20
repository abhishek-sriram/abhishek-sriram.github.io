import {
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
  const studioHero = Boolean(section.querySelector(".hero-headline"));
  if (!studioHero && title && profile.headline && profile.headlineEmphasis) {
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
  const mastResume = document.querySelector(".mast-resume");
  if (mastResume && profile.resume) mastResume.href = profile.resume;
  const drawerResume = document.querySelector(".mast-drawer-resume");
  if (drawerResume && profile.resume) drawerResume.href = profile.resume;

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


export function hydratePage() {
  hydrateHero();
  hydrateSystems();
  hydrateProjects();
}
