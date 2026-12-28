// Paints the marks each surface has (surfaces.js), as pixels: drawn strokes, not noise. A tile is SIZE pixels a side and
// joins on to itself all round. Along it (u) is the way the grain runs. Of each pixel's four numbers:
//
//   r, g   which way it leans (128 is flat): what breaks up a highlight
//   b      its wash: over a half, the surface's second tone. The shader cuts it hard
//   a      its mark: how near the middle of a stroke, over a half inside it. Cut hard as well, so an edge stays an
//          edge close to, and a stroke too thin to draw far off fades and doesn't sparkle
//
// The first tile, `plain`'s, is nobody's marks: big soft blotches, for where a drift of sand has ripples and where
// rain lies (toon-light.js).
//
// No three.js here: tools/check.mjs reads it in Node (the `render` check). surface-maps.js hands the tiles to the graphics card.
import { SURFACE_NAMES } from './surfaces.js';
import { mulberry32, clamp } from '../util.js';

export const SIZE = 128;
const TAU = Math.PI * 2, wrap = (n) => ((n % SIZE) + SIZE) % SIZE;

/** A tile being painted: `mark`, `wash` and `high` (how high it stands), one number a pixel. */
class Tile {
  constructor(seed) { this.rng = mulberry32(seed * 7919 + 11); this.mark = new Float32Array(SIZE * SIZE); this.wash = new Float32Array(SIZE * SIZE); this.high = new Float32Array(SIZE * SIZE); }
  each(fn) { for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) fn(y * SIZE + x, (x + 0.5) / SIZE, (y + 0.5) / SIZE); }
  /**
   * A stroke of the brush through `pts` ([u, v], past 0-1 comes round again), `w` pixels wide in its middle and drawn
   * out to nothing at its ends (`taper` 0: the same all along). It sinks in by `deep`.
   */
  stroke(pts, w, { taper = 1, deep = 1, soft = 1.6 } = {}) {
    const P = pts.map(([u, v]) => [u * SIZE, v * SIZE]), n = P.length - 1;
    for (let i = 0; i < n; i++) {
      const [ax, ay] = P[i], [bx, by] = P[i + 1], dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1, r = w / 2 + soft + 1;
      for (let y = Math.floor(Math.min(ay, by) - r); y <= Math.max(ay, by) + r; y++) for (let x = Math.floor(Math.min(ax, bx) - r); x <= Math.max(ax, bx) + r; x++) {
        const t = clamp(((x + 0.5 - ax) * dx + (y + 0.5 - ay) * dy) / l2, 0, 1), d = Math.hypot(x + 0.5 - ax - dx * t, y + 0.5 - ay - dy * t);
        const along = (i + t) / n, half = (w / 2) * (1 - taper * (2 * along - 1) ** 2);
        const m = clamp(0.5 + (half - d) / (2 * soft), 0, 1), k = wrap(y) * SIZE + wrap(x);
        if (m > this.mark[k]) this.mark[k] = m;
        this.high[k] = Math.min(this.high[k], -deep * clamp(1 - d / (half + soft * 1.5), 0, 1));
      }
    }
  }
  /** Long strokes along the grain, wandering a little. */
  grain(count, w, long, { sway = 0.012, deep = 0.7, from = 0, to = 1 } = {}) {
    for (let i = 0; i < count; i++) {
      const u = this.rng(), v = from + (to - from) * this.rng(), l = long * (0.5 + this.rng() * 0.7), a = (this.rng() - 0.5) * sway * 2, pts = [];
      for (let k = 0; k <= 4; k++) pts.push([u + (l * k) / 4, v + a * Math.sin((k / 4) * Math.PI) + (this.rng() - 0.5) * sway * 0.4]);
      this.stroke(pts, w * (0.7 + this.rng() * 0.6), { deep });
    }
  }
  /** Soft hills, `n` of them across the tile, 0-1 into `out`: where a wash lies. */
  blotch(n, out = this.wash, k = 1) {
    const cells = Array.from({ length: n * n }, () => this.rng()), at = (i, j) => cells[(((j % n) + n) % n) * n + (((i % n) + n) % n)], S = (t) => t * t * (3 - 2 * t);
    this.each((i, u, v) => { const x = u * n, y = v * n, a = Math.floor(x), b = Math.floor(y), s = S(x - a), t = S(y - b); out[i] += k * ((at(a, b) * (1 - s) + at(a + 1, b) * s) * (1 - t) + (at(a, b + 1) * (1 - s) + at(a + 1, b + 1) * s) * t); });
  }
  /** `n` boards along the grain, each with a butt joint somewhere; every so often one of another tone. */
  boards(n, w, { joints = true, tones = 0.45 } = {}) {
    const tone = Array.from({ length: n }, () => (this.rng() < tones ? 0.85 : 0.15));
    if (new Set(tone).size === 1) tone[0] = 1 - tone[0];
    const at = tone.map((_, i) => ((i * 0.381966 + this.rng() * 0.12) % 1));
    this.each((i, u, v) => { this.wash[i] = tone[Math.min(n - 1, Math.floor(v * n))]; });
    for (let i = 0; i < n; i++) {
      this.stroke([[0, i / n], [0.5, i / n], [1, i / n]], w, { taper: 0 });
      if (joints) this.stroke([[at[i], i / n], [at[i], (i + 1) / n]], w, { taper: 0 });
    }
  }
  /** Short flecks lying any way (or near `lie`, radians). */
  flecks(count, w, long, { lie = null, spread = 0.3, deep = 0.6 } = {}) {
    for (let i = 0; i < count; i++) {
      const u = this.rng(), v = this.rng(), a = lie === null ? this.rng() * TAU : lie + (this.rng() - 0.5) * spread * 2, l = long * (0.6 + this.rng() * 0.8);
      const bend = (this.rng() - 0.5) * 0.35 * l, du = Math.cos(a) * l, dv = Math.sin(a) * l;
      this.stroke([[u, v], [u + du / 2 - Math.sin(a) * bend, v + dv / 2 + Math.cos(a) * bend], [u + du, v + dv]], w * (0.7 + this.rng() * 0.6), { deep });
    }
  }
  /** Ripples across the tile, `n` of them, broken here and there. */
  ripples(n, w, { swing = 0.02, gap = 0.35, long = 0.22 } = {}) {
    for (let i = 0; i < n; i++) {
      const v = (i + 0.25 + this.rng() * 0.5) / n, p = this.rng() * TAU, q = this.rng() * TAU, wave = (u) => v + swing * Math.sin(u * TAU + p) + swing * 0.5 * Math.sin(u * TAU * 2 + q);
      let u = this.rng();
      for (const end = u + 1; u < end - 0.08;) {
        const l = Math.min(long + this.rng() * 0.4, end - u), pts = [];
        for (let k = 0; k <= 6; k++) pts.push([u + (l * k) / 6, wave(u + (l * k) / 6)]);
        this.stroke(pts, w * (0.7 + this.rng() * 0.7), { deep: 0.8, soft: 2 });
        u += l + this.rng() * gap;
      }
    }
  }
  /** A crack that sets off and turns at corners, with a branch. */
  crack(u, v, a, steps, long, w) {
    const pts = [[u, v]];
    for (let k = 0; k < steps; k++) { a += (this.rng() - 0.5) * 1.5; u += Math.cos(a) * long; v += Math.sin(a) * long; pts.push([u, v]); }
    this.stroke(pts, w, { deep: 1.2 });
    return [pts[steps >> 1], a];
  }
}

const cracks = (T, n, w = 2.6) => { for (let i = 0; i < n; i++) { const [[u, v], a] = T.crack(T.rng(), T.rng(), T.rng() * TAU, 5, 0.09, w); if (T.rng() < 0.6) T.crack(u, v, a + 1.2, 3, 0.07, w * 0.7); } };
/** Courses of blocks (`along` to a course), every other one half a block on. */
const courses = (T, rows, along, w) => {
  const tone = Array.from({ length: rows * along }, () => (T.rng() < 0.4 ? 0.85 : 0.15));
  T.each((i, u, v) => { const r = Math.min(rows - 1, Math.floor(v * rows)), c = Math.floor((((u + (r % 2) * (0.5 / along)) % 1) + 1) % 1 * along); T.wash[i] = tone[r * along + c]; });
  for (let r = 0; r < rows; r++) {
    T.stroke([[0, r / rows], [1, r / rows]], w, { taper: 0 });
    for (let c = 0; c < along; c++) { const u = (c + 1 - (r % 2) * 0.5) / along; T.stroke([[u, r / rows], [u, (r + 1) / rows]], w, { taper: 0 }); }
  }
};

const PAINT = {
  plain(T) { T.blotch(3, T.wash, 0.65); T.blotch(6, T.wash, 0.35); T.blotch(2, T.mark, 0.6); T.blotch(5, T.mark, 0.4); },
  wood(T) { T.boards(4, 2.6); for (let i = 0; i < 4; i++) T.grain(3, 1.7, 0.42, { from: (i + 0.2) / 4, to: (i + 0.8) / 4, sway: 0.008 }); },
  planed(T) { T.boards(5, 1.9, { tones: 0.4 }); T.grain(5, 1.2, 0.3, { sway: 0.004, deep: 0.4 }); },
  spar(T) { T.grain(13, 1.9, 0.6); T.blotch(3); },
  sailcloth(T) { T.stroke([[0, 0], [1, 0]], 1.8, { taper: 0 }); T.stroke([[0, 0.03], [1, 0.03]], 1, { taper: 0 }); },
  rope(T) { for (let i = 0; i < 6; i++) T.stroke([[i / 6, 0], [i / 6 + 0.17, 0.5], [i / 6 + 1 / 3, 1]], 5, { taper: 0, soft: 1.4 }); },
  stone(T) { cracks(T, 6); T.flecks(12, 1.8, 0.05); T.blotch(4); },
  masonry(T) { courses(T, 5, 3, 3); T.flecks(10, 1.6, 0.04); },
  sand(T) { T.ripples(8, 1.7, { swing: 0.014, long: 0.55 }); T.flecks(14, 2, 0.01); T.blotch(3); },
  wetSand(T) { T.ripples(6, 2, { swing: 0.03 }); T.flecks(12, 2.2, 0.012); T.blotch(3); },
  earth(T) { T.flecks(34, 2.4, 0.035); cracks(T, 2, 2); T.blotch(4); },
  grass(T) { T.flecks(70, 1.8, 0.05, { lie: Math.PI / 2, spread: 0.5 }); T.blotch(4); },
  leaf(T) { T.stroke([[0, 0.5], [0.5, 0.5], [1, 0.5]], 2.4, { taper: 0 }); for (let i = 0; i < 7; i++) for (const s of [-1, 1]) T.stroke([[i / 7, 0.5], [i / 7 + 0.1, 0.5 + s * 0.42]], 1.6); T.blotch(3); },
  bark(T) { T.grain(22, 3, 0.22, { sway: 0.03, deep: 1.2 }); T.blotch(5); },
  snow(T) { T.ripples(4, 2.4, { swing: 0.05, gap: 0.6 }); T.blotch(3); },
  ice(T) { cracks(T, 4, 1.8); T.flecks(5, 1.8, 0.16, { lie: 0.7, spread: 0.12 }); T.blotch(3); },
  plaster(T) { T.flecks(22, 2, 0.05, { lie: 0.4, spread: 0.6, deep: 0.5 }); cracks(T, 2, 1.6); T.blotch(4); },
  tile(T) { courses(T, 4, 4, 3.4); },
  brass(T) { T.flecks(9, 1.5, 0.07, { lie: 0.2, spread: 0.5, deep: 0.8 }); },
  iron(T) { T.flecks(24, 3.4, 0.03, { deep: 1.1 }); T.blotch(6); },
  glass() {}, skin() {},
  cloth(T) { for (let i = 0; i < 4; i++) T.stroke([[0, i / 4], [1, i / 4]], 1.2, { taper: 0, deep: 0.3 }); },
  leather(T) { T.flecks(16, 2, 0.09, { lie: Math.PI / 2, spread: 0.9, deep: 0.8 }); },
  hide(T) { T.grain(7, 1.8, 0.34, { sway: 0.02, deep: 0.6 }); T.flecks(5, 1.6, 0.05, { lie: 0.5, spread: 0.6 }); },
  shell(T) { for (let i = 0; i < 5; i++) { const v = (i + 0.5) / 5, a = 0.02 + T.rng() * 0.02; T.stroke([0, 1, 2, 3, 4, 5, 6].map((k) => [k / 6, v + a * Math.sin((k / 6) * TAU + i)]), 2.2, { taper: 0, deep: 0.9 }); } T.blotch(4); },
  // straws down the slope, and the ragged foot of each layer across them
  thatch(T) {
    T.grain(46, 1.9, 0.2, { sway: 0.012 });
    for (let k = 0; k < 2; k++) for (let i = 0; i < 9; i++) { const v = (i + T.rng() * 0.5) / 9, u = k / 2 + 0.2 + (T.rng() - 0.5) * 0.05; T.stroke([[u, v], [u + 0.025, v + 0.05], [u - 0.01, v + 0.1]], 3); }
    T.blotch(4);
  },
  roof(T) { courses(T, 4, 4, 3.4); },
  boards(T) { T.boards(4, 2.6); for (let i = 0; i < 4; i++) T.grain(3, 1.7, 0.42, { from: (i + 0.2) / 4, to: (i + 0.8) / 4, sway: 0.008 }); },
  brick(T) { courses(T, 8, 4, 2.6); },
  drawn() {},
  cliff(T) { cracks(T, 5, 2.4); T.flecks(14, 1.8, 0.04); T.blotch(4); },
  ash(T) { T.ripples(4, 1.7, { swing: 0.03, long: 0.3, gap: 0.6 }); T.flecks(26, 2.2, 0.022); T.blotch(4); },
};

/** One surface's tile: SIZE × SIZE pixels of four bytes. */
export function paintTile(name) {
  const T = new Tile(SURFACE_NAMES.indexOf(name) + 1), out = new Uint8Array(SIZE * SIZE * 4), H = T.high;
  if (!PAINT[name]) throw new Error(`nobody has painted "${name}" (render/surface-paint.js)`);
  PAINT[name](T);
  // (a stroke has a slope each side of it: smoothed once, so it isn't a row of steps)
  const S = new Float32Array(H.length);
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) { let n = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) n += H[wrap(y + j) * SIZE + wrap(x + i)] * (i && j ? 1 : i || j ? 2 : 4); S[y * SIZE + x] = n / 16; }
  const byte = (v) => Math.round(clamp(v, 0, 1) * 255), lean = (v) => clamp(128 + Math.round(v * 150), 0, 255);
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    const i = y * SIZE + x, at = (a, b) => S[wrap(b) * SIZE + wrap(a)];
    out[i * 4] = lean(at(x - 1, y) - at(x + 1, y)); out[i * 4 + 1] = lean(at(x, y - 1) - at(x, y + 1));
    out[i * 4 + 2] = byte(T.wash[i]); out[i * 4 + 3] = byte(T.mark[i]);
  }
  return out;
}

/** Every tile, one after another in the order of the surfaces' numbers. */
export function paintAll() {
  const each = SIZE * SIZE * 4, out = new Uint8Array(each * SURFACE_NAMES.length);
  SURFACE_NAMES.forEach((name, i) => out.set(paintTile(name), i * each));
  return out;
}
