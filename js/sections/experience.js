import { delay } from "../core/motion.config.js";
import { prefersReducedMotion } from "../core/motion.js";
import { focusDestination, scrollToTarget } from "../core/scroll.js";
import { stageIn } from "../core/stageIn.js";
import { attachTilt } from "../core/tilt.js";

const SLAB_NEAR = 18;
const SLAB_FAR = -22;
const SLAB_STEP = 8;
const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");

function parseExperienceHash(hash) {
  if (!hash || hash === "#") return null;
  let raw = hash.slice(1);
  try {
    raw = decodeURIComponent(raw);
  } catch {
    return null;
  }
  const slash = /^experience\/([A-Za-z][\w-]*)$/.exec(raw);
  if (slash) return slash[1];
  const legacy = /^experience-([A-Za-z][\w-]*)$/.exec(raw);
  return legacy ? legacy[1] : null;
}

function canSlab() {
  return finePointer.matches && !prefersReducedMotion();
}

function paintSlabs(section) {
  const entries = [...section.querySelectorAll(".role-entry[data-role]")];
  if (!entries.length) return;

  if (!canSlab()) {
    section.removeAttribute("data-slabs");
    entries.forEach((entry) => {
      const card = entry.querySelector(".role-card");
      if (!card) return;
      card.style.removeProperty("--slab-z");
      card.style.removeProperty("--slab-scale");
      entry.style.removeProperty("--enter-delay");
    });
    return;
  }

  section.setAttribute("data-slabs", "on");
  const openIndex = entries.findIndex((entry) => entry.classList.contains("is-open"));

  entries.forEach((entry, index) => {
    const card = entry.querySelector(".role-card");
    if (!card) return;
    entry.style.setProperty("--enter-delay", `${(index * delay.group).toFixed(3)}s`);

    if (!entry.classList.contains("is-in")) {
      card.style.setProperty("--slab-z", `${(-Math.min(index, 3) * SLAB_STEP).toFixed(1)}px`);
      card.style.setProperty("--slab-scale", "0.985");
      return;
    }

    if (openIndex >= 0) {
      const delta = Math.abs(index - openIndex);
      if (delta === 0) {
        card.style.setProperty("--slab-z", `${SLAB_NEAR}px`);
        card.style.setProperty("--slab-scale", "1");
      } else {
        card.style.setProperty("--slab-z", `${(SLAB_FAR - (delta - 1) * SLAB_STEP).toFixed(1)}px`);
        card.style.setProperty("--slab-scale", `${Math.max(0.94, 1 - delta * 0.02).toFixed(3)}`);
      }
      return;
    }

    card.style.setProperty("--slab-z", `${(-Math.min(index, 3) * SLAB_STEP).toFixed(1)}px`);
    card.style.setProperty("--slab-scale", "1");
  });
}

function setExpanded(entry, open, { instant = false, section = null } = {}) {
  const toggle = entry.querySelector(".role-toggle");
  const panel = entry.querySelector(".role-reveal");
  if (!toggle || !panel) return;

  const reduce = instant || prefersReducedMotion();
  toggle.setAttribute("aria-expanded", open ? "true" : "false");

  if (open) {
    panel.hidden = false;
    panel.inert = false;
    if (reduce) {
      entry.classList.add("is-open");
      if (section) paintSlabs(section);
      return;
    }
    panel.style.transition = "none";
    entry.classList.remove("is-open");
    void panel.offsetHeight;
    panel.style.transition = "";
    entry.classList.add("is-open");
    if (section) paintSlabs(section);
    return;
  }

  panel.inert = true;
  if (reduce) {
    entry.classList.remove("is-open");
    panel.hidden = true;
    if (section) paintSlabs(section);
    return;
  }

  const finish = (event) => {
    if (event && event.target !== panel) return;
    if (event && event.propertyName && event.propertyName !== "grid-template-rows") return;
    panel.removeEventListener("transitionend", finish);
    if (toggle.getAttribute("aria-expanded") === "false") panel.hidden = true;
  };

  panel.addEventListener("transitionend", finish);
  entry.classList.remove("is-open");
  if (section) paintSlabs(section);
  window.setTimeout(() => {
    if (toggle.getAttribute("aria-expanded") === "false" && !panel.hidden) {
      panel.hidden = true;
      panel.removeEventListener("transitionend", finish);
    }
  }, 700);
}

function initExpanders(section) {
  for (const entry of section.querySelectorAll(".role-entry[data-role]")) {
    const toggle = entry.querySelector(".role-toggle");
    if (!toggle) continue;
    toggle.addEventListener("click", () => {
      const open = toggle.getAttribute("aria-expanded") !== "true";
      setExpanded(entry, open, { section });
      const id = entry.dataset.role;
      const next = open ? `#experience/${id}` : "#experience";
      if (location.hash !== next) history.pushState(null, "", next);
    });
  }
}

function openFromHash(section) {
  const id = parseExperienceHash(location.hash);
  if (!id) return null;
  const entry = section.querySelector(`.role-entry[data-role="${id}"]`);
  if (!entry) return null;
  setExpanded(entry, true, { instant: true, section });
  return entry.querySelector(".role-card") || entry;
}

function initHash(section) {
  const apply = ({ scroll = false } = {}) => {
    const target = openFromHash(section);
    if (!target) return;
    if (scroll) {
      scrollToTarget(target, { immediate: prefersReducedMotion() });
      focusDestination(target.querySelector(".role-toggle") || target);
    }
  };

  apply({ scroll: Boolean(parseExperienceHash(location.hash)) });
  window.addEventListener("popstate", () => apply({ scroll: true }));

  document.addEventListener("click", (event) => {
    if (event.defaultPrevented || event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest?.("a[href^='#experience/']");
    if (!link) return;
    const href = link.getAttribute("href");
    const id = parseExperienceHash(href);
    if (!id) return;
    const entry = section.querySelector(`.role-entry[data-role="${id}"]`);
    if (!entry) return;
    event.preventDefault();
    if (location.hash !== href) history.pushState(null, "", href);
    setExpanded(entry, true, { section });
    const card = entry.querySelector(".role-card") || entry;
    scrollToTarget(card, { immediate: prefersReducedMotion() });
    focusDestination(entry.querySelector(".role-toggle") || card);
  });
}

function revealIfVisible(entry) {
  const rect = entry.getBoundingClientRect();
  const viewBottom = window.innerHeight * 0.94;
  if (rect.top < viewBottom && rect.bottom > 0) {
    entry.classList.add("is-in");
    return true;
  }
  return false;
}

function initEntrances(section) {
  const entries = [...section.querySelectorAll(".role-entry[data-enter]")];
  if (!entries.length) return;

  if (prefersReducedMotion()) {
    entries.forEach((entry) => entry.classList.add("is-in"));
    paintSlabs(section);
    return;
  }

  const observer = new IntersectionObserver(
    (items) => {
      for (const item of items) {
        if (!item.isIntersecting) continue;
        item.target.classList.add("is-in");
        observer.unobserve(item.target);
        paintSlabs(section);
      }
    },
    { threshold: 0, rootMargin: "0px 0px -6% 0px" },
  );

  const arm = () => {
    for (const entry of entries) {
      if (entry.classList.contains("is-in")) continue;
      if (revealIfVisible(entry)) {
        observer.unobserve(entry);
        paintSlabs(section);
      } else observer.observe(entry);
    }
  };

  arm();
  requestAnimationFrame(() => requestAnimationFrame(arm));
  window.addEventListener("load", arm, { once: true });
}

function initCurrentPulse(section) {
  if (prefersReducedMotion()) return;
  const node = section.querySelector(".role-node.is-current");
  if (!node) return;
  const entry = node.closest(".role-entry");
  const run = () => node.classList.add("is-pulse");
  if (entry?.classList.contains("is-in")) {
    requestAnimationFrame(run);
    return;
  }
  const observer = new IntersectionObserver((items) => {
    for (const item of items) {
      if (!item.isIntersecting) continue;
      observer.disconnect();
      run();
    }
  }, { threshold: 0.4 });
  observer.observe(node);
}

function initTilt(section) {
  if (!finePointer.matches || prefersReducedMotion()) return;

  for (const card of section.querySelectorAll(".role-card")) {
    const entry = card.closest(".role-entry");
    attachTilt(card, {
      max: 10,
      shadowBase: 4,
      shadowReach: 6,
      xVar: "--role-tilt-x",
      yVar: "--role-tilt-y",
      pause: () => entry?.classList.contains("is-open"),
    });
  }
}

export function initExperience() {
  const section = document.querySelector(".experience");
  if (!section) return;

  initExpanders(section);
  initHash(section);
  initEntrances(section);
  initCurrentPulse(section);
  initTilt(section);
  paintSlabs(section);
  stageIn(section.querySelectorAll(".experience-intro, .experience-group-title"));
  finePointer.addEventListener("change", () => paintSlabs(section));
}
