import { certificates, confirmed, education, publication } from "../data/content.js";
import { stageIn } from "../core/stageIn.js";
import { svgElement } from "../core/svg.js";

const CERT_GROUP_ORDER = [
  "GenAI and Agentic AI",
  "Data Science",
  "DevOps and Software Engineering",
];

function copyText(text) {
  const previous = document.activeElement;
  const field = document.createElement("textarea");
  field.value = text;
  field.setAttribute("readonly", "");
  field.style.position = "fixed";
  field.style.top = "0";
  field.style.left = "0";
  field.style.opacity = "0";
  document.body.append(field);
  field.focus();
  field.select();
  field.setSelectionRange(0, text.length);
  let ok = false;
  try {
    ok = document.execCommand("copy");
  } catch {
    ok = false;
  }
  field.remove();
  if (previous instanceof HTMLElement) previous.focus();
  return ok;
}

function announce(status, message) {
  status.textContent = "";
  requestAnimationFrame(() => {
    status.textContent = message;
  });
}

function documentMotif() {
  const svg = svgElement("svg", {
    viewBox: "0 0 160 160",
    fill: "none",
    "aria-hidden": "true",
    focusable: "false",
    class: "publication-motif-svg",
  });

  svg.append(
    svgElement("rect", {
      x: "28",
      y: "18",
      width: "92",
      height: "118",
      stroke: "currentColor",
      "stroke-width": "1.5",
    }),
    svgElement("path", {
      d: "M120 18 L120 46 L148 46 Z",
      stroke: "currentColor",
      "stroke-width": "1.5",
      "stroke-linejoin": "miter",
    }),
    svgElement("path", {
      d: "M120 46 H148 V136 H40 V128",
      stroke: "currentColor",
      "stroke-width": "1.5",
      opacity: "0.55",
    }),
    svgElement("line", {
      x1: "44",
      y1: "42",
      x2: "104",
      y2: "42",
      stroke: "currentColor",
      "stroke-width": "1.5",
    }),
    svgElement("line", {
      x1: "44",
      y1: "58",
      x2: "100",
      y2: "58",
      stroke: "currentColor",
      "stroke-width": "1.25",
      opacity: "0.75",
    }),
    svgElement("line", {
      x1: "44",
      y1: "72",
      x2: "96",
      y2: "72",
      stroke: "currentColor",
      "stroke-width": "1.25",
      opacity: "0.75",
    }),
    svgElement("line", {
      x1: "44",
      y1: "86",
      x2: "88",
      y2: "86",
      stroke: "currentColor",
      "stroke-width": "1.25",
      opacity: "0.75",
    }),
    svgElement("rect", {
      x: "44",
      y: "102",
      width: "52",
      height: "18",
      stroke: "currentColor",
      "stroke-width": "1.25",
    }),
    svgElement("line", {
      x1: "50",
      y1: "108",
      x2: "50",
      y2: "114",
      stroke: "currentColor",
      "stroke-width": "1.25",
    }),
    svgElement("line", {
      x1: "56",
      y1: "108",
      x2: "56",
      y2: "114",
      stroke: "currentColor",
      "stroke-width": "1.25",
    }),
    svgElement("line", {
      x1: "62",
      y1: "108",
      x2: "62",
      y2: "114",
      stroke: "currentColor",
      "stroke-width": "1.25",
    }),
    svgElement("line", {
      x1: "68",
      y1: "108",
      x2: "68",
      y2: "114",
      stroke: "currentColor",
      "stroke-width": "1.25",
    }),
    svgElement("line", {
      x1: "74",
      y1: "108",
      x2: "74",
      y2: "114",
      stroke: "currentColor",
      "stroke-width": "1.25",
    }),
    svgElement("circle", {
      cx: "132",
      cy: "78",
      r: "3",
      fill: "currentColor",
    }),
    svgElement("circle", {
      cx: "132",
      cy: "98",
      r: "3",
      fill: "currentColor",
    }),
    svgElement("line", {
      x1: "132",
      y1: "81",
      x2: "132",
      y2: "95",
      stroke: "currentColor",
      "stroke-width": "1.25",
    }),
  );

  return svg;
}

function buildPublication() {
  if (publication?.status !== "confirmed") return null;

  const article = document.createElement("article");
  article.className = "publication-panel";
  article.setAttribute("aria-labelledby", "publication-title");

  const motif = document.createElement("div");
  motif.className = "publication-motif";
  motif.setAttribute("aria-hidden", "true");
  motif.append(documentMotif());

  const body = document.createElement("div");
  body.className = "publication-body";

  const kicker = document.createElement("p");
  kicker.className = "label publication-kicker";
  kicker.textContent = "Publication";

  const title = document.createElement("h3");
  title.id = "publication-title";
  title.className = "publication-title";
  title.textContent = publication.title;

  const authors = document.createElement("p");
  authors.className = "publication-authors";
  authors.textContent = publication.authors;

  const venue = document.createElement("p");
  venue.className = "publication-venue";
  venue.textContent = publication.venue;

  body.append(kicker, title, authors, venue);

  if (publication.contribution) {
    const contribution = document.createElement("p");
    contribution.className = "publication-contribution";
    contribution.textContent = publication.contribution;
    body.append(contribution);
  }

  if (publication.evidence) {
    const evidence = document.createElement("p");
    evidence.className = "publication-evidence";
    if (typeof publication.evidence === "string" && /^https?:/i.test(publication.evidence)) {
      const link = document.createElement("a");
      link.href = publication.evidence;
      link.target = "_blank";
      link.rel = "noopener";
      link.textContent = "Evidence";
      evidence.append(link);
    } else {
      evidence.textContent = String(publication.evidence);
    }
    body.append(evidence);
  }

  const doiRow = document.createElement("div");
  doiRow.className = "publication-doi";

  const doiValue = document.createElement("p");
  doiValue.className = "publication-doi-value";
  doiValue.textContent = `DOI ${publication.doi}`;

  const copyBtn = document.createElement("button");
  copyBtn.type = "button";
  copyBtn.className = "publication-copy";
  copyBtn.setAttribute("aria-label", `Copy DOI ${publication.doi}`);
  copyBtn.textContent = "Copy DOI";

  const status = document.createElement("span");
  status.className = "publication-copy-status";
  status.setAttribute("aria-live", "polite");
  status.setAttribute("aria-atomic", "true");

  copyBtn.addEventListener("click", () => {
    if (copyText(publication.doi)) {
      announce(status, "Copied");
      return;
    }
    if (!navigator.clipboard?.writeText) {
      announce(status, "Copy failed");
      return;
    }
    navigator.clipboard.writeText(publication.doi).then(
      () => announce(status, "Copied"),
      () => announce(status, "Copy failed"),
    );
  });

  doiRow.append(doiValue, copyBtn, status);

  const view = document.createElement("a");
  view.className = "publication-view";
  view.href = publication.href;
  view.target = "_blank";
  view.rel = "noopener";
  view.textContent = "View publication";
  view.setAttribute(
    "aria-label",
    `View publication: ${publication.title} on IEEE Xplore`,
  );

  body.append(doiRow, view);
  article.append(motif, body);
  return article;
}

function buildEducation() {
  const items = confirmed(education);
  if (!items.length) return null;

  const section = document.createElement("section");
  section.className = "credential-block";
  section.setAttribute("aria-labelledby", "education-heading");

  const heading = document.createElement("h3");
  heading.id = "education-heading";
  heading.className = "credential-block-title";
  heading.textContent = "Education";

  const list = document.createElement("ul");
  list.className = "credential-rows";

  for (const item of items) {
    const row = document.createElement("li");
    row.className = "credential-row";
    row.tabIndex = 0;

    const title = document.createElement("p");
    title.className = "credential-row-title";
    title.textContent = item.title;

    const meta = document.createElement("p");
    meta.className = "credential-row-meta";
    meta.textContent = `${item.org}, ${item.place}`;

    const when = document.createElement("p");
    when.className = "credential-row-when";
    when.textContent = item.when;

    row.append(title, meta, when);
    list.append(row);
  }

  section.append(heading, list);
  return section;
}

function groupCertificates(items) {
  const map = new Map();
  for (const item of items) {
    const key = item.group || "Other";
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(item);
  }

  const ordered = [];
  for (const name of CERT_GROUP_ORDER) {
    if (map.has(name)) {
      ordered.push([name, map.get(name)]);
      map.delete(name);
    }
  }
  for (const entry of map) ordered.push(entry);
  return ordered;
}

function buildCertificates() {
  const items = confirmed(certificates);
  if (!items.length) return null;

  const section = document.createElement("section");
  section.className = "credential-block";
  section.setAttribute("aria-labelledby", "certificates-heading");

  const heading = document.createElement("h3");
  heading.id = "certificates-heading";
  heading.className = "credential-block-title";
  heading.textContent = "Certifications";

  section.append(heading);

  for (const [groupName, groupItems] of groupCertificates(items)) {
    const group = document.createElement("div");
    group.className = "cert-group";

    const groupTitle = document.createElement("h4");
    groupTitle.className = "cert-group-title";
    groupTitle.textContent = groupName;

    const list = document.createElement("ul");
    list.className = "credential-rows";

    for (const item of groupItems) {
      const row = document.createElement("li");
      row.className = "credential-row";

      const title = document.createElement("p");
      title.className = "credential-row-title";

      if (item.href) {
        const link = document.createElement("a");
        link.className = "credential-row-link";
        link.href = item.href;
        link.target = "_blank";
        link.rel = "noopener";
        link.textContent = item.title;
        link.setAttribute("aria-label", `${item.title} certificate on Coursera`);
        title.append(link);
      } else {
        title.textContent = item.title;
      }

      const meta = document.createElement("p");
      meta.className = "credential-row-meta";
      meta.textContent = item.org;

      row.append(title, meta);
      list.append(row);
    }

    group.append(groupTitle, list);
    section.append(group);
  }

  return section;
}

export function initCredentials() {
  const section = document.getElementById("credentials");
  const root = section?.querySelector("[data-credentials]");
  if (!section || !root) return;

  const nodes = [buildPublication(), buildEducation(), buildCertificates()].filter(Boolean);
  root.replaceChildren(...nodes);
  stageIn([
    ...root.querySelectorAll(".publication-panel, .credential-block, .cert-group"),
    ...[...root.querySelectorAll(".credential-row")].slice(0, 8),
  ]);
}
