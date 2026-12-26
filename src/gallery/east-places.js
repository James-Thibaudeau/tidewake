// Close looks at a town of the eastern kit, for the gallery's `town` subject (`at`): what only that
// kit has (its hall and inn, a wall with a pine over it, a skiff, a paper screen, the eaves and ridges
// of its roofs), and what one village has: Warmwell's small pools along the beach. subjects.js puts
// them in with the places every town has.
import { islandHeight } from '../island-forms.js';

/** The places every eastern town has, and those one of them does. */
export const EAST_PLACES = ['hall', 'inn', 'houses', 'homes', 'store', 'shore', 'wall', 'skiff', 'lantern', 'screen', 'eaves', 'ridge', 'pool'];

/** Where to look from for each, in town T on island I: { at: spot }. */
export function eastPlaces(I, T) {
  const H = (x, z) => islandHeight(I, I.x + x, I.z + z), ahead = T.ahead;
  const lot = (kind, y, span, turn, pitch) => { const L = T.lots.find((K) => K.kind === kind) || T.lots[0]; return { x: L.x, y: L.floor + y, z: L.z, span, yaw: L.yaw + turn, pitch }; };
  // (the one with the most room round it)
  const room = (B) => Math.min(...T.lots.map((L) => Math.hypot(L.x - B.x, L.z - B.z) - Math.max(L.hw, L.hd)));
  const thing = (kind, y, span, turn, pitch) => { const B = T.things.filter((K) => K.kind === kind).sort((a, b) => room(b) - room(a))[0]; return B && { x: B.x, y: (B.y ?? H(B.x, B.z)) + y, z: B.z, span, yaw: B.yaw + turn, pitch }; };
  const height = (kind) => T.spec.kit.templates[kind].size[2], S = T.at(T.spec.quay[1] + 11, 5);
  const spots = {
    hall: lot('church', 4, 22, 0.5, 0.12), inn: lot('tavern', 3.4, 18, 0.5, 0.12), houses: lot('house', 3.4, 22, 0.5, 0.2), homes: lot('cottage', 2.2, 16, 0.3, 0.55), store: lot('warehouse', 3.2, 16, 0.55, 0.12),
    shore: { x: S.x, y: H(S.x, S.z) + 1.5, z: S.z, span: 34, yaw: ahead + 0.35, pitch: 0.28 },
    wall: thing('pineWall', 1.4, 10, 0.2, 0.75), lantern: thing('stoneLantern', 1.2, 5, 0.3, 0.2), skiff: thing('skiff', 0.6, 9, 0.8, 0.35), pool: thing('hotPool', 0.6, 9, 0.4, 0.4), screen: lot('tavern', 1.8, 8, 0.25, 0.02),
    eaves: lot('church', height('church') * 0.62, 12, 0.75, -0.05), ridge: lot('cottage', height('cottage') - 0.9, 7, 0.6, 0.3),
  };
  return Object.fromEntries(Object.entries(spots).filter(([, v]) => v));
}
