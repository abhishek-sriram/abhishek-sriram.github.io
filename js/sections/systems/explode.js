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

/* Layered view = the whole board tilts as one plane (edges stay attached because they share it),
   and nodes lift a few pixels by layer. The old per-node spread detached edges from nodes. */
const LAYER_Z = 6;
const SELECT_LIFT = 14;
const STACK_RX = 20;
const STACK_RZ = -4;
const AIM_RX = 0;
const AIM_RY = 0;

const finePointer = window.matchMedia("(pointer: fine)");
const desktopQuery = window.matchMedia("(min-width: 720px)");
const wideQuery = window.matchMedia("(min-width: 1200px)");

export function layerForKind(kind) {
  return LAYER_BY_KIND[kind] ?? 1;
}

/* Layered view is opt-in (a toolbar toggle), never scroll-driven.
   Only offered with room, a fine pointer, full motion and a non-low quality tier. */
export function canExplode() {
  return desktopQuery.matches && wideQuery.matches && !prefersReducedMotion() && qualityTier() !== "low";
}

const LAYER_MS = 600;
const easeOut = (t) => 1 - Math.pow(1 - t, 3);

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
  onCapability,
}) {
  let progress = 0;
  let frame = 0;
  let armed = false;
  let wanted = false;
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
    pivot?.style.removeProperty("--stack-rz");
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
    pivot.style.setProperty("--stack-rz", `${(STACK_RZ * p).toFixed(2)}deg`);
    if (svg) svg.style.setProperty("--edge-fade", (1 - p * 0.08).toFixed(3));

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
      const ox = 0;
      const oy = 0;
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

  function stopTween() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
  }

  function tweenTo(target, done) {
    stopTween();
    const from = progress;
    const start = performance.now();
    const step = (now) => {
      const t = Math.min(1, (now - start) / LAYER_MS);
      paint(from + (target - from) * easeOut(t));
      if (t < 1) frame = requestAnimationFrame(step);
      else {
        frame = 0;
        done?.();
      }
    };
    frame = requestAnimationFrame(step);
  }

  function enable() {
    if (!armed) {
      armed = true;
      setView("explode");
    }
    tweenTo(1);
  }

  function disable({ animate = true } = {}) {
    if (!armed) {
      setView("flat");
      return;
    }
    const finish = () => {
      armed = false;
      clearMotion();
      setView("flat");
    };
    if (animate && progress > 0) tweenTo(0, finish);
    else {
      stopTween();
      finish();
    }
  }

  function setLayered(next) {
    wanted = Boolean(next) && canExplode();
    if (wanted) enable();
    else disable();
    return wanted;
  }

  function syncCapability() {
    if (!canExplode() && armed) disable({ animate: false });
    onCapability?.(canExplode());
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
    paint(progress);
  }

  function onSelect() {
    if (!armed) return;
    paint(progress);
  }

  diagram?.addEventListener("pointermove", onPointerMove);
  diagram?.addEventListener("pointerleave", onPointerLeave);
  finePointer.addEventListener("change", syncCapability);
  desktopQuery.addEventListener("change", syncCapability);
  wideQuery.addEventListener("change", syncCapability);

  syncCapability();

  return {
    refresh,
    onSelect,
    setLayered,
    isLayered: () => wanted,
    isArmed: () => armed,
    progress: () => progress,
    offsets: () => lastOffsets,
    destroy() {
      diagram?.removeEventListener("pointermove", onPointerMove);
      diagram?.removeEventListener("pointerleave", onPointerLeave);
      finePointer.removeEventListener("change", syncCapability);
      desktopQuery.removeEventListener("change", syncCapability);
      wideQuery.removeEventListener("change", syncCapability);
      disable({ animate: false });
    },
  };
}
