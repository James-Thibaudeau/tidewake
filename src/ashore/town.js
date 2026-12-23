// A port's town on foot (Phase 22.2 and 22.3, docs/feature-plan.md, "Phase 22: A walk round the harbour").
// The level is ashore/town-level.js's, the one the townwalk check walks, laid on the island and its paving
// as the sea draws them, so your feet, the furniture and the stones agree. What you see is the sea's own
// drawing of the island, lent to the level's scene while you walk (towns.js: the town, its pier, the slipway,
// the trees, every island in sight and your ship at the pier), so nothing is built twice and the port screen
// is as quick as ever. What this file adds, and takes away again when you go aboard:
//   the near kit    doors' frames, signs, benches, washing, and the ground with a texture in place of the
//                   sea's flat one (town-near.js, drawn by ashore/town-art.js), where the town's style has one
//   the way up      what the sea never had to draw (town-ways.js: the stair round the clock tower, its gallery
//                   and rails, the bench at the top), from the way's own colliders. Rails are drawn waist
//                   high: their colliders are taller so nobody hops one. A kit's `rail` says how: posts and
//                   bars, or 'wall', a low whitewashed wall (the southern towns').
import * as THREE from 'three';
import { propMaterial, thinOutline, part, merge } from '../props.js';
import { WOOD } from '../town-bits.js';
import { drawnHeight } from '../island-forms.js';
import { laidTop } from '../town-shapes.js';
import { nearKit } from '../town-near.js';
import { buildTownLevel } from './town-level.js';
import { buildTownNear } from './town-art.js';
import { TOWN_TEXT } from '../town-text.js';

// how a rail is drawn: its posts this far apart at most, its top bar this high over the walk
const RAIL = { gap: 1.2, high: 1.0, post: 0.09, bar: 0.08, wall: 0.8, thick: 0.17 };

/** An oriented box collider as { x, y, z, hx, hy, hz, rot } (the way up's colliders are all oboxes). */
const boxOf = (c) => (c.type === 'obox' ? { x: c.c[0], y: c.c[1], z: c.c[2], hx: c.h[0], hy: c.h[1], hz: c.h[2], rot: c.rot } : null);

/** A rail along box b: posts and a top bar and a middle one, standing on its foot (the walk's top). */
function railParts(unit, b, color, out) {
  const along = b.hx >= b.hz, len = 2 * Math.max(b.hx, b.hz), foot = b.y - b.hy;
  // (the box's long side, in the island's space: an obox turns its x to (cos, -sin) and its z to (sin, cos))
  const ux = along ? Math.cos(b.rot) : Math.sin(b.rot), uz = along ? -Math.sin(b.rot) : Math.cos(b.rot);
  const n = Math.max(1, Math.ceil(len / RAIL.gap));
  for (let i = 0; i <= n; i++) {
    const s = -len / 2 + (len * i) / n;
    out.push(part(unit, color, { x: b.x + ux * s, y: foot + RAIL.high / 2, z: b.z + uz * s, sx: RAIL.post, sy: RAIL.high, sz: RAIL.post, ry: b.rot }));
  }
  for (const [y, t] of [[RAIL.high, RAIL.bar], [RAIL.high * 0.5, RAIL.bar * 0.7]]) {
    out.push(part(unit, color, { x: b.x, y: foot + y, z: b.z, sx: along ? len : t, sy: t, sz: along ? t : len, ry: b.rot }));
  }
}

/**
 * Town T's way up as one batch: its treads, landings and gallery in stone, the bench in timber, the rails.
 * What the sea has drawn already (`drawn`: Lanternfall's lantern stair) is left out.
 */
export function wayGeometry(way, T) {
  const colors = T.spec.colors, timber = colors.timber || WOOD, kit = nearKit(T), walls = kit?.rail === 'wall';
  const unit = new THREE.BoxGeometry(1, 1, 1), out = [];
  for (const c of way.colliders) {
    const b = boxOf(c);
    if (!b || c.drawn) continue;
    if (c.tag === 'rail' && walls) {
      const along = b.hx >= b.hz, foot = b.y - b.hy;
      out.push(part(unit, colors.white, { x: b.x, y: foot + RAIL.wall / 2 - 0.05, z: b.z, sx: along ? 2 * b.hx : RAIL.thick, sy: RAIL.wall + 0.1, sz: along ? RAIL.thick : 2 * b.hz, ry: b.rot }));
      continue;
    }
    if (c.tag === 'rail') { railParts(unit, b, timber, out); continue; }
    if (c.tag === 'wood' && walls) {
      // (the bench at the top, as the ones in the streets: whitewashed, a slab of tiles on it)
      out.push(part(unit, colors.white, { x: b.x, y: b.y - 0.04, z: b.z, sx: 2 * b.hx, sy: 2 * b.hy - 0.08, sz: 2 * b.hz, ry: b.rot }), part(unit, kit.colors.tile, { x: b.x, y: b.y + b.hy - 0.03, z: b.z, sx: 2 * b.hx + 0.1, sy: 0.08, sz: 2 * b.hz + 0.08, ry: b.rot }));
      continue;
    }
    out.push(part(unit, c.tag === 'wood' ? timber : colors.stone, { x: b.x, y: b.y, z: b.z, sx: 2 * b.hx, sy: 2 * b.hy, sz: 2 * b.hz, ry: b.rot }));
  }
  unit.dispose();
  return out.length ? merge(out) : null;
}

/**
 * Island I's town as a level to walk (null where it has none). `lent` is what towns.js lends it from the
 * sea: { holder (a group to draw, the sea's islands and your ship in it, set so the island's middle is the
 * level's), town (the sea's own drawing of the town: sea-town.js's), layout (what it was laid out from),
 * giveBack() }. Besides town-level.js's level: `group`, `port` (the island: ashore.js knows a town by it),
 * `near` (the near kit as built, or null), the sea's own shallows (`shoal` with no radius: the shore map),
 * the prompt aboard, and dispose().
 */
export function buildTownWalk(I, { lent }) {
  const sea = lent.town, L = sea && buildTownLevel(I, { ground: drawnHeight(I), paved: laidTop(sea.mesh.ground), layout: lent.layout });
  if (!L) { lent.giveBack(); return null; }
  const group = new THREE.Group();
  group.name = 'town-walk';
  group.add(lent.holder);
  const near = buildTownNear({ level: L, sea });
  if (near) { group.add(near.group); near.show(true); }
  const geo = wayGeometry(L.way, L.town);
  const ink = geo && new THREE.Mesh(geo, thinOutline);
  if (geo) group.add(new THREE.Mesh(geo, propMaterial), ink);
  return {
    ...(near?.level || L), group, port: I, near,
    shoal: { x: 0, z: 0, r: 0, fade: 1 },
    exit: { ...L.exit, prompt: TOWN_TEXT.aboard },
    dispose() { near?.dispose(); geo?.dispose(); ink?.geometry.dispose(); lent.giveBack(); },   // (the ink has a copy of its own once drawn: toon.js)
  };
}
