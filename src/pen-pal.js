// The pen pal (Phase 16.3): the game's side of the letters to and from
// Lanternfall. The note in the bottle (the first there is) opens it; the card on
// the Quest Board at any port writes your letter; it goes over the side in a
// bottle when you set sail; the director's next bottle, once it is due, is the
// answer (and bottles come more often while it is); six answers, and the last
// asks you to Lanternfall at night, where Ollie waits at the top of the lantern
// stair with a drawing of your ship (a flag for the paint yard). Each letter
// from Ollie goes in the Sightings log, under Pen pal.
//
// The rules and the save's record (state.sightings.penpal) are pen-pal-rules.js;
// the words pen-pal-text.js; the board's card is ui/port.js (penPalCard).
import * as THREE from 'three';
import { waveHeight } from './waves.js';
import { buildBottle } from './sea-wonders.js';
import { normalizePenPal, phase, choices, write, yourLetter, throwLetter, answer, nextNote, meeting, meet, LANTERNFALL } from './pen-pal-rules.js';
import { PEN_PAL } from './pen-pal-text.js';
import { paintInfo } from './paints.js';

const fill = (s, vars) => s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] ?? m));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const QUEST = 'penpal';
const T = PEN_PAL;
const TOSS = 1.1; // seconds in the air
const BOB = 7;    // …and on the water behind you before it is out of sight

export class PenPal {
  constructor(game) {
    this.game = game;
    this.toss = null; // your bottle going over the side: { group, from, to, t }
    game.events.on('setSail', () => this.onSetSail());
    game.events.on('dock', (I) => this.onDock(I));
  }

  /** The saved record, made whole for a save of any age. */
  get R() {
    const S = this.game.seaEvents.S;
    if (!S.penpal || !Array.isArray(S.penpal.told)) S.penpal = normalizePenPal(S.penpal);
    return S.penpal;
  }
  get phase() { return phase(this.R); }

  /** A letter from Ollie has come (the note, or an answer): it goes in the Sightings log. */
  letterCame() {
    const g = this.game, b = g.boat.pos;
    g.events.emit('sighting', { kind: 'penpal', x: b.x, z: b.z, day: g.state.day || 1 });
  }

  // ------------------------------------------------------------- the note
  /** Which note the bottle holds (sea-events.js openBottle). Lanternfall's is first; reading it opens the card. */
  nextNote(notes, count) {
    const N = nextNote(this.R, notes, count);
    if (!N.pal) return N;
    this.R.read = true;
    this.letterCame();
    return { ...N, then: () => this.game.ui.toast(T.added, 'info') };
  }

  // -------------------------------------------------------- writing back
  /** What the Quest Board shows: { phase, choices, letter } (ui/port.js penPalCard), or null. */
  board() {
    const R = this.R, p = phase(R);
    if (p === 'write') return { phase: p, choices: choices(R, this.game.state).map((t) => ({ topic: t, about: T.topics[t].about })) };
    if (p === 'aboard') return { phase: p, letter: yourLetter(R.stage, R.topic) };
    return null;
  }

  /** Write about `topic` (from the board). */
  write(topic) {
    const g = this.game;
    if (!write(this.R, topic)) return false;
    g.audio.play('click');
    if (g.mode === 'docked') g.savePortState(); else g.saveVoyage();
    return true;
  }

  /** Setting sail with a letter aboard: over the side it goes. */
  onSetSail() {
    const g = this.game;
    if (!throwLetter(this.R, g.state.day || 1)) return;
    g.saveVoyage();
    setTimeout(() => { this.throwBottle(); g.ui.toast(T.thrown, 'info'); }, 2500);
  }

  /** The bottle, out over the rail on the downwind side and into the sea. */
  throwBottle() {
    const g = this.game, b = g.boat;
    if (g.mode !== 'sailing') return;
    this.toss ||= { ...buildBottle() };
    const Tz = this.toss, side = Math.cos(b.heading), sideZ = -Math.sin(b.heading), k = b.sizeScale || 1;
    Tz.group.scale.setScalar(0.35);
    Tz.glint.visible = false;
    Tz.from = { x: b.pos.x + side * 1.2 * k, y: 2.2 * k, z: b.pos.z + sideZ * 1.2 * k };
    Tz.to = { x: b.pos.x + side * 9 * k, z: b.pos.z + sideZ * 9 * k };
    Tz.t = 0;
    Tz.splashed = false;
    if (!Tz.group.parent) g.scene.add(Tz.group);
    Tz.group.visible = true;
  }

  /** Every frame at sea: the bottle you threw. */
  update(dt) {
    const Tz = this.toss;
    if (!Tz?.group.visible) return;
    Tz.t += dt;
    const u = Math.min(1, Tz.t / TOSS);
    const x = Tz.from.x + (Tz.to.x - Tz.from.x) * u, z = Tz.from.z + (Tz.to.z - Tz.from.z) * u;
    const sea = waveHeight(x, z);
    const y = u < 1 ? THREE.MathUtils.lerp(Tz.from.y, sea, u) + Math.sin(u * Math.PI) * 3 : sea + Math.sin(Tz.t * 1.7) * 0.06 - Math.max(0, Tz.t - TOSS - BOB + 1.5) * 0.5;
    Tz.group.position.set(x, y, z);
    Tz.tilt.rotation.set(Tz.t * (u < 1 ? 7 : 0.4), Tz.t * 0.3, u < 1 ? 0 : 1.1);
    if (u >= 1 && !Tz.splashed) { Tz.splashed = true; this.game.seaEvents?.sprays().splash(x, z, 6, 1.5, 3, 0.3); this.game.audio.play('splash'); }
    if (Tz.t > TOSS + BOB || this.game.mode !== 'sailing') Tz.group.visible = false;
  }

  // ----------------------------------------------------------- the answer
  /** The director's bottle, while the answer is due: Ollie's letter (a page for openBottle), or null. */
  answerNow() {
    const g = this.game, L = answer(this.R, g.state.day || 1);
    if (!L) return null;
    this.letterCame();
    g.quests.version++;
    const page = { title: T.title, items: [{ icon: 'letters', name: fill(T.sign, { sign: L.sign }), text: L.lines.join(' ') }] };
    if (L.invite) page.then = () => g.ui.toast(T.quest.status, 'info');
    return page;
  }

  // ---------------------------------------------------------- the meeting
  /** The quest once you are asked to Lanternfall, for the tracker, the journal and the chart. */
  quests() {
    if (this.phase !== 'invited' || !this.port()) return [];
    return [{ id: QUEST, type: 'story', state: 'active', title: T.quest.title, text: T.quest.text,
      giver: { name: T.name, role: 'Pen pal', label: T.quest.label }, reward: { gold: 0 } }];
  }
  port() { return this.game.world.ports.find((P) => P.name === LANTERNFALL) || null; }
  target() {
    const P = this.port();
    return P ? { x: P.dock.x, z: P.dock.z, label: T.quest.status } : null;
  }

  /** The pen pal's card in the Sightings log: a line under it, while you are asked and once you have met. */
  card() {
    const p = this.phase;
    return p === 'invited' ? T.card.invited : p === 'met' ? T.card.met : null;
  }

  onDock(I) {
    const g = this.game, m = meeting(this.R, I.name, g.env.night);
    if (m === 'day') setTimeout(() => g.ui.toast(T.notYet, 'info'), 1500);
    if (m === 'meet') this.meetUp();
  }

  /** At the top of the lantern stair: Ollie, the bottles in the window, and the drawing. */
  async meetUp() {
    const g = this.game;
    if (!meet(this.R)) return;
    g.quests.version++;
    if (g.quests.Q.pinned === QUEST) g.quests.pin('story');
    g.savePortState();
    await sleep(400);
    while (g.ui.isStoryOpen || g.ui.isFoundOpen) await sleep(200);
    await g.ui.showStoryCards(T.cards);
    g.paintYard?.claimEarned(); // (the drawing, a flag at the paint yard from now on)
    g.audio.play('treasure');
    const flag = paintInfo('flag', 'drawing');
    await g.ui.showFound({ eyebrow: T.reward.eyebrow, title: T.reward.title, items: [{ icon: 'flag', name: flag?.name || T.reward.name, text: T.reward.text }], main: T.reward.main });
    g.ui.refreshPort?.();
  }
}
