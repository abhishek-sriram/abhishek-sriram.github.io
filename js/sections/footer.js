import { stageIn } from "../core/stageIn.js";

export function initFooter() {
  const year = document.getElementById("year");
  if (year) year.textContent = String(new Date().getFullYear());

  const footer = document.querySelector(".footer");
  /* The footer sits in the last few pixels of the page, so it can never clear a negative bottom margin. */
  if (footer) stageIn(footer.querySelectorAll(".footer-brand, .footer-links"), { rootMargin: "0px" });
}
