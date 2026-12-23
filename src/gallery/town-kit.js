// The gallery's `kit` subject (Phase 14): every template of one port's kit, in that
// port's colours, stood side by side on flat ground with a small ship and a big one in
// front for scale. Drawn by the game's own sea-town.js from a made-up layout, so the
// buildings are the ones the towns use. `port` picks the kit and the palette; `ship`
// the bigger ship's tier (the smaller is always tier 1). `port` also takes a palette no
// port has yet (town-styles.js's TRIALS: vermilion, snow, redTile), and `low=1` is Low.
import * as THREE from 'three';
import { Boat } from '../boat.js';
import { MAX_TIER } from '../boat/parts.js';
import { UPGRADES, upgradeValue } from '../config.js';
import { initProps } from '../props.js';
import { buildSeaTown } from '../sea-town.js';
import { PORTS, TRIALS, specOf, townSpec } from '../town-styles.js';
import { glowTexture } from '../world.js';

/** Whose kit `port` can ask for: every port with a town, and every palette on trial. */
export const KIT_PORTS = [...Object.keys(PORTS).filter((k) => townSpec(k)), ...Object.keys(TRIALS)];
const ROW = 64, GAP = 3.5;   // how wide a row of buildings may be, and the space between two

/** Every template of the kit in rows, smallest at the front: lots as layoutTown would make them, on flat ground. */
function kitLayout(spec) {
  const kinds = Object.keys(spec.kit.templates).sort((a, b) => spec.kit.templates[a].size[2] - spec.kit.templates[b].size[2]);
  const rows = [[]];
  let w = 0;
  for (const k of kinds) {
    const sw = spec.kit.templates[k].size[0];
    if (w && w + sw > ROW) { rows.push([]); w = 0; }
    rows[rows.length - 1].push(k); w += sw + GAP;
  }
  const lots = [];
  let z = 0;
  rows.forEach((row, ri) => {
    const T = spec.kit.templates, width = row.reduce((s, k) => s + T[k].size[0] + GAP, -GAP), depth = Math.max(...row.map((k) => T[k].size[1]));
    let x = -width / 2;
    z -= depth / 2;
    row.forEach((k, i) => {
      const [sw, sd, sh] = T[k].size;
      lots.push({ kind: k, seed: ri * 31 + i * 7 + 3, x: x + sw / 2, z, yaw: 0, mirror: false, floor: 0, base: 0, hw: sw / 2, hd: sd / 2, h: sh, row: ri, role: 'kit', footing: 'ground', steps: 0 });
      x += sw + GAP;
    });
    z -= depth / 2 + GAP * 2;
  });
  return { spec, lots, things: [], paving: [], berths: [], exclusions: [], centre: { x: 0, y: 4, z: z / 2, r: Math.max(ROW / 2, -z / 2) } };
}

/** A ship of one tier, side-on, in front of the buildings. */
function shipAt(root, tier, x) {
  const boat = new Boat(root, {}), levels = Object.fromEntries(UPGRADES.map((U) => [U.key, tier]));
  const values = Object.fromEntries(UPGRADES.map((U) => [U.key, upgradeValue(levels, U.key)]));
  boat.applyUpgrades(levels, values);
  boat.place(x, 14, Math.PI / 2);
  boat.sailLevel = 0; boat.sailVis = 0.06; boat.lookYaw = 0;
  return { boat, values };
}

export function kit(q, stage) {
  initProps();
  const warnings = [], built = KIT_PORTS;
  let name = built.find((k) => k.toLowerCase() === (q.port || 'Port Haven').toLowerCase());
  if (!name) { warnings.push(`port=${q.port} has no town built (${built.join(', ')})`); name = 'Port Haven'; }
  let tier = q.ship == null ? 5 : Number.parseInt(q.ship, 10);
  if (!(tier >= 0 && tier <= MAX_TIER)) { warnings.push(`ship=${q.ship} is not a tier (0-${MAX_TIER})`); tier = 5; }
  const spec = townSpec(name) || specOf(name, TRIALS[name]), layout = kitLayout(spec), root = new THREE.Group();
  stage.add(root);
  const town = buildSeaTown({ layout, ground: () => 0, low: q.low === '1', glowMap: glowTexture() });
  root.add(town.group);
  const ships = [shipAt(root, 1, -14), shipAt(root, tier, 14)];
  return {
    group: root, ground: 'floor', warnings,
    note: `${name}'s kit (${spec.style}, ${spec.palette}): ${layout.lots.map((L) => L.kind).join(', ')}; ships of tier 1 and ${tier}`,
    update(dt, t, env) {
      town.update(t, env.night, null, { dayT: env.dayT, wind: env.wind, dim: env.dim ?? 1 });
      for (const { boat, values } of ships) { boat.relWind = 1.8; boat.efficiency = 0; boat.wakeMat.uniforms.uLight.value.copy(env.light); boat.animate(dt, t, { angle: 0, strength: 0.85 }, 1, env.night, values); }
    },
    dispose() { town.dispose(); for (const { boat } of ships) boat.dispose(); },
  };
}
