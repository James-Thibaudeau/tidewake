// Several rigid things drawn as one: a body's parts (explorer.js), a moored ship's fittings (boat/moored.js).
//
// Each part goes on hanging where it hung and moving as it moved. What is drawn is one shape with all of them in it, every
// point still in its own part's space (so seams and grain lie as they did) and with the number of its part, and the matrices
// of the parts as three's bones: one bone a point, no blending. So the picture is the one there was, for a draw in place of a dozen.
//
//   new Joined(root, parts, material)       what they look like: one draw
//   new Joined(root, parts, material, true) their ink: one more (`joinedInk`); with a fifth, the `skeleton` of what it is the ink of, where the parts are the same
//
// A part is { node, geo, wide, color, still }: the thing it hangs on, its shape, how wide its ink is (a share of the ink
// material's), its colour where the material had one of its own, and whether it is always drawn. A part whose node (or anything
// the node hangs under) is hidden isn't drawn, nor is one out of sight: what is drawn is one run of the shape, from the first
// part that shows to the last, asked afresh for every camera and every shadow map. So put what goes together next to each other, and what
// is often hidden at an end (hidden in the middle it is folded up to nothing: not seen, but still counted).
//
// The material must know of the bones: a toon material with `JOINS` as its patch, an ink one from `joinedInk`.
import * as THREE from 'three';
import { outlineMaterial, outlineGeometry } from './toon.js';

const BONE = 'mat4 boneMatX = getBoneMatrix( skinIndex.x );';
/** Three's skinning with one bone a point, and its normals right where a part is drawn out more one way than another (a mast). */
const oneBone = (text) => `#ifdef USE_SKINNING\n#define ONE_BONE\n#endif\n${text
  .replace('#include <skinbase_vertex>', `#ifdef USE_SKINNING\n${BONE}\n#endif`)
  .replace('#include <skinnormal_vertex>', '#ifdef USE_SKINNING\n{ mat3 b = mat3( boneMatX ); objectNormal = mat3( cross( b[ 1 ], b[ 2 ] ), cross( b[ 2 ], b[ 0 ] ), cross( b[ 0 ], b[ 1 ] ) ) * objectNormal; }\n#endif')
  .replace('#include <skinning_vertex>', '#ifdef USE_SKINNING\ntransformed = ( boneMatX * vec4( transformed, 1.0 ) ).xyz;\n#endif')}`;

/** For toonMaterial: the material draws joined things as well as single ones. */
export const JOINS = { onBeforeCompile: (shader) => { shader.vertexShader = oneBone(shader.vertexShader); }, cacheKey: 'one-bone' };

/** An outline material (toon.js) for joined things and nothing else. */
export function joinedInk(width, color) {
  const m = outlineMaterial(width, color), compile = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = (shader) => { compile(shader); shader.vertexShader = oneBone(shader.vertexShader); };
  m.customProgramCacheKey = () => `${key}|one-bone`;
  m.onBeforeRender = () => {}; // (its shape has its outline normals from the start: there is no copy to swap in)
  delete m.userData.outline;
  m.userData.oneBone = true;   // (render/motion.js)
  return m;
}

/** Bones that are sent to the graphics card before the picture is begun, and only when one of them has moved (the townsfolk's too: ashore/town-folk-art.js). */
export class Bones extends THREE.Skeleton {
  constructor(nodes) { super(nodes, nodes.map(() => new THREE.Matrix4())); }

  /** Where bone `i` is now. */
  place(i) { return this.bones[i].matrixWorld; }

  update() {
    const out = this.boneMatrices;
    let moved = false;
    for (let i = 0; i < this.bones.length; i++) {
      const e = this.place(i).elements;
      for (let k = 0; k < 16; k++) { const v = Math.fround(e[k]); if (out[i * 16 + k] !== v) { out[i * 16 + k] = v; moved = true; } }
    }
    if (!moved || !this.boneTexture) return;
    this.boneTexture.needsUpdate = true;
    // Sent now, while three is still looking over what there is to draw. Left to three it goes when the shape's turn comes, in the
    // middle of the picture, and the graphics card has to put the picture down for it and take it up again: dearer than the draws saved.
    _renderer?.initTexture(this.boneTexture);
  }
}

/** The parts as bones: where each is now, seen from what they all hang under (in doubles: far out at sea the world's own numbers are too coarse). */
class Parts extends Bones {
  constructor(root, nodes) {
    super(nodes);
    this.root = root;
  }

  place(i) { return shown(this.bones[i], this.root.parent) ? _m.multiplyMatrices(_back, this.bones[i].matrixWorld) : NOTHING; }

  update() {
    _back.copy(this.root.matrixWorld).invert();
    super.update();
  }
}
const NOTHING = new THREE.Matrix4().makeScale(0, 0, 0), _back = new THREE.Matrix4(), _m = new THREE.Matrix4(), _sphere = new THREE.Sphere(), _frustum = new THREE.Frustum(), _box = new THREE.Box3();

/** What draws (there is one), known from the first shape drawn. */
let _renderer = null;
/** For the `onBeforeRender` of whatever else hangs on `Bones`. */
export const drawnBy = (renderer) => { _renderer = renderer; };

/** Is `node` shown, and all it hangs under up to `root`? */
function shown(node, root) {
  for (let o = node; o && o !== root; o = o.parent) if (!o.visible) return false;
  return true;
}

export class Joined extends THREE.SkinnedMesh {
  constructor(root, parts, material, ink = false, bones = null) {
    const { geometry, runs } = join(root, parts, ink);
    super(geometry, material);
    this.name = ink ? 'joined ink' : 'joined';
    this.parts = parts.map((P, i) => ({ node: P.node, still: !!P.still, from: runs[i][0], count: runs[i][1], sphere: runs[i][2], box: runs[i][3] }));
    geometry.computeBoundingBox = () => { geometry.boundingBox = this.bounds(new THREE.Box3()); };
    this.bindMode = THREE.DetachedBindMode; // (the points are the root's: this hangs straight under it, unmoved)
    this.bind(bones || new Parts(this, parts.map((P) => P.node)), new THREE.Matrix4());
    this.boundingSphere = geometry.boundingSphere; // (three's own takes every point through its bone; here it only says how near this is, for the order things are drawn in)
    root.add(this);
  }

  /** Draw from the first part that shows in `frustum` to the last. Does any? */
  show(frustum) {
    let from = Infinity, to = 0;
    for (const P of this.parts) {
      if (P.from < from || P.from + P.count > to) {
        if (!shown(P.node, this.parent) || !(P.still || frustum.intersectsSphere(_sphere.copy(P.sphere).applyMatrix4(P.node.matrixWorld)))) continue;
        from = Math.min(from, P.from);
        to = Math.max(to, P.from + P.count);
      }
    }
    this.geometry.setDrawRange(to ? from : 0, to ? to - from : 0);
    return to > 0;
  }

  /** The box round the parts that are shown, as they hang now. */
  bounds(box) {
    _back.copy(this.matrixWorld).invert();
    for (const P of this.parts) if (shown(P.node, this.parent)) box.union(_box.copy(P.box).applyMatrix4(_m.multiplyMatrices(_back, P.node.matrixWorld)));
    return box;
  }

  // three asks this once for the picture, and then for each shadow map just before it draws it; the picture itself comes after the shadow maps
  intersectsFrustum(frustum) { return this.show(frustum); }
  onBeforeRender(renderer, scene, camera) {
    _renderer = renderer;
    this.show(_frustum.setFromProjectionMatrix(_m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), camera.coordinateSystem, camera.reversedDepth));
  }

  /** Take it down and free what it owns (the parts and the material are others'). */
  dispose() {
    this.removeFromParent();
    this.geometry.dispose();
    this.skeleton.dispose();
  }
}

/** One shape of all the parts': { geometry, runs: [first, count, sphere, box] of each }. */
function join(root, parts, ink) {
  const total = parts.reduce((n, { geo }) => n + geo.attributes.position.count, 0), indexed = parts.some(({ geo }) => geo.index), g = new THREE.BufferGeometry(), runs = [], index = indexed ? [] : null;
  const list = (name, size, Kind = Float32Array, norm = false) => { const a = new Kind(total * size); g.setAttribute(name, new THREE.BufferAttribute(a, size, norm)); return a; };
  const position = list('position', 3), normal = list('normal', 3), bone = list('skinIndex', 4, Uint8Array), weight = list('skinWeight', 4, Uint8Array, true);
  const line = ink && list('outlineNormal', 3), wide = ink && list('aWide', 1), color = !ink && list('color', 3), surf = !ink && parts.some(({ geo }) => geo.attributes.aSurf) && list('aSurf', 1);
  const whole = root.getWorldScale(_v).x || 1;
  let at = 0, most = 0;
  parts.forEach((P, i) => {
    const { geo } = P, A = geo.attributes, n = A.position.count, tint = P.color;
    position.set(A.position.array, at * 3);
    normal.set(A.normal.array, at * 3);
    for (let k = at; k < at + n; k++) { bone[k * 4] = i; weight[k * 4] = 255; }
    if (ink) {
      line.set(outlineGeometry(geo).attributes.outlineNormal.array, at * 3);
      wide.fill(P.wide ?? 1, at, at + n);
    } else {
      if (A.color) color.set(A.color.array, at * 3); else color.fill(1, at * 3, (at + n) * 3);
      if (tint) for (let k = at * 3; k < (at + n) * 3; k += 3) { color[k] *= tint.r; color[k + 1] *= tint.g; color[k + 2] *= tint.b; }
      if (A.aSurf) surf.set(A.aSurf.array, at);
    }
    if (!geo.boundingSphere) geo.computeBoundingSphere();
    const from = indexed ? index.length : at, sphere = geo.boundingSphere.clone();
    if (indexed) for (let k = 0, all = geo.index?.count ?? n; k < all; k++) index.push(at + (geo.index ? geo.index.getX(k) : k));
    runs.push([from, indexed ? index.length - from : n, sphere, new THREE.Box3().setFromBufferAttribute(A.position)]);
    most = Math.max(most, sphere.radius * P.node.getWorldScale(_v).x / whole);
    at += n;
  });
  if (indexed) g.setIndex(index);
  // (as big as its biggest part, and no bigger: render/sea-picture.js leaves a ship's small parts out by this)
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), most);
  return { geometry: g, runs };
}
const _v = new THREE.Vector3();
