// Fireballs (docs/feature-plan.md, Phase 13): what the mountain throws at the channel
// during the run, drawn and sounded. Where each one lands and what it costs is decided
// by eruption-rules.js and eruption-run.js; this file only shows it coming:
//   - a glowing ring on the water where it will land, tightening as it comes;
//   - the ball itself, falling on an arc out of the summit, with a streak behind it;
//   - a falling whistle, then the splash, a column of steam and a thump;
//   - a small fire on a deck it hits, for show, for a few seconds.
// Pooled meshes and glow sprites, no lights (adding one recompiles every shader).
import * as THREE from 'three';
import { ERUPTION } from './config.js';
import { glowTexture } from './world.js';
import { glowBoost } from './toon.js';
import { waveHeight } from './waves.js';
import { lerp, clamp, smoothstep } from './util.js';

const POOL = 14, TRAIL = 5;
const FIRE = 0xff6a20, HOT = 0xffc070;

export class Fireballs {
  constructor(game) {
    this.game = game;
    this.shots = [];      // live: { x, z, t, F, aimed, from: {x, y, z}, slot, onLand }
    this.slots = null;    // built the first time one is thrown
    this.decks = [];      // fires on deck: { boat, t, group }
  }

  build() {
    const scene = this.game.scene, glow = glowTexture();
    const ringGeo = new THREE.RingGeometry(0.84, 1, 48).rotateX(-Math.PI / 2);
    const discGeo = new THREE.CircleGeometry(1, 32).rotateX(-Math.PI / 2);
    const ballGeo = new THREE.IcosahedronGeometry(2.4, 1);
    const add = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
    this.ballMat = new THREE.MeshBasicMaterial({ color: HOT });
    this.slots = Array.from({ length: POOL }, () => {
      const ring = new THREE.Mesh(ringGeo, add(FIRE, 0.8)), disc = new THREE.Mesh(discGeo, add(FIRE, 0.12));
      const ball = new THREE.Mesh(ballGeo, this.ballMat);
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: 0xff8030, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
      halo.scale.setScalar(26);
      const trail = Array.from({ length: TRAIL }, (_, i) => {
        const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: 0xff7028, transparent: true, opacity: 0.6 * (1 - i / TRAIL), blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
        s.scale.setScalar(14 * (1 - i / (TRAIL + 1)));
        return s;
      });
      for (const o of [ring, disc, ball, halo, ...trail]) { o.visible = false; o.frustumCulled = false; o.renderOrder = 3; scene.add(o); }
      return { ring, disc, ball, halo, trail, busy: false };
    });
  }

  /**
   * Throw one: it lands at (shot.x, shot.z) in shot.t seconds, out of `from` (the summit,
   * { x, y, z }). `onLand(shot)` is called as it hits the water.
   */
  throw(shot, from, onLand) {
    if (!this.slots) this.build();
    const slot = this.slots.find((s) => !s.busy);
    if (!slot) { onLand?.(shot); return null; }
    slot.busy = true;
    const S = { ...shot, F: shot.t, from, slot, onLand, arc: 90 + Math.hypot(from.x - shot.x, from.z - shot.z) * 0.18 };
    this.shots.push(S);
    const b = this.game.boat.pos, d = Math.hypot(b.x - shot.x, b.z - shot.z);
    this.game.audio.play('whistle', { dur: shot.t, volume: clamp(1.15 - d / 380, 0.12, 1) });
    return S;
  }

  /** Where a shot is `u` of the way down (0 at the summit, 1 in the water). */
  at(S, u, out) {
    out.set(lerp(S.from.x, S.x, u), lerp(S.from.y, 0, u) + S.arc * 4 * u * (1 - u), lerp(S.from.z, S.z, u));
    return out;
  }

  update(dt, time) {
    if (!this.slots) return;
    const v = this._v ||= new THREE.Vector3();
    this.ballMat.color.set(HOT).multiplyScalar(Math.min(glowBoost.value, 1.8));
    for (let i = this.shots.length - 1; i >= 0; i--) {
      const S = this.shots[i], L = S.slot;
      S.t -= dt;
      const u = clamp(1 - S.t / S.F, 0, 1);
      // the ring tightens to the size of a near miss, pulsing faster as it comes
      const y = waveHeight(S.x, S.z) + 0.35, r = lerp(ERUPTION.near * 2.4, ERUPTION.near, smoothstep(0, 1, u));
      L.ring.position.set(S.x, y, S.z); L.ring.scale.setScalar(r);
      L.ring.material.opacity = 0.55 + 0.4 * Math.sin(time * (6 + u * 18));
      L.disc.position.set(S.x, y - 0.05, S.z); L.disc.scale.setScalar(ERUPTION.direct + r * 0.3);
      // the ball on its arc, the streak behind it
      this.at(S, u, v);
      L.ball.position.copy(v); L.halo.position.copy(v);
      L.trail.forEach((s, k) => this.at(S, Math.max(0, u - (k + 1) * 0.035), s.position));
      for (const o of [L.ring, L.disc, L.ball, L.halo, ...L.trail]) o.visible = true;
      if (S.t <= 0) {
        this.shots.splice(i, 1);
        this.free(L);
        this.splash(S);
        S.onLand?.(S);
      }
    }
    // fires on deck
    for (let i = this.decks.length - 1; i >= 0; i--) {
      const D = this.decks[i];
      D.t -= dt;
      const f = 0.75 + 0.25 * Math.sin(time * 9 + i) * Math.sin(time * 3.7);
      D.flames.forEach((m, k) => m.scale.set(f, f * (1.1 + 0.25 * Math.sin(time * 7 + k * 2)), f));
      D.group.scale.setScalar(clamp(D.t / 1.2, 0, 1));
      if (D.t <= 0) { D.boat.group.remove(D.group); this.decks.splice(i, 1); D.done?.(); }
    }
  }

  free(L) {
    L.busy = false;
    for (const o of [L.ring, L.disc, L.ball, L.halo, ...L.trail]) o.visible = false;
  }

  /** The splash, the steam, the thump. */
  splash(S) {
    const g = this.game, b = g.boat.pos, d = Math.hypot(b.x - S.x, b.z - S.z), puffs = g.seaEvents?.sprays();
    g.audio.play('fireball', { volume: clamp(1.2 - d / 420, 0.1, 1), delay: d / 1400 });
    if (!puffs) return;
    puffs.splash(S.x, S.z, 14, 7, 12, 1.4);
    const y = waveHeight(S.x, S.z);
    for (let i = 0; i < 8; i++) puffs.emit(S.x + (Math.random() - 0.5) * 4, y + i * 0.8, S.z + (Math.random() - 0.5) * 4, (Math.random() - 0.5) * 1.5, 5 + Math.random() * 4, (Math.random() - 0.5) * 1.5, 2.2 + Math.random() * 1.6, 2.4 + Math.random(), -0.6);
  }

  /** A small fire on `boat`'s deck for `seconds`, for show. `done` is called when it is out. */
  deckFire(boat, seconds = ERUPTION.deck, done = null) {
    const old = this.decks.find((D) => D.boat === boat);
    if (old) { old.t = Math.max(old.t, seconds); return; }
    if (!this.flameMat) {
      this.flameMat = new THREE.MeshBasicMaterial({ color: 0xff7a26 });
      this.flameGeo = new THREE.ConeGeometry(0.35, 1.1, 5).translate(0, 0.55, 0);
    }
    const group = new THREE.Group();
    const flames = [[0, 0.2], [0.35, -0.3], [-0.3, -0.5]].map(([x, z]) => { const m = new THREE.Mesh(this.flameGeo, this.flameMat); m.position.set(x, 1.5, z); group.add(m); return m; });
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: 0xff8a30, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    glow.position.set(0, 2.2, -0.2); glow.scale.setScalar(5);
    group.add(glow);
    boat.group.add(group);
    this.decks.push({ boat, t: seconds, group, flames, done });
  }

  /** Put everything out (the run is over, or a voyage was loaded). */
  clear() {
    for (const S of this.shots) this.free(S.slot);
    this.shots.length = 0;
    for (const D of this.decks) D.boat.group.remove(D.group);
    this.decks.length = 0;
  }
}
