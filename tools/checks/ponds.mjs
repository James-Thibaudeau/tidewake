// The frozen ponds (ashore/frozen-pond.js) on the ordinary cold islands of both seas, each landed on from the four sides
// `plans` lands on: which have one (NONE says from where there is no room); the layout the same with and without it; the
// ground dead level under the ice and its rim, as far as a square of the drawn ground's grid reaches, and eased out
// gently; ice underfoot just as far as it is drawn; clear of everything on the island, and of every spot a crab or a
// gull can bump you to; the test climber up to the summit, then from the way up to the pond and over it; and a runner
// crossing it every way there is, letting go, steering back or jumping off its edge, who ends on his feet on plain ground.
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { testClimber, generatedRoute } from './lib/climber.mjs';
import { ROOT, load } from './lib/source.mjs';
import { realWorld, worldLayout } from './lib/world.mjs';

export const parts = 4;

// No fair room for one, by the island and the landing: 0 is the side facing home (in the far sea, the way in), 1 to 3 further round.
const NONE = ['Crab Cay 2', 'Crab Cay 3', 'Juniper Key 3', 'Squall Island 3', 'far island 9 0', 'far island 9 3', 'far island 26 2'];

export default async function ponds(count = 4, part) {
  const errors = [], none = [], sizes = [];
  const { layoutLevel, validateLayout } = await load('ashore/modules.js');
  const { ordinaryIsland } = await load('ashore/island-moves.js');
  const { BED, pondReach } = await load('ashore/plans/coast-ground.js');
  const { POND } = await load('ashore/frozen-pond.js');
  const { colliderPlan, insidePoly } = await load('ashore/kit.js');
  const { CharacterController } = await load('ashore/controller.js');
  const { ASHORE, FAR } = await load('config.js');
  const { layoutText } = await import(pathToFileURL(join(ROOT, 'tools', 'level-baseline.mjs')).href);
  const { world, World } = await realWorld();
  const climber = await testClimber(), C = ASHORE.critter, W = FAR.wayIn;
  const seg = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - ax - dx * t, z - az - dz * t); };
  const line = (w, x, z) => w.reduce((d, p, i) => (i ? Math.min(d, seg(x, z, ...w[i - 1], ...p)) : d), Infinity);
  let laid = 0, crossings = 0, secs = 0;

  const islands = [...world.islands.map((I) => [I, I.name, Math.atan2(-I.z, -I.x)]), ...new World(FAR.seed, 'far').islands.map((I) => [I, `far island ${I.id}`, Math.atan2(W.z - I.z, W.x - I.x)])].filter(([I]) => ordinaryIsland(I) && I.biome === 'cold');
  for (const [I, name, home] of islands) for (let k = 0; k < count; k++) {
    if (!part.mine()) continue;
    const landingAngle = home + (k * Math.PI) / 2 + (k ? ((17 + ((I.id * 29) % 56)) * Math.PI) / 180 : 0);
    const L = await worldLayout(I, landingAngle), bare = layoutLevel(I, { landingAngle, pond: false }), T = L.T, P = L.ponds[0], what = `${name} (${L.plan}), side ${k}`;
    laid++;
    // ---- nothing else moved: everything laid, the flower and the set piece the same, and the ground but for the pond's
    const text = (Q) => layoutText({ ...Q, T: bare.T, ponds: [], attempt: 0, work: 0 }) + JSON.stringify([Q.attempt, Q.flower, Q.piece, Q.hisCairn, Q.moves]);
    if (text({ ...L, colliders: bare.colliders }) !== text(bare) || JSON.stringify(L.colliders) !== JSON.stringify(bare.colliders)) errors.push(`${what}: the island is not laid out as it is without its pond`);
    if (!P) { none.push(`${name} ${k}`); continue; }
    sizes.push(P.r);
    if (L.ponds.length > 1 || !POND.sizes.includes(P.r)) errors.push(`${what}: ${L.ponds.length} ponds, ${P.r} m`);
    const reach = pondReach(P.r);
    for (let x = -T.E; x <= T.E; x += 3) for (let z = -T.E; z <= T.E; z += 3) {
      if (Math.hypot(x - P.x, z - P.z) < reach) continue;
      if (T.heightAt(x, z) !== bare.T.heightAt(x, z) || T.groundTag(x, z) !== bare.T.groundTag(x, z)) { errors.push(`${what}: the ground at ${x.toFixed(0)}, ${z.toFixed(0)} is not as it was, ${(Math.hypot(x - P.x, z - P.z) - P.r).toFixed(1)} m from the pond`); x = Infinity; break; }
    }
    // ---- the ground under it
    if (BED.flat < BED.rim + P.r * 0.05 + Math.SQRT2) errors.push(`${what}: level ground ${BED.flat} m past the ice: a square of the drawn ground could poke through its rim`);
    let off = 0, steep = 0;
    for (let a = 0; a < 48; a++) {
      const c = Math.cos((a / 48) * Math.PI * 2), s = Math.sin((a / 48) * Math.PI * 2), h = (r) => T.groundAt(P.x + c * r, P.z + s * r);
      for (let r = 0; r < P.r + BED.flat; r += 0.25) off = Math.max(off, Math.abs(h(r) - P.y));
      for (let r = P.r; r < reach - 0.1; r += 0.1) steep = Math.max(steep, Math.abs(h(r + 0.1) - h(r)) / 0.1);
      for (const [r, ice] of [[0, true], [P.r - 0.02, true], [P.r + 0.02, false], [P.r + 1.5, false]]) if ((T.groundTag(P.x + c * r, P.z + s * r) === 'ice') !== ice) { errors.push(`${what}: ${ice ? 'no ' : ''}ice underfoot ${r.toFixed(1)} m from the middle of a pond ${P.r} m wide`); a = 48; break; }
    }
    if (off > 1e-6) errors.push(`${what}: the ground under the ice is up to ${off.toFixed(3)} m off it`);
    if (steep > 0.5) errors.push(`${what}: the ground round the pond is as steep as ${steep.toFixed(2)}`);
    // ---- clear of everything, and of wherever a bump can leave you
    const near = (label, x, z, r) => { const gap = Math.hypot(x - P.x, z - P.z) - P.r - r; if (gap < 0.5) errors.push(`${what}: ${label} ${gap.toFixed(1)} m from the ice`); };
    for (const p of L.pieces) near(`a ${p.kind}`, p.cx, p.cz, p.r || Math.hypot(p.hx, p.hz));
    for (const [label, list] of Object.entries({ 'a coin': L.coins, 'the gold': L.caches, 'a lantern': L.checkpoints, 'the chest': L.chests, 'the vault': [L.vault], 'the flower': [L.flower], 'the summit': [L.summit], 'the landing': [L.spawn], 'the rowboat': [L.rowboat] })) for (const q of list) if (q) near(label, q.x, q.z, 0.3);
    near('the way off', L.exit.x, L.exit.z, L.exit.r);
    for (const S of [L.piece, L.hisCairn]) if (S) near('the set piece or the cairn', S.x, S.z, S.r);
    for (const l of L.ladders) near('a ladder', l.x, l.z, 1);
    for (const v of L.vines) for (const q of [v, v.from, v.to]) if (q) near('a vine', q.x, q.z, 1);
    for (const Q of [...L.pools, ...(L.inland?.pools || [])]) if (Q.r != null) near('a pool', Q.x, Q.z, Q.r);
    for (const g of L.gusts) for (let i = 0; i < 12; i++) { const x = P.x + Math.cos(i * 0.5236) * P.r, z = P.z + Math.sin(i * 0.5236) * P.r; if (Math.abs(g.y - P.y) < 2.5 && Math.abs((x - g.x) * g.dx + (z - g.z) * g.dz) < g.along && Math.abs((x - g.x) * g.dz - (z - g.z) * g.dx) < g.across) { errors.push(`${what}: a gust blows over the ice`); break; } }
    for (const b of L.boulders) if (line(b.track, P.x, P.z) < P.r + b.r + 0.5) errors.push(`${what}: on a boulder's groove`);
    for (const w of [...L.walks, ...(L.paths || []), ...[L.piece, L.hisCairn].filter(Boolean).map((S) => S.way), ...(L.flower?.from ? [[L.flower.from, [L.flower.x, L.flower.z]]] : [])]) if (line(w, P.x, P.z) < P.r + 1) errors.push(`${what}: on a way people walk`);
    for (const c of L.critters.crabs) if (seg(P.x, P.z, c.ax, c.az, c.bx, c.bz) < P.r + C.crab.touch + C.reach) errors.push(`${what}: ${c.id} could bump you onto it`);
    for (const g of L.critters.gulls) if (Math.hypot(g.x - P.x, g.z - P.z) < P.r + g.r + 0.6) errors.push(`${what}: ${g.id} could bump you onto it`);
    const colliders = [...L.colliders, ...(L.piece?.colliders || []), ...(L.hisCairn?.colliders || [])];
    for (const pl of colliders.map(colliderPlan)) if (pl.y1 > P.y && pl.y0 < P.y + 2 && (insidePoly(pl.foot, P.x, P.z) || pl.foot.some((q, i) => seg(P.x, P.z, ...q, ...pl.foot[(i + 1) % pl.foot.length]) < P.r + 0.5))) { errors.push(`${what}: something stands in it`); break; }
    const v = validateLayout(L);
    if (!v.ok) errors.push(`${what}: with its pond, ${v.errors.slice(0, 2).join('; ')}`);
    // ---- up to the summit, and to the pond and over it
    const level = { ...L, colliders, groundAt: T.groundAt, groundTag: T.groundTag, waterY: 0 }, at = (x, z) => ({ type: 'ground', x, z, y: T.groundAt(x, z) });
    secs += climber({ ...level, colliders: colliders.map((c) => ({ ...c })) }, generatedRoute(L), what, errors, 3);
    const e = P.way[P.way.length - 1], q = Math.hypot(P.x - e[0], P.z - e[1]), past = (P.r + 1) / q;
    secs += climber(level, [...P.way.map((w) => at(...w)), at(P.x, P.z), at(P.x + (P.x - e[0]) * past, P.z + (P.z - e[1]) * past)], `${what}, over its pond`, errors, 3);
    // ---- run at from every side
    const HOW = {
      'letting go in the middle': (d, ux, uz) => (d < 0 ? { wishX: ux, wishZ: uz, run: true } : {}),
      'letting go at the far edge': (d, ux, uz) => (d < P.r ? { wishX: ux, wishZ: uz, run: true } : {}),
      'steering back': (d, ux, uz, t) => (d < 0 && t < 3 ? { wishX: ux, wishZ: uz, run: true } : t < 5 ? { wishX: -ux * 0.2, wishZ: -uz * 0.2 } : {}),
      'jumping off its edge': (d, ux, uz) => (d < P.r - 0.4 ? { wishX: ux, wishZ: uz, run: true } : d < P.r + 0.6 ? { wishX: ux, wishZ: uz, run: true, jumpPressed: true, jumpHeld: true } : {}),
    };
    for (let i = 0; i < 12; i++) for (const [how, steer] of Object.entries(HOW)) {
      const a = (i / 12) * Math.PI * 2, ux = Math.cos(a), uz = Math.sin(a), ctl = new CharacterController(level, ASHORE), run = `${what}: run over at ${i * 30}°, ${how}`;
      const x0 = P.x - ux * (P.r + 1), z0 = P.z - uz * (P.r + 1);
      ctl.teleport(x0, T.groundAt(x0, z0), z0, 0);
      let slid = 0, wet = false, iced = false;
      for (let n = 0; n < 60 * 9; n++) {
        const d = (ctl.pos.x - P.x) * ux + (ctl.pos.z - P.z) * uz, input = steer(d, ux, uz, n / 60);
        if (ctl.onIce) { iced = true; if (!input.run) slid += ctl.speed / 60; }
        if (ctl.update(1 / 60, input).splashed) wet = true;
      }
      crossings++;
      if (!iced) errors.push(`${run}: never on the ice`);
      if (how === 'letting go in the middle' && slid < Math.min(1.5, P.r * 0.7)) errors.push(`${run}: slid only ${slid.toFixed(1)} m`);
      // (a jump may land on a step of the way up, and nothing worse)
      if (wet || !ctl.grounded || (ctl.groundOn && how !== 'jumping off its edge') || Math.abs(ctl.pos.y - P.y) > 0.9 || ctl.speed > 0.1) { errors.push(`${run}: ended ${wet ? 'in the water' : ctl.groundOn ? 'on a piece' : `${(ctl.pos.y - P.y).toFixed(1)} m from its height`}`); break; }
    }
  }
  return { errors, tally: { laid, crossings, secs, none, sizes, islands: [islands.length] } };
}

export function finish({ laid, crossings, secs, none, sizes, islands }) {
  const errors = [], got = [...none].sort(), want = [...NONE].sort();
  for (const n of got) if (!want.includes(n)) errors.push(`no pond on ${n}, and it isn't in NONE in tools/checks/ponds.mjs`);
  for (const n of want) if (!got.includes(n)) errors.push(`a pond on ${n}, which NONE in tools/checks/ponds.mjs says has no room`);
  return { errors, note: `${sizes.length} of ${laid} landings on the ${islands[0]} ordinary cold islands of both seas find a pond, ${Math.min(...sizes)} to ${Math.max(...sizes)} m from middle to edge, nothing else moved; ${crossings} runs over them, none into water or off a drop; climbed in ${Math.round(secs)} s` };
}
