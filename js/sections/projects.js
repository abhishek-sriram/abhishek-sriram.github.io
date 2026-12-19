import { prefersReducedMotion } from "../core/motion.js";
import { scrollToTarget } from "../core/scroll.js";
import { stageIn } from "../core/stageIn.js";

/* Phase 5: responsive card grid (no coverflow, no GSAP Flip, no tilt). Category filters are toggle buttons
   generated from the data, so only categories with projects appear. Every card opens its case file in the
   native <dialog> (Esc, backdrop click, close button; focus returns to the opener; page scroll is locked;
   #projects/<id> deep links). Motion uses the Web Animations API and is skipped under reduced motion. */
const FILTER_MS = 180;
const SHEET_MS = 420;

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
  const tokens = (el.dataset.categories || "").split(/\s+/).filter(Boolean);
  return tokens.includes(filter);
}

export function initProjects() {
  const section = document.getElementById("projects");
  const dialog = document.getElementById("case-file");
  if (!section || !dialog) return;

  const filterButtons = [...section.querySelectorAll(".project-filter")];
  const live = section.querySelector(".project-filter-live");
  const empty = section.querySelector(".project-empty");
  const cards = () => [...section.querySelectorAll(".project-card")];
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
    const all = cards();
    const visible = all.filter((el) => !el.hidden).length;
    const active = filterButtons.find((b) => b.dataset.filter === filter);
    const name = filter === "all" ? "" : ` in ${active?.querySelector(".project-filter-label")?.textContent || filter}`;
    if (live) live.textContent = `Showing ${visible} of ${all.length} projects${name}`;
    if (empty) empty.hidden = visible > 0;
  }

  function show(el, reduce) {
    el.hidden = false;
    el.classList.remove("is-filtering-out");
    if (reduce || typeof el.animate !== "function") return;
    el.animate(
      [
        { opacity: 0, transform: "translate3d(0, 12px, 0)" },
        { opacity: 1, transform: "none" },
      ],
      { duration: 320, easing: "cubic-bezier(.2,.7,.2,1)" },
    );
  }

  function applyFilter(next, { announceChange = true } = {}) {
    filter = next || "all";
    const reduce = prefersReducedMotion();
    window.clearTimeout(filterTimer);

    filterButtons.forEach((button) => {
      button.setAttribute("aria-pressed", button.dataset.filter === filter ? "true" : "false");
    });

    const hiding = [];
    const showing = [];
    for (const el of cards()) {
      if (matchesFilter(el, filter)) {
        if (el.hidden || el.classList.contains("is-filtering-out")) showing.push(el);
        else el.classList.remove("is-filtering-out");
      } else if (!el.hidden) {
        if (reduce) el.hidden = true;
        else {
          el.classList.add("is-filtering-out");
          hiding.push(el);
        }
      }
    }

    const finish = () => {
      for (const el of hiding) {
        if (!el.classList.contains("is-filtering-out")) continue;
        el.hidden = true;
        el.classList.remove("is-filtering-out");
      }
      showing.forEach((el) => show(el, reduce));
      if (announceChange) announce();
    };

    if (hiding.length) filterTimer = window.setTimeout(finish, FILTER_MS);
    else finish();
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
    window.scrollTo({ top: lockedY, left: 0, behavior: "instant" });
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

  function sheetMotion() {
    return !prefersReducedMotion() && typeof dialog.animate === "function";
  }

  function closeCase({ keepHash = false, then = null } = {}) {
    if (!dialog.open) return;
    const dossier = dossiers.get(currentId);

    const finish = () => {
      if (dialog.open) dialog.close();
      park(dossier);
      currentId = null;
      dialog.removeAttribute("aria-labelledby");
      resumeScroll();
      if (!keepHash) clearHash();
      const back = returnFocus;
      returnFocus = null;
      if (then) then();
      else if (back && document.contains(back)) {
        back.focus({ preventScroll: true });
        // A deep-linked case file may have opened before the page settled: make sure the card is on screen.
        const box = (back.closest(".project-card") || back).getBoundingClientRect();
        if (box.bottom < 0 || box.top > window.innerHeight) {
          (back.closest(".project-card") || back).scrollIntoView({ block: "center", behavior: "instant" });
        }
      }
    };

    if (!sheetMotion()) {
      finish();
      return;
    }
    dialog.getAnimations().forEach((animation) => animation.cancel());
    const out = dialog.animate(
      [
        { opacity: 1, transform: "none" },
        { opacity: 0, transform: "translate3d(0, 16px, 0)" },
      ],
      { duration: SHEET_MS * 0.6, easing: "cubic-bezier(.4,0,1,1)", fill: "forwards" },
    );
    out.onfinish = () => {
      finish();
      out.cancel();
    };
  }

  function openCase(id, { historyMode = "push" } = {}) {
    const dossier = dossiers.get(id);
    if (!dossier) return;
    if (dialog.open && currentId === id) return;
    if (currentId && currentId !== id) park(dossiers.get(currentId));

    const active = document.activeElement;
    const usable =
      active instanceof HTMLElement && active !== document.body && active !== document.documentElement;
    returnFocus = usable
      ? active
      : section.querySelector(`.project-card[data-project="${id}"] .project-card-open`);

    currentId = id;
    dossier.hidden = false;
    dialog.replaceChildren(dossier);
    const heading = dossier.querySelector(".case-title");
    if (heading?.id) dialog.setAttribute("aria-labelledby", heading.id);
    writeHash(id, historyMode);
    pauseScroll();

    dialog.getAnimations().forEach((animation) => animation.cancel());
    if (!dialog.open) dialog.showModal();
    dialog.tabIndex = -1;
    dialog.scrollTop = 0;
    (heading || dialog).focus({ preventScroll: true });

    if (sheetMotion()) {
      dialog.animate(
        [
          { opacity: 0, transform: "translate3d(0, 24px, 0)" },
          { opacity: 1, transform: "none" },
        ],
        { duration: SHEET_MS, easing: "cubic-bezier(.2,.7,.2,1)" },
      );
    }
  }

  filterButtons.forEach((button, index) => {
    button.addEventListener("click", () => applyFilter(button.dataset.filter));
    button.addEventListener("keydown", (event) => {
      const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
      let next = null;
      if (step) next = filterButtons[(index + step + filterButtons.length) % filterButtons.length];
      else if (event.key === "Home") next = filterButtons[0];
      else if (event.key === "End") next = filterButtons[filterButtons.length - 1];
      if (!next) return;
      event.preventDefault();
      next.focus();
    });
  });

  section.addEventListener("click", (event) => {
    const opener = event.target.closest("[data-case-file]");
    if (opener) {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      openCase(opener.dataset.caseFile, { historyMode: "push" });
      return;
    }
    const resetBtn = event.target.closest(".project-empty-reset");
    if (resetBtn) {
      applyFilter("all");
      return;
    }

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
    const jump = event.target.closest("[data-case-jump]");
    if (jump) {
      event.preventDefault();
      const target = document.querySelector(jump.getAttribute("href"));
      closeCase({
        then: () => {
          history.replaceState(null, "", jump.getAttribute("href"));
          if (target) scrollToTarget(target);
        },
      });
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
      if (!link || link.closest(".case-file") || link.closest(".project-dossier") || link.hasAttribute("data-case-file")) return;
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

  applyFilter("all", { announceChange: false });
  announce();

  stageIn([section.querySelector(".projects-intro"), section.querySelector(".project-toolbar"), ...cards()]);

  const opening = knownSlug(location.hash);
  if (opening) {
    scrollToTarget(section, { immediate: true });
    openCase(opening, { historyMode: "replace" });
  }
}
