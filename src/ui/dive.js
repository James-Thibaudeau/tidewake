// UI part: diving (Phase 23.6; dive.js is the game's side): the gear's card in
// the shipwright's grid, and a small copper helmet on the chart and the minimap
// for every dive site you have charted, with a tick once its chest is open.
// Methods are mixed into UI (see ../ui.js), so `this` is the UI instance.
import { ICONS } from './icons.js';
import { esc, TAU } from './shared.js';

const INK = '#0b1830';

/** A diver's copper helmet, `s` px from its middle to its edge; `done` puts a green tick on it. */
export function drawHelmet(g, x, y, s, done = false) {
  g.save();
  g.translate(x, y);
  g.lineJoin = 'round'; g.lineCap = 'round';
  g.strokeStyle = INK; g.lineWidth = Math.max(1.2, s / 5);
  g.fillStyle = '#a8602c'; // the collar
  g.beginPath(); g.moveTo(-s * 0.95, s * 0.95); g.lineTo(-s * 0.62, s * 0.5); g.lineTo(s * 0.62, s * 0.5); g.lineTo(s * 0.95, s * 0.95); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = '#d98a45'; // the bowl
  g.beginPath(); g.arc(0, -s * 0.12, s * 0.8, 0, TAU); g.fill(); g.stroke();
  g.fillStyle = '#bfeaf0'; // the window
  g.beginPath(); g.arc(0, -s * 0.1, s * 0.42, 0, TAU); g.fill(); g.stroke();
  if (done) {
    const tick = () => { g.beginPath(); g.moveTo(s * 0.25, s * 0.5); g.lineTo(s * 0.62, s * 0.9); g.lineTo(s * 1.3, -s * 0.05); g.stroke(); };
    g.lineWidth = Math.max(3.4, s * 0.62); tick();
    g.strokeStyle = '#8fe36a'; g.lineWidth = Math.max(1.8, s * 0.32); tick();
  }
  g.restore();
}

export class DiveUI {
  /** The sites on the chart (chart.js: the home sea's page). */
  drawDiveMarks(g, X, Y, s) {
    for (const { site, done } of this.game.dive?.charted || []) drawHelmet(g, X(site.x), Y(site.z), s, done);
  }

  /** …and those near the boat on the minimap. */
  drawMiniDiveMarks(g, X, Y, s, bx, bz, range) {
    for (const { site, done } of this.game.dive?.charted || []) {
      if (Math.abs(site.x - bx) < range + 50 && Math.abs(site.z - bz) < range + 50) drawHelmet(g, X(site.x), Y(site.z), s, done);
    }
  }

  /** The diving gear at the shipwright: locked until the Copper-Clad Hull is fitted. */
  gearCard() {
    const c = this.game.dive?.card();
    if (!c) return '';
    const pips = Array.from({ length: c.tiers }, (_, i) => `<span class="pip${i < c.tier ? ' on' : ''}"></span>`).join(''), b = c.button;
    return `<div class="card${c.next ? '' : ' maxed'}">
      <div class="cardHead"><div class="cardIcon">${ICONS.diver}</div>
        <div><div class="cardName">${esc(c.name)}</div></div>
        <div class="pips">${pips}</div></div>
      <div class="cardCur">${esc(c.cur)}</div>
      <div class="cardNext">${c.next ? `Next: <b>${esc(c.next)}</b>. ` : ''}${esc(c.more)}</div>
      ${c.quote ? `<div class="cardNext">${esc(c.quote)}</div>` : ''}
      <button class="btn${b.enabled ? ' primary' : ''}" data-gear="1" ${b.enabled ? '' : 'disabled'}>${esc(b.label)}</button></div>`;
  }
}
