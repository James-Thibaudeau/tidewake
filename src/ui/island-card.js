// UI part: an island's card on the sea chart (Phase 18.4). Tap an island you
// have charted and a card opens under it; once you've been ashore it says what
// you remember the island by, its set piece and where it stands: "Fern Cay: a
// windmill on the terraces." (set-piece-text.js; which piece is the island's,
// ashore/set-pieces.js). Before that, that it is not yet explored. Only on the
// home page and only for ordinary islands (ports, landmarks and the levels of
// their own have their own pictures). Tap it again, or anywhere else, to close
// it. Drawn on the canvas, as the island names are: no HTML.
import { ordinaryIsland } from '../ashore/island-moves.js';
import { planFor } from '../ashore/plans.js';
import { pieceLine, unexploredLine } from '../set-piece-text.js';

export class IslandCardUI {
  setupIslandCard() {
    const c = this.el.mapCanvas;
    if (!c) return;
    let down = null;
    c.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY, id: e.pointerId }; });
    c.addEventListener('pointerup', (e) => {
      const d = down; down = null;
      if (!d || d.id !== e.pointerId || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 6 || this.map.page === 'far') return;
      const r = c.getBoundingClientRect();
      this.islandCardTap(e.clientX - r.left, e.clientY - r.top);
    });
  }

  /** A tap on the home page at (px, py) in CSS pixels: the card for the charted island there, or none. */
  islandCardTap(px, py) {
    const m = this.map, c = this.el.mapCanvas, st = this.game.state, world = this.game.world;
    if (!world || !st) return;
    const wx = m.cx + (px - c.clientWidth / 2) / m.zoom, wz = m.cz + (py - c.clientHeight / 2) / m.zoom;
    let best = null, bd = Infinity;
    for (const I of world.islands) {
      if (!ordinaryIsland(I) || !st.discovered?.has(I.id)) continue;
      const d = Math.hypot(I.x - wx, I.z - wz) - I.r * 1.1;
      if (d < Math.max(0, 14 / m.zoom) && d < bd) { best = I; bd = d; }
    }
    m.card = best && best.id !== m.card ? best.id : null;
    m.dirty = true;
  }

  /** The card's words for island I: what you remember it by once you've been ashore. */
  islandCardLine(I) {
    const rec = this.game.state?.ashore?.[I.id];
    return (rec?.visited && pieceLine(I.name, planFor(I).plan, I.piece)) || unexploredLine(I.name);
  }

  /** The open card, under its island (drawMap: X, Y the chart's projection, z its scale). */
  drawIslandCard(g, X, Y, z, dpr) {
    const m = this.map, I = m.card != null && this.game.world?.islands[m.card];
    if (!I || !this.game.state?.discovered?.has(I.id) || m.page === 'far') return;
    const text = this.islandCardLine(I), pad = 10 * dpr, W = g.canvas.width, font = (px) => `600 ${px}px Fredoka, sans-serif`;
    let size = Math.round(14 * dpr);
    g.save();
    g.font = font(size);
    // (a long line on a phone: smaller, so it fits)
    const room = W - 16 * dpr - pad * 2, long = g.measureText(text).width;
    if (long > room) { size = Math.floor((size * room) / long); g.font = font(size); }
    const w = g.measureText(text).width + pad * 2, h = size + pad * 1.6;
    const x = Math.min(Math.max(8 * dpr, X(I.x) - w / 2), W - w - 8 * dpr), y = Math.min(Y(I.z) + I.r * 1.05 * z + 8 * dpr, g.canvas.height - h - 70 * dpr);
    g.fillStyle = 'rgba(255,248,231,0.96)'; g.strokeStyle = '#6b5536'; g.lineWidth = 2 * dpr;
    g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, 8 * dpr) : g.rect(x, y, w, h); g.fill(); g.stroke();
    // (a little point up to the island)
    const px = Math.min(Math.max(x + 14 * dpr, X(I.x)), x + w - 14 * dpr);
    g.beginPath(); g.moveTo(px - 7 * dpr, y + 1); g.lineTo(px, y - 7 * dpr); g.lineTo(px + 7 * dpr, y + 1); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(px - 7 * dpr, y); g.lineTo(px, y - 7 * dpr); g.lineTo(px + 7 * dpr, y); g.stroke();
    g.fillStyle = '#3a2a14'; g.textAlign = 'left'; g.textBaseline = 'middle';
    g.fillText(text, x + pad, y + h / 2);
    g.restore();
  }
}
