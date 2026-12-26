// Relative imports resolve, every imported name is exported by its target,
// and every imported name is used.
import { dirname, join, resolve } from 'node:path';
import { readFileSync, existsSync } from '../check-runner.mjs';
import { ROOT, rel, files, source, lineOf, word, bare, exportsOf, importsOf } from './lib/source.mjs';

export default function imports() {
  const errors = [];
  let count = 0;
  const html = readFileSync(join(ROOT, 'index.html'), 'utf8');
  const mapped = Object.keys(JSON.parse(html.match(/<script type="importmap">([\s\S]*?)<\/script>/)[1]).imports);
  for (const f of files) {
    const code = bare(source[f]);
    for (const imp of importsOf(source[f])) {
      const at = `${rel(f)}:${lineOf(source[f], imp.index)}`;
      for (const { local } of imp.names) {
        if (code.match(word(local)).length < 2) errors.push(`${at}: '${local}' is imported but never used`);
      }
      if (!imp.spec.startsWith('.')) {
        if (!mapped.some((b) => imp.spec === b || (b.endsWith('/') && imp.spec.startsWith(b)))) errors.push(`${at}: '${imp.spec}' is not in index.html's import map`);
        continue;
      }
      const target = resolve(dirname(f), imp.spec);
      if (!existsSync(target)) { errors.push(`${at}: ${imp.spec} does not exist`); continue; }
      const exported = exportsOf(source[target] ?? readFileSync(target, 'utf8'));
      for (const { name } of imp.names) {
        count++;
        if (name !== '*' && !exported.has(name)) errors.push(`${at}: ${rel(target)} does not export '${name}'`);
      }
    }
  }
  return { errors, note: `${count} imported names` };
}
