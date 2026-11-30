import { attachCard } from "../core/card3d.js";
import { certificates, education, publication } from "../data/content.js";
import { prefersReducedMotion } from "../core/motion.js";

const FACES = ["paper", "cobalt", "acid", "ink", "paper", "cobalt", "acid"];

function catalog() {
  return [
    {
      kind: "paper",
      kicker: "ICICV 2026",
      title: publication.title,
      authors: publication.authors,
      venue: "ICICV 2026 · IEEE Xplore",
      href: publication.href,
      linkLabel: "DOI",
    },
    ...education.map((item) => ({
      kind: "education",
      kicker: "Education",
      title: item.title,
      authors: item.org,
      venue: `${item.place} · ${item.when}`,
      href: null,
    })),
    ...certificates.map((item) => ({
      kind: "certificate",
      kicker: "Certificate",
      title: item.title,
      authors: item.org,
      venue: null,
      href: item.href,
      linkLabel: "Credential",
    })),
  ];
}

function buildCard(entry, index) {
  const slot = document.createElement("div");
  slot.className = "credential-slot";
  slot.dataset.index = String(index);
  slot.tabIndex = 0;

  const root = document.createElement("div");
  root.className = "credential-card";
  root.dataset.card = "";
  root.dataset.face = FACES[index % FACES.length];
  root.dataset.edge = "ink";

  const front = document.createElement("div");
  front.dataset.cardFront = "";

  const kicker = document.createElement("p");
  kicker.className = "credential-kicker card3d-layer";
  kicker.dataset.depth = "20";
  kicker.textContent = entry.kicker;

  const title = document.createElement("h3");
  title.className = "credential-title card3d-layer";
  title.dataset.depth = "40";
  title.textContent = entry.title;

  front.append(kicker, title);

  if (entry.authors) {
    const authors = document.createElement("p");
    authors.className = "credential-authors card3d-layer";
    authors.dataset.depth = "20";
    authors.textContent = entry.authors;
    front.append(authors);
  }

  if (entry.venue) {
    const venue = document.createElement("p");
    venue.className = "credential-venue";
    venue.textContent = entry.venue;
    front.append(venue);
  }

  const foot = document.createElement("div");
  foot.className = "card3d-face-foot";
  if (entry.href) {
    const link = document.createElement("a");
    link.className = "credential-link";
    link.href = entry.href;
    link.target = "_blank";
    link.rel = "noopener";
    link.dataset.cursor = "Open";
    link.textContent = entry.linkLabel || "Open";
    foot.append(link);
  }
  front.append(foot);

  root.append(front);
  slot.append(root);
  return slot;
}

function layoutFan(slots, active) {
  const count = slots.length;
  const mid = (count - 1) / 2;
  slots.forEach((slot, index) => {
    const offset = index - mid;
    const isFront = index === active;
    slot.classList.toggle("is-front", isFront);
    if (isFront) {
      slot.style.setProperty("--fan-rot", "0deg");
      slot.style.setProperty("--fan-x", "0px");
      slot.style.setProperty("--fan-y", "-1.35rem");
      slot.style.setProperty("--fan-z", "40");
      return;
    }
    slot.style.setProperty("--fan-rot", `${offset * 5.5}deg`);
    slot.style.setProperty("--fan-x", `${offset * 2.6}rem`);
    slot.style.setProperty("--fan-y", `${Math.abs(offset) * 0.35}rem`);
    slot.style.setProperty("--fan-z", String(20 - Math.abs(offset)));
  });
}

function openHref(slot) {
  const link = slot.querySelector(".credential-link");
  if (!link) return false;
  link.click();
  return true;
}

function armFan(fan, slots) {
  let active = Math.floor(slots.length / 2);
  let touchLifted = -1;
  layoutFan(slots, active);

  const lift = (index) => {
    if (index < 0 || index >= slots.length) return;
    active = index;
    layoutFan(slots, active);
  };

  const clear = () => {
    active = Math.floor(slots.length / 2);
    touchLifted = -1;
    layoutFan(slots, active);
  };

  slots.forEach((slot, index) => {
    slot.addEventListener("pointerenter", (event) => {
      if (event.pointerType === "touch") return;
      lift(index);
    });
    slot.addEventListener("focusin", () => lift(index));
    slot.addEventListener("pointerleave", (event) => {
      if (event.pointerType === "touch") return;
      if (slot.contains(document.activeElement)) return;
      if (![...slots].some((node) => node.matches(":hover, :focus-within"))) clear();
    });
    slot.addEventListener("focusout", () => {
      window.requestAnimationFrame(() => {
        if (![...slots].some((node) => node.contains(document.activeElement))) clear();
      });
    });
    slot.addEventListener("pointerup", (event) => {
      if (event.pointerType !== "touch") return;
      if (event.target instanceof Element && event.target.closest("a, button")) return;
      if (touchLifted === index) {
        openHref(slot);
        return;
      }
      touchLifted = index;
      lift(index);
    });
  });

  fan.addEventListener("pointerleave", (event) => {
    if (event.pointerType === "touch") return;
    if (![...slots].some((node) => node.contains(document.activeElement))) clear();
  });
}

export function initCredentials() {
  const section = document.getElementById("credentials");
  const fan = section?.querySelector("[data-credential-fan]");
  if (!section || !fan) return;

  const entries = catalog();
  fan.replaceChildren();
  const slots = entries.map((entry, index) => {
    const slot = buildCard(entry, index);
    fan.append(slot);
    attachCard(slot.querySelector("[data-card]"));
    return slot;
  });

  const useGrid = () => prefersReducedMotion() || window.matchMedia("(max-width: 719px)").matches;

  const syncMode = () => {
    if (useGrid()) {
      fan.classList.add("is-grid");
      slots.forEach((slot) => {
        slot.classList.remove("is-front");
        slot.style.removeProperty("--fan-rot");
        slot.style.removeProperty("--fan-x");
        slot.style.removeProperty("--fan-y");
        slot.style.removeProperty("--fan-z");
      });
      return true;
    }
    fan.classList.remove("is-grid");
    return false;
  };

  if (syncMode()) {
    window.addEventListener("resize", syncMode, { passive: true });
    return;
  }

  armFan(fan, slots);
  window.addEventListener("resize", () => {
    if (syncMode()) return;
    layoutFan(slots, Math.floor(slots.length / 2));
  }, { passive: true });
}
