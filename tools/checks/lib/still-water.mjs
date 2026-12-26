// Still water ashore on one level (still-water.js), as the `still` group looks at it: on the islands it makes up, and on
// the game's own as the `plans` group lays them out.
import { load } from './source.mjs';

/** A look-over of levels for the `still` group: `hold(L, what)` each one; `errors` and `tally` are what it found. */
export async function stillLook() {
  const { CALM, calmK, stillWater, segDist } = await load('ashore/still-water.js');
  const errors = [], tally = { stones: 0, levels: 0, strips: 0, steep: [], byPlan: {} };
  let steep = 0;
  // ---- one level: every piece standing in the sea still, round its foot as well as its middle; at most CALM.max strips;
  // and from every strip out to the open sea, no step steeper than a fade over CALM.spread metres allows
  const hold = (L, what) => {
    const calm = stillWater(L), T = L.T;
    tally.levels++;
    if (calm.rows > CALM.max) errors.push(`${what}: ${calm.rows} rows of stepping stones in the sea, still water for ${CALM.max}`);
    for (const p of L.pieces) {
      if (!(T.groundAt(p.cx, p.cz) < 0 || p.foot.some(([x, z]) => T.groundAt(x, z) < 0))) continue;
      tally.stones++; tally.byPlan[L.plan] = (tally.byPlan[L.plan] || 0) + 1;
      const worst = Math.max(...[[p.cx, p.cz], ...p.foot].map(([x, z]) => calmK(calm, x, z)));
      if (worst > 1e-6) errors.push(`${what}: the ${p.kind} at ${p.cx.toFixed(1)}, ${p.cz.toFixed(1)} stands in ${(worst * 100).toFixed(0)}% of the swell`);
    }
    for (const s of calm.strips) {
      tally.strips++;
      // (the strips alone: the lagoon's circle keeps the moat's fade, at a beach)
      const mx = (s.ax + s.bx) / 2, mz = (s.az + s.bz) / 2, own = { r: 0, strips: calm.strips };
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        let prev = calmK(own, mx, mz);
        for (let d = 0.5; d < s.r + CALM.spread + Math.hypot(s.bx - s.ax, s.bz - s.az) / 2 + 6; d += 0.5) {
          const k = calmK(own, mx + Math.cos(a) * d, mz + Math.sin(a) * d);
          steep = Math.max(steep, Math.abs(k - prev) / 0.5);
          prev = k;
        }
        // (and the open sea beyond it: the swell all there once clear of the strip)
        const far = s.r + CALM.spread + 0.01, x = mx + Math.cos(a) * (far + Math.hypot(s.bx - s.ax, s.bz - s.az)), z = mz + Math.sin(a) * (far + Math.hypot(s.bx - s.ax, s.bz - s.az));
        if (segDist(x, z, s.ax, s.az, s.bx, s.bz) >= far && calm.strips.every((o) => segDist(x, z, o.ax, o.az, o.bx, o.bz) >= o.r + CALM.spread) && (calm.r <= 0 || Math.hypot(x - calm.x, z - calm.z) >= calm.r + CALM.fade) && calmK(calm, x, z) !== 1) errors.push(`${what}: the swell is not back past a strip of still water`);
      }
    }
    tally.steep = [steep];
  };
  return { hold, errors, tally };
}
