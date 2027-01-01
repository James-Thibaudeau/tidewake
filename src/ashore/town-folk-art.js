// How a town's people are drawn (Phase 22.4): the keepers, the townsfolk, Grandma and whoever else is in, all of
// them in three draws, whatever their number. Who they are is town-people.js, how they move town-crowd.js.
//   the figures   one skinned batch: each a small person of the eruption's pieces (eruption-folk-art.js), with
//                 what is their own on top (an apron, a beard, a shawl, a hat, what they hold), on eight bones
//                 set by hand each frame. Every figure is in it twice, fine and plain; which one is drawn goes by
//                 how near they are (the index is written again as they change places), as FIGURE says
//   their ink     the nearest of them again, pushed out (toon.js's outline)
//   the goat      the rescued one (sea-castaway.js's buildGoat), on the same bones: her forelegs hang from the arms',
//                 her tail from the hem's, and she carries no lantern
//   the bull      Brightwater's, in its ring: the same bones as the goat's, and a pose shared with hers
//   the soft lot  a shadow under each, and after dark their lantern's pool of light on the ground and its glow
//   const art = new TownFolk(crowd.list, { low }); group.add(art.group);
//   art.update(eye, t, ground)    each frame, after the crowd's: eye is the camera's place
//   art.cost                      what it comes to, by count (as peopleCost says it may)
import * as THREE from 'three';
import { part, mergeParts, made } from '../outfits.js';
import { toonMaterial, toonGradient, outlineMaterial, outlineNormals } from '../toon.js';
import { pieces, HIP, HIP_X, SHOULDER, SHOULDER_X } from '../eruption-folk-art.js';
import { FIGURE } from '../town-people.js';
import { Bones, drawnBy } from '../joined.js';
import { damp, smoothstep } from '../util.js';

const W = '#ffffff';                       // tinted as the look says
const Q = { fine: 0.72, plain: 0.4 };      // how round: pieces(q)
const BODY = 0, HEAD = 1, ARM_L = 2, ARM_R = 3, LEG_L = 4, LEG_R = 5, HEM = 6, LAMP = 7, BONES = 8;
const NECK = 1.47, HAND = -0.6, SEAT = 0.1;   // (SEAT: how far over a log the hips of whoever sits on it are)
const GLASS = '#ffd98a';
// what the things they hold are made of (render/surfaces.js); the lantern's glass is a light, and stays plain
const spar = (hex) => made('spar', hex), iron = (hex) => made('iron', hex), brass = (hex) => made('brass', hex);
// the goat's colours (sea-castaway.js's), and where her neck and her legs are jointed: [y, z]
const GOAT = { white: '#f3efe6', shade: '#d9d2c4', horn: made('shell', '#8d7a62'), hoof: made('shell', '#3b3430'), neck: [0.76, 0.38], hip: [0.52, 0.27], wide: 0.13, tail: [0.76, -0.41] };
// …and the bull's
const BULL = { coat: '#5a3a30', dark: '#3a2622', muzzle: '#c79a84', horn: made('shell', '#efe3c8'), hoof: made('shell', '#2a2220'), neck: [1.14, 0.62], hip: [0.74, 0.5], wide: 0.25, tail: [1.2, -0.86] };
const BEASTS = { goat: GOAT, bull: BULL }, beastOf = (L) => (L.goat ? 'goat' : L.bull ? 'bull' : null);
const CAPE = 0.95;                         // how far forward the arm that holds the cape is raised (CARRY's): the cape hangs straight from it

// ------------------------------------------------------------------ what is their own
/** The extra pieces, in figure space as eruption-folk-art.js's are (what is held hangs from the shoulder, its hand at HAND). */
function extras(q) {
  const fine = q >= 0.5, n = (k, least) => Math.max(least, Math.round(k * q));
  const cyl = (a, b, h, k = 10, open = false, from = 0, arc = Math.PI * 2) => new THREE.CylinderGeometry(a, b, h, n(k, 4), 1, open, from, arc);
  const ball = (r, w = 8, h = 6) => new THREE.SphereGeometry(r, n(w, 4), n(h, 3));
  const box = (x, y, z) => new THREE.BoxGeometry(x, y, z);
  const cap = (r) => new THREE.SphereGeometry(r, n(12, 6), n(6, 3), 0, Math.PI * 2, 0, Math.PI * 0.5);
  // (a sheet round the front of the body, `arc` either side of straight ahead)
  const wrap = (top, foot, h, arc) => cyl(top, foot, h, 9, true, -arc, arc * 2);
  // (where something `y` over the hand and `z` ahead of it is, in the space of the arm that holds the cape out)
  const hung = (y, z) => ({ y: HAND + y * Math.cos(CAPE) - z * Math.sin(CAPE), z: y * Math.sin(CAPE) + z * Math.cos(CAPE) });
  return {
    apron: [part(wrap(0.226, 0.254, 0.34, 0.6), W, { y: 1.12, z: 0.008, sz: 0.8 }), part(wrap(0.262, 0.3, 0.44, 1.15), W, { y: 0.74, z: 0.01, sz: 0.82 }), ...(fine ? [part(box(0.13, 0.09, 0.02), '#5a4030', { y: 0.76, z: 0.243, rx: -0.07 })] : [])],
    apronLong: [part(wrap(0.226, 0.254, 0.34, 0.6), W, { y: 1.12, z: 0.008, sz: 0.8 }), part(wrap(0.262, 0.395, 0.48, 0.95), W, { y: 0.66, z: 0.012, sz: 0.88 })],
    splashes: fine ? [['#e8413a', 0.05, 1.12], ['#3d6a8a', -0.06, 1.04], ['#f2c14e', 0.09, 0.8], ['#e8413a', -0.1, 0.7], ['#5a9a5a', 0.0, 0.64]].map(([c, x, y]) => part(box(0.045, 0.05, 0.02), c, { x, y, z: 0.2 + (1.2 - y) * 0.08, rz: x * 9 })) : [],
    beard: [part(ball(0.105, 9, 6), W, { y: 1.555, z: 0.07, sx: 1.05, sy: 0.95, sz: 0.75 }), ...(fine ? [1, -1].map((s) => part(box(0.055, 0.02, 0.02), W, { x: s * 0.03, y: 1.588, z: 0.147, rz: s * -0.3 })) : [])],
    brows: fine ? [1, -1].map((s) => part(box(0.05, 0.012, 0.015), W, { x: s * 0.055, y: 1.7, z: 0.133, rz: s * -0.12 })) : [],
    curls: [part(cap(0.168), W, { y: 1.63, z: -0.02, rx: -0.4 }), ...(fine ? [[0, 1.79, 0], [0.11, 1.73, 0.03], [-0.11, 1.73, 0.03], [0.13, 1.62, -0.06], [-0.13, 1.62, -0.06], [0, 1.68, -0.15], [0.05, 1.77, 0.07], [-0.06, 1.77, 0.07]] : [[0, 1.77, -0.02], [0.1, 1.68, -0.06], [-0.1, 1.68, -0.06]]).map(([x, y, z]) => part(ball(0.065, 6, 4), W, { x, y, z }))],
    tail: [part(cap(0.162), W, { y: 1.64, z: -0.012, rx: -0.3 }), part(ball(0.07, 7, 5), W, { y: 1.6, z: -0.2, sy: 1.9, rx: 0.35 })],
    cap: [part(cap(0.172), W, { y: 1.675, z: -0.01, sy: 0.8, rx: -0.12 }), part(cyl(0.12, 0.12, 0.022, 12), W, { y: 1.69, z: 0.12, sx: 1.05 })],
    straw: [part(cyl(0.31, 0.33, 0.025, 14), W, { y: 1.74 }), part(cyl(0.12, 0.158, 0.13, 12), W, { y: 1.81 }), ...(fine ? [part(cyl(0.16, 0.164, 0.035, 12), '#b5483c', { y: 1.77 })] : [])],
    tricorn: [part(new THREE.CylinderGeometry(0.33, 0.2, 0.09, 3), W, { y: 1.765 }), part(cap(0.155), W, { y: 1.76, sy: 0.9 })],
    shawl: [part(cyl(0.13, 0.345, 0.28, 12), W, { y: 1.35, sz: 0.82 }), ...(fine ? [part(new THREE.ConeGeometry(0.14, 0.24, 4), W, { y: 1.14, z: 0.2, rx: Math.PI, sz: 0.25 })] : [])],
    neck: [part(cyl(0.12, 0.15, 0.075, 10), W, { y: 1.465, sz: 0.9 }), ...(fine ? [part(box(0.07, 0.13, 0.03), W, { x: 0.04, y: 1.39, z: 0.165, rz: 0.2, rx: -0.15 })] : [])],
    // held, or worn for the trade
    hammer: [part(cyl(0.017, 0.017, 0.34, 6), spar('#a07040'), { y: HAND, z: 0.1, rx: Math.PI / 2 }), part(box(0.07, 0.15, 0.07), iron('#6d737b'), { y: HAND, z: 0.27 })],
    brush: [part(cyl(0.014, 0.014, 0.26, 6), spar('#c9a46a'), { y: HAND, z: 0.1, rx: Math.PI / 2 }), part(box(0.075, 0.03, 0.05), iron('#8a8f96'), { y: HAND, z: 0.235 }), part(box(0.075, 0.028, 0.08), '#e8413a', { y: HAND, z: 0.295 })],
    rope: [part(new THREE.TorusGeometry(0.15, 0.036, 4, 12), made('rope', '#cdb481'), { y: HAND - 0.13, ry: 0.25, sz: 1.5 })],
    stick: [part(cyl(0.019, 0.015, 0.8, 6), spar('#7a4e2c'), { y: HAND - 0.38, z: 0.1, rx: 0.22 }), part(box(0.035, 0.04, 0.12), spar('#7a4e2c'), { y: HAND + 0.02, z: 0.02 })],
    tape: [1, -1].map((s) => part(box(0.035, 0.46, 0.012), '#f2d25a', { x: s * 0.085, y: 1.23, z: 0.185, rx: -0.09 })),
    basket: [part(cyl(0.19, 0.13, 0.17, 10), made('rope', '#b98a4e'), { y: HAND - 0.26, z: 0.03, sx: 1.2, rx: 0.3 }), ...(fine ? [part(new THREE.TorusGeometry(0.17, 0.014, 3, 5, Math.PI), made('rope', '#8a6234'), { y: HAND - 0.18, z: 0.03, sy: 1.1 }), ...[['#d9a55a', -0.08, 0.0], ['#c8553a', 0.07, 0.05], ['#6f9a4a', 0.04, -0.07]].map(([c, x, z]) => part(ball(0.075, 5, 4), c, { x, y: HAND - 0.17, z: z + 0.03 }))] : [])],
    fish: [part(ball(0.07, 8, 5), made('hide', '#8fb0c4'), { y: HAND - 0.17, sy: 2.6, sz: 0.55 }), part(new THREE.ConeGeometry(0.075, 0.12, 4), made('hide', '#6d92a8'), { y: HAND + 0.03, rx: Math.PI, sz: 0.4 })],
    net: [part(new THREE.ConeGeometry(0.19, 0.62, n(9, 5), 1, true), '#6f8f7a', { y: HAND - 0.28, sz: 0.6 }), part(cyl(0.19, 0.19, 0.03, 9), spar('#c9b48a'), { y: HAND - 0.58, sz: 0.6 })],
    rake: [part(cyl(0.017, 0.017, 1.9, 6), spar('#a07040'), { y: HAND + 0.28, z: 0.16, rx: 0.38 }), part(box(0.46, 0.14, 0.03), made('wood', '#c9a46a'), { y: HAND + 1.16, z: 0.51, rx: 0.38 })],
    // the goat, standing where a figure does and facing the same way; her legs hang from their joints at 0
    goat: [part(ball(0.3, 13, 9), GOAT.white, { y: 0.64, sx: 0.8, sy: 0.92, sz: 1.5 }), part(ball(0.2, 9, 6), GOAT.white, { y: 0.71, z: 0.3, sx: 0.85, sz: 0.95 })],
    goatHead: [
      part(cyl(0.085, 0.125, 0.3, 8), GOAT.white, { y: GOAT.neck[0] + 0.08, z: GOAT.neck[1] + 0.03, rx: 0.35 }),
      part(ball(0.12, 10, 7), GOAT.white, { y: 1.0, z: 0.5, sx: 0.85, sy: 0.9, sz: 1.15 }), part(ball(0.082, 8, 5), GOAT.white, { y: 0.955, z: 0.62, sx: 0.85, sy: 0.85, sz: 1.15 }),
      part(new THREE.ConeGeometry(0.042, 0.17, n(6, 4)), GOAT.shade, { y: 0.825, z: 0.6, rx: Math.PI }),
      ...[1, -1].flatMap((s) => [
        part(new THREE.ConeGeometry(0.032, 0.17, n(6, 4)), GOAT.horn, { x: s * 0.05, y: 1.15, z: 0.44, rx: -0.45, rz: s * -0.12 }), part(new THREE.ConeGeometry(0.02, 0.14, n(6, 4)), GOAT.horn, { x: s * 0.068, y: 1.255, z: 0.36, rx: -1.15, rz: s * -0.12 }),
        part(ball(0.058, 7, 4), GOAT.shade, { x: s * 0.14, y: 1.0, z: 0.44, sx: 1.6, sy: 0.45, sz: 0.75, rz: s * -0.35 }),
      ]),
    ],
    goatFace: fine ? [...[1, -1].map((s) => part(ball(0.021, 7, 5), '#1a1420', { x: s * 0.083, y: 1.03, z: 0.575 })), part(ball(0.03, 7, 5), '#c99a92', { y: 0.97, z: 0.705, sx: 1.2, sy: 0.75, sz: 0.6 }), part(box(0.055, 0.01, 0.01), '#7a3a32', { y: 0.918, z: 0.7 })] : [],
    goatLeg: [part(cyl(0.05, 0.036, 0.46, 7), GOAT.shade, { y: -0.23 }), part(cyl(0.04, 0.05, 0.08, 7), GOAT.hoof, { y: -0.48 })],
    goatTail: [part(new THREE.ConeGeometry(0.05, 0.17, n(6, 4)), GOAT.white, { y: 0.07, z: -0.03, rx: -0.4 })],
    // the bull: a barrel on short legs, all shoulder, his horns out and up, a ring in his nose
    bull: [
      part(ball(0.47, 14, 10), BULL.coat, { y: 1.0, z: -0.16, sx: 0.88, sy: 0.92, sz: 1.6 }), part(ball(0.44, 12, 8), BULL.coat, { y: 1.14, z: 0.4, sx: 0.96, sy: 1.0, sz: 0.95 }),
      part(ball(0.37, 12, 8), BULL.coat, { y: 1.06, z: -0.62, sx: 0.98 }),
    ],
    bullHead: [
      part(cyl(0.23, 0.36, 0.46, 9), BULL.coat, { y: BULL.neck[0] + 0.02, z: BULL.neck[1] + 0.16, rx: 1.25 }),
      part(ball(0.23, 11, 8), BULL.coat, { y: 1.14, z: 1.06, sx: 0.95, sy: 0.95, sz: 1.1 }), part(ball(0.165, 10, 6), BULL.coat, { y: 1.02, z: 1.27, sy: 0.88, sz: 1.15 }),
      part(ball(0.15, 9, 5), BULL.muzzle, { y: 0.985, z: 1.38, sx: 1.05, sy: 0.75, sz: 0.8 }), part(ball(0.13, 7, 4), BULL.dark, { y: 1.35, z: 1.0, sx: 1.1, sy: 0.7 }),
      ...[1, -1].flatMap((s) => [
        part(cyl(0.045, 0.06, 0.22, 6), BULL.horn, { x: s * 0.27, y: 1.31, z: 1.02, rz: s * -1.3 }), part(new THREE.ConeGeometry(0.046, 0.27, n(6, 4)), BULL.horn, { x: s * 0.4, y: 1.45, z: 1.06, rx: 0.3, rz: s * -0.22 }),
        ...(fine ? [part(ball(0.075, 7, 4), BULL.dark, { x: s * 0.27, y: 1.19, z: 0.97, sx: 1.6, sy: 0.5, sz: 0.75, rz: s * -0.3 })] : []),
      ]),
    ],
    bullFace: fine ? [
      ...[1, -1].flatMap((s) => [part(ball(0.045, 7, 5), '#f7f1e6', { x: s * 0.158, y: 1.2, z: 1.215 }), part(ball(0.029, 6, 4), '#1a1420', { x: s * 0.176, y: 1.197, z: 1.243 }), part(ball(0.024, 6, 4), '#5a2f2a', { x: s * 0.06, y: 1.01, z: 1.492 })]),
      part(new THREE.TorusGeometry(0.052, 0.012, 4, 9), brass('#e8b23a'), { y: 0.93, z: 1.49 }),
    ] : [],
    bullLeg: [part(cyl(0.13, 0.08, 0.64, 7), BULL.coat, { y: -0.3 }), ...(fine ? [part(cyl(0.085, 0.1, 0.13, 7), BULL.hoof, { y: -0.675 })] : [])],
    bullTail: [part(cyl(0.028, 0.02, 0.56, 5), BULL.coat, { y: -0.26, z: -0.07, rx: 0.12 }), ...(fine ? [part(ball(0.06, 7, 4), BULL.dark, { y: -0.58, z: -0.11, sy: 1.8 })] : [])],
    // the matador's: a black hat with a bump each side, gold on the shoulders and down the front, and the cape: a red sheet spread on
    // a stick, held out ahead (turned back by as much as the arm is raised, so it hangs straight down)
    montera: [part(cap(0.168), W, { y: 1.7, z: -0.015, sy: 0.72, rx: -0.12 }), ...(fine ? [1, -1].map((s) => part(ball(0.066, 6, 4), W, { x: s * 0.15, y: 1.74, z: -0.015, sy: 0.85 })) : [])],
    braid: fine ? [1, -1].flatMap((s) => [part(ball(0.085, 6, 4), brass('#eab83c'), { x: s * SHOULDER_X, y: SHOULDER + 0.035, sy: 0.6 }), part(box(0.045, 0.36, 0.012), brass('#eab83c'), { x: s * 0.075, y: 1.22, z: 0.19, rx: -0.09 })]) : [],
    cape: [
      ...(fine ? [part(cyl(0.013, 0.013, 0.78, 5, true), spar('#a07040'), { ...hung(0, 0.34), rx: CAPE + Math.PI / 2 })] : []),
      part(cyl(0.5, 0.6, 0.8, 4, !fine, Math.PI / 4), '#d8302a', { ...hung(-0.4, 0.36), rx: CAPE, sx: 0.05 }),
      ...(fine ? [[-0.17, 0.05], [0.17, -0.05]].map(([z, x]) => part(cyl(0.03, 0.085, 0.78, 5, true), '#c02824', { x: x * 0.5, ...hung(-0.41, 0.36 + z), rx: CAPE - z * 0.12 })) : []),
    ],
    shovel: [part(cyl(0.017, 0.017, 1.3, 6), spar('#a07040'), { y: HAND - 0.02, z: 0.1, rx: 0.2 }), part(box(0.3, 0.36, 0.03), made('wood', '#8a6a4a'), { y: HAND - 0.78, z: -0.05, rx: 0.2 })],
    spyglass: [part(cyl(0.034, 0.03, 0.18, 7), brass('#c9a44a'), { y: HAND, z: 0.08, rx: Math.PI / 2 }), part(cyl(0.044, 0.038, 0.17, 7), made('leather', '#6b4a32'), { y: HAND, z: 0.25, rx: Math.PI / 2 })],
    oilcan: [part(cyl(0.1, 0.13, 0.24, 8), brass('#b08a3a'), { y: HAND - 0.24, z: 0.02 }), part(new THREE.ConeGeometry(0.1, 0.1, n(8, 4)), brass('#b08a3a'), { y: HAND - 0.07, z: 0.02 }), part(cyl(0.016, 0.022, 0.24, 5), brass('#8a6a2a'), { y: HAND - 0.12, z: 0.17, rx: 0.7 })],
    lionDog: [part(ball(0.1, 8, 6), '#c9603a', { y: HAND - 0.02, z: 0.06, sy: 1.1 }), part(ball(0.085, 8, 6), '#c9603a', { y: HAND + 0.13, z: 0.1 }), part(ball(0.05, 6, 4), '#9c4428', { y: HAND + 0.11, z: 0.18, sx: 1.2, sy: 0.7 }), ...(fine ? [part(ball(0.05, 6, 4), '#9c4428', { y: HAND + 0.18, z: 0.03, sx: 1.5 }), part(new THREE.ConeGeometry(0.04, 0.12, 5), '#9c4428', { y: HAND + 0.1, z: -0.06 })] : [])],
    knitting: [part(box(0.2, 0.26, 0.03), '#a8483e', { y: 1.06, z: 0.24, rx: -0.12 }), ...[1, -1].map((s) => part(cyl(0.008, 0.008, 0.3, 4), '#e6d2a4', { x: s * 0.07, y: 1.2, z: 0.26, rz: s * 0.8 }))],
    // the lantern, hung from its ring at 0
    lamp: [part(box(0.13, 0.025, 0.13), brass('#7a5426'), { y: -0.28 }), part(box(0.095, 0.14, 0.095), GLASS, { y: -0.2 }), part(new THREE.ConeGeometry(0.105, 0.07, 4), brass('#7a5426'), { y: -0.095, ry: Math.PI / 4 }), ...(fine ? [part(new THREE.TorusGeometry(0.045, 0.01, 3, 6), brass('#c9a44a'), { y: -0.04 })] : [])],
  };
}

const SMALL = ['hammer', 'brush', 'rope', 'stick', 'tape', 'fish', 'rake', 'spyglass', 'knitting'];   // not drawn from across a street
const shapes = new Map();   // q -> { name: { position, normal, color, surf (none: all of it plain), ink, count } }
/** Every piece at `q`, once: its points, and which way its ink is pushed. */
function shapesAt(q) {
  if (shapes.has(q)) return shapes.get(q);
  const out = {};
  for (const [name, parts] of Object.entries({ ...pieces(q), ...extras(q) })) {
    if (!parts.length) continue;
    const g = mergeParts(parts), A = g.attributes;
    out[name] = { position: A.position.array, normal: A.normal.array, color: A.color.array, surf: A.aSurf?.array, ink: outlineNormals(g), count: A.position.count };
    // (what is drawn on a face or a coat, not standing out from it, gets next to no ink of its own)
    const S = out[name], own = name === 'skin' || name === 'body', flat = name === 'brows' || name === 'splashes' || name.endsWith('Face');
    for (let i = 0; i < S.ink.length; i += 3) if (flat || (own && S.color[i] + S.color[i + 1] + S.color[i + 2] < 2.99)) for (let k = 0; k < 3; k++) S.ink[i + k] *= 0.01;
    g.dispose();
  }
  if (q < 0.5) for (const k of SMALL) delete out[k];
  shapes.set(q, out);
  return out;
}

const HAIR = { short: 'short', long: 'long', bun: 'bun', curls: 'curls', tail: 'tail' };
const HATS = { brim: 'hat', cap: 'cap', straw: 'straw', scarf: 'scarf', tricorn: 'tricorn', montera: 'montera' };

/** Look L as pieces: [name, bone, colour]. */
function piecesOf(L) {
  const A = beastOf(L);
  if (A) return [[A, BODY, W], [`${A}Head`, HEAD, W], [`${A}Face`, HEAD, W], ...[ARM_L, ARM_R, LEG_L, LEG_R].map((b) => [`${A}Leg`, b, W]), [`${A}Tail`, HEM, W]];
  const out = [['body', BODY, L.coat], ['skin', HEAD, L.skin], ['arm', ARM_L, L.coat], ['arm', ARM_R, L.coat], ['hand', ARM_L, L.skin], ['hand', ARM_R, L.skin], ['leg', LEG_L, L.legs], ['leg', LEG_R, L.legs], ['brows', HEAD, L.hairCol]];
  if (L.dress) out.push(['dress', HEM, L.hem || L.coat]);
  // (a headscarf covers the hair; under any other hat it is short, or hangs out behind)
  if (L.hat === 'scarf') out.push(['scarf', HEAD, L.hatCol]);
  else if (L.hair !== 'none') out.push([L.hat && L.hat !== 'none' && L.hair !== 'long' && L.hair !== 'tail' ? 'short' : HAIR[L.hair], HEAD, L.hairCol]);
  if (HATS[L.hat] && L.hat !== 'scarf') out.push([HATS[L.hat], HEAD, L.hatCol]);
  if (L.beard) out.push(['beard', HEAD, L.hairCol]);
  if (L.apron) out.push([L.dress ? 'apronLong' : 'apron', L.dress ? HEM : BODY, L.apron]);
  if (L.splashes) out.push(['splashes', BODY, W]);
  if (L.shawl) out.push(['shawl', BODY, L.shawl]);
  if (L.neck) out.push(['neck', BODY, L.neck]);
  if (L.braid) out.push(['braid', BODY, W]);
  if (L.pack) out.push(['pack', BODY, W]);
  if (L.hold) out.push([L.hold, L.hold === 'tape' || L.hold === 'knitting' ? BODY : ARM_R, W]);
  out.push(['lamp', LAMP, W]);
  return out;
}

// how the right arm carries each thing (forward, out), and whether it works at it a little
const CARRY = { cape: [-CAPE, 0.22, 0.13], hammer: [-0.95, 0.1, 0.25], brush: [-1.15, 0.12, 0.3], rope: [-0.35, 0.16, 0], stick: [-0.22, 0.14, 0], basket: [-0.3, 0.2, 0], fish: [-0.8, 0.12, 0.08], net: [-0.75, 0.1, 0.12], rake: [-0.42, 0.18, 0], shovel: [-0.5, 0.16, 0.12], spyglass: [-1.35, 0.1, 0.03], oilcan: [-0.2, 0.18, 0], knitting: [-0.95, -0.12, 0.08], lionDog: [-1.05, -0.14, 0.05] };

// ------------------------------------------------------------------ the soft lot
const softMaterial = () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
  blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  // aSoft: what it is (0 a shadow, 1 a pool of light, 2 a glow, which faces you) and how strong
  vertexShader: `attribute vec2 aSoft; varying vec2 vAt; varying vec2 vSoft;
    void main() {
      vAt = uv * 2.0 - 1.0; vSoft = aSoft;
      vec4 at = modelViewMatrix * instanceMatrix * vec4(aSoft.x > 1.5 ? vec3(0.0) : position, 1.0);
      if (aSoft.x > 1.5) { at.xy += vAt * length(instanceMatrix[0].xyz) * 0.5; at.z += 0.2; }   // (in front of the lantern itself)
      gl_Position = projectionMatrix * at;
    }`,
  fragmentShader: `varying vec2 vAt; varying vec2 vSoft;
    void main() {
      float d = length(vAt);
      if (d > 1.0 || vSoft.y < 0.004) discard;
      float k = vSoft.x < 0.5 ? smoothstep(1.0, 0.35, d) : pow(1.0 - d, vSoft.x < 1.5 ? 1.6 : 2.4);
      gl_FragColor = vSoft.x < 0.5 ? vec4(vec3(0.055, 0.1, 0.15) * k * vSoft.y, k * vSoft.y) : vec4(vec3(1.0, 0.68, 0.32) * k * vSoft.y, 0.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
});

const _m = new THREE.Matrix4(), _b = new THREE.Matrix4(), _r = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0), _n = new THREE.Vector3();
const NONE = new THREE.Matrix4().makeScale(0, 0, 0);

export class TownFolk {
  /** `people`: town-crowd.js's list. */
  constructor(people, { low = false } = {}) {
    this.people = people;
    this.low = low;
    this.group = new THREE.Group();
    this.group.name = 'townsfolk';
    this.t = 0; this.ranked = -1;
    this.build();
    this.soft = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), softMaterial(), Math.max(1, people.length * 3));
    this.softs = new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, people.length * 3) * 2), 2);
    this.soft.geometry.setAttribute('aSoft', this.softs);
    this.soft.frustumCulled = false; this.soft.userData.noCast = true; this.soft.renderOrder = 1; this.soft.count = 0;
    this.group.add(this.soft);
  }

  build() {
    const P = this.people, lists = [];
    let n = 0;
    this.spans = P.map((p, i) => {
      const own = piecesOf(p.look), span = {};
      for (const [kind, q] of Object.entries(Q)) {
        const S = shapesAt(q), from = n;
        for (const [name, bone, tint] of own) if (S[name]) { lists.push([S[name], i * BONES + bone, tint]); n += S[name].count; }
        span[kind] = [from, n - from];
        if ((n - from) / 3 > FIGURE[kind]) console.warn(`town-folk-art.js: the ${p.id} is ${(n - from) / 3} triangles ${kind}, over FIGURE's ${FIGURE[kind]} (town-people.js)`);
      }
      return span;
    });
    const pos = new Float32Array(n * 3), nrm = new Float32Array(n * 3), col = new Float32Array(n * 3), ink = new Float32Array(n * 3), surf = new Float32Array(n), idx = new Uint16Array(n * 4), wgt = new Float32Array(n * 4), c = new THREE.Color();
    let o = 0;
    for (const [S, bone, tint] of lists) {
      pos.set(S.position, o * 3); nrm.set(S.normal, o * 3); ink.set(S.ink, o * 3); col.set(S.color, o * 3); if (S.surf) surf.set(S.surf, o);
      c.set(tint);
      // (what is white takes the look's colour; a buckle or a button keeps its own; the lantern's glass is far brighter than white, since it is only out in the dark: it blooms)
      for (let i = o * 3; i < (o + S.count) * 3; i += 3) if (col[i] > 0.999 && col[i + 1] > 0.999 && col[i + 2] > 0.999) { col[i] = c.r; col[i + 1] = c.g; col[i + 2] = c.b; }
      for (let i = o; i < o + S.count; i++) { idx[i * 4] = bone; wgt[i * 4] = 1; }
      o += S.count;
    }
    c.set(GLASS);
    for (let i = 0; i < col.length; i += 3) if (Math.abs(col[i] - c.r) + Math.abs(col[i + 1] - c.g) + Math.abs(col[i + 2] - c.b) < 1e-4) { col[i] *= 16; col[i + 1] *= 14; col[i + 2] *= 10; }
    const attr = { position: [pos, 3], normal: [nrm, 3], color: [col, 3], aSurf: [surf, 1], skinIndex: [idx, 4], skinWeight: [wgt, 4] };
    const geo = new THREE.BufferGeometry(), inkGeo = new THREE.BufferGeometry();
    for (const [k, [a, size]] of Object.entries(attr)) { const A = new THREE.BufferAttribute(a, size); geo.setAttribute(k, A); if (k !== 'color' && k !== 'aSurf') inkGeo.setAttribute(k, A); }
    inkGeo.setAttribute('outlineNormal', new THREE.BufferAttribute(ink, 3));
    for (const g of [geo, inkGeo]) { g.setIndex(new THREE.BufferAttribute(new Uint32Array(Math.max(3, n)), 1).setUsage(THREE.DynamicDrawUsage)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4); }
    this.bones = Array.from({ length: P.length * BONES }, () => { const b = new THREE.Bone(); b.matrixAutoUpdate = b.matrixWorldAutoUpdate = false; return b; });
    this.skeleton = new Bones(this.bones);   // (sent before the picture is begun: joined.js)
    const mat = toonMaterial({ vertexColors: true, gradientMap: toonGradient() }), inkMat = outlineMaterial(0.016, 0x1a1420);
    // (its shape has its ink's directions, and its bones, already: no copy is wanted)
    inkMat.onBeforeRender = () => {}; delete inkMat.userData.outline;
    this.mesh = new THREE.SkinnedMesh(geo, mat);
    this.ink = new THREE.SkinnedMesh(inkGeo, inkMat);
    for (const m of [this.mesh, this.ink]) { m.bind(this.skeleton, new THREE.Matrix4()); m.frustumCulled = false; m.boundingSphere = geo.boundingSphere; this.group.add(m); }
    this.mesh.onBeforeRender = drawnBy;
    this.mesh.castShadow = !this.low; this.mesh.receiveShadow = true;
  }

  /** Who is drawn fine, who plain, who inked: by how near they are to `eye`. Nobody who is in. */
  rank(eye) {
    const R = this.low ? FIGURE.low : FIGURE.high, near = this.people.map((P, i) => ({ i, d: P.now.out ? Math.hypot(P.now.x - eye.x, P.now.y - eye.y, P.now.z - eye.z) : Infinity }))
      .filter((K) => K.d < Infinity).sort((a, b) => a.d - b.d);
    const key = near.map((K, r) => (r < R.near ? 'f' : r < R.near + R.mid ? 'm' : 'p') + K.i).sort().join();
    this.shown = near.length;
    if (key === this.key) return;
    this.key = key;
    const A = this.mesh.geometry.index, B = this.ink.geometry.index;
    let a = 0, b = 0;
    near.forEach((K, r) => {
      const [from, n] = this.spans[K.i][r < R.near ? 'fine' : 'plain'];
      for (let v = from; v < from + n; v++) A.array[a++] = v;
      if (r < R.near + R.mid) for (let v = from; v < from + n; v++) B.array[b++] = v;
    });
    A.needsUpdate = B.needsUpdate = true;
    this.mesh.geometry.setDrawRange(0, a);
    this.ink.geometry.setDrawRange(0, b);
    this.ink.visible = b > 0;
  }

  /** What it comes to now, by count. */
  get cost() { return { calls: 2 + (this.ink.visible ? 1 : 0), triangles: (this.mesh.geometry.drawRange.count + (this.ink.visible ? this.ink.geometry.drawRange.count : 0)) / 3 + this.soft.count * 2 }; }

  /** Everybody as the crowd has them. `ground(x, z)`: the level's, for what lies on it. */
  update(eye, t, ground) {
    if (t - this.ranked > 0.25 || t < this.ranked) { this.ranked = t; this.rank(eye); }
    let k = 0;
    const light = this.low ? 0.45 : 1;   // (Low has no grading to hold a bright patch in)
    const lay = (kind, power, size, x, y, z, flat) => {
      if (power < 0.01) return;
      if (flat) { const e = size * 0.25; _n.set(ground(x - e, z) - ground(x + e, z), 2 * e, ground(x, z - e) - ground(x, z + e)).normalize(); if (_n.y < 0.8) _n.copy(_up); _q.setFromUnitVectors(_up, _n); } else _q.identity();
      this.soft.setMatrixAt(k, _m.compose(_v.set(x, y, z), _q, _s.setScalar(size)));
      this.softs.setXY(k++, kind, power);
    };
    this.ground = ground;
    this.people.forEach((P, i) => {
      const N = P.now;
      if (!N.out) return;
      const lamp = this.pose(P, i, t), s = P.look.size || 1, on = N.window || P.kind === 'sable' || P.kind === 'grandma' || !!P.perch;
      if (!N.window && !P.fixed) lay(0, 0.42, (P.look.bull ? 2.3 : P.look.goat ? 1.25 : 0.95) * s, N.x, N.y + 0.02, N.z, !on);
      if (N.lamp > 0.02 && !N.window && lamp) {
        const flick = 1 + Math.sin(t * 9 + i * 2.1) * 0.05 + Math.sin(t * 23 + i) * 0.03;
        lay(1, 0.3 * light * N.lamp * flick, 5.2, lamp.x, (on ? N.y : ground(lamp.x, lamp.z)) + 0.025, lamp.z, !on);
        lay(2, 0.75 * light * N.lamp * flick, 1.1, lamp.x, lamp.y, lamp.z, false);
      }
    });
    this.soft.count = k;
    this.soft.instanceMatrix.needsUpdate = true;
    this.softs.needsUpdate = true;
  }

  // a bone turned by (ax, ay, az) at its joint, hung from `from`; the piece's own space has the joint at `piv`
  joint(i, bone, from, x, y, z, ax, ay, az, piv = 0, scale = 1) {
    _r.makeRotationFromEuler(_e.set(ax, ay, az));
    if (scale !== 1) _r.scale(_s.setScalar(scale));
    _r.setPosition(x, y, z);
    const M = this.bones[i * BONES + bone].matrixWorld.multiplyMatrices(from, _r);
    if (piv) M.multiply(_b.makeTranslation(0, -piv, 0));
    return M;
  }

  /**
   * The goat's and the bull's: chewing, now and then down for another mouthful, unless you are near: then it looks at you.
   * (The bull only puts his head down so far, and paws the sand: it is all show.) No lantern.
   */
  poseBeast(P, i, t) {
    const N = P.now, bull = !!P.look.bull, G = BEASTS[beastOf(P.look)], step = Math.sin(N.stride) * N.go * 0.5, B = this.bones, at = i * BONES, root = this._root ||= new THREE.Matrix4();
    root.compose(_v.set(N.x, N.y + Math.abs(Math.cos(N.stride)) * 0.03 * N.go, N.z), _q.setFromEuler(_e.set(0, N.yaw, 0)), _s.setScalar(P.look.size || 1));
    B[at + BODY].matrixWorld.copy(root);
    const watched = P.held > 0 || (!bull && Math.abs(N.head) > 0.12), down = watched ? 0 : smoothstep(0.1, 0.5, Math.sin(t * 0.45 + i));
    P.graze = damp(P.graze ?? down, down, 3, Math.min(0.1, Math.max(0, t - (P.grazed ?? t)))); P.grazed = t;
    this.joint(i, HEAD, root, 0, G.neck[0], G.neck[1], P.graze * (bull ? 0.42 : 1.15) + Math.sin(t * 7) * (bull ? 0.012 : 0.03), N.head * (bull ? 0.6 : 0.9), Math.sin(t * 3.5) * 0.035, 0).multiply(_b.makeTranslation(0, -G.neck[0], -G.neck[1]));
    const paw = bull ? P.graze * Math.max(0, Math.sin(t * 4.5)) * 0.65 : 0;
    for (const [b, s, z, k] of [[ARM_L, 1, 1, 1], [ARM_R, -1, 1, -1], [LEG_L, 1, -1, -1], [LEG_R, -1, -1, 1]]) this.joint(i, b, root, s * G.wide, G.hip[0], z * G.hip[1], step * k - (b === ARM_R ? paw : 0), 0, 0);
    const flick = Math.max(0, Math.sin(t * 0.9 + 1)) ** 8;
    this.joint(i, HEM, root, 0, G.tail[0], G.tail[1], 0, 0, Math.sin(t * (bull ? 9 : 22)) * 0.5 * flick);
    B[at + LAMP].matrixWorld.copy(NONE);
    return null;
  }

  /** One figure's bones for this frame. Returns where its lantern hangs. */
  pose(P, i, t) {
    if (beastOf(P.look)) return this.poseBeast(P, i, t);
    const N = P.now, L = P.look, s = L.size || 1, go = N.go, step = Math.sin(N.stride) * go, own = i * 1.7, B = this.bones, at = i * BONES, talk = P.held > 0 ? 1 : 0;
    const bob = Math.abs(Math.cos(N.stride)) * 0.045 * go * s, root = this._root ||= new THREE.Matrix4(), body = this._body ||= new THREE.Matrix4();
    // (sitting on a log: their hips over its top, their legs out ahead of them down to the ground)
    const sit = N.sit || 0, rise = sit ? sit + SEAT - HIP * s : bob;
    root.compose(_v.set(N.x, N.y + rise, N.z), _q.setFromEuler(_e.set(0, N.yaw, step * 0.03)), _s.setScalar(s));
    // (at her window she leans out over the sill, on her arms)
    const lean = sit ? 0.1 : N.window ? 0.42 : (L.stoop || 0) + 0.03 * go, breath = Math.sin(t * 1.5 + own) * 0.012, joint = N.window ? 0.72 : HIP;
    body.multiplyMatrices(root, _r.makeRotationFromEuler(_e.set(lean + breath, 0, (1 - go) * Math.sin(t * 0.7 + own) * 0.018)).setPosition(0, joint, 0)).multiply(_b.makeTranslation(0, -joint, 0));
    B[at + BODY].matrixWorld.copy(body);
    const big = s < 0.75 ? 1.32 : 1.13, nod = talk * Math.sin(t * 6 + own) * 0.05;
    this.joint(i, HEAD, body, 0, NECK, 0, -lean * 0.8 + nod + Math.sin(t * 0.9 + own) * 0.02, N.head * 0.85, 0, NECK, big);
    // the arms: swinging with the walk; the right carrying something or waving, the left with the lantern after dark
    const carry = L.hold && CARRY[L.hold], lamp = N.lamp > 0.05 && !sit;   // (by a fire nobody needs one)
    let rx = carry ? carry[0] + Math.sin(t * 2.6 + own) * carry[2] * (1 - go) + step * 0.12 : step * 0.4, rz = -(carry ? carry[1] : 0.12);
    let lx = -step * 0.4 - talk * (0.55 + Math.sin(t * 5 + own) * 0.22), lz = 0.12 + talk * 0.12;
    if (lamp) { lx = -0.55 * N.lamp + step * 0.08; lz = 0.2; }
    if (N.wave > 0.01) { rx *= 1 - N.wave; rz = rz * (1 - N.wave) - N.wave * (2.5 + Math.sin(t * 9) * 0.32); }
    if (N.window) { rx = lx = -1.25; rz = 0.25; lz = -0.25; }
    this.joint(i, ARM_L, body, SHOULDER_X, SHOULDER, 0, lx, 0, lz);
    this.joint(i, ARM_R, body, -SHOULDER_X, SHOULDER, 0, rx, 0, rz);
    // (the lantern hangs straight down from the left hand, however the arm is)
    const hand = _v.set(0, HAND - 0.02, 0.02).applyMatrix4(B[at + ARM_L].matrixWorld), hx = hand.x, hy = hand.y, hz = hand.z;
    if (lamp && !N.window) B[at + LAMP].matrixWorld.compose(_v.set(hx, hy, hz), _q.setFromEuler(_e.set(Math.sin(t * 3 + own) * 0.08 * (0.3 + go), N.yaw, 0)), _s.setScalar(N.lamp * 0.9));
    else B[at + LAMP].matrixWorld.copy(NONE);
    if (N.window) { for (const b of [LEG_L, LEG_R, HEM]) B[at + b].matrixWorld.copy(NONE); return { x: hx, y: hy, z: hz }; }
    if (sit) {
      const reach = 0.72 * s, down = N.y + sit + SEAT - this.ground(N.x + Math.sin(N.yaw) * reach, N.z + Math.cos(N.yaw) * reach) - 0.07, out = -Math.acos(Math.max(0, Math.min(0.9, down / (HIP * s))));
      this.joint(i, LEG_L, root, HIP_X, HIP, 0, out, 0, 0.07);
      this.joint(i, LEG_R, root, -HIP_X, HIP, 0, out + 0.07, 0, -0.1);
      this.joint(i, HEM, root, 0, HIP, 0, out * 0.85, 0, 0, HIP);
      return null;
    }
    const swing = L.dress ? 0.3 : 0.5;
    this.joint(i, LEG_L, root, HIP_X, HIP, 0, step * swing, 0, 0.03);
    this.joint(i, LEG_R, root, -HIP_X, HIP, 0, -step * swing, 0, -0.03);
    B[at + HEM].matrixWorld.copy(root);
    return { x: hx, y: hy - 0.2, z: hz };
  }

  dispose() {
    for (const m of [this.mesh, this.ink, this.soft]) { m.geometry.dispose(); m.material.dispose(); }
    this.soft.dispose();
    this.skeleton.dispose();
  }
}
