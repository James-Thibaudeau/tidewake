// Fireballs (docs/feature-plan.md, Phase 13): what the mountain throws at the channel
// during the run, drawn and sounded. Where each one lands and what it costs is decided
// by eruption-rules.js and eruption-run.js; this file only shows it coming:
//   - a glowing ring on the water where it will land, tightening as it comes;
//   - the ball itself, falling on an arc out of the summit, with a streak behind it;
//   - a falling whistle, then a big splash (a column of water, a crown of drops, a ring of
//     foam and a flash), and once the water has fallen back, a cloud of steam;
//   - a small fire on a deck it hits, for show, for a few seconds.
// Pooled meshes and glow sprites, no lights (adding one recompiles every shader).
import * as THREE from 'three';
import { ERUPTION } from './config.js';
import { glowTexture } from './world.js';
import { glowBoost } from './toon.js';
import { waveHeight } from './waves.js';
import { Puffs } from './sea-life.js';
import { lerp, clamp, smoothstep } from './util.js';

const POOL = 14, TRAIL = 5;
// the splash: how long the foam ring and the flash last, when the steam comes, how big the ring grows
const SPLASH = { life: 1.6, steamAt: 0.55, steamFor: 1.2, ring: 22 };
const FIRE = 0xff6a20, HOT = 0xffc070;

export class Fireballs {
  constructor(game) {
    this.game = game;
    this.shots = [];      // live: { x, z, t, F, aimed, from: {x, y, z}, slot, onLand }
    this.slots = null;    // built the first time one is thrown
    this.decks = [];      // fires on deck: { boat, t, group }
    this.bursts = [];     // splashes still going: { x, z, y, t, ring, flash, steam }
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
    // the splash's own spray (so a volley doesn't take the whales' and the bow's), and its steam, greyer
    // white and lit from within, so it reads as water even under the ash
    this.water = new Puffs(scene, 420);
    this.water.mesh.material = this.water.mesh.material.clone();
    this.water.mesh.material.color.set('#ffffff');
    this.water.mesh.material.emissive.set('#5d6f7c');
    this.steam = new Puffs(scene, 220);
    this.steam.mesh.material = this.steam.mesh.material.clone();
    this.steam.mesh.material.color.set('#b8b2ae');
    const foamGeo = new THREE.RingGeometry(0.55, 1, 40).rotateX(-Math.PI / 2);
    this.foam = Array.from({ length: POOL }, () => {
      const ring = new THREE.Mesh(foamGeo, new THREE.MeshBasicMaterial({ color: 0xf2f7fa, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
      const flash = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: 0xffa050, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
      for (const o of [ring, flash]) { o.visible = false; o.frustumCulled = false; o.renderOrder = 3; scene.add(o); }
      return { ring, flash, busy: false };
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
    this.updateSplashes(dt);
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

  /** The splash and the thump; the steam follows once the water has fallen back (updateSplashes). */
  splash(S) {
    const g = this.game, b = g.boat.pos, d = Math.hypot(b.x - S.x, b.z - S.z), W = this.water, y = waveHeight(S.x, S.z), R = Math.random;
    g.audio.play('fireball', { volume: clamp(1.2 - d / 420, 0.1, 1), delay: d / 1400 });
    // a column thrown straight up, tall and heavy
    for (let i = 0; i < 22; i++) {
      const a = R() * Math.PI * 2, o = R() * 1.6;
      W.emit(S.x + Math.cos(a) * o, y, S.z + Math.sin(a) * o, Math.cos(a) * (0.6 + R() * 2), 17 + R() * 11, Math.sin(a) * (0.6 + R() * 2), 1.5 + R() * 1.3, 1.5 + R() * 0.7, 15);
    }
    // a crown of drops thrown out all round
    for (let i = 0; i < 30; i++) {
      const a = (i / 30) * Math.PI * 2 + R() * 0.3, out = 6 + R() * 6;
      W.emit(S.x + Math.cos(a) * 2.5, y + 0.5, S.z + Math.sin(a) * 2.5, Math.cos(a) * out, 8 + R() * 6, Math.sin(a) * out, 1 + R() * 0.9, 1.1 + R() * 0.6, 14);
    }
    // a ring of foam racing out over the water, and a flash where it went in
    const F = this.foam.find((f) => !f.busy) || this.foam[0];
    F.busy = true;
    this.bursts = this.bursts.filter((B) => B.F !== F);
    this.bursts.push({ x: S.x, z: S.z, y, t: 0, F, steam: 0 });
  }

  updateSplashes(dt) {
    if (!this.water) return;
    this.water.update(dt);
    this.steam.update(dt);
    const R = Math.random, boost = Math.min(glowBoost.value, 1.8);
    for (let i = this.bursts.length - 1; i >= 0; i--) {
      const B = this.bursts[i], { ring, flash } = B.F;
      B.t += dt;
      const k = B.t / SPLASH.life;
      ring.visible = flash.visible = k < 1;
      ring.position.set(B.x, waveHeight(B.x, B.z) + 0.25, B.z);
      ring.scale.setScalar(3 + SPLASH.ring * (1 - Math.pow(1 - Math.min(1, k * 1.4), 3)));
      ring.material.opacity = 0.85 * (1 - smoothstep(0.25, 1, k));
      flash.position.set(B.x, B.y + 4, B.z);
      flash.scale.setScalar(18 + 30 * Math.min(1, B.t * 6));
      flash.material.opacity = 0.9 * Math.max(0, 1 - B.t / 0.35) * boost;
      // once the column has fallen back: steam, boiling off the spot for a while
      const want = B.t < SPLASH.steamAt ? 0 : Math.min(14, Math.floor(((B.t - SPLASH.steamAt) / SPLASH.steamFor) * 14));
      for (; B.steam < want; B.steam++) {
        const a = R() * Math.PI * 2, o = R() * 4;
        this.steam.emit(B.x + Math.cos(a) * o, B.y + 0.5, B.z + Math.sin(a) * o, (R() - 0.5) * 1.2, 3 + R() * 3, (R() - 0.5) * 1.2, 2.8 + R() * 2.2, 3 + R() * 1.5, -0.5);
      }
      if (k >= 1 && B.steam >= 14) { ring.visible = flash.visible = false; B.F.busy = false; this.bursts.splice(i, 1); }
    }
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
    for (const B of this.bursts) { B.F.ring.visible = B.F.flash.visible = false; B.F.busy = false; }
    this.bursts.length = 0;
    this.water?.clear();
    this.steam?.clear();
  }
}
