// Honours from the console (debug.js; Phase 21): `tidewake.debug.honours()` prints the table (earned and
// when, how far along, what each rule reads), `debug.honour(id)` earns one by its proof, banner and all,
// and `debug.honours('reset')` empties the record, so the next look is an old save's (one count banner).
// The game's side is honours.js; the rules honours-rules.js.
import { HONOUR_LIST, progress } from './honours-rules.js';
import { HONOUR_TEXT } from './honours-text.js';

const reads = (h) => String(h.when).replace(/\s+/g, ' ').slice(0, 90);

/** The table, one row an honour: printed with console.table and returned. */
export function honoursTable(g) {
  const H = g.honours, d = g.state, W = H.facts, got = H.rec.got;
  const rows = HONOUR_LIST.map((h) => {
    const p = progress(d, W, h.id);
    return {
      id: h.id, name: HONOUR_TEXT[h.id]?.name || '',
      kind: h.waits ? `waits ${h.waits}` : h.secret ? 'secret' : h.hidden ? 'hidden' : '',
      earned: h.id in got ? (got[h.id] ? `day ${got[h.id]}` : 'before') : '',
      holds: !h.waits && !!h.when(d, W),
      along: p ? `${p.n} of ${p.of}` : '',
      reads: reads(h),
    };
  });
  console.table(rows);
  const rec = H.rec;
  console.log(`${H.count} counted; fresh: ${rec.fresh.length}; caught (untold): ${rec.caught}; queued: ${H.queue.length}; noted: ${Object.keys(rec.noted).join(', ') || 'nothing'}`);
  return rows;
}
