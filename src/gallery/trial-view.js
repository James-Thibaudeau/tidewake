// The gallery's `trial` subject (Phase 24.6): a small town built from a kit that no port
// has yet (town-styles.js's TRIALS), so a kit can be looked at before its ports exist.
// It stands on the far harbour's own island, made warm or cold to suit the palette, and is
// drawn by the game's own streamer. `palette` picks the look (vermilion, snow, redTile);
// `at` a close look for the `spot` view (none = the whole town); the views `deck`, `crow`
// and `chart` are as the `town` subject's; `low=1` is Low and `lod=mid|far` further off.
// On foot, with the near kit, it is the `street` subject's (street-view.js: `port` a palette), which asks trialTown() for it.
import * as THREE from 'three';
import { FAR } from '../config.js';
import { islandHeight } from '../island-forms.js';
import { initProps } from '../props.js';
import { layoutTown } from '../town-layout.js';
import { TRIALS, specOf } from '../town-styles.js';
import { IslandStreamer, World } from '../world.js';

const PLACES = ['quay', 'street', 'square', 'hall', 'inn', 'houses', 'cottage', 'store', 'light', 'beach', 'wall', 'skiff', 'lantern', 'screen', 'eaves', 'ridge'];
const LODS = ['near', 'mid', 'far'], BIOME = { snow: 'cold', redTile: 'tropical' };
export const TRIAL_PARAMS = ['palette', 'at', 'low', 'lod'];
export const trialControls = () => [['palette', Object.keys(TRIALS)], ['at', PLACES], ['lod', LODS], ['low', ['1']]];

let farWorld = null;

/** The streamer, building this trial's town where it would have built a port's huts. */
class TrialStreamer extends IslandStreamer {
  buildPort(I, group, exclusions) { this.buildPier(I, group, exclusions); this.buildTown(I, group, exclusions, this.trial); }
}

/** The trial town of a palette: the far harbour's island as it would be there, the town laid out on it, and a streamer to draw it in `holder`. */
export function trialTown(palette, holder, low = false) {
  farWorld ||= new World(FAR.seed, 'far');
  const H0 = farWorld.harbour, I = { ...H0, name: palette, russet: palette === 'vermilion', biome: BIOME[palette] || H0.biome };
  const T = layoutTown(I, specOf(palette, TRIALS[palette])), S = new TrialStreamer(holder, farWorld, low ? 'low' : 'high');
  S.trial = T;
  return { I, T, S };
}

export function trialView(q, stage) {
  initProps();
  const warnings = [];
  let palette = q.palette || 'vermilion', lod = q.lod || 'near', at = q.at || 'town';
  if (!TRIALS[palette]) { warnings.push(`palette=${palette} is not on trial (${Object.keys(TRIALS).join(', ')})`); palette = 'vermilion'; }
  if (!LODS.includes(lod)) { warnings.push(`lod=${lod} is not a level of detail (${LODS.join(', ')})`); lod = 'near'; }
  const root = new THREE.Group(), holder = new THREE.Group(), { I, T, S } = trialTown(palette, holder, q.low === '1'), H = (x, z) => islandHeight(I, I.x + x, I.z + z);
  holder.position.set(-I.x, 0, -I.z);
  root.add(holder);
  stage.add(root);
  S.build(I);
  const rec = S.built.get(I);
  for (const o of rec.lod.outline) o.visible = lod !== 'far';
  for (const o of rec.lod.detail) o.visible = lod === 'near';
  for (const o of rec.lod.far) o.visible = lod === 'far';

  const D = I.dock, dir = [Math.cos(D.angle), Math.sin(D.angle)], ahead = T.ahead, foot = { x: dir[0] * D.coastR, z: dir[1] * D.coastR };
  const lens = (dist, fov) => 2 * dist * Math.tan((fov * Math.PI) / 360);
  const on = (s, d, y = 0) => { const P = T.at(s, d); return { x: P.x, y: H(P.x, P.z) + y, z: P.z }; };
  const lot = (kind, y, span, turn, pitch, n = 0) => { const L = T.lots.filter((K) => K.kind === kind)[n] || T.lots[0]; return { x: L.x, y: L.floor + y, z: L.z, span, yaw: L.yaw + turn, pitch }; };
  // (the one with the most room round it)
  const room = (B) => Math.min(...T.lots.map((L) => Math.hypot(L.x - B.x, L.z - B.z) - Math.max(L.hw, L.hd)));
  const thing = (kind, y, span, turn, pitch) => { const B = T.things.filter((K) => K.kind === kind).sort((a, b) => room(b) - room(a))[0] || T.things[0]; return { x: B.x, y: (B.y ?? H(B.x, B.z)) + y, z: B.z, span, yaw: B.yaw + turn, pitch }; };
  const height = (kind) => T.spec.kit.templates[kind].size[2];
  const spots = {
    town: { x: T.centre.x, y: T.centre.y - 1, z: T.centre.z, span: T.centre.r * 2.3, yaw: ahead + 0.45, pitch: 0.32 },
    quay: { ...on(12, 6, 3), span: 52, yaw: ahead + 0.5, pitch: 0.16 },
    street: { ...on(0, 24, 4), span: 40, yaw: ahead + 0.08, pitch: 0.2 },
    square: { x: T.square.x, y: H(T.square.x, T.square.z) + 3, z: T.square.z, span: 40, yaw: ahead - 0.45, pitch: 0.42 },
    hall: lot('church', 4, 22, 0.5, 0.12), inn: lot('tavern', 3.4, 18, 0.5, 0.12), houses: lot('house', 3.4, 22, 0.5, 0.2), cottage: lot('cottage', 2.2, 16, 0.3, 0.55), store: lot('warehouse', 3.2, 16, 0.55, 0.12),
    light: lot('lighthouse', 6, 22, 0.5, 0.05), beach: { ...on(T.spec.quay[1] + 11, 5, 1.5), span: 34, yaw: ahead + 0.35, pitch: 0.28 },
    wall: thing('pineWall', 1.4, 10, 0.2, 0.75), lantern: thing('stoneLantern', 1.2, 5, 0.3, 0.2), skiff: thing('skiff', 0.6, 9, 0.8, 0.35), screen: lot('tavern', 1.8, 8, 0.25, 0.02),
    eaves: lot('church', height('church') * 0.62, 12, 0.75, -0.05), ridge: lot('cottage', height('cottage') - 0.9, 7, 0.6, 0.3),
  };
  if (!spots[at]) { warnings.push(`at=${at} is not a place in a trial town (${PLACES.join(', ')})`); at = 'town'; }
  const cost = S.anims.find((A) => A.town).town.cost[lod], away = lod === 'far' ? { x: I.x + dir[0] * 2000, z: I.z + dir[1] * 2000 } : null;
  return {
    group: root, ground: 'sea', warnings, spot: spots[at], town: T,
    deck: { ...foot, y: 12, span: lens(300, 20), yaw: ahead, pitch: -0.027, fov: 20 }, crow: { ...foot, y: 12, span: lens(190, 26), yaw: ahead, pitch: 0.09, fov: 26 },
    chart: { x: 0, y: 0, z: 0, span: Math.min(I.bound * 2.1, 700), yaw: 0, pitch: 1.5, fov: 86 },
    note: `a town on trial (${T.style}, ${palette})${q.at ? ', ' + at : ''}: ${T.lots.length} buildings; by count ${cost.calls} draws, ${Math.round(cost.triangles)} triangles (${lod})`,
    update(dt, t, env) { S.animate(t, env.night, away, { dayT: env.dayT, wind: env.wind, dim: env.dim ?? 1 }); },
    dispose() { for (const [F, r] of [...S.built]) S.destroy(F, r); },
  };
}
