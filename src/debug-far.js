// Debug part: tidewake.debug.far(at?), the far sea past the edge of the chart (Phase 24.2: far.js).
// His ship, launched and sailed with Grandma, with full lockers, in the far sea at a place; or the
// crossing's scene played from the home sea's edge; or the crossing home; or how it all stands.
// Installed by debug.js; nothing here runs unless it is called.
import { FAR, WORLD_HALF, DAY_LENGTH } from './config.js';
import { LAUNCHED, SAIL, canSwitch } from './restore-rules.js';
import { FINAL_CHAPTER } from './rival.js';
import { meetingPlace } from './far-harbour.js';
import { recordKey, nameable, nameOf, suggestNames, namedCount, inkedCells } from './far-rules.js';

export const FAR_HELP = `  far(at?)                 past the edge of the chart (far.js): his ship (launched and sailed with Grandma if she wasn't)
                           with full lockers, in the far sea: at 'edge' (the way in), 'cairn' (off his last cairn's island),
                           'harbour' (off Sable's harbour), 'north' or 'south' (off the fishing village there), 'last' (off the last island before it, the Deep behind you: Sable
                           comes up to race you in), 'dock' (docked at the harbour; far('dock', 'north' | 'south') at a village) or an island's number; far('house', 0-3) =
                           that many shares of the house on the hill paid, the Deep behind you and the harbour found; 'cross' = the crossing's scene, from the home
                           sea's east edge (step(65) to watch it through); 'home' = the crossing home (step(65)); 'low' = a few
                           seconds of provisions left, out there; 'names' = every far island seen and named (its first
                           suggestion), the far page finished; 'blank' = the far page bare again (nothing seen, named
                           or inked); far('ashore', n?) = ashore on far island n ('cairn' by default, 'russet' the first
                           russet one), the anchor fitted, its naming card up if it has none (await it);
                           no argument = how it stands`;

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
    stores: round(R.stores, 3), storesSeconds: Math.round(R.stores * DAY_LENGTH), open: R.open, trips: R.trips, harbour: R.harbour, ports: R.ports, last: R.last, dockedAt: F.port.here?.name ?? null, raced: R.raced, quay: R.quay, house: R.house, lamp: R.lamp, sable: g.rival?.act?.type ?? null, seen: R.seen.length, told: R.told,
    named: F.world ? namedCount(R, F.world).named : Object.keys(R.names).length, inked: inkedCells(F.mapBits()), finished: R.finished,
    ship: g.state.restore.ship, x: round(b.x), z: round(b.z), atEdge: !!g.boat.atEdge, half: g.seaWorld.half,
    day: g.state.day, dayT: round(g.state.dayT, 3),
  };
}

/**
 * Ashore on far island `n` (24.4; his last cairn's by default, or the first russet island with 'russet'): his ship
 * put off its shore, the anchor that holds there fitted, and the level entered (the naming card comes up if it has
 * no name). Resolves once the level is in.
 */
async function farAshore(g, n = 'cairn') {
  const W = g.far.farWorld();
  const I = n === 'cairn' ? W.cairn : n === 'russet' ? W.islands.find((J) => J.russet && !J.port) : W.islands[n];
  if (!I || !g.ashore.canLand(I)) throw new Error(`far('ashore', ${JSON.stringify(n)})? An island you can land on: 'cairn', 'russet' or a number 0-${W.islands.length - 1} that isn't a port.`);
  if (g.mode === 'ashore') await g.ashore.leave();
  farDebug(g, I.id);
  g.story.S.flags.anchor = 'fitted';
  const up = g.state.upgrades;
  while (!g.refits.holds(I) && (up.anchor || 0) < 9) up.anchor = (up.anchor || 0) + 1;
  g.applyUpgrades();
  // off its shore, close enough to land
  for (let k = 0; k < 64; k++) {
    const a = (k / 64) * Math.PI * 2, x = I.x + Math.cos(a) * (I.bound + 60), z = I.z + Math.sin(a) * (I.bound + 60);
    if (W.heightAt(x, z) > -2) continue;
    let d = I.bound + 60;
    while (d > 0 && !g.ashore.landingIsland(I.x + Math.cos(a) * d, I.z + Math.sin(a) * d)) d -= 4;
    const px = I.x + Math.cos(a) * d, pz = I.z + Math.sin(a) * d;
    if (d <= 0 || W.heightAt(px, pz) > -1.5) continue;
    g.boat.place(px, pz, Math.atan2(I.x - px, I.z - pz));
    g.boat.speed = 0;
    g.streamer.buildAll(g.boat.pos.x, g.boat.pos.z);
    await g.ashore.enter(I);
    return { ...standing(g), ashore: { id: I.id, key: recordKey('far', I), biome: I.biome, russet: !!I.russet, plan: g.ashore.level?.plan, flower: g.ashore.picking.F?.kind || null } };
  }
  throw new Error(`No water to anchor in off far island ${I.id}.`);
}

/** Where `at` is in the far sea: { x, z, heading }, in open water. */
function spot(g, at) {
  const W = g.far.farWorld(), In = FAR.wayIn;
  if (at === 'edge' || at == null) return { x: In.x, z: In.z, heading: In.heading };
  const I = at === 'cairn' ? W.cairn : at === 'harbour' ? W.harbour : W.villages[at] || W.islands[at];
  if (!I) throw new Error(`far(${JSON.stringify(at)})? Try 'edge', 'cairn', 'harbour', 'north', 'south', 'cross', 'home', 'low' or an island's number 0-${W.islands.length - 1}.`);
  // off its shore on the side facing the way in, bow to it
  for (let k = 0; k < 32; k++) {
    const a = Math.atan2(In.z - I.z, In.x - I.x) + (k % 2 ? -1 : 1) * Math.ceil(k / 2) * 0.2, d = I.bound + 120;
    const x = I.x + Math.cos(a) * d, z = I.z + Math.sin(a) * d;
    if (W.heightAt(x, z) > -2 || W.rockHit(x, z, 8)) continue;
    return { x, z, heading: Math.atan2(I.x - x, I.z - z), I };
  }
  throw new Error(`No open water off far island ${I.id}.`);
}

/** Sable's story done (the Deep), as far as the far sea asks. */
function deepDone(g) {
  const V = g.state.rival;
  if (V.chapter < FINAL_CHAPTER) { V.chapter = FINAL_CHAPTER; V.flags.met = true; }
}

export function farDebug(g, at, n) {
  const F = g.far;
  if (at === undefined) return standing(g);
  if (at === 'last') {
    const M = meetingPlace(F.farWorld()), h = M.heading;
    farDebug(g, 'edge');
    deepDone(g);
    Object.assign(g.state.far, { raced: null, quay: false });
    F.sable.reset();
    g.boat.place(M.x - Math.sin(h) * 420 + Math.cos(h) * 260, M.z - Math.cos(h) * 420 - Math.sin(h) * 260, h);
    const P = F.world.nearestWater(g.boat.pos.x, g.boat.pos.z, -6);
    g.boat.place(P.x, P.z, h);
    g.streamer.buildAll(P.x, P.z);
    g.cam.yaw = h;
    return standing(g);
  }
  if (at === 'dock' || at === 'house') {
    const W = F.farWorld(), H = (at === 'dock' && W.villages[n]) || W.harbour;
    if (g.ashore.active) throw new Error('On foot: await tidewake.ashore.leave() first (what the sea has built is lent to the walk).');
    if (!F.out || g.dockedIsland !== H) {
      if (!F.out) farDebug(g, 'harbour');
      atHelm(g);
      g.placeAtDock(H);
      g.arriveAtPort(H);
    }
    if (at === 'house') {
      deepDone(g);
      Object.assign(g.state.far, { harbour: true, house: Math.max(0, Math.min(FAR.house.shares, n | 0)), lamp: (n | 0) >= FAR.house.shares });
      F.port.sync();
      g.savePortState();
      g.ui.refreshPort();
    }
    return standing(g);
  }
  if (at === 'ashore') return farAshore(g, n);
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
