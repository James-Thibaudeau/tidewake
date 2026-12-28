// The explorer under water (Phase 23.3): the gear, and how a diver moves.
//   diveGear()   what is worn, by the gear's tier (dive-rules.js):
//                1 the copper helmet: a dome with one round light in front, a
//                  brass collar, a black hose up to the ship;
//                2 the long hose: side lights and a guard over the front one, a
//                  breastplate with lead on it, a red hose with brass couplings;
//                3 the deep lamp: all that, and a lamp on the helmet's brow that
//                  throws a beam (the lantern you carry ashore is its light)
//                and the breath's bubbles, which stop when the air does. The head,
//                its hair and its hat are inside the helmet: hidden until you come up.
//   poseDive()   over the pose on foot (Explorer.update, ctx.dive): leaning into
//                the walk with the arms sculling, arms out to the sides, clear
//                of the helmet, on a floating jump and the way down,
//                the head tipped back up into an air bell, and hanging from the
//                hose, arms up, when it hauls you out.
import * as THREE from 'three';
import { toonGradient, toonMaterial } from './toon.js';
import { madeOf } from './render/surface-geo.js';
import { TAU, clamp, damp, lerp } from './util.js';
import { NECK_Y } from './outfits.js';

const BREATH = 18; // bubbles from the helmet at once
const HOSE = 24;   // pieces of hose
const COPPER = '#c9743a', BRASS = '#d0a044', LEAD = '#5b626b';

/**
 * Put the gear of `tier` (1-3) on `explorer`; the hose and the bubbles go in
 * `scene`. update(at, { line, top, reach, taut, out, depth, hand }, t, dt) each frame.
 */
export function diveGear(explorer, scene, tier = 1) {
  const own = [], mats = [];
  const keep = (g) => { own.push(g); return g; };
  const mat = (color) => { const m = toonMaterial({ color, gradientMap: toonGradient() }); mats.push(m); return m; };
  const basic = (p) => { const m = new THREE.MeshBasicMaterial(p); mats.push(m); return m; };
  const copper = mat(COPPER), brass = mat(BRASS), lead = mat(LEAD), glass = basic({ color: '#12303f' }), glint = basic({ color: '#bfeaf5' });
  const OF = new Map([[copper, 'brass'], [brass, 'brass'], [lead, 'iron']]); // what each is made of (render/surfaces.js)
  const add = (to, geo, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(keep(OF.has(m) ? madeOf(geo, OF.get(m)) : geo), m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); to.add(o); return o; };

  // ---- the helmet, on the head
  const helmet = new THREE.Group();
  helmet.name = 'dive:helmet';
  add(helmet, new THREE.SphereGeometry(0.32, 16, 12), copper);
  add(helmet, new THREE.CylinderGeometry(0.24, 0.31, 0.15, 14), brass, 0, -0.3, 0);
  // the light in front: a brass ring, dark glass, a glint
  const port = (x, y, z, ry, r) => {
    add(helmet, new THREE.TorusGeometry(r, r * 0.2, 6, 14), brass, x, y, z, 0, ry);
    const g = add(helmet, new THREE.CircleGeometry(r, 14), glass, x, y, z, 0, ry);
    g.translateZ(0.005);
    add(g, new THREE.CircleGeometry(r * 0.22, 8), glint, -r * 0.35, r * 0.35, 0.004);
  };
  port(0, 0.02, 0.305, 0, 0.15);
  // where the hose comes in, at the back of the crown
  add(helmet, new THREE.CylinderGeometry(0.05, 0.07, 0.12, 8), brass, 0, 0.27, -0.16, -0.5);
  let plate = null, lamp = null, beam = null;
  if (tier >= 2) {
    for (const s of [-1, 1]) port(s * 0.3, 0.03, 0.05, s * Math.PI / 2, 0.085);
    // a guard over the front light
    for (const k of [-1, 0, 1]) add(helmet, new THREE.BoxGeometry(0.014, 0.3, 0.014), brass, k * 0.075, 0.02, 0.335);
    add(helmet, new THREE.BoxGeometry(0.3, 0.014, 0.014), brass, 0, 0.02, 0.338);
    // the breastplate, on the shoulders, with a lead weight front and back
    plate = new THREE.Group();
    add(plate, new THREE.CylinderGeometry(0.2, 0.3, 0.13, 14).scale(1, 1, 0.78), brass);
    for (const s of [-1, 1]) add(plate, new THREE.BoxGeometry(0.16, 0.2, 0.06), lead, 0, -0.16, s * 0.2);
    plate.position.set(0, NECK_Y - 0.07, 0);
    explorer.torso?.add(plate);
  }
  if (tier >= 3) {
    // the lamp on the brow, its lens lit, and the beam it throws
    lamp = new THREE.Group();
    add(lamp, new THREE.CylinderGeometry(0.075, 0.06, 0.15, 10), brass, 0, 0, 0, Math.PI / 2);
    add(lamp, new THREE.CircleGeometry(0.065, 10), basic({ color: new THREE.Color('#fff1b8').multiplyScalar(1.7) }), 0, 0, 0.08);
    beam = add(lamp, new THREE.ConeGeometry(1.5, 6, 14, 1, true).translate(0, -3, 0), basic({ color: '#ffe9a6', transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false }), 0, 0, 0.08, -Math.PI / 2);
    beam.userData.noCast = true;
    beam.renderOrder = 4;
    lamp.position.set(0, 0.3, 0.2);
    lamp.rotation.x = 0.3;
    helmet.add(lamp);
  }
  helmet.position.set(0, 0.16, 0.02);
  explorer.head?.add(helmet);
  const face = explorer.faceMesh?.parent;
  if (face) face.visible = false;

  // ---- the hose: short pieces from the helmet up to the ship, in a curve that straightens as it goes taut
  const hoseMat = mat('#ffffff');
  const hose = new THREE.InstancedMesh(keep(madeOf(new THREE.CylinderGeometry(0.045, 0.045, 1, 6).translate(0, 0.5, 0), 'leather', 1)), hoseMat, HOSE);
  hose.name = 'dive:hose';
  hose.frustumCulled = false;
  const rubber = new THREE.Color(tier >= 2 ? '#7a3328' : '#2f2a26'), coupling = new THREE.Color(BRASS);
  for (let i = 0; i < HOSE; i++) hose.setColorAt(i, tier >= 2 && i % 6 === 3 ? coupling : rubber);
  const breath = new THREE.InstancedMesh(keep(new THREE.SphereGeometry(0.06, 6, 4)), basic({ color: '#e8fbff', transparent: true, opacity: 0.85 }), BREATH);
  breath.frustumCulled = false;
  breath.userData.noCast = true;
  scene.add(hose, breath);
  const pts = Array.from({ length: HOSE + 1 }, () => new THREE.Vector3()), up = new THREE.Vector3(0, 1, 0), d = new THREE.Vector3();
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sv = new THREE.Vector3(), head = new THREE.Vector3(), top = new THREE.Vector3(), mid = new THREE.Vector3();
  const puffs = Array.from({ length: BREATH }, () => ({ x: 0, y: -999, z: 0, age: 9 }));
  let next = 0, slack = 0, lent = null;
  return {
    helmet, tier,
    update(at, { line, top: to, reach, taut, out, depth, hand }, t, dt) {
      // (the deep lamp's light is the lantern you carry ashore, moved up onto the helmet; the lantern itself stays aboard)
      if (lamp && hand && !lent) { lent = { hand, parent: hand.light.parent, y: hand.light.position.y }; lamp.add(hand.light); hand.light.position.set(0, 0, 0.5); hand.group.visible = false; }
      explorer.head.getWorldPosition(head);
      if (!Number.isFinite(head.y) || Math.hypot(head.x - at.x, head.z - at.z) > 3) head.set(at.x, at.y + 1.6, at.z);
      else head.y += 0.3;
      // the curve: from the helmet back to the line and up it to the ship, sagging while slack
      const r = Math.hypot(at.x - line.x, at.z - line.z), want = taut ? 0 : clamp(1 - r / reach, 0, 1);
      slack += (want - slack) * Math.min(1, dt * 4);
      top.set(to?.x ?? line.x, to?.y ?? -1.2, to?.z ?? line.z);
      mid.set((head.x + top.x) / 2, Math.max(head.y, -depth + 0.4 + slack * 2), (head.z + top.z) / 2);
      mid.y = Math.max(-depth + 0.3, mid.y - slack * Math.min(6, r * 0.4));
      for (let i = 0; i <= HOSE; i++) {
        const s = i / HOSE, a = (1 - s) * (1 - s), b = 2 * (1 - s) * s, c = s * s;
        pts[i].set(head.x * a + mid.x * b + top.x * c, head.y * a + mid.y * b + top.y * c, head.z * a + mid.z * b + top.z * c);
      }
      for (let i = 0; i < HOSE; i++) {
        d.subVectors(pts[i + 1], pts[i]);
        const len = d.length() || 1e-3, fat = tier >= 2 && i % 6 === 3 ? 1.5 : 1;
        q.setFromUnitVectors(up, d.divideScalar(len));
        m4.compose(pts[i], q, sv.set(fat, len, fat));
        hose.setMatrixAt(i, m4);
      }
      hose.instanceMatrix.needsUpdate = true;
      // a breath of bubbles every second or so, rising and wobbling; none once the air is gone
      if (!out && (next -= dt) <= 0) {
        next = 1.1;
        for (let k = 0; k < 4; k++) { const p = puffs.find((b) => b.age > 3) || puffs[0]; Object.assign(p, { x: head.x + (k - 1.5) * 0.05, y: head.y + 0.2 + k * 0.08, z: head.z, age: k * 0.05 }); }
      }
      puffs.forEach((p, i) => {
        p.age += dt; p.y += dt * (0.9 + i % 3 * 0.15);
        const gone = p.age > 3 || p.y > -0.1;
        m4.compose(d.set(p.x + Math.sin(t * 5 + i) * 0.05, gone ? -999 : p.y, p.z), q.identity(), sv.setScalar(1 + p.age * 0.3));
        breath.setMatrixAt(i, m4);
      });
      breath.instanceMatrix.needsUpdate = true;
      if (beam) beam.material.opacity = 0.07 + 0.03 * Math.sin(t * 2.1);
    },
    dispose() {
      if (lent) { lent.parent?.add(lent.hand.light); lent.hand.light.position.set(0, lent.y, 0); lent.hand.group.visible = true; }
      helmet.removeFromParent();
      plate?.removeFromParent();
      if (face) face.visible = true;
      hose.removeFromParent(); breath.removeFromParent();
      hose.dispose(); breath.dispose();
      for (const g of own) g.dispose();
      for (const m of mats) m.dispose();
    },
  };
}

/**
 * Over the pose on foot. ctx.dive: { bell: in an air bell, haul: the hose is
 * hauling you up }. Everything eases in, so stepping into a bell or off the
 * sand is never a snap.
 */
export function poseDive(ex, dt, t, ctx) {
  dt = Math.min(dt, 1 / 20);
  const S = ctx.dive, D = (ex._dive ||= { bell: 0, haul: 0, on: 0, t: -1 });
  const bell = D.bell = damp(D.bell, S.bell ? 1 : 0, 5, dt), haul = D.haul = damp(D.haul, S.haul ? 1 : 0, 4, dt);
  const move = ex.move, run = ex.stride, air = ex.air, slow = Math.sin(t * 1.7);
  // leaning into the water as you walk, more when you push; upright again in a bell
  ex.torso.rotation.x += (0.16 * move + 0.1 * run) * (1 - bell) * (1 - air) - 0.12 * bell - 0.1 * haul;
  // the helmet is heavy: the head rides steady, tips back up into the air of a bell
  ex.head.rotation.x += 0.1 * move * (1 - bell) - 0.42 * bell - 0.3 * haul;

  // The arms are the dive's own, set whole and never added to the pose on foot:
  // that eases on from wherever the arms were left, so whatever is added is added
  // again every frame, and the hands end up inside the helmet.
  // (eased in after a ladder, which has its own way of holding them)
  if (Math.abs(t - D.t) > 0.25) D.on = 0;
  D.t = t;
  const on = D.on = damp(D.on, 1, 10, dt);
  const up = Math.max(0, ex.rise), down = Math.max(0, -ex.rise), sink = Math.max(0, ex.crouch), reach = Math.cos(TAU * (ex.gait + 0.04)) * move;
  for (const A of Object.values(ex.arms)) {
    const s = A.side, fwd = -s * reach, paddle = Math.sin(t * 3.1 + s * 0.6);
    // on the sand, sculling: held out from the sides, the hands sweeping slowly
    let x = 0.4 * Math.sin(t * 1.7 + s) * (1 - 0.5 * move) - (0.3 + 0.3 * run) * fwd, z = 1.05 + 0.2 * slow + sink, e = -0.9 - 0.4 * run - 0.15 * fwd;
    // floating: out to the sides, clear of the helmet, pushing down on the water going up and lifted by it coming down
    x = lerp(x, -0.2 + 0.15 * paddle, air); z = lerp(z, 1.4 - 0.5 * up + 0.45 * down + 0.1 * paddle, air); e = lerp(e, -0.45 - 0.1 * paddle, air);
    // in a bell: let down again
    x = lerp(x, x * 0.6 - 0.1, bell); z = lerp(z, 0.45 + 0.06 * slow, bell); e = lerp(e, -0.6, bell);
    // hauled up: both hands up for the hose, either side of the helmet
    x = lerp(x, -2.7, haul); z = lerp(z, 0.4, haul); e = lerp(e, -0.5, haul);
    const sh = A.shoulder.rotation, el = A.elbow.rotation;
    sh.set(lerp(sh.x, x, on), 0, lerp(sh.z, s * z, on));
    el.set(lerp(el.x, e, on), 0, lerp(el.z, 0, on));
  }
  // hanging from the hose the legs trail, turning slowly
  if (haul > 0.01) ex.root.rotation.z = Math.sin(t * 1.3) * 0.08 * haul;
}

/** Off the sand again: nothing of the dive's pose left over. */
export function restDive(ex) {
  if (ex._dive) ex._dive = null;
}
