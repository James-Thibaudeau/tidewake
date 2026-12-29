// The bench at the top of a town's way up, and the keepsake beside it (Phase 22.6): the game's side of town-tops.js
// (which bench looks where, and what waits there). Run by ashore/town-play.js.
//   sitting        "Sit" before the bench: you turn and sit (explorer-sit.js), and the camera lifts to the view (camera.js sit());
//                  a drag looks round a little; the stick, a jump or the action button gets you up again. On Ultra what is beyond
//                  your ship goes a little out of focus as it lifts (render/soft-focus.js)
//   the first time the town's record says so (state.towns[key].top), and what was left by the bench is yours, with a card:
//                  a wardrobe piece, or a thing at the paint yard. Where nothing waits (town-tops.js topWaits: New Saltmarsh, till its
//                  bell hangs) there is the view, and no record of it
//   Old Saltmarsh  if the mountain woke before you had climbed Saltmarsh's bell tower, what waited there lies in the ash instead
//                  (level.leftBehind: saltmarsh-layout.js): walk up to it and it is yours, and that town's record with it
// The parcel by the bench is the last thing in the town's own batch (town-near.js meshNear's `parcel`); Old Saltmarsh's is drawn here.
import * as THREE from 'three';
import { propMaterial, thinOutline } from '../props.js';
import { STYLES } from '../cosmetics.js';
import { paintInfo } from '../paints.js';
import { TOWN_TEXT, KEEPSAKES } from '../town-text.js';
import { townKey } from '../town-record.js';
import { batch, emit, hexColor } from '../town-shapes.js';
import { parcelParts } from '../town-near-way.js';
import { topOf, topWaits, viewOf, benchOf, takeTop, hasTop } from '../town-tops.js';
import { TOWN_WALK } from './town-ways.js';
import { fillVars } from '../ui/shared.js';
import { wrapAngle, smoothstep } from '../util.js';
import { SOFT } from '../render/lens-rules.js';

// how near the spot before the bench you must stand; how long sitting down takes, and getting up (s); how long you sit before
// a button gets you up again; when the banner shows, and how long after it what was left there is given
const NEAR = { r: 1.5, dy: 1.2 }, DOWN = 0.9, UP = 0.5, SETTLE = 0.5, SHOWN = 1.7, GIVEN = 2.8;

export class TownBench {
  constructor(ashore) {
    this.ashore = ashore;
    this.level = null;
    this.k = 0;            // 0 standing → 1 sat
    this.on = false;       // sitting, or sitting down
    this.left = null;      // Old Saltmarsh's parcel
  }

  get game() { return this.ashore.game; }
  /** Sitting (or getting down or up): the stick is the bench's, and nothing else is offered. */
  get busy() { return this.on || this.k > 0; }
  /** What the explorer is posed by (explorer-sit.js), or null. */
  get pose() { return this.k > 0 ? { k: this.k, back: TOWN_WALK.bench.sit, high: TOWN_WALK.bench.h } : null; }
  /** How far into the bench's view the camera is (0..1): the places' signs are out of the way then (town-play.js). */
  get view() { return this.ashore.cam?.seenK || 0; }

  enter(L) {
    this.leave();
    if (L.port && L.way?.bench) { this.level = L; this.port = L.port.name; this.key = townKey(L.port); this.told = false; }
    else if (L.leftBehind && !hasTop(this.game.state, L.leftBehind.port)) this.layLeft(L.leftBehind);
  }

  leave() {
    if (this.gift) this.game.ui.toast(TOWN_TEXT.found, 'info');   // (gone before the card came up: it is yours all the same)
    this.level = null; this.on = false; this.k = 0; this.gift = null; this.t = 0;
    this.takeLeft();
  }

  takeLeft() {
    if (!this.left) return;
    this.ashore.scene.remove(this.left.group);
    this.left.geo.dispose(); this.left.ink.geometry.dispose();
    this.left = null;
  }

  /** The parcel in the ash: `at` { x, y, z, port }. */
  layLeft(at) {
    const B = batch(), geo = new THREE.BufferGeometry(), group = new THREE.Group();
    emit(B, { x: 0, y: 0, z: 0, yaw: 0.6, k: 1.25 }, parcelParts(topOf(at.port).wrap), (c) => hexColor(c));
    const A = B.done();
    for (const k of ['position', 'normal', 'color']) geo.setAttribute(k, new THREE.BufferAttribute(A[k], 3));
    const ink = new THREE.Mesh(geo, thinOutline);
    group.add(new THREE.Mesh(geo, propMaterial), ink);
    group.position.set(at.x, at.y, at.z);
    this.ashore.scene.add(group);
    this.left = { ...at, geo, ink, group };
  }

  prompt(p) {
    const B = this.level?.way.bench;
    if (!B || this.busy || Math.hypot(B.x - p.x, B.z - p.z) > NEAR.r || Math.abs(B.y - p.y) > NEAR.dy) return null;
    return { prompt: TOWN_TEXT.sit, action: () => this.sit() };
  }

  sit() {
    const A = this.ashore, g = this.game, L = this.level, ctl = A.ctl;
    if (!L || this.busy || !ctl) return;
    this.on = true; this.t = 0;
    this.from = { x: ctl.pos.x, z: ctl.pos.z };
    ctl.vel.x = ctl.vel.z = 0;
    this.look();
    g.audio.play('land', { surface: 'wood', volume: 0.25 });
  }

  /** Where the view is from, for the screen as it is held now. */
  look() {
    const g = this.game, L = this.level, I = L.port, tall = g.camera.aspect < 1, B = benchOf(L);
    this.tall = tall;
    const ship = { x: g.boat.pos.x - I.x, z: g.boat.pos.z - I.z }, V = viewOf(L, this.port, { ship, tall });
    this.off = Math.hypot(ship.x - V.x, ship.z - V.z);
    this.ashore.cam.sit(V, { x: Math.sin(B.yaw), z: Math.cos(B.yaw) });
  }

  /** What is far beyond your ship goes out of focus as the view lifts to the bench's, and comes back as you get up. (Not at night: there would be no stars.) */
  soften() {
    const V = this.game.view, k = smoothstep(0, 1, this.view) * (1 - this.game.env.night);
    if (V.scene !== this.ashore.scene) return;   // (the Tailor's: creator.js)
    V.soft = k > 0 ? { at: 'bench', from: this.off + SOFT.bench[0], whole: this.off + SOFT.bench[1], k } : null;
  }

  stand() {
    if (!this.on) return;
    this.on = false;
    this.ashore.cam.sit(null);
  }

  /** Each frame ashore, before the controller has moved: `acts`: the buttons pressed. */
  update(dt, acts, move) {
    const A = this.ashore, ctl = A.ctl;
    if (this.left && ctl && Math.hypot(this.left.x - ctl.pos.x, this.left.z - ctl.pos.z) < 1.2 && Math.abs(this.left.y - ctl.pos.y) < 1.5) this.found(this.left.port, this.left.port, true);
    if (this.gift && (this.gift.t -= dt) <= 0) this.give();
    if (this.level) this.soften();
    if (!this.busy || !ctl) return;
    this.t += dt;
    this.k = Math.max(0, Math.min(1, this.k + (this.on ? dt / DOWN : -dt / UP)));
    // to the spot before the bench, and round to look the way it does
    if (this.on) {
      const B = this.level.way.bench, u = Math.min(1, this.t / 0.4);
      ctl.pos.x = this.from.x + (B.x - this.from.x) * u; ctl.pos.z = this.from.z + (B.z - this.from.z) * u;
      ctl.yaw += wrapAngle(B.yaw - ctl.yaw) * (1 - Math.exp(-10 * dt));
      if (this.tall !== this.game.camera.aspect < 1) this.look();   // (the phone has been turned)
      if (this.t > SHOWN && !this.told) { this.told = true; this.found(this.port, this.key); }
      if (this.t > SETTLE + DOWN && !this.gift && (acts.jump > 0 || acts.action > 0 || Math.hypot(move.x, move.y) > 0.35)) this.stand();
    }
  }

  /** The view is up: say whose it is, and the first time what was left there is yours (`port`: the town's name, `key`: its record's; `ash`: found in Old Saltmarsh instead). */
  found(port, key, ash = false) {
    const g = this.game;
    if (!ash) g.ui.banner(fillVars(TOWN_TEXT.view[0], { port }), TOWN_TEXT.views[port] || TOWN_TEXT.view[1]);
    if (!ash && !topWaits(port, this.level?.town.stage)) return;
    if (!takeTop(g.state, key)) return;
    const T = topOf(port), style = STYLES.find((s) => s.id === T.piece), paint = T.paint && paintInfo(...T.paint.split(':'));
    // (kept at once, whatever happens to the card; at the paint yard it is there from now on, and not told of twice)
    const fresh = style ? g.unlockCosmetic(style.id, 'town') : !!paint && !g.state.paints.includes(T.paint);
    if (paint && fresh) g.state.paints.push(T.paint);
    if (g.inPort) g.savePortState(); else g.saveVoyage();
    g.events.emit('bench', port);
    const item = style || paint;
    if (item && fresh) this.gift = { t: ash ? 0 : GIVEN, port, item, ash };
    if (ash) this.takeLeft();
  }

  /** What was left by the bench: the parcel is gone, and here is what was in it. */
  give() {
    const { port, item, ash } = this.gift, g = this.game, text = KEEPSAKES[port];
    this.gift = null;
    this.level?.near?.takeParcel?.();
    g.audio.play('fanfare');
    if (!ash) g.ui.toast(TOWN_TEXT.found, 'info');
    g.ui.showFound({ eyebrow: ash ? this.ashore.nameOf(this.ashore.island) : port, title: item.name, items: [{ icon: !item.kind ? 'needle' : item.kind === 'masthead' ? 'lantern' : 'hull', name: item.name, text: ash ? text.ash : text.line }], main: 'Wonderful!' });
  }
}
