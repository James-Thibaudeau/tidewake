// The quest board's jobs at a dive site (Phase 23.6): which site one names, what
// waits there, what it pays. quests.js asks for one in a salvage job's place; it
// is then an ordinary retrieve quest marked `dive: <site id>`, whose item waits
// by the site's chest (`target` is what the site is called ashore: 'dive-<id>').
// The dice are the offer's own, so a board with no such job on it is what it
// always was. The words are JOB in dive-text.js.
// Pure: no three.js and no DOM, so tools/check.mjs runs it in Node.
import { DIVE } from './config.js';
import { TAU, clamp, mulberry32 } from './util.js';
import { jobSites, seedOf } from './dive-rules.js';
import { JOB } from './dive-text.js';

const CHANCE = 0.5; // of a salvage job being one, where a site is in range
const fill = (s, v) => s.replace(/\{(\w+)\}/g, (m, k) => (v[k] ?? m));

/**
 * The job, or null: never before your gear reaches a site, never two at one.
 *   sites, dive   placeSites' list and state.dive
 *   names         what each site is called (siteNames)
 *   taken         ids of the sites with a job already
 *   port, P       the port's name and where its dock is
 *   band          [near, far] m from the port, the board's row
 *   id            the offer's own
 * Returns { offer, rng }: the quest's fields over the board's (its giver, id and
 * port), and the dice, for what else it may pay.
 */
export function diveOffer({ sites, dive, names, taken, port, P, band: [dmin, dmax], id }) {
  if (!dive?.tier) return null;
  const rng = mulberry32(seedOf(`dive ${id}`));
  if (rng() >= CHANCE) return null;
  const far = (s) => Math.hypot(s.x - P.x, s.z - P.z);
  const cands = jobSites(sites, dive, taken).filter((s) => far(s) >= dmin * 0.7 && far(s) <= dmax * 1.2);
  if (!cands.length) return null;
  const s = cands[Math.floor(rng() * cands.length)], d = far(s), J = JOB[s.kind];
  // (a search circle for a site you haven't charted yet, as for an island)
  const r = clamp(260 + d * 0.07, 320, 680), a = rng() * TAU, off = rng() * r * 0.6;
  return { rng, offer: {
    type: 'retrieve', dive: s.id, target: `dive-${s.id}`, item: J.item, dist: d,
    hint: { x: s.x + Math.cos(a) * off, z: s.z + Math.sin(a) * off, r },
    reward: { gold: Math.round(70 + d * 0.055) + DIVE.job[s.tier] },
    title: J.title, text: fill(J.text, { site: names[s.id], port }),
  } };
}
