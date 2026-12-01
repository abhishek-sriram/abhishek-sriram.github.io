import { prefersReducedMotion } from "./motion.js";

export function stageIn(nodes, { rootMargin = "0px 0px -8% 0px", once = true } = {}) {
  const list = [...nodes].filter(Boolean);
  if (!list.length) return () => {};

  list.forEach((node, index) => {
    node.setAttribute("data-stage", "");
    node.style.setProperty("--stage-i", String(index));
  });

  if (prefersReducedMotion()) {
    list.forEach((node) => node.classList.add("is-in"));
    return () => {};
  }

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add("is-in");
        if (once) observer.unobserve(entry.target);
      }
    },
    { threshold: 0.12, rootMargin },
  );

  for (const node of list) {
    const rect = node.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.92 && rect.bottom > 0) {
      node.classList.add("is-in");
      continue;
    }
    observer.observe(node);
  }

  return () => observer.disconnect();
}
