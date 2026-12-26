// The Elder Grove: the layout keeps its design limits, and a test climber
// (the real controller, steered by a simple pilot) gets from the beach to
// the owl bough at a walk, and on up to the crown.
import { testClimber } from './lib/climber.mjs';
import { load } from './lib/source.mjs';

export default async function grove() {
  const { buildGroveLayout, validateGrove, footGap, nodeFoot, supportAt } = await load('ashore/grove-layout.js');
  const { CharacterController } = await load('ashore/controller.js');
  const { ASHORE } = await load('config.js');
  const L = buildGroveLayout();
  const v = validateGrove(L);
  const errors = [...v.errors];
  const climber = await testClimber();
  // a missed hop gets a second try at the other pace, as on Archway Isle
  const climb = (nodes, label) => climber(L, nodes, label, errors, 2);
  // Holding the stick along a ledge must carry you up its little steps without
  // steering: the risers meet you at a slant, and you must not slide off them.
  const R = L.route;
  for (let i = 0; i + 3 < R.length; i++) {
    const joined = (k) => R[i + k].piece?.kind === 'bark' && (k === 0 || (R[i + k].y - R[i + k - 1].y <= ASHORE.stepUp && footGap(nodeFoot(R[i + k - 1]), nodeFoot(R[i + k])) < 0.05));
    if (![0, 1, 2, 3].every(joined)) continue;
    const ctl = new CharacterController(L, ASHORE), a0 = Math.atan2(R[i].z, R[i].x);
    ctl.teleport(R[i].x, R[i].y + 0.05, R[i].z, 0);
    let far = 0;
    for (let k = 0; k < 60; k++) {
      const a = Math.atan2(ctl.pos.z, ctl.pos.x);
      ctl.update(1 / 60, { wishX: -Math.sin(a), wishZ: Math.cos(a) });
      far = Math.max(far, Math.hypot(ctl.pos.x, ctl.pos.z) - Math.hypot(R[i].x, R[i].z));
    }
    const turned = Math.atan2(Math.sin(Math.atan2(ctl.pos.z, ctl.pos.x) - a0), Math.cos(Math.atan2(ctl.pos.z, ctl.pos.x) - a0));
    if (turned < 0.4 || far > 0.5) errors.push(`main[${i}]: walking along the ledge stalls or slides out (turned ${turned.toFixed(2)}, drifted ${far.toFixed(2)} m)`);
  }
  const main = climb(L.route, 'main');
  const crown = climb(L.crown, 'crown');
  const s = v.stats;
  return { errors, note: `${s.pieces} pieces, ${s.coins} coins; to the owl bough in ${main.toFixed(0)} s (${s.jumps} jumps), the crown in ${crown.toFixed(0)} s more (${s.crownJumps} jumps); ${climber.stats.retries} hops needed a second try` };
}
