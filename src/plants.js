// What grows on an island at sea (trees, bushes, flowers, stones), drawn: world.js says where each one stands, plant-rules.js which are drawn and in
// which shape, plant-shapes.js what the light trees look like. An island has one `Plants`, or two (the Elder Grove's giants).
//
//   near ones   as ever: an instanced mesh a kind, in its full shape, and one for its ink. Its list is cut to those in the picture
//   the pool    the far ones of every kind in ONE mesh, and one for their ink: every plant of the island is laid in it once, and what is drawn is
//               the list of those that are wanted, as an index. So an island with five kinds on it is 2 draws from far off, not 10
//               On Low it has the stones, bushes and flowers near by as well, whose shape is the same either way
//   own         a kind with too many points for that (palms) has its light ones in an instanced mesh instead
//
// The lists are made anew before each picture, by three.js itself: a thing with `isLOD` is told of the camera (`update`) as a scene is gone through,
// whoever draws it: the game, a town that has borrowed the island, the gallery. The picture the sea mirrors (render/sea-picture.js) has
// lists of its own, and everything far: it is a few hundred pixels across.
//
// Shadows: a plant that is out of the picture and whose shadow may fall in it is last in its list. The picture is drawn up to
// `seen`, a shadow map to the last one that is in it (`count` and `drawRange` are changed for the while).
// What is in a list changes from frame to frame and none of it moves: `userData.still` tells render/motion.js.
import * as THREE from 'three';
import { PROPS, propMaterial, propOutline, thinOutline } from './props.js';
import { outlineMaterial, outlineNormals, ownOutline } from './toon.js';
import { INK_WIDTH_GLSL, drawing } from './render/drawing.js';
import { MIRRORED } from './render/sea-picture.js';
import { surfaceUniforms } from './render/toon-light.js';
import { treeParts, meshOf } from './plant-shapes.js';
import { PLANTS, SHADED, planesOf, ballIn, ballWhollyIn, shadowReach, shadowIn, tallOf, isFar, alwaysPooled } from './plant-rules.js';

// ------------------------------------------------------------------ shapes
const shapes = new Map();
/** Kind `type` as it is far off: { position, normal, color, surf, ink (the way its outline is pushed), index, tris }, made once. */
function farShape(type) {
  let S = shapes.get(type);
  if (!S) {
    S = PLANTS[type].light ? meshOf(treeParts(type, true)) : welded(PROPS[type]);
    const geo = geometryOf(S);
    S.ink = outlineNormals(geo);
    S.tris = S.index.length / 3;
    S.geo = PLANTS[type].own ? geo : null;
    shapes.set(type, S);
  }
  return S;
}
function geometryOf(S) {
  const g = new THREE.BufferGeometry();
  for (const [name, list, size] of [['position', S.position, 3], ['normal', S.normal, 3], ['color', S.color, 3], ['aSurf', S.surf, 1]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, size));
  g.setIndex(S.index);
  g.computeBoundingSphere();
  return g;
}
/** A prop's own shape, its points that are the same in everything told once. */
function welded(geo) {
  const A = geo.attributes, S = { position: [], normal: [], color: [], surf: [], index: [] }, known = new Map();
  const of = (a, i) => (a.itemSize === 1 ? [a.getX(i)] : [a.getX(i), a.getY(i), a.getZ(i)]);
  for (let i = 0; i < A.position.count; i++) {
    const p = of(A.position, i), n = of(A.normal, i), c = of(A.color, i), s = A.aSurf ? of(A.aSurf, i) : [0];
    const key = [...p, ...n, ...c, ...s].map((v) => Math.round(v * 1e4)).join();
    let k = known.get(key);
    if (k === undefined) { known.set(key, k = S.surf.length); S.position.push(...p); S.normal.push(...n); S.color.push(...c); S.surf.push(...s); }
    S.index.push(k);
  }
  return S;
}

// The pool's ink: each point is told the way it is pushed and how wide the ink is there, for the pool holds plants of every size and both widths of ink.
const poolInk = outlineMaterial(0.07);
poolInk.onBeforeCompile = (shader) => {
  shader.uniforms.uInkPixel = drawing.ink;
  shader.vertexShader = `${INK_WIDTH_GLSL}attribute vec3 inkWay;\nattribute float inkWide;\n${shader.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + inkWay * inkWidth(inkWide, modelViewMatrix, position);')}`;
};
poolInk.customProgramCacheKey = () => 'outline-pool';
poolInk.onBeforeRender = () => {}; // (it has its own way to be pushed: no copy of the shape is wanted)
/** A shape to fill that toon.js takes for an outline already made, and leaves as it is (the gallery has it make all there are). */
function ownHull() {
  const stub = new THREE.BufferGeometry();
  for (const name of ['position', 'normal']) stub.setAttribute(name, new THREE.Float32BufferAttribute(3, 3));
  const hull = ownOutline(stub);
  hull.deleteAttribute('outlineNormal');
  return hull;
}

// ------------------------------------------------------------------ lists
/** Where the last of `list` is that a shadow map sees, and one more. */
function lastIn(P, plants, list, n) {
  const { x, y, z, r } = plants;
  for (let k = n - 1; k >= 0; k--) { const i = list[k]; if (ballIn(P, x[i], y[i], z[i], r[i])) return k + 1; }
  return 0;
}

/** Something drawn by a list of plants: what the pool and the instanced meshes share. `mesh` is the thing itself, `ink` its outline or null. */
class Listed {
  constructor(plants, max, mesh, ink) {
    this.plants = plants; this.mesh = mesh; this.ink = ink;
    this.list = new Uint16Array(max); this.n = 0; this.seen = 0;
    this.next = new Uint16Array(max); this.k = 0;
    mesh.userData.still = true;
    mesh.userData.plants = this;
    if (ink) { ink.userData.still = true; ink.userData.plants = this; ink.frustumCulled = false; }
    // three asks this of a mesh once for the picture, just after `update`, then once for each shadow map
    this.asked = false;
    mesh.intersectsFrustum = (frustum) => {
      if (!this.asked) { this.asked = true; return this.seen > 0; }
      return (this.cast = lastIn(plants.planesFrom(frustum), plants, this.list, this.n)) > 0;
    };
    mesh.onBeforeShadow = () => this.reach(this.cast);
    mesh.onAfterShadow = () => this.reach(this.seen);
  }

  add(i) { this.next[this.k++] = i; }

  /** The new list is whole: `seen` of it are in the picture, the first `inked` of them with ink. */
  done(seen, inked) {
    const n = this.k, { list, next } = this;
    let same = n === this.n;
    for (let k = 0; same && k < n; k++) same = list[k] === next[k];
    if (!same) { this.list = next; this.next = list; this.n = n; this.write(); }
    this.seen = seen; this.inked = inked; this.k = 0; this.asked = false;
    this.mesh.visible = n > 0;
    if (this.ink) this.ink.visible = inked > 0;
    this.reach(seen);
    this.reachInk(inked);
  }
  hide() { this.mesh.visible = false; if (this.ink) this.ink.visible = false; }
}

/** Plants of one kind in one shape: an instanced mesh. */
class Crowd extends Listed {
  constructor(plants, geo, max, inkMaterial, mirrored = false) {
    const mesh = new THREE.InstancedMesh(geo, propMaterial, max), ink = inkMaterial ? new THREE.InstancedMesh(geo, inkMaterial, max) : null;
    if (plants.tint) mesh.setColorAt(0, new THREE.Color());
    if (ink) ink.instanceMatrix = mesh.instanceMatrix;
    mesh.boundingSphere = plants.ball;
    if (ink) ink.boundingSphere = plants.ball;
    if (mirrored) mesh.userData.noCast = true;
    super(plants, max, mesh, ink);
  }
  write() {
    const { at, tint } = this.plants, M = this.mesh.instanceMatrix, C = this.mesh.instanceColor;
    for (let k = 0; k < this.n; k++) {
      const i = this.list[k];
      for (let j = 0; j < 16; j++) M.array[k * 16 + j] = at[i * 16 + j];
      if (C) for (let j = 0; j < 3; j++) C.array[k * 3 + j] = tint[i * 3 + j];
    }
    for (const [a, size] of [[M, 16], [C, 3]]) if (a) { a.clearUpdateRanges(); a.addUpdateRange(0, this.n * size); a.needsUpdate = true; }
  }
  reach(n) { this.mesh.count = n; }
  reachInk(n) { if (this.ink) this.ink.count = n; }
}

/** The far plants of every kind: one mesh, drawn by an index of those in the list. */
class Pool extends Listed {
  constructor(plants, geo, ink) {
    const own = (attributes, g = new THREE.BufferGeometry()) => { for (const [k, a] of Object.entries(attributes)) g.setAttribute(k, a); g.boundingSphere = plants.ball; return g; };
    const { position, normal, color, aSurf, inkWay, inkWide } = geo.attributes, index = new THREE.BufferAttribute(new (position.count > 65535 ? Uint32Array : Uint16Array)(geo.most), 1);
    index.setUsage(THREE.DynamicDrawUsage);
    const body = own({ position, normal, color, aSurf }).setIndex(index), hull = ink ? own({ position, normal, inkWay, inkWide }, ownHull()).setIndex(index) : null;
    const mesh = new THREE.Mesh(body, propMaterial), line = ink ? new THREE.Mesh(hull, poolInk) : null;
    for (const o of [mesh, line]) if (o) o.userData.own = true; // (world.js: this shape goes when the island does)
    if (!ink) mesh.userData.noCast = true;
    super(plants, plants.n, mesh, line);
    this.index = index;
    this.ends = new Uint32Array(plants.n + 1); // how far the index is at each place in the list
  }
  write() {
    const { first, shape } = this.plants, out = this.index.array;
    let o = 0;
    for (let k = 0; k < this.n; k++) {
      const i = this.list[k], from = first[i], S = shape[i].index;
      for (let j = 0; j < S.length; j++) out[o++] = from + S[j];
      this.ends[k + 1] = o;
    }
    this.index.clearUpdateRanges(); this.index.addUpdateRange(0, o); this.index.needsUpdate = true;
  }
  reach(n) { this.mesh.geometry.setDrawRange(0, this.ends[n]); }
  reachInk(n) { this.ink?.geometry.setDrawRange(0, this.ends[n]); }
  /** What share of the first `count` numbers of the index is of the kinds `wanted` says (debug-foot.js). */
  share(count, wanted) {
    let some = 0, all = 0;
    for (let k = 0; k < this.n && this.ends[k] < count; k++) { const l = this.ends[k + 1] - this.ends[k]; all += l; if (wanted(this.plants.type[this.list[k]])) some += l; }
    return all ? some / all : 0;
  }
}

// ------------------------------------------------------------------ an island's
const _m = new THREE.Matrix4(), _v = new THREE.Vector3(), _w = new THREE.Vector3(), _n = new THREE.Matrix3();

export class Plants extends THREE.Object3D {
  /** `buckets`: what stands on the island, by kind: { type: [Matrix4, …] }, in the island's own space; `tints`, if they have any: { type: [Color, …] }. */
  constructor(buckets, tints = null) {
    super();
    this.name = 'plants';
    this.isLOD = true; this.autoUpdate = true;
    // how much of an island is drawn from further off (world.js, lod) is said by hiding whatever says it is an outline, or a detail: these are asked
    [this.outlined, this.detailed] = ['outline', 'detail'].map((lod) => { const o = new THREE.Object3D(); o.userData.lod = lod; this.add(o); return o; });
    const kinds = Object.entries(buckets).filter(([, list]) => list.length), n = this.n = kinds.reduce((s, [, list]) => s + list.length, 0);
    // (the trees first: ink goes by the front of a list, and small things have none from the middle distance)
    kinds.sort((a, b) => !!PLANTS[a[0]].small - !!PLANTS[b[0]].small);
    this.type = []; this.shape = []; this.at = new Float32Array(n * 16); this.tint = tints ? new Float32Array(n * 3) : null;
    for (const k of ['x', 'y', 'z', 'r', 'h']) this[k] = new Float32Array(n);
    this.far = new Uint8Array(n); this.first = new Uint32Array(n);
    this.kinds = [];
    let i = 0;
    for (const [type, list] of kinds) {
      const K = PLANTS[type], geo = PROPS[type];
      if (!geo.boundingBox) geo.computeBoundingBox();
      this.kinds.push({ type, K, from: i, to: i + list.length });
      list.forEach((m, k) => {
        const e = m.elements, B = geo.boundingSphere, high = Math.hypot(e[4], e[5], e[6]), wide = Math.max(Math.hypot(e[0], e[1], e[2]), high, Math.hypot(e[8], e[9], e[10]));
        this.type.push(type);
        this.at.set(e, i * 16);
        if (tints) tints[type][k].toArray(this.tint, i * 3);
        _v.copy(B.center).applyMatrix4(m);
        this.x[i] = _v.x; this.y[i] = _v.y; this.z[i] = _v.z;
        this.r[i] = B.radius * wide * 1.05 + 0.3; // (and its ink, and what a light one stands out by)
        this.h[i] = geo.boundingBox.max.y * high;
        i++;
      });
    }
    this.ball = new THREE.Sphere();
    this.measure();
    this.planes = new Float64Array(24); this.others = new Float64Array(24);
    this.marked = !!surfaceUniforms.uSurfMaps.value; // (things have marks on them near by: not on Low)
    this.build();
  }

  /** The ball round them all. */
  measure() {
    const box = new THREE.Box3();
    for (let i = 0; i < this.n; i++) box.expandByPoint(_v.set(this.x[i], this.y[i], this.z[i]));
    box.getCenter(this.ball.center);
    this.ball.radius = 0;
    for (let i = 0; i < this.n; i++) this.ball.radius = Math.max(this.ball.radius, this.ball.center.distanceTo(_v.set(this.x[i], this.y[i], this.z[i])) + this.r[i]);
  }

  build() {
    this.lists = []; // drawn in the picture…
    this.mirrored = []; // …and in the one the sea mirrors
    for (const Q of this.kinds) {
      const { type, K, from, to } = Q, count = to - from, ink = K.ink ? (K.ink === propOutline.userData.width ? propOutline : thinOutline) : null;
      const list = (geo, line, mirror = false) => { const C = new Crowd(this, geo, count, line, mirror); C.type = type; (mirror ? this.mirrored : this.lists).push(C); return C; };
      if (!alwaysPooled(K, this.marked)) Q.near = list(PROPS[type], ink);
      if (K.own) { const { geo } = farShape(type); Q.far = list(geo, ink); Q.mirror = list(geo, null, true); }
      if (K.loose) Q.mirror = list(PROPS[type], null, true);
    }
    const pooled = this.kinds.filter(({ K }) => !K.own && !K.loose);
    if (pooled.length) {
      const geo = this.lay(pooled), pool = new Pool(this, geo, true), mirror = new Pool(this, geo, false);
      this.lists.push(pool); this.mirrored.push(mirror);
      for (const Q of pooled) { Q.far = pool; Q.near ||= pool; Q.mirror = mirror; }
    }
    for (const L of [...this.lists, ...this.mirrored]) { this.add(L.mesh); if (L.ink) this.add(L.ink); L.hide(); }
  }

  /** Every plant of `kinds` laid out in one shape. */
  lay(kinds) {
    let points = 0, most = 0;
    for (const { type, from, to } of kinds) { const S = farShape(type); points += S.surf.length * (to - from); most += S.index.length * (to - from); }
    const pos = new Float32Array(points * 3), nor = new Float32Array(points * 3), col = new Float32Array(points * 3), surf = new Float32Array(points), way = new Float32Array(points * 3), wide = new Float32Array(points);
    let o = 0;
    for (const { type, K, from, to } of kinds) {
      const S = farShape(type), many = S.surf.length;
      for (let i = from; i < to; i++) {
        this.first[i] = o; this.shape[i] = S;
        _m.fromArray(this.at, i * 16); _n.getNormalMatrix(_m);
        const e = this.at, a = i * 16, size = Math.hypot(e[a], e[a + 1], e[a + 2]);
        for (let k = 0; k < many; k++, o++) {
          _v.fromArray(S.position, k * 3).applyMatrix4(_m).toArray(pos, o * 3);
          _v.fromArray(S.normal, k * 3).applyMatrix3(_n).normalize().toArray(nor, o * 3);
          // (pushed as an instance's ink is: with the plant's own stretch, and as much wider as it is bigger)
          _v.fromArray(S.ink, k * 3); _w.set(0, 0, 0).applyMatrix4(_m); _v.applyMatrix4(_m).sub(_w).divideScalar(size).toArray(way, o * 3);
          wide[o] = K.ink * size;
          for (let c = 0; c < 3; c++) col[o * 3 + c] = S.color[k * 3 + c] * (this.tint ? this.tint[i * 3 + c] : 1);
          surf[o] = S.surf[k];
        }
      }
    }
    const geo = new THREE.BufferGeometry();
    for (const [name, list, size] of [['position', pos, 3], ['normal', nor, 3], ['color', col, 3], ['aSurf', surf, 1], ['inkWay', way, 3], ['inkWide', wide, 1]]) geo.setAttribute(name, new THREE.BufferAttribute(list, size));
    geo.most = most;
    return geo;
  }

  /** `frustum`'s planes, in the island's own space. */
  planesFrom(frustum) {
    const e = this.matrixWorld.elements, P = this.others;
    frustum.planes.forEach(({ normal: q, constant }, i) => {
      for (let k = 0; k < 3; k++) P[i * 4 + k] = q.x * e[k * 4] + q.y * e[k * 4 + 1] + q.z * e[k * 4 + 2];
      P[i * 4 + 3] = q.x * e[12] + q.y * e[13] + q.z * e[14] + constant;
    });
    return P;
  }

  /** The way the sun's light goes, in the island's own space, if shadows are drawn in this scene (fx.js: the rig), or null. */
  light() {
    let top = this;
    while (top.parent) top = top.parent;
    const rig = top.children.find((o) => o.name === 'fx-shadow-rig'), sun = rig?.visible && rig.children.find((o) => o.isDirectionalLight);
    return sun ? _w.copy(sun.target.position).sub(sun.position).transformDirection(_m.copy(this.matrixWorld).invert()) : null;
  }

  /** three.js, as it goes through a scene to draw it with `camera`: make the lists for this picture. */
  update(camera) {
    const mirror = camera.name === MIRRORED, { planes: P, x, y, z, r, h, far, ball } = this, lens = camera.projectionMatrix.elements[5];
    planesOf(_m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(this.matrixWorld).elements, P);
    const eye = _v.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(_m.copy(this.matrixWorld).invert()), sun = mirror ? null : this.light();
    for (const L of mirror ? this.lists : this.mirrored) L.hide();
    const lists = mirror ? this.mirrored : this.lists, { center: c, radius } = ball;
    const all = ballWhollyIn(P, c.x, c.y, c.z, radius), any = all || ballIn(P, c.x, c.y, c.z, radius);
    const throws = !all && sun && eye.distanceTo(c) - radius < SHADED * 2 && shadowIn(P, c.x, c.y, c.z, radius, sun.x, sun.y, sun.z, shadowReach(c.y, radius, sun.y));
    if (!any && !throws) { for (const L of lists) L.hide(); return; }
    // in two goes: those in the picture, then those that only throw a shadow into it. A plant is judged near or far once, in the first
    for (const L of lists) { L.trees = 0; L.view = 0; }
    const cast = this.casting ||= new Uint8Array(this.n);
    let casting = false;
    for (const Q of this.kinds) {
      const { K } = Q;
      if (K.detail && !this.detailed.visible) continue;
      for (let i = Q.from; i < Q.to; i++) {
        const seen = all || (any && ballIn(P, x[i], y[i], z[i], r[i]));
        cast[i] = 0;
        if (!seen && !(throws && shadowIn(P, x[i], y[i], z[i], r[i], sun.x, sun.y, sun.z, shadowReach(y[i], r[i], sun.y)))) continue;
        if (!mirror) { const d = Math.hypot(x[i] - eye.x, y[i] - eye.y, z[i] - eye.z); far[i] = isFar(far[i], K, d, tallOf(h[i], d, lens), this.marked) ? 1 : 0; }
        if (!seen) { cast[i] = 1; casting = true; continue; }
        const L = mirror ? Q.mirror : far[i] ? Q.far : Q.near;
        L.add(i); L.view++;
        if (!K.small) L.trees++;
      }
    }
    if (casting) for (const Q of this.kinds) for (let i = Q.from; i < Q.to; i++) if (cast[i]) { cast[i] = 0; (far[i] ? Q.far : Q.near).add(i); }
    for (const L of lists) L.done(L.view, !this.outlined.visible ? 0 : !this.detailed.visible ? L.trees : L.view);
  }
}
