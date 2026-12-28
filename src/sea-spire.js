// Frostspire, as seen from the sea. Journal VI's clue: "an icy spire at the
// far north, the very top of the chart". The island itself is a tall cone
// (world.js). This is the spire, built by hand over that cone: a great needle
// of ice over dark rock, leaning a little out of true; the Tooth, a lesser
// shard beside it; smaller shards round its foot; and a glacier that runs
// from the spire's foot down the flank to an ice cliff at the sea.
//
// Built to read from far off, like the Elder Tree: a banner of blown snow
// streams off the tip, the ice glints, a ring of cloud turns slowly round the
// spire, and every so often a piece of the ice cliff falls into the sea. At
// night the aurora hangs over it: curtains of green light edged with violet,
// the brightest thing in the far north.
//
// Sea view only. The walkable spire is built with its own level
// (ashore/frostspire.js). Authored in spire space: the island's centre at the
// origin, sea level at y = 0, the glacier running down the flank along -z.
// `ground(x, z)` is the island's terrain as drawn; `peak` its height at the
// middle.
import * as THREE from 'three';
import { part, merge, propMaterial, jitter } from './props.js';
import { toonGradient, toonMaterial, outlineMaterial, glowBoost } from './toon.js';
import { mulberry32, noise2, hash2, smoothstep, lerp, clamp, TAU } from './util.js';
import { dress, paints } from './dress.js';

/** The shape the world's placement, the gallery and the chart agree on. */
export const SPIRE_SEA = {
  skirtR: 80, height: 135, lean: 16,        // where the spire meets the cone, how far its tip stands over the island's peak, how far it leans (+x)
  toothA: Math.PI * 0.86, toothR: 66, tooth: 92,   // the Tooth: its bearing and distance from the middle, its height over the ground it stands on
  glacier: { from: 60, w0: 13, w1: 30 },    // the glacier: where it leaves the spire, its half-width there and at the sea
};
const S = SPIRE_SEA;

const C = {
  rock: '#55627a', rockDark: '#3f4a5e', ice: '#cfeaf7', iceBlue: '#8fc4e2', deep: '#5d9cc4', snow: '#f6faff', snowShade: '#d5e2f0',
  glacier: '#bfe3f2', crevasse: '#6aa9cc', cloud: '#eef1f4', spray: '#ffffff',
};
// what the spire and the glacier are made of (dress.js); the cloud, the blown snow and the spray are as plain as they were
const MADE = paints({ stone: [C.rock, C.rockDark], ice: [C.ice, C.iceBlue, C.deep, C.glacier, C.crevasse], snow: [C.snow, C.snowShade] });
const ROCK = new THREE.Color(C.rock), ROCKD = new THREE.Color(C.rockDark), ICE = new THREE.Color(C.ice), BLUE = new THREE.Color(C.iceBlue), DEEP = new THREE.Color(C.deep), SNOW = new THREE.Color(C.snow);

/** Colour a geometry a face at a time (so the facets stay crisp): rock low down, ice above it, snow on whatever faces the sky. */
function paint(geo, y0, y1) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  g.computeVertexNormals();
  const p = g.attributes.position, n = g.attributes.normal, col = new Float32Array(p.count * 3), c = new THREE.Color();
  for (let i = 0; i < p.count; i += 3) {
    const x = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, z = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3;
    const t = clamp((y - y0) / (y1 - y0), 0, 1), k = noise2(x * 0.06 + z * 0.04, y * 0.05 + z * 0.05, 5), h = hash2(Math.round(x), Math.round(y + z), 9);
    if (n.getY(i) > 0.5) c.copy(SNOW);
    else if (t < 0.22 + 0.1 * k) c.copy(Math.floor((y + 400 + k * 4) / 9) % 2 ? ROCK : ROCKD).lerp(BLUE, k > 0.45 ? 0.7 : 0);
    else if (t < 0.55) c.copy(h < 0.3 ? ROCK : h < 0.65 ? DEEP : BLUE);
    else c.copy(h < 0.4 ? BLUE : ICE).lerp(SNOW, smoothstep(0.82, 1, t) * 0.8);
    c.multiplyScalar(1 + k * 0.04);
    for (let j = 0; j < 3; j++) { col[(i + j) * 3] = c.r; col[(i + j) * 3 + 1] = c.g; col[(i + j) * 3 + 2] = c.b; }
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  if (g.attributes.uv) g.deleteAttribute('uv');
  return g;
}

/** A faceted needle through rings [t, radius], from height y0 to y1, its top leaning `lean` m along +x. Lower rings keep clear of the ground. */
function needle(rings, sides, y0, y1, lean, seed, ox = 0, oz = 0, ground = null) {
  const pos = [], idx = [];
  rings.forEach(([t, r0], i) => {
    const y = lerp(y0, y1, Math.pow(t, 0.9)), cx = ox + lean * t * t;
    for (let j = 0; j < sides; j++) {
      const a = (j / sides) * TAU + i * 0.33, r = r0 * (1 + 0.2 * (hash2(i, j, seed) - 0.5));
      const x = cx + Math.cos(a) * r, z = oz + Math.sin(a) * r;
      pos.push(x, ground && t < 0.36 ? Math.max(y, ground(x, z) + lerp(-6, 4, smoothstep(0, 0.2, t))) : y, z);
    }
  });
  pos.push(ox + lean, y1, oz);
  const R = rings.length;
  for (let i = 0; i < R - 1; i++) for (let j = 0; j < sides; j++) {
    const a = i * sides + j, b = i * sides + ((j + 1) % sides), c = a + sides, d = b + sides;
    idx.push(a, c, b, b, c, d);
  }
  for (let j = 0; j < sides; j++) idx.push((R - 1) * sides + j, R * sides, (R - 1) * sides + ((j + 1) % sides));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  return paint(g, y0, y1);
}

/** Where the glacier runs: from the spire's foot down the flank (-z) to the sea. Each point { x, z, y, d, w }. */
function glacierPath(ground) {
  const pts = [], G = S.glacier;
  for (let d = G.from; d < 640; d += 7) {
    const x = 16 * Math.sin(d * 0.013 + 0.4) * smoothstep(G.from, G.from + 80, d), z = -d, sea = ground(x, z);
    pts.push({ x, z, y: Math.max(sea, -1), d, w: lerp(G.w0, G.w1, smoothstep(G.from, 300, d)) });
    if (sea < 0.5) break;   // it ends in a cliff at the water
  }
  return pts;
}
/** The glacier's ice: a strip laid on the ground along its path, pale blue, cracked across with crevasses, its edges run down into the snow. */
function glacierGeometry(ground, pts) {
  const COLS = 7, pos = [], idx = [];
  pts.forEach((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    const tl = Math.hypot(b.x - a.x, b.z - a.z) || 1, nx = -(b.z - a.z) / tl, nz = (b.x - a.x) / tl;
    for (let c = 0; c < COLS; c++) {
      const u = (c / (COLS - 1)) * 2 - 1, x = p.x + nx * p.w * u, z = p.z + nz * p.w * u;
      const hi = Math.max(ground(x, z), ground(x + 2.5, z), ground(x - 2.5, z), ground(x, z + 2.5), ground(x, z - 2.5));
      pos.push(x, Math.max(-1, hi) + (Math.abs(u) > 0.9 ? -2.5 : 1.4 + 1.6 * (1 - u * u)), z);
    }
  });
  for (let i = 0; i < pts.length - 1; i++) for (let c = 0; c < COLS - 1; c++) {
    const a = i * COLS + c, b = a + COLS;
    idx.push(a, a + 1, b, a + 1, b + 1, b);
  }
  let g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g = g.toNonIndexed();
  g.computeVertexNormals();
  const p = g.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color();
  for (let i = 0; i < p.count; i += 3) {
    const z = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3, x = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3;
    // crevasses: a dark band across every so often, bowed downhill in the middle
    const band = Math.abs(((z - x * x * 0.012) % 31 + 31) % 31 - 15.5) < 2.2;
    c.set(band ? C.crevasse : noise2(x * 0.05, z * 0.05, 3) > 0.2 ? C.snow : C.glacier);
    for (let j = 0; j < 3; j++) { col[(i + j) * 3] = c.r; col[(i + j) * 3 + 1] = c.g; col[(i + j) * 3 + 2] = c.b; }
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

/** A soft round clump (spherical normals), paler on top: blown snow, spray and cloud. */
function puffGeometry() {
  const lumps = [[0, 0, 0, 1], [0.95, -0.15, 0.2, 0.7], [-0.9, -0.1, -0.15, 0.76], [0.3, 0.5, -0.1, 0.72], [-0.4, 0.4, 0.35, 0.6], [0.2, -0.1, 0.75, 0.62], [-0.2, -0.15, -0.75, 0.6]];
  return merge(lumps.map(([x, y, z, r]) => {
    const g = new THREE.IcosahedronGeometry(r, 1), p = g.attributes.position, n = g.attributes.normal, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { v.set(p.getX(i), p.getY(i), p.getZ(i)).normalize(); n.setXYZ(i, v.x, v.y, v.z); }
    return part(g, '#ffffff', { x, y, z, sy: 0.85, c2: '#c3cfdd', split: 0.36, soft: 0.14 });
  }));
}

const iceOutline = outlineMaterial(0.5);
const BANNER = 11, SPRAY = 5, COLLAR = 5, CALVE = 37, GLINTS = 3, CURTAINS = 3, CSEG = 48;

/**
 * Build the spire. ground(x, z): the island's terrain in spire space; peak:
 * its height at the middle; glowMap: a soft dot. Returns { group, outlines
 * (to hide when far), glacier (its path, for keeping trees off it), mouth
 * (where it meets the sea), tip, update(time, night), dispose() }.
 */
export function buildSeaSpire({ ground, peak = 300, glowMap = null }) {
  const group = new THREE.Group();
  group.name = 'seaSpire';
  const outlines = [], own = [];
  const rng = mulberry32(0x5b1e);
  const y0 = ground(S.skirtR, 0) - 8, yTip = peak + S.height, tip = new THREE.Vector3(S.lean, yTip, 0);

  // ---- the ice and the rock: the spire, the Tooth, the shards round its foot, the ice cliff
  const rock = [needle([[0, S.skirtR], [0.1, 60], [0.2, 47], [0.32, 36], [0.46, 27], [0.6, 19], [0.74, 12.5], [0.86, 7.5], [0.95, 3.4]], 9, y0, yTip, S.lean, 3, 0, 0, ground)];
  const tx = Math.cos(S.toothA) * S.toothR, tz = Math.sin(S.toothA) * S.toothR, tg = ground(tx, tz);
  rock.push(needle([[0, 26], [0.2, 19], [0.45, 13], [0.7, 8], [0.9, 3.2]], 7, tg - 30, tg + S.tooth, -9, 7, tx, tz));
  for (let k = 0; k < 7; k++) {
    const a = S.toothA + 0.9 + (k / 7) * (TAU - 1.8) + (rng() - 0.5) * 0.3, d = 58 + rng() * 26, x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (Math.abs(x) < 34 && z < 0) continue;   // (the glacier's head)
    const h = 26 + rng() * 34, g = ground(x, z);
    rock.push(needle([[0, 9 + rng() * 5], [0.4, 6], [0.8, 2.4]], 6, g - 14, g + h, (rng() - 0.5) * 12, 20 + k, x, z));
  }
  const path = glacierPath(ground), mouth = path[path.length - 1];
  // the ice cliff where the glacier meets the sea: a wall of blocks across its end
  for (let k = -3; k <= 3; k++) {
    const h = 11 + 6 * hash2(k, 1, 4), w = mouth.w / 3.2;
    rock.push(paint(jitter(new THREE.BoxGeometry(w * 1.25, h, 12 + 5 * hash2(k, 2, 4), 2, 2, 1), 1.4, 50 + k).translate(mouth.x + k * w * 0.62, h / 2 - 3, mouth.z + 3 - 3 * hash2(k, 3, 4)), -100, 40));
  }
  const rockGeo = merge(dress(rock, MADE));
  for (const g of rock) g.dispose();
  const [iceGeo] = dress([glacierGeometry(ground, path)], MADE);
  own.push(rockGeo, iceGeo);
  const ink = new THREE.Mesh(rockGeo, iceOutline);
  group.add(new THREE.Mesh(rockGeo, propMaterial), ink, new THREE.Mesh(iceGeo, propMaterial));
  outlines.push(ink);

  // ---- blown snow off the tip, spray where the ice falls in, a ring of cloud round the spire
  const puffGeo = puffGeometry();
  const puffMat = toonMaterial({ vertexColors: true, gradientMap: toonGradient() });
  const puffs = new THREE.InstancedMesh(puffGeo, puffMat, BANNER + SPRAY + COLLAR);
  puffs.frustumCulled = false;
  puffs.userData.unmirrored = true; // (a ring of cloud with nothing under it is only a smear on the water)
  group.add(puffs);
  own.push(puffGeo, puffMat);
  const collar = Array.from({ length: COLLAR }, (_, i) => ({ a: (i / COLLAR) * TAU + rng() * 0.5, R: 125 + rng() * 50, y: peak - 95 + rng() * 40, s: 15 + rng() * 9, w: (0.006 + rng() * 0.005) * (i % 3 ? 1 : -1), k: rng() * TAU }));
  // the piece of the cliff that falls
  const [bergGeo] = dress([jitter(new THREE.IcosahedronGeometry(5, 0), 1.2, 8)], 'ice');
  const bergMat = toonMaterial({ color: C.ice, gradientMap: toonGradient() });
  const berg = new THREE.Mesh(bergGeo, bergMat);
  group.add(berg);
  own.push(bergGeo, bergMat);

  // ---- glints: points of light on the ice that come and go
  const glints = Array.from({ length: GLINTS }, (_, gi) => {
    const pts = [];
    for (let k = 0; k < 6; k++) {
      const t = 0.3 + rng() * 0.62, a = rng() * TAU, r = lerp(36, 3.4, smoothstep(0.32, 0.95, t)) * 1.02;
      pts.push(S.lean * t * t + Math.cos(a) * r, lerp(y0, yTip, Math.pow(t, 0.9)), Math.sin(a) * r);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    const mat = new THREE.PointsMaterial({ size: 16, map: glowMap, color: 0xffffff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true, fog: false });
    const mesh = new THREE.Points(geo, mat);
    group.add(mesh);
    own.push(geo, mat);
    return { mat, phase: gi * 2.1 };
  });

  // ---- the aurora: curtains of light hung over the spire, drawn unlit (dark is clear)
  const auroraMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  own.push(auroraMat);
  const curtains = Array.from({ length: CURTAINS }, (_, ci) => {
    const idx = [];
    for (let i = 0; i < CSEG; i++) for (let r = 0; r < 2; r++) { const a = i * 3 + r, b = a + 3; idx.push(a, b, a + 1, a + 1, b, b + 1); }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array((CSEG + 1) * 9), 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array((CSEG + 1) * 9), 3));
    geo.setIndex(idx);
    const mesh = new THREE.Mesh(geo, auroraMat);
    mesh.frustumCulled = false;
    mesh.name = 'aurora';
    mesh.visible = false;
    group.add(mesh);
    own.push(geo);
    return { geo, mesh, ci, y: yTip + 12 + ci * 48, h: 150 + ci * 35, z: -130 + ci * 150, span: 620 - ci * 70 };
  });
  // the tip catches it
  const starMat = new THREE.SpriteMaterial({ color: 0xbfffe0, map: glowMap, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const star = new THREE.Sprite(starMat);
  star.position.copy(tip);
  star.scale.set(30, 30, 1);
  group.add(star);
  own.push(starMat);

  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3();
  const white = new THREE.Color(C.spray), cloudCol = new THREE.Color(C.cloud), moonlit = new THREE.Color('#9fb4d6'), c = new THREE.Color();
  const put = (i, x, y, z, sx, sy, sz, ry, col) => {
    q.setFromEuler(e.set(0, ry, 0));
    puffs.setMatrixAt(i, m.compose(v.set(x, y, z), q, sc.set(sx, sy, sz)));
    puffs.setColorAt(i, col);
  };

  function update(time, night) {
    const dark = smoothstep(0.3, 0.7, night);
    let n = 0;
    // the banner: snow torn off the tip, streaming downwind (+x, a little towards +z), spreading and thinning
    c.copy(white).lerp(moonlit, dark * 0.6);
    for (let i = 0; i < BANNER; i++) {
      const k = (time * 0.05 + i / BANNER) % 1, s = lerp(3, 19, Math.pow(k, 0.7)) * smoothstep(0, 0.06, k) * (1 - smoothstep(0.55, 1, k));
      put(n++, tip.x + 4 + k * 250, tip.y - 5 + 14 * Math.sin(k * 2.6) + 2 * Math.sin(i * 2.4 + time * 0.3), tip.z + k * 60 + 4 * Math.cos(i * 1.7), s * 2.4, s * 0.42, s, 0.24, c);
    }
    // the ice cliff calves: a block tips off and falls, and spray goes up where it lands
    const fall = (time % CALVE) - (CALVE - 6), which = Math.floor(time / CALVE), side = (hash2(which, 1, 6) - 0.5) * mouth.w * 1.2;
    const bx = mouth.x + side, bz = mouth.z - 9;
    if (fall > 0 && fall < 2.2) { berg.visible = true; berg.position.set(bx, 12 - 9 * fall * fall, bz - fall * 4); berg.rotation.set(fall * 1.3, which, fall * 0.8); } else berg.visible = false;
    for (let i = 0; i < SPRAY; i++) {
      const k = clamp((fall - 1.0 - i * 0.12) / 3, 0, 1), s = k > 0 && k < 1 ? lerp(4, 15, k) * (1 - k * k) : 0.001;
      put(n++, bx + Math.sin(i * 2.1) * 8, 2 + k * 26, bz - 6 + Math.cos(i * 3.3) * 6, s * 1.2, s, s, i, white);
    }
    // the ring of cloud, turning slowly
    c.copy(cloudCol).lerp(moonlit, dark * 0.7);
    for (const p of collar) {
      const a = p.a + time * p.w, s = p.s * (1 + Math.sin(time * 0.2 + p.k) * 0.08);
      put(n++, Math.cos(a) * p.R, p.y + Math.sin(time * 0.15 + p.k) * 3, Math.sin(a) * p.R, s * 2.2, s * 0.32, s, -a, c);
    }
    puffs.instanceMatrix.needsUpdate = true;
    puffs.instanceColor.needsUpdate = true;
    // glints: each handful brightens and goes out in turn (by day; a little under the moon)
    for (const G of glints) G.mat.opacity = Math.pow(Math.max(0, Math.sin(time * 0.9 + G.phase)), 6) * (0.9 - dark * 0.6);
    // the aurora: each curtain sways, and bands of brightness run along it
    const boost = Math.min(glowBoost.value, 1.6);
    auroraMat.opacity = dark * 0.85;
    starMat.opacity = dark * (0.5 + 0.2 * Math.sin(time * 1.3));
    for (const A of curtains) {
      A.mesh.visible = dark > 0.01;
      if (!A.mesh.visible) continue;
      const p = A.geo.attributes.position, col = A.geo.attributes.color;
      for (let i = 0; i <= CSEG; i++) {
        const u = i / CSEG, x = (u - 0.5) * A.span + S.lean;
        const z = A.z + 70 * Math.sin(u * 4.1 + A.ci * 1.9) + 24 * Math.sin(u * 9 + time * 0.22 + A.ci * 2) + 9 * Math.sin(u * 23 - time * 0.37);
        const lift = 14 * Math.sin(u * 6 + time * 0.17 + A.ci);
        const I = Math.pow(Math.sin(Math.PI * u), 0.6) * (0.5 + 0.5 * Math.sin(u * 13 + time * 0.5 + A.ci * 2.3)) * (0.72 + 0.28 * Math.sin(u * 95 + A.ci)) * boost;
        p.setXYZ(i * 3, x, A.y + lift, z);
        p.setXYZ(i * 3 + 1, x, A.y + lift + A.h * 0.42, z + 6);
        p.setXYZ(i * 3 + 2, x, A.y + lift + A.h, z + 16);
        col.setXYZ(i * 3, 0.2 * I, 1.0 * I, 0.5 * I);
        col.setXYZ(i * 3 + 1, 0.22 * I, 0.5 * I, 0.55 * I);
        col.setXYZ(i * 3 + 2, 0, 0, 0);
      }
      p.needsUpdate = true;
      col.needsUpdate = true;
    }
  }
  update(0, 0);
  return { group, outlines, glacier: path, mouth, tip, update, dispose() { for (const o of own) o.dispose(); puffs.dispose(); } };
}
