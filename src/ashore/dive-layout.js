// A dive site's level (Phase 23), by its kind, on the plans' kit (kit.js): a
// site's kind is a plan with dials, rolled again when a step finds no room, as
// an island's is. Level space: the anchor line comes down at (0, 0), the sea
// floor is at y = -depth (so y is how deep you are), and the surface is y = 0.
// The way winds out from the line, a leg at a time, inside the hose's reach:
//
//   lane     sand to walk on, and sometimes a crack across it to hop: no
//            bottom the hose reaches (level.cracks; groundAt is -Infinity)
//   heads    coral heads, or rocks, to hop between; near home low and close
//   shelf    a slab of reef or rock to get up onto by a bubble column (a steam
//            vent's rules, hazards.js), a kelp stalk or an anchor chain (a
//            ladder's, ladders.js) or steps, walked along and stepped off
//   current  across the hops between two shelves, from the first, where you
//            wait for the lull (a gust's rules, hazards.js)
//   hull     a wreck broken in two: up her anchor chain, along the deck, down
//            the hatch, through the hold and out of the break, across to her
//            stern half and up the crates onto it
//   berg     an iceberg's foot: steps up its side to a hollow in it
//
//   reef garden   lanes, heads, a crack, a bubble column up onto the reef top
//   kelp forest   lanes, stalks up shelves, a current between two of them
//   wreck         a lane to her, and the hull
//   under the ice lanes under the floes, a crack, a bubble column, the berg
//
// The chest (level.chest: gold, and the tick on the chart) is at the way's end;
// one cosmetic chest is off the way (level.chests, as an island's), with a
// place for a quest's item by the chest (level.vault), 20 to 40 old coins and
// air bells (level.bells, which are its checkpoints) laid so that every
// stretch of the way, from the line or a bell to the next and from the last to
// the chest and back, takes no more than a fill (stretchTime, dive-air.js). The
// last bell is past the last drop you can't hop back up, so the way back to it
// is always there. Nothing a site needs lies past its tier's hose (DIVE.gear).
// What lives there (level.life) is put on the finished site by dive-life.js.
// Pure data (no three.js), so tools/check.mjs lays out and walks sites in Node.
import { mulberry32, noise2, clamp, TAU } from '../util.js';
import { DIVE } from '../config.js';
import { obox } from './shapes.js';
import { discPiece, rectPiece, resetPieceIds, gustOver, VENT, rr } from './stairs.js';
import { startLayout, insidePoly, colliderPlan, nearPlan } from './kit.js';
import { NoRoom } from './plans/coast.js';
import { stretchTime } from './dive-air.js';
import { validateSite } from './dive-validate.js';
import { placeLife } from './dive-life.js';

const D = DIVE.design;
// What a leg's hops may be, by how far from home the site lies: gaps (edge to edge), the most a hop rises, how high a head stands.
const HOPS = {
  easy: { gap: [0.6, 1.2], up: 0.9, head: [0.6, 1.1] },
  medium: { gap: [0.8, 1.8], up: 1.3, head: [0.7, 1.5] },
  hard: { gap: [1.0, D.gapWalk - 0.25], up: D.jumpUp - 0.1, head: [0.8, 1.5] },
};
// Each kind's way, leg by leg, near home ('easy') and further out. A leg in [] is laid only further out.
const WAYS = {
  reef: { easy: ['lane', 'heads', 'lane', 'column', 'lane', 'heads'], far: ['lane', 'heads', 'crack', 'lane', 'column', 'heads', 'lane', 'heads'] },
  kelp: { easy: ['lane', 'stalk', 'lane', 'heads', 'stalk'], far: ['lane', 'stalk', 'lane', 'heads', 'stalk+current', 'lane', 'stalk'] },
  wreck: { easy: ['lane', 'hull'], far: ['lane', 'heads', 'lane', 'hull'] },
  ice: { easy: ['lane', 'column', 'lane', 'berg'], far: ['lane', 'crack', 'lane', 'column', 'lane', 'heads', 'berg'] },
};
// The piece a kind's hops and its side branch are made of.
const HOP_KIND = { reef: 'coral', kelp: 'rock', wreck: 'crate', ice: 'ice' };
const SALT = 0x5ea0d1;

/** The gear a site of `tier` is laid out for: { depth, reach, air }. */
const gearOf = (tier) => DIVE.gear[clamp(tier | 0, 1, DIVE.gear.length - 1)];

/**
 * Lay out site `s` ({ id, kind, depth, tier, band, seed }: dive-rules.js), or a
 * made-up one for the checks. opts: { attempt } to start at. Rolled again (up to
 * forty times) when a step finds no room or the result fails validateSite.
 */
export function layoutSite(s, opts = {}) {
  let L = null;
  for (let attempt = opts.attempt || 0; attempt < (opts.attempt || 0) + 40; attempt++) {
    L = buildSite(s, attempt);
    L.validation = validateSite(L);
    L.attempt = attempt;
    if (L.validation.ok) break;
  }
  // (what lives there, with dice of its own: dive-life.js)
  if (L.validation.ok) L.life = placeLife(L);
  return L;
}

// ------------------------------------------------------------------ the floor
/** The sea floor: gentle sand a little above -depth (never deeper: that is the hose's), with no ground in a crack. */
function seaFloor(s) {
  const y0 = -s.depth, seed = s.seed % 65521, cracks = [];
  const inCrack = (x, z) => cracks.some((c) => {
    const px = x - c.x, pz = z - c.z;
    return Math.abs(px * c.dx + pz * c.dz) < c.half && Math.abs(-px * c.dz + pz * c.dx) < c.len;
  });
  const groundAt = (x, z) => (inCrack(x, z) ? -Infinity : y0 + (noise2(x * 0.08, z * 0.08, seed) + 1) * 0.15);
  const groundTag = () => 'sand';
  return { groundAt, heightAt: groundAt, groundTag, cracks, y0, inCrack };
}

/** Is collider c one of piece p's (it stands at p's middle)? */
function colliderNear(c, p) {
  const x = c.type === 'cyl' ? c.x : c.type === 'obox' ? c.c[0] : (c.min[0] + c.max[0]) / 2, z = c.type === 'cyl' ? c.z : c.type === 'obox' ? c.c[2] : (c.min[2] + c.max[2]) / 2;
  return Math.hypot(x - p.cx, z - p.cz) < 0.6;
}

/** How far apart two legs `w` and `v` m either side of their lines must keep: the wider, and a little. */
const apart = (w, v) => Math.max(w, v) + 0.6;

/** The distance between segments (ax, az)-(bx, bz) and (cx, cz)-(dx, dz) in plan. */
function segDist(ax, az, bx, bz, cx, cz, dx, dz) {
  const cross = (px, pz, qx, qz, rx, rz) => (qx - px) * (rz - pz) - (qz - pz) * (rx - px);
  const d1 = cross(ax, az, bx, bz, cx, cz), d2 = cross(ax, az, bx, bz, dx, dz), d3 = cross(cx, cz, dx, dz, ax, az), d4 = cross(cx, cz, dx, dz, bx, bz);
  if (d1 * d2 < 0 && d3 * d4 < 0) return 0;
  const pt = (px, pz, qx, qz, rx, rz) => {
    const ux = rx - qx, uz = rz - qz, l2 = ux * ux + uz * uz || 1, t = clamp(((px - qx) * ux + (pz - qz) * uz) / l2, 0, 1);
    return Math.hypot(px - qx - ux * t, pz - qz - uz * t);
  };
  return Math.min(pt(ax, az, cx, cz, dx, dz), pt(bx, bz, cx, cz, dx, dz), pt(cx, cz, ax, az, bx, bz), pt(dx, dz, ax, az, bx, bz));
}

// ------------------------------------------------------------------- the way
function buildSite(s, attempt) {
  resetPieceIds();
  const rng = mulberry32(((s.seed >>> 0) ^ SALT ^ Math.imul(attempt + 1, 0x9e3779b1)) >>> 0);
  const G = gearOf(s.tier), T = seaFloor(s), band = s.band || 'easy', hop = HOPS[band] || HOPS.easy;
  const B = startLayout(T);
  // (every piece's colliders carry its id, so the validator can tell what stands in a piece from what it is made of)
  const add = B.addPieces;
  B.addPieces = (list) => { const k = B.colliders.length; add(list); for (const c of B.colliders.slice(k)) c.piece ??= list.find((p) => p.foot && colliderNear(c, p))?.id; };
  const C = {
    s, rng, T, B, G, hop, band, x: 0, z: 0, a: rng() * TAU, segs: [], ladders: [], vents: [], gusts: [], floes: [], hull: [], berg: null,
    kind: HOP_KIND[s.kind], room: G.reach - DIVE.hose.edge,
  };
  const L = { site: s, kind: s.kind, tier: s.tier, depth: s.depth, T, groundAt: T.groundAt, groundTag: T.groundTag, waterY: -Infinity };
  try {
    const line = B.groundNode(0, 0, 'walk');
    B.route.push(line);
    // (a site may name its own way, leg by leg: the test tank's, dive-tank-layout.js)
    const way = s.way || (band === 'easy' ? WAYS[s.kind].easy : WAYS[s.kind].far);
    way.forEach((leg, i) => LEGS[leg](C, i === way.length - 1));
    const end = B.route[B.route.length - 1];
    B.chestAt = { x: end.x, y: end.y, z: end.z };
    sideChest(C);
    placeBells(C);
    fitCoins(C);
    Object.assign(L, {
      colliders: B.colliders, pieces: B.pieces, route: B.route, branches: B.branches, coins: B.coins, chests: B.chests,
      chest: { id: 'treasure', ...B.chestAt, yaw: Math.atan2(-end.x, -end.z) }, bells: C.bells, checkpoints: C.bells,
      ladders: C.ladders, vents: C.vents, gusts: C.gusts, crumbles: C.crumbles || [], cracks: T.cracks, floes: C.floes, hull: C.hull, berg: C.berg,
      modules: B.modules, keepOut: B.keepOut, line: { x: 0, y: line.y, z: 0 }, spawn: { x: 0, y: line.y, z: 0, yaw: C.a0 },
      exit: { x: 0, y: line.y, z: 0, r: 1.2 }, vault: vaultBy(C), hose: { reach: G.reach, depth: G.depth }, bounds: { r: G.reach },
    });
  } catch (e) {
    if (!(e instanceof NoRoom)) throw e;
    Object.assign(L, { colliders: [], pieces: [], route: [], branches: [], coins: [], chests: [], chest: null, bells: [], checkpoints: [], ladders: [], vents: [], gusts: [], crumbles: [], cracks: [], floes: [], hull: [], berg: null,
      modules: [], keepOut: [], line: { x: 0, y: T.y0, z: 0 }, spawn: { x: 0, y: T.y0, z: 0, yaw: 0 }, exit: null, vault: null, hose: { reach: G.reach, depth: G.depth }, bounds: { r: G.reach }, noRoom: e.message });
  }
  return L;
}

/**
 * Turn for the next leg, `len` m long and `w` m either side: a turn of the
 * rolled size either way, then smaller ones, then straight on, the first that
 * keeps the leg inside the hose's reach and clear of the way so far.
 */
function aim(C, len, w) {
  if (C.a0 == null) C.a0 = C.a;
  const t = rr(C.rng, [0.45, 1.1]) * (C.rng() < 0.5 ? -1 : 1);
  const turns = [t, -t, t * 0.5, -t * 0.5, 0, t * 1.4, -t * 1.4, t * 2, -t * 2];
  for (const d of turns) {
    const a = C.a + d, bx = C.x + Math.cos(a) * len, bz = C.z + Math.sin(a) * len;
    if (Math.hypot(bx, bz) > C.room - w) continue;
    if (C.segs.slice(0, -1).some((g) => segDist(C.x, C.z, bx, bz, g.ax, g.az, g.bx, g.bz) < apart(g.w, w))) continue;
    C.a = a;
    C.segs.push({ ax: C.x, az: C.z, bx, bz, w });
    return { dx: Math.cos(a), dz: Math.sin(a) };
  }
  throw new NoRoom(`no room for a leg of ${len.toFixed(1)} m`);
}

/** A spot on the floor at (x, z), as a route node, and a step of the way to it. */
function toFloor(C, x, z, edge = 'walk', extra = {}) {
  const n = C.B.groundNode(x, z, edge, extra);
  if (!Number.isFinite(n.y)) throw new NoRoom('the way runs into a crack');
  C.B.route.push(n);
  C.x = x; C.z = z;
  return n;
}

const LEGS = {
  lane(C) {
    const len = rr(C.rng, [5, 9]), { dx, dz } = aim(C, len, 1.4), x0 = C.x, z0 = C.z;
    for (let d = 2; d < len - 0.5; d += 2.6) if (C.rng() < 0.7) C.B.coinAt(x0 + dx * d, C.T.groundAt(x0 + dx * d, z0 + dz * d), z0 + dz * d, 1);
    toFloor(C, x0 + dx * len, z0 + dz * len);
    C.B.modules.push({ type: 'lane' });
  },
  crack(C) {
    const w = rr(C.rng, [1.0, Math.min(D.crack, D.gapWalk - 0.8)]), len = w + 3.4, { dx, dz } = aim(C, len, 5.5);
    const x0 = C.x, z0 = C.z, mid = 1.3 + w / 2;
    toFloor(C, x0 + dx * 0.9, z0 + dz * 0.9);
    C.T.cracks.push({ x: x0 + dx * mid, z: z0 + dz * mid, dx, dz, half: w / 2, len: 5 });
    toFloor(C, x0 + dx * (1.3 + w + 0.4), z0 + dz * (1.3 + w + 0.4), 'jump', { crack: true });
    toFloor(C, x0 + dx * len, z0 + dz * len);
    C.B.modules.push({ type: 'crack', w });
  },
  heads(C, last) {
    const n = C.band === 'easy' ? 3 : 4 + Math.floor(C.rng() * 2), h = C.hop;
    const rs = Array.from({ length: n }, () => rr(C.rng, [0.85, 1.2])), gaps = Array.from({ length: n + 1 }, (_, i) => (i === 0 ? rr(C.rng, [0.4, 0.8]) : rr(C.rng, h.gap)));
    const len = rs.reduce((a, r) => a + 2 * r, 0) + gaps.reduce((a, g) => a + g, 0) + 1.2;
    const { dx, dz } = aim(C, len, 2.2), x0 = C.x, z0 = C.z, list = [];
    let d = 0, top = 0;
    for (let i = 0; i < n; i++) {
      d += (i ? rs[i - 1] : 0) + gaps[i] + rs[i];
      const side = (C.rng() - 0.5) * 0.5, x = x0 + dx * d - dz * side, z = z0 + dz * d + dx * side, g = C.T.groundAt(x, z);
      if (!Number.isFinite(g)) throw new NoRoom('a head over a crack');
      // (either side of coral that gives way, a head you can hop onto from the sand: crumble, below)
      const low = C.s.kind === 'reef' && C.band !== 'easy' && n > 3 && (i === 1 || i === 3);
      top = i === 0 ? g + rr(C.rng, h.head) : clamp(top + rr(C.rng, [-0.7, h.up]), g + h.head[0], g + h.head[1] + (low ? 0 : 0.8));
      const p = discPiece('stack', x, z, top, rs[i], { base: g, tag: C.kind === 'ice' ? 'snow' : 'stone', look: C.kind, route: 'main' });
      // (a head of dead coral in the middle of a long run, further out, gives way a moment after you land: hazards.js)
      if (C.s.kind === 'reef' && C.band !== 'easy' && i === 2 && n > 3) { p.crumble = true; (C.crumbles ||= []).push({ id: p.id, x, y: top, z }); }
      list.push(p);
      if (i % 2 === 1) C.B.coinAt(x, top, z, 2);
    }
    C.B.addPieces(list);
    for (const p of list) C.B.route.push(C.B.pieceNode(p, 'jump'));
    C.B.modules.push({ type: 'heads', n });
    // (the way's last leg: the chest on the last head)
    if (last) { C.x = list[n - 1].cx; C.z = list[n - 1].cz; return; }
    d += rs[n - 1] + gaps[n] * 0.5 + 0.4;
    toFloor(C, x0 + dx * d, z0 + dz * d, 'drop');
  },
  column(C, last) { shelf(C, 'column', false, last); },
  stalk(C, last) { shelf(C, 'stalk', false, last); },
  'stalk+current'(C, last) { shelf(C, 'stalk', true, last); },
  hull(C) { hull(C); },
  berg(C) { berg(C); },
};

/**
 * A slab to get up onto by a bubble column, a stalk (a ladder) or an anchor
 * chain, walked along and stepped off its far end. With `current`, a second
 * slab beyond the first, over hops a current blows across.
 */
function shelf(C, via, current = false, end = false) {
  const { rng, B, T } = C, hx = rr(rng, [2.8, 4]), hz = rr(rng, [1.6, 2.1]);
  const lead = via === 'column' ? 1.0 + VENT.r * 2 + 1.0 : 1.9;
  const hops = current ? 1 : 0, gapA = rr(rng, [0.8, 1.3]), gapB = rr(rng, [0.8, 1.3]), pr = 1.0, hx2 = rr(rng, [2.6, 3.4]);
  const len = lead + 2 * hx + (current ? gapA + 2 * pr + gapB + 2 * hx2 : 0) + (end ? 0 : 1.6);
  const { dx, dz } = aim(C, len, hz + 1.6), x0 = C.x, z0 = C.z, rot = -C.a;
  const at = (d, side = 0) => [x0 + dx * d - dz * side, z0 + dz * d + dx * side];
  const ground = (d) => { const [x, z] = at(d), g = T.groundAt(x, z); if (!Number.isFinite(g)) throw new NoRoom('a shelf over a crack'); return g; };
  let base = Infinity;
  for (let d = lead; d <= len - (end ? 0 : 1.6); d += 0.5) for (const sd of [-hz, 0, hz]) base = Math.min(base, T.groundAt(...at(d, sd)));
  if (!Number.isFinite(base)) throw new NoRoom('a shelf over a crack');
  const face = lead;
  let top;
  if (via === 'column') {
    const [vx, vz] = at(face - 1.0), g = T.groundAt(vx, vz), vTop = g + VENT.rise;
    top = vTop + rr(rng, [2.4, D.launchUp - 0.3]);
    const vent = discPiece('vent', vx, vz, vTop, VENT.r, { tag: 'stone', base: g, route: 'main', look: C.kind });
    vent.lift = top - vTop + DIVE.vent.over;
    B.addPieces([vent]);
    C.vents.push({ id: vent.id, x: vx, y: vTop, z: vz, r: VENT.mouth, lift: vent.lift });
    toFloor(C, ...at(face - 1.0 - VENT.r - 0.9));
    B.route.push(B.pieceNode(vent, 'walk'));
    C.x = vx; C.z = vz;
  } else {
    top = ground(face - DIVE.ladder.hold) + rr(rng, [3, D.ladder - 0.4]);
  }
  const [cx, cz] = at(face + hx);
  const slab = rectPiece('shelf', cx, cz, top, hx, hz, rot, { tag: 'stone', base: base - 0.3, route: 'main', look: C.kind });
  B.addPieces([slab]);
  const [ex, ez] = at(face + 0.9);
  if (via === 'column') B.route.push({ ...B.pieceNode(slab, 'launch'), x: ex, z: ez });
  else {
    const [lx, lz] = at(face), [ax, az] = at(face - 0.9), y0 = T.groundAt(...at(face - DIVE.ladder.hold));
    const l = { id: 'l' + C.ladders.length, x: lx, z: lz, y0, y1: top, rot: Math.atan2(-dx, -dz), w: 0.6, kind: C.s.kind === 'wreck' ? 'iron' : 'rope', look: C.s.kind === 'kelp' ? 'kelp' : C.s.kind };
    C.ladders.push(l);
    toFloor(C, ax, az);
    B.route.push({ ...B.pieceNode(slab, 'ladder'), x: ex, z: ez, ladder: l.id });
  }
  let last = slab, d = face + 2 * hx;
  const [fx, fz] = at(d - 0.8);
  B.route.push({ ...B.pieceNode(slab, 'walk'), x: fx, z: fz });
  B.coinAt(cx, top, cz, 2);
  if (current) {
    // a pillar of rock in the gap, and a second slab: the current blows across both hops, from the first slab, where you wait
    d += gapA + pr;
    const [px, pz] = at(d), pg = T.groundAt(px, pz);
    if (!Number.isFinite(pg)) throw new NoRoom('a pillar over a crack');
    const pillar = discPiece('stack', px, pz, top + rr(rng, [-0.3, 0.3]), pr, { base: pg, tag: 'stone', look: C.kind, route: 'main' });
    d += pr + gapB + hx2;
    const [sx, sz] = at(d);
    const slab2 = rectPiece('shelf', sx, sz, pillar.top + rr(rng, [-0.3, 0.3]), hx2, hz, rot, { tag: 'stone', base: base - 0.3, route: 'main', look: C.kind });
    B.addPieces([pillar, slab2]);
    B.route.push(B.pieceNode(pillar, 'jump'), { ...B.pieceNode(slab2, 'jump'), current: true });
    const [gx, gz] = at(d + hx2 - 0.8);
    B.route.push({ ...B.pieceNode(slab2, 'walk'), x: gx, z: gz });
    const g = gustOver(slab, slab2, 'g' + C.gusts.length);
    // (a current blows the whole round, and its box stops short of where you wait on the first slab)
    g.phase = rr(rng, [0, 6]);
    C.gusts.push(g);
    B.coinAt(pillar.cx, pillar.top, pillar.cz, 3);
    last = slab2; d += hx2;
  }
  B.modules.push({ type: via === 'column' ? 'column' : 'stalk', current, top: last.top - base });
  // (the way's last leg: the chest on the slab)
  const tail = B.route[B.route.length - 1];
  if (end) { C.x = tail.x; C.z = tail.z; return; }
  const [ox, oz] = at(d + 1.2);
  toFloor(C, ox, oz, 'drop');
}

/**
 * A wreck broken in two, lying along the way: the bow half (up her anchor
 * chain, along the deck, down the hatch, through the hold and out of the
 * break) and the stern half a few metres on (up crates onto its deck), where
 * the chest is. Her planks and sides are level.hull (a list of colliders, for
 * the art too).
 */
function hull(C) {
  const { rng, B, T } = C, LA = rr(rng, [11, 13]), LB = rr(rng, [7, 9]), bh = 2.4, gap = 6, deck = 3.0;
  const len = 2.2 + LA + gap + LB + 0.5;
  const { dx, dz } = aim(C, len, bh + 2), x0 = C.x, z0 = C.z, rot = -C.a;
  const u0 = 2.2, at = (u, v = 0) => [x0 + dx * (u0 + u) - dz * v, z0 + dz * (u0 + u) + dx * v];
  let floor = Infinity;
  for (let u = -0.5; u <= len - u0; u += 0.5) for (const v of [-bh - 1, 0, bh + 1]) floor = Math.min(floor, T.groundAt(...at(u, v)));
  if (!Number.isFinite(floor)) throw new NoRoom('a wreck over a crack');
  const yd = floor + deck, hatch = [rr(rng, [5, 6.5]), 0], wood = (u0w, u1w, v0, v1, y0, y1) => {
    const [cx, cz] = at((u0w + u1w) / 2, (v0 + v1) / 2);
    const c = obox(cx, (y0 + y1) / 2, cz, (u1w - u0w) / 2, (y1 - y0) / 2, (v1 - v0) / 2, rot, 'wood');
    C.hull.push(c); B.colliders.push(c);
  };
  hatch[1] = hatch[0] + 2.0;
  // the bow half: sides, the bow, the deck either side of the hatch, the hold's floor
  for (const s of [-1, 1]) wood(0, LA, s * bh, s * (bh + 0.25), floor - 0.5, yd);
  wood(-0.25, 0, -bh - 0.25, bh + 0.25, floor - 0.5, yd);
  const [fx, fz] = at(hatch[0] / 2), [ax, az] = at((hatch[1] + LA) / 2), [hx0, hz0] = at(LA / 2);
  const fore = rectPiece('plank', fx, fz, yd, hatch[0] / 2, bh, rot, { tag: 'wood', base: floor, route: 'main', look: 'wreck' });
  const aft = rectPiece('plank', ax, az, yd, (LA - hatch[1]) / 2, bh, rot, { tag: 'wood', base: floor, route: 'main', look: 'wreck' });
  const hold = rectPiece('block', hx0, hz0, floor + 0.3, LA / 2, bh, rot, { tag: 'wood', base: floor, route: 'main', look: 'wreck', dark: true });
  // the stern half, beyond the break: shut, its deck whole, crates stacked against its broken end
  const sb = LA + gap, [bx, bz] = at(sb + LB / 2);
  for (const s of [-1, 1]) wood(sb, sb + LB, s * bh, s * (bh + 0.25), floor - 0.5, yd);
  for (const [u0w, u1w] of [[sb, sb + 0.25], [sb + LB - 0.25, sb + LB]]) wood(u0w, u1w, -bh, bh, floor - 0.5, yd);
  wood(sb + 0.25, sb + LB - 0.25, -bh, bh, floor - 0.5, yd - 0.5);
  const stern = rectPiece('plank', bx, bz, yd, LB / 2, bh + 0.25, rot, { tag: 'wood', base: floor, route: 'main', look: 'wreck' });
  const crate = (u, top) => { const [x, z] = at(u); return rectPiece('block', x, z, top, 0.6, 0.75, rot, { tag: 'wood', base: T.groundAt(x, z), route: 'main', look: 'crate' }); };
  const c1 = crate(sb - 2.6, floor + rr(rng, [1.0, 1.3])), c2 = crate(sb - 0.85, floor + rr(rng, [2.1, 2.4]));
  B.addPieces([fore, aft, hold, stern, c1, c2]);
  // her anchor chain, down her side from the bow
  const [lx, lz] = at(2.4, bh + 0.25), side = Math.atan2(-dz, dx);
  const l = { id: 'l' + C.ladders.length, x: lx, z: lz, y0: 0, y1: yd, rot: side, w: 0.7, kind: 'iron', look: 'chain' };
  const gx = lx + Math.sin(side) * DIVE.ladder.hold, gz = lz + Math.cos(side) * DIVE.ladder.hold;
  l.y0 = T.groundAt(gx, gz);
  C.ladders.push(l);
  const [tx, tz] = at(2.4, bh - 0.7);
  toFloor(C, ...at(-1.2, bh + 0.25 + 0.9));
  toFloor(C, lx + Math.sin(side) * 0.9, lz + Math.cos(side) * 0.9);
  B.route.push({ ...B.pieceNode(fore, 'ladder'), x: tx, z: tz, ladder: l.id });
  const [dx1, dz1] = at(hatch[0] - 0.7), [hx1, hz1] = at(hatch[0] + 1.0), [bx1, bz1] = at(LA - 0.8);
  B.route.push({ ...B.pieceNode(fore, 'walk'), x: dx1, z: dz1 });
  B.route.push({ ...B.pieceNode(hold, 'drop'), x: hx1, z: hz1 });
  B.route.push({ ...B.pieceNode(hold, 'walk'), x: bx1, z: bz1, bellHere: true });
  for (const u of [hatch[1] + 1, LA - 2]) { const [x, z] = at(u, 1.2); B.coinAt(x, hold.top, z, 3); }
  toFloor(C, ...at(LA + 1.4), 'walk');
  toFloor(C, ...at(sb - 3.2 - 0.7), 'walk');
  B.route.push(B.pieceNode(c1, 'jump'), B.pieceNode(c2, 'jump'));
  const [sx, sz] = at(sb + 0.9), [ex, ez] = at(sb + LB - 1.3);
  B.route.push({ ...B.pieceNode(stern, 'jump'), x: sx, z: sz }, { ...B.pieceNode(stern, 'walk'), x: ex, z: ez });
  B.coinAt(fx, yd, fz, 2); B.coinAt(bx, yd, bz, 3);
  C.x = ex; C.z = ez;
  B.modules.push({ type: 'hull', length: LA + gap + LB });
}

/**
 * An iceberg's foot beside the way: steps of ice up its side (rough ice, that
 * grips: tagged snow) to a hollow in it, where the chest is; further out a
 * current blows across the last hop. The berg itself is level.berg (its
 * collider), and the floes overhead level.floes (only drawn).
 */
function berg(C) {
  const { rng, B, T } = C, n = C.band === 'easy' ? 3 : 4, side = rng() < 0.5 ? 1 : -1;
  const sizes = Array.from({ length: n }, (_, i) => (i === n - 2 && C.band !== 'easy' ? 1.8 : 1.3)), gaps = Array.from({ length: n + 1 }, () => rr(rng, [0.4, 0.8]));
  const len = sizes.reduce((a, h) => a + 2 * h, 0) + gaps.reduce((a, g) => a + g, 0) + 4.6;
  const { dx, dz } = aim(C, len, 4.5), x0 = C.x, z0 = C.z, rot = -C.a, hz = 1.25;
  const at = (d, v = 0) => [x0 + dx * d - dz * v * side, z0 + dz * d + dx * v * side];
  const list = [];
  let d = 0, top = T.groundAt(x0, z0);
  for (let i = 0; i < n; i++) {
    d += (i ? sizes[i - 1] : 0) + gaps[i] + sizes[i];
    const [x, z] = at(d), g = T.groundAt(x, z);
    if (!Number.isFinite(g)) throw new NoRoom('a step over a crack');
    top = (i === 0 ? g : top) + rr(rng, [0.8, Math.min(1.2, C.hop.up + 0.2)]);
    list.push(rectPiece('block', x, z, top, sizes[i], hz, rot, { tag: 'snow', base: g, route: 'main', look: 'ice' }));
  }
  d += sizes[n - 1] + gaps[n] + 2.2;
  const [hx, hz2] = at(d), hollow = rectPiece('shelf', hx, hz2, top + rr(rng, [0.4, 0.8]), 2.2, hz, rot, { tag: 'snow', base: T.groundAt(hx, hz2), route: 'main', look: 'ice', hollow: true });
  B.addPieces([...list, hollow]);
  for (const p of list) B.route.push(B.pieceNode(p, 'jump'));
  B.route.push({ ...B.pieceNode(hollow, 'jump'), current: C.band !== 'easy' });
  if (C.band !== 'easy') {
    const g = gustOver(list[n - 1], hollow, 'g' + C.gusts.length);
    g.phase = rr(rng, [0, 6]);
    C.gusts.push(g);
  }
  // the berg: a wall of ice along the steps' far side, up to the floes
  const w0 = gaps[0], [wx, wz] = at((w0 + len) / 2, hz + 2.2 + 0.05);
  const wall = obox(wx, (T.y0 - 1 + -1.5) / 2, wz, (len - w0) / 2, (-1.5 - (T.y0 - 1)) / 2, 2.2, rot, 'ice');
  B.colliders.push(wall);
  C.berg = wall;
  for (let k = 0; k < 6; k++) { const [x, z] = at(rr(rng, [-6, len + 4]), rr(rng, [-12, 4])); C.floes.push({ x, z, r: rr(rng, [3, 7]), y: -0.4 }); }
  B.coinAt(list[1].cx, list[1].top, list[1].cz, 2);
  C.x = hollow.cx; C.z = hollow.cz;
  B.route[B.route.length - 1] = { ...B.route[B.route.length - 1], x: hollow.cx, z: hollow.cz };
  B.modules.push({ type: 'berg', steps: n });
}

// ------------------------------------------------------------- what goes on it
/**
 * The cosmetic chest, off the way: from a spot on the floor, two hops up to one
 * side (coral, rock, crates or ice, by the kind), the chest on the second.
 */
function sideChest(C) {
  const { B, T, rng } = C, R = B.route, spots = [];
  for (let i = 2; i < R.length - 2; i++) if (R[i].type === 'ground' && !R[i].crack && R[i + 1]?.edge !== 'jump') spots.push(i);
  for (const i of spots.sort(() => rng() - 0.5)) {
    const n = R[i], m = R[i + 1], a = Math.atan2(m.z - n.z, m.x - n.x);
    for (const s of [1, -1]) {
      const nx = -Math.sin(a) * s, nz = Math.cos(a) * s, r1 = 1.0, r2 = 1.1, g1 = rr(rng, [0.6, 1.0]), g2 = rr(rng, [0.6, 1.0]);
      const d1 = 0.5 + g1 + r1, d2 = d1 + r1 + g2 + r2, ex = n.x + nx * (d2 + r2), ez = n.z + nz * (d2 + r2);
      if (Math.hypot(ex, ez) > C.room - 1) continue;
      if (C.segs.some((g) => segDist(n.x, n.z, n.x, n.z, g.ax, g.az, g.bx, g.bz) > 0.1 && segDist(n.x + nx, n.z + nz, ex, ez, g.ax, g.az, g.bx, g.bz) < apart(g.w, 1.2))) continue;
      if (B.pieces.some((p) => Math.hypot(p.cx - (n.x + nx * d2), p.cz - (n.z + nz * d2)) < (p.r || Math.hypot(p.hx, p.hz)) + 2.4)) continue;
      const x1 = n.x + nx * d1, z1 = n.z + nz * d1, x2 = n.x + nx * d2, z2 = n.z + nz * d2, ga = T.groundAt(x1, z1), gb = T.groundAt(x2, z2);
      if (!Number.isFinite(ga) || !Number.isFinite(gb) || T.inCrack(ex, ez)) continue;
      // (clear of the way, and of a crack's edges, where you land)
      if (R.some((q, k) => k !== i && [[x1, z1, r1], [x2, z2, r2]].some(([x, z, r]) => Math.hypot(q.x - x, q.z - z) < r + 1.4))) continue;
      if (T.cracks.some((c) => [[x1, z1, r1], [x2, z2, r2]].some(([x, z, r]) => Math.abs((x - c.x) * c.dx + (z - c.z) * c.dz) < c.half + r + 1.2 && Math.abs(-(x - c.x) * c.dz + (z - c.z) * c.dx) < c.len + r + 1.2))) continue;
      const tag = C.kind === 'crate' ? 'wood' : C.kind === 'ice' ? 'snow' : 'stone', kind = C.kind === 'crate' ? 'block' : 'stack';
      const t1 = ga + rr(rng, [0.8, 1.2]), t2 = t1 + rr(rng, [0.6, 1.0]);
      const p1 = kind === 'block' ? rectPiece(kind, x1, z1, t1, r1, r1, -a, { tag, base: ga, route: 'chest', look: C.kind }) : discPiece(kind, x1, z1, t1, r1, { tag, base: ga, route: 'chest', look: C.kind });
      const p2 = kind === 'block' ? rectPiece(kind, x2, z2, t2, r2, r2, -a, { tag, base: gb, route: 'chest', look: C.kind }) : discPiece(kind, x2, z2, t2, r2, { tag, base: gb, route: 'chest', look: C.kind });
      B.addPieces([p1, p2]);
      B.branches.push({ name: 'chest', from: i, nodes: [{ ...n }, B.pieceNode(p1), B.pieceNode(p2)] });
      B.chests.push({ id: 'chest', x: x2, y: t2, z: z2, yaw: Math.atan2(-nx, -nz) });
      B.coinAt(x1, t1, z1, 3);
      C.segs.push({ ax: n.x, az: n.z, bx: ex, bz: ez, w: 1.2 });
      return;
    }
  }
  throw new NoRoom('no room for the cosmetic chest off the way');
}

/** Where a bell may hang: a spot on the floor, or a broad flat piece, clear of a crack. */
function bellSpot(C, n) {
  if (n.type === 'ground') return !n.crack && !C.T.inCrack(n.x, n.z) && [0, 1, 2, 3].every((k) => Number.isFinite(C.T.groundAt(n.x + Math.cos(k * 1.57) * 1.4, n.z + Math.sin(k * 1.57) * 1.4)));
  return ['shelf', 'block', 'plank'].includes(n.piece.kind) && n.piece.minWidth >= 2 && !n.piece.crumble;
}

/**
 * Air bells along the way, by the clock: a bell wherever the stretch from the
 * last air (the line, or a bell) would take more than a fill would give, less
 * the reserve; one past the last drop you can't hop back up; and the last near
 * enough the chest that there and back is a fill. At least one.
 */
function placeBells(C) {
  const R = C.B.route, air = C.G.air * (1 - DIVE.air.reserve), bellsAt = new Set();
  const time = (i, j) => stretchTime(R.slice(i, j + 1), DIVE);
  const ok = (i) => i > 0 && i < R.length - 1 && bellSpot(C, R[i]);
  let last = 0;
  for (let i = 1; i < R.length; i++) {
    if (time(last, i) <= air) continue;
    let j = i - 1;
    while (j > last && !ok(j)) j--;
    if (j <= last) throw new NoRoom(`no place for a bell between ${last} and ${i}`);
    bellsAt.add(j); last = j; i = j;
  }
  // past the last drop you can't hop back up (or a bell somewhere it says so)
  let oneWay = 0;
  for (let i = 1; i < R.length; i++) if ((R[i].edge === 'drop' && R[i - 1].y - R[i].y > D.jumpUp) || R[i].bellHere) oneWay = i;
  const lastBell = () => Math.max(0, ...bellsAt);
  if (lastBell() < oneWay) { let j = oneWay; while (j < R.length - 1 && !ok(j)) j++; if (!ok(j)) throw new NoRoom('no place for a bell past the last drop'); bellsAt.add(j); }
  // the last stretch: there and back on a fill
  while (2 * time(lastBell(), R.length - 1) > air) {
    let j = R.length - 2;
    while (j > lastBell() && !ok(j)) j--;
    if (j <= lastBell() || 2 * time(j, R.length - 1) > air) throw new NoRoom('the chest is too far from the last bell');
    bellsAt.add(j);
  }
  if (!bellsAt.size) { let j = Math.floor(R.length / 2); while (j < R.length - 1 && !ok(j)) j++; if (!ok(j)) throw new NoRoom('no place for a bell'); bellsAt.add(j); }
  C.bells = [...bellsAt].sort((a, b) => a - b).map((i, k) => {
    R[i] = { ...R[i], bell: 'bell' + k };
    C.B.keepOut.push([R[i].x, R[i].z, 1.5]);
    return { id: 'bell' + k, x: R[i].x, y: R[i].y, z: R[i].z, r: DIVE.bell.r, at: i };
  });
}

/**
 * Bring the coins to 20..40: drop some at random while there are too many, add
 * single coins on the floor beside the way while there are too few, clear of
 * cracks, bells and the hose's edge; then number them.
 */
function fitCoins(C) {
  const { B, T, rng } = C, coins = B.coins, R = B.route;
  while (coins.length > 40) coins.splice(Math.floor(rng() * coins.length), 1);
  for (let i = 0; coins.length < 20 && i < 200; i++) {
    const n = R[i % R.length], a = rng() * TAU, x = n.x + Math.cos(a) * 1.6, z = n.z + Math.sin(a) * 1.6, g = T.groundAt(x, z);
    if (!Number.isFinite(g) || T.inCrack(x, z) || Math.hypot(x, z) > C.room - 1) continue;
    if (B.keepOut.some(([kx, kz, r]) => Math.hypot(kx - x, kz - z) < r * 0.6) || B.pieces.some((p) => Math.hypot(p.cx - x, p.cz - z) < (p.r || Math.hypot(p.hx, p.hz)) + 0.6)) continue;
    if (B.colliders.some((c) => { const pl = colliderPlan(c); return pl.y1 > g && pl.y0 < g + 1 && nearPlan(pl, x, z) && insidePoly(pl.foot, x, z); })) continue;
    B.coinAt(x, g, z, 1);
  }
  coins.forEach((c, i) => { c.id = 'c' + i; });
}

/** Where a quest's item waits: beside the chest, on what it stands on. */
function vaultBy(C) {
  const c = C.B.chestAt, n = C.B.route[C.B.route.length - 1];
  for (const [ox, oz] of [[1.1, 0], [-1.1, 0], [0, 1.1], [0, -1.1]]) {
    const x = c.x + ox, z = c.z + oz;
    if (n.piece ? n.piece.foot && insideFoot(n.piece.foot, x, z, 0.4) : Number.isFinite(C.T.groundAt(x, z))) return { x, y: c.y, z };
  }
  return { x: c.x, y: c.y, z: c.z };
}

/** Is (x, z) inside a footprint, at least `pad` m in from its edges? */
function insideFoot(foot, x, z, pad) {
  if (!insidePoly(foot, x, z)) return false;
  for (let i = 0, j = foot.length - 1; i < foot.length; j = i++) {
    const [x0, z0] = foot[j], [x1, z1] = foot[i], ux = x1 - x0, uz = z1 - z0, l2 = ux * ux + uz * uz || 1, t = clamp(((x - x0) * ux + (z - z0) * uz) / l2, 0, 1);
    if (Math.hypot(x - x0 - ux * t, z - z0 - uz * t) < pad) return false;
  }
  return true;
}
