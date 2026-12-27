// Boat building blocks: `part` for a ship, which knows what each piece is made of by the colour it is given
// (render/surfaces.js). Everything on a ship is cut from the few materials below, and a new colour goes in here:
// the `render` check asks.
import { part as plainPart } from '../explorer.js';
import { madeOf } from '../render/surface-geo.js';

export const MADE_OF = {
  brass: ['#ffcf4a', '#d9a441', '#c8743a', '#b8652e', '#9a5428', '#e8a060', '#f2b93a', '#e89a2a', '#d9a02e'], // gold, brass and copper
  iron: ['#2b2b33', '#3a2a1e', '#4a4f57', '#4a525c', '#3a3430', '#3c434c', '#5b6570', '#2f3946', '#4d5a6a', '#2b3644', '#dff3ff'],
  planed: ['#7a1f1f', '#f5efe0', '#1d8c8c', '#f3e7c9', '#0c2a40', '#2a120c', '#ffffff', '#e2e2e2'],                       // painted boards
  spar: ['#6e4a2c', '#5b3a1f', '#8b5a2b', '#4a2a1c', '#3b2214', '#5a3018', '#3a2014', '#4a2f1c', '#6e3b22', '#6e4522'],     // turned and varnished
  wood: ['#a77a48', '#a1733f', '#b0844f', '#9c6b3a', '#7a5432', '#6b4a2b'],
  rope: ['#5a4632', '#e9d7a8', '#b89a62', '#8a6a3a'],
  glass: ['#24507f', '#bfe6ff'],
  // carved and painted (the figureheads), a candle, lit windows, lamps: as plain as they were
  plain: ['#f4efe4', '#dcd3c0', '#e8a13a', '#1a1420', '#ffd88a', '#ffcf7a', '#f8f1dc', '#d4402e', '#2fa04a', '#5b2f22', '#b9502a',
    '#5d8fb8', '#e8eef2', '#8c6c48', '#6e5236', '#e4d2a8', '#3d8a6a', '#bfe0b0', '#e8b48a', '#b8432f', '#2f9a8a', '#5ac0b0', '#f0a0a8', '#4f8a46', '#ffd54a',
    '#f28cb8', '#fbf7ee', '#e0323a', '#d63c9a', '#f6d43a', '#6aa8e8', '#d6dc72', '#f8e0ee', '#b86ac2', '#9a52d0', '#f4f6ff', '#d9735a', '#f6b09a', '#fff2b8'],
};
const BY_COLOR = new Map(Object.entries(MADE_OF).flatMap(([name, list]) => list.map((c) => [c, name])));

/** As outfit-kit.js's `part`. `t.surf` names the surface where the colour says the wrong one, `t.along` the way its grain runs. */
export function part(geo, color, t = {}) {
  const g = plainPart(geo, color, t);
  return madeOf(g, t.surf || BY_COLOR.get(color) || 'plain', t.along);
}
