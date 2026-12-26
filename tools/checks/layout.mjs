// Ashore layouts validate for islands across the whole difficulty range, in
// every biome that has levels (`count` islands each), by every plan.
import { load } from './lib/source.mjs';

/**
 * The ground round a layout's crabs and gulls (ashore/critters.js), looked
 * over point by point on a finer grid than they were placed with: wherever a
 * bump can leave you (a crab's touch and a bump's reach from its line; a
 * gull's patch and a little more) is dry, level with where you stood, not
 * ice, in no gust and clear of everything you climb on. Ground well above
 * you is a rock face: you can't be knocked up it. Problems go into `errors`;
 * returns how many points it looked at.
 */
function critterGround(L, P, what, errors) {
  const C = P.critter, T = L.T, G = 0.5;
  const inPoly = (poly, x, z) => {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [xi, zi] = poly[i], [xj, zj] = poly[j];
      if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
    }
    return inside;
  };
  const wrong = (x, z, y, pieces) => {
    const h = T.groundAt(x, z);
    if (h > y + 1.2) return null;
    if (!(h >= 0.45)) return `water at ${x.toFixed(1)}, ${z.toFixed(1)}`;
    if (h < y - 1) return `a drop of ${(y - h).toFixed(1)} m at ${x.toFixed(1)}, ${z.toFixed(1)}`;
    if (L.snow && T.groundTag(x, z) === 'ice') return `ice at ${x.toFixed(1)}, ${z.toFixed(1)}`;
    const p = pieces.find((q) => inPoly(q.foot, x, z));
    if (p) return `a ${p.kind} at ${x.toFixed(1)}, ${z.toFixed(1)}`;
    const g = (L.gusts || []).find((q) => q.y < y + 2.5 && q.y + q.up > y && Math.abs((x - q.x) * q.dx + (z - q.z) * q.dz) < q.along && Math.abs((x - q.x) * q.dz - (z - q.z) * q.dx) < q.across);
    return g ? `a gust at ${x.toFixed(1)}, ${z.toFixed(1)}` : null;
  };
  let n = 0;
  const look = (name, ax, az, bx, bz, reach, y) => {
    const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1;
    // (only the pieces anywhere near)
    const far = reach + Math.hypot(dx, dz) / 2 + 0.5, pieces = L.pieces.filter((q) => q.foot.some(([fx, fz]) => Math.hypot(fx - (ax + bx) / 2, fz - (az + bz) / 2) < far));
    for (let x = Math.min(ax, bx) - reach + 0.13; x <= Math.max(ax, bx) + reach; x += G) {
      for (let z = Math.min(az, bz) - reach + 0.07; z <= Math.max(az, bz) + reach; z += G) {
        const s = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
        if (Math.hypot(x - ax - dx * s, z - az - dz * s) > reach) continue;
        n++;
        const w = wrong(x, z, y, pieces);
        if (w) { errors.push(`${what}: ${name} could bump you into ${w}`); return; }
      }
    }
  };
  for (const c of L.critters.crabs) look(`${c.id} (${c.place})`, c.ax, c.az, c.bx, c.bz, C.crab.touch + C.reach, c.y);
  for (const g of L.critters.gulls) look(`${g.id} (${g.place})`, g.x, g.z, g.x, g.z, g.r + 0.6, g.y);
  return n;
}

export const parts = 4;

export default async function layout(count = 150, part) {
  const errors = [];
  const { layoutLevel } = await load('ashore/modules.js');
  const { PLANS } = await load('ashore/plans.js');
  const { mulberry32 } = await load('util.js');
  const { ASHORE_BIOMES, ASHORE } = await load('config.js');
  const tally = { count: [count], retries: 0, crabs: 0, gulls: 0, gullless: 0, looked: 0, all: 0, fellBack: {}, made: {}, tiers: {} };
  for (const plan of Object.keys(PLANS)) for (const biome of ASHORE_BIOMES) {
    // (a plan that follows a coast: the biomes it has, fewer islands (each is shaped first), and one in twenty at most that find no room go to Climb)
    if (PLANS[plan].biomes && !PLANS[plan].biomes.includes(biome)) continue;
    const many = PLANS[plan].fallback ? Math.ceil(count / 10) : count;
    const rng = mulberry32(20261125);
    const tiers = (tally.tiers[`${plan} ${biome}`] = { hard: 0, medium: 0, easy: 0 });
    for (let i = 0; i < many; i++) {
      const a = rng() * Math.PI * 2, dist = 300 + rng() * 6500;
      const I = { id: i + 1, seed: Math.floor(rng() * 100000), x: Math.cos(a) * dist, z: Math.sin(a) * dist, r: 60 + rng() * 160, biome, landmark: null };
      const landingAngle = rng() * Math.PI * 2;
      if (!part.mine()) continue;
      const what = `${plan}: ${biome} island seed ${I.seed} (r ${I.r.toFixed(0)}, ${dist.toFixed(0)} m out)`;
      if (PLANS[plan].fallback) tally.made[plan] = (tally.made[plan] || 0) + 1;
      let L;
      try { L = layoutLevel(I, { landingAngle, plan }); }
      catch (e) { errors.push(`${what}: threw ${e.message}`); continue; }
      tally.all++;
      if (L.wanted) { tally.fellBack[plan] = (tally.fellBack[plan] || 0) + 1; continue; }
      tiers[L.tier]++;
      tally.retries += L.attempt;
      if (!L.validation.ok) errors.push(`${what}, ${L.tier}: ${L.validation.errors.slice(0, 3).join('; ')}`);
      // its crabs and gulls: as many as its tier asks for (a gull needs room, so a few islands go without), on safe ground
      const K = L.critters, [nCrabs, nGulls] = ASHORE.critter.count[L.tier];
      tally.crabs += K.crabs.length; tally.gulls += K.gulls.length;
      if (K.crabs.length < nCrabs) errors.push(`${what}, ${L.tier}: ${K.crabs.length} crabs, not ${nCrabs}`);
      if (K.gulls.length < nGulls) tally.gullless++;
      tally.looked += critterGround(L, ASHORE, what, errors);
    }
  }
  return { errors, tally };
}

export function finish({ count: [count], retries, crabs, gulls, gullless, looked, all, fellBack, made, tiers }) {
  const errors = [];
  for (const [plan, n] of Object.entries(fellBack)) if (n > made[plan] * 0.05) errors.push(`${plan}: ${n} of ${made[plan]} made-up islands found no room and went to Climb: too many`);
  if (gullless > all * 0.03) errors.push(`${gullless} of ${all} islands are short of a gull: too many`);
  const notes = Object.entries(tiers).map(([what, by]) => `${what} ${Object.entries(by).filter(([, n]) => n).map(([t, n]) => `${n} ${t}`).join(' ')}`);
  return { errors, note: `${count} islands per biome by Climb, ${Math.ceil(count / 10)} by each plan that follows a coast (${notes.join('; ')}; ${retries} re-rolls; went to Climb for want of room: ${Object.entries(fellBack).map(([k, n]) => `${n} ${k}`).join(', ') || 'none'}); ${crabs} crabs and ${gulls} gulls (${gullless} islands a gull short), the ground round every one looked over at ${looked} points` };
}
