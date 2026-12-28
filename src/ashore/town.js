// A port's town on foot (Phase 22.2 and 22.3, docs/shipped-plans.md, "Phase 22: A walk round the harbour").
// The level is ashore/town-level.js's, the one the townwalk check walks, laid on the island and its paving
// as the sea draws them, so your feet, the furniture and the stones agree. What you see is the sea's own
// drawing of the island, lent to the level's scene while you walk (towns.js: the town, its pier, the slipway,
// the trees, every island in sight and your ship at the pier), so nothing is built twice and the port screen
// is as quick as ever. What this file adds, and takes away again when you go aboard:
//   the near kit    doors' frames, signs, benches, washing, and the ground with a texture in place of the
//                   sea's flat one (town-near.js, drawn by ashore/town-art.js), where the town's style has one
//                   With it the way up, which the sea never had to draw (town-near-way.js): the stair, its rails, the bench,
//                   and the keepsake beside it until it is yours (town-bench.js)
// New Saltmarsh, the refugees' camp (Phase 26.3), is walked the same way on a level of its own (ashore/camp-level.js), at the look the
// sea has drawn. It has no paving to take the heights of: you walk on the island. Its near kit is campNear, below.
import * as THREE from 'three';
import { drawnHeight } from '../island-forms.js';
import { laidTop } from '../town-shapes.js';
import { buildTownLevel } from './town-level.js';
import { buildCampLevel } from './camp-level.js';
import { buildTownNear } from './town-art.js';
import { TOWN_TEXT } from '../town-text.js';

/**
 * What of the camp only shows up close (Phase 26.2): `buildCampNear` of ashore/camp-art.js, called as buildTownNear is, `sea` being
 * sea-camp.js's buildCamp. Until that is there, none: the camp is walked as the sea draws it, with no stair to be seen on the scaffolding.
 */
const campNear = null;

/**
 * Island I's town as a level to walk (null where it has none). `lent` is what towns.js lends it from the
 * sea: { holder (a group to draw, the sea's islands and your ship in it, set so the island's middle is the
 * level's), town (the sea's own drawing of the town: sea-town.js's, or sea-camp.js's), layout (what it was laid out from),
 * giveBack() }; `parcel`: the colour of the cloth the keepsake by the bench is done up in, until it is yours; `low`: drawn for Low. Besides town-level.js's level: `group`, `port` (the island: ashore.js knows a town by it),
 * `near` (the near kit as built, or null), the sea's own shallows (`shoal` with no radius: the shore map),
 * the prompt aboard, and dispose().
 */
export function buildTownWalk(I, { lent, parcel = null, low = false }) {
  const sea = lent.town, ground = drawnHeight(I);
  const L = sea && (I.camp ? buildCampLevel(I, { stage: lent.layout.stage, ground }) : buildTownLevel(I, { ground, paved: laidTop(sea.mesh.ground), layout: lent.layout }));
  if (!L) { lent.giveBack(); return null; }
  const group = new THREE.Group();
  group.name = 'town-walk';
  group.add(lent.holder);
  const near = I.camp ? campNear?.({ level: L, sea, low, parcel }) ?? null : buildTownNear({ level: L, sea, parcel });
  if (near) { group.add(near.group); near.show(true); }
  return {
    ...(near?.level || L), group, port: I, near,
    shoal: { x: 0, z: 0, r: 0, fade: 1 },
    exit: { ...L.exit, prompt: TOWN_TEXT.aboard },
    dispose() { near?.dispose(); lent.giveBack(); },
  };
}
