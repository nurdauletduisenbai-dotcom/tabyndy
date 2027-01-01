import * as THREE from "three";
import { FAR_SIZE, FAR_SPAN, NEAR_SIZE, NEAR_SPAN } from "./bake";
import { CLOUDS, HEIGHT_CODE, NIGHT, SCENE_UNIFORMS, SINK } from "./glsl";

/** Ridges closer to the camera than this share of the way are left out: they would block the view. */
const IN_FRONT = "max(length(uEye.xz) - 118.0, 0.0) * 0.55";

const MOUNTAIN_VERTEX = /* glsl */ `
uniform highp sampler2D tHeights;
uniform float uSpan;
uniform float uSize;
uniform float uStretch;
uniform float uGround;
uniform float uGrown;
varying vec3 vPoint;
${HEIGHT_CODE}
${SINK}
void main() {
  vec3 p = position;
  ivec2 at = ivec2(clamp((p.xz / uSpan + 0.5) * uSize, vec2(0.0), vec2(uSize - 1.0)));
  float height = unpackHeight(texelFetch(tHeights, at, 0));
  // A mountain that has not risen yet stays deep below the clouds.
  p.y = uGround + height * uStretch - 34.0 * (1.0 - smoothstep(0.05, 0.6, uGrown));
  #ifdef FAR
  p.y -= sink(p.y - uGround);
  #endif
  vPoint = p;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`;

const MOUNTAIN_FRAGMENT = /* glsl */ `
precision highp float;
${SCENE_UNIFORMS}
${NIGHT}
${CLOUDS}
uniform sampler2D tLight;
uniform sampler2D tSlope;
uniform float uSpan;
uniform float uGrown;
varying vec3 vPoint;

void main() {
  vec2 uv = vPoint.xz / uSpan + 0.5;
  vec4 light = texture2D(tLight, uv);
  vec3 ray = vPoint - uEye;
  float along = length(ray);
  ray /= along;

  vec2 lean = (texture2D(tSlope, uv).rg * 2.0 - 1.0) * uGrown;
  vec3 normal = vec3(lean.x, sqrt(max(1.0 - dot(lean, lean), 0.02)), lean.y);
  float moon = mix(uMoon.y, light.r * light.r, uGrown);
  float open = mix(1.0, light.g, uGrown);
  float rock = light.b;

  // Wind-blown snow and grain up close, from the same cloud texture.
  #ifdef FAR
  vec4 coarse = texture2D(tClouds, vPoint.xz / 61.0);
  vec4 fine = texture2D(tClouds, vPoint.zx / 23.0);
  vec2 bumps = (coarse.gb - 0.5) * 0.9 + (fine.gb - 0.5) * 0.8;
  rock = smoothstep(0.35, 0.65, rock + (coarse.a - 0.5) * 0.7 + (fine.r - 0.5) * 0.9);
  #else
  float near = 1.0 - smoothstep(60.0, 230.0, along);
  float close = 1.0 - smoothstep(3.0, 34.0, along);
  vec4 coarse = texture2D(tClouds, vPoint.xz / 13.0);
  vec4 fine = texture2D(tClouds, vPoint.zx / 1.9 + 0.3);
  vec2 bumps = (coarse.gb - 0.5) * 0.55 * near + (fine.gb - 0.5) * 0.42 * close;
  rock = smoothstep(0.30, 0.70, rock + (coarse.a - 0.5) * 0.7 * near);
  #endif
  normal = normalize(normal + vec3(bumps.x, 0.0, bumps.y));
  moon = max(moon + dot(vec3(bumps.x, 0.0, bumps.y), uMoon) * step(0.02, moon) * 1.1, 0.0);

  vec3 snow = vec3(0.80, 0.86, 0.93);
  vec3 stone = mix(vec3(0.030, 0.034, 0.044), vec3(0.125, 0.120, 0.122), light.a);
  vec3 surface = mix(snow, stone, rock);
  vec3 color = surface * (
    vec3(0.80, 0.90, 1.04) * moon * 0.74 +
    vec3(0.017, 0.036, 0.086) * open * open * (0.5 + 0.5 * normal.y) +
    vec3(0.010, 0.018, 0.036) * (1.0 - normal.y) * open);
  // The edge of a ridge catches the light.
  float rim = pow(1.0 - max(dot(normal, -ray), 0.0), 3.5) * open;
  color += surface * vec3(0.12, 0.18, 0.30) * rim * (0.1 + 0.9 * max(dot(uMoon, ray), 0.0));
  color += surface * flashes(vPoint, normal, 0.12) * (0.35 + 0.65 * open);

  // The foot of the mountain drowns in mist.
  float aboveSea = vPoint.y - uSea;
  float wisps = texture2D(tClouds, driftNear(vPoint.xz) * 2.1).a;
  #ifdef FAR
  float mist = 1.0 - smoothstep(-6.0, 30.0 + 22.0 * wisps, aboveSea);
  #else
  float mist = 1.0 - smoothstep(-1.5, 4.0 + 13.0 * wisps * wisps, aboveSea);
  #endif
  vec3 mistColor = vec3(0.050, 0.082, 0.150) * (0.6 + 0.67 * moon) + flashes(vPoint, vec3(0.0, 1.0, 0.0), 0.5) * 0.35;
  color = haze(mix(color, mistColor, mist * 0.86), vPoint);

  float alpha = 1.0;
  #ifdef FAR
  color = mix(color, skyColor(vec3(ray.x, max(ray.y, 0.015), ray.z)) * 1.05, 1.0 - exp(-along / 900.0));
  if (along < ${IN_FRONT}) discard;
  alpha = smoothstep(-10.0, -1.0, aboveSea);
  if (alpha < 0.02) discard;
  #endif
  gl_FragColor = film(color, alpha);
}`;

const SKY_VERTEX = /* glsl */ `
uniform mat4 uUnproject;
uniform vec3 uEye;
varying vec3 vRay;
void main() {
  vec4 far = uUnproject * vec4(position.xy, 1.0, 1.0);
  vRay = far.xyz / far.w - uEye;
  gl_Position = vec4(position.xy, 1.0, 1.0);
}`;

const SKY_FRAGMENT = /* glsl */ `
precision highp float;
${SCENE_UNIFORMS}
${NIGHT}
uniform sampler2D tClouds;
uniform vec3 uGalaxy;
varying vec3 vRay;
void main() {
  vec3 ray = normalize(vRay);
  vec3 color = skyColor(ray);
  // The Milky Way: a tilted band with dark veins.
  vec3 side = normalize(vec3(uGalaxy.z, 0.0, -uGalaxy.x));
  float across = dot(ray, uGalaxy);
  vec2 at = vec2(atan(dot(ray, side), dot(ray, cross(uGalaxy, side))), across) * 1.15;
  float dust = texture2D(tClouds, at).a;
  float veins = texture2D(tClouds, at * 3.1 + 0.3).a;
  across += (dust - 0.5) * 0.09;
  vec3 glow = mix(vec3(0.012, 0.018, 0.033), vec3(0.024, 0.024, 0.030), exp(-across * across * 160.0));
  glow *= exp(-across * across * 26.0) * (0.12 + 3.4 * dust * dust * veins);
  glow *= 1.0 - 0.85 * exp(-across * across * 700.0) * smoothstep(0.35, 0.7, veins);
  gl_FragColor = film(color + glow * smoothstep(-0.02, 0.35, ray.y), 1.0);
}`;

const SEA_VERTEX = /* glsl */ `
uniform float uSea;
uniform float uTime;
varying vec3 vPoint;
${CLOUDS}
void main() {
  vec3 p = position;
  p.y = uSea + cloudSwell(p.xz) * 0.72;
  vPoint = p;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`;

/** Walks along the ray through the cloud layer and collects moonlight on the way. */
const SEA_FRAGMENT = /* glsl */ `
precision highp float;
${SCENE_UNIFORMS}
${NIGHT}
${CLOUDS}
${SINK}
uniform sampler2D tSlope;
uniform sampler2D tFarSlope;
uniform float uGround;
uniform float uStretch;
uniform float uGrown;
varying vec3 vPoint;

float cloudTop(vec2 p, float level) {
  float puffs = (clouds(driftNear(p), level).r - 0.5) * 1.45;
  puffs += (clouds(driftFar(p), level).r - 0.5) * 1.5;
  puffs += (clouds(driftNear(p) * 3.1 + 0.2 - uTime * 0.002, level + 1.4).r - 0.5) * 0.40;
  return uSea + cloudSwell(p) * puffs;
}

void main() {
  vec3 ray = vPoint - uEye;
  float along = length(ray);
  ray /= along;
  along += grain(gl_FragCoord.xy) * max(0.6, along * 0.008);
  vec2 toMoon = normalize(uMoon.xz);
  float backlit = max(dot(ray, uMoon), 0.0);
  float alpha = 0.0;
  vec3 color = vec3(0.0);

  for (int i = 0; i < 40; i++) {
    vec3 p = uEye + ray * along;
    float stride = max(0.9, along * 0.013);
    float level = max(log2(along / 130.0), 0.0);
    float top = cloudTop(p.xz, level);
    float above = p.y - top;

    vec2 at = p.xz / ${NEAR_SPAN.toFixed(1)};
    bool isNear = max(abs(at.x), abs(at.y)) < 0.5;
    vec4 slope = isNear ? textureLod(tSlope, at + 0.5, 0.0) : textureLod(tFarSlope, p.xz / ${FAR_SPAN.toFixed(1)} + 0.5, 0.0);
    float height = slope.b * 128.0 - 24.0;
    float ground = -1e4;
    if (isNear) {
      ground = uGround + height * uStretch - 34.0 * (1.0 - smoothstep(0.05, 0.6, uGrown));
    } else if (max(abs(p.x), abs(p.z)) < ${(FAR_SPAN / 2 - 20).toFixed(1)} && along > ${IN_FRONT}) {
      ground = uSea + height - sink(height);
      // Ridges that barely reach the surface are covered completely.
      ground -= 8.0 * smoothstep(-4.0, -0.5, top - ground);
    }
    if (p.y < ground || along > 2600.0) break;

    if (above < 0.0) {
      float density = clamp(-above / (1.6 + along * 0.006), 0.0, 1.0) * smoothstep(0.0, 5.0, top - ground);
      float share = (1.0 - exp(-density * stride * 0.55 / (1.0 + along * 0.0011))) * (1.0 - alpha);
      if (share > 0.003) {
        // How much cloud lies between this point and the moon.
        float first = cloudTop(p.xz + toMoon * 3.5, level) - p.y - 2.0;
        float second = cloudTop(p.xz + toMoon * 11.0, level + 0.5) - p.y - 6.3;
        float lit = exp(-max(first, 0.0) * 0.42 - max(second, 0.0) * 0.30);
        if (isNear) {
          float edge = 1.0 - smoothstep(0.40, 0.5, max(abs(at.x), abs(at.y)));
          lit *= mix(1.0, slope.a, smoothstep(0.15, 1.0, uGrown) * edge);
        }
        float up = clamp((p.y - uSea) / cloudSwell(p.xz) + 0.5, 0.0, 1.0);
        vec3 puff = vec3(0.008, 0.019, 0.050) * (0.25 + 1.1 * up);
        puff += vec3(0.30, 0.39, 0.55) * lit * (0.06 + 0.94 * up * up) * (0.70 + 1.1 * backlit * backlit);
        puff += vec3(0.105, 0.046, 0.015) * (1.0 - up) * (1.0 - up) * 0.08;
        puff += flashes(p, vec3(0.0, 1.0, 0.0), 0.8) * (0.45 + 0.55 * (1.0 - up));
        color += haze(puff, p) * share;
        alpha += share;
        if (alpha > 0.985) break;
      }
      along += stride;
    } else {
      float jump = above * 0.75 / max(-ray.y, 0.25);
      if (!isNear && ground > uSea - 12.0) jump = min(jump, max(p.y - ground, 0.0) * 0.6);
      along += max(jump, stride * (isNear ? 0.7 : 0.45));
    }
  }
  if (alpha < 0.01) discard;
  alpha = min(alpha * 1.02, 1.0);
  float horizon = 1.0 - smoothstep(1500.0, 2550.0, length(vPoint.xz));
  gl_FragColor = film(color / max(alpha, 0.01), alpha * horizon);
}`;

/** A square of `cells` × `cells`, each cell cut along alternating diagonals. */
function gridGeometry(span: number, cells: number) {
  const across = cells + 1;
  const positions = new Float32Array(across * across * 3);
  const index = new Uint32Array(cells * cells * 6);
  let next = 0;
  for (let r = 0; r < across; r++) {
    for (let c = 0; c < across; c++) {
      const at = r * across + c;
      positions[3 * at] = (c / cells - 0.5) * span;
      positions[3 * at + 2] = (r / cells - 0.5) * span;
      if (!r || !c) continue;
      const [before, above, corner] = [at - 1, at - across, at - across - 1];
      const faces = (r + c) % 2 ? [corner, before, at, corner, at, above] : [corner, before, above, above, before, at];
      index.set(faces, next);
      next += 6;
    }
  }
  return toGeometry(positions, index);
}

/** A flat ring whose circles get further apart with distance. */
function ringGeometry(circles: number, sectors: number, from: number, to: number) {
  const across = sectors + 1;
  const positions = new Float32Array(circles * across * 3);
  const index: number[] = [];
  for (let r = 0; r < circles; r++) {
    const radius = from * (to / from) ** (r / (circles - 1));
    for (let s = 0; s < across; s++) {
      const at = r * across + s;
      const angle = (s / sectors) * Math.PI * 2;
      positions[3 * at] = Math.sin(angle) * radius;
      positions[3 * at + 2] = Math.cos(angle) * radius;
      if (r && s) index.push(at - across - 1, at - 1, at, at - across - 1, at, at - across);
    }
  }
  return toGeometry(positions, new Uint32Array(index));
}

function toGeometry(positions: Float32Array, index: Uint32Array) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setIndex(new THREE.BufferAttribute(index, 1));
  return geometry;
}

/** Everything the shaders of the landscape read; the scene updates the values every frame. */
export function createUniforms() {
  const texture = () => ({ value: null as THREE.Texture | null });
  return {
    uEye: { value: new THREE.Vector3() },
    uMoon: { value: new THREE.Vector3(0, 1, 0) },
    uGalaxy: { value: new THREE.Vector3(1, 0, 0) },
    uTime: { value: 0 },
    uSea: { value: 0 },
    uDistance: { value: 300 },
    uFlashAt: { value: [0, 1, 2].map(() => new THREE.Vector3(0, 200, 0)) },
    uFlashColor: { value: [0, 1, 2].map(() => new THREE.Color(0)) },
    uUnproject: { value: new THREE.Matrix4() },
    uSpan: { value: NEAR_SPAN },
    uSize: { value: NEAR_SIZE },
    uStretch: { value: 1 },
    uGround: { value: 0 },
    uGrown: { value: 0 },
    tClouds: texture(),
    tHeights: texture(),
    tLight: texture(),
    tSlope: texture(),
    tFarSlope: texture(),
  };
}

export type LandscapeUniforms = ReturnType<typeof createUniforms>;

/** The mountain, the ridges behind it, the clouds and the sky. */
export function createLandscape(uniforms: LandscapeUniforms) {
  const far = {
    ...uniforms,
    uSpan: { value: FAR_SPAN },
    uSize: { value: FAR_SIZE },
    uStretch: { value: 1 },
    uGrown: { value: 1 },
    uGround: { value: 0 },
    tHeights: { value: null as THREE.Texture | null },
    tLight: { value: null as THREE.Texture | null },
    tSlope: { value: null as THREE.Texture | null },
  };
  const material = (
    vertexShader: string,
    fragmentShader: string,
    own: Record<string, THREE.IUniform>,
    options: THREE.ShaderMaterialParameters = {},
  ) =>
    new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: own,
      transparent: true,
      premultipliedAlpha: true,
      depthWrite: false,
      toneMapped: false,
      ...options,
    });

  const screen = new THREE.BufferGeometry();
  screen.setAttribute("position", new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const group = new THREE.Group();
  const layers = [
    new THREE.Mesh(
      gridGeometry(NEAR_SPAN, 512),
      material(MOUNTAIN_VERTEX, MOUNTAIN_FRAGMENT, uniforms, { depthWrite: true }),
    ),
    new THREE.Mesh(
      ringGeometry(110, 640, 118, 656.6),
      material(MOUNTAIN_VERTEX, MOUNTAIN_FRAGMENT, far, { depthWrite: true, defines: { FAR: 1 } }),
    ),
    new THREE.Mesh(screen, material(SKY_VERTEX, SKY_FRAGMENT, uniforms)),
    new THREE.Mesh(ringGeometry(60, 96, 0.02, 2600), material(SEA_VERTEX, SEA_FRAGMENT, uniforms)),
  ];
  layers.forEach((layer, i) => {
    layer.renderOrder = i;
    layer.frustumCulled = false;
    group.add(layer);
  });

  return {
    group,
    far,
    dispose() {
      for (const layer of layers) {
        layer.geometry.dispose();
        layer.material.dispose();
      }
    },
  };
}
