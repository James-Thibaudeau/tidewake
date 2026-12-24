// UI part: the journal's Sightings tab. A list, one row for each kind in LOG
// (sightings.js): a small picture on the left, the name, the count and a
// milestone chip, and one line of news on the right. A click opens that kind's
// card at full size over the list (this.sightingOpen, a kind or null), with
// arrows to step through the list and ✕, a click outside or Escape to close.
// The row and the card read the same sightingInfo(), so they can't disagree.
// Methods are mixed into UI (see ../ui.js), so `this` is the UI instance.
import { STYLES } from '../cosmetics.js';
import { SIGHTINGS } from '../story-text.js';
import { logKinds, MILESTONES } from '../sightings.js';
import { paintInfo } from '../paints.js';
import { esc } from './shared.js';
import { SIGHTING_ART } from './icons.js';

const put = (s, vars) => s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] ?? m));

export class SightingsUI {
  get isSightingOpen() { return !!(this.journalOpen && this.journalTab === 'sightings' && this.sightingOpen); }

  /** The kinds the list shows, in LOG's order (a secret, the ridge walk, has no row until it's reported), then the ones from under water, once you own the gear. */
  sightingKinds() { return logKinds(this.game.state.quests?.reports || {}, this.game.state.sightings?.seen, this.game.state.dive?.tier); }

  /** What a kind's row and card say: its words, the count, the milestone, the news. */
  sightingInfo(kind) {
    const g = this.game, T = SIGHTINGS[kind], s = g.state.sightings?.seen?.[kind];
    const art = SIGHTING_ART[kind](!!s);
    if (!s) return { kind, seen: false, T, art };
    // (a walk is walked, not seen: its card says so where it has the words)
    // (the Yeti's is how many splats the try that freed him took: yeti.js)
    const best = kind === 'yeti' ? g.state.yeti?.best : null;
    const count = best != null ? put(T.best[Math.min(2, best)], { n: best }) : s.n === 1 ? T.once || SIGHTINGS.countOnce : put(T.count || SIGHTINGS.count, { n: s.n });
    const first = `${put(T.first || SIGHTINGS.firstSeen, { day: s.day || 1 })}${s.near ? `, ${s.near}` : ''}.`;
    // (a milestone earns a piece for the wardrobe, or a paint for the paint yard)
    const M = MILESTONES[kind], paint = M?.paint ? paintInfo(...M.paint.split(':')) : null;
    const item = paint ? { name: `${paint.name} ${SIGHTINGS.cloth}` } : M && STYLES.find((x) => x.id === M.cosmetic);
    const mile = item ? { done: s.n >= M.n, text: put(s.n >= M.n ? SIGHTINGS.earned : SIGHTINGS.toGo, { n: Math.min(s.n, M.n), of: M.n, item: item.name.toLowerCase() }) } : null;
    const news = [];
    // the ghost ship's card follows her side chain, and keeps her captain's log once you have it
    const chain = kind === 'ghostShip' ? g.seaEvents?.chain.card() : null;
    if (chain) news.push(chain.text);
    // …and the pen pal's, once you are asked to Lanternfall and once you have met
    const pal = kind === 'penpal' ? g.penPal?.card() : null;
    if (pal) news.push(pal);
    const r = g.state.quests?.reports?.[kind], port = r?.state === 'active' ? g.world.islands[r.port] : null;
    if (port) news.push(put(SIGHTINGS.news, { port: port.name }));
    return { kind, seen: true, T, art, count, first, mile, news, read: chain?.read || null };
  }

  /** The picture, whole: the 320×170 view box, scaled to whatever box it's in. */
  sightingArt(info) { return `<svg viewBox="0 0 320 170" aria-hidden="true">${info.art}</svg>`; }

  /** One short row of the list: a button that opens the card. */
  sightingRow(kind) {
    const I = this.sightingInfo(kind);
    const pic = `<span class="sPic">${this.sightingArt(I)}</span>`;
    if (!I.seen) {
      return `<button class="sRow unseen" data-sighting="${kind}">${pic}<span class="sWords">
        <span class="sName">${esc(SIGHTINGS.unseen)}</span><span class="sHint">${esc(I.T.hint)}</span></span></button>`;
    }
    const chip = I.mile ? `<span class="sChip${I.mile.done ? ' done' : ''}">${esc(I.mile.text)}</span>` : '';
    const news = I.news[0] ? `<span class="sNews">${esc(I.news[0])}</span>` : '';
    const dot = I.news.length ? `<span class="sDot" aria-hidden="true"></span>` : '';
    return `<button class="sRow" data-sighting="${kind}">${pic}<span class="sWords">
      <span class="sName">${esc(I.T.name)}</span><span class="sCount">${esc(I.count)}${chip}</span>${news}</span>${dot}</button>`;
  }

  /** The full card, over the list: the picture as large as the sheet allows, and everything it has to say. */
  sightingCard(kind) {
    const I = this.sightingInfo(kind), kinds = this.sightingKinds(), i = kinds.indexOf(kind);
    const name = I.seen ? I.T.name : SIGHTINGS.unseen;
    let body;
    if (!I.seen) body = `<div class="qTitle">${esc(SIGHTINGS.unseen)}</div><div class="qText">${esc(I.T.hint)}</div>`;
    else {
      body = `<div class="qTitle">${esc(I.T.name)}</div>
        <div class="qText">${esc(I.T.about)}</div>
        <div class="qText sFirst">${esc(I.first)}</div>
        <div class="qMeta"><span>${esc(I.count)}</span>${I.mile ? `<span class="cos">${esc(I.mile.text)}</span>` : ''}</div>
        ${I.news.map((t) => `<div class="qStatus">${esc(t)}</div>`).join('')}
        ${I.read ? `<div class="row2"><button class="btn" data-ghostlog="1">${esc(I.read)}</button></div>` : ''}`;
    }
    return `<div class="sBack${this.sightingStill ? ' still' : ''}" data-sclose="1"><div class="card qCard sBig${I.seen ? '' : ' unseen'}" role="dialog" aria-modal="true" aria-label="${esc(name)}" tabindex="-1">
      <button class="sX" data-sclose="1" aria-label="${esc(SIGHTINGS.close)}">✕</button>
      <div class="sArt">${this.sightingArt(I)}
        <button class="sStep prev" data-snext="-1" aria-label="${esc(SIGHTINGS.prev)}">‹</button>
        <button class="sStep next" data-snext="1" aria-label="${esc(SIGHTINGS.next)}">›</button>
        <span class="sOf">${i + 1} / ${kinds.length}</span></div>
      ${body}</div></div>`;
  }

  /** The Sightings tab: the heading, the list, and the open card over it, if there is one. */
  renderSightings() {
    const kinds = this.sightingKinds(), seen = this.game.state.sightings?.seen || {};
    if (this.sightingOpen && !kinds.includes(this.sightingOpen)) this.sightingOpen = null;
    const n = kinds.filter((k) => seen[k]).length;
    const head = `<div class="qEmpty sHead">${esc(SIGHTINGS.intro)} <b>${esc(put(SIGHTINGS.seenOf, { n, of: kinds.length }))}</b></div>`;
    const list = `<div class="sList">${kinds.map((k) => this.sightingRow(k)).join('')}</div>`;
    return head + list + (this.sightingOpen ? this.sightingCard(this.sightingOpen) : '');
  }

  /** Open a kind's card (or step to another), keeping the list where it was. */
  openSighting(kind) {
    // (the backdrop fades in when the card opens, not again at every step)
    this.sightingStill = !!this.sightingOpen;
    this.sightingOpen = kind;
    this.redrawSightings();
    this.el.journalBody.querySelector('.sBig')?.focus({ preventScroll: true });
  }

  /** Step to the previous (-1) or next (1) card in the list's order, unseen ones included. */
  stepSighting(d) {
    const kinds = this.sightingKinds(), i = kinds.indexOf(this.sightingOpen);
    if (i < 0) return;
    this.openSighting(kinds[(i + d + kinds.length) % kinds.length]);
  }

  /** Close the card: back to the list where it was, with the row you opened in focus. */
  closeSighting() {
    const kind = this.sightingOpen;
    this.sightingOpen = null;
    this.redrawSightings();
    this.el.journalBody.querySelector(`.sRow[data-sighting="${kind}"]`)?.focus({ preventScroll: true });
  }

  redrawSightings() {
    const body = this.el.journalBody, top = body.scrollTop;
    body.innerHTML = this.renderSightings();
    body.scrollTop = top;
  }
}
