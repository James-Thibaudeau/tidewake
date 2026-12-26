// UI part: the pressed-flower book (the rules are ashore/flowers.js, Grandma's
// side home.js, the words home-text.js FLOWER_TEXT). Your Book of Pressed Flowers,
// a page in the journal's Grandfather's Journals tab after the letters (and The
// Crew): a line counting its pages against his, then a page for each island
// pressed, with the flower's picture (flower-pictures.js), the island's name and
// the day, in Grandma's neat hand (and after them the far page, 24.4: a flower from each far
// island, by its name out there); her card on the porch when she presses what you
// brought; and a small flower by a pressed island's name on the chart. Methods are
// mixed into UI (see ../ui.js), so `this` is the UI instance.
import { FLOWERS, HIS_BOOK, flowerOf, flowerFrom, bookPages, carried, farPages, isFarKey } from '../ashore/flowers.js';
import { FLOWER_TEXT } from '../home-text.js';
import { FAR_TEXT } from '../far-text.js';
import { FLOWER_ART } from './flower-pictures.js';
import { esc } from './shared.js';

const fill = (s, vars) => s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] ?? m));
const WORDS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'];

export class BookUI {
  /** Is the book in the journal? Once there is a page, or a flower on its way to one. */
  get bookPageOpen() { return bookPages(this.game.state) + carried(this.game.state) > 0; }

  /** Your Book of Pressed Flowers: the count against his, then a page per island, oldest first. */
  bookPage() {
    const g = this.game, st = g.state, T = FLOWER_TEXT.book, F = st.home?.flowers || { picked: {}, pressed: {} };
    const n = bookPages(st), keeper = !!st.home?.noted?.['flowers:all'];
    const count = fill(n > HIS_BOOK ? T.passed : n === 1 ? T.one : T.count, { n, his: HIS_BOOK });
    const leaf = (kind, name, day) => `<div class="bookLeaf"><svg viewBox="0 0 80 100" aria-hidden="true">${FLOWER_ART[kind]()}</svg>
        <b>${esc(FLOWER_TEXT.names[kind])}</b><span>${esc(name)}</span><span class="day">${esc(fill(T.day, { day }))}</span></div>`;
    const pages = Object.entries(F.pressed).filter(([id]) => !isFarKey(id)).sort((a, b) => a[1] - b[1] || a[0] - b[0]).map(([id, day]) => {
      const I = g.world.islands[id], kind = flowerOf(I);
      return kind ? leaf(kind, I.name, day) : '';
    }).join('');
    // the far page (24.4): a flower from every far island, called what you named it (far.js)
    const far = farPages(st).map(([id, day]) => {
      const I = g.far?.islandOf(id), kind = flowerFrom(I);
      return kind ? leaf(kind, g.far.label(I), day) : '';
    }).join('');
    const card = farPages(st).some(([id]) => flowerOf(g.far?.islandOf(id)) === 'ember') ? `<p class="crewNote"><b class="flowerName">${esc(FLOWER_TEXT.names.ember)}</b> ${esc(FLOWER_TEXT.cards.ember)}</p>` : '';
    const farPage = far ? `<h4 class="bookFar">${esc(FAR_TEXT.book.title)}</h4><p class="crewNote">${esc(FAR_TEXT.book.line)}</p><div class="bookLeaves">${far}</div>${card}` : '';
    const held = carried(st);
    const note = held ? `<p class="crewNote">${esc(fill(T.carried, { n: held, home: g.world.home.name }))}</p>` : '';
    return `<div class="jPage book"><div class="jNo">${esc(keeper ? T.keeper : T.eyebrow)}</div><h3>${esc(T.title)}</h3>
      <p class="bookCount">${esc(count)}</p>${note}${pages ? `<div class="bookLeaves">${pages}</div>` : far ? '' : `<p class="crewNote">${esc(T.empty)}</p>`}${farPage}</div>`;
  }

  /** Grandma's card as she presses the flowers you brought home (home.js pressFlowers): what you did, what she says. */
  pressedCard(P, card) {
    const T = FLOWER_TEXT.press, name = FLOWER_TEXT.names[P.kind] || '';
    const did = P.n === 1 ? fill(T.one, { flower: name, island: P.island }) : fill(T.many, { n: P.n });
    const says = P.first ? T.first : P.n === 1 ? T.single : P.n === 2 ? T.two : fill(T.lots, { Count: WORDS[P.n] || String(P.n) });
    const art = P.kind ? `<div class="porchGift bookGift"><svg viewBox="0 0 80 100" aria-hidden="true">${FLOWER_ART[P.kind]()}</svg><div><b>${esc(FLOWER_TEXT.book.title)}</b><span>${esc(fill(bookPages(this.game.state) === 1 ? FLOWER_TEXT.book.one : FLOWER_TEXT.book.count, { n: bookPages(this.game.state), his: HIS_BOOK }))}</span></div></div>` : '';
    return card(did, says, art);
  }

  /**
   * On the chart: a small flower after a pressed island's name (x, y: the name's middle and baseline). The far
   * page passes the island's record key (`far:<id>`) and the name it letters (ui/far-chart.js).
   */
  drawBookMark(g, I, x, y, fs, dpr, key = I.id, name = I.name) {
    const kind = this.game.state.home?.flowers?.pressed?.[key] ? flowerOf(I) : null;
    if (!kind) return;
    const w = g.measureText(name).width, s = fs * 0.85;
    FLOWER_ART.mark(g, x + w / 2 + s * 0.75 + dpr, y - fs * 0.42, s, FLOWERS[kind].petal);
  }
}
