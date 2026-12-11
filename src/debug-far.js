// Debug part: tidewake.debug.far(at?), the far sea past the edge of the chart (Phase 24.2: far.js).
// His ship, launched and sailed with Grandma, with full lockers, in the far sea at a place; or the
// crossing's scene played from the home sea's edge; or the crossing home; or how it all stands.
// Installed by debug.js; nothing here runs unless it is called.
import { FAR, WORLD_HALF, DAY_LENGTH } from './config.js';
import { LAUNCHED, SAIL, canSwitch } from './restore-rules.js';
import { recordKey, nameable, nameOf, suggestNames, namedCount, inkedCells } from './far-rules.js';

export const FAR_HELP = `  far(at?)                 past the edge of the chart (far.js): his ship (launched and sailed with Grandma if she wasn't)
                           with full lockers, in the far sea: at 'edge' (the way in), 'cairn' (off his last cairn's island),
                           'harbour' (off Sable's harbour) or an island's number; 'cross' = the crossing's scene, from the home
                           sea's east edge (step(65) to watch it through); 'home' = the crossing home (step(65)); 'low' = a few
                           seconds of provisions left, out there; 'names' = every far island seen and named (its first
                           suggestion), the far page finished; 'blank' = the far page bare again (nothing seen, named
                           or inked); no argument = how it stands`;

const round = (n, p = 1) => Math.round(n * 10 ** p) / 10 ** p;

/** His ship ready to cross: launched, sailed with Grandma, chosen, and full lockers. */
function ready(g) {
  const R = g.state.restore;
  if (!canSwitch(R)) { R.open = true; R.have = false; R.stage = LAUNCHED; R.sail = SAIL.done; }
  if (R.ship !== 'his') g.launch.setShip('his');
  g.state.far.stores = FAR.stores.lockers;
}

/** At the helm, out of the title or the port. */
function atHelm(g) {
  if (g.mode === 'title') g.beginSailing();
  if (g.mode === 'docked') g.setSail();
  if (g.paused) g.setPaused(false);
}

/** How the far sea stands. */
function standing(g) {
  const F = g.far, R = g.state.far, b = g.boat.pos;
  return {
    sea: g.state.sea, live: F.live, mode: g.mode, crossing: F.crossing ? { to: F.crossing.to, why: F.crossing.why, t: round(F.crossing.t), at: F.crossing.at } : null,
    stores: round(R.stores, 3), storesSeconds: Math.round(R.stores * DAY_LENGTH), open: R.open, trips: R.trips, seen: R.seen.length, told: R.told,
    named: F.world ? namedCount(R, F.world).named : Object.keys(R.names).length, inked: inkedCells(F.mapBits()), finished: R.finished,
    ship: g.state.restore.ship, x: round(b.x), z: round(b.z), atEdge: !!g.boat.atEdge, half: g.seaWorld.half,
    day: g.state.day, dayT: round(g.state.dayT, 3),
  };
}

/** Where `at` is in the far sea: { x, z, heading }, in open water. */
function spot(g, at) {
  const W = g.far.farWorld(), In = FAR.wayIn;
  if (at === 'edge' || at == null) return { x: In.x, z: In.z, heading: In.heading };
  const I = at === 'cairn' ? W.cairn : at === 'harbour' ? W.harbour : W.islands[at];
  if (!I) throw new Error(`far(${JSON.stringify(at)})? Try 'edge', 'cairn', 'harbour', 'cross', 'home', 'low' or an island's number 0-${W.islands.length - 1}.`);
  // off its shore on the side facing the way in, bow to it
  for (let k = 0; k < 32; k++) {
    const a = Math.atan2(In.z - I.z, In.x - I.x) + (k % 2 ? -1 : 1) * Math.ceil(k / 2) * 0.2, d = I.bound + 120;
    const x = I.x + Math.cos(a) * d, z = I.z + Math.sin(a) * d;
    if (W.heightAt(x, z) > -2 || W.rockHit(x, z, 8)) continue;
    return { x, z, heading: Math.atan2(I.x - x, I.z - z), I };
  }
  throw new Error(`No open water off far island ${I.id}.`);
}

export function farDebug(g, at) {
  const F = g.far;
  if (at === undefined) return standing(g);
  if (at === 'home') {
    if (!F.out) throw new Error("Not in the far sea: far('edge') first.");
    atHelm(g);
    F.cross('home', 'turn');
    return standing(g);
  }
  if (at === 'names' || at === 'blank') {
    // the far page finished, or bare again (the edge counts as crossed either way, so the chart has the page)
    const W = F.farWorld(), R = g.state.far;
    R.open = true;
    if (at === 'blank') { R.seen = []; R.names = {}; R.map = null; R.finished = null; F.bits = null; } else {
      R.seen = W.islands.map((I) => recordKey('far', I));
      for (const I of W.islands) if (nameable(I, W) && !nameOf(R, I)) F.setName(I, suggestNames(I, F.usedNames())[0]);
    }
    g.ui.map.dirty = true;
    g.saveVoyage();
    return standing(g);
  }
  if (at === 'low') {
    if (!F.out) throw new Error("Not in the far sea: far('edge') first.");
    g.state.far.stores = 5 / DAY_LENGTH;
    atHelm(g);
    return standing(g);
  }
  ready(g);
  atHelm(g);
  if (F.crossing) F.crossing = null;
  if (at === 'cross') {
    // from the home sea's east edge, in the current, bow out: the card is skipped
    F.useSea('home');
    g.state.sea = 'home';
    g.boat.place(WORLD_HALF - 200, 0, Math.PI / 2);
    g.boat.speed = 6; g.boat.sailLevel = 2;
    g.streamer.buildAll(g.boat.pos.x, g.boat.pos.z);
    g.mode = 'sailing';
    F.cross('far', 'turn');
    return standing(g);
  }
  const P = spot(g, at);
  F.useSea('far');
  g.state.sea = 'far';
  g.state.far.open = true;
  g.boat.place(P.x, P.z, P.heading);
  g.streamer.buildAll(P.x, P.z);
  g.mode = 'sailing';
  g.dockCooldown = 4;
  return { ...standing(g), island: P.I ? { id: P.I.id, key: recordKey('far', P.I), biome: P.I.biome, russet: !!P.I.russet, r: Math.round(P.I.r) } : null };
}
