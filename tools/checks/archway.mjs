// Archway Isle: the layout keeps its design limits, and a test climber gets
// from the cove over the arch, and on up the seaward stack.
import { testClimber } from './lib/climber.mjs';
import { load } from './lib/source.mjs';

export default async function archway() {
  const { buildArchwayLayout, validateArchway } = await load('ashore/archway-layout.js');
  const L = buildArchwayLayout();
  const v = validateArchway(L);
  const errors = [...v.errors];
  // the story: the chest's piece exists, and the journal kept here has its step text
  const { STYLES } = await load('cosmetics.js');
  const { STEPS } = await load('story-text.js');
  for (const c of L.chests) if (c.cosmetic && !STYLES.some((s) => s.id === c.cosmetic)) errors.push(`chest: no cosmetic "${c.cosmetic}"`);
  const step = STEPS.ashore[L.spots.journal?.id];
  if (!step?.text || !step.noAnchor || !step.where) errors.push(`story: STEPS.ashore.${L.spots.journal?.id} needs text, noAnchor and where`);
  const climber = await testClimber();
  const main = climber(L, L.route, 'main', errors, 2);
  const stack = climber(L, L.stack, 'stack', errors, 2);
  const s = v.stats;
  return { errors, note: `${s.pieces} pieces, ${s.coins} coins; cove to the east arm in ${main.toFixed(0)} s (${s.jumps} jumps), the stack in ${stack.toFixed(0)} s more (${s.stackJumps} jumps); ${climber.stats.retries} hops needed a second try` };
}
