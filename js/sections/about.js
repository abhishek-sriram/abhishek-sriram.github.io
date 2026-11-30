import { onArrive } from "../core/arrive.js";
import { duration, ease } from "../core/motion.config.js";
import { prefersReducedMotion } from "../core/motion.js";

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

function playRetrieval(svg, item) {
  const gsap = window.gsap;
  const dots = [...svg.querySelectorAll(".retrieval-dot")];
  if (!dots.length) return;
  kill(item);
  if (!gsap) {
    dots.forEach((dot) => {
      const end = pair(dot.dataset.end);
      moveDot(dot, end.x, end.y);
    });
    return;
  }
  const timeline = gsap.timeline({ defaults: { overwrite: true } });
  dots.forEach((dot, index) => {
    const start = pair(dot.dataset.start);
    const end = pair(dot.dataset.end);
    moveDot(dot, start.x, start.y);
    timeline.fromTo(
      dot,
      { attr: { cx: start.x, cy: start.y } },
      {
        attr: { cx: end.x, cy: end.y },
        duration: duration.reveal * 0.7,
        ease: ease.settle,
      },
      index * 0.04,
    );
    timeline.to(
      dot,
      {
        attr: { cx: start.x, cy: start.y },
        duration: duration.reveal * 0.55,
        ease: ease.glide,
      },
      duration.reveal * 0.85,
    );
  });
  tweens.set(item, timeline);
}

function playLatency(svg, item) {
  const path = svg.querySelector(".latency-line");
  const pulse = svg.querySelector(".latency-pulse");
  const hand = svg.querySelector(".latency-hand");
  const gsap = window.gsap;
  if (!path || !pulse) return;
  kill(item);
  const length = path.getTotalLength();
  const place = (distance) => {
    const point = path.getPointAtLength(Math.max(0, Math.min(length, distance)));
    moveDot(pulse, point.x, point.y);
  };
  if (!gsap || !length) {
    place(length);
    return;
  }
  const proxy = { distance: 0, angle: -90 };
  place(0);
  const timeline = gsap.timeline();
  timeline.fromTo(
    proxy,
    { distance: 0 },
    {
      distance: length,
      duration: duration.latency,
      ease: ease.none,
      onUpdate: () => place(proxy.distance),
    },
    0,
  );
  if (hand) {
    timeline.fromTo(
      proxy,
      { angle: -90 },
      {
        angle: 270,
        duration: duration.latency,
        ease: ease.none,
        onUpdate: () => {
          const rad = (proxy.angle * Math.PI) / 180;
          const x = 78 + Math.cos(rad) * 6;
          const y = 16 + Math.sin(rad) * 6;
          hand.setAttribute("d", `M78 16L${x.toFixed(2)} ${y.toFixed(2)}`);
        },
      },
      0,
    );
  }
  tweens.set(item, timeline);
}

function playSpark(svg, item) {
  const path = svg.querySelector(".observability-line");
  const mark = svg.querySelector(".observability-mark");
  const gsap = window.gsap;
  if (!path) return;
  kill(item);
  const length = path.getTotalLength();
  const end = path.getPointAtLength(length);
  if (mark) {
    moveDot(mark, end.x, end.y);
    mark.style.opacity = "0";
  }
  if (!gsap || !length) {
    path.style.strokeDashoffset = "0";
    if (mark) mark.style.opacity = "1";
    return;
  }
  path.style.strokeDasharray = `${length}`;
  const timeline = gsap.timeline();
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

function playPrivacy(svg, item) {
  const gsap = window.gsap;
  const bound = svg.querySelector(".privacy-bound");
  const dots = [...svg.querySelectorAll(".privacy-dot")];
  if (!bound || !dots.length) return;
  kill(item);
  const x0 = Number(bound.getAttribute("x")) || 18;
  const y0 = Number(bound.getAttribute("y")) || 12;
  const w = Number(bound.getAttribute("width")) || 60;
  const h = Number(bound.getAttribute("height")) || 40;
  const minX = x0 + 2;
  const maxX = x0 + w - 2;
  const minY = y0 + 2;
  const maxY = y0 + h - 2;

  if (!gsap) return;

  const states = dots.map((dot) => ({
    el: dot,
    x: Number(dot.getAttribute("cx")) || 40,
    y: Number(dot.getAttribute("cy")) || 30,
    vx: Number(dot.dataset.vx) || 12,
    vy: Number(dot.dataset.vy) || 10,
  }));

  const proxy = { t: 0 };
  const timeline = gsap.to(proxy, {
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

function play(item) {
  const svg = item.querySelector(".principle-mark");
  if (!svg) return;
  const kind = item.dataset.principle;
  if (kind === "retrieval") playRetrieval(svg, item);
  else if (kind === "latency") playLatency(svg, item);
  else if (kind === "observability") playSpark(svg, item);
  else if (kind === "privacy") playPrivacy(svg, item);
}

function armLede(section, reduced) {
  const lede = section.querySelector(".about-lede");
  if (!lede || lede.dataset.scrubbed === "1") return;
  lede.dataset.scrubbed = "1";
  const text = lede.textContent;
  const chunks = text.match(/\S+\s*/g) || [text];
  lede.replaceChildren();
  const words = chunks.map((chunk) => {
    const span = document.createElement("span");
    span.className = "lede-word";
    span.textContent = chunk;
    lede.append(span);
    return span;
  });
  if (reduced || !window.gsap || !window.ScrollTrigger) return;

  const gsap = window.gsap;
  const ScrollTrigger = window.ScrollTrigger;
  gsap.registerPlugin(ScrollTrigger);
  gsap.set(words, { opacity: 0.62 });
  ScrollTrigger.create({
    trigger: lede,
    start: "top 80%",
    end: "bottom 45%",
    scrub: true,
    onUpdate(self) {
      const progress = self.progress;
      const count = words.length;
      words.forEach((word, index) => {
        const edge = (index + 1) / count;
        const local = Math.min(1, Math.max(0, (progress - (edge - 1 / count)) / (1 / count)));
        word.style.opacity = String(0.62 + local * 0.38);
      });
    },
  });
}

function armPrinciples(section, reduced) {
  const items = [...section.querySelectorAll(".principle")];
  if (!items.length) return;

  if (reduced) {
    items.forEach((item) => play(item));
    return;
  }

  const seen = new WeakSet();
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting || seen.has(entry.target)) continue;
        seen.add(entry.target);
        play(entry.target);
      }
    },
    { threshold: 0.45 },
  );

  items.forEach((item) => {
    observer.observe(item);
    item.addEventListener("pointerenter", (event) => {
      if (event.pointerType === "touch") return;
      play(item);
    });
    item.addEventListener("focusin", () => play(item));
  });
}

export function initAbout() {
  const section = document.getElementById("about");
  if (!section) return;
  const reduced = prefersReducedMotion();
  armLede(section, reduced);
  armPrinciples(section, reduced);
  if (!reduced) {
    onArrive(section, "top 78%", () => {
      section.querySelectorAll(".principle").forEach((item, index) => {
        window.setTimeout(() => play(item), index * 90);
      });
    });
  }
}
