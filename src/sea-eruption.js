// Saltmarsh's mountain on fire, as seen from the sea (docs/feature-plan.md, Phase 13):
// while the town is carried across the channel, and for ever after as Old Saltmarsh.
// It is Mount Cinderhorn's top (sea-volcano.js, 4.9) at a smaller size and without the
// Horn, stood on the mountain's own summit, with what only this mountain has:
//   - a column of ash out of the top that grows trip by trip, leaning downwind;
//   - the town's edge alight on trips 2 and 3 (fires on the houses nearest the lava);
//   - afterwards, the old pier and a few roofs still showing through the ash.
// `level`: 1-3 the trips (smoke and sparks; lava on the flank and the town's edge
// alight; the summit gone), 4 afterwards. The crater and the river are only shown
// from the trip they happen on.
// Built in island space (the island's centre at the origin, sea level at y = 0);
// `ground(x, z)` is the island's terrain as drawn. No lights: glow sprites and flat
// bright colours that the bloom picks up.
import * as THREE from 'three';
import { buildSeaVolcano, VOLCANO_SEA, puffGeometry } from './sea-volcano.js';
import { toonGradient, toonMaterial, glowBoost } from './toon.js';
import { part, merge, propMaterial, thinOutline } from './props.js';
import { layoutTown } from './town-layout.js';
import { townSpec } from './town-styles.js';
import { smoothstep, lerp, hash2 } from './util.js';
import { dress } from './dress.js';

const S = 0.45;          // the size of Cinderhorn's top it is built at
const PLUME = 26, FIRES = 7, FLAMES = 3;
// the ash column's height over the summit, by level (0 at rest, 1-3 the trips, 4 afterwards)
const HIGH = [0, 230, 340, 560, 300];
const ANG = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

/**
 * Which way the lava runs down the mountain: beside the harbour (so the town's edge is
 * what catches), on the side away from the island's sunken treasure. A bearing in
 * island space, from the centre.
 */
export function lavaBearing(I) {
  const a = I.dock.angle, t = I.treasureAngle ?? a + Math.PI;
  return ANG(a + 0.95, t) > ANG(a - 0.95, t) ? a + 0.95 : a - 0.95;
}

/**
 * Returns { group, outlines, river (island space), setLevel(level), update(time, night),
 * dispose() }. `roofs`: draw the old town's roofs in the ash (afterwards).
 */
export function buildSaltmarshFire({ I, ground, glowMap = null, level = 1, roofs = false }) {
  const group = new THREE.Group();
  group.name = 'saltmarshFire';
  const own = [];
  const a = lavaBearing(I), rot = Math.atan2(-Math.cos(a), -Math.sin(a)), cr = Math.cos(rot), sr = Math.sin(rot);
  const local = (x, z) => [x * cr + z * sr, -x * sr + z * cr];   // volcano space → island space
  let high = 0;
  for (let x = -VOLCANO_SEA.rimR; x <= VOLCANO_SEA.rimR; x += 4) for (let z = -VOLCANO_SEA.rimR; z <= VOLCANO_SEA.rimR; z += 4) {
    if (Math.hypot(x, z) < VOLCANO_SEA.rimR) high = Math.max(high, ground(...local(x * S, z * S)));
  }
  const top = high;
  const M = buildSeaVolcano({ ground: (x, z) => ground(...local(x * S, z * S)) / S, lake: high / S + 4, glowMap, horn: false, bare: true });
  M.group.scale.setScalar(S);
  M.group.rotation.y = rot;
  group.add(M.group);
  const river = M.river.map((p) => { const [x, z] = local(p.x * S, p.z * S); return { x, z, d: p.d * S }; });

  // ---- the column of ash: puffs rising one after another, leaning downwind, darkening as it grows
  const geo = puffGeometry(), mat = toonMaterial({ vertexColors: true, gradientMap: toonGradient() });
  const plume = new THREE.InstancedMesh(geo, mat, PLUME);
  plume.frustumCulled = false;
  group.add(plume);
  own.push(geo, mat);

  // ---- the town's edge alight: the houses nearest the lava, each a glow and a few licks of flame
  const lots = (layoutTown(I, townSpec('Saltmarsh Harbor'))?.lots || []).filter((L) => L.floor > 0.5);
  const nearLava = (L) => Math.min(...river.map((p) => Math.hypot(p.x - L.x, p.z - L.z)));
  const burning = [...lots].sort((p, q) => nearLava(p) - nearLava(q)).slice(0, FIRES);
  const flameMat = new THREE.MeshBasicMaterial({ color: 0xff7a26 });
  const flameGeo = new THREE.ConeGeometry(1.6, 5, 5).translate(0, 2.5, 0);
  const flames = new THREE.InstancedMesh(flameGeo, flameMat, FIRES * FLAMES);
  flames.frustumCulled = false;
  const fireGlowMat = new THREE.SpriteMaterial({ color: 0xff7030, map: glowMap, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const fireGlows = burning.map((L) => {
    const s = new THREE.Sprite(fireGlowMat);
    s.position.set(L.x, L.floor + L.h * 0.8, L.z);
    s.scale.set(26, 20, 1);
    group.add(s);
    return s;
  });
  group.add(flames);
  own.push(flameMat, flameGeo, fireGlowMat);

  // ---- afterwards: the old roofs in the ash, by the pier (the pier itself is world.js's)
  const outlines = [];
  if (roofs) {
    const D = I.dock, parts = [];
    const shore = [...lots].sort((p, q) => Math.hypot(p.x - D.x + I.x, p.z - D.z + I.z) - Math.hypot(q.x - D.x + I.x, q.z - D.z + I.z)).slice(0, 7);
    for (const [i, L] of shore.entries()) {
      const g = new THREE.ConeGeometry(Math.max(L.hw, L.hd) * 1.3, 3 + L.hw * 0.5, 4, 1).rotateY(Math.PI / 4);
      parts.push(part(g, i % 3 ? '#5b4f49' : '#7a5a44', { x: L.x, y: ground(L.x, L.z) + 1.2 + (i % 2) * 0.8, z: L.z, ry: L.yaw, rx: (hash2(i, 3, 1) - 0.5) * 0.3, rz: (hash2(i, 4, 1) - 0.5) * 0.3, sx: L.hw > L.hd ? 1 : 0.8, sz: L.hd >= L.hw ? 1 : 0.8 }));
    }
    if (parts.length) {
      const g = merge(dress(parts, 'masonry')), mesh = new THREE.Mesh(g, propMaterial), ink = new THREE.Mesh(g, thinOutline);
      group.add(mesh, ink);
      outlines.push(ink);
      own.push(g);
    }
  }

  // ---- the parts the trips show
  let lv = 0;
  function setLevel(n) {
    lv = Math.max(0, Math.min(4, n | 0));
    for (const o of M.parts.crown) o.visible = lv >= 3;
    // the lava lies on the crown once there is one, and on the bare mountain before
    M.parts.fields.visible = M.parts.flow.visible = lv >= 3;
    M.parts.bare.fields.visible = M.parts.bare.flow.visible = lv === 2;
    M.parts.bombs.visible = lv >= 1;
    flames.visible = lv === 2 || lv === 3;
    for (const s of fireGlows) s.visible = flames.visible;
  }
  setLevel(level);

  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3(), c = new THREE.Color();
  const ash = new THREE.Color('#5d5450'), ashTop = new THREE.Color('#a59a92'), black = new THREE.Color('#2e2826'), lit = new THREE.Color('#ff9a5a');
  function update(time, night = 0) {
    M.update(time, night);
    const dark = smoothstep(0.3, 0.7, night), H = HIGH[lv], heavy = lv === 3 ? 1 : 0;
    // the column: thick and fast while it erupts, thinner afterwards
    for (let i = 0; i < PLUME; i++) {
      const k = (time * (lv === 4 ? 0.02 : 0.035) + i / PLUME) % 1, lean = Math.pow(k, 1.6);
      const s = H ? lerp(10, 26 + H * 0.16, Math.pow(k, 0.7)) * smoothstep(0, 0.06, k) * (1 - smoothstep(0.82, 1, k)) : 0.001;
      c.copy(ash).lerp(ashTop, smoothstep(0.2, 0.9, k) * (1 - heavy * 0.7)).lerp(black, heavy * 0.4 * (1 - k));
      c.lerp(lit, (0.25 + dark * 0.5) * (1 - smoothstep(0.03, 0.3, k)) * (lv ? 1 : 0));
      q.setFromEuler(e.set(0, i * 1.3 + time * 0.04, 0));
      plume.setMatrixAt(i, m.compose(v.set(Math.sin(i * 2.4) * (6 + 14 * k) + lean * H * 0.55, top + 6 + k * H, Math.cos(i * 1.7) * (6 + 14 * k) - lean * H * 0.12), q, sc.set(s * 1.2, s, s * 1.1)));
      plume.setColorAt(i, c);
    }
    plume.instanceMatrix.needsUpdate = true;
    plume.instanceColor.needsUpdate = true;
    // the fires on the houses, flickering
    if (flames.visible) {
      let n = 0;
      for (const [f, L] of burning.entries()) for (let j = 0; j < FLAMES; j++) {
        const fl = 0.7 + 0.3 * Math.sin(time * (7 + j * 2.3) + f * 1.9) * Math.sin(time * 3.1 + j), dx = (j - 1) * L.hw * 0.6;
        const [x, z] = [L.x + Math.cos(L.yaw) * dx, L.z - Math.sin(L.yaw) * dx];
        flames.setMatrixAt(n++, m.compose(v.set(x, L.floor + L.h * 0.55, z), q.identity(), sc.set(fl, fl * (1.1 + 0.3 * hash2(f, j, 2)), fl)));
      }
      flames.instanceMatrix.needsUpdate = true;
      flameMat.color.set(0xff7a26).multiplyScalar(Math.min(glowBoost.value, 1.8));
      fireGlowMat.opacity = (0.45 + dark * 0.45) * (0.85 + 0.15 * Math.sin(time * 5.3));
    }
  }
  update(0, 0);
  return {
    group, outlines: [...M.outlines, ...outlines], river, top, setLevel, update,
    get level() { return lv; },
    dispose() { M.dispose(); for (const o of own) o.dispose(); plume.dispose(); flames.dispose(); },
  };
}
