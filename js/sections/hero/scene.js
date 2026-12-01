import { Camera, Geometry, Mesh, Program, Transform, Vec3 } from "../../../vendor/ogl.mjs";
import { clamp } from "../../core/clamp.js";
import { duration } from "../../core/motion.config.js";
import { noteFrame } from "../../core/quality.js";
import { stepSpring } from "../../core/spring.js";
import { mountStage, register, stage, stageFrameMs } from "../../core/stage.js";
import { icosahedron, octahedron, tetrahedron } from "../../core/three/solids.js";
import { toonMaterial } from "../../core/three/toon.js";
import { topicClusters as HUBS } from "./clusters.js";

const DOLLY_MS = duration.fieldDolly * 1000;
const RING_MS = duration.fieldRing * 1000;
const EDGE_MS = 180;
const HUB_TAGS = new Set(HUBS.map((hub) => hub.tag));
const ALIAS = { search: "rag", llm: "rag", nlp: "ml", healthcare: "research", icicv: "research" };

const lineVertex = `
attribute vec3 position;
attribute float aAlpha;
uniform mat4 projectionMatrix;
uniform mat4 modelViewMatrix;
varying float vAlpha;
void main() {
  vAlpha = aAlpha;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const lineFragment = `
precision mediump float;
varying float vAlpha;
uniform vec3 uColor;
uniform float uAlpha;
void main() {
  gl_FragColor = vec4(uColor, vAlpha * uAlpha);
}
`;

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

const ringVertex = `
attribute vec2 position;
uniform vec2 uCenter;
uniform float uRadius;
uniform vec2 uView;
varying vec2 vOffset;
void main() {
  float reach = uRadius + 2.0;
  vec2 px = uCenter + position * reach;
  vOffset = position * reach;
  gl_Position = vec4(px.x / uView.x * 2.0 - 1.0, 1.0 - px.y / uView.y * 2.0, 0.0, 1.0);
}
`;

const ringFragment = `
precision mediump float;
varying vec2 vOffset;
uniform float uRadius;
uniform vec3 uColor;
uniform float uAlpha;
void main() {
  float band = abs(length(vOffset) - uRadius);
  float cover = 1.0 - smoothstep(0.0, 1.15, band);
  if (cover < 0.004) discard;
  gl_FragColor = vec4(uColor, cover * uAlpha);
}
`;

const quad = new Float32Array([
  -1, -1, 1, -1, -1, 1,
  -1, 1, 1, -1, 1, 1,
]);

function tokenColor(name, fallback) {
  const raw = getComputedStyle(document.documentElement).getPropertyValue(`--${name}`).trim();
  const hex = raw.startsWith("#") ? raw.slice(1) : fallback;
  const bits = Number.parseInt(hex, 16);
  return [((bits >> 16) & 255) / 255, ((bits >> 8) & 255) / 255, (bits & 255) / 255];
}

function mulberry32(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function gaussian(rand) {
  let uniform = rand();
  if (uniform < 1e-7) uniform = 1e-7;
  return Math.sqrt(-2 * Math.log(uniform)) * Math.cos(Math.PI * 2 * rand());
}

function glideUnit(amount) {
  if (amount <= 0) return 0;
  if (amount >= 1) return 1;
  let t = amount;
  for (let i = 0; i < 5; i += 1) {
    const inv = 1 - t;
    const xEst = 3 * inv * inv * t * 0.65 + 3 * inv * t * t * 0.35 + t * t * t;
    const dx = 3 * inv * inv * 0.65 + 6 * inv * t * (0.35 - 0.65) + 3 * t * t * 0.65;
    if (Math.abs(dx) < 1e-5) break;
    t = Math.min(1, Math.max(0, t - (xEst - amount) / dx));
  }
  const inv = 1 - t;
  return 3 * inv * t * t + t * t * t;
}

function hubFor(item) {
  for (const tag of item.tags) {
    if (HUB_TAGS.has(tag)) return tag;
    if (ALIAS[tag] && HUB_TAGS.has(ALIAS[tag])) return ALIAS[tag];
  }
  return "ml";
}

function projectPoint(camera, x, y, z, width, height, out) {
  const m = camera.projectionViewMatrix;
  const clipX = m[0] * x + m[4] * y + m[8] * z + m[12];
  const clipY = m[1] * x + m[5] * y + m[9] * z + m[13];
  const clipW = m[3] * x + m[7] * y + m[11] * z + m[15];
  out.w = clipW;
  if (clipW === 0) {
    out.x = -9999;
    out.y = -9999;
    return;
  }
  const inv = 1 / clipW;
  out.x = (clipX * inv * 0.5 + 0.5) * width;
  out.y = (1 - (clipY * inv * 0.5 + 0.5)) * height;
}

function createOrbit(host, { reduced, onPose }) {
  let spin = 0.55;
  let tilt = 0.18;
  let velYaw = 0;
  let velPitch = 0;
  let hoverYaw = 0;
  let hoverPitch = 0;
  let targetHoverYaw = 0;
  let targetHoverPitch = 0;
  let dragging = false;
  let lastX = 0;
  let lastY = 0;
  let lastAt = 0;
  const abort = new AbortController();
  const signal = abort.signal;

  host.addEventListener("pointerdown", (event) => {
    if (reduced || event.pointerType !== "mouse" || event.button !== 0) return;
    if (event.target instanceof Element && event.target.closest("a, button, input, textarea, select, label, summary")) return;
    dragging = true;
    lastX = event.clientX;
    lastY = event.clientY;
    lastAt = performance.now();
    velYaw = 0;
    velPitch = 0;
  }, { signal, passive: true });

  host.addEventListener("pointermove", (event) => {
    if (reduced || event.pointerType === "touch") return;
    const rect = host.getBoundingClientRect();
    const nx = rect.width ? (event.clientX - rect.left) / rect.width - 0.5 : 0;
    const ny = rect.height ? (event.clientY - rect.top) / rect.height - 0.5 : 0;
    targetHoverYaw = nx * 0.22;
    targetHoverPitch = ny * 0.14;
    host.classList.add("is-exploring");
  }, { signal, passive: true });

  host.addEventListener("pointerleave", () => {
    targetHoverYaw = 0;
    targetHoverPitch = 0;
    host.classList.remove("is-exploring");
  }, { signal });

  window.addEventListener("pointermove", (event) => {
    if (!dragging || event.pointerType !== "mouse") return;
    const now = performance.now();
    const dt = Math.max(1, now - lastAt);
    const dyaw = (event.clientX - lastX) * 0.005;
    const dpitch = (event.clientY - lastY) * 0.004;
    spin += dyaw;
    tilt = clamp(tilt + dpitch, -1.05, 1.05);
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

  return {
    update(dt) {
      if (!dragging && !reduced) {
        spin += velYaw * dt;
        tilt = clamp(tilt + velPitch * dt, -1.05, 1.05);
        const decay = Math.exp(-dt / 420);
        velYaw *= decay;
        velPitch *= decay;
        if (Math.abs(velYaw) < 1e-6) velYaw = 0;
        if (Math.abs(velPitch) < 1e-6) velPitch = 0;
      }
      const hoverBlend = reduced ? 1 : 1 - Math.exp(-dt / 180);
      hoverYaw += (targetHoverYaw - hoverYaw) * hoverBlend;
      hoverPitch += (targetHoverPitch - hoverPitch) * hoverBlend;
      onPose(spin + hoverYaw, clamp(tilt + hoverPitch, -1.05, 1.05));
    },
    dispose() {
      abort.abort();
    },
  };
}

export function initHeroScene(host, index, { reduced = false, ambient = 150 } = {}) {
  if (!host || !index?.length) return null;
  if (!mountStage() || !stage.gl) return null;
  const gl = stage.gl;
  const nodesRoot = host.querySelector(".hero-nodes");
  const hubsRoot = host.querySelector(".hero-hubs");
  const tip = host.querySelector(".hero-tip");
  if (!nodesRoot || !hubsRoot) return null;

  const charcoal = tokenColor("charcoal", "101216");
  const paper = tokenColor("ivory", "EAE5DA");
  const sage = tokenColor("sage", "A6B99A");
  const violet = tokenColor("violet", "B8A5E8");
  const ink = tokenColor("charcoal", "101216");
  const light = [0.45, 0.9, 0.55];
  const fog = [
    charcoal[0] * 0.72 + ink[0] * 0.28,
    charcoal[1] * 0.72 + ink[1] * 0.28,
    charcoal[2] * 0.72 + ink[2] * 0.28,
  ];

  const scene = new Transform();
  const camera = new Camera(gl, { fov: 32, near: 0.12, far: 40, aspect: 1 });
  const focus = new Vec3(0, 0, 0);
  const focusTarget = new Vec3(0, 0, 0);
  const matchedCenter = new Vec3(0, 0, 0);
  const focusFrom = new Vec3(0, 0, 0);
  const focusTo = new Vec3(0, 0, 0);
  const projectScratch = { x: 0, y: 0, w: 1 };

  const hubPlaces = HUBS.map((hub) => ({
    tag: hub.tag,
    label: hub.label,
    x: hub.x * 1.55,
    y: hub.y * 1.35,
    z: hub.z * 1.45,
  }));
  const hubByTag = new Map(hubPlaces.map((hub) => [hub.tag, hub]));

  const keyItems = index.map((item, i) => {
    const tag = hubFor(item);
    const hub = hubByTag.get(tag) || hubPlaces[0];
    const angle = (i / Math.max(1, index.length)) * Math.PI * 2 + tag.length * 0.35;
    const radius = 0.42 + (i % 3) * 0.08;
    return {
      item,
      hubTag: tag,
      x: hub.x + Math.cos(angle) * radius,
      y: hub.y + Math.sin(angle * 1.1) * radius * 0.72,
      z: hub.z + Math.sin(angle * 0.7) * 0.22,
      matched: false,
    };
  });

  const ambientCount = Math.max(24, ambient | 0);
  const rand = mulberry32(0xc0ffee);
  const ambientNodes = [];
  for (let i = 0; i < ambientCount; i += 1) {
    const hub = hubPlaces[i % hubPlaces.length];
    const roll = rand();
    ambientNodes.push({
      hubTag: hub.tag,
      x: hub.x + gaussian(rand) * 0.55,
      y: hub.y + gaussian(rand) * 0.42,
      z: hub.z + gaussian(rand) * 0.48,
      spin: rand() * Math.PI * 2,
      rate: 0.00012 + rand() * 0.00028,
      accent: roll > 0.92 ? "violet" : roll > 0.84 ? "sage" : "ivory",
    });
  }

  const neighbourLinks = [];
  for (let i = 0; i < keyItems.length; i += 1) {
    const a = keyItems[i];
    let best = -1;
    let bestDist = Infinity;
    let second = -1;
    let secondDist = Infinity;
    for (let j = 0; j < keyItems.length; j += 1) {
      if (i === j) continue;
      const b = keyItems[j];
      const dist = (a.x - b.x) ** 2 + (a.y - b.y) ** 2 + (a.z - b.z) ** 2;
      if (dist < bestDist) {
        second = best;
        secondDist = bestDist;
        best = j;
        bestDist = dist;
      } else if (dist < secondDist) {
        second = j;
        secondDist = dist;
      }
    }
    if (best >= 0 && i < best) neighbourLinks.push([i, best]);
    if (second >= 0 && i < second) neighbourLinks.push([i, second]);
  }

  const edges = [];
  for (let i = 0; i < keyItems.length; i += 1) {
    const key = keyItems[i];
    const hub = hubByTag.get(key.hubTag);
    if (hub) {
      edges.push({
        kind: "hub",
        to: i,
        hubTag: key.hubTag,
        ax: hub.x,
        ay: hub.y,
        az: hub.z,
        bx: key.x,
        by: key.y,
        bz: key.z,
      });
    }
  }
  for (const [a, b] of neighbourLinks) {
    const ka = keyItems[a];
    const kb = keyItems[b];
    edges.push({
      kind: "near",
      from: a,
      to: b,
      hubTag: "",
      ax: ka.x,
      ay: ka.y,
      az: ka.z,
      bx: kb.x,
      by: kb.y,
      bz: kb.z,
    });
  }

  let tetraGeo = null;
  let octaGeo = null;
  let icosaGeo = null;
  let queryGeo = null;
  let plateGeometry = null;
  let plateProgram = null;
  let plateMesh = null;
  const ambientMeshes = [];
  const hubMeshes = [];
  const keyMeshes = [];
  const keySprings = keyItems.map(() => ({ value: 1, velocity: 0 }));
  const ambientSprings = ambientNodes.map(() => ({ value: 1, velocity: 0 }));
  let queryMesh = null;
  let linesMesh = null;
  let linesGeometry = null;
  let linesProgram = null;
  let lineAttr = null;
  let alphaAttr = null;
  let ringMesh = null;
  let ringGeometry = null;
  let ringProgram = null;
  const ringCenter = [0, 0];
  const viewSize = [1, 1];
  const ringUniforms = {
    uCenter: { value: ringCenter },
    uRadius: { value: 8 },
    uView: { value: viewSize },
    uColor: { value: sage },
    uAlpha: { value: 0 },
  };

  const maxLineVerts = Math.max(8, edges.length * 2);
  const linePositions = new Float32Array(maxLineVerts * 3);
  const lineAlphas = new Float32Array(maxLineVerts);

  const hubLabels = hubPlaces.map((hub) => {
    const el = document.createElement("span");
    el.className = "hero-hub";
    el.textContent = hub.label;
    hubsRoot.append(el);
    return { el, hub };
  });

  const nodeButtons = keyItems.map((entry) => {
    const li = document.createElement("li");
    const button = document.createElement("button");
    button.type = "button";
    button.className = "hero-node";
    button.dataset.id = entry.item.id;
    button.setAttribute("aria-label", `${entry.item.title}${entry.item.org ? `, ${entry.item.org}` : ""}`);
    li.append(button);
    nodesRoot.append(li);
    return { el: button, entry };
  });

  let radiusNow = 4.35;
  let radiusFrom = 4.35;
  let radiusTo = 4.35;
  let aimElapsed = DOLLY_MS;
  let retrieveOn = false;
  let matchedIds = new Set();
  let matchedHubs = new Set();
  let edgeOrder = [];
  let edgeProgress = 0;
  let ringT = 1;
  let cssW = 1;
  let cssH = 1;
  let disposed = false;
  let draws = 0;
  const samples = [];
  const abort = new AbortController();
  const signal = abort.signal;
  let handle = null;

  function applyCamera(spin, tilt) {
    const cp = Math.cos(tilt);
    camera.position.set(
      focus.x + Math.sin(spin) * cp * radiusNow,
      focus.y + Math.sin(tilt) * radiusNow,
      focus.z + Math.cos(spin) * cp * radiusNow,
    );
    focusTarget.copy(focus);
    camera.lookAt(focusTarget);
  }

  const orbit = createOrbit(host, {
    reduced,
    onPose: applyCamera,
  });

  function releaseGpu() {
    for (const mesh of [...ambientMeshes, ...hubMeshes, ...keyMeshes]) mesh?.setParent(null);
    plateMesh?.setParent(null);
    queryMesh?.setParent(null);
    linesMesh?.setParent(null);
    ringMesh?.setParent(null);
    ambientMeshes.length = 0;
    hubMeshes.length = 0;
    keyMeshes.length = 0;
    try {
      if (!gl.isContextLost()) {
        tetraGeo?.remove();
        octaGeo?.remove();
        icosaGeo?.remove();
        queryGeo?.remove();
        plateGeometry?.remove();
        plateProgram?.remove();
        linesGeometry?.remove();
        linesProgram?.remove();
        ringGeometry?.remove();
        ringProgram?.remove();
      }
    } catch {
      /* Context restore can drop named objects. */
    }
    tetraGeo = null;
    octaGeo = null;
    icosaGeo = null;
    queryGeo = null;
    plateGeometry = null;
    plateProgram = null;
    plateMesh = null;
    queryMesh = null;
    linesMesh = null;
    linesGeometry = null;
    linesProgram = null;
    lineAttr = null;
    alphaAttr = null;
    ringMesh = null;
    ringGeometry = null;
    ringProgram = null;
  }

  function build() {
    tetraGeo = tetrahedron(gl, 0.11);
    octaGeo = octahedron(gl, 0.34);
    icosaGeo = icosahedron(gl, 0.36);
    queryGeo = icosahedron(gl, 0.42);

    plateGeometry = new Geometry(gl, { position: { size: 2, data: quad } });
    plateProgram = new Program(gl, {
      vertex: plateVertex,
      fragment: plateFragment,
      depthTest: true,
      depthWrite: false,
      cullFace: false,
      uniforms: { uColor: { value: charcoal } },
    });
    plateMesh = new Mesh(gl, { geometry: plateGeometry, program: plateProgram, frustumCulled: false });
    plateMesh.renderOrder = -2;
    plateMesh.setParent(scene);

    for (const node of ambientNodes) {
      const color = node.accent === "violet" ? violet : node.accent === "sage" ? sage : paper;
      const program = toonMaterial(gl, {
        color,
        fog,
        light,
        alpha: node.accent === "ivory" ? 0.78 : 0.9,
        transparent: true,
      });
      program.uniforms.uFogNear.value = 5.5;
      program.uniforms.uFogFar.value = 12;
      const mesh = new Mesh(gl, { geometry: tetraGeo, program, frustumCulled: false });
      mesh.position.set(node.x, node.y, node.z);
      mesh.rotation.y = node.spin;
      mesh.scale.set(node.accent === "ivory" ? 1.35 : 1.15);
      mesh.setParent(scene);
      ambientMeshes.push(mesh);
    }

    for (const hub of hubPlaces) {
      const program = toonMaterial(gl, {
        color: paper,
        fog,
        light,
        alpha: 1,
        transparent: false,
      });
      program.uniforms.uFogNear.value = 5.2;
      program.uniforms.uFogFar.value = 11.5;
      const mesh = new Mesh(gl, { geometry: octaGeo, program, frustumCulled: false });
      mesh.position.set(hub.x, hub.y, hub.z);
      mesh.scale.set(1.55);
      mesh.setParent(scene);
      hubMeshes.push(mesh);
    }

    keyItems.forEach((entry, i) => {
      const geo = i % 2 === 0 ? octaGeo : icosaGeo;
      const program = toonMaterial(gl, {
        color: paper,
        fog,
        light,
        alpha: 1,
        transparent: true,
      });
      program.uniforms.uFogNear.value = 5;
      program.uniforms.uFogFar.value = 11;
      const mesh = new Mesh(gl, { geometry: geo, program, frustumCulled: false });
      mesh.position.set(entry.x, entry.y, entry.z);
      mesh.scale.set(2.05);
      mesh.setParent(scene);
      keyMeshes.push(mesh);
    });

    const queryProgram = toonMaterial(gl, { color: sage, fog, light, alpha: 1 });
    queryProgram.uniforms.uFogNear.value = 4.8;
    queryProgram.uniforms.uFogFar.value = 10.5;
    queryMesh = new Mesh(gl, { geometry: queryGeo, program: queryProgram, frustumCulled: false });
    queryMesh.position.set(0, 0, 0);
    queryMesh.scale.set(1.85);
    queryMesh.setParent(scene);

    linesGeometry = new Geometry(gl, {
      position: { size: 3, data: linePositions, usage: gl.DYNAMIC_DRAW },
      aAlpha: { size: 1, data: lineAlphas, usage: gl.DYNAMIC_DRAW },
    });
    linesGeometry.setDrawRange(0, 0);
    lineAttr = linesGeometry.attributes.position;
    alphaAttr = linesGeometry.attributes.aAlpha;
    linesProgram = new Program(gl, {
      vertex: lineVertex,
      fragment: lineFragment,
      transparent: true,
      depthTest: true,
      depthWrite: false,
      cullFace: false,
      uniforms: {
        uColor: { value: paper.slice() },
        uAlpha: { value: 0.55 },
      },
    });
    linesMesh = new Mesh(gl, {
      geometry: linesGeometry,
      program: linesProgram,
      mode: gl.LINES,
      frustumCulled: false,
      renderOrder: 2,
    });
    linesMesh.setParent(scene);

    ringGeometry = new Geometry(gl, { position: { size: 2, data: quad } });
    ringProgram = new Program(gl, {
      vertex: ringVertex,
      fragment: ringFragment,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      cullFace: false,
      uniforms: ringUniforms,
    });
    ringMesh = new Mesh(gl, {
      geometry: ringGeometry,
      program: ringProgram,
      frustumCulled: false,
      renderOrder: 3,
    });
    ringMesh.visible = false;
    ringMesh.setParent(scene);

    applyCamera(0.55, 0.18);
  }

  function depthAlpha(ax, ay, az, bx, by, bz) {
    const cam = camera.position;
    const mx = (ax + bx) * 0.5 - cam.x;
    const my = (ay + by) * 0.5 - cam.y;
    const mz = (az + bz) * 0.5 - cam.z;
    const depth = Math.sqrt(mx * mx + my * my + mz * mz);
    return clamp(1.15 - depth / 8.5, 0.22, 0.7);
  }

  function rebuildLines() {
    let verts = 0;
    const writing = retrieveOn;
    for (let i = 0; i < edges.length; i += 1) {
      const edge = edges[i];
      let accent = false;
      let draw = 1;
      if (writing) {
        const orderIndex = edgeOrder.indexOf(i);
        if (orderIndex === -1) {
          const rest = edge.kind === "hub"
            ? matchedHubs.has(edge.hubTag)
            : matchedIds.has(keyItems[edge.from]?.item.id) || matchedIds.has(keyItems[edge.to]?.item.id);
          if (!rest) draw = 0.35;
          else draw = 0;
        } else {
          draw = clamp((edgeProgress - orderIndex * EDGE_MS) / EDGE_MS, 0, 1);
          accent = true;
        }
      }
      if (draw <= 0.001) continue;
      const mx = edge.ax + (edge.bx - edge.ax) * draw;
      const my = edge.ay + (edge.by - edge.ay) * draw;
      const mz = edge.az + (edge.bz - edge.az) * draw;
      const alpha = accent ? 0.95 : depthAlpha(edge.ax, edge.ay, edge.az, mx, my, mz) * (writing ? 0.45 : 1);
      const o = verts * 3;
      linePositions[o] = edge.ax;
      linePositions[o + 1] = edge.ay;
      linePositions[o + 2] = edge.az;
      linePositions[o + 3] = mx;
      linePositions[o + 4] = my;
      linePositions[o + 5] = mz;
      lineAlphas[verts] = alpha;
      lineAlphas[verts + 1] = alpha;
      verts += 2;
    }
    linesGeometry.setDrawRange(0, verts);
    lineAttr.needsUpdate = true;
    alphaAttr.needsUpdate = true;
    const color = linesProgram.uniforms.uColor.value;
    const source = writing ? sage : paper;
    color[0] = source[0];
    color[1] = source[1];
    color[2] = source[2];
    linesMesh.visible = verts > 0;
  }

  function updateOverlays() {
    const pad = 12;
    for (const label of hubLabels) {
      projectPoint(camera, label.hub.x, label.hub.y, label.hub.z, cssW, cssH, projectScratch);
      const behind = projectScratch.w <= 0.08;
      label.el.classList.toggle("is-behind", behind);
      label.el.classList.toggle("is-match", matchedHubs.has(label.hub.tag));
      if (behind) continue;
      const lift = Math.min(28, cssH * 0.04);
      const x = clamp(projectScratch.x, pad, cssW - pad);
      const y = clamp(projectScratch.y - lift, pad, cssH - pad);
      label.el.style.left = `${x}px`;
      label.el.style.top = `${y}px`;
    }
    for (const node of nodeButtons) {
      const entry = node.entry;
      projectPoint(camera, entry.x, entry.y, entry.z, cssW, cssH, projectScratch);
      if (projectScratch.w <= 0.08) {
        node.el.style.visibility = "hidden";
        continue;
      }
      node.el.style.visibility = "visible";
      node.el.style.left = `${projectScratch.x}px`;
      node.el.style.top = `${projectScratch.y}px`;
    }
    projectPoint(camera, 0, 0, 0, cssW, cssH, projectScratch);
    if (projectScratch.w > 0) {
      ringCenter[0] = projectScratch.x;
      ringCenter[1] = projectScratch.y;
    }
    viewSize[0] = cssW;
    viewSize[1] = cssH;
  }

  function showTip(entry, clientX, clientY) {
    if (!tip) return;
    const box = host.getBoundingClientRect();
    tip.hidden = false;
    tip.replaceChildren();
    const title = document.createElement("span");
    title.className = "hero-tip-title";
    title.textContent = entry.item.title;
    tip.append(title);
    if (entry.item.org) {
      const org = document.createElement("span");
      org.className = "hero-tip-org";
      org.textContent = entry.item.org;
      tip.append(org);
    }
    tip.style.left = `${clientX - box.left}px`;
    tip.style.top = `${clientY - box.top}px`;
  }

  function hideTip() {
    if (tip) tip.hidden = true;
  }

  function setMatchedCenter() {
    let n = 0;
    let x = 0;
    let y = 0;
    let z = 0;
    for (const entry of keyItems) {
      if (!matchedIds.has(entry.item.id)) continue;
      x += entry.x;
      y += entry.y;
      z += entry.z;
      n += 1;
    }
    if (!n) {
      matchedCenter.set(0, 0, 0);
      return false;
    }
    matchedCenter.set(x / n, y / n, z / n);
    return true;
  }

  function planEdges() {
    edgeOrder = [];
    for (let i = 0; i < edges.length; i += 1) {
      const edge = edges[i];
      if (edge.kind === "hub" && matchedHubs.has(edge.hubTag) && matchedIds.has(keyItems[edge.to].item.id)) {
        edgeOrder.push(i);
      }
    }
    for (let i = 0; i < edges.length; i += 1) {
      const edge = edges[i];
      if (edge.kind !== "near") continue;
      const a = keyItems[edge.from];
      const b = keyItems[edge.to];
      if (matchedIds.has(a.item.id) && matchedIds.has(b.item.id)) edgeOrder.push(i);
    }
  }

  function retrieve(tags, hits = []) {
    matchedIds = new Set(hits.map((hit) => hit.item?.id || hit.id).filter(Boolean));
    if (!matchedIds.size) {
      for (const item of index) {
        if (item.tags.some((tag) => tags.includes(tag))) matchedIds.add(item.id);
      }
    }
    matchedHubs = new Set();
    for (const entry of keyItems) {
      entry.matched = matchedIds.has(entry.item.id);
      if (entry.matched) matchedHubs.add(entry.hubTag);
    }
    for (const tag of tags) {
      if (HUB_TAGS.has(tag)) matchedHubs.add(tag);
      else if (ALIAS[tag] && HUB_TAGS.has(ALIAS[tag])) matchedHubs.add(ALIAS[tag]);
    }
    retrieveOn = true;
    planEdges();
    edgeProgress = reduced ? edgeOrder.length * EDGE_MS : 0;
    const has = setMatchedCenter();
    focusFrom.copy(focus);
    focusTo.copy(has ? matchedCenter : focus);
    radiusFrom = radiusNow;
    radiusTo = has ? 3.2 : 4.35;
    aimElapsed = reduced ? DOLLY_MS : 0;
    ringT = reduced ? 1 : 0;
  }

  function reset() {
    retrieveOn = false;
    matchedIds.clear();
    matchedHubs.clear();
    edgeOrder = [];
    edgeProgress = 0;
    for (const entry of keyItems) entry.matched = false;
    focusFrom.copy(focus);
    focusTo.set(0, 0, 0);
    radiusFrom = radiusNow;
    radiusTo = 4.35;
    aimElapsed = reduced ? DOLLY_MS : 0;
    ringT = 1;
  }

  function frame(dt) {
    if (disposed) return;
    const box = host.getBoundingClientRect();
    cssW = Math.max(1, box.width);
    cssH = Math.max(1, box.height);
    const aspect = cssW / cssH;
    const mobileView = aspect < 1.05;
    if (mobileView && !retrieveOn && Math.abs(radiusTo - 3.55) > 0.01) {
      radiusTo = 3.55;
      if (!reduced) radiusFrom = radiusNow;
    } else if (!mobileView && !retrieveOn && Math.abs(radiusTo - 4.35) > 0.01) {
      radiusTo = 4.35;
      if (!reduced) radiusFrom = radiusNow;
    }
    draws += 1;

    if (!reduced) {
      aimElapsed = Math.min(DOLLY_MS, aimElapsed + dt);
      if (retrieveOn) edgeProgress += dt;
      if (ringT < 1) ringT = Math.min(1, ringT + dt / RING_MS);
      if (queryMesh) {
        queryMesh.rotation.y += dt * 0.0009;
        queryMesh.rotation.x += dt * 0.00035;
      }
      for (let i = 0; i < ambientMeshes.length; i += 1) {
        ambientMeshes[i].rotation.y += dt * ambientNodes[i].rate;
      }
    }

    const t = reduced ? (retrieveOn ? 1 : 0) : glideUnit(aimElapsed / DOLLY_MS);
    focus.x = focusFrom.x + (focusTo.x - focusFrom.x) * t;
    focus.y = focusFrom.y + (focusTo.y - focusFrom.y) * t;
    focus.z = focusFrom.z + (focusTo.z - focusFrom.z) * t;
    radiusNow = radiusFrom + (radiusTo - radiusFrom) * t;

    orbit.update(dt);

    for (let i = 0; i < keyMeshes.length; i += 1) {
      const target = retrieveOn ? (keyItems[i].matched ? 1.5 : 0.7) : 1;
      if (reduced) {
        keySprings[i].value = target;
        keySprings[i].velocity = 0;
      } else stepSpring(keySprings[i], target, dt * 0.001);
      keyMeshes[i].scale.set(1.35 * keySprings[i].value);
      keyMeshes[i].program.uniforms.uAlpha.value = retrieveOn && !keyItems[i].matched ? 0.6 : 1;
      keyMeshes[i].program.uniforms.uColor.value = keyItems[i].matched && retrieveOn ? sage : paper;
    }

    for (let i = 0; i < ambientMeshes.length; i += 1) {
      const hubMatched = matchedHubs.has(ambientNodes[i].hubTag);
      const target = retrieveOn ? (hubMatched ? 0.85 : 0.7) : 1;
      if (reduced) {
        ambientSprings[i].value = target;
        ambientSprings[i].velocity = 0;
      } else stepSpring(ambientSprings[i], target, dt * 0.001);
      ambientMeshes[i].scale.set(ambientSprings[i].value);
      ambientMeshes[i].program.uniforms.uAlpha.value = retrieveOn && !hubMatched ? 0.6 : 0.72;
    }

    for (let i = 0; i < hubMeshes.length; i += 1) {
      const matched = matchedHubs.has(hubPlaces[i].tag);
      hubMeshes[i].program.uniforms.uColor.value = matched && retrieveOn ? sage : paper;
      hubMeshes[i].program.uniforms.uAlpha.value = retrieveOn && !matched ? 0.6 : 0.92;
    }

    rebuildLines();
    const span = Math.min(cssW, cssH);
    const alpha = ringT >= 1 ? 0 : (1 - ringT) * (1 - ringT);
    ringUniforms.uRadius.value = 10 + Math.min(ringT, 1) * span * 0.28;
    ringUniforms.uAlpha.value = alpha;
    if (ringMesh) ringMesh.visible = alpha > 0.02;
    updateOverlays();
    samples.push(dt);
    if (samples.length > 240) samples.shift();
    noteFrame(dt);
  }

  function frameMs() {
    const stageStats = stageFrameMs();
    return {
      n: stageStats.n || samples.length,
      median: stageStats.median || 0,
      p95: stageStats.p95 || 0,
      max: stageStats.max || 0,
      count: keyItems.length + ambientCount,
      mode: "stage",
      draws,
      slots: stageStats.slots,
      fault: stageStats.fault,
    };
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    abort.abort();
    handle?.unregister();
    orbit.dispose();
    releaseGpu();
    nodesRoot.replaceChildren();
    hubsRoot.replaceChildren();
    hideTip();
  }

  build();

  handle = register({
    el: host,
    scene,
    camera,
    minTier: "low",
    onFrame(dt) {
      frame(dt);
    },
    onRestore() {
      releaseGpu();
      build();
    },
    onDispose() {
      dispose();
    },
  });

  for (const node of nodeButtons) {
    node.el.addEventListener("pointerenter", (event) => {
      showTip(node.entry, event.clientX, event.clientY);
    }, { signal });
    node.el.addEventListener("focus", () => {
      const box = node.el.getBoundingClientRect();
      showTip(node.entry, box.left + box.width * 0.5, box.top);
    }, { signal });
    node.el.addEventListener("pointerleave", hideTip, { signal });
    node.el.addEventListener("blur", hideTip, { signal });
    node.el.addEventListener("click", () => {
      const href = node.entry.item.href;
      if (!href) return;
      if (/^https?:/.test(href)) {
        window.open(href, "_blank", "noopener");
        return;
      }
      const target = document.querySelector(href);
      if (!target) return;
      target.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
      target.classList.add("is-hero-match");
      window.setTimeout(() => target.classList.remove("is-hero-match"), duration.mark * 1000);
    }, { signal });
  }

  if (reduced) frame(16);

  return {
    retrieve,
    reset,
    frameMs,
    releaseIntro() {},
    dispose,
    configure() {},
  };
}
