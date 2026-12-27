// The places of a town on foot (Phase 22.2, docs/shipped-plans.md, "Places"): each one a spot before a door
// (ashore/town-level.js placesFor), marked plainly until 22.3's signs: a ring on the ground where you stand
// and the place's name over it, with the port screen's badge beside it (a job on the board you can take,
// Grandma's news). Standing on one shows its prompt; pressing it opens the port screen's own pane over the
// town (towns.js). Run by ashore.js on a level with `places`; nothing on any other.
// Its people (22.4) are ashore/town-people-play.js's, and the bench at the top with its keepsake (22.6) ashore/town-bench.js's, both run from here;
// so are the hot springs (24.7: the toast the first time you wade into one) and the inside of the pagoda (ashore/town-inside.js).
import * as THREE from 'three';
import { PLACE_TEXT, SPRINGS } from '../town-text.js';
import { townKey, townRecord, meet } from '../town-record.js';
import { inPool } from './town-ways.js';
import { climbOf } from '../town-tops.js';
import { TownPeople } from './town-people-play.js';
import { TownBench } from './town-bench.js';

// how near the spot you must stand (across, and up or down), and how near its sign shows
const NEAR = { r: 1.3, dy: 1.2, sign: 30, under: 2 };
// the sign: how high over the spot, and how big
const SIGN = { y: 2.5, w: 2.6, h: 0.65 };

const ringGeo = new THREE.RingGeometry(0.48, 0.72, 40).rotateX(-Math.PI / 2);

/** The ring for place P, laid along the ground of level L (paving, a step, the slope of a lane), so none of it goes under. */
function ringOn(L, P) {
  const g = ringGeo.clone(), A = g.attributes.position;
  for (let i = 0; i < A.count; i++) {
    const y = L.groundAt(P.x + A.getX(i), P.z + A.getZ(i));
    A.setY(i, Math.abs(y - P.y) < 0.6 ? y - P.y : 0);
  }
  return g;
}

/** A label drawn on a canvas: the place's name, in the game's lettering, light on a dark band; and the badge, a red dot with a count, at its top right (as the port screen's tabs have). */
function labelTexture(text, n = 0) {
  const c = document.createElement('canvas'), x = c.getContext('2d');
  c.width = 512; c.height = 128;
  x.font = "600 60px Fredoka, ui-rounded, 'Nunito', system-ui, sans-serif";
  const w = Math.min(440, x.measureText(text).width + 64), x0 = (512 - w) / 2;
  x.fillStyle = 'rgba(16, 30, 52, 0.78)';
  x.beginPath(); x.roundRect(x0, 24, w, 96, 48); x.fill();
  x.fillStyle = '#fff8e7'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(text, 256, 74);
  if (n) {
    const bx = Math.min(482, x0 + w - 6);
    x.fillStyle = '#e0533d'; x.beginPath(); x.arc(bx, 30, 28, 0, Math.PI * 2); x.fill();
    x.fillStyle = '#fff'; x.font = "700 38px Fredoka, ui-rounded, system-ui, sans-serif";
    x.fillText(String(n), bx, 32);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export class TownPlay {
  constructor(ashore) {
    this.ashore = ashore;
    this.places = [];
    this.group = null;
    this.people = new TownPeople(ashore);
    this.bench = new TownBench(ashore);
  }

  get game() { return this.ashore.game; }

  /** Sitting on the bench at the top: the stick is its own. */
  get busy() { return this.bench.busy; }

  /** Mark level L's places (nothing on a level without them). */
  enter(L) {
    this.leave();
    this.bench.enter(L);
    if (!L.places?.length) return;
    this.group = new THREE.Group();
    this.group.name = 'places';
    this.places = L.places.map((P) => {
      const words = PLACE_TEXT[P.id];
      const ringMat = new THREE.MeshBasicMaterial({ color: '#ffc93c', transparent: true, opacity: 0.75, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
      const ring = new THREE.Mesh(ringOn(L, P), ringMat);
      ring.position.set(P.x, P.y + 0.03, P.z);
      ring.renderOrder = 2;
      ring.userData.noCast = true;
      const signMat = new THREE.SpriteMaterial({ map: labelTexture(words.sign), transparent: true, depthWrite: false });
      const sign = new THREE.Sprite(signMat);
      sign.position.set(P.x, P.y + SIGN.y, P.z);
      sign.scale.set(SIGN.w, SIGN.h, 1);
      sign.renderOrder = 5;
      this.group.add(ring, sign);
      return { ...P, words, ring, sign, n: 0 };
    });
    this.ashore.scene.add(this.group);
    this.people.enter(L);
    this.pools = L.way?.pools || null;   // (hot ones you can wade into: ashore/town-ways.js)
    this.wet = false;
    L.company = () => this.people.standing;   // (the camera, close to a wall, looks past your shoulder on the side with nobody in the way: camera.js)
    this.refresh();
  }

  leave() {
    this.bench.leave();
    if (!this.group) return;
    this.people.leave();
    this.ashore.scene.remove(this.group);
    for (const Q of this.places) {
      Q.ring.geometry.dispose(); Q.ring.material.dispose();
      Q.sign.material.map.dispose(); Q.sign.material.dispose();
    }
    this.places = [];
    this.group = null;
  }

  /** The badges, as the port screen's tabs would show them now (after a pane closes, and as you step ashore). */
  refresh() {
    this.people.refresh();
    const g = this.game, I = this.ashore.island, Qs = g.quests;
    for (const Q of this.places) {
      let n = 0;
      if (Q.id === 'board' && Qs && I && !g.far?.out) n = Qs.canAccept() ? Qs.board(I).length : 0;   // (a far port posts no work, and its number is a home port's)
      if (Q.id === 'grandma') n = g.home?.waiting || 0;
      if (n === Q.n) continue;
      Q.n = n;
      Q.sign.material.map.dispose();
      Q.sign.material.map = labelTexture(Q.words.sign, n);
    }
  }

  /** Each frame: the spot you stand on glows; signs show when near enough to read and fade further off; the people go about their day. */
  update(dt, pos) {
    this.people.update(dt, pos);
    if (this.pools) this.wade(pos);
    this.ashore.level.near?.inside?.update(pos, this.ashore.ctl.grounded, this.game.env.night);
    const away = this.bench.view, eye = this.game.camera.position;   // (from the bench, the view is only the town)
    if (this.group) this.group.visible = away < 0.5;
    for (const Q of this.places) {
      const d = Math.hypot(Q.x - pos.x, Q.z - pos.z), on = d < NEAR.r && Math.abs(Q.y - pos.y) < NEAR.dy;
      Q.ring.material.opacity = on ? 1 : 0.75;
      // (close under one, it would fill the picture)
      Q.sign.material.opacity = Math.max(0, Math.min(1, (NEAR.sign - d) / 6, (Q.sign.position.distanceTo(eye) - NEAR.under) / 2));
      Q.sign.visible = Q.sign.material.opacity > 0.01;
    }
  }

  /** In and out of a hot spring: a splash, and the first time ever a word on it, kept as what is said once is. */
  wade(pos) {
    const g = this.game, was = this.wet;
    this.wet = this.pools.some((Q) => Math.abs(pos.y - Q.y) < 0.6 && inPool(Q, pos.x, pos.z));
    if (!this.wet || was) return;
    g.audio.play('splash', { volume: 0.35 });
    if (!meet(townRecord(g.state, townKey(this.ashore.level.port)), 'springs')) return;
    g.savePortState();
    g.ui.toast(SPRINGS.in, 'info');
  }

  /** For the score (music-cues.js): how near the top of the way up you are, by the ground you last stood on. */
  musicPlace() {
    return { climb: climbOf(this.ashore.level, this.ashore.ctl.pos, this.ashore.lastGroundY) };
  }

  /** The place you are standing at: its prompt, and pressing it opens its pane (towns.js); else whoever you could talk to; or null. */
  prompt(pos) {
    let best = null, bd = NEAR.r;
    for (const Q of this.places) {
      const d = Math.hypot(Q.x - pos.x, Q.z - pos.z);
      if (d < bd && Math.abs(Q.y - pos.y) < NEAR.dy) { bd = d; best = Q; }
    }
    return best ? { prompt: best.words.prompt, action: () => this.game.towns?.openPlace(best) } : this.bench.prompt(pos) || this.people.prompt(pos);
  }
}
