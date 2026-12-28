// A dive site seen from the deck (Phase 23.6; dive.js says where and when): a
// patch of pale water with something dark in it, by the site's kind (a wreck's
// hull in two halves, a reef garden's coral heads, a kelp forest's stalks, an
// iceberg's foot, the drowned court's walls and columns, the edge where the lip
// of the Deep drops away), and once the site is charted a small marker buoy with a red
// flag riding beside it.
//
// The patch is one disc lying on the waves (as an island's shallows do), drawn
// by one shader that takes the kind; it takes the shadows on the sea and
// follows the live sea's zones. Built the first time a site comes near, and
// shown only while it is: there are never more than one or two.
import * as THREE from 'three';
import { WAVE_GLSL, NOISE_GLSL, waveUniforms, waveHeight, followSea } from './waves.js';
import { CAST_GLSL, takeCast } from './sea-shadow.js';
import { ringUniforms } from './world.js';
import { merge, part as plainPart, propMaterial, thinOutline } from './props.js';
import { made, making } from './made.js';
import { TAU } from './util.js';
import { fogUniforms } from './render/air.js';

const VIEW = 1100;      // m: further off than this a site isn't drawn
export const PATCH = 26; // m: how far out the pale water runs (its edge wanders a little)
const BUOY = 9;         // m from the middle: clear of the dark shape, and of the ship lying over it
const KIND = { reef: 0, kelp: 1, wreck: 2, ice: 3, court: 4, deep: 5 };

const vert = /* glsl */ `
${WAVE_GLSL}
varying vec2 vAt;
varying vec3 vWorld;
#include <fog_pars_vertex>
void main() {
  vAt = position.xz;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  wp.y = waveHeight(wp.xz) + position.y;
  vWorld = wp.xyz;
  vec4 mvPosition = viewMatrix * wp;
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;
const frag = /* glsl */ `
uniform vec3 uLight;
uniform float uTime;
uniform float uKind;
varying vec2 vAt;
varying vec3 vWorld;
${NOISE_GLSL}
${CAST_GLSL}
#include <fog_pars_fragment>
// half a hull seen from above, its middle at the origin: 1 inside
float half_hull(vec2 p, float len, float wide) {
  float t = clamp(p.x / len, 0.0, 1.0);
  return step(0.0, p.x) * step(p.x, len) * step(abs(p.y), wide * (1.0 - t * t));
}
void main() {
  vec3 sun = castTint(vWorld); // (asked before any pixel is dropped: it looks at its neighbours)
  float r = length(vAt), sway = sin(uTime * 0.7 + vAt.x * 0.25) * 0.5;
  // the whole thing swims a little, as the bottom does through moving water
  vec2 p = vAt + vec2(sin(uTime * 0.9 + vAt.y * 0.35), cos(uTime * 0.8 + vAt.x * 0.3)) * 0.35;
  float lump = vnoise(vAt * 0.16 + 5.0) - 0.5;
  float edge = ${PATCH.toFixed(1)} * (0.84 + 0.26 * lump);
  if (r > edge) discard;
  float inner = step(r, edge * 0.72 + lump * 3.0);
  float dark = 0.0; vec3 shade = vec3(0.05, 0.27, 0.34);
  if (uKind < 0.5) {
    dark = step(0.56, vnoise(p * 0.3 + 9.0)) * step(r, 17.0);
    shade = vec3(0.13, 0.42, 0.40);
  } else if (uKind < 1.5) {
    vec2 q = p + vec2(sway, 0.0);
    dark = step(0.6, vnoise(q * vec2(0.85, 0.3) + 2.0)) * step(r, 18.0 + lump * 4.0);
    shade = vec3(0.06, 0.33, 0.22);
  } else if (uKind < 2.5) {
    vec2 b = p - vec2(1.4, 0.0), s = p + vec2(1.6, -0.8);
    s = vec2(s.x * 0.94 - s.y * 0.34, s.x * 0.34 + s.y * 0.94);
    dark = max(half_hull(b, 14.0, 3.9), half_hull(vec2(-s.x, s.y), 10.0, 4.1));
    dark = max(dark, step(abs(p.y - 5.4 - p.x * 0.2), 0.45) * step(abs(p.x - 2.0), 5.0)); // (her mast, beside her)
  } else if (uKind > 4.5) {
    // the sea floor stops: pale on one side of a ragged line, and on the other nothing at all
    dark = step(1.5 + (vnoise(vec2(p.x * 0.28, 3.0)) - 0.5) * 9.0, p.y);
    shade = mix(vec3(0.02, 0.10, 0.20), vec3(0.01, 0.05, 0.12), step(9.0, p.y + lump * 6.0));
  } else if (uKind > 3.5) {
    // walls round a square, a gap for its gate, and what is left of its columns
    vec2 q = abs(p - vec2(0.0, 1.0));
    float ring = step(max(q.x, q.y), 11.0) * step(9.4, max(q.x, q.y));
    ring *= 1.0 - step(abs(p.x), 2.2) * step(p.y, 0.0);
    ring *= step(0.3, vnoise(p * 0.45 + 3.0));
    vec2 c = fract((p + 6.0) / 4.6) - 0.5;
    float cols = step(length(c) * 4.6, 0.95) * step(max(q.x, q.y), 8.0) * step(1.4, abs(p.x));
    float hall = step(11.0, p.x) * step(p.x, 19.0) * step(abs(abs(p.y - 1.0) - 3.2), 0.7);
    dark = max(max(ring, cols), hall);
    shade = vec3(0.12, 0.36, 0.36);
  } else {
    dark = step(r, 12.0 + 9.0 * (vnoise(vec2(atan(p.y, p.x) * 1.6 + 7.0, 1.0)) - 0.5));
    shade = mix(vec3(0.07, 0.30, 0.44), vec3(0.72, 0.92, 0.96), step(r, 5.0 + lump * 5.0));
  }
  vec3 pale = uKind > 4.5 ? vec3(0.22, 0.62, 0.72) : (uKind > 3.5 ? vec3(0.44, 0.88, 0.78) : (uKind > 2.5 ? vec3(0.62, 0.90, 0.94) : vec3(0.37, 0.88, 0.82)));
  gl_FragColor = vec4(mix(pale, shade, dark) * uLight * sun, mix(0.36 + inner * 0.2, 0.74, dark));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;

const mats = new Map();
function patchMaterial(kind) {
  if (!mats.has(kind)) {
    mats.set(kind, followSea(takeCast(new THREE.ShaderMaterial({
      uniforms: { ...fogUniforms(), ...waveUniforms, ...ringUniforms, uKind: { value: KIND[kind] ?? 2 } },
      vertexShader: vert, fragmentShader: frag, transparent: true, depthWrite: false, fog: true,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    }))));
  }
  return mats.get(kind);
}

let disc = null, buoyGeo = null;
/** The patch's disc: rings close enough to ride the waves as the sea under it does. */
function discGeometry() {
  if (disc) return disc;
  disc = new THREE.RingGeometry(0.01, PATCH, 48, 14).rotateX(-Math.PI / 2).translate(0, 0.2, 0);
  return disc;
}
function buoyGeometry() {
  if (buoyGeo) return buoyGeo;
  const part = making(plainPart);
  buoyGeo = merge([
    part(new THREE.CylinderGeometry(0.6, 0.78, 0.7, 12), made('planed', '#f4efe4'), { y: 0.15 }),
    part(new THREE.CylinderGeometry(0.5, 0.6, 0.45, 12), made('planed', '#d8342c'), { y: 0.72 }),
    part(new THREE.CylinderGeometry(0.2, 0.5, 0.3, 12), made('planed', '#f4efe4'), { y: 1.08 }),
    part(new THREE.CylinderGeometry(0.06, 0.07, 2.4, 6), made('spar', '#3b2614'), { y: 2.3 }),
    // the flag: a diver's down there, red with a white bar
    part(new THREE.BoxGeometry(0.05, 0.75, 1.15), '#d8342c', { y: 3.05, z: 0.6 }),
    part(new THREE.BoxGeometry(0.07, 0.2, 1.3), '#ffffff', { y: 3.05, z: 0.6, rx: 0.55 }),
  ]);
  return buoyGeo;
}

/** One site's things, at (0, 0) in a group of its own: the patch, and the buoy (hidden until it is charted). */
export function buildSiteAtSea(site) {
  const group = new THREE.Group(), turn = ((site.seed >>> 0) % 628) / 100;
  group.name = `site:${site.id}`;
  const patch = new THREE.Mesh(discGeometry(), patchMaterial(site.kind));
  patch.rotation.y = turn;
  patch.frustumCulled = false;
  const buoy = new THREE.Group();
  buoy.add(new THREE.Mesh(buoyGeometry(), propMaterial), new THREE.Mesh(buoyGeometry(), thinOutline));
  buoy.position.set(Math.cos(turn + 1.3) * BUOY, 0, Math.sin(turn + 1.3) * BUOY);
  buoy.visible = false;
  group.add(patch, buoy);
  return { group, patch, buoy, phase: turn % TAU,
    /** The buoy rides the sea at (x, z), its flag swinging with the swell. */
    ride(x, z, t) {
      const b = buoy.position;
      b.y = waveHeight(x + b.x, z + b.z) + 0.1;
      buoy.rotation.set(Math.sin(t * 1.3 + this.phase) * 0.09, turn, Math.cos(t * 1.1 + this.phase) * 0.09);
    } };
}

export class SeaDive {
  constructor(scene) {
    this.scene = scene;
    this.built = new Map(); // site id -> buildSiteAtSea's
  }

  /** Each frame: what is near the boat drawn, a buoy on each site in `charted` (state.dive.sites); nothing at all with `on` false. */
  update(sites, charted, at, t, on = true) {
    for (const s of sites) {
      const near = on && Math.hypot(s.x - at.x, s.z - at.z) < VIEW;
      let B = this.built.get(s.id);
      if (!B) {
        if (!near) continue;
        B = buildSiteAtSea(s);
        B.group.position.set(s.x, 0, s.z);
        this.scene.add(B.group);
        this.built.set(s.id, B);
      }
      B.group.visible = near;
      if (!near) continue;
      B.buoy.visible = !!charted[s.id]?.seen;
      if (B.buoy.visible) B.ride(s.x, s.z, t);
    }
  }
}
