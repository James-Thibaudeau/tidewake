// Boat part: the paper lantern at the masthead (Phase 22.6): Lanternfall's keepsake, hung at the paint yard
// (paints.js, the `masthead` part). A crook off the top of the mast, and a paper lantern swinging from it that
// lights at dusk like the ones on that town's stair. Built the first time a ship wears one.
// Methods are mixed into Boat (see ../boat.js), so `this` is the boat.
import * as THREE from 'three';
import { TAU, smoothstep } from '../util.js';
import { part } from '../explorer.js';
import { glowBoost } from '../toon.js';
import { decoMesh, softHalo } from './parts.js';

// each lantern: its paper by day, lit, and the glow round it
const LOOKS = { paperLantern: { paper: '#e8743a', rib: '#b9502a', cap: '#5b2f22', lit: 0xffa24a, halo: 0xff9440 } };
// how far out the crook reaches and how high over the masthead it stands; further out where a lantern of the ship's own is up there.
// It points forward of the starboard beam, clear of the flag, and shows from astern and from abeam alike
const CROOK = { out: 0.5, clear: 0.95, up: 0.74, turn: 0.8 };

export class BoatMastLantern {
  /** Hang the lantern the livery names, or take it down. Run by applyColors (boat/livery.js) and by every new rig. */
  applyMastLantern() {
    const id = this.livery?.masthead || null, K = LOOKS[id];
    if (this.mastLantern) this.mastLantern.group.visible = !!K && !this.dismasted;
    if (!K) return;
    const L = this.mastLantern ||= this.buildMastLantern(K), wide = this.levels.lantern === 5;
    L.group.visible = !this.dismasted;
    L.group.position.copy(this.mastTop);
    if (L.wide === wide) return;
    L.wide = wide;
    const out = wide ? CROOK.clear : CROOK.out;
    L.arm.scale.x = out / CROOK.out;
    L.hang.position.set(-Math.cos(CROOK.turn) * out, CROOK.up, Math.sin(CROOK.turn) * out);
  }

  buildMastLantern(K) {
    const group = new THREE.Group(), hang = new THREE.Group(), IRON = '#3a3430';
    const arm = decoMesh([
      part(new THREE.CylinderGeometry(0.03, 0.035, CROOK.up + 0.1, 5), IRON, { y: (CROOK.up - 0.1) / 2 }),
      part(new THREE.CylinderGeometry(0.024, 0.024, CROOK.out + 0.06, 5), IRON, { x: -CROOK.out / 2, y: CROOK.up, rz: Math.PI / 2 }),
    ], true);
    // (hung by its ring, so it swings about the end of the arm)
    const rings = [part(new THREE.CylinderGeometry(0.008, 0.008, 0.1, 4), IRON, { y: -0.05 }),
      part(new THREE.CylinderGeometry(0.1, 0.12, 0.04, 10), K.cap, { y: -0.11 }), part(new THREE.CylinderGeometry(0.12, 0.1, 0.04, 10), K.cap, { y: -0.57 }),
      part(new THREE.CylinderGeometry(0.012, 0.03, 0.12, 6), K.cap, { y: -0.65 })];
    for (const [y, r] of [[-0.22, 0.186], [-0.34, 0.207], [-0.46, 0.186]]) rings.push(part(new THREE.TorusGeometry(r, 0.01, 4, 14), K.rib, { y, rx: Math.PI / 2 }));
    hang.add(decoMesh(rings, true));
    const prof = [[0.1, -0.56], [0.165, -0.5], [0.2, -0.4], [0.205, -0.34], [0.2, -0.28], [0.165, -0.18], [0.1, -0.12]];
    const mat = new THREE.MeshBasicMaterial({ color: K.paper });
    hang.add(new THREE.Mesh(new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 14, 0, TAU), mat));
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: softHalo(), color: K.halo, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
    halo.position.y = -0.34;
    hang.add(halo);
    hang.scale.setScalar(1.18);
    arm.rotation.y = CROOK.turn;
    group.add(arm, hang);
    this.model.add(group);
    return { group, arm, hang, mat, halo, wide: null, day: new THREE.Color(K.paper), lit: new THREE.Color(K.lit) };
  }

  /** Each frame: it hangs straight down whatever the ship does, a moment late, and lights at dusk. */
  swingMastLantern(t, night) {
    const L = this.mastLantern;
    if (!L?.group.visible) return;
    L.hang.rotation.z = -this.group.rotation.z * 0.8 + Math.sin(t * 1.9) * 0.07;
    L.hang.rotation.x = -this.group.rotation.x * 0.8 + Math.sin(t * 1.5 + 1) * 0.05;
    const on = smoothstep(0.12, 0.4, night), flicker = 1 + Math.sin(t * 7.3) * 0.03 + Math.sin(t * 3.1) * 0.03;
    L.mat.color.copy(L.day).multiplyScalar(0.92).lerp(L.lit, on).multiplyScalar(1 + (glowBoost.value - 1) * 0.55 * on);
    L.halo.material.opacity = on * 0.8 * flicker;
    L.halo.scale.setScalar(1.7 * flicker);
    L.halo.visible = on > 0.01;
  }
}
