// The look-dev gallery: its page loads the same libraries as the game, the
// game never imports it, and every contact sheet asks for things that exist.
import { dirname, join, resolve } from 'node:path';
import { readFileSync } from '../check-runner.mjs';
import { ROOT, GALLERY, rel, load, files, source, lineOf, importsOf } from './lib/source.mjs';

export default async function gallery() {
  const errors = [];
  const map = (page) => readFileSync(join(ROOT, page), 'utf8').match(/<script type="importmap">([\s\S]*?)<\/script>/)?.[1].replace(/\s+/g, '');
  if (map('gallery.html') !== map('index.html')) errors.push("gallery.html: the import map differs from index.html's");
  for (const f of files) {
    if (f.startsWith(GALLERY)) continue;
    for (const imp of importsOf(source[f])) {
      if (resolve(dirname(f), imp.spec).startsWith(GALLERY)) errors.push(`${rel(f)}:${lineOf(source[f], imp.index)}: the game imports the gallery (${imp.spec})`);
    }
  }
  const { SHEETS, PAINT_PARAMS } = await load('gallery/sheets.js');
  const { LIVERY_PARTS, paintInfo } = await load('paints.js');
  const { POSES, LIGHTS, VIEWS, SEA_PLACES, ROUGH_PLACES } = await load('gallery/presets.js');
  const { SLOTS, styleInfo } = await load('cosmetics.js');
  let count = 0;
  for (const [name, S] of Object.entries(SHEETS)) {
    const { cols, cells } = S.make({});
    if (!cells.length || !(cols > 0) || S.tile?.length !== 2 || !S.about) errors.push(`sheet ${name}: needs cells, cols, a tile size and an "about" line`);
    for (const { label, q } of cells) {
      count++;
      const bad = (what) => errors.push(`sheet ${name}, cell "${label}": ${what}`);
      if (q.view && !VIEWS[q.view]) bad(`no view "${q.view}"`);
      if (q.light && !LIGHTS[q.light]) bad(`no light "${q.light}"`);
      if (q.pose && !POSES[q.pose]) bad(`no pose "${q.pose}"`);
      if (q.zone && !SEA_PLACES[q.zone]) bad(`no sea place "${q.zone}"`);
      if (q.severity != null && !(ROUGH_PLACES[q.severity] && (q.zone === 'rough' || q.zone === 'offing'))) bad(`severity "${q.severity}" needs zone rough or offing, and a zone of that severity`);
      if (q.rogue != null && !Number.isFinite(Number(q.rogue))) bad(`rogue "${q.rogue}" is not a number of seconds`);
      for (const slot of SLOTS) if (q[slot] && !styleInfo(slot, q[slot])) bad(`no ${slot} style "${q[slot]}"`);
      for (const [key, part] of Object.entries(PAINT_PARAMS)) {
        const kind = LIVERY_PARTS.find((p) => p.id === part)?.kind;
        if (q[key] && !paintInfo(kind, q[key])) bad(`no ${kind} "${q[key]}" for ${key}`);
      }
    }
  }
  return { errors, note: `${Object.keys(SHEETS).length} sheets, ${count} cells` };
}
