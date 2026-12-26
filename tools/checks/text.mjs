// `LINES.key`, `STEPS.key`, `CARDS.key`… used in code exist in the text module they came from.
import { dirname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { rel, files, source, lineOf, IDENT, lit, importsOf } from './lib/source.mjs';

export default async function text() {
  const errors = [];
  let count = 0;
  for (const f of files) {
    for (const imp of importsOf(source[f])) {
      if (!/-text\.js$/.test(imp.spec)) continue;
      const mod = await import(pathToFileURL(resolve(dirname(f), imp.spec)).href);
      for (const { name, local } of imp.names) {
        const table = mod[name];
        if (!table || typeof table !== 'object' || Array.isArray(table)) continue;
        const use = new RegExp('(?<![\\w$.])' + lit(local) + '\\.(' + IDENT + ')', 'g');
        for (const m of source[f].matchAll(use)) {
          count++;
          if (!(m[1] in table)) errors.push(`${rel(f)}:${lineOf(source[f], m.index)}: ${name}.${m[1]} is not defined in ${imp.spec}`);
        }
      }
    }
  }
  return { errors, note: `${count} text keys` };
}
