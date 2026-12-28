// Cel-shading helpers: a 2-band gradient for MeshToonMaterial, a cel rim
// light (three-custom-shader-material) and inverted-hull outline materials
// that push each corner out one way, so the ink stays closed at hard edges.
import * as THREE from 'three';
import CustomShaderMaterial from 'three-custom-shader-material/vanilla';
import { drawing, INK_WIDTH_GLSL, INK_TO_EYE } from './render/drawing.js';
import { surfacePatch, NO_SURFACE } from './render/toon-light.js';

let gradient = null;
export function toonGradient() {
  if (gradient) return gradient;
  const data = new Uint8Array([110, 255]);
  gradient = new THREE.DataTexture(data, data.length, 1, THREE.RedFormat);
  gradient.minFilter = THREE.NearestFilter;
  gradient.magFilter = THREE.NearestFilter;
  gradient.generateMipmaps = false;
  gradient.needsUpdate = true;
  return gradient;
}

// HDR multiplier for lamp glow colours: above 1.0 they feed the bloom pass.
export const glowBoost = { value: 1 };

// Shared by every toon material; fx.js drives them each frame (strength 0 = off).
export const rimUniforms = {
  uRimColor: { value: new THREE.Color(1, 0.95, 0.85) },
  uRimStrength: { value: 0 },
  uRimDir: { value: new THREE.Vector3(0, 1, 0) }, // toward the sun, in view space
};

// A hard-edged rim on the sun-facing side of silhouettes, tinted by the
// surface colour so it reads as light catching the edge, not a white halo.
// Up-facing surfaces are left out: at grazing angles a deck or a ledge would
// otherwise light up as a whole band rather than an edge. So are double-sided
// sheets (sails, flags): seen edge-on, the whole sheet would light up. And so
// are flat faces, a wall or a plank: a rim is where a thing curves away from
// you, and a wall seen edge-on at sunset lit up from end to end. `bend` is how
// much it curves, one over the radius in metres: from about 25 m across, less.
const RIM_FRAG = /* glsl */ `
uniform vec3 uRimColor;
uniform float uRimStrength;
uniform vec3 uRimDir;
vec3 csmRim = vec3(0.0);
void main() {
#if !defined(FLAT_SHADED) && !defined(DOUBLE_SIDED)
  if (uRimStrength > 0.0) {
    vec3 n = normalize(vNormal);
    float fres = 1.0 - clamp(dot(n, normalize(vViewPosition)), 0.0, 1.0);
    // sun-side edges, plus every silhouette when the sun is behind the subject
    float lit = max(smoothstep(0.0, 0.35, dot(n, uRimDir)), smoothstep(0.2, 0.8, -uRimDir.z) * 0.8);
    float up = inverseTransformDirection(n, viewMatrix).y;
    float bend = length(fwidth(vNormal)) / max(length(fwidth(vViewPosition)), 1e-5);
    float rim = smoothstep(0.6, 0.66, fres) * lit * (1.0 - smoothstep(0.45, 0.8, up)) * smoothstep(0.02, 0.08, bend);
    vec3 tint = diffuse;
    #if defined(USE_COLOR) || defined(USE_COLOR_ALPHA)
      tint *= vColor.rgb;
    #endif
    csmRim = uRimColor * mix(vec3(0.55), tint, 0.6) * (rim * uRimStrength);
  }
#endif
}`;

// The library has no emissive hook for toon materials, so add the rim to
// the emissive term ourselves (after lighting, before fog).
const RIM_PATCH = {
  csmRim: { '#include <emissivemap_fragment>': '#include <emissivemap_fragment>\n\ttotalEmissiveRadiance += csmRim;' },
};

/**
 * A MeshToonMaterial with the rim light patched in. `patch` keeps a
 * material's own onBeforeCompile/cache key working alongside it;
 * `rim: false` skips the rim (terrain: big gentle slopes read as all-rim).
 */
export function toonMaterial(params = {}, patch = {}) {
  const base = new THREE.MeshToonMaterial(params);
  surfacePatch(base, patch); // (what it is made of: render/toon-light.js)
  const m = patch.rim === false ? base : new CustomShaderMaterial({ baseMaterial: base, fragmentShader: RIM_FRAG, uniforms: rimUniforms, patchMap: RIM_PATCH });
  m.defaultAttributeValues = NO_SURFACE;
  return m;
}

export function toon(color, opts = {}) {
  return toonMaterial({ color, gradientMap: toonGradient(), ...opts });
}

// Pushes vertices out along their normals and renders back faces only.
// Works with InstancedMesh too (instancing chunk is kept).
// It pushes along `outlineNormal`, not the mesh's own normals: see outlineGeometry.
export function outlineMaterial(width = 0.06, color = 0x1b2233) {
  const m = new THREE.MeshBasicMaterial({ color, side: THREE.BackSide });
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uOutline = { value: width };
    shader.uniforms.uInkPixel = drawing.ink;
    shader.vertexShader = INK_WIDTH_GLSL + 'uniform float uOutline;\nattribute vec3 outlineNormal;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>',
      // (before its first draw a shape has no outline normals yet: then it uses its own)
      'vec3 inkDir = dot(outlineNormal, outlineNormal) > 1e-8 ? outlineNormal : normalize(normal);\n' +
      INK_TO_EYE + 'vec3 transformed = position + inkDir * inkWidth(uOutline, inkToEye, position);'
    );
  };
  m.customProgramCacheKey = () => 'outline3' + width;
  m.userData.outline = true;
  m.userData.width = width; // (render/motion.js draws it again where it was)
  m.onBeforeRender = (renderer, scene, camera, geo, object) => { object.geometry = outlineGeometry(geo); };
  inks.push(new WeakRef(m));
  return m;
}
const inks = []; // every outline material there is, for as long as something else holds on to it

/** Outlines left out of a picture too small to show them (render/sea-picture.js), and back. */
export function showInk(on) {
  for (let i = inks.length - 1; i >= 0; i--) {
    const m = inks[i].deref();
    if (m) m.visible = on; else inks.splice(i, 1);
  }
}

// Outline normals. Pushed out along a mesh's own normals, the hull splits at
// every hard edge: the faces meeting at a corner each have their own copy of
// it and each copy moves its own way, leaving gaps in the ink. So every corner
// gets one direction for all its copies: the average of the faces that meet
// there. (Lengthening it so each face moves out the full width made rocks,
// pebbles and bushes far too heavy where their faces meet steeply.) Smooth
// shapes come out as they were.
//
// No outline needs setting up: on its first draw an outline mesh swaps its
// shape for a copy that carries `outlineNormal` (three.js binds a shape's
// attributes once, before that first draw, so an attribute added to the shape
// itself then would never be used). The outline uses the mesh's own normals for
// that one frame; inkOutlines does the swap at once, for a picture that is
// drawn only once (the gallery). The copy reads the shape's own arrays but
// through attributes of its own, so it has buffers of its own on the graphics
// card: a level that disposes its geometry on the way out (ashore.js) can
// dispose the copy without pulling the buffers from under a shared prop. If
// the vertices move (the creator reshapes faces), the copy follows.
const copies = new WeakMap();   // shape -> its outline copy
const sources = new WeakMap();  // outline copy -> { geo: the shape, version: of its positions }

const borrow = (a) => a && new THREE.BufferAttribute(a.array, a.itemSize, a.normalized);

export function outlineGeometry(geo) {
  const made = sources.get(geo);
  if (made) return refresh(geo, made);
  const old = copies.get(geo);
  if (old) return refresh(old, sources.get(old));
  if (!geo.attributes.normal) geo.computeVertexNormals();
  const copy = new THREE.BufferGeometry();
  copy.setAttribute('position', borrow(geo.attributes.position));
  copy.setAttribute('normal', borrow(geo.attributes.normal));
  copy.setAttribute('outlineNormal', new THREE.BufferAttribute(outlineNormals(geo), 3));
  if (geo.index) copy.setIndex(borrow(geo.index));
  copy.groups = geo.groups;
  copy.drawRange = geo.drawRange;
  if (!geo.boundingSphere) geo.computeBoundingSphere();
  copy.boundingSphere = geo.boundingSphere;
  copy.boundingBox = geo.boundingBox;
  copies.set(geo, copy);
  sources.set(copy, { geo, version: geo.attributes.position.version });
  return copy;
}

/**
 * The outline copy of a shape whose owner moves the vertices itself, every frame
 * (explorer-cloth.js): it turns the outline's directions along with the points,
 * so they aren't worked out again from the start each time.
 */
export function ownOutline(geo) {
  const copy = outlineGeometry(geo);
  sources.get(copy).own = true;
  return copy;
}

// The copy as the shape is now: the same arrays (or a new copy if the shape
// got new ones), and new directions if its vertices moved.
function refresh(copy, made) {
  if (made.own) return copy;
  const { geo } = made, pos = geo.attributes.position;
  if (pos.array !== copy.attributes.position.array || geo.attributes.normal?.array !== copy.attributes.normal.array
    || geo.index?.array !== copy.index?.array) {
    copies.delete(geo);
    return outlineGeometry(geo);
  }
  if (made.version !== pos.version) {
    copy.attributes.position.needsUpdate = true;
    copy.attributes.normal.needsUpdate = true;
    copy.attributes.outlineNormal.array.set(outlineNormals(geo));
    copy.attributes.outlineNormal.needsUpdate = true;
    made.version = pos.version;
  }
  return copy;
}

/** Give every outline under `root` its outline copy now, before it is drawn. */
export function inkOutlines(root) {
  root.traverse((o) => { if (o.isMesh && o.material?.userData?.outline) o.geometry = outlineGeometry(o.geometry); });
}

const _a = new THREE.Vector3(), _n = new THREE.Vector3();

export function outlineNormals(geo) {
  const pos = geo.attributes.position;
  if (!geo.attributes.normal) geo.computeVertexNormals();
  const nor = geo.attributes.normal;
  const count = pos.count;
  // Group the vertices by where they are; keep each group's different normals.
  const groupOf = new Map(), group = new Int32Array(count), faces = [];
  for (let i = 0; i < count; i++) {
    const key = Math.round(pos.getX(i) * 1e4) + ',' + Math.round(pos.getY(i) * 1e4) + ',' + Math.round(pos.getZ(i) * 1e4);
    let g = groupOf.get(key);
    if (g === undefined) { g = faces.length; groupOf.set(key, g); faces.push([]); }
    group[i] = g;
    _n.fromBufferAttribute(nor, i);
    if (_n.lengthSq() < 1e-12) continue;
    _n.normalize();
    const list = faces[g];
    let seen = false;
    for (let k = 0; k < list.length && !seen; k += 3) seen = _n.x * list[k] + _n.y * list[k + 1] + _n.z * list[k + 2] > 0.999;
    if (!seen) list.push(_n.x, _n.y, _n.z);
  }
  // One direction per group. Faces that point opposite ways (two parts back
  // to back) cancel out; those vertices keep their own normals.
  const dir = new Float32Array(faces.length * 3), own = new Uint8Array(faces.length);
  for (let g = 0; g < faces.length; g++) {
    const list = faces[g];
    _a.set(0, 0, 0);
    for (let k = 0; k < list.length; k += 3) _a.x += list[k], _a.y += list[k + 1], _a.z += list[k + 2];
    if (_a.length() < 0.2 * (list.length / 3)) { own[g] = 1; continue; }
    _a.normalize();
    dir[g * 3] = _a.x; dir[g * 3 + 1] = _a.y; dir[g * 3 + 2] = _a.z;
  }
  const out = new Float32Array(count * 3), wide = geo.attributes.aInk;
  for (let i = 0; i < count; i++) {
    const g = group[i];
    if (own[g]) {
      _n.fromBufferAttribute(nor, i);
      if (_n.lengthSq() > 1e-12) _n.normalize();
      out[i * 3] = _n.x; out[i * 3 + 1] = _n.y; out[i * 3 + 2] = _n.z;
    } else {
      out[i * 3] = dir[g * 3]; out[i * 3 + 1] = dir[g * 3 + 1]; out[i * 3 + 2] = dir[g * 3 + 2];
    }
    // (a shape may ask for a thinner line in places: outfit-kit.js. Never none at all, which the shader takes for not worked out yet)
    if (wide) for (let k = 0, w = Math.max(0.002, wide.getX(i)); k < 3; k++) out[i * 3 + k] *= w;
  }
  return out;
}

// Simple outline by scaling a clone of the mesh (good for convex shapes).
export function scaledOutline(mesh, scale = 1.06, color = 0x1b2233) {
  const o = new THREE.Mesh(mesh.geometry, new THREE.MeshBasicMaterial({ color, side: THREE.BackSide }));
  o.position.copy(mesh.position);
  o.rotation.copy(mesh.rotation);
  o.scale.copy(mesh.scale).multiplyScalar(scale);
  return o;
}
