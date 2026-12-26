// Sable's rematches at sea (race-course.js): from every port in the game's own world, before the mountain
// wakes and after, every kind of sea race finds its course under any wind, day after day. The start is in
// water a race may use, and the course stays off land, rocks, rough water and home waters all the way.
import { join } from 'node:path';
import { SRC, load, source } from './lib/source.mjs';
import { realWorld } from './lib/world.mjs';

export default async function rematch() {
  const errors = [], expect = (ok, msg) => { if (!ok && errors.length < 20) errors.push(msg); };
  const { COURSES, layCourse, rematchStart, raceWater } = await load('race-course.js');
  const { bandAt } = await load('sea-zones.js');
  const { ENCOUNTERS, FRIEND } = await load('rival-text.js');
  const { NAMES } = await load('eruption-text.js');
  const { mulberry32 } = await load('util.js');
  const { world } = await realWorld();
  const kinds = Object.keys(COURSES), races = ENCOUNTERS.filter((e) => COURSES[e.kind]);
  expect(kinds.every((k) => races.some((e) => e.kind === k)) && ENCOUNTERS.every((e) => COURSES[e.kind] || ['summit', 'relics', 'tow'].includes(e.kind)), 'every race of Sable\'s at sea should have its course in COURSES, and no other');
  expect(FRIEND.out && /rematchStart\(this\.world, port\)/.test(source[join(SRC, 'rival.js')]) && /layCourse\(this\.world, enc\.kind/.test(source[join(SRC, 'rival.js')]), 'rival.js should start a rematch at rematchStart() and lay it with layCourse()');
  let laid = 0, asked = 0, furthest = 0;
  const led = new Set();
  for (const label of ['before', 'after']) {
    if (label === 'after') world.applyEruption(true, NAMES);
    for (const P of world.ports) {
      const at = `${P.name} (${label} the mountain wakes)`, from = rematchStart(world, P);
      expect(from, `${at}: nowhere to start a rematch`);
      if (!from) continue;
      const off = Math.hypot(from.x - P.dock.x, from.z - P.dock.z);
      expect(raceWater(from.x, from.z) && bandAt(from.x, from.z) !== 'home', `${at}: a rematch starts where no race may be sailed`);
      expect(from.out ? off < 1700 : off < 301, `${at}: a rematch starts ${off.toFixed(0)} m from the dock`);
      if (from.out) { led.add(P.name); furthest = Math.max(furthest, off); }
      for (const e of races) for (let day = 1; day <= 6; day++) for (let w = 0; w < 12; w++) {
        asked++;
        const C = layCourse(world, e.kind, from, { windAngle: (w * Math.PI) / 6, rng: mulberry32((day * 7919 + e.id.length) | 0) });
        expect(C, `${at}: no room for ${e.title} on day ${day} with the wind at ${w * 30} degrees`);
        if (!C) continue;
        laid++;
        expect(C.gates.length === COURSES[e.kind].legs, `${at}: ${e.title} has ${C.gates.length} buoys`);
        let A = C.start;
        for (const B of C.gates) {
          const n = Math.ceil(Math.hypot(B.x - A.x, B.z - A.z) / 10);
          for (let i = 0; i <= n; i++) {
            const x = A.x + ((B.x - A.x) * i) / n, z = A.z + ((B.z - A.z) * i) / n;
            expect(world.heightAt(x, z) < -4 && !world.rockHit(x, z, 8) && raceWater(x, z), `${at}: ${e.title}'s course runs over land, rocks, rough water or home waters at ${x.toFixed(0)}, ${z.toFixed(0)}`);
          }
          A = B;
        }
      }
    }
    if (label === 'after') world.applyEruption(false);
  }
  expect(led.has(world.home.name), 'Port Haven lies in home waters: its rematches should start out past them');
  return { errors, note: `${races.length} races from ${world.ports.length} ports, before and after the mountain wakes: ${laid} of ${asked} courses laid; out past home waters from ${[...led].join(', ')}, ${furthest.toFixed(0)} m from the dock` };
}
