// Console helpers for going under water (Phase 23.2): tidewake.debug.dive().
// The test tank (ashore/dive-tank-layout.js) has one of everything a site can
// ask of you; a made-up site of any kind, or a real one by its id, is laid out
// and drawn the same way (ashore/dive.js). Nothing in the game leads
// to any of them yet: sites at sea are 23.6. Each go starts afresh: the
// visit's record (state.ashore['dive-…']) is forgotten first, so every coin is
// back. Coins picked up go into the hold, as ashore.
import { LAID, placeSites } from './dive-rules.js';
import { buildDiveLevel } from './ashore/dive.js';
import { madeSite, spotsOf } from './ashore/dive-tank-layout.js';
import { CARDS, OVERHEAD } from './ashore/dive-life.js';

const round = (n, p = 1) => Math.round(n * 10 ** p) / 10 ** p;
// where dive(spot) can stand you (spotsOf)
export const DIVE_SPOTS = ['line', 'bell', 'column', 'stalk', 'chain', 'current', 'crack', 'chest', 'edge', ...CARDS, 'jelly', 'moray'];

/**
 * Under water. what: nothing or 'tank' = the test tank (or, already down, how
 * the dive stands); a kind ('reef' | 'kelp' | 'wreck' | 'ice') = a made-up
 * site of it, as far out as opts.band says; a real site's id = that site; a
 * spot (DIVE_SPOTS) = stand there on the site you are on. opts: { tier (the
 * gear, 1-3), air (seconds left on the dial), band, overhead ('whale' |
 * 'dolphins' | 'turtles': have one pass over now) }. A spot may be one of what
 * lives there (23.5): a creature's kind, 'jelly' or 'moray' (on its doorstep:
 * stand still). Async.
 */
export async function dive(g, what, opts = {}) {
  const A = g.ashore, spot = DIVE_SPOTS.includes(what) ? what : null, here = A.active && !!A.level?.dive;
  if (what === 'state' || (what == null && here && !opts.tier)) return standing(g);
  const tierChange = opts.tier && here && A.diving.air?.tier !== opts.tier;
  if (!spot || !here || tierChange) {
    // (a spot with new gear: the site you are on again; the tank is no site of the world's)
    const site = what == null || what === 'tank' ? null : spot ? (A.level?.site?.id === 'tank' ? null : A.level?.site || null)
      : LAID.includes(what) ? madeSite(what, opts.band) : placeSites(g.world).find((s) => s.id === what);
    if (site === undefined) throw new Error(`dive(${JSON.stringify(what)}): try nothing (the tank), ${LAID.join(', ')}, a site's id (${placeSites(g.world).slice(0, 3).map((s) => s.id).join(', ')}, …) or a spot: ${DIVE_SPOTS.join(', ')}.`);
    if (A.active) await A.leave();
    if (g.mode !== 'sailing') throw new Error('Be at sea first: await tidewake.debug.start(), and close any card.');
    const id = `dive-${site?.id || 'tank'}`, b = g.boat;
    if (g.state.ashore) delete g.state.ashore[id];
    const gear = opts.tier || undefined;
    await A.enter({ id, name: site ? `Dive: ${site.id}` : 'The test tank', biome: 'temperate', seed: 1, x: b.pos.x + 60, z: b.pos.z, site, gear }, { build: buildDiveLevel });
  }
  const D = A.diving;
  if (!D.air) throw new Error('Not under water: the dive did not start.');
  if (opts.air != null) D.air.air = Math.max(0.1, Math.min(D.air.max, opts.air));
  if (opts.overhead) {
    if (!OVERHEAD.includes(opts.overhead)) throw new Error(`overhead: one of ${OVERHEAD.join(', ')}.`);
    D.overhead = opts.overhead; D.life.over = null; D.life.overT = 0;
  }
  if (spot) {
    const S = spotsOf(A.level, D.air.hose.reach)[spot];
    if (!S) return `This site has no ${spot}. It has: ${Object.keys(spotsOf(A.level, D.air.hose.reach)).join(', ')}.`;
    A.hazards.reset();
    A.ctl.teleport(S.x, S.y + 0.05, S.z, S.yaw);
    A.cam.snap(A.ctl, S.yaw);
    A.lastGroundY = S.y;
  }
  return standing(g);
}

/** How the dive stands: where you are, the dial and the hose, what is left, where you can be stood. */
function standing(g) {
  const A = g.ashore, D = A.diving, L = A.level;
  if (!A.active || !L?.dive) return { diving: false, mode: g.mode };
  const p = A.ctl.pos, H = A.hazards, cur = H.gusts[0];
  return {
    site: L.site.id, kind: L.site.kind, floor: L.depth,
    me: { x: round(p.x, 2), y: round(p.y, 2), z: round(p.z, 2), deep: round(-p.y, 1), out: round(Math.hypot(p.x - L.line.x, p.z - L.line.z), 1), grounded: A.ctl.grounded, ladder: A.ctl.ladder?.l.id || null },
    ...D.state(),
    current: cur ? { state: cur.state, k: round(cur.k, 2), calm: round(cur.calm, 1) } : null,
    coins: A.remaining().coins, hold: g.state.cargo, prompt: A.prompt,
    spots: Object.keys(spotsOf(L, D.air.hose.reach)),
  };
}
