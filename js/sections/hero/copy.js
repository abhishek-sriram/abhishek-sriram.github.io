import { delay } from "../../core/motion.config.js";
import { scrollPace } from "../../core/velocity.js";

const FINE = "(hover: hover) and (pointer: fine)";
const WORD = "hero-title-word";
const TOKEN = "hero-descriptor-token";

function splitTitle(title) {
  if (title.dataset.split === "1") return;
  const track = document.createElement("span");
  track.className = "hero-title-track";
  let index = 0;

  const pushWord = (text, className = WORD) => {
    const trimmed = text.replace(/\s+/g, " ");
    if (!trimmed.trim()) {
      track.append(document.createTextNode(trimmed));
      return;
    }
    const parts = trimmed.split(/(\s+)/);
    for (const part of parts) {
      if (!part) continue;
      if (/^\s+$/.test(part)) {
        track.append(document.createTextNode(part));
        continue;
      }
      const word = document.createElement("span");
      word.className = className;
      word.style.setProperty("--w-i", String(index));
      word.textContent = part;
      track.append(word);
      index += 1;
    }
  };

  for (const node of [...title.childNodes]) {
    if (node.nodeType === Node.TEXT_NODE) {
      pushWord(node.textContent || "");
      continue;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) continue;
    const el = node;
    if (el.tagName === "EM" || el.classList.contains("hero-title-emphasis")) {
      const word = document.createElement("span");
      word.className = `${WORD} is-emphasis`;
      word.style.setProperty("--w-i", String(index));
      const em = document.createElement("em");
      em.className = "hero-title-emphasis";
      em.textContent = el.textContent;
      word.append(em);
      track.append(word);
      index += 1;
      continue;
    }
    pushWord(el.textContent || "");
  }

  title.replaceChildren(track);
  title.dataset.split = "1";
}

function splitDescriptor(descriptor) {
  if (descriptor.dataset.split === "1") return;
  const raw = descriptor.textContent.replace(/\s+/g, " ").trim();
  const parts = raw.split(/\s·\s|\s•\s|·|•/).map((part) => part.trim()).filter(Boolean);
  if (parts.length < 2) return;

  const fragment = document.createDocumentFragment();
  parts.forEach((part, index) => {
    if (index > 0) {
      const sep = document.createElement("span");
      sep.className = "hero-descriptor-sep";
      sep.setAttribute("aria-hidden", "true");
      sep.textContent = " · ";
      fragment.append(sep);
    }
    const token = document.createElement("span");
    token.className = TOKEN;
    token.style.setProperty("--w-i", String(index));
    token.textContent = part;
    fragment.append(token);
  });
  descriptor.replaceChildren(fragment);
  descriptor.dataset.split = "1";
}

function attachCopyMotion(section, title, descriptor) {
  const track = title.querySelector(".hero-title-track") || title;
  const fine = window.matchMedia(FINE);
  let mx = 0;
  let my = 0;
  let tx = 0;
  let ty = 0;
  let frame = 0;

  const onMove = (event) => {
    if (!fine.matches || event.pointerType === "touch") return;
    const rect = section.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    mx = ((event.clientX - rect.left) / rect.width - 0.5) * 18;
    my = ((event.clientY - rect.top) / rect.height - 0.5) * 12;
  };

  const onLeave = () => {
    mx = 0;
    my = 0;
  };

  const tick = () => {
    tx += (mx - tx) * 0.1;
    ty += (my - ty) * 0.1;
    const pace = scrollPace();
    const scrollShift = Math.min(28, Math.max(0, window.scrollY * 0.045));
    const skew = pace * -2.4;
    track.style.transform = `translate3d(${tx.toFixed(2)}px, ${(ty - scrollShift * 0.55).toFixed(2)}px, 0) skewY(${skew.toFixed(2)}deg)`;
    descriptor.style.transform = `translate3d(${(tx * 0.62).toFixed(2)}px, ${(ty * 0.7 - scrollShift * 0.32).toFixed(2)}px, 0)`;
    frame = requestAnimationFrame(tick);
  };

  section.addEventListener("pointermove", onMove);
  section.addEventListener("pointerleave", onLeave);
  frame = requestAnimationFrame(tick);

  return () => {
    cancelAnimationFrame(frame);
    section.removeEventListener("pointermove", onMove);
    section.removeEventListener("pointerleave", onLeave);
  };
}

export function initHeroCopy(section, { reduced }) {
  const title = section.querySelector("#hero-title");
  const descriptor = section.querySelector(".hero-descriptor");
  if (!title || !descriptor) return () => {};

  title.classList.remove("hero-enter");
  descriptor.classList.remove("hero-enter");
  title.removeAttribute("style");
  descriptor.removeAttribute("style");

  if (reduced) {
    title.classList.add("is-in");
    descriptor.classList.add("is-in");
    return () => {};
  }

  splitTitle(title);
  splitDescriptor(descriptor);

  const wordCount = title.querySelectorAll(`.${WORD}`).length;
  descriptor.style.setProperty("--title-words", String(wordCount));

  requestAnimationFrame(() => {
    title.classList.add("is-in");
    window.setTimeout(() => descriptor.classList.add("is-in"), delay.hero * 1000);
  });

  return attachCopyMotion(section, title, descriptor);
}
