/* Toolkit explorer. Markup is static (tools/sections-static.mjs from js/data/toolkit.js).
   Desktop uses category tabs. Under 720px the same controls act as an accordion.
   Tool tiles are toggle buttons. The selected tool shows describe() and seenIn() links.
   Changing area clears the selection. No ratings. */
import { areaFor, describe, displayGroups, seenIn, tools } from "../data/toolkit.js";

export function initToolkit() {
  const section = document.getElementById("toolkit");
  if (!section) return;
  const tabs = [...section.querySelectorAll('.tk-tab[role="tab"], .tk-tab')];
  const panels = new Map([...section.querySelectorAll(".tk-tabpanel")].map((p) => [p.dataset.group, p]));
  const body = section.querySelector(".tk-seen-body");
  const clear = section.querySelector(".tk-clear");
  const toolById = new Map(tools.map((t) => [t.id, t]));
  const groupName = new Map(displayGroups.map((g) => [g.id, g.name]));
  if (!tabs.length || !body) return;

  const phone = () => window.matchMedia("(max-width: 719px)").matches;
  let groupId = tabs.find((t) => t.getAttribute("aria-selected") === "true")?.dataset.group || tabs[0].dataset.group;
  if (phone() && panels.has("agentic")) groupId = "agentic";
  let toolId = null;

  function hint() {
    const p = document.createElement("p");
    p.className = "tk-seen-hint";
    p.textContent = "Select a tool to see what it is and where it was used.";
    return p;
  }

  function details(tool) {
    const wrap = document.createDocumentFragment();
    const kicker = document.createElement("p");
    kicker.className = "tk-seen-kicker";
    kicker.textContent = `Selected · ${groupName.get(areaFor(tool.id)?.id) || ""}`;
    const head = document.createElement("p");
    head.className = "tk-seen-tool";
    const name = document.createElement("strong");
    name.textContent = tool.name;
    head.append(name);
    const desc = document.createElement("p");
    desc.className = "tk-seen-desc";
    desc.textContent = describe(tool);
    wrap.append(kicker, head, desc);

    const refs = seenIn(tool);
    const seen = document.createElement("div");
    seen.className = "tk-seen-in";
    const label = document.createElement("p");
    label.className = "label";
    label.textContent = "Seen in";
    seen.append(label);
    if (refs.length) {
      const list = document.createElement("ul");
      for (const ref of refs) {
        const li = document.createElement("li");
        const kind = document.createElement("span");
        kind.className = "tk-seen-kind";
        kind.textContent = ref.kind === "role" ? "Role" : "Project";
        const a = document.createElement("a");
        a.href = ref.href;
        a.textContent = ref.label;
        li.append(kind, a);
        list.append(li);
      }
      seen.append(list);
    } else {
      const none = document.createElement("p");
      none.className = "tk-seen-none";
      none.textContent = "Listed in my toolkit. No role or project on this site names it yet.";
      seen.append(none);
    }
    wrap.append(seen);
    return wrap;
  }

  function paint() {
    section.dataset.group = groupId;
    const narrow = phone();
    tabs.forEach((tab) => {
      const on = tab.dataset.group === groupId;
      if (narrow) tab.removeAttribute("aria-selected");
      else tab.setAttribute("aria-selected", on ? "true" : "false");
      tab.setAttribute("aria-expanded", on ? "true" : "false");
      tab.tabIndex = narrow || on ? 0 : -1;
    });
    panels.forEach((panel, id) => {
      panel.hidden = id !== groupId;
    });
    section.querySelectorAll(".tk-tool").forEach((chip) => {
      chip.setAttribute("aria-pressed", chip.dataset.tool === toolId ? "true" : "false");
    });
    const tool = toolId && toolById.get(toolId);
    body.replaceChildren(tool ? details(tool) : hint());
    const seen = section.querySelector(".tk-seen");
    const panel = panels.get(groupId);
    if (seen && panel && !narrow) panel.append(seen);
    if (seen) seen.hidden = narrow || !tool;
    if (clear) clear.hidden = !tool;
  }

  function selectGroup(id, { focus = false } = {}) {
    if (!panels.has(id)) return;
    if (id !== groupId) toolId = null;
    groupId = id;
    paint();
    if (focus) tabs.find((t) => t.dataset.group === id)?.focus();
  }

  function selectTool(id) {
    const tool = toolById.get(id);
    if (!tool) return;
    const area = areaFor(tool.id);
    if (area) groupId = area.id;
    toolId = toolId === id ? null : id;
    paint();
  }

  tabs.forEach((tab, i) => {
    tab.addEventListener("click", () => {
      if (phone() && tab.dataset.group === groupId) {
        panels.get(groupId).hidden = true;
        tab.setAttribute("aria-expanded", "false");
        tab.setAttribute("aria-selected", "false");
        return;
      }
      selectGroup(tab.dataset.group);
    });
    tab.addEventListener("keydown", (event) => {
      if (phone()) return;
      const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
      let next = null;
      if (step) next = (i + step + tabs.length) % tabs.length;
      else if (event.key === "Home") next = 0;
      else if (event.key === "End") next = tabs.length - 1;
      if (next === null) return;
      event.preventDefault();
      selectGroup(tabs[next].dataset.group, { focus: true });
    });
  });

  section.addEventListener("click", (event) => {
    const chip = event.target.closest(".tk-tool");
    if (chip) selectTool(chip.dataset.tool);
  });

  clear?.addEventListener("click", () => {
    const back = section.querySelector(`.tk-tool[data-tool="${toolId}"]`);
    toolId = null;
    paint();
    back?.focus();
  });

  section.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || !toolId) return;
    if (!section.contains(document.activeElement)) return;
    const back = section.querySelector(`.tk-tool[data-tool="${toolId}"]`);
    toolId = null;
    paint();
    back?.focus();
  });

  function place() {
    const tablist = section.querySelector(".tk-tabs");
    const host = section.querySelector(".tk-panels");
    const explorer = section.querySelector(".tk-explorer");
    if (!tablist || !host || !explorer) return;
    if (phone()) {
      tablist.hidden = true;
      host.hidden = true;
      for (const tab of tabs) {
        tab.removeAttribute("role");
        explorer.append(tab);
        explorer.append(panels.get(tab.dataset.group));
      }
    } else {
      tablist.hidden = false;
      host.hidden = false;
      explorer.prepend(tablist);
      explorer.append(host);
      for (const tab of tabs) {
        tab.setAttribute("role", "tab");
        tablist.append(tab);
      }
      for (const tab of tabs) host.append(panels.get(tab.dataset.group));
    }
  }

  section.classList.add("is-ready");
  place();
  paint();
  window.matchMedia("(max-width: 719px)").addEventListener("change", () => {
    place();
    paint();
  });
}
