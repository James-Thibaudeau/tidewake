#!/usr/bin/env node
// Bakes the ridge walk's data (docs/shipped-plans.md, "The ridge walk"): the
// real PR1, Vereda do Areeiro, on Madeira, as a line and a grid of heights at
// the game's scale. Run by hand; the game and tools/check.mjs never touch the
// network:
//
//   node tools/bake-ridge.mjs               bake src/ashore/ridge-data.js
//   node tools/bake-ridge.mjs --across 25   another scale across (default 20)
//   node tools/bake-ridge.mjs --dry         print the report, write nothing
//
// The downloads are kept in tools/ridge-raw/ (gitignored) and reused; delete
// that folder to fetch them again.
//   The path     OpenStreetMap, relation 2235102 (PR 1 - Vereda do Areeiro),
//                through the Overpass API. © OpenStreetMap contributors, ODbL.
//   The heights  Terrain Tiles (Mapzen, on AWS Open Data), "terrarium" PNGs at
//                zoom 14: height = R × 256 + G + B / 256 − 32768 m.
// No dependencies: a PNG is inflated with zlib and unfiltered here.
import { inflateSync } from 'node:zlib';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const RAW = join(ROOT, 'tools', 'ridge-raw');
const OUT = join(ROOT, 'src', 'ashore', 'ridge-data.js');
const args = process.argv.slice(2);
const flag = (name, d) => (args.includes(`--${name}`) ? Number(args[args.indexOf(`--${name}`) + 1]) : d);

// ------------------------------------------------------------------- dials
const RELATION = 2235102;
const ZOOM = 14;
const ACROSS = flag('across', 20); // real metres to one of the level's, on the map
const UP = ACROSS * 0.75;          // and upwards: the ground is a third steeper than life
const BASE = 1190;                 // the real height (m) of the level's y = 0, at the walk's end
const CELL = 1.5;                  // level metres between the grid's heights (the real data is 30 m a sample: 1.5 m here)
const MARGIN = 30;                 // level metres of ground kept round the route's box
const NEAR = 25, FAR = 40;         // a stretch's own scale to the side holds within NEAR m of the path and is gone by FAR
const FLOOR = -20;                 // the grid goes no lower (m): everything under the cloud deck is out of sight
const SMOOTH_H = 30;               // real metres: the heights along the path are smoothed over this (the grid is 30 m a sample)
// The heights are 30 m a sample, too coarse for a crest a few metres wide: along the knife edge they read
// tens of metres low and get its short climbs backwards. Where mappers have counted a flight's steps and
// said which way it climbs, that is believed instead: a step is RISER m, and the path is the grid's height
// plus a correction that makes every counted flight come out right, changes as little as it can between
// them and fades over FADE m of path. The two summits are pinned to their surveyed heights.
const RISER = 0.17;
const FADE = 300;
const SMOOTH_XZ = 0.7;             // level metres: bends smaller than this are ironed out (a hairpin 10 m across is half a metre here)
const TUNNEL_MIN = 8;              // level metres a tunnel should run, if a scale of no less than TUNNEL_SCALE gets it there
const TUNNEL_SCALE = 10;
// Places that matter more than their size get scales of their own, between two real points on the path
// (OSM way ids: the first and the last of the stretch): `along` the path, to `side` of it, and `up`.
const STRETCHES = [
  // the climb up to the Ninho da Manta, drawn as steep as the Stairway, so what the steeper scale adds
  // going up it takes off coming down and the rest of the walk stays where the map has it
  { id: 'nest', from: 484033309, to: 1309508644, along: 6, side: 6, up: 3 },
  // the knife edge from the Ninho da Manta to the head of the stairs
  { id: 'crest', from: 1309508645, to: 1309508645, along: 8, side: 6, up: 3 },
  // the Stairway to Heaven: 164 steps straight down the crest towards Pedra Rija, 40 m long on the map
  { id: 'stairway', from: 1309508646, to: 1309508646, along: 1.1, side: 6, up: 3 },
];
// Real places, by their OSM names (the first that is found), for the level's signs and viewpoints.
const PLACES = {
  areeiro: [['Arieiro', 'natural', 'peak']],
  dome: [['Antena Radar 4', 'man_made', 'tower']],
  nest: [['Ninho da Manta', 'tourism', 'viewpoint']],
  rija: [['Pedra Rija', 'tourism', 'viewpoint']],
  gato: [['Gato', 'natural', 'peak']],
  torres: [['Torres', 'natural', 'peak']],
  abrigo: [['Casa de Abrigo do Pico Ruivo', 'building', 'house'], ['Casa de Abrigo - Pico Ruivo']],
  ruivo: [['Ruivo', 'natural', 'peak']],
};

// ---------------------------------------------------------------- fetching
const AGENT = { 'User-Agent': 'ridge-bake/1.0' };
async function fetched(name, url, body) {
  const file = join(RAW, name);
  if (existsSync(file)) return readFileSync(file);
  mkdirSync(RAW, { recursive: true });
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(url, body ? { method: 'POST', headers: { ...AGENT, 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'data=' + encodeURIComponent(body) } : { headers: AGENT });
    if (res.ok) {
      const buf = Buffer.from(await res.arrayBuffer());
      writeFileSync(file, buf);
      console.log(`fetched ${name} (${buf.length} bytes)`);
      return buf;
    }
    if (attempt === 4) throw new Error(`${url}: ${res.status} ${res.statusText}`);
    await new Promise((r) => setTimeout(r, 6000 * attempt)); // (Overpass is often busy)
  }
}
const OVERPASS = 'https://overpass-api.de/api/interpreter';

// ----------------------------------------------------------------- a PNG
/** An 8-bit RGB or RGBA PNG as { w, h, ch, px }. */
function decodePng(buf) {
  let at = 8, w = 0, h = 0, ch = 0;
  const idat = [];
  while (at < buf.length) {
    const len = buf.readUInt32BE(at), type = buf.toString('latin1', at + 4, at + 8), data = buf.subarray(at + 8, at + 8 + len);
    if (type === 'IHDR') {
      w = data.readUInt32BE(0); h = data.readUInt32BE(4);
      if (data[8] !== 8 || (data[9] !== 2 && data[9] !== 6) || data[12] !== 0) throw new Error(`a PNG this can't read (depth ${data[8]}, colour ${data[9]}, interlace ${data[12]})`);
      ch = data[9] === 2 ? 3 : 4;
    } else if (type === 'IDAT') idat.push(data);
    at += 12 + len;
  }
  const raw = inflateSync(Buffer.concat(idat)), row = w * ch, px = new Uint8Array(h * row);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (row + 1)], src = y * (row + 1) + 1, dst = y * row;
    for (let i = 0; i < row; i++) {
      const a = i >= ch ? px[dst + i - ch] : 0, b = y ? px[dst - row + i] : 0, c = y && i >= ch ? px[dst - row + i - ch] : 0;
      let v = raw[src + i];
      if (f === 1) v += a;
      else if (f === 2) v += b;
      else if (f === 3) v += (a + b) >> 1;
      else if (f === 4) { const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      px[dst + i] = v;
    }
  }
  return { w, h, ch, px };
}

// ------------------------------------------------------------- the heights
const N = 2 ** ZOOM;
const pixelX = (lon) => ((lon + 180) / 360) * N * 256;
const pixelY = (lat) => ((1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) / 2) * N * 256;
const tiles = new Map();
async function loadTiles(box) {
  const x0 = Math.floor(pixelX(box.w) / 256), x1 = Math.floor(pixelX(box.e) / 256), y0 = Math.floor(pixelY(box.n) / 256), y1 = Math.floor(pixelY(box.s) / 256);
  for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) {
    tiles.set(`${x}/${y}`, decodePng(await fetched(`${ZOOM}-${x}-${y}.png`, `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${ZOOM}/${x}/${y}.png`)));
  }
  return (x1 - x0 + 1) * (y1 - y0 + 1);
}
function pixelHeight(px, py) {
  const T = tiles.get(`${Math.floor(px / 256)}/${Math.floor(py / 256)}`);
  if (!T) throw new Error(`no tile for pixel ${px}, ${py}: the box of tiles is too small`);
  const i = ((py & 255) * T.w + (px & 255)) * T.ch;
  return T.px[i] * 256 + T.px[i + 1] + T.px[i + 2] / 256 - 32768;
}
/** The real ground's height (m) at a latitude and longitude, between the four pixels round it. */
function heightAt(lat, lon) {
  const x = pixelX(lon) - 0.5, y = pixelY(lat) - 0.5, ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
  return (pixelHeight(ix, iy) * (1 - fx) + pixelHeight(ix + 1, iy) * fx) * (1 - fy) + (pixelHeight(ix, iy + 1) * (1 - fx) + pixelHeight(ix + 1, iy + 1) * fx) * fy;
}

// ------------------------------------------------------------ the route
const EARTH = 6371008.8, RAD = Math.PI / 180;
const metres = (a, b) => Math.hypot((a.lon - b.lon) * Math.cos(a.lat * RAD), a.lat - b.lat) * RAD * EARTH;

/** The relation's ways chained end to end into one line of { lat, lon, way, kind, rail, count }, from `start`. */
function chain(rel, ways, start) {
  const left = rel.members.filter((m) => m.type === 'way').map((m) => ways.get(m.ref));
  const ends = (w) => [w.geometry[0], w.geometry[w.geometry.length - 1]];
  let best = null;
  for (const w of left) for (const [k, e] of ends(w).entries()) { const d = metres(e, start); if (!best || d < best.d) best = { w, k, d }; }
  const line = [], used = [];
  let cur = null;
  for (let pick = best; pick; ) {
    const { w, k } = pick, g = k ? [...w.geometry].reverse() : w.geometry, t = w.tags || {};
    const kind = t.tunnel === 'yes' ? 'tunnel' : t.highway === 'steps' ? 'steps' : 'path';
    for (const [i, p] of g.entries()) if (i || !line.length) line.push({ lat: p.lat, lon: p.lon });
    // (a point belongs to the way that leaves it)
    for (let i = line.length - g.length; i < line.length - 1; i++) Object.assign(line[i], { way: w.id, kind, rail: t.handrail === 'yes', count: Number(t.step_count) || 0, len: 0 });
    used.push(w.id);
    left.splice(left.indexOf(w), 1);
    cur = g[g.length - 1];
    pick = null;
    for (const n of left) for (const [j, e] of ends(n).entries()) if (!pick && metres(e, cur) < 1) pick = { w: n, k: j }; // (the relation's own order breaks a tie)
  }
  Object.assign(line[line.length - 1], { ...line[line.length - 2], end: true });
  return { line, used, left: left.map((w) => w.id) };
}

const gauss = (x, s) => Math.exp(-(x * x) / (2 * s * s));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth01 = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
/** `key` of each point averaged over its neighbours along `along`, a bell of width `sigma`; the two ends stay put. */
function smoothed(pts, key, along, sigma) {
  const out = new Float64Array(pts.length);
  for (let i = 0, lo = 0; i < pts.length; i++) {
    // (near an end the bell narrows to what fits, so the ends don't move)
    const s = Math.max(1e-6, Math.min(sigma[i] ?? sigma, (pts[i][along] - pts[0][along]) / 2, (pts[pts.length - 1][along] - pts[i][along]) / 2));
    while (pts[i][along] - pts[lo][along] > 3 * s) lo++;
    let sum = 0, w = 0;
    for (let j = lo; j < pts.length && pts[j][along] - pts[i][along] <= 3 * s; j++) { const g = gauss(pts[j][along] - pts[i][along], s); sum += pts[j][key] * g; w += g; }
    out[i] = sum / w;
  }
  return out;
}

// --------------------------------------------------------------------- bake
const route = JSON.parse(await fetched('route.json', OVERPASS, `[out:json][timeout:60];relation(${RELATION});out body;way(r);out tags geom;`));
const rel = route.elements.find((e) => e.type === 'relation');
if (!/PR ?1\b/.test(rel?.tags?.ref || '') || rel.tags.route !== 'hiking' || !/Areeiro/.test(rel.tags.name)) throw new Error(`relation ${RELATION} is not PR1: ${JSON.stringify(rel?.tags)}`);
const ways = new Map(route.elements.filter((e) => e.type === 'way').map((w) => [w.id, w]));
const all = [...ways.values()].flatMap((w) => w.geometry);
const box = { s: Math.min(...all.map((p) => p.lat)), n: Math.max(...all.map((p) => p.lat)), w: Math.min(...all.map((p) => p.lon)), e: Math.max(...all.map((p) => p.lon)) };
const pad = 0.012; // (about 1.2 km: the mountains either side)
const placesRaw = JSON.parse(await fetched('places.json', OVERPASS, `[out:json][timeout:60];(node[name](${box.s - pad},${box.w - pad},${box.n + pad},${box.e + pad});way[name][building](${box.s - pad},${box.w - pad},${box.n + pad},${box.e + pad}););out center tags;`));
const nTiles = await loadTiles({ s: box.s - pad * 1.6, n: box.n + pad * 1.6, w: box.w - pad * 2, e: box.e + pad * 2 });

const found = {};
for (const [key, tries] of Object.entries(PLACES)) {
  for (const [name, k, v] of tries) {
    const e = placesRaw.elements.find((q) => q.tags.name === name && (!k || q.tags[k] === v));
    if (e && !found[key]) found[key] = { lat: e.lat ?? e.center.lat, lon: e.lon ?? e.center.lon, name: e.tags.name, ele: Number(e.tags.ele) || null };
  }
  if (!found[key]) throw new Error(`OpenStreetMap has no "${tries[0][0]}" near the route any more: look in tools/ridge-raw/places.json and update PLACES`);
}

const { line, used, left } = chain(rel, ways, found.areeiro);
if (metres(line[line.length - 1], found.ruivo) > 60) throw new Error(`the chained route ends ${metres(line[line.length - 1], found.ruivo).toFixed(0)} m from Pico Ruivo (it should end on it)`);

// to metres: flat about the route's middle, x east and z south, turned so that the walk runs north (Areeiro at the south end)
const lat0 = (box.s + box.n) / 2, lon0 = (box.w + box.e) / 2;
const flat = (p) => ({ x: (p.lon - lon0) * RAD * EARTH * Math.cos(lat0 * RAD), z: -(p.lat - lat0) * RAD * EARTH });
const A = flat(line[0]), B = flat(line[line.length - 1]);
const turn = Math.atan2(B.x - A.x, -(B.z - A.z)); // the walk's bearing; turning by it puts Ruivo due north of Areeiro
const cosT = Math.cos(turn), sinT = Math.sin(turn);
const real = (p) => { const f = flat(p); return { rx: f.x * cosT + f.z * sinT, rz: -f.x * sinT + f.z * cosT }; };
const latLon = (rx, rz) => { const x = rx * cosT - rz * sinT, z = rx * sinT + rz * cosT; return [lat0 - z / (RAD * EARTH), lon0 + x / (RAD * EARTH * Math.cos(lat0 * RAD))]; };
const realHeight = (rx, rz) => heightAt(...latLon(rx, rz));

// the real path every 2 m, with its heights
const STEP = 2;
const dense = [];
let km = 0;
for (let i = 0; i < line.length - 1; i++) {
  const a = { ...line[i], ...real(line[i]) }, b = real(line[i + 1]), len = Math.hypot(b.rx - a.rx, b.rz - a.rz), n = Math.max(1, Math.round(len / STEP));
  for (let k = 0; k < n; k++) dense.push({ rx: lerp(a.rx, b.rx, k / n), rz: lerp(a.rz, b.rz, k / n), d: km + (len * k) / n, way: a.way, kind: a.kind, rail: a.rail, count: a.count });
  km += len;
}
{ const e = line[line.length - 1]; dense.push({ ...real(e), d: km, way: e.way, kind: e.kind, rail: e.rail, count: e.count }); }
/** Each tunnel on the path, as [first, last] of its points. */
function tunnelRuns() {
  const out = [];
  for (let i = 0; i < dense.length; i++) {
    if (dense[i].kind !== 'tunnel') continue;
    let j = i;
    while (j < dense.length - 1 && dense[j].kind === 'tunnel') j++;
    out.push([i, j]);
    i = j;
  }
  return out;
}
const wayLen = new Map();
for (let i = 1; i < dense.length; i++) wayLen.set(dense[i - 1].way, (wayLen.get(dense[i - 1].way) || 0) + dense[i].d - dense[i - 1].d);
for (const p of dense) p.dem = realHeight(p.rx, p.rz);
// what the grid says is under the path (in a tunnel: the mountain over it)
{ const v = smoothed(dense, 'dem', 'd', SMOOTH_H); dense.forEach((p, i) => { p.under = v[i]; }); }
// the path's own height: the lie of the land from the grid, the steps from the mappers
const counted = (p) => p.kind === 'steps' && p.count > 0 && /^(up|down)$/.test(ways.get(p.way).tags.incline);
{
  const n = dense.length, base = dense.map((p) => p.under);
  for (const [i, j] of tunnelRuns()) for (let k = i; k <= j; k++) base[k] = lerp(dense[i].under, dense[j].under, (k - i) / (j - i)); // (a tunnel runs straight from mouth to mouth)
  // least squares, one unknown a point (the correction e): each step of the path wants e to stay as it
  // is, a counted flight wants its own rise very much more, every point wants e small (a little), and the
  // two summits want their surveyed heights. That is three numbers a row: solved by elimination.
  const lo = new Float64Array(n), di = new Float64Array(n), up = new Float64Array(n), rhs = new Float64Array(n);
  const pull = (STEP / FADE) ** 2;
  for (let i = 0; i < n; i++) di[i] = pull;
  for (let i = 0; i < n - 1; i++) {
    const a = dense[i], flight = counted(a), w = flight ? 200 : 1;
    const rise = flight ? ((ways.get(a.way).tags.incline === 'up' ? 1 : -1) * a.count * RISER * (dense[i + 1].d - a.d)) / wayLen.get(a.way) : 0;
    const g = flight ? rise - (base[i + 1] - base[i]) : 0;
    di[i] += w; di[i + 1] += w; up[i] -= w; lo[i + 1] -= w; rhs[i] -= w * g; rhs[i + 1] += w * g;
  }
  for (const [i, ele] of [[0, found.areeiro.ele], [n - 1, found.ruivo.ele]]) if (ele) { di[i] += 1e6; rhs[i] += 1e6 * (ele - base[i]); }
  for (let i = 1; i < n; i++) { const m = lo[i] / di[i - 1]; di[i] -= m * up[i - 1]; rhs[i] -= m * rhs[i - 1]; }
  const e = new Float64Array(n);
  e[n - 1] = rhs[n - 1] / di[n - 1];
  for (let i = n - 2; i >= 0; i--) e[i] = (rhs[i] - up[i] * e[i + 1]) / di[i];
  dense.forEach((p, i) => { p.h = base[i] + e[i]; });
  const v = smoothed(dense, 'h', 'd', 6); // (so the foot and the head of a flight are not a crease)
  dense.forEach((p, i) => { p.h = v[i]; });
  for (const [i, j] of tunnelRuns()) for (let k = i; k <= j; k++) dense[k].h = lerp(dense[i].h, dense[j].h, (k - i) / (j - i));
  // `lift`: how far the path stands above what the grid says is there. The ground round it is lifted the same.
  for (const p of dense) p.lift = p.h - p.under;
  for (const [i, j] of tunnelRuns()) for (let k = i; k <= j; k++) dense[k].lift = lerp(dense[i].lift, dense[j].lift, (k - i) / (j - i));
}

// each point's own scales: the map's, a stretch's, or a short tunnel's
const stretches = [];
for (const S of STRETCHES) {
  const i0 = dense.findIndex((p) => p.way === S.from), i1 = Math.min(dense.length - 1, dense.findLastIndex((p) => p.way === S.to) + 1);
  if (i0 < 0 || i1 <= i0) throw new Error(`stretch ${S.id}: ways ${S.from} to ${S.to} are not on the route, in that order`);
  stretches.push({ id: S.id, i0, i1, along: S.along, side: S.side, up: S.up });
}
for (const [n, [i, j]] of tunnelRuns().entries()) {
  // (a tunnel is drawn longer, and nothing else: the mountain over it keeps the map's scale)
  const len = dense[j].d - dense[i].d, along = Math.max(TUNNEL_SCALE, Math.min(ACROSS, len / TUNNEL_MIN));
  if (along < ACROSS) stretches.push({ id: `tunnel${n + 1}`, i0: i, i1: j, along, side: ACROSS, up: UP });
}
for (const p of dense) { p.along = ACROSS; p.side = ACROSS; p.up = UP; }
for (const S of stretches) for (let i = S.i0; i < S.i1; i++) Object.assign(dense[i], { along: S.along, side: S.side, up: S.up });
// (a scale eases into the next over a few real metres, so the path has no kink where a stretch begins)
for (const key of ['along', 'side', 'up']) { const v = smoothed(dense, key, 'd', 2.5); dense.forEach((p, i) => { p[key] = v[i]; }); }

// laid out again at those scales, from the real headings: a stretch is drawn larger and everything after it moves along
dense[0].x = 0; dense[0].z = 0; dense[0].s = 0; dense[0].y = 0;
for (let i = 1; i < dense.length; i++) {
  const a = dense[i - 1], b = dense[i], k = (a.along + b.along) / 2;
  b.x = a.x + (b.rx - a.rx) / k; b.z = a.z + (b.rz - a.rz) / k; b.s = a.s + Math.hypot(b.rx - a.rx, b.rz - a.rz) / k;
  b.y = a.y + (b.h - a.h) / ((a.up + b.up) / 2);
}
// (the far end is the plain map: Pico Ruivo stands at its true height, and what a stretch adds is added behind it)
{ const lift = (dense[dense.length - 1].h - BASE) / UP - dense[dense.length - 1].y; for (const p of dense) p.y += lift; }
for (const key of ['x', 'z', 'rx', 'rz']) { const v = smoothed(dense, key, 's', SMOOTH_XZ); dense.forEach((p, i) => { p[key] = v[i]; }); }

// one point for every metre of the smoothed path
let walked = 0;
dense[0].t = 0;
for (let i = 1; i < dense.length; i++) { walked += Math.hypot(dense[i].x - dense[i - 1].x, dense[i].z - dense[i - 1].z, 0); dense[i].t = walked; }
const count = Math.round(walked), pts = [];
for (let n = 0, i = 0; n <= count; n++) {
  const t = (n / count) * walked;
  while (i < dense.length - 2 && dense[i + 1].t < t) i++;
  const a = dense[i], b = dense[i + 1], f = b.t > a.t ? (t - a.t) / (b.t - a.t) : 0, near = f < 0.5 ? a : b;
  pts.push({ x: lerp(a.x, b.x, f), y: lerp(a.y, b.y, f), z: lerp(a.z, b.z, f), rx: lerp(a.rx, b.rx, f), rz: lerp(a.rz, b.rz, f), d: lerp(a.d, b.d, f), h: lerp(a.h, b.h, f), lift: lerp(a.lift, b.lift, f), side: lerp(a.side, b.side, f), up: lerp(a.up, b.up, f), kind: near.kind, way: near.way, rail: near.rail, i });
}
// centred: the level's origin is the middle of the route's box
{
  const cx = (Math.min(...pts.map((p) => p.x)) + Math.max(...pts.map((p) => p.x))) / 2, cz = (Math.min(...pts.map((p) => p.z)) + Math.max(...pts.map((p) => p.z))) / 2;
  for (const p of [...pts, ...dense]) { p.x -= cx; p.z -= cz; }
}

// ---------------------------------------------------------------- the ground
/**
 * The level's ground at a point of the level. Every point of the path says where that is
 * in the real world (its own real point, and the offset from it at its own scale: a
 * stretch's near the path, the map's far from it) and how high the real ground there
 * stands in the level (at its own scale upwards: beside a stretch that is steeper than
 * the map the valleys are deeper all the way down, which the cloud hides, but ground that
 * stands over the path goes back to the map's scale far from it, or a knoll beside the
 * Stairway would outgrow Pico Ruivo),
 * and the nearest points of the path are believed most. Away from a stretch they all
 * agree, which is the plain map.
 */
function levelGround(x, z) {
  let sw = 0, srx = 0, srz = 0;
  const said = [];
  for (const p of pts) {
    const dx = x - p.x, dz = z - p.z, d2 = dx * dx + dz * dz, w = 1 / (d2 + 0.5) ** 3, far = smooth01((Math.sqrt(d2) - NEAR) / (FAR - NEAR)), k = lerp(p.side, ACROSS, far);
    srx += (p.rx + dx * k) * w; srz += (p.rz + dz * k) * w; sw += w;
    said.push(w, p.y, p.h - p.lift, p.up, lerp(p.up, UP, far));
  }
  const h = realHeight(srx / sw, srz / sw);
  let y = 0;
  for (let i = 0; i < said.length; i += 5) { const over = h - said[i + 2]; y += (said[i] / sw) * (said[i + 1] + over / said[over > 0 ? i + 4 : i + 3]); }
  return y;
}
/** Where a real place stands in the level: the path's nearest points place it, as above the other way round. */
function toLevel(rx, rz, h) {
  let sw = 0, sx = 0, sz = 0, sy = 0, best = null;
  for (const [n, p] of pts.entries()) {
    const dx = rx - p.rx, dz = rz - p.rz, d2 = (dx * dx + dz * dz) / (ACROSS * ACROSS), w = 1 / (d2 + 0.5) ** 3;
    const far = smooth01((Math.sqrt(d2) - NEAR) / (FAR - NEAR)), k = lerp(p.side, ACROSS, far);
    sx += (p.x + dx / k) * w; sz += (p.z + dz / k) * w; sy += (p.y + (h + p.lift - p.h) / (h + p.lift > p.h ? lerp(p.up, UP, far) : p.up)) * w; sw += w;
    if (!best || d2 < best.d2) best = { n, d2 };
  }
  return { x: sx / sw, y: sy / sw, z: sz / sw, at: best.n, off: Math.hypot(sx / sw - pts[best.n].x, sz / sw - pts[best.n].z) };
}

const x0 = Math.floor(Math.min(...pts.map((p) => p.x)) - MARGIN), z0 = Math.floor(Math.min(...pts.map((p) => p.z)) - MARGIN);
const nx = Math.ceil((Math.max(...pts.map((p) => p.x)) + MARGIN - x0) / CELL) + 1, nz = Math.ceil((Math.max(...pts.map((p) => p.z)) + MARGIN - z0) / CELL) + 1;
const cells = new Int16Array(nx * nz);
let lowest = Infinity, highest = -Infinity;
for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
  const y = Math.max(FLOOR, levelGround(x0 + i * CELL, z0 + j * CELL));
  lowest = Math.min(lowest, y); highest = Math.max(highest, y);
  cells[j * nx + i] = Math.max(-32768, Math.min(32767, Math.round(y * 100)));
}

// ------------------------------------------------------------- what's on it
/** Runs of the path of one kind, as [from, to] in metres of the level's path (+ what `more` adds). */
function runs(test, more = () => []) {
  const out = [];
  for (let n = 0; n < pts.length; n++) {
    if (!test(pts[n])) continue;
    let m = n;
    while (m < pts.length - 1 && test(pts[m + 1]) && pts[m + 1].way === pts[n].way) m++;
    out.push([n, Math.min(pts.length - 1, m + 1), ...more(pts[n], n, m)]);
    n = m;
  }
  return out;
}
const stepCount = new Map([...ways.values()].map((w) => [w.id, Number(w.tags?.step_count) || 0]));
const merged = (list) => list.reduce((out, r) => { const last = out[out.length - 1]; if (last && r[0] <= last[1] && r[3] === last[3]) { last[1] = r[1]; last[2] += r[2]; } else out.push([...r]); return out; }, []);
// stairs: [from, to, the real steps counted there (0: nobody has), 1 with a handrail]
const stairs = merged(runs((p) => p.kind === 'steps', (p) => [stepCount.get(p.way), p.rail ? 1 : 0]));
// tunnels: [from, to, real metres]
const tunnels = runs((p) => p.kind === 'tunnel', (p) => [Math.round(wayLen.get(p.way))]);
const atDense = (i) => pts.reduce((best, p, n) => (Math.abs(p.i - i) < Math.abs(pts[best].i - i) ? n : best), 0);
const stretchOut = stretches.map((S) => ({ id: S.id, from: atDense(S.i0), to: atDense(S.i1), along: +S.along.toFixed(2), side: S.side, up: S.up, real: Math.round(dense[S.i1].d - dense[S.i0].d) }));
const places = {};
for (const [key, P] of Object.entries(found)) {
  const r = real(P), h = realHeight(r.rx, r.rz), L = toLevel(r.rx, r.rz, h);
  places[key] = { name: P.name, x: +L.x.toFixed(2), y: +L.y.toFixed(2), z: +L.z.toFixed(2), at: L.at, off: +L.off.toFixed(1), real: Math.round(P.ele || h + pts[L.at].lift) };
}
const low = pts.reduce((best, p, n) => (p.h < pts[best].h ? n : best), 0);
places.saddle = { name: 'the lowest point', x: +pts[low].x.toFixed(2), y: +pts[low].y.toFixed(2), z: +pts[low].z.toFixed(2), at: low, off: 0, real: Math.round(pts[low].h) };

// ---------------------------------------------------------------- the report
if (args.includes('--ways')) {
  // way by way: what the heights say against what the mappers tagged, and the ground 40 m either side
  for (const id of used) {
    const run = dense.filter((p) => p.way === id), a = run[0], b = dense[Math.min(dense.length - 1, dense.indexOf(run[run.length - 1]) + 1)], t = ways.get(id).tags || {};
    const m = run[run.length >> 1], n = dense[Math.min(dense.length - 1, dense.indexOf(m) + 1)], l = Math.hypot(n.rx - m.rx, n.rz - m.rz) || 1, sx = -(n.rz - m.rz) / l, sz = (n.rx - m.rx) / l;
    const side = (k) => Math.round(realHeight(m.rx + sx * k, m.rz + sz * k) - m.dem);
    const sign = (v) => `${v > 0 ? '+' : ''}${Math.round(v)}`;
    console.log(`${String(id).padEnd(11)} ${a.kind.padEnd(6)} ${String(Math.round(b.d - a.d)).padStart(4)} m at ${(a.d / 1000).toFixed(2)} km  grid ${Math.round(a.dem)} ${sign(b.dem - a.dem).padStart(4)}  path ${Math.round(a.h)} ${sign(b.h - a.h).padStart(4)}  tagged ${t.incline || '-'} ${t.step_count || ''}  sides ${side(-80)} ${side(-40)} | ${side(40)} ${side(80)}`);
  }
}
const fmt = (v, n = 1) => v.toFixed(n);
console.log(`\nPR1, ${rel.tags.name}: ${used.length} ways chained${left.length ? `, ${left.length} left over (${left.join(', ')})` : ''}; ${nTiles} tiles at zoom ${ZOOM}`);
console.log(`real: ${fmt(km / 1000, 2)} km of path, ${fmt(Math.hypot(B.x - A.x, B.z - A.z) / 1000, 2)} km end to end, bearing ${fmt((turn / RAD + 360) % 360, 0)}°; heights ${fmt(Math.min(...pts.map((p) => p.h)), 0)} to ${fmt(Math.max(...pts.map((p) => p.h)), 0)} m on the path`);
console.log(`level: 1:${ACROSS} across, 1:${UP} up; ${count} m of path (${fmt(count / 4.3, 0)} s at a walk of 4.3 m/s, before stairs and stops); grid ${nx} × ${nz} cells, ground ${fmt(lowest, 0)} to ${fmt(highest, 0)} m`);
for (const S of stretchOut) console.log(`  stretch ${S.id.padEnd(8)}: ${String(S.real).padStart(3)} m real at 1:${S.along} along, 1:${S.side} to the side, 1:${S.up} up = ${S.to - S.from} m of path (${S.from} to ${S.to}), from ${fmt(pts[S.from].y)} m high to ${fmt(pts[S.to].y)}`);
for (const [key, P] of Object.entries(places)) console.log(`  ${key.padEnd(8)} ${P.name.padEnd(30)} ${String(P.real).padStart(5)} m real  level ${fmt(P.x).padStart(6)}, ${fmt(P.y).padStart(5)}, ${fmt(P.z).padStart(6)}  ${fmt(P.off)} m from the path at ${P.at} m`);
console.log(`  stairs: ${stairs.length} flights, ${stairs.reduce((n, r) => n + r[1] - r[0], 0)} m of path; tunnels: ${tunnels.map((t) => `${t[1] - t[0]} m (${t[2]} m real)`).join(', ')}`);
// the profile: height against distance, so anyone can see at a glance that it's PR1
{
  const stair = stretches.find((S) => S.id === 'stairway'), W = 100, H = 16, lo = Math.min(...pts.map((p) => p.y)), hi = Math.max(...pts.map((p) => p.y)), rows = Array.from({ length: H }, () => Array(W).fill(' '));
  for (let c = 0; c < W; c++) {
    const p = pts[Math.round((c / (W - 1)) * (pts.length - 1))], r = Math.round(((p.y - lo) / (hi - lo)) * (H - 1));
    for (let k = 0; k <= r; k++) rows[H - 1 - k][c] = k === r ? (p.kind === 'tunnel' ? '=' : p.i >= stair.i0 && p.i < stair.i1 ? '*' : p.kind === 'steps' ? '#' : '▄') : '·';
  }
  console.log(`\n${fmt(hi, 0).padStart(4)} m`);
  for (const r of rows) console.log('      ' + r.join(''));
  console.log(`${fmt(lo, 0).padStart(4)} m  Pico do Areeiro${' '.repeat(W - 27)}Pico Ruivo   (# stairs, = tunnel, * the Stairway to Heaven)\n`);
}

// ------------------------------------------------------------------- write
const r2 = (v) => +v.toFixed(2);
const bytes = Buffer.from(cells.buffer).toString('base64');
const js = `// GENERATED by tools/bake-ridge.mjs. Never edit by hand: change the bake and run it again.
//
// The ridge walk's data (docs/shipped-plans.md, "The ridge walk"): the real PR1,
// Vereda do Areeiro, on Madeira, from Pico do Areeiro to Pico Ruivo, at the
// game's scale. Pure data: no three.js, no DOM.
//
// The path: © OpenStreetMap contributors, ODbL (https://www.openstreetmap.org/copyright),
//   relation ${RELATION}, "${rel.tags.name}".
// The heights: Terrain Tiles (Mapzen, on AWS Open Data), whose sources here are SRTM,
//   courtesy of the U.S. Geological Survey, and EU-DEM, produced using Copernicus data
//   and information funded by the European Union
//   (https://github.com/tilezen/joerd/blob/master/docs/attribution.md).
//
// x is east and z south after a turn of \`turn\` radians that puts Pico Ruivo due
// north of Pico do Areeiro; y is up, in the level's metres. Distances "along"
// are metres of the level's path from Pico do Areeiro: route[n] is n m along.
export const RIDGE = {
  relation: ${RELATION},
  across: ${ACROSS}, // real metres to one of the level's, on the map
  up: ${UP}, // and upwards
  base: ${BASE}, // the real height of y = 0 at Pico Ruivo's end (a stretch that is steeper than the map moves what comes before it)
  turn: ${turn.toFixed(5)},
  realLength: ${Math.round(km)}, // real metres of path
  length: ${count}, // the level's
  // every metre of the path: [x, y, z, real metres along, real height]. The real height is the 30 m grid's lie of
  // the land with the mappers' counted steps on it, pinned to the two summits' surveyed heights (see the bake).
  route: [${pts.map((p) => `[${r2(p.x)},${r2(p.y)},${r2(p.z)},${Math.round(p.d)},${Math.round(p.h)}]`).join(',')}],
  // flights of stairs on the real path: [from, to, the steps counted there (0: not counted), 1 with a handrail]
  stairs: ${JSON.stringify(stairs)},
  // the real tunnels: [from, to, real metres]
  tunnels: ${JSON.stringify(tunnels)},
  // places drawn larger than the map: { id, from, to, real metres to one of the level's along the path, to the side of it and up, real metres of path }
  stretches: ${JSON.stringify(stretchOut)},
  // real places, where the level has them: \`at\` is the nearest metre of the path, \`off\` how far from it, \`real\` its height
  places: ${JSON.stringify(places, null, 1).replace(/\n\s*/g, ' ').replace(/ \{ /g, '\n    { ').replace(/^\{/, '{').replace(/\n {4}\{ "name"/g, ' { "name"').replace(/, "(\w+)": \{ "name"/g, ',\n    "$1": { "name"').replace(/^\{ "/, '{\n    "').replace(/ \}$/, ',\n  }')},
  // the ground: heights in centimetres, little-endian Int16 in base64, row by row from the north-west corner (z0, x0)
  grid: { x0: ${x0}, z0: ${z0}, nx: ${nx}, nz: ${nz}, cell: ${CELL}, heights: '${bytes}' },
};
`;
if (args.includes('--dry')) console.log(`(dry run: ${js.length} bytes not written)`);
else { writeFileSync(OUT, js); console.log(`wrote ${OUT.slice(ROOT.length + 1)} (${(js.length / 1024).toFixed(1)} KB)`); }
