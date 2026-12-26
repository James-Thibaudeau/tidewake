// UI, Boat and SoundSystem are each one class joined from parts by mixin():
// no two parts (or a part and the core) define the same method, or the
// later one quietly replaces the other (util.js throws then, at load).
import { dirname, resolve } from 'node:path';
import { readFileSync } from '../check-runner.mjs';
import { rel, files, source, lineOf, lit, importsOf } from './lib/source.mjs';

export default function mixins() {
  const errors = [];
  let count = 0;
  const methodsOf = (text, cls) => {
    const start = text.search(new RegExp('^(?:export )?class ' + lit(cls) + '\\b', 'm'));
    if (start < 0) return null;
    const end = text.slice(start).search(/^\}/m);
    const body = text.slice(start, end < 0 ? undefined : start + end);
    return [...body.matchAll(/^ {2}(?:async\s+|static\s+|get\s+|set\s+)?\*?([A-Za-z_$][\w$]*)\s*\([^)]*\)\s*\{/gm)]
      .map((m) => m[1]).filter((n) => n !== 'constructor');
  };
  for (const f of files) {
    for (const call of source[f].matchAll(/^mixin\(([^)]*)\);/gm)) {
      const at = `${rel(f)}:${lineOf(source[f], call.index)}`;
      const owner = {};
      for (const cls of call[1].split(',').map((s) => s.trim())) {
        const imp = importsOf(source[f]).find((i) => i.names.some((n) => n.local === cls));
        const where = imp ? resolve(dirname(f), imp.spec) : f;
        const names = methodsOf(source[where] ?? readFileSync(where, 'utf8'), cls);
        if (!names) { errors.push(`${at}: can't find class ${cls} in ${rel(where)}`); continue; }
        for (const name of names) {
          count++;
          if (owner[name]) errors.push(`${at}: ${cls}.${name} (${rel(where)}) and ${owner[name]}.${name} share a name; one would replace the other`);
          else owner[name] = cls;
        }
      }
    }
  }
  return { errors, note: `${count} mixed-in methods` };
}
