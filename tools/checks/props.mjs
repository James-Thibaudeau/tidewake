// Every prop a level or the sea can ask for by name is one props.js makes. The drawers
// bucket decor by name and draw PROPS[name]: a missing one throws (generated levels,
// the sea) or is quietly left out (the landmark levels). Read from the source: the
// names in `buckets.x` and `buckets[...]`, `put('x'`, `type = ...`, the [name, weight]
// tables and `boulder: 'x'` in any file that draws PROPS[type], and `PROPS.x` and
// `propMesh('x'` anywhere.
import { join } from 'node:path';
import { SRC, rel, files, source, lineOf } from './lib/source.mjs';

export default function props() {
  const errors = [];
  const block = source[join(SRC, 'props.js')].match(/Object\.assign\(PROPS, \{([\s\S]*?)\}\);/);
  if (!block) return { errors: ['props.js: initProps() no longer fills PROPS with Object.assign(PROPS, { ... })'], note: 'crashed' };
  const made = new Set([...block[1].matchAll(/(\w+):/g)].map((m) => m[1]));
  const quoted = (s) => [...s.matchAll(/'([A-Za-z]\w*)'/g)].map((m) => m[1]);
  const asked = new Map();
  const ask = (f, index, name) => { if (!asked.has(name)) asked.set(name, `${rel(f)}:${lineOf(source[f], index)}`); };
  const drawers = [];
  for (const f of files) {
    const t = source[f];
    for (const m of t.matchAll(/PROPS\.(\w+)/g)) ask(f, m.index, m[1]);
    for (const m of t.matchAll(/propMesh\('(\w+)'/g)) ask(f, m.index, m[1]);
    if (!/PROPS\[type\]/.test(t)) continue;
    drawers.push(rel(f));
    for (const m of t.matchAll(/buckets\.(\w+)/g)) ask(f, m.index, m[1]);
    for (const re of [/buckets\[([^\]]*)\]/g, /\bput\(\s*('\w+')/g, /\btype = (?!=)([^;]*)/g, /\[\s*('\w+')\s*,\s*[\d.]+\s*\]/g, /\bboulder: ('\w+')/g]) {
      for (const m of t.matchAll(re)) for (const n of quoted(m[1])) ask(f, m.index, n);
    }
  }
  for (const [name, at] of asked) if (!made.has(name)) errors.push(`${at}: asks for the prop '${name}', which props.js doesn't make (PROPS.${name})`);
  // (so the reading can't quietly stop finding anything)
  if (drawers.length < 7 || asked.size < 15) errors.push(`only ${drawers.length} files draw props by name and ${asked.size} names were found: has the way decor is drawn changed?`);
  return { errors, note: `${asked.size} props asked for in ${drawers.length} drawers, ${made.size} made` };
}
