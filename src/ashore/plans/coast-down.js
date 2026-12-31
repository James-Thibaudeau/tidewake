// Two steps the plans for round islands take on a coast plan's ground
// (coast.js), which the plans that follow a coast don't: down a hill's rock
// face by a staircase walked the other way, and up one (or up the wall of its
// hole) on a volcano by a steam vent at its foot. Each works on the kit `C` as
// coast-links.js does.
// Pure data (no three.js).
import { mulberry32, TAU } from '../../util.js';
import { ASHORE } from '../../config.js';
import { piecesColliders, stair, vistaAfter, ventClimb, VENT } from '../stairs.js';
import { approachPoint, shuffle } from '../kit.js';
import { GROUND } from './coast-ground.js';
import { NoRoom, ext, nearPiece, shift, shifted } from './coast.js';

/**
 * Down hill `h`'s rock face from its top, where you stand, to the ground it
 * stands on, by a staircase laid as `climb` lays one and walked the other way: across the top to its head,
 * down it, and a few steps on from its foot. `at`: the bearing from the
 * hill's middle to go down by.
 */
export function descend(C, h, { at, parts = 1, wall = 'cliff', coin = 2 } = {}) {
  const { T, B, I, rng, tier, diff, pool, look, cfg, lim, dir, attempt, blocked, solids, surfaces, walkOr } = C, { pieces, colliders, route, walks, modules, groundNode, pieceNode, addPieces, coinAt } = B, { groundAt } = T, W = GROUND.face;
  const H = T.hills[h], easy = tier === 'easy', Rw = H.Rf, below = H.on;
  const TL = { at: T.at, heightAt: (x, z) => T.heightAt(x + H.x, z + H.z), groundAt: (x, z) => T.groundAt(x + H.x, z + H.z) };
  const styles = shuffle(rng, pool[wall]);
  const hops0 = C.hopStairs;
  let tryNo = 0;
  for (const off of [0, 0.4, -0.4, 0.8, -0.8, 1.3, -1.3]) for (const d of [dir, -dir]) {
    C.hopStairs = hops0;
    const r2 = mulberry32(((I.seed | 0) * 7919 + h * 131 + attempt * 977 + tryNo++ * 31337 + 4099) >>> 0);
    const aStart = at + off;
    const g = [-0.6, 0, 0.6].map((s) => { const a = aStart - d * s / Rw(aStart), p = T.at(Rw(a) + 1.6, a); return TL.groundAt(p.x, p.z); });
    if (!g.every(Number.isFinite)) continue;
    let aNow = aStart, yNow = Math.min(...g), lastHalf = 0;
    const all = [], mods = [];
    for (let q = 0; q < parts; q++) {
      const style = walkOr(styles[q % styles.length], styles);
      const yTo = q === parts - 1 ? H.top : yNow + (H.top - yNow) / (parts - q) + 0.6;
      const { pieces: list, aEnd, lastHalf: lh } = stair(TL, { Rw, aStart: aNow, dir: d, yFrom: yNow, yTo, style, rng: r2, diff, route: 'main', groundAt: TL.groundAt, prevHalf: lastHalf,
        lim, restEvery: cfg.restEvery, rails: wall === 'mesa' && cfg.rails, wallTop: H.top });
      all.push(...list);
      mods.push({ type: 'stair:' + style, wall, pieces: list.length });
      aNow = aEnd; yNow = list[list.length - 1].top; lastHalf = lh;
      if (q < parts - 1) {
        const v = vistaAfter(TL, { Rw, a: aNow, dir: d, prevHalf: lastHalf, top: yNow + (easy ? 0 : 0.2), route: 'main', gap: easy ? 0.04 : 0.9, wide: easy });
        if (easy) { v.joined = true; v.rail = wall === 'mesa' && cfg.rails; list[list.length - 1].joined = true; }
        if (look.snow) { v.style = 'frost'; v.tag = 'snow'; }
        if (look.basalt) v.style = 'slabs';
        v.rest = true;
        all.push(v);
        mods.push({ type: 'vista' });
        aNow = v.angle; yNow = v.top; lastHalf = v.hx;
      }
    }
    if (Math.abs(aNow - aStart) > TAU * 0.86) continue;
    const fits = all.every((p) => {
      const x = p.cx + H.x, z = p.cz + H.z, e = ext(p);
      if (Math.hypot(C.spawn.x - x, C.spawn.z - z) < e + 3.5 || pieces.some((q) => (q.style === 'quay' ? nearPiece(q, x, z, e + 0.5) : Math.hypot(q.cx - x, q.cz - z) < e + ext(q) + 0.5)) || solids.some(([sx, sz, sr]) => Math.hypot(sx - x, sz - z) < e + sr)) return false;
      return [[x, z], ...p.foot.map(([fx, fz]) => [fx + H.x, fz + H.z])].every(([fx, fz]) => T.levelAt(fx, fz) === below && (below >= 0 || T.d(fx, fz) >= 1.4));
    });
    if (!fits) continue;
    const near = colliders.filter((c) => { const x = c.type === 'cyl' ? c.x : c.type === 'obox' ? c.c[0] : (c.min[0] + c.max[0]) / 2, z = c.type === 'cyl' ? c.z : c.type === 'obox' ? c.c[2] : (c.min[2] + c.max[2]) / 2; return Math.hypot(x - H.x, z - H.z) < H.Rmax + 9; })
      .map((c) => shifted(c, -H.x, -H.z));
    const ap = approachPoint(TL, all[0], d, Rw, (a) => Rw(a) + 3.1, [...near, ...all.flatMap(piecesColliders)], cfg.approachGap);
    const back = { x: ap.back.x + H.x, z: ap.back.z + H.z }, via = { x: ap.via.x + H.x, z: ap.via.z + H.z };
    if (!Number.isFinite(groundAt(back.x, back.z)) || T.levelAt(back.x, back.z) !== below || T.levelAt(via.x, via.z) !== below || (below < 0 && Math.min(T.d(back.x, back.z), T.d(via.x, via.z)) < 1.6)) continue;
    // the head of the stair, on the top: where you walk to, and the edge you go over
    const last = all[all.length - 1];
    const pts = [...last.foot].sort((u, v) => Math.hypot(u[0], u[1]) - Math.hypot(v[0], v[1]));
    const aRim = Math.atan2((pts[0][1] + pts[1][1]) / 2, (pts[0][0] + pts[1][0]) / 2);
    const rimL = T.at(Rw(aRim) - 0.3, aRim), headL = T.at(Rw(aNow) - (W + 1.1), aNow);
    for (const p of all) shift(p, H.x, H.z);
    const head = { x: headL.x + H.x, z: headL.z + H.z };
    const way = T.path(C.pos, head, { on: C.on, blocked: (x, z) => blocked(x, z) || all.some((p) => Math.hypot(p.cx - x, p.cz - z) < ext(p) + 0.55) });
    if (!way || T.levelAt(head.x, head.z) !== h) { for (const p of all) shift(p, -H.x, -H.z); continue; }
    // ---- it fits: lay it
    walks.push(way); surfaces.push(C.on);
    way.forEach(([x, z], i) => { if (i > 1 && i % 3 === 0 && i < way.length - 1) coinAt(x, groundAt(x, z), z, 1); });
    route.push(groundNode(head.x, head.z));
    route.push({ type: 'ground', x: rimL.x + H.x, z: rimL.z + H.z, y: H.top, edge: 'walk', rim: true });
    addPieces(all);
    let n = 0;
    for (const p of all.slice().reverse()) {
      route.push(pieceNode(p));
      if (p.rest) continue;
      if (n++ % 2 === 1) coinAt(p.cx, p.top, p.cz, coin);
    }
    modules.push(...mods);
    route.push(groundNode(back.x, back.z, 'jump'));
    walks.push([[back.x, back.z], [via.x, via.z]]); surfaces.push(below);
    route.push(groundNode(via.x, via.z));
    C.pos = { x: via.x, z: via.z };
    C.on = below;
    return { aStart, aEnd: aNow, dir: d };
  }
  C.hopStairs = hops0;
  throw new NoRoom('no room for a staircase down');
}
/**
 * Up hill `h`'s rock face on a volcano by a steam vent at its foot, on the
 * side nearest where you stand: it throws you onto the top. Only where the
 * face is low enough for one throw (design.launchUp); false where it isn't.
 * `inner`: up the inside of a ring from the floor of its hole; `at`: the
 * bearings from the hill's middle to try, best first (else those nearest you).
 */
export function ventUp(C, h, { inner = false, at = null } = {}) {
  const { T, B, dir, blocked } = C, { pieces, route, modules, pieceNode, addPieces } = B, W = GROUND.face;
  const H = T.hills[h], TL = { at: T.at, heightAt: (x, z) => T.heightAt(x + H.x, z + H.z), groundAt: (x, z) => T.groundAt(x + H.x, z + H.z) };
  const ac = Math.atan2(C.pos.z - H.z, C.pos.x - H.x), Rw = inner ? H.Rhf : H.Rf, side = inner ? -1 : 1, floor = inner ? -1 : H.on;
  for (const a of at || [0, 0.3, -0.3, 0.6, -0.6, 1, -1, 1.5, -1.5].map((off) => ac + off)) {
    const v = ventClimb(TL, { Rw, aStart: a, dir, yTo: H.top, toRim: true, groundAt: TL.groundAt, route: 'main', launchUp: ASHORE.design.launchUp - 0.1, over: ASHORE.vent.over, wallTop: H.top, side });
    if (!v.rim) return false;
    const vent = shift(v.pieces[0], H.x, H.z), e = ext(vent), rim0 = T.at(Rw(a) - side * 0.3, a);
    if (Math.hypot(rim0.x + H.x - vent.cx, rim0.z + H.z - vent.cz) > ASHORE.design.launchReach - 0.05) continue; // (the face bulges here)
    const out = { x: vent.cx + side * Math.cos(a) * (VENT.r + 1.2), z: vent.cz + side * Math.sin(a) * (VENT.r + 1.2) };
    // (in a hole: clear of anything else that stands in it, and of a cave's mouth)
    if (inner && (T.hills.some((K, i) => i !== h && T.within(K, vent.cx, vent.cz) > -W - 2.2) || C.caves.some((c) => c.pts.some((p) => Math.hypot(p.x - vent.cx, p.z - vent.cz) < p.w + 3)))) continue;
    if (T.levelAt(vent.cx, vent.cz) !== floor || (floor < 0 && T.d(vent.cx, vent.cz) < 2) || T.byFace(out.x, out.z, 0.6) || blocked(out.x, out.z) || pieces.some((q) => (q.style === 'quay' ? nearPiece(q, vent.cx, vent.cz, e + 0.8) : Math.hypot(q.cx - vent.cx, q.cz - vent.cz) < e + ext(q) + 0.8)) || Math.hypot(C.spawn.x - vent.cx, C.spawn.z - vent.cz) < 5) continue;
    if (!T.path(C.pos, out, { on: C.on, blocked })) continue;
    C.walkTo(out);
    addPieces([vent]);
    route.push(pieceNode(vent));
    C.vents.push({ id: vent.id, x: vent.cx, y: vent.top, z: vent.cz, r: VENT.mouth, lift: vent.lift });
    const top = T.at(Rw(a) - side * (W + 1.1), a);
    route.push({ type: 'ground', x: rim0.x + H.x, z: rim0.z + H.z, y: H.top, edge: 'launch', rim: true });
    modules.push({ type: 'vent' });
    C.pos = { x: top.x + H.x, z: top.z + H.z };
    C.on = h;
    return true;
  }
  return false;
}
