// Things drawn as one (src/joined.js): you, and your ship while she lies at a pier.
//   - every bone you can wear something on is drawn, once, and what is often hidden is at the end;
//   - whatever changes your ship's look joins her afresh, she and the Redwing are joined as a town borrows them and taken apart as it gives them back;
//   - the townsfolk's bones are sent as the joined things' are;
//   - every shader that turns points by three's bones knows of one bone a point, and what is joined is drawn with such a material;
//   - and joined.js itself, run on a stand-in for three: what is drawn is the run of what shows, what is hidden folds up to nothing,
//     and the matrices are sent only when something moved, and before the picture is begun.
import { join } from 'node:path';
import { SRC, source } from './lib/source.mjs';

const text = (f) => source[join(SRC, f)] || '';
const list = (s) => [...s.matchAll(/'(\w+)'/g)].map((m) => m[1]);
/** The body of a method, by its indentation. */
const method = (f, name) => text(f).match(new RegExp(`^  ${name}\\([^)]*\\) \\{\\n([\\s\\S]*?)^  \\}`, 'm'))?.[1];
/** Whatever changes how a ship looks. (setShip goes through applyUpgrades.) */
const LOOKS = [['boat/rig.js', 'applyUpgrades'], ['boat/rig.js', 'setDismasted'], ['boat/livery.js', 'setLivery'], ['boat/model.js', 'setAnchorTier'], ['boat/model.js', 'setAnchor']];

/** Just enough of three for joined.js, with nothing turned: a matrix is sixteen numbers, and its parent's is always none. */
const THREE = `
export class Matrix4 { constructor() { this.elements = [1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]; } copy(m) { this.elements = [...m.elements]; return this; } invert() { return this; }
  multiplyMatrices(a, b) { return this.copy(b); } makeScale(x, y, z) { this.elements = [x,0,0,0,0,y,0,0,0,0,z,0,0,0,0,1]; return this; } }
export class Vector3 { constructor() { this.x = 1; } }
export class Sphere { constructor(c, r) { this.radius = r; } copy(s) { this.id = s.id; return this; } clone() { return Object.assign(new Sphere(), this); } applyMatrix4() { return this; } }
export class Box3 { setFromBufferAttribute() { return this; } }
export class Frustum { setFromProjectionMatrix() { return this; } intersectsSphere() { return true; } }
export class BufferAttribute { constructor(array, size) { this.array = array; this.count = array.length / size; } }
export class BufferGeometry { constructor() { this.attributes = {}; } setAttribute(k, a) { this.attributes[k] = a; } setIndex(i) { this.index = i; } setDrawRange(start, count) { this.drawRange = { start, count }; } dispose() {} }
export class Skeleton { constructor(bones) { this.bones = bones; this.boneMatrices = new Float32Array(bones.length * 16); this.boneTexture = { set needsUpdate(v) { this.sent = (this.sent || 0) + 1; } }; } dispose() {} }
export class SkinnedMesh { constructor(g, m) { this.geometry = g; this.material = m; this.visible = true; this.matrixWorld = new Matrix4(); } bind(s) { this.skeleton = s; } removeFromParent() {} }
export const DetachedBindMode = 'detached';`;
const url = (s) => `data:text/javascript;base64,${Buffer.from(s).toString('base64')}`;

async function standIn() {
  const toon = url('export const outlineMaterial = () => ({}); export const outlineGeometry = (g) => ({ attributes: { outlineNormal: g.attributes.normal } });');
  const { Joined } = await import(url(text('joined.js').replace("from 'three'", `from '${url(THREE)}'`).replace("from './toon.js'", `from '${toon}'`)));
  const root = { visible: true, children: [], add(o) { o.parent = this; }, getWorldScale: () => ({ x: 1 }) };
  const part = (id, points) => {
    const attr = (size) => ({ array: new Float32Array(points * size).fill(0.5), count: points });
    const M = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0.1 * (id + 1), 0.7, 0.3, 1]; // (none of them a number that 32 bits hold)
    return { node: { visible: true, parent: root, matrixWorld: { elements: M }, getWorldScale: () => ({ x: 1 }) }, geo: { attributes: { position: attr(3), normal: attr(3) }, boundingSphere: { radius: 1, clone: () => ({ radius: 1, id, applyMatrix4() { return this; } }) } } };
  };
  return { Joined, root, part };
}

export default async function joined() {
  const errors = [], say = (ok, why) => { if (!ok) errors.push(why); };

  // ---- you
  const ex = text('explorer.js'), [, rigid = '', cloth = ''] = ex.match(/^const RIGID = \[(.*?)\], CLOTH = \[(.*?)\];/m) || [];
  const bones = list(text('outfits.js').match(/^export const BONES = \[(.*?)\];/m)?.[1] || ''), drawn = [...list(rigid), ...list(cloth)];
  say(bones.length > 10, 'outfits.js: no BONES found');
  for (const b of bones) say(drawn.filter((d) => d === b).length === 1, `explorer.js: what is worn on "${b}" is drawn ${drawn.filter((d) => d === b).length} times (RIGID and CLOTH)`);
  for (const d of drawn) say(bones.includes(d) || d === 'spyglass', `explorer.js: "${d}" is no bone of outfits.js`);
  say(list(rigid).at(-1) === 'spyglass', 'explorer.js: the spyglass is hidden most of the time, so it goes last in RIGID (joined.js)');

  // ---- your ship
  for (const [f, name] of LOOKS) say(/this\.remoor\(\)/.test(method(f, name) || ''), `${f}: ${name}() changes how she looks, and doesn't join her afresh (remoor, boat/moored.js)`);
  say(/this\.moor\(false\)/.test(method('boat.js', 'dispose') || ''), "boat.js: dispose() leaves a moored ship's joined shapes behind");
  const lend = method('towns.js', 'lend') || '', [before, back = ''] = lend.split('giveBack');
  say(/boat\.moor\(true\)/.test(before), 'towns.js: lend() no longer moors your ship (boat/moored.js)');
  say(/boat\.moor\(false\)/.test(back), 'towns.js: giveBack leaves your ship joined as she sails');

  say(/wing\?\.moor\(true\)/.test(before) && /wing\?\.moor\(false\)/.test(back), 'towns.js: the Redwing at the pier is not joined as your ship is, or not taken apart again');

  // ---- the townsfolk
  const folk = text('ashore/town-folk-art.js');
  say(/this\.skeleton = new Bones\(/.test(folk) && /this\.mesh\.onBeforeRender = drawnBy;/.test(folk), "ashore/town-folk-art.js: the townsfolk's bones are left for three to send in the middle of the picture (Bones, joined.js)");

  // ---- the materials
  const J = text('joined.js');
  for (const chunk of ['skinbase_vertex', 'skinnormal_vertex', 'skinning_vertex']) say(J.includes(`.replace('#include <${chunk}>'`), `joined.js: three's ${chunk} is no longer replaced`);
  for (const f of ['render/drawing.js', 'render/motion.js', 'render/toon-light.js']) say(text(f).includes('ONE_BONE'), `${f}: knows nothing of ONE_BONE any more (joined.js)`);
  say(/^const charMaterial = .*JOINS/m.test(ex), 'explorer.js: charMaterial is not made with JOINS');
  say(/toonMaterial\(.*, JOINS\)/.test(text('boat/moored.js')), 'boat/moored.js: the painted kinds are not made with JOINS');

  // ---- joined.js itself
  const { Joined, root, part } = await standIn(), parts = [part(0, 3), part(1, 6), part(2, 9), part(3, 12)], M = new Joined(root, parts, {});
  const all = { intersectsSphere: () => true }, only = (...ids) => ({ intersectsSphere: (s) => ids.includes(s.id) });
  const range = (f) => { const any = M.intersectsFrustum(f), R = M.geometry.drawRange; return any ? `${R.start}+${R.count}` : 'nothing'; };
  const is = (what, got, want) => say(got === want, `joined.js: ${what}: draws ${got}, not ${want}`);
  is('everything in sight', range(all), '0+30');
  is('the second and third in sight', range(only(1, 2)), '3+15');
  is('nothing in sight', range(only()), 'nothing');
  parts[3].node.visible = false;
  is('the last one hidden', range(all), '0+18');
  parts[1].node.visible = false;
  M.skeleton.update();
  say(M.skeleton.boneMatrices.slice(16, 31).every((v) => v === 0) && M.skeleton.boneMatrices[0] === 1, 'joined.js: a hidden part in the middle of the run is not folded up to nothing');

  const T = M.skeleton.boneTexture, sent = [];
  M.onBeforeRender({ initTexture: (t) => sent.push(t) }, null, { projectionMatrix: M.matrixWorld, matrixWorldInverse: M.matrixWorld });
  const n = T.sent;
  M.skeleton.update();
  say(T.sent === n, 'joined.js: the matrices are sent again though nothing moved');
  parts[0].node.matrixWorld.elements[12] += 0.25;
  M.skeleton.update();
  say(T.sent === n + 1, 'joined.js: something moved, and the matrices are not sent');
  say(sent.length === 1 && sent[0] === T, 'joined.js: the matrices are left for three to send in the middle of the picture (initTexture)');
  const ink = new Joined(root, parts, {}, true, M.skeleton);
  say(ink.skeleton === M.skeleton && ink.geometry.attributes.aWide?.count === 30, "joined.js: the ink doesn't share the bones it is given, or has no width a point");

  return { errors, note: `${drawn.length} parts of you, ${LOOKS.length} changes of a ship's look` };
}
