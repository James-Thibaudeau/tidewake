// The ridge walk (docs/feature-plan.md, "The ridge walk"): what stands on the
// baked data. So far (Ridge 1) this is only the data's reader: the real
// ground as heights, and the real path as a line. The level itself (the
// bench, stairs, railings, tunnels, the cloud deck, lanterns) is Ridge 2 and
// goes here. Pure: no three.js, no DOM, so tools/check.mjs can run it in Node.
import { RIDGE } from './ridge-data.js';

// The height (m) the cloud lies at: real ground below about 1,400 m is under it.
export const CLOUD_DECK = 14;

let grid = null;
/** The baked ground: { x0, z0, nx, nz, cell, y } with `y` the heights (m), row by row from the north-west corner. */
export function ridgeGrid() {
  if (grid) return grid;
  const G = RIDGE.grid, raw = atob(G.heights), y = new Float32Array(G.nx * G.nz);
  if (raw.length !== y.length * 2) throw new Error(`ridge-data.js: ${raw.length} bytes of heights for ${G.nx} × ${G.nz} cells`);
  for (let i = 0; i < y.length; i++) {
    const v = raw.charCodeAt(i * 2) | (raw.charCodeAt(i * 2 + 1) << 8); // (little-endian Int16, in centimetres)
    y[i] = (v > 32767 ? v - 65536 : v) / 100;
  }
  grid = { x0: G.x0, z0: G.z0, nx: G.nx, nz: G.nz, cell: G.cell, x1: G.x0 + (G.nx - 1) * G.cell, z1: G.z0 + (G.nz - 1) * G.cell, y };
  return grid;
}

/** The real ground's height at a point of the level (the edge's, beyond the grid). */
export function dataGroundAt(x, z) {
  const G = ridgeGrid();
  const u = Math.min(G.nx - 1, Math.max(0, (x - G.x0) / G.cell)), v = Math.min(G.nz - 1, Math.max(0, (z - G.z0) / G.cell));
  const i = Math.min(G.nx - 2, Math.floor(u)), j = Math.min(G.nz - 2, Math.floor(v)), fu = u - i, fv = v - j, at = j * G.nx + i;
  return (G.y[at] * (1 - fu) + G.y[at + 1] * fu) * (1 - fv) + (G.y[at + G.nx] * (1 - fu) + G.y[at + G.nx + 1] * fu) * fv;
}

/** The path `along` metres from Pico do Areeiro: { x, y, z, real, height } (the real metres along, the real height). */
export function routeAt(along) {
  const R = RIDGE.route, s = Math.min(R.length - 1, Math.max(0, along)), n = Math.min(R.length - 2, Math.floor(s)), f = s - n, a = R[n], b = R[n + 1];
  const mix = (k) => a[k] + (b[k] - a[k]) * f;
  return { x: mix(0), y: mix(1), z: mix(2), real: mix(3), height: mix(4) };
}

/** What the real path is at a metre of it: 'tunnel', 'stairs' or 'path'. */
export function routeKind(along) {
  const within = (list) => list.some(([from, to]) => along >= from && along < to);
  return within(RIDGE.tunnels) ? 'tunnel' : within(RIDGE.stairs) ? 'stairs' : 'path';
}

/** A stretch of the path that is drawn larger than the map, by id ('stairway': the Stairway to Heaven). */
export const stretch = (id) => RIDGE.stretches.find((S) => S.id === id);
