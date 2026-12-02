import { prefersReducedMotion } from "../../core/motion.js";
import { qualityTier } from "../../core/quality.js";

const LAYER_BY_KIND = {
  input: 0,
  model: 1,
  service: 1,
  monitor: 2,
  store: 2,
  output: 3,
};

const LAYER_Z = 52;
const SELECT_LIFT = 34;
const SPREAD = 0.08;
const RISE = 14;
const STACK_RX = -16;
const STACK_RY = 14;
const AIM_RX = 6;
const AIM_RY = 9;

const finePointer = window.matchMedia("(pointer: fine)");
const desktopQuery = window.matchMedia("(min-width: 720px)");

export function layerForKind(kind) {
  return LAYER_BY_KIND[kind] ?? 1;
}

export function canExplode() {
  // Keep the architecture board flat; explode motion fought the edge layout.
  return false;
}

export function initExplode({
  workbench,
  diagram,
  pivot,
  svg,
  getNodes,
  getBoxes,
  getButtons,
  getSelectedId,
  getBoardSize,
  onModeChange,
  onPaint,
}) {
  let progress = 0;
  let trigger = null;
  let armed = false;
  let lastOffsets = new Map();

  function setView(mode) {
    if (!workbench) return;
    const prev = workbench.dataset.view;
    workbench.dataset.view = mode;
    if (prev !== mode) onModeChange?.(mode);
  }

  function clearNodeMotion(button) {
    if (!button) return;
    button.style.removeProperty("--node-ox");
    button.style.removeProperty("--node-oy");
    button.style.removeProperty("--node-z");
    button.style.removeProperty("--node-lift");
    button.style.removeProperty("--node-layer");
  }

  function clearMotion() {
    progress = 0;
    lastOffsets = new Map();
    workbench?.style.removeProperty("--explode");
    pivot?.style.removeProperty("--stack-rx");
    pivot?.style.removeProperty("--stack-ry");
    pivot?.style.removeProperty("--aim-rx");
    pivot?.style.removeProperty("--aim-ry");
    svg?.style.removeProperty("--edge-fade");
    getButtons().forEach((button) => clearNodeMotion(button));
    onPaint?.(0, lastOffsets);
  }

  function paint(p = progress) {
    progress = p;
    if (!armed || !workbench || !pivot) return;

    workbench.style.setProperty("--explode", p.toFixed(4));
    pivot.style.setProperty("--stack-rx", `${(STACK_RX * p).toFixed(2)}deg`);
    pivot.style.setProperty("--stack-ry", `${(STACK_RY * p).toFixed(2)}deg`);
    if (svg) svg.style.setProperty("--edge-fade", (1 - p * 0.08).toFixed(3));

    const board = getBoardSize();
    const boardCx = (board?.w || 0) / 2;
    const boardCy = (board?.h || 0) / 2;
    const selected = getSelectedId();
    const boxes = getBoxes();
    const buttons = getButtons();
    const offsets = new Map();

    getNodes().forEach((node) => {
      const button = buttons.get(node.id);
      const box = boxes.get(node.id);
      if (!button || !box) return;
      const layer = layerForKind(node.kind);
      const z = layer * LAYER_Z * p;
      const lift = node.id === selected ? SELECT_LIFT * p : 0;
      const ox = (box.cx - boardCx) * SPREAD * p * (layer + 1);
      const oy = (box.cy - boardCy) * SPREAD * 0.7 * p * (layer + 1) - layer * RISE * p;
      offsets.set(node.id, { ox, oy, z, lift, layer });
      button.dataset.layer = String(layer);
      button.style.setProperty("--node-layer", String(layer));
      button.style.setProperty("--node-ox", `${ox.toFixed(2)}px`);
      button.style.setProperty("--node-oy", `${oy.toFixed(2)}px`);
      button.style.setProperty("--node-z", `${z.toFixed(2)}px`);
      button.style.setProperty("--node-lift", `${lift.toFixed(2)}px`);
    });

    lastOffsets = offsets;
    onPaint?.(p, offsets);
  }

  function killTrigger() {
    trigger?.kill();
    trigger = null;
  }

  function armScrub() {
    killTrigger();
    if (!armed || !diagram) return;
    const gsap = window.gsap;
    const ScrollTrigger = window.ScrollTrigger;
    gsap.registerPlugin(ScrollTrigger);
    trigger = ScrollTrigger.create({
      trigger: diagram,
      start: "top 78%",
      end: "top 32%",
      scrub: true,
      onRefresh(self) {
        paint(self.progress);
      },
      onUpdate(self) {
        paint(self.progress);
      },
    });
    paint(trigger.progress);
  }

  function enable() {
    if (armed) {
      paint(progress);
      return;
    }
    armed = true;
    setView("explode");
    armScrub();
  }

  function disable() {
    if (!armed && workbench?.dataset.view === "flat") return;
    armed = false;
    killTrigger();
    clearMotion();
    setView("flat");
  }

  function syncCapability() {
    if (canExplode()) enable();
    else disable();
  }

  function onPointerMove(event) {
    if (!armed || progress < 0.15 || !diagram || !pivot) return;
    if (event.pointerType && event.pointerType !== "mouse") return;
    const rect = diagram.getBoundingClientRect();
    if (rect.width < 2 || rect.height < 2) return;
    const nx = (event.clientX - rect.left) / rect.width - 0.5;
    const ny = (event.clientY - rect.top) / rect.height - 0.5;
    const strength = progress;
    pivot.style.setProperty("--aim-rx", `${(-ny * AIM_RX * strength).toFixed(2)}deg`);
    pivot.style.setProperty("--aim-ry", `${(nx * AIM_RY * strength).toFixed(2)}deg`);
  }

  function onPointerLeave() {
    if (!pivot) return;
    pivot.style.setProperty("--aim-rx", "0deg");
    pivot.style.setProperty("--aim-ry", "0deg");
  }

  function refresh() {
    if (!armed) {
      setView("flat");
      return;
    }
    setView("explode");
    armScrub();
    paint(progress);
    window.ScrollTrigger?.refresh();
  }

  function onSelect() {
    if (!armed) return;
    paint(progress);
  }

  diagram?.addEventListener("pointermove", onPointerMove);
  diagram?.addEventListener("pointerleave", onPointerLeave);
  finePointer.addEventListener("change", syncCapability);
  desktopQuery.addEventListener("change", syncCapability);

  syncCapability();

  return {
    refresh,
    onSelect,
    isArmed: () => armed,
    progress: () => progress,
    offsets: () => lastOffsets,
    destroy() {
      diagram?.removeEventListener("pointermove", onPointerMove);
      diagram?.removeEventListener("pointerleave", onPointerLeave);
      finePointer.removeEventListener("change", syncCapability);
      desktopQuery.removeEventListener("change", syncCapability);
      disable();
    },
  };
}
