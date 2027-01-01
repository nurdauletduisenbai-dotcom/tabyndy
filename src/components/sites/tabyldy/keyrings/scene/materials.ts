import {
  type Material,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Vector3,
  type WebGLProgramParametersWithUniforms,
} from "three";
import type { MaterialRole } from "./parts-file";

const RIDGES = /* glsl */ `#include <common>
uniform vec3 uAxis;
uniform mat3 normalMatrix;
varying float vShade;
varying vec3 vModel;
varying vec3 vModelNormal;

// One rounded thread per unit of h; fades out before the lines get finer than a pixel.
float ridge(float h, out float fade) {
  fade = 1. - smoothstep(.22, .62, fwidth(h));
  float d = fract(h) * 2. - 1.;
  return sign(d) * d * d * abs(d);
}`;

/** Layers 0.2 mm high on the walls, 0.42 mm wide threads on flat tops. */
const LAYER_LINES = /* glsl */ `#include <normal_fragment_maps>
vec3 modelNormal = normalize(vModelNormal);
float up = dot(modelNormal, uAxis);
float layerFade;
float layer = ridge(dot(vModel, uAxis) / .2, layerFade);
vec3 bump = uAxis * layer * .42 * layerFade * smoothstep(1., .75, abs(up));
vec3 across = normalize(cross(uAxis, vec3(.6, .7, .38)));
float threadFade;
float thread = ridge(dot(vModel, across) / .42, threadFade);
bump += across * thread * .16 * threadFade * smoothstep(.985, .999, abs(up));
normal = normalize(normal + normalMatrix * bump * faceDirection);`;

/** Baked shading in the gaps, tinted by the plastic so that light colours do not turn grey. */
const BAKED_SHADING = /* glsl */ `#include <aomap_fragment>
float shade = clamp(vShade, 0., 1.);
shade = mix(.12, 1., smoothstep(.02, .92, shade));
vec3 tinted = mix(vec3(shade), pow(vec3(shade), vec3(1.) - diffuseColor.rgb * .55), .8);
reflectedLight.indirectDiffuse *= tinted;
reflectedLight.indirectSpecular *= shade;
reflectedLight.directDiffuse *= mix(vec3(1.), tinted, .4);
reflectedLight.directSpecular *= mix(1., shade, .6);
#ifdef USE_CLEARCOAT
clearcoatSpecularIndirect *= shade;
#endif`;

/** Printed plastic: visible layer lines and baked shading. */
function plastic(color: string) {
  const material = new MeshPhysicalMaterial({
    color,
    roughness: 0.46,
    clearcoat: 0.18,
    clearcoatRoughness: 0.5,
  });
  const axis = { value: new Vector3(0, 0, 1) };
  material.onBeforeCompile = (shader: WebGLProgramParametersWithUniforms) => {
    shader.uniforms.uAxis = axis;
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        "#include <common>\nattribute float aShade;\nvarying float vShade;\nvarying vec3 vModel;\nvarying vec3 vModelNormal;",
      )
      .replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nvShade = aShade;\nvModel = position;\nvModelNormal = normal;",
      );
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", RIDGES)
      .replace("#include <normal_fragment_maps>", LAYER_LINES)
      .replace("#include <aomap_fragment>", BAKED_SHADING);
  };
  return material;
}

export type KeyringMaterials = Record<MaterialRole, Material> & {
  a: MeshPhysicalMaterial;
  b: MeshPhysicalMaterial;
};

export const createMaterials = (): KeyringMaterials => ({
  a: plastic("#efece4"),
  b: plastic("#e5600f"),
  c: plastic("#8b9095"),
  white: plastic("#f3f1ec"),
  ink: plastic("#1a1c1e"),
  dark: new MeshStandardMaterial({ color: "#26282a", roughness: 0.5 }),
  steel: new MeshStandardMaterial({ color: "#c9cdd1", roughness: 0.2, metalness: 1 }),
});
