// Still water ashore: where the sea round a level lies flat, with no swell.
// A level's `calm` is one circle of it (a moat, a lagoon, a bay: { x, z, r },
// r 0 for none) and, on a level that follows a coast, `strips`: a strip of still
// water along each row of stepping stones, planks or floes standing in the sea
// (stillWater, read from the layout's pieces), so that a hop between islets or
// out to a lagoon's stack is never made over the swell; and one at the foot of
// a waterfall you swim up (`swims`), where you wade to it. Each fades to the open
// sea over a few metres, with no edge to see.
// The CPU (calmK: the rowboat) and the ocean's shaders (CALM_GLSL, built from
// the same numbers) agree; `tools/check.mjs still` holds them to it.
// Pure: no three.js, no DOM.
import { smoothstep } from '../util.js';

// fade: the circle's fade to the swell (m); edge: still water beyond a strip's pieces; spread: a strip's fade;
// gap: the most between two pieces of one row; max: the most strips a level has (the shaders' array)
export const CALM = { fade: 4, edge: 2.5, spread: 8, gap: 5, max: 8 };

/** Does piece p stand in the sea (any of its foot, or its middle, over ground below the water)? */
function wet(T, p) {
  const at = (x, z) => T.groundAt(x, z) < 0;
  if (at(p.cx, p.cz)) return true;
  return p.foot.some(([x, z]) => at(x, z) || at((x + p.cx) / 2, (z + p.cz) / 2));
}

/** The distance from (x, z) to the segment a-b. */
export function segDist(x, z, ax, az, bx, bz) {
  const ux = bx - ax, uz = bz - az, L2 = ux * ux + uz * uz;
  const t = L2 > 1e-8 ? Math.min(1, Math.max(0, ((x - ax) * ux + (z - az) * uz) / L2)) : 0;
  return Math.hypot(x - ax - ux * t, z - az - uz * t);
}

/** A row of pieces as one strip: the line through its middles (a lone piece: along its foot's longest way), and how far its feet reach from it. */
function strip(row) {
  let a = [row[0].cx, row[0].cz], b = [row.at(-1).cx, row.at(-1).cz];
  if (row.length === 1) {
    // (a footbridge or a log: from the middle of one short end to the other)
    const f = row[0].foot, p = row[0];
    if (f.length === 4 && p.hx != null) {
      const ends = [[0, 1, 2, 3], [1, 2, 3, 0]].map(([i, j, k, l]) => [[(f[i][0] + f[j][0]) / 2, (f[i][1] + f[j][1]) / 2], [(f[k][0] + f[l][0]) / 2, (f[k][1] + f[l][1]) / 2]]);
      const len = (e) => Math.hypot(e[0][0] - e[1][0], e[0][1] - e[1][1]);
      [a, b] = len(ends[0]) > len(ends[1]) ? ends[0] : ends[1];
    }
  }
  let r = 0;
  for (const p of row) for (const [x, z] of p.foot) r = Math.max(r, segDist(x, z, a[0], a[1], b[0], b[1]));
  return { ax: a[0], az: a[1], bx: b[0], bz: b[1], r: r + CALM.edge };
}

/**
 * A coast level's still water, from its layout (L.calm, L.pieces and the
 * ground L.T): its circle as the plan gave it, and a strip along every row of
 * pieces that stands in the sea. Reads the layout and changes nothing in it.
 */
export function stillWater(L) {
  const rows = [];
  let row = null;
  for (const p of L.pieces || []) {
    if (!wet(L.T, p)) { row = null; continue; }
    const last = row?.at(-1);
    if (last && last.style === p.style && Math.hypot(p.cx - last.cx, p.cz - last.cz) < CALM.gap + (last.r || last.hx || 0) + (p.r || p.hx || 0)) row.push(p);
    else rows.push((row = [p]));
  }
  const c = L.calm || { x: 0, z: 0, r: 0 };
  const feet = (L.swims || []).map((l) => ({ ax: l.x, az: l.z, bx: l.x + Math.sin(l.rot) * 3, bz: l.z + Math.cos(l.rot) * 3, r: CALM.edge + 0.5 }));
  return { x: c.x, z: c.z, r: c.r, strips: [...feet, ...rows.map(strip)].slice(0, CALM.max), rows: rows.length + feet.length };
}

/** How much of the swell is left at (x, z), 0 (still) to 1 (the open sea), under a level's calm (null: none). */
export function calmK(calm, x, z) {
  let k = calm && calm.r > 0 ? smoothstep(calm.r, calm.r + CALM.fade, Math.hypot(x - calm.x, z - calm.z)) : 1;
  for (const s of calm?.strips || []) k = Math.min(k, smoothstep(s.r, s.r + CALM.spread, segDist(x, z, s.ax, s.az, s.bx, s.bz)));
  return k;
}

const f = (v) => (Number.isInteger(v) ? v.toFixed(1) : String(v));
/** The same in GLSL: uCalm (x, z, r), and the strips as uStill (a, b), uStillR (r) and how many, uStills. */
export const CALM_GLSL = /* glsl */ `
uniform vec3 uCalm;
uniform vec4 uStill[${CALM.max}];
uniform float uStillR[${CALM.max}];
uniform int uStills;
float stillSeg(vec2 p, vec4 s) {
  vec2 u = s.zw - s.xy;
  float L2 = dot(u, u);
  float t = L2 > 1e-8 ? clamp(dot(p - s.xy, u) / L2, 0.0, 1.0) : 0.0;
  return distance(p, s.xy + u * t);
}
// How much of the swell is left here (still-water.js): 0 inside the level's still water, 1 at sea.
float calmK(vec2 p) {
  float k = uCalm.z > 0.0 ? smoothstep(uCalm.z, uCalm.z + ${f(CALM.fade)}, distance(p, uCalm.xy)) : 1.0;
  for (int i = 0; i < ${CALM.max}; i++) {
    if (i >= uStills) break;
    k = min(k, smoothstep(uStillR[i], uStillR[i] + ${f(CALM.spread)}, stillSeg(p, uStill[i])));
  }
  return k;
}`;
