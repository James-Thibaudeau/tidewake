// What every dive site's layout shares (Phase 23): the sea floor, the lists a
// layout fills (startSite), a spot on the floor as a step of the way, where you
// come down and go up again (landing), where the air bells hang and where a
// quest's item waits. Used by the sites laid out by
// rule (dive-layout.js) and by the two made by hand (court-layout.js, the
// drowned court; deep-layout.js, the lip of the Deep).
// Pure data (no three.js), so tools/check.mjs runs it in Node.
import { noise2, clamp } from '../util.js';
import { DIVE } from '../config.js';
import { startLayout, insidePoly } from './kit.js';
import { NoRoom } from './plans/coast.js';
import { stretchTime } from './dive-air.js';

const D = DIVE.design;

/**
 * A site's lists on the floor T (startLayout, kit.js). Every piece's colliders carry its id, so the validator can
 * tell what stands in a piece from what it is made of.
 */
export function startSite(T) {
  const B = startLayout(T), add = B.addPieces;
  B.addPieces = (list) => { const k = B.colliders.length; add(list); for (const c of B.colliders.slice(k)) c.piece ??= list.find((p) => p.foot && colliderNear(c, p))?.id; };
  return B;
}

/** The gear a site of `tier` is laid out for: { depth, reach, air }. */
export const gearOf = (tier) => DIVE.gear[clamp(tier | 0, 1, DIVE.gear.length - 1)];

/** The sea floor: gentle sand a little above -depth (never deeper: that is the hose's), with no ground in a crack. */
export function seaFloor(s) {
  const y0 = -s.depth, seed = s.seed % 65521, cracks = [];
  const inCrack = (x, z) => cracks.some((c) => {
    const px = x - c.x, pz = z - c.z;
    return Math.abs(px * c.dx + pz * c.dz) < c.half && Math.abs(-px * c.dz + pz * c.dx) < c.len;
  });
  const groundAt = (x, z) => (inCrack(x, z) ? -Infinity : y0 + (noise2(x * 0.08, z * 0.08, seed) + 1) * 0.15);
  const groundTag = () => 'sand';
  return { groundAt, heightAt: groundAt, groundTag, cracks, y0, inCrack };
}

/**
 * The foot of the anchor line, on floor T: where you come down (`spawn`, at 0, 0, facing `yaw`), where the hose is
 * measured from (`line`), your anchor and its rope as they are drawn (`anchor`: off to one side, so the rope is never
 * between the camera and you), and where you can go up (`exit`): round the anchor you see, not the spot you landed on.
 */
export function landing(T, yaw) {
  const N = DIVE.line, y = T.groundAt(0, 0), fx = Math.sin(yaw), fz = Math.cos(yaw), x = fz * N.side - fx * N.back, z = -fx * N.side - fz * N.back;
  const anchor = { x, y: T.groundAt(x, z), z };
  return { line: { x: 0, y, z: 0 }, spawn: { x: 0, y, z: 0, yaw }, anchor, exit: { ...anchor, r: N.up } };
}

/** Is collider c one of piece p's (it stands at p's middle)? */
function colliderNear(c, p) {
  const x = c.type === 'cyl' ? c.x : c.type === 'obox' ? c.c[0] : (c.min[0] + c.max[0]) / 2, z = c.type === 'cyl' ? c.z : c.type === 'obox' ? c.c[2] : (c.min[2] + c.max[2]) / 2;
  return Math.hypot(x - p.cx, z - p.cz) < 0.6;
}

/** A spot on the floor at (x, z), as a route node, and a step of the way to it. */
export function toFloor(C, x, z, edge = 'walk', extra = {}) {
  const n = C.B.groundNode(x, z, edge, extra);
  if (!Number.isFinite(n.y)) throw new NoRoom('the way runs into a crack');
  C.B.route.push(n);
  C.x = x; C.z = z;
  return n;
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
export function placeBells(C) {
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
  hangBells(C, [...bellsAt]);
}

/** Hang a bell at each of these nodes of the way (their numbers), and mark them on it: C.bells. */
export function hangBells(C, at) {
  const R = C.B.route;
  C.bells = [...at].sort((a, b) => a - b).map((i, k) => {
    R[i] = { ...R[i], bell: 'bell' + k };
    C.B.keepOut.push([R[i].x, R[i].z, 1.5]);
    return { id: 'bell' + k, x: R[i].x, y: R[i].y, z: R[i].z, r: DIVE.bell.r, at: i };
  });
}

/** Where a quest's item waits: beside the chest, on what it stands on. */
export function vaultBy(C) {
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
