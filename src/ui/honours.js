// UI part: the journal's Honours tab (docs/feature-plan.md, Phase 21, "The page"). The head (how many of
// how many, and the next reward), then the honours group by group, one row each: a stamp, the name, the
// line, and on the right the day it was earned or, for a counted one not yet earned, a thin bar and
// "17 of 25". Earned is in full colour; not yet is pale, with its name and line showing. A hidden one not
// yet earned is a blank stamp and "Not yet"; the secret one is not there until earned; waiting ones never
// are. What shows comes from listed() in honours-rules.js, so the page can't say more than the rules.
// The tab's dot (and the journal button's) is game.honours.fresh: what was earned since the page was last
// open. Opening the page clears it; one earned while the page is open redraws it where you were.
// The rows are not buttons: Tab and ↑ ↓ move through them (ui.js), as through the other tabs' buttons.
// Methods are mixed into UI (see ../ui.js), so `this` is the UI instance.
import { GROUPS, STAMPS, TOTAL, listed, score, nextReward, honourFacts } from '../honours-rules.js';
import { GROUP_NAMES, HONOUR_TEXT, HONOUR_PAGE } from '../honours-text.js';
import { paintInfo, KINDS } from '../paints.js';
import { esc, fillVars, fmt } from './shared.js';
import { HONOUR_ART, HONOUR_BLANK } from './icons.js';

const stampSvg = (body) => `<svg viewBox="0 0 48 48" aria-hidden="true">${body}</svg>`;

export class HonoursUI {
  /** The world's few facts the rules need, made once for this world (the game's own, if it keeps them). */
  honourWorld() {
    const g = this.game;
    if (g.honours?.W) return g.honours.W;
    if (this.honourW?.world !== g.world) this.honourW = { world: g.world, W: honourFacts(g.world, g.dive.sites) };
    return this.honourW.W;
  }

  /** A reward's name for the head: the paint yard's own, or its shelf's until the yard has it. */
  honourReward(key) {
    const [kind, id] = key.split(':');
    return paintInfo(kind, id)?.name || KINDS[kind]?.name || key;
  }

  /** The right-hand side of a row: the day it was earned, or how far along a counted one is. */
  honourSide(r) {
    if (r.earned) {
      const day = r.day ? fillVars(HONOUR_PAGE.day, { day: r.day }) : HONOUR_PAGE.before;
      return `<span class="hDay${r.day ? '' : ' before'}">${esc(day)}</span>`;
    }
    const p = r.progress;
    // (a rung of a ladder shows nothing until the rung before it is passed: that one has the bar)
    if (!p || (p.from && p.n <= p.from)) return '';
    const from = p.from || 0, k = p.of > from ? Math.max(0, Math.min(1, (p.n - from) / (p.of - from))) : 0;
    const text = fillVars(HONOUR_PAGE.of, { n: fmt(p.n), of: fmt(p.of) });
    return `<span class="hProg"><span class="hBar" aria-hidden="true"><span style="width:${(k * 100).toFixed(1)}%"></span></span><span class="hOf">${esc(text)}</span></span>`;
  }

  /** An honour's stamp as it is earned, for its banner (ui.js banner). */
  honourStamp(stamp) {
    return HONOUR_ART[stamp] ? stampSvg(HONOUR_ART[stamp](true)) : '';
  }

  /** One row: a stamp, the words, and the side. */
  honourRow(r) {
    const T = HONOUR_TEXT[r.id], cls = r.earned ? 'got' : r.blank ? 'blank' : 'pale';
    const art = r.blank ? HONOUR_BLANK : HONOUR_ART[STAMPS[r.group]](r.earned);
    const words = r.blank
      ? `<span class="hName">${esc(HONOUR_PAGE.notYet)}</span>`
      : `<span class="hName">${esc(T.name)}</span><span class="hLine">${esc(T.line)}</span>`;
    const label = r.blank ? HONOUR_PAGE.notYet : `${T.name}. ${T.line}.`;
    return `<div class="hRow ${cls}" role="listitem" tabindex="0" aria-label="${esc(label)}" data-honour="${r.blank ? '' : esc(r.id)}">
      <span class="hStamp">${stampSvg(art)}</span><span class="hWords">${words}</span>${this.honourSide(r)}</div>`;
  }

  /** The Honours tab: the head, then each group's rows. */
  renderHonours() {
    const g = this.game, d = g.state, rows = listed(d, this.honourWorld());
    const n = score(d.honours), next = nextReward(d.honours);
    let sub = '';
    if (n >= TOTAL) sub = HONOUR_PAGE.all;
    else if (next) sub = fillVars(HONOUR_PAGE.next, { reward: this.honourReward(next.key), at: next.at, left: next.left });
    const head = `<div class="hHead"><b>${esc(fillVars(HONOUR_PAGE.head, { n, of: TOTAL }))}</b>${sub ? `<span>${esc(sub)}</span>` : ''}</div>`;
    let html = head;
    for (const group of GROUPS) {
      const mine = rows.filter((r) => r.group === group);
      if (!mine.length) continue;
      const got = mine.filter((r) => r.earned).length;
      html += `<h3 class="sectionTitle hGroup"><span>${esc(GROUP_NAMES[group])}</span><span class="hGot">${esc(fillVars(HONOUR_PAGE.of, { n: got, of: mine.length }))}</span></h3>
        <div class="hList" role="list">${mine.map((r) => this.honourRow(r)).join('')}</div>`;
    }
    return html;
  }

  /** The dot on the Honours tab and on the journal button: something earned you haven't looked at. */
  honoursDot() {
    const n = this.game.honours?.fresh || 0, open = !!this.journalOpen && this.journalTab === 'honours';
    this.el.honoursDot?.classList.toggle('hidden', !n || open);
    this.el.journalDot?.classList.toggle('hidden', !n || !!this.journalOpen);
  }

  /** game.honours looked the record over: redraw the page if it's open and something was earned (where you were), else the dot. */
  honoursChanged(added) {
    if (!(added && this.journalOpen && this.journalTab === 'honours')) { this.honoursDot(); return; }
    const body = this.el.journalBody, top = body.scrollTop, at = document.activeElement?.closest?.('.hRow')?.dataset.honour;
    this.renderJournal();
    body.scrollTop = top;
    if (at) body.querySelector(`.hRow[data-honour="${CSS.escape(at)}"]`)?.focus({ preventScroll: true });
  }

  /** ↑ ↓ on the Honours tab: the next or previous row (Tab does the same), scrolled into view. */
  stepHonour(d) {
    const rows = [...this.el.journalBody.querySelectorAll('.hRow')];
    if (!rows.length) return;
    const i = rows.indexOf(document.activeElement);
    const to = rows[i < 0 ? (d > 0 ? 0 : rows.length - 1) : Math.max(0, Math.min(rows.length - 1, i + d))];
    to.focus({ preventScroll: true });
    to.scrollIntoView({ block: 'nearest' });
  }
}
