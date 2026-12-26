// The gallery's ports, of both seas: the far sea's World, built the first time a subject asks for
// it, and a port by its name in whichever sea it lies (town, street and trial subjects).
import { FAR } from '../config.js';
import { World } from '../world.js';

let far = null;
/** The far sea, as the game builds it. */
export const farSea = () => (far ||= new World(FAR.seed, 'far'));

/** The port called `name` and the world it is in: { W, I }, or null. `home`: the home sea's World. */
export function findPort(name, home) {
  const of = (W) => { const I = W.ports.find((K) => K.name.toLowerCase() === name.toLowerCase()); return I ? { W, I } : null; };
  return of(home) || of(farSea());
}
/** Every port's name, both seas'. */
export const portNames = (home) => [...home.ports, ...farSea().ports].map((K) => K.name);
