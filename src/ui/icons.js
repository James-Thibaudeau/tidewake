// Inline SVG: HUD and button icons (ICONS), the story card pictures (STORY_ART),
// the drawings on the journal's Sightings cards (SIGHTING_ART) and the Honours page's stamps (HONOUR_ART).
const S = (body, vb = '0 0 24 24') => `<svg viewBox="${vb}" aria-hidden="true">${body}</svg>`;
const STROKE = 'fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"';
export const ICONS = {
  coin: S('<circle cx="12" cy="12" r="10" fill="#ffd54a" stroke="#0b1830" stroke-width="2"/><circle cx="12" cy="12" r="5.6" fill="none" stroke="#c98a00" stroke-width="2"/><path d="M9 7.5a6 6 0 0 1 4-1.3" stroke="#fff6c8" stroke-width="1.6" fill="none" stroke-linecap="round"/>'),
  chest: S('<path d="M3 11h18v9H3z" fill="#a8693a" stroke="#0b1830" stroke-width="2" stroke-linejoin="round"/><path d="M3 11a9 5 0 0 1 18 0z" fill="#c07d44" stroke="#0b1830" stroke-width="2" stroke-linejoin="round"/><path d="M3 13h18" stroke="#ffd54a" stroke-width="2"/><rect x="10" y="11.5" width="4" height="4.5" rx="1" fill="#ffd54a" stroke="#0b1830" stroke-width="1.5"/>'),
  hull: S('<path d="M2 13h20l-3 6H5z" fill="#c8915a" stroke="#0b1830" stroke-width="2" stroke-linejoin="round"/><path d="M12 13V3l7 8h-7" fill="#fff8e7" stroke="#0b1830" stroke-width="1.8" stroke-linejoin="round"/>'),
  sail: S(`<path d="M10 3v15" ${STROKE}/><path d="M11 4c5 3 7 8 7 12h-7z" fill="currentColor" opacity=".9"/><path d="M4 18h16l-2 3H6z" fill="currentColor"/>`),
  rudder: S(`<circle cx="12" cy="12" r="7" ${STROKE}/><circle cx="12" cy="12" r="2.2" fill="currentColor"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5M4.9 4.9l3.5 3.5M15.6 15.6l3.5 3.5M4.9 19.1l3.5-3.5M15.6 8.4l3.5-3.5" ${STROKE}/>`),
  keel: S(`<path d="M2 7h20l-3 5H5z" fill="currentColor"/><path d="M10 12h4l-1 9h-2z" fill="currentColor"/><path d="M8 20h8" ${STROKE}/>`),
  lantern: S(`<path d="M9 3h6M12 3v2" ${STROKE}/><path d="M7 7h10l-1 12H8z" ${STROKE}/><path d="M12 10c1.6 2 1.6 4 0 5.5-1.6-1.5-1.6-3.5 0-5.5z" fill="currentColor"/><path d="M6 21h12" ${STROKE}/>`),
  // (a boot: on foot, for stepping ashore in a town and back to it: towns.js)
  boot: S(`<path d="M7.5 3h6v8.5l5.2 2c1.4.6 2.3 1.7 2.3 3V19H7.5z" ${STROKE}/><path d="M6 21.5h15.5M13.5 6h-2.5M13.5 9h-2.5" ${STROKE}/>`),
  spyglass: S(`<path d="M3 15l5-2 1.5 3.5-5 2z" fill="currentColor"/><path d="M9 12.5l6-2.6 1.6 3.6-6 2.6z" fill="currentColor" opacity=".85"/><path d="M15.5 9.5l5-2.1 1.6 3.6-5 2.1z" fill="currentColor" opacity=".7"/><path d="M11 17l-2 5M13 16l2 5" ${STROKE}/>`),
  anchor: S(`<circle cx="12" cy="5" r="2.2" ${STROKE}/><path d="M12 7.2V21M8 11h8M4 14c0 4 3.5 7 8 7s8-3 8-7" ${STROKE}/><path d="M2.5 15.5L4 13l2 2.2M21.5 15.5L20 13l-2 2.2" ${STROKE}/>`),
  map: S(`<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z" ${STROKE}/><path d="M9 4v14M15 6v14" ${STROKE}/><path d="M11.5 10.5l2 2m0-2l-2 2" stroke="#ff6b5b" stroke-width="2" stroke-linecap="round"/>`),
  pause: S('<rect x="6" y="5" width="4" height="14" rx="1.5" fill="currentColor"/><rect x="14" y="5" width="4" height="14" rx="1.5" fill="currentColor"/>'),
  sun: S('<circle cx="12" cy="12" r="5" fill="#ffd54a" stroke="#0b1830" stroke-width="1.6"/><path d="M12 1.5v3M12 19.5v3M1.5 12h3M19.5 12h3M4.6 4.6l2.1 2.1M17.3 17.3l2.1 2.1M4.6 19.4l2.1-2.1M17.3 6.7l2.1-2.1" stroke="#ffd54a" stroke-width="2.2" stroke-linecap="round"/>'),
  moon: S('<path d="M15.5 3.5a8.5 8.5 0 1 0 5 13.5A7 7 0 0 1 15.5 3.5z" fill="#e8ecff" stroke="#0b1830" stroke-width="1.6" stroke-linejoin="round"/><circle cx="10" cy="14" r="1.2" fill="#b8c2e8"/><circle cx="13" cy="9" r=".9" fill="#b8c2e8"/>'),
  star: S('<path d="M12 2.5l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17l-5.9 3.3 1.3-6.5L2.5 9.3l6.6-.8z" fill="#ffd54a" stroke="#0b1830" stroke-width="1.5" stroke-linejoin="round"/>'),
  close: S(`<path d="M6 6l12 12M18 6L6 18" ${STROKE} stroke-width="2.8"/>`),
  plus: S(`<path d="M12 5v14M5 12h14" ${STROKE} stroke-width="2.8"/>`),
  minus: S(`<path d="M5 12h14" ${STROKE} stroke-width="2.8"/>`),
  target: S(`<circle cx="12" cy="12" r="7" ${STROKE}/><circle cx="12" cy="12" r="2" fill="currentColor"/><path d="M12 1.5v4M12 18.5v4M1.5 12h4M18.5 12h4" ${STROKE}/>`),
  check: S(`<path d="M4 12.5l5 5L20 6.5" ${STROKE} stroke-width="3"/>`),
  chevUp: S(`<path d="M5 15l7-7 7 7" ${STROKE} stroke-width="3.2"/>`),
  chevDown: S(`<path d="M5 9l7 7 7-7" ${STROKE} stroke-width="3.2"/>`),
  chevLeft: S(`<path d="M15 5l-7 7 7 7" ${STROKE} stroke-width="3"/>`),
  chevRight: S(`<path d="M9 5l7 7-7 7" ${STROKE} stroke-width="3"/>`),
  needle: S(`<path d="M19.5 3.5L6 17" ${STROKE} stroke-width="2.6"/><ellipse cx="18" cy="5" rx="1.1" ry="2.2" transform="rotate(45 18 5)" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M6 17c-2 1-3.5 2.5-3 4 1.5.5 3-1 4-3" ${STROKE}/><path d="M17 6c-4 0-9 3-11 8" fill="none" stroke="#ff6b5b" stroke-width="1.8" stroke-linecap="round"/>`),
  face: S(`<circle cx="12" cy="12" r="9" ${STROKE}/><circle cx="9" cy="11" r="1.4" fill="currentColor"/><circle cx="15" cy="11" r="1.4" fill="currentColor"/><path d="M8.5 15c2 2 5 2 7 0" ${STROKE}/>`),
  scroll: S(`<path d="M6 4h11a3 3 0 0 1 0 6h-1v8a3 3 0 0 1-3 3H6a3 3 0 0 1 0-6h1V7a3 3 0 0 1 3-3" ${STROKE}/><path d="M10 9h4M10 13h4" ${STROKE}/>`),
  book: S(`<path d="M4 5.5C7 4 9.5 4 12 6c2.5-2 5-2 8-.5V19c-3-1.5-5.5-1.5-8 .5-2.5-2-5-2-8-.5z" ${STROKE}/><path d="M12 6v13.5" ${STROKE}/>`),
  letters: S(`<rect x="3" y="6" width="18" height="13" rx="1.5" ${STROKE}/><path d="M3.5 7l8.5 6.5L20.5 7" ${STROKE}/><path d="M12 13.5V19" stroke="#c8322b" stroke-width="2.2"/>`),
  scarf: S(`<path d="M5 6c3 2.5 11 2.5 14 0l-1.5 4c-3.5 2-7.5 2-11 0z" fill="#c8322b" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M14 10.5l2.5 9 2.5-1-1.5-8.5" fill="#c8322b" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>`),
  // (a diver's copper helmet: the gear's card, ui/dive.js)
  diver: S(`<path d="M3.5 21l2.7-5h11.6l2.7 5z" fill="#a8602c" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><circle cx="12" cy="10" r="8" fill="#d98a45" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="10" r="4.2" fill="#bfeaf0" stroke="currentColor" stroke-width="1.8"/><path d="M12 5.8v8.4M7.8 10h8.4" stroke="currentColor" stroke-width="1.3"/>`),
  helmet: S(`<path d="M5 15a7 7 0 0 1 14 0z" fill="#e6cf92" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M2 15.5h20c0 1.6-4.5 2.5-10 2.5S2 17.1 2 15.5z" fill="#e6cf92" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M5.4 12.6h13.2" stroke="#c8322b" stroke-width="2"/><circle cx="12" cy="7.4" r="1.1" fill="currentColor"/><circle cx="9.6" cy="10.4" r="1.7" fill="#9fe0ec" stroke="#c9973a" stroke-width="1.2"/><circle cx="14.4" cy="10.4" r="1.7" fill="#9fe0ec" stroke="#c9973a" stroke-width="1.2"/>`),
  rocket: S(`<path d="M12 2.5c2.6 2.2 3.6 5.2 3.2 9.5H8.8C8.4 7.7 9.4 4.7 12 2.5z" fill="#e8413a" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M8.8 12L6 16h3.3M15.2 12L18 16h-3.3" ${STROKE}/><path d="M12 13.5v8" ${STROKE}/><path d="M9.5 18.5l-1.5 2M14.5 18.5l1.5 2" stroke="#ffd54a" stroke-width="1.8" stroke-linecap="round"/>`),
  flag: S(`<path d="M6 3v18" ${STROKE}/><path d="M6 4h12l-3 4 3 4H6z" fill="#e8413a" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>`),
  tricorn: S(`<path d="M3 15c3-7 15-7 18 0-4 3-14 3-18 0z" fill="#2a2430" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M4.5 14.5c4 2 11 2 15 0" fill="none" stroke="#e8413a" stroke-width="1.8"/><path d="M15.5 9.5c2-4 5-5 6-4-1 1-2.500 3.500-3.500 6" fill="#fff8e7" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/>`),
  dice: S(`<rect x="3.5" y="3.5" width="17" height="17" rx="4" ${STROKE}/><circle cx="8.5" cy="8.5" r="1.5" fill="currentColor"/><circle cx="15.5" cy="15.5" r="1.5" fill="currentColor"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/><circle cx="15.5" cy="8.5" r="1.5" fill="currentColor"/><circle cx="8.5" cy="15.5" r="1.5" fill="currentColor"/>`),
};

// ------------------------------------------------------------ story art
// Little painted scenes for the story cards (320×170, flat shapes, ink lines).
const INK = 'stroke="#2a1d12" stroke-width="2.5" stroke-linejoin="round"';
// (`id` names the gradient: pictures shown side by side each need their own)
const sky = (a, b, sea = '#3f86c9', sea2 = '#2c6aa8', id = 'sk') => `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>
  <rect width="320" height="170" fill="url(#${id})"/><rect y="110" width="320" height="60" fill="${sea}"/>
  <path d="M0 122 Q20 118 40 122 T80 122 T120 122 T160 122 T200 122 T240 122 T280 122 T320 122 V170 H0Z" fill="${sea2}" opacity=".55"/>
  <path d="M30 140 q10 -4 20 0 M120 150 q10 -4 20 0 M230 136 q10 -4 20 0 M270 156 q10 -4 20 0" stroke="#fff" stroke-width="2" fill="none" opacity=".6" stroke-linecap="round"/>`;
const smallBoat = (x, y, s = 1, patch = true) => `<g transform="translate(${x} ${y}) scale(${s})">
  <path d="M-26 0 H26 L18 12 H-18 Z" fill="#a8693a" ${INK}/><path d="M0 0 V-46" ${INK}/>
  <path d="M2 -44 L30 -6 H2 Z" fill="#fff4dc" ${INK}/>${patch ? '<rect x="9" y="-22" width="8" height="7" fill="#e0b070" stroke="#2a1d12" stroke-width="1.5"/>' : ''}
  <path d="M0 -46 l9 3 -9 3" fill="#c8322b" stroke="#2a1d12" stroke-width="1.5"/></g>`;
const rocks = (x) => `<g transform="translate(${x} 0)"><path d="M0 116 L6 52 L30 44 L40 116 Z" fill="#8f877d" ${INK}/><path d="M6 52 L30 44 L28 54 L8 58 Z" fill="#6fae55" ${INK}/>
  <path d="M34 116 L40 76 L60 72 L66 116 Z" fill="#7d766d" ${INK}/><path d="M40 76 L60 72 L59 79 L41 81Z" fill="#6fae55" stroke="#2a1d12" stroke-width="2"/></g>`;
const redwingArt = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">
  <path d="M-30 0 H30 L20 13 H-20 Z" fill="#221c26" ${INK}/><path d="M-28 3 H27" stroke="#b81f2e" stroke-width="3"/><path d="M0 0 V-54" ${INK}/>
  <path d="M3 -52 L36 -6 H3 Z" fill="#b81f2e" ${INK}/><path d="M-3 -46 L-26 -6 H-3 Z" fill="#b81f2e" ${INK}/>
  <path d="M6 -16 q6 -12 20 -13 l-6 5 5 2 -7 3 4 3 q-9 3 -16 0z" fill="#221c26"/>
  <path d="M0 -54 l10 3 -10 3" fill="#fff4dc" stroke="#2a1d12" stroke-width="1.5"/></g>`;
// Grandfather's ship on Port Haven's slipway at each stage of her restoring (restore.js): the bow up the beach,
// the stern to the sea. 1 off the rock and still broken in two, 2 her hull mended (new oak pale on her side),
// 3 a new keel and upright, 4 masts and her figurehead, 5 sails furled and rigged, 6 his cabin, lit at dusk
const slipArt = (n) => {
  const dusk = n >= 6, W = '#6a4527', NEW = '#c99a62', CREAM = '#e3d6b4';
  const hull = 'M-112 -8 Q-60 2 84 -2 L86 22 Q10 42 -84 22 Q-104 12 -112 -8 Z';
  const poles = n < 6 ? [-74, -24, 26, 70].map((x) => `<path d="M${x} 46 V-22" stroke="#8a6a44" stroke-width="3"/>`).join('') + '<path d="M-80 -14 H76 M-80 14 H76" stroke="#a07a4e" stroke-width="4"/>' : '';
  const shores = [-70, -30, 20, 60].map((x) => `<path d="M${x} 46 L${x + 10} 24" stroke="#7a5333" stroke-width="3"/>`).join('');
  const blocks = [-60, -20, 20, 60].map((x) => `<rect x="${x - 6}" y="${n >= 3 ? 34 : 30}" width="12" height="${n >= 3 ? 12 : 16}" fill="#8a6238" ${INK}/>`).join('');
  const ship = (clip, dx = 0, dy = 0, r = 0) => `<g transform="translate(${dx} ${dy}) rotate(${r})"${clip ? ` clip-path="url(#${clip})"` : ''}>
    <path d="${hull}" fill="${W}" ${INK}/><path d="M-104 4 Q-10 14 84 8" stroke="#3b2614" stroke-width="3" fill="none"/>
    ${n === 2 ? `<path d="M-24 -2 H22 V31 Q0 34 -24 32 Z" fill="${NEW}"/><path d="M-24 8 H22 M-24 18 H22" stroke="#a87a48" stroke-width="1.5"/>` : ''}
    ${n >= 3 ? `<path d="M-84 24 Q10 44 86 24" stroke="#d9b27a" stroke-width="6" fill="none"/>` : ''}
    ${n >= 5 ? `<path d="M-110 -6 Q-60 4 84 0" stroke="${CREAM}" stroke-width="3" fill="none"/>` : ''}
    <path d="M80 -2 V18" stroke="#3b2614" stroke-width="2"/><rect x="62" y="2" width="16" height="6" fill="${n >= 2 ? '#c9a46a' : '#4a3423'}" stroke="#2a1d12" stroke-width="1.5"/></g>`;
  const broken = `<defs><clipPath id="slipFore"><rect x="-130" y="-60" width="124" height="120"/></clipPath><clipPath id="slipAft"><rect x="2" y="-60" width="100" height="120"/></clipPath></defs>
    ${ship('slipFore', 0, 0, -3)}${ship('slipAft', 8, 6, 5)}
    <path d="M-6 0 q-4 14 0 30 M-2 2 q-4 12 0 24 M4 4 q4 12 0 26" stroke="#7a5333" stroke-width="3" fill="none"/>
    <path d="M-8 -2 l4 6 -3 4 4 5 M8 4 l-3 5 3 5" stroke="#2a1d12" stroke-width="2" fill="none"/>`;
  const stump = '<path d="M-14 0 V-30 L-11 -34 L-8 -29 L-6 -33 V0 Z" fill="#3b2614" stroke="#2a1d12" stroke-width="2"/>';
  const masts = `<path d="M-10 0 V-92 M-64 -4 V-74" stroke="#4a3423" stroke-width="5"/><path d="M-36 -78 H16 M-32 -50 H12 M-84 -62 H-44 M-80 -38 H-48" stroke="#4a3423" stroke-width="3.5"/>
    <path d="M-112 -8 L-144 -24" stroke="#4a3423" stroke-width="4"/><path d="M-116 -12 q-10 4 -8 14 q8 2 10 -4z" fill="#d9a93a" ${INK}/>`;
  const rig = `<path d="M-10 -92 L-112 -8 M-10 -92 L60 -2 M-64 -74 L-140 -22 M-64 -74 L-30 0 M-10 -92 L-64 -74" stroke="#2a1d12" stroke-width="1.2" fill="none"/>
    ${[[-36, 16, -78], [-32, 12, -50], [-84, -44, -62], [-80, -48, -38]].map(([a, b, y]) => `<rect x="${a}" y="${y}" width="${b - a}" height="6" rx="3" fill="${CREAM}" stroke="#2a1d12" stroke-width="1.5"/>`).join('')}
    <path d="M-10 -92 l26 4 -26 4z" fill="#c8322b" stroke="#2a1d12" stroke-width="1.5"/><path d="M84 -2 V-30" stroke="#4a3423" stroke-width="2.5"/><path d="M84 -30 h16 v10 h-16z" fill="#c8322b" stroke="#2a1d12" stroke-width="1.5"/><path d="M84 -25 h16" stroke="${CREAM}" stroke-width="3"/>`;
  const cabin = `<rect x="34" y="-20" width="42" height="18" fill="#8a623c" ${INK}/><path d="M30 -20 H80" stroke="#3b2614" stroke-width="4"/>
    ${[40, 52, 64].map((x) => `<rect x="${x}" y="-15" width="8" height="8" fill="${dusk ? '#ffd54a' : '#2b3a44'}" stroke="#2a1d12" stroke-width="1.5"/>`).join('')}
    ${dusk ? '<circle cx="86" cy="-8" r="14" fill="#ffd36a" opacity=".35"/><circle cx="86" cy="-8" r="3.5" fill="#fff2b0" stroke="#2a1d12" stroke-width="1.5"/>' : ''}`;
  const ruin = '<path d="M34 -2 V-14 H44 V-2 M66 -2 V-16 H76 V-2" fill="#8a623c" stroke="#2a1d12" stroke-width="2"/>';
  const barrels = n === 1 ? [[36, 128], [52, 132], [44, 120]].map(([x, y]) => `<rect x="${x}" y="${y}" width="13" height="14" rx="4" fill="#8a5a32" ${INK}/>`).join('') : '';
  return (dusk ? sky('#5a3c7a', '#ffb36a', '#3a4f8a', '#2c3c70', 'skSlip') : sky('#bfe4ff', '#eef8ff', '#3f86c9', '#2c6aa8', 'skSlip'))
    + `<path d="M0 170 V84 Q60 92 120 104 T230 126 V170 Z" fill="#e8cf8f" ${INK}/>
    <g transform="translate(158 82) scale(0.72) rotate(6)">
      <path d="M-170 46 H200 V54 H-170 Z" fill="#7a5333" ${INK}/>${[-150, -90, -30, 30, 90, 150].map((x) => `<path d="M${x} 54 V90" stroke="#5a3b22" stroke-width="5"/>`).join('')}
      ${poles}${shores}${blocks}${n === 1 ? broken : ship(null, 0, n < 3 ? 2 : 0, n < 3 ? -2 : 0)}
      ${n < 4 ? stump : masts}${n >= 5 ? rig : ''}${n >= 6 ? cabin : ruin}</g>${barrels}`;
};
// Lanternfall at night (the pen pal, pen-pal.js): the lantern stair going up from the quay, paper lanterns
// strung across it, and at the top somebody small waving a lantern, under a lit window with a shelf of bottles
const lanternStair = () => {
  const steps = [...Array(9)].map((_, i) => `<rect x="${40 + i * 22}" y="${150 - i * 11}" width="${290 - (40 + i * 22)}" height="11" fill="${i % 2 ? '#d9cbb0' : '#e6d9be'}" stroke="#2a1d12" stroke-width="1.5"/>`).join('');
  const lamps = [[70, 112], [116, 92], [162, 72], [208, 52]].map(([x, y], i) => `<path d="M${x - 26} ${y - 14} Q${x} ${y - 2} ${x + 26} ${y - 14}" stroke="#2a1d12" stroke-width="1.2" fill="none"/>
    <circle cx="${x}" cy="${y}" r="11" fill="#ffb347" opacity=".3"/><ellipse cx="${x}" cy="${y}" rx="5.5" ry="7" fill="${['#ff7a5a', '#ffd54a', '#ff9ec4', '#9fe0a0'][i]}" stroke="#2a1d12" stroke-width="1.5"/>`).join('');
  const bottles = [0, 1, 2, 3, 4, 5].map((i) => `<rect x="${266 + i * 8}" y="${16 + (i % 2) * 2}" width="6" height="${14 - (i % 2) * 2}" rx="2" fill="${['#3f9a6a', '#6fbf8f', '#3f86c9', '#3f9a6a', '#8fd0b0', '#3f86c9'][i]}" stroke="#2a1d12" stroke-width="1"/>`).join('');
  return sky('#141a3a', '#3a3570', '#1a2450', '#131b40', 'skStair') + `
    <path d="M18 24 h.1 M60 14 h.1 M120 30 h.1 M168 12 h.1 M30 60 h.1" stroke="#fff" stroke-width="3" stroke-linecap="round"/>
    <rect x="252" y="-4" width="72" height="66" fill="#e8dcc0" stroke="#2a1d12" stroke-width="2.5"/>
    <rect x="262" y="8" width="52" height="34" fill="#ffd36a" stroke="#2a1d12" stroke-width="2"/><path d="M262 32 H314" stroke="#8a6238" stroke-width="3"/>${bottles}
    <circle cx="288" cy="25" r="36" fill="#ffd36a" opacity=".18"/>
    ${steps}<path d="M40 150 L238 62" stroke="#8a6238" stroke-width="3"/>${lamps}
    <g transform="translate(232 62)"><path d="M-7 0 L-5 -22 H5 L7 0 Z" fill="#ff7a5a" stroke="#2a1d12" stroke-width="1.8"/>
      <circle cy="-28" r="7" fill="#f0c49a" stroke="#2a1d12" stroke-width="1.8"/><path d="M-7 -31 q7 -8 14 0" fill="#6a4527" stroke="#2a1d12" stroke-width="1.5"/>
      <path d="M4 -18 L14 -34" stroke="#2a1d12" stroke-width="3" stroke-linecap="round"/><path d="M14 -34 v-6" stroke="#2a1d12" stroke-width="1.2"/>
      <circle cx="14" cy="-30" r="10" fill="#ffd36a" opacity=".45"/><rect x="10" y="-34" width="8" height="9" rx="2" fill="#ffe27a" stroke="#2a1d12" stroke-width="1.5"/>
      <path d="M-4 -18 L-12 -10" stroke="#2a1d12" stroke-width="3" stroke-linecap="round"/></g>
    <rect y="156" width="320" height="14" fill="#1a2450"/><path d="M20 162 h30 M90 166 h24 M200 164 h40" stroke="#ffd36a" stroke-width="3" stroke-linecap="round" opacity=".5"/>`;
};
export const STORY_ART = {
  lanternStair,
  ship1: () => slipArt(1), ship2: () => slipArt(2), ship3: () => slipArt(3), ship4: () => slipArt(4), ship5: () => slipArt(5), ship6: () => slipArt(6),
  ghost: () => SIGHTING_ART.ghostShip(true),
  redwing: () => sky('#ffd9a8', '#bfe0f2') + `<circle cx="258" cy="42" r="16" fill="#ffd54a" ${INK}/>${redwingArt(150, 116, 1.35)}${smallBoat(262, 118, 0.6)}`,
  deep: () => sky('#2a2a52', '#5a4a7a', '#1d2a55', '#141d40') + `<circle cx="250" cy="34" r="12" fill="#e8ecff" ${INK}/>
    <ellipse cx="150" cy="146" rx="96" ry="16" fill="#0c1230" opacity=".75"/>
    <path d="M70 150 q-6 -46 16 -62 q16 -10 22 4 q-14 0 -18 14 q-4 20 4 44z" fill="#5a2f6e" ${INK}/>
    <path d="M214 152 q12 -40 -6 -58 q-12 -10 -20 0 q12 2 14 14 q2 20 -8 44z" fill="#5a2f6e" ${INK}/>
    <circle cx="136" cy="146" r="4" fill="#ffd54a"/><circle cx="162" cy="146" r="4" fill="#ffd54a"/>${redwingArt(280, 116, 0.5)}${smallBoat(40, 118, 0.5)}`,
  harbor: () => sky('#ffe3b0', '#9fd0ee') + `<circle cx="258" cy="40" r="18" fill="#ffd54a" ${INK}/>
    <path d="M0 112 Q50 60 120 70 T200 112 Z" fill="#6cc24a" ${INK}/><path d="M60 80 h22 v14 h-22z M100 74 h18 v12 h-18z" fill="#ead7b0" ${INK}/>
    <path d="M56 80 l15 -12 15 12 M97 74 l12 -10 12 10" fill="#c2573f" ${INK}/>
    <path d="M150 112 H300 V118 H150 Z" fill="#9b7650" ${INK}/><path d="M170 118v14 M210 118v14 M250 118v14 M290 118v14" ${INK}/>
    ${smallBoat(255, 112, 0.8)}<path d="M150 40 q6 -5 12 0 q6 -5 12 0 M190 26 q5 -4 10 0 q5 -4 10 0" stroke="#2a1d12" stroke-width="2" fill="none"/>`,
  // the far harbor (24.6b): its gate in the water, the town behind it and a pier; and the house on its hill with the lamp lit
  farHarbor: () => sky('#ffe0b0', '#a9d4ea') + `<path d="M0 112 Q60 58 170 52 T320 96 V112 Z" fill="#c9a24e" ${INK}/>
    ${[[34, 88], [70, 80], [236, 74], [276, 88], [212, 62]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="9" fill="${i % 2 ? '#e0a02e' : '#cf4a26'}" ${INK}/>`).join('')}
    ${[[112, 96], [146, 88], [180, 97]].map(([x, y]) => `<path d="M${x - 13} ${y} h26 v15 h-26z" fill="#f7f0de" ${INK}/><path d="M${x - 20} ${y + 1} Q${x - 10} ${y - 3} ${x - 8} ${y - 12} H${x + 8} Q${x + 10} ${y - 3} ${x + 20} ${y + 1} Z" fill="#55616e" ${INK}/>`).join('')}
    <path d="M206 112 H300 V118 H206 Z" fill="#9b7650" ${INK}/><path d="M222 118v12 M252 118v12 M284 118v12" ${INK}/>
    <path d="M92 142 L98 44 h9 L104 142 Z M222 142 L216 44 h-9 L210 142 Z" fill="#c8371f" ${INK}/><path d="M86 62 h142 v9 h-142z" fill="#c8371f" ${INK}/>
    <path d="M70 30 Q157 46 244 30 L240 44 Q157 56 74 44 Z" fill="#c8371f" ${INK}/><path d="M68 28 Q157 43 246 28 L245 34 Q157 48 69 34 Z" fill="#34404c" ${INK}/>`,
  hillLamp: () => sky('#2f2c58', '#c26a5a', '#33406f', '#27315a', 'skHill') + `<path d="M0 112 Q90 44 180 52 T320 104 V112 Z" fill="#54502f" ${INK}/>
    ${[[60, 82], [92, 64], [262, 76]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="11" fill="#8f3322" ${INK}/>`).join('')}
    <circle cx="176" cy="42" r="34" fill="#ffcf6a" opacity=".28"/>
    <path d="M146 58 h60 v-14 h-60z M156 40 h40 v-14 h-40z" fill="#cfc4ae" ${INK}/>
    <path d="M136 46 Q150 42 153 34 H199 Q202 42 216 46 Z M146 27 Q156 23 160 13 H192 Q196 23 206 27 Z" fill="#2f3a4c" ${INK}/>
    <rect x="165" y="28" width="22" height="10" fill="#ffd97a" ${INK}/>
    ${[[70, 106], [116, 100], [232, 102], [282, 108]].map(([x, y]) => `<rect x="${x}" y="${y}" width="7" height="5" fill="#ffb648"/>`).join('')}`,
  boat: () => sky('#bfe4ff', '#e8f6ff') + `<circle cx="60" cy="38" r="14" fill="#ffe27a" ${INK}/>${smallBoat(165, 116, 1.4)}
    <path d="M110 30 q16 -10 32 0 q12 -8 24 0 q-28 6 -56 0" fill="#fff" stroke="#2a1d12" stroke-width="2"/>`,
  wreck: () => sky('#d9e8f2', '#a9c9dd', '#4a7fae', '#3a6b96') + rocks(190) + `
    <g transform="translate(150 112) rotate(-14)"><path d="M-70 -6 H40 L60 -26 L56 0 Q-10 22 -70 4 Z" fill="#6a4527" ${INK}/>
    <path d="M-60 -6 H36" ${INK}/><path d="M-30 -6 V-34 L-26 -40" fill="none" ${INK}/><path d="M-26 -40 l12 4 -12 4z" fill="#c8322b" stroke="#2a1d12" stroke-width="1.5"/>
    <path d="M-50 -6 v-10 M-40 -6 v-12" stroke="#7a5333" stroke-width="3"/></g>
    <path d="M40 150 h22 M70 156 h14" stroke="#9a7046" stroke-width="5" stroke-linecap="round"/>`,
  letters: () => `<rect width="320" height="170" fill="#e9d9b4"/><rect x="12" y="12" width="296" height="146" rx="8" fill="#f4e8cc" stroke="#b09060" stroke-width="2"/>
    <g transform="rotate(-6 150 90)"><rect x="70" y="52" width="130" height="78" fill="#fffaf0" ${INK}/><path d="M70 52 L135 96 L200 52" fill="none" ${INK}/></g>
    <g transform="rotate(4 170 100)"><rect x="96" y="66" width="130" height="78" fill="#fff6e6" ${INK}/><path d="M96 66 L161 110 L226 66" fill="none" ${INK}/>
    <path d="M161 66 V144 M96 105 H226" stroke="#c8322b" stroke-width="4"/><circle cx="161" cy="105" r="7" fill="#b3261e" ${INK}/></g>
    <path d="M232 124 q22 -40 40 -10 q10 18 -10 26" fill="none" stroke="#c8322b" stroke-width="9" stroke-linecap="round"/>
    <g transform="translate(52 120)"><path d="M0 0 v-28" stroke="#4a7a3a" stroke-width="2.5"/><circle cy="-32" r="7" fill="#f2a6c0" ${INK}/><circle cy="-32" r="2.5" fill="#ffd54a"/></g>`,
  sunset: () => sky('#5a3c7a', '#ff9a5a', '#3a4f8a', '#2c3c70') + `<circle cx="160" cy="112" r="34" fill="#ffcf6a" ${INK}/>
    <rect y="112" width="320" height="58" fill="#3a4f8a"/><path d="M128 124 h64 M138 134 h44 M148 144 h24" stroke="#ffcf6a" stroke-width="4" stroke-linecap="round"/>
    ${smallBoat(70, 120, 0.7, false)}`,
  home: () => sky('#ffb877', '#ffe6b8') + `<path d="M0 112 Q90 84 200 96 T320 112 Z" fill="#6cc24a" ${INK}/>
    <rect x="96" y="56" width="92" height="48" fill="#ead7b0" ${INK}/><path d="M86 60 L142 22 L198 60 Z" fill="#c2573f" ${INK}/>
    <rect x="112" y="70" width="20" height="18" fill="#ffd54a" ${INK}/><path d="M122 70 v18 M112 79 h20" stroke="#2a1d12" stroke-width="1.5"/>
    <rect x="150" y="74" width="18" height="30" fill="#7a4a24" ${INK}/><path d="M90 104 H194 V110 H90Z" fill="#9b7650" ${INK}/>
    <path d="M160 22 v-12 h10 v18" fill="#8f877d" ${INK}/><path d="M166 6 q6 -6 0 -10" stroke="#fff" stroke-width="3" fill="none" opacity=".7"/>`,
  // the beach at Saffron Reach afterwards (Phase 13): the town on the sand with its bundles, the mountain
  // burning across the water under a dusk of ash, and the ash coming down like snow
  beach: () => sky('#5b4a52', '#d98a5a', '#4a5f86', '#384a70', 'skb') + `
    <path d="M168 112 L214 40 L226 34 L240 42 L292 112 Z" fill="#4a3d3a" ${INK}/><path d="M214 40 L226 34 L240 42 L232 48 L220 46 Z" fill="#ff8a34" ${INK}/>
    <path d="M226 48 q-4 22 -14 40 q-6 12 -2 24" fill="none" stroke="#ff7a26" stroke-width="5" stroke-linecap="round"/>
    <path d="M226 34 q-14 -12 -6 -22 q8 -10 22 -4 q16 -6 24 6 q10 -2 12 8 q-24 10 -52 12z" fill="#6b6466" ${INK}/>
    <path d="M232 14 q10 -10 26 -4" stroke="#8f8680" stroke-width="6" fill="none" stroke-linecap="round"/>
    <circle cx="226" cy="40" r="20" fill="#ff8a34" opacity=".25"/>
    <path d="M0 140 Q80 124 170 132 T320 128 V170 H0 Z" fill="#e8cf8f" ${INK}/>
    <path d="M28 134 l14 -16 14 16z M72 132 l12 -14 12 14z" fill="#ebe4d2" ${INK}/>
    <g fill="#8a5a3a" ${INK}><rect x="108" y="124" width="9" height="10" rx="3"/><rect x="128" y="126" width="9" height="9" rx="3"/><rect x="150" y="124" width="9" height="10" rx="3"/><rect x="172" y="127" width="9" height="9" rx="3"/></g>
    <g fill="#c2573f"><circle cx="112" cy="120" r="3.5"/><circle cx="132" cy="122" r="3.5"/><circle cx="154" cy="120" r="3.5"/><circle cx="176" cy="123" r="3.5"/></g>
    <path d="M196 132 q8 -6 14 0" fill="#c8a36a" ${INK}/><path d="M60 140 q4 -8 10 -12 l2 3" stroke="#ff8a34" stroke-width="3" fill="none"/>
    <g fill="#e8e2dc" opacity=".8"><circle cx="40" cy="30" r="1.6"/><circle cx="90" cy="54" r="1.4"/><circle cx="140" cy="22" r="1.8"/><circle cx="118" cy="80" r="1.3"/><circle cx="60" cy="92" r="1.5"/><circle cx="300" cy="70" r="1.6"/><circle cx="20" cy="66" r="1.2"/><circle cx="170" cy="60" r="1.5"/></g>`,
};

// ---------------------------------------------------------- sightings art
// The drawings on the Sightings cards (320×170, like the story art). Each takes
// `seen`: before you've seen the thing it is drawn as a dark shape on a dull
// sea, with nothing to give it away.
const DULL = ['#c9d3da', '#dfe6ea', '#9fb0bd', '#8c9eac'];
const DARK = '#3b4a5c';
const shade = (seen, col) => (seen ? col : DARK);
const inkFor = (seen) => (seen ? INK : `stroke="${DARK}" stroke-width="2.5" stroke-linejoin="round"`);
const sightSky = (seen, id, a, b, sea, sea2) => (seen ? sky(a, b, sea, sea2, id) : sky(...DULL, id));
const foam = (seen, d) => `<path d="${d}" stroke="${seen ? '#ffffff' : DARK}" stroke-width="4" fill="none" stroke-linecap="round"/>`;
// under water (Phase 23.5: what lives at a dive site): the water from pale at the top to deep, shafts of light, and the sand
const under = (seen, id, top, deep, sand = '#ead9a4', sand2 = '#cdb878') => {
  const [a, b, s, s2] = seen ? [top, deep, sand, sand2] : [DULL[0], DULL[2], DULL[3], DARK];
  return `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>
  <rect width="320" height="170" fill="url(#${id})"/>
  ${seen ? '<path d="M40 0 H72 L30 170 H-22 Z M150 0 H172 L150 170 H108 Z M252 0 H292 L302 170 H240 Z" fill="#fff" opacity=".1"/>' : ''}
  <path d="M0 138 Q60 128 120 136 T240 134 T320 138 V170 H0 Z" fill="${s}"/>
  <path d="M20 152 q14 -5 28 0 M110 160 q14 -5 28 0 M210 150 q14 -5 28 0 M270 162 q12 -4 24 0" stroke="${s2}" stroke-width="2.5" fill="none" stroke-linecap="round"${seen ? '' : ' opacity=".4"'}/>`;
};
const thin = (seen) => `stroke="${seen ? '#2a1d12' : DARK}" stroke-width="1.6" stroke-linejoin="round"`;
const bubbles = (seen, pts) => (seen ? pts.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#fff" stroke-width="1.6" opacity=".8"/>`).join('') : '');
export const SIGHTING_ART = {
  whale: (seen) => sightSky(seen, 'sgWhale', '#bfe4ff', '#eef8ff') + `
    <path d="M96 128 C92 84 122 46 168 40 C206 36 236 58 244 92 C247 108 240 122 232 128 Z" fill="${shade(seen, '#3f5d7d')}" ${inkFor(seen)}/>
    <path d="M110 128 C108 104 122 82 146 70 C140 92 150 114 176 128 Z" fill="${shade(seen, '#d9e6ec')}" ${inkFor(seen)}/>
    <path d="M150 74 C128 78 112 96 104 116 C122 110 140 96 156 82 Z" fill="${shade(seen, '#34506e')}" ${inkFor(seen)}/>
    <circle cx="214" cy="84" r="4" fill="${shade(seen, '#141c28')}"/>
    ${foam(seen, 'M176 36 q-4 -18 -18 -24 M182 34 q0 -18 8 -26 M188 36 q8 -14 22 -16')}
    ${foam(seen, 'M70 130 q14 -16 28 -2 M232 130 q14 -14 26 0 M52 136 q8 -8 16 0')}`,
  dolphins: (seen) => {
    const one = (x, y, s, r) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})">
      <path d="M-44 6 C-30 -22 14 -28 44 -6 L58 -4 L46 4 C20 14 -14 14 -34 10 L-50 22 L-48 6 L-60 -4 Z" fill="${shade(seen, '#6d8ea8')}" ${inkFor(seen)}/>
      <path d="M-30 9 C-10 12 22 10 44 2 C22 16 -10 16 -30 9 Z" fill="${shade(seen, '#e8f0f3')}"/>
      <path d="M-6 -20 L-12 -36 L8 -22 Z" fill="${shade(seen, '#5a7a94')}" ${inkFor(seen)}/>
      <circle cx="34" cy="-6" r="2.6" fill="${shade(seen, '#141c28')}"/></g>`;
    return sightSky(seen, 'sgDolphins', '#ffe9b8', '#bfe6f6', '#2f9bc0', '#1f7fa6') + one(118, 84, 1.05, -24) + one(214, 70, 0.8, 10)
      + foam(seen, 'M62 120 q10 -14 22 -2 M150 122 q8 -10 18 0 M236 120 q10 -14 22 -2');
  },
  ghostShip: (seen) => {
    const pale = shade(seen, '#bfeeda'), sail = shade(seen, '#e4fff3'), glow = shade(seen, '#8dffb9');
    const rim = seen ? 'stroke="#7fc9b0" stroke-width="2" stroke-linejoin="round"' : inkFor(false);
    const night = seen ? `<circle cx="64" cy="36" r="13" fill="#e8ecff" opacity=".85"/><rect y="92" width="320" height="26" fill="#aebfd8" opacity=".18"/>` : '';
    const lamps = [[98, 88], [176, 106], [258, 94]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${seen ? 9 : 4}" fill="${glow}" opacity="${seen ? 0.3 : 1}"/><circle cx="${x}" cy="${y}" r="3.6" fill="${glow}"/>`).join('');
    return sightSky(seen, 'sgGhost', '#141a3a', '#2c3566', '#1a2450', '#131b40') + night + `
      <g opacity="${seen ? 0.82 : 1}"><path d="M92 110 L104 132 H216 L236 104 L206 110 Z" fill="${pale}" ${rim}/>
      <path d="M92 110 V94 H116 V110" fill="${pale}" ${rim}/>
      <path d="M140 110 V28 M188 110 V40 M236 104 L262 92" fill="none" ${rim}/>
      <path d="M116 38 H164 L160 66 L152 60 L146 70 L138 62 L130 70 L120 64 Z" fill="${sail}" ${rim}/>
      <path d="M120 72 H160 L158 98 L148 92 L140 100 L130 94 L122 98 Z" fill="${sail}" ${rim}/>
      <path d="M170 48 H206 L204 74 L196 68 L188 78 L180 70 L172 74 Z" fill="${sail}" ${rim}/>
      <path d="M172 80 H204 L202 100 L194 96 L186 102 L176 98 Z" fill="${sail}" ${rim}/></g>${lamps}`;
  },
  // the Yeti of Whaler's Fell (yeti.js): sat on the rim of his hill, watching the sea; before, only the hill in the dark
  yeti: (seen) => {
    const snow = shade(seen, '#f4f8ff'), snow2 = shade(seen, '#d6e2f0'), rock = shade(seen, '#7d8a9a'), fur = shade(seen, '#f3f5f9'), face = shade(seen, '#93a8bf');
    const him = seen ? `<g transform="translate(206 52)">
      <path d="M-22 26 C-28 8 -22 -14 -2 -18 C18 -20 28 -4 26 18 C25 26 18 30 2 30 C-12 30 -20 30 -22 26 Z" fill="${fur}" ${INK}/>
      <path d="M-14 22 C-18 14 -16 6 -10 4" stroke="#c5d3e6" stroke-width="4" fill="none" stroke-linecap="round"/>
      <ellipse cx="4" cy="-4" rx="11" ry="9" fill="${face}" ${INK}/>
      <circle cx="0" cy="-6" r="3.2" fill="#fff"/><circle cx="9" cy="-6" r="3.2" fill="#fff"/><circle cx="1" cy="-6" r="1.5" fill="#1d2232"/><circle cx="10" cy="-6" r="1.5" fill="#1d2232"/>
      <path d="M-1 1 q5 4 10 0" stroke="#3a2840" stroke-width="2.2" fill="none" stroke-linecap="round"/>
      <path d="M-4 -22 q4 -8 8 -2" stroke="#f3f5f9" stroke-width="4" fill="none" stroke-linecap="round"/>
      <path d="M22 4 C34 -8 38 -22 34 -30" stroke="${fur}" stroke-width="9" fill="none" stroke-linecap="round"/>
      <ellipse cx="34" cy="-33" rx="6" ry="5" fill="#7f93aa" ${INK}/>
      <ellipse cx="-12" cy="30" rx="9" ry="4" fill="#7f93aa" ${INK}/><ellipse cx="14" cy="30" rx="9" ry="4" fill="#7f93aa" ${INK}/></g>` : '';
    return sightSky(seen, 'sgYeti', '#bcd6ef', '#eef4fb', '#4f86b8', '#3d6f9e') + `
      <path d="M118 170 C126 128 146 92 170 84 L268 80 C286 92 300 118 312 170 Z" fill="${rock}" ${inkFor(seen)}/>
      <path d="M164 88 C176 78 210 76 270 80 C262 92 236 96 206 96 C186 96 172 94 164 88 Z" fill="${snow}" ${inkFor(seen)}/>
      <path d="M150 112 C160 104 176 104 186 112 M236 110 C250 102 270 104 280 116 M140 140 C150 132 168 132 176 140" stroke="${snow2}" stroke-width="6" fill="none" stroke-linecap="round"/>
      <path d="M-4 150 C40 144 80 148 120 150" stroke="${seen ? '#ffffff' : DARK}" stroke-width="3" fill="none" stroke-linecap="round" opacity=".7"/>` + him
      + (seen ? '<g fill="#ffffff" opacity=".85"><circle cx="40" cy="34" r="2"/><circle cx="96" cy="58" r="1.6"/><circle cx="140" cy="26" r="1.8"/><circle cx="292" cy="40" r="1.6"/><circle cx="66" cy="96" r="1.4"/></g>' : '');
  },
  archCrabs: (seen) => {
    const crab = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s}) rotate(180)">
      <path d="M-10 -4 l-9 -7 M10 -4 l9 -7 M-11 2 l-9 2 M11 2 l9 2 M-9 6 l-7 6 M9 6 l7 6" stroke="${shade(seen, '#b33a26')}" stroke-width="3" stroke-linecap="round"/>
      <ellipse rx="11" ry="7.5" fill="${shade(seen, '#e0553a')}" ${inkFor(seen)}/>
      <circle cx="-17" cy="-13" r="4.5" fill="${shade(seen, '#e0553a')}" ${inkFor(seen)}/><circle cx="17" cy="-13" r="4.5" fill="${shade(seen, '#e0553a')}" ${inkFor(seen)}/></g>`;
    return sightSky(seen, 'sgCrabs', '#bfe4ff', '#e8f6ff') + `
      <path d="M0 0 H320 V118 H272 C268 60 222 34 160 34 C98 34 52 60 48 118 H0 Z" fill="${shade(seen, '#a39b91')}" ${inkFor(seen)}/>
      ${seen ? '<path d="M48 118 C52 60 98 34 160 34 C222 34 268 60 272 118 H256 C250 72 212 50 160 50 C108 50 70 72 64 118 Z" fill="#837b73"/>' : ''}
      ${seen ? crab(112, 62, 0.9) + crab(160, 56, 1.1) + crab(208, 62, 0.9) + crab(136, 74, 0.6) + crab(186, 74, 0.6) : ''}`;
  },
  // the ridge walk: two peaks over a sea of cloud at dawn, the dome on the left one, the path along the ridge between (a secret: only ever seen)
  ridge: (seen) => {
    const rock = shade(seen, '#8f5d46'), dark = shade(seen, '#6e4f66'), green = shade(seen, '#6f9150'), cloud = shade(seen, '#fbf6ee'), cloud2 = shade(seen, '#e9e2d8');
    return sightSky(seen, 'sgRidge', '#f6c48e', '#fde9cc', '#f3ede4', '#e6ddd0') + (seen ? '<circle cx="276" cy="40" r="13" fill="#ffe3a3"/>' : '') + `
      <path d="M-4 132 L40 96 L74 56 L96 70 L132 82 L160 96 L186 88 L214 62 L238 34 L262 52 L292 84 L324 104 V170 H-4 Z" fill="${rock}" ${inkFor(seen)}/>
      <path d="M74 56 L96 70 L132 82 L160 96 L186 88 L214 62 L238 34 L232 58 L206 84 L180 106 L150 112 L118 100 L88 86 L60 92 Z" fill="${green}"/>
      <path d="M238 34 L262 52 L292 84 L324 104 V122 L286 104 L256 74 Z M74 56 L40 96 L-4 132 V146 L38 116 L66 84 Z" fill="${dark}" opacity=".55"/>
      <path d="M78 60 L96 72 L132 84 L160 98 L186 90 L214 64 L236 40" stroke="${shade(seen, '#f6efdc')}" stroke-width="3" fill="none" stroke-dasharray="1 7" stroke-linecap="round"/>
      <rect x="70" y="40" width="9" height="16" fill="${shade(seen, '#f3f1ea')}" ${inkFor(seen)}/><circle cx="74.5" cy="34" r="10" fill="${shade(seen, '#f3f1ea')}" ${inkFor(seen)}/>
      <rect x="236" y="22" width="5" height="12" fill="${shade(seen, '#f3f1ea')}" ${inkFor(seen)}/>
      <path d="M-4 134 C20 118 44 126 62 132 C84 114 112 122 126 132 C150 118 178 124 196 134 C222 118 250 124 268 134 C290 120 312 124 324 128 V170 H-4 Z" fill="${cloud}" ${inkFor(seen)}/>
      <path d="M-4 152 C30 142 60 150 90 154 C130 144 170 150 206 156 C246 146 286 150 324 148 V170 H-4 Z" fill="${cloud2}"/>`;
  },
  turtles: (seen) => {
    const one = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">
      <path d="M14 0 C24 4 36 10 42 18 C30 18 18 12 8 4 Z" fill="${shade(seen, '#d9cf9a')}" ${inkFor(seen)}/>
      <path d="M26 -4 C32 -8 36 -16 44 -19 C52 -21 57 -13 51 -8 C45 -4 36 -1 28 1 Z" fill="${shade(seen, '#d9cf9a')}" ${inkFor(seen)}/>
      <circle cx="48" cy="-14" r="2.2" fill="${shade(seen, '#141c28')}"/>
      <path d="M-32 2 C-30 -22 24 -26 32 2 Z" fill="${shade(seen, '#5d7a4a')}" ${inkFor(seen)}/>
      <path d="M-10 -18 L-4 -8 H8 L14 -18 M-4 -8 L-10 1 M8 -8 L14 1 M-20 -10 L-10 -4 M24 -10 L14 -4" stroke="${shade(seen, '#4a6339')}" stroke-width="2" fill="none" stroke-linecap="round"/></g>`;
    return sightSky(seen, 'sgTurtles', '#ffe9b8', '#bfe6f6', '#2f9bc0', '#1f7fa6') + (seen ? `<circle cx="276" cy="36" r="15" fill="#ffd54a" ${INK}/>` : '')
      + one(72, 114, 0.85) + one(160, 118, 1.05) + one(246, 114, 0.8)
      + foam(seen, 'M38 118 q10 -6 20 0 M118 124 q12 -6 24 0 M214 118 q10 -6 20 0');
  },
  bloom: (seen) => {
    const swirl = 'M30 140 q20 -12 40 0 t40 0 M170 152 q16 -10 32 0 t32 0 M110 126 q12 -7 24 0 M250 132 q12 -7 24 0';
    const night = seen ? `<circle cx="258" cy="34" r="13" fill="#e8ecff"/>
      <path d="M40 30 h.1 M96 18 h.1 M150 40 h.1 M200 16 h.1 M300 66 h.1 M24 70 h.1" stroke="#fff" stroke-width="3" stroke-linecap="round"/>
      <ellipse cx="70" cy="140" rx="46" ry="9" fill="#4fd8ff" opacity=".35"/><ellipse cx="206" cy="152" rx="44" ry="8" fill="#4fd8ff" opacity=".3"/><ellipse cx="270" cy="132" rx="28" ry="6" fill="#4fd8ff" opacity=".4"/>
      <path d="M180 118 Q130 124 70 118 M182 122 Q134 134 84 130" stroke="#4fd8ff" stroke-width="9" fill="none" opacity=".35" stroke-linecap="round"/>
      <path d="M180 118 Q130 124 70 118 M182 122 Q134 134 84 130" stroke="#9ff4ff" stroke-width="3" fill="none" stroke-linecap="round"/>
      <g transform="translate(206 114)"><path d="M-26 0 H26 L18 11 H-18 Z" fill="#0a0f24"/><path d="M0 0 V-44" stroke="#0a0f24" stroke-width="3"/><path d="M2 -42 L28 -6 H2 Z" fill="#0a0f24"/></g>
      <path d="M60 162 h.1 M140 146 h.1 M236 160 h.1 M290 148 h.1 M30 128 h.1" stroke="#9ff4ff" stroke-width="4" stroke-linecap="round"/>` : '';
    return sightSky(seen, 'sgBloom', '#0f1535', '#232c5c', '#131b40', '#0e1533') + night
      + `<path d="${swirl}" stroke="${shade(seen, '#9ff4ff')}" stroke-width="3" fill="none" stroke-linecap="round" opacity="${seen ? 0.9 : 0.7}"/>`;
  },
  // the northern lights: three curtains over a night sea, green at the foot and violet at the top, and a boat stopped to look
  aurora: (seen) => {
    const curtain = (d, w, o) => (seen
      ? `<path d="${d}" stroke="url(#sgAuroraC)" stroke-width="${w}" fill="none" stroke-linecap="round" opacity="${o}"/>`
      : `<path d="${d}" stroke="${DARK}" stroke-width="${w * 0.5}" fill="none" stroke-linecap="round"/>`);
    const night = seen ? `<defs><linearGradient id="sgAuroraC" gradientUnits="userSpaceOnUse" x1="0" y1="14" x2="0" y2="104"><stop offset="0" stop-color="#8a5cf0" stop-opacity="0"/><stop offset=".35" stop-color="#8a5cf0"/><stop offset=".8" stop-color="#3dffa0"/><stop offset="1" stop-color="#c8ffe0"/></linearGradient></defs>
      <path d="M22 26 h.1 M70 12 h.1 M118 30 h.1 M188 10 h.1 M246 22 h.1 M300 40 h.1 M40 70 h.1 M286 84 h.1" stroke="#fff" stroke-width="3" stroke-linecap="round"/>
      <rect y="118" width="320" height="52" fill="#3dffa0" opacity=".12"/>
      <path d="M96 134 h44 M150 146 h60 M60 152 h30 M214 132 h38" stroke="#7dffc0" stroke-width="3" stroke-linecap="round" opacity=".55"/>` : '';
    return sightSky(seen, 'sgAurora', '#0b1030', '#1b2a5a', '#12314a', '#0d2338') + night
      + curtain('M20 92 V44 M32 96 V40 M44 98 V46 M56 96 V38 M68 90 V30 M80 86 V34 M92 88 V40 M104 94 V44', 10, 0.9)
      + curtain('M124 84 V30 M136 78 V22 M148 76 V18 M160 80 V24 M172 88 V30 M184 94 V38 M196 96 V44', 10, 0.95)
      + curtain('M218 90 V40 M230 84 V30 M242 82 V26 M254 86 V32 M266 92 V38 M278 96 V44 M290 98 V50 M302 96 V52', 10, 0.85)
      + `<g transform="translate(160 122)"><path d="M-24 0 H24 L17 10 H-17 Z" fill="${shade(seen, '#0a0f24')}"/><path d="M0 0 V-36" stroke="${shade(seen, '#0a0f24')}" stroke-width="3"/><path d="M2 -34 L24 -5 H2 Z" fill="${shade(seen, '#0a0f24')}"/></g>`;
  },
  waterspout: (seen) => sightSky(seen, 'sgSpout', '#7f8b98', '#bcc6cf', '#3d5f78', '#2f4c62') + `
    <ellipse cx="154" cy="114" rx="36" ry="7" fill="${shade(seen, '#dfe8f0')}" opacity=".8"/>
    <g transform="translate(0 -37) scale(1 1.33)"><path d="M124 40 C138 66 164 74 162 90 C160 100 150 104 146 113 H160 C162 104 172 98 174 88 C178 72 198 64 216 40 Z" fill="${shade(seen, '#e3ecf3')}" ${inkFor(seen)}/>
    <path d="M136 56 Q170 70 206 54 M148 70 Q170 80 190 68 M158 82 Q168 88 176 80 M152 98 Q160 102 166 96" stroke="${shade(seen, '#8fa2b4')}" stroke-width="2.5" fill="none" stroke-linecap="round"/></g>
    <path transform="translate(0 -22)" d="M-10 0 H330 V42 C310 58 284 48 268 56 C250 66 228 54 212 60 C190 68 150 66 130 58 C110 50 90 62 70 54 C50 46 30 58 -10 46 Z" fill="${shade(seen, '#434c59')}" ${inkFor(seen)}/>
    ${foam(seen, 'M124 112 q8 -14 20 -6 M166 112 q8 -12 22 -2 M140 104 q-6 -10 -16 -10 M166 102 q8 -8 16 -6')}
    ${foam(seen, 'M50 130 q10 -6 20 0 M240 126 q10 -6 20 0')}`,
  iceberg: (seen) => sightSky(seen, 'sgIceberg', '#cfe6f5', '#f3fbff', '#3a78a8', '#2c6390') + `
    <path d="M62 112 H226 L212 132 H82 Z" fill="${shade(seen, '#7fb9d9')}" opacity=".85"/>
    <path d="M70 112 L88 66 L112 54 L130 30 L158 22 L178 44 L196 40 L214 70 L218 112 Z" fill="${shade(seen, '#eaf6ff')}" ${inkFor(seen)}/>
    <path d="M158 22 L178 44 L196 40 L214 70 L218 112 H176 L168 64 Z" fill="${shade(seen, '#a9d3ea')}" ${inkFor(seen)}/>
    <path d="M112 54 L118 82 M130 30 L138 60" stroke="${shade(seen, '#a9d3ea')}" stroke-width="2.5" fill="none" stroke-linecap="round"/>
    <g transform="rotate(16 240 112)"><path d="M226 112 L228 62 L248 56 L254 112 Z" fill="${shade(seen, '#eaf6ff')}" ${inkFor(seen)}/><path d="M248 56 L254 112 H242 L240 64 Z" fill="${shade(seen, '#a9d3ea')}"/></g>
    <path d="M38 116 l6 -8 10 2 4 6 Z M278 118 l5 -7 9 1 3 6 Z M106 124 l4 -5 7 1 2 4 Z" fill="${shade(seen, '#eaf6ff')}" ${inkFor(seen)}/>
    ${foam(seen, 'M222 112 q-4 -16 -14 -20 M246 110 q2 -18 12 -24 M262 114 q8 -12 18 -12 M232 118 q14 -6 28 0')}
    ${foam(seen, 'M30 140 q10 -6 20 0 M150 146 q10 -6 20 0')}`,
  // a castaway: somebody on a sandbar in the middle of the sea, waving both arms
  castaway: (seen) => sightSky(seen, 'sgCastaway', '#ffe9b8', '#bfe6f6', '#2f9bc0', '#1f7fa6') + (seen ? `<circle cx="270" cy="38" r="15" fill="#ffd54a" ${INK}/>` : '') + `
    <path d="M90 124 Q160 100 236 124 Z" fill="${shade(seen, '#e8cf8f')}" ${inkFor(seen)}/>
    <g transform="translate(160 112)"><path d="M-6 0 L-5 -24 H5 L6 0 Z" fill="${shade(seen, '#3f86c9')}" ${inkFor(seen)}/>
      <circle cy="-31" r="7" fill="${shade(seen, '#f0c49a')}" ${inkFor(seen)}/>
      <path d="M-4 -20 L-16 -40 M4 -20 L16 -40" stroke="${shade(seen, '#2a1d12')}" stroke-width="3.5" stroke-linecap="round"/></g>
    ${seen ? '<path d="M138 66 q-6 -4 -10 -12 M182 66 q6 -4 10 -12" stroke="#2a1d12" stroke-width="2" fill="none" stroke-linecap="round"/>' : ''}
    ${foam(seen, 'M80 126 q10 -6 20 0 M226 126 q10 -6 20 0 M40 146 q10 -6 20 0 M262 144 q10 -6 20 0')}`,
  // the pen pal: Ollie's letter, a crayon drawing of your ship on it, signed (a letter, not a sighting: pen-pal.js)
  penpal: (seen) => {
    const paper = shade(seen, '#fbf3dc'), sea = shade(seen, '#2f6fd0'), hull = shade(seen, '#9a5a2a'), sail = shade(seen, '#e0453a'), sun = shade(seen, '#f2c14a');
    return sightSky(seen, 'sgPenpal', '#ffe3b0', '#bfe4ff') + `
    <g transform="translate(160 86) rotate(-5)">
      <rect x="-92" y="-62" width="184" height="124" fill="${paper}" ${inkFor(seen)}/>
      <path d="M-80 -44 h70 M-80 -34 h54 M-80 -24 h62" stroke="${shade(seen, '#8a8aa0')}" stroke-width="3" stroke-linecap="round"/>
      <circle cx="60" cy="-34" r="16" fill="${sun}"/>
      ${seen ? '<path d="M60 -56 v-4 M82 -34 h4 M76 -50 l3 -3 M44 -50 l-3 -3 M76 -18 l3 3" stroke="#e8962a" stroke-width="3" stroke-linecap="round"/>' : ''}
      <path d="M-50 22 H34 L22 40 H-38 Z" fill="${hull}"/><path d="M-6 22 V-18" stroke="${shade(seen, '#3a2412')}" stroke-width="3"/>
      <path d="M-2 -16 L28 18 H-2 Z" fill="${sail}"/>
      <path d="M-80 46 q10 -6 20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0" stroke="${sea}" stroke-width="4" fill="none" stroke-linecap="round"/>
    </g>`;
  },
  bottle: (seen) => {
    const glint = seen ? '<path d="M0 -11 L2.6 -2.6 L11 0 L2.6 2.6 L0 11 L-2.6 2.6 L-11 0 L-2.6 -2.6 Z" transform="translate(134 72)" fill="#ffffff" stroke="#2a1d12" stroke-width="1.5" stroke-linejoin="round"/>' : '';
    const paper = seen ? '<rect x="-34" y="-7" width="40" height="14" rx="4" fill="#fff4dc" stroke="#2a1d12" stroke-width="1.5"/><path d="M-26 -7 V7 M-2 -7 V7" stroke="#c9a26a" stroke-width="2"/>' : '';
    return sightSky(seen, 'sgBottle', '#bfe4ff', '#eef8ff') + `
    <g transform="translate(160 106) rotate(-24)">
      <path d="M-46 -15 H12 C24 -15 26 -6 34 -6 H46 V6 H34 C26 6 24 15 12 15 H-46 C-54 15 -54 -15 -46 -15 Z" fill="${shade(seen, '#3f9a6a')}" ${inkFor(seen)}/>
      ${paper}<path d="M-40 -10 H6" stroke="${shade(seen, '#7fd0a0')}" stroke-width="3.5" stroke-linecap="round"/>
      <rect x="45" y="-5" width="11" height="10" rx="2" fill="${shade(seen, '#c9a26a')}" ${inkFor(seen)}/></g>
    <path d="M96 120 q16 -7 32 0 t32 0 t32 0 t32 0 V138 H96 Z" fill="${seen ? '#3f86c9' : DULL[2]}" opacity=".7"/>${glint}
    ${foam(seen, 'M106 120 q10 -6 20 0 M196 112 q10 -6 20 0 M40 140 q10 -6 20 0 M262 134 q10 -6 20 0')}`;
  },
  // ---- under the keel (Phase 23.5): seen under water, by walking close (ashore/dive-life.js)
  // a silver shoal: a ring of small fish parted round where you stand, closing up behind
  shoal: (seen) => {
    const fish = (x, y, r, s, c) => `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${r.toFixed(0)}) scale(${s})"><path d="M-9 0 Q0 -6 9 0 Q0 6 -9 0 Z M-8 0 l-6 -4 v8 Z" fill="${shade(seen, c)}" ${thin(seen)}/>${seen ? '<circle cx="5" cy="-1" r="1" fill="#141c28"/>' : ''}</g>`;
    let out = '';
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2, wob = 1 + 0.16 * Math.sin(i * 2.3), rx = (92 + (i % 3) * 16) * wob, ry = (40 + (i % 3) * 9) * wob;
      out += fish(160 + Math.cos(a) * rx, 76 + Math.sin(a) * ry, (a * 180) / Math.PI + 90, 0.8 + (i % 4) * 0.12, ['#e6eef5', '#c9d8e6', '#f4f8fb'][i % 3]);
    }
    return under(seen, 'sgShoal', '#7fdce0', '#1f86a4') + out + bubbles(seen, [[160, 70, 3], [166, 56, 2], [156, 44, 2.5]]);
  },
  // a ray: lifting off the sand, a cloud of sand under it
  ray: (seen) => under(seen, 'sgRay', '#7fdce0', '#1f86a4') + `
    ${seen ? '<ellipse cx="150" cy="140" rx="64" ry="9" fill="#f6ecc6" opacity=".8"/><circle cx="104" cy="132" r="8" fill="#f6ecc6" opacity=".7"/><circle cx="196" cy="134" r="10" fill="#f6ecc6" opacity=".7"/>' : ''}
    <path d="M214 96 C250 104 280 122 300 146" stroke="${shade(seen, '#6b5b44')}" stroke-width="4" fill="none" stroke-linecap="round"/>
    <path d="M160 52 C196 58 232 76 256 70 C240 96 218 110 186 112 C150 116 104 112 62 124 C76 96 106 70 160 52 Z" fill="${shade(seen, '#9a8763')}" ${inkFor(seen)}/>
    <path d="M160 52 C150 76 150 96 186 112" stroke="${shade(seen, '#7d6c4c')}" stroke-width="2.5" fill="none"/>
    ${seen ? '<circle cx="150" cy="70" r="3" fill="#141c28"/><circle cx="172" cy="64" r="3" fill="#141c28"/><g fill="#c9b98f"><circle cx="118" cy="98" r="3.5"/><circle cx="140" cy="92" r="2.5"/><circle cx="204" cy="88" r="3.5"/><circle cx="226" cy="82" r="2.5"/><circle cx="182" cy="96" r="2.5"/></g>' : ''}`,
  // an octopus: on its rock, gone red
  octopus: (seen) => under(seen, 'sgOcto', '#74c7b4', '#1c6a5e', '#cfc391', '#b3a672') + `
    <path d="M84 150 C80 116 104 92 150 90 C206 88 240 110 238 150 Z" fill="${shade(seen, '#7d8288')}" ${inkFor(seen)}/>
    ${seen ? '<path d="M104 128 q14 -10 28 0 M186 122 q14 -8 26 2" stroke="#969ba1" stroke-width="5" fill="none" stroke-linecap="round"/>' : ''}
    <path d="M124 96 C96 104 86 126 100 136 M144 100 C136 122 120 134 124 146 M176 100 C184 122 200 130 196 144 M196 96 C222 100 236 120 224 132 M160 100 C160 120 166 130 158 140" stroke="${shade(seen, '#d9533b')}" stroke-width="9" fill="none" stroke-linecap="round"/>
    <path d="M124 92 C116 54 138 30 162 30 C188 30 206 56 198 92 C186 104 136 104 124 92 Z" fill="${shade(seen, '#e0603f')}" ${inkFor(seen)}/>
    ${seen ? '<circle cx="146" cy="78" r="7" fill="#fff8e7" stroke="#2a1d12" stroke-width="1.6"/><circle cx="176" cy="78" r="7" fill="#fff8e7" stroke="#2a1d12" stroke-width="1.6"/><rect x="142" y="76.500" width="8" height="3" rx="1.500" fill="#141c28"/><rect x="172" y="76.500" width="8" height="3" rx="1.500" fill="#141c28"/><g fill="#f08a6a"><circle cx="150" cy="48" r="3"/><circle cx="170" cy="44" r="2.500"/><circle cx="184" cy="56" r="2.500"/></g>' : ''}`,
  // seahorses: two of them, tails round the weed
  seahorses: (seen) => {
    const horse = (x, y, s, c, flip) => `<g transform="translate(${x} ${y}) scale(${flip * s} ${s})">
      <path d="M-4 -34 C8 -40 18 -30 14 -18 C22 -8 20 10 8 20 C2 26 2 34 8 36 C14 38 16 30 10 30 C4 44 -8 42 -8 30 C-8 20 2 14 2 4 C2 -6 -6 -10 -4 -20 L-20 -16 L-20 -22 L-6 -28 Z" fill="${shade(seen, c)}" ${thin(seen)}/>
      ${seen ? '<circle cx="4" cy="-28" r="2" fill="#141c28"/><path d="M12 -14 q6 4 6 12 M10 -4 q6 4 4 12" stroke="#2a1d12" stroke-width="1.2" fill="none"/>' : ''}</g>`;
    const weed = (x, h, c) => `<path d="M${x} 150 C${x - 14} ${150 - h * 0.35} ${x + 14} ${150 - h * 0.7} ${x} ${150 - h}" stroke="${shade(seen, c)}" stroke-width="7" fill="none" stroke-linecap="round"/>`;
    return under(seen, 'sgHorse', '#7fdce0', '#1f86a4') + weed(70, 96, '#4f9a55') + weed(128, 122, '#63a85e') + weed(196, 130, '#4f9a55') + weed(254, 90, '#63a85e')
      + horse(134, 74, 1.15, '#f2b83a', 1) + horse(192, 84, 0.95, '#f08a5d', -1) + bubbles(seen, [[150, 28, 2.5], [210, 40, 2]]);
  },
  // a giant clam: open a hand's width, its mantle blue between the wavy lips
  clam: (seen) => under(seen, 'sgClam', '#7fdce0', '#1f86a4') + `
    <path d="M70 150 C60 110 82 76 112 84 C122 64 146 62 160 78 C174 62 198 64 208 84 C238 76 260 110 250 150 Z" fill="${shade(seen, '#e9dcc0')}" ${inkFor(seen)}/>
    <path d="M112 84 C114 106 108 128 104 150 M160 78 V150 M208 84 C206 106 212 128 216 150" stroke="${shade(seen, '#b9a98a')}" stroke-width="3" fill="none"/>
    <path d="M78 118 C96 100 108 112 122 102 C136 92 148 108 160 100 C172 92 184 108 198 102 C212 96 226 104 242 118 C226 126 212 116 198 122 C184 128 172 116 160 122 C148 128 136 116 122 122 C108 128 96 122 78 118 Z" fill="${shade(seen, '#2c8fd0')}" ${inkFor(seen)}/>
    ${seen ? '<g fill="#7fe0d0"><circle cx="110" cy="114" r="3"/><circle cx="136" cy="110" r="3"/><circle cx="160" cy="112" r="3"/><circle cx="184" cy="110" r="3"/><circle cx="210" cy="114" r="3"/></g>' : ''}` + bubbles(seen, [[160, 60, 3], [168, 44, 2]]),
  // a sleeping turtle: wedged under a ledge of rock, one flipper out
  turtleAsleep: (seen) => under(seen, 'sgSleep', '#7fdce0', '#1f86a4') + `
    <path d="M40 150 L52 96 L84 92 L92 150 Z M236 150 L242 98 L274 94 L286 150 Z" fill="${shade(seen, '#7d8288')}" ${inkFor(seen)}/>
    <path d="M110 148 C104 132 122 126 134 134 L120 150 Z M214 148 C222 136 208 128 196 134 L204 150 Z" fill="${shade(seen, '#b9c48a')}" ${inkFor(seen)}/>
    <path d="M112 146 C112 108 204 104 210 146 Z" fill="${shade(seen, '#5d7a4a')}" ${inkFor(seen)}/>
    ${seen ? '<path d="M140 116 L148 130 H172 L180 116 M148 130 L140 146 M172 130 L180 146 M124 128 L140 122 M196 126 L180 122" stroke="#4a6339" stroke-width="2.2" fill="none" stroke-linecap="round"/>' : ''}
    <path d="M204 136 C216 124 236 128 234 140 C232 150 214 150 204 146 Z" fill="${shade(seen, '#c9cf98')}" ${inkFor(seen)}/>
    ${seen ? '<path d="M220 137 q4 3 8 0" stroke="#141c28" stroke-width="2" fill="none" stroke-linecap="round"/>' : ''}
    <path d="M28 98 C60 78 110 72 160 76 C214 70 268 80 296 100 C262 106 214 100 160 104 C108 100 62 108 28 98 Z" fill="${shade(seen, '#8d9399')}" ${inkFor(seen)}/>
    ${seen ? '<path d="M70 88 q20 -8 40 -4 M200 84 q24 -4 44 6" stroke="#a9afb5" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M244 62 h10 l-10 10 h10 M262 44 h8 l-8 8 h8" stroke="#fff" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>' : ''}`,
  // a seal: nose to your faceplate, under the floes
  seal: (seen) => under(seen, 'sgSeal', '#bfe6f0', '#2a6a96', '#dfe7ea', '#b7c6cc') + `
    <path d="M-4 0 H96 C92 12 70 18 40 14 C20 18 4 12 -4 14 Z M132 0 H236 C230 14 200 20 176 14 C156 18 140 12 132 0 Z M266 0 H324 V16 C300 20 276 14 266 0 Z" fill="${shade(seen, '#f4fbff')}" ${inkFor(seen)}/>
    <path d="M300 34 C262 30 226 44 206 70 C196 60 170 52 150 60 C122 70 112 100 124 122 C138 146 176 146 192 124 C222 122 262 104 286 74 L312 82 L306 58 L320 40 Z" fill="${shade(seen, '#8f9aa6')}" ${inkFor(seen)}/>
    <path d="M132 112 C144 134 174 134 186 116 C170 122 148 120 132 112 Z" fill="${shade(seen, '#d7dde2')}"/>
    <path d="M214 96 C226 112 232 124 226 138 C214 132 204 118 200 104 Z" fill="${shade(seen, '#7d8894')}" ${inkFor(seen)}/>
    ${seen ? '<circle cx="140" cy="88" r="7" fill="#141c28"/><circle cx="176" cy="84" r="7" fill="#141c28"/><circle cx="142" cy="86" r="2" fill="#fff"/><circle cx="178" cy="82" r="2" fill="#fff"/><ellipse cx="158" cy="104" rx="6" ry="4" fill="#2a2430"/><path d="M150 110 L122 106 M150 113 L122 118 M166 110 L194 104 M166 113 L194 116" stroke="#f4fbff" stroke-width="1.6" stroke-linecap="round"/><g fill="#6f7a86"><circle cx="230" cy="62" r="3"/><circle cx="252" cy="56" r="2.500"/><circle cx="244" cy="76" r="2.500"/></g>' : ''}` + bubbles(seen, [[112, 70, 3], [104, 52, 2.5], [110, 36, 2]]),
  // the eye below: you at the lip with your lamp, and far down in the dark one great eye, open
  eye: (seen) => `<defs><linearGradient id="sgEye" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${seen ? '#12406a' : DULL[0]}"/><stop offset=".55" stop-color="${seen ? '#06182c' : DULL[2]}"/><stop offset="1" stop-color="${seen ? '#020812' : DULL[3]}"/></linearGradient></defs>
    <rect width="320" height="170" fill="url(#sgEye)"/>
    <path d="M0 40 H86 C92 60 82 84 90 110 C94 132 84 150 88 170 H0 Z" fill="${shade(seen, '#16324a')}" ${inkFor(seen)}/>
    ${seen ? `<path d="M70 26 L128 64 L112 84 Z" fill="#ffe7a0" opacity=".22"/>
    <g transform="translate(60 22)"><circle cy="-8" r="7" fill="#c9973a" stroke="#2a1d12" stroke-width="1.6"/><circle cx="2" cy="-8" r="3" fill="#9fe0ec"/><path d="M-6 0 H6 L5 16 H-5 Z" fill="#d8c8a0" stroke="#2a1d12" stroke-width="1.6"/><path d="M0 -15 C-6 -30 4 -36 0 -48" stroke="#2a1d12" stroke-width="1.6" fill="none"/><circle cx="11" cy="4" r="3" fill="#ffe27a"/></g>
    <ellipse cx="206" cy="118" rx="92" ry="40" fill="#0a2030"/>
    <path d="M118 118 C150 84 262 84 294 118 C262 150 150 150 118 118 Z" fill="#d9c23a" stroke="#020812" stroke-width="3"/>
    <ellipse cx="206" cy="118" rx="38" ry="31" fill="#7fa02c"/><ellipse cx="206" cy="118" rx="9" ry="29" fill="#020812"/>
    <path d="M196 102 q6 -6 12 -2" stroke="#fff8c8" stroke-width="3" fill="none" stroke-linecap="round" opacity=".8"/>
    <path d="M118 118 C150 96 262 96 294 118" stroke="#020812" stroke-width="5" fill="none" opacity=".5"/>` : `<ellipse cx="206" cy="118" rx="70" ry="26" fill="${DARK}"/>`}`,
};

// ---------------------------------------------------------- honours' stamps
// The stamps on the journal's Honours page (ui/honours.js) and on an honour's banner, one for each group,
// keyed by its stamp in honours-rules.js STAMPS: an anchor, a book, a red sail, a boot, a
// diver's helmet, a whale's tail and a lantern, in the chart's style. Each is pressed a little crooked in the group's ink, the ring unevenly
// inked (gaps where the ink ran thin, a faint second print just off the first); on cream for one earned,
// pale grey with no paper for one not yet. Drawn in a 48 box and bold enough to read at a row's 42 px.
// HONOUR_BLANK is a hidden honour's: an empty dashed ring.
const STAMP_LW = 'stroke-linecap="round" stroke-linejoin="round"';
// each motif in the ring's middle (24, 24), inside r 15: c is the ink, f the fill's opacity
const MOTIFS = {
  anchor: (c, f) => `<circle cx="24" cy="13.6" r="2.4" fill="none" stroke="${c}" stroke-width="2.4"/>
    <path d="M24 16v19M18.5 20.5h11M14 27.5c.8 5.5 5 8.3 10 8.3s9.2-2.8 10-8.3" fill="none" stroke="${c}" stroke-width="2.8" ${STAMP_LW}/>
    <path d="M11.6 29.6l2.6-3.6 3.2 2.6zM36.4 29.6l-2.6-3.6-3.2 2.6z" fill="${c}" fill-opacity="${f}" stroke="${c}" stroke-width="1.6" ${STAMP_LW}/>`,
  book: (c, f) => `<path d="M24 17.5c-3.6-2.6-8.4-2.9-12.4-1.4v16.6c4-1.5 8.8-1.2 12.4 1.4 3.6-2.6 8.4-2.9 12.4-1.4V16.1c-4-1.5-8.8-1.2-12.4 1.4z" fill="${c}" fill-opacity="${f * 0.35}" stroke="${c}" stroke-width="2.4" ${STAMP_LW}/>
    <path d="M24 17.8v15.6M15 21.2c2.2-.5 4.4-.3 6.2.5M15 25.2c2.2-.5 4.4-.3 6.2.5M27 21.7c1.8-.8 4-1 6.2-.5M27 25.7c1.8-.8 4-1 6.2-.5" fill="none" stroke="${c}" stroke-width="1.6" ${STAMP_LW}/>`,
  sail: (c, f) => `<path d="M23 11.5v21" fill="none" stroke="${c}" stroke-width="2.4" ${STAMP_LW}/>
    <path d="M25 12.5c5 4 8.6 10 9 17.5H25z" fill="${c}" fill-opacity="${f}" stroke="${c}" stroke-width="2" ${STAMP_LW}/>
    <path d="M21 15.5c-3 3.6-5.2 8.4-5.6 13.5H21z" fill="${c}" fill-opacity="${f}" stroke="${c}" stroke-width="2" ${STAMP_LW}/>
    <path d="M12.5 32.5h23l-3.4 4.4H15.8z" fill="${c}" fill-opacity="${f}" stroke="${c}" stroke-width="2" ${STAMP_LW}/>`,
  // a compass rose, its east point long: past the edge
  compass: (c, f) => `<path d="M24 13l2.8 8.2L24 24l-2.8-2.8zM24 35l-2.8-8.2L24 24l2.8 2.8zM12.6 24l8.6-2.8L24 24l-2.8 2.8z" fill="${c}" fill-opacity="${f * 0.35}" stroke="${c}" stroke-width="1.8" ${STAMP_LW}/>
    <path d="M37.4 24l-10.6-3.2L24 24l2.8 3.2z" fill="${c}" fill-opacity="${f}" stroke="${c}" stroke-width="2" ${STAMP_LW}/>
    <path d="M16.8 16.8l2 2M31.2 16.8l-2 2M16.8 31.2l2-2M31.2 31.2l-2-2" fill="none" stroke="${c}" stroke-width="1.8" ${STAMP_LW}/>`,
  boot: (c, f) => `<path d="M17.5 12.5h9.5v13.4l6.6 2.6c1.8.7 2.9 2 2.9 3.8v2.4H17.5z" fill="${c}" fill-opacity="${f}" stroke="${c}" stroke-width="2.2" ${STAMP_LW}/>
    <path d="M16.5 36.6h20.4" fill="none" stroke="${c}" stroke-width="2.6" ${STAMP_LW}/>
    <path d="M27 17.5h-3M27 21h-3M27 24.5h-3M17.5 15.4h9.5" fill="none" stroke="${f > 0.5 ? '#fff8e7' : c}" stroke-width="1.5" ${STAMP_LW}/>`,
  helmet: (c, f) => `<path d="M13.4 35.6l2.6-5h16l2.6 5z" fill="${c}" fill-opacity="${f}" stroke="${c}" stroke-width="2" ${STAMP_LW}/>
    <circle cx="24" cy="21.6" r="9.6" fill="none" stroke="${c}" stroke-width="2.6"/>
    <circle cx="24" cy="21.6" r="4.8" fill="${c}" fill-opacity="${f * 0.35}" stroke="${c}" stroke-width="2"/>
    <path d="M24 16.8v9.6M19.2 21.6h9.6M24 12v-1.6" fill="none" stroke="${c}" stroke-width="1.6" ${STAMP_LW}/>`,
  tail: (c, f) => `<path d="M22 34.5c.9-4 1-7.6.5-10.8-4.2.2-8.8-2-10.6-7.4 3.6 2 7.8 2.4 12.1 4.4 4.3-2 8.5-2.4 12.1-4.4-1.8 5.4-6.4 7.6-10.6 7.4-.5 3.2-.4 6.8.5 10.8z" fill="${c}" fill-opacity="${f}" stroke="${c}" stroke-width="2" ${STAMP_LW}/>
    <path d="M11.5 35.6q3-2.2 6 0t6 0 6 0 6 0" fill="none" stroke="${c}" stroke-width="2.2" ${STAMP_LW}/>`,
  lantern: (c, f) => `<path d="M20.5 15.6c0-4.4 7-4.4 7 0" fill="none" stroke="${c}" stroke-width="2" ${STAMP_LW}/>
    <path d="M18 17.2h12l-2 2.6h-8z" fill="${c}" fill-opacity="${f}" stroke="${c}" stroke-width="1.8" ${STAMP_LW}/>
    <path d="M19.6 19.8h8.8v12.4h-8.8z" fill="none" stroke="${c}" stroke-width="2.2" ${STAMP_LW}/>
    <path d="M24 22.4c2.2 2.4 2.3 4.9 0 7-2.3-2.1-2.2-4.6 0-7z" fill="${c}" fill-opacity="${Math.max(f, 0.5)}" stroke="${c}" stroke-width="1.2" ${STAMP_LW}/>
    <path d="M17.6 32.2h12.8v3.4H17.6z" fill="${c}" fill-opacity="${f}" stroke="${c}" stroke-width="1.8" ${STAMP_LW}/>`,
};
// the ring as a stamp leaves it, with gaps where the ink ran short: each dash list is even (an odd one repeats
// with dashes and gaps swapped) and adds up to its ring, so the gaps are only these; `at` turns them round
const stampRing = (c, w, r, dash, at) => `<circle cx="24" cy="24" r="${r}" fill="none" stroke="${c}" stroke-width="${w}" stroke-dasharray="${dash}" stroke-dashoffset="${at}"/>`;
const stamp = (motif, ink, tilt, at) => (earned) => {
  const c = earned ? ink : '#8c9aa8', f = earned ? 1 : 0.4;
  const paper = earned ? '<circle cx="24" cy="24" r="18.6" fill="rgba(255,248,231,0.94)"/>' : '';
  const ghost = earned ? `<g opacity=".22" transform="translate(.9 .7)">${stampRing(c, 2.6, 19.6, 'none', 0)}</g>` : '';
  return `${paper}<g transform="rotate(${tilt} 24 24)" opacity="${earned ? 0.95 : 0.6}">${ghost}
    ${stampRing(c, 2.6, 19.6, '34 2.2 41 1.6 26 3.4 13 2.9', at)}${stampRing(c, 1.2, 17, '58 2.6 44 2.2', at * 1.7)}
    ${MOTIFS[motif](c, f)}</g>`;
};
export const HONOUR_ART = {
  anchor: stamp('anchor', '#2b5f9e', -7, 6),
  book: stamp('book', '#7a4a1e', 5, 40),
  sail: stamp('sail', '#c0392b', -4, 77),
  boot: stamp('boot', '#3f7a3a', 6, 21),
  helmet: stamp('helmet', '#a8551f', -5, 33),
  tail: stamp('tail', '#1f7f86', -6, 58),
  lantern: stamp('lantern', '#b07a12', 4, 95),
  compass: stamp('compass', '#6a4a9c', 7, 70),
};
export const HONOUR_BLANK = '<circle cx="24" cy="24" r="20" fill="none" stroke="#8c9aa8" stroke-width="2.5" stroke-dasharray="5 4" opacity=".6"/>';
