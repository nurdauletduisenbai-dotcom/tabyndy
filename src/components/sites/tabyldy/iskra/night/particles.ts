import * as THREE from "three";

const DOT = "float edge = max(1.0 - length(gl_PointCoord - 0.5) * 2.0, 0.0);";

interface PointsOptions {
  count: number;
  attributes: Record<string, number>;
  vertexShader: string;
  fragmentShader: string;
  renderOrder: number;
}

/** Glowing points: brighter where they overlap. */
function createPoints({ count, attributes, vertexShader, fragmentShader, renderOrder }: PointsOptions) {
  const geometry = new THREE.BufferGeometry();
  for (const [name, size] of Object.entries({ position: 3, ...attributes })) {
    geometry.setAttribute(name, new THREE.BufferAttribute(new Float32Array(count * size), size));
  }
  const uniforms = {
    uHeight: { value: 800 },
    uTime: { value: 0 },
    uDrift: { value: new THREE.Vector3() },
  };
  const points = new THREE.Points(
    geometry,
    new THREE.ShaderMaterial({
      uniforms,
      vertexShader: `uniform float uHeight; uniform float uTime; varying vec4 vColor;\n${vertexShader}`,
      fragmentShader: `varying vec4 vColor;\nvoid main() { ${DOT} ${fragmentShader} }`,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  points.frustumCulled = false;
  points.renderOrder = renderOrder;
  return { points, uniforms, attribute: (name: string) => geometry.attributes[name] as THREE.BufferAttribute };
}

const random = (from: number, to: number) => from + Math.random() * (to - from);

/** Direction across the band of the Milky Way for a camera that looks along `face`. */
export function galaxyPole(face: number) {
  const towards = (turn: number, height: number) =>
    new THREE.Vector3(
      Math.sin(face + turn) * Math.cos(height),
      Math.sin(height),
      -Math.cos(face + turn) * Math.cos(height),
    );
  return towards(0.3, 0.05).cross(towards(-0.14, 0.8)).normalize();
}

const STARS = 8000;
const STAR_DISTANCE = 3000;

function createStars() {
  const stars = createPoints({
    count: STARS,
    attributes: { aColor: 4, aSize: 1 },
    vertexShader: /* glsl */ `
      attribute vec4 aColor;
      attribute float aSize;
      void main() {
        vColor = aColor;
        vColor.a *= 0.85 + 0.15 * sin(uTime * 1.9 + aSize * 40.0);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = aSize * uHeight / 844.0;
      }`,
    fragmentShader: /* glsl */ `
      float a = (smoothstep(0.4, 0.9, edge) * 1.25 + 0.35 * edge * edge * edge) * vColor.a;
      gl_FragColor = vec4(vColor.rgb * a, a);`,
    // After the sky, before the clouds.
    renderOrder: 2.4,
  });
  const [position, color, size] = ["position", "aColor", "aSize"].map(stars.attribute);
  const pole = galaxyPole(0);
  const right = new THREE.Vector3(0, 1, 0).cross(pole).normalize();
  const up = pole.clone().cross(right);
  const direction = new THREE.Vector3();
  for (let i = 0; i < STARS; i++) {
    const angle = random(0, Math.PI * 2);
    const isInBand = i % 5 < 2;
    if (isInBand) {
      const across = (Math.random() + Math.random() + Math.random() - 1.5) * 0.24;
      direction
        .copy(right)
        .multiplyScalar(Math.cos(angle))
        .addScaledVector(up, Math.sin(angle))
        .addScaledVector(pole, across)
        .normalize();
      if (direction.y < 0) direction.negate();
    } else {
      const height = Math.asin(0.98 * Math.random());
      direction.set(Math.sin(angle) * Math.cos(height), Math.sin(height), Math.cos(angle) * Math.cos(height));
    }
    const bright = Math.random() ** 9;
    const warmth = Math.random();
    const alpha = isInBand ? random(0.16, 0.5) : 0.36 + 0.44 * Math.random() + 0.4 * bright;
    position.setXYZ(i, direction.x * STAR_DISTANCE, direction.y * STAR_DISTANCE + 40, direction.z * STAR_DISTANCE);
    color.setXYZW(
      i,
      0.78 + 0.22 * warmth,
      0.86 + 0.06 * warmth,
      1 - 0.2 * warmth,
      alpha * Math.min(Math.asin(direction.y) / 0.35 + 0.05, 1),
    );
    size.setX(i, 1.7 + 0.9 * Math.random() + 3 * bright);
  }
  return stars;
}

const FLAKES = 750;

/** Snow falls in a box that always stays around the camera. */
function createSnow() {
  const snow = createPoints({
    count: FLAKES,
    attributes: { aSize: 1 },
    vertexShader: /* glsl */ `
      attribute float aSize;
      uniform vec3 uDrift;
      const float SCALE = 64.0;
      const float BOX = 6.5 * SCALE;
      void main() {
        vec3 sway = vec3(sin(uTime * 0.6 + aSize * 50.0), 0.0, cos(uTime * 0.5 + aSize * 70.0)) * 0.05;
        vec3 p = position * BOX + (uDrift + sway) * SCALE;
        p = cameraPosition + (fract((p - cameraPosition) / BOX) - 0.5) * BOX;
        vec4 seen = viewMatrix * vec4(p, 1.0);
        float depth = -seen.z / SCALE;
        float alpha = (0.35 + 0.65 * aSize) * smoothstep(0.25, 0.9, depth) * (1.0 - smoothstep(2.0, 3.2, depth));
        vColor = vec4(0.80, 0.87, 1.0, alpha * 0.9);
        gl_Position = projectionMatrix * seen;
        gl_PointSize = depth > 0.0
          ? clamp((0.006 + 0.011 * aSize * aSize) * uHeight * 1.4 / depth, 1.6, uHeight * 0.012)
          : 0.0;
      }`,
    fragmentShader: /* glsl */ `
      float a = edge * edge * (1.6 - 0.6 * edge) * vColor.a * 0.62;
      gl_FragColor = vec4(vColor.rgb * a, a);`,
    renderOrder: 6,
  });
  for (let i = 0; i < FLAKES; i++) {
    snow.attribute("position").setXYZ(i, Math.random(), Math.random(), Math.random());
    snow.attribute("aSize").setX(i, Math.random());
  }
  return snow;
}

const SPARKS = 1000;
const TAIL = 9;
const FIREWORK_COLORS = ["#ffc95e", "#ff6a2b", "#ff3f56", "#6fc3ff", "#fff0cf", "#63ffc6", "#d98bff"].map(
  (color) => new THREE.Color(color),
);
const FLASH_FADE_S = 1.1;

function createSparks() {
  const sparks = createPoints({
    count: SPARKS * TAIL,
    attributes: { aSpeed: 3, aColor: 3, aLife: 4 },
    vertexShader: /* glsl */ `
      attribute vec3 aSpeed;
      attribute vec3 aColor;
      attribute vec4 aLife; // start, duration, size, place in the tail
      void main() {
        float age = uTime - aLife.x - aLife.w * 0.026;
        float share = (uTime - aLife.x) / aLife.y;
        if (age < 0.0 || share >= 1.0) {
          gl_Position = vec4(9.0, 9.0, 9.0, 1.0);
          gl_PointSize = 0.0;
          vColor = vec4(0.0);
          return;
        }
        const float DRAG = 1.75;
        float flown = (1.0 - exp(-DRAG * age)) / DRAG;
        vec3 p = position + aSpeed * flown;
        p.y += 30.0 / DRAG * (flown - age);
        float tail = 1.0 - aLife.w / ${TAIL}.0;
        float twinkle = share > 0.5
          ? 0.45 + 0.55 * sin(uTime * 36.0 + aLife.x * 50.0 + position.x + aSpeed.x * 3.0)
          : 1.0;
        float white = max(1.0 - share * 6.0, 0.0) * 0.8 + 0.25 * step(aLife.w, 0.5);
        vColor = vec4(mix(aColor, vec3(1.0), white), pow(1.0 - share, 1.15) * tail * tail * twinkle);
        vec4 seen = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * seen;
        gl_PointSize = clamp(aLife.z * (0.35 + 0.65 * tail) * uHeight / -seen.z, 1.5, uHeight * 0.05);
      }`,
    fragmentShader: /* glsl */ `
      float c = edge * edge * (0.55 + 2.6 * edge * edge * edge) * vColor.a;
      gl_FragColor = vec4(vColor.rgb * c, c);`,
    renderOrder: 5,
  });
  sparks.attribute("aLife").array.fill(-99);
  return sparks;
}

export interface Flash {
  position: THREE.Vector3;
  color: THREE.Color;
  strength: number;
}

/** Stars, falling snow and a few fireworks behind the mountain. */
export function createParticles() {
  const stars = createStars();
  const snow = createSnow();
  const sparks = createSparks();
  const group = new THREE.Group();
  group.add(stars.points, snow.points, sparks.points);

  const flashes: Flash[] = [0, 1, 2].map(() => ({
    position: new THREE.Vector3(),
    color: new THREE.Color(),
    strength: 0,
  }));
  const power = [0, 0, 0];
  const drift = snow.uniforms.uDrift.value;
  let nextSpark = 0;
  let nextFlash = 0;
  let time = 0;
  let burningUntil = 0;

  const explode = (x: number, y: number, z: number, lightColor: THREE.Color, size: number) => {
    const color = FIREWORK_COLORS[Math.floor(Math.random() * FIREWORK_COLORS.length)];
    const [position, speed, tint, life] = ["position", "aSpeed", "aColor", "aLife"].map(sparks.attribute);
    const count = Math.round(150 * size);
    for (let i = 0; i < count; i++) {
      // Evenly over a sphere.
      const height = Math.asin(1 - (2 * (i + 0.5)) / count);
      const angle = 2.39996 * i;
      const velocity = random(112, 152) * (0.6 + 0.5 * size);
      const own = i % 4 ? lightColor : color;
      const lifetime = random(1.7, 2.9);
      const sparkSize = random(6, 10);
      for (let t = 0; t < TAIL; t++) {
        const at = nextSpark * TAIL + t;
        position.setXYZ(at, x, y, z);
        speed.setXYZ(
          at,
          Math.cos(angle) * Math.cos(height) * velocity,
          Math.sin(height) * velocity + 12,
          Math.sin(angle) * Math.cos(height) * velocity * 0.7,
        );
        tint.setXYZ(at, own.r, own.g, own.b);
        life.setXYZW(at, time, lifetime, sparkSize, t);
      }
      nextSpark = (nextSpark + 1) % SPARKS;
      burningUntil = Math.max(burningUntil, time + lifetime);
    }
    for (const attribute of [position, speed, tint, life]) attribute.needsUpdate = true;
    flashes[nextFlash].position.set(0.8 * x, y + 25, 0.4 * z + 24);
    flashes[nextFlash].color.copy(lightColor);
    power[nextFlash] = Math.min(size, 1.3);
    nextFlash = (nextFlash + 1) % flashes.length;
  };

  return {
    group,
    flashes,
    /** Three fireworks at once, spread wider on a wide screen. */
    burst(aspect: number) {
      const spread = THREE.MathUtils.clamp(aspect / 0.46, 1, 3);
      for (let i = 0; i < 3; i++) {
        explode((i / 2 - 0.5) * 150 * spread, random(130, 220), -random(110, 190), FIREWORK_COLORS[i], random(1.15, 1.5));
      }
    },
    /** `turn` keeps the stars in step with the mountain. */
    step(seconds: number, now: number, height: number, turn: number) {
      time = now;
      stars.points.rotation.y = turn;
      drift.x = (drift.x + 0.06 * seconds) % 6.5;
      drift.y = (drift.y - 0.13 * seconds) % 6.5;
      sparks.points.visible = time < burningUntil;
      for (const { uniforms } of [stars, snow, sparks]) {
        uniforms.uHeight.value = height;
        uniforms.uTime.value = time;
      }
      flashes.forEach((flash, i) => {
        power[i] = Math.max(power[i] - seconds / FLASH_FADE_S, 0);
        flash.strength = power[i] ** 1.6;
      });
    },
    dispose() {
      for (const { points } of [stars, snow, sparks]) {
        points.geometry.dispose();
        points.material.dispose();
      }
    },
  };
}
