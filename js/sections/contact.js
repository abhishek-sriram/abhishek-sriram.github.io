import { copyText, selectText } from "../core/copy.js";
import { prefersReducedMotion } from "../core/motion.js";
import { qualityTier } from "../core/quality.js";
import { stageIn } from "../core/stageIn.js";
import { visibleLoop } from "../core/visibleLoop.js";
import { START, drawOcta, octaParts } from "./contact/octa.js";

/* Phase 9: Contact on the ink surface. The markup (including the octahedron's first frame) is static.
   This module adds Copy email with polite status feedback, and turns the octahedron slowly while it
   is on screen. Reduced motion and the low quality tier keep the static frame. */
const DRIFT = 0.00011; // rad per ms, about one turn a minute
const SPIN = 0.00018;

function armCopy(section) {
  const button = section.querySelector("[data-copy-email]");
  const status = section.querySelector(".contact-status");
  const address = section.querySelector(".contact-email");
  if (!button || !status) return;
  button.addEventListener("click", async () => {
    const email = button.dataset.copyEmail || "";
    const ok = await copyText(email);
    status.textContent = "";
    if (!ok && address) selectText(address);
    requestAnimationFrame(() => {
      status.textContent = ok ? "Email copied" : "Couldn't copy. Email selected, press Ctrl+C or ⌘C.";
    });
    button.classList.toggle("is-done", ok);
    const label = button.querySelector(".contact-copy-label");
    if (label && ok) {
      label.textContent = "Copied";
      clearTimeout(button._reset);
      button._reset = setTimeout(() => {
        label.textContent = "Copy email";
        button.classList.remove("is-done");
      }, 2400);
    }
  });
}

function armFigure(section) {
  const host = section.querySelector(".contact-figure");
  const svg = host?.querySelector(".oc-svg");
  if (!host || !svg) return null;
  if (prefersReducedMotion() || qualityTier() === "low") return null;

  const parts = octaParts(svg);
  let ay = START.ay;
  let spin = START.spin;
  let t = 0;
  const loop = visibleLoop(host, (dt) => {
    t += dt;
    ay += DRIFT * dt;
    spin += SPIN * dt;
    const ax = START.ax + Math.sin(t * 0.00035) * 0.06;
    drawOcta(parts, ax, ay, spin);
  });
  host.classList.add("is-live");
  loop.start();

  // Settle while the reader is using the card, so the figure never competes with the call to action.
  const card = section.querySelector(".contact-card");
  card?.addEventListener("pointerenter", () => host.classList.add("is-engaged"));
  card?.addEventListener("pointerleave", () => host.classList.remove("is-engaged"));
  card?.addEventListener("focusin", () => host.classList.add("is-engaged"));
  card?.addEventListener("focusout", () => host.classList.remove("is-engaged"));
  return loop;
}

export function initContact() {
  const section = document.getElementById("contact");
  if (!section) return;
  stageIn(section.querySelectorAll(".contact-lede, .contact-card, .contact-elsewhere"));
  armCopy(section);
  globalThis.__contactFigure = armFigure(section);
}
