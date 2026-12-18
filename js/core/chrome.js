import { whileVisible } from "./quality.js";

const NAV_SECTIONS = ["systems", "experience", "projects", "toolkit", "about", "credentials", "contact"];

function drawer() {
  return document.getElementById("mast-drawer");
}

function toggle() {
  return document.querySelector(".mast-toggle");
}

function navLinks() {
  return [...document.querySelectorAll("[data-nav]")];
}

function focusableInDrawer() {
  const panel = drawer();
  if (!panel || panel.hidden) return [];
  return [toggle(), ...panel.querySelectorAll("a, button")].filter(Boolean);
}

let lockedY = 0;

function lockScroll() {
  lockedY = window.scrollY;
  document.body.style.position = "fixed";
  document.body.style.top = `-${lockedY}px`;
  document.body.style.left = "0";
  document.body.style.right = "0";
}

function unlockScroll() {
  document.body.style.position = "";
  document.body.style.top = "";
  document.body.style.left = "";
  document.body.style.right = "";
  window.scrollTo(0, lockedY);
}

function setNavCurrent(id) {
  for (const link of navLinks()) {
    const on = Boolean(id) && link.dataset.nav === id;
    if (on) link.setAttribute("aria-current", "true");
    else link.removeAttribute("aria-current");
  }
}

function openDrawer() {
  const panel = drawer();
  const button = toggle();
  if (!panel || !button || !panel.hidden) return;
  panel.hidden = false;
  button.setAttribute("aria-expanded", "true");
  lockScroll();
  panel.querySelector("a")?.focus();
}

function closeDrawer(restore = true) {
  const panel = drawer();
  const button = toggle();
  if (!panel || panel.hidden) return;
  const restoreFocus = restore && (panel.contains(document.activeElement) || document.activeElement === button);
  panel.hidden = true;
  button?.setAttribute("aria-expanded", "false");
  unlockScroll();
  if (restoreFocus) button?.focus({ preventScroll: true });
}

function onDrawerKeydown(event) {
  const panel = drawer();
  if (!panel || panel.hidden) return;
  if (event.key === "Escape") {
    event.preventDefault();
    closeDrawer(true);
    return;
  }
  if (event.key !== "Tab") return;
  const nodes = focusableInDrawer();
  if (!nodes.length) return;
  const first = nodes[0];
  const last = nodes[nodes.length - 1];
  const active = document.activeElement;
  if (!nodes.includes(active)) {
    event.preventDefault();
    (event.shiftKey ? last : first).focus();
    return;
  }
  if (event.shiftKey && active === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && active === last) {
    event.preventDefault();
    first.focus();
  }
}

function startClock() {
  const clock = document.querySelector(".mast .clock");
  if (!clock) return;
  const display = new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  });
  const stamp = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  });
  const tick = () => {
    const now = new Date();
    clock.textContent = display.format(now);
    const parts = Object.fromEntries(
      stamp.formatToParts(now).filter((part) => part.type !== "literal").map((part) => [part.type, part.value]),
    );
    clock.dateTime = `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}:${parts.second}+05:30`;
  };
  tick();
  let timer = 0;
  whileVisible(
    () => {
      if (timer) return;
      tick();
      timer = window.setInterval(tick, 1000);
    },
    () => {
      if (!timer) return;
      window.clearInterval(timer);
      timer = 0;
    },
  );
}

function initMastScroll() {
  const mast = document.querySelector(".mast");
  if (!mast) return;
  let lastY = window.scrollY;
  let locked = false;

  const apply = (y) => {
    if (y <= 8) {
      mast.classList.remove("is-away");
      lastY = y;
      return;
    }
    const delta = y - lastY;
    if (delta > 6) mast.classList.add("is-away");
    else if (delta < -6) mast.classList.remove("is-away");
    lastY = y;
  };

  const onScroll = () => {
    if (locked) return;
    locked = true;
    requestAnimationFrame(() => {
      locked = false;
      apply(window.scrollY);
    });
  };

  window.addEventListener("scroll", onScroll, { passive: true });
  apply(window.scrollY);
}

function initActiveSection() {
  const observed = NAV_SECTIONS.map((id) => document.getElementById(id)).filter(Boolean);
  if (!observed.length) return;

  const ratios = new Map();
  const sync = () => {
    const hero = document.getElementById("hero");
    if (hero) {
      const rect = hero.getBoundingClientRect();
      if (rect.top <= window.innerHeight * 0.35 && rect.bottom > window.innerHeight * 0.45) {
        setNavCurrent(null);
        return;
      }
    }
    let best = null;
    let bestRatio = 0;
    for (const section of observed) {
      const ratio = ratios.get(section.id) || 0;
      if (ratio > bestRatio) {
        best = section.id;
        bestRatio = ratio;
      }
    }
    setNavCurrent(best);
  };

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        ratios.set(entry.target.id, entry.isIntersecting ? entry.intersectionRatio : 0);
      }
      sync();
    },
    {
      rootMargin: "-35% 0px -45% 0px",
      threshold: [0, 0.15, 0.3, 0.5, 0.75, 1],
    },
  );

  for (const section of observed) observer.observe(section);
  window.addEventListener("scroll", sync, { passive: true });
  sync();
}

function initProgress() {
  const bar = document.querySelector(".mast-progress");
  if (!bar) return;
  let queued = false;
  const paint = () => {
    queued = false;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const ratio = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    bar.style.setProperty("--progress", ratio.toFixed(4));
  };
  const onScroll = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(paint);
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll, { passive: true });
  paint();
}

function initBackTop() {
  const control = document.querySelector(".back-top");
  if (!control) return;

  const sync = () => {
    const show = window.scrollY > 600;
    if (show) control.removeAttribute("hidden");
    else control.setAttribute("hidden", "");
  };

  window.addEventListener("scroll", sync, { passive: true });
  sync();
}

export function initChrome() {
  startClock();
  initMastScroll();
  initActiveSection();
  initProgress();
  initBackTop();

  const button = toggle();
  const panel = drawer();
  if (!button || !panel) return;

  button.addEventListener("click", () => {
    if (panel.hidden) openDrawer();
    else closeDrawer(true);
  });

  panel.addEventListener("click", (event) => {
    const link = event.target.closest?.("a[href^='#']");
    if (!link) return;
    closeDrawer(false);
  });

  document.addEventListener("keydown", onDrawerKeydown);

  const media = window.matchMedia("(max-width: 1199px)");
  const onBreak = () => {
    if (!media.matches) closeDrawer(false);
  };
  media.addEventListener?.("change", onBreak);
}
