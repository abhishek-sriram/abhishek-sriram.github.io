import { stepSpring } from "../core/spring.js";
import { prefersReducedMotion } from "../core/motion.js";
import { qualityTier } from "../core/quality.js";

/* Must run inside the click gesture. An awaited Clipboard rejection expires it. */
function copyFromField(text) {
  const previous = document.activeElement;
  const field = document.createElement("textarea");
  field.value = text;
  field.setAttribute("readonly", "");
  field.style.position = "fixed";
  field.style.top = "0";
  field.style.left = "0";
  field.style.opacity = "0";
  document.body.append(field);
  field.focus();
  field.select();
  field.setSelectionRange(0, text.length);
  let ok = false;
  try {
    ok = document.execCommand("copy");
  } catch {
    ok = false;
  }
  field.remove();
  if (previous instanceof HTMLElement) previous.focus();
  return ok;
}

function confirmCopy(button, status, message) {
  status.textContent = "";
  requestAnimationFrame(() => {
    status.textContent = message;
  });
  button.setAttribute("aria-label", message === "Copied" ? "Email copied" : "Copy email");
}

function armCopyPress(button) {
  if (prefersReducedMotion() || qualityTier() === "low") return;
  const press = { value: 1, velocity: 0 };
  let target = 1;
  let frame = 0;
  let last = 0;
  let held = false;

  const tick = (now) => {
    const dt = Math.min(0.032, last ? (now - last) / 1000 : 0.016);
    last = now;
    stepSpring(press, target, dt);
    const settled = Math.abs(press.value - target) < 0.0008 && Math.abs(press.velocity) < 0.02;
    if (settled) {
      frame = 0;
      last = 0;
      if (target === 1) {
        press.value = 1;
        press.velocity = 0;
        button.style.removeProperty("--copy-scale");
      } else {
        button.style.setProperty("--copy-scale", press.value.toFixed(4));
      }
      return;
    }
    button.style.setProperty("--copy-scale", press.value.toFixed(4));
    frame = requestAnimationFrame(tick);
  };

  const poke = () => {
    if (!frame) frame = requestAnimationFrame(tick);
  };

  const depress = () => {
    held = true;
    target = 0.92;
    press.velocity -= 1.2;
    poke();
  };

  const release = () => {
    if (!held) return;
    held = false;
    target = 1;
    press.velocity += 0.35;
    poke();
  };

  button.addEventListener("pointerdown", depress);
  button.addEventListener("keydown", (event) => {
    if (event.repeat || (event.key !== "Enter" && event.key !== " ")) return;
    depress();
  });
  window.addEventListener("pointerup", release);
  window.addEventListener("pointercancel", release);
  button.addEventListener("keyup", (event) => {
    if (event.key === "Enter" || event.key === " ") release();
  });
  button.addEventListener("blur", release);
}

export function initContact() {
  const section = document.querySelector(".contact");
  const allowStage =
    section &&
    !prefersReducedMotion() &&
    qualityTier() !== "low" &&
    !window.matchMedia("(max-width: 899px)").matches;
  if (allowStage) {
    const arm = () => {
      import("./contactObject.js")
        .then((mod) => mod.initContactObject(section))
        .catch(() => {});
    };
    if (typeof window.requestIdleCallback === "function") {
      window.requestIdleCallback(arm, { timeout: 4000 });
    } else {
      setTimeout(arm, 1200);
    }
  }

  const button = document.querySelector("[data-copy-email]");
  const status = document.getElementById("copyStatus");
  if (!button || !status) return;

  armCopyPress(button);
  button.addEventListener("click", () => {
    const email = button.getAttribute("data-copy-email") || "";
    if (copyFromField(email)) {
      confirmCopy(button, status, "Copied");
      return;
    }
    if (!navigator.clipboard?.writeText) {
      confirmCopy(button, status, "Copy failed");
      return;
    }
    navigator.clipboard.writeText(email).then(
      () => confirmCopy(button, status, "Copied"),
      () => confirmCopy(button, status, "Copy failed"),
    );
  });
}
