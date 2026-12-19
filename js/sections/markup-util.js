/* Phase 7: tiny helpers for the string templates that generate static section markup
   (used by tools/sections-static.mjs at build time; no runtime innerHTML). */
export const esc = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

export const pad2 = (n) => String(n).padStart(2, "0");
