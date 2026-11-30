import { paintMotif } from "./motif.js";

export { paintMotif, paintMotifLayer, motifGraph } from "./motif.js";

/** @deprecated Floating plate removed; coverflow cards own the motif. */
export function createPlate() {
  const root = document.createElement("div");
  root.className = "project-plate";
  root.setAttribute("aria-hidden", "true");
  root.hidden = true;
  return {
    root,
    tilt() {},
    paint() {},
  };
}

export function paintCardMotif(svg, title) {
  paintMotif(svg, title);
}
