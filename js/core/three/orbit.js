import { Vec3 } from "../../../vendor/ogl.mjs";

const PITCH_MIN = -1.05;
const PITCH_MAX = 1.05;

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

/* Mouse drag only. Wheel and touch keep scrolling the page. */
export function dragOrbit(el, camera, { radius = 4.2, yaw = 0.6, pitch = 0.28 } = {}) {
  const focus = new Vec3(0, 0, 0);
  let spin = yaw;
  let tilt = pitch;
  let velYaw = 0;
  let velPitch = 0;
  let dragging = false;
  let lastX = 0;
  let lastY = 0;
  let lastAt = 0;
  const abort = new AbortController();
  const signal = abort.signal;

  function place() {
    const cp = Math.cos(tilt);
    camera.position.set(Math.sin(spin) * cp * radius, Math.sin(tilt) * radius, Math.cos(spin) * cp * radius);
    camera.lookAt(focus);
  }

  el.addEventListener("pointerdown", (event) => {
    if (event.pointerType !== "mouse" || event.button !== 0) return;
    if (event.target instanceof Element && event.target.closest("a, button, input, textarea, select, label")) return;
    dragging = true;
    lastX = event.clientX;
    lastY = event.clientY;
    lastAt = performance.now();
    velYaw = 0;
    velPitch = 0;
  }, { signal, passive: true });

  window.addEventListener("pointermove", (event) => {
    if (!dragging || event.pointerType !== "mouse") return;
    const now = performance.now();
    const dt = Math.max(1, now - lastAt);
    const dyaw = (event.clientX - lastX) * 0.005;
    const dpitch = (event.clientY - lastY) * 0.004;
    spin += dyaw;
    tilt = clamp(tilt + dpitch, PITCH_MIN, PITCH_MAX);
    velYaw = dyaw / dt;
    velPitch = dpitch / dt;
    lastX = event.clientX;
    lastY = event.clientY;
    lastAt = now;
  }, { signal, passive: true });

  function release(event) {
    if (event.pointerType !== "mouse") return;
    dragging = false;
  }

  window.addEventListener("pointerup", release, { signal, passive: true });
  window.addEventListener("pointercancel", release, { signal, passive: true });

  place();

  return {
    update(dt) {
      if (!dragging) {
        spin += velYaw * dt;
        tilt = clamp(tilt + velPitch * dt, PITCH_MIN, PITCH_MAX);
        const decay = Math.exp(-dt / 420);
        velYaw *= decay;
        velPitch *= decay;
        if (Math.abs(velYaw) < 1e-6) velYaw = 0;
        if (Math.abs(velPitch) < 1e-6) velPitch = 0;
      }
      place();
    },
    dispose() {
      abort.abort();
    },
  };
}
