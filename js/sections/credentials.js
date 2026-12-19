import { copyText, selectText } from "../core/copy.js";
import { lockScroll, trapTab, unlockScroll } from "../core/dialog.js";
import { prefersReducedMotion } from "../core/motion.js";
import { stageIn } from "../core/stageIn.js";

/* Phase 8: the Credentials markup is static (tools/sections-static.mjs). This module adds the
   publication drawer: a native <dialog> on the right (full width on phones), opened from the
   publication card. Esc, the Close button and a backdrop click close it; focus moves to the title
   on open and returns to the card's button on close; page scroll is locked meanwhile.
   In-page links inside the drawer close it first and then follow the link. */
const DRAWER_MS = 520;

export function initCredentials() {
  const section = document.getElementById("credentials");
  const drawer = document.getElementById("publication-drawer");
  if (!section) return;

  stageIn(section.querySelectorAll(".pub-card, .edu-row, .cert-card"));
  if (!drawer) return;

  const opener = section.querySelector(".pub-open");
  const title = drawer.querySelector(".drawer-title");
  const status = drawer.querySelector(".drawer-status");
  const copyBtn = drawer.querySelector(".drawer-copy");
  const doiValue = drawer.querySelector(".drawer-doi-value");
  let returnFocus = null;
  let closing = null;

  const animated = () => !prefersReducedMotion() && typeof drawer.animate === "function";
  const offset = () => (window.matchMedia("(max-width: 719px)").matches ? "0, 32px" : "32px, 0");

  function open() {
    if (drawer.open) return;
    const active = document.activeElement;
    returnFocus = active instanceof HTMLElement && active !== document.body ? active : opener;
    if (status) status.textContent = "";
    lockScroll();
    drawer.showModal();
    drawer.scrollTop = 0;
    title?.focus({ preventScroll: true });
    opener?.setAttribute("aria-expanded", "true");
    if (animated()) {
      drawer.animate(
        [
          { opacity: 0, transform: `translate3d(${offset()}, 0)` },
          { opacity: 1, transform: "none" },
        ],
        { duration: DRAWER_MS, easing: "cubic-bezier(.2,.7,.2,1)" },
      );
    }
  }

  function close({ then = null } = {}) {
    if (!drawer.open || closing) return;
    const finish = () => {
      closing = null;
      drawer.close();
      unlockScroll();
      opener?.setAttribute("aria-expanded", "false");
      const back = returnFocus;
      returnFocus = null;
      // Run the follow-up after this click has finished dispatching, so it starts a clean event.
      if (then) setTimeout(then, 0);
      else back?.focus({ preventScroll: true });
    };
    if (!animated()) {
      finish();
      return;
    }
    drawer.getAnimations().forEach((a) => a.cancel());
    closing = drawer.animate(
      [
        { opacity: 1, transform: "none" },
        { opacity: 0, transform: `translate3d(${offset()}, 0)` },
      ],
      { duration: DRAWER_MS * 0.5, easing: "cubic-bezier(.4,0,1,1)", fill: "forwards" },
    );
    closing.onfinish = () => {
      const anim = closing;
      finish();
      anim.cancel();
    };
  }

  opener?.setAttribute("aria-expanded", "false");
  opener?.addEventListener("click", open);

  drawer.addEventListener("cancel", (event) => {
    event.preventDefault();
    close();
  });
  drawer.addEventListener("keydown", (event) => trapTab(drawer, event));
  drawer.addEventListener("click", (event) => {
    if (event.target === drawer || event.target.closest(".drawer-close")) close();
  });

  /* Window capture runs before the section modules' document listeners, so a link inside the open
     drawer is held until the drawer has closed, then clicked again for its normal handler. */
  window.addEventListener(
    "click",
    (event) => {
      if (!drawer.open || event.button !== 0) return;
      const link = event.target.closest?.(".drawer-dialog a[href^='#']");
      if (!link) return;
      event.preventDefault();
      event.stopPropagation();
      close({ then: () => link.click() });
    },
    true,
  );

  copyBtn?.addEventListener("click", async () => {
    const ok = await copyText(copyBtn.dataset.copy || "");
    if (!status) return;
    status.textContent = "";
    if (ok) {
      requestAnimationFrame(() => {
        status.textContent = "DOI copied";
      });
    } else {
      if (doiValue) selectText(doiValue);
      requestAnimationFrame(() => {
        status.textContent = "Couldn't copy. DOI selected, press Ctrl+C or ⌘C.";
      });
    }
  });
}
