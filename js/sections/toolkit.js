/* Phase 7: Toolkit explorer. Markup is static (tools/sections-static.mjs from js/data/toolkit.js).
   - Category tabs: ARIA tabs, roving tabindex, arrows / Home / End, automatic activation.
   - Tool chips: toggle buttons (aria-pressed). The selected tool shows a neutral descriptor and
     "Seen in" links from seenIn() (documented pairings only) in a polite live region. Clear resets.
   - Network SVG (aria-hidden): mirrors the state; a mouse click on a hub or dot is a shortcut.
   - No ratings, no tilt, no loops: only class changes and CSS transitions (snapped under reduced motion). */
import { describe, groups, seenIn, tools } from "../data/toolkit.js";

export function initToolkit() {
  const section = document.getElementById("toolkit");
  if (!section) return;
  const tabs = [...section.querySelectorAll('.tk-tab[role="tab"]')];
  const panels = new Map([...section.querySelectorAll(".tk-tabpanel")].map((p) => [p.dataset.group, p]));
  const net = section.querySelector(".tk-net");
  const body = section.querySelector(".tk-seen-body");
  const clear = section.querySelector(".tk-clear");
  const toolById = new Map(tools.map((t) => [t.id, t]));
  const groupName = new Map(groups.map((g) => [g.id, g.name]));
  if (!tabs.length || !body) return;

  let groupId = tabs.find((t) => t.getAttribute("aria-selected") === "true")?.dataset.group || tabs[0].dataset.group;
  let toolId = null;

  function hint() {
    const p = document.createElement("p");
    p.className = "tk-seen-hint";
    p.textContent = "Select a tool to see what it is and where it was used.";
    return p;
  }

  function details(tool) {
    const wrap = document.createDocumentFragment();
    const head = document.createElement("p");
    head.className = "tk-seen-tool";
    const name = document.createElement("strong");
    name.textContent = tool.name;
    const cat = document.createElement("span");
    cat.className = "tk-seen-cat";
    cat.textContent = groupName.get(tool.group) || "";
    head.append(name, cat);
    const desc = document.createElement("p");
    desc.className = "tk-seen-desc";
    desc.textContent = describe(tool);
    wrap.append(head, desc);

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
        const a = document.createElement("a");
        a.href = ref.href;
        a.textContent = ref.label;
        const kind = document.createElement("span");
        kind.className = "tk-seen-kind";
        kind.textContent = ref.kind === "role" ? ref.detail : "Project";
        li.append(a, kind);
        list.append(li);
      }
      seen.append(list);
    } else {
      const none = document.createElement("p");
      none.className = "tk-seen-none";
      none.textContent = "Listed in my toolkit. No published role or project names it yet.";
      seen.append(none);
    }
    wrap.append(seen);
    return wrap;
  }

  function paint() {
    section.dataset.group = groupId;
    tabs.forEach((tab) => {
      const on = tab.dataset.group === groupId;
      tab.setAttribute("aria-selected", on ? "true" : "false");
      tab.tabIndex = on ? 0 : -1;
    });
    panels.forEach((panel, id) => {
      panel.hidden = id !== groupId;
    });
    section.querySelectorAll(".tk-tool").forEach((chip) => {
      chip.setAttribute("aria-pressed", chip.dataset.tool === toolId ? "true" : "false");
    });
    if (net) {
      net.querySelectorAll(".tk-net-group").forEach((g) => g.classList.toggle("is-active", g.dataset.group === groupId));
      net.querySelectorAll("[data-tool]").forEach((el) => el.classList.toggle("is-selected", el.dataset.tool === toolId));
      net.classList.toggle("has-tool", Boolean(toolId));
    }
    const tool = toolId && toolById.get(toolId);
    body.replaceChildren(tool ? details(tool) : hint());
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
    groupId = tool.group;
    toolId = toolId === id ? null : id;
    paint();
  }

  tabs.forEach((tab, i) => {
    tab.addEventListener("click", () => selectGroup(tab.dataset.group));
    tab.addEventListener("keydown", (event) => {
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
    if (chip) {
      selectTool(chip.dataset.tool);
      return;
    }
    const hit = event.target.closest?.(".tk-dot-hit");
    if (hit && net?.contains(hit)) {
      selectTool(hit.dataset.tool);
      return;
    }
    const hub = event.target.closest?.(".tk-hub");
    if (hub && net?.contains(hub)) selectGroup(hub.dataset.group);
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

  section.classList.add("is-ready");
  paint();
}
