// The pressed-flower book's pictures (ui/book.js): twelve flowers pressed flat,
// one for each kind in ashore/flowers.js, drawn in the ink and flat colours of
// the story cards (icons.js STORY_ART), a little faded, the way a pressed flower
// is. Each returns SVG for a viewBox of 0 0 80 100, the stem's foot at the
// bottom. FLOWER_ART.mark draws the chart's small flower (on a canvas).
const INK = 'stroke="#3a2a1a" stroke-width="1.1" stroke-linejoin="round" stroke-linecap="round"';
const THIN = 'stroke="#3a2a1a" stroke-width="0.8" stroke-linecap="round"';
const f = (n) => +n.toFixed(1);

/** n petals round (cx, cy): ellipses rx × ry, their middles `d` out, turned to face out. */
function petals(cx, cy, n, d, rx, ry, fill, a0 = -90) {
  let s = '';
  for (let i = 0; i < n; i++) {
    const a = a0 + (i * 360) / n, r = (a * Math.PI) / 180;
    s += `<ellipse cx="${f(cx + Math.cos(r) * d)}" cy="${f(cy + Math.sin(r) * d)}" rx="${rx}" ry="${ry}" transform="rotate(${f(a)} ${f(cx + Math.cos(r) * d)} ${f(cy + Math.sin(r) * d)})" fill="${fill}" ${INK}/>`;
  }
  return s;
}
/** A five-petalled little flower with an eye. */
const tiny = (x, y, r, fill, eye) => petals(x, y, 5, r * 0.6, r * 0.62, r * 0.45, fill) + `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r * 0.32)}" fill="${eye}" ${THIN}/>`;
/** A stem from (x0, y0) curving to (x1, y1). */
const stem = (x0, y0, x1, y1, bend = 6, w = 1.6, color = '#5f7a43') => `<path d="M${x0} ${y0} Q${f((x0 + x1) / 2 + bend)} ${f((y0 + y1) / 2)} ${x1} ${y1}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round"/><path d="M${x0} ${y0} Q${f((x0 + x1) / 2 + bend)} ${f((y0 + y1) / 2)} ${x1} ${y1}" fill="none" stroke="#3a2a1a" stroke-width="0.5" opacity=".5"/>`;
/** A pointed leaf from (x, y), `len` long, at angle a (degrees, 0 = right), `w` wide. */
const leaf = (x, y, len, a, w, fill = '#7d9a5a') => `<path d="M0 0 Q${f(len / 2)} ${f(-w)} ${len} 0 Q${f(len / 2)} ${f(w)} 0 0Z" transform="translate(${x} ${y}) rotate(${a})" fill="${fill}" ${INK}/><path d="M1 0 H${f(len - 2)}" transform="translate(${x} ${y}) rotate(${a})" ${THIN} opacity=".6"/>`;

export const FLOWER_ART = {
  // sea thrift: three round pink heads on bare stalks, over a tuft of grass-thin leaves
  thrift: () => {
    let s = '';
    for (const [x1, y1, b] of [[28, 30, -6], [46, 22, 2], [58, 40, 6]]) s += stem(40, 92, x1, y1, b, 1.4);
    for (const [a, l] of [[-120, 26], [-100, 30], [-80, 24], [-60, 28], [-135, 18]]) s += `<path d="M40 92 q${f(Math.cos((a * Math.PI) / 180) * l * 0.4 + 4)} ${f(Math.sin((a * Math.PI) / 180) * l * 0.6)} ${f(Math.cos((a * Math.PI) / 180) * l)} ${f(Math.sin((a * Math.PI) / 180) * l)}" fill="none" stroke="#6e8a4e" stroke-width="2" stroke-linecap="round"/>`;
    for (const [x, y] of [[28, 30], [46, 22], [58, 40]]) {
      s += `<circle cx="${x}" cy="${y}" r="9" fill="#e7a3be" ${INK}/>`;
      for (const [dx, dy] of [[-4, -3], [3, -4], [4, 3], [-3, 4], [0, 0], [-6, 1], [6, -1]]) s += `<circle cx="${x + dx}" cy="${y + dy}" r="2.2" fill="#d77aa2"/>`;
    }
    return s;
  },
  // sea campion: white five-petalled flowers over swollen, veined cups
  campion: () => {
    let s = stem(42, 94, 30, 34, -4) + stem(42, 94, 54, 26, 4) + leaf(41, 78, 18, -150, 4, '#8aa47a') + leaf(43, 70, 18, -30, 4, '#8aa47a');
    for (const [x, y] of [[30, 34], [54, 26]]) {
      s += `<ellipse cx="${x}" cy="${y + 8}" rx="6" ry="8" fill="#e3c4c6" ${INK}/><path d="M${x - 3} ${y + 2} v13 M${x} ${y + 1} v15 M${x + 3} ${y + 2} v13" ${THIN} stroke="#a26a76"/>`;
      s += petals(x, y - 3, 5, 7, 6, 4.4, '#fbf6ea') + `<circle cx="${x}" cy="${y - 3}" r="2" fill="#e6d3b0" ${THIN}/>`;
    }
    return s;
  },
  // hibiscus: one big red flower, its long yellow stamen, two toothed leaves
  hibiscus: () => {
    let s = stem(40, 96, 40, 52, 3, 2.2) + leaf(40, 80, 24, -160, 8, '#4f8a46') + leaf(41, 72, 24, -20, 8, '#4f8a46');
    s += petals(40, 38, 5, 12, 13, 10, '#d8423e');
    s += `<circle cx="40" cy="38" r="4" fill="#9a1f2a"/><path d="M40 38 L54 18" stroke="#f2c84a" stroke-width="2.6" stroke-linecap="round"/><path d="M40 38 L54 18" ${THIN} opacity=".5"/>`;
    for (const [x, y] of [[52, 18], [55, 16], [56, 20], [53, 21]]) s += `<circle cx="${x}" cy="${y}" r="1.6" fill="#f6d24a" ${THIN}/>`;
    return s;
  },
  // fireweed: a tall stalk, narrow leaves up it, magenta flowers along its top, buds at the tip
  fireweed: () => {
    let s = stem(40, 97, 42, 8, 4, 1.8);
    for (let i = 0; i < 5; i++) s += leaf(41, 90 - i * 9, 16 - i, i % 2 ? -25 : -155, 3, '#6f8a4e');
    for (let i = 0; i < 6; i++) { const y = 44 - i * 6, x = 41 + (i % 2 ? 6 : -6); s += stem(41, y + 4, x, y, 0, 0.9) + petals(x, y, 4, 3.6, 4, 3, '#d65aa6') + `<circle cx="${x}" cy="${y}" r="1.2" fill="#f2b8d8"/>`; }
    for (const [x, y] of [[41, 12], [43, 8], [39, 14]]) s += `<ellipse cx="${x}" cy="${y}" rx="1.8" ry="3.2" fill="#b0447e" ${THIN}/>`;
    return s;
  },
  // arctic poppy: yellow cups on hairy stalks, from a tuft of lobed leaves
  poppy: () => {
    let s = '';
    for (const [x1, y1, b] of [[30, 28, -5], [52, 36, 5]]) {
      s += stem(40, 94, x1, y1, b, 1.4);
      for (let k = 0; k < 6; k++) { const t = 0.2 + k * 0.12, x = 40 + (x1 - 40) * t + b * 0.5 * Math.sin(t * Math.PI), y = 94 + (y1 - 94) * t; s += `<path d="M${f(x)} ${f(y)} l2 -1 M${f(x)} ${f(y)} l-2 -1" ${THIN} opacity=".6"/>`; }
    }
    s += leaf(40, 92, 14, -150, 4, '#8aa47a') + leaf(40, 92, 14, -30, 4, '#8aa47a') + leaf(40, 92, 12, -100, 4, '#8aa47a');
    for (const [x, y, r] of [[30, 28, 11], [52, 36, 9]]) s += petals(x, y, 4, r * 0.45, r * 0.62, r * 0.55, '#f4d64e', -45) + `<circle cx="${x}" cy="${y}" r="${f(r * 0.28)}" fill="#9a9a3a" ${INK}/>`;
    return s;
  },
  // forget-me-nots: a branching spray of tiny blue flowers with yellow eyes, curled at the tip
  forgetMeNot: () => {
    let s = stem(40, 96, 40, 44, -3, 1.4) + stem(40, 66, 24, 30, -4, 1.1) + stem(40, 58, 58, 26, 4, 1.1) + leaf(40, 84, 16, -150, 4.5, '#6e9a5a') + leaf(40, 76, 15, -30, 4.5, '#6e9a5a');
    for (const [x, y] of [[40, 44], [36, 50], [44, 52], [24, 30], [28, 36], [22, 38], [58, 26], [54, 32], [60, 34], [40, 38]]) s += tiny(x, y, 5.2, '#7fb4ea', '#f6e26a');
    s += `<path d="M58 26 q4 -6 0 -9 q-3 -1 -3 2" fill="none" stroke="#6e9a5a" stroke-width="1.2" stroke-linecap="round"/>`;
    return s;
  },
  // rock samphire: fleshy blue-green fingers, and flat heads of tiny yellow-green flowers on spokes
  samphire: () => {
    let s = stem(40, 96, 40, 40, 2, 2);
    for (const [x, y, a, l] of [[40, 86, -150, 18], [40, 82, -30, 18], [40, 72, -160, 14], [40, 68, -20, 15], [40, 58, -140, 11]]) s += `<path d="M0 0 H${l}" transform="translate(${x} ${y}) rotate(${a})" stroke="#7fb090" stroke-width="3.4" stroke-linecap="round"/><path d="M0 0 H${l}" transform="translate(${x} ${y}) rotate(${a})" ${THIN} opacity=".4"/>`;
    for (let k = -3; k <= 3; k++) { const x = 40 + k * 6, y = 24 + Math.abs(k) * 1.5; s += `<path d="M40 40 L${x} ${f(y)}" ${THIN} stroke="#6f9a5a"/>`; for (const [dx, dy] of [[-1.6, 0], [1.6, 0], [0, -1.6]]) s += `<circle cx="${f(x + dx)}" cy="${f(y + dy)}" r="1.7" fill="${k % 2 ? '#c8d066' : '#dfe27a'}" ${THIN}/>`; }
    return s;
  },
  // a water lily: its round pad with a notch, a star of pointed pale-pink petals, a gold heart
  lily: () => {
    let s = `<path d="M40 60 L58 44 A26 26 0 1 1 46 36 Z" fill="#6aa85a" ${INK}/><path d="M40 60 L18 50 M40 60 L30 82 M40 60 L58 76 M40 60 L66 58" ${THIN} stroke="#3f7a3a" opacity=".6"/>`;
    for (let i = 0; i < 8; i++) { const a = (i * 45 + 10) * Math.PI / 180; s += `<path d="M40 52 L${f(40 + Math.cos(a - 0.22) * 9)} ${f(52 + Math.sin(a - 0.22) * 9)} L${f(40 + Math.cos(a) * 19)} ${f(52 + Math.sin(a) * 19)} L${f(40 + Math.cos(a + 0.22) * 9)} ${f(52 + Math.sin(a + 0.22) * 9)} Z" fill="#f6dcea" ${INK}/>`; }
    for (let i = 0; i < 6; i++) { const a = (i * 60 + 35) * Math.PI / 180; s += `<path d="M40 52 L${f(40 + Math.cos(a) * 12)} ${f(52 + Math.sin(a) * 12)}" stroke="#ecb6d0" stroke-width="3" stroke-linecap="round"/>`; }
    return s + `<circle cx="40" cy="52" r="4.6" fill="#f2c84a" ${INK}/>`;
  },
  // mountain heather: a woody sprig of needle leaves, hung with little mauve bells
  heather: () => {
    let s = stem(40, 96, 38, 16, -5, 1.8, '#7a5536') + stem(39, 70, 56, 36, 3, 1.2, '#7a5536');
    for (let i = 0; i < 9; i++) { const y = 88 - i * 8; s += `<path d="M39 ${y} l-5 -2 M40 ${y - 3} l5 -2" stroke="#5f7a4a" stroke-width="1.6" stroke-linecap="round"/>`; }
    for (const [x, y] of [[34, 22], [42, 28], [34, 34], [42, 40], [35, 46], [50, 40], [55, 34], [46, 46], [38, 16]]) s += `<path d="M${x - 2.6} ${y} q0 5 2.6 5 q2.6 0 2.6 -5 q-2.6 -3 -5.2 0Z" fill="#c07ac8" ${INK}/>`;
    return s;
  },
  // purple saxifrage: a cushion of tiny leaves, starred all over with purple
  saxifrage: () => {
    let s = `<path d="M10 82 Q16 60 40 58 Q66 58 72 82 Z" fill="#7a9466" ${INK}/>`;
    for (let i = 0; i < 26; i++) { const x = 16 + (i * 37) % 52, y = 64 + (i * 13) % 16; s += `<ellipse cx="${x}" cy="${y}" rx="2" ry="1.3" fill="#5f7a52" opacity=".8"/>`; }
    for (const [x, y] of [[24, 62], [36, 56], [48, 60], [58, 66], [30, 70], [44, 70], [18, 74], [62, 76]]) s += petals(x, y, 5, 3.2, 3.6, 2.4, '#a866d6') + `<circle cx="${x}" cy="${y}" r="1.1" fill="#f0d2f4"/>`;
    return s;
  },
  // rowan blossom, the russet isles' (its id is from before it had a name): a woody sprig, two leaves gone russet
  // with their leaflets in pairs, and a flat head of small white flowers
  ember: () => {
    let s = stem(40, 97, 40, 46, 3, 2.4, '#7a5642');
    for (const [y0, side] of [[84, -1], [74, 1]]) {
      const x1 = 40 + side * 31, y1 = y0 - 13;
      s += stem(40, y0, x1, y1, 0, 1, '#8a4a30');
      for (let k = 1; k <= 3; k++) {
        const t = k * 0.27, x = f(40 + (x1 - 40) * t), y = f(y0 + (y1 - y0) * t);
        s += leaf(x, y, 14, side > 0 ? -66 : -114, 5.4, '#c0562e') + leaf(x, y, 13, side > 0 ? 42 : 138, 5.4, '#d27440');
      }
      s += leaf(x1 - side * 4, y1 + 1, 13, side > 0 ? -22 : -158, 5.4, '#c0562e');
    }
    // the head: a stalk to each flower from the top of the sprig, the flowers side by side in a low dome
    const heads = [[18, 36], [28, 29], [40, 26], [52, 29], [62, 36], [24, 42], [34, 38], [46, 38], [56, 42]];
    for (const [x, y] of heads) s += stem(40, 52, x, y + 2, 0, 0.8, '#7f8a4e');
    for (const [x, y] of heads) s += tiny(x, y, 7, '#fbf6e8', '#ecd58e');
    return s;
  },
  // a moonflower: a white trumpet, its five folds, heart-shaped leaves on a curling vine
  moonflower: () => {
    let s = `<path d="M40 96 Q30 80 42 70 Q52 60 40 48" fill="none" stroke="#5f8a5a" stroke-width="1.6" stroke-linecap="round"/>`;
    for (const [x, y, a] of [[38, 80, -150], [44, 66, -30]]) s += `<path d="M0 0 C6 -10 20 -8 18 2 C16 10 6 8 0 0Z" transform="translate(${x} ${y}) rotate(${a})" fill="#6e9a62" ${INK}/>`;
    s += `<circle cx="40" cy="32" r="18" fill="#f4f6ff" ${INK}/>`;
    for (let i = 0; i < 5; i++) { const a = (i * 72 - 90) * Math.PI / 180; s += `<path d="M40 32 L${f(40 + Math.cos(a) * 18)} ${f(32 + Math.sin(a) * 18)}" ${THIN} stroke="#c8cfe8"/>`; }
    return s + `<circle cx="40" cy="32" r="4" fill="#e8f0b0" ${INK}/>`;
  },

  /** The chart's mark (ui/book.js): a small five-petalled flower of `color` at (x, y), `s` across, on a canvas. */
  mark(g, x, y, s, color) {
    g.save();
    g.translate(x, y);
    g.lineWidth = Math.max(1, s * 0.12); g.strokeStyle = '#3a2a14'; g.fillStyle = color;
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + (i * Math.PI * 2) / 5;
      g.beginPath(); g.ellipse(Math.cos(a) * s * 0.3, Math.sin(a) * s * 0.3, s * 0.26, s * 0.18, a, 0, Math.PI * 2); g.fill(); g.stroke();
    }
    g.fillStyle = '#ffd54a'; g.beginPath(); g.arc(0, 0, s * 0.14, 0, Math.PI * 2); g.fill(); g.stroke();
    g.restore();
  },
};
