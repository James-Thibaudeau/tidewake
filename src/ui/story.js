// UI part: story and encounter overlays: the ashore panel, the "Found!"
// pop-up, story cards, the quest tracker on the HUD, and the race panel,
// countdown and hails for the rival. Methods are mixed into UI (see ../ui.js),
// so `this` is the UI instance.
import { fmtDist } from '../quests.js';
import { PROLOGUE, EPILOGUE, REFIT } from '../story-text.js';
import { bearingDeg } from '../util.js';
import { $, PX_PER_DEG, fillVars, clampN, esc, fmt } from './shared.js';
import { ICONS, STORY_ART } from './icons.js';

// how long a line of a hail stays up (ms): time to read it
const hailMs = (text) => Math.max(3400, 1500 + text.length * 55);

// a mitten, for the Yeti's plateau: one gone for every snowball that hits you
const MITT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 21h8v-3.5c2.2-1.6 3.5-4.2 3.5-7.2 0-3.6-2.3-6.3-5.5-6.3S8.5 6.5 8.5 9.4L6.8 8.1C5.7 7.3 4.2 7.6 3.6 8.8c-.5 1 0 2.2.9 2.8L8 14.3z" fill="#e8413a" stroke="#0b1830" stroke-width="1.6" stroke-linejoin="round"/><path d="M7.6 17.5h8.8" stroke="#f4efe4" stroke-width="2.4"/></svg>';

export class StoryUI {
  // ------------------------------------------------------------ ashore
  /** Island panel while ashore (name = null hides it). */
  setAshore(name, gold = 0, left = {}) {
    const el = this.el.ashorePanel;
    if (!el) return;
    el.classList.toggle('hidden', !name);
    if (!name) return;
    this.el.apName.textContent = name;
    this.el.apGold.textContent = fmt(gold);
    const bits = [];
    // (`none`: a place with nothing to take, the lip of the Deep)
    // (`hid`: some are under the snow for now, on Frostspire's run: then they aren't all found)
    if (!left.none && (left.coins || !left.hid)) bits.push(left.coins ? `${left.coins} coin${left.coins === 1 ? '' : 's'} left` : 'All coins found');
    if (left.chest) bits.push('a chest is hidden here');
    if (left.flower) bits.push(left.flower);   // (a flower for the book grows here: ashore/flower-play.js)
    this.el.apLeft.textContent = bits.join(' · ');
  }

  /** The dial of air under water (k: how full, 0-1; null hides it), red when low: dive-play.js. */
  setAir(k, low = false) {
    const el = this.el.apAir;
    if (!el) return;
    el.classList.toggle('hidden', k == null);
    if (k == null) return;
    el.classList.toggle('low', low);
    this.el.apAirDial.style.setProperty('--k', k.toFixed(3));
    this.el.apAirText.textContent = `${Math.round(k * 100)}%`;
  }

  /** The mittens on the Yeti's plateau (ashore/yeti-play.js): `n` of YETI.hits left, the rest gone; null hides them. */
  setMittens(n, of = 3) {
    const el = this.el.apMitts;
    if (!el) return;
    el.classList.toggle('hidden', n == null);
    if (n == null) return;
    el.setAttribute('aria-label', `${n} of ${of} mittens left`);
    el.innerHTML = Array.from({ length: of }, (_, i) => `<span class="mitt${i < n ? '' : ' gone'}">${MITT}</span>`).join('');
  }

  /** The storm countdown while the anchor drags (seconds left; null hides it). */
  setAnchorDrag(left) {
    const el = this.el.apDrag;
    if (!el) return;
    el.classList.toggle('hidden', left == null);
    if (left == null) return;
    const s = Math.ceil(left);
    el.textContent = fillVars(REFIT.dragging, { time: `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` });
  }

  // ------------------------------------------------------------ found!
  get isFoundOpen() { return !!this.foundOpen; }

  /**
   * A celebratory pop-up for things the player finds.
   * opts: { eyebrow, title, items: [{ icon, name, text (may contain <kbd>) }], page, main, later }
   * page: { text, sign }: a page in grandfather's hand, over any items (his last cairn's).
   * Resolves 'main' or 'later' (Esc, the Later button).
   */
  showFound({ eyebrow = '', title = 'You found something!', items = [], page = null, main = 'Wonderful!', later = null }) {
    this.foundOpen = true;
    this.setPrompt(null);
    this.el.foundEyebrow.textContent = eyebrow;
    this.el.foundTitle.textContent = title;
    const his = page ? `<div class="jPage foundPage"><p>${esc(page.text)}</p><p class="sign">${esc(page.sign)}</p></div>` : '';
    this.el.foundItems.innerHTML = his + items.map((it) => `<div class="foundItem">
      <div class="foundIcon">${ICONS[it.icon] || ICONS.star}</div>
      <div>${it.name ? `<div class="foundName">${esc(it.name)}</div>` : ''}<div class="foundText">${it.text || ''}</div></div></div>`).join('');
    this.el.foundMain.textContent = main;
    this.el.foundLater.textContent = later || '';
    this.el.foundLater.classList.toggle('hidden', !later);
    this.el.foundScreen.classList.remove('hidden');
    return new Promise((resolve) => { this.foundResolve = resolve; });
  }

  closeFound(choice) {
    if (!this.foundOpen) return;
    this.foundOpen = false;
    this.el.foundScreen.classList.add('hidden');
    this.game.input?.consumeActions(); // the key that closed it shouldn't also act in the game
    const r = this.foundResolve; this.foundResolve = null;
    r?.(choice);
  }

  // ------------------------------------------------------------ story cards
  get isStoryOpen() { return !!this.storyCardsOpen; }

  /** Show the prologue or epilogue. Resolves when the player has read (or skipped) them. */
  showStoryCards(kind) {
    // 'prologue' | 'epilogue', or a deck of cards (the rival captain's scenes)
    const cards = Array.isArray(kind) ? kind : kind === 'epilogue' ? EPILOGUE : PROLOGUE;
    this.storyDeck = cards;
    this.storyIndex = 0;
    this.storyCardsOpen = true;
    this.setPrompt(null);
    this.el.storyCards.classList.remove('hidden');
    this.renderStoryCard();
    return new Promise((resolve) => { this.storyResolve = resolve; });
  }

  storyStep(n) {
    if (!this.storyCardsOpen) return;
    this.storyIndex += n;
    if (this.storyIndex >= this.storyDeck.length) {
      this.storyCardsOpen = false;
      this.el.storyCards.classList.add('hidden');
      this.game.input?.consumeActions(); // the key that closed the cards shouldn't also dock or search
      const r = this.storyResolve; this.storyResolve = null;
      r?.();
      return;
    }
    this.renderStoryCard();
  }

  renderStoryCard() {
    const c = this.storyDeck[this.storyIndex], vars = { captain: this.game.state.profile?.name || 'Captain' };
    this.el.storyArt.innerHTML = `<svg viewBox="0 0 320 170" aria-hidden="true">${(STORY_ART[c.art] || STORY_ART.boat)()}</svg>`;
    this.el.storyTitle.textContent = c.title ? fillVars(c.title, vars) : '';
    this.el.storyText.textContent = fillVars(c.text, vars);
    // one card alone needs no dot to say which page it is
    this.el.storyDots.innerHTML = this.storyDeck.length < 2 ? '' : this.storyDeck.map((_, i) => `<i class="${i === this.storyIndex ? 'on' : ''}"></i>`).join('');
    const last = this.storyIndex === this.storyDeck.length - 1;
    this.el.storyNext.textContent = last ? (this.storyDeck === PROLOGUE ? 'Set sail' : 'Onward') : 'Next';
    this.el.storySkip.classList.toggle('hidden', last);
  }

  // ------------------------------------------------------------ tracker
  updateQuestTracker() {
    const g = this.game, Qs = g.quests, b = g.boat;
    // a sea race has its own panel (and in fog the arrow would give the buoys away)
    const q = Qs && !g.rival?.racing && !g.far?.away && (g.mode === 'sailing' || g.mode === 'docked' || g.mode === 'docking') ? Qs.pinned : null;
    const tr = this.el.questTracker, cq = this.el.compassQuest;
    if (!q) {
      if (this.last.qt !== null) { tr?.classList.add('hidden'); cq?.classList.add('hidden'); this.last.qt = null; }
      return;
    }
    const t = Qs.target(q);
    const dx = t.x - b.pos.x, dz = t.z - b.pos.z;
    const d = Math.hypot(dx, dz);
    const inside = t.r && d < t.r;
    const key = `${q.id}|${t.label}`;
    if (this.last.qt !== key) {
      this.last.qt = key;
      tr.classList.remove('hidden');
      this.el.qtTitle.textContent = q.title;
      this.el.qtLabel.textContent = t.label;
    }
    const distTxt = inside ? 'In the area' : fmtDist(t.r ? d - t.r : d);
    if (this.el.qtDist.textContent !== distTxt) this.el.qtDist.textContent = distTxt;
    // arrow relative to the ship's heading; the compass pin by bearing
    const brg = bearingDeg(Math.atan2(dx, dz)), head = bearingDeg(b.heading);
    let rel = ((brg - head) % 360 + 540) % 360 - 180;
    this.el.qtArrow.style.transform = `rotate(${rel.toFixed(1)}deg)`;
    this.el.qtArrow.style.opacity = inside ? 0.35 : 1;
    if (cq) {
      if (!this.compassW) this.compassW = this.el.compass?.clientWidth || 0; // measured while hidden at boot
      const w = this.compassW || 300, half = w / 2 - 10;
      const x = clampN(rel * PX_PER_DEG, -half, half);
      cq.classList.remove('hidden');
      cq.classList.toggle('edge', Math.abs(rel * PX_PER_DEG) > half);
      cq.style.left = `${w / 2 + x}px`;
    }
  }

  // ------------------------------------------------------------ the rival
  /** The race panel on the HUD: { title, line }, or null to hide it. */
  setRace(info) {
    const el = this.el.racePanel;
    if (!el) return;
    el.classList.toggle('hidden', !info);
    if (!info) return;
    this.el.rpTitle.textContent = info.title || 'Race';
    this.el.rpLine.textContent = info.line || '';
  }

  /** Big centred "3", "2", "1", "Go!" (null clears it). */
  countdown(text) {
    const el = this.el.countdown;
    if (!el) return;
    el.classList.remove('show');
    if (!text) { el.textContent = ''; return; }
    el.textContent = text;
    void el.offsetWidth;
    el.classList.add('show');
  }

  /**
   * Somebody calls across the water: a speech banner that plays the lines
   * one after another without stopping the game. Resolves when they're done
   * (or when another hail replaces them).
   */
  hail(speaker, lines, { town = false } = {}) {
    const el = this.el.hail;
    if (!el || !lines?.length) return Promise.resolve();
    el.classList.toggle('town', town);   // (somebody in a town, not a captain across the water)
    const token = this.hailToken = (this.hailToken || 0) + 1;
    clearTimeout(this.hailTimer);
    return new Promise((resolve) => {
      let i = 0;
      const next = () => {
        if (token !== this.hailToken) { resolve(); return; }
        if (i >= lines.length) { el.classList.remove('show'); resolve(); return; }
        const text = lines[i++];
        this.el.hailName.textContent = speaker;
        this.el.hailText.textContent = text;
        el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
        this.hailTimer = setTimeout(next, hailMs(text));
      };
      next();
    });
  }

  /** Somebody is calling across the water, or in a town. */
  get isHailing() { return !!this.el.hail?.classList.contains('show'); }

  /** How long `lines` stay up, in seconds. */
  hailTime(lines) { return lines.reduce((s, l) => s + hailMs(l), 0) / 1000; }

  /** Whatever is being said, no more of it (a pane opens over the town; you go aboard). */
  hush() {
    this.hailToken = (this.hailToken || 0) + 1;
    clearTimeout(this.hailTimer);
    this.el.hail?.classList.remove('show');
  }
}
