// UI part: the chart's far page and the naming card (Phase 24.3: docs/feature-plan.md, "The blank chart").
// Methods are mixed into UI (see ../ui.js), so `this` is the UI instance; ui/chart.js turns to this page.
//
// The chart has two pages once the edge has been crossed: the sea you are in comes up, and the button by the
// chart's tools turns to the other. The far page starts as bare paper with a compass rose and the edge you
// came in by. Sea you have sailed is inked in behind you (state.far.map, inked by far.js); an island seen is a
// pencil outline; an island named (or landed on: 24.4) is inked and lettered in your own hand. When every
// island you name has a name, the page gets a title block: your name and the day it was finished.
//
// The naming card asks for a name: three suggestions, your own (a text field, checked by far-rules.js), or
// later. Names are never put into the page as HTML: the card sets them as text, and the canvas draws them.
import { FAR, WORLD_HALF } from '../config.js';
import { bearingDeg } from '../util.js';
import { $, TAU, clampN, esc } from './shared.js';
import { FAR_MAP, nameOf, nameable, namedCount, isInked, inkedCells, mayRename } from '../far-rules.js';
import { FAR_TEXT, fillFar } from '../far-text.js';

const T = FAR_TEXT;
const HAND = 'Caveat, "Segoe Print", "Bradley Hand", cursive'; // the player's hand, not the printed chart's
const HIS_INK = '#7a4a22'; // his, gone brown
const INK = '#33230f', PENCIL = 'rgba(72,66,60,0.72)', PAPER = '#efe4c4';
// the inner ground of an inked island, by its look (russet: temperate in autumn)
const GROUND = { russet: '#c98a4a', cold: '#e6edf0', volcanic: '#66544a', rocky: '#a89c86', tropical: '#86c76a', temperate: '#93c271' };

export class FarChartUI {
  // ------------------------------------------------------------ the pages
  setupFarChart() {
    this.on('mapPage', () => this.turnMapPage());
    // a tap (not a drag) on a named island of the far page: in port, the card to change its name
    const c = this.el.mapCanvas;
    if (c) {
      let down = null;
      c.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY, id: e.pointerId }; });
      c.addEventListener('pointerup', (e) => {
        const d = down; down = null;
        if (!d || d.id !== e.pointerId || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 6 || this.map.page !== 'far') return;
        const r = c.getBoundingClientRect();
        this.farChartTap(e.clientX - r.left, e.clientY - r.top);
      });
    }
    this.setupNameCard();
  }

  /** Has the far sea a page? Once the edge has been crossed (or while out there, or crossing). */
  get farPageOpen() { return !!(this.game.state?.far?.open || this.game.far?.away); }

  /** Half the width of the sea on the page showing, in metres (the home sea's WORLD_HALF, or the far sea's). */
  mapHalf() { return this.map.page === 'far' ? FAR.half : WORLD_HALF; }

  /** Is the ship on the page showing? (The home page out there has no ship on it, nor the far page at home.) */
  get mapShipHere() { const away = !!this.game.far?.away; return this.map.page === 'far' ? !!this.game.far?.out : !away; }

  /** The page the chart opens at (openMap): the sea you are in. */
  pickMapPage() {
    this.map.page = this.game.far?.away ? 'far' : 'home';
    this.syncMapPage();
  }

  /** The head's title and the page-turn button, for the page showing. */
  syncMapPage() {
    const far = this.map.page === 'far', btn = $('mapPage'), title = $('mapTitle');
    if (title) title.textContent = far ? T.chart.title : T.chart.home;
    if (btn) {
      btn.classList.toggle('hidden', !this.farPageOpen);
      const label = btn.querySelector('.label');
      if (label) label.textContent = far ? T.chart.toHome : T.chart.toFar;
    }
  }

  /** Turn to the other page, centred on the ship if she is on it and on the sea's middle if not. */
  turnMapPage() {
    const m = this.map;
    if (!m.open || (!this.farPageOpen && m.page !== 'far')) return;
    m.page = m.page === 'far' ? 'home' : 'far';
    if (m.page === 'far') this.game.far.farWorld();
    const b = this.game.boat;
    if (this.mapShipHere && b) { m.cx = b.pos.x; m.cz = b.pos.z; } else { m.cx = 0; m.cz = 0; }
    m.zoom = clampN(m.zoom, this.mapFitZoom() * 0.8, 1.2);
    this.clampMap();
    this.syncMapPage();
    if (m.page === 'far') this.buildFarInk(); else this.buildFog();
    this.updateMapStats();
    m.dirty = true;
  }

  // ------------------------------------------------------------ the far page
  /** The ink of the sea sailed, as a little picture a pixel a cell (drawn blurred and scaled up by drawFarMap). */
  buildFarInk() {
    const F = this.game.far;
    if (!F) return;
    const P = 2, N = FAR_MAP.res + P * 2, bits = F.mapBits();
    if (!this.farInkCanvas) {
      this.farInkCanvas = document.createElement('canvas');
      this.farInkCanvas.width = this.farInkCanvas.height = N;
      this.farInkCtx = this.farInkCanvas.getContext('2d');
      this.farInkImg = this.farInkCtx.createImageData(N, N);
    }
    const d = this.farInkImg.data;
    for (let y = 0; y < N; y++) {
      for (let x = 0; x < N; x++) {
        const i = (y * N + x) * 4, on = isInked(bits, x - P, y - P);
        const n = ((x * 73856093) ^ (y * 19349663)) & 15; // a little unevenness, as a wash has
        d[i] = 104 + n; d[i + 1] = 150 + n; d[i + 2] = 178 + (n >> 1); d[i + 3] = on ? 150 + n * 3 : 0;
      }
    }
    this.farInkCtx.putImageData(this.farInkImg, 0, 0);
    this.farInked = inkedCells(bits);
  }

  updateFarMapStats() {
    const g = this.game, R = g.state.far, W = g.far.farWorld(), n = namedCount(R, W);
    const seen = R.seen.length, change = n.named > 0 && mayRename(g.mode);
    this.el.mapStats.innerHTML =
      `<span>${esc(T.chart.named)} <b>${esc(n.named)}</b>/${esc(n.of)}</span>` +
      `<span>${esc(T.chart.seen)} <b>${esc(seen)}</b>/${esc(W.islands.length)}</span>` +
      `<span>${esc(T.chart.day)} <b>${esc(g.state.day || 1)}</b></span>` +
      (change ? `<span>${esc(T.chart.change)}</span>` : '');
  }

  drawFarMap(now) {
    const g = this.mapCtx, c = this.el.mapCanvas, game = this.game, st = game.state, F = game.far;
    if (!g || !st || !F) return;
    const R = st.far, Wd = F.farWorld(), half = Wd.half;
    const dpr = this.mapDpr || 1, m = this.map;
    const W = c.width, H = c.height, z = m.zoom * dpr;
    const X = (x) => W / 2 + (x - m.cx) * z, Y = (zz) => H / 2 + (zz - m.cz) * z;
    if (!this.farInkCanvas) this.buildFarInk();

    // bare paper: the sheet on the chart table, a little darker towards its edges
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = '#cdb57e'; g.fillRect(0, 0, W, H);
    const x0 = X(-half), y0 = Y(-half), ws = half * 2 * z;
    const paper = g.createRadialGradient(X(0), Y(0), ws * 0.2, X(0), Y(0), ws * 0.75);
    paper.addColorStop(0, PAPER); paper.addColorStop(1, '#e2d2a8');
    g.fillStyle = paper; g.fillRect(x0, y0, ws, ws);

    // the sea sailed, washed in
    const cell = FAR_MAP.cell * z;
    g.save();
    g.imageSmoothingEnabled = true;
    if ('filter' in g) g.filter = `blur(${clampN(cell * 0.35, 1.5, 30).toFixed(1)}px)`;
    g.drawImage(this.farInkCanvas, x0 - cell * 2, y0 - cell * 2, ws + cell * 4, ws + cell * 4);
    g.restore();
    if ('filter' in g) g.filter = 'none';

    // the edge you came in by, inked; the rest of the sheet has no edge drawn
    const In = FAR.wayIn;
    g.save();
    g.strokeStyle = INK; g.lineWidth = 2 * dpr; g.setLineDash([9 * dpr, 7 * dpr]);
    g.beginPath(); g.moveTo(X(-half), Y(-half)); g.lineTo(X(-half), Y(half)); g.stroke();
    g.setLineDash([]);
    const ax = X(In.x), ay = Y(In.z), s = 10 * dpr;
    g.lineWidth = 2 * dpr; g.lineCap = 'round';
    g.beginPath(); g.moveTo(X(-half) + 4 * dpr, ay); g.lineTo(ax, ay); g.moveTo(ax - s, ay - s * 0.6); g.lineTo(ax, ay); g.lineTo(ax - s, ay + s * 0.6); g.stroke();
    g.restore();

    // islands: seen, a pencil outline; named (or landed on), inked
    const ashore = st.ashore || {};
    const lw = Math.max(1, 1.6 * dpr);
    const shown = [];
    for (const I of Wd.islands) {
      const name = nameOf(R, I), seen = F.seen(I), visited = !I.port && !!ashore[`far:${I.id}`]?.visited; // (a village's island may have been landed on before there was a village)
      if (!seen && !name && !visited) continue;
      const sx = X(I.x), sy = Y(I.z), rr = I.r * 1.3 * z;
      if (sx + rr < -200 || sy + rr < -200 || sx - rr > W + 200 || sy - rr > H + 200) continue;
      const inked = !!name || visited || F.found(I); // (a port, once docked at)
      if (inked) {
        this.islandPath(g, I, X, Y, 1.12);
        g.fillStyle = 'rgba(176,208,214,0.55)'; g.fill();
        this.islandPath(g, I, X, Y, 1);
        g.fillStyle = '#ead7a2'; g.fill();
        g.strokeStyle = INK; g.lineWidth = lw; g.stroke();
        this.islandPath(g, I, X, Y, 0.72);
        g.fillStyle = GROUND[I.russet ? 'russet' : I.biome] || GROUND.temperate; g.fill();
      } else {
        // a pencil gone round twice, a little apart
        g.save();
        g.strokeStyle = PENCIL; g.lineWidth = Math.max(0.8, dpr);
        this.islandPath(g, I, X, Y, 1); g.stroke();
        g.globalAlpha = 0.45; g.translate(0.9 * dpr, -0.7 * dpr);
        this.islandPath(g, I, X, Y, 1.03); g.stroke();
        g.restore();
      }
      shown.push({ I, name, sx, sy });
    }

    // lettering, in your own hand
    const fs = Math.round(clampN(13 + m.zoom * 22, 13, 22) * dpr);
    g.textAlign = 'center'; g.textBaseline = 'bottom'; g.lineJoin = 'round';
    for (const { I, name, sx, sy } of shown) {
      const ty = sy - I.r * 0.95 * z - 3 * dpr;
      if (I.hisCairn) { this.drawHisName(g, I, sx, ty, fs, dpr); continue; }
      if (I.port && F.found(I)) { this.drawFarPort(g, I, X, Y, z, dpr, fs); continue; }
      if (!name && !nameable(I, Wd)) { // (a port only sighted: its name in pencil)
        g.font = `500 ${fs}px ${HAND}`; g.lineWidth = 4 * dpr; g.strokeStyle = 'rgba(239,228,196,0.9)';
        g.strokeText(F.label(I), sx, ty); g.fillStyle = PENCIL; g.fillText(F.label(I), sx, ty);
        continue;
      }
      g.font = name ? `700 ${Math.round(fs * 1.25)}px ${HAND}` : `500 ${fs}px ${HAND}`;
      g.lineWidth = 4 * dpr; g.strokeStyle = 'rgba(239,228,196,0.9)';
      g.strokeText(name || T.chart.unnamed, sx, ty);
      g.fillStyle = name ? INK : PENCIL;
      g.fillText(name || T.chart.unnamed, sx, ty);
      this.drawBookMark(g, I, sx, ty, fs, dpr, `far:${I.id}`, name || T.chart.unnamed); // a flower in the book from here (ui/book.js)
    }
    g.font = `600 ${Math.round(fs * 0.95)}px ${HAND}`; g.textBaseline = 'top';
    g.lineWidth = 4 * dpr; g.strokeStyle = 'rgba(239,228,196,0.9)'; g.strokeText(T.chart.wayIn, ax - s * 2, ay + 8 * dpr);
    g.fillStyle = INK; g.fillText(T.chart.wayIn, ax - s * 2, ay + 8 * dpr);

    // nothing drawn yet: only you
    if (!shown.length && !this.farInked) {
      g.font = `500 ${Math.round(fs * 1.4)}px ${HAND}`; g.textBaseline = 'middle';
      g.fillStyle = PENCIL; g.fillText(T.chart.blank, X(0), Y(0));
    }

    // Sable, and a race's marks (rival.js markers), and the ship, if she is out here
    this.drawRivalMarkers(g, X, Y, z, 9 * dpr, true, true);
    const b = game.boat;
    if (b && F.out) {
      const pulse = 0.6 + 0.4 * Math.sin(now / 260);
      g.save();
      g.translate(X(b.pos.x), Y(b.pos.z));
      g.rotate((bearingDeg(b.heading) * Math.PI) / 180);
      const k = 9 * dpr;
      g.beginPath(); g.moveTo(0, -k * 1.4); g.lineTo(k * 0.85, k); g.lineTo(0, k * 0.5); g.lineTo(-k * 0.85, k); g.closePath();
      g.fillStyle = '#e0483a'; g.fill(); g.strokeStyle = '#fff8e7'; g.lineWidth = 2.2 * dpr; g.stroke();
      g.restore();
      g.strokeStyle = `rgba(224,72,58,${0.5 * pulse})`; g.lineWidth = 2 * dpr;
      g.beginPath(); g.arc(X(b.pos.x), Y(b.pos.z), 18 * dpr, 0, TAU); g.stroke();
    }

    this.drawCompassRose(g, W, H, dpr);
    if (R.finished) this.drawTitleBlock(g, W, H, dpr, R.finished);
  }

  /** A far port docked at: its anchor (gold where a wreck out there comes to), its picture, and its name in your hand. */
  drawFarPort(g, I, X, Y, z, dpr, fs) {
    const a = 9 * dpr, F = this.game.far;
    this.drawAnchor(g, X(I.dock.x), Y(I.dock.z), a, F.lastAt(I));
    this.drawPortPictures(g, X, Y, z, dpr, a, [I]);
    const x = X(I.x), y = Math.min(this.portPictureTop(I, X, Y, z, dpr, a), Y(I.z) - I.r * 0.95 * z) - 4 * dpr;
    g.textAlign = 'center'; g.textBaseline = 'bottom';
    g.font = `700 ${Math.round(fs * 1.25)}px ${HAND}`;
    g.lineWidth = 4 * dpr; g.strokeStyle = 'rgba(239,228,196,0.9)'; g.strokeText(F.label(I), x, y);
    g.fillStyle = INK; g.fillText(F.label(I), x, y);
  }

  /** The one far island he named (24.5), lettered in his hand: browner than yours, and crooked, as his always was. */
  drawHisName(g, I, sx, ty, fs, dpr) {
    const name = T.cairn.name, big = Math.round(fs * 1.25), small = Math.round(fs * 0.85);
    g.save();
    g.translate(sx, ty - small);
    g.rotate(-0.055);
    g.lineWidth = 4 * dpr; g.strokeStyle = 'rgba(239,228,196,0.9)'; g.fillStyle = HIS_INK;
    g.font = `500 ${small}px ${HAND}`; g.strokeText(T.chart.his, 0, small * 0.85); g.fillText(T.chart.his, 0, small * 0.85);
    g.font = `700 ${big}px ${HAND}`; g.strokeText(name, 0, 0); g.fillText(name, 0, 0);
    this.drawBookMark(g, I, 0, 0, fs, dpr, `far:${I.id}`, name);
    g.restore();
  }

  /** The finished map's title block, bottom right, in your hand: what it is, who drew it, and the day it was finished. On a phone it is drawn small enough to stay clear of the compass rose. */
  drawTitleBlock(g, W, H, dpr, day) {
    const captain = this.game.state.profile?.name || 'Captain';
    const lines = [[T.map.title, 30], [fillFar(T.map.by, { captain }), 20], [fillFar(T.map.day, { day }), 18]];
    g.save();
    let w = 0;
    for (const [text, size] of lines) { g.font = `700 ${Math.round(size * dpr)}px ${HAND}`; w = Math.max(w, g.measureText(text).width); }
    const right = 20 * dpr, low = 64 * dpr, k = Math.min(1, Math.max(0.6, (W - 144 * dpr) / w));
    w *= k; dpr *= k;
    const pad = 14 * dpr, bw = w + pad * 2, bh = lines.reduce((h, [, size]) => h + (size + 8) * dpr, pad * 1.4), x = W - right - bw, y = H - low - bh;
    g.fillStyle = 'rgba(245,236,210,0.94)'; g.strokeStyle = INK;
    g.beginPath(); g.roundRect ? g.roundRect(x, y, bw, bh, 8 * dpr) : g.rect(x, y, bw, bh); g.fill();
    g.lineWidth = 2 * dpr; g.stroke();
    g.lineWidth = 1 * dpr; g.strokeRect(x + 5 * dpr, y + 5 * dpr, bw - 10 * dpr, bh - 10 * dpr);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = INK;
    let ty = y + pad * 0.7;
    for (const [text, size] of lines) { g.font = `700 ${Math.round(size * dpr)}px ${HAND}`; g.fillText(text, x + bw / 2, ty + ((size + 8) * dpr) / 2); ty += (size + 8) * dpr; }
    g.restore();
  }

  /** A tap on the far page at (px, py) in CSS pixels: a named island's name can be changed in port (far.js rename). */
  farChartTap(px, py) {
    const m = this.map, c = this.el.mapCanvas, F = this.game.far;
    if (!F?.world) return;
    const wx = m.cx + (px - c.clientWidth / 2) / m.zoom, wz = m.cz + (py - c.clientHeight / 2) / m.zoom;
    let best = null, bd = Infinity;
    for (const I of F.world.islands) {
      const d = Math.hypot(I.x - wx, I.z - wz) - I.r * 1.1;
      if (d < Math.max(0, 14 / m.zoom) && d < bd && nameOf(this.game.state.far, I)) { best = I; bd = d; }
    }
    if (best) F.rename(best);
  }

  // ------------------------------------------------------------ the naming card
  setupNameCard() {
    this.on('nameLater', () => this.closeNameCard(null));
    this.on('nameWrite', () => this.writeOwnName());
    this.on('nameOk', () => this.submitName($('nameInput')?.value));
    $('nameChoices')?.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-name]');
      if (!b) return;
      this.click();
      this.submitName(this.nameCard?.suggestions[+b.dataset.name]);
    });
    const input = $('nameInput');
    if (input) {
      input.maxLength = FAR.names.most;
      // (input.js leaves keys typed into a field alone: Enter and Escape are this card's)
      input.addEventListener('keydown', (e) => {
        if (e.code === 'Enter' || e.code === 'NumpadEnter') { e.preventDefault(); this.click(); this.submitName(input.value); }
        else if (e.code === 'Escape') { e.preventDefault(); this.closeNameCard(null); }
        e.stopPropagation();
      });
      input.addEventListener('input', () => { $('nameWhy').textContent = ''; });
    }
  }

  get isNameOpen() { return !!this.nameCard; }

  /**
   * The naming card. opts: { title, text, suggestions: [names], value (a name to start from, renaming),
   * why(text) (a line saying why it can't be that name, or null) }. Resolves the name chosen, or null (Later).
   */
  showNameCard({ title = '', text = '', suggestions = [], value = '', why = () => null }) {
    if (this.nameCard) this.closeNameCard(null);
    this.setPrompt(null);
    $('nameTitle').textContent = title;
    $('nameText').textContent = text;
    $('nameWhy').textContent = '';
    const box = $('nameChoices');
    box.replaceChildren(...suggestions.map((s, i) => {
      const b = document.createElement('button');
      b.className = 'btn nameChoice'; b.dataset.name = String(i); b.textContent = s;
      return b;
    }));
    $('nameInput').value = value || '';
    $('nameLater').textContent = T.name.later;
    $('nameWrite').textContent = T.name.own;
    $('nameOk').textContent = T.name.ok;
    $('nameOwn').classList.toggle('hidden', !value);
    $('nameWrite').classList.toggle('hidden', !!value);
    $('nameScreen').classList.remove('hidden');
    if (value) $('nameInput').focus();
    return new Promise((resolve) => { this.nameCard = { suggestions, why, resolve }; });
  }

  /** "Write my own": the field, ready to type in. */
  writeOwnName() {
    $('nameOwn').classList.remove('hidden');
    $('nameWrite').classList.add('hidden');
    $('nameInput').focus();
  }

  /** A name picked or typed: given if it may be one, or the card says why not and stays. */
  submitName(text) {
    const C = this.nameCard;
    if (!C) return;
    const no = C.why(text);
    if (no) { $('nameWhy').textContent = no; return; }
    this.closeNameCard(String(text).replace(/\s+/g, ' ').trim());
  }

  closeNameCard(name) {
    const C = this.nameCard;
    if (!C) return;
    this.nameCard = null;
    $('nameInput')?.blur();
    $('nameScreen').classList.add('hidden');
    this.game.input?.consumeActions(); // the key that closed it shouldn't also act in the game
    C.resolve(name);
  }
}
