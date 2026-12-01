import { prefersReducedMotion } from "../core/motion.js";
import { scrollToTarget } from "../core/scroll.js";
import { attachTilt } from "../core/tilt.js";

const FILTER_MS = 250;
const TILT_MAX = 11;
const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");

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

function matchesFilter(el, filter) {
  if (filter === "all") return true;
  const tokens = (el.dataset.filters || "").split(/\s+/).filter(Boolean);
  return tokens.includes(filter);
}

export function initProjects() {
  const section = document.getElementById("projects");
  const dialog = document.getElementById("case-file");
  if (!section || !dialog) return;

  const filterButtons = [...section.querySelectorAll(".project-filter")];
  const live = section.querySelector(".project-filter-live");
  const cards = () => [...section.querySelectorAll(".project-card")];
  const rows = () => [...section.querySelectorAll(".project-more-row")];
  const dossiers = new Map(
    [...section.querySelectorAll(".project-dossier[data-project]")].map((node) => [node.dataset.project, node]),
  );

  let currentId = null;
  let returnFocus = null;
  let filter = "all";
  let filterTimer = 0;
  let heldBody = false;
  let lockedY = 0;

  function knownSlug(hash) {
    const slug = slugFromHash(hash);
    return slug && dossiers.has(slug) ? slug : null;
  }

  function announce() {
    if (!live) return;
    const visible = [...cards(), ...rows()].filter((el) => !el.hidden).length;
    const label = filterButtons.find((button) => button.dataset.filter === filter)?.textContent || "All";
    live.textContent = `${visible} project${visible === 1 ? "" : "s"} shown for ${label}.`;
  }

  function setItemVisibility(el, show, reduce) {
    if (show) {
      el.hidden = false;
      el.classList.remove("is-filtering-out");
      if (reduce) return;
      el.style.transition = "none";
      el.style.opacity = "0";
      el.style.transform = "translateY(0.75rem)";
      void el.offsetHeight;
      el.style.transition = "";
      el.style.opacity = "";
      el.style.transform = "";
      return;
    }

    if (reduce || el.hidden) {
      el.classList.remove("is-filtering-out");
      el.hidden = true;
      return;
    }

    el.classList.add("is-filtering-out");
  }

  function applyFilter(next, { announceChange = true } = {}) {
    filter = next || "all";
    const reduce = prefersReducedMotion();
    window.clearTimeout(filterTimer);

    filterButtons.forEach((button) => {
      button.setAttribute("aria-pressed", button.dataset.filter === filter ? "true" : "false");
    });

    const items = [...cards(), ...rows()];
    const hiding = [];
    for (const el of items) {
      const show = matchesFilter(el, filter);
      if (show) setItemVisibility(el, true, reduce);
      else {
        setItemVisibility(el, false, reduce);
        if (!reduce) hiding.push(el);
      }
    }

    if (hiding.length && !reduce) {
      filterTimer = window.setTimeout(() => {
        for (const el of hiding) {
          if (el.classList.contains("is-filtering-out")) {
            el.hidden = true;
            el.classList.remove("is-filtering-out");
          }
        }
        if (announceChange) announce();
      }, FILTER_MS);
      return;
    }

    if (announceChange) announce();
  }

  function pauseScroll() {
    lockedY = window.scrollY;
    document.body.style.position = "fixed";
    document.body.style.top = `-${lockedY}px`;
    document.body.style.left = "0";
    document.body.style.right = "0";
    heldBody = true;
  }

  function resumeScroll() {
    if (!heldBody) return;
    heldBody = false;
    document.body.style.position = "";
    document.body.style.top = "";
    document.body.style.left = "";
    document.body.style.right = "";
    window.scrollTo(0, lockedY);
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

  function park(dossier) {
    if (!dossier) return;
    dossier.hidden = true;
    const store = section.querySelector(".project-dossiers");
    if (store && dossier.parentElement !== store) store.append(dossier);
  }

  function closeCase({ keepHash = false } = {}) {
    if (!dialog.open) return;
    const dossier = dossiers.get(currentId);
    if (dialog.open) dialog.close();
    park(dossier);
    currentId = null;
    dialog.removeAttribute("aria-labelledby");
    resumeScroll();
    if (!keepHash) clearHash();
    const back = returnFocus;
    returnFocus = null;
    if (back && document.contains(back)) back.focus({ preventScroll: true });
  }

  function openCase(id, { historyMode = "push" } = {}) {
    const dossier = dossiers.get(id);
    if (!dossier) return;
    if (dialog.open && currentId === id) return;
    if (currentId && currentId !== id) park(dossiers.get(currentId));

    const active = document.activeElement;
    const usable =
      active instanceof HTMLElement && active !== document.body && active !== document.documentElement;
    returnFocus =
      usable
        ? active
        : section.querySelector(`[data-case-study="${id}"]`) ||
          section.querySelector(`.project-card[data-project="${id}"] .project-card-primary`);

    currentId = id;
    dossier.hidden = false;
    dialog.replaceChildren(dossier);
    const heading = dossier.querySelector(".case-title");
    if (heading?.id) dialog.setAttribute("aria-labelledby", heading.id);
    writeHash(id, historyMode);
    pauseScroll();
    if (!dialog.open) dialog.showModal();
    dialog.tabIndex = -1;
    (heading || dialog).focus({ preventScroll: true });
  }

  function bindTilt(card) {
    if (!finePointer.matches || prefersReducedMotion()) return;
    attachTilt(card, {
      max: TILT_MAX,
      shadowBase: 4,
      shadowReach: 6,
      xVar: "--card-tilt-x",
      yVar: "--card-tilt-y",
    });
  }

  filterButtons.forEach((button) => {
    button.addEventListener("click", () => applyFilter(button.dataset.filter));
  });

  section.addEventListener("click", (event) => {
    const caseBtn = event.target.closest("[data-case-study]");
    if (caseBtn) {
      event.preventDefault();
      openCase(caseBtn.dataset.caseStudy, { historyMode: "push" });
      return;
    }

    const primary = event.target.closest(".project-card-primary[href^='#projects/']");
    if (!primary) return;
    const id = knownSlug(primary.getAttribute("href"));
    if (!id) return;
    event.preventDefault();
    openCase(id, { historyMode: "push" });
  });

  dialog.addEventListener("cancel", (event) => {
    event.preventDefault();
    closeCase();
  });

  dialog.addEventListener("click", (event) => {
    if (event.target === dialog || event.target.closest(".case-close")) {
      closeCase();
      return;
    }
    const link = event.target.closest("a[href^='#']");
    if (!link) return;
    closeCase({ keepHash: true });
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

  document.addEventListener(
    "click",
    (event) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target.closest?.("a[href^='#']");
      if (!link || link.closest(".case-file") || link.closest(".project-dossier")) return;
      const id = knownSlug(link.getAttribute("href"));
      if (!id) return;
      openCase(id, { historyMode: "replace" });
    },
    true,
  );

  window.addEventListener("popstate", () => {
    const id = knownSlug(location.hash);
    if (id) openCase(id, { historyMode: "none" });
    else if (dialog.open) closeCase({ keepHash: true });
  });

  cards().forEach(bindTilt);
  applyFilter("all", { announceChange: false });

  const opening = knownSlug(location.hash);
  if (opening) {
    scrollToTarget(section, { immediate: true });
    openCase(opening, { historyMode: "replace" });
  }
}
