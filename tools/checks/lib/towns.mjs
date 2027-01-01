// The towns that can be walked, in either sea, for the groups that hold them all to the same (townwalk,
// townnear, townplay, townfolk, benches, far, festival): `walkableNames()` is WALKABLE as towns.js has it (read from its
// source: it draws), `walkedTowns(world)` each of them as { name, I, far, house, label }: a home port once, and the
// far harbour as it is with nothing of its hill's house paid for and with all of it (`house`), its two outermost looks.
import { join } from 'node:path';
import { SRC, load, source } from './source.mjs';
import { realWorld } from './world.mjs';

/** The names in WALKABLE, or null when it isn't a plain list. */
export function walkableNames() {
  const m = source[join(SRC, 'towns.js')].match(/^export const WALKABLE = new Set\(\[([^\]]*)\]\);$/m);
  return m && [...m[1].matchAll(/'([^']+)'/g)].map((x) => x[1]);
}

/** What the sea's camp comes to at most at any look on foot, its near kit's draws in it (they are one batch), as `cost` in sea-camp.js and camp-art.js counts it (the gallery's note has it, with 3 draws of people: `show=street&port=New Saltmarsh`): Node can't draw it, so a camp that grows has its new numbers put here. */
export const CAMP_SEA = { calls: 8, triangles: 23800, low: 22400 };

let sea = null;
/** The far sea, as the game builds it. */
export async function farSea() {
  const { World } = await realWorld(), { FAR } = await load('config.js');
  return (sea ||= new World(FAR.seed, 'far'));
}

/** Every town that can be walked. `looks`: the shares of the house on the hill to lay the far harbour with. */
export async function walkedTowns(world, looks = [0, 3]) {
  const far = await farSea(), names = walkableNames() || [], home = world.ports.filter((I) => names.includes(I.name)).map((I) => ({ name: I.name, I, far: false, label: I.name }));
  const out = far.ports.filter((I) => names.includes(I.name)).flatMap((I) => (I === far.harbour ? looks : [0]).map((house) => ({ name: I.name, I: { ...I, house }, far: true, house, label: `${I.name}${house ? `, ${house} shares paid` : ''}` })));
  return [...home, ...out];
}
