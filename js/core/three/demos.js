import { Camera, Geometry, Mesh, Program, Transform } from "../../../vendor/ogl.mjs";
import { dragOrbit } from "./orbit.js";
import { pointerNdc } from "./pointer.js";
import { toonMaterial } from "./toon.js";

const plateVertex = `
attribute vec2 position;
void main() {
  gl_Position = vec4(position, 0.999, 1.0);
}
`;

const plateFragment = `
precision mediump float;
uniform vec3 uColor;
void main() {
  gl_FragColor = vec4(uColor, 1.0);
}
`;

const quad = new Float32Array([
  -1, -1, 1, -1, -1, 1,
  -1, 1, 1, -1, 1, 1,
]);

function tokenColor(name) {
  const raw = getComputedStyle(document.documentElement).getPropertyValue(`--${name}`).trim();
  const hex = raw.startsWith("#") ? raw.slice(1) : "";
  const bits = Number.parseInt(hex, 16);
  if (!Number.isFinite(bits)) return [0.949, 0.957, 0.969];
  return [((bits >> 16) & 255) / 255, ((bits >> 8) & 255) / 255, (bits & 255) / 255];
}

function cubeGeometry(gl, size) {
  const s = size * 0.5;
  const positions = [];
  const normals = [];
  const indices = [];
  const faces = [
    { n: [1, 0, 0], v: [[s, -s, s], [s, -s, -s], [s, s, -s], [s, s, s]] },
    { n: [-1, 0, 0], v: [[-s, -s, -s], [-s, -s, s], [-s, s, s], [-s, s, -s]] },
    { n: [0, 1, 0], v: [[-s, s, s], [s, s, s], [s, s, -s], [-s, s, -s]] },
    { n: [0, -1, 0], v: [[-s, -s, -s], [s, -s, -s], [s, -s, s], [-s, -s, s]] },
    { n: [0, 0, 1], v: [[-s, -s, s], [s, -s, s], [s, s, s], [-s, s, s]] },
    { n: [0, 0, -1], v: [[s, -s, -s], [-s, -s, -s], [-s, s, -s], [s, s, -s]] },
  ];
  for (const face of faces) {
    const start = positions.length / 3;
    for (const vert of face.v) {
      positions.push(vert[0], vert[1], vert[2]);
      normals.push(face.n[0], face.n[1], face.n[2]);
    }
    indices.push(start, start + 1, start + 2, start, start + 2, start + 3);
  }
  return new Geometry(gl, {
    position: { size: 3, data: new Float32Array(positions) },
    normal: { size: 3, data: new Float32Array(normals) },
    index: { data: new Uint16Array(indices) },
  });
}

function hostFor(section, edge) {
  const host = document.createElement("div");
  host.className = "stage-slot";
  host.dataset.slot = section.id || "band";
  host.setAttribute("aria-hidden", "true");
  host.style.position = "absolute";
  host.style.width = "220px";
  host.style.height = "220px";
  host.style.right = "max(1.25rem, 4vw)";
  host.style.zIndex = "3";
  if (edge === "end") host.style.bottom = "calc(var(--handoff, 120px) + 1.5rem)";
  else host.style.top = "calc(var(--handoff, 120px) + 4.5rem)";
  section.appendChild(host);
  return host;
}

function mountSlot(stage, section, { color, edge, yaw, minTier }) {
  const gl = stage.gl;
  if (!gl || !section) return null;
  const host = hostFor(section, edge);
  const surface = tokenColor(section.dataset.surface || "paper");
  const light = [0.32, 0.84, 0.46];
  const scene = new Transform();
  const camera = new Camera(gl, { fov: 28, near: 0.1, far: 20, aspect: 1 });
  camera.position.set(0, 0.4, 4.2);

  let plateGeometry = null;
  let plateProgram = null;
  let plateMesh = null;
  let cubeGeo = null;
  let cubeProgram = null;
  let cubeMesh = null;
  let orbit = null;
  const pointer = { clientX: 0, clientY: 0, hot: false };
  const abort = new AbortController();

  function build() {
    plateGeometry = new Geometry(gl, { position: { size: 2, data: quad } });
    plateProgram = new Program(gl, {
      vertex: plateVertex,
      fragment: plateFragment,
      depthTest: true,
      depthWrite: false,
      cullFace: false,
      uniforms: { uColor: { value: surface } },
    });
    plateMesh = new Mesh(gl, { geometry: plateGeometry, program: plateProgram, frustumCulled: false });
    plateMesh.renderOrder = -1;
    plateMesh.setParent(scene);
    cubeGeo = cubeGeometry(gl, 1.15);
    cubeProgram = toonMaterial(gl, { color, fog: surface, light });
    cubeMesh = new Mesh(gl, { geometry: cubeGeo, program: cubeProgram, frustumCulled: false });
    cubeMesh.renderOrder = 1;
    cubeMesh.setParent(scene);
    if (!orbit) {
      orbit = dragOrbit(host, camera, { yaw, pitch: 0.32, radius: 4.4 });
    }
  }

  function releaseGpu() {
    plateMesh?.setParent(null);
    cubeMesh?.setParent(null);
    try {
      if (!gl.isContextLost()) {
        plateGeometry?.remove();
        plateProgram?.remove();
        cubeGeo?.remove();
        cubeProgram?.remove();
      }
    } catch {
      /* Context restore drops names the program object still holds. */
    }
    plateGeometry = null;
    plateProgram = null;
    plateMesh = null;
    cubeGeo = null;
    cubeProgram = null;
    cubeMesh = null;
  }

  host.addEventListener("pointermove", (event) => {
    if (event.pointerType === "touch") return;
    pointer.clientX = event.clientX;
    pointer.clientY = event.clientY;
    pointer.hot = true;
    const ndc = pointerNdc(event, host);
    light[0] = ndc.x * 0.85;
    light[1] = 0.55 + ndc.y * 0.45;
    light[2] = 0.42;
  }, { signal: abort.signal, passive: true });

  host.addEventListener("pointerleave", () => {
    pointer.hot = false;
  }, { signal: abort.signal });

  build();

  const registered = stage.register({
    el: host,
    scene,
    camera,
    minTier,
    onFrame(dt) {
      orbit?.update(dt);
      if (cubeMesh) cubeMesh.rotation.y += dt * 0.0008;
    },
    onRestore() {
      releaseGpu();
      build();
    },
    onDispose() {
      abort.abort();
      orbit?.dispose();
      releaseGpu();
      host.remove();
    },
  });

  return registered;
}

export function mountDemoSlots(stage) {
  const experience = document.getElementById("experience");
  const projects = document.getElementById("projects");
  const first = mountSlot(stage, experience, {
    color: tokenColor("cobalt"),
    edge: "end",
    yaw: 0.7,
    minTier: "low",
  });
  const second = mountSlot(stage, projects, {
    color: tokenColor("acid"),
    edge: "start",
    yaw: -0.45,
    minTier: "low",
  });
  return {
    unregister() {
      first?.unregister();
      second?.unregister();
    },
  };
}
