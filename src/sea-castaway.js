// The castaway's sandbar (Phase 16.2), as the event director's actor: a low
// spit of sand just clear of the swell, foam round its edge, a driftwood post
// with a shirt flapping on it, a little fire in the afternoon, and somebody on
// it waving both arms and jumping. Take them aboard and they wade out to you;
// sail on and a fishing boat comes for them; when it's over, the tide covers
// the sand. The rules (who, when, the phases, the fishing boat's course) are
// CastawayEvent in castaways.js; this file only draws them. The passenger on
// your deck is rescue.js.
import * as THREE from 'three';
import { part as plainPart, merge, propMaterial, thinOutline, propOutline } from './props.js';
import { made, making } from './made.js';
import { glowTexture } from './world.js';
import { waveHeight } from './waves.js';
import { Explorer } from './explorer.js';
import { CastawayEvent } from './castaways.js';
import { headingOf, lerp, smoothstep, TAU } from './util.js';

const PI = Math.PI, part = making(plainPart);
export const SAND_TOP = 0.9;   // the crest of the sand above the still sea, in metres
const SAND_DEEP = 1.4;         // how far down the mound's body goes below the crest
const SAND = { dry: made('sand', '#ecd9a4'), wet: made('wetSand', '#c9ae78'), wood: made('bark', '#9b8466'), grey: made('stone', '#7d7366'), ember: '#ff9a3a', flame: '#ffd36a' };

// ------------------------------------------------------------------ the sand
/** The sandbar, `len` metres long along z: { group, flame, smoke, shirt, foam, spots } (spots: where people stand, the post, the fire). */
export function buildSandbar(len = 12) {
  const group = new THREE.Group();
  const half = len / 2;
  // the mound: a long, low dome of dry sand on a wider, flatter rim of wet sand
  const sand = merge([
    part(new THREE.SphereGeometry(1, 28, 12), SAND.dry, { y: SAND_TOP - SAND_DEEP, sx: 2.6, sy: SAND_DEEP, sz: half }),
    part(new THREE.SphereGeometry(1, 28, 10), SAND.wet, { y: SAND_TOP - SAND_DEEP - 0.25, sx: 3.1, sy: SAND_DEEP, sz: half + 0.6 }),
    // a few shells and a starfish on the crest
    part(new THREE.ConeGeometry(0.12, 0.08, 5), made('shell', '#f6e8dc'), { x: 0.9, y: SAND_TOP - 0.05, z: 1.6 }),
    part(new THREE.ConeGeometry(0.1, 0.06, 5), made('shell', '#f0c9b8'), { x: -1.0, y: SAND_TOP - 0.12, z: -2.2 }),
    part(new THREE.CylinderGeometry(0.22, 0.22, 0.04, 5), '#e8784c', { x: -0.7, y: SAND_TOP - 0.06, z: 2.6, sz: 0.4 }),
  ]);
  group.add(new THREE.Mesh(sand, propMaterial));
  // foam: a pale ring where the sand meets the sea (it rides the swell: see Sandbar.draw)
  const foam = new THREE.Mesh(new THREE.RingGeometry(0.86, 1.08, 40, 1), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7, depthWrite: false, side: THREE.DoubleSide }));
  foam.rotation.x = -PI / 2;
  foam.scale.set(2.9, half + 0.5, 1);
  foam.renderOrder = 2;
  group.add(foam);
  // a driftwood post near one end, a spar lashed across it, and a shirt hung from the spar
  const postZ = half - 1.8;
  const post = merge([
    part(new THREE.CylinderGeometry(0.09, 0.13, 2.6, 6), SAND.wood, { x: 0.9, y: SAND_TOP + 0.9, z: postZ, rz: 0.08 }),
    part(new THREE.CylinderGeometry(0.06, 0.06, 1.4, 5), SAND.wood, { x: 0.95, y: SAND_TOP + 2.0, z: postZ, rz: PI / 2 }),
    part(new THREE.TorusGeometry(0.1, 0.025, 4, 8), made('rope', '#d8c79c'), { x: 0.95, y: SAND_TOP + 2.0, z: postZ, ry: PI / 2 }),
  ]);
  group.add(new THREE.Mesh(post, propMaterial), new THREE.Mesh(post, thinOutline));
  const shirt = new THREE.Group();
  shirt.position.set(0.95, SAND_TOP + 2.0, postZ);
  const cloth = merge([
    part(new THREE.BoxGeometry(0.9, 0.8, 0.04), '#e85a4a', { y: -0.42 }),
    part(new THREE.BoxGeometry(0.34, 0.26, 0.04), '#e85a4a', { x: 0.55, y: -0.18, rz: -0.5 }),
    part(new THREE.BoxGeometry(0.34, 0.26, 0.04), '#e85a4a', { x: -0.55, y: -0.18, rz: 0.5 }),
    part(new THREE.BoxGeometry(0.9, 0.08, 0.05), '#f6efe0', { y: -0.6 }),
  ]);
  shirt.add(new THREE.Mesh(cloth, propMaterial), new THREE.Mesh(cloth, thinOutline));
  shirt.scale.setScalar(0.75);
  group.add(shirt);
  // the little fire: a ring of stones, sticks, and a flame (afternoons only)
  const fireZ = -half + 2.4;
  const fire = new THREE.Group();
  fire.position.set(0.6, SAND_TOP - 0.08, fireZ);
  const stones = [];
  for (let k = 0; k < 7; k++) { const a = (k / 7) * TAU; stones.push(part(new THREE.DodecahedronGeometry(0.13, 0), SAND.grey, { x: Math.cos(a) * 0.36, y: 0.04, z: Math.sin(a) * 0.36, sy: 0.7 })); }
  stones.push(part(new THREE.CylinderGeometry(0.04, 0.04, 0.6, 5), made('bark', '#5a4330'), { y: 0.1, rz: 1.2 }), part(new THREE.CylinderGeometry(0.04, 0.04, 0.6, 5), made('bark', '#5a4330'), { y: 0.12, rz: -1.2, ry: 1.1 }));
  fire.add(new THREE.Mesh(merge(stones), propMaterial));
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.5, 6), new THREE.MeshBasicMaterial({ color: SAND.flame }));
  flame.position.y = 0.32;
  const ember = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.3, 6), new THREE.MeshBasicMaterial({ color: SAND.ember }));
  ember.position.y = 0.24;
  fire.add(flame, ember);
  group.add(fire);
  // its smoke: a few grey puffs that rise and drift and fade
  const smoke = [];
  for (let k = 0; k < 7; k++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: 0xb9b4ac, transparent: true, depthWrite: false, opacity: 0 }));
    s.userData.k = k / 7;
    fire.add(s);
    smoke.push(s);
  }
  return { group, foam, shirt, fire, flame, ember, smoke, spots: { stand: [[0.3, -1.0], [-0.9, -0.7]], post: postZ, fire: fireZ } };
}

// ------------------------------------------------------------------ the goat
/** A white goat, about 1.1 m nose to tail, facing +z: { group, head }. */
export function buildGoat() {
  const white = '#f3efe6', shade = '#d9d2c4', horn = made('shell', '#8d7a62'), hoof = made('shell', '#3b3430');
  const body = [
    part(new THREE.SphereGeometry(0.3, 12, 8), white, { y: 0.62, sx: 0.85, sz: 1.5 }),
    part(new THREE.ConeGeometry(0.05, 0.16, 5), white, { y: 0.74, z: -0.44, rx: -1.1 }), // the tail, up
  ];
  for (const [x, z] of [[0.13, 0.25], [-0.13, 0.25], [0.13, -0.27], [-0.13, -0.27]]) {
    body.push(part(new THREE.CylinderGeometry(0.045, 0.04, 0.45, 5), shade, { x, y: 0.26, z }));
    body.push(part(new THREE.CylinderGeometry(0.05, 0.05, 0.07, 5), hoof, { x, y: 0.04, z }));
  }
  const head = new THREE.Group();
  head.position.set(0, 0.82, 0.42);
  const face = [
    part(new THREE.SphereGeometry(0.14, 10, 8), white, { z: 0.06, sy: 0.9, sz: 1.35 }),
    part(new THREE.CylinderGeometry(0.1, 0.12, 0.26, 7), white, { y: -0.12, z: -0.04, rx: 0.5 }), // the neck
    part(new THREE.ConeGeometry(0.05, 0.16, 5), shade, { y: -0.13, z: 0.17, rx: PI }),             // the beard
    part(new THREE.SphereGeometry(0.03, 6, 4), '#2a2226', { x: 0.1, y: 0.04, z: 0.12 }),
    part(new THREE.SphereGeometry(0.03, 6, 4), '#2a2226', { x: -0.1, y: 0.04, z: 0.12 }),
    part(new THREE.SphereGeometry(0.035, 6, 4), '#c99a92', { y: -0.02, z: 0.25 }),
  ];
  for (const s of [-1, 1]) {
    face.push(part(new THREE.ConeGeometry(0.035, 0.24, 5), horn, { x: s * 0.06, y: 0.16, z: -0.05, rx: -0.6, rz: -s * 0.15 }));
    face.push(part(new THREE.SphereGeometry(0.06, 6, 4), shade, { x: s * 0.15, y: 0.03, z: -0.02, sx: 1.6, sy: 0.5, sz: 0.8, rz: s * 0.4 }));
  }
  const fg = merge(face), bg = merge(body);
  head.add(new THREE.Mesh(fg, propMaterial), new THREE.Mesh(fg, thinOutline));
  const group = new THREE.Group();
  group.add(new THREE.Mesh(bg, propMaterial), new THREE.Mesh(bg, thinOutline), head);
  return { group, head };
}

// ------------------------------------------------------------ the fishing boat
/** A small fishing boat, about 7 m long, bow to +z, with a wheelhouse, a stubby mast and nets: { group, skipper (an anchor point on deck) }. */
export function buildFishingBoat() {
  const [hull, trim, red] = ['#2f6c8c', '#f2ece0', '#b9452f'].map((hex) => made('planed', hex)), deck = made('wood', '#a77d52'), glass = made('glass', '#9fd0e6');
  const parts = [
    // the hull: a long half-cylinder, pinched at the bow and cut square at the stern
    part(new THREE.CylinderGeometry(1.25, 1.25, 7, 12, 1, false, -PI / 2, PI), hull, { y: 0.9, rx: PI / 2, sz: 0.85 }),
    part(new THREE.ConeGeometry(1.25, 1.8, 12, 1, false, -PI / 2, PI), hull, { y: 0.9, z: 4.4, rx: PI / 2, sz: 0.85 }),
    part(new THREE.BoxGeometry(2.3, 0.06, 6.9), deck, { y: 0.88, z: 0 }),
    // the gunwale: a cream rail down each side and across the stern, a red band below it
    part(new THREE.BoxGeometry(0.12, 0.22, 7), trim, { x: 1.2, y: 1.0 }),
    part(new THREE.BoxGeometry(0.12, 0.22, 7), trim, { x: -1.2, y: 1.0 }),
    part(new THREE.BoxGeometry(2.5, 0.22, 0.12), trim, { y: 1.0, z: -3.5 }),
    part(new THREE.BoxGeometry(2.52, 0.1, 7.02), red, { y: 0.78 }),
    // the wheelhouse, aft of the middle
    part(new THREE.BoxGeometry(1.5, 1.3, 1.6), trim, { y: 1.55, z: -1.2 }),
    part(new THREE.BoxGeometry(1.7, 0.12, 1.9), red, { y: 2.26, z: -1.2 }),
    part(new THREE.BoxGeometry(1.2, 0.4, 0.05), glass, { y: 1.8, z: -0.38 }),
    // the mast and a furled tan sail, and a lamp
    part(new THREE.CylinderGeometry(0.06, 0.08, 4, 6), made('spar', '#a77d52'), { y: 2.9, z: 1.2 }),
    part(new THREE.CylinderGeometry(0.16, 0.16, 2.2, 8), made('sailcloth', '#c9a46a'), { y: 2.2, z: 0.1, rx: PI / 2 + 0.12 }), // the sail, furled on its boom
    part(new THREE.SphereGeometry(0.1, 6, 5), '#ffe08a', { y: 4.9, z: 1.2 }),
    // a heap of net and floats at the stern
    part(new THREE.SphereGeometry(0.6, 8, 6), '#6f8a6a', { y: 1.0, z: -2.7, sy: 0.4, sx: 1.2 }),
    part(new THREE.SphereGeometry(0.12, 6, 4), '#f2b23a', { x: 0.5, y: 1.2, z: -2.6 }),
    part(new THREE.SphereGeometry(0.12, 6, 4), '#f2b23a', { x: -0.4, y: 1.2, z: -2.9 }),
  ];
  const g = merge(parts);
  const group = new THREE.Group();
  group.add(new THREE.Mesh(g, propMaterial), new THREE.Mesh(g, propOutline));
  return { group, deck: new THREE.Vector3(0, 0.92, 2.2) };
}

// A plain skipper for the fishing boat (the castaways' own looks are in castaways.js)
const SKIPPER = { name: 'Skipper', skin: 's4', head: 'square', eyes: { color: 'brown', shape: 'sleepy' }, hair: { style: 'buzz', color: 'darkBrown' }, face: { blush: true, freckles: false }, hat: { style: 'captain', color: 'navy' }, top: { style: 'jumper', color: 'mustard', shirt: 'cream' }, bottom: { style: 'trousers', color: 'navy' }, boots: { style: 'tall', color: 'charcoal' }, neck: { style: 'none', color: 'cream' }, extra: { style: 'none', color: 'tan' } };

/** Both arms up over the head, waving side to side (or one, `one`), as Grandma does from the pier. */
export function waveArms(ex, time, { one = false, phase = 0 } = {}) {
  ex._hand ||= new THREE.Vector3();
  ex._pole ||= new THREE.Vector3();
  for (const name of one ? ['right'] : ['left', 'right']) {
    const A = ex.arms[name], S = A.shoulder.position, side = Math.sign(S.x) || (name === 'left' ? 1 : -1);
    const wag = Math.sin(time * 7 + phase + (name === 'left' ? PI : 0)) * 0.14;
    ex.solveArm(A, ex._hand.set(S.x + side * (0.22 + wag), S.y + 0.55, 0.1), ex._pole.set(side * 0.3, -0.4, -1), 1);
  }
}

// ------------------------------------------------------------------ the actor
export class Sandbar extends CastawayEvent {
  constructor(scene, whoNext) {
    super(whoNext);
    this.scene = scene;
    this.group = new THREE.Group();
    this.group.visible = false;
    scene.add(this.group);
    this.people = [];   // explorers on the rig, made as they're needed
    this.goat = null;
    this.boat = null;   // the fishing boat
    this._v = new THREE.Vector3();
  }

  /** The sand for a spit this long (rebuilt only when the length changes much). */
  sand(len) {
    if (this.bar && Math.abs(this.bar.len - len) < 0.5) return this.bar;
    if (this.bar) { this.group.remove(this.bar.group); this.bar.group.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); }
    this.bar = { ...buildSandbar(len), len };
    this.group.add(this.bar.group);
    return this.bar;
  }

  /** The figures for whoever this is: one or two explorers, or the goat. */
  cast(who) {
    for (const ex of this.people) ex.root.visible = false;
    if (this.goat) this.goat.group.visible = false;
    if (who.goat) {
      if (!this.goat) { this.goat = buildGoat(); this.scene.add(this.goat.group); }
      this.goat.group.visible = true;
      return [this.goat];
    }
    const looks = who.two ? [who.profile, who.partner] : [who.profile];
    return looks.map((p, i) => {
      let ex = this.people[i];
      if (!ex) { ex = this.people[i] = new Explorer(p); ex.setPose('ground'); this.scene.add(ex.root); }
      else ex.setAppearance(p);
      ex.root.visible = true;
      return ex;
    });
  }

  start(o) {
    super.start(o);
    this.sand(this.len);
    this.figures = this.cast(this.who);
    this.group.visible = true;
    this.group.position.set(this.pos.x, 0, this.pos.z);
    this.group.rotation.y = this.angle;
    if (this.boat) this.boat.group.visible = false;
    this.draw(0, { boat: o.boat || { x: this.pos.x + 999, z: this.pos.z, heading: 0 }, dayT: 0.5 });
  }

  stop() {
    super.stop();
    this.group.visible = false;
    for (const ex of this.people) ex.root.visible = false;
    if (this.goat) this.goat.group.visible = false;
    if (this.boat) this.boat.group.visible = false;
  }

  update(dt, ctx) {
    super.update(dt, ctx);
    if (this.done) { this.stop(); return; }
    this.draw(dt, ctx);
  }

  /** A spot on the sand in world space: `along` the spit, `across` it. */
  onSand(along, across, out = this._v) {
    const s = Math.sin(this.angle), c = Math.cos(this.angle);
    return out.set(this.pos.x + s * along + c * across, SAND_TOP - 0.1 - this.down, this.pos.z + c * along - s * across);
  }

  draw(dt, ctx) {
    const B = this.bar, t = this.age, b = ctx.boat;
    this.group.position.set(this.pos.x, -this.down, this.pos.z); // (debug.sea's `at` moves it after start)
    // the foam rides the swell round the sand, and breathes
    const sea = waveHeight(this.pos.x, this.pos.z);
    B.foam.position.y = Math.max(-0.5, sea * 0.7) + 0.05;
    B.foam.material.opacity = 0.45 + Math.sin(t * 1.3) * 0.15;
    B.shirt.rotation.x = Math.sin(t * 4.1) * 0.25 + 0.25;
    B.shirt.rotation.z = Math.sin(t * 2.3) * 0.08;
    // the fire burns in the afternoon, with a thin curl of smoke
    const afternoon = (ctx.dayT ?? 0.5) > 0.55 && (ctx.dayT ?? 0.5) < 0.76;
    B.fire.visible = afternoon;
    if (afternoon) {
      B.flame.scale.set(1, 0.8 + Math.sin(t * 11) * 0.2 + Math.sin(t * 17) * 0.1, 1);
      B.ember.scale.y = 0.9 + Math.sin(t * 13 + 1) * 0.2;
      for (const s of B.smoke) {
        const k = (s.userData.k + t * 0.12) % 1;
        s.position.set(Math.sin(k * 5 + t * 0.3) * 0.3 + k * 1.5, 0.6 + k * 5, k * 0.6);
        s.scale.setScalar(0.4 + k * 1.6);
        s.material.opacity = 0.42 * smoothstep(0, 0.15, k) * (1 - k);
      }
    }
    this.drawFigures(dt, ctx, b);
    this.drawFisher(dt, ctx);
  }

  /** Whoever is on the sand: waving and jumping, wading out to you, or gone. */
  drawFigures(dt, ctx, b) {
    const t = this.age, spots = this.bar.spots.stand;
    const onSand = this.phase === 'wave' || this.phase === 'letter' || (this.phase === 'fisher' && !this.picked);
    const wading = this.phase === 'wade';
    // in the fishing boat once it has them, until it's out of sight
    const inFisher = this.picked && this.boat?.group.visible && !this.taken;
    this.figures.forEach((F, i) => {
      const root = F.root || F.group;
      root.visible = onSand || wading || inFisher || (this.picked && this.who.letter && this.boat?.group.visible);
      if (!root.visible) return;
      const [along, across] = spots[i] || spots[0];
      const P = this.onSand(along, across);
      let face = headingOf(b.x - P.x, b.z - P.z), y = P.y, speed = 0;
      if (wading) {
        // down off the sand, through the shallows and up the side: an arc from the sand to the deck
        const k = smoothstep(0, 1, this.wadeK), D = this.deckPoint(b, i);
        P.x = lerp(P.x, D.x, k); P.z = lerp(P.z, D.z, k);
        y = lerp(P.y, D.y, k) - Math.sin(k * PI) * 0.9;
        speed = 1.6;
      } else if (this.picked && this.boat?.group.visible) {
        // aboard the fishing boat: stand on its deck, facing aft (towards you)
        const G = this.boat.group, d = this.boat.deck;
        const c = Math.cos(G.rotation.y), s = Math.sin(G.rotation.y), ox = d.x + (i ? 0.7 : -0.3);
        P.set(G.position.x + c * ox + s * d.z, G.position.y + d.y, G.position.z - s * ox + c * d.z);
        y = P.y; face = G.rotation.y + PI;
      } else if (!this.who.goat) {
        // jumping, now and then, to be seen
        const hop = Math.max(0, Math.sin(t * 7 + i * 1.3)) * (Math.sin(t * 0.9 + i) > 0.2 ? 0.32 : 0);
        y += hop;
      }
      root.position.set(P.x, y, P.z);
      root.rotation.y = face;
      if (this.who.goat) {
        const G = F;
        G.head.rotation.x = Math.sin(t * 3) * 0.15 - (wading ? 0.3 : 0);
        if (onSand) G.group.position.y += Math.max(0, Math.sin(t * 4.5)) * 0.18; // she bounces on the spot
        return;
      }
      F.update(dt, t, { footSpeed: speed, grounded: true, vy: 0, turn: 0 });
      if (onSand && this.phase !== 'letter') waveArms(F, t, { phase: i * 0.8 });
      else if (onSand || (this.picked && this.boat?.group.visible)) waveArms(F, t, { one: true, phase: i });
    });
  }

  /** Where on your deck they climb to: forward of the helm (the goat goes to the bow). */
  deckPoint(b, i = 0) {
    const fwd = this.who.goat ? 3.2 : 1.6, side = this.who.two ? (i ? -0.45 : 0.45) : -0.3;
    const s = Math.sin(b.heading), c = Math.cos(b.heading);
    return { x: b.x + s * fwd + c * side, y: 1.0, z: b.z + c * fwd - s * side };
  }

  /** The fishing boat that comes for anyone you sail past. */
  drawFisher(dt, ctx) {
    const F = this.fisher;
    if (!F || F.step === 'off') { if (this.boat) this.boat.group.visible = false; return; }
    if (!this.boat) {
      this.boat = buildFishingBoat();
      this.skipper = new Explorer(SKIPPER);
      this.skipper.setPose('ground');
      this.skipper.root.position.set(0.3, 0.92, -2.3);
      this.boat.group.add(this.skipper.root);
      this.scene.add(this.boat.group);
    }
    const G = this.boat.group;
    G.visible = true;
    G.position.set(F.x, waveHeight(F.x, F.z) - 0.2, F.z);
    G.rotation.set(Math.sin(this.age * 1.1) * 0.03, F.heading, Math.sin(this.age * 0.8) * 0.05);
    this.skipper.update(dt, this.age, { footSpeed: 0, grounded: true, vy: 0, turn: 0 });
  }
}

