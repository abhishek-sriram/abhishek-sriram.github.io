/* Experience markup from the confirmed roles in content.js, newest first.
   Wording is taken as-is from the data. Fields that are missing are omitted. */
import { esc } from "../markup-util.js";

export function orderedRoles(list) {
  return [...list].sort((a, b) => (b.startMonth || b.datetime || "").localeCompare(a.startMonth || a.datetime || ""));
}

function yearOf(role) {
  return (role.startMonth || role.datetime || "").slice(0, 4);
}

function monogram(org) {
  const marks = {
    "Infobell IT": "IB",
    CODEWORK: "CW",
    "Infosys Springboard": "IS",
    "Feynn Labs": "FL",
  };
  if (marks[org]) return marks[org];
  const words = String(org || "").trim().split(/\s+/).filter(Boolean);
  if (!words.length) return "";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}

export function quickIndexHtml(list) {
  return orderedRoles(list)
    .map(
      (role) =>
        `        <li><a class="exp-jump" href="#experience/${esc(role.id)}" data-role="${esc(role.id)}"><span class="exp-jump-org">${esc(role.org)}</span><span class="exp-jump-year">${esc(yearOf(role))}</span></a></li>`,
    )
    .join("\n");
}

function entryHtml(role, open) {
  const id = esc(role.id);
  const meta = [`<time datetime="${esc(role.datetime)}">${esc(role.when)}</time>`];
  if (role.place) meta.push(`<span class="role-place">${esc(role.place)}</span>`);
  const badge = role.current ? `<span class="role-badge">Current</span>` : "";
  const points = (role.bullets || []).map((b) => `<li>${esc(b)}</li>`).join("");
  const stack = (role.stack || []).map((t) => `<li class="tag role-tag">${esc(t)}</li>`).join("");
  const place = role.place ? `<span class="role-place">${esc(role.place)}</span>` : "";
  return `      <li class="role-entry${open ? " is-open" : ""}${role.current ? " is-current" : ""}" data-role="${id}">
        <span class="role-node" aria-hidden="true"></span>
        <span class="role-mark" aria-hidden="true">${esc(monogram(role.org))}</span>
        <article class="role-card" id="experience-${id}" aria-labelledby="experience-toggle-${id}">
          <p class="role-meta">${meta.join('<span class="role-sep" aria-hidden="true"> · </span>')}${badge}</p>
          <h3 class="role-heading"><button type="button" class="role-toggle" id="experience-toggle-${id}" aria-expanded="${open}" aria-controls="experience-panel-${id}"><span class="role-title">${esc(role.title)}</span><span class="role-org">${esc(role.org)}</span><span class="role-chevron" aria-hidden="true"></span></button></h3>
          <p class="role-orgline"><span class="role-org">${esc(role.org)}</span>${role.place ? `<span class="role-sep" aria-hidden="true"> · </span>${place}` : ""}</p>
          <p class="role-summary">${esc(role.summary)}</p>
          <div class="role-reveal" id="experience-panel-${id}" role="region" aria-labelledby="experience-toggle-${id}"${open ? "" : " hidden"}>
            <div class="role-reveal-inner">
              <h4 class="label role-sub">Contributions</h4>
              <ul class="role-points">${points}</ul>
              <h4 class="label role-sub">Stack</h4>
              <ul class="role-stack" aria-label="Stack">${stack}</ul>
            </div>
          </div>
        </article>
      </li>`;
}

export function timelineHtml(list) {
  const ordered = orderedRoles(list);
  const openId = (ordered.find((r) => r.current) || ordered[0])?.id;
  return ordered.map((role) => entryHtml(role, role.id === openId)).join("\n");
}
