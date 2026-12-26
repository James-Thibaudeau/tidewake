// Console helpers for going under water (Phase 23.2): tidewake.debug.dive().
// The test tank (ashore/dive-tank-layout.js) has one of everything a site can
// ask of you; a made-up site of any kind, or a real one by its id, is laid out
// and drawn the same way (ashore/dive.js). Each go starts afresh with a record
// of its own, so every coin is there and the save's (state.dive) isn't touched.
// Coins picked up go into the hold, as ashore. divesites() is the game's own
// way in: the gear, the boat beside a site at sea, and where they all stand.
import { LAID, KINDS, blankSite, blankDive } from './dive-rules.js';
import { buildDiveLevel } from './ashore/dive.js';
import { madeSite, spotsOf } from './ashore/dive-tank-layout.js';
import { CARDS, OVERHEAD } from './ashore/dive-life.js';

const round = (n, p = 1) => Math.round(n * 10 ** p) / 10 ** p;
// where dive(spot) can stand you (spotsOf)
export const DIVE_SPOTS = ['line', 'bell', 'column', 'stalk', 'chain', 'current', 'crack', 'chest', 'edge', ...CARDS, 'jelly', 'moray'];

/**
 * Under water. what: nothing or 'tank' = the test tank (or, already down, how
 * the dive stands); a kind ('reef' | 'kelp' | 'wreck' | 'ice') = a made-up
 * site of it, as far out as opts.band says; 'court' or 'deep' = the two made by
 * hand, whether the lip is open yet or not; a real site's id = that site; a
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
      : LAID.includes(what) ? madeSite(what, opts.band) : g.dive.sites.find((s) => s.id === what);
    if (site === undefined) throw new Error(`dive(${JSON.stringify(what)}): try nothing (the tank), ${KINDS.join(', ')}, a site's id (${g.dive.sites.slice(0, 3).map((s) => s.id).join(', ')}, …) or a spot: ${DIVE_SPOTS.join(', ')}.`);
    if (A.active) await A.leave();
    if (g.mode !== 'sailing') throw new Error('Be at sea first: await tidewake.debug.start(), and close any card.');
    const id = `dive-${site?.id || 'tank'}`, b = g.boat;
    const gear = opts.tier || undefined;
    await A.enter({ id, name: site ? `Dive: ${site.id}` : 'The test tank', biome: 'temperate', seed: 1, x: b.pos.x + 60, z: b.pos.z, site, gear, record: blankSite() }, { build: buildDiveLevel });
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

/**
 * The dive sites at sea (dive.js), by the game's own rules. where: a site's id or a kind (its first) = the boat
 * beside it, stopped, in the sight of it; 'near' = the one nearest the boat; 'forget' = the gear and every record
 * gone. opts: { gear (own this tier, 0-3, first), off (metres from the site's middle: 6) }. Nothing: every site, what it's called, the gear it needs, how it stands.
 */
export function diveSites(g, where, opts = {}) {
  const D = g.dive, b = g.boat.pos;
  if (where === 'forget') { g.state.dive = blankDive(); return 'No gear, and no site seen.'; }
  if (opts.gear != null) g.state.dive.tier = Math.max(0, Math.min(3, opts.gear | 0));
  const far = (s) => Math.hypot(s.x - b.x, s.z - b.z), names = D.names;
  if (where != null) {
    const s = where === 'near' ? [...D.sites].sort((p, q) => far(p) - far(q))[0] : D.sites.find((q) => q.id === where || q.kind === where);
    if (!s) throw new Error(`divesites(${JSON.stringify(where)}): a site's id, a kind (${KINDS.join(', ')}), 'near' or 'forget'.`);
    g.debug.teleport({ x: s.x, z: s.z }, opts.off ?? 6);
    return { site: s.id, called: names[s.id], ...(D.open.includes(s) ? {} : { closed: true }), needs: s.tier, gear: D.tier, off: round(far(s)), depth: s.depth };
  }
  return { gear: D.tier, sites: D.sites.map((s) => ({ id: s.id, called: names[s.id], needs: s.tier, depth: s.depth, ...(D.open.includes(s) ? {} : { closed: true }), off: Math.round(far(s)), ...(D.D.sites[s.id] ? { ...D.D.sites[s.id], coins: D.D.sites[s.id].coins.length } : { seen: false }) })) };
}
