// A dive site's level (Phase 23; drawn properly since 23.3): the test tank
// (dive-tank-layout.js), a made-up site of any kind, or a real one, laid out by
// dive-layout.js and built here from
//   dive-art.js     the sea floor, what is solid, and each kind's dressing
//   dive-water.js   the water's colour, the sea's top from below, shafts of
//                   light, motes, the net of light on the sand
//   dive-life-art.js  what lives there (23.5: level.life, dive-life.js)
// and what moves: bubble columns (always rising; a gush when one throws you),
// a trickle from each air bell, currents (streaks: a few as one stirs, many as
// it blows), dead coral that shakes and drops. Overhead is your own ship: the
// sea's own boat, moored over the anchor (`moor(boat)`, given back on the way
// out), her anchor on the sand and its line up to her bow.
//
// Follows the level contract in shapes.js, plus `dive` (the water: fog and
// background), `bells`, `line`, `hose`, `hoseTop` (where the hose meets the
// ship), `tier`, `depth`, `site` and `counts` (triangles and draws, for the
// gallery), `life` (what lives there: its colliders are added to the level's);
// its checkpoints are none (a bell is a dive's checkpoint: dive-air.js).
// update(dt, t, { eye, night, sun, weather, hazards, life, pos, overhead }): `life`
// is the game's DiveLife (dive-play.js); with none the creatures keep their own company.
import * as THREE from 'three';
import { merge, thinOutline } from '../props.js';
import { clamp, mulberry32 } from '../util.js';
import { DIVE } from '../config.js';
import { layoutTank } from './dive-tank-layout.js';
import { layoutSite } from './dive-layout.js';
import { DOWN } from '../dive-text.js';
import { diveWater, buildSurface, buildShafts, buildBeam, buildMotes, KIND } from './dive-water.js';
import { buildDiveArt } from './dive-art.js';
import { solid, anchorParts } from './dive-kit.js';
import { buildDiveLife } from './dive-life-art.js';
import { buildAbyss } from './deep-art.js';

const PER_VENT = 28, PER_BELL = 5, STREAKS = 26;

/** Build a dive level: the test tank, or `I.site` (a site from dive-rules.js or madeSite). opts: { quality }. */
export function buildDiveLevel(I, opts = {}) {
  const L = I?.site ? layoutSite(I.site) : layoutTank();
  if (!L.validation?.ok) throw new Error(`The site won't lay out: ${L.noRoom || L.validation?.errors.slice(0, 2).join('; ')}`);
  const low = opts.quality === 'low', rng = mulberry32(((L.site.seed >>> 0) ^ 0x51f7) >>> 0);
  const group = new THREE.Group();
  group.name = `dive:${L.site.id}`;
  const own = [], mats = [];
  const keep = (g) => { own.push(g); return g; };

  const water = diveWater(L), art = buildDiveArt(L, water, { low });
  const surface = buildSurface(water), motes = buildMotes(water, low ? 90 : 260, rng);
  const shafts = buildShafts(water, L.depth, low ? 7 : L.kind === 'ice' ? 18 : 14, 42, rng);
  // (under the ice the way ends in the lee of the berg: a hole in the ice lets the light down on the chest)
  const beam = L.kind === 'ice' ? buildBeam(water, L.chest, 1.1) : null;
  if (beam) group.add(beam.mesh);
  const creatures = buildDiveLife(L, water, { low });
  group.add(art.group, surface.mesh, shafts.mesh, motes.points, creatures.group);

  // ---- your anchor on the sand, off to one side of where you arrive (so its line is never between the camera and you), and the line up
  const S = L.spawn, fx = Math.sin(S.yaw), fz = Math.cos(S.yaw), ax = S.x + fz * 1.6 - fx * 0.4, az = S.z - fx * 1.6 - fz * 0.4, ay = L.groundAt(ax, az);
  const lineParts = [...anchorParts(ax, ay, az, S.yaw + 0.6, 0.8)];
  // (the line has no ink: an outline would be thicker than the rope)
  const rope = new THREE.Mesh(keep(solid(new THREE.CylinderGeometry(0.04, 0.04, -0.5 - ay - 0.15, 6), '#e6d5a4', { x: ax, y: (-0.5 + ay + 0.15) / 2, z: az })), water.solid());
  rope.name = 'dive:line';
  group.add(rope);
  // (a rag tied on the line at head height: where you go up)
  lineParts.push(solid(new THREE.BoxGeometry(0.5, 0.22, 0.02), '#d9483b', { x: ax + 0.27, y: ay + 2.1, z: az, rz: -0.15 }, KIND.plain));
  const lineGeo = keep(merge(lineParts));
  for (const g of lineParts) g.dispose();
  const solidMat = water.solid();
  group.add(new THREE.Mesh(lineGeo, solidMat), new THREE.Mesh(lineGeo, thinOutline));
  // your ship overhead: the sea's own boat in a holder that cancels where she lies at sea, her bow over the anchor
  const holder = new THREE.Group(), hoseTop = { x: ax, y: -1.0, z: az };
  holder.name = 'dive:ship';
  group.add(holder);
  let moored = null;
  const berth = () => {
    if (!moored) return;
    const b = moored.boat, bow = 3.2 * (b.sizeScale || 1), h = b.heading || 0;
    holder.position.set(ax - b.pos.x - Math.sin(h) * bow, 0, az - b.pos.z - Math.cos(h) * bow);
    hoseTop.x = ax - Math.sin(h) * bow; hoseTop.z = az - Math.cos(h) * bow; hoseTop.y = -0.9;
  };
  const unmoor = () => {
    if (!moored) return;
    (moored.parent || moored.boat.scene)?.add(moored.boat.group);
    moored.boat.lanternRange = moored.range;
    moored = null;
  };

  // ---- bubbles: every column's always rising, a trickle from each bell's lip
  const vents = L.vents, bells = L.bells;
  const bubbleMat = new THREE.MeshBasicMaterial({ color: '#e8fbff', transparent: true, opacity: 0.8 });
  const bubbles = new THREE.InstancedMesh(keep(new THREE.SphereGeometry(0.09, 6, 4)), bubbleMat, Math.max(1, vents.length * PER_VENT + bells.length * PER_BELL));
  bubbles.name = 'dive:bubbles';
  bubbles.frustumCulled = false;
  bubbles.userData.noCast = true;
  group.add(bubbles);
  // currents: streaks along the flow
  const streakGeo = keep(new THREE.BoxGeometry(0.05, 0.05, 1));
  const currents = L.gusts.map((gu) => {
    const mat = new THREE.MeshBasicMaterial({ color: '#d7f3ff', transparent: true, opacity: 0, depthWrite: false });
    const im = new THREE.InstancedMesh(streakGeo, mat, STREAKS);
    im.frustumCulled = false;
    im.userData.noCast = true;
    group.add(im);
    mats.push(mat);
    const seeds = Array.from({ length: STREAKS }, (_, i) => [((i * 0.618) % 1), ((i * 0.377) % 1) * 2 - 1, ((i * 0.733) % 1)]);
    return { g: gu, mat, im, seeds, t: 0 };
  });
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sv = new THREE.Vector3(), pv = new THREE.Vector3(), e = new THREE.Euler();

  // past the lip of the Deep's edge: the dark, and the cliff going down into it
  const abyss = L.deep ? buildAbyss(L, water) : null;
  if (abyss) group.add(abyss.group);

  // what is drawn, counted once (the ship and the diver are the game's own)
  const counts = { tris: 0, draws: 0 };
  group.traverse((o) => {
    if (!o.isMesh && !o.isPoints) return;
    const g = o.geometry, n = o.isPoints ? 0 : (g.index ? g.index.count : g.attributes.position.count) / 3;
    counts.tris += Math.round(n * (o.isInstancedMesh ? o.count : 1)); counts.draws++;
  });

  const top = L.chest || L.route[L.route.length - 1];
  // at the end of the lip's tongue the camera looks down with you, until what is down there has gone (camera.js: a second subject)
  let gone = false;
  let inBell = null;
  const eye = L.eye, arena = eye ? { at: (p) => (!gone && Math.hypot(p.x - eye.watch.x, p.z - eye.watch.z) < eye.watch.r + 1 ? eyeAt : null) } : null;
  const eyeAt = eye && { x: eye.x, y: eye.y, z: eye.z, tall: false, pitch: 0.84, lean: 0.22 };

  return {
    group,
    lipAt: L.deep?.lipAt || null,
    arena,
    dive: { fog: water.fog, background: water.background },
    site: L.site,
    kind: L.kind,
    tier: L.tier,
    depth: L.depth,
    hose: L.hose,
    hoseTop,
    line: L.line,
    anchor: { x: ax, y: ay, z: az },
    bells: L.bells,
    cracks: L.cracks,
    // (what you can't walk through of what lives there: a clam, a rock with something in it)
    colliders: [...L.colliders, ...(L.life?.solids || [])],
    life: L.life,
    creatures,
    groundAt: L.groundAt,
    groundTag: L.groundTag,
    waterY: -Infinity,
    ceiling: -0.5,
    // (the hose holds you first, dive-air.js; this only keeps the strongest gear's reach)
    bounds: { r: DIVE.gear[DIVE.gear.length - 1].reach + 1 },
    shoal: { x: 0, z: 0, r: 1, fade: 1 },
    spawn: L.spawn,
    exit: { ...L.exit, prompt: DOWN.up },
    checkpoints: [],
    coins: L.coins,
    caches: [],
    // the chest at the way's end (gold, and the tick on the chart) and the one off the way (a piece for
    // the wardrobe, as an island's); `mark` is where each is kept in the site's record (dive-rules.js)
    // (the lip of the Deep has neither, nor anything else to take: `bare`)
    chests: L.bare ? [] : [{ ...L.chest, mark: 'chest', gold: DIVE.chest[L.tier] }, ...L.chests.map((c) => ({ ...c, mark: 'piece' }))],
    bare: !!L.bare,
    summit: { x: top.x, y: top.y, z: top.z },
    chest: L.chest,
    vault: L.vault,
    // (a kelp stalk and an anchor chain are the level's to draw: dive-kit.js)
    ladders: L.ladders.map((l) => ({ ...l, art: false })),
    vents: L.vents,
    gusts: L.gusts,
    crumbles: L.crumbles,
    route: L.route,
    pieces: L.pieces,
    T: L.T,
    counts,
    /** You are in air bell `id` (null: in none): its shell is out of the camera's way. */
    openBell(id) { inBell = id; },
    /** Your ship overhead: the game's own boat, lent to the level until it is disposed. */
    moor(boat) {
      if (moored || !boat?.group) return;
      // her lanterns light her deck, not her keel and the sea under it
      moored = { boat, parent: boat.group.parent, range: boat.lanternRange };
      boat.lanternRange = 1.2;
      holder.add(boat.group);
      berth();
    },
    update(dt, t, ctx = {}) {
      water.step(dt);
      const night = ctx.night || 0, w = ctx.weather, dim = w ? clamp(0.55 + 0.45 * (w.fog ?? 1) - 0.2 * (w.rain || 0), 0.5, 1) : 1;
      const day = water.tint(ctx.eye?.y ?? L.line.y, night, dim);
      surface.update(day, ctx.sun, w?.rain || 0, night);
      shafts.update(day, surface.under);
      beam?.update(day);
      motes.update(day, ctx.height);
      berth();
      art.seeBells(inBell, ctx.eye, ctx.pos);
      abyss?.update(ctx.eye, ctx.pos);
      creatures.update(dt, t, ctx.life || null, ctx);
      if (eye) gone = ctx.life?.card('eye')?.state === 'gone';
      // what crumbles: shakes, then drops away, then is back
      const H = ctx.hazards;
      for (const c of art.crumbles) {
        const st = H?.byId[c.id];
        c.m.visible = st?.state !== 'fallen';
        c.m.position.x = st?.state === 'shaking' ? Math.sin(t * 60) * 0.04 : 0;
      }
      // bubble columns: a steady rise, faster and wider for a moment after a throw
      let n = 0;
      vents.forEach((v, i) => {
        const hv = H?.vents[i], gush = hv && hv.fired >= 0 ? clamp(1 - (H.clock - hv.fired) / 1.2, 0, 1) : 0, top = v.lift + 1.5;
        for (let k = 0; k < PER_VENT; k++) {
          const f = ((t * (0.35 + gush * 0.8) + k / PER_VENT) % 1), a = k * 2.4 + t * 1.5, r = (0.12 + 0.25 * ((k * 0.37) % 1)) * (1 + gush) * Math.min(1, f * 4);
          pv.set(v.x + Math.cos(a) * r, v.y + f * top, v.z + Math.sin(a) * r);
          m4.compose(pv, q.identity(), sv.setScalar(0.6 + f * 0.9 + gush * 0.5));
          bubbles.setMatrixAt(n++, m4);
        }
      });
      // a bell: a few small ones slipping out from under its lip
      bells.forEach((b, i) => {
        for (let k = 0; k < PER_BELL; k++) {
          const f = (t * 0.22 + k / PER_BELL + i * 0.37) % 1, a = k * 2.1 + i;
          pv.set(b.x + Math.cos(a) * 1.32, b.y + 1.4 + f * 3.2, b.z + Math.sin(a) * 1.32 + Math.sin(t * 3 + k) * 0.05);
          m4.compose(pv, q.identity(), sv.setScalar(0.45 * (1 - f * 0.5)));
          bubbles.setMatrixAt(n++, m4);
        }
      });
      bubbles.count = n;
      bubbles.instanceMatrix.needsUpdate = true;
      // currents: invisible while calm, a few slow streaks as one stirs, a rush as it blows
      for (const C of currents) {
        const hg = H?.gusts.find((x) => x.id === C.g.id) || C.g, g = C.g, state = hg.state;
        const k = state === 'blow' ? 0.35 + 0.65 * hg.k : state === 'warn' ? 0.25 * (hg.stir || 0) : 0;
        C.mat.opacity = k * 0.75;
        C.im.visible = k > 0.01;
        if (!C.im.visible) continue;
        C.t += dt * (state === 'blow' ? 1.6 + 2.4 * hg.k : 0.4);
        e.set(0, Math.atan2(g.dx, g.dz), 0);
        q.setFromEuler(e);
        C.seeds.forEach(([s0, u, h], i) => {
          const f = (s0 + C.t / (2 * g.along)) % 1, s = (f * 2 - 1) * g.along;
          pv.set(g.x + g.dx * s + g.dz * u * g.across, g.y - 0.3 + h * g.up, g.z + g.dz * s - g.dx * u * g.across);
          m4.compose(pv, q, sv.set(1, 1, 0.6 + 1.4 * k));
          C.im.setMatrixAt(i, m4);
        });
        C.im.instanceMatrix.needsUpdate = true;
      }
    },
    dispose() {
      unmoor();
      group.removeFromParent();
      creatures.dispose(); abyss?.dispose(); art.dispose(); surface.dispose(); shafts.dispose(); beam?.dispose(); motes.dispose(); water.dispose();
      for (const g of own) g.dispose();
      for (const m of [bubbleMat, ...mats]) m.dispose();
      bubbles.dispose();
      for (const C of currents) C.im.dispose();
    },
  };
}
