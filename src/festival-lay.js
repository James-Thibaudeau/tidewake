// Where a festival stands in a town (Phase 28.1, docs/feature-plan.md): laid on the town's level as it is walked
// (town-level.js with the near kit in it, or the camp's), clear of its houses, its furniture, its people and their
// ways, its places and the way in from the pier. Pure: no three.js, no DOM, and nothing drawn from the world's rng().
//   layFestival(L, port, cords)   all of it at once:
//       ring      { x, y, z, r, rise, spots, watch, crossed }: the dance, on the quay (in the camp, by a fire): eight to dance, where to
//                 watch from, and whose walk goes through it (they have to be among the dancers, or stand still that night)
//       floor     { x, y, z, r, top }: the boards it is danced on in the camp, whose beach is level nowhere: round, as high as the
//                 ground's highest under it, so you walk on from up the beach; null on a quay
//       stalls    [{ game, x, y, z, yaw, stand, keep }]: the town's two games: where you stand to play, and who keeps it
//       over      { a, b, sag, lanterns }: the string over the dance, on two poles of its own (each { x, y, z, top })
//       strings   [[{ x, y, z }]]: the lanterns on each cord the washing hangs from (`cords`: the near kit's), all but
//                 the farthest from the dance where there would be more than `LAY.string.most` with the one over it
//       dark      which cord that is (its place in `cords`; null: none): it is taken in for the festival, and hangs over the dance
//       lost      { favour: [{ x, y, z }] }: what a `find` has you look for
//       spots     { favour: [{ x, y, z }] }: where a `go` is done, and the doors of a round by doors
//       dash      { from, lanterns }: the lantern dash, from its stall, in the order it is shortest in
//       solids    what of it you walk into (the stalls, the two poles, the boards); errors: what found no room
//   walkFestival(L, F)            the level with it in it; L is left as it was
//   validateFestival(L, F, people)   what is wrong with where things are
//   festivalCost(F, cords, low)   what it adds to a town by night, in draws and triangles
// By the level alone, never by who is visiting: a guest stands clear of it by town-people.js's own rules.
import { FESTIVAL } from './config.js';
import { FAVOURS, gamesOf } from './festival-rules.js';
import { overlaps } from './ashore/collide.js';
import { cyl, obox } from './ashore/shapes.js';
import { surfaceAt } from './ashore/town-level.js';
import { TOWN_WALK, inPlan, spanOf } from './ashore/town-ways.js';
import { BODY, GUEST_SPOTS, placePeople, roomAt } from './town-people.js';
import { lotPoint } from './town-layout.js';
import { batch, emit, hexColor } from './town-shapes.js';
import { headingOf } from './util.js';

/**
 * The room things take (m). `ring`: its radius to the dancers' middles, how many dance, the level ground it clears, how much
 * that may rise from edge to edge (`slope`: on the camp's beach, which is level nowhere), and how far out the rest watch from, with how much room round them (a wall at your back is in the camera's way). `stall`: half its width and depth (you walk into it),
 * where you stand before it and its keeper behind, and the level ground it clears (across, behind, before). `string`: lanterns
 * on a cord (`least` where there is no room for them all, `apart` at the nearest), one's size, how far it hangs under it, how high over the street, and how many strings a town may have (`most`: what it costs); `over`: the string over the dance, how far out its poles stand (`near` to `far`), their size, how high its cord is over the highest ground under it, its sag, and how far its lanterns are apart; `floor`: the boards' radius, the ground cleared for whoever dances on them (in place of the ring's `clear`), how proud of the highest ground, the highest side you walk up onto (under ASHORE.stepUp), and the most it may stand over the beach; `apart`: how far things keep from a place's spot, from people, from a
 * townsfolk's way and from each other (`dance`: how much a stall minds each metre from the ring); `lost`, `dash`: how far from who lost them and from each other things lie, and lanterns.
 */
export const LAY = {
  ring: { r: 1.3, dance: 8, clear: 1.95, rise: 0.3, watch: 3.1, elbow: 1, slope: 0.72 },
  stall: { hw: 1.25, hd: 0.85, stand: 1.5, keep: 1.3, across: 1.5, behind: 1.7, before: 2.3, rise: 0.25, slope: 0.6 },
  string: { each: 5, least: 3, apart: 0.55, size: 0.3, tall: 0.36, hang: 0.08, headroom: 2, most: 8 },
  over: { near: 2.4, far: 4.4, r: 0.07, high: 3, sag: 0.35, apart: 0.8 },
  floor: { r: 1.7, clear: 1.7, lip: 0.05, step: 0.33, fall: 0.8 },
  apart: { place: 1.7, person: 0.75, way: 0.55, stalls: 5.5, dance: 0.2 },
  lost: { near: 7, far: 42, apart: 7, one: 18, room: 0.45 },
  dash: { lanterns: 8, near: 9, far: 46, apart: 9, reach: 1.2 },
};

const SNAP = 0.25, TAU = Math.PI * 2;
const gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const segGap = (p, a, b) => { const ux = b.x - a.x, uz = b.z - a.z, k = Math.max(0, Math.min(1, ((p.x - a.x) * ux + (p.z - a.z) * uz) / (ux * ux + uz * uz || 1))); return Math.hypot(a.x + ux * k - p.x, a.z + uz * k - p.z); };

/** How far (x, z) is from anybody's way (the walks of `people`). */
const wayGap = (people, p) => people.reduce((d, P) => { for (let i = 1; i < (P.route?.length || 0); i++) d = Math.min(d, segGap(p, P.route[i - 1], P.route[i])); return d; }, Infinity);
/** Everybody who stands about, by day and after dark, and where whoever comes home stands. */
const standing = (L, people) => [...people.flatMap((P) => (P.route ? [] : [P, P.eve].filter(Boolean))), ...(L.seats?.flat() || [])];

/** What a festival has to keep clear of on level L: { people, still, guests, spots, room(x, z), clear(p, r) }. */
function roomOf(L, port) {
  const { people } = placePeople(L, port), still = standing(L, people), memo = new Map();
  const guests = L.town.style === 'camp' ? [] : GUEST_SPOTS.map(([s, d]) => L.town.at(s, d));
  const spots = [...L.places, L.way?.foot, L.way?.ring?.gate].filter((P) => P && Number.isFinite(P.x));
  // (asked again and again a little way apart: each quarter of a metre is looked at once, with that much more room)
  const room = (x, z) => {
    const i = Math.round(x / SNAP), j = Math.round(z / SNAP), k = i * 65536 + j;
    let y = memo.get(k);
    if (y === undefined) memo.set(k, (y = roomAt(L, i * SNAP, j * SNAP, BODY.r + SNAP / 2) ? L.groundAt(i * SNAP, j * SNAP) : NaN));
    return y;
  };
  return { people, still, guests, spots, room };
}

/** The way in from the pier: from its foot straight up between the first houses. Nothing may be stood in it. */
const inTheWay = (L, s, d, pad) => { const w = L.town.paving.find((P) => P.kind === 'main')?.w || 2.2; return Math.abs(s) < w / 2 + pad && d < 18; };

/** The level ground a dance clears on L: on boards nobody walks round the outside of it. */
const clearOf = (L) => (L.town.style === 'camp' ? LAY.floor.clear : LAY.ring.clear);
// where in the town's own measure to look, the likeliest first (`each`: how finely in the camp, which has the most ground)
function* over(L, each = 1) {
  const T = L.town;
  if (T.style === 'camp') { for (let s = -30; s <= 96; s += each) for (let d = 7; d <= 36; d += each) yield [s, d]; return; }
  const [s0, s1] = T.spec.quay;
  for (let s = Math.ceil(s0) + 1; s <= s1 - 1; s += 0.5) for (let d = 2; d <= 10; d += 0.5) yield [s, d];
}
/** The way a stall at (s, d) is squared up to: out to sea on a quay; down the slope on the camp's beach, so that its counter runs level along the hill. */
function outward(L, s, d) {
  const T = L.town, a = T.at(s, d + 1), b = T.at(s, d - 1), p = T.at(s, d), g = L.groundAt;
  return T.style === 'camp' ? headingOf(g(p.x - 1.5, p.z) - g(p.x + 1.5, p.z), g(p.x, p.z - 1.5) - g(p.x, p.z + 1.5)) : headingOf(b.x - a.x, b.z - a.z);
}

// ------------------------------------------------------------------ the ring
function ringSpots(L, R) {
  const { ring } = LAY, clear = clearOf(L), out = [];
  for (const [s, d] of over(L, 0.5)) {
    const p = L.town.at(s, d);
    if (inTheWay(L, s, d, clear)) continue;
    let lo = Infinity, hi = -Infinity;
    for (const r of [0, clear * 0.5, clear]) for (let k = 0, n = r ? 12 : 1; k < n; k++) { const y = R.room(p.x + Math.cos((k / n) * TAU) * r, p.z + Math.sin((k / n) * TAU) * r); lo = Math.min(lo, y); hi = Math.max(hi, y); }
    if (!(hi - lo <= (L.town.style === 'camp' ? ring.slope : ring.rise))) continue;     // (NaN: no room somewhere)
    if (R.spots.some((P) => gap(P, p) < clear + 0.6) || R.still.some((P) => gap(P, p) < clear + 0.25)) continue;
    const way = wayGap(R.people, p), guest = R.guests.reduce((m, P) => Math.min(m, gap(P, p)), Infinity), watch = watchers(L, R, p);
    if (watch.length < 6) continue;
    if (L.town.style === 'camp' && way < LAY.floor.r + BODY.r + 0.05) continue;   // (nobody walks into the boards)
    // (near the pier, where you see it as you come in; off everybody's way and where a visitor stands if it can be; with room round it)
    const fire = L.town.style === 'camp' ? Math.min(...L.town.layout.fires.map((F) => gap(F, p))) : 0;
    out.push({ s, d, x: p.x, z: p.z, y: L.groundAt(p.x, p.z), rise: hi - lo, watch, cost: Math.abs(Math.abs(s) - 8) * 0.25 + fire * 0.8 + (hi - lo) * 6 + Math.max(0, clear + 0.3 - way) * 4 + Math.max(0, clear + 0.3 - guest) * 2 - watch.length * 0.15 });
  }
  return out.sort((a, b) => a.cost - b.cost);
}
/** Where there is room to stand round a ring at p and look on. */
function watchers(L, R, p) {
  const out = [], n = 16;
  for (let k = 0; k < n; k++) { const a = (k / n) * TAU, x = p.x + Math.cos(a) * LAY.ring.watch, z = p.z + Math.sin(a) * LAY.ring.watch, y = R.room(x, z); if (Number.isFinite(y) && Math.abs(y - L.groundAt(p.x, p.z)) < 1 && !overlaps(L, { x, y: y + 0.3, z }, LAY.ring.elbow, BODY.h - 0.3)) out.push({ x, y: L.groundAt(x, z), z, yaw: headingOf(p.x - x, p.z - z) }); }
  return out;
}

// ------------------------------------------------------------------ the stalls
/** A stall's collider, counter and all, and the air over it (nobody is to stand on one). */
export const stallSolids = (S) => [obox(S.x, S.y + 0.5, S.z, LAY.stall.hw, 0.55, LAY.stall.hd, S.yaw, 'wood'), obox(S.x, S.y + 5, S.z, LAY.stall.hw, 5, LAY.stall.hd, S.yaw, 'air')];

function stallSpots(L, R) {
  const { stall, apart } = LAY, out = [], T = L.town;
  for (const [s, d] of over(L)) {
    if (s % 1 || inTheWay(L, s, d, T.style === 'camp' ? 1 : 3.4)) continue;   // (nor squeezing whoever comes off the pier along the quay's edge)
    const p = T.at(s, d), sea = outward(L, s, d);
    if (!Number.isFinite(R.room(p.x, p.z))) continue;
    for (const turn of [0, 2, 1, 3]) {     // (its back to the houses, to the sea, or side on)
      const M = { x: p.x, z: p.z, yaw: sea + (turn * Math.PI) / 2 }, at = (lx, lz) => { const [x, z] = lotPoint(M, lx, lz); return { x, z }; };
      // (room for all of it, and level enough: under the counter, and from the counter to whoever stands either side of it)
      let lo = Infinity, hi = -Infinity, ok = true;
      for (let lx = -stall.across; ok && lx <= stall.across + 0.01; lx += 0.5) for (let lz = -stall.behind; lz <= stall.before + 0.01; lz += 0.5) {
        const q = at(lx, lz), y = R.room(q.x, q.z);
        if (!Number.isFinite(y)) { ok = false; break; }
        if (Math.abs(lx) <= stall.hw + 0.01 && Math.abs(lz) <= stall.hd) { lo = Math.min(lo, y); hi = Math.max(hi, y); }
      }
      if (!ok || hi - lo > (T.style === 'camp' ? stall.slope : stall.rise)) continue;
      // (how far a point is from what it takes up: the stall, whoever plays and whoever keeps it)
      const off = (q) => { const c = Math.cos(M.yaw), k = Math.sin(M.yaw), dx = q.x - M.x, dz = q.z - M.z, lx = dx * c - dz * k, lz = dx * k + dz * c; return Math.hypot(Math.max(0, Math.abs(lx) - stall.hw), Math.max(0, lz - stall.stand - BODY.r, -stall.keep - BODY.r - lz)); };
      if (R.spots.some((P) => off(P) < apart.place) || R.still.some((P) => off(P) < apart.person)) continue;
      const front = at(0, stall.stand), guest = R.guests.reduce((m, P) => Math.min(m, off(P)), Infinity);
      // (nobody's way goes through it; past whoever plays there they step round, as they do round you)
      let way = Infinity;
      for (const [lx, lz] of [[0, -stall.keep], [-stall.hw, -stall.hd], [0, -stall.hd], [stall.hw, -stall.hd], [-stall.hw, 0], [0, 0], [stall.hw, 0], [-stall.hw, stall.hd], [0, stall.hd], [stall.hw, stall.hd]]) way = Math.min(way, wayGap(R.people, at(lx, lz)));
      if (way < apart.way || guest < apart.person) continue;
      const back = at(0, -stall.keep);
      out.push({ s, d, ...M, y: hi, off, cost: Math.abs(s) * 0.12 + turn * 0.8 + (hi - lo) * 4 + Math.max(0, 0.9 - wayGap(R.people, front)) * 2, stand: { ...front, y: L.groundAt(front.x, front.z), yaw: M.yaw + Math.PI }, keep: { ...back, y: L.groundAt(back.x, back.z), yaw: M.yaw } });
    }
  }
  return out.sort((a, b) => a.cost - b.cost);
}

/** The ring and the two stalls, placed together: the best ring that leaves room for both, and the best two with it. */
function square(L, R, port) {
  const rings = ringSpots(L, R);
  let stalls = stallSpots(L, R);
  for (let tries = 0; tries < 12; tries++) {
    const best = pick(L, rings, stalls);
    if (!best) return null;
    // (and everybody still finds their way with them there: a stall that leaves somebody none is let go of)
    const stuck = best.stalls.filter((S) => placePeople({ ...L, colliders: [...L.colliders, ...stallSolids(S)] }, port).errors.length);
    if (!stuck.length) return best;
    stalls = stalls.filter((S) => !stuck.some((Q) => gap(Q, S) < 0.8));
  }
  return null;
}
function pick(L, rings, stalls) {
  const { apart } = LAY;
  let best = null;
  const least = stalls[0]?.cost ?? 0;
  for (const C of rings) {
    if (best && C.cost + least * 2 >= best.cost) break;
    // (near the dance, so that it is one festival and not three things along a quay)
    const free = stalls.filter((S) => S.off(C) > clearOf(L) + 0.5).map((S) => ({ S, cost: S.cost + gap(S, C) * apart.dance })).sort((a, b) => a.cost - b.cost);
    for (const { S: A, cost } of free) {
      if (best && C.cost + cost * 2 >= best.cost) break;
      // (nobody stands in the other's keeper, and you can pass between)
      const B = free.find(({ S }) => S !== A && gap(S, A) >= apart.stalls && S.off(A.stand) > 1.2 && A.off(S.stand) > 1.2);
      if (B && (!best || C.cost + cost + B.cost < best.cost)) best = { C, stalls: [A, B.S], cost: C.cost + cost + B.cost };
    }
  }
  return best;
}

// ------------------------------------------------------------------ the strings
/** Is a lantern hung from p clear of the houses, with room to walk under it? */
function hangs(L, p) {
  const foot = p.y - LAY.string.tall, half = LAY.string.size / 2;
  if (foot - surfaceAt(L, p.x, p.z, foot) < LAY.string.headroom) return false;
  return !L.colliders.some((c) => c.tag !== 'air' && spanOf(c)[0] < p.y && spanOf(c)[1] > foot && inPlan(c, p.x, p.z, half));
}
/** The lanterns on cord C: five, even along the longest of it that is high enough over the street and off the walls (up a hill a cord's upper end is near the ground). Fewer where that is too short for them. */
function hang(L, C) {
  const { string } = LAY, N = 60, on = (u) => ({ x: C.a[0] + (C.b[0] - C.a[0]) * u, y: C.a[1] + (C.b[1] - C.a[1]) * u - C.sag * 4 * u * (1 - u) - string.hang, z: C.a[2] + (C.b[2] - C.a[2]) * u });
  let best = [0, -1], from = -1;
  for (let i = 0; i <= N + 1; i++) {
    const ok = i > 0 && i < N && hangs(L, on(i / N));
    if (ok && from < 0) from = i;
    if (!ok && from >= 0) { if (i - 1 - from > best[1] - best[0]) best = [from, i - 1]; from = -1; }
  }
  if (best[1] < best[0]) return [];
  const u0 = best[0] / N, u1 = best[1] / N, n = Math.min(string.each, Math.floor(((u1 - u0) * Math.hypot(C.b[0] - C.a[0], C.b[2] - C.a[2])) / string.apart) + 1);
  // (with room to spare they stand in from its ends, as on a whole cord)
  const inset = Math.min((u1 - u0) / (2 * n), Math.max(0, (u1 - u0 - ((n - 1) * string.apart) / Math.hypot(C.b[0] - C.a[0], C.b[2] - C.a[2])) / 2));
  return Array.from({ length: n }, (_, i) => on(n > 1 ? u0 + inset + ((u1 - u0 - 2 * inset) * i) / (n - 1) : (u0 + u1) / 2));
}

/**
 * The string over ring C: a cord from pole to pole straight over the middle of it, five lanterns on the middle of the cord. The
 * poles stand outside the ring, clear of `keep`, the places, who stands about and everybody's way, and in front of nobody who
 * watches if they can. Null where there is nowhere for them.
 */
function overDance(L, R, C, watch, stalls, floor) {
  const { over, string, apart } = LAY, feet = [];
  const free = (p) => Number.isFinite(R.room(p.x, p.z)) && R.spots.every((P) => gap(P, p) > apart.place) && [...R.still, ...R.guests].every((P) => gap(P, p) > apart.person) && wayGap(R.people, p) > apart.way + over.r
    && gap(L.spawn, p) > 3 && stalls.every((S) => gap(S, p) > 2.4 && gap(S.stand, p) > 1.1 && gap(S.keep, p) > 0.9) && !stalls.some((S) => segGap(p, S, S.stand) < 1);
  for (let k = 0; k < 32; k++) for (let r = over.near; r <= over.far + 0.01; r += 0.4) {
    const x = C.x + Math.cos((k / 32) * TAU) * r, z = C.z + Math.sin((k / 32) * TAU) * r, near = watch.reduce((m, P) => Math.min(m, gap(P, { x, z })), Infinity);
    if (free({ x, z })) feet.push({ k, r, x, z, y: L.groundAt(x, z), cost: Math.abs(r - 2.8) + (near < BODY.r + over.r + 0.12 ? 2 : 0) });
  }
  let best = null;
  for (const a of feet) if (a.k < 16) for (const b of feet) {
    if (b.k !== a.k + 16 || (best && a.cost + b.cost >= best.cost)) continue;
    const at = (u) => ({ x: a.x + (b.x - a.x) * u, z: a.z + (b.z - a.z) * u });
    let ground = Math.max(a.y, b.y, floor?.top ?? -Infinity);
    for (let u = 0; u <= 1; u += 0.1) { const p = at(u); ground = Math.max(ground, L.groundAt(p.x, p.z)); }
    const top = ground + over.high, l = gap(a, b), mid = a.r / l, on = (u) => ({ ...at(u), y: top - over.sag * 4 * u * (1 - u) - string.hang });
    const lanterns = Array.from({ length: string.each }, (_, i) => on(mid + ((i - (string.each - 1) / 2) * over.apart) / l));
    if (!lanterns.every((p) => hangs(L, p)) || ![0.02, 0.1, 0.9, 0.98].every((u) => hangs(L, on(u)))) continue;
    const pole = (P) => ({ x: P.x, y: P.y, z: P.z, top });
    best = { cost: a.cost + b.cost, over: { a: pole(a), b: pole(b), sag: over.sag, lanterns } };
  }
  return best && best.over;
}
/** The boards under ring C, laid level on level L's slope. */
function boards(L, C) {
  const { r, lip } = LAY.floor;
  let top = L.groundAt(C.x, C.z);
  for (const q of [r / 2, r]) for (let k = 0; k < 24; k++) top = Math.max(top, L.groundAt(C.x + Math.cos((k / 24) * TAU) * q, C.z + Math.sin((k / 24) * TAU) * q));
  return { x: C.x, y: L.groundAt(C.x, C.z), z: C.z, r, top: top + lip };
}
/** The boards as you walk on them. */
export const floorSolids = (B) => (B ? [cyl(B.x, B.z, B.r, B.y - 1, B.top, 'wood')] : []);
/** The two poles as you walk into them. */
export const poleSolids = (O) => (O ? [O.a, O.b].map((P) => cyl(P.x, P.z, LAY.over.r, P.y - 0.3, P.top, 'wood')) : []);

// ------------------------------------------------------------------ lost things, spots and the dash
/** Spots along the streets, a little to each side of the middle, with room, clear of everybody and of `keep` ([{ x, z, r }]). */
function streetSpots(L, R, keep, along = null) {
  const out = [], T = L.town;
  for (const P of along || [...T.paving, ...(T.style === 'camp' ? [] : L.way?.paving || [])]) {
    if (P.steps || P.kind === 'quay' || P.kind === 'boardwalk' || P.pts.length < 2) continue;
    for (let i = 1; i < P.pts.length; i++) {
      const a = P.pts[i - 1], b = P.pts[i], l = Math.hypot(b.x - a.x, b.z - a.z);
      for (let u = 0; u < l; u += 1.5) {
        const side = ((out.length % 3) - 1) * Math.max(0, P.w / 2 - 0.7), x = a.x + ((b.x - a.x) * u) / l + (a.px ?? -(b.z - a.z) / l) * side, z = a.z + ((b.z - a.z) * u) / l + (a.pz ?? (b.x - a.x) / l) * side;
        if (roomAt(L, x, z, LAY.lost.room) && offAll(R, keep, { x, z })) out.push({ x, y: L.groundAt(x, z), z });
      }
    }
  }
  if (!along) for (const [s, d] of over(L)) if (!(s % 2) && !(d % 3)) { const p = T.at(s, d); if (roomAt(L, p.x, p.z, LAY.lost.room) && offAll(R, keep, p)) out.push({ x: p.x, y: L.groundAt(p.x, p.z), z: p.z }); }
  return out;
}
const offAll = (R, keep, p) => R.spots.every((P) => gap(P, p) > LAY.apart.place) && R.still.every((P) => gap(P, p) > 1.1) && keep.every((K) => gap(K, p) > K.r);

/** `n` of `from`, spread out: each the farthest from those before it (and from `home`), none nearer another than `apart`. */
function spread(from, n, home, { near, far, apart }) {
  const free = from.filter((p) => { const d = gap(p, home); return d >= near && d <= far; }), out = [];
  while (out.length < n) {
    let best = null, bd = apart;
    for (const p of free) { const d = out.reduce((m, q) => Math.min(m, gap(p, q)), gap(p, home)); if (d > bd) { bd = d; best = p; } }
    if (!best) return null;
    out.push(best);
  }
  return out;
}

/** The shortest round from `home` through all of `list` and back to it (nearest next, then uncrossed). */
function round(home, list) {
  const left = [...list], out = [];
  for (let at = home; left.length;) { left.sort((a, b) => gap(a, at) - gap(b, at)); out.push((at = left.shift())); }
  const len = (T) => T.reduce((m, p, i) => m + gap(p, i ? T[i - 1] : home), gap(T[T.length - 1], home));
  for (let again = true; again;) {
    again = false;
    for (let i = 0; i < out.length - 1; i++) for (let j = i + 1; j < out.length; j++) { const T = [...out.slice(0, i), ...out.slice(i, j + 1).reverse(), ...out.slice(j + 1)]; if (len(T) < len(out) - 1e-6) { out.splice(0, out.length, ...T); again = true; } }
  }
  return out;
}

/** Somewhere to stand near `P` on whatever P stands on (a gallery, a deck), `off` from it and from the others in `keep`. */
function beside(L, P, keep, off = 1.3, reach = 5) {
  for (let r = off; r <= reach; r += 0.25) for (let k = 0; k < 24; k++) {
    const x = P.x + Math.cos((k / 24) * TAU) * r, z = P.z + Math.sin((k / 24) * TAU) * r, y = surfaceAt(L, x, z, P.y + 0.3);
    if (Math.abs(y - P.y) > 0.25 || keep.some((K) => K && gap(K, { x, z }) < off)) continue;
    if (!overlaps(L, { x, y: y + 0.3, z }, BODY.r + 0.06, BODY.h - 0.3) && [[0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]].every(([u, v]) => Math.abs(surfaceAt(L, x + u, z + v, y + 0.3) - y) < 0.3)) return { x, y, z };
  }
  return null;
}

/** Where a `go` is done. */
function goSpot(L, at) {
  const W = L.way, T = L.town;
  if (at === 'tower' || at === 'topLamp') return beside(L, W.bench, [W.bench, W.keepsake]);
  if (at === 'pierEnd') { const P = L.aboard, up = [Math.sin(L.spawn.yaw), Math.cos(L.spawn.yaw)]; const x = P.x - up[0] * 4.4, z = P.z - up[1] * 4.4; return beside(L, { x, z, y: surfaceAt(L, x, z, P.y + 0.4) }, [P], 0, 1.5); }
  // by the mill the farthest along the ridge from the bench, on the path before it
  const mill = T.lots.filter((K) => K.role === 'mill').sort((a, b) => gap(b, W.bench) - gap(a, W.bench))[0], path = (W.paving || []).flatMap((P) => P.pts).filter((p) => roomAt(L, p.x, p.z, 0.5)).sort((a, b) => gap(a, mill) - gap(b, mill))[0];
  return path ? { x: path.x, y: L.groundAt(path.x, path.z), z: path.z } : null;
}

/** `n` doors along the streets near `home`, none of a place's: where you stand before each. */
function doors(L, R, keep, n, home) {
  const T = L.town, shut = new Set(L.places.map((P) => P.lot).filter(Boolean)), out = [];
  for (const K of T.lots) {
    if (K.role !== 'street' || K.footing !== 'ground' || shut.has(K)) continue;
    const tpl = T.spec.kit.templates[K.kind], [x, z] = lotPoint(K, (K.mirror ? -1 : 1) * (tpl.door || 0), K.hd + 0.6 * K.steps + TOWN_WALK.door + (tpl.stand || 0));
    if (roomAt(L, x, z) && offAll(R, keep, { x, z })) out.push({ x, y: L.groundAt(x, z), z, yaw: K.yaw + Math.PI });
  }
  return spread(out, n, home, { near: 3, far: 60, apart: 6 });
}

// ------------------------------------------------------------------ all of it
/** Lay `port`'s festival on level L (as it is walked), `cords` being the near kit's. What found no room is null, and said in `errors`. */
export function layFestival(L, port, cords = []) {
  const errors = [], R = roomOf(L, port), games = gamesOf(port), miss = (what) => { errors.push(`${port}: no room for ${what}`); return null; };
  const best = square(L, R, port), who = (id) => R.people.find((P) => P.id === id);
  if (!best) return { port, ring: null, floor: null, stalls: [], over: null, strings: [], dark: null, lost: {}, spots: {}, dash: null, solids: [], errors: [`${port}: no room for the ring and two stalls`] };
  const { C } = best, ring = { x: C.x, y: C.y, z: C.z, r: LAY.ring.r, rise: C.rise, watch: C.watch, crossed: R.people.filter((P) => P.route && wayGap([P], C) < LAY.ring.r + BODY.r * 2 + 0.1).map((P) => P.id) };
  const floor = L.town.style === 'camp' ? boards(L, C) : null;
  if (floor) ring.y = floor.top;
  ring.spots = Array.from({ length: LAY.ring.dance }, (_, k) => { const a = (k / LAY.ring.dance) * TAU, x = C.x + Math.cos(a) * ring.r, z = C.z + Math.sin(a) * ring.r; return { x, y: floor ? floor.top : L.groundAt(x, z), z, yaw: headingOf(C.x - x, C.z - z) }; });
  const stalls = best.stalls.map(({ x, y, z, yaw, stand, keep }, i) => ({ game: games[i], x, y, z, yaw, stand, keep })), solids = stalls.flatMap(stallSolids);
  ring.watch = ring.watch.filter((p) => roomAt(L, p.x, p.z) && stalls.every((S) => !stallSolids(S).some((c) => inPlan(c, p.x, p.z, BODY.r)) && gap(S.keep, p) > BODY.apart));
  const over = overDance(L, R, C, ring.watch, stalls, floor) || miss('a string over the dance');
  solids.push(...poleSolids(over), ...floorSolids(floor));
  if (over) ring.watch = ring.watch.filter((p) => [over.a, over.b].every((P) => gap(P, p) > BODY.r + LAY.over.r));
  const strings = cords.map((K) => hang(L, K)), from = (S) => (S.length ? gap(S[S.length >> 1], ring) : Infinity);
  const dark = over && strings.length >= LAY.string.most ? strings.reduce((m, S, i) => (from(S) > from(strings[m]) ? i : m), 0) : null;
  if (dark !== null) strings.splice(dark, 1);
  // ---- what is on the ground to be found, and stood at: off the ring, the stalls and each other
  const keep = [{ ...ring, r: LAY.ring.watch + 0.4 }, ...stalls.flatMap((S) => [{ ...S, r: 2.4 }, { ...S.stand, r: 1.4 }]), { ...L.spawn, r: 3 }, ...(over ? [over.a, over.b].map((P) => ({ ...P, r: 1.3 })) : [])], lost = {}, spots = {};
  for (const F of FAVOURS[port] || []) {
    const A = who(F.who);
    if (!A) { miss(`the ${F.who} who asks for ${F.id}`); continue; }
    if (F.shape === 'go') { spots[F.id] = goSpot(L, F.at) || miss(`${F.id}, ${F.at}`); if (spots[F.id]) { spots[F.id] = [spots[F.id]]; keep.push({ ...spots[F.id][0], r: 2 }); } }
    if (F.doors) { spots[F.id] = doors(L, R, keep, F.n, A) || miss(`${F.n} doors for ${F.id}`); keep.push(...(spots[F.id] || []).map((p) => ({ ...p, r: 1.6 }))); }
    if (F.shape !== 'find') continue;
    const from = streetSpots(L, R, keep, F.along === 'way' ? [...(L.way.paving || []), ...L.town.paving.filter((P) => P.kind === 'path')] : null), K = LAY.lost;
    let got = null;
    // (as far apart as the town has room for)
    for (let k = 1; !got && k > 0.3; k -= 0.15) got = spread(from.filter((p) => F.n > 1 || gap(p, A) < 34), F.n, A, { near: F.n > 1 ? K.near * k : K.one * k, far: F.along ? Infinity : K.far, apart: K.apart * k });
    lost[F.id] = got || miss(`${F.n} of ${F.id}`);
    keep.push(...(got || []).map((p) => ({ ...p, r: 1.5 })));
  }
  const D = LAY.dash, home = stalls[0].stand, tour = spread(streetSpots(L, R, keep), D.lanterns, home, D);
  if (!tour) miss('the dash\'s lanterns');
  return { port, ring, floor, stalls, over, strings, dark, lost, spots, dash: tour && { from: home, lanterns: round(home, tour) }, solids, errors };
}

/** Level L with festival F in it, to walk: the stalls among its colliders, and their awnings over your head, in a camera's way and not in yours. */
export const walkFestival = (L, F) => ({ ...L, colliders: [...L.colliders, ...F.solids], screens: [...(L.screens || []), ...F.stalls.map((S) => obox(S.x, S.y + 2.15, S.z, 1.45, 0.1, 1.1, S.yaw, 'wood'))] });

// ------------------------------------------------------------------ is it fair?
/** What is wrong with festival `F` as laid on level L (as it is walked, without it), `people` being placePeople's: a list, empty when nothing is. */
export function validateFestival(L, F, people) {
  const errors = [...F.errors], at = (p) => { const f = (v) => v.toFixed(1); return `(${f(p.x)}, ${f(p.y)}, ${f(p.z)})`; }, bad = (what) => errors.push(`${F.port}: ${what}`);
  if (!F.ring) return errors;
  const { ring, stall, string, apart } = LAY, clear = clearOf(L), camp = L.town.style === 'camp', W = walkFestival(L, F), still = standing(L, people);
  // (everything stands off the places' spots, the foot of the way up, where you step ashore, and whoever stands about)
  const off = (p, what, r, who = apart.person) => {
    for (const Q of L.places) if (gap(Q, p) < r) bad(`${what} at ${at(p)} is where you stand at the ${Q.id}`);
    if (L.way?.foot && gap(L.way.foot, p) < r) bad(`${what} at ${at(p)} is at the foot of the way up`);
    if (gap(L.spawn, p) < r + 0.8) bad(`${what} at ${at(p)} is where you step ashore`);
    if (who) for (const P of still) if (gap(P, p) < who) bad(`${what} at ${at(p)} is on the ${P.id || 'log by a fire'}`);
  };
  const ground = (p, what, on = L) => { if (Math.abs(on.groundAt(p.x, p.z) - p.y) > 0.01) bad(`${what} at ${at(p)} is off the ground`); else if (!roomAt(on, p.x, p.z)) bad(`${what} at ${at(p)} has no room`); };
  // ---- the ring: level, clear, nothing in it
  const R = F.ring, reach = clear - SNAP;
  const B = F.floor, stands = (x, z) => (B ? !overlaps(W, { x, y: B.top + 0.3, z }, BODY.r, BODY.h - 0.3) : roomAt(W, x, z));
  let lo = L.groundAt(R.x, R.z), hi = lo;
  for (const r of [reach / 2, reach]) for (let k = 0; k < 24; k++) { const x = R.x + Math.cos((k / 24) * TAU) * r, z = R.z + Math.sin((k / 24) * TAU) * r, y = L.groundAt(x, z); lo = Math.min(lo, y); hi = Math.max(hi, y); if (!stands(x, z)) { bad(`something stands in the ring at ${at({ x, y, z })}`); break; } }
  if (hi - lo > (camp ? ring.slope : ring.rise)) bad(`the ring rises ${(hi - lo).toFixed(2)} m from edge to edge`);
  if (R.spots.length !== ring.dance) bad(`the ring has ${R.spots.length} dancers`);
  if (camp !== !!B) bad(B ? 'has boards down on a quay' : 'has no boards to dance on');
  if (B) {
    // (level, over all the ground under them, walked up onto from up the beach, and no height to fall from down it)
    const rim = Array.from({ length: 24 }, (_, k) => B.top - L.groundAt(B.x + Math.cos((k / 24) * TAU) * (B.r + 0.1), B.z + Math.sin((k / 24) * TAU) * (B.r + 0.1)));
    if (hi > B.top - 0.01) bad(`the beach comes ${(hi - B.top).toFixed(2)} m up through the boards`);
    if (rim.filter((h) => h <= LAY.floor.step).length < 8) bad('the boards can hardly be walked up onto');
    if (Math.max(...rim) > LAY.floor.fall) bad(`the boards stand ${Math.max(...rim).toFixed(2)} m over the beach`);
    if (wayGap(people, B) < B.r + BODY.r) bad('somebody walks into the boards');
  }
  R.spots.forEach((p) => { if (!B) ground(p, 'a dancer', W); else if (Math.abs(p.y - B.top) > 0.001 || gap(p, B) > B.r - 0.2 || !stands(p.x, p.z)) bad(`a dancer at ${at(p)} is not on the boards`); });
  R.spots.forEach((p, i) => { if (gap(p, R.spots[(i + 1) % R.spots.length]) < BODY.apart) bad('the dancers stand in each other'); });
  off(R, 'the ring', clear + 0.5, clear + 0.2);
  if (R.watch.length < 6) bad(`${R.watch.length} can watch the dance`);
  R.watch.forEach((p) => ground(p, 'somebody watching', W));
  // ---- the stalls: on level ground, room before and behind, off everybody's way
  if (F.stalls.length !== 2 || F.stalls[0].game === F.stalls[1].game) bad('has not two games');
  for (const S of F.stalls) {
    const what = `the ${S.game}'s stall`, corners = [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 1], [0, -1]].map(([u, v]) => lotPoint(S, u * stall.hw, v * stall.hd)), ys = corners.map(([x, z]) => L.groundAt(x, z));
    if (Math.max(...ys) - Math.min(...ys) > (camp ? stall.slope : stall.rise) + 0.1) bad(`the ground under ${what} falls ${(Math.max(...ys) - Math.min(...ys)).toFixed(2)} m`);
    for (const [x, z] of corners) if (!roomAt(L, x, z)) bad(`${what} at ${at(S)} stands in something`);
    ground(S.stand, `whoever plays at ${what}`, W); ground(S.keep, `whoever keeps ${what}`, W);
    if (Math.abs(S.stand.y - S.keep.y) > 1) bad(`${what} has its two sides ${Math.abs(S.stand.y - S.keep.y).toFixed(2)} m apart`);
    for (const p of [S, S.stand, S.keep]) off(p, what, p === S ? 2.2 : apart.place, p === S ? 1.3 : apart.person);
    for (const P of people) for (const q of P.route ? P.route.slice(1).map((b, i) => [P.route[i], b]) : []) if ([[S.x, S.z], ...corners].some(([x, z]) => segGap({ x, z }, ...q) < BODY.r)) { bad(`the ${P.id} walks into ${what}`); break; }
    if (gap(S, R) < clear + stall.hd + 0.3) bad(`${what} is in the ring`);
  }
  if (gap(...F.stalls) < apart.stalls - 0.01) bad('the two stalls are on top of each other');
  // ---- the strings: over your head, and clear of the houses
  if (F.strings.length + 1 > string.most) bad(`has ${F.strings.length + 1} strings, over ${string.most}`);
  const D = F.floor ? { ...L, colliders: [...L.colliders, ...floorSolids(F.floor)] } : L;     // (over the boards, where there are some)
  for (const S of [...F.strings, ...(F.over ? [F.over.lanterns] : [])]) {
    if (S.length < string.least || S.length > string.each) bad(`a string has ${S.length} lanterns`);
    for (const p of S) {
      const foot = p.y - string.tall, high = foot - surfaceAt(D, p.x, p.z, foot);
      if (high < string.headroom) bad(`a lantern on a string at ${at(p)} hangs ${high.toFixed(2)} m over the street`);
      else if (!hangs(L, p)) bad(`a lantern on a string at ${at(p)} hangs inside something`);
    }
  }
  // ---- the one over the dance: over the middle of it, its poles on clear ground outside it, off everybody's way
  if (F.over) {
    const { a, b, lanterns } = F.over;
    if (gap(lanterns[lanterns.length >> 1], R) > 0.3) bad('the string over the dance is not over its middle');
    for (const P of [a, b]) {
      if (Math.abs(L.groundAt(P.x, P.z) - P.y) > 0.01 || !roomAt(L, P.x, P.z)) bad(`a pole of the dance's string at ${at(P)} has no room`);
      off(P, 'a pole of the dance\'s string', apart.place - 0.01, apart.person - 0.01);
      if (gap(P, R) < clear + 0.3) bad(`a pole of the dance's string at ${at(P)} is in the ring`);
      if (wayGap(people, P) < BODY.r + LAY.over.r) bad(`somebody walks into the pole at ${at(P)}`);
      for (const S of F.stalls) if (gap(P, S) < 1.9 || gap(P, S.stand) < 0.9 || gap(P, S.keep) < 0.85) bad(`a pole of the dance's string at ${at(P)} is at a stall`);
    }
  }
  // ---- what is lost, stood at and raced for: as many as there should be, on the ground, off all the rest and each other
  const set = [];
  for (const K of FAVOURS[F.port]) {
    const list = K.shape === 'find' ? F.lost[K.id] : K.shape === 'go' || K.doors ? F.spots[K.id] : null;
    if (!list) continue;
    if (list.length !== (K.n || 1)) bad(`${K.id} has ${list.length} to it, not ${K.n || 1}`);
    list.forEach((p) => { if (K.shape !== 'go') ground(p, K.id, W); set.push([p, K.id, K.shape === 'go' ? 0.9 : 1.4]); });
  }
  F.dash?.lanterns.forEach((p) => { ground(p, 'a lantern of the dash', W); set.push([p, 'a lantern of the dash', 1.4]); });
  if (F.dash?.lanterns.length !== LAY.dash.lanterns) bad(`the dash has ${F.dash?.lanterns.length || 0} lanterns`);
  for (const [p, what, r] of set) {
    off(p, what, r, what === 'a lantern of the dash' || r > 1 ? 0.9 : 0);
    if (gap(p, R) < clear + 0.4) bad(`${what} at ${at(p)} is in the ring`);
    for (const S of F.stalls) if (gap(p, S) < 1.9 || gap(p, S.stand) < 0.9 || gap(p, S.keep) < 0.9) bad(`${what} at ${at(p)} is at a stall`);
    for (const [q, other] of set) if (q !== p && gap(p, q) < 1.4 && Math.abs(p.y - q.y) < 2) bad(`${what} at ${at(p)} is on top of ${other}`);
  }
  return errors;
}

// ------------------------------------------------------------------ what it costs
// What it is drawn with, as town-styles.js tells a shape: enough to count it by (28.2 and 28.4 dress it). A stall with its goods and
// its sign; a paper lantern, in its cap; something lost. And what a town's own thing may take, which each town's step holds to.
const POST = (x, z, h) => ['box', 'wood', 0.1, h, 0.1, x, 0, z, 'u'];
export const FESTIVAL_PARTS = {
  stall: [POST(-1.2, -0.8, 2.2), POST(1.2, -0.8, 2.2), POST(-1.2, 0.8, 1.9), POST(1.2, 0.8, 1.9), ['box', 'counter', 2.5, 0.1, 1.4, 0, 0.9, 0], ['box', 'awning', 2.9, 0.1, 2.2, 0, 2.1, 0],
    ['box', 'sign', 1.2, 0.34, 0.05, 0, 1.7, 1.12], ['hip', 'goods', 0.4, 0.3, 0.4, -0.7, 1, 0], ['hip', 'goods', 0.4, 0.3, 0.4, 0, 1, 0], ['hip', 'goods', 0.4, 0.3, 0.4, 0.7, 1, 0]],
  lantern: [['box', 'paper', 0.3, 0.36, 0.3, 0, -0.36, 0, 't'], ['hip', 'cap', 0.36, 0.08, 0.36, 0, 0, 0]],
  pole: [POST(0, 0, 3.2)],
  floor: [-1.47, -1.05, -0.63, -0.21, 0.21, 0.63, 1.05, 1.47].map((z) => ['box', 'board', 2 * Math.sqrt(LAY.floor.r ** 2 - (Math.abs(z) - 0.1) ** 2), 0.09, 0.4, 0, 0.6, z])
    .concat([-1, 1].map((x) => ['box', 'beam', 0.16, 0.16, 2.6, x, 0.44, 0]), [[-1, -1.3], [1, -1.3], [-1, 0], [1, 0], [-1, 1.3], [1, 1.3]].map(([x, z]) => POST(x, z, 0.5))),
  lost: [['box', 'lost', 0.3, 0.2, 0.2, 0, 0, 0, 'u']],
  own: 200,
};
const PLAIN = [['box', 'paper', 0.3, 0.4, 0.3, 0, -0.36, 0]];   // (a lantern on Low: no cap)
/** A cord, as town-near.js hangs one (the `festival` check counts it). */
export const CORD = 64;
const WHITE = hexColor('#ffffff'), SHEET = 4;   // (a cloth on a cord: two triangles, from both sides)
const count = (parts) => { const B = batch(); emit(B, { x: 0, y: 0, z: 0, yaw: 0 }, parts, () => WHITE); return B.triangles; };

/**
 * What festival F adds to its town, `cords` being the near kit's (their washing comes in for it): { calls, triangles }. The strings,
 * the stalls and the town's own thing are laid with the near kit and take no draw, but are inked as it is, on all but Low; the cord over the dance is the dark lane's, where there is one; what is
 * picked up or moves is a draw of its own, and the fireworks another.
 */
export function festivalCost(F, cords, low = false) {
  const lantern = count(low ? PLAIN : FESTIVAL_PARTS.lantern), laid = F.strings.reduce((n, S) => n + S.length, 0) * lantern + F.stalls.length * count(FESTIVAL_PARTS.stall) + (F.over ? F.over.lanterns.length * lantern + 2 * count(FESTIVAL_PARTS.pole) + CORD : 0) - (F.dark === null ? 0 : CORD) + (F.floor ? count(FESTIVAL_PARTS.floor) : 0) + FESTIVAL_PARTS.own - cords.reduce((n, C) => n + C.cloths.length, 0) * SHEET;
  const loose = (F.dash?.lanterns.length || 0) * lantern + Object.values(F.lost).reduce((n, l) => n + (l?.length || 0), 0) * count(FESTIVAL_PARTS.lost);
  return { calls: FESTIVAL.needs.calls, triangles: laid * (low ? 1 : 2) + loose };
}
