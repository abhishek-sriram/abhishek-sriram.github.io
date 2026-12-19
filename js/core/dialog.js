/* Phase 8: helpers shared by the native <dialog> components (the Projects case file and the
   publication drawer): page scroll lock while a dialog is open, and a Tab loop that keeps focus
   inside the dialog. showModal() already makes the rest of the page inert; the loop only stops
   focus escaping to the browser chrome. */
let lockedY = 0;
let held = false;

export function lockScroll() {
  if (held) return;
  held = true;
  lockedY = window.scrollY;
  const body = document.body.style;
  body.position = "fixed";
  body.top = `-${lockedY}px`;
  body.left = "0";
  body.right = "0";
}

export function unlockScroll() {
  if (!held) return;
  held = false;
  const body = document.body.style;
  body.position = "";
  body.top = "";
  body.left = "";
  body.right = "";
  window.scrollTo({ top: lockedY, left: 0, behavior: "instant" });
}

export function trapTab(dialog, event) {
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
}
