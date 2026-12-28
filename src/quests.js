// Quests from port boards: chart an island, carry a parcel between ports,
// salvage a wreck. The system listens to game events (discover, dock,
// wreck) instead of patching the sailing rules, and keeps all of its state
// in game.state.quests so it saves with everything else.
//
// state.quests = {
//   active: [quest], done: [questId], pinned: questId|null,
//   boards: { [portId]: { day, offers: [offer] } },
//   reports: { [kind]: { state, port, day } },   sightings to report (reports.js)
// }
// A quest is an accepted offer plus { state, acceptedDay }.
//   chart:   active → ready (island discovered) → done at any port
//   deliver: active (parcel aboard) → done at the target port
//            lost (wrecked) → re-collect at the origin port → active
//   salvage: active (haul at the site) → ready (item aboard) → done at any port
//            a wreck while ready drops the item back at the site
//   retrieve: active (go ashore, climb to the island's vault) → ready (item
//            aboard) → done back at the giving port; a wreck while ready
//            returns the item to the island. Only offered once you can go
//            ashore. The map-fragment variant charts an unknown island when
//            you hand it in.
//            A board's job at a dive site (Phase 23.6) is one marked `dive: <site id>`: its
//            `target` is the site's name ashore ('dive-<id>'), the item waits by the site's
//            chest, and it stands in a salvage job's place once your gear reaches the site.
//   sighting: active (see that kind of sea event inside the search circle,
//            sea-events.js) → ready → done at any port. While it is active
//            the director makes that kind likelier in the circle.
// A favour for one of his old crew (crew.js) is one of these marked `crew: <id>`:
// it takes no slot, never goes stale, isn't lost or undone in a wreck, and is
// handed back to them at their port (Pip's parcel: to Grandma at Port Haven).
// One of the refugees' five (eruption-quests.js) is marked `refugee: <id>`: it takes no
// slot either and can't be given up; four are retrieve quests whose item waits at a
// named spot on Old Saltmarsh (`spot`), and the first is a `gather`: crates fished out
// of the channel (`got`), ready when all are aboard, handed in at New Saltmarsh.
import * as THREE from 'three';
import { toonMaterial } from './toon.js';
import { WORLD_HALF, WORLD_SEED } from './config.js';
import { mulberry32, headingOf, bearingDeg, TAU, clamp } from './util.js';
import { waveHeight, waveUniforms } from './waves.js';
import { propMesh } from './props.js';
import { STYLES, owns } from './cosmetics.js';
import { difficultyFor } from './ashore/kit.js';
import { BOUNTY_KINDS, HEARS, canHappenAt } from './sightings.js';
import { SIGHTINGS, BOUNTY } from './story-text.js';
import { diveOffer } from './dive-jobs.js';
import { JOB } from './dive-text.js';

export const MAX_ACTIVE = 3;
const OFFERS_PER_BOARD = 3;

// --------------------------------------------------------------- flavour
const FIRST_NAMES = ['Maren', 'Tobin', 'Isolde', 'Bram', 'Wren', 'Corin', 'Delphine', 'Osric', 'Liesel', 'Pim',
  'Saoirse', 'Hollis', 'Ines', 'Jory', 'Kit', 'Nell', 'Ansel', 'Rosalind', 'Teague', 'Vesna', 'Ambrose', 'Calla',
  'Dov', 'Ellery', 'Fenna', 'Gideon', 'Hester', 'Ivo', 'Juno', 'Lark'];
// (new roles go at the end: givers are drawn in this order, so existing names stay put)
// (the naturalist is on no board: they only turn up to hear a report, reports.js)
export const ROLES = { chart: 'Cartographer', deliver: 'Merchant', salvage: 'Old Salt', retrieve: 'Harbormaster', report: 'Naturalist' };
const PARCELS = ['Crate of lamp oil', 'Bundle of sealed letters', 'Barrel of pickled herring', 'Chest of spices',
  'Brass barometer', 'Bolt of sailcloth', 'Jar of wild honey', 'Cask of cider', 'Sack of seed potatoes',
  'Roll of sea charts', 'Box of ship nails', 'Basket of oranges'];
const SALVAGE = ["Ship's bell", "Captain's strongbox", 'Carved figurehead', 'Brass astrolabe', 'Lost cargo crate',
  'Old storm lantern', 'Silver compass', "Navigator's sextant"];
// things people left at the top of an island (retrieve quests)
const KEEPSAKES = ['pocket watch', 'sketchbook', 'brass telescope', 'fiddle', 'lucky hat', 'bird-watching notebook',
  'silver locket', 'tin whistle', 'walking stick', 'picnic basket'];
export const MAP_FRAGMENT = 'Map fragment';
const POINT_NAMES = ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest'];

export const dirWord = (dx, dz) => POINT_NAMES[Math.round(bearingDeg(headingOf(dx, dz)) / 45) % 8];
export const fmtDist = (d) => (d >= 1000 ? `${(d / 1000).toFixed(1)} km` : `${Math.max(10, Math.round(d / 10) * 10)} m`);
const lc = (s) => s.charAt(0).toLowerCase() + s.slice(1);
const fill = (s, vars) => s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] ?? m));

/** Stable quest givers for a port: one per role. */
export function giversFor(port) {
  const rng = mulberry32((port.id + 1) * 7919 + WORLD_SEED);
  const used = new Set(), out = {};
  for (const type of Object.keys(ROLES)) {
    let n;
    do { n = FIRST_NAMES[Math.floor(rng() * FIRST_NAMES.length)]; } while (used.has(n));
    used.add(n);
    out[type] = { name: n, role: ROLES[type] };
  }
  return out;
}

// ------------------------------------------------------------- site visuals
const siteBeamMat = new THREE.ShaderMaterial({
  uniforms: { uTime: waveUniforms.uTime },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `uniform float uTime; varying vec2 vUv;
    void main(){ float a = pow(max(1.0 - vUv.y, 0.0), 1.5) * (0.5 + 0.22 * sin(uTime * 2.4 + vUv.y * 12.0 + vUv.x * 12.566));
      // colours are sRGB: decode, so they match with or without the linear post pipeline
      gl_FragColor = vec4(sRGBTransferEOTF(vec4(0.45, 0.95, 1.0, 1.0)).rgb, a);
      #include <colorspace_fragment>
    }`,
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
});
const siteBeamGeo = new THREE.CylinderGeometry(2.6, 1.0, 80, 14, 1, true).translate(0, 39, 0);

/** A salvage beam on its own (the story's anchor spot uses one too). */
export function siteBeam() {
  const beam = new THREE.Mesh(siteBeamGeo, siteBeamMat);
  beam.frustumCulled = false;
  return beam;
}

function buildSiteMesh() {
  const g = new THREE.Group();
  const beam = new THREE.Mesh(siteBeamGeo, siteBeamMat);
  beam.frustumCulled = false;
  g.add(beam);
  // floating wreckage: a broken spar, a barrel and a crate
  const debris = new THREE.Group();
  const spar = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 7, 8), toonMaterial({ color: '#7a5230' }));
  spar.rotation.set(Math.PI / 2, 0, 0.4);
  spar.userData.own = true;
  const barrel = propMesh('barrel'); barrel.position.set(2.2, 0, 1.2); barrel.rotation.set(1.3, 0.4, 0);
  const crate = propMesh('crate'); crate.position.set(-2, 0, -1.5); crate.rotation.set(0.2, 0.7, 0.15);
  debris.add(spar, barrel, crate);
  g.add(debris);
  g.userData.debris = debris;
  return g;
}

// ------------------------------------------------------------------ system
export class QuestSystem {
  constructor(game) {
    this.game = game;
    this.sites = new Map(); // questId -> mesh group
    this.version = 0;       // bump to resync site meshes
    const ev = game.events;
    ev.on('discover', (I) => this.onDiscover(I));
    ev.on('dock', (I) => this.onDock(I));
    ev.on('respawn', (I) => this.onDock(I)); // washing ashore at a port counts as arriving
    ev.on('wreck', () => this.onWreck());
    ev.on('sighting', (e) => this.onSighting(e));
  }

  get Q() {
    const s = this.game.state;
    if (!s.quests) s.quests = { active: [], done: [], boards: {}, pinned: null };
    const q = s.quests;
    q.active ||= []; q.done ||= []; q.boards ||= {}; q.reports ||= {};
    if (q.pinned === undefined) q.pinned = null;
    return q;
  }
  get active() { return this.Q.active; }
  get world() { return this.game.world; }
  island(id) { return this.world.islands[id]; }

  // ------------------------------------------------------------- the board
  /** Today's offers at a port (generated once per port per in-game day). */
  board(port) {
    const Q = this.Q, day = this.game.state.day || 1;
    let b = Q.boards[port.id];
    if (!b || b.day !== day) {
      b = { day, offers: this.generate(port, day) };
      Q.boards[port.id] = b;
    }
    // drop offers that went stale (target charted meanwhile, already taken)
    const taken = new Set([...Q.done, ...Q.active.map((q) => q.id)]);
    b.offers = b.offers.filter((o) => !taken.has(o.id) && !(o.type === 'chart' && this.game.state.discovered.has(o.target)));
    return b.offers;
  }

  generate(port, day) {
    const rng = mulberry32(Math.floor((port.id + 1) * 104729 + day * 7907 + WORLD_SEED));
    const offers = [];
    const types = ['chart', 'deliver', 'salvage', 'retrieve', 'sighting'];
    // shuffle so the order varies day to day, but each board tries for variety
    for (let i = types.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [types[i], types[j]] = [types[j], types[i]]; }
    const bands = [[500, 1800], [1500, 3200], [2600, 5200]];
    for (let k = 0; k < OFFERS_PER_BOARD; k++) {
      const band = bands[k];
      // try the types this board doesn't have yet first, then any that fits
      const used = new Set(offers.map((o) => o.type));
      const order = [...types.filter((t) => !used.has(t)), ...types.filter((t) => used.has(t))];
      let offer = null;
      for (let t = 0; t < order.length && !offer; t++) {
        offer = this.makeOffer(order[t], port, band, rng, `${port.id}.${day}.${k}`);
      }
      if (offer) offers.push(offer);
    }
    return offers;
  }

  makeOffer(type, port, [dmin, dmax], rng, id) {
    const st = this.game.state;
    const P = port.dock || port;
    const giver = giversFor(port)[type];
    const base = { id, type, from: port.id, giver, reward: { gold: 0 } };
    if (type === 'chart') {
      const cands = this.world.islands.filter((I) => {
        if (I.port || st.discovered.has(I.id)) return false;
        const d = Math.hypot(I.x - P.x, I.z - P.z);
        return d >= dmin && d <= dmax;
      });
      if (!cands.length) return null;
      const I = cands[Math.floor(rng() * cands.length)];
      const d = Math.hypot(I.x - P.x, I.z - P.z);
      // the search circle contains the island but isn't centred on it
      const hintR = clamp(260 + d * 0.07, 320, 680);
      const a = rng() * TAU, off = rng() * (hintR - I.r) * 0.6;
      const hint = { x: I.x + Math.cos(a) * off, z: I.z + Math.sin(a) * off, r: hintR };
      base.reward.gold = Math.round(60 + d * 0.05 + I.r * 0.25);
      return { ...base, target: I.id, hint, dist: d,
        title: `Chart ${I.name}`,
        text: `Fishermen speak of an island they call ${I.name}, somewhere ${dirWord(I.x - P.x, I.z - P.z)} of here, about ${fmtDist(d)} out. Sail close enough to put it on a proper chart.`,
        ...this.maybeCosmetic(base, d, rng) };
    }
    if (type === 'deliver') {
      const cands = this.world.ports.filter((T) => {
        if (T.id === port.id) return false;
        const d = Math.hypot(T.dock.x - P.x, T.dock.z - P.z);
        return d >= dmin * 0.8 && d <= dmax * 1.3;
      });
      if (!cands.length) return null;
      // prefer ports the player knows, but sometimes send them somewhere new
      const known = cands.filter((T) => st.discovered.has(T.id));
      const pool = known.length && rng() < 0.75 ? known : cands;
      const T = pool[Math.floor(rng() * pool.length)];
      const d = Math.hypot(T.dock.x - P.x, T.dock.z - P.z);
      const parcel = PARCELS[Math.floor(rng() * PARCELS.length)];
      base.reward.gold = Math.round(45 + d * 0.06);
      const days = Math.ceil(d / 1700) + 1;
      return { ...base, target: T.id, item: parcel, dist: d, days, bonus: Math.round(base.reward.gold * 0.4),
        title: `Deliver to ${T.name}`,
        text: `This ${lc(parcel)} has to reach ${T.name}, ${dirWord(T.dock.x - P.x, T.dock.z - P.z)} of here. Keep it out of the storms; if your ship goes down, so does the parcel.`,
        ...this.maybeCosmetic(base, d, rng) };
    }
    if (type === 'retrieve') {
      const A = this.game.ashore;
      if (!A || !this.game.story?.canGoAshore) return null;
      const taken = new Set(this.active.filter((q) => q.type === 'retrieve').map((q) => q.target));
      const cands = this.world.islands.filter((I) => {
        if (!A.canLandNow(I) || I.ashen || taken.has(I.id)) return false; // (nobody left a picnic on Old Saltmarsh)
        const d = Math.hypot(I.x - P.x, I.z - P.z);
        return d >= dmin * 0.7 && d <= dmax * 1.2;
      });
      if (!cands.length) return null;
      const I = cands[Math.floor(rng() * cands.length)];
      const d = Math.hypot(I.x - P.x, I.z - P.z), where = dirWord(I.x - P.x, I.z - P.z);
      // a search circle for islands you haven't charted yet (as for chart quests)
      const hintR = clamp(260 + d * 0.07, 320, 680);
      const ha = rng() * TAU, off = rng() * (hintR - I.r) * 0.6;
      const hint = { x: I.x + Math.cos(ha) * off, z: I.z + Math.sin(ha) * off, r: hintR };
      // harder climbs (further from Port Haven) pay more
      const { tier } = difficultyFor(I);
      const climb = tier === 'hard' ? 60 : tier === 'medium' ? 30 : 0;
      const unknown = this.world.islands.some((J) => !J.port && !J.isReef && !J.wreck && !st.discovered.has(J.id));
      if (unknown && rng() < 0.35) {
        base.giver = giversFor(port).chart; // the cartographer wants their chart back
        base.reward.gold = Math.round((70 + d * 0.05 + climb) * 0.7);
        return { ...base, target: I.id, hint, item: MAP_FRAGMENT, fragment: true, dist: d,
          title: `Find the lost map fragment`,
          text: `A gust took half of one of my charts out of the window, and the gulls say it fetched up at the top of ${I.name}, ${where} of here, about ${fmtDist(d)} out. Bring the fragment back to me and I'll put whatever it shows on your own chart.` };
      }
      const item = KEEPSAKES[Math.floor(rng() * KEEPSAKES.length)];
      base.reward.gold = Math.round(70 + d * 0.05 + climb);
      return { ...base, target: I.id, hint, item: item.charAt(0).toUpperCase() + item.slice(1), dist: d,
        title: `Fetch the ${item} from ${I.name}`,
        text: `I left my ${item} at the top of ${I.name} on a picnic last summer, and my knees won't take that climb again. It's ${where} of here, about ${fmtDist(d)} out. Bring it back to me here and I'll make it worth your while.`,
        ...this.maybeCosmetic(base, d, rng) };
    }
    if (type === 'sighting') {
      // somebody wants a kind of sea event seen, in waters where it turns up: a search circle, and no more
      const taken = new Set(this.active.filter((q) => q.type === 'sighting').map((q) => q.kind));
      const kinds = BOUNTY_KINDS.filter((k) => !taken.has(k) && (k !== 'ghostShip' || (st.story?.chapter || 0) >= 2));
      if (rng() < 0.5) return null; // not on every board: about one in three
      for (let tries = 0; tries < 40 && kinds.length; tries++) {
        const kind = kinds[Math.floor(rng() * kinds.length)];
        const a = rng() * TAU, d = dmin + rng() * (dmax - dmin);
        const x = P.x + Math.cos(a) * d, z = P.z + Math.sin(a) * d;
        if (Math.abs(x) > WORLD_HALF - 900 || Math.abs(z) > WORLD_HALF - 900 || !canHappenAt(kind, z) || this.world.heightAt(x, z) > -9) continue;
        const what = SIGHTINGS[kind].wanted;
        base.giver = giversFor(port)[HEARS[kind]];
        base.reward.gold = Math.round(70 + d * 0.05);
        return { ...base, kind, area: { x, z, r: 520 }, dist: d,
          title: fill(BOUNTY.title, { what }),
          text: fill(BOUNTY.text, { what, dir: dirWord(x - P.x, z - P.z), dist: fmtDist(d), hint: SIGHTINGS[kind].hint }) };
      }
      return null;
    }
    if (type === 'salvage') {
      const under = this.diveJob(port, P, [dmin, dmax], base);
      if (under) return under;
      for (let tries = 0; tries < 40; tries++) {
        const a = rng() * TAU, d = dmin + rng() * (dmax - dmin);
        const x = P.x + Math.cos(a) * d, z = P.z + Math.sin(a) * d;
        if (Math.abs(x) > WORLD_HALF - 450 || Math.abs(z) > WORLD_HALF - 450) continue;
        if (this.world.heightAt(x, z) > -9 || this.world.rockHit(x, z, 30)) continue;
        if (this.world.islands.some((I) => Math.hypot(I.x - x, I.z - z) < I.bound + 140)) continue;
        const item = SALVAGE[Math.floor(rng() * SALVAGE.length)];
        base.reward.gold = Math.round(70 + d * 0.055);
        return { ...base, site: { x, z }, item, dist: d,
          title: `Salvage the ${lc(item)}`,
          text: `A trader went down ${dirWord(x - P.x, z - P.z)} of here, about ${fmtDist(d)} out. Her ${lc(item)} is still on the bottom. Haul it up and bring it to any harbor.`,
          ...this.maybeCosmetic(base, d, rng) };
      }
      return null;
    }
    return null;
  }

  /** A salvage job at a dive site (dive-jobs.js), or null: never before your gear reaches one. */
  diveJob(port, P, band, base) {
    const D = this.game.dive;
    if (!D?.tier) return null;
    const taken = new Set(this.active.map((q) => q.dive).filter(Boolean));
    const J = diveOffer({ sites: D.sites, dive: D.D, names: D.names, taken, port: port.name, P, band, id: base.id });
    return J && { ...base, ...J.offer, ...this.maybeCosmetic(J.offer, J.offer.dist, J.rng) };
  }

  /** Far-flung jobs sometimes come with a tailor piece as a bonus. */
  maybeCosmetic(base, d, rng) {
    if (d < 1800 || rng() > 0.25) return {};
    const st = this.game.state;
    const pool = STYLES.filter((s) => s.source === 'tailor' && !owns(st.wardrobe, s.slot, s.style));
    if (!pool.length) return {};
    const s = pool[Math.floor(rng() * pool.length)];
    return { reward: { gold: base.reward.gold, cosmetic: s.id } };
  }

  /** The side quests: everything active but the old crew's favours and the refugees' quest, which take no slot. */
  get side() { return this.active.filter((q) => !q.crew && !q.refugee); }
  canAccept() { return this.side.length < MAX_ACTIVE; }

  accept(offerId, port) {
    if (!this.canAccept()) return false;
    const offers = this.board(port);
    const o = offers.find((x) => x.id === offerId);
    if (!o) return false;
    const q = { ...o, state: 'active', acceptedDay: this.game.state.day || 1 };
    this.Q.active.push(q);
    this.Q.pinned = q.id;
    this.syncHold();
    this.version++;
    this.game.events.emit('quest:accept', q);
    this.game.audio.play('click');
    this.game.ui.toast(q.type === 'deliver' ? `${q.item} loaded aboard` : `Quest taken: ${q.title}`, 'info');
    this.game.savePortState();
    return true;
  }

  abandon(id) {
    const Q = this.Q, i = Q.active.findIndex((q) => q.id === id);
    if (i < 0 || Q.active[i].crew || Q.active[i].refugee) return;   // (an old shipmate's favour can't be given up, nor the town's)
    Q.active.splice(i, 1);
    Q.done.push(id); // abandoned offers don't come back today
    if (Q.pinned === id) Q.pinned = Q.active[0]?.id ?? null;
    this.syncHold();
    this.version++;
    this.game.saveVoyage();
  }

  pin(id) { this.Q.pinned = id; }
  /** Story-track steps (main story, grandfather's anchor, the rival captain, sightings to report): never take a side-quest slot. */
  get storyQuests() {
    const g = this.game;
    return [...(g.story?.quests() || []), ...(g.refits?.quests() || []), ...(g.restore?.quests() || []), ...(g.rival?.quests() || []), ...(g.reports?.quests() || []), ...(g.rescue?.quests() || []), ...(g.penPal?.quests() || []), ...(g.seaEvents?.chain.quests() || []), ...(g.eruption?.quests() || []), ...(g.yeti?.quests() || [])];
  }
  /** Everything worth tracking: story steps first, then side quests. */
  get tracked() { return [...this.storyQuests, ...this.active]; }
  get pinned() {
    const id = this.Q.pinned, list = this.tracked;
    return list.find((q) => q.id === id) || list[0] || null;
  }

  /** Quest items aboard (mirrored into state.hold for the save). */
  syncHold() {
    const town = this.game.eruption?.refugees;
    this.game.state.hold = this.active
      .filter((q) => (q.refugee ? !!town?.aboard(q) : (q.type === 'deliver' && q.state === 'active') || ((q.type === 'salvage' || q.type === 'retrieve') && q.state === 'ready')))
      .map((q) => ({ quest: q.id, name: q.refugee ? town.aboard(q) : q.item }));
  }

  // ----------------------------------------------------------------- events
  onDiscover(I) {
    for (const q of this.active) {
      if (q.type === 'chart' && q.state === 'active' && q.target === I.id) {
        q.state = 'ready';
        if (!q.crew) this.game.ui.toast(`${I.name} charted! Return to any port for your reward.`, 'gold');   // (crew.js says where an old shipmate's goes)
        this.game.events.emit('quest:progress', q);
      }
    }
  }

  /** A sea event was seen: was it one a board asked for, in the waters it asked about? */
  onSighting(e) {
    const b = this.game.boat?.pos;
    for (const q of this.active) {
      if (q.type !== 'sighting' || q.state !== 'active' || q.kind !== e.kind) continue;
      // where it was, or where you were when you saw it (one that turned up for a search from the edge of the circle counts)
      const near = (x, z) => Math.hypot(q.area.x - x, q.area.z - z) <= q.area.r + 150;
      if (!near(e.x, e.z) && !(b && near(b.x, b.z))) continue;
      q.state = 'ready';
      this.version++;
      if (!q.crew) setTimeout(() => this.game.ui.toast(fill(BOUNTY.seen, { what: SIGHTINGS[q.kind].wanted }), 'gold'), 3600);
      this.game.events.emit('quest:progress', q);
    }
  }

  onDock(port) {
    const g = this.game, ui = g.ui;
    let changed = false;
    for (const q of [...this.active]) {
      const done =
        (q.type === 'deliver' && q.state === 'active' && q.target === port.id) ||
        ((q.type === 'retrieve' || q.type === 'gather') && q.state === 'ready' && q.from === port.id) ||
        ((q.type === 'chart' || q.type === 'salvage' || q.type === 'sighting') && q.state === 'ready' && (!q.crew || q.from === port.id));
      if (done) { this.complete(q, port); changed = true; continue; }
      if (q.type === 'deliver' && q.state === 'lost' && q.from === port.id) {
        q.state = 'active';
        ui.toast(`A fresh ${lc(q.item)} is loaded aboard`, 'info');
        changed = true;
      }
    }
    if (changed) {
      this.syncHold();
      this.version++;
      g.savePortState(); // the dock already saved; save again with rewards
    }
  }

  complete(q, port) {
    const g = this.game, s = g.state, Q = this.Q;
    if (q.crew || q.refugee) {
      // an old shipmate's favour: no pay, and crew.js tells their story (the town's: eruption-quests.js pays and tells)
      Q.active.splice(Q.active.indexOf(q), 1);
      Q.done.push(q.id);
      if (Q.pinned === q.id) Q.pinned = Q.active[0]?.id ?? null;
      g.events.emit('quest:complete', q, port);
      return;
    }
    let gold = q.reward.gold;
    let note = '';
    if (q.type === 'deliver' && q.days && (s.day - q.acceptedDay) <= q.days) { gold += q.bonus; note = ` (+${q.bonus} on time)`; }
    s.banked += gold;
    let cosmetic = null;
    if (q.reward.cosmetic) {
      const st = STYLES.find((x) => x.id === q.reward.cosmetic);
      if (st && !owns(s.wardrobe, st.slot, st.style)) { s.wardrobe.push(st.id); cosmetic = st; }
      else if (st) { s.banked += Math.round(st.price / 2); }
    }
    Q.active.splice(Q.active.indexOf(q), 1);
    Q.done.push(q.id);
    if (Q.pinned === q.id) Q.pinned = Q.active[0]?.id ?? null;
    s.stats.quests = (s.stats.quests || 0) + 1;
    g.ui.banner(`+${gold} gold${note}`, `Quest complete: ${q.title}`);
    if (cosmetic) g.ui.toast(`${cosmetic.name} added to your wardrobe`, 'gold');
    if (q.fragment) this.chartFromFragment(q);
    g.audio.play('treasure');
    g.events.emit('quest:complete', q, port);
  }

  /** The map fragment's island: the uncharted one nearest where it was found. */
  chartFromFragment(q) {
    const best = this.chartNearest(this.island(q.target));
    if (best) this.game.ui.toast(`The fragment shows ${best.name}. It's on your chart now.`, 'gold');
  }

  /** Put the uncharted island nearest `at` on the chart (the harbormaster's charts do too). Returns it, or null. */
  chartNearest(at) {
    const g = this.game, s = g.state;
    let best = null, bd = Infinity;
    for (const J of this.world.islands) {
      if (J.port || J.isReef || J.wreck || s.discovered.has(J.id)) continue;
      const d = Math.hypot(J.x - at.x, J.z - at.z);
      if (d < bd) { bd = d; best = J; }
    }
    if (!best) return null;
    s.discovered.add(best.id);
    s.stats.discoveries = s.discovered.size;
    g.revealAround(best.x, best.z, best.r + 160);
    g.events.emit('discover', best, 'map');
    return best;
  }

  onWreck() {
    let changed = false;
    for (const q of this.active) {
      if (q.crew) continue;   // (an old shipmate's parcel, plank or peppers ride out a wreck)
      if (q.type === 'deliver' && q.state === 'active') {
        q.state = 'lost'; changed = true;
        this.game.ui.toast(`The ${lc(q.item)} went down with the ship. Collect another at ${this.island(q.from).name}.`, 'warn');
      }
      if (q.type === 'salvage' && q.state === 'ready') {
        q.state = 'active'; changed = true;
        this.game.ui.toast(`The ${lc(q.item)} sank back to the bottom.`, 'warn');
      }
      if (q.type === 'retrieve' && q.state === 'ready') {
        q.state = 'active'; changed = true;
        this.game.ui.toast(q.refugee ? this.game.eruption.refugees.lostLine(q) : q.dive ? `The ${lc(q.item)} sank back to the bottom.` : `The ${lc(q.item)} washed back up on ${this.island(q.target).name}.`, 'warn');
      }
    }
    if (changed) { this.syncHold(); this.version++; this.game.saveVoyage(); }
  }

  // ---------------------------------------------------------------- salvage
  /** The salvage site within haul range of (x, z), if any. */
  salvageNear(x, z, r = 14) {
    for (const q of this.active) {
      if (q.type === 'salvage' && q.state === 'active' && Math.hypot(q.site.x - x, q.site.z - z) < r) return q;
    }
    return null;
  }

  // --------------------------------------------------------------- retrieve
  /** Quest items waiting on this island right now: retrieve quests, an anchor refit's fitting, a piece of grandfather's ship. */
  itemsOn(islandId) {
    return [...this.active.filter((q) => q.type === 'retrieve' && q.state === 'active' && q.target === islandId),
      ...(this.game.refits?.itemsOn(islandId) || []), ...(this.game.restore?.itemsOn(islandId) || []), ...(this.game.seaEvents?.chain.itemsOn(islandId) || [])];
  }

  /** Picked up ashore: aboard until you hand it in (or wreck). */
  pickUp(q) {
    const g = this.game;
    if (q.id === 'refit') return g.refits.pickUp();
    if (q.id === 'restore') return g.restore.pickUp();
    if (q.id === 'ghostLog') return g.seaEvents.chain.pickUp();
    q.state = 'ready';
    this.syncHold();
    this.version++;
    g.audio.play('treasure');
    g.ui.banner(q.item, 'Found it!');
    if (!q.crew) g.ui.toast(`Bring it back to ${this.island(q.from).name}`, 'info');
    g.events.emit('quest:progress', q);
    g.events.emit('pickup', q);
  }

  haul(q) {
    const g = this.game;
    q.state = 'ready';
    this.syncHold();
    this.version++;
    g.audio.play('treasure');
    g.ui.banner(q.item, 'Salvage hauled aboard!');
    if (!q.crew) g.ui.toast('Bring it to any harbor for your reward', 'info');
    g.events.emit('quest:progress', q);
    g.spawnChestRise?.();
    g.saveVoyage();
  }

  // --------------------------------------------------------------- tracking
  /**
   * Where a quest points right now: { x, z, r?, label }. `r` marks a search
   * area rather than an exact spot.
   */
  target(q) {
    if (q.type === 'story' && q.kind) return this.game.reports.target(q); // a sighting to report
    if (q.type === 'story' && q.id === 'castaway') return this.game.rescue.target(); // somebody aboard to carry home
    if (q.type === 'story' && q.id === 'penpal') return this.game.penPal.target(); // Ollie, at Lanternfall after dark
    if (q.type === 'story' && q.id === 'ghost') return this.game.seaEvents.chain.target();
    if (q.type === 'story' && q.id === 'eruption') return this.game.eruption.target(); // the mountain behind Saltmarsh
    if (q.type === 'story' && q.id === 'restore') return this.game.restore.target(); // grandfather's ship
    if (q.type === 'story' && q.id === 'yeti') return this.game.yeti.target(); // the wailing on the ice (yeti.js)
    if (q.type === 'story') return q.id === 'rival' ? this.game.rival.target() : q.id === 'refit' ? this.game.refits.target() : this.game.story.target(q.id);
    if (q.crew) { const t = this.game.crew?.target(q); if (t) return t; }   // back to them (crew.js)
    if (q.refugee) { const t = this.game.eruption?.refugees.target(q); if (t) return t; }   // the town's (eruption-quests.js)
    const b = this.game.boat.pos;
    const nearestPort = () => {
      let best = null, bd = Infinity;
      for (const P of this.world.ports) {
        if (!this.game.state.discovered.has(P.id)) continue;
        const d = Math.hypot(P.dock.x - b.x, P.dock.z - b.z);
        if (d < bd) { bd = d; best = P; }
      }
      return best || this.world.home;
    };
    if (q.type === 'chart') {
      if (q.state === 'ready') { const P = nearestPort(); return { x: P.dock.x, z: P.dock.z, label: `Return to port: ${P.name}` }; }
      return { x: q.hint.x, z: q.hint.z, r: q.hint.r, label: `Search for ${this.island(q.target).name}` };
    }
    if (q.type === 'deliver') {
      if (q.state === 'lost') { const O = this.island(q.from); return { x: O.dock.x, z: O.dock.z, label: `Collect a new parcel at ${O.name}` }; }
      const T = this.island(q.target);
      return { x: T.dock.x, z: T.dock.z, label: `Deliver to ${T.name}` };
    }
    if (q.type === 'salvage') {
      if (q.state === 'ready') { const P = nearestPort(); return { x: P.dock.x, z: P.dock.z, label: `Return to port: ${P.name}` }; }
      return { x: q.site.x, z: q.site.z, label: 'Find the wreck site' };
    }
    if (q.type === 'sighting') {
      if (q.state === 'ready') { const P = nearestPort(); return { x: P.dock.x, z: P.dock.z, label: `Return to port: ${P.name}` }; }
      return { ...q.area, label: fill(BOUNTY.search, { what: SIGHTINGS[q.kind].wanted }) };
    }
    if (q.type === 'retrieve') {
      if (q.state === 'ready') { const O = this.island(q.from); return { x: O.dock.x, z: O.dock.z, label: `Return the ${lc(q.item)} to ${O.name}` }; }
      if (q.dive) {
        const D = this.game.dive, s = D.site(q.dive), site = D.names[q.dive];
        if (!D.D.sites[q.dive]?.seen) return { ...q.hint, label: fill(JOB.search, { site }) };
        return { x: s.x, z: s.z, label: fill(JOB.dive, { site }) };
      }
      const I = this.island(q.target);
      if (!this.game.state.discovered.has(I.id)) return { x: q.hint.x, z: q.hint.z, r: q.hint.r, label: `Search for ${I.name}` };
      return { x: I.x, z: I.z, label: `Go ashore and climb ${I.name}` };
    }
    return null;
  }

  /** One-line progress for cards and the journal. */
  status(q) {
    const t = this.target(q);
    if (q.type === 'deliver' && q.state === 'active' && q.days) {
      const left = q.days - ((this.game.state.day || 1) - q.acceptedDay);
      return `${t.label} · ${left >= 0 ? `${left} day${left === 1 ? '' : 's'} left for the bonus` : 'bonus missed'}`;
    }
    return t.label;
  }

  // ----------------------------------------------------------------- update
  update(dt, elapsed) {
    if (this.syncedVersion !== this.version || this.syncedState !== this.game.state) this.syncSites();
    for (const [id, m] of this.sites) {
      const p = m.position;
      const d = m.userData.debris;
      d.position.y = waveHeight(p.x, p.z) + 0.2 + Math.sin(elapsed * 1.7 + id.length) * 0.15;
      d.rotation.y += dt * 0.08;
    }
  }

  syncSites() {
    this.syncedVersion = this.version;
    this.syncedState = this.game.state;
    const want = new Map(this.active.filter((q) => q.type === 'salvage' && q.state === 'active').map((q) => [q.id, q]));
    for (const [id, m] of this.sites) {
      if (!want.has(id)) {
        this.game.scene.remove(m);
        m.traverse((o) => { if (o.userData.own) o.geometry?.dispose(); });
        this.sites.delete(id);
      }
    }
    for (const [id, q] of want) {
      if (this.sites.has(id)) continue;
      const m = buildSiteMesh();
      m.position.set(q.site.x, 0, q.site.z);
      this.game.scene.add(m);
      this.sites.set(id, m);
    }
  }
}
