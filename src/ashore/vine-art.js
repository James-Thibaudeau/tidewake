// How vines look (the rules are vines.js): a thick green creeper hung from
// whatever its level puts over the gap, a little crooked, with leaves down
// its upper half, a fat knot where you hang and a tuft below it. Each is a
// mesh of its own, turned about the place it hangs from as the rules say it
// swings; one that nobody is on stirs a little in the wind (`sway`: only the
// look). A vine with `art: false` is drawn by its level. Also the frames a
// generated level hangs its vines from (`timberParts`): rough, lashed timber.
import * as THREE from 'three';
import { landPart as part, merge, propMaterial, thinOutline } from '../props.js';
import { hash2 } from '../util.js';

const STEM = '#4f7d3a', DARK = '#3d6330', LEAF = '#6fa64a', PALE = '#8fbf5c', KNOT = '#7a6a3a';

/**
 * A vine's parts in its own space: hung from the origin, down -y, swinging
 * along x. Nothing random: where its kinks and leaves go comes from its length.
 */
export function vineParts(v) {
  const P = [], n = Math.max(4, Math.round(v.len / 0.9)), seg = v.len / n;
  const kink = (i) => (i === 0 || i === n ? 0 : Math.sin(i * 2.4 + v.len) * 0.035);
  for (let i = 0; i < n; i++) {
    const x0 = kink(i), x1 = kink(i + 1), y0 = -i * seg, y1 = -(i + 1) * seg, r = 0.05 - 0.012 * (i / n);
    P.push(part(new THREE.CylinderGeometry(r, r * 0.92, Math.hypot(seg, x1 - x0) + 0.03, 6), i % 2 ? DARK : STEM, { x: (x0 + x1) / 2, y: (y0 + y1) / 2, rz: Math.atan2(x1 - x0, seg) }));
  }
  // leaves, in pairs, down to just above where hands go
  for (let y = 0.5, k = 0; y < v.grip - 0.7; y += 0.62, k++) {
    const s = k % 2 ? 1 : -1, x = kink(Math.round(y / seg));
    P.push(part(new THREE.SphereGeometry(0.13, 6, 4), k % 3 ? LEAF : PALE, { x: x + s * 0.02, y: -y, z: s * 0.13, sx: 0.55, sy: 0.16, sz: 1, rx: s * 0.5, ry: k * 0.9 }));
    P.push(part(new THREE.SphereGeometry(0.1, 6, 4), k % 3 ? PALE : LEAF, { x: x - s * 0.1, y: -y - 0.2, z: -s * 0.05, sx: 1, sy: 0.16, sz: 0.55, rz: -s * 0.5, ry: k * 0.9 }));
  }
  // the knot you hang from, and the tuft under it
  P.push(part(new THREE.SphereGeometry(0.1, 8, 6), KNOT, { y: -v.grip - 0.02, sy: 0.8 }));
  P.push(part(new THREE.ConeGeometry(0.07, 0.3, 6), LEAF, { y: -v.len - 0.1, rx: Math.PI }));
  return P;
}

const _up = new THREE.Vector3(0, 1, 0), _dir = new THREE.Vector3(), _q = new THREE.Quaternion();
// weathered wood, greyer than new timber; the end grain pale where it was cut; hemp rope; the post dark where it stands in the wet
const WOOD = { post: '#67503a', beam: '#7a5d40', arm: '#856846', brace: '#715640', grain: '#c2a274', wet: '#3d3328', peg: '#4e3b2a' };
const ROPE = '#c9ad72';

/** A straight rod from a to b (arrays), as a part. */
function rod(a, b, r, colour, segs = 5) {
  _dir.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const g = new THREE.CylinderGeometry(r, r, _dir.length(), segs);
  g.applyQuaternion(_q.setFromUnitVectors(_up, _dir.normalize()));
  g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  return part(g, colour);
}

/**
 * A rough log from a to b, r thick at a and r1 at b, as a part: knobbly and a
 * little crooked between its ends (never at them), turned about its length by
 * `seed`, with its cut ends paler. Nothing random: the same seed, the same log.
 */
function log(a, b, r, r1, seed, colour) {
  _dir.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const L = _dir.length(), hs = Math.max(1, Math.round(L / 1.6)), g = new THREE.CylinderGeometry(r1, r, L, 7, hs), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    // (by where a vertex is, so the seam and the caps' rims move with the side and the log stays closed)
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), ring = Math.round((y / L + 0.5) * hs), mid = ring > 0 && ring < hs;
    const k = Math.hypot(x, z) > 1e-6 ? 1 + 0.16 * (hash2(Math.round(Math.atan2(z, x) * 100), ring, seed) - 0.5) : 1;
    p.setXYZ(i, x * k + (mid ? (hash2(ring, 1, seed) - 0.5) * 0.06 : 0), y, z * k + (mid ? (hash2(ring, 2, seed) - 0.5) * 0.06 : 0));
  }
  g.computeVertexNormals();
  g.rotateY(hash2(seed, 3) * Math.PI * 2);
  g.applyQuaternion(_q.setFromUnitVectors(_up, _dir.normalize()));
  g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  const u = [_dir.x, _dir.y, _dir.z], P = [part(g, colour)];
  for (const [e, re, s] of [[a, r, -1], [b, r1, 1]]) P.push(rod(along(e, u, s * 0.004), along(e, u, s * 0.02), re * 0.8, WOOD.grain, 7));
  return P;
}

/** A turn of rope (or vine) round a log at c, whose length runs along u: r round, w wide, tilted by `tilt` across it. */
function band(c, u, r, w, colour, tilt = 0) {
  const g = new THREE.CylinderGeometry(r, r, w, 7);
  if (tilt) g.rotateZ(tilt);
  g.applyQuaternion(_q.setFromUnitVectors(_up, _dir.set(u[0], u[1], u[2]).normalize()));
  g.translate(c[0], c[1], c[2]);
  return part(g, colour);
}

const along = (p, u, s) => [p[0] + u[0] * s, p[1] + u[1] * s, p[2] + u[2] * s];
const unit = (a, b) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1; return d.map((v) => v / l); };
/** How far (x, z) is from the segment a-b, seen from above, and how far along it (0-1) the nearest point is. */
function offLine(x, z, a, b) {
  const dx = b[0] - a[0], dz = b[2] - a[2], l2 = dx * dx + dz * dz || 1, k = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[2]) * dz) / l2));
  return { d: Math.hypot(a[0] + dx * k - x, a[2] + dz * k - z), k };
}

/**
 * The frames a generated level hangs its vines from (plans/coast-vines.js:
 * `level.frames`, each a timber { a: [x, y, z], b, t: half its thickness }),
 * for the level's own mesh (levelgen.js): built by hand and weathered. The
 * posts are rough logs, dark where they stand in the water or the ground,
 * standing a little above the beam that sits in their tops, lashed there and
 * braced with a pegged knee; the beam runs on past them; each arm crosses
 * the beam in a lashed lap joint and its vine (`vines`, the level's own) is
 * looped round it. Only the look: what you bump into is coast-vines.js's.
 */
export function timberParts(list, vines = []) {
  const P = [], all = list || [];
  const posts = all.filter((t) => Math.abs(unit(t.a, t.b)[1]) > 0.7), flat = all.filter((t) => !posts.includes(t));
  const atPost = (e) => posts.find((q) => Math.hypot(q.a[0] - e[0], q.a[2] - e[2]) < 0.4);
  const beams = flat.filter((t) => atPost(t.a) && atPost(t.b)), arms = flat.filter((t) => !beams.includes(t));
  const seed = (p) => Math.round(p[0] * 10) * 7 + Math.round(p[2] * 10) * 13;
  for (const t of posts) {
    const [a, b] = t.a[1] < t.b[1] ? [t.a, t.b] : [t.b, t.a], r = t.t, s = seed(a);
    P.push(...log(a, [b[0], b[1] + 0.25, b[2]], r, r * 0.84, s, WOOD.post));
    // (dark and wet up from the water, or stained from the ground)
    const wet = a[1] < 0 ? 0.35 : a[1] + 0.45;
    P.push(rod(a, [a[0], wet, a[2]], r * 1.07, WOOD.wet, 7));
    for (const m of beams) {
      const e = [m.a, m.b].find((p) => Math.hypot(p[0] - a[0], p[2] - a[2]) < 0.4);
      if (!e) continue;
      const d = unit(e, e === m.a ? m.b : m.a), n = [-d[2], 0, d[0]], y = e[1], rb = m.t, rp = r * 0.9;
      const c = [a[0], y, a[2]];
      // lashed: a turn round the post under the beam and over it, and a cross of rope over it on each face
      P.push(band([a[0], y - rb - 0.07, a[2]], [0, 1, 0], rp + 0.025, 0.1, ROPE, 0.12), band([a[0], y + rb + 0.06, a[2]], [0, 1, 0], rp * 0.95 + 0.02, 0.08, ROPE, -0.12));
      for (const f of [-1, 1]) {
        const face = along(c, n, f * (rp + 0.015));
        P.push(rod(along([face[0], y - rb - 0.04, face[2]], d, -rb), along([face[0], y + rb + 0.04, face[2]], d, rb), 0.022, ROPE, 4));
        P.push(rod(along([face[0], y - rb - 0.04, face[2]], d, rb), along([face[0], y + rb + 0.04, face[2]], d, -rb), 0.022, ROPE, 4));
      }
      // a knee from the post up to the beam, pegged at both ends
      const lo = [a[0], y - 1, a[2]], hi = along(c, d, 1);
      P.push(...log(lo, hi, 0.07, 0.065, s + 5, WOOD.brace));
      for (const q of [along(lo, d, rp * 0.7), along(hi, [0, -1, 0], rb * 0.7)]) P.push(rod(along(q, n, -0.11), along(q, n, 0.11), 0.03, WOOD.peg, 6));
    }
  }
  for (const m of beams) {
    // (running on a little past each post)
    const d = unit(m.a, m.b);
    P.push(...log(along(m.a, d, -0.32), along(m.b, d, 0.32), m.t, m.t * 0.9, seed(m.a) + 1, WOOD.beam));
  }
  for (const t of arms) {
    // the end over the beam (it crosses there) and the free end, where the vine is
    const dist = (e) => Math.min(...beams.map((m) => offLine(e[0], e[2], m.a, m.b).d), 9);
    const [back, tip] = dist(t.a) <= dist(t.b) ? [t.a, t.b] : [t.b, t.a], u = unit(back, tip), r = t.t;
    P.push(...log(along(back, u, -0.22), tip, r, r * 0.82, seed(tip) + 2, WOOD.arm));
    for (const m of beams) {
      const o = offLine(back[0], back[2], m.a, m.b);
      if (o.d > 0.6) continue;
      // lapped over the beam and lashed: turns round each, and a cross of rope over the top
      const d = unit(m.a, m.b), rb = m.t, c = [m.a[0] + (m.b[0] - m.a[0]) * o.k, back[1], m.a[2] + (m.b[2] - m.a[2]) * o.k];
      for (const f of [-1, 1]) {
        P.push(band(along(c, u, f * (rb + 0.06)), u, r + 0.022, 0.08, ROPE, f * 0.15));
        P.push(band(along([c[0], m.a[1], c[2]], d, f * (r + 0.06)), d, rb + 0.022, 0.08, ROPE, f * 0.15));
      }
      const top = c[1] + Math.max(r, rb) + 0.01, x = [u[0] + d[0], 0, u[2] + d[2]], z = [u[0] - d[0], 0, u[2] - d[2]];
      for (const w of [x, z]) P.push(rod(along([c[0], top, c[2]], w, -0.15), along([c[0], top, c[2]], w, 0.15), 0.022, ROPE, 4));
    }
    // the vine, looped twice round the arm where it hangs
    const v = vines.find((w) => offLine(w.x, w.z, back, tip).d < 0.2 && Math.abs(w.y - tip[1]) < 0.5);
    if (v) {
      const k = offLine(v.x, v.z, back, tip).k, c = [back[0] + (tip[0] - back[0]) * k, back[1] + (tip[1] - back[1]) * k, back[2] + (tip[2] - back[2]) * k], rv = r * (1 - 0.18 * k);
      P.push(band(along(c, u, -0.05), u, rv + 0.04, 0.09, STEM, 0.35), band(along(c, u, 0.06), u, rv + 0.035, 0.08, DARK, -0.3));
    }
  }
  return P;
}

/**
 * Every vine of a level, drawn: { group, update(dt, t, vines, held), dispose() }.
 * `vines`: the rules' own (a Vines), whose states say how far out each is;
 * `held`: ctl.vine, for the one someone is on (drawn between its steps).
 */
export function buildVines(list) {
  const group = new THREE.Group();
  group.name = 'vines';
  const own = [], hung = [];
  for (const v of list || []) {
    if (v.art === false) continue;
    const parts = vineParts(v), geo = merge(parts);
    for (const p of parts) p.dispose();
    own.push(geo);
    // (turned so its own x is the way it swings)
    const hang = new THREE.Group(), swing = new THREE.Group();
    hang.position.set(v.x, v.y, v.z);
    hang.rotation.y = Math.atan2(-v.dz, v.dx);
    swing.add(new THREE.Mesh(geo, propMaterial), new THREE.Mesh(geo, thinOutline));
    hang.add(swing);
    group.add(hang);
    hung.push({ v, swing, calm: 1 });
  }
  return {
    group,
    update(dt, t, vines, held = null) {
      for (const h of hung) {
        const st = vines?.get(h.v.id), on = held?.v === h.v, still = !on && !(st?.a || st?.w);
        h.calm += ((still ? 1 : 0) - h.calm) * (1 - Math.exp(-3 * dt));
        const a = on ? held.a : st?.a || 0;
        h.swing.rotation.z = a + Math.sin(t * 0.9 + h.v.x * 0.7) * (h.v.sway || 0) * h.calm;
        h.swing.rotation.x = Math.sin(t * 0.7 + h.v.z) * (h.v.sway || 0) * 0.5 * h.calm;
      }
    },
    dispose() {
      group.removeFromParent();
      for (const g of own) g.dispose();
    },
  };
}
