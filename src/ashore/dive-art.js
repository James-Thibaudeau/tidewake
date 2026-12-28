// How a dive site looks (Phase 23.3): a laid-out site (dive-layout.js) drawn
// from the kit's shapes (dive-kit.js) in the water's materials (dive-water.js).
//   the sea floor   sand over the whole reach of the longest hose, following the
//                   ground you walk on; cracks are cut out of it in the shader
//   what is solid   every collider, in the look of its piece: coral heads and
//                   reef terraces, rock stacks and tables, a wreck's planking,
//                   crates and casks, blocks of ice; what gives way on its own,
//                   so it can shake and drop
//   by kind         a reef garden's small coral, fans, anemones and grass; a kelp
//                   forest's stalks, up towards the light; a wreck's prow, ribs
//                   at the break, rails, rudder, stern lights and fallen mast,
//                   with weed hanging from her; under the ice, the berg's foot
//                   and floes overhead with teeth of ice under them; the drowned
//                   court's walls, columns and statues (court-art.js); the lip of
//                   the Deep's edge, cliff and tall rocks (deep-art.js)
//   to climb        kelp stalks and the wreck's anchor chain, where the level's
//                   ladders are (the rungs are the ladders' own: ladders.js)
//   air bells       a bronze bell on a chain over each spot, the air's silver
//                   surface inside it; its shell comes away while you are in it
//                   (seeBells), so you see yourself with your helmet in the air
// Dressing is laid with dice of its own (the site's seed), clear of the way, of
// what is solid, of cracks and of bells, so nothing that only dresses a site
// stands where you walk. `low` lays about half of it.
import * as THREE from 'three';
import { merge, thinOutline } from '../props.js';
import { mulberry32, TAU } from '../util.js';
import { DIVE } from '../config.js';
import { solid, placed, styleOf, headParts, slabParts, boxOf, bergParts, floeParts, crackParts, bellParts, climbParts, kelpParts, grassParts, fanParts, coralBits, anemoneParts, stoneParts, CORALS } from './dive-kit.js';
import { KIND } from './dive-water.js';
import { made } from '../made.js';
import { courtParts } from './court-art.js';
import { lipFloor, stackParts } from './deep-art.js';

const SAND = { reef: '#f3e3b0', kelp: '#cfc391', wreck: '#dccd9c', ice: '#dfe7ea', court: '#e3d6a4', deep: '#8f9aa0' };
const FLOOR = { half: 126, step: 3 };
// how much dressing: [high, low]
const DRESS = {
  reef: { coral: [70, 30], fan: [40, 16], anemone: [22, 10], grass: [60, 22], stone: [16, 6] },
  kelp: { kelp: [76, 34], grass: [30, 12], stone: [26, 10], fan: [6, 3] },
  wreck: { grass: [22, 9], stone: [16, 7], coral: [8, 4], plank: [7, 4] },
  ice: { ice: [24, 10], floe: [26, 13], grass: [6, 3] },
  court: { grass: [34, 13], stone: [18, 7], coral: [14, 5], fan: [12, 5], anemone: [6, 3] },
  deep: { stone: [40, 16], fan: [7, 3] },
};

/** The sand: a grid over the floor at the ground's height (in a crack, the height beside it). */
function floorGeometry(L, color) {
  const { half, step } = FLOOR, n = Math.round(2 * half / step), pos = [], col = [], idx = [], c = new THREE.Color(color);
  const ground = (x, z) => {
    let y = L.groundAt(x, z);
    if (Number.isFinite(y)) return y;
    for (const k of L.cracks) for (const s of [-1, 1]) { const d = (x - k.x) * k.dx + (z - k.z) * k.dz, q = L.groundAt(x + k.dx * (s * (k.half + 0.05) - d), z + k.dz * (s * (k.half + 0.05) - d)); if (Number.isFinite(q)) y = Number.isFinite(y) ? (y + q) / 2 : q; }
    return Number.isFinite(y) ? y : L.T.y0 + 0.15;
  };
  if (L.deep) return lipFloor(L, color, ground);
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
    const x = -half + i * step, z = -half + j * step;
    pos.push(x, ground(x, z), z);
    col.push(c.r, c.g, c.b);
  }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + 1, d = a + n + 1, e = d + 1; idx.push(a, d, b, b, d, e); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** How far (x, z) is from collider c in plan (inside: negative). */
function planDist(c, x, z) {
  if (c.type === 'cyl') return Math.hypot(x - c.x, z - c.z) - c.r;
  const B = boxOf(c), cs = Math.cos(B.rot), sn = Math.sin(B.rot), px = x - B.cx, pz = z - B.cz;
  return Math.max(Math.abs(px * cs - pz * sn) - B.hx, Math.abs(px * sn + pz * cs) - B.hz);
}

/** How far (x, z) is from the way: its legs, and the hops off it to the side chest. */
function wayDist(L, x, z) {
  let best = Infinity;
  const seg = (a, b) => {
    const ux = b.x - a.x, uz = b.z - a.z, l2 = ux * ux + uz * uz || 1, t = Math.min(1, Math.max(0, ((x - a.x) * ux + (z - a.z) * uz) / l2));
    best = Math.min(best, Math.hypot(x - a.x - ux * t, z - a.z - uz * t));
  };
  for (let i = 1; i < L.route.length; i++) seg(L.route[i - 1], L.route[i]);
  for (const b of L.branches || []) for (let i = 1; i < b.nodes.length; i++) seg(b.nodes[i - 1], b.nodes[i]);
  return best;
}

/** A wreck's two halves, from her sides (level.hull): each { rot, cx, cz, len (half), bh (half beam), floor, yd (deck) }. */
function wreckFrame(L) {
  const sides = (L.hull || []).filter((c) => Math.abs(Math.abs(c.h[2]) - 0.125) < 1e-3 && Math.abs(c.h[0]) > 2);
  if (sides.length < 4) return null;
  const half = (a, b) => ({ rot: a.rot, cx: (a.c[0] + b.c[0]) / 2, cz: (a.c[2] + b.c[2]) / 2, len: Math.abs(a.h[0]), bh: Math.hypot(a.c[0] - b.c[0], a.c[2] - b.c[2]) / 2 - 0.125, floor: a.c[1] - Math.abs(a.h[1]) + 0.5, yd: a.c[1] + Math.abs(a.h[1]) });
  return { bow: half(sides[0], sides[1]), stern: half(sides[2], sides[3]) };
}

/** What makes two boxes a ship: { solid, soft }. u runs aft along each half from its middle, v to starboard. */
function wreckDress(L, rng) {
  const F = wreckFrame(L), hard = [], sway = [];
  if (!F) return { solid: hard, soft: sway };
  const WOOD = '#8a6238', PALE = '#a27847', DARK = '#5a4028';
  // (what is of KIND.wood has its boards drawn by the water; what is too thin or too round for that says what it is itself)
  const POST = made('spar', WOOD), SPAR = made('spar', PALE), TOP = made('wood', WOOD), LAMP = made('iron', '#8f8a5a');
  const on = (H) => { const cs = Math.cos(H.rot), sn = Math.sin(H.rot); return (u, y, v, t = {}) => ({ x: H.cx + u * cs + v * sn, y, z: H.cz - u * sn + v * cs, ry: H.rot, ...t }); };
  const B = F.bow, S = F.stern, b = on(B), s = on(S), tall = B.yd - B.floor;
  // her stem: a wedge before the bow's flat end, a little proud of the deck, and the stump of a bowsprit
  hard.push(solid(new THREE.CylinderGeometry(1, 1, tall + 0.75, 4, 1).scale(1.25, 1, B.bh + 0.25), WOOD, b(-B.len - 0.25, B.floor - 0.4 + (tall + 0.75) / 2, 0), KIND.wood, B.rot, true));
  hard.push(solid(new THREE.CylinderGeometry(0.07, 0.11, 2.4, 6), PALE, b(-B.len - 1.6, B.yd + 0.8, 0, { rz: 1.15 }), KIND.wood, B.rot));
  // ribs standing where she broke, shorter the further from each half
  for (const [at, H, dir] of [[b, B, 1], [s, S, -1]]) for (const side of [-1, 1]) for (let k = 0; k < 3; k++) {
    const h = tall * (1.05 - k * 0.27) * (0.85 + rng() * 0.25);
    hard.push(solid(new THREE.BoxGeometry(0.2, h, 0.24), k % 2 ? DARK : WOOD, at(dir * (H.len + 0.45 + k * 0.62), H.floor - 0.2 + h / 2, side * (H.bh + 0.1), { rx: -side * 0.1 }), KIND.wood, H.rot));
  }
  // wales along her sides, holes stove in them, and sand drifted against her
  for (const [at, H] of [[b, B], [s, S]]) for (const side of [-1, 1]) {
    for (const y of [0.34, 0.72]) hard.push(solid(new THREE.BoxGeometry(2 * H.len + 0.1, 0.16, 0.1), DARK, at(0, H.floor + tall * y, side * (H.bh + 0.3)), KIND.wood, H.rot));
    for (let u = -H.len + 1 + rng() * 1.5; u < H.len - 1; u += 2.4 + rng() * 2) hard.push(solid(new THREE.BoxGeometry(0.5 + rng() * 0.5, 0.4 + rng() * 0.3, 0.04), '#10161c', at(u, H.floor + tall * (0.42 + rng() * 0.16), side * (H.bh + 0.26))));
    for (let u = -H.len + 0.6; u < H.len; u += 1.7) { const r = 0.7 + rng() * 0.5; hard.push(solid(new THREE.IcosahedronGeometry(1, 1), SAND[L.kind] || SAND.reef, at(u + rng(), H.floor + 0.02, side * (H.bh + 0.35), { sx: r * 1.5, sy: 0.3 + rng() * 0.25, sz: r }))); }
  }
  // a rail down her port side and round her stern; her starboard bow is where you come aboard
  const rail = (at, H, u0, u1, v) => {
    hard.push(solid(new THREE.BoxGeometry(u1 - u0, 0.09, 0.14), PALE, at((u0 + u1) / 2, H.yd + 0.52, v), KIND.wood, H.rot));
    for (let u = u0 + 0.2; u <= u1 - 0.1; u += 1.45) hard.push(solid(new THREE.BoxGeometry(0.1, 0.5, 0.1), POST, at(u, H.yd + 0.25, v), KIND.plain, H.rot));
  };
  rail(b, B, -B.len, B.len - 1.4, -(B.bh + 0.12));
  rail(s, S, -S.len + 1.2, S.len, -(S.bh + 0.12));
  rail(s, S, -S.len + 2.6, S.len, S.bh + 0.12);
  hard.push(solid(new THREE.BoxGeometry(0.14, 0.09, 2 * S.bh + 0.4), PALE, s(S.len + 0.05, S.yd + 0.52, 0), KIND.wood, S.rot));
  // her stern: three lights (dark now), the rudder, a lantern on its post
  for (const v of [-1.25, 0, 1.25]) hard.push(solid(new THREE.BoxGeometry(0.06, 0.55, 0.62), '#141d24', s(S.len + 0.02, S.yd - 0.95, v)));
  hard.push(solid(new THREE.BoxGeometry(0.95, tall * 0.85, 0.14), DARK, s(S.len + 0.5, S.floor + tall * 0.4, 0), KIND.wood, S.rot));
  hard.push(solid(new THREE.BoxGeometry(0.08, 1.1, 0.08), '#3c434c', s(S.len - 0.1, S.yd + 0.55, 0), KIND.metal));
  hard.push(solid(new THREE.BoxGeometry(0.26, 0.32, 0.26), LAMP, s(S.len - 0.1, S.yd + 1.2, 0)));
  // her mast, fallen along her port side, its top still on it
  const mast = Math.min(B.len * 1.7, 9);
  hard.push(solid(new THREE.CylinderGeometry(0.17, 0.23, mast, 8), SPAR, b(0, B.floor + 0.2, -(B.bh + 1.35), { rz: Math.PI / 2 }), KIND.plain));
  hard.push(solid(new THREE.CylinderGeometry(0.5, 0.42, 0.4, 9, 1, true), TOP, b(-mast / 2 + 0.9, B.floor + 0.22, -(B.bh + 1.35), { rz: Math.PI / 2 }), KIND.plain));
  // a lip round the hatch, fore and aft
  const hatch = L.pieces.filter((p) => p.look === 'wreck' && p.kind === 'plank').slice(0, 2);
  for (const p of hatch) { const end = p === hatch[0] ? 1 : -1, cs = Math.cos(p.rot), sn = Math.sin(p.rot); hard.push(solid(new THREE.BoxGeometry(0.12, 0.12, 2 * p.hz - 0.3), DARK, { x: p.cx + end * (p.hx - 0.06) * cs, y: p.top + 0.06, z: p.cz - end * (p.hx - 0.06) * sn, ry: p.rot })); }
  // weed hanging down her sides
  for (const [at, H] of [[b, B], [s, S]]) for (const side of [-1, 1]) for (let u = -H.len + 0.6; u < H.len; u += 1.3 + rng() * 0.8) sway.push(...grassParts(...xyz(at(u, H.yd - 0.05 - rng() * 0.6, side * (H.bh + 0.28))), 0.6 + rng() * 0.7, rng, '#4f8a5a', true));
  return { solid: hard, soft: sway };
}
const xyz = (t) => [t.x, t.y, t.z];

/** Does bell b's dome stand between the eye and a diver with feet at `me` (or the eye inside it)? */
function domeBetween(b, eye, me) {
  const R = (b.r ?? DIVE.bell.r) * 1.08 + 0.15, hx = me.x, hy = me.y + 1.35, hz = me.z, ux = hx - eye.x, uz = hz - eye.z;
  const t = Math.min(1, Math.max(0, ((b.x - eye.x) * ux + (b.z - eye.z) * uz) / (ux * ux + uz * uz || 1))), y = eye.y + (hy - eye.y) * t;
  return Math.hypot(eye.x + ux * t - b.x, eye.z + uz * t - b.z) < R && y > b.y + 1.1 && y < b.y + 2.75;
}

/**
 * Site L drawn in `water`'s materials: { group, crumbles: [{ id, m }], air,
 * seeBells(id, eye, me), dispose() }. opts: { low }. The level (dive.js) moves what moves.
 */
export function buildDiveArt(L, water, opts = {}) {
  const low = !!opts.low, rng = mulberry32(((L.site.seed >>> 0) ^ 0x23d17e) >>> 0), group = new THREE.Group(), own = [];
  group.name = 'dive:art';
  const keep = (g) => { own.push(g); return g; };
  const sandMat = water.sand(), solidMat = water.solid(), softMat = water.soft();

  const floor = new THREE.Mesh(keep(floorGeometry(L, SAND[L.kind] || SAND.reef)), sandMat);
  floor.name = 'dive:floor';
  floor.receiveShadow = true;
  floor.userData.noCast = true;
  group.add(floor);

  // ---- everything solid, in the look of its piece; what crumbles on its own
  const byId = Object.fromEntries(L.pieces.map((p) => [p.id, p])), crumbly = {}, hard = [], sway = [];
  const groundBy = (x, z) => { const y = L.groundAt(x, z); return Number.isFinite(y) ? y : L.T.y0 + 0.15; };
  for (const c of L.colliders) {
    if (c === L.berg) { hard.push(...bergParts(c, rng)); continue; }
    const piece = byId[c.piece] || (c.crumble && byId[c.crumble]), style = styleOf(c, piece);
    if (c.made || style === 'column' || style === 'capital') continue; // (drawn by its place's own art, below)
    const list = c.type === 'cyl' ? headParts(c, style, rng, groundBy(c.x, c.z)) : slabParts(c, style, rng, piece?.kind === 'shelf' ? groundBy(boxOf(c).cx, boxOf(c).cz) : -Infinity);
    if (c.crumble) (crumbly[c.crumble] ||= []).push(...list); else hard.push(...list);
  }
  for (const k of L.cracks) hard.push(...crackParts(k, L.T.y0 + 0.2));
  const bells = L.bells.map((b) => bellParts(b, -0.4));
  for (const b of bells) hard.push(...b.solid);
  for (const l of L.ladders) { const C = climbParts(l, rng); hard.push(...placed(C.solid, l.x, l.y0, l.z, l.rot)); sway.push(...placed(C.soft, l.x, l.y0, l.z, l.rot)); }
  if (L.kind === 'wreck' || L.hull?.length) { const W = wreckDress(L, rng); hard.push(...W.solid); sway.push(...W.soft); }

  if (L.court) { const K = courtParts(L, rng, low); hard.push(...K.solid); sway.push(...K.soft); }
  if (L.deep) for (const k of L.deep.stacks) hard.push(...stackParts(k, rng));

  // ---- dressing, clear of the way and of what is solid
  let mx = 0, mz = 0, far = 0;
  for (const n of L.route) { mx += n.x / L.route.length; mz += n.z / L.route.length; }
  for (const n of L.route) far = Math.max(far, Math.hypot(n.x - mx, n.z - mz));
  const R = far + 14;
  /** Up to `n` spots on the sand within R of the way's middle, each at least `clear` from the way and `off` from anything solid. */
  const scatter = (n, clear, off, put) => {
    for (let i = 0, tries = 0; i < n && tries < n * 12; tries++) {
      const a = rng() * TAU, d = Math.sqrt(rng()) * R, x = mx + Math.cos(a) * d, z = mz + Math.sin(a) * d, y = L.groundAt(x, z);
      if (!Number.isFinite(y) || Math.hypot(x - L.line.x, z - L.line.z) < 3.2 || wayDist(L, x, z) < clear) continue;
      if (L.cracks.some((k) => Math.abs((x - k.x) * k.dx + (z - k.z) * k.dz) < k.half + 0.8 && Math.abs(-(x - k.x) * k.dz + (z - k.z) * k.dx) < k.len + 0.8)) continue;
      if (L.bells.some((b) => Math.hypot(b.x - x, b.z - z) < 2) || L.colliders.some((c) => planDist(c, x, z) < off)) continue;
      put(x, y, z); i++;
    }
  };
  const D = DRESS[L.kind] || {}, count = (k) => (D[k] ? D[k][low ? 1 : 0] : 0);
  scatter(count('coral'), 1.3, 0.5, (x, y, z) => hard.push(...coralBits(x, y, z, rng)));
  scatter(count('fan'), 1.5, 0.3, (x, y, z) => sway.push(...fanParts(x, y, z, 0.4 + rng() * 0.45, rng() * TAU, CORALS[Math.floor(rng() * CORALS.length)][Math.floor(rng() * 2)])));
  scatter(count('anemone'), 1.2, 0.4, (x, y, z) => { const A = anemoneParts(x, y, z, rng); hard.push(...A.solid); sway.push(...A.soft); });
  scatter(count('grass'), 1.0, 0.3, (x, y, z) => sway.push(...grassParts(x, y, z, 0.35 + rng() * 0.5, rng, L.kind === 'kelp' ? '#4d8a4a' : L.kind === 'ice' ? '#7fa9a0' : '#63a85e')));
  scatter(count('stone'), 1.3, 0.5, (x, y, z) => hard.push(...stoneParts(x, y, z, 0.18 + rng() * 0.3, rng)));
  scatter(count('ice'), 1.4, 0.6, (x, y, z) => hard.push(...stoneParts(x, y, z, 0.2 + rng() * 0.35, rng, true)));
  // (kelp stands well back from the way: a stalk between the camera and you would hide you)
  scatter(count('kelp'), 2.6, 1.2, (x, y, z) => sway.push(...kelpParts(x, y, z, Math.min(L.depth - 1.2, 5 + rng() * 7), rng)));
  scatter(count('plank'), 1.4, 0.7, (x, y, z) => hard.push(solid(new THREE.BoxGeometry(1.2 + rng() * 1.4, 0.07, 0.3), made('wood', '#6d4c30'), { x, y: y + 0.05, z, ry: rng() * TAU, rz: (rng() - 0.5) * 0.12 }, KIND.plain)));
  // floes overhead: the layout's own, and more of them all round, with water between for the light
  const floes = [...(L.floes || [])];
  for (let i = 0; i < count('floe'); i++) { const a = rng() * TAU, d = 6 + Math.sqrt(rng()) * 58; floes.push({ x: mx + Math.cos(a) * d, z: mz + Math.sin(a) * d, r: 3 + rng() * 5 }); }
  // (none over the chest: the light comes down on it through the hole there, dive-water.js's buildBeam)
  const ice = [];
  for (const f of floes) if (Math.hypot(f.x - L.line.x, f.z - L.line.z) > f.r + 7 && !(L.kind === 'ice' && Math.hypot(f.x - L.chest.x, f.z - L.chest.z) < f.r + 1)) ice.push(...floeParts(f, rng));

  const mesh = (parts, mat, name, ink = true) => {
    if (!parts.length) return null;
    const g = keep(merge(parts));
    for (const q of parts) q.dispose();
    const m = new THREE.Mesh(g, mat);
    m.name = name;
    group.add(m);
    if (ink) group.add(new THREE.Mesh(g, thinOutline));
    return m;
  };
  mesh(hard, solidMat, 'dive:solid');
  // (each bell's shell with its ink, and its lining: seeBells takes them out of the camera's way)
  const domes = bells.map((b, i) => { const at = group.children.length, id = L.bells[i].id; mesh(b.shell, solidMat, `dive:${id}`); return { b: L.bells[i], shell: group.children.slice(at), lining: mesh(b.lining, solidMat, `dive:${id}:lining`, false), air: null }; });
  const weed = mesh(sway, softMat, 'dive:soft', false);
  if (weed) { weed.userData.noCast = true; weed.frustumCulled = false; }
  // (a floe is lit through from above: drawn in its own colour, not by the light that reaches its underside)
  const floeMat = new THREE.MeshBasicMaterial({ vertexColors: true });
  const overhead = mesh(ice, floeMat, 'dive:floes', false);
  if (overhead) overhead.userData.noCast = true;
  const crumbles = Object.entries(crumbly).map(([id, list]) => {
    const g = keep(merge(list));
    for (const q of list) q.dispose();
    const m = new THREE.Group();
    m.add(new THREE.Mesh(g, solidMat), new THREE.Mesh(g, thinOutline));
    group.add(m);
    return { id, m };
  });

  // the air in each bell: a silver sheet where the water stops
  const airMat = new THREE.MeshBasicMaterial({ color: '#e4f8ff', transparent: true, opacity: 0.7, side: THREE.DoubleSide, fog: false });
  const airGeo = keep(new THREE.CircleGeometry(1, 14).rotateX(-Math.PI / 2));
  for (const d of domes) {
    const b = d.b, s = d.air = new THREE.Mesh(airGeo, airMat), r = (b.r ?? DIVE.bell.r) * 1.08 * 0.93;
    s.scale.set(r, 1, r);
    s.position.set(b.x, b.y + 1.5, b.z);
    s.userData.noCast = true;
    group.add(s);
  }
  return {
    group, crumbles,
    /**
     * What is drawn of each bell: without its shell while you are in it (`id`), so the camera sees into it; only its rim and
     * chain while it hangs between the camera (`eye`) and you (feet at `me`). Neither: whole.
     */
    seeBells(id, eye, me) {
      for (const d of domes) {
        const into = d.b.id === id, hides = !into && !!eye && !!me && domeBetween(d.b, eye, me);
        for (const m of d.shell) m.visible = !into && !hides;
        d.lining.visible = d.air.visible = !hides;
      }
    },
    dispose() {
      group.removeFromParent();
      for (const g of own) g.dispose();
      airMat.dispose(); floeMat.dispose();
    },
  };
}
