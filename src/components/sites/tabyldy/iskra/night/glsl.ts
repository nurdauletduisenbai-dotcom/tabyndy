/** Pieces shared by the shaders of the night scene. */

/** Same random numbers on every graphics card: an integer hash (pcg2d) instead of sin(). */
export const NOISE = /* glsl */ `
uvec2 pcg(uvec2 q) {
  q = q * 1664525u + 1013904223u;
  q.x += q.y * 1664525u;
  q.y += q.x * 1664525u;
  q ^= q >> 16u;
  q.x += q.y * 1664525u;
  q.y += q.x * 1664525u;
  q ^= q >> 16u;
  return q;
}
vec2 random2(vec2 cell) {
  return vec2(pcg(uvec2(ivec2(cell) + 32768))) / 4294967296.0;
}
vec2 quintic(vec2 f) { return f * f * f * (f * (f * 6.0 - 15.0) + 10.0); }
float noise(vec2 p) {
  vec2 cell = floor(p);
  vec2 f = quintic(p - cell);
  return mix(
    mix(random2(cell).x, random2(cell + vec2(1.0, 0.0)).x, f.x),
    mix(random2(cell + vec2(0.0, 1.0)).x, random2(cell + vec2(1.0, 1.0)).x, f.x),
    f.y);
}
float fbm(vec2 p) {
  float sum = 0.0;
  float share = 0.5;
  for (int i = 0; i < 5; i++) {
    sum += share * noise(p);
    p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.3;
    share *= 0.5;
  }
  return sum;
}`;

/** Heights from -24 to 104 mm, stored in two colour channels: 8 bits are too few for smooth slopes. */
export const HEIGHT_CODE = /* glsl */ `
float unpackHeight(vec4 t) { return (t.r * 65280.0 + t.g * 255.0) / 65535.0 * 128.0 - 24.0; }
vec2 packHeight(float height) {
  float v = clamp((height + 24.0) / 128.0, 0.0, 0.99999) * 65535.0;
  float high = floor(v / 256.0);
  return vec2(high, v - high * 256.0) / 255.0;
}`;

/** Values every visible material shares. */
export const SCENE_UNIFORMS = /* glsl */ `
uniform vec3 uEye;
uniform vec3 uMoon;
uniform float uTime;
uniform float uSea;
uniform float uDistance;
uniform vec3 uFlashAt[3];
uniform vec3 uFlashColor[3];`;

/** Night light: sky glow, haze, firework flashes and the final "film" look. */
export const NIGHT = /* glsl */ `
float grain(vec2 p) {
  p = fract(p * vec2(0.1031, 0.1030));
  p += dot(p, p.yx + 33.33);
  return fract((p.x + p.y) * p.x);
}
// Dark above, cold light near the horizon, a halo around the moon, a trace of warmth low down.
vec3 skyColor(vec3 ray) {
  float toMoon = max(dot(ray, uMoon), 0.0);
  float height = pow(smoothstep(-0.04, 0.60, ray.y), 0.62);
  vec3 color = mix(vec3(0.0056, 0.0185, 0.0510), vec3(0.0003, 0.0012, 0.0060), height);
  color += vec3(0.050, 0.085, 0.150) * (0.22 * pow(toMoon, 5.0) + 0.34 * pow(toMoon, 30.0));
  float low = exp(-abs(ray.y + 0.01) * 16.0);
  return color + vec3(0.022, 0.011, 0.005) * low * (0.3 + 0.7 * smoothstep(-0.3, 0.9, ray.z));
}
vec3 flashes(vec3 point, vec3 normal, float wrap) {
  vec3 sum = vec3(0.0);
  for (int i = 0; i < 3; i++) {
    vec3 toFlash = uFlashAt[i] - point;
    float far2 = dot(toFlash, toFlash);
    float facing = dot(normal, toFlash) / sqrt(far2) * (1.0 - wrap) + wrap;
    sum += uFlashColor[i] * max(facing, 0.0) / (1.0 + far2 / 5200.0);
  }
  return sum;
}
vec3 haze(vec3 color, vec3 point) {
  vec3 ray = point - uEye;
  float along = length(ray);
  ray /= along;
  float share = 1.0 - exp(-max(along - uDistance * 0.75, 0.0) / 900.0);
  return mix(color, skyColor(vec3(ray.x, max(ray.y, 0.015), ray.z)) * 1.05, share);
}
// Soft highlights, sRGB, and grain that hides banding in the dark gradient.
vec4 film(vec3 color, float alpha) {
  color = 1.0 - exp(-color * 1.55);
  vec3 curve = 1.055 * pow(max(color, 1e-5), vec3(1.0 / 2.4)) - 0.055;
  color = mix(12.92 * color, curve, step(0.0031308, color));
  color += (grain(gl_FragCoord.xy + fract(uTime) * 61.0) - 0.5) / 90.0;
  return vec4(max(color, 0.0) * alpha, alpha);
}`;

/** The cloud texture holds puff height, its slope and a softer noise; it repeats without seams. */
export const CLOUDS = /* glsl */ `
uniform sampler2D tClouds;
vec4 clouds(vec2 p, float level) { return textureLod(tClouds, p, level); }
float cloudSwell(vec2 p) { return mix(8.0, 22.0, smoothstep(60.0, 420.0, length(p))); }
vec2 driftNear(vec2 p) { return p / 150.0 + uTime * vec2(0.0036, 0.0010); }
vec2 driftFar(vec2 p) { return vec2(p.y, -p.x) / 590.0 + vec2(0.37, 0.11) - uTime * vec2(0.0009, 0.0014); }`;

/** Distant ridges are pressed down so that only their crests rise above the clouds. */
export const SINK = /* glsl */ `
float sink(float height) { return 16.0 * (1.0 - smoothstep(8.0, 88.0, height)); }`;
