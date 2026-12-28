// The crabs and gulls of a generated island, as you see them: each biome's
// own crab (a red shore crab, a slate rock crab, an orange one with red
// claws in the tropics, a cinder crab with ember claws, a pale ice crab) and
// its own gull (a herring gull, a black-backed gull, a tern, a sooty gull, a
// skua). levelgen.js builds this for a level with critters; what they do is
// critters.js, whose state is read here each frame (the game's, passed in;
// with none, as in the gallery, they keep their own company). The gull's
// shape is the one Archway Isle's gulls use too (archway-life.js).
import * as THREE from 'three';
import { part as plainPart, merge, propMaterial, thinOutline } from '../props.js';
import { made, making } from '../made.js';
import { ASHORE } from '../config.js';
import { Critters } from './critters.js';

const part = making(plainPart);

const CRABS = {
  temperate: { shell: '#c8553d', belly: '#f0c9a0', claw: '#e0704c', leg: '#a8442f' },
  rocky: { shell: '#5f7388', belly: '#c9d1d6', claw: '#8098ae', leg: '#4b5d70' },
  tropical: { shell: '#f08a2c', belly: '#ffe2b0', claw: '#e8452e', leg: '#cf6e1c' },
  volcanic: { shell: '#3d3537', belly: '#6e5a54', claw: '#f0702a', leg: '#2b2526' },
  cold: { shell: '#bfe0ee', belly: '#ffffff', claw: '#74b6da', leg: '#98c8de' },
};
// white: the body; grey: its back and the wings; tip: the wing tips; cap: a dark crown (a tern's)
export const GULLS = {
  temperate: { white: '#f4f4f0', grey: '#9aa3ad', tip: '#2b3038', beak: '#e8b23a' },
  rocky: { white: '#f1f1ec', grey: '#4d555e', tip: '#1f2329', beak: '#e8b23a' },
  tropical: { white: '#fbfaf4', grey: '#c3ccd4', tip: '#6f7a85', beak: '#e8552a', cap: '#23262b' },
  volcanic: { white: '#6a6264', grey: '#453f41', tip: '#221f20', beak: '#d8a23a' },
  cold: { white: '#8a735c', grey: '#5d4a3a', tip: '#f0ece4', beak: '#3c3f45' },
};
const GULL_SIZE = 1.35; // a swooping gull is a big one

/** A gull's body, standing on y = 0 and looking along +z (wings apart). */
function gullBody(G) {
  return merge([
    part(new THREE.SphereGeometry(0.2, 8, 6), G.white, { y: 0.24, sz: 2.1, c2: G.grey, split: 0.35 }),
    part(new THREE.SphereGeometry(0.13, 8, 6), G.white, { y: 0.42, z: 0.34 }),
    ...(G.cap ? [part(new THREE.SphereGeometry(0.115, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2), G.cap, { y: 0.455, z: 0.33 })] : []),
    part(new THREE.ConeGeometry(0.035, 0.16, 4), G.beak, { y: 0.41, z: 0.5, rx: Math.PI / 2 }),
    part(new THREE.BoxGeometry(0.22, 0.04, 0.22), G.grey, { y: 0.25, z: -0.42 }),
    part(new THREE.CylinderGeometry(0.015, 0.015, 0.14, 4), G.beak, { x: 0.06, y: 0.06 }),
    part(new THREE.CylinderGeometry(0.015, 0.015, 0.14, 4), G.beak, { x: -0.06, y: 0.06 }),
  ]);
}
/** One wing, from the shoulder out along +x (s = 1) or -x (s = -1): grey, with a dark tip. */
function gullWing(G, s) {
  return merge([
    part(new THREE.BoxGeometry(0.6, 0.035, 0.3), G.grey, { x: s * 0.3 }),
    part(new THREE.BoxGeometry(0.22, 0.035, 0.24), G.tip, { x: s * 0.7, z: -0.02 }),
  ]);
}
/** A gull's geometries, in the colours G (GULLS; a herring gull's unless said). */
export function gullGeometry(G = GULLS.temperate) {
  return { body: gullBody(G), wingR: gullWing(G, 1), wingL: gullWing(G, -1) };
}

/** One gull: a body and two wings that fold (sitting) or flap (flying). Returns { root, pose(fold, flap) }. */
export function makeGull(geo) {
  const root = new THREE.Group();
  root.add(new THREE.Mesh(geo.body, propMaterial), new THREE.Mesh(geo.body, thinOutline));
  const wings = [-1, 1].map((s) => {
    const w = new THREE.Group();
    w.add(new THREE.Mesh(s > 0 ? geo.wingR : geo.wingL, propMaterial));
    w.position.set(s * 0.17, 0.3, 0.12);
    root.add(w);
    return w;
  });
  /** fold: 1 folded along the back, 0 spread; flap: the beat's angle. */
  const pose = (fold, flap = 0) => {
    for (const [i, w] of wings.entries()) {
      const s = i ? 1 : -1;
      w.rotation.set(0, s * fold * 1.52, s * (flap - fold * 0.12));
    }
  };
  pose(1);
  return { root, pose };
}

/**
 * A crab's geometries, looking along +z (it walks sideways, along x): the
 * shell with its eyes on stalks, the three legs of each side, and one claw
 * (from its shoulder, reaching forward).
 */
function crabGeometry(colors) {
  const K = Object.fromEntries(Object.entries(colors).map(([k, hex]) => [k, made('shell', hex)]));
  const eyes = [-1, 1].flatMap((s) => [
    part(new THREE.CylinderGeometry(0.018, 0.024, 0.14, 5), K.shell, { x: s * 0.1, y: 0.38, z: 0.13 }),
    part(new THREE.SphereGeometry(0.045, 7, 5), '#f6f2e6', { x: s * 0.1, y: 0.47, z: 0.13 }),
    part(new THREE.SphereGeometry(0.024, 6, 4), '#1d1a1a', { x: s * 0.1, y: 0.475, z: 0.165 }),
  ]);
  const shell = merge([
    part(new THREE.SphereGeometry(0.25, 10, 7), K.shell, { y: 0.21, sx: 1.25, sy: 0.6, sz: 0.92, c2: K.belly, split: 0.36 }),
    ...eyes,
  ]);
  // (each leg a thigh up and out and a shin down to a foot set wide; the three fan apart, front to back)
  const legs = (s) => merge([-1, 0, 1].flatMap((k) => {
    const z = k * 0.1 - 0.05, fan = k * 0.09, out = 0.02 * (1 - Math.abs(k));
    return [
      part(new THREE.BoxGeometry(0.2, 0.04, 0.045), K.leg, { x: s * (0.33 + out), y: 0.215, z: z + fan * 0.5, ry: -s * k * 0.55, rz: s * 0.45 }),
      part(new THREE.BoxGeometry(0.04, 0.25, 0.04), K.leg, { x: s * (0.47 + out), y: 0.115, z: z + fan * 1.5, rx: k * 0.3, rz: s * 0.5 }),
    ];
  }));
  const claw = merge([
    part(new THREE.BoxGeometry(0.055, 0.055, 0.18), K.leg, { z: 0.09 }),
    part(new THREE.SphereGeometry(0.09, 8, 6), K.claw, { z: 0.25, sx: 0.8, sy: 0.9, sz: 1.3 }),
    part(new THREE.ConeGeometry(0.04, 0.15, 5), K.claw, { y: 0.045, z: 0.385, rx: Math.PI / 2 - 0.3 }),
    part(new THREE.ConeGeometry(0.03, 0.11, 5), K.claw, { y: -0.035, z: 0.37, rx: Math.PI / 2 + 0.3 }),
  ]);
  return { shell, legL: legs(-1), legR: legs(1), claw };
}

function makeCrab(geo, low) {
  const root = new THREE.Group(), body = new THREE.Group();
  body.add(new THREE.Mesh(geo.shell, propMaterial));
  if (!low) body.add(new THREE.Mesh(geo.shell, thinOutline));
  // (its legs and claws take the shade but throw none of their own: the shell's shadow is
  // the crab's, and every caster is drawn again for each cascade of the sun's shadows, fx.js)
  const small = (g) => { const m = new THREE.Mesh(g, propMaterial); m.userData.fxShadow = true; m.receiveShadow = true; return m; };
  const legs = [geo.legL, geo.legR].map((g) => { const m = small(g); body.add(m); return m; });
  const claws = [-1, 1].map((s) => {
    const c = small(geo.claw);
    c.position.set(s * 0.23, 0.2, 0.15);
    c.rotation.order = 'YXZ';
    body.add(c);
    return c;
  });
  root.add(body);
  return { root, body, legs, claws, stride: 0, yaw: null };
}

/** A soft dark spot on the ground under a gull that is coming for you. */
function makeShadow() {
  const m = new THREE.Mesh(new THREE.CircleGeometry(0.5, 14).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: '#0e1a26', transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }));
  m.renderOrder = 1;
  m.visible = false;
  return m;
}

const turnTo = (from, to, k) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * k;

/**
 * The crabs and gulls for a layout (modules.js: L.critters, L.biome, L.T).
 * Returns { group, update(dt, t, live, ctx), dispose() }: `live` is the
 * game's Critters (critters.js), or null for them to go about on their own;
 * ctx.night (0-1) sends the gulls to roost.
 */
export function buildCritterLife(L, { quality } = {}) {
  const group = new THREE.Group();
  group.name = 'critters';
  const low = quality === 'low';
  const crabGeo = crabGeometry(CRABS[L.biome] || CRABS.temperate), gullGeo = gullGeometry(GULLS[L.biome] || GULLS.temperate);
  const own = new Critters({ groundAt: L.T.groundAt, critters: L.critters }, ASHORE);
  const crabs = L.critters.crabs.map(() => { const c = makeCrab(crabGeo, low); group.add(c.root); return c; });
  const gulls = L.critters.gulls.map(() => {
    const g = makeGull(gullGeo);
    g.root.scale.setScalar(GULL_SIZE);
    g.root.rotation.order = 'YXZ';
    g.shadow = makeShadow();
    g.bank = 0;
    group.add(g.root, g.shadow);
    return g;
  });

  function poseCrab(m, c, dt, t) {
    const len = c.len || 1, dx = (c.bx - c.ax) / len, dz = (c.bz - c.az) / len;
    // it faces across its line, towards whoever is near
    const yaw = Math.atan2(c.side * dz, -c.side * dx);
    m.yaw = m.yaw == null ? yaw : turnTo(m.yaw, yaw, Math.min(1, dt * 8));
    const sulk = c.state === 'sulk' ? 1 : 0;
    m.stride += Math.abs(c.going) * dt * 11;
    const moving = Math.min(1, Math.abs(c.going) / 0.6);
    m.root.position.set(c.x, c.y - 0.02 - sulk * 0.07 + c.alert * 0.05 + Math.abs(Math.sin(m.stride)) * 0.025 * moving, c.z);
    m.root.rotation.y = m.yaw;
    m.body.rotation.z = Math.sin(m.stride) * 0.07 * moving;
    m.body.rotation.x = -c.alert * 0.22; // rearing up at you
    m.legs[0].rotation.z = Math.sin(m.stride) * 0.3 * moving - sulk * 0.25;
    m.legs[1].rotation.z = Math.sin(m.stride + 1.6) * 0.3 * moving + sulk * 0.25;
    // claws: low and apart at rest, up and snapping when you are near, wide open just after a bump
    const up = Math.max(c.alert, c.snap), click = c.alert * (0.5 + 0.5 * Math.sin(t * 13 + c.ax)) * 0.22;
    m.claws.forEach((cl, i) => {
      const s = i ? 1 : -1;
      cl.rotation.y = s * (0.75 - up * 0.45 + c.snap * 0.5 - sulk * 0.9);
      cl.rotation.x = -up * 1.05 - (i ? click : 0.22 * c.alert - click) + sulk * 0.3;
    });
  }

  function poseGull(m, g, dt, t) {
    m.root.visible = !g.asleep;
    m.shadow.visible = false;
    if (g.asleep) return;
    m.root.position.set(g.px, g.py, g.pz);
    const dive = g.state === 'dive', warn = g.state === 'warn';
    m.bank += ((dive || warn ? 0 : -g.turn * 0.35) - m.bank) * Math.min(1, dt * 4);
    m.root.rotation.set(-g.pitch, g.yaw, m.bank);
    // gliding round with a few beats now and then; beating hard to hang; wings half shut in the dive, open to pull out
    if (dive) m.pose(g.u < 0.5 ? 0.42 : 0.1, g.u < 0.5 ? 0.15 : Math.sin(t * 15) * 0.6);
    else if (warn) m.pose(0, 0.25 + Math.sin(t * 17) * 0.75);
    else m.pose(0, Math.sin(t * 6 + g.start * 40) * 0.5 * (Math.sin(t * 0.7 + g.start * 40) > 0.2 ? 1 : 0.1));
    // its shadow shows where it is while it hangs and dives
    if (!dive && !warn) return;
    const y = L.T.groundAt(g.px, g.pz), high = g.py - y;
    if (!Number.isFinite(y) || high > 14) return;
    m.shadow.visible = true;
    m.shadow.position.set(g.px, y + 0.03, g.pz);
    m.shadow.scale.setScalar(2 - high * 0.07);
    m.shadow.material.opacity = 0.55 * (1 - high / 14);
  }

  function update(dt, t, live, ctx) {
    const S = live || own;
    if (!live) own.update(dt, null, { night: ctx?.night });
    S.crabs.forEach((c, i) => poseCrab(crabs[i], c, dt, t));
    S.gulls.forEach((g, i) => poseGull(gulls[i], g, dt, t));
  }
  update(0, 0, null);

  return {
    group, update,
    dispose() {
      for (const g of [...Object.values(crabGeo), ...Object.values(gullGeo)]) g.dispose();
      for (const g of gulls) { g.shadow.geometry.dispose(); g.shadow.material.dispose(); }
    },
  };
}
