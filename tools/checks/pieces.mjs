// Set pieces (18.4, ashore/set-pieces.js): every kit named, drawn and inside its own ground, fitting biomes and plans
// there are; one on every ordinary island in the game's own world (and the far sea) that fits its biome and its plan,
// no two within APART alike, every kit on two or more; each one laid out on its island where the test climber walks
// to it from the way (a Gorge's and a Sinkhole's down on the floor), and on generated islands by every plan and biome;
// a model of it on the island at sea; the chart card's line; and the layout round it just as it was.
import { join } from 'node:path';
import { testClimber, generatedRoute } from './lib/climber.mjs';
import { SRC, load, source } from './lib/source.mjs';
import { realWorld, worldLayout } from './lib/world.mjs';

export const parts = 2;

export default async function pieces(count = 2, part) {
  const errors = [];
  const SP = await load('ashore/set-pieces.js');
  const { SET_PIECES, PIECE_KINDS, APART, LOW, fits, piecesFor, pieceOf, seaSpot, FOOTING } = SP;
  const { PIECE_TEXT, pieceLine } = await load('set-piece-text.js');
  const { PLANS, planFor } = await load('ashore/plans.js');
  const { ordinaryIsland } = await load('ashore/island-moves.js');
  const { layoutLevel } = await load('ashore/modules.js');
  const { colliderPlan, insidePoly } = await load('ashore/kit.js');
  const { mulberry32 } = await load('util.js');
  const { ASHORE_BIOMES, FAR } = await load('config.js');
  const climber = await testClimber();
  // ---- every kit: words, a look, solids inside its ground, biomes and plans that are
  const art = ['set-piece-art.js', 'set-piece-more.js'].map((f) => source[join(SRC, 'ashore', f)] || '').join('\n');
  for (const k of PIECE_KINDS) {
    const K = SET_PIECES[k];
    if (!PIECE_TEXT.names[k]) errors.push(`set piece ${k}: no name in PIECE_TEXT.names`);
    if (!new RegExp(`\\n  ${k}\\(\\) \\{`).test(art)) errors.push(`set piece ${k}: not drawn in ashore/set-piece-art.js or set-piece-more.js`);
    for (const b of K.biomes) if (!ASHORE_BIOMES.has(b)) errors.push(`set piece ${k}: biome "${b}" is not one you land on`);
    for (const p of K.plans) if (!PLANS[p]) errors.push(`set piece ${k}: no plan called "${p}"`);
    if (!(K.keep >= K.r)) errors.push(`set piece ${k}: what grows keeps ${K.keep} m off, inside its ground (${K.r} m)`);
    for (const c of SP.pieceSolids(k, 0, 0, 0, 0.7)) {
      const pl = colliderPlan(c), far = Math.max(...pl.foot.map(([x, z]) => Math.hypot(x, z)));
      if (far > K.r + 1e-6) errors.push(`set piece ${k}: a solid reaches ${far.toFixed(2)} m out, past its ground (${K.r} m)`);
      if (pl.y0 > -FOOTING + 1e-6 && pl.y0 > -0.3) errors.push(`set piece ${k}: a solid starts ${pl.y0.toFixed(2)} m up, off the ground`);
    }
  }
  for (const p of Object.keys(PLANS)) if (!PIECE_TEXT.where[p]) errors.push(`plan ${p}: no words for where its set piece stands (PIECE_TEXT.where)`);
  for (const p of Object.keys(PLANS)) for (const b of PLANS[p].biomes || [...ASHORE_BIOMES]) if (!piecesFor({ biome: b }, p).length) errors.push(`no set piece fits a ${b} island on the ${p} plan`);
  // ---- the game's own world: one each, fitting, spread
  const { world, World, islandHeight } = await realWorld();
  const seas = [['home', world], ['far', new World(FAR.seed, 'far')]];
  const counts = {};
  for (const [sea, W] of seas) {
    const ordinary = W.islands.filter(ordinaryIsland), name = (I) => (sea === 'home' ? I.name : `far island ${I.id}`);
    for (const I of W.islands) {
      if (!ordinaryIsland(I)) { if (I.piece) errors.push(`${name(I)}: a set piece (${I.piece}) on an island with a level of its own, or none`); continue; }
      const plan = planFor(I).plan;
      if (!I.piece) { errors.push(`${name(I)} (${I.biome}, ${plan}): no set piece`); continue; }
      if (!fits(I.piece, I.biome, plan)) errors.push(`${name(I)}: the ${I.piece} doesn't fit a ${I.biome} island on the ${plan} plan`);
      if (planFor(I).piece !== I.piece || pieceOf(I) !== I.piece) errors.push(`${name(I)}: planFor and pieceOf don't give the world's set piece`);
      if (sea === 'home') counts[I.piece] = (counts[I.piece] || 0) + 1;
      if (sea === 'home' && !/^[A-Z].*\.$/.test(pieceLine(I.name, plan, I.piece) || '')) errors.push(`${I.name}: the chart's line "${pieceLine(I.name, plan, I.piece)}"`);
    }
    for (const I of ordinary) for (const J of ordinary) {
      if (J.id > I.id && I.piece && I.piece === J.piece && Math.hypot(I.x - J.x, I.z - J.z) < APART) errors.push(`${name(I)} and ${name(J)} are ${Math.round(Math.hypot(I.x - J.x, I.z - J.z))} m apart and both have the ${I.piece}`);
    }
  }
  for (const k of PIECE_KINDS) if ((counts[k] || 0) < 2) errors.push(`only ${counts[k] || 0} islands in the world have the ${k}`);
  if (!part.first) errors.length = 0; // (everything above is quick: every part does it, the first reports it)
  // ---- laid out: where it stands, clear of what is there, and the climber walks to it from the way
  const reach = (I, L, what) => {
    const P = L.piece;
    if (!P) { errors.push(`${what}: no set piece laid out`); return 0; }
    if (LOW.includes(L.plan) && P.place !== 'low' && I.name) errors.push(`${what}: not down on the floor (${P.place}), but the chart says "${PIECE_TEXT.where[L.plan]}"`);
    if (SET_PIECES[P.kind].shore && I.name && (P.place !== 'shore' || L.T.groundTag(P.x, P.z) !== 'sand')) errors.push(`${what}: the ${P.kind} belongs on the shore, and stands on ${L.T.groundTag(P.x, P.z)} (${P.place})`);
    // nothing of the layout's under it
    const mine = P.colliders.map(colliderPlan);
    for (const [ci, pl] of L.colliders.map(colliderPlan).entries()) {
      if (mine.some((m) => m.y1 > pl.y0 + 0.05 && m.y0 < pl.y1 - 0.05 && (m.foot.some(([x, z]) => insidePoly(pl.foot, x, z)) || pl.foot.some(([x, z]) => insidePoly(m.foot, x, z))))) { errors.push(`${what}: the ${P.kind} stands in ${L.colliders[ci].type}/${L.colliders[ci].tag}`); break; }
    }
    for (const q of [...L.coins, ...L.caches, ...L.checkpoints, ...L.chests, ...(L.vault ? [L.vault] : []), ...(L.flower ? [L.flower] : [])]) {
      if (Math.hypot(q.x - P.x, q.z - P.z) < P.r) { errors.push(`${what}: the ${P.kind} stands on a coin, the gold, a lantern, the chest, the vault or the flower`); break; }
    }
    const level = { ...L, colliders: [...L.colliders, ...P.colliders], groundAt: L.T.groundAt, groundTag: L.T.groundTag, waterY: 0 };
    // (it leaves the way up from a point on one of its walks: between two of the route's ground nodes)
    const R = generatedRoute(L), [fx, fz] = P.way[0], fy = L.T.groundAt(fx, fz);
    let best = -1, bd = Infinity;
    for (let i = 1; i < R.length; i++) {
      const A = R[i - 1], B = R[i];
      if (Math.abs(A.y - fy) > 0.8 || Math.abs(B.y - fy) > 0.8) continue;
      const dx = B.x - A.x, dz = B.z - A.z, t = Math.max(0, Math.min(1, ((fx - A.x) * dx + (fz - A.z) * dz) / (dx * dx + dz * dz || 1))), d = Math.hypot(fx - A.x - dx * t, fz - A.z - dz * t);
      if (d < bd) { bd = d; best = i; }
    }
    // (1.5 m: a walk that starts where a jump lands starts beside the route's node there; the climber walks it all the same)
    if (best < 0 || bd > 1.5) { errors.push(`${what}: the way to the ${P.kind} doesn't leave from the way up (${bd.toFixed(1)} m off it)`); return 0; }
    const nodes = [...R.slice(0, best), ...P.way.map(([x, z]) => ({ type: 'ground', x, z, y: L.T.groundAt(x, z) })), { type: 'ground', ...P.stand }];
    return climber(level, nodes, `${what}, to the ${P.kind}`, errors, 3);
  };
  const places = {}, high = []; // (`high`: how high its ground is at sea, island by island)
  let secs = 0, laid = 0, made = 0;
  for (const I of world.islands.filter(ordinaryIsland)) {
    if (!part.mine()) continue;
    const L = await worldLayout(I, Math.atan2(-I.z, -I.x)), what = `${I.name} (${L.plan}, ${L.tier})`;
    if (!L.validation.ok) continue; // (the plans check says why)
    if (L.piece?.kind !== I.piece) errors.push(`${what}: laid out with the ${L.piece?.kind}, not its ${I.piece}`);
    places[L.piece?.place] = (places[L.piece?.place] || 0) + 1;
    secs += reach(I, L, what);
    laid++;
    // at sea, on the island's high ground
    const at = seaSpot(I, I.piece, (x, z) => islandHeight(I, I.x + x, I.z + z));
    if (!at) errors.push(`${I.name}: nowhere on its high ground at sea for the ${I.piece}`);
    else high.push(at.y);
  }
  for (const plan of Object.keys(PLANS)) for (const biome of ASHORE_BIOMES) {
    if (PLANS[plan].biomes && !PLANS[plan].biomes.includes(biome)) continue;
    const rng = mulberry32(1804);
    for (let i = 0; i < count; i++) {
      const a = rng() * Math.PI * 2, dist = 400 + (i + rng()) * (6400 / count);
      const I = { id: i + 1, seed: Math.floor(rng() * 100000), x: Math.cos(a) * dist, z: Math.sin(a) * dist, r: 60 + rng() * 160, biome, landmark: null };
      const landingAngle = rng() * Math.PI * 2;
      if (!part.mine()) continue;
      const L = layoutLevel(I, { landingAngle, plan });
      if (!L.validation.ok || L.plan !== plan) continue;
      if (!fits(L.piece?.kind, biome, plan)) errors.push(`${plan}: ${biome} seed ${I.seed}: the ${L.piece?.kind}, which doesn't fit`);
      secs += reach(I, L, `${plan}: ${biome} seed ${I.seed} (${L.tier})`);
      made++;
    }
  }
  return { errors, tally: { secs, laid, made, places, high, ...(part.first && { counts }) } };
}

export async function finish({ secs, laid, made, places, high, counts }) {
  const { APART } = await load('ashore/set-pieces.js');
  const told = (o) => Object.entries(o).map(([k, n]) => `${n} ${k}`).join(', ');
  return { errors: [], note: `${Object.keys(counts).length} kits (${told(counts)} in the world), no two alike within ${APART / 1000} km, the far sea's too; ${laid} islands (${told(places)}) and ${made} generated ones walked to theirs in ${Math.round(secs)} s; at sea on ground ${Math.min(...high).toFixed(0)} to ${Math.max(...high).toFixed(0)} m up` };
}
