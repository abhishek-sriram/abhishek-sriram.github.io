import { Geometry } from "../../../vendor/ogl.mjs";

function pushTri(positions, normals, a, b, c) {
  const abx = b[0] - a[0];
  const aby = b[1] - a[1];
  const abz = b[2] - a[2];
  const acx = c[0] - a[0];
  const acy = c[1] - a[1];
  const acz = c[2] - a[2];
  let nx = aby * acz - abz * acy;
  let ny = abz * acx - abx * acz;
  let nz = abx * acy - aby * acx;
  const len = Math.hypot(nx, ny, nz) || 1;
  nx /= len;
  ny /= len;
  nz /= len;
  positions.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
  normals.push(nx, ny, nz, nx, ny, nz, nx, ny, nz);
}

function scaleVerts(verts, size) {
  return verts.map((v) => {
    const len = Math.hypot(v[0], v[1], v[2]) || 1;
    const s = size / len;
    return [v[0] * s, v[1] * s, v[2] * s];
  });
}

function fromFaces(gl, verts, faces) {
  const positions = [];
  const normals = [];
  for (const face of faces) {
    pushTri(positions, normals, verts[face[0]], verts[face[1]], verts[face[2]]);
  }
  return new Geometry(gl, {
    position: { size: 3, data: new Float32Array(positions) },
    normal: { size: 3, data: new Float32Array(normals) },
  });
}

export function tetrahedron(gl, size = 0.12) {
  const verts = scaleVerts([
    [1, 1, 1],
    [1, -1, -1],
    [-1, 1, -1],
    [-1, -1, 1],
  ], size);
  return fromFaces(gl, verts, [
    [0, 1, 2],
    [0, 3, 1],
    [0, 2, 3],
    [1, 3, 2],
  ]);
}

export function octahedron(gl, size = 0.28) {
  const verts = scaleVerts([
    [1, 0, 0],
    [-1, 0, 0],
    [0, 1, 0],
    [0, -1, 0],
    [0, 0, 1],
    [0, 0, -1],
  ], size);
  return fromFaces(gl, verts, [
    [0, 2, 4],
    [2, 1, 4],
    [1, 3, 4],
    [3, 0, 4],
    [2, 0, 5],
    [1, 2, 5],
    [3, 1, 5],
    [0, 3, 5],
  ]);
}

export function icosahedron(gl, size = 0.3) {
  const t = (1 + Math.sqrt(5)) / 2;
  const verts = scaleVerts([
    [-1, t, 0],
    [1, t, 0],
    [-1, -t, 0],
    [1, -t, 0],
    [0, -1, t],
    [0, 1, t],
    [0, -1, -t],
    [0, 1, -t],
    [t, 0, -1],
    [t, 0, 1],
    [-t, 0, -1],
    [-t, 0, 1],
  ], size);
  return fromFaces(gl, verts, [
    [0, 11, 5],
    [0, 5, 1],
    [0, 1, 7],
    [0, 7, 10],
    [0, 10, 11],
    [1, 5, 9],
    [5, 11, 4],
    [11, 10, 2],
    [10, 7, 6],
    [7, 1, 8],
    [3, 9, 4],
    [3, 4, 2],
    [3, 2, 6],
    [3, 6, 8],
    [3, 8, 9],
    [4, 9, 5],
    [2, 4, 11],
    [6, 2, 10],
    [8, 6, 7],
    [9, 8, 1],
  ]);
}

function midPoint(a, b) {
  return [(a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5, (a[2] + b[2]) * 0.5];
}

function project(vert, size) {
  const len = Math.hypot(vert[0], vert[1], vert[2]) || 1;
  const s = size / len;
  return [vert[0] * s, vert[1] * s, vert[2] * s];
}

function hashNoise(x, y, z) {
  const n = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453;
  return n - Math.floor(n);
}

export function icosphere(gl, size = 0.9, detail = 3, noise = 0.045) {
  const t = (1 + Math.sqrt(5)) / 2;
  let verts = [
    [-1, t, 0],
    [1, t, 0],
    [-1, -t, 0],
    [1, -t, 0],
    [0, -1, t],
    [0, 1, t],
    [0, -1, -t],
    [0, 1, -t],
    [t, 0, -1],
    [t, 0, 1],
    [-t, 0, -1],
    [-t, 0, 1],
  ].map((v) => project(v, 1));

  let faces = [
    [0, 11, 5],
    [0, 5, 1],
    [0, 1, 7],
    [0, 7, 10],
    [0, 10, 11],
    [1, 5, 9],
    [5, 11, 4],
    [11, 10, 2],
    [10, 7, 6],
    [7, 1, 8],
    [3, 9, 4],
    [3, 4, 2],
    [3, 2, 6],
    [3, 6, 8],
    [3, 8, 9],
    [4, 9, 5],
    [2, 4, 11],
    [6, 2, 10],
    [8, 6, 7],
    [9, 8, 1],
  ];

  for (let level = 0; level < detail; level += 1) {
    const next = [];
    const cache = new Map();
    const midpoint = (i, j) => {
      const key = i < j ? `${i}:${j}` : `${j}:${i}`;
      if (cache.has(key)) return cache.get(key);
      const point = project(midPoint(verts[i], verts[j]), 1);
      const index = verts.length;
      verts.push(point);
      cache.set(key, index);
      return index;
    };
    for (const face of faces) {
      const a = midpoint(face[0], face[1]);
      const b = midpoint(face[1], face[2]);
      const c = midpoint(face[2], face[0]);
      next.push([face[0], a, c], [face[1], b, a], [face[2], c, b], [a, b, c]);
    }
    faces = next;
  }

  verts = verts.map((vert) => {
    const n = hashNoise(vert[0], vert[1], vert[2]);
    const bump = 1 + (n - 0.5) * 2 * noise;
    return project([vert[0] * bump, vert[1] * bump, vert[2] * bump], size);
  });

  return fromFaces(gl, verts, faces);
}
