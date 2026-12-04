// Carrying castaways home (Phase 16.2): the game's side of the sandbar. "Take
// them aboard" when you are close and slow; the passenger on your deck, forward
// of the helm (the goat at the bow) for the whole trip, through a wreck and a
// reload; the quest, marked on the chart at their home port, which takes no
// side-quest slot, never goes stale and is never lost; and the card when you
// dock there: their thanks, some gold, sometimes something to wear, and with
// the fifth, the cork lifebuoy for the paint yard. When a castaway is left on
// the sand a fishing boat picks them up, and this says so.
//
// The rules and the save's record (state.sightings.rescue) are castaways.js;
// the sandbar is sea-castaway.js; the words castaway-text.js.
import { Explorer } from './explorer.js';
import { buildGoat } from './sea-castaway.js';
import { whoAt, whoById, normalizeRescue } from './castaways.js';
import { CASTAWAY_TEXT } from './castaway-text.js';
import { CASTAWAY } from './config.js';
import { STYLES } from './cosmetics.js';
import { paintInfo } from './paints.js';
import { SIGHTINGS } from './story-text.js';

const fill = (s, vars) => s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] ?? m));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const QUEST = 'castaway';
const T = CASTAWAY_TEXT;

export class Rescue {
  constructor(game) {
    this.game = game;
    this.deck = { who: null, figures: [] };  // who stands on your deck now
    this.people = [];                         // explorers for the deck, made as they're needed
    this.goat = null;
    game.events.on('dock', (I) => this.onDock(I));
    game.events.on('respawn', (I) => this.onDock(I));
  }

  /** The saved record, made whole for a save of any age. */
  get R() {
    const S = this.game.seaEvents.S;
    if (!S.rescue || S.rescue.saved === undefined) S.rescue = normalizeRescue(S.rescue);
    return S.rescue;
  }
  get aboard() { return this.R.aboard; }

  /** Who is waiting on the next sandbar (the director's Sandbar asks as it starts). */
  whoNext() { return whoAt(this.R.next); }

  /** The port a castaway lives at, by its name. */
  portFor(who) { return this.game.world.ports.find((P) => P.name === who.home) || null; }

  // ---------------------------------------------------------------- at sea
  /** The contextual action at the sandbar: { prompt, action? }, or null. */
  interaction(actor, x, z, speed) {
    if (!actor || actor.phase !== 'wave' || this.aboard) return null;
    if (Math.hypot(actor.pos.x - x, actor.pos.z - z) > CASTAWAY.reach) return null;
    return Math.abs(speed) < CASTAWAY.slow ? { prompt: T.prompt, action: () => this.takeAboard(actor) } : { prompt: T.slow };
  }

  /** They wade out and climb up (the hermit hands you his letter), and the quest begins. */
  async takeAboard(actor) {
    const g = this.game, who = actor.who, port = this.portFor(who);
    if (!port || !actor.takeAboard()) return;
    const R = this.R;
    R.next++;
    R.aboard = { who: who.id, port: port.id, day: g.state.day || 1 };
    const ev = g.seaEvents.live;
    if (ev?.kind === 'castaway' && !ev.seen) g.seaEvents.witness(ev);
    g.quests.version++;
    g.audio.play('click');
    g.saveVoyage();
    const W = T.who[who.id], Q = who.letter ? T.letter : T.quest;
    setTimeout(() => g.ui.toast(fill(Q.added, { who: cap(W.name), port: port.name }), 'info'), 2200);
    await sleep(500);
    while (g.ui.isStoryOpen || g.ui.isFoundOpen) await sleep(200);
    await g.ui.showFound({ eyebrow: SIGHTINGS.castaway.name, title: cap(W.name), items: [{ icon: who.letter ? 'letters' : 'scroll', name: who.letter ? T.letter.title : T.quest.title, text: W.met }], main: who.letter ? "I'll take it" : 'Welcome aboard' });
  }

  /** The sandbar's event is over: if it ended with somebody still on the sand, the fishing boat had them. */
  ended(actor) {
    if (!actor?.unsaid) return;
    actor.unsaid = false;
    this.game.ui.toast(T.picked, 'info');
  }

  /** Every frame: the passenger on your deck, if there is one. */
  update(dt, time) {
    const g = this.game, A = this.aboard, live = g.seaEvents.live;
    // while they're still wading out, the sandbar draws them
    const wading = live?.kind === 'castaway' && live.actor.phase === 'wade';
    const who = A && !wading && g.mode !== 'title' && g.mode !== 'ashore' ? whoById(A.who) : null;
    const show = who && !who.letter ? who : null;
    if (show !== this.deck.who) this.seat(show);
    if (!show) return;
    const b = g.boat, k = b.sizeScale || 1;
    this.deck.figures.forEach((F, i) => {
      if (show.goat) {
        // the goat rides at the bow, looking out, and now and then has a go at a rope
        F.group.position.set(0, 1.0 * k, 3.3 * k);
        F.group.rotation.y = Math.sin(time * 0.3) * 0.4;
        F.head.rotation.x = Math.max(0, Math.sin(time * 0.7)) * 0.5;
        return;
      }
      const side = show.two ? (i ? -0.42 : 0.42) : -0.35;
      F.root.position.set(side * k, 1.0 * k, 1.5 * k);
      F.root.rotation.y = show.two ? (i ? 0.5 : -0.5) : 0.2;
      F.update(dt, time, { footSpeed: 0, grounded: true, vy: 0, turn: 0 });
    });
  }

  /** Stand somebody on the deck (or nobody). */
  seat(who) {
    for (const F of this.deck.figures) (F.root || F.group).removeFromParent();
    this.deck = { who, figures: [] };
    if (!who) return;
    const deck = this.game.boat.group;
    if (who.goat) {
      this.goat ||= buildGoat();
      deck.add(this.goat.group);
      this.deck.figures = [this.goat];
      return;
    }
    const looks = who.two ? [who.profile, who.partner] : [who.profile];
    this.deck.figures = looks.map((p, i) => {
      let ex = this.people[i];
      if (!ex) { ex = this.people[i] = new Explorer(p); ex.setPose('ground'); } else ex.setAppearance(p);
      deck.add(ex.root);
      return ex;
    });
  }

  // ------------------------------------------------------------- the quest
  /** The quest while somebody is aboard, for the tracker, the journal and the chart. */
  quests() {
    const A = this.aboard, who = A && whoById(A.who), port = A && this.game.world.islands[A.port];
    if (!who || !port) return [];
    const Q = who.letter ? T.letter : T.quest, name = T.who[who.id].name;
    return [{ id: QUEST, type: 'story', state: 'active', title: Q.title, text: fill(Q.text, { who: name, port: port.name }),
      giver: { name: cap(name), role: 'Castaway', label: Q.label }, reward: { gold: who.gold } }];
  }

  /** Where it points: their home port. */
  target() {
    const A = this.aboard, who = A && whoById(A.who), port = A && this.game.world.islands[A.port];
    if (!who || !port) return null;
    const Q = who.letter ? T.letter : T.quest;
    return { x: port.dock.x, z: port.dock.z, label: fill(Q.status, { who: cap(T.who[who.id].name), port: port.name }) };
  }

  // -------------------------------------------------------------- home port
  async onDock(port) {
    const A = this.aboard;
    if (!A || A.port !== port.id) return;
    const g = this.game, s = g.state, R = this.R, who = whoById(A.who), W = T.who[who.id];
    // what a plain fisherman pays was settled when you took him aboard; the roster's own is theirs
    const gold = who.id === 'fisher' ? whoAt(Math.max(0, R.next - 1)).gold || who.gold : who.gold;
    R.aboard = null;
    R.saved++;
    s.banked += gold;
    const gift = !!who.gift && g.unlockCosmetic(who.gift, 'quest');
    s.stats.quests = (s.stats.quests || 0) + 1;
    if (g.quests.Q.pinned === QUEST) g.quests.pin('story');
    g.quests.version++;
    g.savePortState();
    g.audio.play('treasure');
    g.events.emit('quest:complete', { id: QUEST, type: 'rescue', kind: who.id, title: W.done, reward: { gold } }, port);
    g.ui.refreshPort?.();
    await sleep(60);
    while (g.ui.isStoryOpen || g.ui.isFoundOpen) await sleep(200);
    const items = [{ icon: 'scroll', name: cap(W.name), text: W.thanks }];
    if (gift) items.push({ icon: 'needle', name: W.gift || STYLES.find((x) => x.id === who.gift)?.name, text: T.wear });
    items.push({ icon: 'coin', name: `${gold} gold`, text: T.gold });
    if (R.saved === CASTAWAY.buoy && paintInfo('emblem', 'lifebuoy')) items.push({ icon: 'sail', name: T.buoy.name, text: fill(T.buoy.text, { port: port.name }) });
    await g.ui.showFound({ eyebrow: T.eyebrow, title: W.done, items, main: 'Wonderful!' });
  }
}

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
