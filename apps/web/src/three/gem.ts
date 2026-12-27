import * as THREE from 'three';
import { cut, type Cut, type CutId, type Facet, type V3 } from '@eleve/atelier';
import { panorama, type Room } from './light';

// Light is followed through each stone against its real facet planes. At every facet it splits by the Fresnel equations:
// some leaves, bent by the stone's refractive index (a little differently for red, green and blue), and the rest turns back inside.
// Nothing here glows. What you see is the room, rearranged.
export type GemKind = 'diamond' | 'sapphire' | 'emerald' | 'ruby' | 'amethyst' | 'champagne' | 'onyx';
/** Refractive index for red, green and blue, and light lost per millimetre. The same figures as studio/kit.py. */
const OPTICS: Record<Exclude<GemKind, 'onyx'>, { n: V3; a: V3 }> = {
  diamond: { n: [2.408, 2.4215, 2.446], a: [0, 0, 0] }, champagne: { n: [2.408, 2.4215, 2.446], a: [0.012, 0.035, 0.075] },
  sapphire: { n: [1.762, 1.768, 1.778], a: [0.3, 0.215, 0.058] }, ruby: { n: [1.762, 1.768, 1.778], a: [0.03, 0.5, 0.34] }, emerald: { n: [1.574, 1.58, 1.588], a: [0.33, 0.082, 0.165] }, amethyst: { n: [1.543, 1.548, 1.556], a: [0.085, 0.23, 0.05] },
};
const vertex = /* glsl */ `
  out vec3 vP; flat out vec3 vN; flat out vec3 vEye; flat out mat3 vTurn; flat out float vSize;
  void main() {
    #ifdef USE_INSTANCING
      mat4 w = modelMatrix * instanceMatrix;
    #else
      mat4 w = modelMatrix;
    #endif
    vP = position; vN = normal; vEye = (inverse(w) * vec4(cameraPosition, 1.)).xyz; vSize = length(w[0].xyz); vTurn = mat3(normalize(w[0].xyz), normalize(w[1].xyz), normalize(w[2].xyz));
    gl_Position = projectionMatrix * viewMatrix * w * vec4(position, 1.);
  }`;
const fragment = /* glsl */ `
  precision highp float;
  in vec3 vP; flat in vec3 vN; flat in vec3 vEye; flat in mat3 vTurn; flat in float vSize;
  uniform vec4 planes[FACETS]; uniform vec3 index; uniform vec3 absorb; uniform sampler2D room; uniform float frost; uniform float gain; uniform float spin; uniform int bounces;
  float blur = 0.;
  vec3 look(vec3 d) { d = vTurn * d; float a = atan(d.x, d.z) + spin; return textureLod(room, vec2(a * .15915494 + .5, asin(clamp(d.y, -1., 1.)) * .31830989 + .5), blur).rgb; }
  float fresnel(float ci, float ct, float n1, float n2) { float s = (n1 * ci - n2 * ct) / (n1 * ci + n2 * ct), p = (n1 * ct - n2 * ci) / (n1 * ct + n2 * ci); return .5 * (s * s + p * p); }
  vec3 grain(vec3 p) { return fract(sin(vec3(dot(p, vec3(127.1, 311.7, 74.7)), dot(p, vec3(269.5, 183.3, 246.1)), dot(p, vec3(113.5, 271.9, 124.6)))) * 43758.5453) - .5; }
  void main() {
    vec3 rd = normalize(vP - vEye), n = vN; blur = frost * 5.5; float n0 = index.y, ci = max(dot(-rd, n), .001), st = sqrt(max(0., 1. - ci * ci)) / n0, ct = sqrt(1. - st * st), F = fresnel(ci, ct, 1., n0);
    vec3 color = look(reflect(rd, n)) * F, t = normalize(refract(rd, n, 1. / n0)), p = vP - vN * 1e-4, keep = vec3(1. - F);
    for (int b = 0; b < bounces; b++) {
      float far = 1e4; vec3 m = vec3(0., 1., 0.);
      for (int i = 0; i < FACETS; i++) { float d = dot(planes[i].xyz, t); if (d > 1e-5) { float k = (planes[i].w - dot(planes[i].xyz, p)) / d; if (k < far && k > -1e-4) { far = k; m = planes[i].xyz; } } }
      far = max(far, 0.); p += t * far; keep *= exp(-absorb * far * vSize); 
      float c = dot(t, m), s2 = n0 * n0 * (1. - c * c), R = 1.;
      if (s2 < 1.) R = fresnel(c, sqrt(1. - s2), n0, 1.);
      // The colours part as they leave. The spread is widened a little to stand for the parting on the way in, which is not traced.
      vec3 spread = mix(vec3(n0), index, 1.7), out3 = vec3(0.); vec3 r = refract(t, -m, spread.x), g = refract(t, -m, spread.y), u = refract(t, -m, spread.z);
      if (dot(r, r) > 0.) out3.r = look(r).r; if (dot(g, g) > 0.) out3.g = look(g).g; if (dot(u, u) > 0.) out3.b = look(u).b;
      color += keep * out3 * (1. - min(R, 1.)); keep *= R; t = reflect(t, m); p -= m * 1e-4; if (max(keep.r, max(keep.g, keep.b)) < .02) break;
    }
    color += keep * look(t) * .35;
    // An unpolished skin scatters: it shows the room as a soft glow, with only a hint of what lies behind.
    if (frost > 0.) { blur = 6.; vec3 skin = look(n) * .3 + look(normalize(n + vec3(.3, .8, .2))) * .14; float speck = grain(floor(vP * 160.)).x; color = mix(color, skin * (1. + speck * .09), min(frost, .74)); }
    gl_FragColor = vec4(color * gain, 1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

/** Flat-shaded triangles from the polished facets. */
export function facetGeometry(faces: Cut['faces'], facets: Facet[]): THREE.BufferGeometry {
  const p: number[] = [], n: number[] = []; for (const f of faces) for (let k = 1; k < f.points.length - 1; k++) for (const v of [f.points[0]!, f.points[k]!, f.points[k + 1]!]) { p.push(...v); n.push(...facets[f.facet]!.n); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); return g;
}
const geometries = new Map<CutId, THREE.BufferGeometry>();
export const cutGeometry = (id: CutId) => { let g = geometries.get(id); if (!g) { const c = cut(id); g = facetGeometry(c.faces, c.facets); geometries.set(id, g); } return g; };
export const planesOf = (facets: Facet[], count = facets.length) => Array.from({ length: count }, (_, i) => { const f = facets[i]; return f ? new THREE.Vector4(...f.n, f.d) : new THREE.Vector4(0, 1, 0, 50); });

export function gemMaterial(kind: GemKind, planes: THREE.Vector4[], room: Room, bounces = 6): THREE.Material {
  if (kind === 'onyx') return new THREE.MeshPhysicalMaterial({ color: 0x050506, roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.03 });
  const o = OPTICS[kind];
  return new THREE.ShaderMaterial({ vertexShader: vertex, fragmentShader: fragment, defines: { FACETS: planes.length }, uniforms: { planes: { value: planes }, index: { value: new THREE.Vector3(...o.n) }, absorb: { value: new THREE.Vector3(...o.a) }, room: { value: panorama(room) }, frost: { value: 0 }, gain: { value: kind === 'diamond' || kind === 'champagne' ? 1 : 1.5 }, spin: { value: 0 }, bounces: { value: bounces } } });
}
