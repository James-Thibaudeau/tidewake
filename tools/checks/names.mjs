// A module-level name from elsewhere in the project that is used here but
// neither imported nor declared: what gets left behind when code moves files.
import { rel, files, source, lineOf, lit, NOT_MEMBER, bare, topLevel, importsOf } from './lib/source.mjs';

export default function names() {
  const errors = [];
  const own = (f) => new Set([...topLevel(source[f]), ...importsOf(source[f]).flatMap((i) => i.names.map((n) => n.local))]);
  const known = new Set(files.flatMap((f) => [...own(f)]));
  let count = 0;
  for (const f of files) {
    const code = bare(source[f]).replace(/^import .*$/gm, ''); // (`import { x as y }` is not a use of x)
    const mine = own(f);
    // (a name the regular expressions below could find is a whole word in the file: names that aren't are passed over)
    const words = new Set(code.match(/[A-Za-z_$][\w$]*/g));
    for (const name of known) {
      if (mine.has(name) || name.length < 3 || !words.has(name)) continue;
      const n = lit(name);
      // used as a value: not `x.name`, not an object key `name:`
      const use = new RegExp(NOT_MEMBER + n + '(?![\\w$]|\\s*:)').exec(code);
      if (!use) continue;
      count++;
      // …and not a local of some kind: declared, destructured, a parameter, or a method
      const local = new RegExp([
        '(?:const|let|var|function\\*?|class)\\s[^;=]*?' + NOT_MEMBER + n + '(?![\\w$])',
        '[(,{\\[]\\s*(?:\\.\\.\\.)?' + n + '\\s*(?:[,)}\\]]|=(?![=>]))',
        NOT_MEMBER + n + '\\s*=>',
        '^\\s*(?:async\\s+|static\\s+|get\\s+|set\\s+)*' + n + '\\s*\\([^)]*\\)\\s*\\{',
      ].join('|'), 'm');
      if (!local.test(code)) errors.push(`${rel(f)}:${lineOf(code, use.index)}: '${name}' is used but not imported or declared in this file`);
    }
  }
  return { errors, note: `${count} shared names` };
}
