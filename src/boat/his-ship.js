// Boat part: grandfather's ship (Phase 10.4), a hull style of its own and not
// a tier: bigger than any of them (SIZE_SCALE[HIS]) and more ornate. On the
// same hull and deck as every tier, so the rig, the sails, the helm, the
// anchor, the livery and the wake all work as they do on your own ship:
//   - raised bulwarks along her quarters, swept up to the stern, with a gilded
//     cap rail and carved scrollwork along them and round the stern;
//   - his cabin's gallery over the stern, its windows lit after dusk, a blank
//     nameboard under them and a balustrade above;
//   - his lantern on the taffrail and a brass bell by the helm;
//   - always a bowsprit, and a small mizzen mast aft, just for looks (its sail
//     takes the ship's cloth and furls with the main; it adds no speed).
// Her wood, strake and rails are painted by the paint yard as any hull's are
// (the boat's own hull and trim materials). Nothing here changes a stat.
// Methods are mixed into Boat (see ../boat.js), so `this` is the boat.
import * as THREE from 'three';
import { toon } from '../toon.js';
import { smoothstep } from '../util.js';
import { mergeParts } from '../explorer.js';
import { part } from './made-of.js';
import { madeOf } from '../render/surface-geo.js';
import { GOLD, BRASS, SAIL_BASE, sideAt, bandGeo, softHalo, decoMesh, thinInk, ropePart, V3 } from './parts.js';

// The gallery over the stern, the mizzen stepped on its roof, and his lantern on the taffrail.
const GAL = { w: 2.3, z0: -3.2, z1: -4.05, y0: 0.22, y1: 1.5 };
const MIZ = { z: -3.62, foot: GAL.y1, top: 5.7, boom: 2.8, out: 1.5 };
const LAMP = { y: 2.2, z: GAL.z1 - 0.06 };
const DAY_GLASS = '#2b3a44', LIT = '#ffc46a';
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);

export class BoatHisShip {
  /** Her hull's own parts: one group, shown when the boat is his ship (boat/model.js buildHullTiers). */
  hisHull() {
    const grp = new THREE.Group();
    const wood = [], trim = [], gilt = [], panes = [];
    const W = '#ffffff', W2 = '#e2e2e2';   // (painted by the hull's own material: vertex colours only shade it)

    // ---- along her sides: a gilded rub rail, a row of ports, scrollwork at the bow
    gilt.push(part(bandGeo(0.66, 0.75, 0.03), GOLD), part(bandGeo(0.08, 0.14, 0.015), GOLD));
    for (const side of [-1, 1]) {
      for (const z of [-2.2, -1.3, -0.4, 0.5, 1.4]) {
        const S = sideAt(z, 0.3, side, 0.015);
        gilt.push(part(new THREE.TorusGeometry(0.085, 0.024, 6, 14), GOLD, { x: S.x, y: 0.3, z: S.z, ry: S.yaw }));
        const q = sideAt(z, 0.3, side, 0.01);
        panes.push(part(new THREE.CircleGeometry(0.07, 12), W, { x: q.x, y: 0.3, z: q.z, ry: S.yaw }));
      }
      for (const [z, y, r] of [[2.6, 0.55, 0.22], [3.05, 0.6, 0.16], [2.2, 0.2, 0.18]]) {
        const S = sideAt(z, y, side, 0.03);
        gilt.push(part(new THREE.TorusGeometry(r, 0.03, 4, 16, Math.PI * 1.5), GOLD, { x: S.x, y, z: S.z, ry: S.yaw, rz: z * 2.1 }));
      }
      // ---- her quarters: bulwarks swept up to the stern, capped in gold, with scrolls carved along them
      const rise = (z) => 0.12 + 0.5 * smoothstep(-1.2, -3.2, z);
      for (let z = -3.0; z <= -1.19; z += 0.4) {
        const h = rise(z), S = sideAt(z, 1.1, side, -0.06);
        wood.push(part(box(0.44, h, 0.09), z < -2 ? W : W2, { x: S.x, y: 1.08 + h / 2, z: S.z, ry: S.yaw }));
        gilt.push(part(box(0.46, 0.05, 0.14), GOLD, { x: S.x, y: 1.1 + h, z: S.z, ry: S.yaw, rx: 0 }));
        const O = sideAt(z, 1.1, side, 0.0);
        if (h > 0.3) gilt.push(part(new THREE.TorusGeometry(h * 0.3, 0.022, 4, 12, Math.PI * 1.5), GOLD, { x: O.x, y: 1.1 + h * 0.5, z: O.z, ry: S.yaw, rz: z * 2.6 }));
      }
      gilt.push(part(new THREE.SphereGeometry(0.07, 8, 6), GOLD, { x: side * 1.24, y: 1.78, z: -3.18 }));
      // deck lockers by the mast
      wood.push(part(box(0.42, 0.3, 0.7), W2, { x: side * 0.78, y: 1.15, z: -1.25 }));
      gilt.push(part(box(0.46, 0.05, 0.74), GOLD, { x: side * 0.78, y: 1.31, z: -1.25 }));
    }

    // ---- his cabin's gallery over the stern
    const gz = (GAL.z0 + GAL.z1) / 2, gd = GAL.z0 - GAL.z1, gy = (GAL.y0 + GAL.y1) / 2, gh = GAL.y1 - GAL.y0;
    wood.push(part(box(GAL.w, gh, gd), W, { y: gy, z: gz }));
    wood.push(part(box(GAL.w * 0.78, 0.26, gd * 0.7), W2, { y: GAL.y0 - 0.1, z: gz + 0.1 }));            // the knee under it
    trim.push(part(box(GAL.w + 0.14, 0.08, gd + 0.12), W, { y: GAL.y1 + 0.04, z: gz }));                 // its roof's edge
    trim.push(part(box(GAL.w + 0.06, 0.06, gd + 0.06), W, { y: 0.72, z: gz }));                          // the sill
    trim.push(part(box(1.5, 0.2, 0.04), W, { y: 0.5, z: GAL.z1 - 0.03 }));                               // the nameboard, blank
    for (const y of [0.37, 0.63]) gilt.push(part(box(1.56, 0.03, 0.05), GOLD, { y, z: GAL.z1 - 0.035 }));
    // gallery windows: five across the stern, one on each quarter
    for (let k = 0; k < 5; k++) {
      const x = -0.84 + k * 0.42;
      panes.push(part(box(0.3, 0.44, 0.03), W, { x, y: 1.06, z: GAL.z1 - 0.02 }));
      gilt.push(part(box(0.035, 0.5, 0.05), GOLD, { x: x - 0.21, y: 1.06, z: GAL.z1 - 0.03 }));
      gilt.push(part(box(0.3, 0.025, 0.05), GOLD, { x, y: 1.06, z: GAL.z1 - 0.035 }));
    }
    gilt.push(part(box(0.035, 0.5, 0.05), GOLD, { x: 1.05, y: 1.06, z: GAL.z1 - 0.03 }));
    for (const side of [-1, 1]) {
      panes.push(part(box(0.03, 0.44, 0.42), W, { x: side * (GAL.w / 2 + 0.02), y: 1.06, z: gz }));
      for (const dz of [-0.23, 0.23]) gilt.push(part(box(0.05, 0.5, 0.035), GOLD, { x: side * (GAL.w / 2 + 0.03), y: 1.06, z: gz + dz }));
      // scrolls at the gallery's corners, and a carved drop under each
      gilt.push(part(new THREE.TorusGeometry(0.16, 0.03, 4, 14, Math.PI * 1.5), GOLD, { x: side * (GAL.w / 2 - 0.02), y: 0.5, z: GAL.z1 - 0.04, rz: side > 0 ? 0.4 : 2.0 }));
      gilt.push(part(new THREE.ConeGeometry(0.06, 0.2, 6), GOLD, { x: side * (GAL.w / 2 - 0.08), y: GAL.y0 - 0.06, z: GAL.z1 + 0.06, rx: Math.PI }));
    }
    gilt.push(part(new THREE.TorusGeometry(0.34, 0.04, 5, 18, Math.PI), GOLD, { y: 1.3, z: GAL.z1 - 0.04 }));   // the carved arch over the windows
    gilt.push(part(new THREE.SphereGeometry(0.06, 8, 6), GOLD, { y: 1.68, z: GAL.z1 - 0.04 }));
    // the balustrade round the gallery's roof
    const railY = GAL.y1 + 0.42;
    for (let k = 0; k < 9; k++) {
      const x = -GAL.w / 2 + 0.08 + (k * (GAL.w - 0.16)) / 8;
      if (Math.abs(x) > 0.1) gilt.push(part(new THREE.CylinderGeometry(0.025, 0.032, 0.36, 5), GOLD, { x, y: GAL.y1 + 0.24, z: GAL.z1 + 0.07 }));
    }
    gilt.push(part(box(GAL.w, 0.05, 0.07), GOLD, { y: railY, z: GAL.z1 + 0.07 }));
    for (const side of [-1, 1]) {
      gilt.push(part(box(0.07, 0.05, gd - 0.1), GOLD, { x: side * (GAL.w / 2 - 0.05), y: railY, z: gz }));
      for (const dz of [-0.2, 0.15]) gilt.push(part(new THREE.CylinderGeometry(0.025, 0.032, 0.36, 5), GOLD, { x: side * (GAL.w / 2 - 0.05), y: GAL.y1 + 0.24, z: gz + dz }));
    }

    // ---- his lantern on the taffrail
    const dark = '#2b2b33';
    gilt.push(part(new THREE.CylinderGeometry(0.035, 0.045, LAMP.y - GAL.y1 - 0.2, 6), BRASS, { y: (LAMP.y - 0.2 + GAL.y1) / 2, z: LAMP.z + 0.13 }));
    gilt.push(part(box(0.3, 0.05, 0.3), BRASS, { y: LAMP.y - 0.2, z: LAMP.z }));
    gilt.push(part(new THREE.ConeGeometry(0.24, 0.2, 4), dark, { y: LAMP.y + 0.3, z: LAMP.z, ry: Math.PI / 4 }));
    gilt.push(part(new THREE.TorusGeometry(0.06, 0.014, 4, 10), BRASS, { y: LAMP.y + 0.44, z: LAMP.z }));
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) gilt.push(part(box(0.025, 0.38, 0.025), BRASS, { x: sx * 0.12, y: LAMP.y, z: LAMP.z + sz * 0.12 }));

    // ---- a brass bell by the helm, on its own little gallows
    const bx = 0.62, bz = -1.95;
    for (const dx of [-0.16, 0.16]) gilt.push(part(new THREE.CylinderGeometry(0.03, 0.035, 0.66, 6), '#4a2f1c', { x: bx + dx, y: 1.33, z: bz }));
    gilt.push(part(box(0.44, 0.06, 0.08), '#4a2f1c', { x: bx, y: 1.68, z: bz }));
    gilt.push(part(new THREE.CylinderGeometry(0.05, 0.13, 0.2, 10), BRASS, { x: bx, y: 1.5, z: bz }));
    gilt.push(part(new THREE.TorusGeometry(0.13, 0.02, 4, 12), GOLD, { x: bx, y: 1.4, z: bz, rx: Math.PI / 2 }));
    gilt.push(part(new THREE.SphereGeometry(0.035, 6, 4), dark, { x: bx, y: 1.37, z: bz }));

    // ---- always a bowsprit (where the tiers' is: boat/rig.js takes the jib's tack from it)
    gilt.push(part(new THREE.CylinderGeometry(0.07, 0.11, 2.3, 8), '#4a2f1c', { y: 1.37, z: 4.32, rx: Math.PI / 2 - 0.36 }));
    gilt.push(part(new THREE.SphereGeometry(0.1, 8, 6), GOLD, { y: 1.77, z: 5.42 }));
    gilt.push(part(new THREE.CylinderGeometry(0.115, 0.115, 0.08, 10), GOLD, { y: 1.2, z: 3.85, rx: Math.PI / 2 - 0.36 }));

    // ---- the mizzen: a short mast on the gallery's roof, a boom out over the stern
    const top = MIZ.top;
    gilt.push(part(new THREE.CylinderGeometry(0.05, 0.08, top - MIZ.foot, 7), '#4a2f1c', { y: (top + MIZ.foot) / 2, z: MIZ.z }));
    gilt.push(part(new THREE.SphereGeometry(0.07, 8, 6), GOLD, { y: top + 0.03, z: MIZ.z }));
    gilt.push(part(new THREE.CylinderGeometry(0.035, 0.045, MIZ.out + 0.15, 6), '#4a2f1c', { y: MIZ.boom - 0.05, z: MIZ.z - MIZ.out / 2, rx: Math.PI / 2 }));
    gilt.push(ropePart(V3(0, top - 0.2, MIZ.z), V3(0, MIZ.boom, MIZ.z - MIZ.out), 0, 0.012));
    for (const side of [-1, 1]) gilt.push(ropePart(V3(0, top - 0.4, MIZ.z), V3(side * (GAL.w / 2 - 0.06), railY, GAL.z0 - 0.15), 0, 0.014));

    // the painted parts take the boat's own hull and trim materials, so the paint yard reaches them
    const woodGeo = mergeParts(wood);
    grp.add(new THREE.Mesh(woodGeo, this.hullMat), new THREE.Mesh(woodGeo, thinInk));
    grp.add(new THREE.Mesh(mergeParts(trim), this.trimMat));
    grp.add(new THREE.Mesh(madeOf(bandGeo(0.4, 0.5, 0.014), 'planed', 2), this.hisStrakeMat = toon('#f1e6c8', { side: THREE.DoubleSide })));
    grp.add(decoMesh(gilt, true));
    // the glass: dark by day, warm after dusk (one material for every pane and port)
    this.hisPaneMat = new THREE.MeshBasicMaterial({ color: DAY_GLASS, side: THREE.DoubleSide });
    grp.add(new THREE.Mesh(mergeParts(panes), this.hisPaneMat));
    this.hisLampMat = new THREE.MeshBasicMaterial({ color: LIT });
    const glass = new THREE.Mesh(box(0.22, 0.34, 0.22), this.hisLampMat);
    glass.position.set(0, LAMP.y, LAMP.z);
    this.hisHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: softHalo(), color: 0xffc070, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    this.hisHalo.position.copy(glass.position);
    grp.add(glass, this.hisHalo);
    // the mizzen sail: a small triangle from the mast out along its boom (it hangs from the boom's height)
    const tri = new THREE.BufferGeometry();
    const H = top - 0.35 - MIZ.boom;
    tri.setAttribute('position', new THREE.Float32BufferAttribute([0, 0.06, -0.06, 0, H, -0.06, 0, 0.1, -MIZ.out, 0.1, H * 0.42, -MIZ.out * 0.4], 3));
    tri.setIndex([0, 3, 1, 0, 2, 3, 1, 3, 2]);
    tri.computeVertexNormals();
    this.mizzenMat = toon(SAIL_BASE[0], { side: THREE.DoubleSide });
    this.mizzen = new THREE.Mesh(tri, this.mizzenMat);
    this.mizzen.position.set(0, MIZ.boom, MIZ.z);
    grp.add(this.mizzen);
    return grp;
  }

  /** Every frame she is the ship being sailed: her glass and lantern light after dusk, and the mizzen furls with the main. */
  animateHis(t, night) {
    const on = smoothstep(0.15, 0.45, night);
    this.hisPaneMat.color.set(DAY_GLASS).lerp(_lit, on);
    this.hisLampMat.color.set('#8a7a5a').lerp(_lit, 0.35 + on * 0.65);
    this.hisHalo.material.opacity = on * (0.8 + Math.sin(t * 3.1) * 0.06);
    this.hisHalo.scale.setScalar(1.1 + on * 0.9);
    this.mizzen.scale.y = Math.max(0.1, this.sailVis);
  }
}
const _lit = new THREE.Color(LIT);
