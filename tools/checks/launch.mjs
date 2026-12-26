// Grandfather's ship launched and sailed (Phase 10.4): she is a hull style bigger than any tier and
// changes no stat, her words are whole, a save of any age says which ship you sail (your own, until
// she is launched and sailed home), she floats before the ways run out and slides into deep water
// clear of the pier, the sail with Grandma has somewhere to go, and she fits at every port's dock.
import { join } from 'node:path';
import { SRC, load, source } from './lib/source.mjs';
import { realWorld } from './lib/world.mjs';

export default async function launch() {
  const errors = [], expect = (ok, msg) => { if (!ok) errors.push(msg); };
  const RR = await load('restore-rules.js'), { LAUNCH } = await load('restore-text.js'), { STORY_ART } = await load('ui/icons.js');
  const { migrate } = await load('save.js'), { AGROUND } = await load('config.js'), P = await load('paints.js');
  const { world, islandHeight } = await realWorld();
  const L = await load('town-layout.js');
  // ---- the hull style (boat/parts.js draws, so it is read as text): the last of seven, the biggest, with a stem
  const parts = source[join(SRC, 'boat', 'parts.js')];
  const scales = JSON.parse(parts.match(/export const SIZE_SCALE = (\[[^\]]+\]);/)?.[1] || '[]');
  const his = Number(parts.match(/export const HIS = (\d+);/)?.[1]), tiers = Number(parts.match(/export const MAX_TIER = (\d+);/)?.[1]);
  const styles = parts.slice(parts.indexOf('export const HULL_STYLE = ['), parts.indexOf('export const GOLD')).split('\n').filter((l) => /^\s+\{ hull: '#/.test(l));
  expect(his === tiers + 1 && scales.length === his + 1 && styles.length === his + 1, `his ship should be the style after the ${tiers + 1} tiers in SIZE_SCALE and HULL_STYLE (HIS ${his}, ${scales.length} sizes, ${styles.length} styles)`);
  expect(scales[his] > Math.max(...scales.slice(0, his)) && scales[his] <= 1.5, `his ship should be bigger than any tier (${scales[his]} against ${Math.max(...scales.slice(0, his))}), and not past 1.5`);
  expect(/figure: \{ base: 'lady'/.test(styles[his] || '') && /emblem: 'flower'/.test(styles[his] || ''), 'his ship needs her own figurehead and the pressed flower on her mainsail');
  expect(/lady: \(\) =>/.test(source[join(SRC, 'boat', 'figureheads.js')]) && /\n  flower\(g, c\)/.test(source[join(SRC, 'boat', 'marks.js')]), 'her figurehead (figureheads.js) or her flower (marks.js) is not drawn');
  expect(!P.paintInfo('emblem', 'flower') && !P.paintInfo('figurehead', 'lady'), 'her flower and her figurehead are hers alone: not for sale in the paint yard');
  // (nothing she is made of may touch a stat: the boat's numbers come from applyUpgrades' values alone)
  const rig = source[join(SRC, 'boat', 'rig.js')], hisSrc = source[join(SRC, 'boat', 'his-ship.js')], launchSrc = source[join(SRC, 'launch.js')];
  expect(/this\.maxHealth = values\.hull;/.test(rig) && !/maxHealth|lanternRange|_values|\bup\./.test(hisSrc), 'his ship must not set a stat (boat/his-ship.js)');
  expect(!/upgrades\.\w+\s*[+\-*]?=|banked\s*[+\-]=|maxHealth\s*=/.test(launchSrc), 'the launch must not change an upgrade, the gold or the hull (launch.js)');
  expect(/this\.style = his \? HIS : lv\.hull;/.test(rig), 'the hull style should be the tier, or HIS (boat/rig.js applyUpgrades)');
  // ---- the words
  for (const [k, C] of Object.entries(LAUNCH.cards)) expect(C.title && C.text && STORY_ART[C.art], `the launch's "${k}" card needs a title, text and a picture`);
  const words = JSON.stringify(LAUNCH);
  expect(!/[‘’“”]/.test(words) && !/\{(?!captain\})\w+\}/.test(words), 'restore-text.js LAUNCH: curly quotes, or a blank the game does not fill in');
  for (const says of [...Object.values(LAUNCH.cards).map((C) => C.text), LAUNCH.rock.says].flatMap((t) => t.match(/"[^"]+"/g) || [])) expect(says.length <= 182, `Grandma's line is over 180 characters: ${says}`);
  for (const k of ['launch', 'out', 'back']) expect(LAUNCH.quest[k]?.title && LAUNCH.quest[k].text && LAUNCH.quest[k].target, `the launch's quest needs its "${k}" step`);
  // ---- the save: which ship, and how far the sail with Grandma has got
  const fresh = RR.blankRestore();
  expect(fresh.ship === 'own' && fresh.sail === RR.SAIL.out && !RR.canSwitch(fresh), 'a new voyage sails your own ship');
  const old = migrate({ upgrades: { hull: 5 }, livery: { hull: 'tarBlack' } });
  expect(old.restore.ship === 'own' && old.livery.hull === 'tarBlack' && JSON.stringify(old.restore.livery) === JSON.stringify(P.blankLivery()), 'an old save keeps its own boat and its paint, and his ship starts unpainted');
  const cases = [
    [{ stage: 6, ship: 'his', sail: 2 }, 'own', 0, false],                 // not launched: your own
    [{ stage: 7 }, 'his', 0, false],                                        // launched: the sail with Grandma is on his ship
    [{ stage: 7, sail: 1, ship: 'own' }, 'his', 1, false],
    [{ stage: 7, sail: 2, ship: 'own' }, 'own', 2, true],                   // sailed home: whichever you chose
    [{ stage: 7, sail: 2, ship: 'his' }, 'his', 2, true],
    [{ stage: 7, sail: 9, ship: 'theirs' }, 'own', 2, true],
    [{ stage: 7, sail: 'x' }, 'his', 0, false],
  ];
  for (const [rec, ship, sail, sw] of cases) {
    const m = migrate({ restore: rec }).restore;
    expect(m.ship === ship && m.sail === sail && RR.canSwitch(m) === sw, `restore ${JSON.stringify(rec)} should come through sailing ${ship}, sail ${sail}${sw ? ', free to change ships' : ''}, not ${JSON.stringify(m)}`);
  }
  const painted = migrate({ restore: { stage: 7, sail: 2, ship: 'his', livery: { hull: 'seaGreen', sail: 'nope', figurehead: 'owl' } }, livery: { hull: 'plum' } });
  expect(painted.restore.livery.hull === 'seaGreen' && painted.restore.livery.sail === null && painted.restore.livery.figurehead === 'owl' && painted.livery.hull === 'plum', 'each ship keeps its own paint, with anything unknown dropped');
  const once = JSON.stringify(painted);
  expect(once === JSON.stringify(migrate(JSON.parse(once))), 'migrating a launched ship twice changed the save');
  // ---- the slide, in the game's own world: afloat before the run is over, into deep water, clear of the pier
  const T = RR.LAUNCH_RULES, I = world.home, town = L.layoutTown(I), lot = town?.reserved.find((R) => R.name === 'slipway');
  if (!lot) { errors.push("Port Haven's town holds no slipway lot"); return { errors, note: 'no slipway' }; }
  const H = (x, z) => islandHeight(I, I.x + x, I.z + z), F = RR.slipwayFrame(lot, H), S = RR.SHIP;
  const floats = (F.y + T.draft) / Math.sin(F.pitch);
  expect(floats < T.run, `she should be afloat before her run down the ways is over: afloat at ${floats.toFixed(0)} m of ${T.run}`);
  let shallow = -Infinity;
  for (let d = floats; d <= T.run + T.drift; d += 2) for (const z of [-S.half, 0, S.half]) { const A = F.ship(0, 0, (z - d) / Math.cos(F.pitch)); shallow = Math.max(shallow, H(A.x, A.z)); }
  expect(shallow < -T.draft, `once afloat she needs ${T.draft} m of water under her all the way out: the bed comes up to ${shallow.toFixed(2)} m`);
  const end = F.at(0, RR.WAYS.at + (T.run + T.drift) / 2), path = { x: end.x, z: end.z, yaw: lot.yaw, hw: S.r + 0.5, hd: (T.run + T.drift) / 2 + S.half };
  const hit = [...town.lots, { ...town.pier, kind: 'pier' }].filter((K) => K !== lot && L.lotsOverlap(path, K, 0.3));
  expect(!hit.length, `her way down to the water runs into ${hit.map((K) => K.kind).join(', ')}`);
  expect(T.sunset > 0.68 && T.sunset < 0.76 && T.early > 0 && T.bottle + T.slide + T.sky < 40, 'the launch should be under 40 s, and the sail at sunset');
  // ---- the sail with Grandma: the rock is a short sail from home, with water for her to pass it in
  const W = world.wreck.searchPoint, D = I.dock, far = Math.hypot(W.x - D.x, W.z - D.z), k = scales[his];
  expect(far > 200 && far < 1500, `the rock where she lay should be a short sail round the point from Port Haven's dock, not ${far.toFixed(0)} m`);
  const probes = [[3.6, 0], [1.2, 1.3], [1.2, -1.3], [-2.9, 0.9], [-2.9, -0.9], [-4.1, 0]];   // boat.js simulate's, and her gallery
  const fits = (x, z, h) => probes.every(([f, r]) => world.heightAt(x + (Math.sin(h) * f - Math.cos(h) * r) * k, z + (Math.cos(h) * f + Math.sin(h) * r) * k) < AGROUND);
  let room = 0;
  for (let a = 0; a < 24; a++) { const x = W.x + Math.cos(a * Math.PI / 12) * (T.rock - 15), z = W.z + Math.sin(a * Math.PI / 12) * (T.rock - 15); if (fits(x, z, a) && !world.rockHit(x, z, 4 * k)) room++; }
  expect(room >= 8 && T.rock > 40, `she needs open water to pass within ${T.rock} m of the rock: clear at only ${room} of 24 bearings`);
  // ---- every port's dock: afloat at her berth, and her side clear of the pier
  let tight = Infinity;
  for (const B of world.islands.filter((B) => B.dock && !B.wreck)) {
    expect(fits(B.dock.x, B.dock.z, B.dock.heading), `${B.name}: his ship is aground at the dock`);
    tight = Math.min(tight, 6 - 2.5 - (1.15 + 0.18 + 0.25) * k);   // the berth is 6 m off the pier's middle, the pier's end 5 m wide (world.js dockFor, buildPier)
  }
  expect(tight > 0.5, `his ship's side should clear a pier by half a metre at least, not ${tight.toFixed(2)} m`);
  return { errors, note: `his ship ${scales[his]}× against ${Math.max(...scales.slice(0, his))}× for the biggest tier; afloat ${floats.toFixed(0)} m down the ways of a ${T.run} m run, never less than ${(-shallow).toFixed(1)} m of water under her; the rock ${far.toFixed(0)} m from the dock, open on ${room} of 24 bearings; ${cases.length + 3} saves; ${tight.toFixed(1)} m clear of a pier at her berth` };
}
