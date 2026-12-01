import { prefersReducedMotion } from "../core/motion.js";
import { duration, ease } from "../core/motion.config.js";
import { stageIn } from "../core/stageIn.js";

function pair(value) {
  const [x, y] = String(value || "").split(",").map(Number);
  return { x: Number.isFinite(x) ? x : 0, y: Number.isFinite(y) ? y : 0 };
}

function moveDot(dot, x, y) {
  dot.setAttribute("cx", x);
  dot.setAttribute("cy", y);
}

const tweens = new WeakMap();

function kill(item) {
  tweens.get(item)?.kill?.();
  tweens.delete(item);
}

function finishRetrieval(dots) {
  dots.forEach((dot) => {
    const end = pair(dot.dataset.end);
    moveDot(dot, end.x, end.y);
  });
}

function playRetrieval(svg, item, reduced) {
  const dots = [...svg.querySelectorAll(".retrieval-dot")];
  if (!dots.length) return;
  kill(item);
  if (reduced || !window.gsap) {
    finishRetrieval(dots);
    return;
  }
  const timeline = window.gsap.timeline({ defaults: { overwrite: true } });
  dots.forEach((dot, index) => {
    const start = pair(dot.dataset.start);
    const end = pair(dot.dataset.end);
    moveDot(dot, start.x, start.y);
    timeline.fromTo(
      dot,
      { attr: { cx: start.x, cy: start.y } },
      {
        attr: { cx: end.x, cy: end.y },
        duration: duration.reveal * 0.75,
        ease: ease.settle,
      },
      index * 0.045,
    );
  });
  tweens.set(item, timeline);
}

function playLatency(svg, item, reduced) {
  const path = svg.querySelector(".latency-line");
  const pulse = svg.querySelector(".latency-pulse");
  if (!path || !pulse) return;
  kill(item);
  const length = path.getTotalLength();
  const place = (distance) => {
    const point = path.getPointAtLength(Math.max(0, Math.min(length, distance)));
    moveDot(pulse, point.x, point.y);
  };
  if (reduced || !window.gsap || !length) {
    place(length);
    return;
  }
  const proxy = { distance: 0 };
  place(0);
  const timeline = window.gsap.fromTo(
    proxy,
    { distance: 0 },
    {
      distance: length,
      duration: duration.latency,
      ease: ease.none,
      onUpdate: () => place(proxy.distance),
    },
  );
  tweens.set(item, timeline);
}

function playSpark(svg, item, reduced) {
  const path = svg.querySelector(".observability-line");
  const mark = svg.querySelector(".observability-mark");
  if (!path) return;
  kill(item);
  const length = path.getTotalLength();
  const end = path.getPointAtLength(length || 0);
  if (mark) {
    moveDot(mark, end.x, end.y);
    mark.style.opacity = reduced || !length ? "1" : "0";
  }
  if (reduced || !window.gsap || !length) {
    path.style.strokeDasharray = "none";
    path.style.strokeDashoffset = "0";
    if (mark) mark.style.opacity = "1";
    return;
  }
  path.style.strokeDasharray = `${length}`;
  const timeline = window.gsap.timeline();
  timeline.fromTo(
    path,
    { strokeDashoffset: length },
    {
      strokeDashoffset: 0,
      duration: duration.reveal,
      ease: ease.settle,
    },
  );
  if (mark) {
    timeline.to(mark, { opacity: 1, duration: duration.ui, ease: ease.snap }, duration.reveal * 0.85);
  }
  tweens.set(item, timeline);
}

function playPrivacy(svg, item, reduced) {
  const bound = svg.querySelector(".privacy-bound");
  const dots = [...svg.querySelectorAll(".privacy-dot")];
  if (!bound || !dots.length) return;
  kill(item);
  if (reduced || !window.gsap) return;

  const x0 = Number(bound.getAttribute("x")) || 18;
  const y0 = Number(bound.getAttribute("y")) || 12;
  const w = Number(bound.getAttribute("width")) || 60;
  const h = Number(bound.getAttribute("height")) || 40;
  const minX = x0 + 2;
  const maxX = x0 + w - 2;
  const minY = y0 + 2;
  const maxY = y0 + h - 2;

  const states = dots.map((dot) => ({
    el: dot,
    x: Number(dot.getAttribute("cx")) || 40,
    y: Number(dot.getAttribute("cy")) || 30,
    vx: Number(dot.dataset.vx) || 12,
    vy: Number(dot.dataset.vy) || 10,
  }));

  const proxy = { t: 0 };
  const timeline = window.gsap.to(proxy, {
    t: 1,
    duration: duration.reveal * 1.6,
    ease: ease.none,
    onUpdate() {
      const dt = 0.016;
      for (const state of states) {
        state.x += state.vx * dt;
        state.y += state.vy * dt;
        if (state.x <= minX || state.x >= maxX) {
          state.vx *= -1;
          state.x = Math.min(maxX, Math.max(minX, state.x));
        }
        if (state.y <= minY || state.y >= maxY) {
          state.vy *= -1;
          state.y = Math.min(maxY, Math.max(minY, state.y));
        }
        moveDot(state.el, state.x, state.y);
      }
    },
  });
  tweens.set(item, timeline);
}

function play(item, reduced) {
  const svg = item.querySelector(".principle-mark");
  if (!svg) return;
  const kind = item.dataset.principle;
  if (kind === "retrieval") playRetrieval(svg, item, reduced);
  else if (kind === "latency") playLatency(svg, item, reduced);
  else if (kind === "observability") playSpark(svg, item, reduced);
  else if (kind === "privacy") playPrivacy(svg, item, reduced);
}

function armPrinciples(section, reduced) {
  const items = [...section.querySelectorAll(".principle")];
  if (!items.length) return;

  if (reduced) {
    items.forEach((item) => play(item, true));
    return;
  }

  const seen = new WeakSet();
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting || seen.has(entry.target)) continue;
        seen.add(entry.target);
        play(entry.target, false);
      }
    },
    { threshold: 0.45 },
  );

  items.forEach((item) => {
    observer.observe(item);
    item.addEventListener("pointerenter", (event) => {
      if (event.pointerType === "touch") return;
      play(item, false);
    });
    item.addEventListener("focusin", () => play(item, false));
  });
}

export function initAbout() {
  const section = document.getElementById("about");
  if (!section) return;
  armPrinciples(section, prefersReducedMotion());
  stageIn(
    section.querySelectorAll(
      ".about-intro, .about-interests, .about-focus, .about-fact, .about-journey-title, .about-milestone, .about-optimise",
    ),
  );
}
