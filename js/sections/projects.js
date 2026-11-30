import { initCards } from "../core/card3d.js";
import { clamp } from "../core/clamp.js";
import { duration } from "../core/motion.config.js";
import { prefersReducedMotion } from "../core/motion.js";
import { getLenis } from "../core/scroll.js";
import { createCaseField } from "./projects/caseField.js";
import { createCoverflow } from "./projects/coverflow.js";

const mobileQuery = window.matchMedia("(max-width: 719px)");
const VIEW_KEY = "projects-view";

function slugFromHash(hash) {
  if (!hash || hash === "#") return null;
  let raw = hash.slice(1);
  try {
    raw = decodeURIComponent(raw);
  } catch {
    return null;
  }
  if (raw.startsWith("projects/")) return raw.slice("projects/".length).split("/")[0];
  if (raw.startsWith("project-")) return raw.slice("project-".length);
  return null;
}

function insetClip(rect) {
  const width = window.innerWidth;
  const height = window.innerHeight;
  const top = clamp(rect.top, 0, height);
  const left = clamp(rect.left, 0, width);
  const right = clamp(width - rect.right, 0, width);
  const bottom = clamp(height - rect.bottom, 0, height);
  return `inset(${top}px ${right}px ${bottom}px ${left}px)`;
}

function readStoredView() {
  try {
    const value = sessionStorage.getItem(VIEW_KEY);
    if (value === "cards" || value === "index") return value;
  } catch {
    /* private mode */
  }
  return null;
}

function writeStoredView(view) {
  try {
    sessionStorage.setItem(VIEW_KEY, view);
  } catch {
    /* private mode */
  }
}

export function initProjects() {
  const section = document.getElementById("projects");
  const dialog = document.getElementById("case-file");
  if (!section || !dialog) return;

  const coverRoot = section.querySelector(".project-coverflow");
  const indexRoot = section.querySelector(".project-index");
  const viewButtons = [...section.querySelectorAll("[data-projects-view]")];
  const openButton = section.querySelector(".coverflow-open");
  const caseField = createCaseField();

  initCards(coverRoot || section);
  const coverflow = coverRoot ? createCoverflow(coverRoot) : null;

  const dossiers = new Map();
  section.querySelectorAll(".project-row").forEach((row) => {
    const id = row.dataset.project;
    if (!id) return;
    const summary = row.querySelector(".project-summary");
    const dossier = row.querySelector(".project-dossier");
    const details = row.querySelector(".project-details");
    if (!summary || !dossier || !details) return;
    dossiers.set(id, {
      id,
      row,
      summary,
      dossier,
      details,
      title: row.querySelector(".project-title")?.textContent.trim() || "",
    });
  });

  if (!dossiers.size) return;

  let currentId = null;
  let returnFocus = null;
  let closing = false;
  let closeTimer = 0;
  let closeToken = 0;
  let onClipEnd = null;
  let keyedAt = 0;
  let heldLenis = false;
  let heldBody = false;
  let lockedY = 0;
  let view = "cards";

  function knownSlug(hash) {
    const slug = slugFromHash(hash);
    return slug && dossiers.has(slug) ? slug : null;
  }

  function defaultView() {
    const stored = readStoredView();
    if (stored) return stored;
    return mobileQuery.matches ? "index" : "cards";
  }

  function setView(next, { store = true } = {}) {
    view = next === "index" ? "index" : "cards";
    section.dataset.projectsView = view;
    if (coverRoot) {
      coverRoot.hidden = view !== "cards";
      coverRoot.toggleAttribute("inert", view !== "cards");
    }
    if (indexRoot) {
      indexRoot.hidden = view !== "index";
      indexRoot.toggleAttribute("inert", view !== "index");
    }
    viewButtons.forEach((button) => {
      const on = button.dataset.projectsView === view;
      button.setAttribute("aria-pressed", on ? "true" : "false");
    });
    if (store) writeStoredView(view);
    if (view === "cards") coverflow?.refresh();
  }

  function pauseScroll() {
    const engine = getLenis();
    if (engine) {
      engine.stop();
      heldLenis = true;
      return;
    }
    lockedY = window.scrollY;
    document.body.style.position = "fixed";
    document.body.style.top = `-${lockedY}px`;
    document.body.style.left = "0";
    document.body.style.right = "0";
    heldBody = true;
  }

  function resumeScroll() {
    if (heldLenis) {
      heldLenis = false;
      const index = document.getElementById("index-overlay");
      if (!index || index.hidden) getLenis()?.start();
    }
    if (heldBody) {
      heldBody = false;
      document.body.style.position = "";
      document.body.style.top = "";
      document.body.style.left = "";
      document.body.style.right = "";
      window.scrollTo(0, lockedY);
    }
  }

  function scrollToRow(row) {
    const mast = document.querySelector(".mast");
    const offset = -Math.ceil((mast?.getBoundingClientRect().height || 0) + 12);
    const engine = getLenis();
    if (engine) {
      engine.scrollTo(row, { offset, immediate: true, force: true });
      return;
    }
    const top = row.getBoundingClientRect().top + window.scrollY + offset;
    window.scrollTo(0, Math.max(0, top));
  }

  function writeHash(id, mode) {
    const next = `#projects/${id}`;
    if (location.hash === next || mode === "none") return;
    const state = { caseFile: id };
    if (mode === "push") history.pushState(state, "", next);
    else history.replaceState(state, "", next);
  }

  function clearHash() {
    if (!knownSlug(location.hash)) return;
    history.replaceState({ caseFile: null }, "", "#projects");
  }

  function park(record) {
    if (!record) return;
    record.details.open = false;
    record.row.classList.remove("is-open");
    record.dossier.querySelector(".case-head")?.style.removeProperty("view-transition-name");
    if (record.dossier.contains(caseField.root)) {
      caseField.stop();
      caseField.root.remove();
    }
    if (record.dossier.parentElement !== record.details) record.details.append(record.dossier);
  }

  function finishClose(keepHash) {
    closeToken += 1;
    window.clearTimeout(closeTimer);
    closeTimer = 0;
    closing = false;
    if (onClipEnd) dialog.removeEventListener("transitionend", onClipEnd);
    const record = dossiers.get(currentId);
    dialog.style.transition = "none";
    dialog.style.clipPath = "";
    if (dialog.open) dialog.close();
    park(record);
    currentId = null;
    dialog.removeAttribute("aria-labelledby");
    resumeScroll();
    if (!keepHash) clearHash();
    const back = returnFocus;
    returnFocus = null;
    if (back && document.contains(back)) back.focus({ preventScroll: true });
    requestAnimationFrame(() => {
      dialog.style.transition = "";
    });
  }

  function requestClose({ keepHash = false, immediate = false } = {}) {
    if (!dialog.open) return;
    if (closing) {
      if (immediate) finishClose(keepHash);
      return;
    }
    const record = dossiers.get(currentId);
    const reduce = immediate || prefersReducedMotion() || !record;
    if (reduce) {
      finishClose(keepHash);
      return;
    }
    closing = true;
    const token = closeToken;
    const origin =
      view === "cards"
        ? coverRoot?.querySelector(".coverflow-item.is-active")?.getBoundingClientRect()
        : record.summary.getBoundingClientRect();
    const rect = origin || record.summary.getBoundingClientRect();
    onClipEnd = (event) => {
      if (token !== closeToken) return;
      if (event?.propertyName !== "clip-path") return;
      finishClose(keepHash);
    };
    dialog.addEventListener("transitionend", onClipEnd);
    closeTimer = window.setTimeout(() => {
      if (token !== closeToken) return;
      finishClose(keepHash);
    }, duration.case * 1000);
    dialog.style.clipPath = insetClip(rect);
  }

  function openCase(id, { historyMode = "push", align = false } = {}) {
    const record = dossiers.get(id);
    if (!record) return;
    if (closing) finishClose(true);
    if (dialog.open && currentId === id) return;

    if (currentId && currentId !== id) park(dossiers.get(currentId));

    if (align) {
      if (view === "index") scrollToRow(record.row);
      else {
        section.scrollIntoView({ block: "start" });
        coverflow?.focusId(id, true);
      }
    } else {
      coverflow?.focusId(id, true);
    }

    const reduce = prefersReducedMotion();
    const head = record.dossier.querySelector(".case-head");
    const originEl =
      view === "cards" ? coverRoot?.querySelector(`.coverflow-item[data-project="${id}"]`) : record.summary;

    const heading = record.dossier.querySelector(".case-title");
    const active = document.activeElement;
    const usable = active instanceof HTMLElement && active !== document.body && active !== document.documentElement;
    returnFocus = usable ? active : view === "cards" ? openButton || record.summary : record.summary;
    currentId = id;
    record.details.open = false;
    dialog.append(record.dossier);
    record.details.open = true;
    record.row.classList.add("is-open");
    dossiers.forEach((dossier) => {
      if (dossier !== record) {
        dossier.details.open = false;
        dossier.row.classList.remove("is-open");
      }
    });

    if (heading?.id) dialog.setAttribute("aria-labelledby", heading.id);
    writeHash(id, historyMode);

    dialog.style.transition = "none";
    if (!reduce && originEl) dialog.style.clipPath = insetClip(originEl.getBoundingClientRect());
    else dialog.style.clipPath = "inset(0px)";

    if (!dialog.open) dialog.showModal();
    pauseScroll();
    dialog.tabIndex = -1;
    dialog.focus({ preventScroll: true });

    caseField.paint(record.title);
    if (head) head.after(caseField.root);
    else record.dossier.prepend(caseField.root);
    caseField.start();

    if (!reduce && originEl) {
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          if (currentId !== id || !dialog.open) return;
          dialog.style.transition = "";
          dialog.style.clipPath = "inset(0px)";
        });
      });
      return;
    }

    requestAnimationFrame(() => {
      dialog.style.transition = "";
    });
  }

  function activate(record) {
    if (dialog.open && currentId === record.id) requestClose();
    else openCase(record.id, { historyMode: "push" });
  }

  setView(defaultView(), { store: false });

  viewButtons.forEach((button) => {
    button.addEventListener("click", () => setView(button.dataset.projectsView));
  });

  mobileQuery.addEventListener("change", () => {
    if (readStoredView()) return;
    setView(mobileQuery.matches ? "index" : "cards", { store: false });
  });

  openButton?.addEventListener("click", () => {
    const id = coverflow?.id;
    if (id) openCase(id, { historyMode: "push" });
  });

  dossiers.forEach((record) => {
    record.summary.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      if (event.repeat) return;
      event.preventDefault();
      keyedAt = performance.now();
      activate(record);
    });
    record.summary.addEventListener("click", (event) => {
      event.preventDefault();
      if (performance.now() - keyedAt < 500) return;
      activate(record);
    });
  });

  dialog.addEventListener("keydown", (event) => {
    if (event.key !== "Tab" || !dialog.open) return;
    const nodes = [...dialog.querySelectorAll("a[href], button, input, textarea, select")].filter((el) => {
      if (el.closest("[hidden]") || el.disabled) return false;
      return el.getClientRects().length > 0;
    });
    if (!nodes.length) {
      event.preventDefault();
      return;
    }
    const first = nodes[0];
    const last = nodes[nodes.length - 1];
    const active = document.activeElement;
    if (event.shiftKey && (active === first || active === dialog || !dialog.contains(active))) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && (active === last || active === dialog || !dialog.contains(active))) {
      event.preventDefault();
      first.focus();
    }
  });

  dialog.addEventListener("cancel", (event) => {
    event.preventDefault();
    requestClose();
  });

  dialog.addEventListener("pointermove", (event) => {
    if (!dialog.open) return;
    caseField.aim(event.clientX, event.clientY);
  });

  dialog.addEventListener("click", (event) => {
    if (event.target === dialog || event.target.closest(".case-close")) {
      requestClose();
      return;
    }
    const link = event.target.closest("a[href^='#']");
    if (!link) return;
    requestClose({ keepHash: true, immediate: true });
  });

  document.addEventListener(
    "click",
    (event) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target.closest?.("a[href^='#']");
      if (!link) return;
      if (link.closest(".case-file") || link.closest(".project-dossier")) {
        requestClose({ keepHash: true, immediate: true });
        return;
      }
      const id = knownSlug(link.getAttribute("href"));
      if (!id) return;
      openCase(id, { historyMode: "replace", align: true });
    },
    true,
  );

  window.addEventListener("popstate", () => {
    const id = knownSlug(location.hash);
    if (id) openCase(id, { historyMode: "none", align: true });
    else if (dialog.open) requestClose({ keepHash: true, immediate: true });
  });

  const opening = knownSlug(location.hash);
  if (opening) openCase(opening, { historyMode: "replace", align: true });
}
