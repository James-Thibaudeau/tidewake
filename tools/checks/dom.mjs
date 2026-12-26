// Element ids looked up by literal name exist in the page that loads the
// file (or are created in code): gallery.html for src/gallery/, index.html
// for the rest.
import { join } from 'node:path';
import { readFileSync } from '../check-runner.mjs';
import { ROOT, GALLERY, rel, files, source, lineOf } from './lib/source.mjs';

export default function dom() {
  const errors = [];
  const made = new Set();
  for (const text of Object.values(source)) {
    for (const m of text.matchAll(/\bid="([\w-]+)"|\.id\s*=\s*'([\w-]+)'/g)) made.add(m[1] || m[2]);
  }
  const idsIn = (page) => new Set([...made, ...[...readFileSync(join(ROOT, page), 'utf8').matchAll(/\bid="([^"]+)"/g)].map((m) => m[1])]);
  const pages = { 'index.html': idsIn('index.html'), 'gallery.html': idsIn('gallery.html') };
  let count = 0;
  for (const f of files) {
    const page = f.startsWith(GALLERY) ? 'gallery.html' : 'index.html';
    for (const m of source[f].matchAll(/(?:getElementById|(?<![\w$.])\$)\('([\w-]+)'\)/g)) {
      count++;
      if (!pages[page].has(m[1])) errors.push(`${rel(f)}:${lineOf(source[f], m.index)}: no element with id "${m[1]}" in ${page}`);
    }
  }
  // the Shipwrecked screen comes up over the fade-out (game.js), so it must be drawn above it
  const css = readFileSync(join(ROOT, 'style.css'), 'utf8');
  const zOf = (sel) => Number(css.match(new RegExp('^' + sel + ' \\{[^}]*?z-index: (\\d+)', 'm'))?.[1]);
  if (!(zOf('#wreckScreen') > zOf('#fade'))) errors.push(`style.css: #wreckScreen (z-index ${zOf('#wreckScreen')}) must be above #fade (${zOf('#fade')}), or a wreck ends on a blank screen`);
  return { errors, note: `${count} lookups` };
}
