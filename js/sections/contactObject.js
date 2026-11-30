import { Camera, Mesh, Transform } from "../../vendor/ogl.mjs";
import { mountStage, register, stage } from "../core/stage.js";
import { prefersReducedMotion } from "../core/motion.js";
import { qualityTier } from "../core/quality.js";
import { stepSpring } from "../core/spring.js";
import { pointerNdc } from "../core/three/pointer.js";
import { icosphere } from "../core/three/solids.js";
import { toonMaterial } from "../core/three/toon.js";

function tokenColor(name) {
  const raw = getComputedStyle(document.documentElement).getPropertyValue(`--${name}`).trim();
  const hex = raw.startsWith("#") ? raw.slice(1) : "";
  const bits = Number.parseInt(hex, 16);
  if (!Number.isFinite(bits)) return [0.04, 0.043, 0.059];
  return [((bits >> 16) & 255) / 255, ((bits >> 8) & 255) / 255, (bits & 255) / 255];
}

function channel(value = 0) {
  return { value, velocity: 0 };
}

export function initContactObject(section) {
  const host = section?.querySelector("[data-contact-stage]");
  if (!host) return;

  if (prefersReducedMotion() || qualityTier() === "low" || !mountStage() || !stage.gl) {
    return;
  }

  const gl = stage.gl;

  const scene = new Transform();
  const camera = new Camera(gl, { fov: 32, near: 0.1, far: 20, aspect: 1 });
  camera.position.set(0, 0.15, 3.4);

  const ink = tokenColor("ink");
  const acid = tokenColor("acid");
  const light = [0.35, 0.8, 0.45];

  let geometry = null;
  let program = null;
  let mesh = null;

  const aim = { x: channel(0), y: channel(0), scale: channel(1) };
  const target = { x: 0, y: 0, scale: 1 };
  const abort = new AbortController();

  function build() {
    geometry = icosphere(gl, 0.95, 3, 0.05);
    program = toonMaterial(gl, {
      color: ink,
      fog: acid,
      light,
      alpha: 1,
    });
    program.uniforms.uFogNear.value = 2.4;
    program.uniforms.uFogFar.value = 5.2;
    mesh = new Mesh(gl, { geometry, program, frustumCulled: false });
    mesh.setParent(scene);
  }

  function release() {
    mesh?.setParent(null);
    try {
      if (!gl.isContextLost()) {
        geometry?.remove();
        program?.remove();
      }
    } catch {
      /* restore may invalidate handles */
    }
    geometry = null;
    program = null;
    mesh = null;
  }

  build();
  host.classList.add("is-live");

  host.addEventListener("pointermove", (event) => {
    if (event.pointerType === "touch") return;
    const ndc = pointerNdc(event, host);
    target.x = ndc.x * 0.35;
    target.y = ndc.y * 0.28;
    light[0] = 0.2 + ndc.x * 0.55;
    light[1] = 0.55 + ndc.y * 0.35;
  }, { signal: abort.signal, passive: true });

  host.addEventListener("pointerleave", () => {
    target.x = 0;
    target.y = 0;
  }, { signal: abort.signal });

  host.addEventListener("pointerdown", () => {
    target.scale = 1.12;
    aim.scale.velocity += 2.4;
  }, { signal: abort.signal });

  host.addEventListener("pointerup", () => {
    target.scale = 1;
  }, { signal: abort.signal });

  register({
    el: host,
    scene,
    camera,
    minTier: "low",
    onFrame(dt) {
      const seconds = Math.min(0.048, dt / 1000);
      stepSpring(aim.x, target.x, seconds);
      stepSpring(aim.y, target.y, seconds);
      stepSpring(aim.scale, target.scale, seconds);
      if (!mesh) return;
      mesh.rotation.y += seconds * 0.35;
      mesh.rotation.x = aim.y.value * 0.9;
      mesh.rotation.z = -aim.x.value * 0.55;
      mesh.position.x = aim.x.value * 0.25;
      mesh.position.y = aim.y.value * 0.2;
      const s = aim.scale.value;
      mesh.scale.set(s, s, s);
    },
    onRestore() {
      release();
      build();
    },
    onDispose() {
      abort.abort();
      release();
      host.classList.remove("is-live");
    },
  });
}
