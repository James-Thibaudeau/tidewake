// Trees at sea and round a town (Phase 27.2): every light shape (plant-shapes.js) as tall and as wide as its full one and of the same paint, with
// far fewer faces; what plant-rules.js says at its edges (the picture's, a shadow's, the size a tree turns light at, near by); and every walked
// town's own trees on Low: how many of each kind stand there, as they did before any of this, and how many triangles are drawn of them all the way
// round from the pier and the board, against all of them in full.
import { load } from './lib/source.mjs';
import { realWorld } from './lib/world.mjs';
import { farSea, walkableNames } from './lib/towns.mjs';

// What grows round each walked town on Low. These are the world's own dice: a number that changes here is a tree that has moved.
const GROWS = {
  'Port Haven': { berryBush: 28, fruitTree: 18, birch: 43, pine: 58, roundTree: 92, flower: 16, bush: 39 },
  'Saltmarsh Harbor': { birch: 42, roundTree: 102, berryBush: 22, flower: 30, pine: 83, fruitTree: 30, bush: 43 },
  Lanternfall: { palm: 126, bush: 38, berryBush: 24, flower: 35, fruitTree: 11 },
  Northwatch: { pine: 72, bush: 42, roundTree: 114, fruitTree: 20, berryBush: 18, birch: 41, flower: 21 },
  'Driftwood Landing': { bush: 19, roundTree: 74, pine: 45, birch: 23, flower: 18, fruitTree: 19, berryBush: 13 },
  Coralgate: { rock: 43, pine: 34, bush: 24, birch: 10 },
  Brightwater: { palm: 115, bush: 36, fruitTree: 11, flower: 25, berryBush: 16 },
  Windrest: { flower: 27, palm: 143, bush: 43, berryBush: 26, fruitTree: 7 },
  Frostharbor: { snowPine: 98, snowRock: 47, deadTree: 8 },
  'New Saltmarsh': { palm: 39, bush: 12, flower: 9, berryBush: 1 },
  Rowanmouth: { maple: 107, goldMaple: 70, berryBush: 33, flower: 14, bush: 32, pine: 64 },
  Warmwell: { snowRock: 81, snowPine: 172, deadTree: 21 },
  Lionhead: { palm: 335, bush: 99, berryBush: 37, fruitTree: 24, flower: 60 },
};
/** The most triangles of an island's own trees that may be drawn on Low, body and ink, whichever way you look from the pier or the board; and the share of all of them in full. */
const MOST = 210000, SHARE = 0.8;
const NEAREST = { tall: 0.04, wide: 0.1, paint: 0.09 }; // how far a light tree may be from its full one: shares of its height and width, and of white

const sizeOf = (M) => {
  const lo = [9, 9, 9], hi = [-9, -9, -9];
  for (let i = 0; i < M.position.length; i++) { lo[i % 3] = Math.min(lo[i % 3], M.position[i]); hi[i % 3] = Math.max(hi[i % 3], M.position[i]); }
  return { low: lo[1], tall: hi[1], wide: [hi[0] - lo[0], hi[2] - lo[2]] };
};
/** The paint of a shape as it is seen from beside it and above (what faces down is left out), by how much of it there is. */
function paintOf(M) {
  const sum = [0, 0, 0], P = (i) => M.position.slice(i * 3, i * 3 + 3);
  let all = 0;
  for (let f = 0; f < M.index.length; f += 3) {
    const [i, j, k] = M.index.slice(f, f + 3), a = P(i), b = P(j).map((v, n) => v - a[n]), c = P(k).map((v, n) => v - a[n]);
    const n = [b[1] * c[2] - b[2] * c[1], b[2] * c[0] - b[0] * c[2], b[0] * c[1] - b[1] * c[0]], l = Math.hypot(...n);
    if (!l || n[1] / l < -0.7) continue;
    all += l;
    for (let q = 0; q < 3; q++) sum[q] += l * (M.color[i * 3 + q] + M.color[j * 3 + q] + M.color[k * 3 + q]) / 3;
  }
  return sum.map((v) => v / all);
}
/** A camera at (x, y, z) turned by `yaw` and tipped by `pitch`, as three.js would have it: column by column, a point to the picture. */
function lookFrom([x, y, z], yaw, pitch, { fov = 60, aspect, near = 0.22, far = 6000 }) {
  const f = 1 / Math.tan((fov * Math.PI) / 360), cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  const right = [cy, 0, -sy], up = [sy * sp, cp, cy * sp], back = [sy * cp, -sp, cy * cp], at = (v) => -(v[0] * x + v[1] * y + v[2] * z);
  const V = [[...right, at(right)], [...up, at(up)], [...back, at(back)]], A = (far + near) / (near - far), B = (2 * far * near) / (near - far), e = [];
  for (let c = 0; c < 4; c++) e.push(V[0][c] * (f / aspect), V[1][c] * f, V[2][c] * A + (c === 3 ? B : 0), -V[2][c]);
  return { e, lens: f };
}

export default async function trees() {
  const errors = [], expect = (ok, msg) => { if (!ok) errors.push(msg); };
  const S = await load('plant-shapes.js'), R = await load('plant-rules.js'), { layPlants, pierKeep } = await load('plant-lay.js');

  // ---- the light shapes
  const full = {}, light = {};
  for (const kind of S.TREE_KINDS) {
    const F = S.meshOf(S.treeParts(kind)), L = S.meshOf(S.treeParts(kind, true)), a = sizeOf(F), b = sizeOf(L), high = a.tall - a.low, p = paintOf(F), q = paintOf(L);
    full[kind] = F.index.length / 3; light[kind] = L.index.length / 3;
    for (const [what, M] of [['full', F], ['light', L]]) {
      const n = M.position.length / 3;
      expect(M.normal.length === n * 3 && M.color.length === n * 3 && M.surf.length === n && [...M.position, ...M.normal, ...M.color].every(Number.isFinite) && M.index.every((i) => i < n), `${kind}, ${what}: its lists don't go together`);
      expect(M.normal.every((_, i) => i % 3 || Math.abs(Math.hypot(...M.normal.slice(i, i + 3)) - 1) < 1e-6), `${kind}, ${what}: a normal that isn't one long`);
    }
    expect(R.PLANTS[kind]?.light, `${kind} has a light shape, and plant-rules.js doesn't say so`);
    expect(Math.abs(a.tall - b.tall) < high * NEAREST.tall && Math.abs(a.low - b.low) < high * NEAREST.tall, `a light ${kind} stands from ${b.low.toFixed(2)} to ${b.tall.toFixed(2)} m, the full one ${a.low.toFixed(2)} to ${a.tall.toFixed(2)}`);
    a.wide.forEach((w, i) => expect(Math.abs(w - b.wide[i]) < w * NEAREST.wide, `a light ${kind} is ${b.wide[i].toFixed(2)} m across, the full one ${w.toFixed(2)}`));
    expect(p.every((v, i) => Math.abs(v - q[i]) < NEAREST.paint), `a light ${kind}'s paint comes to ${q.map((v) => v.toFixed(2))}, the full one's to ${p.map((v) => v.toFixed(2))}`);
    expect(light[kind] <= full[kind] * (full[kind] > 250 ? 0.4 : 0.8), `a light ${kind} is ${light[kind]} triangles of ${full[kind]}: not worth having`);
  }
  for (const [kind, K] of Object.entries(R.PLANTS)) expect(!K.light || S.TREE_KINDS.includes(kind), `plant-rules.js has a light ${kind}, and plant-shapes.js none`);

  // ---- the rules, at their edges. Near by nothing is ever light; and a size between the two changes nothing, whichever it was
  const { NEAR, SLACK, TALL, PLANTS } = R, tree = PLANTS.roundTree, rock = PLANTS.rock, e = 1e-4;
  expect(TALL.full > TALL.light * 1.1 && SLACK > 1.02, 'nothing between turning light and turning back: a tree there would flicker');
  expect(TALL.full * 1266 < 60, `a tree turns light at ${(TALL.light * 1266).toFixed()} pixels of a phone's picture and back at ${(TALL.full * 1266).toFixed()}: too big not to be seen`);
  for (const was of [0, 1]) {
    expect(!R.isFar(was, tree, NEAR - e, 0) && !R.isFar(was, rock, NEAR - e, 0), 'a plant near by is taken for a far one');
    expect(R.isFar(was, tree, 500, TALL.light - e) && !R.isFar(was, tree, 500, TALL.full + e), 'a tree is light by its size, below the one and not above the other');
    expect(R.isFar(was, tree, 500, (TALL.light + TALL.full) / 2) === !!was && R.isFar(was, rock, NEAR * (1 + SLACK) / 2, 1) === !!was, 'between the two a plant should stay as it was');
    expect(!R.isFar(was, PLANTS.grassTuft, 900, 0) && !R.isFar(was, PLANTS.grassTuft, 900, 0, false), 'grass is never in the pool');
    expect(R.isFar(was, rock, 1, 1, false) && !R.isFar(was, tree, 1, 1, false), 'on Low what has no light shape is always in the pool, and a tree only when it is far');
  }
  expect(Math.abs(R.tallOf(10, 100, 1 / Math.tan(Math.PI / 6)) - 10 / (2 * 100 * Math.tan(Math.PI / 6))) < 1e-9, 'how tall a thing is on the picture is reckoned wrong');
  // the picture: a camera at the middle looking north (-z), 60° high and as wide as it is high
  const P = R.planesOf(lookFrom([0, 0, 0], 0, 0, { aspect: 1, far: 1000 }).e), half = Math.tan(Math.PI / 6), out = Math.cos(Math.PI / 6);
  for (const s of [-1, 1]) for (const [x, y] of [[1, 0], [0, 1]]) {
    const at = (past) => [s * x * (100 * half + past / out), s * y * (100 * half + past / out), -100];
    expect(R.ballIn(P, ...at(1.99), 2) && !R.ballIn(P, ...at(2.01), 2), 'a tree is cut before it is out of the picture, or long after');
    expect(R.ballWhollyIn(P, ...at(-2.01), 2) && !R.ballWhollyIn(P, ...at(-1.99), 2), 'what is wholly in the picture is reckoned wrong');
  }
  expect(!R.ballIn(P, 0, 0, 5, 2) && R.ballIn(P, 0, 0, 1, 2) && !R.ballIn(P, 0, 0, -1003, 2), 'a tree behind you, or past the end of the picture, is drawn');
  // a shadow: a tree behind you, the sun behind it and low, throws one into the picture; with the sun ahead it doesn't; nor when it falls short of it
  const low = [0, -0.2, -Math.sqrt(1 - 0.04)], reach = R.shadowReach(5, 3, low[1]);
  expect(Math.abs(reach - 11 / 0.2) < 1e-6 && R.shadowReach(5, 3, 0) === R.SHADED && R.shadowReach(5, 3, -1e-9) === R.SHADED, 'how far a shadow goes is reckoned wrong');
  expect(R.shadowIn(P, 0, 5, 20, 3, ...low, reach) && !R.shadowIn(P, 0, 5, 20, 3, low[0], low[1], -low[2], reach), 'a tree behind you throws its shadow into the picture when the sun is behind it, and only then');
  expect(!R.shadowIn(P, 0, 5, reach + 10, 3, ...low, reach), 'a shadow that falls short of the picture is drawn');
  for (let i = 0; i < 400; i++) { const x = ((i * 37) % 200) - 100, y = (i * 7) % 20, z = ((i * 53) % 260) - 160; if (R.ballIn(P, x, y, z, 3) && !R.shadowIn(P, x, y, z, 3, ...low, reach)) { errors.push('a tree in the picture whose shadow is said not to be'); break; } }

  // ---- the walked towns, on Low
  const { world, BIOMES } = await realWorld(), T = await load('town-layout.js'), { piersOf } = await load('far-harbour.js'), { townSpec } = await load('town-styles.js'), { buildTownLevel } = await load('ashore/town-level.js');
  const { layoutCamp, CAMP } = await load('camp-layout.js'), { buildCampLevel } = await load('ashore/camp-level.js'), { ERUPTION } = await load('config.js'), { drawnHeight } = await load('island-forms.js');
  const far = await farSea(), names = walkableNames() || [], notes = [];
  const tris = Object.fromEntries(Object.keys(PLANTS).map((k) => [k, (full[k] || 0) * 2]));
  const look = (I, L, keep) => {
    const { plants, tints } = layPlants(I, I.russet ? BIOMES.russet : BIOMES[I.biome], { exclusions: keep, snowed: townSpec(I.name)?.snowed });
    const has = Object.fromEntries(Object.entries(plants).map(([k, l]) => [k, l.length])), was = GROWS[I.name];
    expect(was && JSON.stringify(Object.entries(has).sort()) === JSON.stringify(Object.entries(was).sort()), `${I.name}: ${JSON.stringify(has)} grow there, and it was ${JSON.stringify(was)}: its trees have moved`);
    expect(Object.keys(plants).every((k) => PLANTS[k] && tints[k].length === has[k]), `${I.name}: a plant plant-rules.js doesn't know (${Object.keys(plants)}), or one without its tint`);
    const board = L.places.find((Q) => Q.id === 'board'), wood = Object.keys(plants).filter((k) => PLANTS[k].light);
    const all = wood.reduce((n, k) => n + has[k] * tris[k], 0);
    let worst = 0;
    for (const at of [L.spawn, board]) for (let turn = 0; turn < 12; turn++) {
      const yaw = (turn / 12) * Math.PI * 2, eye = [at.x + Math.sin(yaw) * 7, at.y + 3.5, at.z + Math.cos(yaw) * 7], C = lookFrom(eye, yaw, -0.12, { aspect: 1170 / 1266 }), Q = R.planesOf(C.e);
      let n = 0;
      for (const k of wood) for (const p of plants[k]) {
        const h = 7 * p.sy, r = 5 * Math.max(p.s, p.sy);
        if (R.ballIn(Q, p.x, p.y + h / 2, p.z, r)) n += R.isFar(0, PLANTS[k], Math.hypot(p.x - eye[0], p.y + h / 2 - eye[1], p.z - eye[2]), R.tallOf(h, Math.hypot(p.x - eye[0], p.y + h / 2 - eye[1], p.z - eye[2]), C.lens), false) ? light[k] * 2 : tris[k];
      }
      worst = Math.max(worst, n);
    }
    expect(worst <= MOST && worst <= all * SHARE, `${I.name}: up to ${worst} triangles of its trees are drawn on Low (${all} in all): over ${MOST}, or ${SHARE * 100}% of them`);
    notes.push(`${I.name} ${Math.round(worst / 1000)} of ${Math.round(all / 1000)}`);
  };
  for (const I of [...world.ports, ...far.ports].filter((Q) => names.includes(Q.name))) {
    const Y = T.layoutTown(I), lamp = Y.light ? null : T.lighthouseSpot(I);
    look(I, buildTownLevel(I), [pierKeep(I.dock), ...(I === far.harbour ? piersOf(I).filter((D) => !D.main).map(pierKeep) : []), ...(lamp ? [[lamp.x, lamp.z, 8]] : []), ...Y.exclusions]);
  }
  // (and New Saltmarsh, once the mountain has woken, at the last of its looks)
  world.applyEruption(true);
  const camp = world.islands[ERUPTION.to], stage = CAMP.stages - 1;
  look(camp, buildCampLevel(camp, { stage, ground: drawnHeight(camp) }), [pierKeep(camp.dock), ...layoutCamp(camp, stage).exclusions]);
  expect(notes.length === Object.keys(GROWS).length, `${notes.length} walked towns looked at, and there are ${Object.keys(GROWS).length} in GROWS`);
  return { errors, note: `${S.TREE_KINDS.length} light shapes, ${S.TREE_KINDS.map((k) => `${k} ${light[k]} of ${full[k]}`).join(', ')}; the most of a town's trees drawn on Low, in thousands of triangles: ${notes.join(', ')}` };
}
