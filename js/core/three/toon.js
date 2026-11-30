import { Program } from "../../../vendor/ogl.mjs";

const vertex = `
attribute vec3 position;
attribute vec3 normal;
uniform mat4 modelViewMatrix;
uniform mat4 projectionMatrix;
uniform mat3 normalMatrix;
varying mediump vec3 vNormal;
varying mediump vec3 vView;
void main() {
  vec4 viewPos = modelViewMatrix * vec4(position, 1.0);
  vView = viewPos.xyz;
  vNormal = normalMatrix * normal;
  gl_Position = projectionMatrix * viewPos;
}
`;

const fragment = `
precision mediump float;
varying mediump vec3 vNormal;
varying mediump vec3 vView;
uniform vec3 uColor;
uniform vec3 uFogColor;
uniform vec3 uLight;
uniform float uFogNear;
uniform float uFogFar;
uniform float uAlpha;
void main() {
  vec3 normal = normalize(vNormal);
  vec3 light = normalize(uLight);
  float ndl = clamp(dot(normal, light), 0.0, 1.0);
  float band = floor(ndl * 3.0);
  if (band > 2.0) band = 2.0;
  float tone = 0.42 + band * 0.29;
  vec3 lit = uColor * tone;
  float depth = length(vView);
  float span = max(0.001, uFogFar - uFogNear);
  float fog = clamp((depth - uFogNear) / span, 0.0, 0.999);
  float stepFog = floor(fog * 3.0) / 2.0;
  gl_FragColor = vec4(mix(lit, uFogColor, stepFog), uAlpha);
}
`;

export function toonMaterial(gl, { color, fog, light, alpha = 1, transparent = false } = {}) {
  return new Program(gl, {
    vertex,
    fragment,
    cullFace: false,
    depthTest: true,
    depthWrite: alpha >= 0.99,
    transparent: transparent || alpha < 0.99,
    uniforms: {
      uColor: { value: color || [0.141, 0.192, 0.961] },
      uFogColor: { value: fog || [0.949, 0.957, 0.969] },
      uLight: { value: light || [0.32, 0.84, 0.46] },
      uFogNear: { value: 3.2 },
      uFogFar: { value: 6.6 },
      uAlpha: { value: alpha },
    },
  });
}
