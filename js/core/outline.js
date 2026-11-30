export function initOutline() {
  for (const node of document.querySelectorAll(".is-outline")) {
    node.classList.remove("is-outline");
    node.style.removeProperty("--fill");
  }
}
