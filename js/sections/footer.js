import { stageIn } from "../core/stageIn.js";

export function initFooter() {
  const year = document.getElementById("year");
  if (year) year.textContent = String(new Date().getFullYear());

  const footer = document.querySelector(".footer");
  if (footer) stageIn(footer.querySelectorAll(".footer-brand, .footer-links"));
}
