// The paint yard's catalog (paints.js): every item is sold or earned, priced
// in its kind's range, on a part that takes it; earned ones unlock from the
// state they name; and a livery becomes the colours the boat draws.
import { load } from './lib/source.mjs';

export default async function paints() {
  const errors = [];
  const P = await load('paints.js');
  const { PAINTS, LIVERY_PARTS, KINDS, keyOf, ownsPaint, isEarned, newlyEarned, liveryFor, normalizeLivery, blankLivery, paintsOf } = P;
  const { HONOURS, FAR } = await load('config.js');
  const RANGE = { paint: [200, 600], cloth: [400, 1000], emblem: [500, 1200], flag: [150, 400], figurehead: [1500, 3000], masthead: [200, 2000] };
  const keys = new Set();
  for (const p of PAINTS) {
    const k = keyOf(p);
    if (keys.has(k)) errors.push(`${k}: listed twice`);
    keys.add(k);
    if (!KINDS[p.kind] || !RANGE[p.kind]) errors.push(`${k}: no such kind`);
    if (!p.name) errors.push(`${k}: no name`);
    if (p.earn) { if (p.price || !p.earn.hint) errors.push(`${k}: an earned item has no price and a hint`); }
    else if (!(p.price >= RANGE[p.kind][0] && p.price <= RANGE[p.kind][1])) errors.push(`${k}: ${p.price} gold is outside ${RANGE[p.kind].join('-')}`);
    if (['paint', 'cloth', 'flag'].includes(p.kind) && !/^#[0-9a-f]{6}$/i.test(p.color || '')) errors.push(`${k}: needs a colour`);
    if (p.color2 && !p.pattern) errors.push(`${k}: a second colour with no pattern`);
  }
  for (const kind of Object.keys(KINDS)) {
    if (paintsOf(kind).some((p) => !p.earn) === !!KINDS[kind].gifts) errors.push(`${kind}: ${KINDS[kind].gifts ? 'a shelf of gifts that sells something' : 'nothing to buy'}`);
    if (!LIVERY_PARTS.some((part) => part.kind === kind)) errors.push(`${kind}: no part takes it`);
  }
  // earned items: locked on a fresh save, unlocked by what they say
  const fresh = { rival: { chapter: 0, flags: {} }, wardrobe: [], paints: [] };
  const earned = PAINTS.filter((p) => p.earn);
  for (const p of earned) if (isEarned(fresh, p, { charted: false, honours: 0 })) errors.push(`${keyOf(p)}: earned on a fresh save`);
  const done = { rival: { chapter: 8, flags: { dye: true } }, wardrobe: ['hat:flowerCrown'], paints: [], sightings: { seen: { aurora: { n: 3 } }, rescue: { saved: 5 }, penpal: { stage: 7 } }, home: { flowers: { picked: {}, pressed: Object.fromEntries(Array.from({ length: 61 }, (_, i) => [i, 1])) } }, eruption: { stage: 'done', quests: 4 }, yeti: { stage: 'told', best: 1 }, towns: { Lanternfall: { walked: 1, top: true }, [`far:${FAR.villages.ids.south}`]: { walked: 1, top: true } } };
  const full = { charted: true, honours: Infinity };
  for (const p of earned) if (!isEarned(done, p, full)) errors.push(`${keyOf(p)}: not earned when its rule is met`);
  // the honours' three (Phase 21): each at its count and not one short; the count comes in ctx, as charted does
  for (const { at, key } of HONOURS.rewards) {
    const [kind, id] = key.split(':'), p = P.paintInfo(kind, id);
    if (!p || p.earn?.rule !== 'honours' || isEarned(done, p, { honours: at - 1 }) || !isEarned(fresh, p, { honours: at })) errors.push(`${key}: should be in the catalogue, earned at ${at} honours and not before`);
  }
  // cinder black: the shipwright's tools (the refugees' fourth quest), and not the third
  const cinder = P.paintInfo('paint', 'cinderBlack');
  if (!cinder || isEarned({ eruption: { stage: 'done', quests: 3 } }, cinder) || isEarned({ eruption: { stage: 'run', quests: 4 } }, cinder)) errors.push("Cinder black should be earned by the refugees' fourth quest, and not before");
  // the northern lights' cloth: the third sighting, not the second; green at the foot into violet at the head
  const lights = P.paintInfo('cloth', 'northernLights');
  if (!lights || isEarned({ sightings: { seen: { aurora: { n: 2 } } } }, lights) || !isEarned({ sightings: { seen: { aurora: { n: 3 } } } }, lights)) errors.push('the Northern lights cloth should be earned by the third sighting of the northern lights, and not before');
  if (lights?.pattern !== 'fade' || !lights.color2 || liveryFor({ sail: 'northernLights' })?.sailLook?.pattern !== 'fade') errors.push('the Northern lights cloth should fade from one colour into a second, and the boat should be told so');
  if (newlyEarned(done, full).length !== earned.length) errors.push('newlyEarned should list every earned item not yet claimed');
  if (newlyEarned({ ...done, paints: earned.map(keyOf) }, full).length) errors.push('newlyEarned should skip claimed items');
  if (!ownsPaint({ paints: ['emblem:owl'] }, 'emblem', 'owl') || ownsPaint({ paints: ['emblem:owl'] }, 'figurehead', 'owl')) errors.push('the owl emblem and the owl figurehead should be owned apart');
  // liveries
  if (liveryFor(blankLivery()) !== null) errors.push('an unpainted livery should draw as the tier\'s look (null)');
  const all = Object.fromEntries(LIVERY_PARTS.map((part) => [part.id, paintsOf(part.kind).find((p) => p.pattern || p.shape)?.id || paintsOf(part.kind)[0].id]));
  const L = liveryFor(all);
  for (const part of LIVERY_PARTS) if (!L?.[part.id]) errors.push(`liveryFor left out the ${part.id}`);
  if (!L.sailLook?.pattern || !L.flagLook?.shape && !L.flagLook?.pattern) errors.push('liveryFor should carry a patterned cloth\'s look');
  if (JSON.stringify(normalizeLivery(all)) !== JSON.stringify(all)) errors.push('normalizeLivery changed a good livery');
  return { errors, note: `${PAINTS.length} items, ${earned.length} earned, ${LIVERY_PARTS.length} parts` };
}
