import * as THREE from "three";
import { GRID, SIDE } from "../../gora/terrain";
import { HEIGHT_CODE, NOISE } from "./glsl";

/** Side of the baked square around the mountain, and of the one with distant ridges, in millimetres. */
export const NEAR_SPAN = 210;
export const FAR_SPAN = 1340;
export const NEAR_SIZE = 2048;
export const FAR_SIZE = 1536;
const CLOUD_SIZE = 512;

/** Adds what the height map is too coarse for: gullies running down the slopes and broken cliffs. */
const HEIGHTS = /* glsl */ `
precision highp float;
precision highp int;
layout(location = 0) out vec4 outHeight;
uniform highp sampler2D tMap;
uniform float uSpan;
uniform float uSize;
uniform float uLowest;
uniform float uRelief;
${NOISE}
${HEIGHT_CODE}
const int LAST = ${GRID - 1};
const float HALF = ${(SIDE / 2).toFixed(1)};

float ridges(vec2 p) {
  float sum = 0.0;
  float share = 1.0;
  float weight = 1.0;
  for (int i = 0; i < 6; i++) {
    float crest = 1.0 - abs(2.0 * noise(p) - 1.0);
    crest *= crest;
    sum += share * crest * weight;
    weight = clamp(crest * 1.6, 0.0, 1.0);
    share *= 0.48;
    p = mat2(1.62, 1.17, -1.17, 1.62) * p + 3.1;
  }
  return sum;
}

#ifdef FAR
// Ridges on the horizon, none in front of the mountain.
float ground(vec2 p) {
  float r = length(p);
  float ahead = p.y / max(r, 1.0);
  vec2 bend = 0.30 * vec2(noise(p / 200.0), noise(p / 200.0 + 9.0));
  float h = ridges(p / 300.0 + vec2(4.7, 1.3) + bend) * (26.0 + 74.0 * noise(p / 170.0 + 3.0));
  h -= 52.0 + 46.0 * smoothstep(360.0, 650.0, r);
  h -= 90.0 * (1.0 - smoothstep(130.0, 300.0, r)) + 90.0 * smoothstep(-0.05, 0.45, ahead);
  return max(h, -23.0);
}
#else
float mapHeight(ivec2 at) {
  at = LAST - abs(LAST - abs(at));
  return texelFetch(tMap, clamp(at, ivec2(0), ivec2(LAST)), 0).r;
}
vec4 splineWeights(float f) {
  float g = 1.0 - f;
  return vec4(g * g * g, 3.0 * f * f * f - 6.0 * f * f + 4.0, 3.0 * g * g * g - 6.0 * g * g + 4.0, f * f * f) / 6.0;
}
// The real map, sinking into the clouds past its edge.
float ground(vec2 p) {
  vec2 at = (p + HALF) * float(LAST) / (2.0 * HALF);
  ivec2 cell = ivec2(floor(at));
  vec4 wx = splineWeights(fract(at.x));
  vec4 wy = splineWeights(fract(at.y));
  float h = 0.0;
  for (int y = 0; y < 4; y++) {
    for (int x = 0; x < 4; x++) h += wx[x] * wy[y] * mapHeight(cell + ivec2(x - 1, y - 1));
  }
  float outside = length(max(abs(p) - HALF + 2.0, 0.0)) / 44.0 * (0.8 + 0.5 * noise(p / 17.0));
  return mix(h, uLowest - 9.0 + 5.0 * fbm(p / 9.0), smoothstep(0.0, 1.0, outside));
}
#endif

// Waves turned across the slope, blended between cells. Returns the height and its slope.
vec3 gullies(vec2 p, vec2 across) {
  vec2 cell = floor(p);
  vec2 f = p - cell;
  vec3 sum = vec3(0.0);
  float total = 0.0;
  for (int y = -1; y <= 2; y++) {
    for (int x = -1; x <= 2; x++) {
      vec2 next = vec2(x, y);
      vec2 offset = f - next - (random2(cell + next) - 0.5) * 0.7;
      float weight = exp(-2.4 * dot(offset, offset));
      float phase = dot(offset, across) * 6.2832;
      sum += weight * vec3(cos(phase), -sin(phase) * across);
      total += weight;
    }
  }
  return sum / total;
}

void main() {
  vec2 p = (gl_FragCoord.xy / uSize - 0.5) * uSpan;
  float scale = uSpan / ${NEAR_SPAN.toFixed(1)};
  float e = 0.5 * scale;
  float h = ground(p);
  vec2 slope = vec2(
    ground(p + vec2(e, 0.0)) - ground(p - vec2(e, 0.0)),
    ground(p + vec2(0.0, e)) - ground(p - vec2(0.0, e))) / (2.0 * e);
  float steep = smoothstep(0.10, 0.62, length(slope));

  float frequency = 1.0 / (9.5 * scale);
  float strength = uRelief * steep;
  float share = 0.35;
  float hollow = 0.0;
  vec2 added = vec2(0.0);
  vec2 bent = p + (vec2(fbm(p * frequency * 0.8), fbm(p * frequency * 0.8 + 31.0)) - 0.5) * 0.84 / frequency;
  for (int i = 0; i < 6; i++) {
    vec2 down = slope + added * 0.9;
    vec2 across = vec2(-down.y, down.x) / max(length(down), 0.05) * min(length(down) * 2.6, 1.15);
    vec3 wave = gullies(bent * frequency + float(i) * 17.0, across);
    h += wave.x * strength;
    added += wave.yz * strength * frequency * 3.1416;
    hollow += wave.x * share;
    share = mix(share, 1.0, 0.45);
    strength *= 0.56;
    frequency *= 1.95;
  }

  vec2 q = p / scale;
  float cliff = smoothstep(0.45, 1.05, length(slope + added * 0.8));
  float broken = ridges(q * 0.62 + vec2(fbm(q * 0.9), fbm(q * 0.9 + 5.0)) * 0.6) - 0.8;
  h += broken * (0.06 + 0.22 * cliff) * steep * scale * 0.75;
  outHeight = vec4(packHeight(h), clamp(hollow * 0.17 + 0.5, 0.0, 1.0), 1.0);
}`;

/** Moonlight with shadows, open sky, bare rock and the slope of every point. */
const LIGHT = /* glsl */ `
precision highp float;
precision highp int;
layout(location = 0) out vec4 outLight;
layout(location = 1) out vec4 outSlope;
uniform highp sampler2D tHeights;
uniform float uSpan;
uniform float uSize;
uniform float uStretch;
uniform vec3 uMoon;
uniform vec2 uRock;
uniform float uSeaHeight;
${NOISE}
${HEIGHT_CODE}
ivec2 here;
float heightAt(ivec2 at) {
  return unpackHeight(texelFetch(tHeights, clamp(at, ivec2(0), ivec2(int(uSize) - 1)), 0));
}
float around(int x, int y) { return heightAt(here + ivec2(x, y)); }

void main() {
  here = ivec2(gl_FragCoord.xy);
  float px = uSpan / uSize;
  float scale = ${NEAR_SPAN.toFixed(1)} / uSpan;
  vec4 own = texelFetch(tHeights, here, 0);
  float h = unpackHeight(own);
  vec2 p = (gl_FragCoord.xy / uSize - 0.5) * uSpan;

  vec2 fine = vec2(
    (around(1, 0) - around(-1, 0)) * 2.0 + around(1, 1) - around(-1, 1) + around(1, -1) - around(-1, -1),
    (around(0, 1) - around(0, -1)) * 2.0 + around(1, 1) - around(1, -1) + around(-1, 1) - around(-1, -1)) / (8.0 * px);
  vec2 middle = vec2(around(5, 0) - around(-5, 0), around(0, 5) - around(0, -5)) / (10.0 * px);
  vec2 broad = vec2(around(9, 0) - around(-9, 0), around(0, 9) - around(0, -9)) / (18.0 * px);
  float curve = (around(11, 0) + around(-11, 0) + around(0, 11) + around(0, -11) - 4.0 * h) / (11.0 * px);
  vec3 normal = normalize(vec3(-fine.x * uStretch, 1.0, -fine.y * uStretch));

  // A ray towards the moon: the further the obstacle, the softer the shadow.
  vec2 way = normalize(uMoon.xz);
  float rise = uMoon.y / length(uMoon.xz) / uStretch;
  float lit = 1.0;
  float litSea = 1.0;
  float along = px * 1.6;
  for (int i = 0; i < 58; i++) {
    vec2 at = gl_FragCoord.xy + way * along / px;
    if (at.x < 0.0 || at.y < 0.0 || at.x > uSize || at.y > uSize) break;
    float ground = heightAt(ivec2(at));
    lit = min(lit, 0.5 + 15.0 * (h + px * 0.4 + along * rise - ground) / (along + 0.6));
    litSea = min(litSea, 0.5 + 7.0 * (uSeaHeight + along * rise - ground) / (along + 2.0));
    along = along * 1.085 + px * 0.5;
  }
  lit = smoothstep(0.0, 1.0, clamp(lit, 0.0, 1.0));
  litSea = smoothstep(0.0, 1.0, clamp(litSea, 0.0, 1.0));

  // Open sky: how high the horizon stands in eight directions.
  float open = 0.0;
  for (int i = 0; i < 8; i++) {
    float angle = (float(i) + 0.5 * random2(gl_FragCoord.xy).x) * 0.7854;
    vec2 ray = vec2(cos(angle), sin(angle));
    float horizon = 0.0;
    float reach = px * 2.5;
    for (int s = 0; s < 7; s++) {
      horizon = max(horizon, (heightAt(ivec2(gl_FragCoord.xy + ray * reach / px)) - h) * uStretch / reach);
      reach *= 2.1;
    }
    open += (1.0 - horizon / sqrt(1.0 + horizon * horizon)) / 8.0;
  }

  // Snow slides off steep and bulging places and stays in gullies and on ledges.
  float ledge = noise(vec2(dot(p, vec2(0.10, 0.07)), h * uStretch * 1.55 + fbm(p * 0.35) * 3.0));
  float bare = length(broad) * 0.62 + length(middle) * 0.38 + (own.b * 2.0 - 1.0) * 0.46 - curve * 0.30;
  bare += (ledge - 0.5) * 0.34 + (fbm(p * 0.11 * scale) - 0.5) * 0.7 + (noise(p * 5.0 * scale) - 0.5) * 0.16;
  float rock = smoothstep(uRock.x, uRock.y, bare);
  float layers = noise(vec2(dot(p, vec2(0.2, -0.13)), h * uStretch * 3.6 + fbm(p * 0.5) * 4.0));

  outLight = vec4(sqrt(max(dot(normal, uMoon), 0.0) * lit), open, rock, clamp(layers * 0.6 + fbm(p * 2.7) * 0.6, 0.0, 1.0));
  outSlope = vec4(normal.xz * 0.5 + 0.5, clamp((h + 24.0) / 128.0, 0.0, 1.0), litSea);
}`;

const CLOUD_TILE = /* glsl */ `
precision highp float;
precision highp int;
layout(location = 0) out vec4 outClouds;
uniform float uSize;
${NOISE}
float tiled(vec2 p, float period) {
  vec2 cell = floor(p);
  vec2 f = quintic(p - cell);
  vec2 shift = vec2(period * 3.0);
  return mix(
    mix(random2(mod(cell, period) + shift).x, random2(mod(cell + vec2(1.0, 0.0), period) + shift).x, f.x),
    mix(random2(mod(cell + vec2(0.0, 1.0), period) + shift).x, random2(mod(cell + 1.0, period) + shift).x, f.x),
    f.y);
}
float bubbles(vec2 p, float period) {
  vec2 cell = floor(p);
  float nearest = 9.0;
  for (int y = -1; y <= 1; y++) {
    for (int x = -1; x <= 1; x++) {
      vec2 next = vec2(x, y);
      vec2 offset = next + random2(mod(cell + next, period) + period * 5.0) - (p - cell);
      nearest = min(nearest, dot(offset, offset));
    }
  }
  return 1.0 - min(sqrt(nearest), 1.0);
}
float puffs(vec2 uv) {
  float sum = 0.0;
  float share = 0.5;
  float period = 4.0;
  uv += vec2(tiled(uv * 4.0, 4.0), tiled(uv * 4.0 + 2.0, 4.0)) * 0.10;
  for (int i = 0; i < 6; i++) {
    sum += share * mix(bubbles(uv * period, period), tiled(uv * period, period), 0.45);
    share *= 0.46;
    period *= 2.0;
  }
  return sum;
}
void main() {
  vec2 uv = gl_FragCoord.xy / uSize;
  float e = 1.5 / uSize;
  vec2 slope = vec2(
    puffs(uv + vec2(e, 0.0)) - puffs(uv - vec2(e, 0.0)),
    puffs(uv + vec2(0.0, e)) - puffs(uv - vec2(0.0, e))) / (2.0 * e);
  vec2 bent = uv + 0.12 * vec2(tiled(uv * 3.0, 3.0), tiled(uv * 3.0 + 1.0, 3.0));
  float soft = 0.0;
  float share = 0.5;
  float period = 3.0;
  for (int i = 0; i < 6; i++) {
    soft += share * tiled(bent * period, period);
    share *= 0.55;
    period *= 2.0;
  }
  outClouds = vec4(clamp(puffs(uv) * 1.15, 0.0, 1.0), clamp(slope * 0.06 + 0.5, 0.0, 1.0), clamp(soft * 1.3 - 0.2, 0.0, 1.0));
}`;

export interface BakedGround {
  heights: THREE.Texture;
  light: THREE.Texture;
  slope: THREE.Texture;
  dispose: () => void;
}

export interface GroundOptions {
  /** The height map; without it the distant ridges are made. */
  map: Float32Array | null;
  moon: THREE.Vector3;
  stretch: number;
  /** Steepness where bare rock starts to show and where no snow is left. */
  rock: [number, number];
  /** Height of the clouds on the map. */
  seaHeight: number;
}

/** Draws textures once on the graphics card, so every frame afterwards is cheap. */
export function createBaker(renderer: THREE.WebGLRenderer) {
  const scene = new THREE.Scene();
  const camera = new THREE.Camera();
  const triangle = new THREE.BufferGeometry();
  triangle.setAttribute("position", new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const screen = new THREE.Mesh(triangle);
  screen.frustumCulled = false;
  scene.add(screen);

  const pass = (fragmentShader: string, uniforms: Record<string, THREE.IUniform>, defines = {}) =>
    new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3,
      vertexShader: "void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }",
      fragmentShader,
      uniforms,
      defines,
      depthTest: false,
      depthWrite: false,
      blending: THREE.NoBlending,
    });

  const heightUniforms = {
    tMap: { value: null as THREE.Texture | null },
    uSpan: { value: NEAR_SPAN },
    uSize: { value: NEAR_SIZE },
    uLowest: { value: 0 },
    uRelief: { value: 0.5 },
  };
  const lightUniforms = {
    tHeights: { value: null as THREE.Texture | null },
    uSpan: { value: NEAR_SPAN },
    uSize: { value: NEAR_SIZE },
    uStretch: { value: 1 },
    uMoon: { value: new THREE.Vector3() },
    uRock: { value: new THREE.Vector2() },
    uSeaHeight: { value: 0 },
  };
  const nearPass = pass(HEIGHTS, heightUniforms);
  const farPass = pass(HEIGHTS, heightUniforms, { FAR: 1 });
  const lightPass = pass(LIGHT, lightUniforms);
  const cloudPass = pass(CLOUD_TILE, { uSize: { value: CLOUD_SIZE } });

  const draw = (material: THREE.Material, target: THREE.WebGLRenderTarget) => {
    const before = renderer.getRenderTarget();
    screen.material = material;
    renderer.setRenderTarget(target);
    renderer.render(scene, camera);
    renderer.setRenderTarget(before);
  };
  const smooth = {
    generateMipmaps: true,
    minFilter: THREE.LinearMipmapLinearFilter,
    magFilter: THREE.LinearFilter,
    anisotropy: 8,
    depthBuffer: false,
  } as const;

  return {
    ground({ map, moon, stretch, rock, seaHeight }: GroundOptions): BakedGround {
      const size = map ? NEAR_SIZE : FAR_SIZE;
      const span = map ? NEAR_SPAN : FAR_SPAN;
      const heights = new THREE.WebGLRenderTarget(size, size, {
        minFilter: THREE.NearestFilter,
        magFilter: THREE.NearestFilter,
        depthBuffer: false,
      });
      const light = new THREE.WebGLRenderTarget(size, size, { ...smooth, count: 2 });
      const mapTexture = map && new THREE.DataTexture(map, GRID, GRID, THREE.RedFormat, THREE.FloatType);
      if (mapTexture) mapTexture.needsUpdate = true;

      heightUniforms.tMap.value = mapTexture;
      heightUniforms.uLowest.value = map ? map.reduce((low, height) => Math.min(low, height), Infinity) : 0;
      heightUniforms.uRelief.value = map ? 0.5 : 5;
      lightUniforms.tHeights.value = heights.texture;
      lightUniforms.uStretch.value = stretch;
      lightUniforms.uMoon.value.copy(moon);
      lightUniforms.uRock.value.set(...rock);
      lightUniforms.uSeaHeight.value = seaHeight;
      for (const uniforms of [heightUniforms, lightUniforms]) {
        uniforms.uSpan.value = span;
        uniforms.uSize.value = size;
      }
      draw(map ? nearPass : farPass, heights);
      draw(lightPass, light);
      mapTexture?.dispose();
      return {
        heights: heights.texture,
        light: light.textures[0],
        slope: light.textures[1],
        dispose() {
          heights.dispose();
          light.dispose();
        },
      };
    },
    clouds() {
      const target = new THREE.WebGLRenderTarget(CLOUD_SIZE, CLOUD_SIZE, {
        ...smooth,
        wrapS: THREE.RepeatWrapping,
        wrapT: THREE.RepeatWrapping,
      });
      draw(cloudPass, target);
      return target;
    },
    dispose() {
      triangle.dispose();
      for (const material of [nearPass, farPass, lightPass, cloudPass]) material.dispose();
    },
  };
}
