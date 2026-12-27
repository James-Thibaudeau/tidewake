// Grandma's porch, the game's side (docs/feature-plan.md, Phase 15.1): coming
// home to Port Haven. Each dock there is a visit: a line if you've been away,
// up to three pieces of news and her answers, and now and then something she
// has knitted. The Grandma tab (ui/porch.js) shows the visit; looking at it is
// telling her. From the sea: a lamp in her window every night you're away (the
// town draws it: sea-town.js), and after two days or more away (or whenever
// you sail in on grandfather's ship) she is at the end of the pier, waving: on the explorer's own rig, as Sable is,
// dressed from the wardrobe (GRANDMA_PROFILE).
//
// What counts as news, and the save's record of it, is home-news.js; her words
// are home-text.js. Flowers you carry home for the book she presses as you dock
// (pressFlowers; the rules are ashore/flowers.js), with a card about them, and
// gives what the book's pages earn. Once the restoration opens, a visit also has his old crew's
// cards for you (crew.js deals them as you hear her). Nothing here changes a stat or gates the story.
import * as THREE from 'three';
import { Explorer } from './explorer.js';
import { headingOf, wrapAngle } from './util.js';
import { toTell, giftDue, porchOpen, normalizeHome, PER_VISIT, AWAY_DAYS, WAVE_DAYS } from './home-news.js';
import { CLOTH_COLORS } from './cosmetics.js';
import { paintInfo } from './paints.js';
import { GRANDMA_PROFILE, FLOWER_TEXT, countWord } from './home-text.js';
import { FAR_TEXT } from './far-text.js';
import { BOOK_REWARDS, bookPages, everyKind, worldKinds, flowerFrom, isFarKey } from './ashore/flowers.js';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const NEAR = 900;          // she comes down to the pier when you're this close to the harbor
const WAVE_FROM = 420;     // …and waves once you're this close

export class Home {
  constructor(game) {
    this.game = game;
    this.visit = null;     // this dock's visit: { first, away, news, more, quiet, heard, gift, crew, pressed }
    this.waving = false;
    this.ex = null;        // Grandma on the pier (explorer.js), made the first time she's needed
    game.events.on('dock', (I) => this.onDock(I));
    game.events.on('setSail', () => { this.visit = null; this.waving = false; this.sailedOut = false; });
    // news the save doesn't otherwise keep
    game.events.on('rogue', () => this.note('first:rogue'));
    game.events.on('finale', () => this.note('first:finale'));
  }

  get world() { return this.game.world; }
  /** The save's record (made good for anything that predates it). */
  get H() {
    const st = this.game.state;
    if (!st.home || !Array.isArray(st.home.told)) st.home = normalizeHome(st.home, st);
    return st.home;
  }
  get atHome() { return this.game.inPort && this.game.dockedIsland === this.world.home; }
  get open() { return porchOpen(this.game.state); }

  note(key) {
    const H = this.H;
    if (!H.noted[key]) H.noted[key] = this.game.state.day || 1;
  }

  // -------------------------------------------------------------- a visit
  onDock(port) {
    const g = this.game, st = g.state;
    if (port !== this.world.home) return;
    const H = this.H, day = st.day || 1;
    const away = day - (H.lastDay || 0);
    H.lastDay = day;
    this.visit = null;
    const pressed = this.pressFlowers();
    this.russet();
    if (this.open) {
      const news = toTell(st);
      this.visit = {
        first: !H.taught && (news.length > 0 || !!pressed),
        away: H.taught && away >= AWAY_DAYS ? day : null,
        news: news.slice(0, PER_VISIT), more: news.length > PER_VISIT,
        quiet: day, heard: false, gift: null,
        crew: !!g.crew?.cardsDue,   // his old crew's cards (crew.js)
        pressed,                    // the flowers she pressed as you came in: { n, first, kind, island }, or null
      };
    }
    g.savePortState();
    this.teach();
  }

  /** The first time there's news, the tab opens by itself, once: after any scene this dock plays. */
  async teach() {
    const g = this.game, ui = g.ui, V = this.visit;
    await sleep(60);
    while (ui.isStoryOpen || ui.isFoundOpen) await sleep(200);
    await sleep(120);   // (a scene ends by opening the port sheet again: let it)
    if (!this.atHome || this.visit !== V) return;
    if (V?.first) {
      this.H.taught = true;
      ui.setPortTab('grandma');
    } else ui.refreshPorch();
  }

  /** Is there something on the porch you haven't looked at? (the tab's badge) */
  get waiting() {
    const V = this.visit;
    return V && !V.heard ? V.news.length + (giftDue(this.H) || V.first ? 1 : 0) + (V.crew ? 1 : 0) + (V.pressed ? 1 : 0) : 0;
  }

  /** Looking at the tab is telling her: this visit's news is heard, and a gift that's due is given. */
  hear() {
    const g = this.game, V = this.visit, H = this.H;
    if (!V || V.heard || !this.atHome) return;
    V.heard = true;
    for (const k of V.news) if (!H.told.includes(k)) H.told.push(k);
    if (V.crew) g.crew?.deal();
    const G = giftDue(H);
    if (G) {
      H.gifts.push(G.id);
      g.unlockCosmetic(G.id, 'grandma');
      V.gift = G.id;
      g.audio.play('treasure');
    }
    g.savePortState();
  }

  /** Put her gift on (the bobble hat comes in the colour of your sail). */
  wear(id) {
    const g = this.game, p = g.state.profile, [slot, style] = id.split(':');
    if (!p[slot] || !g.state.wardrobe.includes(id)) return;
    p[slot] = { ...p[slot], style };
    if (id === 'hat:bobble') p.hat.color = this.sailCloth() || p.hat.color;
    g.applyProfile();
    g.savePortState();
    g.events.emit('outfit', p);
  }

  /** The wardrobe colour nearest your sail's cloth, or null for a plain sail. */
  sailCloth() {
    const id = (this.game.paintYard?.livery || this.game.state.livery)?.sail, P = id && paintInfo('cloth', id), hex = P && (P.color2 || P.color);   // (a striped sail: its stripe)
    if (!hex) return 'cream';
    const c = new THREE.Color(hex), k = new THREE.Color();
    let best = null, bd = Infinity;
    for (const P of CLOTH_COLORS) {
      k.set(P.base);
      const d = (c.r - k.r) ** 2 + (c.g - k.g) ** 2 + (c.b - k.b) ** 2;
      if (d < bd) { bd = d; best = P.id; }
    }
    return best;
  }

  // -------------------------------------------------------------- the pressed-flower book
  /**
   * Docking at home: every flower in your hat band becomes a page of the book (dated the
   * day it was picked), and what the book's pages earn is given: the buttonhole flower,
   * and the note that the book has every kind (the paint yard's are earned by its own
   * rules, paints.js). Returns { n, first, kind, island } for her card, or null.
   */
  pressFlowers() {
    const g = this.game, st = g.state, F = this.H.flowers, ids = Object.keys(F.picked);
    if (!ids.length) return null;
    // (a far island's flower is kept by its far key, `far:<id>`, and called what you named it: far.js)
    const first = !Object.keys(F.pressed).length, far = isFarKey(ids[0]);
    const I = far ? g.far?.islandOf(ids[0]) : this.world.islands[ids[0]];
    for (const id of ids) { F.pressed[id] = F.picked[id]; delete F.picked[id]; }
    const pages = bookPages(st);
    for (const R of BOOK_REWARDS) {
      if (R.cosmetic && pages >= R.at) g.unlockCosmetic(R.cosmetic, 'flowers');
      if (R.at === 'all' && everyKind(st, this.world.islands, this.kinds)) this.note(R.key);
    }
    return { n: ids.length, first, kind: flowerFrom(I), island: (far && I ? g.far.label(I) : I?.name) || '' };
  }

  /** A flower from the russet isles in the book, past the edge of the chart, is news of its own (kept by the far island's key: far.js). */
  russet() {
    const g = this.game, H = this.H;
    if (H.noted['far:russet']) return;
    if (Object.keys(H.flowers.pressed).some((k) => isFarKey(k) && g.far?.islandOf(k)?.russet)) this.note('far:russet');
  }

  /** What the blanks in her news are filled with (home-text.js NEWS_LINES), besides your name: the first island you named, how many, the far harbor, the russet isles' flower. */
  get newsVars() {
    const names = Object.values(this.game.state.far?.names || {});
    return { island: names[0], n: countWord(names.length), harbor: FAR_TEXT.harbor.name, flower: FLOWER_TEXT.names.ember };
  }

  /** The kinds of flower that grow in this world (every biome and every landmark you can land on). */
  get kinds() { return (this._kinds ||= worldKinds(this.world.islands)); }

  // -------------------------------------------------------------- from the sea
  /** For the town (sea-town.js): the lamp burns in her window every night you're away, and goes out the night you dock. */
  seaEnv() {
    const st = this.game.state;
    return { lamp: !this.atHome && this.H.lastDay !== (st.day || 1) };
  }

  /** Every frame at sea: she comes down to the end of the pier when you sail in after two days or more away. */
  update(time) {
    const g = this.game, st = g.state, I = this.world.home, b = g.boat.pos;
    const dt = Math.min(0.1, Math.max(0, time - (this.lastT ?? time)));
    this.lastT = time;
    if (!st || g.mode === 'title' || !I?.dock) return this.hide();
    if (this.posed) return this.stand(this.posed, dt, time);
    if (g.launch?.aboard) return this.hide();   // (she is at the helm beside you: launch.js)
    const D = I.dock, d = Math.hypot(D.x - b.x, D.z - b.z);
    // after two days or more away, or whenever you sail in on his ship
    const due = (st.day || 1) - (this.H.lastDay || 0) >= WAVE_DAYS || (g.boat.ship === 'his' && this.sailedOut);
    if (g.mode === 'sailing' && d > NEAR) this.sailedOut = true;
    if (!this.waving && g.mode === 'sailing' && d < NEAR && due) this.waving = true;
    if (this.waving && d > NEAR * 1.6) this.waving = false;
    if (!this.waving || g.mode === 'ashore' || g.mode === 'landing') return this.hide();
    const ex = this.grandma(), P = this.pierEnd(I);
    ex.root.visible = true;
    ex.root.position.set(P.x, P.y, P.z);
    // she turns to face you, not all at once
    const want = headingOf(b.x - P.x, b.z - P.z);
    ex.root.rotation.y += wrapAngle(want - ex.root.rotation.y) * Math.min(1, dt * 3);
    ex.update(dt, time, { footSpeed: 0, grounded: true, vy: 0, turn: 0 });
    if (g.mode !== 'docked' && d < WAVE_FROM) this.waveArm(ex, time);
  }

  /** The launch (launch.js): she stands where the scene puts her, { x, y, z, face }, with her arm up. */
  stand(P, dt, time) {
    const ex = this.grandma();
    ex.root.visible = true;
    ex.root.position.set(P.x, P.y, P.z);
    ex.root.rotation.y = P.face;
    ex.update(dt, time, { footSpeed: 0, grounded: true, vy: 0, turn: 0 });
    this.waveArm(ex, time);
  }

  /** Her right hand up over her head, waving side to side. */
  waveArm(ex, time) {
    const A = ex.arms.right, S = A.shoulder.position, side = Math.sign(S.x) || -1;
    const wag = Math.sin(time * 7) * 0.1;
    this._hand ||= new THREE.Vector3();
    this._pole ||= new THREE.Vector3();
    ex.solveArm(A, this._hand.set(S.x + side * (0.28 + wag), S.y + 0.5, 0.12), this._pole.set(side * 0.3, -0.4, -1), 1);
  }

  hide() {
    if (this.ex) this.ex.root.visible = false;
  }

  /** Grandma on the explorer's rig, dressed from the wardrobe; her shawl is yours once she's given it. */
  grandma() {
    const shawl = !this.H.gifts.includes('neck:shawl');
    if (!this.ex) {
      this.ex = new Explorer(GRANDMA_PROFILE);
      this.ex.setPose('ground');
      this.game.scene.add(this.ex.root);
    }
    if (this.exShawl !== shawl) {
      this.exShawl = shawl;
      this.ex.setAppearance(shawl ? GRANDMA_PROFILE : { ...GRANDMA_PROFILE, neck: { style: 'scarf', color: 'cream' } });
    }
    return this.ex;
  }

  /** The end of Port Haven's pier (world.js buildPier), on the deck. */
  pierEnd(I) {
    if (this._end?.I === I) return this._end;
    const D = I.dock, dx = Math.cos(D.angle), dz = Math.sin(D.angle), r = D.endR - 0.7;
    return (this._end = { I, x: I.x + dx * r, y: 1.7, z: I.z + dz * r });
  }
}
