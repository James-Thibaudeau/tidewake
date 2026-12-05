// UI part: his old crew (crew.js has the rules' game side, crew-text.js the
// words). Their cards on the Quest Board at their port, under a heading of their
// own; The Crew, a page in the journal's Grandfather's Journals tab (one entry
// each: where Grandma's card says they are, what they asked, and once you've
// helped, their story); and a mark on the chart at a port where a card is
// waiting. Methods are mixed into UI (see ../ui.js), so `this` is the UI instance.
import { CREW } from '../crew-rules.js';
import { CREW_TEXT, CREW_LINES } from '../crew-text.js';
import { esc } from './shared.js';

const TAU = Math.PI * 2;
const fill = (s, vars) => s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] ?? m));

export class CrewUI {
  /** The old crew's cards at this port's Quest Board, under their own heading ('' if none live here). */
  crewBoardHTML(port) {
    const Cr = this.game.crew, B = CREW_TEXT.board;
    const cards = (Cr?.at(port) || []).map((M) => Cr.card(M)).filter(Boolean);
    if (!cards.length) return '';
    const html = cards.map((c) => {
      const L = CREW_LINES[c.M.id];
      const foot = c.state === 'lead' ? `<div class="row2"><button class="btn primary" data-crew="${esc(c.M.id)}">${esc(c.button)}</button></div>`
        : c.state === 'asked' ? `<div class="qStatus">${esc(c.status || B.asked)}</div>` : '';
      return `<div class="card qCard storyQ crewQ">
        <div class="giver">${this.avatar({ name: L.name })}<span><b>${esc(L.name)}</b> · ${esc(B.role)}</span></div>
        <div class="qTitle">${esc(c.title)}</div><div class="qText">${esc(c.text)}</div>${foot}</div>`;
    }).join('');
    return `<h3 class="sectionTitle crewHead">${esc(B.heading)}</h3>${html}`;
  }

  wireCrew() {
    this.el.questOffers?.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-crew]');
      if (!b || b.disabled) return;
      this.click();
      this.game.crew?.meet(b.dataset.crew);
      this.refreshPort();
    });
  }

  /** Is The Crew page in the journal? Once Grandma has given you their cards. */
  get crewPageOpen() { return !!this.game.crew && Object.keys(this.game.crew.C).length > 0; }

  /** The Crew: one entry each, in the order of Grandma's cards. */
  crewPage() {
    const Cr = this.game.crew, C = Cr.C, P = CREW_TEXT.page, w = this.game.world;
    const n = CREW.filter((M) => C[M.id] === 'done').length;
    const entries = CREW.map((M) => {
      const L = CREW_LINES[M.id], st = C[M.id], port = Cr.port(M);
      let body;
      if (st === 'done') body = L.story.map((s) => `<p>${esc(s.text)}</p>`).join('');
      else if (st === 'asked') body = `<p class="crewNote">${esc(P.asked)}</p>`;
      else body = `<p class="crewNote">${esc(fill(P.lead, { where: L.where }))}</p>`;
      return `<div class="crewEntry${st === 'done' ? '' : ' unmet'}"><h4>${esc(L.name)}, ${esc(L.role)}<span>${esc(port?.name || w.home.name)}</span></h4>${body}</div>`;
    }).join('');
    return `<div class="jPage"><div class="jNo">${esc(fill(P.count, { n }))}</div><h3>${esc(P.title)}</h3><p>${esc(P.intro)}</p>${entries}</div>`;
  }

  /** On the chart: a little card over a port where one of the crew is waiting to be met. */
  drawCrewMarks(g, X, Y, dpr) {
    const Cr = this.game.crew;
    if (!Cr?.open) return;
    const s = 6 * dpr;
    for (const M of CREW) {
      if (Cr.C[M.id] !== 'lead') continue;
      const P = Cr.port(M);
      if (!P || !this.revealedAt(P.x, P.z)) continue;
      const x = X(P.dock.x) - 12 * dpr, y = Y(P.dock.z) - 12 * dpr;
      g.save();
      g.translate(x, y); g.rotate(-0.15);
      g.fillStyle = '#fff6e6'; g.strokeStyle = '#0b1830'; g.lineWidth = Math.max(1.2, dpr * 1.4); g.lineJoin = 'round';
      g.fillRect(-s, -s * 0.7, s * 2, s * 1.4); g.strokeRect(-s, -s * 0.7, s * 2, s * 1.4);
      g.beginPath(); g.moveTo(-s, -s * 0.7); g.lineTo(0, s * 0.1); g.lineTo(s, -s * 0.7); g.stroke();
      g.fillStyle = '#c8322b'; g.beginPath(); g.arc(0, s * 0.1, s * 0.3, 0, TAU); g.fill();
      g.restore();
    }
  }
}
