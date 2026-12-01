import { prefersReducedMotion } from "../core/motion.js";
import { focusDestination, scrollToTarget } from "../core/scroll.js";
import { attachTilt } from "../core/tilt.js";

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

function setExpanded(entry, open, { instant = false } = {}) {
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
      return;
    }
    panel.style.transition = "none";
    entry.classList.remove("is-open");
    void panel.offsetHeight;
    panel.style.transition = "";
    entry.classList.add("is-open");
    return;
  }

  panel.inert = true;
  if (reduce) {
    entry.classList.remove("is-open");
    panel.hidden = true;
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
      setExpanded(entry, open);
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
  setExpanded(entry, true, { instant: true });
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
    setExpanded(entry, true);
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
    return;
  }

  const observer = new IntersectionObserver(
    (items) => {
      for (const item of items) {
        if (!item.isIntersecting) continue;
        item.target.classList.add("is-in");
        observer.unobserve(item.target);
      }
    },
    { threshold: 0, rootMargin: "0px 0px -6% 0px" },
  );

  const arm = () => {
    for (const entry of entries) {
      if (entry.classList.contains("is-in")) continue;
      if (revealIfVisible(entry)) observer.unobserve(entry);
      else observer.observe(entry);
    }
  };

  arm();
  requestAnimationFrame(() => requestAnimationFrame(arm));
  window.addEventListener("load", arm, { once: true });
}

function initTilt(section) {
  const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
  if (!fine.matches || prefersReducedMotion()) return;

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
  initTilt(section);
}
