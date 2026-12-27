// UI part: the Grandma tab at Port Haven (home.js has the visit; home-text.js
// her words). A picture of the porch, then the visit's cards: a line if you've
// been away, each piece of news with her answer, and her gift with a button to
// put it on. With nothing new, one of his stories. Methods are mixed into UI
// (see ../ui.js), so `this` is the UI instance.
import { STYLES } from '../cosmetics.js';
import { PORCH, NEWS_LINES, GIFT_LINES, GIFT } from '../home-text.js';
import { CREW_TEXT } from '../crew-text.js';
import { ICONS, STORY_ART } from './icons.js';
import { esc } from './shared.js';

export class PorchUI {
  /** The tab is there at Port Haven only; its badge is the news waiting. Fills the pane when it's showing. */
  refreshPorch() {
    const g = this.game, H = g.home, tab = this.el.tabGrandma;
    if (!H || !tab) return;
    const here = !!this.portIsland && this.portIsland === g.world.home;
    tab.classList.toggle('hidden', !here);
    if (!here && this.portTab === 'grandma') this.setPortTab('shipwright');
    const n = H.waiting;
    if (this.el.grandmaBadge) { this.el.grandmaBadge.textContent = n; this.el.grandmaBadge.classList.toggle('hidden', !n); }
    if (!here || this.portTab !== 'grandma') return;
    H.hear();
    if (this.el.grandmaBadge) this.el.grandmaBadge.classList.add('hidden');
    this.el.porchCards.innerHTML = this.porchHTML();
  }

  porchHTML() {
    const g = this.game, H = g.home, V = H.visit, name = g.state.profile?.name || 'Captain';
    // (a blank that opens a sentence gets a capital: "Twelve! He'd be green.")
    const vars = { captain: name, ...H.newsVars };
    const fill = (s) => s.replace(/\{(\w+)\}/g, (m, k, at) => (vars[k] === undefined ? m : at === 0 ? vars[k][0].toUpperCase() + vars[k].slice(1) : vars[k]));
    const art = `<div class="porchArt"><svg viewBox="0 0 320 170" aria-hidden="true">${STORY_ART.home()}</svg></div>`;
    const card = (did, says, extra = '') => `<div class="card porchCard">${did ? `<p class="did">${esc(fill(did))}</p>` : ''}<p class="says">“${esc(fill(says))}”</p>${extra}</div>`;
    if (!H.open || !V) return `${art}<div class="porchList"><div class="card porchCard"><p class="did">${esc(PORCH.locked)}</p></div></div>`;
    const cards = [];
    if (V.first) cards.push(card(PORCH.first.did, PORCH.first.says));
    if (V.away) cards.push(card('', PORCH.away[V.away % PORCH.away.length]));
    if (V.pressed) cards.push(this.pressedCard(V.pressed, card));   // the flowers you brought home (ui/book.js)
    for (const k of V.news) { const L = NEWS_LINES[k]; if (L) cards.push(card(L.did, L.says)); }
    // his old crew's midwinter cards (crew.js), once the restoration has opened
    if (V.crew) {
      const T = CREW_TEXT.cards;
      cards.push(card(T.did, T.says, `<div class="porchGift"><span class="ico">${ICONS.letters}</span><div><b>${esc(CREW_TEXT.page.title)}</b><span>${esc(T.item)}</span></div></div>`));
    }
    if (V.gift) {
      const G = GIFT_LINES[V.gift], item = STYLES.find((s) => s.id === V.gift), worn = this.wearing(V.gift);
      cards.push(card('', G.says, `<div class="porchGift"><span class="ico">${ICONS.needle}</span><div><b>${esc(item?.name || G.title)}</b><span>${esc(GIFT.item)}</span></div>
        <button class="btn${worn ? '' : ' primary'}" data-wear="${esc(V.gift)}" ${worn ? 'disabled' : ''}>${worn ? 'Wearing it' : esc(GIFT.wear)}</button></div>`));
    }
    if (!V.news.length && !V.first && !V.crew && !V.pressed) cards.push(card('', PORCH.quiet[V.quiet % PORCH.quiet.length]));
    else if (V.more) cards.push(card('', PORCH.more));
    return `${art}<div class="porchList">${cards.join('')}</div>`;
  }

  wearing(id) {
    const [slot, style] = id.split(':');
    return this.game.state.profile?.[slot]?.style === style;
  }

  wirePorch() {
    this.el.porchCards?.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-wear]');
      if (!b || b.disabled) return;
      this.click();
      this.game.home?.wear(b.dataset.wear);
      this.refreshPorch();
    });
  }
}
