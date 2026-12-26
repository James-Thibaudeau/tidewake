#!/usr/bin/env node
// Checks that need no browser and no dependencies:
//
//   node tools/check.mjs            everything: each group in a process of its own, several at a time (a few
//                                   minutes from cold; a group whose inputs haven't changed since it passed is
//                                   not run again: tools/check-runner.mjs)
//   node tools/check.mjs --fresh    everything, cached or not
//   node tools/check.mjs imports    one group: syntax | imports | names | mixins | text | dom | gallery | props | render | save | home | crew | honours | restore | launch | paints | fireworks | sea | seashadow | aurora | castaway | penpal | music | seazones | foam | rematch | rogue | ride | layout | climb | critters | plans | flowers | grove | archway | temple | cinderhorn | frostspire | ladders | boulders | vines | run | tumbledown | saltmarsh | eruption | towns | townwalk | townplay | townfolk | forms | ridge | yeti | dive | divelife | far
//   node tools/check.mjs layout 500 layouts for 500 synthetic islands (default 150)
//   node tools/check.mjs far write  writes tools/far-baseline.json (only when the far sea is meant to change)
//
// Run it after every change. It catches the mistakes that otherwise only show
// up as a blank page: a syntax error, an import of a name the other module
// doesn't export, a helper left behind when code moved to another file, a
// text key or element id that doesn't exist, a save that no longer migrates,
// a firework that makes no sparks or a finale too big for the sky to hold,
// a sea event that could turn up in the wrong place, northern lights by day,
// through cloud or south of the cold, or that never go out, a tune with a note out
// of its key or its instrument's range, music that flips at a zone's edge, sea zones that leave home
// out, put rough water over a port or a landing, or disagree between the CPU
// and the shaders, a rogue wave that the boat and the shaders see differently,
// that never arrives or costs the wrong share of the hull, ice outside the
// Reach, a wave set the boat rides too hard or too gently, an ashore
// layout that fails its own validation, a volley of fireballs with no way
// out, a world that moved when Saltmarsh's mountain was raised, and a port
// town with a house in the water, on the slipway or over its budget, and
// baked data for the ridge walk that is no longer the PR1 (a gap in the path,
// a summit at the wrong height, a Stairway to Heaven that climbs or bends),
// and a ladder you can't get onto, get off, or that takes hold of you when
// you only meant to walk by, and a boulder that moves when you brush past it,
// can be left where it can't be pushed on, or serves a ledge you could jump to,
// and a boulder run with an obstacle round a blind bend, a way past too narrow,
// a mistake that ends it by itself, or anywhere a runner is left stuck,
// and a dive site in a pier's way, past its hose or longer than its air, and a
// jellyfish or a moray whose bump leaves you somewhere you can't walk on from.
//
// The source is read with regular expressions, not a parser. `imports` and
// `names` rely on the house style: one-line `import { … } from '…';` and
// top-level declarations starting in column 0.
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { readFileSync, readdirSync, existsSync, watchSources, runChild, runGroups } from './check-runner.mjs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(ROOT, 'src');
const GALLERY = join(SRC, 'gallery') + sep; // the look-dev gallery: its own page, gallery.html
const rel = (f) => relative(ROOT, f);
const execFileAsync = promisify(execFile);
const load = (f) => import(pathToFileURL(join(SRC, f)).href);

function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(join(dir, e.name)) : e.name.endsWith('.js') ? [join(dir, e.name)] : []);
}
// (as views that note which files a group looks at: check-runner.mjs)
const { files, source } = watchSources(walk(SRC), Object.fromEntries(walk(SRC).map((f) => [f, readFileSync(f, 'utf8')])));
const lineOf = (text, index) => text.slice(0, index).split('\n').length;

// ------------------------------------------------------------------ parsing
const IDENT = '[A-Za-z_$][\\w$]*';
/** A name, escaped for use inside a RegExp. */
const lit = (name) => name.replace(/[$]/g, '\\$&');
/** Matches `name` as a whole identifier that is not a property access (`x.name`). */
const NOT_MEMBER = '(?<![\\w$])(?<!(?<!\\.)\\.)'; // not `x.name`, but `...name` is fine
const word = (name, flags = 'g') => new RegExp(NOT_MEMBER + lit(name) + '(?![\\w$])', flags);

/** Template literals with their text blanked, keeping the code inside ${…}. */
function bareTemplates(text) {
  let out = '';
  const stack = []; // 'T' = inside template text; a number = brace depth inside ${…}
  for (let i = 0; i < text.length; i++) {
    const ch = text[i], top = stack[stack.length - 1];
    if (top === 'T') {
      if (ch === '\\') { out += '  '; i++; }
      else if (ch === '`') { stack.pop(); out += ch; }
      else if (ch === '$' && text[i + 1] === '{') { stack.push(0); out += '${'; i++; }
      else out += ch === '\n' ? ch : ' ';
    } else {
      if (ch === '`') stack.push('T');
      else if (typeof top === 'number' && ch === '{') stack[stack.length - 1]++;
      else if (typeof top === 'number' && ch === '}') { if (top === 0) stack.pop(); else stack[stack.length - 1]--; }
      out += ch;
    }
  }
  return out;
}

/** Source with comments and the contents of strings blanked (line numbers kept). */
function bare(text) {
  const blank = (m) => m.replace(/[^\n]/g, ' ');
  return bareTemplates(text)
    .replace(/\/\*[\s\S]*?\*\//g, blank)
    .replace(/'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"/g, (m) => m[0] + ' '.repeat(m.length - 2) + m[0])
    .replace(/(^|[^:\\])\/\/.*$/gm, (m, before) => before + ' '.repeat(m.length - before.length));
}

/** Names declared at the top level of a module (column 0). */
function topLevel(text) {
  const names = new Set();
  const decl = new RegExp('^(?:export\\s+)?(?:async\\s+)?(?:function\\*?|class|const|let|var)\\s+(' + IDENT + ')', 'gm');
  for (const m of text.matchAll(decl)) names.add(m[1]);
  // one-line `const A = 1, B = 2;` declares several names
  for (const m of text.matchAll(/^(?:export\s+)?(?:const|let|var)\s+(.*);[ \t]*(?:\/\/.*)?$/gm)) {
    let depth = 0, flat = '';
    for (const ch of bare(m[1]).replace(/`[^`]*`/g, '0')) {
      if ('([{'.includes(ch)) depth++;
      else if (')]}'.includes(ch)) depth--;
      else if (depth === 0) flat += ch;
    }
    for (const d of flat.split(',')) {
      const name = d.match(new RegExp('^\\s*(' + IDENT + ')\\s*='))?.[1];
      if (name) names.add(name);
    }
  }
  return names;
}

/** Names a module exports (declarations, `export { a, b as c }`, default). */
function exportsOf(text) {
  const names = new Set();
  for (const line of text.split('\n')) {
    if (!line.startsWith('export')) continue;
    for (const n of topLevel(line)) names.add(n);
  }
  for (const m of text.matchAll(/^export\s*\{([^}]*)\}/gm)) {
    for (const part of m[1].split(',')) {
      const name = part.trim().split(/\s+as\s+/).pop();
      if (name) names.add(name);
    }
  }
  if (/^export\s+default\b/m.test(text)) names.add('default');
  return names;
}

/** Every static import in a module: { spec, names: [{ name, local }], index }. */
function importsOf(text) {
  const out = [];
  for (const m of text.matchAll(/^import\s+([^;]*?)\s+from\s+['"]([^'"]+)['"]/gm)) {
    const clause = m[1], names = [];
    const braces = clause.match(/\{([^}]*)\}/);
    if (braces) {
      for (const part of braces[1].split(',')) {
        const [name, local] = part.trim().split(/\s+as\s+/);
        if (name) names.push({ name, local: local || name });
      }
    }
    const star = clause.match(/\*\s+as\s+([\w$]+)/)?.[1];
    if (star) names.push({ name: '*', local: star });
    const def = clause.replace(/\{[^}]*\}/, '').replace(/\*\s+as\s+[\w$]+/, '').replace(/,/g, '').trim();
    if (def) names.push({ name: 'default', local: def });
    out.push({ spec: m[2], names, index: m.index });
  }
  return out;
}

/**
 * The game's own world, built in Node. world.js needs three.js for what it draws, but
 * the half that lays the archipelago out (everything above its "rendering" line) only
 * needs config.js, util.js, island-forms.js, sea-zones.js, island-names.js, far-rules.js, ashore/island-moves.js (each island's moves), ashore/set-pieces.js (its set piece)
 * and numbers from the art files; so that half
 * is loaded on its own, with the art's names stood in for (they only move a landmark's
 * own rocks). Returns { World, world } and everything island-forms.js exports.
 */
let builtWorld = null;
async function realWorld() {
  if (builtWorld) return builtWorld;
  let text = source[join(SRC, 'world.js')];
  const cut = text.indexOf('// ---------------------------------------------------------------- rendering');
  if (cut < 0) throw new Error('world.js: the "rendering" line that ends its layout half has gone (update realWorld in tools/check.mjs)');
  const stubs = [];
  text = text.slice(0, cut).replace(/^import (.*) from '(.*)';$/gm, (m, clause, spec) => {
    if (/^\.\/(config|util|island-forms|sea-zones|island-names|far-rules|far-text|far-harbour|ashore\/island-moves|ashore\/set-pieces)\.js$/.test(spec)) return `import ${clause} from '${pathToFileURL(join(SRC, spec)).href}';`;
    for (const n of clause.replace(/\* as /, '').replace(/[{}]/g, '').split(',')) if (n.trim()) stubs.push(n.trim());
    return '';
  });
  const head = `const __stub = new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 1 : k === Symbol.iterator ? function* () {} : __stub), apply: () => __stub });\nconst ${stubs.map((n) => `${n} = __stub`).join(', ')};\n`;
  const M = await import('data:text/javascript;base64,' + Buffer.from(head + text).toString('base64'));
  const { WORLD_SEED } = await load('config.js');
  return (builtWorld = { ...M, ...(await load('island-forms.js')), world: new M.World(WORLD_SEED) });
}

/**
 * An island of the game's own world laid out from one landing, once for every group that asks (plans, flowers
 * and ladders all lay out the islands facing home, and plans lays the coastal ones out facing home twice). Keyed
 * by what the island is now, so one changed since (the eruption) is laid out again. Every caller gets its own
 * copy of the colliders, which the test climber's crumbling rock moves; nothing else in a layout is changed by
 * a check. `work`: the controller's steps the layout took (its tests of vines, boulders and the rest), as first laid out.
 */
const laidOut = new Map();
async function worldLayout(I, landingAngle) {
  const { layoutLevel } = await load('ashore/modules.js'), { work } = await load('ashore/controller.js');
  const key = JSON.stringify([landingAngle, I.form?.kind, Object.entries(I).filter(([, v]) => v === null || (typeof v !== 'object' && typeof v !== 'function'))]);
  let L = laidOut.get(key);
  if (!L) { const s0 = work.steps; laidOut.set(key, (L = layoutLevel(I, { landingAngle }))); L.work = work.steps - s0; }
  return { ...L, colliders: L.colliders.map((c) => ({ ...c, ...(c.c && { c: [...c.c] }), ...(c.min && { min: [...c.min], max: [...c.max] }) })) };
}

/** The world as main built it before any island had a shape (Phase 11.1): what `forms` holds it to. */
const worldBaseline = () => JSON.parse(readFileSync(join(ROOT, 'tools', 'world-baseline.json'), 'utf8'));

/**
 * A sea's zones on the GPU and on the CPU (sea-zones.js, makeSea): its shader's text (`M.glsl`) has one line a
 * zone that says what its table says, and run as the graphics card would it gives what the CPU gives all over
 * the sea. Each line is read back and worked out by hand. Returns how many points were compared.
 */
function zonesAgree(M, ROUGH, errors) {
  const glsl = M.glsl, k = [1, 1, 0];
  if (!glsl.includes(`uniform vec2 uSeaZone[${M.zones.length}];`) || M.at.length !== M.zones.length * 2 || !glsl.includes('k.z *= uSeaFloor;')) errors.push('uSeaZone does not have one centre for each zone, or the floor is not scaled by uSeaFloor');
  const num = '(-?[\\d.]+)';
  const line = new RegExp(`d = (distance\\(w, uSeaZone\\[(\\d+)\\]\\)|max\\(abs\\(w\\.x - uSeaZone\\[(\\d+)\\]\\.x\\), abs\\(w\\.y - uSeaZone\\[\\d+\\]\\.y\\)\\)); s = (?:smoothstep\\(${num}, ${num}, d\\) \\* )?\\(1\\.0 - smoothstep\\(${num}, ${num}, d\\)\\)( \\* calm)?;`
    + `(?: k\\.xy \\*= mix\\(vec2\\(1\\.0\\), vec2\\(${num}, ${num}\\), s\\);)?(?: look\\.x = max\\(look\\.x, ${num} \\* s\\);)?(?: k\\.z = max\\(k\\.z, ${num} \\* s\\); look\\.y = max\\(look\\.y, ${num} \\* s\\);)?(?: calm \\*= smoothstep\\(${num}, ${num}, d\\);)? // (\\w+)`, 'g');
  const lines = [...glsl.matchAll(line)].map((m) => {
    const n = (v) => (v == null ? null : Number(v));
    return { edge: m[3] != null, i: n(m[2] ?? m[3]), in0: n(m[4]), in1: n(m[5]), out0: n(m[6]), out1: n(m[7]), calm: !!m[8], wave: n(m[9]), swell: n(m[10]), shallow: n(m[11]), floor: n(m[12]), look: n(m[13]), p0: n(m[14]), p1: n(m[15]), id: m[16] };
  });
  if (lines.length !== M.zones.length) errors.push(`the shader has ${lines.length} zone lines for ${M.zones.length} zones`);
  const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  lines.forEach((L, row) => {
    const R = M.zones[L.i];
    if (!R || R.id !== L.id || L.i !== row) { errors.push(`shader zone line ${row} is "${L.id}" (uSeaZone[${L.i}]), the table says "${M.zones[row]?.id}"`); return; }
    const fin = R.fadeIn ?? R.fade, pocket = !!R.severity && R.inner > 0 && !R.edge;
    const same = L.edge === !!R.edge && L.calm === !!R.edge && L.out0 === R.outer && L.out1 === R.outer + R.fade && (R.inner > 0 ? L.in0 === R.inner - fin && L.in1 === R.inner : L.in0 == null)
      && (L.wave ?? 1) === R.wave && (L.swell ?? 1) === R.swell && (L.shallow ?? 0) === (R.shallow || 0)
      && (R.severity ? L.floor === ROUGH.floor[R.severity] && Math.abs(L.look - R.severity / 3) < 1e-6 : L.floor == null)
      && (pocket ? L.p0 === R.inner - fin && L.p1 === R.inner : L.p0 == null);
    if (!same) errors.push(`${R.id}: the shader's numbers are not the table's`);
  });
  // the shader's lines, run as the graphics card would
  const shaderSea = (x, z) => {
    let wave = 1, swell = 1, floor = 0, shallow = 0, calm = 1;
    for (const L of lines) {
      const cx = M.at[L.i * 2], cz = M.at[L.i * 2 + 1];
      const d = L.edge ? Math.max(Math.abs(x - cx), Math.abs(z - cz)) : Math.hypot(x - cx, z - cz);
      const sK = (L.in0 == null ? 1 : sstep(L.in0, L.in1, d)) * (1 - sstep(L.out0, L.out1, d)) * (L.calm ? calm : 1);
      if (L.wave != null) { wave *= 1 + (L.wave - 1) * sK; swell *= 1 + (L.swell - 1) * sK; }
      if (L.shallow != null) shallow = Math.max(shallow, L.shallow * sK);
      if (L.floor != null) floor = Math.max(floor, L.floor * sK);
      if (L.p0 != null) calm *= sstep(L.p0, L.p1, d);
    }
    return [wave, swell, floor, shallow];
  };
  let compared = 0;
  compare: for (let x = -M.half; x <= M.half; x += 125) for (let z = -M.half; z <= M.half; z += 125) {
    const gpu = shaderSea(x, z), S = M.seaAt(x, z), cpu = [...M.waveFactors(x, z, k), S.shallow];
    compared++;
    if (gpu.some((v, j) => Math.abs(v - cpu[j]) > 1e-6) || cpu[0] !== S.wave || cpu[1] !== S.swell || cpu[2] !== S.floor) { errors.push(`the shader and the CPU disagree at ${x}, ${z}: ${gpu.map((v) => v.toFixed(4))} and ${cpu.map((v) => v.toFixed(4))}`); break compare; }
  }
  // the open sea, measured from the sea's port (Port Haven at 0, 0 is length(w))
  const O = M.origin, from = O.x || O.z ? ` - vec2\\(${num}, ${num}\\)` : '';
  const openLine = glsl.match(new RegExp(`d = length\\(w${from}\\); look\\.z = smoothstep\\(${num}, ${num}, d\\) \\* \\(1\\.0 - smoothstep\\(${num}, ${num}, d\\)\\);`));
  const k0 = from ? 3 : 1;
  if (!openLine) errors.push(`${M.id}: the shader has no line for the open sea (look.z)`);
  else if (from && (+openLine[1] !== O.x || +openLine[2] !== O.z)) errors.push(`${M.id}: the shader measures the open sea from ${openLine[1]}, ${openLine[2]}, not its port`);
  else for (let d = 0; d <= 16000; d += 50) if (Math.abs(sstep(+openLine[k0], +openLine[k0 + 1], d) * (1 - sstep(+openLine[k0 + 2], +openLine[k0 + 3], d)) - M.openSea(d)) > 1e-6) { errors.push(`${M.id}: the open sea: the shader and the CPU disagree ${d} m out`); break; }
  for (const [x, z] of [[O.x + 3000, O.z], [O.x, O.z - 5000], [O.x - 9000, O.z + 2000]]) if (Math.abs(M.seaAt(x, z).open - M.openSea(Math.hypot(x - O.x, z - O.z))) > 1e-12) { errors.push(`${M.id}: seaAt's open sea is not measured from its port`); break; }
  return compared;
}

// ------------------------------------------------------------------- checks
const checks = {
  async syntax() {
    // (`node --check` on every file, eight at a time; errors in the files' order)
    const found = new Array(files.length).fill(null);
    let next = 0;
    const one = async () => {
      for (let i; (i = next++) < files.length;) {
        try { await execFileAsync(process.execPath, ['--check', files[i]]); }
        catch (e) { found[i] = String(e.stderr).trim().split('\n').slice(0, 4).join('\n'); }
      }
    };
    await Promise.all(Array.from({ length: 8 }, one));
    return { errors: found.filter((e) => e !== null), note: `${files.length} files` };
  },

  // Relative imports resolve, every imported name is exported by its target,
  // and every imported name is used.
  imports() {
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
  },

  // A module-level name from elsewhere in the project that is used here but
  // neither imported nor declared: what gets left behind when code moves files.
  names() {
    const errors = [];
    const own = (f) => new Set([...topLevel(source[f]), ...importsOf(source[f]).flatMap((i) => i.names.map((n) => n.local))]);
    const known = new Set(files.flatMap((f) => [...own(f)]));
    let count = 0;
    for (const f of files) {
      const code = bare(source[f]);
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
  },

  // UI, Boat and SoundSystem are each one class joined from parts by mixin():
  // no two parts (or a part and the core) define the same method, or the
  // later one quietly replaces the other (util.js throws then, at load).
  mixins() {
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
  },

  // `LINES.key`, `STEPS.key`, `CARDS.key`… used in code exist in the text module they came from.
  async text() {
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
  },

  // Element ids looked up by literal name exist in the page that loads the
  // file (or are created in code): gallery.html for src/gallery/, index.html
  // for the rest.
  dom() {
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
  },

  // The look-dev gallery: its page loads the same libraries as the game, the
  // game never imports it, and every contact sheet asks for things that exist.
  async gallery() {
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
  },

  // Every prop a level or the sea can ask for by name is one props.js makes. The drawers
  // bucket decor by name and draw PROPS[name]: a missing one throws (generated levels,
  // the sea) or is quietly left out (the landmark levels). Read from the source: the
  // names in `buckets.x` and `buckets[...]`, `put('x'`, `type = ...`, the [name, weight]
  // tables and `boulder: 'x'` in any file that draws PROPS[type], and `PROPS.x` and
  // `propMesh('x'` anywhere.
  props() {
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
  },

  // Saves of any age migrate to the current shape, and migrating twice changes nothing.
  async save() {
    const errors = [];
    const { migrate } = await load('save.js');
    const { SAVE_VERSION } = await load('config.js');
    const v1 = { v: 1, banked: 240, cargo: 0, health: 80, upgrades: { sail: 1 }, discovered: [0, 3], savePort: 0 };
    const cases = { empty: {}, v1, garbage: { quests: 7, story: 'x', rival: null, hold: {}, wardrobe: 'hat', ashore: null } };
    const objects = { quests: ['active', 'done', 'boards', 'pinned', 'reports'], story: ['chapter', 'journals', 'flags', 'seenCards'], rival: ['chapter', 'wins', 'losses', 'flags', 'log'], ashore: [], sightings: ['seen', 'miss', 'chain'], fireworks: ['rocket', 'special', 'finale', 'cheered'], yeti: ['stage', 'tries', 'best'] };
    const arrays = ['wardrobe', 'hold', 'paints'];
    for (const [label, input] of Object.entries(cases)) {
      const d = migrate(structuredClone(input));
      if (!d) { errors.push(`${label}: migrate returned null`); continue; }
      if (d.v !== SAVE_VERSION) errors.push(`${label}: v is ${d.v}, expected ${SAVE_VERSION}`);
      if (!('profile' in d)) errors.push(`${label}: missing profile`);
      for (const key of arrays) if (!Array.isArray(d[key])) errors.push(`${label}: ${key} is not an array`);
      for (const [key, fields] of Object.entries(objects)) {
        if (!d[key] || typeof d[key] !== 'object') { errors.push(`${label}: ${key} is not an object`); continue; }
        for (const k of fields) if (!(k in d[key])) errors.push(`${label}: missing ${key}.${k}`);
      }
      const once = JSON.stringify(d);
      if (once !== JSON.stringify(migrate(JSON.parse(once)))) errors.push(`${label}: migrating twice changed the save`);
      for (const k of ['banked', 'cargo', 'health', 'upgrades', 'discovered', 'savePort']) {
        if (JSON.stringify(d[k]) !== JSON.stringify(input[k])) errors.push(`${label}: migrate changed ${k}`);
      }
    }
    if (migrate(null) !== null || migrate('x') !== null) errors.push('migrate should return null for a non-object');
    // a save from before Sable's log was kept gets what was said in the encounters behind it
    for (const chapter of [0, 3, 6, 8]) {
      const log = migrate({ profile: { name: 'Wren' }, rival: { chapter } }).rival.log;
      const want = Math.min(chapter, 6) + (chapter >= 6) + (chapter >= 7) + (chapter >= 8);
      if (log.length !== want) errors.push(`rival chapter ${chapter}: ${log.length} log entries, expected ${want}`);
      if (log.some((e) => !e.title || !e.lines.length || e.lines.some((l) => /\{\w+\}/.test(l)))) errors.push(`rival chapter ${chapter}: a log entry is untitled, empty or unfilled`);
    }
    // crabs reported before the Sightings log was kept go in it; a log already there is left alone
    const crabbed = migrate({ quests: { reports: { archCrabs: { state: 'done', port: 4, day: 6 } } } }).sightings.seen.archCrabs;
    if (crabbed?.n !== 1 || crabbed.day !== 6) errors.push('a save with the crabs reported should have them in the Sightings log');
    const kept = migrate({ sightings: { seen: { whale: { n: 3, day: 2, near: 'x' } }, miss: { ghostShip: 4 }, chain: { stage: 2, island: 31 } } }).sightings;
    if (kept.seen.whale?.n !== 3 || kept.miss.ghostShip !== 4 || kept.chain?.island !== 31) errors.push('migrate changed the Sightings log');
    // the paint yard: a livery always has every part; Sable's crimson dye, once a toggle, becomes a sail cloth
    const { PART_IDS } = await load('paints.js');
    for (const [label, input] of Object.entries(cases)) {
      const L = migrate(structuredClone(input)).livery;
      if (!L || PART_IDS.some((k) => L[k] !== null)) errors.push(`${label}: the livery should be every part as built`);
    }
    const dyed = migrate({ rival: { chapter: 8, flags: { dye: true, dyeOn: true } } });
    if (dyed.livery.sail !== 'crimson' || 'dyeOn' in dyed.rival.flags) errors.push('a save with the crimson dye on should wear crimson sails, and lose the old toggle');
    const off = migrate({ rival: { chapter: 8, flags: { dye: true, dyeOn: false } } });
    if (off.livery.sail !== null || !off.rival.flags.dye) errors.push('a save with the crimson dye off should keep its sails (and its gift)');
    const odd = migrate({ paints: ['paint:plum', 3], livery: { hull: 'plum', sail: 'plum', figurehead: 'owl', mast: 'gold' } });
    if (odd.paints.length !== 1 || odd.livery.hull !== 'plum' || odd.livery.sail !== null || odd.livery.figurehead !== 'owl' || 'mast' in odd.livery) errors.push('migrate should keep good paints and drop what doesn\'t fit its part');
    // fireworks in the hold: none in an old save; a save's own counts are kept, within what the hold takes
    for (const [label, input] of Object.entries(cases)) {
      const F = migrate(structuredClone(input)).fireworks;
      if (F.rocket || F.special || F.finale || F.cheered.length) errors.push(`${label}: an old save should have no fireworks`);
    }
    const stocked = migrate({ fireworks: { rocket: 12, special: 3, finale: 1, cheered: [0, 4, 4, 'x'] } }).fireworks;
    if (stocked.rocket !== 12 || stocked.special !== 3 || stocked.finale !== 1 || stocked.cheered.join() !== '0,4') errors.push('migrate changed the fireworks in the hold');
    const over = migrate({ fireworks: { rocket: 99, special: -2, finale: 'lots' } }).fireworks;
    if (over.rocket !== 40 || over.special !== 0 || over.finale !== 0) errors.push('migrate should hold fireworks to what the hold takes');
    // the Yeti (state.yeti, ashore/yeti-rules.js): an old save has never heard of him; freed stays freed through a reload,
    // with its best try; a try's knock-outs are never kept; nonsense is made good
    {
      const before = migrate({ profile: { name: 'Wren' } }).yeti;
      if (before.stage !== 'none' || before.tries !== 0 || before.best !== null) errors.push(`a save from before the Yeti: ${JSON.stringify(before)}, expected stage none, no tries, no best`);
      const kept = migrate(JSON.parse(JSON.stringify(migrate({ yeti: { stage: 'freed', tries: 2, best: 1 } })))).yeti;
      if (kept.stage !== 'freed' || kept.best !== 1) errors.push(`a save with him freed came back as ${JSON.stringify(kept)}`);
      if (kept.tries !== 0) errors.push('a try\'s knock-outs were kept in the save');
      if (migrate({ yeti: { stage: 'told', best: 0 } }).yeti.best !== 0) errors.push('freed without a hit should keep its best of 0');
      const bad = migrate({ yeti: { stage: 'angry', tries: -3, best: 99 } }).yeti;
      if (bad.stage !== 'none' || bad.best !== null) errors.push(`a broken record came back as ${JSON.stringify(bad)}`);
      if (migrate({ yeti: { stage: 'heard', best: 2 } }).yeti.best !== null) errors.push('a best before he is freed should not be kept');
    }
    return { errors, note: `${Object.keys(cases).length} saves; the Yeti's record` };
  },

  // Grandma's porch (home-news.js, home-text.js): every piece of news has her line and every line its
  // news; her gifts are real wardrobe pieces knitted by her; and saves of every age come to the porch
  // as they should: a fresh one with nothing to tell, an old one with its three newest, a finished one
  // with everything, and none told twice.
  async home() {
    const errors = [];
    const { NEWS, NEWS_KEYS, READY_KEYS, GIFTS, happened, toTell, giftDue, blankHome, normalizeHome, OLD_SAVE_NEWS, PER_VISIT } = await load('home-news.js');
    const { NEWS_LINES, GIFT_LINES, PORCH } = await load('home-text.js');
    const { STYLES } = await load('cosmetics.js');
    const { migrate } = await load('save.js');
    if (new Set(NEWS_KEYS).size !== NEWS_KEYS.length) errors.push('a news key is listed twice');
    for (const k of NEWS_KEYS) { const L = NEWS_LINES[k]; if (!L?.did || !L?.says) errors.push(`news ${k}: no line for it in home-text.js`); }
    for (const k of Object.keys(NEWS_LINES)) if (!NEWS_KEYS.includes(k)) errors.push(`home-text.js: a line for ${k}, which is no news`);
    // her lines: two or three short sentences at most (a fragment or two besides), no blanks left over, plain apostrophes
    const lines = [...Object.values(NEWS_LINES).map((L) => L.says), ...Object.values(GIFT_LINES).map((G) => G.says), PORCH.first.says, ...PORCH.away, ...PORCH.quiet, PORCH.more];
    for (const l of lines) {
      const n = l.split(/[.!?](?:\s|$)/).filter((x) => x.trim()).length;
      if (n > 4 || l.length > 180) errors.push(`her line runs long (${n} sentences, ${l.length} characters): "${l.slice(0, 50)}..."`);
      if (/[\u2018\u2019\u201c\u201d]/.test(l)) errors.push(`curly quotes in "${l.slice(0, 50)}..."`);
      if (/\{(?!captain\})\w+\}/.test(l)) errors.push(`a blank the game doesn't fill in "${l.slice(0, 50)}..."`);
    }
    const knitted = STYLES.filter((s) => s.source === 'grandma').map((s) => s.id);
    for (const G of GIFTS) {
      if (!knitted.includes(G.id)) errors.push(`gift ${G.id}: not a wardrobe piece of Grandma's (source 'grandma')`);
      if (!GIFT_LINES[G.id]?.says) errors.push(`gift ${G.id}: nothing for her to say`);
    }
    for (const id of knitted) if (!GIFTS.some((G) => G.id === id)) errors.push(`${id} is knitted by Grandma but she never gives it`);
    // three saves: fresh, the middle of the story, and everything done
    const fresh = { story: { journals: [] }, rival: { chapter: 0, flags: {} }, sightings: { seen: {} }, stats: { wrecks: 0 }, upgrades: {}, wardrobe: [], eruption: { stage: 'none' }, home: blankHome() };
    const middle = { story: { chapter: 4, journals: ['I', 'II', 'III'] }, rival: { chapter: 2, flags: { met: true } }, sightings: { seen: { whale: { n: 2 }, dolphins: { n: 1 } } },
      stats: { wrecks: 3 }, upgrades: { hull: 2 }, wardrobe: ['hat:flowerCrown'], eruption: { stage: 'none' } };
    const all = { story: { chapter: 10, journals: ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'] }, rival: { chapter: 8, flags: { met: true } },
      sightings: { seen: Object.fromEntries(['whale', 'dolphins', 'turtles', 'bottle', 'castaway', 'bloom', 'iceberg', 'aurora', 'waterspout', 'ghostShip', 'archCrabs'].map((k) => [k, { n: 1 }])), rescue: { saved: 1 }, penpal: { read: true, stage: 7 } },
      stats: { wrecks: 9 }, upgrades: { hull: 5 }, wardrobe: ['hat:flowerCrown', 'hat:souwester', 'hat:circlet', 'hat:goggles', 'hat:furHood'], eruption: { stage: 'done' }, yeti: { stage: 'told', best: 0 },
      home: { noted: { 'first:rogue': 4, 'first:finale': 9 }, crew: { hattie: 'done', bram: 'done', wren: 'done', chips: 'done', ingrid: 'done', pip: 'done' } } };
    all.restore = { stage: 7 }; // (grandfather's ship, launched: restore-rules.js; his old crew all found, crew-rules.js)
    if (happened(fresh).length) errors.push(`a fresh save has news already: ${happened(fresh).join(', ')}`);
    const mid = happened(middle), want = ['journal:I', 'first:wreck', 'seen:dolphins', 'seen:whale', 'journal:II', 'sable:met', 'journal:III', 'walk:grove'];
    if (mid.join() !== want.join()) errors.push(`the middle of the story should be news of ${want.join(', ')}, not ${mid.join(', ')}`);
    const done = happened(all);
    for (const k of READY_KEYS) if (!done.includes(k)) errors.push(`a finished save never tells her ${k}`);
    for (const n of NEWS) if (n.ready === false && done.includes(n.key)) errors.push(`${n.key} is news before the game can make it`);
    // an old save: everything that happened but the three newest is told already, and migrating again changes nothing
    for (const [label, d] of [['middle', middle], ['finished', all]]) {
      const old = structuredClone(d); delete old.home;
      const noted = d.home?.noted;
      const m = migrate({ ...old, home: undefined });
      const left = toTell(m), was = happened({ ...old, home: { noted } });
      if (label === 'middle' && (left.length !== OLD_SAVE_NEWS || left.join() !== mid.slice(-OLD_SAVE_NEWS).join())) errors.push(`an old save should have its ${OLD_SAVE_NEWS} newest to tell, not ${left.join(', ')}`);
      if (label === 'finished' && left.length !== Math.min(OLD_SAVE_NEWS, was.length)) errors.push(`an old finished save should have ${OLD_SAVE_NEWS} to tell, not ${left.length}`);
      if (m.home.lastDay !== 0 || m.home.gifts.length) errors.push(`${label}: an old save's porch should start long away and with no gifts`);
      const once = JSON.stringify(m);
      if (once !== JSON.stringify(migrate(JSON.parse(once)))) errors.push(`${label}: migrating the porch twice changed the save`);
    }
    const kept = normalizeHome({ lastDay: 7, told: ['journal:I', 3], gifts: ['hat:bobble'], noted: { 'first:rogue': 2 }, taught: true }, middle);
    if (kept.lastDay !== 7 || kept.told.join() !== 'journal:I' || kept.gifts.join() !== 'hat:bobble' || !kept.noted['first:rogue'] || !kept.taught) errors.push('migrate changed a porch that was already there');
    // her gifts come at 5, 15 and 30 told, and the shawl only once everything there is has been told; each once
    const H = { ...blankHome(), noted: all.home.noted, crew: all.home.crew }, given = [];
    let visits = 0;
    while (toTell({ ...all, home: H }).length && visits < 100) {
      visits++;
      H.told.push(...toTell({ ...all, home: H }).slice(0, PER_VISIT));
      const G = giftDue(H);
      if (G) { given.push(`${G.id}@${H.told.length}`); H.gifts.push(G.id); }
    }
    let G;
    while ((G = giftDue(H))) { given.push(`${G.id}@${H.told.length}`); H.gifts.push(G.id); }
    const wantGifts = GIFTS.map((g) => g.id);
    if (given.map((x) => x.split('@')[0]).join() !== wantGifts.join()) errors.push(`her gifts came as ${given.join(', ')}, expected ${wantGifts.join(', ')} in order`);
    if (H.told.length !== new Set(H.told).size) errors.push('she was told something twice');
    return { errors, note: `${NEWS_KEYS.length} pieces of news (${READY_KEYS.length} the game can make today), ${Object.keys(NEWS_LINES).length} lines; a finished captain tells her everything in ${visits} visits and gets ${given.join(', ')}` };
  },

  // His old crew (crew-rules.js, crew-text.js; Phase 15.3): every one of the six lives at a real port, before
  // the mountain wakes and after; their favour is a quest type the boards already run and can be finished in
  // the game's own world, however much of it is charted; their keepsake is a wardrobe piece only they give;
  // they have every word they need, in lines as short as Grandma's; they wear real clothes and stand apart on
  // his deck; and a save's record of them, from any age of save, comes through clean.
  async crew() {
    const errors = [];
    const expect = (ok, what) => { if (!ok) errors.push(what); };
    const R = await load('crew-rules.js');
    const { CREW, CREW_IDS, STATES, normalizeCrew, mendCrew, favourPlace, homePort, handIn, landable, crewOpen, dealt, found } = R;
    const { CREW_TEXT, CREW_LINES, CREW_PROFILES } = await load('crew-text.js');
    const { STYLES, normalizeProfile } = await load('cosmetics.js');
    const { canHappenAt } = await load('sightings.js');
    const { refitFor, ASHORE_BIOMES } = await load('config.js');
    const { NAMES } = await load('eruption-text.js');
    const { PORTS } = await load('town-styles.js');
    const { normalizeHome, blankHome } = await load('home-news.js');
    const { migrate } = await load('save.js');
    const { world } = await realWorld();
    // the quest types the boards run (quests.js generate)
    const types = JSON.parse(source[join(SRC, 'quests.js')].match(/const types = (\[[^\]]*\]);/)[1].replace(/'/g, '"'));

    expect(CREW.length === 6 && new Set(CREW_IDS).size === 6, 'there should be six of the crew, each once');
    const seenPorts = new Set();
    const where = [];
    for (const label of ['before', 'after']) {
      if (label === 'after') world.applyEruption(true, NAMES);
      const charted = new Set(world.islands.map((I) => I.id));
      for (const M of CREW) {
        const P = homePort(world, M), at = `${M.id} (${label} the mountain wakes)`;
        expect(P?.port && P.dock, `${at}: lives at "${M.port}", which is no port`);
        if (!P) continue;
        if (label === 'before') { expect(PORTS[M.port]?.ready, `${M.id}: ${M.port} has no town for them to live in`); expect(!seenPorts.has(P.id), `${M.id}: two of the crew live at ${P.name}`); seenPorts.add(P.id); }
        expect(types.includes(M.type), `${at}: their favour, ${M.type}, is no quest type the boards run`);
        // the favour, asked with nothing charted and with everything charted
        for (const [how, disc] of [['nothing charted', new Set()], ['all charted', charted]]) {
          const F = favourPlace(world, M, disc), on = `${at}, ${how}`;
          expect(F && F.from === P.id, `${on}: nowhere for their favour to send you`);
          if (!F) continue;
          expect(handIn({ type: M.type, ...F }, M.type === 'deliver' ? world.home.id : P.id), `${on}: the favour isn't handed in where it should be`);
          if (M.type === 'retrieve') {
            const I = world.islands[F.target];
            expect(landable(I) && I.biome === M.biome && ASHORE_BIOMES.has(I.biome) && refitFor(I.biome) >= 0, `${on}: ${I?.name} is no island of theirs to climb`);
          } else if (M.type === 'sighting') {
            const A = F.area;
            for (const dz of [-A.r * 0.7, 0, A.r * 0.7]) expect(canHappenAt(M.kind, A.z + dz), `${on}: no ${M.kind} ever turns up across their circle`);
            expect(world.heightAt(A.x, A.z) < -9, `${on}: their circle is not on open water`);
          } else if (M.type === 'salvage') {
            expect(world.heightAt(F.site.x, F.site.z) < -9 && !world.rockHit(F.site.x, F.site.z, 30), `${on}: the wreck isn't in open water`);
          } else if (M.type === 'chart') {
            const I = world.islands[F.target];
            expect(I && !I.port && I.z < 0, `${on}: ${I?.name} is not an island in the far north`);
            expect(!!F.known === (how === 'all charted'), `${on}: the island should ${how === 'all charted' ? '' : 'not '}be charted already`);
          } else if (M.type === 'deliver') {
            expect(F.target === world.home.id && F.target !== F.from, `${on}: the parcel should go to Port Haven`);
          }
          if (label === 'before' && how === 'nothing charted') where.push(`${M.id} ${Math.round(F.dist)} m`);
        }
      }
      if (label === 'after') world.applyEruption(false);
    }
    // a crew member at Saltmarsh would be found at the camp on Saffron Reach once it has moved
    world.applyEruption(true, NAMES);
    const salt = homePort(world, { port: world.before.A.name });
    expect(salt?.id === world.islands.find((I) => I.camp)?.id, "a home at Saltmarsh isn't found at its camp after the mountain wakes");
    world.applyEruption(false);

    // keepsakes: real wardrobe pieces that only the crew give, one each
    const keep = STYLES.filter((x) => x.source === 'crew').map((x) => x.id);
    for (const M of CREW) expect(keep.includes(M.keepsake), `${M.id}'s keepsake ${M.keepsake} is not a crew piece in the wardrobe`);
    for (const id of keep) expect(CREW.filter((M) => M.keepsake === id).length === 1, `${id} should be given by exactly one of the crew`);

    // words: everything each of them needs, and lines as short as Grandma's
    const blanks = new Set(['captain', 'island', 'dir', 'port', 'name', 'where', 'n']);
    const short = (l, who) => {
      const n = l.split(/[.!?](?:\s|$)/).filter((x) => x.trim()).length;
      if (n > 4 || l.length > 180) errors.push(`${who}: a line runs long (${n} sentences, ${l.length} characters): "${l.slice(0, 50)}..."`);
      if (/[‘’“”]/.test(l)) errors.push(`${who}: curly quotes in "${l.slice(0, 50)}..."`);
      for (const [, b] of l.matchAll(/\{(\w+)\}/g)) if (!blanks.has(b)) errors.push(`${who}: a blank the game doesn't fill, {${b}}`);
    };
    short(CREW_TEXT.cards.says, 'Grandma');
    for (const M of CREW) {
      const L = CREW_LINES[M.id];
      if (!L) { errors.push(`${M.id}: no words in crew-text.js`); continue; }
      for (const k of ['name', 'role', 'where', 'meet', 'title', 'text', 'keep', 'after']) expect(typeof L[k] === 'string' && L[k].trim(), `${M.id}: no ${k} in crew-text.js`);
      expect(Array.isArray(L.story) && L.story.length && L.story.every((s) => s.title && s.text), `${M.id}: no story about him`);
      if (['retrieve', 'salvage', 'deliver'].includes(M.type)) expect(L.item, `${M.id}: nothing to carry (item)`);
      if (M.type === 'chart') expect(L.textKnown, `${M.id}: no words for an island you've charted already (textKnown)`);
      for (const l of [L.meet, L.text, L.textKnown, L.keep, L.after, ...(L.story || []).map((s) => s.text)].filter(Boolean)) short(l, M.id);
      // how they look: the wardrobe has everything they wear, and they wear their keepsake
      const p = CREW_PROFILES[M.id], N = p && normalizeProfile(p), [slot, style] = M.keepsake.split(':');
      expect(p, `${M.id}: no profile`);
      if (!p) continue;
      for (const s of ['hat', 'top', 'bottom', 'boots', 'neck', 'extra']) expect(N[s].style === p[s].style && N[s].color === p[s].color, `${M.id}'s ${s} (${p[s].style}, ${p[s].color}) is not in the wardrobe`);
      expect(N.hair.style === p.hair.style && N.skin === p.skin && N.head === p.head, `${M.id}'s hair, skin or head is not one the explorer has`);
      expect(p[slot]?.style === style, `${M.id} should wear their own keepsake`);
    }
    for (const id of Object.keys(CREW_LINES)) expect(CREW_IDS.includes(id), `crew-text.js has words for ${id}, who is not one of the crew`);
    // his deck: each stands apart from the others, on the deck
    for (const A of CREW) {
      expect(Math.abs(A.deck.x) < 1.2 && A.deck.z > -3 && A.deck.z < 3.4, `${A.id} stands off his deck`);
      for (const B of CREW) if (A !== B) expect(Math.hypot(A.deck.x - B.deck.x, A.deck.z - B.deck.z) > 0.7, `${A.id} and ${B.id} stand on each other's toes`);
    }

    // saves: the record, of any age, comes through clean; anyone asked whose favour is gone asks again
    expect(JSON.stringify(normalizeCrew({ hattie: 'done', bram: 'nope', nobody: 'lead', pip: 3 })) === '{"hattie":"done"}', 'normalizeCrew keeps something it should not');
    expect(JSON.stringify(normalizeCrew(null)) === '{}' && JSON.stringify(normalizeCrew('x')) === '{}', 'normalizeCrew of nothing should be nothing');
    const kept = normalizeHome({ ...blankHome(), crew: { wren: 'asked', chips: 'done' } }, {});
    expect(kept.crew.wren === 'asked' && kept.crew.chips === 'done', "a save's crew don't survive the porch's migration");
    const mended = mendCrew({ wren: 'asked', bram: 'asked', chips: 'done' }, [{ crew: 'bram' }]);
    expect(mended.wren === 'lead' && mended.bram === 'asked' && mended.chips === 'done', 'mendCrew should send back to a lead only those whose favour is gone');
    const old = migrate({ v: 1, story: { journals: ['I'] }, home: undefined });
    expect(JSON.stringify(old.home.crew) === '{}', 'an old save should start with no crew');
    const once = migrate({ v: 1, story: { journals: ['I'] }, restore: { open: true, stage: 2 }, home: { ...blankHome(), crew: { hattie: 'asked', ingrid: 'done', x: 'done' } } });
    expect(JSON.stringify(once.home.crew) === '{"hattie":"asked","ingrid":"done"}', `a save's crew should come through clean, not ${JSON.stringify(once.home.crew)}`);
    expect(JSON.stringify(migrate(JSON.parse(JSON.stringify(once))).home.crew) === JSON.stringify(once.home.crew), 'migrating the crew twice changed them');
    // when it opens: with the restoration; and dealt / found
    expect(!crewOpen({}) && !crewOpen({ restore: { open: false, stage: 0 } }) && crewOpen({ restore: { open: true } }) && crewOpen({ restore: { stage: 3 } }), 'the old crew should open with the restoration');
    expect(!dealt({}) && dealt({ pip: 'lead' }) && found({ pip: 'done', wren: 'asked', bram: 'done' }).map((M) => M.id).join() === 'bram,pip', 'dealt / found are wrong');
    expect(STATES.join() === 'lead,asked,done', 'the states should be lead, asked, done');
    return { errors, note: `6 of the crew at ${[...seenPorts].length} ports; their favours ${where.join(', ')} from home; ${keep.length} keepsakes` };
  },

  // Honours (honours-rules.js, honours-text.js; Phase 21): every honour has an id of its own, a group, a name and a
  // line, and its group a stamp; a fresh save has none and each one's proof earns it; a save with everything done in
  // the game's own world earns every one in play, so no number asks for more than the world holds (and every chest
  // counted is a real chest); a bar never runs past its total and an earned one stays earned; an old save gets what it
  // can prove, quietly, with one count; the secret stays one, hidden ones stay blank, waiting ones appear nowhere; the
  // rewards are paint-yard items at counts the honours reach, each given once; nothing else reads the record; ids are
  // for good; and the record comes through a reload, a wreck and a migration.
  async honours() {
    const errors = [];
    const expect = (ok, what) => { if (!ok) errors.push(what); };
    const R = await load('honours-rules.js');
    const { HONOUR_LIST, HONOUR_IDS, LIVE, COUNTED, TOTAL, GROUPS, STAMPS, SUMMIT_HATS, honour, honourFacts, earned, progress, score, listed, look, blankHonours, normalizeHonours, rewardsDue, nextReward, canShow, portsDocked } = R;
    const { GROUP_NAMES, HONOUR_TEXT, HONOUR_BANNER, HONOUR_PAGE } = await load('honours-text.js');
    const { HONOURS, UPGRADES, REFITS, ERUPTION, ASHORE_BIOMES, SECRET_ISLANDS } = await load('config.js');
    const { migrate } = await load('save.js');
    const { movePort } = await load('eruption-rules.js');
    const { PAINTS, KINDS, keyOf, paintInfo } = await load('paints.js');
    const { STYLES } = await load('cosmetics.js');
    const { LOG, SECRETS } = await load('sightings.js');
    const { JOURNALS, REPORTS } = await load('story-text.js');
    const { CREW_IDS } = await load('crew-rules.js');
    const { REFUGEE_QUESTS } = await load('eruption-rules.js');
    const { LAUNCHED } = await load('restore-rules.js');
    const { MET } = await load('pen-pal-rules.js');
    const { TITLE } = await load('rival-text.js');
    const { flowerOf } = await load('ashore/flowers.js');
    const { NAMES } = await load('eruption-text.js');
    const { world } = await realWorld();
    const W = honourFacts(world);
    const live = new Set(LIVE.map((h) => h.id));

    // ---- the list and its words
    expect(new Set(HONOUR_IDS).size === HONOUR_IDS.length, 'an honour id is listed twice');
    const blanks = new Set(['name', 'n', 'of', 'day', 'at', 'left', 'reward']);
    const words = (l, who) => {
      if (typeof l !== 'string' || !l.trim()) { errors.push(`${who}: no words`); return; }
      if (l.length > 60) errors.push(`${who}: runs long (${l.length} characters): "${l.slice(0, 40)}..."`);
      if (/[‘’“”]/.test(l)) errors.push(`${who}: curly quotes in "${l}"`);
      for (const [, b] of l.matchAll(/\{(\w+)\}/g)) if (!blanks.has(b)) errors.push(`${who}: a blank the game doesn't fill, {${b}}`);
    };
    for (const h of HONOUR_LIST) {
      expect(GROUPS.includes(h.group), `${h.id}: no such group "${h.group}"`);
      expect(typeof h.when === 'function' && typeof h.proof === 'function', `${h.id}: no rule or no proof`);
      expect(!h.waits || !h.secret, `${h.id}: waiting and secret`);
      const T = HONOUR_TEXT[h.id];
      if (!T) { errors.push(`${h.id}: no name or line in honours-text.js`); continue; }
      words(T.name, `${h.id}'s name`); words(T.line, `${h.id}'s line`);
    }
    for (const id of Object.keys(HONOUR_TEXT)) expect(honour(id), `honours-text.js: words for ${id}, which is no honour`);
    for (const g of GROUPS) {
      words(GROUP_NAMES[g], `group ${g}`);
      expect(STAMPS[g], `group ${g}: no stamp`);
      expect(LIVE.some((h) => h.group === g), `group ${g}: nothing in it`);
    }
    for (const g of Object.keys(GROUP_NAMES)) expect(GROUPS.includes(g), `honours-text.js: a name for group ${g}, which is no group`);
    expect(new Set(Object.values(STAMPS)).size === GROUPS.length, 'two groups share a stamp');
    // (the stamps are drawn in 21.3: once ui/icons.js has HONOUR_ART, every group's is there)
    const icons = source[join(SRC, 'ui', 'icons.js')] || '';
    if (/HONOUR_ART/.test(icons)) for (const s of Object.values(STAMPS)) expect(new RegExp(`\\b${s}\\s*:`).test(icons.slice(icons.indexOf('HONOUR_ART'))), `ui/icons.js: no stamp "${s}" in HONOUR_ART`);
    for (const [k, l] of Object.entries({ ...HONOUR_BANNER, ...HONOUR_PAGE })) words(l, `the ${k} words`);

    // ---- the world's facts: real, and the same before and after the mountain wakes
    expect(W.islands.length === world.islands.length && W.ports.length === world.ports.length && W.ports.includes(W.home), "honourFacts: the islands or the ports aren't the world's");
    expect(W.kinds.length === ASHORE_BIOMES.size, `honourFacts: chests on ${W.kinds.join(', ')}, not every landable biome`);
    expect(W.tumbledown === world.islands.find((I) => I.name === SECRET_ISLANDS.tumbledown)?.id, "honourFacts: Tumbledown Key isn't Tumbledown Key");
    expect(!W.chests.includes(world.islands.find((I) => I.name === SECRET_ISLANDS.ridge)?.id), 'the ridge walk\'s chest is counted: nothing may point to it');
    world.applyEruption(true, NAMES);
    expect(JSON.stringify(honourFacts(world)) === JSON.stringify(W), "honourFacts changes when the mountain wakes: the ports and chests should be the world's as first laid out");
    world.applyEruption(false);
    // every chest counted is a chest on that island's level, and no other island but Saffron Reach and the ridge walk has one
    const layouts = { grove: 'buildGroveLayout', arch: 'buildArchwayLayout', ruins: 'buildTempleLayout', volcano: 'buildCinderhornLayout', frost: 'buildFrostspireLayout' };
    const layoutFile = { grove: 'grove', arch: 'archway', ruins: 'temple', volcano: 'cinderhorn', frost: 'frostspire' };
    const named = { [SECRET_ISLANDS.ridge]: ['ridge', 'buildRidgeLayout'], [SECRET_ISLANDS.tumbledown]: ['tumbledown', 'buildTumbledownLayout'], [SECRET_ISLANDS.yeti]: ['yeti', 'buildYetiLayout'] };
    const counted = new Set(W.chests);
    let laid = 0;
    for (const I of world.islands) {
      if (I.port && I.id !== ERUPTION.from) continue;
      let L;
      if (I.id === ERUPTION.from) L = (await load('ashore/saltmarsh-layout.js')).buildSaltmarshLayout();
      else if (I.landmark) L = (await load(`ashore/${layoutFile[I.landmark]}-layout.js`))[layouts[I.landmark]]();
      else if (named[I.name]) L = (await load(`ashore/${named[I.name][0]}-layout.js`))[named[I.name][1]]();
      else if (I.isReef || !ASHORE_BIOMES.has(I.biome)) continue;
      else L = await worldLayout(I, Math.atan2(-I.z, -I.x));
      laid++;
      const has = (L.chests || []).length > 0;
      if (counted.has(I.id)) expect(has, `${I.name}: its chest is counted, but its level has none`);
      else expect(!has || I.id === ERUPTION.to || I.name === SECRET_ISLANDS.ridge, `${I.name}: its level has a chest that no honour counts`);
    }

    // ---- a fresh save has none; each proof earns its honour, on a save and on game.state (Sets)
    const freshSave = () => migrate({ banked: 0, upgrades: { sail: 0, hull: 0, rudder: 0, keel: 0, lantern: 0, spyglass: 0, anchor: 0 }, discovered: [0], treasures: [], day: 1, stats: { distance: 0, treasures: 0, wrecks: 0, discoveries: 1 } });
    const fresh = freshSave();
    expect(JSON.stringify(fresh.honours) === JSON.stringify(blankHonours()), `a fresh save's record should be blank, not ${JSON.stringify(fresh.honours)}`);
    expect(!earned(fresh, W).length, `a fresh save has honours already: ${earned(fresh, W).join(', ')}`);
    for (const h of HONOUR_LIST) {
      const d = freshSave();
      h.proof(d, W);
      if (h.waits) { expect(!earned(d, W).includes(h.id), `${h.id}: waits for ${h.waits}, but is earned`); continue; }
      expect(earned(d, W).includes(h.id), `${h.id}: its proof doesn't earn it`);
      const g = freshSave(); g.discovered = new Set(g.discovered); g.treasures = new Set(g.treasures);
      h.proof(g, W);
      expect(earned(g, W).includes(h.id) && g.discovered instanceof Set, `${h.id}: its proof doesn't earn it on game.state (discovered and treasures are Sets)`);
    }

    // ---- everything done in the game's own world (after the mountain, whose camp counts as Saltmarsh) earns every one in play
    world.applyEruption(true, NAMES);
    const nowPorts = world.ports.map((I) => I.id);
    world.applyEruption(false);
    const own = STYLES.filter((s) => s.source !== 'starter').map((s) => s.id);
    const logKinds = LOG.filter((k) => !SECRETS.includes(k)), reportKinds = Object.keys(REPORTS);
    const pressed = world.islands.filter((I) => flowerOf(I)).map((I) => I.id);
    const all = migrate({
      banked: HONOURS.purse, discovered: W.islands, treasures: W.treasures, day: 400,
      stats: { distance: HONOURS.km.at(-1) * 1000, treasures: W.treasures.length, wrecks: 1, discoveries: W.islands.length, quests: HONOURS.jobs.at(-1) },
      upgrades: { ...Object.fromEntries(UPGRADES.map((U) => [U.key, U.tiers.length - 1])), anchor: REFITS.length - 1 },
      wardrobe: own, paints: PAINTS.filter((p) => !p.earn).slice(0, 1).map(keyOf),
      story: { chapter: 10, journals: JOURNALS.map((J) => J.id), flags: { anchor: 'fitted', letters: true } },
      rival: { chapter: 8, wins: HONOURS.wins, losses: 0, flags: { met: true, title: TITLE } },
      eruption: { stage: 'done', quests: REFUGEE_QUESTS.length }, restore: { open: true, stage: LAUNCHED }, yeti: { stage: 'told', best: 0 },
      ashore: Object.fromEntries([...W.chests.map((id) => [id, { visited: true, coins: [], caches: [], chest: true, lv: 0 }]),
        [W.tumbledown, { visited: true, coins: [], caches: [], chest: true, lv: 0, run: { done: true, best: 0, all: true } }],
        [W.frost, { visited: true, coins: [], caches: [], chest: true, lv: 0, run: { done: true, best: 0, all: true } }]]),
      quests: { reports: Object.fromEntries(reportKinds.map((k) => [k, { state: 'done', port: 0, day: 1 }])) },
      sightings: { seen: Object.fromEntries(logKinds.map((k) => [k, { n: k === 'whale' ? HONOURS.whales : k === 'ghostShip' ? HONOURS.ghost : 1, day: 1, near: '' }])), rescue: { saved: HONOURS.rescue }, penpal: { stage: MET } },
      fireworks: { cheered: nowPorts },
      // (the mountain woke before Saltmarsh was walked: landing on what is left of it, and what lies in its ash, stand for it)
      towns: Object.fromEntries(W.ports.map((id) => [W.towns[id], { walked: id === W.moved.from ? 0 : 1, top: true, met: [] }])),
      home: { lastDay: 400, told: [], gifts: [], noted: { 'first:rogue': 3, 'first:finale': 9, 'flowers:all': 9 }, crew: Object.fromEntries(CREW_IDS.map((id) => [id, 'done'])), flowers: { picked: {}, pressed: Object.fromEntries(pressed.map((id) => [id, 9])) } },
      honours: { got: {}, noted: { storm: 4, night: 5, ...Object.fromEntries(nowPorts.map((id) => [`port:${id}`, 2])) } },
    });
    const missed = LIVE.filter((h) => !h.when(all, W)).map((h) => h.id);
    expect(!missed.length, `everything done in the game's own world doesn't earn ${missed.join(', ')}`);
    expect(!HONOUR_LIST.filter((h) => h.waits).some((h) => earned(all, W).includes(h.id)), 'a waiting honour is earned');
    // ...and nothing asks for more than there is
    for (const [what, have, want] of [['islands', W.islands.length, HONOURS.chart], ['chests', W.chests.length, HONOURS.chests], ['flowers', pressed.length, HONOURS.flowers],
      ['things to wear', own.length, HONOURS.wardrobe], ['kinds to report', reportKinds.filter((k) => !SECRETS.includes(k)).length, HONOURS.reports]]) expect(have >= want, `${want} ${what} asked for, and the game has ${have}`);
    for (const id of [...SUMMIT_HATS, 'neck:shawl']) expect(STYLES.some((s) => s.id === id), `${id} is not in the wardrobe`);
    expect(HONOURS.km.every((k, i) => !i || k > HONOURS.km[i - 1]) && HONOURS.jobs[1] > HONOURS.jobs[0], 'a ladder (km, jobs) should climb');

    // ---- the towns on foot (22.6): their names are the save's (town-record.js), eight of the nine is not all of them, and nothing is walked by docking
    const { PORTS: TOWNS } = await load('town-styles.js');
    expect(W.ports.every((id) => TOWNS[W.towns[id]]?.ready) && new Set(Object.values(W.towns)).size === W.ports.length, "honourFacts: the towns' names are not the ports' as first laid out");
    for (const [id, key, want] of [['port:streets', 'walked', 1], ['port:seats', 'top', true]]) {
      const short = JSON.parse(JSON.stringify({ towns: all.towns, ashore: {} }));
      short.towns[W.towns[W.home]][key] = key === 'top' ? false : 0;
      short.towns[W.towns[W.moved.from]] = { walked: 1, top: true, met: [] };
      expect(!honour(id).when(short, W) && honour(id).count(short, W).n === W.ports.length - 1, `${id}: earned with a town short`);
      short.towns[W.towns[W.home]][key] = want;
      expect(honour(id).when(short, W), `${id}: not earned by all of the towns, Saltmarsh walked before its mountain woke`);
    }
    expect(!['port:shore', 'port:streets', 'port:seats'].some((id) => honour(id).when({ towns: { [W.towns[W.home]]: { walked: 0, top: false, met: ['salt'] } }, ashore: { [W.moved.from]: { visited: true } } }, W)), 'a town honour is earned with no town walked');

    // ---- a bar never runs past its total; an earned one stays earned when its rule stops holding
    const over = structuredClone(all);
    Object.assign(over.stats, { distance: 1e9, quests: 999 }); over.banked = 1e7; over.rival.wins = 99; over.sightings.seen.whale.n = 99;
    const d2 = migrate(structuredClone(over));
    look(d2, W, 7);
    for (const h of LIVE) {
      for (const d of [fresh, all, over, d2]) {
        const c = h.count?.(d, W);
        if (c) expect(c.n <= c.of && c.n >= c.from && c.of > c.from, `${h.id}: its bar reads ${c.n} of ${c.of} from ${c.from}`);
      }
    }
    const kept = score(d2.honours);
    d2.banked = 0; d2.wardrobe = []; d2.paints = []; d2.fireworks.cheered = [];
    expect(look(d2, W, 8).length === 0 && score(d2.honours) === kept && listed(d2, W).every((r) => r.earned), 'an honour went when its rule stopped holding (the gold spent)');
    expect(progress(d2, W, 'port:purse')?.n === HONOURS.purse, 'a counted honour, earned, should show a whole bar after the gold is spent');
    expect(Object.values(d2.honours.got).every((day) => day === 7), 'honours entered as you play should carry the day');

    // ---- an old save: everything it can prove, quietly, with one count; a record from before a new honour gains it quietly
    const old = structuredClone(all); delete old.honours;
    for (const k of Object.keys(old.ashore)) delete old.ashore[k].lv;
    const m = migrate(old);
    expect(JSON.stringify(m.honours) === JSON.stringify(blankHonours()), 'an old save should load with an empty record');
    const quiet = look(m, W, 400, true), canProve = LIVE.filter((h) => h.when(m, W)).length;
    expect(quiet.length === canProve && quiet.every((id) => m.honours.got[id] === 0), `an old save entered ${quiet.length} of the ${canProve} honours it can prove, or with a day`);
    expect(!m.honours.fresh.length && m.honours.caught === quiet.filter((id) => !honour(id).secret).length, `an old save should be told one count (${m.honours.caught}) and have no banners (${m.honours.fresh.length})`);
    expect(look(m, W, 401).length === 0, 'an old save looked at again gained more');
    const newer = migrate(JSON.parse(JSON.stringify(m)));
    delete newer.honours.got['sea:rogue']; newer.honours.caught = 0;
    const gained = look(newer, W, 402, true);
    expect(gained.join() === 'sea:rogue' && newer.honours.got['sea:rogue'] === 0 && newer.honours.caught === 1, 'a record from before a new honour should gain it quietly');
    // the stand-ins an old save proves with: a port's quest board for tying up there (and Saltmarsh's camp counting as
    // Saltmarsh), the board jobs counted in stats.quests, and the cheers a port gave before the mountain moved it
    const boards = migrate({ discovered: [0], quests: { boards: Object.fromEntries(W.ports.map((id) => [id, { day: 1, offers: [] }])) } });
    expect(portsDocked(boards, W).length === W.ports.length, 'every port\'s quest board drawn should count as tied up at every port');
    movePort(boards);
    boards.quests.boards[ERUPTION.to] = { day: 9, offers: [] };
    expect(earned(boards, W).includes('sea:ports'), "after the mountain, New Saltmarsh's board should count for Saltmarsh");
    const cheers = migrate({ fireworks: { cheered: W.ports } });
    movePort(cheers);
    expect(earned(cheers, W).includes('port:cheerAll'), 'cheers given before the mountain woke should still count for every port');
    expect(earned(migrate({ stats: { quests: HONOURS.jobs[0] } }), W).includes('port:jobs10'), 'board jobs handed in (stats.quests) should count');

    // ---- the secret stays one; hidden ones are blank until earned; waiting ones appear nowhere
    const secret = HONOUR_LIST.filter((h) => h.secret);
    expect(secret.length === 1 && secret[0].id === 'ridge', `the secret one should be the ridge walk's alone, not ${secret.map((h) => h.id).join(', ')}`);
    expect(TOTAL === COUNTED.length && !COUNTED.some((h) => h.secret || h.waits), 'the total counts a secret or a waiting honour');
    expect(!listed(fresh, W).some((r) => r.id === 'ridge'), 'the ridge walk\'s honour is on the page before it is earned');
    const walked = freshSave(); honour('ridge').proof(walked, W); look(walked, W, 3);
    expect(listed(walked, W).some((r) => r.id === 'ridge' && r.earned) && score(walked.honours) === 0, 'the ridge walk\'s honour, earned, should be on the page and count for nothing');
    const R0 = HONOUR_TEXT.ridge, others = [...Object.entries(HONOUR_TEXT).filter(([k]) => k !== 'ridge').flatMap(([, T]) => [T.name, T.line]), ...Object.values(GROUP_NAMES), ...Object.values(HONOUR_BANNER), ...Object.values(HONOUR_PAGE)];
    for (const w of [R0.name, R0.line]) expect(!others.some((l) => l.toLowerCase().includes(w.toLowerCase())), `another line names the secret ("${w}")`);
    expect(LIVE.filter((h) => h.group === 'story').every((h) => h.hidden), 'every honour of the story should be hidden: no spoilers');
    for (const r of listed(fresh, W)) {
      const h = honour(r.id);
      expect(r.blank === !!h.hidden && !r.earned, `${r.id}: ${h.hidden ? 'hidden, but not blank' : 'blank, but not hidden'}`);
      if (h.hidden) expect(progress(fresh, W, r.id) === null, `${r.id}: hidden, but shows how far along`);
    }
    for (const h of HONOUR_LIST.filter((x) => x.waits)) {
      const d = freshSave(); h.proof(d, W); look(d, W, 3);
      expect(!(h.id in d.honours.got) && !listed(d, W).some((r) => r.id === h.id) && !earned(d, W).includes(h.id), `${h.id}: waits for ${h.waits}, but shows`);
    }

    // ---- the rewards: paint-yard items at counts the honours reach, each given once
    const ats = HONOURS.rewards.map((r) => r.at);
    expect(ats.every((a, i) => a > 0 && a <= TOTAL && (!i || a > ats[i - 1])), `the rewards come at ${ats.join(', ')}: they should climb, within ${TOTAL}`);
    for (const { key } of HONOURS.rewards) {
      const [kind, id] = key.split(':'), p = paintInfo(kind, id);
      expect(KINDS[kind] && id, `reward ${key}: no such kind in the paint yard`);
      expect(p?.earn?.rule === 'honours', `reward ${key}: should be in the paint yard, earned by the honours' rule`);
    }
    const rec = blankHonours(), owned = [], given = [];
    for (const h of COUNTED) {
      rec.got[h.id] = 1;
      for (const r of rewardsDue(rec, owned)) { given.push(`${r.key}@${score(rec)}`); owned.push(r.key); }
    }
    expect(given.join() === HONOURS.rewards.map((r) => `${r.key}@${r.at}`).join(), `rewards given as ${given.join(', ')}`);
    expect(nextReward(rec) === null && nextReward(blankHonours())?.left === ats[0], 'nextReward is wrong');

    // ---- nothing else reads the record (the honours files, the save, the paint yard's one rule, debug)
    const may = new Set(['honours-rules.js', 'honours-text.js', 'honours.js', 'ui/honours.js', 'game.js', 'save.js', 'paints.js', 'debug.js']);
    for (const f of files) {
      const name = relative(SRC, f).split(sep).join('/');
      if (!may.has(name) && /\b(?:state|s|d)\??\.honours\b/.test(bare(source[f]))) errors.push(`${name} reads state.honours: only the honours files, the save and the paint yard may`);
    }

    // ---- ids are for good
    const shipped = JSON.parse(readFileSync(join(ROOT, 'tools', 'honours-ids.json'), 'utf8')).ids;
    for (const id of shipped) expect(live.has(id), `${id} shipped (tools/honours-ids.json) and has gone or is waiting again: ids are for good`);
    for (const id of live) expect(shipped.includes(id), `${id} is not in tools/honours-ids.json: add it`);

    // ---- saves: the record through a reload and a wreck; canShow
    const round = migrate(JSON.parse(JSON.stringify(d2)));
    expect(JSON.stringify(round.honours.got) === JSON.stringify(d2.honours.got), 'got did not survive a reload');
    expect(JSON.stringify(normalizeHonours({ got: { 'sea:wreck': 3, x: -1, y: 'z' }, noted: { storm: 2 }, fresh: ['sea:wreck', 'nope', 4], caught: -2 })) === '{"got":{"sea:wreck":3},"noted":{"storm":2},"fresh":["sea:wreck"],"caught":0}', 'normalizeHonours keeps something it should not');
    const game = source[join(SRC, 'game.js')];
    expect(/honours: blankHonours\(\)/.test(game) && /d\.honours = s\.honours/.test(game) && /s\.honours = d\.honours/.test(game), 'game.js: freshState, knowledge or continueGame has lost state.honours');
    expect(/wreck\(\) \{[\s\S]*?this\.knowledge\(\);[\s\S]*?writeSave/.test(game), 'game.js: a wreck no longer writes what persists (honours are kept through a wreck)');
    const ctx = { mode: 'sailing', card: false, race: false, run: false, fight: false, trip: false };
    expect(canShow(ctx) && canShow({ ...ctx, mode: 'ashore' }) && canShow({ ...ctx, mode: 'docked' }), 'canShow should let a banner show at the helm, ashore and in port');
    for (const [k, v] of [['mode', 'wrecking'], ['mode', 'wrecked'], ['card', true], ['race', true], ['run', true], ['fight', true], ['trip', true]]) expect(!canShow({ ...ctx, [k]: v }), `canShow should be false while ${k} is ${v}`);
    expect(!canShow(null), 'canShow with nothing to go on should wait');

    const by = GROUPS.map((g) => `${g} ${COUNTED.filter((h) => h.group === g).length}`).join(', ');
    return { errors, note: `${TOTAL} honours (${by}), 1 secret, ${HONOUR_LIST.filter((h) => h.waits).length} waiting; ${W.islands.length} islands, ${W.ports.length} ports, ${W.chests.length} chests (${laid} levels laid out) on ${W.kinds.length} kinds` };
  },

  // The paint yard's catalog (paints.js): every item is sold or earned, priced
  // in its kind's range, on a part that takes it; earned ones unlock from the
  // state they name; and a livery becomes the colours the boat draws.
  async paints() {
    const errors = [];
    const P = await load('paints.js');
    const { PAINTS, LIVERY_PARTS, KINDS, keyOf, ownsPaint, isEarned, newlyEarned, liveryFor, normalizeLivery, blankLivery, paintsOf } = P;
    const RANGE = { paint: [200, 600], cloth: [400, 1000], emblem: [500, 1200], flag: [150, 400], figurehead: [1500, 3000], masthead: [200, 2000] };
    const keys = new Set();
    for (const p of PAINTS) {
      const k = keyOf(p);
      if (keys.has(k)) errors.push(`${k}: listed twice`);
      keys.add(k);
      if (!KINDS[p.kind] || !RANGE[p.kind]) errors.push(`${k}: no such kind`);
      if (!p.name) errors.push(`${k}: no name`);
      if (p.earn) { if (p.price || !p.earn.hint) errors.push(`${k}: an earned item has no price and a hint`); }
      else if (!(p.price >= RANGE[p.kind][0] && p.price <= RANGE[p.kind][1])) errors.push(`${k}: ${p.price} gold is outside ${RANGE[p.kind].join('-')}`);
      if (['paint', 'cloth', 'flag'].includes(p.kind) && !/^#[0-9a-f]{6}$/i.test(p.color || '')) errors.push(`${k}: needs a colour`);
      if (p.color2 && !p.pattern) errors.push(`${k}: a second colour with no pattern`);
    }
    for (const kind of Object.keys(KINDS)) {
      if (paintsOf(kind).some((p) => !p.earn) === !!KINDS[kind].gifts) errors.push(`${kind}: ${KINDS[kind].gifts ? 'a shelf of gifts that sells something' : 'nothing to buy'}`);
      if (!LIVERY_PARTS.some((part) => part.kind === kind)) errors.push(`${kind}: no part takes it`);
    }
    // earned items: locked on a fresh save, unlocked by what they say
    const fresh = { rival: { chapter: 0, flags: {} }, wardrobe: [], paints: [] };
    const earned = PAINTS.filter((p) => p.earn);
    for (const p of earned) if (isEarned(fresh, p, { charted: false, honours: 0 })) errors.push(`${keyOf(p)}: earned on a fresh save`);
    const done = { rival: { chapter: 8, flags: { dye: true } }, wardrobe: ['hat:flowerCrown'], paints: [], sightings: { seen: { aurora: { n: 3 } }, rescue: { saved: 5 }, penpal: { stage: 7 } }, home: { flowers: { picked: {}, pressed: Object.fromEntries(Array.from({ length: 61 }, (_, i) => [i, 1])) } }, eruption: { stage: 'done', quests: 4 }, yeti: { stage: 'told', best: 1 }, towns: { Lanternfall: { walked: 1, top: true } } };
    const full = { charted: true, honours: Infinity };
    for (const p of earned) if (!isEarned(done, p, full)) errors.push(`${keyOf(p)}: not earned when its rule is met`);
    // the honours' three (Phase 21): each at its count and not one short; the count comes in ctx, as charted does
    const { HONOURS } = await load('config.js');
    for (const { at, key } of HONOURS.rewards) {
      const [kind, id] = key.split(':'), p = P.paintInfo(kind, id);
      if (!p || p.earn?.rule !== 'honours' || isEarned(done, p, { honours: at - 1 }) || !isEarned(fresh, p, { honours: at })) errors.push(`${key}: should be in the catalogue, earned at ${at} honours and not before`);
    }
    // cinder black: the shipwright's tools (the refugees' fourth quest), and not the third
    const cinder = P.paintInfo('paint', 'cinderBlack');
    if (!cinder || isEarned({ eruption: { stage: 'done', quests: 3 } }, cinder) || isEarned({ eruption: { stage: 'run', quests: 4 } }, cinder)) errors.push("Cinder black should be earned by the refugees' fourth quest, and not before");
    // the northern lights' cloth: the third sighting, not the second; green at the foot into violet at the head
    const lights = P.paintInfo('cloth', 'northernLights');
    if (!lights || isEarned({ sightings: { seen: { aurora: { n: 2 } } } }, lights) || !isEarned({ sightings: { seen: { aurora: { n: 3 } } } }, lights)) errors.push('the Northern lights cloth should be earned by the third sighting of the northern lights, and not before');
    if (lights?.pattern !== 'fade' || !lights.color2 || liveryFor({ sail: 'northernLights' })?.sailLook?.pattern !== 'fade') errors.push('the Northern lights cloth should fade from one colour into a second, and the boat should be told so');
    if (newlyEarned(done, full).length !== earned.length) errors.push('newlyEarned should list every earned item not yet claimed');
    if (newlyEarned({ ...done, paints: earned.map(keyOf) }, full).length) errors.push('newlyEarned should skip claimed items');
    if (!ownsPaint({ paints: ['emblem:owl'] }, 'emblem', 'owl') || ownsPaint({ paints: ['emblem:owl'] }, 'figurehead', 'owl')) errors.push('the owl emblem and the owl figurehead should be owned apart');
    // liveries
    if (liveryFor(blankLivery()) !== null) errors.push('an unpainted livery should draw as the tier\'s look (null)');
    const all = Object.fromEntries(LIVERY_PARTS.map((part) => [part.id, paintsOf(part.kind).find((p) => p.pattern || p.shape)?.id || paintsOf(part.kind)[0].id]));
    const L = liveryFor(all);
    for (const part of LIVERY_PARTS) if (!L?.[part.id]) errors.push(`liveryFor left out the ${part.id}`);
    if (!L.sailLook?.pattern || !L.flagLook?.shape && !L.flagLook?.pattern) errors.push('liveryFor should carry a patterned cloth\'s look');
    if (JSON.stringify(normalizeLivery(all)) !== JSON.stringify(all)) errors.push('normalizeLivery changed a good livery');
    return { errors, note: `${PAINTS.length} items, ${earned.length} earned, ${LIVERY_PARTS.length} parts` };
  },

  // The living sea's rules (sightings.js): each kind turns up only where and
  // when it should, the pity timer brings the rare one round, events are
  // placed in open water off the bow (`count` placements in a toy sea), and
  // the Sightings log, its milestones and its words all line up.
  // Fireworks (fireworks/shells.js): the Stores sell what the plan says, every shell
  // makes sparks, a special is flat on to whoever watches, a rocket gets where it is
  // aimed, and the grand finale is forty shells in half a minute that the sky can hold
  // on High and on Low.
  async fireworks() {
    const errors = [];
    const S = await load('fireworks/shells.js');
    const { FIREWORKS } = await load('config.js');
    const { STORES } = await load('story-text.js');
    const { FIREWORK } = await load('rival-text.js');
    const { SHEETS } = await load('gallery/sheets.js');
    const ALL = [...S.KINDS, ...S.SPECIALS];
    // the Stores
    const want = { box: [120, 6, 0, 0], crate: [450, 20, 4, 0], finale: [1500, 0, 0, 1] };
    for (const [id, [price, rocket, special, finale]] of Object.entries(want)) {
      const it = FIREWORKS.items[id];
      if (!it || it.price !== price || (it.rocket || 0) !== rocket || (it.special || 0) !== special || (it.finale || 0) !== finale) errors.push(`Stores: ${id} should cost ${price} for ${rocket} rockets, ${special} specials, ${finale} finales`);
      if (!it?.name || !STORES.about[id]) errors.push(`Stores: ${id} needs a name and a line about it`);
    }
    if (FIREWORKS.hold !== 40) errors.push(`the hold takes ${FIREWORKS.hold} shells, not 40`);
    for (const k of ['rocket', 'special', 'finale']) if (!STORES.loads[k] || !STORES.none[k]) errors.push(`story-text.js STORES: no label or "none left" line for ${k}`);
    for (const who of ['rival', 'friend']) {
      if (!FIREWORK[who]?.length) errors.push(`rival-text.js FIREWORK.${who}: Sable has nothing to say`);
      for (const l of FIREWORK[who] || []) if (/\{(?!captain\})\w+\}/.test(l)) errors.push(`rival-text.js FIREWORK.${who}: "${l}" has a blank that is never filled`);
    }
    // the hold
    const hold = (rocket, special = 0, finale = 0) => ({ rocket, special, finale, cheered: [] });
    if (S.noRoomFor(hold(34), 'box') || S.noRoomFor(hold(30, 5), 'box') !== 'hold') errors.push('a box of rockets should fit a hold with 34 shells in it, and not one with 35');
    if (S.noRoomFor(hold(10, 6), 'crate') || S.noRoomFor(hold(17), 'crate') !== 'hold') errors.push('a festival crate should fit a hold with 16 shells in it, and not one with 17');
    if (S.noRoomFor(hold(40, 0, FIREWORKS.finales - 1), 'finale') || S.noRoomFor(hold(0, 0, FIREWORKS.finales), 'finale') !== 'finales') errors.push(`the hold should take ${FIREWORKS.finales} grand finales whatever else is in it, and no more`);
    const stowed = S.stow(S.stow(S.blankStock(), 'crate'), 'finale');
    if (stowed.rocket !== 20 || stowed.special !== 4 || stowed.finale !== 1) errors.push('stowing a crate and a finale should leave 20 rockets, 4 specials and 1 finale');
    if (S.specialsFor(false).includes('wing') || !S.specialsFor(true).includes('wing')) errors.push("Sable's wing should be a special only with the crimson cloth");
    // how a spark flies: the sum the shader also does, against small steps
    {
      const v = [12, 30, -7], drag = 1.7, grav = 5, dt = 1e-4;
      let p = [0, 0, 0], u = [...v];
      for (let t = 0; t < 2; t += dt) { p = p.map((x, i) => x + u[i] * dt); u = u.map((x, i) => x + (-drag * x - (i === 1 ? grav : 0)) * dt); }
      const f = S.fly(v, drag, grav, 2);
      if (Math.hypot(f[0] - p[0], f[1] - p[1], f[2] - p[2]) > 0.02) errors.push(`fly() is ${Math.hypot(f[0] - p[0], f[1] - p[1], f[2] - p[2]).toFixed(3)} m off the same throw taken in small steps`);
    }
    // every shell
    const counts = {};
    for (const kind of ALL) {
      for (const [q, R] of Object.entries(S.RING)) {
        const s = S.makeShell(kind, { seed: 11, detail: R.detail });
        counts[`${kind}:${q}`] = s.count;
        if (!(s.count > 20) || s.data.length !== s.count * S.STRIDE) errors.push(`${kind} (${q}): ${s.count} points`);
        if (s.data.some((x) => !Number.isFinite(x))) errors.push(`${kind} (${q}): a point is not a number`);
        if (!(s.peak > 0 && s.peak < s.life) || !S.COLORS[s.color] || s.light.length !== 3) errors.push(`${kind} (${q}): needs a best moment inside its life, a colour and a light for the sea`);
        if (!S.SHELL_NAMES[kind]) errors.push(`${kind}: no name`);
        for (let i = 0; i < s.count; i++) {
          const life = s.data[i * S.STRIDE + 8], drag = s.data[i * S.STRIDE + 10];
          if (!(life > 0) || !(drag > 0)) { errors.push(`${kind} (${q}): point ${i} never burns, or has no drag`); break; }
        }
      }
      if (!(counts[`${kind}:low`] < counts[`${kind}:high`] * 0.75)) errors.push(`${kind}: Low quality should make clearly fewer sparks (${counts[`${kind}:low`]} against ${counts[`${kind}:high`]})`);
      if (S.makeShell(kind, { seed: 11 }).data.join() !== S.makeShell(kind, { seed: 11 }).data.join()) errors.push(`${kind}: the same seed should make the same shell`);
    }
    for (const kind of S.SPECIALS) {
      // facing north (face 0) its sparks fly east-west and up-down, hardly at all towards the viewer
      const s = S.makeShell(kind, { seed: 3, face: 0 });
      let deep = 0;
      for (let i = 0; i < s.count; i++) if (s.data[i * S.STRIDE + 13] === S.SPARK) deep = Math.max(deep, Math.abs(s.data[i * S.STRIDE + 5]));
      if (deep > 2) errors.push(`${kind}: a special should be thrown flat on to the viewer (a spark leaves at ${deep.toFixed(1)} m/s towards them)`);
    }
    if (!S.makeShell('crackle', { seed: 2 }).cracks.length || !S.makeShell('crossette', { seed: 2 }).cracks.length) errors.push('a crackle and a crossette should say when they pop');
    // a rocket
    const r = S.makeRocket({ height: 60, dx: 10, dz: -5 });
    if (Math.hypot(r.apex[0] - 10, r.apex[1] - 60, r.apex[2] + 5) > 0.01) errors.push(`a rocket aimed 10 m east, 5 m north and 60 m up gets to ${r.apex.map((x) => x.toFixed(1)).join(', ')}`);
    if (FIREWORKS.height !== 60) errors.push(`rockets burst ${FIREWORKS.height} m up, not about 60`);
    // the grand finale, with and without Sable's wing
    let most = {};
    for (const wing of [false, true]) {
      for (let seed = 1; seed <= 20; seed++) {
        const show = S.finaleShow(seed, { wing }), label = `finale ${seed}${wing ? ' (wing)' : ''}`;
        if (show.length !== FIREWORKS.finale.shells) errors.push(`${label}: ${show.length} shells, not ${FIREWORKS.finale.shells}`);
        const end = Math.max(...show.map((x) => x.t)) + FIREWORKS.rise;
        if (Math.abs(end - FIREWORKS.finale.seconds) > 3) errors.push(`${label}: the last shell bursts at ${end.toFixed(1)} s, not about ${FIREWORKS.finale.seconds}`);
        if (show.some((x, i) => i && x.t < show[i - 1].t)) errors.push(`${label}: out of order`);
        for (const x of show) if (!ALL.includes(x.kind) || !S.COLORS[x.color] || Math.abs(x.side) > 1 || !(x.height > 0.7 && x.height < 1.3)) errors.push(`${label}: a ${x.kind} in ${x.color}, ${x.side} to one side and ${x.height} high`);
        for (const kind of S.KINDS) if (!show.some((x) => x.kind === kind)) errors.push(`${label}: no ${kind}`);
        const sp = show.filter((x) => S.SPECIALS.includes(x.kind)).map((x) => x.kind);
        if (sp.length !== 3 || sp.includes('wing') !== wing) errors.push(`${label}: its specials are ${sp.join(', ')}`);
        // the sky is a ring of points: a shell must not be written over while it still burns
        for (const [q, R] of Object.entries(S.RING)) {
          const lit = show.map((x) => {
            const s = S.makeShell(x.kind, { seed: x.seed, color: x.color, detail: R.detail });
            return { t: x.t, n: s.count + S.makeRocket({ seed: x.seed, detail: R.detail }).count, end: x.t + FIREWORKS.rise + s.life };
          });
          for (const [j, a] of lit.entries()) {
            const n = a.n + lit.slice(j + 1).filter((b) => b.t < a.end).reduce((sum, b) => sum + b.n, 0);
            most[q] = Math.max(most[q] || 0, n);
            if (n > R.points) { errors.push(`${label}, ${q}: ${n} points alight at once, and the sky holds ${R.points}`); break; }
          }
        }
      }
    }
    // the gallery's sheet shows every one of them
    const shown = new Set(SHEETS.fireworks?.make({}).cells.map((c) => c.q.kind));
    for (const kind of ALL) if (!shown.has(kind)) errors.push(`the gallery's fireworks sheet has no ${kind}`);
    return { errors, note: `${ALL.length} shells (${S.KINDS.length} kinds, ${S.SPECIALS.length} specials), a peony of ${counts['peony:high']} points (${counts['peony:low']} on Low); 40 finales of ${FIREWORKS.finale.shells} shells, at most ${most.high} points alight of ${S.RING.high.points} (${most.low} of ${S.RING.low.points} on Low)` };
  },

  async sea(count = 3000) {
    const errors = [];
    const S = await load('sightings.js');
    const { EVENTS, LOG, MILESTONES, HEARS, BOUNTY_KINDS, eventWeights, canHappenAt, applyBounties, pickKind, placeEvent, openWater, recordSighting, nextRoll } = S;
    const { mulberry32 } = await load('util.js');
    const { WORLD_HALF } = await load('config.js');
    const { STYLES } = await load('cosmetics.js');
    const { SIGHTINGS, REPORTS, BOUNTY, BOTTLES, GHOST_LOG } = await load('story-text.js');
    const ROLES = { chart: 1, deliver: 1, salvage: 1, retrieve: 1, report: 1 }; // the giver roles in quests.js (which needs three.js)
    const expect = (ok, what) => { if (!ok) errors.push(what); };
    const kinds = Object.keys(EVENTS);

    // where and when
    const W = (o = {}) => eventWeights({ z: 0, night: 0, weather: 'clear', chapter: 3, ...o });
    const north = -WORLD_HALF * 0.8, south = WORLD_HALF * 0.8;
    expect(W({ z: south }).whale === 0, 'whales turn up in tropical water');
    expect(W({ weather: 'storm' }).whale === 0, 'whales turn up in a storm');
    expect(W({ z: north }).whale > W().whale && W().whale > 0, 'whales should be likeliest in cold water, and found in temperate water');
    expect(W({ z: north }).dolphins === 0, 'dolphins turn up in cold water');
    for (const w of ['cloudy', 'rain', 'storm', 'fog']) expect(W({ weather: w }).dolphins === 0, `dolphins turn up in ${w}`);
    expect(W({ z: south }).dolphins > W().dolphins && W({ weather: 'breezy' }).dolphins > 0, 'dolphins should be likeliest in tropical water, in clear or breezy weather');
    expect(W().ghostShip === 0 && W({ night: 0.5 }).ghostShip === 0, 'the ghost ship turns up by day');
    expect(W({ night: 1, chapter: 1 }).ghostShip === 0, 'the ghost ship turns up before the first journal');
    expect(W({ night: 1, weather: 'fog' }).ghostShip > W({ night: 1 }).ghostShip && W({ night: 1 }).ghostShip > 0, 'the ghost ship should turn up at night, likelier in fog');
    expect(W({ night: 1 }).ghostShip < W({ night: 1 }).whale, 'the ghost ship should be rarer than a whale');
    expect(W({ z: south }).turtles > 0 && W().turtles === 0 && W({ z: north }).turtles === 0, 'turtles should turn up in tropical water only');
    expect(W({ z: south, night: 1 }).turtles === 0 && W({ z: south, weather: 'rain' }).turtles === 0, 'turtles turn up at night or in the rain');
    expect(W({ z: south, night: 1 }).bloom > W({ night: 1 }).bloom && W({ night: 1 }).bloom > 0, 'the bloom should be likeliest in tropical water, and found in temperate water');
    expect(W({ z: south }).bloom === 0 && W({ z: north, night: 1 }).bloom === 0, 'the bloom turns up by day or in cold water');
    expect(W({ z: north }).iceberg > 0 && W().iceberg === 0 && W({ z: south }).iceberg === 0, 'icebergs should turn up in cold water only');
    expect(W({ weather: 'storm' }).waterspout > 0 && ['clear', 'breezy', 'cloudy', 'rain', 'fog'].every((w) => W({ weather: w }).waterspout === 0), 'waterspouts should turn up in storms only');
    expect(W().bottle > 0 && W({ z: north }).bottle > 0 && W({ z: south, night: 1 }).bottle > 0 && W({ weather: 'storm' }).bottle === 0, 'a bottle should turn up anywhere, but not in a storm');
    expect(W().bottle < W().whale, 'a bottle should be less common than a whale');
    // the northern lights: the cold north only, at night, in clear or breezy weather; common there, but less so than ice
    const up = { z: north, night: 1 };
    expect(W(up).aurora > 0 && W({ ...up, weather: 'breezy' }).aurora > 0, 'the northern lights should turn up in the cold north on a clear or breezy night');
    for (const w of ['cloudy', 'rain', 'storm', 'fog']) expect(W({ ...up, weather: w }).aurora === 0, `the northern lights turn up in ${w}`);
    expect(W({ z: north }).aurora === 0 && W({ z: north, night: 0.5 }).aurora === 0, 'the northern lights turn up by day');
    expect(W({ night: 1 }).aurora === 0 && W({ z: south, night: 1 }).aurora === 0, 'the northern lights turn up south of the cold');
    expect(W(up).aurora === 0.8 && W(up).aurora < W(up).iceberg && !EVENTS.aurora.rare, 'the northern lights should weigh 0.8 (an iceberg is 1.2) and not be rare');
    expect(EVENTS.aurora.sky && !EVENTS.aurora.place && kinds.filter((k) => EVENTS[k].sky).join() === 'aurora', 'the northern lights should be the one thing with no place on the sea (sky)');
    expect(canHappenAt('aurora', north) && !canHappenAt('aurora', 0) && !canHappenAt('aurora', south), 'canHappenAt: the northern lights are the cold north\'s');
    expect(!BOUNTY_KINDS.includes('aurora'), 'a quest board should not ask for the northern lights: there is nowhere to look for them but up');
    {
      // most cold, clear nights: the look at dusk looks up first (AURORA.dusk), and is an ordinary roll otherwise
      const { AURORA } = await load('config.js');
      const dice = mulberry32(1602), missed = {};
      let nights = 0;
      for (let i = 0; i < 10000; i++) if (dice() < AURORA.dusk || pickKind(dice, W(up), missed) === 'aurora') nights++;
      expect(nights > 5500 && nights < 8500, `the northern lights came out on ${nights} of 10000 clear northern nights: should be most of them, not all`);
    }
    // a castaway: temperate or tropical water, by day, in fine or cloudy weather; not rough water, not before Journal I, not with somebody aboard
    expect(W().castaway === 0.5 && W({ z: south }).castaway > 0 && W({ weather: 'cloudy' }).castaway > 0 && W({ weather: 'breezy' }).castaway > 0, 'a castaway should turn up in temperate and tropical water by day, weight 0.5');
    expect(W({ z: north }).castaway === 0 && W({ night: 1 }).castaway === 0 && W({ night: 0.5 }).castaway === 0, 'a castaway turns up in the cold north or at night');
    for (const w of ['rain', 'storm', 'fog']) expect(W({ weather: w }).castaway === 0, `a castaway turns up in ${w}`);
    expect(W({ sea: { shallow: 0, rough: 0.4 } }).castaway === 0 && W({ chapter: 1 }).castaway === 0 && W({ carrying: true }).castaway === 0, 'a castaway turns up in rough water, before Journal I, or while somebody is aboard already');
    expect(EVENTS.castaway.place?.min === 170 && EVENTS.castaway.place.max === 300 && EVENTS.castaway.place.clear === 60, 'a sandbar is placed 170-300 m off with 60 m clear');
    // the sea zones (sea-zones.js): rough water breeds waterspouts, but only in a storm; turtles and the bloom favour the home shallows
    const inRough = { shallow: 0, rough: 1 }, atHome = { shallow: 1, rough: 0 }, plainSea = { shallow: 0, rough: 0 };
    expect(W({ weather: 'storm', sea: inRough }).waterspout > W({ weather: 'storm' }).waterspout && W({ sea: inRough }).waterspout === 0, 'waterspouts should be likelier in rough water, and still only in a storm');
    expect(W({ sea: atHome }).turtles > W({ z: south }).turtles && W({ sea: atHome, night: 1 }).turtles === 0 && W({ z: north, sea: plainSea }).turtles === 0, 'turtles should favour the home shallows, by day, and stay out of cold water elsewhere');
    expect(W({ night: 1, sea: atHome }).bloom > W({ night: 1 }).bloom && W({ sea: atHome }).bloom === 0, 'the bloom should favour the home shallows, at night');
    expect(JSON.stringify(W({ sea: plainSea })) === JSON.stringify(W()) && JSON.stringify(W({ night: 1, weather: 'storm', sea: plainSea })) === JSON.stringify(W({ night: 1, weather: 'storm' })), 'plain sea should leave the weights as they are');
    // in a storm the waterspout is the likeliest thing by far
    const storm = W({ weather: 'storm', night: 1 });
    expect(kinds.every((k) => k === 'waterspout' || storm[k] < storm.waterspout), 'the waterspout should be the likeliest thing in a storm');

    // bounties: only kinds you can go looking for, alone inside the circle, never where they can't happen
    for (const k of BOUNTY_KINDS) {
      expect(EVENTS[k] && SIGHTINGS[k]?.wanted, `bounty kind ${k} needs to be an event with a "wanted" name`);
      expect([north, 0, south].some((z) => canHappenAt(k, z)), `bounty kind ${k} can't happen anywhere`);
    }
    expect(!canHappenAt('iceberg', south) && canHappenAt('iceberg', north) && !canHappenAt('turtles', north) && canHappenAt('ghostShip', 0), 'canHappenAt disagrees with the weights');
    const circle = [{ kind: 'whale', x: 0, z: 0, r: 500 }, { kind: 'iceberg', x: 0, z: 0, r: 500 }];
    const inC = W(), outC = W();
    expect(applyBounties(inC, circle, 100, 100) && inC.whale === W().whale && inC.iceberg === 0, 'a bounty should leave its own kind as likely as it was, and never make it possible where it is not');
    expect(kinds.every((k) => k === 'whale' || inC[k] === 0), `inside a search circle nothing but what it asks for should turn up (${kinds.filter((k) => k !== 'whale' && inC[k] > 0)})`);
    // Wren's dolphins off Windrest on a fine day: every roll in the circle is dolphins; in the rain, nothing turns up at all
    const pod = [{ kind: 'dolphins', x: 0, z: 0, r: 520 }];
    for (const weather of ['clear', 'breezy', 'rain', 'storm']) for (const night of [0, 1]) {
      const w = W({ weather, night, sea: { shallow: 1, rough: 0 } }), dolphins = w.dolphins;
      applyBounties(w, pod, 0, 0);
      const r = mulberry32(7), picks = new Set(Array.from({ length: 200 }, () => pickKind(r, { ...w }, {})));
      expect(dolphins > 0 ? picks.size === 1 && picks.has('dolphins') : picks.size === 1 && picks.has(null), `a dolphin search in ${weather} by ${night ? 'night' : 'day'} turned up ${[...picks]}`);
    }
    expect(!applyBounties(outC, circle, 900, 0) && outC.whale === W().whale, 'a bounty should change nothing outside its circle');
    for (const key of ['title', 'text', 'search', 'seen']) expect(BOUNTY[key], `BOUNTY.${key} is missing`);

    // picking: by weight, never what can't happen, and the pity timer
    const rng = mulberry32(20261125);
    const tally = {}, miss = {};
    let gap = 0, longest = 0;
    for (let i = 0; i < 4000; i++) {
      const k = pickKind(rng, W({ night: 1 }), miss);
      tally[k] = (tally[k] || 0) + 1;
      if (k === 'ghostShip') { longest = Math.max(longest, gap); gap = 0; } else gap++;
    }
    expect(['whale', 'dolphins', 'bloom', 'bottle', 'ghostShip'].every((k) => tally[k] > 0) && !tally.turtles && !tally.iceberg && !tally.waterspout,
      `4000 clear temperate night rolls should bring whales, dolphins, the bloom, bottles and the ghost ship, and nothing else (${JSON.stringify(tally)})`);
    expect(longest <= 8, `the ghost ship stayed away for ${longest} rolls in a row: the pity timer should cap it at 8`);
    for (let i = 0; i < 500; i++) expect(pickKind(rng, W(), {}) !== 'ghostShip', 'the ghost ship was picked by day');
    expect(pickKind(rng, Object.fromEntries(kinds.map((k) => [k, 0])), {}) === null, 'something was picked when nothing can happen');
    for (let i = 0; i < 50; i++) { const t = nextRoll(rng); expect(t >= 180 && t <= 360, `the next roll in ${t.toFixed(0)} s: should be 3-6 minutes`); }

    // placing: a toy sea of round islands with a rock or two off each
    const isles = [];
    for (let i = 0; i < 60; i++) isles.push({ x: (rng() * 2 - 1) * 6000, z: (rng() * 2 - 1) * 6000, r: 50 + rng() * 220 });
    for (const I of isles) { I.bound = I.r * 1.32; const a = rng() * 6.283; I.rock = { x: I.x + Math.cos(a) * (I.r + 50), z: I.z + Math.sin(a) * (I.r + 50), r: 5 }; }
    const sea = {
      islands: isles,
      heightAt: (x, z) => Math.max(-40, ...isles.map((I) => (I.r - Math.hypot(I.x - x, I.z - z)) * 0.5)),
      rockHit: (x, z, rad) => isles.find((I) => Math.hypot(I.rock.x - x, I.rock.z - z) < I.rock.r + rad)?.rock || null,
    };
    let placed = 0;
    for (let i = 0; i < count; i++) {
      const boat = { x: (rng() * 2 - 1) * 6200, z: (rng() * 2 - 1) * 6200, heading: rng() * 6.283 };
      // each kind has its own distances (a bottle is close, a waterspout is not); the sky needs no place
      const onSea = kinds.filter((k) => !EVENTS[k].sky), kind = onSea[i % onSea.length];
      const P = { min: 150, max: 300, clear: 60, ...EVENTS[kind].place };
      const at = placeEvent(rng, sea, boat, EVENTS[kind].place);
      if (!at) continue;
      placed++;
      const d = Math.hypot(at.x - boat.x, at.z - boat.z);
      const off = Math.abs(Math.atan2(Math.sin(Math.atan2(at.x - boat.x, at.z - boat.z) - boat.heading), Math.cos(Math.atan2(at.x - boat.x, at.z - boat.z) - boat.heading)));
      const where = `placement ${i} (${at.x.toFixed(0)}, ${at.z.toFixed(0)})`;
      if (d < P.min - 1 || d > P.max + 1) errors.push(`${where}: ${d.toFixed(0)} m from the boat, should be ${P.min}-${P.max}`);
      if (off < 0.3) errors.push(`${where}: dead ahead (${off.toFixed(2)} rad off the bow)`);
      if (!openWater(sea, at.x, at.z, P.clear)) errors.push(`${where}: not open water`);
      if (isles.some((I) => Math.hypot(I.x - at.x, I.z - at.z) < I.r + 30)) errors.push(`${where}: on or against an island`);
      if (Math.abs(at.x) > WORLD_HALF - 350 || Math.abs(at.z) > WORLD_HALF - 350) errors.push(`${where}: outside the world`);
      if (errors.length > 12) break;
    }
    expect(placed > count * 0.6, `only ${placed} of ${count} placements found room: open water should nearly always have some`);
    expect(!placeEvent(rng, sea, { x: isles[0].x, z: isles[0].z, heading: 0 }, { min: 10, max: isles[0].r * 0.5 }), 'an event was placed in the middle of an island');

    // the log and its milestones
    const seen = {};
    const five = [1, 2, 3, 4, 5, 6].map((day) => recordSighting(seen, 'whale', { day, near: 'north of here' }));
    expect(five[0].first && !five[1].first, 'only the first sighting should be the first');
    expect(five.map((r) => !!r.milestone).join() === 'false,false,false,false,true,false', 'the whale milestone should be earned on the fifth sighting only');
    expect(seen.whale.n === 6 && seen.whale.day === 1 && seen.whale.near === 'north of here', 'the log should keep the count, and the first day and place');

    // the words: every kind has its lines, its card and (the living sea's own) its report
    for (const k of kinds) {
      for (const key of ['name', 'hint', 'cue', 'tip', 'about']) expect(SIGHTINGS[k]?.[key], `SIGHTINGS.${k}.${key} is missing`);
      expect(LOG.includes(k), `${k} has no card in the Sightings tab (LOG)`);
      if (EVENTS[k].rescue) { expect(!REPORTS[k] && !HEARS[k], `${k} is a rescue: carrying them home is its quest (rescue.js), not a report`); continue; }
      for (const key of ['added', 'title', 'text', 'label', 'status', 'eyebrow', 'done', 'pageName', 'page', 'gold']) expect(REPORTS[k]?.[key], `REPORTS.${k}.${key} is missing`);
      expect(k === 'bottle' || REPORTS[k]?.stale, `REPORTS.${k}.stale is missing`); // the bottle's letter keeps
      expect(ROLES[HEARS[k]], `${k} has nobody to hear about it (HEARS)`);
    }
    expect(BOTTLES.notes?.length >= 4 && BOTTLES.letter?.text && BOTTLES.chart?.text && BOTTLES.note?.title, 'BOTTLES needs a letter, a chart, a note title and a few notes');
    expect(GHOST_LOG.cards?.length >= 3 && GHOST_LOG.cards.every((c) => c.art && c.text) && GHOST_LOG.text && GHOST_LOG.noAnchor && GHOST_LOG.found?.text, "GHOST_LOG needs its steps, its find and the log's cards");
    // (every kind in the log has its row and its card: a name, a hint and what it is; its picture is checked with the pen pal's)
    for (const k of LOG) for (const key of ['name', 'hint', 'about']) expect(SIGHTINGS[k]?.[key], `SIGHTINGS.${k}.${key} is missing`);
    for (const key of ['seenOf', 'prev', 'next', 'close']) expect(typeof SIGHTINGS[key] === 'string', `SIGHTINGS.${key} is missing (the Sightings list and its card)`);
    const { paintInfo, isEarned } = await load('paints.js');
    for (const [k, M] of Object.entries(MILESTONES)) {
      if (M.paint) {
        // a paint is earned by its own rule in paints.js: the two must count alike
        const p = paintInfo(...M.paint.split(':'));
        expect(p?.earn, `milestone ${k}: no earned paint "${M.paint}"`);
        if (p) expect(isEarned({ sightings: { seen: { [k]: { n: M.n } } } }, p) && !isEarned({ sightings: { seen: { [k]: { n: M.n - 1 } } } }, p), `milestone ${k}: paints.js should earn ${M.paint} at the same ${M.n} sightings`);
      } else expect(STYLES.some((s) => s.id === M.cosmetic), `milestone ${k}: no cosmetic "${M.cosmetic}"`);
      expect(SIGHTINGS.rewards[k]?.title && SIGHTINGS.rewards[k]?.text, `SIGHTINGS.rewards.${k} needs a title and text`);
    }
    return { errors, note: `${kinds.length} kinds; ${placed} of ${count} placements in open water; the ghost ship at most ${longest} rolls apart` };
  },

  // The northern lights (sea-aurora.js): a whole display run on paper. It comes up
  // in half a minute, is seen as soon as it is bright, lasts about three minutes and
  // goes out by itself; sailing south, cloud and dawn put it out early; the wake takes
  // less of it than of the glowing bloom. The sky and the sea both have its uniform
  // (fewer curtains on Low), Grandma has her line, and the gallery has its sheets.
  async aurora() {
    const errors = [];
    const expect = (ok, what) => { if (!ok) errors.push(what); };
    const { Aurora, auroraWeight, auroraHolds, AURORA_WAKE } = await load('sea-aurora.js');
    const { AURORA, MUSIC } = await load('config.js');
    const { mulberry32 } = await load('util.js');
    const { SIGHTINGS } = await load('story-text.js');
    const { READY_KEYS } = await load('home-news.js');
    const { NEWS_LINES } = await load('home-text.js');
    const { SHEETS } = await load('gallery/sheets.js');
    const { cueFor } = await load('music-cues.js');
    const rng = mulberry32(1601), dt = 0.1;
    const cold = { boat: { x: 40, z: -5000 }, region: 'cold', night: 1, weather: 'clear' };
    /** One display: `change(t)` gives what differs from a clear cold night at second t. Returns what happened. */
    const show = (change = () => null, leaveAt = Infinity) => {
      const A = new Aurora(), out = { seen: null, full: null, end: null, peak: 0, last: null, wake: 0, steady: true, calls: 0 };
      A.start({ at: { x: 0, z: 0 }, rng });
      let was = 0;
      for (let t = dt; t < 400 && !A.done; t += dt) {
        if (t >= leaveAt) A.leave();
        A.update(dt, { ...cold, ...change(t), lights: (k) => { out.last = k; out.calls++; } });
        if (A.bright && out.seen == null) out.seen = t;
        if (A.k >= 1 && out.full == null) out.full = t;
        if ((A.phase === 'swell' || A.phase === 'ripple') && A.k < was - 1e-9) out.steady = false;
        was = A.k;
        out.peak = Math.max(out.peak, A.k); out.wake = Math.max(out.wake, A.wake);
        if (A.done) { out.end = t; out.pos = { ...A.pos }; }
      }
      return out;
    };
    let shortest = Infinity, longest = 0;
    for (let i = 0; i < 40; i++) {
      const D = show();
      expect(D.end != null, 'a display never ended');
      if (D.end == null) break;
      shortest = Math.min(shortest, D.end); longest = Math.max(longest, D.end);
      expect(D.seen != null && D.seen < AURORA.swell && D.seen > 5, `the lights were bright enough to be seen after ${D.seen?.toFixed(0)} s: should be while they swell, not at once`);
      expect(D.full != null && Math.abs(D.full - AURORA.swell) < 1, `the lights took ${D.full?.toFixed(0)} s to come up, not half a minute`);
      expect(D.steady && D.peak <= 1 + 1e-9, 'the lights should swell steadily and never go past full');
      expect(D.last === 0 && D.calls > 100, 'the sky should be told how bright the lights are every frame, and told 0 at the end');
      expect(D.pos.x === cold.boat.x && D.pos.z === cold.boat.z, 'the lights are the sky: they should stay over the boat');
      expect(D.wake > 0 && D.wake <= AURORA.wake + 1e-9, 'the wake should take a little of the lights');
    }
    expect(shortest >= 160 && longest <= 200, `displays lasted ${shortest.toFixed(0)}-${longest.toFixed(0)} s: should be about three minutes`);
    expect(AURORA.wake < 0.6, `the wake takes ${AURORA.wake} of the lights: should be gentler than the glowing bloom's 1`);
    expect(AURORA_WAKE.length === 3 && AURORA_WAKE[1] > AURORA_WAKE[0] && AURORA_WAKE[1] > AURORA_WAKE[2], 'the wake under the lights should be green');
    // put out early: sailing south, cloud, dawn, and the director's leave() (Sable is coming)
    const early = { 'sailing south out of the cold': { region: 'temperate' }, cloud: { weather: 'cloudy' }, rain: { weather: 'rain' }, fog: { weather: 'fog' }, 'a storm': { weather: 'storm' }, dawn: { night: 0.2 } };
    for (const [what, c] of Object.entries(early)) {
      const D = show((t) => (t > 70 ? c : null));
      expect(D.peak >= 1 && D.end != null && D.end > 70 + AURORA.fade * 0.5 && D.end < 70 + AURORA.fade + 2, `${what} should fade the lights out over about ${AURORA.fade} s (they went at ${D.end?.toFixed(0)} s, ${what} came at 70)`);
    }
    { const D = show(() => null, 50); expect(D.end != null && D.end < 50 + AURORA.fade + 2, 'leave() should fade the lights out'); }
    { const D = show((t) => (t > 10 ? { weather: 'cloudy' } : null)); expect(D.end != null && D.end < 10 + AURORA.fade && D.peak < 0.5, 'lights still coming up should go out sooner than full ones'); }
    // breezy weather and the dusk of the night hold them; they can't begin as late as they can last
    { const D = show((t) => (t > 60 ? { weather: 'breezy', night: 0.5 } : null)); expect(D.end > 160, 'breezy weather and a night that is thinning should not put the lights out'); }
    expect(auroraWeight('cold', 0.5, 'clear') === 0 && auroraHolds('cold', 0.5, 'clear') && !auroraHolds('cold', 0.3, 'clear'), 'the lights should not begin at night 0.5, should hold there, and should be gone by 0.3');
    for (const region of ['cold', 'temperate', 'tropical']) for (const night of [0, 0.3, 0.5, 0.7, 1]) for (const w of ['clear', 'breezy', 'cloudy', 'rain', 'storm', 'fog']) {
      if (auroraWeight(region, night, w) > 0 && !auroraHolds(region, night, w)) errors.push(`the lights could begin in ${region} water, night ${night}, ${w}, and go out at once`);
    }
    // the sky and the sea both draw it, Low draws less; the director sends it ashore and nothing else
    const sky = source[join(SRC, 'sky.js')], ocean = source[join(SRC, 'ocean.js')], game = source[join(SRC, 'game.js')], director = source[join(SRC, 'sea-events.js')];
    expect(/uniform float uAurora;/.test(sky) && /i < BANDS/.test(sky) && /bands = low \? 2 : 3/.test(sky), "sky.js: the dome's shader needs uAurora, and fewer curtains (BANDS) on Low");
    expect(/uniform float uAurora;/.test(ocean) && /uAurora: \{ value: 0 \}/.test(ocean), 'ocean.js: the sea needs uAurora for its green');
    expect(/ou\.uAurora\.value = this\.env\.auroraLit/.test(game) && /seaEvents\?\.updateAshore\(dt\)/.test(game), 'game.js should hand the sky\'s lights to the sea, and run them ashore');
    expect(/ev\.on\('ashore:enter', \(\) => this\.clear\(true\)\)/.test(director), 'sea-events.js: going ashore should clear everything but the sky');
    // the words, Grandma's line, the music's colour and the gallery
    for (const key of ['name', 'hint', 'cue', 'tip', 'about']) expect(SIGHTINGS.aurora?.[key], `SIGHTINGS.aurora.${key} is missing`);
    expect(!/\{side\}/.test(SIGHTINGS.aurora?.cue || ''), 'the lights are overhead: their cue should not say which side');
    expect(SIGHTINGS.rewards.aurora?.title && SIGHTINGS.rewards.aurora?.text && SIGHTINGS.cloth, 'SIGHTINGS.rewards.aurora (the cloth) needs a title and text');
    expect(READY_KEYS.includes('seen:aurora') && NEWS_LINES['seen:aurora']?.says, 'Grandma should have her line about the northern lights, and it should be news the game can make');
    expect(cueFor({ band: 'open', night: 1, aurora: 1 }).aurora && !cueFor({ band: 'open', night: 1, aurora: 0 }).aurora && !cueFor({ band: 'open', night: 1, aurora: MUSIC.aurora * 0.9 }).aurora, 'the music should take the lights\' colour once they show, and not before');
    expect(cueFor({ band: 'open', night: 1, aurora: 1 }).cue === cueFor({ band: 'open', night: 1 }).cue, 'the lights are a layer: the cue under them should be the night sea\'s own');
    for (const name of ['aurora', 'aurora-swell']) expect(SHEETS[name]?.make({}).cells.every((c) => c.q.show === 'aurora' && c.q.light === 'night'), `the gallery needs its ${name} sheet, at night`);
    expect(SHEETS.aurora?.make({}).cells.some((c) => c.q.low === '1') && SHEETS.aurora?.make({}).cells.some((c) => !c.q.low), 'the aurora sheet should show High and Low');
    return { errors, note: `40 displays of ${shortest.toFixed(0)}-${longest.toFixed(0)} s, seen while they swell; ${Object.keys(early).length} ways to put them out early` };
  },

  // Castaways (castaways.js, rescue.js, sea-castaway.js): every one on the roster has a real
  // home port and their words; the sandbar is run on paper with a toy boat: taken aboard, sailed
  // past, timed out, sent on by the director, or dropped mid-way, and nobody is ever left on it;
  // the boat runs aground on it without harm; somebody aboard survives a wreck and a reload; and
  // the fifth rescue earns the lifebuoy.
  async castaway() {
    const errors = [];
    const expect = (ok, what) => { if (!ok) errors.push(what); };
    const { ROSTER, FISHER_HOMES, whoAt, whoById, blankRescue, normalizeRescue, buoyEarned, CastawayEvent } = await load('castaways.js');
    const { CASTAWAY } = await load('config.js');
    const { CASTAWAY_TEXT: T } = await load('castaway-text.js');
    const { STYLES, normalizeProfile } = await load('cosmetics.js');
    const { paintInfo, isEarned } = await load('paints.js');
    const { migrate } = await load('save.js');
    const { mulberry32 } = await load('util.js');
    const { READY_KEYS, happened } = await load('home-news.js');
    const { NEWS_LINES } = await load('home-text.js');
    const { world } = await realWorld();
    const portNames = new Set(world.ports.map((P) => P.name));

    // the roster: in the plan's order, real ports, words, real looks; then a plain fisherman, round again
    expect(ROSTER.map((R) => `${R.id}:${R.home}`).join() === 'birdwatcher:Windrest,goat:Driftwood Landing,newlyweds:Lanternfall,mapmaker:Northwatch,fisherman:Brightwater,hermit:Coralgate', 'the roster should be the birdwatcher, the goat, the newlyweds, the mapmaker, the fisherman and the hermit, each to their own port');
    for (let n = 0; n < ROSTER.length + FISHER_HOMES.length * 2; n++) {
      const W = whoAt(n), words = T.who[W.id];
      expect(portNames.has(W.home), `castaway ${n} (${W.id}) lives at "${W.home}", which is not a port`);
      expect(W.gold >= CASTAWAY.gold[0] && W.gold <= CASTAWAY.gold[1], `castaway ${n} (${W.id}) pays ${W.gold}: should be ${CASTAWAY.gold.join('-')}`);
      expect(words?.name && words.met && words.done && words.thanks, `castaway ${n} (${W.id}) is missing words in CASTAWAY_TEXT.who`);
      expect(whoById(W.id)?.id === W.id, `whoById can't find ${W.id}`);
      for (const p of W.goat ? [] : [W.profile, W.partner].filter(Boolean)) {
        const N = normalizeProfile(p);
        for (const slot of ['hat', 'top', 'bottom', 'boots', 'neck', 'extra']) expect(N[slot].style === p[slot].style && N[slot].color === p[slot].color, `${W.id}'s ${slot} (${p[slot].style}, ${p[slot].color}) is not in the wardrobe`);
        expect(N.hair.style === p.hair.style && N.skin === p.skin && N.head === p.head, `${W.id}'s hair, skin or head is not one the explorer has`);
      }
    }
    expect(whoAt(ROSTER.length).id === 'fisher' && whoAt(ROSTER.length + 1).home !== whoAt(ROSTER.length).home, 'after the roster: a plain fisherman, a different port each time');
    for (const W of ROSTER) if (W.gift) expect(STYLES.some((x) => x.id === W.gift && x.source === 'quest:castaway'), `${W.id}'s gift ${W.gift} is not in the wardrobe`);
    expect(ROSTER.find((R) => R.id === 'fisherman')?.gift === 'hat:fisher', 'the fisherman gives you his cap');
    for (const k of ['prompt', 'slow', 'aground', 'picked', 'hermitPicked', 'eyebrow', 'gold', 'wear']) expect(typeof T[k] === 'string' && T[k], `CASTAWAY_TEXT.${k} is missing`);
    for (const k of ['title', 'label', 'text', 'status', 'added']) expect(T.quest[k] && T.letter[k], `CASTAWAY_TEXT.quest.${k} or .letter.${k} is missing`);

    // the sandbar on paper. A toy boat that sails as it's told; bump() stops it on the sand.
    const run = (plan, { who = 0, stopAt = Infinity, leaveAt = Infinity } = {}) => {
      const E = new CastawayEvent(() => whoAt(who)), rng = mulberry32(1620 + who), said = [];
      const boat = { x: 0, z: -200, heading: 0, speed: 0 };
      E.start({ at: { x: 0, z: 0 }, rng, boat });
      let aground = 0, end = null, fisherAt = null, t = 0;
      const ctx = { boat, say: (s) => said.push(s), bump: (x, z, r, kind, soft) => {
        const d = Math.hypot(boat.x - x, boat.z - z);
        if (d >= r + 2.4) return false;
        expect(kind === 'sand' && soft === 0, 'the sand should be a soft stop (bump with soft 0)');
        aground++; boat.speed = 0; return 'aground';
      } };
      for (t = 0.1; t < 900 && !E.done; t += 0.1) {
        plan(t, boat, E);
        boat.x += Math.sin(boat.heading) * boat.speed * 0.1; boat.z += Math.cos(boat.heading) * boat.speed * 0.1;
        if (t >= leaveAt && t < leaveAt + 0.1) E.leave();
        if (t >= stopAt) { E.stop(); break; }
        E.update(0.1, ctx);
        if (E.fisher?.step === 'wait' && !fisherAt) fisherAt = { ...E.fisher, at: t };
      }
      end = E.done ? t : null;
      return { E, said, aground, end, fisherAt };
    };
    const sit = () => {}; // stays where it is, 200 m off
    const pickedOnce = (R, line = T.picked) => R.E.picked && !R.E.taken === (line === T.picked) && R.said.filter((s) => s === line).length === 1 && !R.E.unsaid;
    // nobody comes: it waits its life, the fishing boat comes, and it's said once
    { const R = run(sit); expect(R.end != null && pickedOnce(R) && R.fisherAt && R.fisherAt.at > CASTAWAY.life, `left alone, the castaway should be picked up after ${CASTAWAY.life} s, and the toast said once (${R.said.join(' / ')})`);
      expect(R.fisherAt && Math.hypot(R.fisherAt.x, R.fisherAt.z) < 12, 'the fishing boat should come alongside the sandbar to take them off'); }
    // you come close and sail on
    { const R = run((t, b) => { b.heading = 0; b.speed = t < 30 ? 6 : 10; if (t > 30) b.x = 30; }); expect(R.end != null && pickedOnce(R) && R.fisherAt.at < CASTAWAY.life, 'sailing on should send the fishing boat at once'); }
    // the director sends it on (Sable is coming), and drops it mid-way (you dock, or wreck)
    { const R = run(sit, { leaveAt: 20 }); expect(R.end != null && pickedOnce(R), 'leave() should send the fishing boat'); }
    { // …but not while you are on your way to them: within CASTAWAY.near it waits until you sail off
      let off = false;
      const R = run((t, b) => { if (t < 25) { b.x = 0; b.z = -60; b.speed = 0; } else if (!off) { off = true; b.heading = Math.PI; b.speed = 12; } }, { leaveAt: 20 });
      expect(R.E.picked && R.fisherAt?.at > 25 + (CASTAWAY.near - 60) / 12 - 1, 'leave() while you are close to the sandbar should wait until you have sailed off');
    }
    for (const at of [5, 60, CASTAWAY.life + 5]) {
      const R = run(sit, { stopAt: at });
      expect(R.E.picked && R.E.unsaid && !R.said.includes(T.picked), `stopped at ${at} s, the castaway should count as picked up, with the toast still to say (rescue.js ended)`);
    }
    // taken aboard: sail up slowly, run aground, take them, wade, and sail off; the sand goes under
    for (let who = 0; who < ROSTER.length + 1; who++) {
      let took = false;
      const R = run((t, b, E) => {
        const d = Math.hypot(b.x - E.pos.x, b.z - E.pos.z);
        // in slowly until the sand stops you, then ask them aboard
        if (!took && !E.saidAground) { b.heading = Math.atan2(E.pos.x - b.x, E.pos.z - b.z); b.speed = d > 30 ? 8 : 3; }
        if (!took && E.saidAground && d < CASTAWAY.reach && Math.abs(b.speed) < CASTAWAY.slow) took = E.takeAboard();
        if (took && E.phase !== 'wade' && E.phase !== 'letter') { b.heading = Math.PI; b.speed = 8; }
      }, { who });
      const W = whoAt(who);
      expect(took && R.aground > 0, `${W.id}: the boat should run aground on the sand and stop`);
      expect(R.said.filter((s) => s === T.aground).length === 1, `${W.id}: running aground should be said once`);
      expect(R.end != null, `${W.id}: the sandbar never went under`);
      if (W.letter) expect(pickedOnce(R, T.hermitPicked) && R.E.taken, 'the hermit stays, gives you his letter, and a fishing boat takes him off anyway');
      else expect(R.E.taken && !R.E.picked && !R.said.includes(T.picked) && R.E.wadeK === 1, `${W.id}: taken aboard should wade out to you, and nobody else should come`);
    }
    { const R = run(sit, { stopAt: 1e9 }); const E = R.E; expect(!E.takeAboard(), 'nobody to take aboard once the fishing boat has them'); }

    // the save: somebody aboard survives a reload and anything odd in the record; the wreck never touches it
    const aboard = { next: 3, aboard: { who: 'newlyweds', port: 7, day: 12 }, saved: 2 };
    expect(JSON.stringify(migrate({ sightings: { seen: {}, rescue: aboard } }).sightings.rescue) === JSON.stringify(aboard), 'a reload should keep the castaway aboard, and the count');
    expect(JSON.stringify(migrate({}).sightings.rescue) === JSON.stringify(blankRescue()), 'an old save should have nobody aboard and none saved');
    expect(normalizeRescue({ next: -2, aboard: { who: 'pirate', port: 3 }, saved: 'x' }).aboard === null && normalizeRescue({ next: -2 }).next === 0, 'normalizeRescue should drop a castaway it does not know');
    const game = source[join(SRC, 'game.js')], wreck = game.slice(game.indexOf('  wreck() {'), game.indexOf('  async respawn() {'));
    expect(!/sightings|this\.rescue/.test(wreck) && /d\.sightings = s\.sightings/.test(game) && /rescue: blankRescue\(\)/.test(game), 'game.js: a wreck should leave the castaway aboard, and the save write them out');
    const director = source[join(SRC, 'sea-events.js')], rescue = source[join(SRC, 'rescue.js')];
    expect((director.match(/rescue\?\.ended\(/g) || []).length === 2, "sea-events.js: end() and clear() should both tell rescue.js, so a castaway dropped mid-way is still picked up");
    expect(/on\('respawn'/.test(rescue) && /on\('dock'/.test(rescue), 'rescue.js: they should be carried home by docking there, or by washing up there after a wreck');

    // the reward, and Grandma
    const buoy = paintInfo('emblem', 'lifebuoy');
    expect(buoy?.earn && !isEarned({ sightings: { rescue: { saved: CASTAWAY.buoy - 1 } } }, buoy) && isEarned({ sightings: { rescue: { saved: CASTAWAY.buoy } } }, buoy) && buoyEarned({ sightings: { rescue: { saved: 5 } } }), 'the cork lifebuoy should be earned by the fifth rescue, and not before');
    const { MARK_IDS } = await import('data:text/javascript,' + encodeURIComponent(`export const MARK_IDS = ${JSON.stringify([...source[join(SRC, 'boat', 'marks.js')].matchAll(/^  (\w+)\(g, c\) \{/gm)].map((m) => m[1]))};`));
    expect(MARK_IDS.includes('lifebuoy'), 'boat/marks.js should draw the lifebuoy emblem');
    expect(READY_KEYS.includes('seen:castaway') && NEWS_LINES['seen:castaway']?.says, "Grandma should have her line about the castaway, and it should be news the game can make");
    expect(!happened({ sightings: { seen: { castaway: { n: 2 } } } }).includes('seen:castaway') && happened({ sightings: { rescue: { saved: 1 } } }).includes('seen:castaway'), 'Grandma hears about a castaway you brought home, not one you only saw');
    return { errors, note: `${ROSTER.length} on the roster and a fisherman to ${FISHER_HOMES.length} ports; the sandbar run left alone, sailed past, sent on, dropped 3 ways and taken aboard ${ROSTER.length + 1} times: nobody left` };
  },

  // The pen pal (pen-pal-rules.js, pen-pal.js): every topic Grandma's news can offer
  // has words (or falls back to the line for anything); the six letters come in
  // order, each answering what you told them, on their day and no sooner; the
  // meeting at Lanternfall is at night; the notes put Lanternfall's first and never
  // show one twice before the rest; old saves that read the note get the card; and
  // the director still sends one thing at a time (the answer is a bottle).
  async penpal() {
    const errors = [];
    const expect = (ok, what) => { if (!ok) errors.push(what); };
    const R = await load('pen-pal-rules.js');
    const { PEN_PAL: T } = await load('pen-pal-text.js');
    const { PENPAL } = await load('config.js');
    const { NEWS_KEYS, READY_KEYS, happened } = await load('home-news.js');
    const { NEWS_LINES } = await load('home-text.js');
    const { BOTTLES, SIGHTINGS } = await load('story-text.js');
    const { LOG, eventWeights, applyPenPal } = await load('sightings.js');
    const { paintInfo, isEarned, liveryFor } = await load('paints.js');
    const { migrate } = await load('save.js');

    // what you can tell them: every piece of news is a topic with words, but the letters themselves
    let fallback = 0;
    for (const k of NEWS_KEYS) {
      const t = R.topicOf(k);
      if (k.startsWith('penpal:')) { expect(t === null, `${k} should never be a letter's topic`); continue; }
      expect(t && T.topics[t]?.about && T.topics[t].wrote, `news ${k} (topic ${t}) has nothing to tell Ollie in pen-pal-text.js`);
      if (t && !T.topics[t]?.answer) fallback++;
    }
    expect(typeof T.anything === 'string' && T.anything, 'PEN_PAL.anything: the answer that fits anything is missing');
    for (const t of R.SPARE) expect(T.topics[t]?.answer, `the spare topic ${t} needs an answer`);
    expect(['whale', 'arch', 'sable'].every((t) => T.topics[t]?.answer), 'the whale, the arch and Sable should each have an answer of their own');
    expect(T.letters.length === PENPAL.letters && T.signs.length === PENPAL.letters && T.replies.length === PENPAL.letters, `six letters: ${PENPAL.letters} of Ollie's lines, signatures and your replies`);
    expect(T.signs[0] === 'Ollie (7)' && T.signs.some((s) => s === 'Ollie (8). I had a birthday.'), 'Ollie signs "Ollie (7)", and later "Ollie (8). I had a birthday."');
    expect(/at night/.test(T.letters[PENPAL.letters - 1]) && /harbor/.test(T.letters[PENPAL.letters - 1]), 'the sixth letter asks you to the harbor at night');
    expect(/four coins and a button/.test(T.letters.join(' ')) && /swim/.test(T.letters.join(' ')), 'Ollie saves up (four coins and a button) and learns to swim');
    const noPronoun = [...T.letters, ...T.signs, T.quest.title, T.quest.text, T.notYet, T.board.text, ...T.cards.map((c) => c.text), T.card.invited, T.card.met, T.reward.text];
    for (const l of noPronoun) expect(!/\b(he|she|him|her|his|hers)\b/i.test(l), `the text should need no pronoun for Ollie: "${l.slice(0, 50)}..."`);
    for (const l of [...Object.values(T.topics).flatMap((x) => [x.wrote, x.answer].filter(Boolean)), ...T.letters, ...T.replies]) {
      expect(l.length <= 140 && !/[‘’“”]/.test(l), `a letter's line runs long or has curly quotes: "${l.slice(0, 50)}..."`);
    }

    // the six letters, start to finish, on a save with some news
    const d = { story: { journals: ['I', 'II'] }, rival: { chapter: 1, flags: { met: true } }, sightings: { seen: { whale: { n: 1 }, dolphins: { n: 2 } } }, stats: { wrecks: 1 }, upgrades: {}, wardrobe: [], eruption: { stage: 'none' } };
    const rec = R.blankPenPal();
    d.sightings.penpal = rec;
    expect(R.phase(rec) === 'none' && !R.write(rec, 'whale'), 'nothing to write before the note is read');
    rec.read = true;
    expect(R.phase(rec) === 'write', 'once the note is read, the card offers to write back');
    expect(R.choices(rec, d).join() === 'sable,journal,whale', `the card should offer your newest news first (Sable, the journals, the whale), not ${R.choices(rec, d).join()}`);
    let day = 3;
    const toldAll = [];
    for (let k = 1; k <= PENPAL.letters; k++) {
      const offer = R.choices(rec, d);
      expect(offer.length === 3 && new Set(offer).size === 3, `letter ${k}: three things to tell, not ${offer.join()}`);
      expect(!offer.some((t) => toldAll.includes(t)) || toldAll.length + 3 > Object.keys(T.topics).length, `letter ${k}: offered something you already wrote about (${offer.join()})`);
      const topic = offer[0], mine = R.write(rec, topic);
      toldAll.push(topic);
      expect(mine?.length === 2 && mine[0] === T.topics[topic].wrote && mine[1] === T.replies[k - 1], `letter ${k}: your letter should be two lines, what you told and the answer to their last question`);
      expect(!R.write(rec, offer[1]), `letter ${k}: only one letter at a time`);
      expect(R.phase(rec) === 'aboard' && !R.answerDue(rec, day + 99), `letter ${k}: no answer before your letter goes over the side`);
      expect(R.throwLetter(rec, day) && !R.throwLetter(rec, day), `letter ${k}: it goes over the side once, when you set sail`);
      expect(R.phase(rec) === 'sea' && !R.answerDue(rec, day + PENPAL.days - 1) && R.answerDue(rec, day + PENPAL.days), `letter ${k}: the answer is due ${PENPAL.days} days later, and not before`);
      expect(R.bottleBoost(rec, day) === 1 && R.bottleBoost(rec, day + PENPAL.days) === PENPAL.boost, `letter ${k}: bottles are ${PENPAL.boost}x likelier only while the answer is due`);
      expect(R.answer(rec, day + 1) === null, `letter ${k}: answer() before it is due should find nothing`);
      day += PENPAL.days;
      const L = R.answer(rec, day);
      expect(L && L.lines[0] === (T.topics[topic].answer || T.anything) && L.lines[1] === T.letters[k - 1] && L.sign === T.signs[k - 1], `letter ${k}: Ollie should answer what you told them, then say their own news`);
      expect(rec.stage === k && L.invite === (k === PENPAL.letters), `letter ${k}: stage ${rec.stage}, and only the sixth asks you to come`);
      expect(happened(d).includes('penpal:wrote'), `letter ${k}: Grandma should hear you are writing letters`);
      day += 1;
    }
    expect(R.phase(rec) === 'invited' && R.choices && !R.write(rec, 'stars'), 'after six letters there is no seventh to write: you are asked to Lanternfall');
    expect(R.meeting(rec, 'Brightwater', 1) === null && R.meeting(rec, R.LANTERNFALL, 0.2) === 'day' && R.meeting(rec, R.LANTERNFALL, PENPAL.dusk) === 'meet', 'you meet at Lanternfall, and only at night');
    const flag = paintInfo('flag', 'drawing');
    expect(flag?.earn && !isEarned({ sightings: { penpal: { ...rec } } }, flag), "Ollie's drawing isn't yours before you meet");
    expect(R.meet(rec) && !R.meet(rec) && rec.stage === R.MET && R.phase(rec) === 'met', 'you meet once');
    expect(isEarned(d, flag) && R.drawingEarned(d), "meeting earns Ollie's drawing, a flag for the paint yard");
    expect(liveryFor({ flag: 'drawing' })?.flagLook?.pattern === 'drawing' && /pattern === 'drawing'\) drawCrayonShip/.test(source[join(SRC, 'boat', 'marks.js')]), 'the boat should draw the crayon ship on its flag');
    expect(happened(d).includes('penpal:met') && READY_KEYS.includes('penpal:wrote') && READY_KEYS.includes('penpal:met') && NEWS_LINES['penpal:wrote']?.says, "Grandma's two lines about the pen pal should be live");

    // the notes: Lanternfall's first, then the rest in order, then round again past it; never one twice before all are read
    expect(/Lanternfall\. Please write back/.test(BOTTLES.notes[0]), "the Lanternfall note should be the first in BOTTLES.notes");
    const readNotes = (pal, notes, n) => { const out = []; for (let i = 0; i < n; i++) { const N = R.nextNote(pal, notes, BOTTLES.notes.length); if (N.pal) pal.read = true; out.push(N.index); notes = N.notes; } return out; };
    const N = BOTTLES.notes.length;
    { const seq = readNotes(R.blankPenPal(), 0, N + 3); expect(seq.slice(0, N).join() === [...Array(N).keys()].join() && !seq.slice(N).includes(0), `a new save reads the notes in order, Lanternfall's first and once: ${seq.join()}`); }
    // an old save, read n notes in the old order (Lanternfall's was the third)
    const OLD = [1, 2, 0, 3, 4, 5, 6];
    for (let n = 0; n <= N + 2; n++) {
      const m = migrate({ sightings: { seen: n ? { bottle: { n: n * 2, day: 4, notes: n } } : {} } });
      const pal = m.sightings.penpal, had = OLD.slice(0, Math.min(n, N));
      expect(pal.read === had.includes(0), `an old save that read ${n} notes should ${had.includes(0) ? '' : 'not '}have read Lanternfall's`);
      if (pal.read) expect(R.phase(pal) === 'write' && m.sightings.seen.penpal?.n === 1, `an old save that read ${n} notes gets the card to write back, and a letter in the log`);
      const notes = m.sightings.seen.bottle?.notes || 0, next = readNotes(structuredClone(pal), notes, N - had.length);
      if (n < N) expect(new Set([...had, ...next]).size === N, `an old save that read ${n} notes should read every other note before any again (${had.join()} then ${next.join()})`);
      expect(JSON.stringify(migrate(structuredClone(m)).sightings) === JSON.stringify(m.sightings), `migrating an old save (${n} notes) twice should change nothing`);
    }
    // a reload mid-way keeps the letter at sea; junk is dropped
    const mid = { read: true, stage: 3, topic: 'whale', due: 9, told: ['whale', 'gulls'] };
    expect(JSON.stringify(migrate({ sightings: { seen: {}, penpal: mid } }).sightings.penpal) === JSON.stringify(mid), 'a reload should keep the letter at sea and the count');
    expect(JSON.stringify(migrate({}).sightings.penpal) === JSON.stringify(R.blankPenPal()), 'a fresh save has no pen pal');
    const junk = R.normalizePenPal({ stage: 40, topic: 'pirates', due: -3, told: ['x', 'whale'] });
    expect(junk.stage === R.MET && junk.topic === null && junk.told.join() === 'whale', 'normalizePenPal should drop what it does not know');

    // the director: the answer is a bottle like any other, only likelier while it is due
    const W = eventWeights({ z: 0, night: 0, weather: 'clear', chapter: 3 }), base = { ...W };
    applyPenPal(W, mid, 9);
    expect(W.bottle === base.bottle * PENPAL.boost && Object.keys(W).every((k) => k === 'bottle' || W[k] === base[k]), 'while an answer is due, only bottles should be likelier');
    const storm = eventWeights({ z: 0, night: 0, weather: 'storm', chapter: 3 }); applyPenPal(storm, mid, 9);
    expect(storm.bottle === 0, 'a due answer should not make a bottle where none can turn up');
    const director = source[join(SRC, 'sea-events.js')], game = source[join(SRC, 'pen-pal.js')];
    expect(/applyPenPal\(w, this\.game\.penPal\.R/.test(director) && /penPal\?\.answerNow\(\)/.test(director), 'sea-events.js: the boost in weights(), and the answer read from the bottle in openBottle()');
    expect(!/\.spawn\(|seaEvents\.live\s*=/.test(game), 'pen-pal.js should never put anything on the sea itself: the director sends one thing at a time');
    expect(LOG.includes('penpal') && SIGHTINGS.penpal?.name === 'Pen pal', 'the pen pal should have a card in the Sightings log');
    // (every card in the log has its picture, or the Sightings tab can't open: ui/icons.js SIGHTING_ART)
    const icons = source[join(SRC, 'ui', 'icons.js')], art = icons.slice(icons.indexOf('export const SIGHTING_ART'));
    for (const k of LOG) expect(new RegExp(`^  ${k}: \\(seen\\)`, 'm').test(art), `ui/icons.js: SIGHTING_ART.${k} is missing, and the Sightings tab won't open`);
    return { errors, note: `${NEWS_KEYS.length} pieces of news as ${new Set(NEWS_KEYS.map(R.topicOf).filter(Boolean)).size} topics (${fallback} answered by the line for anything), six letters on paper, ${N + 3} old saves` };
  },

  // The score (music/, music-cues.js): every theme is written properly and
  // stays in its key, every cue plays through with each note inside its
  // instrument's range, the layers come in by intensity, a statement is
  // followed by a rest on the bed, changes of cue happen as designed (in the
  // same key, to another key, to silence), each band of the sea gets its cue,
  // every biome and landmark has a theme of its own (ashore, where it grows
  // with the climb, and at sea), and sailing back and forth across the edge
  // of a band, an island's colour or a landmark's theme never makes the music
  // flip more than once a crossing; the avalanche's cue is a dash that comes in over the
  // cold islands' with no break; and the Yeti's fight has a scamper of its own that grows a
  // layer with each of his tempers, comes in over the climb's cue with no break, and has its
  // two stings and his sounds. It can't hear any of it.
  async music() {
    const errors = [];
    const expect = (ok, msg) => { if (!ok) errors.push(msg); };
    const N = await load('music/notation.js');
    const { THEMES, CUES, RANGES, DRUMS, STINGS } = await load('music/themes.js');
    const { Score, compileCue, EXTRAS, SKY, stingNotes } = await load('music/score.js');
    const { cueFor, CueHold, seaPlace } = await load('music-cues.js');
    const { VOICES } = await load('audio/instruments.js');
    const { MUSIC, ASHORE_BIOMES, WORLD_HALF } = await load('config.js');
    const Z = await load('sea-zones.js');
    const throws = (fn) => { try { fn(); return false; } catch { return true; } };

    // the notation itself
    expect(N.noteMidi('A4') === 69 && N.noteMidi('C4') === 60 && N.noteMidi('F#4') === 66 && N.noteMidi('Bb3') === 58, 'noteMidi: A4 is 69, C4 60, F#4 66, Bb3 58');
    expect(Math.abs(N.hz(69) - 440) < 1e-9 && Math.abs(N.hz(57) - 220) < 1e-9, 'hz: A4 is 440 Hz');
    for (const [key, want] of [['D major', 0], ['B minor', 0], ['E dorian', 0], ['G mixolydian', -2], ['A dorian', 5], ['C phrygian', 6]]) {
      expect(N.keyShift(key) === want, `keyShift('${key}') is ${N.keyShift(key)}, not ${want}: one-shots would be played in the wrong key`);
    }
    expect(throws(() => N.parseBars('D4 . .', 4)), 'parseBars must refuse a bar with the wrong number of steps');
    expect(throws(() => N.parseBars('. - D4 .', 4)), 'parseBars must refuse a hold with no note before it');
    expect(throws(() => N.parseChord('H')) && throws(() => N.noteMidi('D')), 'a bad chord or note name must throw');

    // themes: bars of chords match bars of tune, and nothing strays from the key
    for (const [id, T] of Object.entries(THEMES)) {
      let key;
      try { key = N.parseKey(T.key); } catch (e) { errors.push(`theme ${id}: ${e.message}`); continue; }
      for (const [pid, P] of Object.entries(T.phrases)) {
        try {
          const chords = N.parseChords(P.chords), tune = N.parseTune(P.tune, T.steps);
          expect(chords.length === tune.length, `theme ${id}, phrase ${pid}: ${chords.length} bars of chords, ${tune.length} of tune`);
          for (const n of tune.flat()) expect(key.scale.includes(n.midi % 12), `theme ${id}, phrase ${pid}: ${N.noteName(n.midi)} is not in ${T.key}`);
          for (const c of chords.flat()) expect(key.scale.includes(c.root), `theme ${id}, phrase ${pid}: the chord ${c.name} is not in ${T.key}`);
        } catch (e) { errors.push(`theme ${id}, phrase ${pid}: ${e.message}`); }
      }
    }
    for (const v of [...Object.keys(RANGES), ...Object.values(DRUMS)]) expect(VOICES[v], `"${v}" has a range or a drum letter but audio/instruments.js has no such voice`);
    for (const [v, V] of Object.entries(VOICES)) expect(RANGES[v] || Object.values(DRUMS).includes(v), `the voice "${v}" (${V.kind}) has no range in music/themes.js and is not a drum`);

    // every cue, played through on paper
    let bars = 0;
    const inRange = (name, b) => {
      for (const e of b.events) {
        if (e.midi == null) { expect(Object.values(DRUMS).includes(e.voice), `cue ${name}: a note without a pitch on "${e.voice}"`); continue; }
        const R = RANGES[e.voice];
        if (!R) { errors.push(`cue ${name}: no range for "${e.voice}"`); continue; }
        const [lo, hi] = R.map(N.noteMidi);
        expect(e.midi >= lo && e.midi <= hi, `cue ${name}, ${e.layer}: ${N.noteName(e.midi)} is outside the ${e.voice}'s range (${R.join(' to ')})`);
        expect(e.at >= 0 && e.at < b.seconds && e.vol > 0, `cue ${name}, ${e.layer}: a note at ${e.at.toFixed(2)} s in a bar of ${b.seconds.toFixed(2)} s, volume ${e.vol}`);
      }
    };
    for (const name of Object.keys(CUES)) {
      let C;
      try { C = compileCue(name); } catch (e) { errors.push(e.message); continue; }
      for (let level = 0; level <= 3; level++) {
        for (const low of [false, true]) {
          const S = new Score(11 + level);
          S.setCue(name);
          const heard = new Set();
          for (let i = 0; i < 60; i++) {
            const b = S.nextBar(level, { low, rests: false });
            bars++;
            inRange(name, b);
            for (const e of b.events) heard.add(e.layer);
          }
          // nothing but the bed until the tune can start; then every layer whose turn it is
          const tune = level >= (C.layers.melody?.from ?? 1);
          const want = Object.keys(C.layers).filter((id) => (id === 'bed' || tune) && C.layers[id].from <= level && !(low && EXTRAS.includes(id)));
          expect([...heard].sort().join() === want.sort().join(), `cue ${name} at intensity ${level}${low ? ' on Low' : ''}: heard ${[...heard].sort().join(', ')}, expected ${want.join(', ')}`);
        }
      }
      // a statement, then a rest on the bed alone for about as long as the cue says
      const S = new Score(5);
      S.setCue(name);
      const rests = [];
      let run = 0, played = false;
      for (let t = 0; t < 1200; ) {
        const b = S.nextBar(2);
        t += b.seconds;
        if (b.phase === 'play') { if (played && run) rests.push(run); run = 0; played = true; } else { run += b.seconds; expect(b.layers.join() === (C.layers.bed ? 'bed' : ''), `cue ${name}: ${b.layers.join(', ') || 'nothing'} playing during a rest`); }
      }
      // (an `eager` cue is for something that won't wait: it starts on its tune and never rests)
      if (C.eager) { expect(!rests.length && S.nextBar(2).phase === 'play', `cue ${name}: it is eager, and rested ${rests.length} times in twenty minutes`); continue; }
      expect(rests.length >= 2, `cue ${name}: only ${rests.length} rests in twenty minutes`);
      for (const r of rests) expect(r >= C.rest[0] - 0.01 && r <= C.rest[1] + C.barSec, `cue ${name}: a rest of ${r.toFixed(0)} s, outside ${C.rest.join('-')} s`);
    }

    // changes of cue, on the bar line
    const keyOf = (a) => compileCue(a).key;
    const same = Object.keys(CUES).filter((a) => CUES[a].layers.bed && THEMES[CUES[a].theme]);
    const pair = (alike) => {
      for (const a of same) for (const b of same) if (a !== b && (keyOf(a) === keyOf(b)) === alike) return [a, b];
      return null;
    };
    const run = (from, to, n) => {
      const S = new Score(3), out = [];
      S.setCue(from);
      for (let i = 0; i < 4; i++) S.nextBar(2, { rests: false });
      S.setCue(to);
      for (let i = 0; i < n; i++) out.push(S.nextBar(2, { rests: false }));
      return out;
    };
    const near = pair(true), far = pair(false);
    if (near) {
      const [a, b] = near, out = run(a, b, 3), old = CUES[a].layers.bed.voice;
      expect(out[0].cue === b, `${a} to ${b} (the same key): the new cue should start on the next bar, not "${out[0].cue}"`);
      if (old !== CUES[b].layers.bed.voice) {
        expect(out[0].events.some((e) => e.voice === old) && out[1].events.some((e) => e.voice === old), `${a} to ${b}: the old bed (${old}) should die away under the new cue for two bars`);
        expect(!out[2].events.some((e) => e.voice === old && e.layer === 'bed'), `${a} to ${b}: the old bed (${old}) is still there in the third bar`);
      }
    }
    if (far) {
      const [a, b] = far, out = run(a, b, 3), ka = N.parseKey(keyOf(a)), kb = N.parseKey(keyOf(b));
      expect(out.map((x) => `${x.cue}:${x.phase}`).slice(0, 2).join() === `${a}:leaving,${a}:pivot` && out[2].cue === b, `${a} to ${b} (another key): expected a bar of bed, a pivot bar, then ${b}; got ${out.map((x) => `${x.cue}:${x.phase}`).join(', ')}`);
      expect(out[0].layers.join() === 'bed', `${a} to ${b}: the tune should drop out first`);
      for (const e of out[1].events) expect(ka.scale.includes(e.midi % 12) && kb.scale.includes(e.midi % 12), `${a} to ${b}: the pivot note ${N.noteName(e.midi)} is not in both keys`);
      inRange(`${a} to ${b}`, out[1]);
    }
    const first = Object.keys(CUES)[0];
    if (first) {
      const out = run(first, null, 3);
      expect(out[0].phase === 'out' && out[1].cue === null && !out[1].events.length, `${first} to silence: expected one bar going out, then nothing; got ${out.map((x) => `${x.cue}:${x.phase}`).join(', ')}`);
    }

    // a cue in another key than its theme's: every note moved by the same amount (or, in
    // another mode, to the same step of that mode), and still in the key
    for (const [name, Q] of Object.entries(CUES)) {
      if (!Q.key || errors.length) continue;
      const C = compileCue(name), T = THEMES[Q.theme], semis = N.noteMidi(Q.key.split(' ')[0] + '4') - N.noteMidi(T.key.split(' ')[0] + '4');
      const from = N.parseKey(T.key), moved = N.parseKey(Q.key.split(' ')[0] + ' ' + from.mode), mode = C.keyInfo.mode;
      for (const id of Q.form) {
        const was = N.parseTune(T.phrases[id].tune, T.steps).flat(), now = C.phrases[id].tune.flat();
        const step = (midi) => moved.scale.indexOf((((midi + semis) % 12) + 12) % 12);
        expect(now.every((n, i) => mode === from.mode ? (((n.midi - was[i].midi - semis) % 12) + 12) % 12 === 0 : C.keyInfo.scale.indexOf(n.midi % 12) === step(was[i].midi)), `cue ${name}: phrase ${id} is not its theme moved from ${T.key} to ${Q.key}`);
        for (const n of now) expect(C.keyInfo.scale.includes(n.midi % 12), `cue ${name}: ${N.noteName(n.midi)} is not in ${Q.key}`);
        for (const c of C.phrases[id].chords.flat()) expect(C.keyInfo.scale.includes(c.root), `cue ${name}: a chord on ${N.noteName(c.root + 60)} is not in ${Q.key}`);
      }
    }

    // colours. Rain: a major cue turns Dorian on the same note and every cue loses its
    // drums. Night: a calm cue slows, loses its drums and gains a celesta. A plain cue
    // has neither, and both are still in range.
    const isDrum = (e) => e.midi == null;
    let coloured = 0;
    for (const name of Object.keys(CUES)) {
      if (errors.length) break;
      const Q = CUES[name], C = compileCue(name);
      for (const colour of [{ rain: true }, { night: true }, { rain: true, night: true }]) {
        const V = compileCue(name, colour), S = new Score(9), heard = [];
        S.setCue(name);
        for (let i = 0; i < 40; i++) { const b = S.nextBar(3, { rests: false, ...colour }); bars++; inRange(`${name} (${Object.keys(colour).join(' and ')})`, b); heard.push(...b.events); expect(Math.abs(b.seconds - V.barSec) < 1e-9, `cue ${name}: a bar of ${b.seconds} s, not ${V.barSec}`); }
        const rain = colour.rain && !Q.plain, night = colour.night && !!Q.calm;
        if (rain || night) coloured++;
        expect(V.rain === !!rain && V.night === !!night, `cue ${name}: asked for ${JSON.stringify(colour)}, got rain ${V.rain}, night ${V.night}`);
        if (!rain && !night) { expect(V === C, `cue ${name} should have no colour for ${JSON.stringify(colour)}`); continue; }
        expect(!heard.some(isDrum), `cue ${name}, ${Object.keys(colour).join(' and ')}: the drums should drop out`);
        if (rain && C.keyInfo.mode === 'major') {
          expect(V.keyInfo.mode === 'dorian' && V.keyInfo.tonic === C.keyInfo.tonic, `cue ${name} in the rain: ${V.key}, expected the Dorian on the same note as ${C.key}`);
          expect(N.keyShift(V.key) === N.keyShift(C.key) - 2 || N.keyShift(V.key) === N.keyShift(C.key) + 10, `cue ${name} in the rain: one-shots would not follow it to ${V.key}`);
        }
        for (const e of heard) if (!isDrum(e) && e.layer !== 'melody' && e.layer !== 'descant' && e.layer !== 'night') expect(V.keyInfo.scale.includes(Math.round(e.midi) % 12), `cue ${name}, ${Object.keys(colour).join(' and ')}: ${N.noteName(e.midi)} (${e.layer}) is not in ${V.key}`);
        for (const n of Object.values(V.phrases).flatMap((P) => P.tune.flat())) expect(V.keyInfo.scale.includes(n.midi % 12), `cue ${name}, ${Object.keys(colour).join(' and ')}: the tune's ${N.noteName(n.midi)} is not in ${V.key}`);
        if (night) {
          expect(Math.abs(V.barSec - C.barSec / 0.85) < 1e-9, `cue ${name} at night should be slower`);
          expect(heard.some((e) => e.layer === 'night' && e.voice === 'celesta'), `cue ${name} at night should gain a celesta`);
        }
      }
    }
    expect(coloured >= 4, `only ${coloured} coloured versions of cues: the calm cues should have rain and night`);

    // the northern lights: a celesta's arpeggio and a pad of strings laid over whatever cue is
    // on, in its chords and on their instruments, through the rests too; on Low the celesta
    // alone. The cue under them plays as it did. A plain cue (a storm, the fog) has none.
    let lit = 0;
    for (const name of Object.keys(CUES)) {
      if (errors.length) break;
      const Q = CUES[name];
      for (const colour of [{ aurora: true }, { aurora: true, night: true }, { aurora: true, rain: true }]) {
        const V = compileCue(name, colour), U = compileCue(name, { ...colour, aurora: false }), what = `cue ${name} under the northern lights${colour.night ? ' at night' : colour.rain ? ' in the rain' : ''}`;
        if (Q.plain || !Q.layers.bed) { expect(V === U && !V.aurora, `${what}: a plain cue, or one with no bed, should have no such colour`); continue; }
        lit++;
        expect(V.aurora && V.layers.aurora?.voice === SKY.aurora.voice && V.layers.glow?.voice === SKY.glow.voice, `${what}: should gain a ${SKY.aurora.voice} and ${SKY.glow.voice}`);
        expect(V.key === U.key && V.barSec === U.barSec && Object.keys(U.layers).every((id) => V.layers[id] === U.layers[id]), `${what}: the cue under them should be unchanged`);
        for (const low of [false, true]) {
          const S = new Score(13), T = new Score(13), heard = new Set();
          S.setCue(name); T.setCue(name);
          for (let i = 0; i < 48; i++) {
            const b = S.nextBar(2, { low, rests: true, ...colour }), plain = T.nextBar(2, { low, rests: true, ...colour, aurora: false });
            bars++;
            inRange(what, b);
            const sky = b.events.filter((e) => e.layer === 'aurora' || e.layer === 'glow');
            for (const e of sky) { heard.add(e.layer); expect(V.keyInfo.scale.includes(e.midi % 12), `${what}: ${N.noteName(e.midi)} (${e.layer}) is not in ${V.key}`); }
            if (b.phase === 'rest' || b.phase === 'play') {
              expect(sky.some((e) => e.layer === 'aurora') && b.layers.includes('aurora'), `${what}${low ? ' on Low' : ''}: no celesta in a bar of ${b.phase}`);
              expect(sky.some((e) => e.layer === 'glow') === !low, `${what}${low ? ' on Low: the strings should be left out' : ': no strings in a bar of ' + b.phase}`);
            }
            // the same seed without the lights plays the same bars of the cue itself
            expect(b.phase === plain.phase && b.events.length - sky.length === plain.events.length, `${what}: the cue itself played differently (${b.phase}, ${b.events.length - sky.length} notes; without the lights ${plain.phase}, ${plain.events.length})`);
          }
          expect(heard.has('aurora'), `${what}: the celesta never played`);
        }
      }
    }
    expect(lit >= 30, `only ${lit} cues take the northern lights' colour`);
    for (const cue of ['open', 'open-cold', 'coastal-cold', 'reach', 'frostspire-sea', 'cold']) expect(CUES[cue] && compileCue(cue, { aurora: true, night: true }).aurora, `the ${cue} cue is heard in the cold north and should take the northern lights' colour`);
    for (const [steps, pattern] of Object.entries(SKY.aurora.patterns)) expect(N.parseBars(pattern, Number(steps)).length === 1, `SKY.aurora.patterns[${steps}] should be one bar of ${steps} steps`);
    for (const T of Object.values(THEMES)) expect(SKY.aurora.patterns[T.steps], `no northern lights arpeggio for a bar of ${T.steps} steps`);
    expect(EXTRAS.includes('glow') && !EXTRAS.includes('aurora'), 'Low should keep the celesta and leave out the strings');

    // the avalanche: Frostspire's tune at a dash. It can't wait or rest, has its drums all through, comes in over the
    // climb's cue with no bar of bed between (the same key), is quicker than the boulder's, and has its two stings
    {
      const A = CUES.avalanche, C = A && compileCue('avalanche'), drum = (id) => C?.layers[id]?.steps?.every((n) => DRUMS[n.what]);
      expect(A?.theme === 'spire' && A.eager && A.urgent && A.plain, 'the avalanche cue should be Frostspire\'s theme (spire), eager, urgent and plain');
      if (C) {
        expect(drum('rhythm') && drum('drums') && C.layers.rhythm.from === 0 && C.layers.drums.from === 0, 'the avalanche cue should have its drums all through (rhythm and drums from 0)');
        expect(Object.values(C.layers).some((Y) => Y.from === 3) && Object.values(C.layers).filter((Y) => Y.from <= 2).length < Object.keys(C.layers).length, 'the avalanche cue should have a layer more once the snow is close (from: 3)');
        for (const from of ['cold', 'frostspire'].filter((id) => CUES[id])) {
          expect(keyOf(from) === C.key, `the avalanche cue is in ${C.key} and "${from}", the cue it comes in over, in ${keyOf(from)}: there would be a bar of bed between them`);
          const out = run(from, 'avalanche', 2);
          expect(out[0].cue === 'avalanche' && out[0].phase === 'play' && out[0].layers.includes('melody'), `${from} to avalanche: its tune should start on the next bar; got ${out[0].cue}:${out[0].phase} with ${out[0].layers.join(', ')}`);
        }
        expect(A.tempo > CUES.run.tempo, `the avalanche cue (${A.tempo}) should be quicker than the boulder's (${CUES.run.tempo}): you slide faster than you run`);
      }
      for (const id of ['avalanche-out', 'avalanche-buried']) expect(STINGS[id], `no sting "${id}" for the avalanche`);
    }

    // the one-off phrases: over a cue in any key, every note on its instrument and in that key
    let stung = 0;
    for (const [id, S] of Object.entries(STINGS)) {
      const R = RANGES[S.voice];
      expect(R, `sting ${id}: no range for "${S.voice}"`);
      if (!R) continue;
      for (let tonic = 0; tonic < 12; tonic++) for (const mode of Object.keys(N.MODES)) {
        const key = N.noteName(60 + tonic).slice(0, -1) + ' ' + mode, K = N.parseKey(key);
        let notes;
        try { notes = stingNotes(id, key); } catch (e) { errors.push(e.message); break; }
        expect(notes.length > 0, `sting ${id}: no notes`);
        for (const n of notes) {
          stung++;
          expect(n.midi >= N.noteMidi(R[0]) && n.midi <= N.noteMidi(R[1]), `sting ${id} over ${key}: ${N.noteName(n.midi)} is outside the ${S.voice}'s range`);
          expect(K.scale.includes(n.midi % 12), `sting ${id} over ${key}: ${N.noteName(n.midi)} is not in the key`);
        }
      }
    }

    // the director: every cue it can ask for exists, and the table of situations, in priority order
    const zones = Z.SEA_ZONES.filter((r) => r.severity).map((r) => r.id);
    for (const band of Object.keys(Z.BANDS)) expect(CUES[cueFor({ band }).cue], `the ${band} band has no cue: cueFor gives "${cueFor({ band }).cue}"`);
    for (const zone of zones) for (const storm of [0, 1]) expect(CUES[cueFor({ band: 'open', zone, rough: 1, storm }).cue], `rough water (${zone}${storm ? ', in a storm' : ''}) has no cue: cueFor gives "${cueFor({ band: 'open', zone, rough: 1, storm }).cue}"`);
    expect(zones.length >= 3, `only ${zones.length} rough zones found in SEA_ZONES`);
    const clear = { band: 'coastal', fog: 1, storm: 0, rain: 0, night: 0, speed: 0 };
    for (const [s, cue, intensity] of [
      [{ band: 'home', speed: 0 }, 'home', 1],
      [{ band: 'coastal', speed: MUSIC.brisk + 1 }, 'coastal', 2],
      [{ band: 'open', speed: MUSIC.fast + 1 }, 'open', 3],
      [{ band: 'open', speed: -(MUSIC.fast + 1) }, 'open', 3],
      [{ band: 'home', ashore: true, speed: 0 }, 'temperate', 1],
      [{ ...clear, band: 'home' }, 'home', 1],
      [{ ...clear, storm: MUSIC.storm - 0.01 }, 'coastal', 1],
      [{ ...clear, storm: MUSIC.storm + 0.05, rain: 0.6, fog: 0.5 }, 'storm', 1],
      [{ ...clear, storm: 1, rain: 1, fog: 0.38 }, 'storm', 3],
      [{ ...clear, band: 'open', zone: 'reach', rough: 0.6 }, 'reach', 1],
      [{ ...clear, band: 'open', zone: 'reach', rough: 1 }, 'reach', 3],
      [{ ...clear, band: 'open', zone: 'reach', rough: 1, storm: 1, rain: 1, fog: 0.38 }, 'reach-storm', 3],
      [{ ...clear, band: 'open', zone: 'rip', rough: 1, fog: 0.18 }, 'rip', 3],
      [{ ...clear, fog: 0.18 }, 'fog', 1],
      [{ ...clear, fog: 0.39, rain: 0.5 }, 'coastal', 1],
      [{ ...clear, fog: 0.18, ghost: true }, 'ghost', 1],
      [{ ...clear, storm: 1, ghost: true }, 'ghost', 1],
      [{ ...clear, storm: 1, docked: true }, 'harbour', 2],
      [{ ...clear, band: 'home', docked: true, homePort: true }, 'haven', 2],
      // on foot in a port: the walking arrangements, everything near the top of the way up, whatever the weather
      [{ ...clear, docked: true, town: { climb: 0 } }, 'harbour-walk', 2],
      [{ ...clear, storm: 1, docked: true, town: { climb: 0.9 } }, 'harbour-walk', 3],
      [{ ...clear, band: 'home', docked: true, homePort: true, town: { climb: 0.1 } }, 'haven-walk', 2],
      [{ ...clear, band: 'home', docked: true, homePort: true, town: null }, 'haven', 2],
      [{ ...clear, band: 'home', title: true, docked: false }, 'title', 2],
      [{ ...clear, storm: 1, ashore: true, biome: 'volcanic', climb: 0.5 }, 'volcanic', 2],
      [{ ...clear, fog: 0.18, ashore: true, biome: 'cold', climb: 1 }, 'cold', 3],
      // Sable: above every weather, and ashore for the foot race
      [{ ...clear, sable: { kind: 'meet' } }, 'sable', 2],
      [{ ...clear, sable: { kind: 'race', start: true, lead: 0 } }, 'sable-race', 1],
      [{ ...clear, storm: 1, rain: 1, sable: { kind: 'race', lead: -60 } }, 'sable-race', 3],
      [{ ...clear, band: 'open', zone: 'reach', rough: 1, sable: { kind: 'race', lead: MUSIC.sableLead + 1 } }, 'sable-race', 2],
      [{ ...clear, fog: 0.18, sable: { kind: 'fog', lead: 0 } }, 'sable-fog', 2],
      [{ ...clear, ashore: true, sable: { kind: 'pacer', start: true } }, 'sable-pacer', 1],
      [{ ...clear, ashore: true, sable: { kind: 'pacer' } }, 'sable-pacer', 2],
      [{ ...clear, sable: { kind: 'tow', start: true } }, 'sable-tow', 1],
      [{ ...clear, band: 'home', night: 1, sable: { kind: 'tow' } }, 'sable-tow', 2],
      [{ ...clear, rain: 1, fog: 0.5, sable: { kind: 'kraken' } }, 'sable-kraken', 3],
      [{ ...clear, fog: 0.18, ghost: true, sable: null }, 'ghost', 1],
      [{ ...clear, title: true, sable: { kind: 'meet' } }, 'title', 2],
    ]) {
      const got = cueFor(s);
      expect(got.cue === cue && got.intensity === intensity, `cueFor(${JSON.stringify(s)}) gives ${got.cue} at ${got.intensity}, not ${cue} at ${intensity}`);
    }
    expect(cueFor({ ...clear, rain: 0.55 }).rain && !cueFor({ ...clear, rain: 0.1 }).rain && cueFor({ ...clear, night: 1 }).night && !cueFor(clear).night, 'cueFor: rain from MUSIC.rain up and night past dusk are colours');
    // a storm can't wait: a short hold, and one bar between keys instead of two
    expect(cueFor({ ...clear, storm: 1 }).urgent && cueFor({ ...clear, band: 'open', zone: 'reach', rough: 1, storm: 1 }).urgent && !cueFor(clear).urgent, 'cueFor: a storm is urgent, plain sea is not');
    for (const [urgent, secs] of [[true, MUSIC.urgentHold], [false, MUSIC.hold]]) {
      const H = new CueHold();
      H.update(0.1, 'coastal');
      let t = 0;
      while (H.update(0.1, 'storm', urgent) !== 'storm' && t < 60) t += 0.1;
      expect(Math.abs(t + 0.1 - secs) < 0.2, `CueHold took ${(t + 0.1).toFixed(1)} s to follow ${urgent ? 'an urgent' : 'an ordinary'} cue, not ${secs}`);
    }
    expect(MUSIC.urgentHold < MUSIC.hold / 2, 'MUSIC.urgentHold should be well under MUSIC.hold');
    // every Sable moment has its version of the theme; the races and the kraken can't wait for the hold
    for (const kind of ['meet', 'race', 'fog', 'pacer', 'tow', 'kraken']) {
      const got = cueFor({ ...clear, sable: { kind } }), Q = CUES[got.cue];
      expect(Q?.theme === 'sable', `Sable's ${kind}: cueFor gives "${got.cue}", which is not a version of Sable's theme`);
      expect(!Q || got.urgent === !!Q.urgent, `Sable's ${kind}: the director's hold (urgent ${got.urgent}) disagrees with the cue "${got.cue}" (urgent ${!!Q?.urgent})`);
    }
    // on foot in a port (22.6): the port's own tune, key and hand on it, quicker, with a layer more at the top; heard as you step ashore, and slower at night
    for (const [port, hand] of [['haven', 'guitar'], ['harbour', 'squeezebox']]) {
      const A = CUES[port], B = CUES[`${port}-walk`];
      expect(B && B.theme === A.theme && keyOf(`${port}-walk`) === keyOf(port) && B.layers.melody.voice === hand && A.layers.melody.voice === hand, `${port}-walk should be the ${port} cue's tune, in its key, on the ${hand}`);
      expect(B.tempo >= A.tempo * 1.2 && B.calm && !B.plain && Object.values(B.layers).some((L) => L.from === 3) && B.layers.bed.voice === 'strings', `${port}-walk should be at a walk (a fifth quicker or more), on strings, with a layer for the top of the way up, and take the night's colour`);
      expect(cueFor({ ...clear, docked: true, homePort: port === 'haven', town: { climb: 0 } }).urgent && !cueFor({ ...clear, docked: true, homePort: port === 'haven' }).urgent, `${port}-walk should come in as you step ashore, without the hold`);
    }
    for (const id of ['sable-horn', 'sable-won', 'sable-lost']) expect(STINGS[id], `no sting "${id}" for Sable`);
    if (CUES.storm && keyOf('storm') !== keyOf('coastal')) {
      const out = run('coastal', 'storm', 2);
      expect(CUES.storm.urgent && out[0].phase === 'pivot' && out[1].cue === 'storm', `coastal to storm: expected one pivot bar, then the storm; got ${out.map((x) => `${x.cue}:${x.phase}`).join(', ')}`);
    }
    // a ghost ship's cue has no bed: it rests in silence
    const hush = new Score(2);
    hush.setCue('ghost');
    let silent = 0;
    for (let i = 0; i < 60; i++) if (!hush.nextBar(1).events.length) silent++;
    expect(CUES.ghost && !CUES.ghost.layers.bed && silent > 10, `the ghost ship's cue should rest in silence (${silent} silent bars in 60)`);

    // the Yeti (Phase 20): his scamper, eager and urgent, in the cold islands' key so it comes in over the climb's
    // with no bar of bed; a layer more with each temper (YETI.stages); above the island's cue but under a run or Sable;
    // the freed and knocked-out stings; and every sound the jukebox offers is one audio/yeti.js plays
    {
      const { YETI } = await load('config.js');
      const Y = CUES.yeti, C = Y && compileCue('yeti');
      expect(Y?.theme === 'yeti' && Y.eager && Y.urgent && Y.plain, 'the yeti cue should be his own theme (yeti), eager, urgent and plain');
      if (C) {
        const upTo = (n) => Object.values(C.layers).filter((L) => (L.from || 0) <= n).length;
        expect(upTo(1) < upTo(2) && upTo(2) < upTo(3), `the yeti cue should gain a layer with each of his tempers (${[1, 2, 3].map(upTo).join(', ')} layers at 1 to 3)`);
        if (CUES.cold) {
          expect(keyOf('cold') === C.key, `the yeti cue is in ${C.key} and the cold islands' cue in ${keyOf('cold')}: there would be a bar of bed between them`);
          const out = run('cold', 'yeti', 2);
          expect(out[0].cue === 'yeti' && out[0].phase === 'play' && out[0].layers.includes('melody'), `cold to yeti: his tune should start on the next bar; got ${out[0].cue}:${out[0].phase} with ${out[0].layers.join(', ')}`);
        }
      }
      const tempers = YETI.stages.map((st) => st.knots), most = tempers[0];
      for (let left = most; left >= 1; left--) {
        const want = 1 + tempers.reduce((s, k, i) => (left <= k ? i : s), 0), got = cueFor({ ...clear, ashore: true, biome: 'cold', climb: 1, yeti: { left } });
        expect(got.cue === 'yeti' && got.intensity === want && got.urgent, `the Yeti with ${left} knots left: cueFor gives ${got.cue} at ${got.intensity}, not yeti at ${want}`);
      }
      expect(cueFor({ ...clear, ashore: true, biome: 'cold', climb: 1, yeti: null }).cue === 'cold' && cueFor({ ...clear, yeti: { left: 3 } }).cue !== 'yeti', 'the yeti cue should play only ashore, while his fight is on');
      expect(cueFor({ ...clear, ashore: true, biome: 'cold', yeti: { left: 3 }, sable: { kind: 'pacer' } }).cue === 'sable-pacer', 'Sable\'s foot race should still come first');
      for (const id of ['yeti-freed', 'yeti-out']) expect(STINGS[id], `no sting "${id}" for the Yeti`);
      const sounds = source[join(SRC, 'audio/yeti.js')], list = sounds.match(/export const YETI_SOUNDS = \[([^\]]*)\]/)?.[1];
      const names = [...(list || '').matchAll(/'([\w-]+)'/g)].map((m) => m[1]);
      expect(names.length >= 8, 'audio/yeti.js: can\'t find YETI_SOUNDS (update this check)');
      for (const n of names) expect(sounds.includes(`case '${n}':`), `the Yeti's sound "${n}" is offered in the jukebox but audio/yeti.js doesn't play it`);
      for (const n of ['yeti-wail', 'yeti-call', 'yeti-roar', 'yeti-huff', 'snow-whoosh', 'snow-splat', 'rope-whip']) expect(names.includes(n), `the Yeti has no "${n}" sound (Phase 20.4)`);
    }

    // under the keel (Phase 23.4): a dive has the `under` cue, its own theme, eager (a dive is a minute or two), urgent and
    // plain; a layer more past each of MUSIC.depthLevels, kept until MUSIC.depthSlack back above the mark so a sea floor
    // along one doesn't flick a layer on and off; whatever is going on up top, and only under water. Its sounds: every one
    // the jukebox offers is played by audio/dive.js, on the dive's own bus past the muffle; dive-play.js plays only those,
    // and has one for each of its moments; the sea and the on-foot sounds each go through a filter
    {
      const { diveLevel } = await load('music-cues.js');
      const U = CUES.under, C = U && compileCue('under'), [two, three] = MUSIC.depthLevels || [], slack = MUSIC.depthSlack;
      expect(U?.theme === 'fathom' && U.eager && U.urgent && U.plain, 'the under cue should be its own theme (fathom), eager, urgent and plain');
      expect(two > 0 && three > two && slack > 0 && slack < three - two && slack < two, `MUSIC.depthLevels (${MUSIC.depthLevels}) should be two depths, the second deeper, and depthSlack (${slack}) less than the gap between them`);
      expect(Object.values(CUES).filter((K) => K.theme === 'fathom').length === 1, 'the theme "fathom" should be the dive\'s alone');
      if (C) {
        const upTo = (n) => Object.values(C.layers).filter((L) => (L.from || 0) <= n).length;
        expect(upTo(0) === 1 && upTo(0) < upTo(1) && upTo(1) < upTo(2) && upTo(2) < upTo(3), `the under cue should gain a layer the deeper you are (${[0, 1, 2, 3].map(upTo).join(', ')} layers at 0 to 3)`);
        expect(C.layers.melody?.from === 1 && !C.layers.melody.steps, 'the under cue should have its tune from the shallows');
        const pulse = Object.values(C.layers).filter((L) => L.from <= 1 && L.steps && L.steps.filter((n) => n.what !== '.' && n.what !== '-').length >= C.steps / 2);
        expect(pulse.length >= 1, 'the under cue should have a pulse from the shallows: a pattern that sounds on at least half its steps');
        expect(U.tempo >= 88, `the under cue's tempo is ${U.tempo}: calm, but not sleepy`);
        expect(N.keyShift(C.key) === 0, `the under cue is in ${C.key}: it should share home waters' notes, so the dive's chimes sit in it`);
      }
      const at = (depth, was) => cueFor({ ...clear, ashore: true, biome: 'temperate', climb: 0, dive: { depth, was } });
      for (const [depth, want] of [[0, 1], [two - 0.1, 1], [two, 2], [three - 0.1, 2], [three, 3], [35, 3]]) {
        const got = at(depth, 0);
        expect(got.cue === 'under' && got.intensity === want && got.urgent, `${depth} m down: cueFor gives ${got.cue} at ${got.intensity}, not under at ${want}`);
      }
      expect(at(two - slack, 2).intensity === 2 && at(two - slack - 0.1, 2).intensity === 1 && at(three - slack, 3).intensity === 3 && at(three - slack - 0.1, 3).intensity === 2 && at(two - slack, 3).intensity === 2 && at(1, 3).intensity === 1,
        'a layer of the under cue should be kept until depthSlack above its mark, and no further');
      for (const mark of [two, three]) {
        // a walk along a sea floor that lies on a mark, rising and falling half the slack
        let was = 0, flips = 0, last = 0;
        for (let i = 0; i < 600; i++) { was = diveLevel(mark - slack * 0.45 + Math.sin(i * 0.37) * slack * 0.5, was); if (last && was !== last) flips++; last = was; }
        expect(flips <= 1, `walking a sea floor along ${mark} m changed the under cue's layers ${flips} times`);
      }
      const busy = { ...clear, ashore: true, biome: 'cold', dive: { depth: 12, was: 0 }, sable: { kind: 'meet' }, storm: 0.9, zone: 'rip', night: 1, rain: 1 };
      expect(cueFor(busy).cue === 'under' && !compileCue('under', { rain: true, night: true }).rain, 'under water the cue should be under whatever goes on up top, with no colour for the rain or the night');
      expect(cueFor({ ...clear, ashore: true, biome: 'temperate', dive: null }).cue === 'temperate' && cueFor({ ...clear, dive: { depth: 12 } }).cue !== 'under', 'the under cue should play only on a dive');
      expect(cueFor({ ...clear, title: true, dive: { depth: 5 }, ashore: true }).cue === 'title', 'the title\'s cue should still come first');
      const sounds = source[join(SRC, 'audio/dive.js')], list = sounds.match(/export const DIVE_SOUNDS = \[([^\]]*)\]/)?.[1];
      const names = (list || '').match(/[\w-]+/g) || [];
      expect(names.length >= 8, 'audio/dive.js: can\'t find DIVE_SOUNDS (update this check)');
      for (const n of names) expect(sounds.includes(`case '${n}':`), `the dive's sound "${n}" is offered in the jukebox but audio/dive.js doesn't play it`);
      for (const n of ['dive-in', 'dive-breath', 'dive-hose', 'dive-bell', 'dive-low', 'dive-out', 'dive-haul']) expect(names.includes(n), `a dive has no "${n}" sound (Phase 23.4)`);
      expect(!/this\.noise\(|this\.sfx\b(?!\))/.test(sounds) && [...sounds.matchAll(/this\.tone\([^\n]*/g)].every((m) => m[0].includes('dest: this.wet')), 'audio/dive.js: a dive\'s sounds should all go to its own bus (this.wet), past the muffle');
      expect(/filter\(this\.amb\)/.test(sounds) && /filter\(this\.sfx\)/.test(sounds) && /this\.buildDive\(\)/.test(source[join(SRC, 'audio.js')]) && /this\.updateDive\(dt, t\)/.test(source[join(SRC, 'audio.js')]), 'under water the sea\'s bus and the on-foot sounds\' should each go through a filter (audio/dive.js, built and stepped by audio.js)');
      const play = source[join(SRC, 'ashore/dive-play.js')], played = [...play.matchAll(/audio\.play\('([\w-]+)'/g)].map((m) => m[1]);
      for (const n of played) expect(names.includes(n), `dive-play.js plays "${n}", which is not one of the dive's sounds`);
      for (const n of names.filter((k) => k !== 'dive-breath')) expect(played.includes(n), `dive-play.js never plays "${n}" (the breath is the sound system's own)`);
      expect(/audio\.setDive\(null\)/.test(play) && /audio\.setDive\(\{ depth/.test(play) && /musicMoment\(\)/.test(play) && /dive: this\.diving\.musicMoment\(\)/.test(source[join(SRC, 'ashore/ashore.js')]), 'dive-play.js should say how the dive stands (audio.setDive, and null on leaving) and hand the director its depth (musicMoment, by ashore.js)');
      expect(/DIVE_SOUNDS/.test(source[join(SRC, 'music/jukebox.js')]), 'the jukebox should offer the dive\'s sounds');
    }

    // The islands. Every biome that can be walked has a theme of its own ashore and
    // colours the sea near it (the band's tune and key, in other instruments); every
    // landmark in the world has a theme at sea that opens on grandfather's first bar,
    // under the weather and over the band; ashore the music grows with the climb.
    const biomes = [...ASHORE_BIOMES];
    const landmarks = [...new Set([...source[join(SRC, 'world.js')].matchAll(/landmark: '(\w+)'/g)].map((m) => m[1]))];
    expect(landmarks.length >= 5, `only ${landmarks.length} landmarks found in world.js`);
    const soundOf = (name) => JSON.stringify(Object.values(CUES[name].layers).map((L) => [L.voice, L.pattern, L.shift]));
    const own = new Map();
    const itsOwn = (what, theme) => { expect(!own.has(theme), `${what} has the same theme ("${theme}") as ${own.get(theme)}`); own.set(theme, what); };
    for (const biome of biomes) {
      const got = cueFor({ ...clear, ashore: true, biome, climb: 0 });
      expect(got.cue === biome && CUES[biome] && got.urgent, `ashore on a ${biome} island: cueFor gives "${got.cue}", urgent ${got.urgent}; it should be the cue "${biome}", without the long hold`);
      if (CUES[biome]) itsOwn(`the ${biome} biome`, CUES[biome].theme);
      for (const band of ['coastal', 'open']) {
        const sea = cueFor({ ...clear, band, region: biome }).cue;
        expect(CUES[sea] && CUES[sea].theme === CUES[band].theme && keyOf(sea) === keyOf(band), `the ${band} sea near a ${biome} island ("${sea}") should be the ${band} cue's tune in its key, so the change is a crossfade`);
        if (CUES[sea] && biome !== 'temperate') expect(sea !== band && soundOf(sea) !== soundOf(band), `the ${band} sea near a ${biome} island sounds the same as anywhere else`);
      }
      expect(cueFor({ ...clear, band: 'home', region: biome }).cue === 'home', `home waters should keep their own cue with a ${biome} island near`);
    }
    for (const id of landmarks) {
      const sea = cueFor({ ...clear, landmark: id, near: 1 }), Q = CUES[sea.cue];
      expect(Q && sea.cue.endsWith('-sea') && sea.intensity === 3, `the landmark "${id}" from the sea: cueFor gives "${sea.cue}" at ${sea.intensity}`);
      if (!Q) continue;
      itsOwn(`the landmark "${id}"`, Q.theme);
      const T = THEMES[Q.theme], K = N.parseKey(T.key), first = N.parseTune(T.phrases[Q.form[0]].tune, T.steps)[0].slice(0, 4);
      expect(first.map((n) => K.scale.indexOf(n.midi % 12)).join() === '0,1,2,4' && first.every((n, i) => !i || n.midi > first[i - 1].midi), `theme ${Q.theme}: it should open on the first bar of grandfather's tune (up the first, second, third and fifth notes of its key)`);
      expect(cueFor({ ...clear, landmark: id, near: 0.05 }).intensity === 1 && cueFor({ ...clear, landmark: id, near: (MUSIC.nearLevels[0] + MUSIC.nearLevels[1]) / 2 }).intensity === 2, `the landmark "${id}" from the sea: more should play the nearer she sails`);
      expect(cueFor({ ...clear, landmark: id, near: 1, fog: 0.18 }).cue === 'fog' && cueFor({ ...clear, landmark: id, near: 1, storm: 1 }).cue === 'storm' && cueFor({ ...clear, band: 'open', zone: 'reach', rough: 1, landmark: id, near: 1 }).cue === 'reach' && cueFor({ ...clear, band: 'home', landmark: id, near: 1 }).cue === sea.cue,
        `the landmark "${id}" from the sea should give way to fog, a storm and rough water, and to nothing else at sea`);
      const name = sea.cue.slice(0, -4), ashore = cueFor({ ...clear, ashore: true, biome: 'rocky', landmark: id, climb: 1 });
      expect(ashore.cue === (CUES[name] ? name : 'rocky') && ashore.intensity === 3, `ashore on the landmark "${id}": cueFor gives "${ashore.cue}" at ${ashore.intensity}; expected ${CUES[name] ? `its own cue "${name}"` : 'its biome\'s, until it has one'} at 3`);
      if (CUES[name]) expect(CUES[name].theme === Q.theme, `the landmark "${id}" plays "${CUES[name].theme}" ashore but "${Q.theme}" from the sea`);
    }
    for (const id of ['grove', 'arch']) expect(cueFor({ ...clear, ashore: true, biome: 'cold', landmark: id }).cue !== 'cold', `the landmark "${id}" has no cue of its own ashore`);
    // ashore, the climb: the tune on the beach, more on the way up, everything at the top
    const ashoreCues = [...new Set([...biomes, ...landmarks.map((id) => cueFor({ ...clear, ashore: true, landmark: id, biome: 'rocky' }).cue)])].filter((c) => CUES[c]);
    for (const name of ashoreCues) {
      const L = CUES[name].layers, upTo = (n) => Object.keys(L).filter((id) => (L[id].from || 0) <= n).length;
      expect(L.bed && (L.bed.from || 0) === 0 && L.melody?.from === 1, `cue ${name}: ashore a cue needs a bed that is always there and a tune from the beach up`);
      expect(upTo(0) === 1 && upTo(1) < upTo(2) && upTo(2) < upTo(3), `cue ${name}: it should add a layer on the way up and another at the top (${[0, 1, 2, 3].map(upTo).join(', ')} layers at intensity 0 to 3)`);
    }
    const [two, three] = MUSIC.climbLevels;
    for (const [climb, want] of [[0, 1], [two - 0.01, 1], [two, 2], [three - 0.01, 2], [three, 3], [1, 3]]) {
      const got = cueFor({ ...clear, ashore: true, biome: 'tropical', climb }).intensity;
      expect(got === want, `ashore ${climb} of the way up: intensity ${got}, not ${want}`);
    }
    expect(cueFor({ ...clear, ashore: true, biome: 'rocky', landmark: 'arch', climb: 0.5, cave: true }).intensity === 0, 'in the storm cave the music should drop to its bed alone');
    const aboard = cueFor({ ...clear, ashore: true, wreck: true, biome: null, climb: 1 });
    expect(aboard.cue === 'wreck' && aboard.intensity === 1 && CUES.wreck?.theme === 'tidewake' && new Set(Object.values(CUES.wreck.layers).map((L) => L.voice)).size === 1, `aboard the wreck: cueFor gives "${aboard.cue}" at ${aboard.intensity}; it should be grandfather's tune on one instrument`);
    // where the boat is among the islands (seaPlace), in a toy sea
    const isles = [{ x: 0, z: 0, r: 100, biome: 'rocky' }, { x: 3000, z: 0, r: 200, biome: 'cold', landmark: 'frost' }, { x: 0, z: 300, r: 50, isReef: true, biome: 'volcanic' }];
    const shore = 100 + MUSIC.islandNear, sight = 3000 - 200 - MUSIC.landmarkNear;
    expect(seaPlace(0, shore - 1, isles).region === 'rocky' && seaPlace(0, shore + 1, isles).region === 'temperate', 'seaPlace: an island should colour the sea to MUSIC.islandNear from its shore, and a reef not at all');
    expect(seaPlace(-2000, -0.8 * WORLD_HALF, isles).region === 'cold' && seaPlace(-2000, 0.8 * WORLD_HALF, isles).region === 'tropical', 'seaPlace: far from any island the far north is cold and the far south tropical');
    const off = seaPlace(sight - 1, 0, isles), close = seaPlace(2800, 0, isles), on = seaPlace(sight + 1, 0, isles);
    expect(off.landmark === null && on.landmark === 'frost' && on.near < 0.01 && close.near === 1 && close.region === 'cold', `seaPlace: a landmark should be heard from MUSIC.landmarkNear off its shore (near 0) to the shore itself (near 1); got ${JSON.stringify([off, on, close])}`);
    // ten minutes back and forth across each of those edges
    const edges = [];
    for (const [what, at] of [
      ['an island\'s colour', (d) => seaPlace(shore + d, 0, isles)],
      ['a landmark\'s theme', (d) => seaPlace(sight - d, 0, isles)],
      ['the cold north', (d) => seaPlace(-2000, -0.55 * WORLD_HALF + d, isles)],
    ]) {
      const H = new CueHold(), step = 0.1, len = 37.5, n = Math.round(600 / len);
      let flips = 0, moves = 0, lastWant = null, lastCue = null;
      for (let t = 0; t < 600; t += step) {
        const want = cueFor({ ...clear, ...at(300 * Math.sin((Math.PI * t) / len) + 25 * Math.sin(t * 5.65)) }).cue, cue = H.update(step, want);
        if (lastWant && want !== lastWant) flips++;
        if (lastCue && cue !== lastCue) moves++;
        lastWant = want; lastCue = cue;
      }
      expect(flips > n, `the sail across the edge of ${what} only crossed it ${flips} times in ${n} legs: it isn't testing the hold`);
      expect(moves <= n && moves >= n - 2, `the music changed ${moves} times in ${n} crossings of the edge of ${what} (what it wanted flipped ${flips} times)`);
      edges.push(moves);
    }

    // ten minutes back and forth across the edge of home waters, yawing as she goes
    let edge = 0;
    while (Z.bandAt(edge, 0) === 'home' && edge < 1e5) edge += 5;
    const hold = new CueHold(), dt = 0.1, leg = 37.5;
    let raw = 0, changes = 0, lastBand = null, lastCue = null;
    for (let t = 0; t < 600; t += dt) {
      const band = Z.bandAt(edge + 300 * Math.sin((Math.PI * t) / leg) + 25 * Math.sin(t * 5.65), 0);
      const cue = hold.update(dt, cueFor({ band }).cue);
      if (lastBand && band !== lastBand) raw++;
      if (lastCue && cue !== lastCue) changes++;
      lastBand = band; lastCue = cue;
    }
    const legs = Math.round(600 / leg);
    expect(raw > legs, `the band-edge sail only crossed the edge ${raw} times in ${legs} legs: it isn't testing the hold`);
    expect(changes <= legs, `the music changed ${changes} times in ${legs} crossings of the home waters' edge (the band itself flipped ${raw} times)`);
    expect(changes >= legs - 2, `the music only changed ${changes} times in ${legs} crossings: it should follow the boat across`);
    const quick = new CueHold();
    quick.update(0.1, 'home');
    expect(quick.update(0.1, null) === null && quick.update(0.1, 'open') === 'open', 'CueHold: silence (going ashore) and the first cue after it are taken at once');

    return { errors, note: `${Object.keys(THEMES).length} themes, ${Object.keys(CUES).length} cues, ${coloured} more in the rain or at night, ${lit} under the northern lights, ${bars} bars played on paper, ${Object.keys(STINGS).length} stings in every key (${stung} notes); ${biomes.length} biomes and ${landmarks.length} landmarks with themes of their own, ${ashoreCues.length} cues that follow the climb; ${changes} changes of cue in ${legs} crossings of a band's edge, where the band flipped ${raw} times, and ${edges.join(', ')} across an island's, a landmark's and the north's` };
  },

  // The sea zones (sea-zones.js): home waters hold Port Haven and grandfather's
  // wreck, the bands lie where the plan puts them, nothing jumps as you sail
  // across a fade, and the shaders get the same table as the CPU. Rough water
  // lies round its landmark and leaves a calm pocket for the whole island and
  // the water you land from; it covers no port, and has one within reach.
  async seazones() {
    const errors = [];
    const Z = await load('sea-zones.js');
    const { WAVE_GLSL, updateWaves, waveHeight, setSeaOrigin } = await load('waves.js');
    const { ROUGH, REFITS, LAND_RANGE, WORLD_HALF } = await load('config.js');
    const { SEAS } = await load('story-text.js');
    const home = Z.SEA_ZONES.find((r) => r.id === 'home');
    if (!home || Z.SEA_ZONES[0] !== home) return { errors: ['home waters must be the first row of SEA_ZONES (bandAt reads it)'], note: 'no home' };

    // Port Haven, and everywhere the wreck can be placed: world.js needs three.js, so
    // its numbers are read from the source (placeWreck: d = H.r + a + rng() * b).
    const world = source[join(SRC, 'world.js')];
    const haven = world.match(/add\(\{ x: 0, z: 0, r: (\d+)[^\n]*port: true/)?.[1];
    const put = world.match(/const d = H\.r \+ (\d+) \+ rng\(\) \* (\d+);/);
    const bound = world.match(/wreck: true,[^;]*?bound: (\d+)/s)?.[1];
    if (!haven || !put || !bound) errors.push("world.js: can't find Port Haven's radius or where the wreck is placed (update this check)");
    else {
      const far = Number(haven) + Number(put[1]) + Number(put[2]) + Number(bound);
      for (let a = 0; a < 16; a++) {
        const x = Math.cos(a) * far, z = Math.sin(a) * far, S = Z.seaAt(x, z);
        if (S.shallow < 1 || S.zone !== 'home' || Z.bandAt(x, z) !== 'home') { errors.push(`the wreck can lie ${far} m from Port Haven, which is not fully inside home waters`); break; }
      }
    }
    const at0 = Z.seaAt(0, 0);
    if (at0.shallow !== 1 || at0.zone !== 'home' || at0.wave !== home.wave || at0.swell !== home.swell) errors.push(`Port Haven is not in home waters: ${JSON.stringify(at0)}`);

    // bands: home, then the coastal sea, then the open sea, where every landmark lies
    const bands = [[0, 'home'], [home.outer, 'home'], [home.outer + home.fade, 'coastal'], [Z.OPEN_SEA - 1, 'coastal'], [Z.OPEN_SEA, 'open'], [6000, 'open']];
    for (const [d, want] of bands) if (Z.bandAt(0, d) !== want || Z.bandAt(-d, 0) !== want) errors.push(`${d} m from Port Haven should be ${want}, not ${Z.bandAt(0, d)}`);
    const plain = Z.seaAt(home.outer + home.fade + 1, 0);
    if (plain.shallow || plain.rough || plain.zone || plain.wave !== 1 || plain.swell !== 1 || plain.floor || plain.open) errors.push(`past the fade the sea should be plain: ${JSON.stringify(plain)}`);
    // the hand-placed islands, read from world.js: the landmarks, then the ports
    const marks = [...world.matchAll(/add\(\{ x: (-?\d+), z: (-?\d+), r: (\d+),[^\n]*landmark: '(\w+)', name: '([^']+)'/g)].map((m) => ({ x: +m[1], z: +m[2], r: +m[3], landmark: m[4], name: m[5] }));
    const ports = [...(world.match(/const ports = \[([\s\S]*?)\];\n/)?.[1] || '').matchAll(/\[(-?\d+), (-?\d+), '([^']+)'\]/g)].map((m) => ({ x: +m[1], z: +m[2], name: m[3] }));
    const portR = world.match(/add\(\{ x: px, z: pz, r: (\d+) \+ rng\(\) \* (\d+), port: true/);
    const fit = world.match(/< \(I\.r \+ r\) \* ([\d.]+) \+ (\d+)\) return false/), tryR = world.match(/!fits\(px, pz, (\d+)\)/)?.[1];
    const edgeK = Number(world.match(/bound: r \* ([\d.]+),/)?.[1]); // an island reaches this many radii out
    if (marks.length !== 5 || ports.length !== 8 || !portR || !fit || !tryR || !edgeK || !haven) errors.push("world.js: can't find the landmarks, the ports or how islands are fitted (update this check)");
    for (const M of marks) if (Z.bandAt(M.x, M.z) !== 'open') errors.push(`${M.name} is not in the open sea`);
    // a port is only moved if it doesn't fit where it is written: none should need to, so they are where world.js says
    const biggest = Number(portR?.[1]) + Number(portR?.[2]);
    const placed = [{ x: 0, z: 0, r: Number(haven) }, ...marks];
    for (const P of ports) {
      const near = placed.find((I) => Math.hypot(I.x - P.x, I.z - P.z) < (I.r + Number(tryR)) * Number(fit?.[1]) + Number(fit?.[2]));
      if (near) errors.push(`${P.name} doesn't fit where world.js writes it (too near ${near.name || 'another port'}), so it is somewhere this check can't know`);
      placed.push({ ...P, r: biggest });
    }

    // ---- rough water
    const rough = Z.SEA_ZONES.filter((R) => R.severity);
    const range = Math.max(LAND_RANGE, ...REFITS.map((R) => R.range || 0)); // the furthest off you can drop anchor
    const round = (x, z, r, n = 48) => [[x, z], ...Array.from({ length: n }, (_, a) => [x + Math.cos((a / n) * Math.PI * 2) * r, z + Math.sin((a / n) * Math.PI * 2) * r])];
    const cheb = (P) => Math.max(Math.abs(P.x), Math.abs(P.z));
    const worstOf = (R) => (R.edge ? [300, R.inner + 150] : [R.x + (R.inner + R.outer) / 2, R.z]);
    Z.placeSeaZones(marks); // as main.js does with the world's own islands
    const firstEdge = Z.SEA_ZONES.findIndex((R) => R.edge);
    if (firstEdge !== -1 && Z.SEA_ZONES.slice(firstEdge).some((R) => !R.edge)) errors.push('edge bands must be the last rows of SEA_ZONES (they give way to the pockets of the rings before them)');
    for (const R of Z.SEA_ZONES) if (!SEAS[R.id]) errors.push(`${R.id}: no name in SEAS (story-text.js)`);
    for (const key of ['rough', 'reef', 'beating']) if (!SEAS[key]) errors.push(`SEAS.${key} is missing (story-text.js)`);
    for (const R of rough) {
      const name = SEAS[R.id] || R.id;
      if (!(ROUGH.floor[R.severity] > 0 && ROUGH.wear[R.severity] > 0)) errors.push(`${name}: severity ${R.severity} has no swell floor or wear in ROUGH (config.js)`);
      if (ROUGH.floor[R.severity] < 0.4) errors.push(`${name}: a swell floor of ${ROUGH.floor[R.severity]} is under the 0.4 a bow slam needs (game.js, checkBowSlam)`);
      const at = Z.seaAt(...worstOf(R));
      if (at.rough !== 1 || at.severity !== R.severity || at.roughZone !== R.id || at.zone !== R.id || Math.abs(at.floor - ROUGH.floor[R.severity]) > 1e-9) errors.push(`${name}: its worst water should be fully rough: ${JSON.stringify(at)}`);
      if (R.edge) {
        // a band along the edge: full from before the edge's current (boat.js) to the edge, and a port within 2,000 m of where it starts
        const current = /edge = half - EDGE;/.test(source[join(SRC, 'boat.js')]) ? WORLD_HALF - (await load('config.js')).EDGE : NaN;
        if (!(R.inner <= current && R.outer >= WORLD_HALF)) errors.push(`${name}: should be full from before the edge's current (${current} m) to the edge`);
        const gap = Math.min(...ports.map((P) => R.inner - (R.fadeIn ?? R.fade) - cheb(P)));
        if (!(gap <= 2000)) errors.push(`${name}: the nearest port is ${Math.round(gap)} m short of it; one should be within 2,000 m (move the zone, never a port)`);
        continue;
      }
      // a ring round a landmark: centred on it, as world.js places it
      const M = marks.find((m) => m.landmark === R.landmark);
      if (!M) { errors.push(`${name}: no island in world.js has landmark '${R.landmark}'`); continue; }
      const T = source[join(SRC, 'sea-zones.js')].match(new RegExp(`id: '${R.id}', landmark: '${R.landmark}', x: (-?\\d+), z: (-?\\d+),`));
      if (!T || +T[1] !== M.x || +T[2] !== M.z) errors.push(`${name}: the table's centre is not where world.js puts ${M.name} (${M.x}, ${M.z})`);
      // its calm pocket holds the whole island and the water you land from
      const reach = M.r * edgeK + range, pocket = R.inner - (R.fadeIn ?? R.fade);
      if (reach > pocket) errors.push(`${name}: the calm pocket ends ${pocket} m from ${M.name}, inside its shore plus landing range (${Math.round(reach)} m)`);
      for (const [x, z] of round(M.x, M.z, reach)) {
        const S = Z.seaAt(x, z);
        if (S.rough || S.floor || S.wave !== 1) { errors.push(`${name}: rough water at ${Math.round(x)}, ${Math.round(z)}, inside ${M.name}'s landing range (${JSON.stringify(S)})`); break; }
      }
      // a port within 2,000 m of its outer edge, to repair before and after
      const gap = Math.min(...ports.map((P) => Math.hypot(P.x - M.x, P.z - M.z) - (R.outer + R.fade)));
      if (!(gap <= 2000)) errors.push(`${name}: the nearest port is ${Math.round(gap)} m from its outer edge; one should be within 2,000 m (move the zone, never a port)`);
    }
    // no rough water over a port: the island at its biggest, its dock and the water you dock from
    for (const P of [{ x: 0, z: 0, name: 'Port Haven' }, ...ports]) {
      const hit = round(P.x, P.z, biggest * edgeK + 100).map(([x, z]) => Z.seaAt(x, z)).find((S) => S.rough > 0);
      if (hit) errors.push(`${P.name} is in rough water (${SEAS[hit.roughZone]})`);
    }
    // the open sea's darker water: none on the coast, all of it out by the landmarks, none past the world
    if (Z.openSea(Z.OPEN_SEA - 500) !== 0 || Z.openSea(Z.OPEN_SEA + 500) !== 1 || Z.openSea(WORLD_HALF * 1.42) !== 1 || Z.openSea(100000) !== 0 || Z.seaAt(100000, 0).open !== 0) errors.push('the open sea should darken across its start, hold to the corners of the world and end beyond them');
    // treasure and salvage are worth more in rough water, by how far in they lie, and nowhere else
    for (const R of rough) if (Math.abs(Z.goldBonus(...worstOf(R)) - ROUGH.gold) > 1e-9) errors.push(`${SEAS[R.id]}: a find in its worst water should be worth ${ROUGH.gold} times as much`);
    if (!(ROUGH.gold > 1) || Z.goldBonus(0, 0) !== 1 || Z.goldBonus(2400, 300) !== 1 || marks.some((M) => Z.goldBonus(M.x + M.r, M.z) !== 1)) errors.push('a find should be worth more in rough water only: not at home, in plain sea or off a landmark in its calm pocket');
    const gameSrc = source[join(SRC, 'game.js')];
    if (!/goldBonus\(I\.treasure\.x, I\.treasure\.z\)/.test(gameSrc) || !/value: Math\.round\([^\n]*goldBonus\(x, z\)\)/.test(gameSrc) || !SEAS.haul) errors.push('game.js should price treasure (haulTreasure) and salvage (updateFlotsam) with goldBonus(), and say so (SEAS.haul)');
    // races and the kraken's trench keep out (the courses themselves are laid by the rematch group)
    const courseSrc = source[join(SRC, 'race-course.js')];
    if (!/function clearAt[^}]*raceWater\(x, z\)/s.test(courseSrc) || !/function trenchOf.*?!raceWater\(.*?\n}/s.test(courseSrc) || !/P\.deep = trenchOf\(/.test(source[join(SRC, 'rival.js')])) errors.push('race-course.js (clearAt, and trenchOf for the Deep, which rival.js should ask) should both ask raceWater()');

    // fades are wide, and nothing steps as you cross one
    const k = [1, 1, 0];
    for (const R of Z.SEA_ZONES) {
      if (R.fade < 200 || (R.fadeIn ?? R.fade) < 200) errors.push(`${R.id}: a fade of ${Math.min(R.fade, R.fadeIn ?? R.fade)} m is under 200 m`);
      let last = [...Z.waveFactors(R.x, R.z, k)], worst = 0;
      for (let d = 1; d <= R.outer + R.fade + 50; d++) { const v = Z.waveFactors(R.x + d, R.z, k); worst = Math.max(worst, ...v.map((n, j) => Math.abs(n - last[j]))); last = [...v]; }
      if (worst > 0.008) errors.push(`${R.id}: the waves step by ${worst.toFixed(4)} in one metre`);
    }

    // the waves themselves: half as tall at home as the same water out on the coast
    updateWaves(12, 1, 0.6);
    for (const [x, z] of [[10, 20], [-300, 440], [640, -80]]) {
      setSeaOrigin(0, 0);
      const here = waveHeight(x, z);
      setSeaOrigin(1e5, 0);
      const away = waveHeight(x, z);
      if (Math.abs(here - away * home.wave) > 1e-9 || Math.abs(away) < 1e-6) errors.push(`waveHeight at ${x}, ${z}: ${here.toFixed(3)} at home, ${away.toFixed(3)} outside; expected ${home.wave} of it`);
    }
    // …and in rough water under a clear sky there is a swell all the same: its floor, however fair the weather
    for (const R of rough) {
      setSeaOrigin(...worstOf(R));
      updateWaves(12, 0, 0);
      const fair = waveHeight(7, 31);
      updateWaves(12, 0, 0, 0.35); // ashore, only part of the floor is let through
      const ashore = waveHeight(7, 31);
      setSeaOrigin(1e5, 0);
      updateWaves(12, 0, ROUGH.floor[R.severity]);
      const stormy = waveHeight(7, 31);
      if (Math.abs(fair - stormy) > 1e-9 || Math.abs(fair) < 1e-6) errors.push(`${R.id}: with no swell from the weather the sea should stand at its floor (${fair.toFixed(3)}, expected ${stormy.toFixed(3)})`);
      if (Math.abs(ashore - fair * 0.35) > 1e-9) errors.push(`${R.id}: updateWaves(…, floor) should scale the swell's floor`);
    }
    updateWaves(12, 1, 0.6);
    setSeaOrigin(0, 0);

    // the weather's odds: no storm starts at home, and the bands rank as they should
    const draw = (band) => { const n = { storm: 0, rain: 0, cloudy: 0 }; for (let i = 0; i < 3000; i++) n[Z.pickByBand(['storm', 'rain', 'cloudy', 'storm'], band, (i + 0.5) / 3000)]++; return n; };
    const odds = { home: draw('home'), coastal: draw('coastal'), open: draw('open') };
    if (odds.home.storm) errors.push('a storm can start in home waters');
    const per = (n, type) => n[type] / n.cloudy; // against a weather no band touches
    if (!(per(odds.open, 'storm') > per(odds.coastal, 'storm') && per(odds.home, 'rain') < per(odds.coastal, 'rain') && per(odds.coastal, 'rain') < per(odds.open, 'rain'))) errors.push(`weather odds by band are out of order: ${JSON.stringify(odds)}`);
    if (odds.coastal.storm !== 1500 || odds.coastal.rain !== 750) errors.push("the coastal sea should leave weather.js's table as it is");
    for (const [band, B] of Object.entries(Z.BANDS)) if (!(B.stormFor?.[0] > 0 && B.stormFor[1] > B.stormFor[0])) errors.push(`BANDS.${band}: stormFor needs a shortest and a longest storm`);

    // the shaders: the waves include the zone code, with one line a zone that says what the table says.
    // Each line is read back and worked out by hand, then compared with the CPU all over the map.
    const glsl = Z.SEA_ZONE_GLSL;
    if (!WAVE_GLSL.includes(glsl) || !/waveHeightK\(p, seaWaveK\(p\)\)/.test(WAVE_GLSL) || !WAVE_GLSL.includes('float swellAt(vec3 k) { return max(uSwellScale * k.y, k.z); }')) errors.push('WAVE_GLSL does not include the sea zones (SEA_ZONE_GLSL, seaWaveK, swellAt)');
    const compared = zonesAgree(Z.HOME_SEA, ROUGH, errors);
    const ocean = source[join(SRC, 'ocean.js')];
    for (const need of ['seaZones(wp.xz, seaK, seaLook)', 'swellAt(vSeaK)', 'clearShallows(', 'rough * 0.2']) if (!ocean.includes(need)) errors.push(`ocean.js no longer has ${need}`);
    return { errors, note: `${Z.SEA_ZONES.length} zones (${Z.SEA_ZONES.map((r) => r.id).join(', ')}), home waters to ${home.outer}-${home.outer + home.fade} m, open sea from ${Z.OPEN_SEA} m, ${rough.length} rough zones clear of all ${ports.length + 1} ports; the shader and the CPU agree at ${compared} points` };
  },

  // Shadows on the sea (sea-shadow.js): whole by day, none by dusk, at night or under cloud; gone before the
  // shadow maps end; and every material that draws them is cut for the maps there are, and for none on Low.
  async seashadow() {
    const errors = [];
    const S = await load('sea-shadow.js');
    const fx = source[join(SRC, 'fx.js')];
    if (S.castStrength(0.9, 0, 0) !== S.SEA_CAST.most) errors.push('no whole shadow under a high sun in a clear sky');
    for (const [what, ...a] of [['at night', 0.9, 1, 0], ['under an overcast sky', 0.9, 0, 1], ['with the sun on the horizon', 0.05, 0, 0]]) if (S.castStrength(...a) !== 0) errors.push(`there is a shadow on the sea ${what}`);
    for (let y = 0.02; y <= 1; y += 0.02) if (S.castStrength(y, 0, 0) < S.castStrength(y - 0.02, 0, 0)) { errors.push(`a shadow gets fainter as the sun climbs past ${y.toFixed(2)}`); break; }
    const splits = fx.match(/const SHADOW_SPLITS = \{ desktop: \[(.*?)\], touch: \[(.*?)\] \};/);
    if (!splits) errors.push('fx.js: SHADOW_SPLITS has gone (update this check)');
    for (const list of splits?.slice(1) || []) { const reach = Number(list.split(',').at(-1)), [from, to] = S.castEnds(reach); if (!(from > 0 && from < to && to < reach)) errors.push(`shadows on the sea end at ${to} m, not short of where the maps do (${reach} m)`); }
    // Low: nothing compiled in. Then the maps come (fx.js), to a material made before them and one made after
    const mat = () => ({ uniforms: {}, defines: { LOW_Q: 1 } }), early = S.takeCast(mat());
    if ('SEA_CAST' in early.defines) errors.push('with no shadow maps, the sea is still compiled to read them');
    const C = (v) => ({ r: v, g: v, b: v });
    const csm = { maxFar: 700, shadowMapSize: 2048, lights: [1, 2, 3].map((i) => ({ shadow: { matrix: i, map: { depthTexture: i } } })) };
    S.castFrom(csm);
    for (const [m, when] of [[early, 'before'], [S.takeCast(mat()), 'after']]) if (m.defines.SEA_CAST !== 3 || m.defines.LOW_Q !== 1 || m.uniforms.uCast !== S.castUniforms.uCast) errors.push(`a material made ${when} the shadow maps isn't cut for them`);
    S.stepCast(csm, { lightDir: { y: 0.9 }, night: 0, overcast: 0, oceanAmbient: C(0.6), oceanLight: C(0.6) });
    const U = S.castUniforms, left = 1 - S.SEA_CAST.dark / 2;
    if (U.uCast.value[0] !== S.SEA_CAST.most || U.uCastMap.value.join() !== '1,2,3' || U.uCastLeft.value.some((v) => Math.abs(v - left) > 1e-9)) errors.push("stepCast doesn't hand over the day's shadows");
    S.stepCast(null);
    if (U.uCast.value[0] !== 0) errors.push('effects turned off leave shadows on the sea');
    // a shadow's edge is a pixel wide by looking at its neighbours, so it must be asked for before any pixel is dropped
    if (/\buTime\b/.test(S.CAST_GLSL)) errors.push('shadows on the sea read the clock');
    for (const f of ['ocean.js', 'wake.js', 'world.js']) {
      const text = source[join(SRC, f)];
      if (!/\$\{CAST_GLSL\}/.test(text) || !/takeCast\(/.test(text)) errors.push(`${f}: it should draw the shadows on the sea (CAST_GLSL and takeCast)`);
      for (const m of text.matchAll(/void main\(\) \{([\s\S]*?)\n\}`/g)) { const at = m[1].search(/cast(?:Shade|Tint)\(/), drop = m[1].indexOf('discard;'); if (at >= 0 && drop >= 0 && drop < at) errors.push(`${f}: a shader asks for the shadow after dropping pixels`); }
    }
    return { errors, note: `whole above a sun of ${S.SEA_CAST.sun[1]}, gone ${Math.round(S.castEnds(700)[1])} m off on desktop` };
  },

  // The renderer (docs/rendering-plan.md): the quality settings, Low as it always was; every kind of material,
  // every file with shaders of its own and every file that colours shapes by hand is one the plan knows of
  // (tools/render-kinds.json), so nothing is missed when the light changes.
  async render() {
    const errors = [];
    const { TIERS, EFFECTS, tierOf, nextQuality } = await load('render/tiers.js');
    const names = Object.keys(TIERS), low = TIERS.low, high = TIERS.high;
    if (names.join() !== 'low,medium,high,ultra') errors.push(`render/tiers.js: the settings are ${names.join(', ')} (saves hold low and high: neither may go)`);
    if (low.effects.length || low.pixels.desktop !== 1 || low.pixels.touch !== 1) errors.push('render/tiers.js: Low must stay as it is: no effects, one pixel for each of the screen\'s');
    for (const [q, T] of Object.entries(TIERS)) for (const e of T.effects) if (!EFFECTS.includes(e)) errors.push(`render/tiers.js: ${q} asks for "${e}", which is no effect`);
    for (const q of [undefined, 'best', 'toString']) if (tierOf(q) !== high) errors.push(`render/tiers.js: a save with quality ${q} should get High`);
    const offered = names.filter((q) => TIERS[q].offered), round = [];
    for (let q = 'low', k = 0; k < offered.length; k++) round.push(q = nextQuality(q));
    if (!low.offered || !high.offered || [...round].sort().join() !== [...offered].sort().join()) errors.push(`render/tiers.js: the pause menu goes round ${round.join(', ')}, and ${offered.join(', ')} are offered`);
    for (const q of names) if (!TIERS[nextQuality(q)].offered) errors.push(`render/tiers.js: from ${q} the menu goes to ${nextQuality(q)}, which isn't offered`);
    const fx = source[join(SRC, 'fx.js')];
    for (const e of EFFECTS) if (!new RegExp(`\\bf\\.${e}\\b`).test(fx)) errors.push(`fx.js: nothing asks for the effect "${e}"`);

    const file = 'tools/render-kinds.json', K = JSON.parse(readFileSync(join(ROOT, file), 'utf8'));
    const made = new Set(), shaders = {}, painted = [];
    for (const f of files) {
      if (f.startsWith(GALLERY)) continue;
      const text = source[f], name = relative(SRC, f).split(sep).join('/');
      for (const m of text.matchAll(/new THREE\.(\w+Material)\b/g)) { made.add(m[1]); if (!K.materials[m[1]]) errors.push(`${rel(f)}:${lineOf(text, m.index)}: a ${m[1]}, a kind the renderer has no answer for: use another, or say in docs/rendering-plan.md what light, air and TAA do with it and add it to ${file}`); }
      for (const m of text.matchAll(/quality\s*[!=]==\s*'(\w+)'/g)) if (m[1] !== 'low') errors.push(`${rel(f)}:${lineOf(text, m.index)}: asks whether quality is "${m[1]}": ask render/tiers.js, or whether it is 'low'`);
      const own = (text.match(/new THREE\.ShaderMaterial\b/g) || []).length;
      if (own) shaders[name] = { makes: own, sharedAir: text.includes('#include <fog_fragment>') };
      if (text.includes("setAttribute('color'")) painted.push(name);
    }
    for (const k of Object.keys(K.materials)) if (!made.has(k)) errors.push(`${file}: nothing makes a ${k} any more: take it out`);
    for (const f of new Set([...Object.keys(shaders), ...Object.keys(K.shaders)])) {
      const is = JSON.stringify(shaders[f] || null), was = JSON.stringify(K.shaders[f] || null);
      if (is !== was) errors.push(`src/${f}: its own shaders are ${is}, and ${file} has ${was}: bring the list up to date, and see that the air reaches a new one`);
    }
    for (const f of painted) if (!K.noSurface.includes(f)) errors.push(`src/${f}: colours shapes by hand and isn't in noSurface in ${file}: add it, so its surfaces aren't forgotten`);
    for (const f of K.noSurface) if (!painted.includes(f)) errors.push(`${file}: src/${f} colours no shapes any more: take it out of noSurface`);
    // debug.views(): the islands its fixed views are of are in the world by those names
    const { world } = await realWorld(), views = source[join(SRC, 'debug-render.js')];
    const places = [...views.matchAll(/(?:atSea|api\.ashore|api\.town)\('([^']+)'/g)].map((m) => m[1]);
    if (places.length < 8) errors.push('debug-render.js: its fixed views can no longer be read (update this check)');
    for (const p of new Set(places)) if (!world.islands.some((I) => I.name === p)) errors.push(`debug-render.js: a fixed view is of "${p}", and no island is called that`);
    return { errors, note: `${names.length} settings (${offered.join(' and ')} on the menu); ${made.size} kinds of material, ${Object.keys(shaders).length} files with shaders of their own (${Object.values(shaders).filter((x) => x.sharedAir).length} in the shared air); ${painted.length} files still to say what things are made of` };
  },

  // The sea's foam (sea-foam.js): nothing races when the wind turns, the drift follows the
  // wind, nothing jumps when a clock wraps, there is foam only where water breaks, and the
  // shader's rules are the CPU's.
  async foam() {
    const errors = [];
    const F = await load('sea-foam.js');
    const { SEA_FOAM: C } = await load('config.js');
    const { WAVES, WAVE_TURNS, updateWaves } = await load('waves.js');
    const { SEA_ZONES } = await load('sea-zones.js');
    const { noise2 } = await load('util.js');
    const ocean = source[join(SRC, 'ocean.js')], world = source[join(SRC, 'world.js')], weather = source[join(SRC, 'weather.js')];
    const TAU = Math.PI * 2;

    // ---- nothing races. The foam within 700 m of the camera, in a ring of points round it: how fast each
    // piece of lace (and of a gust band) moves over the sea in one frame, against the drift plus 3 m/s.
    if (!(C.turn * 700 < 3)) errors.push(`SEA_FOAM.turn: the frame turns at ${C.turn} rad/s, which is ${(C.turn * 700).toFixed(1)} m/s at 700 m (under 3)`);
    const ring = [[0, 0]];
    for (const r of [120, 350, 700]) for (let a = 0; a < 8; a++) ring.push([Math.cos(a * 0.785) * r, Math.sin(a * 0.785) * r]);
    const q = [0, 0], at = [0, 0];
    /** Run `secs` of a sea: wind(t) → [angle, strength], cam(t) → [x, z]. Returns the most a piece of foam went over its allowance, m/s. */
    const run = (S, secs, dt, wind, cam, rebase = true) => {
      let worst = -Infinity, where = '';
      for (let t = 0; t < secs; t += dt) {
        const [a, w] = wind(t), [cx, cz] = cam(t + dt), [px, pz] = cam(t);
        let T = S;
        for (const gust of [false, true]) {
          const was = ring.map(([dx, dz]) => [...F.foamCoord(S, px + dx, pz + dz, gust, q)]);
          T = { ...S, drift: [...S.drift], gust: [...S.gust], slip: [...S.slip] };
          F.stepFoam(T, Math.sin(a), Math.cos(a), w, dt);
          if (rebase) F.moveFoam(T, cx, cz);
          const allow = F.foamSpeed(T.wind) * (gust ? C.gusts : 1) + 3;
          ring.forEach(([dx, dz], i) => {
            F.foamPlace(T, was[i][0], was[i][1], gust, at);
            const v = Math.hypot(at[0] - px - dx, at[1] - pz - dz) / dt - allow;
            if (v > worst) { worst = v; where = `${gust ? 'a gust band' : 'lace'} ${Math.round(Math.hypot(dx, dz))} m from the camera at ${Math.round(px)}, ${Math.round(pz)}, ${t.toFixed(1)} s in`; }
          });
        }
        Object.assign(S, T);
      }
      return { worst, where };
    };
    const places = [[0, 0], [6000, 300], [-4200, 5100]];
    // (a) the wind turned 90° in ten seconds, standing still and sailing at 12 m/s
    for (const [x, z] of places) for (const sail of [0, 12]) {
      const S = F.moveFoam(F.stepFoam(F.freshFoam(), Math.sin(0.4), Math.cos(0.4), 1.2, 0), x, z); // (the first wind is taken as it is)
      const R = run(S, 20, 1 / 60, (t) => [0.4 + Math.min(t, 10) * (Math.PI / 20), 1.2], (t) => [x + sail * t * 0.8, z - sail * t * 0.6]);
      if (R.worst > 1e-6) errors.push(`the wind turned 90° in ten seconds: ${R.where} moves ${R.worst.toFixed(2)} m/s faster than the drift plus 3 m/s`);
    }
    // (this check can tell: a frame that turned round the world's middle, as the old foam's did, races 6 km out)
    {
      const S = F.stepFoam(F.freshFoam(), Math.sin(0.4), Math.cos(0.4), 1.2, 0);
      const R = run(S, 20, 1 / 60, (t) => [0.4 + Math.min(t, 10) * (Math.PI / 20), 1.2], () => [6000, 300], false);
      if (!(R.worst > 10)) errors.push('this check no longer notices foam that turns round the middle of the world (update it)');
    }
    // (b) an hour of the wind wandering as weather.js makes it, a change of weather every few minutes, 6 km out and sailing
    const turnSrc = weather.match(/^export const windTurn = \(drift, time\) => (.*);$/m)?.[1];
    if (!turnSrc || !/else this\.windAngle \+= windTurn\(this\.windDrift, this\.time\) \* dt;/.test(weather)) errors.push('weather.js: windTurn(drift, time) has gone, or the wind no longer turns by it (update this check)');
    else {
      const windTurn = new Function('drift', 'time', 'noise2', `return ${turnSrc};`);
      let angle = 2.4, drift = 0.8, next = 100, flip = 1;
      const S = F.moveFoam(F.stepFoam(F.freshFoam(), Math.sin(angle), Math.cos(angle), 1, 0), 6000, 300), dt = 1 / 30;
      const R = run(S, 3600, dt, (t) => {
        if (t >= next) { drift = 0.8 * (flip = -flip); next += 100 + ((t * 7) % 160); }
        angle += windTurn(drift, t, noise2) * dt; drift *= Math.exp(-dt * 0.03);
        return [angle, 0.55 + 0.9 * (0.5 + 0.5 * Math.sin(t * 0.011))];
      }, (t) => [6000 + Math.sin(t * 0.004) * 800, 300 + t * 0.9]);
      if (R.worst > 1e-6) errors.push(`an hour of wandering wind: ${R.where} moves ${R.worst.toFixed(2)} m/s faster than the drift plus 3 m/s`);
    }
    // (c) the wind swung right round at once moves no foam in that frame beyond its drift
    {
      const S = F.moveFoam(F.stepFoam(F.freshFoam(), 0, 1, 1, 0), 5000, -3000);
      const R = run(S, 1, 1 / 60, (t) => [t < 0.5 ? 0 : 2.6, 1], () => [5000, -3000]);
      if (R.worst > 1e-6) errors.push(`the wind swung round at once: ${R.where} jumps`);
    }

    // ---- the drift follows the wind: downwind, faster in a stronger wind, slower than the gusts
    let last = 0;
    for (const w of [0.55, 0.85, 1.2, 1.45]) {
      const a = 0.9 + w, S = F.freshFoam();
      F.stepFoam(S, Math.sin(a), Math.cos(a), w, 0); // (the first wind is taken as it is)
      const p0 = [...F.foamPlace(S, 30, -12)], g0 = [...F.foamPlace(S, 30, -12, true)];
      for (let i = 0; i < 600; i++) F.stepFoam(S, Math.sin(a), Math.cos(a), w, 1 / 60);
      const p1 = F.foamPlace(S, 30, -12), dx = p1[0] - p0[0], dz = p1[1] - p0[1], v = Math.hypot(dx, dz) / 10;
      const g1 = F.foamPlace(S, 30, -12, true, [0, 0]), gv = Math.hypot(g1[0] - g0[0], g1[1] - g0[1]) / 10;
      if (Math.abs(v - F.foamSpeed(w)) > 1e-6 || (dx * Math.sin(a) + dz * Math.cos(a)) / (v * 10) < 0.999999) errors.push(`a wind of ${w}: the foam should drift straight downwind at ${F.foamSpeed(w).toFixed(2)} m/s, not ${v.toFixed(2)}`);
      if (!(v > last)) errors.push(`a wind of ${w}: the foam should drift faster than in a lighter wind`);
      if (!(gv > v * 2) || Math.abs(gv - v * C.gusts) > 1e-6) errors.push(`a wind of ${w}: the gust bands should run ${C.gusts} times as fast as the foam (${gv.toFixed(2)} against ${v.toFixed(2)} m/s)`);
      last = v;
    }
    // the frame comes round to the wind's line in the end, and no faster than its limit
    {
      const S = F.freshFoam();
      F.stepFoam(S, 1, 0, 1, 0);
      let fastest = 0;
      for (let i = 0; i < 60 * 600; i++) { const b = S.angle; F.stepFoam(S, Math.cos(1.2), Math.sin(1.2), 1, 1 / 60); fastest = Math.max(fastest, Math.abs(S.angle - b) * 60); }
      if (Math.abs(S.angle - 1.2) > 0.01) errors.push(`ten minutes after the wind turned, the foam's frame should lie along it (${S.angle.toFixed(3)}, not 1.200)`);
      if (fastest > C.turn + 1e-9) errors.push(`the foam's frame turned at ${fastest.toFixed(4)} rad/s, over SEA_FOAM.turn`);
      // half way round is the same lace: it doesn't turn at all
      F.stepFoam(S, -Math.cos(1.2), -Math.sin(1.2), 1, 1);
      if (Math.abs(S.angle - 1.2) > 0.01) errors.push('a wind blowing the other way along the same line should not turn the frame');
    }

    // ---- no jumps: nothing in the foam reads the waves' wrapped clock, and the caps' count of crests runs on unbroken
    const foamFrag = world.match(/const foamFrag = \/\* glsl \*\/ `([\s\S]*?)`;/)?.[1];
    if (!foamFrag) errors.push("world.js: the surf's shader (foamFrag) has gone (update this check)");
    for (const [name, text] of [['FOAM_GLSL', F.FOAM_GLSL], ['FOAM_RULES_GLSL', F.FOAM_RULES_GLSL], ["the surf's shader (world.js, foamFrag)", foamFrag || '']]) if (/\buTime\b/.test(text)) errors.push(`${name} reads uTime, the waves' clock, which wraps once an hour`);
    if (!/seaFoam\(/.test(ocean) || /uWindDir/.test(ocean.replace(/c\.uWindDir/g, '')) || !/foamFrame\(p\) \+ uGustDrift/.test(ocean)) errors.push("ocean.js should draw its foam with seaFoam() and its gusts in the foam's frame (foamFrame(p) + uGustDrift), with no wind space of its own");
    if (!/ocean\.setWind\([^;]*, dt\);/.test(source[join(SRC, 'game.js')]) || !/ocean\.setWind\([^;]*, dt\);/.test(source[join(SRC, 'gallery', 'main.js')])) errors.push("game.js and gallery/main.js should hand ocean.setWind the frame's dt (the foam drifts by it)");
    const cyc = {}, cyc2 = {};
    const wraps = [3600]; // the waves' clock…
    for (const i of F.CAP_WAVES) wraps.push((WAVES[i].phase + WAVE_TURNS * TAU) / WAVES[i].omega, (WAVES[i].phase + 2 * WAVE_TURNS * TAU) / WAVES[i].omega); // …and each count of crests, twice
    for (const i of F.CAP_WAVES) {
      const period = TAU / WAVES[i].omega;
      for (const t of [12, 777.7, ...wraps]) for (let k = 0; k < 400; k++) {
        const along = (k - 200) * 37.3, e = 1e-4;
        updateWaves(t - e, 1, 0); F.capCycle(i, along, cyc);
        updateWaves(t + e, 1, 0); F.capCycle(i, along, cyc2);
        const step = ((cyc2.n - cyc.n + WAVE_TURNS) % WAVE_TURNS) + cyc2.part - cyc.part; // crests gone by, in all
        if (Math.abs(step - (2 * e) / period) > 1e-6) { errors.push(`wave ${i}, ${along} m along, at ${t.toFixed(1)} s: a cap's clock jumps (${cyc.n} + ${cyc.part.toFixed(4)} → ${cyc2.n} + ${cyc2.part.toFixed(4)})`); break; }
      }
      if (!(F.CAP_LIFE < period)) errors.push(`wave ${i}: a cap and its lace last ${F.CAP_LIFE} s, but its cell draws again every ${period.toFixed(2)} s`);
      const runs = (TAU / WAVES[i].k / period) * C.cap.white;
      if (!(runs + 2 * C.cap.thick[1] * C.cap.grow + 1 < C.cap.along)) errors.push(`wave ${i}: a cap rides ${runs.toFixed(1)} m, which doesn't fit a cell ${C.cap.along} m long`);
      if (WAVES[i].swell) errors.push(`CAP_WAVES: wave ${i} is a storm swell, which isn't always there`);
    }
    if (!(C.cap.grow >= 1 && C.cap.wide[1] * C.cap.grow + 0.8 <= C.cap.across)) errors.push(`a cap ${C.cap.wide[1] * C.cap.grow} m across doesn't fit a cell ${C.cap.across} m wide`);
    updateWaves(12, 1, 0.6);

    // ---- foam where it breaks
    const state = (w, rough = 0) => F.foamState(w, rough);
    const [fog, clear, breezy, storm] = [0.55, 0.85, 1.2, 1.45].map((w) => state(w));
    for (let s = 0; s <= 1.0001; s += 0.05) {
      const edge = F.foamLace(1, s), beyond = F.foamLace(1.5, s);
      if (s <= C.lace.openFrom && edge !== 0) errors.push(`sea state ${s.toFixed(2)}: there is lace (${edge.toFixed(3)}) at the shelf's edge, short of a gale`);
      if (Math.abs(F.foamLace(0.999, s) - edge) > 0.01 || beyond !== edge) errors.push(`sea state ${s.toFixed(2)}: the lace steps at the shelf's edge`);
      if (!(F.foamLace(0, s) >= C.lace.surfCalm)) errors.push(`sea state ${s.toFixed(2)}: the surf has gone (${F.foamLace(0, s).toFixed(3)})`);
      for (let o = 0.02; o <= 1; o += 0.02) if (F.foamLace(o, s) > F.foamLace(o - 0.02, s) + 1e-9) { errors.push(`sea state ${s.toFixed(2)}: more lace ${Math.round(o * 100)}% of the way out over the shelf than nearer the shore`); break; }
      if (F.foamLace(0.3, s, 1) > F.foamLace(0.3, s, 0)) errors.push(`sea state ${s.toFixed(2)}: home waters have more lace than plain sea`);
    }
    if (!(F.foamLace(0.4, storm) > F.foamLace(0.4, breezy) && F.foamLace(0.4, breezy) > F.foamLace(0.4, clear) && F.foamLace(0.4, clear) >= F.foamLace(0.4, fog))) errors.push('over the shelf there should be more lace in a storm than in a breeze, in a breeze than on a clear day, and least in fog');
    if (F.foamLace(1, breezy) !== 0 || !(F.foamLace(1, storm) > 0)) errors.push('the open sea should have lace in a storm and none in a fresh breeze');
    if (F.foamCover(state(C.light)) !== 0 || F.foamCover(fog) !== 0) errors.push('there are whitecaps at or below a light wind');
    let cover = 0;
    for (let w = C.light + 0.05; w <= C.gale + 1e-9; w += 0.05) { const c = F.foamCover(state(w)); if (!(c > cover)) errors.push(`a wind of ${w.toFixed(2)}: no more whitecaps than in a lighter wind`); cover = c; }
    if (!(F.foamCover(clear) > 0 && F.foamCover(clear) < 0.1 && F.foamCover(breezy) > 0.3 && Math.abs(F.foamCover(storm) - C.cover) < 1e-9)) errors.push(`whitecaps by the weather: a few on a clear day (${F.foamCover(clear).toFixed(3)}), many in a breeze (${F.foamCover(breezy).toFixed(2)}), most crests in a storm (${F.foamCover(storm).toFixed(2)})`);
    for (const Z of SEA_ZONES.filter((R) => R.severity)) {
      const s = state(0.85, Z.severity / 3); // (the shader's look.y at a zone's worst: its severity in thirds)
      if (!(F.foamCover(s) >= F.foamCover(Z.severity >= 2 ? storm : breezy) - 1e-9)) errors.push(`${Z.id}: under a clear sky its worst water should have ${Z.severity >= 2 ? "a storm's" : "a fresh breeze's"} whitecaps (${F.foamCover(s).toFixed(2)})`);
    }

    // ---- breaking crests: none until the wind is strong (no sea stands 3.4 times its height), more of the
    // crests the stronger it blows, a gale's at `top`, fewer in home waters
    {
      const B = C.breaker;
      if (!(F.foamBreak(B.from) > 4 && F.foamBreak(fog) > 4 && F.foamBreak(clear) > 4)) errors.push('crests break along their length in a light wind');
      let top = Infinity;
      for (let s = B.from + 0.1; s <= 1 + 1e-9; s += 0.05) { const t = F.foamBreak(s); if (!(t < top)) errors.push(`sea state ${s.toFixed(2)}: no more of the crests break than in a lighter wind`); top = t; }
      if (Math.abs(F.foamBreak(1) - B.top[1]) > 1e-9 || !(F.foamBreak(breezy) < 4 && F.foamBreak(breezy) > F.foamBreak(storm) + 0.2)) errors.push(`breaking crests by the weather: a few in a fresh breeze (${F.foamBreak(breezy).toFixed(2)}), a gale's at ${B.top[1]} (${F.foamBreak(storm).toFixed(2)})`);
      if (!(F.foamBreak(1, 1) > F.foamBreak(1, 0))) errors.push('home waters break as much along their crests as the open sea');
      if (!(B.ago > 0 && B.ago < 2 && B.line > 0 && B.trail > B.line)) errors.push('SEA_FOAM.breaker: the line is where the sea has fallen by up to `line` in `ago` s (under 2), its lace out to `trail`, which is more');
    }
    // ---- the shader's rules are these: each function of FOAM_RULES_GLSL is run as written and compared
    const glslFn = (name) => {
      const m = F.FOAM_RULES_GLSL.match(new RegExp(`float ${name}\\(([^)]*)\\) \\{([\\s\\S]*?)\\n\\}`));
      if (!m) { errors.push(`FOAM_RULES_GLSL has no ${name}()`); return null; }
      const args = m[1].split(',').map((a) => a.trim().replace(/^float /, ''));
      const lib = 'const { max, min, pow } = Math; const clamp = (v, a, b) => min(b, max(a, v)); const mix = (a, b, t) => a + (b - a) * t; const smoothstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };';
      return new Function(...args, `${lib}${m[2].replace(/\bfloat /g, 'let ')}`);
    };
    const gState = glslFn('foamState'), gLace = glslFn('foamLace'), gCover = glslFn('foamCover'), gBreak = glslFn('foamBreak');
    if (gState && gLace && gCover && gBreak) {
      let off = 0;
      for (let w = 0.3; w <= 1.8; w += 0.05) for (const r of [0, 0.2, 0.34, 0.67, 1]) off = Math.max(off, Math.abs(gState(w, r) - F.foamState(w, r)));
      for (let s = 0; s <= 1; s += 0.04) { off = Math.max(off, Math.abs(gCover(s) - F.foamCover(s)), Math.abs(gBreak(s, 0) - F.foamBreak(s, 0)), Math.abs(gBreak(s, 1) - F.foamBreak(s, 1))); for (let o = 0; o <= 1.2; o += 0.03) for (const h of [0, 0.5, 1]) off = Math.max(off, Math.abs(gLace(o, s, h) - F.foamLace(o, s, h))); }
      if (off > 1e-5) errors.push(`the shader's foam rules differ from sea-foam.js's by ${off.toFixed(5)}`);
    }
    const f6 = (v) => v.toFixed(6);
    WAVES.forEach((W, i) => { if (!F.WAVE_AGO_GLSL.includes(`vec2(${f6(W.dx * W.k)}, ${f6(W.dz * W.k)})) + uWavePhase[${i}] + ${f6(W.omega)} * ago`)) errors.push(`WAVE_AGO_GLSL: wave ${i} is not waves.js's`); });
    for (const i of F.CAP_WAVES) if (!F.FOAM_GLSL.includes(`vec4(${f6(WAVES[i].dx)}, ${f6(WAVES[i].dz)}, ${f6(WAVES[i].k)}, ${f6(TAU / WAVES[i].omega)}), uWavePhase[${i}], uWaveTurn[${i}]`)) errors.push(`FOAM_GLSL: the caps don't keep time by wave ${i} as waves.js has it`);
    if (!F.FOAM_GLSL.includes(`uFoamWind.xy * (${f6(C.drift)} * uFoamWind.z * age)`)) errors.push("FOAM_GLSL: a cap's cell should drift at SEA_FOAM.drift");
    return { errors, note: `${places.length * 2 + 2} seas with the wind turning, ${WAVES.length} waves` };
  },

  // Sable's rematches at sea (race-course.js): from every port in the game's own world, before the mountain
  // wakes and after, every kind of sea race finds its course under any wind, day after day. The start is in
  // water a race may use, and the course stays off land, rocks, rough water and home waters all the way.
  async rematch() {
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
  },

  // Rough water's hazards (rogue.js; the ridge is in waves.js): the rogue wave is the
  // same on the CPU as in the shaders, comes when and from where it should, always
  // reaches the boat, and costs a share of the hull by how it was met; the steady wear
  // goes by the metre; the growlers lie only in the Reach, clear of its calm pocket;
  // fog gathers there; and on paper one crossing of the Reach costs each of the plan's
  // three boats about what the plan asks (the real table is measured in the game, by
  // tidewake.debug.cross).
  async rogue() {
    const errors = [];
    const { ROGUE, ROUGH, GROWLERS, UPGRADES } = await load('config.js');
    const Wv = await load('waves.js');
    const R = await load('rogue.js');
    const Z = await load('sea-zones.js');
    const { SEAS } = await load('story-text.js');
    const { mulberry32 } = await load('util.js');
    const expect = (ok, what) => { if (!ok) errors.push(what); };
    const rng = mulberry32(930);
    const reach = Z.SEA_ZONES.find((r) => r.id === 'reach'), rip = Z.SEA_ZONES.find((r) => r.id === 'rip');
    const worst = [reach.x + (reach.inner + reach.outer) / 2, reach.z];

    // ---- the ridge: the shader's lines, read back and run by hand, against the CPU
    const G = Wv.WAVE_GLSL, num = '(-?[\\d.]+)';
    const widths = G.match(new RegExp(`float w = a > 0\\.0 \\? ${num} : ${num};`));
    const taper = G.match(new RegExp(`float h = uRogueH \\* exp\\(-a \\* a / \\(w \\* w\\)\\) \\* \\(1\\.0 - smoothstep\\(${num}, ${num}, abs\\(b\\)\\)\\);`));
    const framed = G.includes('if (uRogueH <= 0.0) return vec3(0.0);') && G.includes('vec2 q = p + uSeaOrigin - uRogue.xy;')
      && G.includes('float a = dot(q, uRogue.zw); float b = dot(q, vec2(-uRogue.w, uRogue.z));') && G.includes('+ hs * swellAt(k) + rogueWave(p).x;');
    let compared = 0;
    if (!widths || !taper || !framed) errors.push('WAVE_GLSL: the rogue wave is not written as this check reads it (rogueWave, added in waveHeightK)');
    else {
      const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
      const gpu = (px, pz) => {
        const u = Wv.waveUniforms, r = u.uRogue.value, o = u.uSeaOrigin.value;
        if (u.uRogueH.value <= 0) return 0;
        const qx = px + o[0] - r[0], qz = pz + o[1] - r[1];
        const a = qx * r[2] + qz * r[3], b = qx * -r[3] + qz * r[2], w = a > 0 ? +widths[1] : +widths[2];
        return u.uRogueH.value * Math.exp((-a * a) / (w * w)) * (1 - sstep(+taper[1], +taper[2], Math.abs(b)));
      };
      Wv.updateWaves(7, 0.35, 0);
      shader: for (const [ox, oz] of [[0, 0], worst, [3100, -420]]) {
        for (let k = 0; k < 6; k++) {
          const ang = rng() * 6.283, cx = ox + (rng() - 0.5) * 80, cz = oz + (rng() - 0.5) * 80, tall = 1 + rng() * 7;
          Wv.setSeaOrigin(ox, oz);
          for (let i = 0; i < 300; i++) {
            const x = (rng() - 0.5) * 320, z = (rng() - 0.5) * 320;
            Wv.setRogueWave();
            const flat = Wv.waveHeight(x, z);
            Wv.setRogueWave(cx, cz, Math.cos(ang), Math.sin(ang), tall);
            const cpu = Wv.waveHeight(x, z) - flat, g = gpu(x, z);
            compared++;
            if (Math.abs(cpu - g) > 1e-6 || Math.abs(cpu - Wv.rogueHeight(x + ox, z + oz)) > 1e-9) { errors.push(`the rogue wave: the shader and the CPU disagree at ${x.toFixed(0)}, ${z.toFixed(0)} (${g.toFixed(4)} and ${cpu.toFixed(4)})`); break shader; }
          }
        }
      }
      Wv.setRogueWave(40, 0, 1, 0, ROGUE.height);
      Wv.setSeaOrigin(0, 0);
      expect(Math.abs(Wv.rogueHeight(40, 0) - ROGUE.height) < 1e-9 && Wv.rogueHeight(40 + ROGUE.front, 0) < Wv.rogueHeight(40 - ROGUE.front, 0), 'the ridge should be full height on its crest line, and steeper in front than behind');
      expect(Wv.rogueHeight(40, ROGUE.reach[0] - 1) === ROGUE.height && Wv.rogueHeight(40, ROGUE.reach[1] + 1) === 0, 'the ridge should be full height along its crest to ROGUE.reach[0], and gone by ROGUE.reach[1]');
      Wv.setRogueWave();
      expect(Wv.rogueHeight(40, 0) === 0 && Wv.waveUniforms.uRogueH.value === 0, 'setRogueWave() with nothing should leave no wave');
    }
    const ocean = source[join(SRC, 'ocean.js')];
    for (const need of ['vec3 rogue = rogueWave(p);', 'if (rogue.x > 0.0)', 'rogueDark']) if (!ocean.includes(need)) errors.push(`ocean.js no longer has ${need} (the rogue wave's look)`);

    // ---- when they come
    for (let i = 0; i < 300; i++) {
      for (const sev of [1, 2, 3]) {
        const t = R.rogueGap(sev, rng), first = R.rogueGap(sev, rng, true);
        const k = ROGUE.every[sev][0] / ROGUE.every[3][0]; // a gentler zone's first wave waits as much longer as its waves are rarer
        expect(t >= ROGUE.every[sev][0] && t <= ROGUE.every[sev][1] && first >= ROGUE.first[0] * k && first <= ROGUE.first[1] * k && first < ROGUE.every[sev][0], `severity ${sev}: a gap of ${t.toFixed(0)} s (first ${first.toFixed(0)} s) is outside ROGUE.every and ROGUE.first`);
      }
      if (errors.length > 10) break;
    }
    expect(R.rogueGap(0, rng) === Infinity && R.rogueGap(0, rng, true) === Infinity, 'plain sea should have no rogue waves');
    expect(ROGUE.every[3][0] === 20 && ROGUE.every[3][1] === 40, 'the Reach should have a rogue wave every 20-40 s (the plan)');
    expect(ROGUE.every[2][0] >= ROGUE.every[3][1] && ROGUE.every[1][0] >= ROGUE.every[2][1] && ROGUE.size[1] < ROGUE.size[2] && ROGUE.size[2] < ROGUE.size[3], 'rogue waves should be rarer and smaller at lower severity');
    expect(ROGUE.first[1] < ROGUE.every[3][0] && ROGUE.rise <= ROGUE.warn && ROGUE.rise >= 3.5 && ROGUE.rise <= 4.5, 'the first wave should come sooner than the rest, and a wave should take about 4 s to rise, no longer than its warning');

    // ---- where from, and that it arrives: boats of every speed, sailing on, running before it, and running along it
    const stb = (h) => [-Math.cos(h), Math.sin(h)]; // starboard, as boat.js has it
    for (let i = 0; i < 400 && errors.length < 10; i++) {
      const h = rng() * 6.283, v = rng() * 30, start = { x: (rng() - 0.5) * 9000, z: (rng() - 0.5) * 9000, heading: h, vx: Math.sin(h) * v, vz: Math.cos(h) * v };
      const W = R.launchRogue(start, rng, 3);
      const off = Math.abs(W.rel), [sx, sz] = stb(h);
      expect(off >= ROGUE.off[0] && off <= ROGUE.off[1], `a wave launched ${off.toFixed(2)} rad off the bow: outside ROGUE.off`);
      expect(Math.sign(-W.dx * sx - W.dz * sz) === Math.sign(W.rel) && W.side.startsWith(W.rel > 0 ? 'starboard' : 'port'), 'a wave from a positive bearing should come from starboard, and be called so');
      expect(Math.abs(Math.hypot(W.dx, W.dz) - 1) < 1e-9 && W.full === ROGUE.height && W.h === 0, 'a new wave should have a unit direction, the full height to grow to, and no height yet');
      // three ways to sail once it is called
      const ways = { on: [start.vx, start.vz], 'before it': [W.dx * 30, W.dz * 30], 'along it': [-W.dz * 30, W.dx * 30] };
      for (const [way, [vx, vz]] of Object.entries(ways)) {
        const w = { ...W }, b = { x: start.x, z: start.z, vx, vz };
        let t = 0, struck = false;
        while (!w.done && t < 40) { b.x += vx / 60; b.z += vz / 60; t += 1 / 60; if (R.stepRogue(w, 1 / 60, b)) { struck = t; break; } }
        if (!struck) errors.push(`a boat sailing ${way} at ${Math.hypot(vx, vz).toFixed(0)} m/s was never reached by its wave`);
        else if (way === 'on' && Math.abs(struck - ROGUE.warn) > 0.15) errors.push(`a boat sailing on was reached after ${struck.toFixed(2)} s, not the ${ROGUE.warn} s of warning`);
        else if (struck < ROGUE.rise * 0.75 || w.hitK < 0.8 || struck > ROGUE.warn * 5) errors.push(`a boat sailing ${way} was struck after ${struck.toFixed(1)} s, ${w.hitK.toFixed(2)} squarely: it should have fair warning and be caught under the crest`);
      }
    }
    // it runs out afterwards, and is never left standing
    const still = { x: 0, z: 0, heading: 0, vx: 0, vz: 0 }, gone = R.launchRogue(still, rng, 3, 0.8);
    let life = 0, strikes = 0, top = 0;
    while (!gone.done && life < 60) { strikes += R.stepRogue(gone, 1 / 60, still) ? 1 : 0; top = Math.max(top, gone.h); life += 1 / 60; expect(gone.h >= 0, 'a wave below the sea'); }
    expect(gone.done && gone.h === 0 && strikes === 1 && Math.abs(top - ROGUE.height) < 0.01 && Math.abs(life - ROGUE.warn - ROGUE.fade) < 0.2, `a wave should rise, strike once and be gone ${ROGUE.fade} s later (${life.toFixed(1)} s, ${strikes} strikes, ${top.toFixed(1)} m)`);
    expect(R.launchRogue(still, rng, 1).full < R.launchRogue(still, rng, 3).full, 'a gentler zone should have smaller waves');
    // the words: one for every way it can lie, and the right hand
    for (let rel = -3.14; rel <= 3.14; rel += 0.02) {
      const key = R.bearingKey(rel), text = SEAS.wave?.[key];
      if (!text || (/port|starboard/.test(key) && !text.includes(rel < 0 ? 'port' : 'starboard')) || (rel < 0 ? text.includes('▶') : text.includes('◀'))) { errors.push(`SEAS.wave.${key} is missing or names the wrong side`); break; }
    }
    expect(R.bearingKey(0.2) === 'ahead' && R.bearingKey(-0.2) === 'ahead' && R.bearingKey(0.8) === 'starboardBow' && R.bearingKey(-1.6) === 'portBeam' && R.bearingKey(2.4) === 'starboardQuarter' && R.bearingKey(3) === 'astern', 'bearingKey names the bearings wrongly');
    for (const key of ['waveOver', 'waveBeam', 'waveSail']) expect(SEAS[key], `SEAS.${key} is missing (story-text.js)`);

    // ---- what a strike costs: a share of the hull, by how it was met
    const wave = (rel) => { const w = R.launchRogue({ x: 0, z: 0, heading: 0, vx: 0, vz: 0 }, rng, 3, rel); w.hitK = 1; return w; };
    const toll = (rel, sail, keel = 0) => R.rogueToll(wave(rel), 0, sail, keel);
    const little = toll(0, 1).share, lot = toll(Math.PI / 2, 2).share;
    expect(Math.abs(little - ROGUE.share) < 1e-12 && little <= 0.03, `met bow-on with reefed sails a wave should cost a little: ${(little * 100).toFixed(1)}% of the hull`);
    expect(Math.abs(lot - ROGUE.share * ROGUE.beam * ROGUE.sail[2]) < 1e-12 && lot >= 0.25 && lot < 0.6, `taken side-on under full sail it should cost a lot, but not a whole hull: ${(lot * 100).toFixed(1)}%`);
    expect(toll(Math.PI / 2, 1).share >= little * 3 && toll(0, 2).share >= little * 3, 'side-on, or under full sail, should each cost several times as much as bow-on and reefed');
    for (const sail of [0, 1, 2]) {
      expect(toll(0, sail).share < toll(Math.PI, sail).share && toll(Math.PI, sail).share < toll(Math.PI / 2, sail).share, `sail ${sail}: bow-on should be cheapest, then stern-on, then side-on`);
      expect(toll(0.25, sail).share === toll(0, sail).share && toll(1.2, sail).share === toll(Math.PI / 2, sail).share, `sail ${sail}: within 15° of the bow should count as bow-on, and past 60° as side-on`);
    }
    for (const rel of [0, 0.7, 1.57]) expect(toll(rel, 0).share < toll(rel, 1).share && toll(rel, 1).share < toll(rel, 2).share, 'more sail should cost more');
    const keels = UPGRADES.find((u) => u.key === 'keel').tiers.map((t) => t.value), hulls = UPGRADES.find((u) => u.key === 'hull').tiers.map((t) => t.value);
    const bestKeel = keels[keels.length - 1];
    expect(Math.abs(toll(1.57, 2, bestKeel).share / lot - (1 - bestKeel * ROUGH.keel)) < 1e-12 && ROUGH.keel >= 0.5 && 1 - bestKeel * ROUGH.keel >= 0.4, `the best keel should take off 1 - keel × ROUGH.keel, and leave at least 40% (it leaves ${((1 - bestKeel * ROUGH.keel) * 100).toFixed(0)}%)`);
    expect(toll(0, 1).shove === 0 && Math.abs(toll(1.57, 2).shove - ROGUE.shove) < 1e-9 && toll(1.57, 1).shove < ROGUE.shove, 'only a wave taken on the side should shove the boat, hardest under full sail');
    expect(toll(-1.57, 2).from === 1 && toll(1.57, 2).from === -1, 'a wave from port should say so (from = 1): the camera lurches away from it');
    const glancing = wave(1.57); glancing.hitK = 0.5;
    expect(Math.abs(R.rogueToll(glancing, 0, 2, 0).share - lot / 2) < 1e-12, "a wave's cost should follow how squarely it struck");
    const small = R.launchRogue(still, rng, 1, 1.57); small.hitK = 1;
    expect(Math.abs(R.rogueToll(small, 0, 2, 0).share - lot * ROGUE.size[1]) < 1e-12, "a smaller wave should cost by its size");
    // its own random stream, and the storm's rule left alone
    const run = source[join(SRC, 'rough-water.js')], rules = source[join(SRC, 'rogue.js')], game = source[join(SRC, 'game.js')];
    expect(/this\.rng = mulberry32\(/.test(run) && !/world\.rng|\brng\(\)\s*[,;)]/.test(run.replace(/this\.rng\(\)/g, '')) && !/Math\.random|world/.test(bare(rules)), 'rogue waves must draw from a random stream of their own, never the world\'s or Math.random');
    expect(/T\.share \* b\.maxHealth/.test(run), 'rough-water.js should cost a wave as a share of the hull (T.share * b.maxHealth)');
    expect(game.includes("this.damage(storm * (0.15 + 1.4 * sf * sf) * (1 - up.keel) * dt, 'storm');") && game.includes("this.damage((0.8 + 2.2 * sail) * k * (1 - this.upv.keel), 'storm');"), 'a storm and its bow slams should cost what they did (game.js): resisted by 1 - keel');
    expect(game.includes('rogue: SEAS.waveBeam, rogueSail: SEAS.waveSail') && game.includes('this.rough.warn'), 'game.js should show the wave\'s warning and tell its strikes');
    const debug = source[join(SRC, 'debug.js')];
    expect(debug.includes('  rogue(from?') && debug.includes('  cross({'), 'debug.help() should list rogue() and cross()');

    // ---- the steady wear: by the metre sailed, a share of the hull
    const seaAtWorst = Z.seaAt(...worst);
    expect(Z.roughWear(Z.seaAt(2400, 300), 2, 0) === 0 && Z.roughWear(Z.seaAt(0, 0), 2, 0) === 0, 'plain sea and home waters should not wear the hull');
    expect(Math.abs(Z.roughWear(seaAtWorst, 0, 0) * 1000 - ROUGH.wear[3]) < 1e-12, 'bare poles in the worst of the Reach should cost ROUGH.wear[3] of the hull a kilometre');
    expect(Z.roughWear(seaAtWorst, 0, 0) < Z.roughWear(seaAtWorst, 1, 0) && Z.roughWear(seaAtWorst, 1, 0) < Z.roughWear(seaAtWorst, 2, 0), 'more sail should wear the hull faster');
    expect(Math.abs(Z.roughWear(seaAtWorst, 1, bestKeel) / Z.roughWear(seaAtWorst, 1, 0) - (1 - bestKeel * ROUGH.keel)) < 1e-12, 'the keel should count against the wear as it does against a wave');
    expect(game.includes('roughWear(this.sea, boat.sailLevel, up.keel) * metres * boat.maxHealth') && game.includes('ROUGH.drift * dt'), 'game.js should take the wear by the metre sailed and as a share of the hull, with a stopped boat counted as drifting');
    // one crossing on paper: straight in through the worst, 1 m at a time
    const paper = (zone, sail, keel) => { let lost = 0; for (let d = zone.outer + zone.fade; d > zone.inner - (zone.fadeIn ?? zone.fade); d--) lost += Z.roughWear(Z.seaAt(zone.x + d, zone.z), sail, keel); return lost * 100; };
    const boats = { 'the starting boat': [0, 0], 'hull 3 and keel 2': [3, 2], 'the best boat': [hulls.length - 1, keels.length - 1] };
    const told = [];
    const bands = { 'the starting boat': [[22, 34], [100, 999]], 'hull 3 and keel 2': [[15, 27], [60, 80]], 'the best boat': [[9, 15], [35, 50]] };
    for (const [name, [, keelTier]] of Object.entries(boats)) {
      const keel = keels[keelTier], reefed = paper(reach, 1, keel), full = paper(reach, 2, keel);
      // sailed well: the wear alone (bow-on waves add a few points, and bow slams on a boat with no keel);
      // sailed badly: the wear and one wave taken side-on under full sail
      const badly = full + toll(1.57, 2, keel).share * 100 + (keelTier === 0 ? 6 : 0);
      const [[w0, w1], [b0, b1]] = bands[name];
      if (!(reefed >= w0 && reefed <= w1)) errors.push(`${name}, reefed: the wear of one crossing of the Reach is ${reefed.toFixed(1)}% of the hull, outside ${w0}-${w1}% (the plan's targets, less what waves and slams add)`);
      if (!(badly >= b0 && badly <= b1)) errors.push(`${name}, full sail and one wave side-on: ${badly.toFixed(1)}% of the hull, outside ${b0}-${b1 === 999 ? 'wrecked' : b1 + '%'}`);
      told.push(`${name} ${reefed.toFixed(0)}% reefed, ${Math.min(badly, 100).toFixed(0)}% careless`);
    }
    expect(paper(rip, 1, 0) < paper(reach, 1, 0) * 0.7, 'the Rip should wear the hull less than the Reach');
    for (const hull of hulls) expect(Math.abs((toll(1.57, 2).share * hull) / hull - lot) < 1e-12, 'a wave should take the same share of every hull');

    // ---- the growlers: only in their zone, clear of its calm pocket, and not too many to draw
    const zoneOf = Z.SEA_ZONES.find((r) => r.id === GROWLERS.zone);
    if (!zoneOf || zoneOf.id !== 'reach') errors.push('the growlers should drift in the Frostspire Reach');
    else {
      const all = R.growlersNear(zoneOf.x, zoneOf.z, zoneOf.outer + zoneOf.fade + 200), sea = {}, P = {};
      const pocket = zoneOf.inner - (zoneOf.fadeIn ?? zoneOf.fade);
      expect(all.length > 400, `only ${all.length} growlers in the whole Reach`);
      for (const Gr of all) {
        Z.seaAt(Gr.x, Gr.z, sea);
        const d = Math.hypot(Gr.x - zoneOf.x, Gr.z - zoneOf.z);
        if (sea.roughZone !== 'reach' || sea.rough < GROWLERS.from || d - Gr.drift - Gr.r < pocket) { errors.push(`a growler at ${Gr.x.toFixed(0)}, ${Gr.z.toFixed(0)} is outside the Reach's rough water or in its calm pocket`); break; }
        if (Gr.r < GROWLERS.r[0] || Gr.r > GROWLERS.r[1] || Gr.drift > GROWLERS.drift) { errors.push('a growler is the wrong size, or wanders too far'); break; }
        for (const t of [0, 37, 911]) { R.growlerAt(Gr, t, P); if (Math.hypot(P.x - Gr.x, P.z - Gr.z) > Gr.drift * 1.4143) { errors.push('a growler strays from its place'); break; } }
      }
      expect(JSON.stringify(R.growlersNear(...worst, 300).map((g) => g.id).sort()) === JSON.stringify(R.growlersNear(...worst, 300).map((g) => g.id).sort()), 'the ice should lie in the same places every time');
      const maxIce = Number(run.match(/const MAX_ICE = (\d+);/)?.[1]);
      let most = 0;
      for (let a = 0; a < 24; a++) for (const d of [700, 900, 1100, 1300]) most = Math.max(most, R.growlersNear(zoneOf.x + Math.cos(a * 0.26) * d, zoneOf.z + Math.sin(a * 0.26) * d).length);
      expect(most <= maxIce && most >= 20, `${most} growlers within sight at the thickest: rough-water.js draws up to ${maxIce}, and there should be an ice field to see`);
      // thick enough to matter, thin enough to steer through: about one in the way every 150 m of a careless straight line
      const per = (R.growlersNear(...worst, 250).length / (Math.PI * 250 * 250)) * 1e6;
      expect(per > 60 && per < 220, `${per.toFixed(0)} growlers a square kilometre in the worst of the Reach (expected 60-220)`);
      for (const [x, z, where] of [[0, 0, 'Port Haven'], [rip.x + 900, rip.z, 'the Cinder Rip'], [2400, 300, 'the coast'], [zoneOf.x, zoneOf.z, 'Frostspire itself']]) expect(R.growlersNear(x, z, 400).length === 0, `growlers off ${where}`);
      expect(/chunkGeometry\(\)/.test(run) && /export function chunkGeometry/.test(source[join(SRC, 'sea-wonders.js')]) && /bump\(P\.x, P\.z, G\.r \* 0\.95, 'ice'\)/.test(run) && /clearOfShore/.test(run), "rough-water.js should draw the growlers with the iceberg's loose ice, strike them through the director's bump(), and keep them off the shores");
      told.push(`${all.length} growlers, at most ${most} in sight`);
    }

    // ---- fog gathers in the Reach: out to its edge and in to the island, and nowhere else
    const fog = Z.zoneWeather(...worst)?.fog;
    expect(fog > 1 && Z.zoneWeather(reach.x, reach.z)?.fog === fog && Z.zoneWeather(reach.x + reach.inner - 300, reach.z)?.fog === fog, 'fog should be likelier all through the Reach, its calm pocket and the island included');
    expect(Z.zoneWeather(reach.x + reach.outer + reach.fade, reach.z) === null && Z.zoneWeather(0, 0) === null && Z.zoneWeather(rip.x + 900, rip.z) === null, 'only the Reach should change the weather\'s odds');
    const draws = (more) => { let n = 0; for (let i = 0; i < 7000; i++) if (Z.pickByBand(['breezy', 'cloudy', 'fog', 'clear', 'breezy'], 'open', (i + 0.5) / 7000, more) === 'fog') n++; return n / 7000; };
    expect(Math.abs(draws(null) - 0.2) < 1e-3 && Math.abs(draws({ fog }) - fog / (4 + fog)) < 1e-3, 'after clear weather fog should come one time in five in the open sea, and by its weight in the Reach');
    expect(/pickByBand\(NEXT\[this\.type\], band, Math\.random\(\), more\)/.test(source[join(SRC, 'weather.js')]) && /zoneWeather\(boat\.pos\.x, boat\.pos\.z\)/.test(game), 'weather.js should weight the next weather by the zone the boat is in');
    return { errors, note: `the ridge on the shader and the CPU agree at ${compared} points; a wave costs ${(little * 100).toFixed(1)}% of the hull bow-on and reefed, ${(lot * 100).toFixed(0)}% side-on under full sail; one crossing of the Reach on paper: ${told.join('; ')}; fog × ${fog} in the Reach` };
  },

  // Still water ashore (still-water.js): the sea by every stepping stone, plank
  // and floe that stands in it on a level following a coast is still, so a hop
  // between islets or out to a lagoon's stack is never made over the swell. On
  // every coast island of the game's own world, landed from four sides (the
  // Islets and the Ring plans' above all), and on generated islands by every
  // coast plan. The still water fades out to the swell over metres, not at a
  // line, and the CPU (the rowboat) and the ocean's shaders read the same
  // numbers.
  async still(count = 6) {
    const errors = [];
    const { CALM, CALM_GLSL, calmK, stillWater, segDist } = await load('ashore/still-water.js');
    const { PLANS, planFor } = await load('ashore/plans.js');
    const { layoutLevel } = await load('ashore/modules.js');
    const { mulberry32 } = await load('util.js');
    const { ASHORE_BIOMES, SECRET_ISLANDS } = await load('config.js');
    // ---- the shaders: one copy of the sums, built from CALM, in both of the ocean's shaders; the rowboat asks calmK
    const g = CALM_GLSL.replace(/\s+/g, ' ');
    const num = (re) => Number(g.match(re)?.[1]);
    if (num(/smoothstep\(uCalm\.z, uCalm\.z \+ ([\d.]+),/) !== CALM.fade || num(/uStillR\[i\] \+ ([\d.]+),/) !== CALM.spread || num(/uStill\[(\d+)\]/) !== CALM.max || num(/i < (\d+);/) !== CALM.max) errors.push('still-water.js: CALM_GLSL does not read CALM as calmK does (its fade, its strips\' spread, how many)');
    if (!/k = min\(k, smoothstep\(uStillR\[i\], uStillR\[i\] \+ [\d.]+, stillSeg\(p, uStill\[i\]\)\)\)/.test(g)) errors.push('still-water.js: CALM_GLSL\'s strips are not written as this check reads them');
    const ocean = source[join(SRC, 'ocean.js')];
    if ((ocean.match(/\$\{CALM_GLSL\}/g) || []).length !== 2 || /uCalm\.z \+|uniform vec3 uCalm/.test(ocean) || !/waveHeightK\(wp\.xz, seaK\) \* calmK\(wp\.xz\)/.test(ocean) || !/float calm = calmK\(p\);/.test(ocean)) errors.push('ocean.js: both shaders should take the still water from CALM_GLSL (calmK), with no sums of their own');
    if (!/calmK\(calm, x, z\)/.test(source[join(SRC, 'ashore', 'rowboat.js')])) errors.push('rowboat.js: the rowboat should ride the still water by calmK');
    if (!/calm: T\.coast \? stillWater\(L\)/.test(source[join(SRC, 'ashore', 'levelgen.js')])) errors.push('levelgen.js: a coast level\'s calm should be stillWater(L)');
    // ---- one level: every piece standing in the sea still, round its foot as well as its middle; at most CALM.max strips;
    // and from every strip out to the open sea, no step steeper than a fade over CALM.spread metres allows
    let stones = 0, levels = 0, strips = 0, steep = 0;
    const byPlan = {};
    const hold = (L, what) => {
      const calm = stillWater(L), T = L.T;
      levels++;
      if (calm.rows > CALM.max) errors.push(`${what}: ${calm.rows} rows of stepping stones in the sea, still water for ${CALM.max}`);
      for (const p of L.pieces) {
        if (!(T.groundAt(p.cx, p.cz) < 0 || p.foot.some(([x, z]) => T.groundAt(x, z) < 0))) continue;
        stones++; byPlan[L.plan] = (byPlan[L.plan] || 0) + 1;
        const worst = Math.max(...[[p.cx, p.cz], ...p.foot].map(([x, z]) => calmK(calm, x, z)));
        if (worst > 1e-6) errors.push(`${what}: the ${p.kind} at ${p.cx.toFixed(1)}, ${p.cz.toFixed(1)} stands in ${(worst * 100).toFixed(0)}% of the swell`);
      }
      for (const s of calm.strips) {
        strips++;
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
    };
    // ---- every island of the game's own world that follows its coast, from four sides (as the plans check lands)
    const { world } = await realWorld();
    const secret = new Set(Object.values(SECRET_ISLANDS));
    const coastal = world.islands.filter((I) => !I.port && !I.isReef && !I.landmark && !I.wreck && !secret.has(I.name) && ASHORE_BIOMES.has(I.biome) && PLANS[planFor(I).plan]?.kinds);
    const seen = { islets: 0, ring: 0 };
    for (const I of coastal) {
      const home = Math.atan2(-I.z, -I.x), own = ((17 + ((I.id * 29) % 56)) * Math.PI) / 180;
      if (planFor(I).plan in seen) seen[planFor(I).plan]++;
      for (let k = 0; k < 4; k++) {
        const deg = k * 90 + (k ? (own * 180) / Math.PI : 0), L = await worldLayout(I, home + (deg * Math.PI) / 180);
        if (L.T?.coast) hold(L, `${I.name} (${L.plan}), landed ${deg.toFixed(0)}° round from the side facing home`);
      }
    }
    if (!seen.islets || !seen.ring) errors.push(`the world has ${seen.islets} Islets and ${seen.ring} Ring islands: is the filter right?`);
    const world0 = stones;
    // ---- generated islands by every plan that follows a coast
    for (const plan of Object.keys(PLANS)) for (const biome of ASHORE_BIOMES) {
      if (!PLANS[plan].kinds || !PLANS[plan].biomes.includes(biome)) continue;
      const rng = mulberry32(20261206);
      for (let i = 0; i < count; i++) {
        const a = rng() * Math.PI * 2, dist = 300 + rng() * 6500;
        const I = { id: i + 1, seed: Math.floor(rng() * 100000), x: Math.cos(a) * dist, z: Math.sin(a) * dist, r: 60 + rng() * 160, biome, landmark: null };
        const L = layoutLevel(I, { landingAngle: rng() * Math.PI * 2, plan });
        if (L.T?.coast) hold(L, `${plan}: ${biome} island seed ${I.seed}`);
      }
    }
    if (steep > 1.5 / CALM.spread + 0.01) errors.push(`the still water's edge is steeper than its fade: ${steep.toFixed(2)} of the swell in a metre (at most ${(1.5 / CALM.spread).toFixed(2)})`);
    if (!byPlan.islets || !byPlan.ring) errors.push(`no Islets or no Ring stepping stones in the sea to look at (${JSON.stringify(byPlan)})`);
    return { errors, note: `the water by every stepping stone in the sea is still: ${world0} in the world (on ${seen.islets} Islets and ${seen.ring} Ring islands from four sides) and ${stones - world0} on generated islands, ${Object.entries(byPlan).map(([p, n]) => `${n} ${p}`).join(', ')}; ${strips} strips on ${levels} levels, fading out at most ${steep.toFixed(2)} of the swell a metre` };
  },

  // How a boat rides the wave set (WAVE_DEFS in config.js): pitch and bow slams
  // by the same sums as boat/rig.js (animate) and game.js (checkBowSlam), at
  // 9 m/s on eight headings, in clear weather and in a storm (their `wave` and
  // `swell` from weather.js). A retuned sea should stay inside these limits, so
  // that sailing feels about the same and storms cost about as much hull.
  // Each is sailed twice: out in plain sea, far from any zone (sea-zones.js),
  // and across home waters from one side to the other, where the sea is calmer.
  // Then through the worst of each rough zone under a clear sky, where the
  // swell's floor should make a sea of its own, and the roughest in a storm.
  // No rogue wave is out in any of those, so they stay as they were; one is then
  // met in the Reach, bow-on and on the beam.
  async ride() {
    const errors = [];
    const { updateWaves, waveHeight, setSeaOrigin, setRogueWave, rogueHeight, waveUniforms } = await load('waves.js');
    const { SEA_ZONES, seaAt, swellAt } = await load('sea-zones.js');
    setRogueWave(); // none, for everything up to the rogue wave's own case
    const damp = (a, b, l, dt) => a + (b - a) * (1 - Math.exp(-l * dt));
    let origin = [1e5, 0], plain = true; // where on the map a run's (0, 0) is, and whether that is plain sea
    const sea = {};
    const place = (x, z, isPlain = false) => { origin = [x, z]; plain = isPlain; setSeaOrigin(x, z); };
    const sail = (wave, swell, heading, seconds, start = 0) => {
      const dt = 1 / 60, fx = Math.sin(heading), fz = Math.cos(heading);
      let x = -fx * start, z = -fz * start, t = 0, pitch = 0, last = 0, wait = 0, slams = 0, sum = 0, n = 0, crest = -Infinity;
      for (let i = 0; i < seconds * 60; i++) {
        t += dt;
        updateWaves(t * 0.6, wave, swell); // game.js runs the sea at 0.6 of real time
        x += fx * 9 * dt; z += fz * 9 * dt;
        const bow = waveHeight(x + fx * 3, z + fz * 3), stern = waveHeight(x - fx * 3, z - fz * 3);
        pitch = damp(pitch, -Math.atan2(bow - stern, 6) * 0.8, 5, dt);
        const rate = (pitch - last) / dt;
        last = pitch; wait -= dt;
        // (game.js only counts a slam where the swell is heavy enough: the weather's, times the zone's)
        if (wait <= 0 && pitch > 0.08 && rate > 0.11 && (plain || swellAt(seaAt(x + origin[0], z + origin[1], sea), swell) >= 0.4)) { wait = 3.5; slams++; }
        if (i > 120) { sum += pitch * pitch; n++; crest = Math.max(crest, (bow + stern) / 2); }
      }
      return { pitch: (Math.sqrt(sum / n) * 180) / Math.PI, slams: slams / (seconds / 60), crest };
    };
    // `start`: 0 = from the origin (of plain sea), or this far short of it, so the run crosses a zone's middle
    const over = (wave, swell, seconds = 240, start = 0) => {
      const runs = Array.from({ length: 8 }, (_, h) => sail(wave, swell, (h / 8) * Math.PI * 2, seconds, start));
      const mean = (k) => runs.reduce((a, r) => a + r[k], 0) / runs.length;
      return { pitch: mean('pitch'), slams: mean('slams'), crest: Math.max(...runs.map((r) => r.crest)) };
    };
    place(1e5, 0, true); // plain sea: today's numbers
    const clear = over(0.35, 0), storm = over(1.7, 1);
    place(0, 0);          // home waters: 220 s at 9 m/s is its full width, edge to edge
    const reach = SEA_ZONES[0].outer - 10;
    const homeClear = over(0.35, 0, (reach * 2) / 9, reach), homeStorm = over(1.7, 1, (reach * 2) / 9, reach);
    // rough water: 40 s through the worst of each zone on the same eight headings, under a clear sky, and the Reach in a storm
    const rough = {};
    for (const R of SEA_ZONES.filter((r) => r.severity)) {
      place(...(R.edge ? [300, R.inner + 150] : [R.x + (R.inner + R.outer) / 2, R.z]));
      rough[R.id] = over(0.35, 0, 40, 180);
      if (R.severity === 3) rough.storm = over(1.7, 1, 40, 180);
    }
    // a rogue wave (rogue.js) in the worst of the Reach under a clear sky, at 9 m/s: met
    // bow-on the boat climbs it and pitches hard; taken on the beam it rolls her instead.
    // The same 12 s are sailed without one, to see what the wave alone adds.
    const { ROGUE } = await load('config.js');
    const { launchRogue, stepRogue } = await load('rogue.js');
    const reachZ = SEA_ZONES.find((r) => r.severity === 3);
    const meet = (rel) => {
      place(reachZ.x + (reachZ.inner + reachZ.outer) / 2, reachZ.z);
      const dt = 1 / 60, boat = { x: 0, z: 0, heading: 0, vx: 0, vz: 9 };
      const out = { pitch: 0, roll: 0, lift: 0, calmPitch: 0, calmRoll: 0 };
      for (const withWave of [false, true]) {
        const Wv = withWave ? launchRogue({ ...boat, x: origin[0], z: origin[1] }, () => 0.5, 3, rel) : null;
        let z = 0, pitch = 0, roll = 0;
        for (let i = 0; i < 12 * 60; i++) {
          updateWaves(i * dt * 0.6, 0.35, 0);
          z += 9 * dt;
          if (Wv) { stepRogue(Wv, dt, { x: origin[0], z: origin[1] + z, vx: 0, vz: 9 }); setRogueWave(Wv.x, Wv.z, Wv.dx, Wv.dz, Wv.h); }
          // the same sums as boat/rig.js (animate): starboard is -x when the bow points along +z
          const bow = waveHeight(0, z + 3), stern = waveHeight(0, z - 3), port = waveHeight(1.4, z), star = waveHeight(-1.4, z);
          pitch = damp(pitch, -Math.atan2(bow - stern, 6) * 0.8, 5, dt);
          roll = damp(roll, Math.atan2(port - star, 2.8) * 0.7, 5, dt);
          const key = withWave ? ['pitch', 'roll'] : ['calmPitch', 'calmRoll'];
          out[key[0]] = Math.max(out[key[0]], Math.abs(pitch)); out[key[1]] = Math.max(out[key[1]], Math.abs(roll));
          if (Wv) out.lift = Math.max(out.lift, rogueHeight(origin[0], origin[1] + z));
        }
        setRogueWave();
      }
      for (const k of ['pitch', 'roll', 'calmPitch', 'calmRoll']) out[k] = (out[k] * 180) / Math.PI;
      return out;
    };
    const bowOn = meet(0), beamOn = meet(Math.PI / 2);
    // the fishing boats moored at the ports (sea-town.js at a size of 1.25, Saffron Reach's
    // jetty at 1.7), laid along the waves by rideWaves: how far the sea comes over their
    // bottom boards at the worst moment, out in plain sea (no port is in rough water)
    const { rideWaves } = await load('waves.js');
    const { MOORED } = await load('config.js');
    const [bw, by, bl] = MOORED.boards, R = {};
    const aboard = (size, wave, swell) => {
      let worst = -Infinity;
      for (let k = 0; k < 40; k++) {
        const x = ((k * 977.3) % 4000) - 2000, z = ((k * 613.7) % 4000) - 2000, yaw = k * 1.3;
        const fx = Math.sin(yaw), fz = Math.cos(yaw);
        for (let t = 0; t < 120; t += 0.25) {
          updateWaves(t * 0.6, wave, swell);
          rideWaves(x, z, yaw, MOORED.len * size, MOORED.beam * size, R);
          const y = R.y - MOORED.sink * size;
          // a point on the boards, `a` along the boat and `c` across it: where it is and how high (small angles)
          for (let i = -4; i <= 4; i++) for (let j = -2; j <= 2; j++) {
            const a = (i / 4) * bl * size, c = (j / 2) * bw * size;
            const h = y + by * size - Math.tan(R.pitch) * a + Math.tan(R.roll) * c;
            worst = Math.max(worst, waveHeight(x + fx * a + fz * c, z + fz * a - fx * c) - h);
          }
        }
      }
      return worst;
    };
    place(1e5, 0, true);
    const moored = {};
    for (const [where, size] of [['town', 1.25], ['jetty', 1.7]]) {
      for (const [w, wave, swell, most] of [['clear', 0.35, 0, 0], ['rain', 0.75, 0.35, 0], ['storm', 1.7, 1, 0.15]]) {
        const v = (moored[`${where}, ${w}`] = aboard(size, wave, swell));
        if (!(v < most)) errors.push(`a fishing boat moored at a ${where} in ${w === 'clear' ? 'clear weather' : w === 'rain' ? 'the rain' : 'a storm'}: the sea comes ${v.toFixed(2)} m over its bottom boards (${most ? `at most ${most} m in a passing crest` : 'it should stay under them'}; MOORED in config.js)`);
      }
    }
    setSeaOrigin(0, 0);
    const want = (label, v, lo, hi, unit) => { if (!(v >= lo && v <= hi)) errors.push(`${label} is ${v.toFixed(2)}${unit}, outside ${lo}-${hi}${unit}`); };
    if (waveUniforms.uRogueH.value !== 0) errors.push('a rogue wave was left standing after the ride');
    want('a rogue wave met bow-on: the steepest pitch', bowOn.pitch, 14, 30, '°');
    want('a rogue wave met bow-on: how high it lifts the boat', bowOn.lift, ROGUE.height * 0.9, ROGUE.height * 1.001, ' m');
    want('a rogue wave taken on the beam: the steepest roll', beamOn.roll, 10, 32, '°');
    if (!(bowOn.pitch > bowOn.calmPitch * 1.4 && beamOn.roll > beamOn.calmRoll * 1.6)) errors.push(`a rogue wave should throw the boat about more than the Reach's own sea does (pitch ${bowOn.pitch.toFixed(1)}° against ${bowOn.calmPitch.toFixed(1)}°, roll ${beamOn.roll.toFixed(1)}° against ${beamOn.calmRoll.toFixed(1)}°)`);
    if (!(beamOn.roll > bowOn.roll * 1.5 && bowOn.pitch > beamOn.pitch)) errors.push('met bow-on a rogue wave should pitch the boat, taken on the beam it should roll her');
    want('clear weather: the pitch (rms)', clear.pitch, 0.8, 2, '°');
    want('clear weather: the tallest crest', clear.crest, 0.5, 1.5, ' m');
    want('a storm: the pitch (rms)', storm.pitch, 5, 9, '°');
    want('a storm: bow slams a minute', storm.slams, 5, 11, '');
    want('a storm: the tallest crest', storm.crest, 6, 12, ' m');
    want('home waters, clear weather: the pitch (rms)', homeClear.pitch, 0.4, 1, '°');
    want('home waters, clear weather: the tallest crest', homeClear.crest, 0.25, 0.75, ' m');
    want('home waters, a storm: the pitch (rms)', homeStorm.pitch, 2.5, 4.5, '°');
    want('home waters, a storm: bow slams a minute', homeStorm.slams, 0, 5, '');
    want('home waters, a storm: the tallest crest', homeStorm.crest, 3, 6, ' m');
    if (!(homeStorm.pitch < storm.pitch * 0.6 && homeStorm.slams < storm.slams * 0.6)) errors.push('a storm should be much easier to ride in home waters than outside');
    // rough water under a clear sky: a real sea in each zone, worse with severity, and slams from the Rip up
    const limits = { reach: [3, 5.5, 1.5, 5, 4.5, 8], rip: [2.4, 4.5, 1, 4.5, 3, 6], swell: [1.5, 3, 0, 2, 2, 4] };
    for (const [id, [p0, p1, s0, s1, c0, c1]] of Object.entries(limits)) {
      const r = rough[id];
      if (!r) { errors.push(`no rough zone "${id}" to ride (update this check)`); continue; }
      want(`${id}, clear weather: the pitch (rms)`, r.pitch, p0, p1, '°');
      want(`${id}, clear weather: bow slams a minute`, r.slams, s0, s1, '');
      want(`${id}, clear weather: the tallest crest`, r.crest, c0, c1, ' m');
    }
    if (rough.reach && rough.rip && rough.swell && !(rough.reach.pitch > rough.rip.pitch && rough.rip.pitch > rough.swell.pitch && rough.swell.pitch > clear.pitch * 1.5)) errors.push('rough water should ride harder with each severity, and all of it harder than plain sea');
    if (rough.storm && !(rough.storm.pitch > storm.pitch && rough.storm.slams > storm.slams)) errors.push('a storm in the roughest zone should be the worst water there is');
    const told = (r) => `pitch ${r.pitch.toFixed(1)}°, ${r.slams.toFixed(1)} bow slams a minute, crests to ${r.crest.toFixed(1)} m`;
    const roughTold = Object.entries(rough).map(([id, r]) => `${id === 'storm' ? 'the roughest in a storm' : id}: ${told(r)}`).join('; ');
    return { errors, note: `clear: pitch ${clear.pitch.toFixed(1)}°, crests to ${clear.crest.toFixed(1)} m; storm: ${told(storm)}; home waters, clear: pitch ${homeClear.pitch.toFixed(1)}°, crests to ${homeClear.crest.toFixed(1)} m; home waters, storm: ${told(homeStorm)}; rough water, clear: ${roughTold}; a rogue wave in the Reach: bow-on it lifts the boat ${bowOn.lift.toFixed(1)} m and pitches her ${bowOn.pitch.toFixed(0)}° (${bowOn.calmPitch.toFixed(0)}° without it), on the beam it rolls her ${beamOn.roll.toFixed(0)}° (${beamOn.calmRoll.toFixed(0)}°); moored fishing boats keep the sea ${-Math.max(moored['town, clear'], moored['jetty, clear']).toFixed(2)} m under their boards in clear weather, ${-Math.max(moored['town, rain'], moored['jetty, rain']).toFixed(2)} m in the rain, and a storm's crest comes ${Math.max(0, moored['town, storm'], moored['jetty, storm']).toFixed(2)} m over them at the worst` };
  },

  // Ashore layouts validate for islands across the whole difficulty range, in
  // every biome that has levels (`count` islands each), by every plan.
  async layout(count = 150) {
    const errors = [];
    const { layoutLevel } = await load('ashore/modules.js');
    const { PLANS } = await load('ashore/plans.js');
    const { mulberry32 } = await load('util.js');
    const { ASHORE_BIOMES } = await load('config.js');
    const { ASHORE } = await load('config.js');
    const notes = [];
    let retries = 0, crabs = 0, gulls = 0, gullless = 0, looked = 0, all = 0;
    const fellBack = {};
    for (const plan of Object.keys(PLANS)) for (const biome of ASHORE_BIOMES) {
      // (a plan that follows a coast: the biomes it has, fewer islands (each is shaped first), and one in twenty at most that find no room go to Climb)
      if (PLANS[plan].biomes && !PLANS[plan].biomes.includes(biome)) continue;
      const many = PLANS[plan].fallback ? Math.ceil(count / 10) : count;
      const rng = mulberry32(20261125);
      const tiers = {};
      for (let i = 0; i < many; i++) {
        const a = rng() * Math.PI * 2, dist = 300 + rng() * 6500;
        const I = { id: i + 1, seed: Math.floor(rng() * 100000), x: Math.cos(a) * dist, z: Math.sin(a) * dist, r: 60 + rng() * 160, biome, landmark: null };
        const what = `${plan}: ${biome} island seed ${I.seed} (r ${I.r.toFixed(0)}, ${dist.toFixed(0)} m out)`;
        let L;
        try { L = layoutLevel(I, { landingAngle: rng() * Math.PI * 2, plan }); }
        catch (e) { errors.push(`${what}: threw ${e.message}`); continue; }
        all++;
        if (L.wanted) { fellBack[plan] = (fellBack[plan] || 0) + 1; continue; }
        tiers[L.tier] = (tiers[L.tier] || 0) + 1;
        retries += L.attempt;
        if (!L.validation.ok) errors.push(`${what}, ${L.tier}: ${L.validation.errors.slice(0, 3).join('; ')}`);
        // its crabs and gulls: as many as its tier asks for (a gull needs room, so a few islands go without), on safe ground
        const K = L.critters, [nCrabs, nGulls] = ASHORE.critter.count[L.tier];
        crabs += K.crabs.length; gulls += K.gulls.length;
        if (K.crabs.length < nCrabs) errors.push(`${what}, ${L.tier}: ${K.crabs.length} crabs, not ${nCrabs}`);
        if (K.gulls.length < nGulls) gullless++;
        looked += critterGround(L, ASHORE, what, errors);
      }
      if (PLANS[plan].fallback && biome === PLANS[plan].biomes.at(-1) && (fellBack[plan] || 0) > many * PLANS[plan].biomes.length * 0.05) errors.push(`${plan}: ${fellBack[plan]} of ${many * PLANS[plan].biomes.length} made-up islands found no room and went to Climb: too many`);
      notes.push(`${plan} ${biome} ${Object.entries(tiers).map(([t, n]) => `${n} ${t}`).join(' ')}`);
    }
    if (gullless > all * 0.03) errors.push(`${gullless} of ${all} islands are short of a gull: too many`);
    return { errors, note: `${count} islands per biome by Climb, ${Math.ceil(count / 10)} by each plan that follows a coast (${notes.join('; ')}; ${retries} re-rolls; went to Climb for want of room: ${Object.entries(fellBack).map(([k, n]) => `${n} ${k}`).join(', ') || 'none'}); ${crabs} crabs and ${gulls} gulls (${gullless} islands a gull short), the ground round every one looked over at ${looked} points` };
  },

  // A test climber walks generated levels from the beach to the summit, on
  // islands of every tier in every biome that has levels (`count` per biome),
  // by every plan.
  async climb(count = 12) {
    const errors = [];
    const { layoutLevel, routeStats, LIMITS } = await load('ashore/modules.js');
    const { PLANS } = await load('ashore/plans.js');
    const { mulberry32 } = await load('util.js');
    const { ASHORE_BIOMES, ASHORE } = await load('config.js');
    const { jumpArc } = await load('ashore/controller.js');
    // the levels' limits stay inside what a jump really does: the required
    // moves, and the optional ones (fixed numbers, so islands don't change)
    const arc = jumpArc(ASHORE), D = ASHORE.design;
    const reach = (top) => top * arc.air;
    let physics = '';
    if (D.jumpUp > arc.up * 0.8) errors.push(`a jump goes ${arc.up.toFixed(2)} m up: too close to design.jumpUp ${D.jumpUp}`);
    if (D.gapRun > reach(ASHORE.run) * 0.8) errors.push(`a run-jump covers ${reach(ASHORE.run).toFixed(2)} m: too close to design.gapRun ${D.gapRun}`);
    if (LIMITS.optional.up > arc.up * 0.92) errors.push(`optional climbs up to ${LIMITS.optional.up.toFixed(2)} m, but a jump goes ${arc.up.toFixed(2)} m`);
    if (LIMITS.optional.gap > reach(ASHORE.walk) * 0.92) errors.push(`optional gaps up to ${LIMITS.optional.gap.toFixed(2)} m, but a walking jump covers ${reach(ASHORE.walk).toFixed(2)} m`);
    // a steam vent's throw really reaches the height it is laid out for, and
    // while rising fast you drift less than its column's margin
    const { CharacterController } = await load('ashore/controller.js');
    const { launchSpeed } = await load('ashore/hazards.js');
    const { VENT } = await load('ashore/stairs.js');
    for (const lift of [3, D.launchUp + ASHORE.vent.over]) {
      const ctl = new CharacterController({ colliders: [], groundAt: () => 0, waterY: -9 }, ASHORE);
      ctl.teleport(0, 0, 0, 0);
      ctl.launch(launchSpeed(lift, ASHORE));
      let top = 0, drift = 0;
      for (let k = 0; k < 400 && !(ctl.grounded && k > 2); k++) {
        ctl.update(1 / 120, { wishX: 1, wishZ: 0 });
        top = Math.max(top, ctl.pos.y);
        if (ctl.vel.y > ASHORE.vent.steerAbove) drift = ctl.pos.x;
      }
      if (top < lift - 0.1) errors.push(`a vent throw meant to rise ${lift} m rises ${top.toFixed(2)} m`);
      if (drift > VENT.clear - ASHORE.radius - 0.2) errors.push(`steering hard while a vent throws you up drifts ${drift.toFixed(2)} m sideways: into the shelf beside it`);
    }
    // ice slides: let go at a walk and you carry on a few metres (on grass you
    // stop at once), steer back and you stop well inside a shelf, and a hop
    // from a standstill still clears design.iceGap. A gust stops a jump short;
    // on your feet you can walk into it, and standing still it only edges you back
    {
      const flat = (tag) => new CharacterController({ colliders: [], groundAt: () => 0, groundTag: () => tag, waterY: -9 }, ASHORE);
      const run = (ctl, secs, input, until = () => false) => { for (let k = 0; k < secs * 120 && !until(k); k++) ctl.update(1 / 120, typeof input === 'function' ? input(k) : input); return ctl.pos.x; };
      const at = (tag) => { const ctl = flat(tag); ctl.teleport(0, 0, 0, 0); return ctl; };
      const walking = (tag) => { const ctl = at(tag); run(ctl, 1.5, { wishX: 1, wishZ: 0 }); return ctl; };
      let ctl = walking('ice');
      const slide = -ctl.pos.x + run(ctl, 6, {});
      ctl = walking('grass');
      const stop = -ctl.pos.x + run(ctl, 2, {});
      ctl = walking('ice');
      const brake = -ctl.pos.x + run(ctl, 2, { wishX: -1, wishZ: 0 }, () => ctl.vel.x <= 0);
      ctl = at('ice');
      const hop = run(ctl, 2, (k) => ({ wishX: 1, wishZ: 0, jumpPressed: k === 0, jumpHeld: true }), (k) => k > 5 && ctl.grounded);
      if (!(slide > 2.5 && slide < 5)) errors.push(`letting go on ice at a walk slides ${slide.toFixed(2)} m (expected 2.5-5)`);
      if (stop > 0.6) errors.push(`letting go on grass at a walk carries you ${stop.toFixed(2)} m: only ice should slide`);
      if (brake > D.iceWidth * 0.6) errors.push(`steering back on ice takes ${brake.toFixed(2)} m to stop: too much of a shelf ${D.iceWidth} m wide`);
      if (hop < D.iceGap + 0.6) errors.push(`a hop from a standstill on ice covers ${hop.toFixed(2)} m: too little for design.iceGap ${D.iceGap}`);
      const G = ASHORE.gust, blow = (c) => { c.wind.x = -G.push; return c; };
      ctl = blow(walking('grass'));
      const short = -ctl.pos.x + run(ctl, 2, (k) => ({ wishX: 1, wishZ: 0, jumpPressed: k === 0, jumpHeld: k < 40 }), (k) => k > 5 && ctl.grounded);
      ctl = blow(walking('grass'));
      const into = -ctl.pos.x + run(ctl, 1, { wishX: 1, wishZ: 0 });
      ctl = blow(at('grass'));
      const back = -run(ctl, 1, {});
      if (short > 1) errors.push(`a walking jump into a gust still covers ${short.toFixed(2)} m: the lull should be the only time to cross`);
      if (into < ASHORE.walk * 0.5) errors.push(`walking into a gust makes ${into.toFixed(2)} m a second: you should be able to lean into it`);
      if (!(back > 0.3 && back < 1.6)) errors.push(`standing in a gust moves you ${back.toFixed(2)} m a second (expected 0.3-1.6)`);
      physics = `on ice letting go slides ${slide.toFixed(1)} m and steering back stops in ${brake.toFixed(1)} m; a jump into a gust covers ${short.toFixed(1)} m`;
    }
    // forgiveness at ledges: a held jump that comes up a little short of a lip
    // it is pushed into steps up onto it (the round of the feet alone gets
    // onto one about 0.18 m short; ASHORE.airStep adds to that), but not one
    // well short, nor one not pushed in; a head that clips a ceiling's edge
    // slides past it and rises on, but a head under a ceiling stops
    {
      const leap = (colliders, wishX) => {
        const ctl = new CharacterController({ colliders, groundAt: () => 0, waterY: -9 }, ASHORE);
        ctl.teleport(0, 0, 0, 0);
        let top = 0;
        for (let k = 0; k < 240 && !(k > 5 && ctl.grounded); k++) {
          ctl.update(1 / 120, { wishX, wishZ: 0, jumpPressed: k === 0, jumpHeld: true });
          top = Math.max(top, ctl.pos.y);
        }
        return { ctl, top };
      };
      const lip = (h, wishX = 1) => leap([{ type: 'box', min: [ASHORE.radius + 0.05, 0, -2], max: [3, h, 2] }], wishX).ctl.pos.y;
      const near = arc.up + ASHORE.airStep + 0.1, far = arc.up + ASHORE.airStep + 0.25;
      if (lip(near) < near - 0.1) errors.push(`a jump ${(near - arc.up).toFixed(2)} m short of a lip, pushed into it, ends at ${lip(near).toFixed(2)} m, not on the lip at ${near.toFixed(2)} m`);
      if (lip(far) > 0.05) errors.push(`a jump ${(far - arc.up).toFixed(2)} m short of a lip still got onto it: more than ASHORE.airStep allows`);
      if (lip(near, 0) > 0.05) errors.push('a jump a little short of a lip got onto it without being pushed in');
      const roof = (edge) => leap([{ type: 'box', min: [-3, 2.2, -2], max: [edge, 3, 2] }], 0);
      const clip = roof(-0.24), under = roof(0.1);
      if (clip.top < arc.up - 0.05) errors.push(`a head that clips a ceiling's edge by 0.08 m stops the jump at ${clip.top.toFixed(2)} m: it should slide past`);
      if (Math.abs(clip.ctl.pos.x) > ASHORE.corner + 0.01) errors.push(`sliding past a ceiling's edge moved the explorer ${clip.ctl.pos.x.toFixed(2)} m aside (ASHORE.corner ${ASHORE.corner})`);
      if (under.top > 2.2 - ASHORE.height + 0.05) errors.push(`a jump under a ceiling rose to ${under.top.toFixed(2)} m: through it`);
      physics += `; a jump ${(near - arc.up).toFixed(2)} m short steps up onto the lip, a head that clips a ceiling's edge slides ${clip.ctl.pos.x.toFixed(2)} m past it`;
    }
    const climber = await testClimber();
    const notes = [];
    for (const plan of Object.keys(PLANS)) for (const biome of ASHORE_BIOMES) {
      if (PLANS[plan].biomes && !PLANS[plan].biomes.includes(biome)) continue;
      const rng = mulberry32(4401);
      let secs = 0, jumps = 0;
      const many = PLANS[plan].fallback ? Math.ceil(count / 2) : count; // (half as many by a plan that follows a coast)
      for (let i = 0; i < many; i++) {
        // spread evenly out from Port Haven, so every tier gets climbed
        const a = rng() * Math.PI * 2, dist = 400 + (i + rng()) * (6400 / count);
        const I = { id: i + 1, seed: Math.floor(rng() * 100000), x: Math.cos(a) * dist, z: Math.sin(a) * dist, r: 60 + rng() * 160, biome, landmark: null };
        const L = layoutLevel(I, { landingAngle: rng() * Math.PI * 2, plan });
        const level = { ...L, groundAt: L.T.groundAt, groundTag: L.T.groundTag, waterY: 0 };
        secs += climber(level, generatedRoute(L), `${plan}: ${biome} seed ${I.seed} (${L.tier}) main`, errors, 3);
        jumps += routeStats(L).jumps;
      }
      notes.push(`${plan} ${biome} ${Math.round(secs / many)} s, ${Math.round(jumps / many)} jumps`);
    }
    if (!climber.stats.bumps) errors.push('the climber met no crab on the way up: are there any?');
    return { errors, note: `a held jump ${arc.up.toFixed(2)} m up, ${arc.air.toFixed(2)} s in the air; ${count} islands per biome and plan to the summit, on average ${notes.join('; ')}; bumped back by ${climber.stats.bumps} crabs and ${climber.stats.swoops} gulls on the way; ${climber.stats.launches} throws from steam vents, ${climber.stats.ice} hops onto ice, ${climber.stats.gusts} hops across a gust after waiting ${climber.stats.waited.toFixed(0)} s for the lull; ${climber.stats.retries} hops needed a second try, ${climber.stats.dodges} a step aside; ${physics}` };
  },

  // Crabs and gulls (ashore/critters.js): what a bump does to the real
  // controller, the ways past a crab, a gull that only catches whoever stands
  // still, and on islands of every tier in every biome (`count` each) a test
  // explorer bumped by every crab and gull, steering every way after it,
  // that is never left in the water, down a drop, on ice or on the climb.
  async critters(count = 8) {
    const errors = [];
    const { layoutLevel } = await load('ashore/modules.js');
    const { PLANS } = await load('ashore/plans.js');
    const { mulberry32 } = await load('util.js');
    const { ASHORE_BIOMES, ASHORE } = await load('config.js');
    const { CharacterController } = await load('ashore/controller.js');
    const { Critters } = await load('ashore/critters.js');
    const { Hazards } = await load('ashore/hazards.js');
    const C = ASHORE.critter, DT = 1 / 60;
    const flat = (critters) => ({ colliders: [], groundAt: () => 0, groundTag: () => 'grass', waterY: -9, critters });
    const stand = (level, x, z) => { const ctl = new CharacterController(level, ASHORE); ctl.teleport(x, level.groundAt(x, z) + 0.05, z, 0); return ctl; };
    /** Run `secs` of the controller and the critters; input(k, ctl) steers; returns what happened. */
    const run = (ctl, cr, secs, input, opts) => {
      const seen = { bumps: 0, swoops: 0, cries: 0, splashed: false, first: null };
      for (let k = 0; k < secs / DT; k++) {
        const ev = ctl.update(DT, input(k, ctl) || {});
        if (ev.splashed) seen.splashed = true;
        const ce = cr.update(DT, ctl, opts);
        if (ce.bumped) seen.bumps++;
        if (ce.swooped) seen.swoops++;
        if (ce.cry) seen.cries++;
        if ((ce.bumped || ce.swooped) && !seen.first) seen.first = { x: ctl.pos.x, y: ctl.pos.y, z: ctl.pos.z, vx: ctl.vel.x, vz: ctl.vel.z, k };
      }
      return seen;
    };
    // ---- a bump on the flat: a real knock, well short of the room kept for it
    let carried = 0;
    {
      const ctl = stand(flat(), 0, 0);
      ctl.knock(1, 0, C.push, C.hop, C.reel);
      let top = 0;
      for (let k = 0; k < 120; k++) { ctl.update(DT, {}); top = Math.max(top, ctl.pos.y); }
      carried = ctl.pos.x;
      // (whatever you do as you are bumped, it carries you the same: running on with it or
      // mashing jump must not send you flying with the bump's speed)
      for (const [how, input] of [['running on with it', () => ({ wishX: 1, run: true })], ['mashing jump', (k) => ({ jumpPressed: k % 3 === 0, jumpHeld: true })], ['pushing back', () => ({ wishX: -1 })]]) {
        const c2 = stand(flat(), 0, 0);
        c2.knock(1, 0, C.push, C.hop, C.reel);
        for (let k = 0; k < C.reel / DT; k++) c2.update(DT, input(k));
        for (let k = 0; k < 60; k++) c2.update(DT, {});
        if (Math.abs(c2.pos.x - carriedFlat(ASHORE, CharacterController)) > 0.12) errors.push(`${how} while a bump lasts carries you ${c2.pos.x.toFixed(2)} m: it should make no difference`);
      }
      if (!(carried > 0.9 && carried < C.reach - 0.3)) errors.push(`a bump carries you ${carried.toFixed(2)} m (expected 0.9 to ${(C.reach - 0.3).toFixed(1)}: reach is ${C.reach})`);
      if (!(top > 0.15 && top < 0.6)) errors.push(`a bump lifts you ${top.toFixed(2)} m (expected a small hop, 0.15-0.6)`);
      const a = jumpTop(ASHORE, CharacterController);
      if (a < C.crab.over + 0.6) errors.push(`a jump rises ${a.toFixed(2)} m: too little to clear a crab (over ${C.crab.over})`);
    }
    // ---- one crab on the flat, its line along x: walk into it and you are bumped back,
    // but not for good; a jump clears it; so does walking round the end of its line
    const oneCrab = () => new Critters(flat({ crabs: [{ id: 'c', ax: -2, az: 0, bx: 2, bz: 0, y: 0, start: 0.5 }], gulls: [] }), ASHORE);
    {
      let cr = oneCrab(), ctl = stand(cr.level, 0, -4);
      let back = 0;
      const seen = run(ctl, cr, 6, (k, c) => { back = Math.min(back, c.vel.z); return { wishX: 0, wishZ: 1 }; });
      if (!seen.bumps) errors.push('walking into a crab does nothing');
      if (back > -C.push * 0.8) errors.push(`a crab's bump sends you back at ${(-back).toFixed(1)} m/s, not ${C.push}`);
      if (ctl.pos.z < 2) errors.push(`bumped by a crab, the explorer never got past it (${seen.bumps} bumps, still at z ${ctl.pos.z.toFixed(1)})`);
      if (seen.bumps > 2) errors.push(`one crab bumped a walker ${seen.bumps} times on one crossing`);
      cr = oneCrab(); ctl = stand(cr.level, 0, -4);
      const hop = run(ctl, cr, 3, (k, c) => ({ wishX: 0, wishZ: 1, jumpPressed: c.grounded && c.pos.z > -1.5 && c.pos.z < -1.2, jumpHeld: true }));
      if (hop.bumps || ctl.pos.z < 2) errors.push(`a jump over a crab: ${hop.bumps} bumps, ended at z ${ctl.pos.z.toFixed(1)}`);
      cr = oneCrab(); ctl = stand(cr.level, 3.2, -4);
      const round = run(ctl, cr, 3, () => ({ wishX: 0, wishZ: 1 }));
      if (round.bumps) errors.push('walking round the end of a crab\'s line still gets you bumped');
      cr = oneCrab(); ctl = stand(cr.level, 0, -4);
      const quiet = run(ctl, cr, 3, () => ({ wishX: 0, wishZ: 1 }), { quiet: true });
      if (quiet.bumps) errors.push('a crab bumps you while a race is on');
    }
    // ---- one gull on the flat: stand on its patch and it bumps you towards the middle;
    // keep walking and it never does; it leaves you alone at night, and off its patch
    const oneGull = () => new Critters(flat({ crabs: [], gulls: [{ id: 'g', x: 0, y: 0, z: 0, r: 4, start: 0.2, turn: 1 }] }), ASHORE);
    let dives = 0;
    {
      let cr = oneGull(), ctl = stand(cr.level, 3, 0);
      const still = run(ctl, cr, C.gull.wait[1] + C.gull.warn + 3, () => ({}));
      if (!still.swoops) errors.push(`standing on a gull's patch for ${(C.gull.wait[1] + C.gull.warn + 3).toFixed(0)} s: ${still.cries} cries, never bumped`);
      else {
        if (!(still.first.vx < -C.push * 0.8)) errors.push(`a gull bumps you ${still.first.vx.toFixed(1)}, ${still.first.vz.toFixed(1)} m/s: not towards the middle of its patch`);
        if (still.first.k * DT < C.gull.wait[0] + C.gull.warn) errors.push(`a gull dived after only ${(still.first.k * DT).toFixed(1)} s`);
      }
      if (Math.hypot(ctl.pos.x, ctl.pos.z) > 4) errors.push('a gull bumped the explorer off its patch');
      cr = oneGull(); ctl = stand(cr.level, 2.4, 0);
      const walk = run(ctl, cr, 90, (k, c) => { const a = Math.atan2(c.pos.z, c.pos.x), out = 2.4 - Math.hypot(c.pos.x, c.pos.z); return { wishX: -Math.sin(a) + Math.cos(a) * out, wishZ: Math.cos(a) + Math.sin(a) * out }; });
      dives = walk.cries;
      if (walk.swoops) errors.push(`a gull caught a walker ${walk.swoops} times in ${walk.cries} dives: keeping moving should be enough`);
      if (walk.cries < 5) errors.push(`a gull dived only ${walk.cries} times at a walker in 90 s`);
      cr = oneGull(); ctl = stand(cr.level, 3, 0);
      const night = run(ctl, cr, 30, () => ({}), { night: 1 });
      if (night.cries || night.swoops) errors.push('a gull dives in the dark');
      cr = oneGull(); ctl = stand(cr.level, 4.6, 0);
      const off = run(ctl, cr, 30, () => ({}));
      if (off.cries || off.swoops) errors.push('a gull dives at someone off its patch');
      cr = oneGull(); ctl = stand(cr.level, 3, 0); ctl.pos.y = 2; // (up on something over the patch)
      for (let k = 0; k < 30 / DT; k++) { ctl.pos.y = 2; if (cr.update(DT, ctl).cry) { errors.push('a gull dives at someone high above its patch'); break; } }
    }
    // ---- on real islands: every crab and gull bumps a test explorer, who then steers
    // every way a player might; none of it ends anywhere that hurts
    const STEER = {
      'letting go': () => ({}),
      'running on with it': (k, c, f) => (k < 0.6 / DT ? { wishX: f.vx, wishZ: f.vz, run: true } : {}),
      'pushing back': (k, c, f) => (k < 0.5 / DT ? { wishX: -f.vx, wishZ: -f.vz } : {}),
      'mashing jump': (k) => (k < 0.7 / DT ? { jumpPressed: k % 3 === 0, jumpHeld: true } : {}),
    };
    const steers = Object.entries(STEER);
    let bumps = 0, islands = 0, far = 0;
    for (const plan of Object.keys(PLANS)) for (const biome of ASHORE_BIOMES) {
      if (PLANS[plan].biomes && !PLANS[plan].biomes.includes(biome)) continue;
      const rng = mulberry32(4412);
      const many = PLANS[plan].fallback ? Math.ceil(count / 2) : count;
      for (let i = 0; i < many; i++) {
        const a = rng() * Math.PI * 2, dist = 400 + (i + rng()) * (6400 / count);
        const I = { id: i + 1, seed: Math.floor(rng() * 100000), x: Math.cos(a) * dist, z: Math.sin(a) * dist, r: 60 + rng() * 160, biome, landmark: null };
        const L = layoutLevel(I, { landingAngle: rng() * Math.PI * 2, plan });
        const level = { ...L, groundAt: L.T.groundAt, groundTag: L.T.groundTag, waterY: 0 };
        const what = `${plan}: ${biome} seed ${I.seed} (${L.tier})`;
        islands++;
        let n = 0;
        /** After a bump at `f`, steer `how` for 1.6 s and see where that leaves the explorer. */
        const after = (name, ctl, cr, f, home, room) => {
          const [how, steer] = steers[n++ % steers.length];
          const hz = new Hazards(level, ASHORE);
          let wet = false, thrown = false, blown = false;
          for (let k = 0; k < 1.6 / DT; k++) {
            if (ctl.update(DT, steer(k, ctl, f)).splashed) wet = true;
            const h = hz.update(DT, ctl);
            if (h.launched) thrown = true;
            if (h.wind) blown = true;
            cr.update(DT, ctl);
          }
          const p = ctl.pos, to = `${name}, then ${how}`;
          bumps++;
          const d = home(p);
          far = Math.max(far, how === 'letting go' ? Math.hypot(p.x - f.x, p.z - f.z) : 0);
          if (wet || p.y < 0.4) errors.push(`${what}: bumped by ${to}: in the water`);
          else if (p.y < f.y - 1) errors.push(`${what}: bumped by ${to}: fell ${(f.y - p.y).toFixed(1)} m`);
          else if (thrown || blown) errors.push(`${what}: bumped by ${to}: into a ${thrown ? 'steam vent' : 'gust'}`);
          else if (!ctl.grounded || ctl.groundOn) errors.push(`${what}: bumped by ${to}: ended ${ctl.grounded ? 'on a ' + (ctl.groundOn.tag || 'piece') : 'in the air'}`);
          else if (ctl.groundTag === 'ice') errors.push(`${what}: bumped by ${to}: onto ice`);
          else if (how === 'letting go' && d > room) errors.push(`${what}: bumped by ${to}: carried ${d.toFixed(2)} m from it, past the ${room.toFixed(2)} m kept clear`);
        };
        L.critters.crabs.forEach((c, ci) => {
          const len = Math.hypot(c.bx - c.ax, c.bz - c.az), nx = -(c.bz - c.az) / len, nz = (c.bx - c.ax) / len;
          for (const s of [0.15, 0.85]) for (const side of [-1, 1]) {
            const cr = new Critters(level, ASHORE), k = cr.crabs[ci];
            k.s = s; k.state = 'rest'; k.t = 99; cr.placeCrab(k);
            const ctl = stand(level, k.x + nx * side * 2.2, k.z + nz * side * 2.2);
            const seen = run(ctl, cr, 2.5, () => ({ wishX: -nx * side, wishZ: -nz * side }));
            if (!seen.bumps) { errors.push(`${what}: walked straight at ${c.id} (${c.place}) and was not bumped`); continue; }
            // (the same again, as far as the bump: then steer)
            const cr2 = new Critters(level, ASHORE), k2 = cr2.crabs[ci];
            k2.s = s; k2.state = 'rest'; k2.t = 99; cr2.placeCrab(k2);
            const ctl2 = stand(level, k2.x + nx * side * 2.2, k2.z + nz * side * 2.2);
            run(ctl2, cr2, (seen.first.k + 1) * DT, () => ({ wishX: -nx * side, wishZ: -nz * side }));
            const f = { ...seen.first, vx: ctl2.vel.x, vz: ctl2.vel.z };
            after(`${c.id} (${c.place})`, ctl2, cr2, f, (p) => { const t = Math.max(0, Math.min(1, ((p.x - c.ax) * (c.bx - c.ax) + (p.z - c.az) * (c.bz - c.az)) / (len * len))); return Math.hypot(p.x - c.ax - (c.bx - c.ax) * t, p.z - c.az - (c.bz - c.az) * t); }, C.crab.touch + C.reach);
          }
        });
        L.critters.gulls.forEach((g, gi) => {
          const spots = [[0, 0], ...[0, 1, 2, 3].map((q) => { const b = q * Math.PI / 2 + gi; return [Math.cos(b) * g.r * 0.92, Math.sin(b) * g.r * 0.92]; })];
          for (const [ox, oz] of spots) {
            const x = g.x + ox, z = g.z + oz;
            if (!(Math.abs(level.groundAt(x, z) - g.y) < 1.1)) continue; // (a rock face runs through the patch)
            const cr = new Critters(level, ASHORE), ctl = stand(level, x, z);
            cr.gulls[gi].wait = 0.05;
            let f = null;
            for (let k = 0; k < 5 / DT && !f; k++) { ctl.update(DT, {}); if (cr.update(DT, ctl).swooped) f = { x: ctl.pos.x, y: ctl.pos.y, z: ctl.pos.z, vx: ctl.vel.x, vz: ctl.vel.z }; }
            if (!f) { errors.push(`${what}: stood on ${g.id}'s patch (${g.place}) and it never dived`); continue; }
            after(`${g.id} (${g.place})`, ctl, cr, f, (p) => Math.hypot(p.x - g.x, p.z - g.z), g.r + 0.6);
          }
        });
      }
    }
    return { errors, note: `a bump carries you ${carried.toFixed(2)} m of the ${C.reach} m kept clear; a walker is bumped once by a crab and gets by, a jump or a step round clears it; a gull caught a walker 0 times in ${dives} dives, and bumps whoever stands still towards the middle of its patch; on ${islands} islands, ${bumps} bumps by every crab and gull with the explorer letting go, running on, pushing back and mashing jump: never wet, never down a drop, on ice or on the climb (letting go, at most ${far.toFixed(2)} m from where it happened)` };
  },

  // Levels of their own (Phase 18, ashore/plans.js): every plan is whole;
  // Climb lays out the made-up islands in tools/level-baseline.json exactly as
  // the layer cake did before Phase 18 (every piece, coin, chest and crab);
  // every ordinary island in the game's own world has a plan and a level
  // version, and is laid out by its plan and climbed from the beach to the
  // top (landing on the side facing Port Haven); landmarks, the wreck and the ridge walk stay at level 0; and saves:
  // a record from before `lv` is at 0, and one on an island whose level has
  // changed keeps visited and its chest and starts its coins and caches afresh.
  async plans() {
    const errors = [];
    const { PLANS, RELEVELED, MOVES, BUILT, planFor, levelVersion, meetLevel } = await load('ashore/plans.js');
    const { ordinaryIsland, movesOpen, movesAfter, moveCap, moveCapAll, MOST } = await load('ashore/island-moves.js');
    const { difficultyFor } = await load('ashore/kit.js');
    const { layoutLevel, MODULE_TYPES } = await load('ashore/modules.js');
    const { ASHORE_BIOMES, SECRET_ISLANDS } = await load('config.js');
    const { migrate } = await load('save.js');
    const { prints, BASELINE } = await import(pathToFileURL(join(ROOT, 'tools', 'level-baseline.mjs')).href);
    // ---- every plan
    for (const [key, P] of Object.entries(PLANS)) {
      if (P.name !== key) errors.push(`the plan listed as "${key}" calls itself "${P.name}"`);
      if (!Number.isInteger(P.lv) || P.lv < 0) errors.push(`plan ${key}: lv ${P.lv} is not a whole number`);
      if (typeof P.layout !== 'function') errors.push(`plan ${key}: no layout()`);
      if (!P.modules?.length || P.modules.some((m) => !MODULE_TYPES.includes(m))) errors.push(`plan ${key}: its modules are not all in MODULE_TYPES`);
      if (!Array.isArray(P.can) || P.can.some((m) => !MOVES.includes(m))) errors.push(`plan ${key}: the moves it can lay (can) are not all moves`);
      // (18.5c) `too`: moves it has learnt to lay as an island's own since; `late`: since islands were given all their others
      // (island-moves.js, lateMoves); `more`: the moves it lays after each own move (`none`: on an island with none)
      const ownable = [...(P.can || []), ...(P.too || []), ...(P.late || [])], after = Object.entries(P.more || {});
      if ((P.too || []).some((m) => !MOVES.includes(m) || P.can.includes(m))) errors.push(`plan ${key}: \`too\` should be moves that are not in \`can\``);
      if ((P.late || []).some((m) => !MOVES.includes(m) || P.can.includes(m) || P.too?.includes(m))) errors.push(`plan ${key}: \`late\` should be moves that are not in \`can\` or \`too\``);
      for (const [own, list] of after) if ((own !== 'none' && !ownable.includes(own)) || !Array.isArray(list) || list.some((m) => !MOVES.includes(m) || m === own)) errors.push(`plan ${key}: more.${own} is not a list of other moves after a move it can lay`);
      for (const m of [...ownable, ...after.flatMap(([, list]) => list)].filter((m) => BUILT.includes(m))) if (!P.modules.includes(m)) errors.push(`plan ${key}: it can lay ${m}s, and has no "${m}" module`);
    }
    // ---- Climb, held to the layouts from before Phase 18
    const want = JSON.parse(readFileSync(BASELINE, 'utf8')).islands;
    const got = await prints(layoutLevel);
    const keys = Object.keys(want), moved = keys.filter((k) => got[k] !== want[k]);
    if (Object.keys(got).length !== keys.length) errors.push(`tools/level-baseline.json has ${keys.length} test islands, tools/level-baseline.mjs lays out ${Object.keys(got).length}`);
    if (moved.length) errors.push(`Climb lays out ${moved.length} of ${keys.length} test islands differently from before Phase 18 (${moved.slice(0, 6).join(', ')}): saved coins are by id, so an island that moves needs a new lv (plans.js) and tools/level-baseline.mjs run again`);
    // ---- every ordinary island in the game's own world: its plan, laid out and climbed
    const { world } = await realWorld();
    const secret = new Set(Object.values(SECRET_ISLANDS));
    const ordinary = world.islands.filter((I) => !I.port && !I.isReef && !I.landmark && !I.wreck && !secret.has(I.name) && ASHORE_BIOMES.has(I.biome));
    if (ordinary.some((I) => !ordinaryIsland(I)) || world.islands.filter(ordinaryIsland).length !== ordinary.length) errors.push('island-moves.js and this check disagree on which islands are ordinary');
    /**
     * Does layout L of island I lay the island's own move (the first of its moves), meet it before any other on the
     * way up, lay no move the island isn't about, and list everything that crumbles? Its other moves (18.5c) are laid
     * where they fit: counted in `extra`.
     */
    const EDGE = { ladder: 'ladder', vine: 'vine', push: 'boulder' }, extra = { owed: 0, laid: 0, two: new Set(), three: new Set(), ever: new Map() };
    const laysMoves = (I, L, what) => {
      const laid = new Set(L.modules.map((m) => m.type)), own = I.moves[0];
      if (own && BUILT.includes(own) && !laid.has(own)) errors.push(`${what}: about ${own}s first, and lays none`);
      for (const m of BUILT) if (laid.has(m) && !I.moves.includes(m)) errors.push(`${what}: a ${m}, on an island not about ${m}s`);
      const met = L.route.map((n) => EDGE[n.edge]).filter(Boolean);
      if (own && met.length && met[0] !== own) errors.push(`${what}: its own move is the ${own}, and the first met on the way up is a ${met[0]}`);
      const got = BUILT.filter((m) => laid.has(m));
      if (got.length > MOST[L.tier]) errors.push(`${what}: ${got.length} moves on ${L.tier === 'easy' ? 'an' : 'a'} ${L.tier} island (at most ${MOST[L.tier]})`);
      for (const m of I.moves.slice(1)) { extra.owed++; if (laid.has(m)) { extra.laid++; extra.ever.set(I.id + m, true); } else if (!extra.ever.has(I.id + m)) extra.ever.set(I.id + m, false); }
      if (got.length >= 2) extra.two.add(I.id);
      if (got.length >= 3) extra.three.add(I.id);
      const loose = L.pieces.filter((p) => p.crumble).map((p) => p.id).sort().join(), listed = (L.crumbles || []).map((c) => c.id).sort().join();
      if (loose !== listed) errors.push(`${what}: its pieces that crumble (${loose || 'none'}) are not the ones the level lists (${listed || 'none'}): one would be drawn and never fall, or not drawn at all`);
    };
    /** A Tower away from home with no ladder up it (18.5c): what is left of its floors, ledges that crumble, every other one, with a rest halfway. */
    const towers = { n: 0, floors: 0, ladders: 0 };
    const oldFloors = (I, L, what) => {
      if (L.plan !== 'tower') return;
      const loose = L.pieces.filter((p) => p.crumble), ladder = L.modules.some((m) => m.type === 'ladder');
      towers.n++;
      if (ladder) towers.ladders++;
      if (L.tier === 'easy' && loose.length) errors.push(`${what}: ${loose.length} of its tower's floors crumble, on an island near home`);
      if (!ladder && L.tier !== 'easy') towers.floors += loose.length;
      for (const p of loose) if (p.kind !== 'ledge' || p.rest || p.landing) errors.push(`${what}: ${p.id}, a ${p.kind}${p.rest ? ' you rest on' : ''}, crumbles (only ledges out of the wall do)`);
    };
    // ---- the Falls' pools up on the hill (plans/falls.js): water, not a floor drawn blue. Each is sunk into its ledge
    // (T.dips) with its water below the ground round it; the real controller dropped in the middle wades (its feet under
    // the water, a slosh underfoot), and walked in from every side it can come from and out again, never stands on the
    // water and always gets out; in the cold they are ice, and stay as they were
    const { CharacterController } = await load('ashore/controller.js');
    const { POOL } = await load('ashore/plans/falls.js');
    const { ASHORE } = await load('config.js');
    const { mulberry32 } = await load('util.js');
    const ledgePools = { n: 0, ice: 0, ways: 0, levels: 0 };
    const wades = (L, what) => {
      const T = L.T, wet = (L.inland?.pools || []).filter((P) => !P.sea);
      if (L.plan !== 'falls') return;
      ledgePools.levels++;
      if (!wet.length) errors.push(`${what}: no pools up on the hill`);
      const level = { colliders: L.colliders, groundAt: T.groundAt, groundTag: T.groundTag, waterY: 0 }, ctl = new CharacterController(level, ASHORE), dt = 1 / 60;
      const step = (wish, n, stop = () => false) => { for (let k = 0; k < n && !stop(); k++) if (ctl.update(dt, wish).splashed) return false; return true; };
      for (const P of wet) {
        const at = `${what}: the ${P.spring ? 'spring' : 'pool'} at ${P.x.toFixed(1)}, ${P.z.toFixed(1)}`;
        if (L.biome === 'cold') {
          ledgePools.ice++;
          if (P.deep || T.dips.includes(P) || T.groundAt(P.x, P.z) < P.y - 0.01) errors.push(`${at}: ice in the cold, and sunk like water`);
          continue;
        }
        ledgePools.n++;
        if (!T.dips.includes(P) || !(P.deep > 0) || P.water == null) { errors.push(`${at}: drawn, not sunk into the ground (you could stand on its water)`); continue; }
        if (T.groundAt(P.x, P.z) > P.water - 0.25) errors.push(`${at}: its bed is ${(P.water - T.groundAt(P.x, P.z)).toFixed(2)} m under its water in the middle (at least 0.25 to wade)`);
        if (T.groundTag(P.x, P.z) !== 'water') errors.push(`${at}: ${T.groundTag(P.x, P.z)} underfoot in its middle, not water`);
        for (let i = 0; i < 24; i++) {
          const a = (i / 24) * Math.PI * 2, x = P.x + Math.cos(a) * (P.r + 0.02), z = P.z + Math.sin(a) * (P.r + 0.02);
          if (T.heightAt(x, z) < P.water) { errors.push(`${at}: its water stands over the ground at its rim`); break; }
        }
        if (P.deep * Math.PI / (2 * P.r) > Math.tan(ASHORE.slopeMax) - 0.1 || P.deep > POOL.deep) errors.push(`${at}: its sides are too steep to walk out of (${P.deep.toFixed(2)} m deep, ${P.r.toFixed(2)} across)`);
        // dropped in the middle: wading, not standing on the water
        ctl.teleport(P.x, T.groundAt(P.x, P.z) + 0.3, P.z);
        step({}, 30);
        if (!ctl.grounded || ctl.pos.y > P.water - 0.2 || ctl.groundTag !== 'water') errors.push(`${at}: dropped in its middle, the explorer stands at ${ctl.pos.y.toFixed(2)} (its water at ${P.water.toFixed(2)}), ${ctl.grounded ? 'on ' + ctl.groundTag : 'in the air'}`);
        // from every side you can come from: in to the middle, wading, and out again
        let ways = 0;
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2, c = Math.cos(a), s_ = Math.sin(a), on = T.levelAt(P.x, P.z);
          const ok = (q) => T.levelAt(P.x + c * q, P.z + s_ * q) === on && !T.byFace(P.x + c * q, P.z + s_ * q, 0.5);
          if (!ok(P.r + 0.4) || !ok(P.r + 0.9)) continue;
          ways++;
          const x0 = P.x + c * (P.r + 0.7), z0 = P.z + s_ * (P.r + 0.7), far = () => Math.hypot(ctl.pos.x - P.x, ctl.pos.z - P.z);
          ctl.teleport(x0, T.groundAt(x0, z0) + 0.05, z0);
          if (!step({ wishX: -c * 0.6, wishZ: -s_ * 0.6 }, 180, () => far() < 0.3) || !step({}, 20)) { errors.push(`${at}: walked into from ${Math.round((a * 180) / Math.PI)}°, the explorer splashed`); continue; }
          if (far() > 0.6) continue; // (something in the way: the face of the tier above, a rock)
          if (ctl.pos.y > P.water - 0.2) errors.push(`${at}: walked into from ${Math.round((a * 180) / Math.PI)}°, the explorer stands at ${ctl.pos.y.toFixed(2)}, its water at ${P.water.toFixed(2)}`);
          step({ wishX: c, wishZ: s_ }, 240, () => far() > P.r + 0.4 && ctl.grounded);
          if (far() <= P.r + 0.4 || !ctl.grounded || ctl.pos.y < P.water) errors.push(`${at}: the explorer can't walk out of it towards ${Math.round((a * 180) / Math.PI)}° (still ${far().toFixed(2)} m from its middle, at ${ctl.pos.y.toFixed(2)})`);
        }
        if (ways < 2) errors.push(`${at}: only ${ways} side${ways === 1 ? '' : 's'} to walk in from`);
        ledgePools.ways += ways;
      }
    };
    const climber = await testClimber();
    const byPlan = {}, tiers = {}, versions = {};
    let secs = 0;
    for (const I of ordinary) {
      const choice = planFor(I), what = `${I.name} (${choice.plan})`;
      if (!PLANS[choice.plan]) { errors.push(`${I.name}: no plan called "${choice.plan}"`); continue; }
      if (levelVersion(I) !== choice.lv || !Number.isInteger(choice.lv)) errors.push(`${what}: level version ${levelVersion(I)}, its plan says ${choice.lv}`);
      byPlan[choice.plan] = (byPlan[choice.plan] || 0) + 1;
      versions['level ' + choice.lv] = (versions['level ' + choice.lv] || 0) + 1;
      // (landing on the side facing Port Haven; a landing can be anywhere round the coast, and a few rare ones don't lay out: docs/STATUS.md)
      const L = await worldLayout(I, Math.atan2(-I.z, -I.x));
      tiers[L.tier] = (tiers[L.tier] || 0) + 1;
      if (L.plan !== choice.plan) errors.push(`${what}: laid out by ${L.plan}`);
      if (!L.validation.ok) { errors.push(`${what}, ${L.tier}: ${L.validation.errors.slice(0, 3).join('; ')}`); continue; }
      laysMoves(I, L, what);
      oldFloors(I, L, what);
      const level = { ...L, groundAt: L.T.groundAt, groundTag: L.T.groundTag, waterY: 0 };
      secs += climber(level, generatedRoute(L), `${what}, ${L.tier}`, errors, 3);
    }
    // ---- each island's moves (18.5, island-moves.js): its own first, one its plan can lay there, and after it (18.5c) ones
    // its plan lays after that; one move near home (never a ladder), two at most on a medium island, three on a hard one;
    // in every biome no move the own move of more than a third of its islands or on more than half of them in all, and
    // every move the plans can lay on two or more where two can take it
    const moved_ = {};
    for (const I of ordinary) {
      const tier = difficultyFor(I).tier, own = I.moves?.[0];
      if (!Array.isArray(I.moves) || I.moves.length > MOST[tier] || new Set(I.moves).size !== I.moves.length) { errors.push(`${I.name} (${tier}): moves ${JSON.stringify(I.moves)}`); continue; }
      if (I.moves.join() !== planFor(I).moves.join()) errors.push(`${I.name}: planFor gives moves ${planFor(I).moves}, the world ${I.moves}`);
      if (own && !movesOpen(I).includes(own) && !movesAfter(I, null).includes(own)) errors.push(`${I.name} (${planFor(I).plan}): about ${own}s first, which its plan can't lay there`);
      for (const m of I.moves.slice(1)) if (![...movesAfter(I, own), ...movesAfter(I, null)].includes(m)) errors.push(`${I.name} (${planFor(I).plan}): ${m}s after its ${own}, which its plan can't lay there`);
      if (tier === 'easy' && I.moves.includes('ladder')) errors.push(`${I.name}: a ladder on an island near home`);
      const B = (moved_[I.biome] ||= { n: 0, ...Object.fromEntries(MOVES.map((m) => [m, 0])), own: Object.fromEntries(MOVES.map((m) => [m, 0])), able: Object.fromEntries(MOVES.map((m) => [m, 0])), list: [] });
      B.n++; B.list.push(I);
      for (const m of I.moves) B[m]++;
      if (own) B.own[own]++;
      for (const m of new Set([...movesOpen(I), ...movesAfter(I, null), ...movesOpen(I).flatMap((o) => movesAfter(I, o))])) B.able[m]++;
    }
    for (const I of world.islands.filter((I) => !ordinaryIsland(I))) if (I.moves?.length) errors.push(`${I.name}: moves ${I.moves}, on an island with a level of its own (or none)`);
    for (const [biome, B] of Object.entries(moved_)) {
      for (const m of MOVES) if (B.own[m] > moveCap(B.n)) errors.push(`${biome}: the ${m} is the own move of ${B.own[m]} of ${B.n} islands (at most ${moveCap(B.n)})`);
      for (const m of MOVES) if (B[m] > moveCapAll(B.n)) errors.push(`${biome}: ${B[m]} of ${B.n} islands about ${m}s (at most ${moveCapAll(B.n)})`);
      for (const m of BUILT) if (B.able[m] >= 2 && B[m] < 2) errors.push(`${biome}: ${B[m]} island${B[m] === 1 ? '' : 's'} about ${m}s, where ${B.able[m]} could be`);
    }
    const moveNote = Object.entries(moved_).map(([b, B]) => `${b} ${MOVES.map((m) => `${B[m]} ${m} (${B.own[m]} its own)`).join(', ')} of ${B.n}`).join('; ');
    if (ordinary.length < 60) errors.push(`only ${ordinary.length} ordinary islands in the world: is the filter right?`);
    // ---- no two neighbours within 1.5 km on the same plan (Climb's included), and no shaped island left on Climb
    for (const I of ordinary) for (const J of ordinary) {
      if (J.id > I.id && planFor(J).plan === planFor(I).plan && Math.hypot(I.x - J.x, I.z - J.z) < 1500) errors.push(`${I.name} and ${J.name} are ${Math.round(Math.hypot(I.x - J.x, I.z - J.z))} m apart and both laid out by ${planFor(I).plan}`);
    }
    const waiting = ordinary.filter((I) => I.form?.kind && planFor(I).plan === 'climb').map((I) => I.name);
    if (waiting.length) errors.push(`shaped islands still on Climb: ${waiting.join(', ')}`);
    // ---- the plans that follow a coast, and the plans for round islands (18.3): only on a coast that suits, at a level past Climb's,
    // and from any side you land: the rowboat put in from every degree round (cheap: the ground is
    // laid once), and four whole layouts (the first, facing home, is climbed above), the others a quarter round and
    // more by a bearing of the island's own, so that between them the islands cover the circle; none goes to Climb, strays far from the ship, or is rolled
    // again more than a few times (docs/STATUS.md has the sweep every 2° this stands in for)
    const { startCoast } = await load('ashore/plans/coast.js');
    const STRAY = 35, angOff = (a, b) => (Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))) * 180) / Math.PI;
    // (and none takes long to lay out: its tests by the real controller, vines' above all, held to WORK steps a landing; Thistle
    // Point's vines took six million and three seconds before validateVines learnt to stop at the first error)
    const WORK = 1e6;
    let landings = 0, puts = 0, strayMost = 0, rolls = 0, most = { work: 0, at: '' };
    const coastal = ordinary.filter((I) => PLANS[planFor(I).plan]?.kinds);
    for (const I of coastal) {
      const c = planFor(I), P = PLANS[c.plan];
      if (!P.kinds.includes(I.form?.kind || 'round')) errors.push(`${I.name}: the ${c.plan} plan on a ${I.form?.kind || 'round'} island (it suits ${P.kinds.join(', ')})`);
      if (!P.biomes.includes(I.biome)) errors.push(`${I.name}: the ${c.plan} plan on a ${I.biome} island`);
      if (c.lv < 2) errors.push(`${I.name}: its level changed with its plan, and is still at ${c.lv}`);
      for (const attempt of [0, 1]) {
        const C = startCoast(I, { attempt }, P.layout.spec);
        let most = 0, at = 0;
        for (let deg = 0; deg < 360; deg++) {
          const a = (deg * Math.PI) / 180;
          try { C.land(a); } catch (e) { errors.push(`${I.name} (${c.plan}): nowhere to land from ${deg}°`); break; }
          puts++;
          if (angOff(C.a0, a) > most) { most = angOff(C.a0, a); at = deg; }
        }
        strayMost = Math.max(strayMost, most);
        if (most > STRAY) errors.push(`${I.name} (${c.plan}): from ${at}° the rowboat puts in ${most.toFixed(0)}° round the shore from the ship (at most ${STRAY}°)`);
      }
      const home = Math.atan2(-I.z, -I.x), own = ((17 + ((I.id * 29) % 56)) * Math.PI) / 180;
      for (let k = 0; k < 4; k++) {
        const deg = k * 90 + (k ? (own * 180) / Math.PI : 0), L = await worldLayout(I, home + (deg * Math.PI) / 180);
        landings++; rolls += L.attempt;
        const what = `${I.name} (${c.plan}), landed on ${deg.toFixed(0)}° round from the side facing home`;
        if (L.work > most.work) most = { work: L.work, at: I.name };
        if (L.work > WORK) errors.push(`${what}: ${(L.work / 1e6).toFixed(1)} million steps of the controller to lay out (at most ${WORK / 1e6} million: a phone waits for every one)`);
        if (L.plan !== c.plan || !L.validation.ok) { errors.push(`${what}: ${L.wanted ? 'no room for it, laid out by ' + L.plan : L.validation.errors.slice(0, 2).join('; ')}`); continue; }
        if (angOff(L.a0, home + (deg * Math.PI) / 180) > STRAY || L.attempt >= 8) errors.push(`${what}: the rowboat put in ${angOff(L.a0, home + (deg * Math.PI) / 180).toFixed(0)}° round from the ship after ${L.attempt + 1} tries`);
        if (L.checkpoints.length < 3 || L.checkpoints.length > 5 || !L.vault || !L.chests.length) errors.push(`${what}: ${L.checkpoints.length} lanterns, ${L.vault ? 'a' : 'no'} vault, ${L.chests.length} chests`);
        if (L.ladders?.length && L.tier === 'easy') errors.push(`${I.name} (${c.plan}): a ladder on an easy island`);
        laysMoves(I, L, what);
        oldFloors(I, L, what);
        wades(L, what);
      }
    }
    // (18.5c) the other moves: laid where they fit, so not from every landing; but every one an island is given is laid from
    // one of its four at least (or it should not be handed out there: CANT in island-moves.js), and across the sea islands
    // with two moves and with three are real
    for (const I of ordinary) for (const m of I.moves.slice(1)) if (extra.ever.get(I.id + m) === false) errors.push(`${I.name} (${planFor(I).plan}): ${m}s after its ${I.moves[0]}, and lays none from any of its four landings`);
    if (extra.two.size < 20 || extra.three.size < 1) errors.push(`${extra.two.size} islands lay two moves or more and ${extra.three.size} three: away from home many should have two (at least 20, and one with three)`);
    if (towers.floors < 4) errors.push(`only ${towers.floors} crumbling floors on the world's towers with no ladder (${towers.n} tower layouts, ${towers.ladders} with a ladder)`);
    // (and the Falls on generated islands in every biome)
    {
      const rng = mulberry32(0xfa11);
      for (const biome of ASHORE_BIOMES) for (let i = 0; i < 2; i++) {
        const a = rng() * Math.PI * 2, dist = 300 + rng() * 6500;
        const I = { id: i + 1, seed: Math.floor(rng() * 100000), x: Math.cos(a) * dist, z: Math.sin(a) * dist, r: 60 + rng() * 160, biome, landmark: null };
        const L = layoutLevel(I, { landingAngle: rng() * Math.PI * 2, plan: 'falls' });
        if (L.plan === 'falls' && L.validation.ok) wades(L, `falls: ${biome} island seed ${I.seed}`);
      }
    }
    if (ledgePools.levels < 8 || !ledgePools.n || !ledgePools.ice) errors.push(`the Falls' pools: ${ledgePools.n} of water and ${ledgePools.ice} of ice on ${ledgePools.levels} levels: is the filter right?`);
    // islands whose level has changed are ordinary islands, by their names in the world, at a version past 0
    for (const [name, lv] of Object.entries(RELEVELED)) {
      if (!ordinary.some((I) => I.name === name)) errors.push(`RELEVELED names "${name}", which is not an ordinary island in the world`);
      if (!Number.isInteger(lv) || lv < 1) errors.push(`RELEVELED gives ${name} level ${lv}: a changed level is 1 or more`);
    }
    // Sprat Islet, landed on from 157.5° to 160.5°, failed all ten tries it once had (two pieces overlapping): it lays out now, and is climbed
    const sprat = ordinary.find((I) => I.name === 'Sprat Islet');
    for (let deg = 157.5; sprat && deg <= 160.5; deg += 0.5) {
      const L = layoutLevel(sprat, { landingAngle: (deg * Math.PI) / 180 });
      if (!L.validation.ok) errors.push(`Sprat Islet from ${deg}°, after ${L.attempt + 1} tries: ${L.validation.errors.slice(0, 2).join('; ')}`);
      else if (deg === 160) climber({ ...L, groundAt: L.T.groundAt, groundTag: L.T.groundTag, waterY: 0 }, generatedRoute(L), 'Sprat Islet from 160°', errors, 3); // (and climbed)
    }
    // ---- levels that are their own stay at 0
    for (const I of [...world.islands.filter((I) => I.landmark || secret.has(I.name)), { ...world.wreck, wreck: true }]) {
      if (levelVersion(I) !== 0) errors.push(`${I.name || 'the wreck'}: level version ${levelVersion(I)}; a level of its own stays at 0`);
    }
    // ---- saves
    const d = migrate({ ashore: { 3: { visited: true, coins: ['c1', 'c4'], caches: ['g0'], chest: true }, 7: { visited: true, coins: ['c2'], caches: [], chest: false, lv: 2 }, 9: null } });
    const old = d.ashore[3];
    if (old.lv !== 0 || !old.visited || !old.chest || old.coins.join() !== 'c1,c4' || old.caches.join() !== 'g0') errors.push('a record from before lv should be at level 0 with everything it had');
    if (d.ashore[7].lv !== 2 || d.ashore[9] !== null) errors.push('migrate changed a record that already had its lv (or one that is no record)');
    const kept = meetLevel(structuredClone(old), 0);
    if (kept.coins.length !== 2 || kept.caches.length !== 1 || !kept.chest || !kept.visited) errors.push('a record on the level it was made on should keep its coins, caches and chest');
    const moved1 = meetLevel(structuredClone(old), 1);
    if (!moved1.visited || !moved1.chest || moved1.coins.length || moved1.caches.length || moved1.lv !== 1) errors.push('a record from an older level should stay visited with its chest found, and its coins and caches start fresh');
    moved1.coins.push('c0');
    if (meetLevel(moved1, 1).coins.length !== 1) errors.push('a record met on its new level again was reset again');
    const fresh = meetLevel(null, 1);
    if (fresh.visited || fresh.chest || fresh.coins.length || fresh.caches.length || fresh.lv !== 1) errors.push('a new record should be unvisited, empty and at the level it is made on');
    const told = (o) => Object.entries(o).map(([k, n]) => `${n} ${k}`).join(', ');
    const nPlans = Object.keys(PLANS).length;
    return { errors, note: `${nPlans} plan${nPlans === 1 ? '' : 's'}; Climb lays out ${keys.length} test islands as before Phase 18; ${ordinary.length} ordinary islands in the world (${told(byPlan)}; ${told(tiers)}; ${told(versions)}), all laid out and climbed, ${Math.round(secs / Math.max(1, ordinary.length))} s each on average; no two islands within 1.5 km on the same plan and no shaped island on Climb; moves: ${moveNote}; each island's own laid from every landing and met first, its others ${extra.laid} times of ${extra.owed} (${extra.two.size} islands with two moves or more, ${extra.three.size} with three); ${towers.floors} crumbling floors on the towers with no ladder; ${coastal.length} islands on a plan that follows their coast or one for round islands, laid out from ${landings} landings (${rolls} re-rolls; ${(most.work / 1e6).toFixed(2)} million steps of the controller at most, ${most.at}), the rowboat put in from ${puts} bearings, ${strayMost.toFixed(0)}° from the ship at most; the Falls' ${ledgePools.n} pools up on the hill on ${ledgePools.levels} levels waded in from ${ledgePools.ways} sides and out again (and ${ledgePools.ice} of ice in the cold); landmarks, the wreck and the ridge walk at level 0; old saves keep visited and their chests` };
  },

  // The pressed-flower book (15.2, ashore/flowers.js): one flower on every island it grows on, in the game's
  // own world and on generated islands by every plan, where a test climber gets to it from the way up; none
  // on a port, the ridge walk or Tumbledown Key; every landmark's (and the Yeti's island's) at the spot its layout gives, reached by
  // the way it says; every kind named, drawn ashore and in the book, and growing somewhere; the book's
  // rewards real and its news told; old saves' records made good.
  async flowers(count = 3) {
    const errors = [];
    const { FLOWERS, FLOWER_KINDS, flowerOf, BOOK_REWARDS, HIS_BOOK, normalizeFlowers, bookPages, carried, everyKind, worldKinds, plainWalk } = await load('ashore/flowers.js');
    const { layoutLevel } = await load('ashore/modules.js');
    const { PLANS } = await load('ashore/plans.js');
    const { mulberry32 } = await load('util.js');
    const { ASHORE_BIOMES, SECRET_ISLANDS } = await load('config.js');
    const { FLOWER_TEXT, NEWS_LINES } = await load('home-text.js');
    const { NEWS, READY_KEYS } = await load('home-news.js');
    const { FLOWER_ART } = await load('ui/flower-pictures.js');
    const { STYLES } = await load('cosmetics.js');
    const { paintInfo } = await load('paints.js');
    const { migrate } = await load('save.js');
    const climber = await testClimber();
    // ---- every kind: a name, a picture in the book, a look ashore (flower-art.js needs three.js: read, not run), its colours
    const looks = source[join(SRC, 'ashore', 'flower-art.js')] || '';
    for (const k of FLOWER_KINDS) {
      const F = FLOWERS[k];
      if (!FLOWER_TEXT.names[k]) errors.push(`flower ${k}: no name in FLOWER_TEXT.names`);
      if (typeof FLOWER_ART[k] !== 'function' || !/<path|<circle|<ellipse/.test(FLOWER_ART[k]())) errors.push(`flower ${k}: no picture in ui/flower-pictures.js`);
      if (!new RegExp(`\\n  ${F.look}\\(F\\) \\{`).test(looks)) errors.push(`flower ${k}: its look "${F.look}" is not drawn in ashore/flower-art.js`);
      for (const c of ['petal', 'heart', 'leaf']) if (!/^#[0-9a-f]{6}$/i.test(F[c] || '')) errors.push(`flower ${k}: ${c} "${F[c]}" is not a colour`);
      if ([F.biome, F.landmark, F.moon, F.russet].filter(Boolean).length !== 1) errors.push(`flower ${k}: grows by a biome, a landmark, the moon or the russet isles, and only one`);
    }
    for (const b of ASHORE_BIOMES) if (!FLOWER_KINDS.some((k) => FLOWERS[k].biome === b)) errors.push(`no flower grows on ${b} islands`);
    // ---- the book's rewards: real items, news with Grandma's lines, never what her shawl waits for
    for (const R of BOOK_REWARDS) {
      if (R.cosmetic && !STYLES.some((s) => s.id === R.cosmetic)) errors.push(`book reward ${R.key}: no cosmetic "${R.cosmetic}"`);
      if (R.paint && !paintInfo(...R.paint.split(':'))?.earn) errors.push(`book reward ${R.key}: "${R.paint}" is not an earned paint`);
      if (!NEWS.some((n) => n.key === R.key && n.book)) errors.push(`book reward ${R.key}: no news for it in home-news.js (with book: true)`);
      if (!NEWS_LINES[R.key]?.did || !NEWS_LINES[R.key]?.says) errors.push(`book reward ${R.key}: Grandma has no lines for it (NEWS_LINES)`);
      if (READY_KEYS.includes(R.key)) errors.push(`book reward ${R.key}: her shawl would wait for the book`);
    }
    const his = BOOK_REWARDS.find((R) => R.at === HIS_BOOK + 1);
    if (!his) errors.push(`no reward for passing his ${HIS_BOOK} pages`);
    // ---- the game's own world: who has a flower, every kind grows, enough islands to pass his book
    const { world } = await realWorld();
    const secret = new Set(Object.values(SECRET_ISLANDS));
    const bare = new Set([SECRET_ISLANDS.ridge, SECRET_ISLANDS.tumbledown]); // (the Yeti's island has the cold biome's, at the plateau's rim)
    for (const I of world.islands) {
      const k = flowerOf(I);
      if (I.port && k) errors.push(`${I.name}: a port with a flower`);
      if (bare.has(I.name) && k) errors.push(`${I.name}: an island picked by name with a flower (nothing may point to the ridge walk; Tumbledown has none yet)`);
      if (I.name === SECRET_ISLANDS.yeti && k !== 'poppy') errors.push(`${I.name}: the Yeti's island should grow the cold biome's flower, not ${k}`);
      if (!I.port && !I.isReef && !I.wreck && !I.ashen && !bare.has(I.name) && ASHORE_BIOMES.has(I.biome) && !k) errors.push(`${I.name}: a landable island with no flower`);
      if (k && I.landmark && FLOWERS[k].landmark !== I.landmark) errors.push(`${I.name}: the ${k} on the ${I.landmark}`);
    }
    if (flowerOf({ ...world.wreck, wreck: true })) errors.push('the wreck has a flower');
    const kinds = worldKinds(world.islands), growing = world.islands.filter((I) => flowerOf(I)).length;
    // (the russet isles' flower grows only past the edge of the chart: the far sea's russet islands, 24.4; the far check climbs to it)
    for (const k of FLOWER_KINDS) if (!FLOWERS[k].russet && !kinds.includes(k)) errors.push(`no island in the world grows the ${k}`);
    if (kinds.some((k) => FLOWERS[k].russet)) errors.push('an island of the home sea grows the russet isles\' flower');
    {
      const { World } = await realWorld();
      const { FAR } = await load('config.js');
      const far = new World(FAR.seed, 'far'), russet = far.islands.filter((I) => I.russet && !I.port);
      if (!russet.length) errors.push('no russet island past the edge for its flower to grow on');
      for (const I of far.islands) {
        const k = flowerOf(I), own = FLOWER_KINDS.find((j) => FLOWERS[j].russet);
        if (I.port) { if (k) errors.push(`far island ${I.id}: the harbour with a flower`); }
        else if (I.russet && k !== own) errors.push(`far island ${I.id}: russet, growing the ${k} and not the ${own}`);
        else if (!I.russet && k && FLOWERS[k].russet) errors.push(`far island ${I.id}: not russet, growing the russet isles' flower`);
      }
    }
    if (his && growing < his.at) errors.push(`only ${growing} islands grow a flower: the book can't pass his ${HIS_BOOK} pages`);
    // ---- generated levels: exactly one flower, on its ground, a plain walk from the way up, and the climber gets there
    const reach = (I, L, what) => {
      const F = L.flower;
      if (!F || !['path', 'branch', 'summit'].includes(F.place)) { errors.push(`${what}: no flower (${F?.place})`); return 0; }
      const level = { ...L, groundAt: L.T.groundAt, groundTag: L.T.groundTag, waterY: 0 };
      if (F.place !== 'summit' && Math.abs(L.T.groundAt(F.x, F.z) - F.y) > 0.05) errors.push(`${what}: the flower is ${(F.y - L.T.groundAt(F.x, F.z)).toFixed(2)} m off the ground`);
      if (F.from && !plainWalk(L, F.from[0], F.from[1], F.x, F.z)) errors.push(`${what}: the way to the ${F.place} flower is not a plain walk`);
      const R = generatedRoute(L), spot = { type: 'ground', x: F.x, y: F.y, z: F.z };
      let nodes = [...R, spot];
      if (F.from) {
        let best = 0;
        R.forEach((n, i) => { if (Math.hypot(n.x - F.from[0], n.z - F.from[1]) < Math.hypot(R[best].x - F.from[0], R[best].z - F.from[1])) best = i; });
        nodes = [...R.slice(0, best + 1), { type: 'ground', x: F.from[0], z: F.from[1], y: L.T.groundAt(F.from[0], F.from[1]) }, spot];
      }
      return climber(level, nodes, `${what}, to the ${F.place} flower`, errors, 3);
    };
    const places = {};
    let secs = 0, islands = 0;
    for (const I of world.islands.filter((I) => flowerOf(I) && !I.landmark && !secret.has(I.name))) {
      const L = await worldLayout(I, Math.atan2(-I.z, -I.x));
      if (!L.validation.ok) continue; // (the plans check says why)
      places[L.flower?.place] = (places[L.flower?.place] || 0) + 1;
      secs += reach(I, L, `${I.name} (${L.plan}, ${L.tier})`);
      islands++;
    }
    let made = 0;
    for (const plan of Object.keys(PLANS)) for (const biome of ASHORE_BIOMES) {
      if (PLANS[plan].biomes && !PLANS[plan].biomes.includes(biome)) continue;
      const rng = mulberry32(1502);
      for (let i = 0; i < count; i++) {
        const a = rng() * Math.PI * 2, dist = 400 + (i + rng()) * (6400 / count);
        const I = { id: i + 1, seed: Math.floor(rng() * 100000), x: Math.cos(a) * dist, z: Math.sin(a) * dist, r: 60 + rng() * 160, biome, landmark: null };
        const L = layoutLevel(I, { landingAngle: rng() * Math.PI * 2, plan });
        if (!L.validation.ok) continue;
        secs += reach(I, L, `${plan}: ${biome} seed ${I.seed} (${L.tier})`);
        made++;
      }
    }
    // ---- the landmarks: at the spot their layouts give, reached from the route node `after` by the way it lists
    const marks = { grove: 'grove-layout.js:buildGroveLayout', arch: 'archway-layout.js:buildArchwayLayout', ruins: 'temple-layout.js:buildTempleLayout', volcano: 'cinderhorn-layout.js:buildCinderhornLayout', frost: 'frostspire-layout.js:buildFrostspireLayout' };
    for (const k of FLOWER_KINDS.filter((k) => FLOWERS[k].landmark)) {
      const lm = FLOWERS[k].landmark, [file, fn] = (marks[lm] || '').split(':');
      if (!file) { errors.push(`flower ${k}: no layout known for the ${lm} (add it to the flowers check)`); continue; }
      const L = (await load(`ashore/${file}`))[fn](), F = L.flower;
      if (!F || !Number.isInteger(F.after) || F.after < 0 || F.after >= L.route.length) { errors.push(`${file}: no flower, or no route node to leave from for it`); continue; }
      const way = (F.way || []).map((p) => (Array.isArray(p) ? { x: p[0], z: p[1] } : p)).map((p) => ({ type: 'ground', x: p.x, z: p.z, y: p.y ?? F.y }));
      secs += climber(L, [...L.route.slice(0, F.after + 1), ...way, { type: 'ground', x: F.x, y: F.y, z: F.z }], `the ${lm}'s ${k}`, errors, 2);
    }
    // ---- the Yeti's island: its own level (ashore/yeti-layout.js), the flower on the plateau's rim the same way
    {
      const L = (await load('ashore/yeti-layout.js')).buildYetiLayout(), F = L.flower;
      if (!F || !Number.isInteger(F.after) || F.after < 0 || F.after >= L.route.length) errors.push('yeti-layout.js: no flower, or no route node to leave from for it');
      else {
        const way = (F.way || []).map((p) => (Array.isArray(p) ? { x: p[0], z: p[1] } : p)).map((p) => ({ type: 'ground', x: p.x, z: p.z, y: p.y ?? F.y }));
        secs += climber(L, [...L.route.slice(0, F.after + 1), ...way, { type: 'ground', x: F.x, y: F.y, z: F.z }], `${SECRET_ISLANDS.yeti}'s poppy`, errors, 2);
      }
    }
    // ---- saves: an old save's record is made good, picked flowers ride in home, the book counts
    const old = migrate({ home: { lastDay: 4, told: [], gifts: [], noted: {} } });
    if (!old.home?.flowers || Object.keys(old.home.flowers.picked).length || Object.keys(old.home.flowers.pressed).length) errors.push('a save from before the book should get an empty record');
    const kept = migrate({ home: { lastDay: 4, told: [], gifts: [], noted: {}, flowers: { picked: { 12: 9 }, pressed: { 3: 2, 5: 4 } } } });
    if (carried(kept) !== 1 || bookPages(kept) !== 2 || kept.home.flowers.picked[12] !== 9) errors.push('a save lost its picked or pressed flowers through migrate');
    const far = normalizeFlowers({ picked: { 'far:4': 3 }, pressed: { 'far:12': 2, 6: 1, 'far:x': 2, 'home:3': 1 } });
    if (far.picked['far:4'] !== 3 || far.pressed['far:12'] !== 2 || far.pressed[6] !== 1 || 'far:x' in far.pressed || 'home:3' in far.pressed) errors.push('normalizeFlowers should keep a far island\'s flower by its far key (far:<id>) and nothing else that isn\'t an island');
    if (bookPages({ home: { flowers: far } }) !== 2) errors.push('a far page should count as a page of the book');
    const { farPages } = await load('ashore/flowers.js');
    if (farPages({ home: { flowers: far } }).map(([id]) => id).join() !== 'far:12') errors.push('farPages should list only the far ones');
    const bad = normalizeFlowers({ picked: { x: 3, 4: -1, 7: 'day' }, pressed: null });
    if (Object.keys(bad.picked).length || Object.keys(bad.pressed).length) errors.push('normalizeFlowers kept a broken entry');
    const every = Object.fromEntries(kinds.map((k) => [world.islands.find((I) => flowerOf(I) === k).id, 1]));
    if (!everyKind({ home: { flowers: { pressed: every } } }, world.islands, kinds)) errors.push('a page of every kind should be every kind');
    if (everyKind({ home: { flowers: { pressed: Object.fromEntries(Object.entries(every).slice(1)) } } }, world.islands, kinds)) errors.push('a kind short should not be every kind');
    const told = Object.entries(places).map(([p, n]) => `${n} ${p}`).join(', ');
    return { errors, note: `${FLOWER_KINDS.length} kinds, ${growing} islands in the world grow one; ${islands} of them (${told}) and ${made} generated islands climbed to their flower, the 5 landmarks' and the Yeti's island's, in ${Math.round(secs)} s; ${BOOK_REWARDS.length} rewards; old saves` };
  },

  // Set pieces (18.4, ashore/set-pieces.js): every kit named, drawn and inside its own ground, fitting biomes and plans
  // there are; one on every ordinary island in the game's own world (and the far sea) that fits its biome and its plan,
  // no two within APART alike, every kit on two or more; each one laid out on its island where the test climber walks
  // to it from the way (a Gorge's and a Sinkhole's down on the floor), and on generated islands by every plan and biome;
  // a model of it on the island at sea; the chart card's line; and the layout round it just as it was.
  async pieces(count = 2) {
    const errors = [];
    const SP = await load('ashore/set-pieces.js');
    const { SET_PIECES, PIECE_KINDS, APART, LOW, fits, piecesFor, pieceOf, seaSpot, FOOTING } = SP;
    const { PIECE_TEXT, pieceLine } = await load('set-piece-text.js');
    const { PLANS, planFor } = await load('ashore/plans.js');
    const { ordinaryIsland } = await load('ashore/island-moves.js');
    const { layoutLevel } = await load('ashore/modules.js');
    const { colliderPlan, insidePoly } = await load('ashore/kit.js');
    const { mulberry32 } = await load('util.js');
    const { ASHORE_BIOMES, FAR } = await load('config.js');
    const climber = await testClimber();
    // ---- every kit: words, a look, solids inside its ground, biomes and plans that are
    const art = ['set-piece-art.js', 'set-piece-more.js'].map((f) => source[join(SRC, 'ashore', f)] || '').join('\n');
    for (const k of PIECE_KINDS) {
      const K = SET_PIECES[k];
      if (!PIECE_TEXT.names[k]) errors.push(`set piece ${k}: no name in PIECE_TEXT.names`);
      if (!new RegExp(`\\n  ${k}\\(\\) \\{`).test(art)) errors.push(`set piece ${k}: not drawn in ashore/set-piece-art.js or set-piece-more.js`);
      for (const b of K.biomes) if (!ASHORE_BIOMES.has(b)) errors.push(`set piece ${k}: biome "${b}" is not one you land on`);
      for (const p of K.plans) if (!PLANS[p]) errors.push(`set piece ${k}: no plan called "${p}"`);
      if (!(K.keep >= K.r)) errors.push(`set piece ${k}: what grows keeps ${K.keep} m off, inside its ground (${K.r} m)`);
      for (const c of SP.pieceSolids(k, 0, 0, 0, 0.7)) {
        const pl = colliderPlan(c), far = Math.max(...pl.foot.map(([x, z]) => Math.hypot(x, z)));
        if (far > K.r + 1e-6) errors.push(`set piece ${k}: a solid reaches ${far.toFixed(2)} m out, past its ground (${K.r} m)`);
        if (pl.y0 > -FOOTING + 1e-6 && pl.y0 > -0.3) errors.push(`set piece ${k}: a solid starts ${pl.y0.toFixed(2)} m up, off the ground`);
      }
    }
    for (const p of Object.keys(PLANS)) if (!PIECE_TEXT.where[p]) errors.push(`plan ${p}: no words for where its set piece stands (PIECE_TEXT.where)`);
    for (const p of Object.keys(PLANS)) for (const b of PLANS[p].biomes || [...ASHORE_BIOMES]) if (!piecesFor({ biome: b }, p).length) errors.push(`no set piece fits a ${b} island on the ${p} plan`);
    // ---- the game's own world: one each, fitting, spread
    const { world, World, islandHeight } = await realWorld();
    const seas = [['home', world], ['far', new World(FAR.seed, 'far')]];
    const counts = {};
    for (const [sea, W] of seas) {
      const ordinary = W.islands.filter(ordinaryIsland), name = (I) => (sea === 'home' ? I.name : `far island ${I.id}`);
      for (const I of W.islands) {
        if (!ordinaryIsland(I)) { if (I.piece) errors.push(`${name(I)}: a set piece (${I.piece}) on an island with a level of its own, or none`); continue; }
        const plan = planFor(I).plan;
        if (!I.piece) { errors.push(`${name(I)} (${I.biome}, ${plan}): no set piece`); continue; }
        if (!fits(I.piece, I.biome, plan)) errors.push(`${name(I)}: the ${I.piece} doesn't fit a ${I.biome} island on the ${plan} plan`);
        if (planFor(I).piece !== I.piece || pieceOf(I) !== I.piece) errors.push(`${name(I)}: planFor and pieceOf don't give the world's set piece`);
        if (sea === 'home') counts[I.piece] = (counts[I.piece] || 0) + 1;
        if (sea === 'home' && !/^[A-Z].*\.$/.test(pieceLine(I.name, plan, I.piece) || '')) errors.push(`${I.name}: the chart's line "${pieceLine(I.name, plan, I.piece)}"`);
      }
      for (const I of ordinary) for (const J of ordinary) {
        if (J.id > I.id && I.piece && I.piece === J.piece && Math.hypot(I.x - J.x, I.z - J.z) < APART) errors.push(`${name(I)} and ${name(J)} are ${Math.round(Math.hypot(I.x - J.x, I.z - J.z))} m apart and both have the ${I.piece}`);
      }
    }
    for (const k of PIECE_KINDS) if ((counts[k] || 0) < 2) errors.push(`only ${counts[k] || 0} islands in the world have the ${k}`);
    // ---- laid out: where it stands, clear of what is there, and the climber walks to it from the way
    const reach = (I, L, what) => {
      const P = L.piece;
      if (!P) { errors.push(`${what}: no set piece laid out`); return 0; }
      if (LOW.includes(L.plan) && P.place !== 'low' && I.name) errors.push(`${what}: not down on the floor (${P.place}), but the chart says "${PIECE_TEXT.where[L.plan]}"`);
      if (SET_PIECES[P.kind].shore && I.name && (P.place !== 'shore' || L.T.groundTag(P.x, P.z) !== 'sand')) errors.push(`${what}: the ${P.kind} belongs on the shore, and stands on ${L.T.groundTag(P.x, P.z)} (${P.place})`);
      // nothing of the layout's under it
      const mine = P.colliders.map(colliderPlan);
      for (const [ci, pl] of L.colliders.map(colliderPlan).entries()) {
        if (mine.some((m) => m.y1 > pl.y0 + 0.05 && m.y0 < pl.y1 - 0.05 && (m.foot.some(([x, z]) => insidePoly(pl.foot, x, z)) || pl.foot.some(([x, z]) => insidePoly(m.foot, x, z))))) { errors.push(`${what}: the ${P.kind} stands in ${L.colliders[ci].type}/${L.colliders[ci].tag}`); break; }
      }
      for (const q of [...L.coins, ...L.caches, ...L.checkpoints, ...L.chests, ...(L.vault ? [L.vault] : []), ...(L.flower ? [L.flower] : [])]) {
        if (Math.hypot(q.x - P.x, q.z - P.z) < P.r) { errors.push(`${what}: the ${P.kind} stands on a coin, the gold, a lantern, the chest, the vault or the flower`); break; }
      }
      const level = { ...L, colliders: [...L.colliders, ...P.colliders], groundAt: L.T.groundAt, groundTag: L.T.groundTag, waterY: 0 };
      // (it leaves the way up from a point on one of its walks: between two of the route's ground nodes)
      const R = generatedRoute(L), [fx, fz] = P.way[0], fy = L.T.groundAt(fx, fz);
      let best = -1, bd = Infinity;
      for (let i = 1; i < R.length; i++) {
        const A = R[i - 1], B = R[i];
        if (Math.abs(A.y - fy) > 0.8 || Math.abs(B.y - fy) > 0.8) continue;
        const dx = B.x - A.x, dz = B.z - A.z, t = Math.max(0, Math.min(1, ((fx - A.x) * dx + (fz - A.z) * dz) / (dx * dx + dz * dz || 1))), d = Math.hypot(fx - A.x - dx * t, fz - A.z - dz * t);
        if (d < bd) { bd = d; best = i; }
      }
      // (1.5 m: a walk that starts where a jump lands starts beside the route's node there; the climber walks it all the same)
      if (best < 0 || bd > 1.5) { errors.push(`${what}: the way to the ${P.kind} doesn't leave from the way up (${bd.toFixed(1)} m off it)`); return 0; }
      const nodes = [...R.slice(0, best), ...P.way.map(([x, z]) => ({ type: 'ground', x, z, y: L.T.groundAt(x, z) })), { type: 'ground', ...P.stand }];
      return climber(level, nodes, `${what}, to the ${P.kind}`, errors, 3);
    };
    const places = {}, sea = {};
    let secs = 0, laid = 0, made = 0;
    for (const I of world.islands.filter(ordinaryIsland)) {
      const L = await worldLayout(I, Math.atan2(-I.z, -I.x)), what = `${I.name} (${L.plan}, ${L.tier})`;
      if (!L.validation.ok) continue; // (the plans check says why)
      if (L.piece?.kind !== I.piece) errors.push(`${what}: laid out with the ${L.piece?.kind}, not its ${I.piece}`);
      places[L.piece?.place] = (places[L.piece?.place] || 0) + 1;
      secs += reach(I, L, what);
      laid++;
      // at sea, on the island's high ground
      const at = seaSpot(I, I.piece, (x, z) => islandHeight(I, I.x + x, I.z + z));
      if (!at) errors.push(`${I.name}: nowhere on its high ground at sea for the ${I.piece}`);
      else sea.high = Math.max(sea.high || 0, at.y), sea.low = Math.min(sea.low ?? Infinity, at.y);
    }
    for (const plan of Object.keys(PLANS)) for (const biome of ASHORE_BIOMES) {
      if (PLANS[plan].biomes && !PLANS[plan].biomes.includes(biome)) continue;
      const rng = mulberry32(1804);
      for (let i = 0; i < count; i++) {
        const a = rng() * Math.PI * 2, dist = 400 + (i + rng()) * (6400 / count);
        const I = { id: i + 1, seed: Math.floor(rng() * 100000), x: Math.cos(a) * dist, z: Math.sin(a) * dist, r: 60 + rng() * 160, biome, landmark: null };
        const L = layoutLevel(I, { landingAngle: rng() * Math.PI * 2, plan });
        if (!L.validation.ok || L.plan !== plan) continue;
        if (!fits(L.piece?.kind, biome, plan)) errors.push(`${plan}: ${biome} seed ${I.seed}: the ${L.piece?.kind}, which doesn't fit`);
        secs += reach(I, L, `${plan}: ${biome} seed ${I.seed} (${L.tier})`);
        made++;
      }
    }
    const told = (o) => Object.entries(o).map(([k, n]) => `${n} ${k}`).join(', ');
    return { errors, note: `${PIECE_KINDS.length} kits (${told(counts)} in the world), no two alike within ${APART / 1000} km, the far sea's too; ${laid} islands (${told(places)}) and ${made} generated ones walked to theirs in ${Math.round(secs)} s; at sea on ground ${sea.low?.toFixed(0)} to ${sea.high?.toFixed(0)} m up` };
  },

  // The Elder Grove: the layout keeps its design limits, and a test climber
  // (the real controller, steered by a simple pilot) gets from the beach to
  // the owl bough at a walk, and on up to the crown.
  async grove() {
    const { buildGroveLayout, validateGrove, footGap, nodeFoot, supportAt } = await load('ashore/grove-layout.js');
    const { CharacterController } = await load('ashore/controller.js');
    const { ASHORE } = await load('config.js');
    const L = buildGroveLayout();
    const v = validateGrove(L);
    const errors = [...v.errors];
    const climber = await testClimber();
    // a missed hop gets a second try at the other pace, as on Archway Isle
    const climb = (nodes, label) => climber(L, nodes, label, errors, 2);
    // Holding the stick along a ledge must carry you up its little steps without
    // steering: the risers meet you at a slant, and you must not slide off them.
    const R = L.route;
    for (let i = 0; i + 3 < R.length; i++) {
      const joined = (k) => R[i + k].piece?.kind === 'bark' && (k === 0 || (R[i + k].y - R[i + k - 1].y <= ASHORE.stepUp && footGap(nodeFoot(R[i + k - 1]), nodeFoot(R[i + k])) < 0.05));
      if (![0, 1, 2, 3].every(joined)) continue;
      const ctl = new CharacterController(L, ASHORE), a0 = Math.atan2(R[i].z, R[i].x);
      ctl.teleport(R[i].x, R[i].y + 0.05, R[i].z, 0);
      let far = 0;
      for (let k = 0; k < 60; k++) {
        const a = Math.atan2(ctl.pos.z, ctl.pos.x);
        ctl.update(1 / 60, { wishX: -Math.sin(a), wishZ: Math.cos(a) });
        far = Math.max(far, Math.hypot(ctl.pos.x, ctl.pos.z) - Math.hypot(R[i].x, R[i].z));
      }
      const turned = Math.atan2(Math.sin(Math.atan2(ctl.pos.z, ctl.pos.x) - a0), Math.cos(Math.atan2(ctl.pos.z, ctl.pos.x) - a0));
      if (turned < 0.4 || far > 0.5) errors.push(`main[${i}]: walking along the ledge stalls or slides out (turned ${turned.toFixed(2)}, drifted ${far.toFixed(2)} m)`);
    }
    const main = climb(L.route, 'main');
    const crown = climb(L.crown, 'crown');
    const s = v.stats;
    return { errors, note: `${s.pieces} pieces, ${s.coins} coins; to the owl bough in ${main.toFixed(0)} s (${s.jumps} jumps), the crown in ${crown.toFixed(0)} s more (${s.crownJumps} jumps); ${climber.stats.retries} hops needed a second try` };
  },

  // Archway Isle: the layout keeps its design limits, and a test climber gets
  // from the cove over the arch, and on up the seaward stack.
  async archway() {
    const { buildArchwayLayout, validateArchway } = await load('ashore/archway-layout.js');
    const L = buildArchwayLayout();
    const v = validateArchway(L);
    const errors = [...v.errors];
    // the story: the chest's piece exists, and the journal kept here has its step text
    const { STYLES } = await load('cosmetics.js');
    const { STEPS } = await load('story-text.js');
    for (const c of L.chests) if (c.cosmetic && !STYLES.some((s) => s.id === c.cosmetic)) errors.push(`chest: no cosmetic "${c.cosmetic}"`);
    const step = STEPS.ashore[L.spots.journal?.id];
    if (!step?.text || !step.noAnchor || !step.where) errors.push(`story: STEPS.ashore.${L.spots.journal?.id} needs text, noAnchor and where`);
    const climber = await testClimber();
    const main = climber(L, L.route, 'main', errors, 2);
    const stack = climber(L, L.stack, 'stack', errors, 2);
    const s = v.stats;
    return { errors, note: `${s.pieces} pieces, ${s.coins} coins; cove to the east arm in ${main.toFixed(0)} s (${s.jumps} jumps), the stack in ${stack.toFixed(0)} s more (${s.stackJumps} jumps); ${climber.stats.retries} hops needed a second try` };
  },

  // The Sunken Temple: the layout keeps its design limits, and a test climber
  // gets from the beach to the treasury, out by the breach, and up the gable.
  async temple() {
    const { buildTempleLayout, validateTemple } = await load('ashore/temple-layout.js');
    const L = buildTempleLayout();
    const v = validateTemple(L);
    const errors = [...v.errors];
    const { STYLES } = await load('cosmetics.js');
    const { STEPS, LINES } = await load('story-text.js');
    for (const c of L.chests) if (c.cosmetic && !STYLES.some((s) => s.id === c.cosmetic)) errors.push(`chest: no cosmetic "${c.cosmetic}"`);
    const step = STEPS.ashore[L.spots.journal?.id];
    if (!step?.text || !step.noAnchor || !step.noRefit || !step.where) errors.push(`story: STEPS.ashore.${L.spots.journal?.id} needs text, noAnchor, noRefit and where`);
    for (const s of L.spots.looks) if (!LINES[s.text] && !LINES[`temple${s.text[0].toUpperCase()}${s.text.slice(1)}`]) errors.push(`story: no line for the ${s.id} spot`);
    const climber = await testClimber();
    const main = climber(L, L.route, 'main', errors, 2);
    const out = climber(L, L.out, 'out', errors, 2);
    const gable = climber(L, L.gable, 'gable', errors, 2);
    const s = v.stats;
    return { errors, note: `${s.pieces} pieces, ${s.coins} coins; beach to the treasury in ${main.toFixed(0)} s (${s.jumps} jumps), out by the breach in ${out.toFixed(0)} s, the gable in ${gable.toFixed(0)} s (${s.gableJumps} jumps); ${climber.stats.retries} hops needed a second try` };
  },

  // Mount Cinderhorn: the layout keeps its design limits (the vents' throws
  // among them), and a test climber gets from the beach to the knoll in the
  // crater, out by the chimney, and along the crest and up the Horn.
  async cinderhorn() {
    const { buildCinderhornLayout, validateCinderhorn } = await load('ashore/cinderhorn-layout.js');
    const L = buildCinderhornLayout();
    const v = validateCinderhorn(L);
    const errors = [...v.errors];
    const { STYLES } = await load('cosmetics.js');
    const { STEPS, LINES } = await load('story-text.js');
    for (const c of L.chests) if (c.cosmetic && !STYLES.some((s) => s.id === c.cosmetic)) errors.push(`chest: no cosmetic "${c.cosmetic}"`);
    const step = STEPS.ashore[L.spots.journal?.id];
    if (!step?.text || !step.noAnchor || !step.noRefit || !step.where) errors.push(`story: STEPS.ashore.${L.spots.journal?.id} needs text, noAnchor, noRefit and where`);
    for (const s of L.spots.looks) if (!LINES[`cinder${s.text[0].toUpperCase()}${s.text.slice(1)}`]) errors.push(`story: no line for the ${s.id} spot`);
    const climber = await testClimber();
    const before = climber.stats.launches;
    const main = climber(L, L.route, 'main', errors, 2);
    const out = climber(L, L.out, 'out', errors, 2);
    const horn = climber(L, L.horn, 'horn', errors, 2);
    const s = v.stats;
    if (climber.stats.launches - before < s.launches + s.outLaunches) errors.push(`the climber was thrown ${climber.stats.launches - before} times, but the routes have ${s.launches + s.outLaunches} vents`);
    return { errors, note: `${s.pieces} pieces, ${s.coins} coins, ${s.crumbles} that crumble; beach to the knoll in ${main.toFixed(0)} s (${s.jumps} jumps, ${s.launches} throws), out by the chimney in ${out.toFixed(0)} s (${s.outLaunches} throws), the Horn in ${horn.toFixed(0)} s (${s.hornJumps} jumps); ${climber.stats.retries} hops needed a second try` };
  },
  // The mountain wakes (eruption-rules.js, Phase 13): every volley leaves a way out for
  // the slowest rudder, loaded; a hit costs what the plan's table says; the two islands
  // are where the plan says, with a dock each, a clear channel between and plain sea all
  // round; raising Saltmarsh's mountain moved nothing else in the world; the eruption
  // waits while something else needs either island; and saves load asleep.
  async eruption() {
    const errors = [];
    const expect = (ok, msg) => { if (!ok) errors.push(msg); };
    const R = await load('eruption-rules.js');
    const { OMENS } = await load('eruption-text.js');
    const { ERUPTION, UPGRADES, ROUGH, LAND_RANGE } = await load('config.js');
    const Z = await load('sea-zones.js');
    const { migrate } = await load('save.js');
    const { mulberry32 } = await load('util.js');

    // ---- the helm is boat.js's own (the rules sail a boat on paper to prove the way out)
    const boatSrc = source[join(SRC, 'boat.js')];
    const turn = boatSrc.match(/const turnRate = \(([\d.]+) \+ ([\d.]+) \* Math\.min\(1, Math\.abs\(this\.speed\) \/ (\d+)\)\) \* ([\d.]+) \* up\.rudder;/);
    const lag = boatSrc.match(/this\.rudder = damp\(this\.rudder, ctl\.steer, (\d+), dt\);/), drag = boatSrc.match(/this\.speed \*= 1 - Math\.abs\(this\.rudder\) \* ([\d.]+) \* dt;/);
    const ease = boatSrc.match(/const rate = target > this\.speed \? [\d.]+ : ([\d.]+) \+ Math\.abs\(this\.speed\) \* ([\d.]+);/);
    if (!turn || !lag || !drag || !ease) errors.push("boat.js: can't find how the boat turns and slows (update this check and HELM in eruption-rules.js)");
    else {
      const H = R.HELM, theirs = [+turn[1], +turn[2], +turn[3], +turn[4], +lag[1], +drag[1], +ease[1], +ease[2]], ours = [H.slow, H.fast, H.at, H.rate, H.lag, H.drag, H.ease, H.easeV];
      expect(theirs.join() === ours.join(), `HELM in eruption-rules.js (${ours.join(', ')}) is not how boat.js turns a boat (${theirs.join(', ')})`);
    }
    const slowest = Math.min(...UPGRADES.find((U) => U.key === 'rudder').tiers.map((T) => T.value));
    expect(R.slowestRudder() === slowest && UPGRADES.find((U) => U.key === 'rudder').tiers[0].value === slowest, 'the slowest rudder should be the first tier');

    // ---- the trips: three, each worse than the last
    expect(R.TRIPS === 3 && ERUPTION.people % R.TRIPS === 0 && ERUPTION.carry <= R.perTrip(), 'three trips, the town shared evenly between them, and a boatload no more than a trip\'s share');
    for (let t = 2; t <= R.TRIPS; t++) {
      const a = R.tripFacts(t - 1), b = R.tripFacts(t);
      expect(b.every[1] <= a.every[0] && b.every[0] < a.every[0] && b.warn < a.warn && b.stray[1] < a.stray[0] && b.severity > a.severity, `trip ${t} should be worse than trip ${t - 1}: sooner volleys, less warning, more strays, a rougher sea`);
    }
    for (let t = 1; t <= R.TRIPS; t++) {
      const T = R.tripFacts(t);
      expect(Math.abs(T.shots.reduce((s, p) => s + p, 0) - 1) < 1e-9, `trip ${t}: the odds of a volley's size should add up to 1`);
      expect(ROUGH.floor[T.severity] > 0, `trip ${t}: severity ${T.severity} has no swell in ROUGH`);
    }
    expect(R.tripFacts(0).every === null && R.volleyGap(0, Math.random) === Infinity && R.strayGap(0, Math.random) === Infinity, 'at rest nothing should fall');
    expect(R.tripFacts(3).wave && !R.tripFacts(1).wave && !R.tripFacts(2).wave, 'the great wave belongs to trip 3 alone');
    expect(ERUPTION.direct < ERUPTION.near && ERUPTION.wall < 2 * ERUPTION.near && ERUPTION.gap > 0, 'a volley\'s wall should have no hole in it, and its gap should be open water');
    const count = (list) => JSON.stringify(R.tally(list));
    expect(count([true, true, true]) === JSON.stringify({ you: 3 * ERUPTION.carry, sable: ERUPTION.people - 3 * ERUPTION.carry, safe: ERUPTION.people, of: ERUPTION.people }), `three trips landed should bring everyone ashore: ${count([true, true, true])}`);
    expect(R.tally([true, false]).you === ERUPTION.carry && R.tally([true, false]).safe === 2 * R.perTrip() && R.tally([false, false, false]).sable === ERUPTION.people, 'a boatload pulled out of the water should count as Sable\'s, and nobody should be lost');

    // ---- always a way out. A second pilot, written here and stepped as the game steps
    // (60 a second), sails the slowest rudder, loaded, out of every volley: with the speed
    // held, with the wind spilled, and with the boat picking speed up through the turn.
    const pilot = (boat, steer, seconds, how) => {
      let { x, z, heading: h, speed: v } = boat, r = 0;
      const k = slowest * ERUPTION.loaded.turn, dt = 1 / 60, top = boat.speed * 1.3 + 2;
      for (let t = 0; t < seconds - 1e-9; t += dt) {
        const s = t < ERUPTION.react - 1e-9 ? 0 : steer;   // the helm goes over a moment after the ring shows
        r = s + (r - s) * Math.exp(-(+lag?.[1] || 6) * dt);
        if (how === 'slack') v += (0 - v) * (1 - Math.exp(-(0.1 + Math.abs(v) * 0.011) * dt));
        if (how === 'gain') v += (top - v) * (1 - Math.exp(-0.45 * dt));
        h -= r * (0.35 + 0.65 * Math.min(1, Math.abs(v) / 8)) * 0.85 * k * dt;
        v *= 1 - Math.abs(r) * 0.08 * dt;
        x += Math.sin(h) * v * dt; z += Math.cos(h) * v * dt;
      }
      return { x, z };
    };
    const clearance = (boat, shots, steer, how) => Math.min(...shots.map((S) => { const p = pilot(boat, steer, S.t, how); return Math.hypot(p.x - S.x, p.z - S.z); }));
    const rng = mulberry32(1313);
    let volleys = 0, tightest = Infinity, gained = 0;
    const aimedFrom = [0, 0, 0, 0], at12 = [0, 1, 2, 3].map(() => ({ aimed: 0, of: 0 }));
    for (let trip = 1; trip <= R.TRIPS; trip++) {
      for (let speed = 0; speed <= 36; speed += 1.5) {
        let laidOff = false;
        for (let n = 0; n < 24; n++) {
          const boat = { x: 3500 + rng() * 200, z: 900 + rng() * 200, heading: rng() * Math.PI * 2, speed };
          const V = R.volley(boat, trip, rng);
          volleys++;
          const T = R.tripFacts(trip);
          expect(V.shots.length >= 1 && V.shots.length <= T.shots.length && V.warn === T.warn && V.shots.every((S) => S.t >= T.warn), `trip ${trip}: a volley of ${V.shots.length} with ${V.warn} s of warning is not what the trip has`);
          const out = R.wayOut(boat, V.shots, slowest, true, V.side);
          const worst = out === null ? -1 : Math.min(clearance(boat, V.shots, out, 'held'), clearance(boat, V.shots, out, 'slack'));
          if (!(worst > ERUPTION.near)) { errors.push(`trip ${trip}, ${speed} m/s: a volley of ${V.shots.length} leaves no way out for the slowest rudder (the best helm ends ${worst.toFixed(1)} m from a fireball; a near miss reaches ${ERUPTION.near} m)`); continue; }
          tightest = Math.min(tightest, worst);
          if (clearance(boat, V.shots, out, 'gain') > ERUPTION.near) gained++;
          if (V.aimed && speed >= 12) { at12[trip].of++; if (V.off === 0) at12[trip].aimed++; }
          if (!V.aimed) expect(V.off >= ERUPTION.wide, `trip ${trip}: a warning volley should land at least ${ERUPTION.wide} m ahead`);
          else if (V.off > 0) laidOff = true;
          else {
            // truly aimed: hold the course and it lands on the hull; a volley of three has its gap on the side it says
            const held = pilot(boat, 0, V.shots[0].t, 'held');
            expect(R.hitKind(Math.hypot(held.x - V.shots[0].x, held.z - V.shots[0].z)) === 'direct', `trip ${trip}, ${speed} m/s: an aimed fireball should land on a boat that holds its course`);
            if (V.shots.length === 3) expect(out === V.side, `trip ${trip}, ${speed} m/s: the way out of a volley of three should be through its gap (helm ${V.side}), not helm ${out}`);
          }
          const S = R.stray(boat, trip, rng);
          expect(Math.hypot(S.x - boat.x, S.z - boat.z) <= ERUPTION.reach && R.wayOut(boat, [S]) !== null && !S.aimed, `trip ${trip}, ${speed} m/s: a stray should fall in sight of the boat and leave it a way out`);
        }
        if (laidOff) aimedFrom[trip] = speed + 1.5;
      }
      expect(at12[trip].aimed >= at12[trip].of * 0.75, `trip ${trip}: only ${at12[trip].aimed} of ${at12[trip].of} aimed volleys land on a boat making 12 m/s or more that holds its course; the expected boat should be in danger at an ordinary 12 m/s`);
    }
    expect(gained > volleys * 0.9, `only ${gained} of ${volleys} ways out still work if the boat picks up speed in the turn`);
    // a boat lying still is never trapped, and a made-up trap is seen for what it is
    const still = { x: 0, z: 0, heading: 1, speed: 0 };
    expect(R.wayOut(still, [{ x: 3, z: 3, t: 2.5 }]) === null, 'wayOut should say there is none for a boat lying still under a fireball');
    expect(R.volley(still, 3, rng).off > 0, 'a volley should be laid off a boat that is lying still');

    // ---- what a hit costs: the plan's table, by hull tier, and never more than 30% off
    const table = [[2, 14, 4], [3, 12.6, 3.6], [4, 11.2, 3.2], [5, 9.8, 2.8]];
    for (const [hull, direct, near] of table) {
      const d = R.hitShare('direct', hull) * 100, n = R.hitShare('near', hull) * 100;
      expect(Math.abs(d - direct) < 1e-9 && Math.abs(n - near) < 1e-9, `hull ${hull}: a direct hit should cost ${direct}% and a near miss ${near}%, not ${d.toFixed(2)}% and ${n.toFixed(2)}%`);
    }
    const top = UPGRADES.find((U) => U.key === 'hull').tiers.length - 1;
    for (let hull = 0; hull <= top + 3; hull++) {
      const s = R.hitShare('direct', hull), base = ERUPTION.share.direct;
      expect(s <= base + 1e-12 && s >= base * (1 - ERUPTION.hull.most) - 1e-12 && (hull === 0 || s <= R.hitShare('direct', hull - 1) + 1e-12), `hull ${hull}: the share should fall with the hull's tier, and by no more than ${ERUPTION.hull.most * 100}%`);
    }
    const keels = UPGRADES.find((U) => U.key === 'keel').tiers.map((T) => T.value);
    expect(ERUPTION.keel < ROUGH.keel && keels.every((k, i) => Math.abs(R.hitShare('direct', 2, k) - 0.14 * (1 - k * 0.3)) < 1e-9 && (i === 0 || R.hitShare('direct', 2, k) < R.hitShare('direct', 2, keels[i - 1]))), 'the keel should count for 0.3 of itself: less than in rough water, and more keel should still cost less');
    expect(R.hitShare('direct', top, keels[keels.length - 1]) > 0.06, 'the best boat should still feel a direct hit');
    expect(R.hitKind(0) === 'direct' && R.hitKind(ERUPTION.direct) === 'direct' && R.hitKind(ERUPTION.direct + 0.1) === 'near' && R.hitKind(ERUPTION.near) === 'near' && R.hitKind(ERUPTION.near + 0.1) === null && R.hitShare(null, 2) === 0, 'a hit is direct, near or a column of steam, by how far off it lands');
    expect(R.patched(10, 220) === 220 * ERUPTION.patch && R.patched(200, 220) === 200 && ERUPTION.rescue > ERUPTION.patch, 'a hull under the patch line is patched up to it, a sounder one left alone, and a rescue leaves a little more');

    // ---- the two islands, in the world as the game builds it
    const { world, islandHeight, edgeFactor } = await realWorld();
    const A = world.islands[ERUPTION.from], B = world.islands[ERUPTION.to];
    const near = (v, want, by) => Math.abs(v - want) <= by;
    expect(A?.name === 'Saltmarsh Harbor' && A.port && A.biome === 'temperate' && near(A.x, 3300, 1) && near(A.z, 1100, 1) && near(A.r, 177, 2), `island ${ERUPTION.from} should be Saltmarsh Harbor, a temperate port at 3300, 1100: it is ${A?.name} at ${Math.round(A?.x)}, ${Math.round(A?.z)}`);
    expect(B?.name === 'Saffron Reach' && !B.port && B.biome === 'tropical' && near(B.x, 3951, 1) && near(B.z, 744, 1) && near(B.r, 139, 2), `island ${ERUPTION.to} should be Saffron Reach, a tropical island at 3951, 744: it is ${B?.name} at ${Math.round(B?.x)}, ${Math.round(B?.z)}`);
    let note = 'no islands';
    if (A?.dock && B) {
      // the mountain: as tall as the plan says, on the shore, the dock and the town it had as a hill
      let peak = -Infinity;
      for (let x = -40; x <= 40; x += 2) for (let z = -40; z <= 40; z += 2) peak = Math.max(peak, islandHeight(A, A.x + x, A.z + z));
      expect(A.peak === ERUPTION.peak && A.mountain && peak > 85 && peak < 105, `Saltmarsh's mountain should stand about 95 m: it stands ${peak.toFixed(0)} m`);
      for (let k = 0; k < 72; k++) {
        const a = (k / 72) * Math.PI * 2, re = A.r * edgeFactor(A, a), at = (d) => islandHeight(A, A.x + Math.cos(a) * d, A.z + Math.sin(a) * d);
        if (!(at(re + 0.5) < 0 && at(re - 0.5) > 0)) { errors.push(`Saltmarsh's shore has moved at ${Math.round((a * 180) / Math.PI)}°`); break; }
      }
      let pond = Infinity;
      for (let k = 0; k < 6000; k++) { const a = k * 2.399, d = A.r * edgeFactor(A, a) * (0.05 + 0.9 * ((k * 0.618) % 1)); pond = Math.min(pond, islandHeight(A, A.x + Math.cos(a) * d, A.z + Math.sin(a) * d)); }
      expect(pond > 0.5, `Saltmarsh's mountain has a hollow that goes down to ${pond.toFixed(1)} m: the sea would show through the land`);
      expect(near(A.dock.x, 3356.54, 0.01) && near(A.dock.z, 924.16, 0.01) && near(A.treasure.x, 3294.55, 0.01) && near(A.treasure.z, 1240.87, 0.01), `Saltmarsh's dock and treasure should be where they were before the mountain: ${A.dock.x.toFixed(2)}, ${A.dock.z.toFixed(2)} and ${A.treasure.x.toFixed(2)}, ${A.treasure.z.toFixed(2)}`);
      // the town under the mountain (Phase 14.3): laid out on the mountain's foot, which `towns` holds to every rule a town keeps
      const town = (await load('town-layout.js')).layoutTown(A);
      expect(!!town && town.lots.length >= 35 && town.feature?.kind === 'bellTower', `Saltmarsh should have its town and its bell tower on the mountain's foot: ${town ? town.lots.length + ' buildings' : 'none'}`);
      const huts = town ? town.lots.map((K) => K.floor) : [0];

      // (that nothing else in the world moved is `forms`' to check now, against tools/world-baseline.json: islands with
      // shapes keep their places but not where their treasure and sea stacks lie, which a fingerprint here can't allow for)

      // the jetty: a dock on Saffron Reach's near shore, in water a boat can lie in, clear of its treasure and stacks
      const D = A.dock, J = B.dock;
      expect(!!J && B.jetty === true && world.ports.every((P) => P !== B), 'Saffron Reach should have a jetty, and still not be a port');
      if (J) {
        const depth = (x, z) => Math.max(...world.islands.map((I) => islandHeight(I, x, z)));
        const facing = Math.cos(J.angle - Math.atan2(D.z - B.z, D.x - B.x));
        expect(facing > 0.8, 'the jetty should be on the shore that faces Saltmarsh\'s dock');
        expect(depth(J.x, J.z) < -4 && depth(D.x, D.z) < -4, `a boat should float beside both docks: the water is ${(-depth(D.x, D.z)).toFixed(1)} m and ${(-depth(J.x, J.z)).toFixed(1)} m deep`);
        expect(Math.hypot(B.treasure.x - J.x, B.treasure.z - J.z) > 80 && [...B.rocks, ...A.rocks].every((K) => Math.hypot(K.x - J.x, K.z - J.z) > 40 + K.r), 'the jetty should be clear of Saffron Reach\'s treasure and of every sea stack');
        // the channel: far enough apart for three round trips to mean something, and a straight run of deep water
        const cross = Math.hypot(D.x - J.x, D.z - J.z), apart = Math.hypot(A.x - B.x, A.z - B.z);
        expect(near(apart, 742, 3) && cross > 400 && cross < 700, `the islands should be 742 m apart and the crossing 400-700 m: they are ${apart.toFixed(0)} m and ${cross.toFixed(0)} m`);
        let shallowest = -Infinity, rock = false;
        for (let k = 0; k <= 60; k++) {
          const x = D.x + (J.x - D.x) * (k / 60), z = D.z + (J.z - D.z) * (k / 60);
          shallowest = Math.max(shallowest, depth(x, z));
          if (k > 2 && k < 58 && world.rockHit(x, z, 12)) rock = true;
        }
        expect(shallowest < -4 && !rock, `the straight run from dock to jetty should be deep and clear: it shoals to ${(-shallowest).toFixed(1)} m${rock ? ' and meets a rock' : ''}`);
        expect(world.reefs.every((K) => Math.hypot(K.x - (D.x + J.x) / 2, K.z - (D.z + J.z) / 2) > cross / 2 + K.bound + 60), 'no reef should lie in the channel');
        // plain sea: no rough water, no home waters, over both islands, both docks and the channel
        Z.placeSeaZones(world.islands);
        const pts = [[D.x, D.z], [J.x, J.z]];
        for (const I of [A, B]) for (let k = 0; k < 24; k++) pts.push([I.x + Math.cos(k) * (I.bound + LAND_RANGE + 100), I.z + Math.sin(k) * (I.bound + LAND_RANGE + 100)]);
        for (let k = 0; k <= 20; k++) pts.push([D.x + (J.x - D.x) * (k / 20), D.z + (J.z - D.z) * (k / 20)]);
        const odd = pts.map(([x, z]) => Z.seaAt(x, z)).find((S) => S.rough || S.shallow || S.zone || S.floor);
        expect(!odd && Z.bandAt(A.x, A.z) !== 'home' && Z.bandAt(B.x, B.z) !== 'home', `the two islands and the channel should be in plain sea: ${JSON.stringify(odd)}`);
        // no landmark near; and the rule that every rough zone has a port within 2,000 m holds for the Cinder Rip with the port moved
        const marks = world.islands.filter((I) => I.landmark);
        for (const M of marks) for (const I of [A, B]) expect(Math.hypot(M.x - I.x, M.z - I.z) > 1500, `${M.name} is within 1,500 m of ${I.name}`);
        const rip = Z.SEA_ZONES.find((K) => K.id === 'rip'), toRip = (I) => Math.hypot(I.x - rip.x, I.z - rip.z) - (rip.outer + rip.fade);
        expect(rip && toRip(B) < toRip(A) && toRip(B) <= 2000, `with the port moved to Saffron Reach the Cinder Rip should still have it within 2,000 m (it is ${Math.round(toRip(B))} m; Saltmarsh is ${Math.round(toRip(A))} m)`);
        note = `Saltmarsh's mountain ${peak.toFixed(0)} m, its town's ${huts.length} buildings at ${Math.min(...huts).toFixed(0)}-${Math.max(...huts).toFixed(0)} m; dock to jetty ${cross.toFixed(0)} m of water at least ${(-shallowest).toFixed(0)} m deep`;
      }
    }

    // ---- when it opens: after the relic scramble, on a new day, with nothing of Sable's live and both islands free
    const ready = { stage: 'none', chapter: 5, day: 9, metDay: 8, live: false, busy: [3, 40] };
    const waits = (o) => R.waitsFor({ ...ready, ...o });
    expect(waits({}) === null && R.canOpen(ready) && R.canOpen({ ...ready, stage: 'omen' }) && R.canOpen({ ...ready, chapter: 8 }), 'the eruption should open when everything holds, in a save that has heard the rumble, and in an old save already past chapter 5');
    expect(waits({ chapter: 4 }) === 'scramble' && waits({ metDay: 9 }) === 'day' && waits({ live: true }) === 'sable', 'the eruption should wait for the relic scramble, for a new day and for Sable to be free');
    expect(waits({ busy: [ERUPTION.to] }) === 'island' && waits({ busy: [1, ERUPTION.from] }) === 'island', 'the eruption should wait while the relic scramble, a refit fitting or a quest needs either island');
    expect(['called', 'run', 'done'].every((stage) => waits({ stage }) === 'opened'), 'the eruption should open only once');
    expect(!R.dismastedCanOpen({ stage: 'run' }) && !R.dismastedCanOpen(null) && R.dismastedCanOpen({ stage: 'done' }), 'Dismasted should wait until the eruption is done');

    // ---- saves: one from before loads asleep; whatever is saved comes back whole; the port follows the town
    const blank = JSON.stringify(R.blankEruption());
    for (const old of [{}, { v: 1, banked: 40 }, { eruption: null }, { eruption: 'x' }, { eruption: { stage: 'boiling', trip: 9, you: -4, sable: 'many' } }]) {
      const e = migrate(structuredClone(old)).eruption;
      expect(e.stage === 'none' && JSON.stringify(e) === blank, `a save with eruption ${JSON.stringify(old.eruption)} should load with the mountain asleep: ${JSON.stringify(e)}`);
    }
    const mid = { stage: 'run', trip: 2, you: 15, sable: 30, quests: 0, day: 0 }, twice = migrate(migrate({ eruption: structuredClone(mid) })).eruption;
    expect(JSON.stringify(twice) === JSON.stringify(mid), `a save in the middle of the run should come back as it was: ${JSON.stringify(twice)}`);
    expect(R.STAGES.join() === 'none,omen,called,run,done' && R.reached({ stage: 'run' }, 'called') && !R.reached({ stage: 'omen' }, 'called'), 'the stages should run none, omen, called, run, done');
    for (const stage of R.STAGES) {
      const want = stage === 'done' ? ERUPTION.to : ERUPTION.from;
      expect(R.portNow(ERUPTION.from, { stage }) === want && R.portNow(0, { stage }) === 0 && R.portNow(ERUPTION.to, { stage }) === ERUPTION.to, `at stage ${stage}, what is keyed to Saltmarsh's port should be on island ${want}`);
    }
    const gameSrc = source[join(SRC, 'game.js')];
    expect(/eruption: blankEruption\(\)/.test(gameSrc) && /d\.eruption = s\.eruption/.test(gameSrc) && /s\.eruption = d\.eruption/.test(gameSrc), 'game.js should start, save and load state.eruption (freshState, knowledge, continueGame)');

    // ---- the ashfall (13.2): nowhere while it is off; at full, over the channel with both docks calm; the shader's line is the CPU's
    if (A?.dock && B?.dock) {
      const D = A.dock, J = B.dock, S = {};
      Z.placeSeaZones(world.islands);
      Z.setAshfall(0, 1);
      const around = [];
      for (let x = Math.min(D.x, J.x) - 900; x <= Math.max(D.x, J.x) + 900; x += 60) for (let z = Math.min(D.z, J.z) - 900; z <= Math.max(D.z, J.z) + 900; z += 60) around.push([x, z]);
      expect(around.every(([x, z]) => Z.ashAt(x, z) === 0 && Z.seaAt(x, z, S).roughZone !== 'ashfall' && S.zone !== 'ashfall'), 'with the ashfall at 0 there should be none of it anywhere');
      expect(!Z.SEA_ZONES.some((K) => K.id === 'ashfall'), 'the ashfall comes and goes, so it should not be a row of SEA_ZONES');
      Z.setAshfall(1, 3);
      const mid = Z.seaAt((D.x + J.x) / 2, (D.z + J.z) / 2, {}), atDock = Z.seaAt(D.x, D.z, {}), atJetty = Z.seaAt(J.x, J.z, {});
      expect(mid.roughZone === 'ashfall' && mid.severity === 3 && Math.abs(mid.floor - ROUGH.floor[3]) < 1e-6 && mid.wear > 0 && mid.wear < ROUGH.wear[3], `at full strength the middle of the channel should be the ashfall, as rough as trip 3 but wearing the hull less: ${JSON.stringify(mid)}`);
      let quarter = 0;
      for (let k = 1; k < 20; k++) if (Z.seaAt(D.x + (J.x - D.x) * (k / 20), D.z + (J.z - D.z) * (k / 20), S).roughZone === 'ashfall') quarter++;
      expect(quarter >= 15, `the ashfall should cover the crossing: ${quarter} of 19 points on it`);
      expect(atDock.floor < 0.05 && atJetty.floor < 0.05, `the water beside the dock and the jetty should stay calm in the ashfall: its floor is ${atDock.floor.toFixed(3)} and ${atJetty.floor.toFixed(3)}`);
      const far = Z.seaAt(A.x + 3000, A.z, {});
      expect(far.roughZone !== 'ashfall', 'the ashfall should end well short of 3 km away');
      // the shader's line, read back and run by hand
      const n = '(-?[\\d.]+)', L = Z.SEA_ZONE_GLSL.match(new RegExp(`if \\(uAsh\\.x > 0\\.0\\) \\{ d = distance\\(w, uAshAt\\[0\\]\\); s = uAsh\\.x \\* \\(1\\.0 - smoothstep\\(${n}, ${n}, d\\)\\) \\* smoothstep\\(${n}, ${n}, distance\\(w, uAshAt\\[1\\]\\)\\) \\* smoothstep\\(${n}, ${n}, distance\\(w, uAshAt\\[2\\]\\)\\); k\\.z = max\\(k\\.z, uAsh\\.y \\* s\\); look\\.y = max\\(look\\.y, uAsh\\.z \\* s\\); \\} // ashfall`));
      expect(/uniform vec2 uAshAt\[3\];/.test(Z.SEA_ZONE_GLSL) && /uniform vec3 uAsh;/.test(Z.SEA_ZONE_GLSL) && /uAshAt: \{ value: ASH_AT \}/.test(source[join(SRC, 'waves.js')]) && /uAsh: \{ value: ASH_K \}/.test(source[join(SRC, 'waves.js')]), 'the shaders should be handed where the ashfall is and how strong (uAshAt, uAsh in waves.js)');
      if (!L) errors.push('the shader has no line for the ashfall, or it has changed (update this check)');
      else {
        const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
        const v = L.slice(1).map(Number), at = Z.ASH_AT, K = Z.ASH_K;
        let worst = 0;
        for (const [x, z] of around) {
          const s = K[0] * (1 - sstep(v[0], v[1], Math.hypot(x - at[0], z - at[1]))) * sstep(v[2], v[3], Math.hypot(x - at[2], z - at[3])) * sstep(v[4], v[5], Math.hypot(x - at[4], z - at[5]));
          worst = Math.max(worst, Math.abs(K[1] * s - K[1] * Z.ashAt(x, z)), Math.abs(K[2] * s - (Z.ashAt(x, z) * K[2])));
          if (Z.waveFactors(x, z, [0, 0, 0])[2] + 1e-6 < K[1] * s) worst = Infinity;
        }
        expect(worst < 1e-5, `the ashfall: the shader and the CPU disagree by ${worst}`);
        expect(Math.abs(K[2] - 1) < 1e-6 && Math.abs(K[1] - ROUGH.floor[3]) < 1e-6, 'at severity 3 the shaders should draw the ashfall as rough as the roughest water');
      }
      Z.setAshfall(0, 1);
    }

    // ---- the world swap (13.2): Saltmarsh's port moves to a camp on Saffron Reach, and back again
    const { NAMES, CALL, RUN, RESCUE, BEACH, AFTER } = await load('eruption-text.js');
    if (A?.dock && B?.dock) {
      const before = world.ports.map((P) => P.id).join();
      expect(world.applyEruption(true, NAMES) && world.erupted, 'world.applyEruption should swap the islands');
      expect(!A.port && A.ashen && A.name === NAMES.old && !A.mountain && B.port && B.camp && B.name === NAMES.new && world.ports.includes(B) && !world.ports.includes(A), `after the eruption the port should be on ${NAMES.new} (island ${ERUPTION.to}), and ${NAMES.old} burning: ports ${world.ports.map((P) => P.name).join(', ')}`);
      expect(world.firstPorts && world.firstPorts.includes(A) && !world.firstPorts.includes(B), 'world.firstPorts should keep the ports as they were laid out, for what was placed by them (Sable\'s places)');
      expect(!world.applyEruption(true, NAMES), 'applying the eruption twice should change nothing');
      expect(world.applyEruption(false, NAMES) && !world.erupted && A.name === 'Saltmarsh Harbor' && A.port && A.mountain && !A.ashen && B.name === 'Saffron Reach' && !B.port && !B.camp && world.ports.map((P) => P.id).join() === before, 'undoing the eruption should put both islands back as they were');
      // the relic scramble's island (rival.js: the tropical island nearest 1,600 m out that can be landed on) is never Saffron Reach
      const landable = (I) => !I.isReef && !I.port && !I.wreck && !I.landmark && I.r > 70;
      const relics = world.islands.filter((I) => landable(I) && I.biome === 'tropical').sort((p, q) => Math.abs(Math.hypot(p.x, p.z) - 1600) - Math.abs(Math.hypot(q.x, q.z) - 1600))[0];
      expect(relics && relics.id !== ERUPTION.to && relics.id !== ERUPTION.from, `the relic scramble's island should not be either of the eruption's: it is ${relics?.name}`);
    }
    // a done save: everything keyed to Saltmarsh's port follows the town, and loading it again changes nothing
    const doneSave = () => ({ v: 9, savePort: ERUPTION.from, discovered: [0, ERUPTION.from], eruption: { stage: 'done', trip: 3, you: 30, sable: 30, quests: 1 },
      quests: { active: [{ type: 'deliver', from: ERUPTION.from, target: 0 }, { type: 'deliver', from: 0, target: ERUPTION.from }, { type: 'retrieve', from: ERUPTION.from, target: 12 }], boards: { [ERUPTION.from]: [1], 0: [2] }, reports: { a: { port: ERUPTION.from } } },
      rival: { flags: { port: ERUPTION.from } }, fireworks: { cheered: [ERUPTION.from, ERUPTION.to, 0] } });
    const moved = migrate(doneSave()), again = migrate(structuredClone(moved));
    const Q = moved.quests;
    expect(moved.savePort === ERUPTION.to && moved.discovered.includes(ERUPTION.to) && Q.active[0].from === ERUPTION.to && Q.active[1].target === ERUPTION.to && Q.active[2].from === ERUPTION.to && Q.active[2].target === 12
      && !(ERUPTION.from in Q.boards) && Q.boards[0] && Q.reports.a.port === ERUPTION.to && moved.rival.flags.port === ERUPTION.to && moved.fireworks.cheered.join() === `${ERUPTION.to},0`, `a save from after the eruption should have everything that was Saltmarsh's port's on island ${ERUPTION.to}: ${JSON.stringify({ savePort: moved.savePort, quests: Q, rival: moved.rival, fireworks: moved.fireworks })}`);
    expect(JSON.stringify(again) === JSON.stringify(moved), 'loading a save from after the eruption twice should change nothing more');
    const midRun = migrate({ savePort: ERUPTION.from, eruption: { stage: 'run', trip: 2, you: 10, sable: 20, quests: 0 } });
    expect(midRun.savePort === ERUPTION.from, 'a save from the middle of the run should still bank at Saltmarsh');
    // what the game does when it loads: the world swapped, run or done, in every system that knows ports
    const eruptSrc = source[join(SRC, 'eruption.js')];
    for (const need of ['applyEruption(', 'movePort(', 'unlockCosmetic(KEEPSAKE', 'savePortState(']) expect(eruptSrc.includes(need), `eruption.js no longer calls ${need}`);
    expect(/W\.firstPorts \|\| W\.ports/.test(source[join(SRC, 'rival.js')]), 'rival.js should place Sable\'s errands by the ports as first laid out (world.firstPorts)');
    // (Old Saltmarsh as a level, and its landing: the `saltmarsh` check)

    // ---- the score: a cue for each part of it, louder than anything else at sea
    const { cueFor } = await load('music-cues.js');
    const { CUES } = await load('music/themes.js');
    for (const [s, want] of [[{ kind: 'call' }, 'eruption'], [{ kind: 'sable' }, 'sable'], [{ kind: 'run', trip: 2 }, 'eruption'], [{ kind: 'run', trip: 3, sable: true }, 'eruption-sable'], [{ kind: 'beach' }, 'eruption-beach']]) {
      const got = cueFor({ band: 'open', storm: 1, zone: 'reach', rough: 1, sable: { kind: 'race' }, eruption: s });
      expect(got.cue === want && CUES[got.cue], `the eruption ${JSON.stringify(s)} should play ${want}, not ${got.cue}`);
    }
    expect(cueFor({ band: 'open', eruption: { kind: 'run', trip: 3 } }).intensity === 3 && cueFor({ band: 'open', eruption: { kind: 'run', trip: 1 } }).intensity === 1, 'the run\'s music should grow trip by trip');

    // ---- the words, the keepsake and the picture
    const { STYLES } = await load('cosmetics.js');
    const keep = eruptSrc.match(/export const KEEPSAKE = '([\w:]+)'/)?.[1];
    expect(STYLES.some((T) => T.id === keep && T.source === 'story'), `the keepsake (${keep}) should be a style the story unlocks in cosmetics.js`);
    expect(NAMES.old && NAMES.new && CALL.banner?.length === 2 && CALL.card && RUN.trips?.length >= 4 && RESCUE && BEACH.first?.length && BEACH.repair && AFTER.tooHot && AFTER.talk, 'the eruption\'s words: names, the call, the run, the rescue, the beach and afterwards');
    const icons = source[join(SRC, 'ui', 'icons.js')];
    expect(/\bbeach:/.test(icons) && BEACH.first.some((C) => C.art === 'beach'), 'the beach should have its story picture (STORY_ART.beach in ui/icons.js)');
    for (const f of ['eruption-run.js', 'eruption-fire.js', 'eruption-quests.js', 'camp-layout.js', 'sea-eruption.js', 'sea-camp.js', 'debug-eruption.js', join('audio', 'eruption.js')]) expect(source[join(SRC, f)], `src/${f} is missing`);

    // ---- the refugees' quests (13.3): five, each with its words and a reward that is real; one at a time
    const { REFUGEES } = await load('eruption-text.js');
    const RQ = R.REFUGEE_QUESTS, { PAINTS, isEarned, keyOf } = await load('paints.js');
    expect(RQ.length === 5 && REFUGEES.quests.length === 5 && RQ.every((Q, i) => Q.id === REFUGEES.quests[i].id && Q.n === i + 1), `the refugees' five quests and their words should be the same five in the same order: ${RQ.map((Q) => Q.id).join(', ')} / ${REFUGEES.quests.map((T) => T.id).join(', ')}`);
    expect(REFUGEES.heading && REFUGEES.lost.includes('{item}') && REFUGEES.accept && REFUGEES.slow && REFUGEES.back && REFUGEES.charted.includes('{island}'), 'the refugees\' board needs its heading, the line for an item lost in a wreck, and the small lines round the quests');
    for (const [i, Q] of RQ.entries()) {
      const T = REFUGEES.quests[i];
      expect(T.giver && /^The /.test(T.giver) && T.title && T.text && T.item && T.status && T.done, `refugee quest ${Q.id}: needs who asks (a role), a title, the board's text, the item, the tracker's line and the card when it is done`);
      expect(Q.kind === (i ? 'retrieve' : 'gather') && (i ? Q.spot === Q.id : !Q.spot), `refugee quest ${Q.id}: the first is crates at sea, the rest wait at Old Saltmarsh's spot of their own name (${Q.kind}, ${Q.spot})`);
      expect(Q.bell ? Q.gold === 0 : Q.gold >= 100 && Q.gold <= 400 && (!i || Q.gold > RQ[i - 1].gold), `refugee quest ${Q.id}: ${Q.gold} gold (the bell pays none; the others more each time, 100-400)`);
    }
    expect(REFUGEES.quests[0].prompt && REFUGEES.quests[0].status.includes('{n}') && ERUPTION.quests.crates === 5, 'the crates need their prompt, a count in the tracker, and to be five');
    const paintOf = RQ.find((Q) => Q.paint), painted = PAINTS.find((p) => keyOf(p) === paintOf?.paint);
    expect(painted?.earn && isEarned({ eruption: { stage: 'done', quests: paintOf.n } }, painted) && !isEarned({ eruption: { stage: 'done', quests: paintOf.n - 1 } }, painted) && REFUGEES.quests[paintOf.n - 1].paint, `the shipwright's paint (${paintOf?.paint}) should be in the paint yard's catalogue, earned by that quest, with its line`);
    expect(RQ.filter((Q) => Q.chart).length === 1 && RQ.filter((Q) => Q.bell).length === 1 && RQ[4].bell && /chartNearest\(/.test(source[join(SRC, 'quests.js')]) && /chartNearest\(/.test(source[join(SRC, 'eruption-quests.js')]), 'the charts should put an island on the chart (quests.js chartNearest), and the bell be the last');
    expect(!R.bellHung({ stage: 'done', quests: 4 }) && R.bellHung({ stage: 'done', quests: 5 }) && !R.bellHung({ stage: 'run', quests: 5 }) && AFTER.bell && /bellHung\(/.test(eruptSrc), 'the bell should ring at the dock once the fifth quest is done, and not before');
    // the chain: nothing before the mountain is done or on the day itself; the crates first, with no landing; the rest
    // only once the old island has a level, locked until the anchor holds there; one at a time, in order, and none after the fifth
    const offer = (quests, more = {}) => R.refugeeOffer({ eruption: { stage: 'done', quests, day: 3 }, day: 4, active: null, landable: true, holds: true, ...more });
    expect(R.refugeeOffer({ eruption: { stage: 'run', quests: 0, day: 0 }, day: 9, active: null, landable: true, holds: true }) === null && offer(0, { day: 3 }) === null, 'the town should ask for nothing during the run, nor on the day the mountain woke');
    expect(R.refugeeOffer({ eruption: { stage: 'done', quests: 0, day: 0 }, day: 1, active: null }).quest.id === 'floats', 'a save from before the day was kept should be offered the crates at once');
    for (let n = 0; n <= 5; n++) {
      const O = offer(n), want = RQ[n]?.id ?? null;
      expect((O?.quest.id ?? null) === want && (!O || O.state === 'offer'), `with ${n} of the refugees' quests done the board should offer ${want}: ${O?.quest.id} (${O?.state})`);
      if (!want) continue;
      expect(offer(n, { active: want })?.state === 'active' && offer(n, { active: 'other' }) === null, `refugee quest ${want}: once taken it is the only one, until it is handed in`);
      const bare = offer(n, { landable: false, holds: false }), cold = offer(n, { holds: false });
      expect(n ? bare === null && cold?.state === 'locked' : bare?.state === 'offer' && cold?.state === 'offer', `refugee quest ${want}: ${n ? 'waits for Old Saltmarsh to have a level, and shows locked until the anchor holds' : 'needs no landing'}`);
    }
    // a save from any count loads with that count (and none in a save where the mountain is not done)
    for (let n = 0; n <= 5; n++) {
      const e = migrate(migrate({ eruption: { stage: 'done', trip: 0, you: 45, sable: 45, quests: n, day: 12 } })).eruption;
      expect(e.quests === n && e.day === 12 && e.stage === 'done', `a save with ${n} of the refugees' quests done should load with ${n}: ${JSON.stringify(e)}`);
    }
    expect(migrate({ eruption: { stage: 'done', quests: 9 } }).eruption.quests === 5 && migrate({ eruption: { stage: 'done', quests: -2 } }).eruption.quests === 0 && migrate({ eruption: { stage: 'done', quests: 2 } }).eruption.day === 0 && migrate({ eruption: { stage: 'called', quests: 3 } }).eruption.quests === 0, 'a save\'s count of refugee quests should come back as 0-5, with day 0 if it was never kept, and 0 before the mountain is done');
    // a save with one of them under way comes through whole, at New Saltmarsh
    const under = migrate({ eruption: { stage: 'done', quests: 1, day: 2 }, quests: { active: [{ id: R.refugeeQuestId('seeds'), refugee: 'seeds', type: 'retrieve', from: ERUPTION.to, target: ERUPTION.from, spot: 'seeds', state: 'ready' }, { id: R.refugeeQuestId('floats'), refugee: 'floats', type: 'gather', from: ERUPTION.to, state: 'active', got: [0, 3] }] } }).quests.active;
    expect(under.length === 2 && under[0].spot === 'seeds' && under[0].from === ERUPTION.to && under[0].target === ERUPTION.from && under[1].got.join() === '0,3', `a save with a refugee quest under way should come back as it was: ${JSON.stringify(under)}`);
    const questSrc = source[join(SRC, 'quests.js')];
    expect(/!q\.crew && !q\.refugee/.test(questSrc) && /q\.type === 'gather'/.test(questSrc) && /q\.spot \? L\.questSpots\?\.\[q\.spot\]/.test(source[join(SRC, 'ashore', 'ashore.js')]) && /I\.ashen/.test(questSrc), 'quests.js should give a refugee quest no slot and hand the crates in at the dock, ashore.js stand its item on the level\'s spot, and no board send you up Old Saltmarsh for a fiddle');
    expect(R.townStage(0) === 0 && R.townStage(1) === 0 && R.townStage(2) === 1 && R.townStage(3) === 2 && R.townStage(4) === 2 && R.townStage(5) === 3, 'the new town\'s look should go by quests done: 0-1 the camp, 2 gardens and frames, 3-4 houses and the tower, 5 the bell');

    // ---- the crates and the new town, on the real islands
    let townNote = '';
    if (A?.dock && B?.dock) {
      const openWater = (x, z) => world.heightAt(x, z) < -9 && !world.rockHit(x, z, 30);
      const crates = R.crateSpots(A.dock, B.dock, openWater), waters = R.crateWaters(A.dock, B.dock), same = R.crateSpots(A.dock, B.dock, openWater);
      expect(crates.length === ERUPTION.quests.crates && JSON.stringify(crates) === JSON.stringify(same), `there should be ${ERUPTION.quests.crates} crates in the channel, in the same places every time: ${crates.length}`);
      for (const [i, C] of crates.entries()) {
        expect(openWater(C.x, C.z) && Math.hypot(C.x - waters.x, C.z - waters.z) < waters.r - 20, `crate ${i} should float in open water inside the circle the tracker shows`);
        expect(Math.hypot(C.x - A.dock.x, C.z - A.dock.z) > 50 && Math.hypot(C.x - B.dock.x, C.z - B.dock.z) > 50 && world.islands.every((I) => Math.hypot(I.x - C.x, I.z - C.z) > I.r + 12), `crate ${i} should be clear of both docks and every shore`);
        for (const [j, D] of crates.entries()) if (j > i) expect(Math.hypot(C.x - D.x, C.z - D.z) >= ERUPTION.quests.apart - 0.01, `crates ${i} and ${j} are ${Math.hypot(C.x - D.x, C.z - D.z).toFixed(0)} m apart (${ERUPTION.quests.apart} at the least)`);
      }
      // New Saltmarsh's four looks (camp-layout.js): each stands on ground that takes it, clear of the pier, and only ever grows
      const CL = await load('camp-layout.js');
      world.applyEruption(true, NAMES);
      const looks = Array.from({ length: CL.CAMP.stages }, (_, st) => CL.layoutCamp(B, st));
      for (const L of looks) errors.push(...CL.validateCamp(L).map((m) => `New Saltmarsh, ${m}`));
      const at = (P) => `${P.x.toFixed(2)},${P.z.toFixed(2)}`;
      for (let st = 1; st < looks.length; st++) {
        const was = looks[st - 1], now = looks[st];
        expect(was.lots.every((P, i) => at(now.lots[i] || {}) === at(P) && (P.state !== 'house' || now.lots[i].state === 'house')), `New Saltmarsh, stage ${st}: every lot of the look before should still be there, and no finished house a frame again`);
        expect(now.tents.every((P) => was.tents.some((Q) => at(Q) === at(P))) && now.tents.length <= was.tents.length, `New Saltmarsh, stage ${st}: tents only come down as the town goes up, and none moves`);
        expect(at(now.tower) === at(was.tower) && now.tower.height >= was.tower.height && was.beds.every((P, i) => at(now.beds[i] || {}) === at(P)), `New Saltmarsh, stage ${st}: the tower and the gardens stay where they are`);
      }
      const last = looks[looks.length - 1], houses = last.lots.filter((P) => P.state === 'house').length;
      expect(!looks[0].tower.height && !looks[0].lots.length && !looks[0].beds.length && looks[1].beds.length && looks[1].tower.height > 0 && looks[2].tower.height > looks[1].tower.height && !looks[2].tower.bell && last.tower.bell && last.tower.height === looks[2].tower.height, 'New Saltmarsh: four posts, then the tower\'s first stage and the gardens, then its full height with no bell, then the bell');
      expect(Math.abs(houses / last.lots.length - 0.5) <= 0.1 && last.tents.length >= 2 && looks[2].lots.some((P) => P.state === 'house') && looks[2].lots.some((P) => P.state === 'frame'), `New Saltmarsh's last look should have about half its houses finished and a few tents standing: ${houses} of ${last.lots.length}, ${last.tents.length} tents`);
      // (nothing of it in the water a boat sails in, nor where the player's boat lies at the pier's end)
      for (const L of looks) for (const P of [...L.tents, ...L.fires, ...L.stacks, ...L.lots, ...L.beds, L.tower, ...(L.crane ? [L.crane] : [])]) {
        expect(Math.hypot(B.x + P.x - B.dock.x, B.z + P.z - B.dock.z) > 20, `New Saltmarsh, stage ${L.stage}: something stands within 20 m of where the boat lies at the pier`);
      }
      expect(/layoutCamp\(/.test(source[join(SRC, 'sea-camp.js')]) && /stage: I\.grown/.test(source[join(SRC, 'world.js')]) && /growTown\(/.test(source[join(SRC, 'eruption-quests.js')]) && !/rng\(/.test(bare(source[join(SRC, 'camp-layout.js')])), 'sea-camp.js should draw what camp-layout.js lays out, at the stage the world has (world.growTown, from eruption-quests.js), with no draw from the world\'s rng()');
      world.applyEruption(false, NAMES);
      townNote = `; the refugees' 5 quests, their crates ${crates.map((C) => Math.round(Math.hypot(C.x - A.dock.x, C.z - A.dock.z))).join(', ')} m from the old dock; New Saltmarsh ${looks.map((L) => `${L.tents.length} tents ${L.lots.filter((P) => P.state === 'frame').length} frames ${L.lots.filter((P) => P.state === 'house').length} houses`).join(' / ')}`;
    }

    // ---- the omens' words
    expect(OMENS.talk.length >= 3 && OMENS.talk.every((T) => T.title && T.text) && OMENS.rumble.length >= 1 && OMENS.eyebrow, 'the omens need their harbor talk (three pieces) and a line for the rumble');
    const journals = (source[join(SRC, 'eruption.js')].match(/const JOURNALS = \[([^\]]+)\]/)?.[1] || '');
    expect(journals.includes(`'${ERUPTION.omen.journal}'`) && ERUPTION.omen.every[0] > 0 && ERUPTION.omen.first[0] > 0, 'the rumble should wait for a journal the story has, and come now and then');
    return { errors, note: `${volleys} volleys on 3 trips all leave the slowest rudder a way out (the tightest by ${(tightest - ERUPTION.near).toFixed(1)} m; ${gained} still do if she gains speed), always truly aimed from ${aimedFrom.slice(1).join(', ')} m/s (from 12 m/s ${at12.slice(1).map((A) => Math.round((A.aimed / A.of) * 100) + '%').join(', ')}); a direct hit costs hull 2 ${(R.hitShare('direct', 2) * 100).toFixed(1)}%, the best boat ${(R.hitShare('direct', top, keels[keels.length - 1]) * 100).toFixed(1)}%; ${note}${townNote}` };
  },
  // Grandfather's ship (Phase 10.3, restore-rules.js): six stages that add up to what the plan asks, each
  // piece waiting at a landmark the world has, every stage with its words and its card; a save of any age
  // comes through (one from before, with her still on the rock and the walk aboard her, stays as it was);
  // and at Port Haven the ways run from the top of the beach into the water, with her on them clear of the
  // ground, the water, the pier and every house.
  async restore() {
    const errors = [], expect = (ok, msg) => { if (!ok) errors.push(msg); };
    const RR = await load('restore-rules.js'), { RESTORE } = await load('restore-text.js'), { STORY_ART } = await load('ui/icons.js');
    const { migrate } = await load('save.js');
    const { world, islandHeight } = await realWorld();
    const L = await load('town-layout.js');
    // the stages, their pieces and their words
    expect(RR.STAGES.length === 7 && RR.STAGES[0] === null && RR.LAST_STAGE === 6 && RR.LAUNCHED === 7, 'there should be six stages (1-6), then the launch (7)');
    const total = RR.STAGES.slice(1).reduce((a, S) => a + S.cost, 0);
    expect(total >= 20000 && total <= 26000, `the stages should cost about 23,000 in all, not ${total}`);
    expect(new Set(RR.STAGES.slice(1).map((S) => S.key)).size === 6, 'every stage needs a key of its own');
    const froms = RR.STAGES.slice(1).map((S) => S.from).filter(Boolean);
    expect(new Set(froms).size === froms.length, 'no landmark should hold two stages\' pieces');
    for (let n = 1; n <= 6; n++) {
      const S = RR.STAGES[n], T = RESTORE.stages[n], C = RESTORE.cards[n];
      if (S.from) expect(world.islands.some((I) => I.landmark === S.from), `stage ${n}: no landmark "${S.from}" in the world to hold its piece`);
      expect(T?.label && T.did && T.ask && !!T.piece === !!S.from && !!T.vault === !!S.from, `stage ${n}: needs a label, what it did, what it asks, and a piece and its vault exactly when it has a landmark`);
      expect(C?.title && C.text && STORY_ART[C.art], `stage ${n}: its card needs a title, text and a picture (STORY_ART.${C?.art})`);
    }
    const words = JSON.stringify(RESTORE);
    expect(!/[‘’“”]/.test(words), 'restore-text.js: curly quotes');
    expect(!/\{(?!captain\}|label\}|piece\}|vault\}|place\}|gold\}|n\})\w+\}/.test(words), 'restore-text.js: a blank the game doesn\'t fill in');
    // the stage being worked on, and when its piece is wanted, from a fresh offer to the end
    const r = { ...RR.blankRestore() };
    expect(RR.nextStage(r) === null && !RR.raised(r), 'before the shipwright brings it up there is no stage, and she is on the rock');
    r.open = true;
    for (let n = 1; n <= 6; n++) {
      expect(RR.nextStage(r) === n && RR.needsPiece(r) === !!RR.STAGES[n].from, `stage ${n} should be next, ${RR.STAGES[n].from ? 'wanting its piece' : 'for gold only'}`);
      if (RR.needsPiece(r)) { r.have = true; expect(!RR.needsPiece(r), `stage ${n}: the piece aboard should be enough`); }
      r.stage = n; r.have = false;
      expect(RR.raised(r), `after stage ${n} she should be off the rock`);
    }
    expect(RR.nextStage(r) === null && !RR.needsPiece(r), 'once she is finished there is nothing left to do (until the launch)');
    // saves: one from before (her on the rock, the story finished), odd ones, and one mid-way; migrating twice changes nothing
    const old = migrate({ story: { chapter: 10, journals: ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'] }, banked: 30000 });
    expect(JSON.stringify(old.restore) === JSON.stringify(RR.blankRestore()) && !RR.raised(old.restore), 'a save from before should start with her on the rock and nothing offered (the shipwright brings it up at the next dock)');
    const odd = [[undefined, 0, false], ['x', 0, false], [{ stage: 99 }, 7, true], [{ stage: -3 }, 0, false], [{ stage: 2.5 }, 0, false], [{ stage: 3, have: true, ship: 'his' }, 3, true], [{ stage: 7, ship: 'his' }, 7, true]];
    for (const [rec, stage, open] of odd) {
      const m = migrate({ restore: rec }).restore;
      expect(m.stage === stage && m.open === open && typeof m.have === 'boolean' && RR.SHIPS.includes(m.ship), `restore ${JSON.stringify(rec)} should come through as stage ${stage}${open ? ', open' : ''}, not ${JSON.stringify(m)}`);
      expect(m.ship === 'own' || m.stage === 7, `restore ${JSON.stringify(rec)}: his ship is only yours to sail once she is launched`);
    }
    const mid = migrate({ restore: { open: true, stage: 3, have: true, ship: 'own' } });
    expect(mid.restore.stage === 3 && mid.restore.have && mid.restore.open, 'migrate changed a restoration under way');
    expect(!migrate({ restore: { open: true, stage: 6, have: true } }).restore.have, 'a finished ship has no piece waiting');
    const once = JSON.stringify(mid);
    expect(once === JSON.stringify(migrate(JSON.parse(once))), 'migrating the restoration twice changed the save');
    // the slipway at Port Haven, in the game's own world
    const I = world.home, T = L.layoutTown(I), lot = T?.reserved.find((R) => R.name === 'slipway');
    if (!lot) { errors.push("Port Haven's town holds no slipway lot"); return { errors, note: 'no slipway' }; }
    const H = (x, z) => islandHeight(I, I.x + x, I.z + z), F = RR.slipwayFrame(lot, H), S = RR.SHIP;
    const top = F.rail(F.from), low = F.rail(F.to);
    expect(top.y - H(top.x, top.z) > 0 && top.y - H(top.x, top.z) < 0.5, `the ways should start on the beach: ${(top.y - H(top.x, top.z)).toFixed(2)} m above it`);
    expect(H(low.x, low.z) < -1.5 && low.y < 0.3, `the ways should run into the water: their foot at ${low.y.toFixed(2)} m over ${H(low.x, low.z).toFixed(2)} m`);
    let clear = Infinity, where = '';
    for (let z = -S.half; z <= S.half + S.bow; z += 0.5) for (const x of [-0.95, -0.6, 0, 0.6, 0.95]) {
      const sx = x * S.r * (z > S.half ? 1 - (z - S.half) / S.bow : 1), P = F.ship(sx, RR.HULL_Y - Math.sqrt(S.r * S.r - sx * sx), z);
      const c = P.y - Math.max(H(P.x, P.z), 0.15);
      if (c < clear) { clear = c; where = `${z.toFixed(1)} m along her`; }
    }
    expect(clear > 0.25, `her hull should clear the beach and the water on the ways: ${clear.toFixed(2)} m at ${where}`);
    // her footprint (beam and scaffolding across, stern to the bowsprit's tip along) is clear of the pier and every house
    const sprit = (S.half + S.bow + S.sprit) * Math.cos(F.pitch), aft = S.half * Math.cos(F.pitch);
    const foot = { x: 0, z: 0, yaw: lot.yaw, hw: 5.6, hd: (sprit + aft) / 2 };
    [foot.x, foot.z] = L.lotPoint(lot, 0, RR.WAYS.at + (aft - sprit) / 2);
    const hit = [...T.lots, { ...T.pier, kind: 'pier' }].filter((K) => L.lotsOverlap(foot, K, 0.5));
    expect(!hit.length, `her footprint on the slipway runs into ${hit.map((K) => K.kind).join(', ')}`);
    expect(world.wreck && world.wreck.searchPoint, 'the wreck (and where she lay) should still be in the world');
    return { errors, note: `6 stages, ${total.toLocaleString('en')} gold, ${froms.length} pieces from the landmarks; on the ways she clears the ground by ${clear.toFixed(2)} m` };
  },

  // Grandfather's ship launched and sailed (Phase 10.4): she is a hull style bigger than any tier and
  // changes no stat, her words are whole, a save of any age says which ship you sail (your own, until
  // she is launched and sailed home), she floats before the ways run out and slides into deep water
  // clear of the pier, the sail with Grandma has somewhere to go, and she fits at every port's dock.
  async launch() {
    const errors = [], expect = (ok, msg) => { if (!ok) errors.push(msg); };
    const RR = await load('restore-rules.js'), { LAUNCH } = await load('restore-text.js'), { STORY_ART } = await load('ui/icons.js');
    const { migrate } = await load('save.js'), { AGROUND } = await load('config.js'), P = await load('paints.js');
    const { world, islandHeight } = await realWorld();
    const L = await load('town-layout.js');
    // ---- the hull style (boat/parts.js draws, so it is read as text): the last of seven, the biggest, with a stem
    const parts = source[join(SRC, 'boat', 'parts.js')];
    const scales = JSON.parse(parts.match(/export const SIZE_SCALE = (\[[^\]]+\]);/)?.[1] || '[]');
    const his = Number(parts.match(/export const HIS = (\d+);/)?.[1]), tiers = Number(parts.match(/export const MAX_TIER = (\d+);/)?.[1]);
    const styles = parts.slice(parts.indexOf('export const HULL_STYLE = ['), parts.indexOf('export const GOLD')).split('\n').filter((l) => /^\s+\{ hull: '#/.test(l));
    expect(his === tiers + 1 && scales.length === his + 1 && styles.length === his + 1, `his ship should be the style after the ${tiers + 1} tiers in SIZE_SCALE and HULL_STYLE (HIS ${his}, ${scales.length} sizes, ${styles.length} styles)`);
    expect(scales[his] > Math.max(...scales.slice(0, his)) && scales[his] <= 1.5, `his ship should be bigger than any tier (${scales[his]} against ${Math.max(...scales.slice(0, his))}), and not past 1.5`);
    expect(/figure: \{ base: 'lady'/.test(styles[his] || '') && /emblem: 'flower'/.test(styles[his] || ''), 'his ship needs her own figurehead and the pressed flower on her mainsail');
    expect(/lady: \(\) =>/.test(source[join(SRC, 'boat', 'figureheads.js')]) && /\n  flower\(g, c\)/.test(source[join(SRC, 'boat', 'marks.js')]), 'her figurehead (figureheads.js) or her flower (marks.js) is not drawn');
    expect(!P.paintInfo('emblem', 'flower') && !P.paintInfo('figurehead', 'lady'), 'her flower and her figurehead are hers alone: not for sale in the paint yard');
    // (nothing she is made of may touch a stat: the boat's numbers come from applyUpgrades' values alone)
    const rig = source[join(SRC, 'boat', 'rig.js')], hisSrc = source[join(SRC, 'boat', 'his-ship.js')], launchSrc = source[join(SRC, 'launch.js')];
    expect(/this\.maxHealth = values\.hull;/.test(rig) && !/maxHealth|lanternRange|_values|\bup\./.test(hisSrc), 'his ship must not set a stat (boat/his-ship.js)');
    expect(!/upgrades\.\w+\s*[+\-*]?=|banked\s*[+\-]=|maxHealth\s*=/.test(launchSrc), 'the launch must not change an upgrade, the gold or the hull (launch.js)');
    expect(/this\.style = his \? HIS : lv\.hull;/.test(rig), 'the hull style should be the tier, or HIS (boat/rig.js applyUpgrades)');
    // ---- the words
    for (const [k, C] of Object.entries(LAUNCH.cards)) expect(C.title && C.text && STORY_ART[C.art], `the launch's "${k}" card needs a title, text and a picture`);
    const words = JSON.stringify(LAUNCH);
    expect(!/[‘’“”]/.test(words) && !/\{(?!captain\})\w+\}/.test(words), 'restore-text.js LAUNCH: curly quotes, or a blank the game does not fill in');
    for (const says of [...Object.values(LAUNCH.cards).map((C) => C.text), LAUNCH.rock.says].flatMap((t) => t.match(/"[^"]+"/g) || [])) expect(says.length <= 182, `Grandma's line is over 180 characters: ${says}`);
    for (const k of ['launch', 'out', 'back']) expect(LAUNCH.quest[k]?.title && LAUNCH.quest[k].text && LAUNCH.quest[k].target, `the launch's quest needs its "${k}" step`);
    // ---- the save: which ship, and how far the sail with Grandma has got
    const fresh = RR.blankRestore();
    expect(fresh.ship === 'own' && fresh.sail === RR.SAIL.out && !RR.canSwitch(fresh), 'a new voyage sails your own ship');
    const old = migrate({ upgrades: { hull: 5 }, livery: { hull: 'tarBlack' } });
    expect(old.restore.ship === 'own' && old.livery.hull === 'tarBlack' && JSON.stringify(old.restore.livery) === JSON.stringify(P.blankLivery()), 'an old save keeps its own boat and its paint, and his ship starts unpainted');
    const cases = [
      [{ stage: 6, ship: 'his', sail: 2 }, 'own', 0, false],                 // not launched: your own
      [{ stage: 7 }, 'his', 0, false],                                        // launched: the sail with Grandma is on his ship
      [{ stage: 7, sail: 1, ship: 'own' }, 'his', 1, false],
      [{ stage: 7, sail: 2, ship: 'own' }, 'own', 2, true],                   // sailed home: whichever you chose
      [{ stage: 7, sail: 2, ship: 'his' }, 'his', 2, true],
      [{ stage: 7, sail: 9, ship: 'theirs' }, 'own', 2, true],
      [{ stage: 7, sail: 'x' }, 'his', 0, false],
    ];
    for (const [rec, ship, sail, sw] of cases) {
      const m = migrate({ restore: rec }).restore;
      expect(m.ship === ship && m.sail === sail && RR.canSwitch(m) === sw, `restore ${JSON.stringify(rec)} should come through sailing ${ship}, sail ${sail}${sw ? ', free to change ships' : ''}, not ${JSON.stringify(m)}`);
    }
    const painted = migrate({ restore: { stage: 7, sail: 2, ship: 'his', livery: { hull: 'seaGreen', sail: 'nope', figurehead: 'owl' } }, livery: { hull: 'plum' } });
    expect(painted.restore.livery.hull === 'seaGreen' && painted.restore.livery.sail === null && painted.restore.livery.figurehead === 'owl' && painted.livery.hull === 'plum', 'each ship keeps its own paint, with anything unknown dropped');
    const once = JSON.stringify(painted);
    expect(once === JSON.stringify(migrate(JSON.parse(once))), 'migrating a launched ship twice changed the save');
    // ---- the slide, in the game's own world: afloat before the run is over, into deep water, clear of the pier
    const T = RR.LAUNCH_RULES, I = world.home, town = L.layoutTown(I), lot = town?.reserved.find((R) => R.name === 'slipway');
    if (!lot) { errors.push("Port Haven's town holds no slipway lot"); return { errors, note: 'no slipway' }; }
    const H = (x, z) => islandHeight(I, I.x + x, I.z + z), F = RR.slipwayFrame(lot, H), S = RR.SHIP;
    const floats = (F.y + T.draft) / Math.sin(F.pitch);
    expect(floats < T.run, `she should be afloat before her run down the ways is over: afloat at ${floats.toFixed(0)} m of ${T.run}`);
    let shallow = -Infinity;
    for (let d = floats; d <= T.run + T.drift; d += 2) for (const z of [-S.half, 0, S.half]) { const A = F.ship(0, 0, (z - d) / Math.cos(F.pitch)); shallow = Math.max(shallow, H(A.x, A.z)); }
    expect(shallow < -T.draft, `once afloat she needs ${T.draft} m of water under her all the way out: the bed comes up to ${shallow.toFixed(2)} m`);
    const end = F.at(0, RR.WAYS.at + (T.run + T.drift) / 2), path = { x: end.x, z: end.z, yaw: lot.yaw, hw: S.r + 0.5, hd: (T.run + T.drift) / 2 + S.half };
    const hit = [...town.lots, { ...town.pier, kind: 'pier' }].filter((K) => K !== lot && L.lotsOverlap(path, K, 0.3));
    expect(!hit.length, `her way down to the water runs into ${hit.map((K) => K.kind).join(', ')}`);
    expect(T.sunset > 0.68 && T.sunset < 0.76 && T.early > 0 && T.bottle + T.slide + T.sky < 40, 'the launch should be under 40 s, and the sail at sunset');
    // ---- the sail with Grandma: the rock is a short sail from home, with water for her to pass it in
    const W = world.wreck.searchPoint, D = I.dock, far = Math.hypot(W.x - D.x, W.z - D.z), k = scales[his];
    expect(far > 200 && far < 1500, `the rock where she lay should be a short sail round the point from Port Haven's dock, not ${far.toFixed(0)} m`);
    const probes = [[3.6, 0], [1.2, 1.3], [1.2, -1.3], [-2.9, 0.9], [-2.9, -0.9], [-4.1, 0]];   // boat.js simulate's, and her gallery
    const fits = (x, z, h) => probes.every(([f, r]) => world.heightAt(x + (Math.sin(h) * f - Math.cos(h) * r) * k, z + (Math.cos(h) * f + Math.sin(h) * r) * k) < AGROUND);
    let room = 0;
    for (let a = 0; a < 24; a++) { const x = W.x + Math.cos(a * Math.PI / 12) * (T.rock - 15), z = W.z + Math.sin(a * Math.PI / 12) * (T.rock - 15); if (fits(x, z, a) && !world.rockHit(x, z, 4 * k)) room++; }
    expect(room >= 8 && T.rock > 40, `she needs open water to pass within ${T.rock} m of the rock: clear at only ${room} of 24 bearings`);
    // ---- every port's dock: afloat at her berth, and her side clear of the pier
    let tight = Infinity;
    for (const B of world.islands.filter((B) => B.dock && !B.wreck)) {
      expect(fits(B.dock.x, B.dock.z, B.dock.heading), `${B.name}: his ship is aground at the dock`);
      tight = Math.min(tight, 6 - 2.5 - (1.15 + 0.18 + 0.25) * k);   // the berth is 6 m off the pier's middle, the pier's end 5 m wide (world.js dockFor, buildPier)
    }
    expect(tight > 0.5, `his ship's side should clear a pier by half a metre at least, not ${tight.toFixed(2)} m`);
    return { errors, note: `his ship ${scales[his]}× against ${Math.max(...scales.slice(0, his))}× for the biggest tier; afloat ${floats.toFixed(0)} m down the ways of a ${T.run} m run, never less than ${(-shallow).toFixed(1)} m of water under her; the rock ${far.toFixed(0)} m from the dock, open on ${room} of 24 bearings; ${cases.length + 3} saves; ${tight.toFixed(1)} m clear of a pier at her berth` };
  },
  // Port towns (Phase 14): every port has a style and a feature of its own, and each
  // town that is built stands on ground that can take it, keeps to its side of the
  // island, leaves the slipway free, shows its feature from the way in, lights up at
  // dusk and stays inside its budget, counted triangle by triangle.
  async towns() {
    const errors = [], expect = (ok, msg) => { if (!ok) errors.push(msg); };
    const { world, islandHeight } = await realWorld();
    const S = await load('town-styles.js'), L = await load('town-layout.js'), M = await load('town-shapes.js'), { AGROUND } = await load('config.js');
    const deg = (a) => Math.round((a * 180) / Math.PI);
    // ---- the table of ports: all nine, a style by latitude, a feature each and no two alike
    for (const P of world.ports) {
      const E = S.PORTS[P.name];
      if (!E) { errors.push(`${P.name} is not in town-styles.js's PORTS`); continue; }
      expect(E.style === S.styleFor(P.z), `${P.name} lies at z ${Math.round(P.z)}: its style should be ${S.styleFor(P.z)}, not ${E.style}`);
      expect(!!S.FEATURE_SITES[E.feature], `${P.name}'s feature "${E.feature}" has no site in FEATURE_SITES`);
    }
    // (and the far sea's three, in the eastern kit: the far harbour, Phase 24.6b, and its two fishing villages, 24.7, laid out below)
    const { World } = await realWorld(), { FAR } = await load('config.js'), { FAR_TEXT } = await load('far-text.js'), farPorts = new World(FAR.seed, 'far').ports;
    for (const [k, E] of Object.entries(S.PORTS)) expect((E.sea === 'far' ? farPorts : world.ports).some((P) => P.name === k), `PORTS has "${k}", which is not a port in the ${E.sea || 'home'} sea`);
    for (const P of farPorts) expect(S.PORTS[P.name]?.sea === 'far' && S.PORTS[P.name].style === 'eastern' && !!S.FEATURE_SITES[S.PORTS[P.name].feature] && P.name === (P.village ? FAR_TEXT.villages[P.village] : FAR_TEXT.harbor).name, `the far port ${P.name} has no entry of its own in PORTS, or it isn't in the eastern kit`);
    const names = (sea) => S.portsOf(sea).slice().sort().join();
    expect(names() === world.ports.map((P) => P.name).sort().join() && names('far') === farPorts.map((P) => P.name).sort().join(), 'portsOf (town-styles.js) should give each sea its own ports');
    const feats = Object.values(S.PORTS).map((E) => E.feature);
    expect(new Set(feats).size === feats.length, 'two ports share a feature');
    // ---- the chart (14.4): every port's feature has its picture, and the camp after the eruption has one too
    const { PORT_PICTURES, portPictureKey } = await load('ui/port-pictures.js');
    for (const [k, E] of Object.entries(S.PORTS)) expect(typeof PORT_PICTURES[E.feature] === 'function', `${k}'s ${E.feature} has no picture for the chart (ui/port-pictures.js)`);
    for (const P of [...world.ports, ...farPorts]) expect(portPictureKey(P) === S.PORTS[P.name]?.feature, `${P.name} should show its ${S.PORTS[P.name]?.feature} on the chart`);
    expect(portPictureKey({ port: true, camp: true, name: 'New Saltmarsh' }) === 'camp' && !portPictureKey({ port: false, name: 'Old Saltmarsh' }), 'after the eruption the camp should show its tents on the chart, and Old Saltmarsh no port picture');
    // ---- the kits: houses the size the plan asks for, and every colour a part names is in every palette
    for (const [style, K] of Object.entries(S.KITS)) {
      const sets = [K.templates, ...Object.values(K.templatesFor || {})];   // (a palette may have buildings of its own: the eastern kit's)
      for (const templates of sets) for (const [k, per] of [['cottage', 1], ['house', 1], ['tall', 1], ['row', 3]]) {
        const [w, , h] = templates[k].size;
        expect(w / per >= 4 && w / per <= 6 && h >= 3 && h <= 8, `${style}: a ${k} should be 4-6 m wide and 3-8 m tall, not ${(w / per).toFixed(1)} by ${h}`);
      }
      for (const templates of sets) for (const k of ['cottage', 'house', 'tall', 'row', 'warehouse', 'tavern', 'church']) expect(!!templates[k], `${style}: the kit has no ${k}`);
      const slots = new Set(['shutter', 'plinth', 'quay', 'quayWall', 'street', 'cobble', 'glass']);
      for (const tpl of sets.flatMap((t) => Object.values(t))) for (const p of [...tpl.parts, ...(tpl.timber || []), ...(tpl.block || [])]) { slots.add(p[1]); if (p[0] === 'gable' && p[9]) slots.add(p[9]); }
      for (const parts of Object.values(K.things)) for (const p of parts) slots.add(p[1]);
      slots.delete('fire');   // (a fire basket's flame is drawn lit, in its own colour)
      for (const [name, pal] of Object.entries(K.palettes)) for (const s of slots) if (s[0] !== '#' && !pal[s] && !pal[s.replace(/\d$/, '')]) errors.push(`${style}: the ${name} palette has no "${s}"`);
    }
    // a box's last entry is the faces it leaves out (letters) or, on a paper lantern, that it is round (true): neither is read as the other, lit or drawn as a plain box
    for (const [last, faces] of [[undefined, 12], ['u', 10], [true, 12]]) {
      const B = M.batch(), hung = [], part = ['box', 'paper', 1, 1, 1, 0, 1, 0, last], at = { x: 0, y: 0, z: 0, yaw: 0 };
      M.emit(B, at, [part], () => [1, 1, 1]); M.emit(B, at, [part], () => [1, 1, 1], hung);
      expect(B.done().position.length / 9 === faces && hung[0]?.round === (last === true), `town-shapes.js emit: a box that ends in ${JSON.stringify(last)} should be ${faces} triangles, and round only when it says true`);
    }
    // ---- the eastern kit (Phase 24.6a): its three looks, a small town of each. Vermilion is the far harbour's (24.6b), at every
    // state of the house on its hill; snow and red tile are the two villages' (24.7), each with its feature on the shore
    const trials = [];
    {
      const { drawnHeight } = await load('island-forms.js');
      const looks = Object.keys(S.KITS.eastern.palettes);
      expect(['vermilion', 'snow', 'redTile'].every((k) => looks.includes(k) && farPorts.filter((P) => S.PORTS[P.name].palette === k).length === 1) && Object.keys(S.KITS.eastern.templatesFor).every((k) => looks.includes(k)), `the eastern kit should have its three palettes, each one port's: ${looks.join(', ')}`);
      for (const { name, spec, I: at, house } of farPorts.flatMap((P) => (S.PORTS[P.name].hill ? [0, 1, 2, 3] : [null]).map((house) => ({ name: P.name, spec: S.townSpec(P.name), I: { ...P, house: house ?? undefined }, house })))) {
        const I = at, g = drawnHeight(I), H = (x, z) => islandHeight(I, I.x + x, I.z + z), F = spec.kit.templates[spec.feature];
        const T = L.layoutTown(at, spec), n = house != null ? `${name}, ${house} shares of its house paid` : name, hill = (k) => /^hill\d$/.test(k);
        for (const [k, tpl] of Object.entries(spec.kit.templates)) {
          expect((tpl.panes.length || (hill(k) && k < 'hill2') || k === 'hotSprings') && tpl.panes.every((p) => p[6] === 'paper'), `${name}: the ${k}'s windows should all be paper screens`);
          // no writing: nothing on the walls to write on
          expect(![...tpl.parts, ...(tpl.block || [])].some((p) => p[1] === 'sign' || p[1] === 'clock'), `${name}: the ${k} has a sign or a clock face: there is no writing in the eastern towns`);
          // every slope the right way up (a face wound the wrong way isn't drawn at all)
          for (const p of [...tpl.parts, ...(tpl.block || [])]) if (p[0] === 'face' && ['roof', 'rib', 'ridge', 'snow', 'spring', 'springFall'].includes(p[1])) {
            const [, , a, b, d] = p, ny = (b[2] - a[2]) * (d[0] - a[0]) - (b[0] - a[0]) * (d[2] - a[2]);
            if (p.flat(2).some((v) => typeof v === 'number' && !Number.isFinite(v)) || ny < -1e-6) { errors.push(`${name}: a slope of the ${k}'s roof faces down`); break; }
          }
          const top = Math.max(...tpl.parts.flatMap((p) => (p[0] === 'face' ? p.slice(2).map((v) => v[1]) : p[0] === 'quad' ? [] : [p[0] === 'ball' ? p[6] + p[3] : p[6] + p[3]])));
          expect(Math.abs(top - tpl.size[2]) < 0.6, `${name}: the ${k} is ${top.toFixed(1)} m tall, not the ${tpl.size[2]} m its size says`);
        }
        const count = (list) => list.reduce((c, K) => ({ ...c, [K.kind]: (c[K.kind] || 0) + 1 }), {}), lots = count(T.lots), things = count(T.things);
        expect(JSON.stringify(T.lots) === JSON.stringify(L.layoutTown(at, spec).lots), `${n}: laid out twice, it comes out differently`);
        expect(T.lots.length >= 18 && T.lots.length <= 35 && !!T.feature === !!F && !!T.church && !!T.light, `${n} should be small, 18-35 buildings, with its hall, its light and its feature: it has ${T.lots.length}`);
        for (const k of Object.keys(spec.kit.templates)) expect(hill(k) ? (lots[k] || 0) === (k === `hill${house}` ? 1 : 0) : lots[k] > 0 || (k === 'lighthouse' && F?.light) || (k === 'row' && lots.tall > 2), `${n} has ${lots[k] || 'no'} ${k}`);
        for (const [k, least] of [['stoneLantern', 6], ['pathLamp', 2], ['pineWall', 2], ['skiff', 1], ['netRack', 2], ['fishRack', 1], ['barrel', 3], ['cross', 1]]) expect((things[k] || 0) >= least, `${n}: ${things[k] || 0} of its ${k} (${least} at least)`);
        T.lots.forEach((K, i) => {
          const where = `${n}: the ${K.kind} at ${K.x.toFixed(0)}, ${K.z.toFixed(0)}`, lo = Math.min(...[-1, 0, 1].flatMap((fx) => [-1, 0, 1].map((fz) => H(...L.lotPoint(K, fx * K.hw, fz * K.hd)))));
          expect(lo >= L.lowestGround(K.footing) && (K.footing !== 'ground' || K.floor - lo <= L.LOT.maxStep + 1e-6), `${where} is on ground that doesn't take it`);
          expect(!L.lotsOverlap(K, T.pier, 0.3) && T.lots.slice(0, i).every((O) => !L.lotsOverlap(K, O, 0.2)), `${where} stands on the pier or another building`);
        });
        // (one with a height of its own stands on the house's terrace)
        for (const Th of T.things) if (['skiff', 'netRack', 'fishRack', 'pineWall', 'stoneLantern'].includes(Th.kind) && Th.y == null && (H(Th.x, Th.z) < 0.4 || T.lots.some((K) => { const dx = Th.x - K.x, dz = Th.z - K.z, c = Math.cos(K.yaw), s = Math.sin(K.yaw); return Math.abs(dx * c - dz * s) < K.hw && Math.abs(dx * s + dz * c) < K.hd; }))) errors.push(`${n}: a ${Th.kind} stands in the water or in a building`);
        const hi = M.meshTown(T, { ground: g }), lo = M.meshTown(T, { ground: g, low: true });
        for (const [q, mesh, B] of [['High', hi, S.TOWN_BUDGET], ['Low', lo, S.TOWN_BUDGET.low]]) {
          const C = M.townCost(mesh);
          expect(C.near.calls <= B.calls && C.near.triangles <= B.triangles && C.far.calls <= S.TOWN_BUDGET.far.calls && C.far.triangles <= S.TOWN_BUDGET.far.triangles, `${n} on ${q}: ${C.near.calls} draws and ${Math.round(C.near.triangles)} triangles up close, ${C.far.calls} and ${Math.round(C.far.triangles)} from far off: over the budget`);
          for (const k of ['ground', 'buildings', 'blocks', 'small', 'panes']) if (!(mesh[k].triangles > 0) || mesh[k].position.some((v) => !Number.isFinite(v))) errors.push(`${n} on ${q}: the ${k} batch is empty or broken`);
        }
        const Y = hi.tally;
        expect(Math.abs(Y.lit / Y.windows - S.TOWN_NIGHT.lit) < 0.12 && Y.paper >= 20 && hi.lamps.length >= 30, `${n} at night: ${Y.lit} of ${Y.windows} screens lit, ${Y.paper} paper lanterns, ${hi.lamps.length} lamps`);
        // a screen glows through the whole sheet: warmest in the middle, dimmer at its edges, never dark there
        const W = hi.panes.warm, L0 = hi.panes.lit, sum = (i) => W[i] + W[i + 1] + W[i + 2];
        // (the first lit one: a lantern's sides are lit the same all over)
        let sheet = 0;
        while (sheet < W.length && !(L0[(sheet / 3) * 2] < 1 && sum(sheet) !== sum(sheet + 3))) sheet += 9;
        expect(sum(sheet) > sum(sheet + 3) && sum(sheet + 3) > 0.25 * sum(sheet), `${n}: its paper screens should glow from the middle out`);
        trials.push(`${name} ${T.lots.length} buildings, ${Math.round(M.townCost(hi).near.triangles)} triangles (${Math.round(M.townCost(lo).near.triangles)} on Low)`);
        // ---- a village's feature (24.7): seen from the way in, on the shore past the quay's end; steam off every pool; the pagoda its light
        if (F) {
          const D = I.dock, K = T.feature, dir = [Math.cos(D.angle), Math.sin(D.angle)], eye = [dir[0] * (D.coastR + 400), 4, dir[1] * (D.coastR + 400)], top = [K.x, K.top - 1, K.z];
          let hid = null;
          for (let i = 0; i <= 400 && !hid; i++) {
            const [x, y, z] = [0, 1, 2].map((j) => eye[j] + (top[j] - eye[j]) * (i / 400));
            if (H(x, z) > y) hid = 'the hill';
            for (const O of T.lots) { const dx = x - O.x, dz = z - O.z, c = Math.cos(O.yaw), s = Math.sin(O.yaw); if (O !== K && Math.abs(dx * c - dz * s) < O.hw && Math.abs(dx * s + dz * c) < O.hd && y < O.floor + O.h) hid = `a ${O.kind}`; }
          }
          expect(!hid, `${n}'s ${spec.feature} can't be seen from the way in: ${hid} is in the way`);
          expect(Math.max(...F.size) >= 15 && Math.max(...F.size) <= 30 && (K.s > spec.quay[1] || K.s < spec.quay[0]), `${n}'s ${spec.feature} should be 15-30 m tall or wide, on the shore past the quay's end`);
          const away = Math.max(...[...T.lots, ...T.things, ...T.paving.flatMap((P) => P.pts)].map((p) => Math.abs(Math.atan2(Math.sin(Math.atan2(p.z, p.x) - D.angle), Math.cos(Math.atan2(p.z, p.x) - D.angle)))));
          expect(away <= S.TOWN_ARC, `${n} reaches ${deg(away)}° round from its dock (${deg(S.TOWN_ARC)}° at most)`);
          const tx = I.treasure.x - I.x, tz = I.treasure.z - I.z;
          expect(T.lots.every((O) => Math.hypot(O.x - tx, O.z - tz) > Math.max(O.hw, O.hd) + 40) && T.exclusions.every(([x, z, r]) => Math.hypot(x - tx, z - tz) > r + 10), `${n} is built over its treasure`);
          expect(T.berths.length >= 2 && T.berths.every((B) => H(B.x, B.z) < -0.6), `${n} should have boats along its quay, afloat`);
          // (docked, the camera isn't in a building)
          for (const turn of [-0.6, 0, 0.6]) { const [bx, bz] = [D.x - I.x, D.z - I.z], a = T.ahead + turn; expect(L.armClear(T, bx, 4, bz, bx + Math.sin(a) * 22, 10, bz + Math.cos(a) * 22) === 1, `${n}: a building stands in the docked camera's way`); }
          if (F.light) {
            expect(T.lots.every((O) => O === K || O.floor + O.h < K.top - 3) && Math.abs(T.light.y - (K.floor + F.light.y)) < 1e-6 && !T.lots.some((O) => O.role === 'lighthouse'), `${n}'s ${spec.feature} should stand over every roof, its lamp the only lighthouse`);
            const storeys = F.parts.filter((p) => p[0] === 'box' && p[1] === 'hall').length, hung = F.parts.filter((p) => p[0] === 'box' && p[1] === 'paper2' && p[8] === true).length;
            expect(storeys === 5 && hung === 5, `${n}'s pagoda should have five storeys and a lantern under each roof, not ${storeys} and ${hung}`);
          }
          if (spec.feature === 'hotSprings') expect(hi.steam.length === F.steam.length + (things.hotPool || 0) * spec.kit.steam.hotPool.length && lo.steam.length === hi.steam.length && things.hotPool > 0 && hi.steam.every((p) => p.length === 4 && p.every(Number.isFinite)), `${n}: steam should rise from every pool, at the springs and along the beach`);
        }
        // the lamp in the house's window: once all of it is paid for, every night, whatever the hour
        expect(Y.always === (house === 3 ? 1 : 0), `${n}: ${Y.always} windows lit every night (the house on the hill's, once the third share is paid, and no other)`);
      }
    }
    // ---- each town that is built
    const built = [], lampsBy = {};
    const inside = (R, x, z, grow = 0) => { const dx = x - R.x, dz = z - R.z, c = Math.cos(R.yaw), s = Math.sin(R.yaw); return Math.abs(dx * c - dz * s) < R.hw + grow && Math.abs(dx * s + dz * c) < R.hd + grow; };
    for (const I of world.ports) {
      const spec = S.townSpec(I.name);
      if (!spec) { expect(L.layoutTown(I) === null, `${I.name} has no town yet, but a layout`); continue; }
      const T = L.layoutTown(I), H = (x, z) => islandHeight(I, I.x + x, I.z + z), D = I.dock, n = I.name;
      const again = L.layoutTown(I);
      expect(JSON.stringify(T.lots) === JSON.stringify(again.lots) && JSON.stringify(T.things) === JSON.stringify(again.things), `${n}: laid out twice, the town comes out differently`);
      // what a town has
      const homes = T.lots.filter((K) => K !== T.feature && K !== T.church && K.role !== 'mill');
      for (const kind of ['quay', 'main', 'square']) expect(T.paving.some((P) => P.kind === kind), `${n} has no ${kind === 'main' ? 'main street' : kind}`);
      expect(!!T.church && !!T.lighthouse && !!T.feature, `${n} should have a church, a lighthouse and its feature`);
      expect(homes.length >= 30 && T.lots.length >= 35 && T.lots.length <= 60, `${n} should have 35-60 buildings: it has ${T.lots.length}`);
      expect(T.lots.some((K) => K.kind === 'tavern') && T.lots.filter((K) => K.kind === 'warehouse').length >= 2, `${n}'s quay should have its tavern and its net lofts`);
      const quay = T.paving.find((P) => P.kind === 'quay');
      if (quay) { const len = (quay.pts.length - 1) * 2.2, min = spec.stilts ? 25 : 55; expect(len > min && len < 95, `${n}'s quay should be ${spec.stilts ? '30' : '60'}-90 m long (shorter where houses on piles line the beach): it is about ${Math.round(len)} m`); }
      const FT = spec.kit.templates[spec.feature], size = Math.max(...FT.size), site = S.FEATURE_SITES[spec.feature];
      expect(size >= 15 && size <= 30, `${n}'s feature should be 15-30 m tall or wide: it is ${size} m`);
      const feat = (K) => K === T.feature || K.role === 'mill';   // (a line of mills is one feature)
      // every lot: on dry ground its plinth can take, clear of the pier, the lighthouse, held ground and every other lot, and on the dock's side
      T.lots.forEach((K, i) => {
        // (closer points for what stands at the water's edge or on piles, where the sea bed falls away under it)
        const grid = K.footing === 'ground' ? [-1, 0, 1] : [-1, -0.5, 0, 0.5, 1], pts = [], tpl = spec.kit.templates[K.kind];
        for (const fx of grid) for (const fz of grid) pts.push(L.lotPoint(K, fx * K.hw, fz * K.hd));
        const g = pts.map(([x, z]) => H(x, z)), lo = Math.min(...g), where = `${n}: the ${K.kind} at ${K.x.toFixed(0)}, ${K.z.toFixed(0)}`;
        // on dry ground; or, where it stands at the water's edge or on piles, no further down than that allows, and
        // never over water a boat could sail into it from
        expect(L.lowestGround(K.footing) >= AGROUND, `${where}: its footing lets it stand over water a boat can sail into`);
        expect(lo >= L.lowestGround(K.footing), `${where} stands on ground ${lo.toFixed(1)} m high: ${K.footing === 'stilts' ? 'water too deep for its piles' : 'in the water'}`);
        if (K.footing === 'ground') expect(K.floor - lo <= (tpl.plinth || L.LOT.maxStep) + 1e-6, `${where} is on ground too steep for its plinth (${(K.floor - lo).toFixed(1)} m of fall)`);
        // (one that levels its floor: no ground within that far of its middle above it; and a terrace, not a cliff)
        if (tpl.level) for (let a = 0; a < 16; a++) for (const r of [0, 0.5, 1]) expect(H(...L.lotPoint(K, Math.cos(a / 2.55) * r * tpl.level, Math.sin(a / 2.55) * r * tpl.level)) <= K.floor + 0.3, `${where}: the hill stands through its level floor`);
        expect(!tpl.plinth || tpl.plinth <= 7, `${where}: a plinth of ${tpl.plinth} m is a cliff, not a terrace`);
        if (K.footing === 'stilts') expect(K.floor >= L.STILTS.deck && K.floor <= L.STILTS.deck + L.LOT.sink && K.steps === 0, `${where} is on piles: its floor should be the deck's (${L.STILTS.deck} m), not ${K.floor.toFixed(1)} m`);
        if (K.footing === 'shore') expect(K.floor >= L.QUAY.top && K.steps === 0, `${where} stands at the water's edge below the quay's top`);
        expect(Math.max(...g) - K.floor <= (tpl.sink || L.LOT.sink) + 1e-6, `${where} is buried ${(Math.max(...g) - K.floor).toFixed(1)} m deep in the hill at its back`);
        expect(site === 'pierFoot' && K === T.feature ? true : !L.lotsOverlap(K, T.pier, 0.3), `${where} is on the pier`);
        const isLight = K.role === 'lighthouse' || (K === T.feature && FT.light);
        expect(isLight || !T.lighthouse || Math.hypot(K.x - T.lighthouse.x, K.z - T.lighthouse.z) > Math.max(K.hw, K.hd) + 3, `${where} is in the lighthouse`);
        for (const R of T.reserved) expect(!L.lotsOverlap(K, R, 0.5), `${where} is on the ${R.name}`);
        for (let j = 0; j < i; j++) if (L.lotsOverlap(K, T.lots[j], 0.2)) errors.push(`${where} overlaps the ${T.lots[j].kind} at ${T.lots[j].x.toFixed(0)}, ${T.lots[j].z.toFixed(0)}`);
        for (const [x, z] of pts) if (Math.abs(Math.atan2(Math.sin(Math.atan2(z, x) - D.angle), Math.cos(Math.atan2(z, x) - D.angle))) > S.TOWN_ARC) { errors.push(`${where} is more than ${deg(S.TOWN_ARC)}° round from the dock`); break; }
        // rows face the sea: a door looks out from the island, not into the hill
        if (K.row >= 0) expect((Math.sin(K.yaw) * K.x + Math.cos(K.yaw) * K.z) / Math.hypot(K.x, K.z) > 0.6, `${where} has its back to the sea`);
        expect(T.exclusions.some(([x, z, r]) => Math.hypot(x - K.x, z - K.z) < r - Math.max(K.hw, K.hd)), `${where} has trees growing through it (no exclusion covers it)`);
      });
      // nothing paved or standing strays past the arc either, and the treasure is clear of it all
      const round = (x, z) => Math.abs(Math.atan2(Math.sin(Math.atan2(z, x) - D.angle), Math.cos(Math.atan2(z, x) - D.angle)));
      const all = [...T.things, ...T.berths, ...T.paving.flatMap((P) => P.pts)];
      const widest = Math.max(...all.map((p) => round(p.x, p.z)));
      expect(widest <= S.TOWN_ARC, `${n} reaches ${deg(widest)}° round from its dock (${deg(S.TOWN_ARC)}° at most)`);
      const tx = I.treasure.x - I.x, tz = I.treasure.z - I.z;
      const nearest = Math.min(...T.lots.map((K) => Math.hypot(K.x - tx, K.z - tz) - Math.max(K.hw, K.hd)), ...all.map((p) => Math.hypot(p.x - tx, p.z - tz)));
      expect(nearest > 40 && T.exclusions.every(([x, z, r]) => Math.hypot(x - tx, z - tz) > r + 10), `${n}'s treasure is ${nearest.toFixed(0)} m from its town: built over`);
      // the feature from the way in: from a deck 400 m out, nothing stands between the eye and its top
      {
        const dir = [Math.cos(D.angle), Math.sin(D.angle)], eye = [dir[0] * (D.coastR + 400), 4, dir[1] * (D.coastR + 400)];
        const hidden = (top, own = null) => {
          for (let k = 0; k <= 400; k++) {
            const f = k / 400, x = eye[0] + (top[0] - eye[0]) * f, y = eye[1] + (top[1] - eye[1]) * f, z = eye[2] + (top[2] - eye[2]) * f;
            if (H(x, z) > y) return 'the hill';
            for (const K of T.lots) if (K !== own && inside(K, x, z) && y < K.floor + K.h) return `a ${K.kind}`;
          }
          return null;
        };
        // (every mill of a line of them, from the sails' hub up)
        for (const F of T.lots.filter(feat)) {
          const hid = hidden(F === T.feature || !FT.mill ? [F.x, F.top ?? F.floor + FT.size[2] - 1, F.z] : [F.x, F.floor + FT.mill.y, F.z], F);
          expect(!hid, `${n}'s ${spec.feature}${F === T.feature ? '' : ` at ${F.x.toFixed(0)}, ${F.z.toFixed(0)}`} can't be seen from the way in: ${hid} is in the way`);
        }
        // a feature up the hill or on a headland stands over every roof; one down by the water (a gate, a hull) is the
        // first thing you come to instead, so nothing stands between it and the sea
        if (['square', 'headland', 'hilltop', 'line', 'ridge'].includes(site)) expect(T.lots.every((K) => feat(K) || K.floor + K.h < T.feature.top - 3), `${n}'s ${spec.feature} should stand over every other roof`);
        else {
          const F = T.feature, toSea = (K) => Math.sin(T.ahead) * (K.x - F.x) + Math.cos(T.ahead) * (K.z - F.z), across = (K) => Math.cos(T.ahead) * (K.x - F.x) - Math.sin(T.ahead) * (K.z - F.z);
          const before = T.lots.filter((K) => K !== F && toSea(K) > 0 && Math.abs(across(K)) < F.hw + K.hw - 0.5);
          expect(!before.length, `${n}'s ${spec.feature} should be the first thing you come to from the sea: ${before.map((K) => `a ${K.kind}`).join(', ')} stands before it`);
        }
        if (['hilltop', 'line', 'ridge'].includes(site)) for (const F of T.lots.filter(feat)) expect(T.lots.every((K) => K.row < 0 || K.d + K.hd < F.d - F.hd), `${n}'s ${spec.feature} should stand above the town, not among its rows`);
        // a line of windmills: as many as the template says, along one contour, each with sails to turn
        if (site === 'ridge') {
          const mills = T.lots.filter(feat), M2 = M.meshTown(T, { ground: H });
          expect(mills.length === (FT.ridge || 1) && mills.every((K) => Math.abs(K.d - T.feature.d) < 0.01), `${n} should have ${FT.ridge} ${spec.feature} along one contour: it has ${mills.length}`);
          expect(M2.mills.length === mills.length && M2.sails?.triangles > 0, `${n}: each of its ${spec.feature} should have sails to turn`);
        }
        // the lantern stair: a stair from the quay to the chapel's door, strung with lanterns all the way, most of them
        // seen from the way in (the hill may hide a few)
        if (site === 'line') {
          const flights = T.paving.filter((P) => P.steps), strings = T.things.filter((Th) => Th.kind === 'lanterns' && Th.k === 1);   // (a lane's are drawn smaller)
          const first = flights[0]?.pts[0], last = flights[flights.length - 1]?.pts.slice(-1)[0], door = L.lotPoint(T.feature, 0, T.feature.hd);
          expect(flights.length === 2 && Math.hypot(first.x - T.dock.x, first.z - T.dock.z) < 15 && Math.hypot(last.x - door[0], last.z - door[1]) < 1.5, `${n}'s lantern stair should run from the quay to its chapel's door`);
          const length = Math.hypot(last.x - first.x, last.z - first.z);
          expect(length > 55, `${n}'s lantern stair is only ${Math.round(length)} m long, quay to chapel`);
          const seen = strings.filter((Th) => !hidden([Th.x, (Th.y ?? H(Th.x, Th.z)) + 3.1, Th.z])).length;
          expect(strings.length >= length / L.STAIR.every - 2 && seen >= strings.length * 0.7, `${n}'s lantern stair should be strung with lanterns all the way, most of them seen from the way in: ${strings.length} strings, ${seen} seen`);
          // the stair on its hill (town-stair.js): each flight begins on the paving at its foot, no step rises more than
          // a step, the street's flight lies on the ground all the way, and the last reaches the terrace
          const { stairOf } = await load('town-stair.js'), stairs = flights.map((P) => stairOf(P, H)), [street, last2] = stairs;
          for (const F of stairs) {
            const p = F.point(0, -1), q = F.point(0, 1), off = Math.min(F.steps[0].was[0] - H(p.x, p.z), F.steps[0].was[1] - H(q.x, q.z));
            expect(off < 0.4, `${n}: a flight of its lantern stair hangs ${off.toFixed(1)} m over the ground at its foot`);
            for (const S1 of F.steps) for (const e of [0, 1]) if (S1.y[e] - S1.was[e] > 0.26) { errors.push(`${n}: a step of its lantern stair rises ${(S1.y[e] - S1.was[e]).toFixed(2)} m`); break; }
          }
          for (const S1 of street.steps) for (const e of [-1, 1]) {
            const p = street.point((S1.t0 + S1.t1) / 2, e), off = S1.y[(e + 1) / 2] - H(p.x, p.z);
            if (S1.y[0] > L.QUAY.top + 0.1 && (off > 0.6 || off < 0)) { errors.push(`${n}: a step of the stair up from the quay lies ${off.toFixed(2)} m off the hill at (${p.x.toFixed(0)}, ${p.z.toFixed(0)})`); break; }
          }
          expect(Math.abs(last2.steps[last2.steps.length - 1].y[0] - T.feature.floor) < 0.03 && [-1, 0, 1].every((e) => { const p = last2.point(last2.length + last2.landing, e), dx = p.x - T.feature.x, dz = p.z - T.feature.z; return dx * Math.sin(T.feature.yaw) + dz * Math.cos(T.feature.yaw) < T.feature.hd; }), `${n}'s lantern stair doesn't reach its chapel's terrace`);
          // nothing but its lanterns stands on it
          for (const Th of T.things) if (Th.kind !== 'lanterns' && stairs.some((F) => F.at(Th.x, Th.z) > -Infinity)) errors.push(`${n}: a ${Th.kind} stands on its lantern stair`);
          // each string over the step it stands on: not buried in the last flight, not floating over the first
          const treadAt = (Th) => Math.max(H(Th.x, Th.z), ...stairs.map((F) => F.at(Th.x, Th.z)));
          for (const Th of strings) if (Math.abs((Th.y ?? H(Th.x, Th.z)) + 0.05 - treadAt(Th)) > 0.6) { errors.push(`${n}: a string of lanterns at ${Th.x.toFixed(0)}, ${Th.z.toFixed(0)} stands ${((Th.y ?? 0) - treadAt(Th)).toFixed(1)} m off its step`); break; }
        }
        // a string of lanterns has both its posts in the ground, on the stair and across a lane
        for (const Th of T.things.filter((K) => K.kind === 'lanterns')) for (const p of L.thingParts(spec.kit, Th)) {
          if (p[0] !== 'box' || p[3] < 1) continue;
          const [x, z] = L.lotPoint(Th, p[5] * Th.k, 0), foot = (Th.y ?? H(Th.x, Th.z)) + p[6] * Th.k - H(x, z);
          if (foot > 0) { errors.push(`${n}: a post of its lanterns ends ${foot.toFixed(1)} m over the ground at (${x.toFixed(0)}, ${z.toFixed(0)})`); break; }
        }
        if (site === 'headland') expect(T.feature.s > spec.quay[1] || T.feature.s < spec.quay[0], `${n}'s ${spec.feature} should stand on the shore past the quay's end`);
      }
      // the lighthouse: where the town draws it (its kit's own, or a feature that is one), its lamp is at the top
      // of it and world.js puts the glow and the beam there; the great light is twice as high as any other
      if (T.light) {
        const LH = FT.light ? T.feature : T.lots.find((K) => K.role === 'lighthouse');
        expect(!!LH && Math.abs(T.light.y - (LH.floor + spec.kit.templates[LH.kind].light.y)) < 1e-6 && Math.hypot(T.light.x - T.lighthouse.x, T.light.z - T.lighthouse.z) < 1e-6, `${n}: its lighthouse's lamp is not where the town draws it`);
        expect(T.lots.filter((K) => K.role === 'lighthouse').length === (FT.light ? 0 : 1), `${n} should have one lighthouse: ${FT.light ? 'its feature' : "its kit's"}`);
      } else expect(!spec.kit.templates.lighthouse && !FT.light, `${n}'s kit draws its own lighthouse, but the town has no lamp for world.js`);
      if (FT.light) {
        const highest = Math.max(12.05, ...Object.values(S.KITS).map((K2) => K2.templates.lighthouse?.light.y || 0));
        expect(FT.light.y >= 2 * highest * 0.98, `${n}'s ${spec.feature}: its light at ${FT.light.y} m should be twice the height of any other lighthouse's (${highest} m)`);
      }
      // the gate: astride the foot of the pier, the pier and the main street through its arch
      if (site === 'pierFoot') {
        const F = T.feature, across = (x, z) => Math.cos(F.yaw) * (x - F.x) - Math.sin(F.yaw) * (z - F.z);
        expect(Math.abs(across(T.pier.x, T.pier.z)) + T.pier.hw < 3.5 && L.lotsOverlap(F, T.pier, 0), `${n}'s ${spec.feature} should stand astride the pier's foot, the pier through its arch`);
        expect(T.paving.some((P) => P.kind === 'main' && P.pts.some((p) => inside(F, p.x, p.z) && Math.abs(across(p.x, p.z)) + spec.kit.street / 2 < 3.6)), `${n}: the main street should run through the ${spec.feature}'s arch`);
      }
      // the houses on piles: over the shallows, a boardwalk before them
      if (spec.stilts) {
        const piles = T.lots.filter((K) => K.footing === 'stilts');
        expect(piles.filter((K) => K.role === 'stilts').length >= 6 && piles.every((K) => H(...L.lotPoint(K, 0, K.hd)) < 0.6), `${n} should have a row of houses on piles at the water's edge: it has ${piles.length}`);
        const walks = T.paving.filter((P) => P.kind === 'boardwalk');
        expect(walks.length && walks.every((P) => P.pts.length > 4), `${n}'s houses on piles have no boardwalk`);
        // over the surf, where the water is too shallow for a boat: it can't be sailed through
        const edges = walks.flatMap((P) => P.pts.flatMap((q) => [-0.5, 0.5].map((e) => H(q.x + q.px * e * P.w, q.z + q.pz * e * P.w))));
        expect(edges.some((h) => h < 0) && Math.min(...edges) >= AGROUND, `${n}'s boardwalk should stand over the surf, no deeper than a boat runs aground (${AGROUND} m): it goes down to ${Math.min(...edges).toFixed(1)} m`);
        expect(T.berths.every((B) => H(B.x, B.z) < -0.6), `${n}: a boat is moored on the beach`);
      }
      // the salt pans: on the beach flats, level, and enough of them to see from the sea
      if (spec.pans) {
        const pans = T.things.filter((Th) => Th.kind === 'saltPan');
        expect(pans.length >= 6 && pans.every((Th) => Th.y >= 0.3 && Th.y < 3.2 && Th.keep), `${n} should have salt pans on the beach flats: it has ${pans.length}`);
      }
      // the snow: every roof steeper than the kit's own (the feature's is its own), and no chimney buried in one
      if (spec.steep) {
        const K0 = S.KITS[spec.style].templates;
        for (const [k, tpl] of Object.entries(spec.kit.templates)) {
          if (k === spec.feature) continue;
          const g0 = K0[k].parts.filter((p) => p[0] === 'gable'), g1 = tpl.parts.filter((p) => p[0] === 'gable');
          expect(g1.every((p, i) => Math.abs(p[3] - g0[i][3] * spec.steep) < 1e-9), `${n}: the ${k}'s roofs aren't ${spec.steep} times as steep`);
          const ridge = Math.max(0, ...g1.map((p) => p[6] + p[3]));
          expect(tpl.parts.filter((p) => p[1] === 'chimney').every((p) => p[6] + p[3] > ridge - 1.6), `${n}: the ${k}'s chimneys are buried in its steeper roof`);
        }
      }
      // the slipway's lot, where the port holds one: free, and running from the water up the beach
      const slip = T.reserved.find((R) => R.name === 'slipway');
      expect(!!slip === !!spec.slipway, `${n} ${spec.slipway ? 'should hold a lot for the slipway' : 'holds a slipway it was not asked for'}`);
      if (slip) {
        const edges = T.paving.flatMap((P) => P.pts.flatMap((p) => [-1, 1].map((e) => ({ x: p.x + p.px * e * P.w / 2, z: p.z + p.pz * e * P.w / 2, px: 0 }))));
        const on = [...all, ...edges].filter((p) => inside(slip, p.x, p.z));
        expect(!on.length, `${n}'s slipway lot is not free: ${on.length} things or paving stones on it (${on.map((p) => p.kind || (p.px != null ? 'paving' : 'a boat')).join(', ')})`);
        const sea = L.lotPoint(slip, 0, slip.hd), land = L.lotPoint(slip, 0, -slip.hd);
        expect(H(...sea) < -0.8 && H(...land) > 1.2, `${n}'s slipway should run from the water up the beach: it runs from ${H(...sea).toFixed(1)} m to ${H(...land).toFixed(1)} m`);
        expect(Math.hypot(slip.x - T.pier.x, slip.z - T.pier.z) < 60, `${n}'s slipway should be beside the dock`);
      }
      // Grandma's cottage, at Port Haven: alone, above every other house
      if (spec.cottage) {
        const C = T.cottage;
        expect(!!C, `${n} has no ground for Grandma's cottage`);
        if (C) expect(homes.every((K) => K === C || (K.floor < C.floor - 4 && Math.hypot(K.x - C.x, K.z - C.z) > 18)), `${n}: Grandma's cottage should stand alone on the hill above the town`);
      }
      // drawn: the triangles add up, inside the budget at every level of detail, on High and on Low
      const ground = (x, z) => H(x, z), hi = M.meshTown(T, { ground }), lo = M.meshTown(T, { ground, low: true });
      for (const [q, mesh, B] of [['High', hi, S.TOWN_BUDGET], ['Low', lo, S.TOWN_BUDGET.low]]) {
        const C = M.townCost(mesh);
        expect(C.near.calls <= B.calls && C.near.triangles <= B.triangles, `${n} on ${q}: ${C.near.calls} draws and ${Math.round(C.near.triangles)} triangles up close (${B.calls} and ${B.triangles} at most)`);
        expect(C.mid.triangles < C.near.triangles * 0.6 && C.far.calls <= S.TOWN_BUDGET.far.calls && C.far.triangles <= S.TOWN_BUDGET.far.triangles, `${n} on ${q}: ${Math.round(C.mid.triangles)} triangles from mid distance, ${C.far.calls} draws and ${Math.round(C.far.triangles)} triangles from far off`);
        for (const k of ['ground', 'buildings', 'blocks', 'small', 'panes']) if (!(mesh[k].triangles > 0) || mesh[k].position.some((v) => !Number.isFinite(v))) errors.push(`${n} on ${q}: the ${k} batch is empty or broken`);
      }
      expect(lo.small.triangles < hi.small.triangles && lo.lamps.filter((l) => !l.dim).length <= hi.lamps.length * 0.62, `${n}: Low should have no glazing bars and about half the lamps`);
      // lit: about two windows in three, each at its own moment between the two marks, some of those dark again late
      {
        const N = S.TOWN_NIGHT, Y = hi.tally, lit = hi.panes.lit, marks = new Set();
        for (let i = 0; i < lit.length; i += 2) if (lit[i] > N.from + 0.06 && lit[i] <= N.to) marks.add(lit[i].toFixed(3));
        expect(Y.windows > 150 && marks.size > 40, `${n}: its ${Y.windows} windows should light one at a time, not together (${marks.size} moments)`);
        expect(Math.abs(Y.lit / Y.windows - N.lit) < 0.1, `${n}: ${Math.round((Y.lit / Y.windows) * 100)}% of its windows light (about ${Math.round(N.lit * 100)}%)`);
        expect(Math.abs(Y.bed / Y.lit - N.bed) < 0.12, `${n}: ${Math.round((Y.bed / Y.lit) * 100)}% of its lit windows go dark late (about ${Math.round(N.bed * 100)}%)`);
        expect(Y.always === (spec.cottage ? 1 : 0), `${n}: Grandma's window, and only hers, should be lit every night whatever the hour (${Y.always} are)`);
        let first = Infinity; for (let i = 0; i < lit.length; i += 2) first = Math.min(first, lit[i]);
        expect(!spec.cottage || first < N.from, `${n}: Grandma's window should be the first to light`);
        expect(hi.lamps.length >= 30 && hi.clock.length === (FT.clock ? 4 : 0) && hi.streaks.length >= 3 && hi.smoke.length >= 6, `${n}: ${hi.lamps.length} lamps, ${hi.clock.length} clock faces, ${hi.streaks.length} streaks on the water, ${hi.smoke.length} chimneys that smoke`);
        // the south strings paper lanterns across its streets; Lanternfall hangs hundreds, the brightest port at night
        if (spec.kit.things.lanterns) expect(Y.paper >= (site === 'line' ? 200 : 24), `${n}: ${Y.paper} paper lanterns (${site === 'line' ? 'hundreds, on the stair' : 'some, across its streets'})`);
        lampsBy[n] = hi.lamps.length;
      }
      // the camera at the dock (game.js): wherever it is turned, it is pulled in front of any building
      // between it and the boat (town-layout.js `armClear`), never left inside one
      let shortest = Infinity;
      {
        const tx = D.x - I.x, tz = D.z - I.z, ty = 3.5, inBox = (K, x, y, z) => {
          const c = Math.cos(K.yaw), s = Math.sin(K.yaw), lx = c * (x - K.x) - s * (z - K.z), lz = s * (x - K.x) + c * (z - K.z);
          return Math.abs(lx) < K.hw && Math.abs(lz) < K.hd && y < K.floor + K.h && y > K.base - 1;
        };
        for (let a = 0; a < 72; a++) for (const dist of [20, 30, 60]) for (const p of [0.12, 0.3, 0.7]) {
          const yaw = (a / 72) * Math.PI * 2, x0 = tx - Math.sin(yaw) * dist * Math.cos(p), z0 = tz - Math.cos(yaw) * dist * Math.cos(p);
          const y0 = Math.max(ty + dist * Math.sin(p), H(x0, z0) + 3), k = L.armClear(T, tx, ty, tz, x0, y0, z0);
          const x = tx + (x0 - tx) * k, z = tz + (z0 - tz) * k, y = Math.max(ty + (y0 - ty) * k, H(x, z) + 3);
          if (k < 1) shortest = Math.min(shortest, Math.hypot(x - tx, y - ty, z - tz));
          const hit = T.lots.find((K) => inBox(K, x, y, z));
          if (hit) { errors.push(`${n}: the docked camera, turned to ${Math.round((yaw * 180) / Math.PI)}° ${dist} m out, ends up inside the ${hit.kind}`); a = 72; break; }
        }
      }
      const cost = M.townCost(hi).near;
      if (shortest < Infinity) built.push(`${n}: the docked camera pulled in to ${shortest.toFixed(1)} m at the closest`);
      built.push(`${n}: ${T.lots.length} buildings (${homes.filter((K) => K.kind === 'row').length} rows of three), ${T.things.length} small things, ${cost.calls} draws and ${Math.round(cost.triangles)} triangles up close, ${Math.round(M.townCost(lo).near.triangles)} on Low, ${Math.round(M.townCost(hi).far.triangles)} from far off`);
    }
    expect(built.length >= 1 && !!S.townSpec('Port Haven'), 'Port Haven should have its town');
    // the brightest port at night is the one with the lantern stair
    const stairs = Object.keys(lampsBy).filter((k) => S.FEATURE_SITES[S.PORTS[k].feature] === 'line');
    for (const k of stairs) expect(Object.entries(lampsBy).every(([o, v]) => o === k || v < lampsBy[k]), `${k} should be the brightest port at night: ${lampsBy[k]} lamps, against ${Math.max(...Object.entries(lampsBy).filter(([o]) => o !== k).map(([, v]) => v))}`);
    // world.js hands a port with a town over to sea-town.js, and keeps the lighthouse where town-layout.js says it is
    const w = source[join(SRC, 'world.js')];
    expect(/const T = layoutTown\(I\);/.test(w) && /const L = T\?\.light \? null : lighthouseSpot\(I\);/.test(w) && /let lamp = T\?\.light \|\| null;/.test(w) && /if \(T\) return this\.buildTown\(I, group, exclusions, T\);/.test(w), "world.js: buildPort no longer hands a port's town to sea-town.js, or its lighthouse's lamp to the town (update this check)");
    // Northwatch is a British harbour town on a temperate island (made so after its rng() calls)
    expect(world.ports.find((P) => P.name === 'Northwatch')?.biome === 'temperate', 'Northwatch should stand on a temperate island');
    const huts = world.ports.filter((P) => !S.townSpec(P.name)).length;
    return { errors, note: `${Object.keys(S.PORTS).length} ports, ${new Set(feats).size} features; the eastern kit: ${trials.join(', ')}; ${built.join('; ') || 'no towns'}; ${huts ? `${huts} ports keep their huts` : 'every port has its town'}` };
  },

  // Walking the ports (Phase 22.1): each town as a level (ashore/town-level.js), held to
  // ashore/town-walk.js in every port that has a town: every place on the ground before its
  // door, clear of everything, walked to from the pier and back without a jump; the way up
  // walked from the pier to its bench and back; from anywhere you can get to (walking,
  // dropping, jumping as high as you can) a way back to the pier with nothing harder than
  // ASHORE.design's jump; no fall over design.safeDrop onto anything but water; and the test
  // walker, the real controller, over the whole tour. Nothing in the game builds one yet.
  async townwalk() {
    const errors = [], expect = (ok, msg) => { if (!ok) errors.push(msg); };
    const { world } = await realWorld();
    const S = await load('town-styles.js'), { buildTownLevel, PLACE_TABS } = await load('ashore/town-level.js'), { validateTown } = await load('ashore/town-walk.js');
    // the places are the port screen's tabs
    const html = readFileSync(join(ROOT, 'index.html'), 'utf8');
    for (const [id, tab] of Object.entries(PLACE_TABS)) expect(html.includes(`data-tab="${tab}"`), `town-level.js: the ${id}'s tab "${tab}" is not a tab of the port screen in index.html`);
    const walked = [];
    let metres = 0, built = 0;
    for (const I of world.ports) {
      if (!S.townSpec(I.name)) continue;
      const L = buildTownLevel(I);
      if (!L) { errors.push(`${I.name} has a town but no level for it`); continue; }
      built++;
      // every place once (Grandma's at Port Haven only), each at its own lot's door but the board's
      const ids = L.places.map((Q) => Q.id), want = ['shipwright', 'paint', 'chandler', 'board', 'tailor', ...(L.town.cottage ? ['grandma'] : [])];
      expect(ids.length === want.length && want.every((k) => ids.includes(k)), `${I.name}: its places are ${ids.join(', ')}, not ${want.join(', ')}`);
      const lots = L.places.filter((Q) => Q.lot).map((Q) => Q.lot);
      expect(new Set(lots).size === lots.length, `${I.name}: two places share a door`);
      // the same town twice is the same level
      const again = buildTownLevel(I);
      expect(again.colliders.length === L.colliders.length && JSON.stringify(again.places.map((Q) => [Q.x, Q.y, Q.z])) === JSON.stringify(L.places.map((Q) => [Q.x, Q.y, Q.z])), `${I.name}: its level is not the same twice`);
      const v = validateTown(L);
      errors.push(...v.errors);
      if (v.stats.walked) { metres += v.stats.walked.metres; walked.push(`${I.name} ${Math.round(v.stats.walked.time)} s`); }
    }
    expect(built === 9, `${built} towns to walk, not 9`);
    return { errors, note: `${built} towns walked by the real controller, ${(metres / 1000).toFixed(1)} km: ${walked.join(', ')}` };
  },

  // The near kit (22.3, 22.5): a town up close, in every style that has a kit: what stands about its streets, its kerbs and its washing.
  // Every piece is drawn (every colour it names is in the kit or the palette), within the budget on foot
  // on High and Low, out of the places, the way up's foot and the pier, on the ground and not over an
  // edge; washing high enough to walk under; the town still walked by the real controller with the
  // furniture in it; and every town that can be walked has one. The far sea's three towns, which can't be walked
  // yet, are held to all of it too, and to having no writing anywhere.
  async townnear() {
    const errors = [], expect = (ok, msg) => { if (!ok) errors.push(msg); };
    const { world } = await realWorld();
    const S = await load('town-styles.js'), { layoutTown, lotsOverlap } = await load('town-layout.js'), { meshTown } = await load('town-shapes.js');
    const { buildTownLevel } = await load('ashore/town-level.js'), { validateTown } = await load('ashore/town-walk.js');
    const N = await load('town-near.js'), { inPlan, spanOf } = await load('ashore/town-ways.js');
    const notes = [], spare = [];
    let kits = 0;
    const names = [...(source[join(SRC, 'towns.js')].match(/^export const WALKABLE = new Set\(\[([^\]]*)\]\);$/m)?.[1] || '').matchAll(/'([^']+)'/g)].map((x) => x[1]);
    // every port with a town; and the far sea's: the harbour (Phase 24.6b), its house all paid for, and the two villages (24.7)
    const { World } = await realWorld(), { FAR } = await load('config.js'), farPorts = new World(FAR.seed, 'far').ports;
    const towns = [...world.ports.filter((I) => S.PORTS[I.name]?.ready && S.townSpec(I.name)).map((I) => ({ name: I.name, E: S.PORTS[I.name], lay: () => buildTownLevel(I) })),
      ...farPorts.map((I) => ({ name: I.name, E: S.PORTS[I.name], far: I.name, lay: () => buildTownLevel({ ...I, house: 3 }) }))];
    for (const { name, E, far, lay } of towns) {
      const L = lay();
      if (far) {
        // (each has its five places, and a bench at the end of its path until its own way up is built)
        expect(new Set(L.places.map((Q) => Q.lot || Q.id)).size === 5 && L.way.bench.y > L.spawn.y + 3, `${name}: its places are ${L.places.map((Q) => Q.id).join(', ')}, its bench at ${L.way.bench.y.toFixed(1)} m`);
        // no writing: no board behind a sign, nothing pinned up but bare sheets, and no box anywhere that is a thin dark stroke on a sheet
        const K = N.nearKit(L.town), pale = (c) => c[0] === '#' && [1, 3, 5].every((i) => parseInt(c.slice(i, i + 2), 16) > 0xb0), sheets = K.board.filter((p) => p[0] === 'quad');
        expect(K && K !== N.NEAR_KITS.home, `${name}: the ${E.style} style has no near kit`);
        for (const [id, parts] of [...Object.entries(K.signs), ['board', K.board]]) expect(!parts.some((p) => p[1] === 'sign' || p[1] === 'ink'), `${name}: the ${id}'s sign has a board to write on: there is no writing in the eastern towns`);
        expect(sheets.length && sheets.every((p) => pale(p[1])) && !sheets.some((p, i) => sheets.some((o, j) => j !== i && Math.abs(o[5] - p[5]) < (o[2] + p[2]) / 2 && o[6] < p[6] + p[3] && p[6] < o[6] + o[3])), `${name}: the sheets on its notice board should be bare, none over another`);
      }
      if (!N.nearKit(L.town)) { expect(N.meshNear(L) === null && !names.includes(name), `${name} can be walked, but the ${E.style} style has no near kit`); continue; }
      kits++;
      let hi, lo;
      try { hi = N.meshNear(L); lo = N.meshNear(L, { low: true }); } catch (e) { errors.push(`${name}: ${e.message}`); continue; }
      // ---- the budget on foot, High and Low
      const cost = [];
      for (const [q, M, B, low] of [['High', hi, N.NEAR_BUDGET, false], ['Low', lo, N.NEAR_BUDGET.low, true]]) {
        const C = N.nearCost(M, meshTown(L.town, { ground: L.groundAt, low }), { low });
        expect(C.calls <= B.calls && C.triangles <= B.triangles, `${name} on foot on ${q}: ${C.calls} draws and ${Math.round(C.triangles)} triangles, over the budget of ${B.calls} and ${B.triangles}`);
        if (far) spare.push(`${far} ${Math.round(B.triangles - C.triangles)} on ${q}`);
        cost.push(`${C.calls} draws, ${Math.round(C.triangles / 1000)}k triangles on ${q}`);
      }
      // ---- the same town twice is the same kit
      const again = N.nearTown(L);
      expect(JSON.stringify(again.items.map((T) => [T.kind, T.M])) === JSON.stringify(hi.near.items.map((T) => [T.kind, T.M])), `${name}: its near kit is not the same twice`);
      // ---- what you'd walk into: out of the places, the way up's foot and the pier, standing on the ground
      const solid = hi.near.items.filter((T) => T.solid), feet = N.walkNear(L, hi).groundAt;   // (a kerb's top is ground too)
      for (const T of solid) {
        const at = `${T.kind} at (${T.M.x.toFixed(1)}, ${T.M.z.toFixed(1)})`;
        for (const Q of L.places) expect(Math.hypot(Q.x - T.M.x, Q.z - T.M.z) > 1.2, `${name}: a ${at} stands where you stand at the ${Q.id}`);
        expect(!L.way?.foot || Math.hypot(L.way.foot.x - T.M.x, L.way.foot.z - T.M.z) > 1.2, `${name}: a ${at} stands at the foot of the way up`);
        expect(!lotsOverlap({ x: T.M.x, z: T.M.z, yaw: 0, hw: 0.2, hd: 0.2 }, L.town.pier, 0), `${name}: a ${at} stands on the pier`);
        const g = feet(T.M.x, T.M.z);
        expect(Math.abs(T.M.y + 0.02 - g) < 0.06, `${name}: a ${at} is ${(T.M.y - g).toFixed(2)} m off the ground`);
      }
      for (const c of hi.solids) {
        const [cx, cy, cz] = c.c, [hx, hy, hz] = c.h, cs = Math.cos(c.rot), sn = Math.sin(c.rot), base = cy - hy;
        const under = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => L.groundAt(cx + (u * hx * cs + v * hz * sn) * 0.9, cz + (-u * hx * sn + v * hz * cs) * 0.9));
        expect(under.every((y) => Math.abs(y - base) < 0.4), `${name}: something at (${cx.toFixed(1)}, ${cz.toFixed(1)}) stands over an edge (the ground under its corners is ${under.map((y) => (y - base).toFixed(2)).join(', ')} m from its foot)`);
      }
      // ---- washing: the cord over the lane and everything on it out of your way
      for (const C of hi.near.cords) {
        const len = Math.hypot(C.b[0] - C.a[0], C.b[2] - C.a[2]);
        expect(len <= N.WASHING.span + 0.01, `${name}: a line of washing ${len.toFixed(1)} m long`);
        for (const W of C.cloths) {
          const x = C.a[0] + (C.b[0] - C.a[0]) * W.u, z = C.a[2] + (C.b[2] - C.a[2]) * W.u, top = C.a[1] + (C.b[1] - C.a[1]) * W.u - C.sag * 4 * W.u * (1 - W.u);
          expect(top - W.h - L.groundAt(x, z) >= N.WASHING.headroom, `${name}: washing at (${x.toFixed(1)}, ${z.toFixed(1)}) hangs ${(top - W.h - L.groundAt(x, z)).toFixed(2)} m over the ground`);
        }
      }
      // ---- no furniture in a door's way, nor anything of the level's inside it
      for (const c of hi.solids) for (const k of L.colliders) {
        const [b, t] = spanOf(k), [cb, ct] = spanOf(c);
        if (inPlan(k, c.c[0], c.c[2], -0.05) && b < ct - 0.05 && t > cb + 0.05) { errors.push(`${name}: something at (${c.c[0].toFixed(1)}, ${c.c[2].toFixed(1)}) stands inside the level's ${k.tag}`); break; }
      }
      // ---- the town is still walked from the pier to every place and back, the furniture in it
      const v = validateTown({ ...L, colliders: [...L.colliders, ...hi.solids] });
      errors.push(...v.errors.map((e) => `${e} (with the near kit's furniture)`));
      notes.push(`${name} ${cost.join(', ')} (${solid.length} things to walk round, ${hi.near.cords.length} lines of washing)`);
    }
    expect(kits === towns.length && names.length, `${kits} towns with a near kit, and ${names.length} that can be walked`);
    // ---- a layout the near kit is given straight from layoutTown (as the gallery does) builds the same
    const P = world.ports.find((I) => I.name === 'Port Haven');
    expect(N.nearTown(buildTownLevel(P, { layout: layoutTown(P) })).items.length === N.nearTown(buildTownLevel(P)).items.length, 'Port Haven: the near kit differs with the layout handed in');
    return { errors, note: `budget on foot ${N.NEAR_BUDGET.calls} draws and ${N.NEAR_BUDGET.triangles / 1000}k triangles (Low ${N.NEAR_BUDGET.low.calls} and ${N.NEAR_BUDGET.low.triangles / 1000}k): ${notes.join('; ')}; triangles left on foot out there (Rowanmouth's with its gate and house, for its people): ${spare.join(', ')}` };
  },

  // Walking a town in the game (Phase 22.2): every place has a sign and a prompt (town-text.js) and nothing
  // else has; every port towns.js lets you walk (WALKABLE, read from its source: it draws) has a town whose
  // level gives you a way aboard on the pier, beside where you step ashore; and laid as the game lays it, on
  // the ground, the paving and the kerbs as they are drawn, your feet and the furniture are on them, and the
  // camera keeps out of the houses at every door. Once the mountain has woken, Saltmarsh's can't be walked.
  async townplay() {
    const errors = [], expect = (ok, msg) => { if (!ok) errors.push(msg); };
    const { world } = await realWorld();
    const { PLACE_TABS, buildTownLevel, surfaceAt } = await load('ashore/town-level.js'), { stairOf } = await load('town-stair.js'), { PLACE_TEXT, TOWN_TEXT } = await load('town-text.js'), S = await load('town-styles.js');
    const { drawnHeight } = await load('island-forms.js'), { layoutTown } = await load('town-layout.js'), { meshTown, laidTop, GROUND_TAGS } = await load('town-shapes.js');
    const N = await load('town-near.js'), { validateTown, walkPath, walkMap } = await load('ashore/town-walk.js'), { overlaps } = await load('ashore/collide.js'), { spanOf, inPlan } = await load('ashore/town-ways.js');
    const { FollowCamera } = await load('ashore/camera.js'), { CharacterController } = await load('ashore/controller.js'), { ASHORE } = await load('config.js');
    // (the highest triangle over a point, looked for the slow way: every one of them, not laidTop's cells)
    const topOf = (x, z, B, only) => {
      let top = -Infinity;
      const P = B.position;
      for (let t = 0; t < P.length; t += 9) {
        if (B.normal[t + 1] < 0.5 || (only && !only.has(GROUND_TAGS[B.tags[t]]))) continue;
        const ax = P[t], az = P[t + 2], bx = P[t + 3] - ax, bz = P[t + 5] - az, cx = P[t + 6] - ax, cz = P[t + 8] - az, d = bx * cz - cx * bz;
        if (Math.abs(d) < 1e-9) continue;
        const u = ((x - ax) * cz - cx * (z - az)) / d, v = (bx * (z - az) - (x - ax) * bz) / d;
        if (u >= 0 && v >= 0 && u + v <= 1) top = Math.max(top, P[t + 1] + u * (P[t + 4] - P[t + 1]) + v * (P[t + 7] - P[t + 1]));
      }
      return top;
    };
    for (const id of Object.keys(PLACE_TABS)) expect(PLACE_TEXT[id]?.sign && PLACE_TEXT[id]?.prompt, `town-text.js: the ${id} has no sign or prompt in PLACE_TEXT`);
    for (const id of Object.keys(PLACE_TEXT)) expect(id in PLACE_TABS, `town-text.js: PLACE_TEXT's ${id} is no place of town-level.js`);
    expect(TOWN_TEXT.aboard, 'town-text.js: no prompt to go aboard');
    const m = source[join(SRC, 'towns.js')].match(/^export const WALKABLE = new Set\(\[([^\]]*)\]\);$/m);
    expect(m, 'towns.js: WALKABLE is not a plain list of names');
    const names = m ? [...m[1].matchAll(/'([^']+)'/g)].map((x) => x[1]) : [];
    let stalls = 0, hops = 0;
    for (const name of names) {
      const I = world.ports.find((P) => P.name === name);
      if (!I || !S.townSpec(name)) { errors.push(`towns.js: ${name} can be walked but is no port with a town`); continue; }
      const L = buildTownLevel(I), A = L.aboard, near = Math.hypot(A.x - L.spawn.x, A.z - L.spawn.z);
      expect(near < A.r + 1, `${name}: the way aboard is ${near.toFixed(1)} m from where you step ashore`);
      expect(Math.abs(A.y - L.spawn.y) < 0.2, `${name}: the way aboard is not on the pier`);
      // ---- the level the game lays (ashore/town.js): on the island and its paving as the sea draws them, the near
      // kit in it. Your feet are on what is drawn: the paving, a kerb's top, the bare ground beside them; every
      // piece of furniture stands on it; and the whole tour is still walked from the pier and back
      const drawn = drawnHeight(I), T = layoutTown(I), M = meshTown(T, { ground: drawn }), G = buildTownLevel(I, { ground: drawn, paved: laidTop(M.ground), layout: T }), kit = N.meshNear(G);
      const walk = kit ? N.walkNear(G, kit) : G, paving = new Set(['quay', 'main', 'square', 'lane', 'path', 'ice', 'bank']);
      let under = 0, over = 0, n = 0, worst = 0;
      for (const [B, all] of [[M.ground, false], ...(kit ? [[kit.ground, true]] : [])]) for (let t = 0; t < B.position.length; t += 9) {
        if (B.normal[t + 1] < 0.5 || !(all || paving.has(GROUND_TAGS[B.tags[t]]))) continue;
        const [x, y, z] = [0, 1, 2].map((k) => (B.position[t + k] + B.position[t + 3 + k] + B.position[t + 6 + k]) / 3), d = y - walk.groundAt(x, z);
        n++;
        if (d > 0.01) { under++; worst = Math.max(worst, d); }
      }
      for (let k = 0; k < 4000; k++) {
        const a = k * 2.399963, r = 60 * Math.sqrt((k + 0.5) / 4000), x = T.square.x + Math.cos(a) * r, z = T.square.z + Math.sin(a) * r, y = walk.groundAt(x, z);
        const shown = Math.max(drawn(x, z), topOf(x, z, M.ground, paving), ...T.paving.filter((K) => K.steps && K.top == null).map((K) => stairOf(K, drawn).at(x, z)), kit ? topOf(x, z, kit.ground, null) : -Infinity);
        if (Math.abs(y - shown) > 0.01) over++;
      }
      expect(n > 1000 && !under, `${name}: ${under} of ${n} stones of its paving and kerbs are over your feet, by up to ${worst.toFixed(2)} m`);
      expect(!over, `${name}: at ${over} of 4000 points round the square you stand off the ground as it is drawn`);
      for (const Th of kit?.near.items || []) if (Th.solid && Th.kind !== 'post') expect(Math.abs(Th.M.y + 0.02 - walk.groundAt(Th.M.x, Th.M.z)) < 0.03, `${name}: a ${Th.kind} at (${Th.M.x.toFixed(1)}, ${Th.M.z.toFixed(1)}) doesn't stand on the ground as it is drawn`);
      // a stair the sea draws is the stair you climb, tread by tread, and a main street is clear all the way up it
      // (a flight that lies on the hill is ground, one built up is solid: town-stair.js)
      const flights = T.paving.filter((K) => K.steps).map((K) => stairOf(K, drawn)), treads = G.way?.colliders.filter((c) => c.drawn) || [];
      let odd = 0, steps = 0;
      for (let t = 0; t < M.ground.position.length; t += 9) {
        if (M.ground.normal[t + 1] < 0.5 || GROUND_TAGS[M.ground.tags[t]] !== 'stair') continue;
        const [x, y, z] = [0, 1, 2].map((k) => (M.ground.position[t + k] + M.ground.position[t + 3 + k] + M.ground.position[t + 6 + k]) / 3);
        steps++;
        if (Math.abs(Math.max(flights.find((F) => !F.level)?.at(x, z) ?? -Infinity, ...treads.filter((c) => inPlan(c, x, z)).map((c) => spanOf(c)[1])) - y) > 0.02) odd++;
      }
      expect(!odd && !!steps === !!treads.length, `${name}: ${odd} of ${steps} treads of its stair are drawn where you don't stand`);
      for (const R of T.paving.filter((K) => K.kind === 'main' && !K.steps)) for (const c of R.pts) {
        const y = walk.groundAt(c.x, c.z);
        let best = 0, run = 0;
        for (let e = -R.w / 2; e <= R.w / 2; e += 0.1) { const x = c.x + c.px * e, z = c.z + c.pz * e; run = walk.colliders.some((k) => inPlan(k, x, z, 0.05) && spanOf(k)[1] > y + 0.4 && spanOf(k)[0] < y + 1.6) ? 0 : run + 0.1; best = Math.max(best, run); }
        expect(best >= 3, `${name}: only ${best.toFixed(1)} m of its main street is clear at (${c.x.toFixed(1)}, ${c.z.toFixed(1)})`);
      }
      // …and that stair is the way up: the walker keeps to it from the quay to the top and down again, by its middle and
      // near either side of it, and nothing (the quest board, a bench) stands in the way
      if (flights.length) for (const e of [0, -0.6, 0.6]) {
        const up = flights.flatMap((F) => { const out = []; for (let t = 0.3; t < F.length; t += 0.5) { const p = F.point(t, e); out.push({ ...p, y: surfaceAt(walk, p.x, p.z, F.steps.find((q) => q.t1 >= t).y[1] + 1) }); } return out; });
        for (const [way, path] of [['up', up], ['down', [...up].reverse()]]) { const w = walkPath(walk, path); expect(w.ok, `${name}: walking ${way} its stair, ${w.why} at (${w.at.x.toFixed(1)}, ${w.at.y.toFixed(1)}, ${w.at.z.toFixed(1)})`); }
      }
      errors.push(...validateTown(walk).errors.map((e) => `${e} (as the game lays it)`));
      // ---- nobody gets up onto a stall's counter, among the goods: not by any walk, drop or hop from the pier, and not by
      // running or walking at it from any side and jumping (a full jump from uphill carries furthest)
      const M2 = walkMap(walk), been = new Set([M2.spawn]);
      for (const i of been) for (let e = M2.from[i]; e < M2.from[i + 1]; e++) if (M2.to[e] >= 0) been.add(M2.to[e]);
      for (const Th of T.things.filter((K) => K.kind === 'stall')) {
        const base = Th.y ?? drawn(Th.x, Th.z) - 0.05, c = Math.cos(Th.yaw), s = Math.sin(Th.yaw), k = Th.k || 1;
        const on = (p) => p.y > base + 0.6 * k && Math.abs((p.x - Th.x) * c - (p.z - Th.z) * s) < 1.25 * k && Math.abs((p.x - Th.x) * s + (p.z - Th.z) * c) < 0.85 * k;
        const at = `the stall at (${Th.x.toFixed(1)}, ${Th.z.toFixed(1)})`;
        let got = [...been].some((i) => on(M2.at(i))) ? 'by walking and hopping there from the pier' : '';
        stalls++;
        for (let a = 0; a < 16 && !got; a++) for (const run of [false, true]) for (const leap of [1.4, 2.1, 2.8, 3.5]) {
          const x = Th.x + Math.cos((a / 8) * Math.PI) * 4.5, z = Th.z + Math.sin((a / 8) * Math.PI) * 4.5, y = walk.groundAt(x, z);
          if (got || y < walk.waterY || overlaps(walk, { x, y: y + 0.4, z }, ASHORE.radius, ASHORE.height - 0.4)) continue;
          const ctl = new CharacterController(walk, ASHORE), wishX = (Th.x - x) / 4.5, wishZ = (Th.z - z) / 4.5;
          ctl.teleport(x, y + 0.05, z, 0);
          hops++;
          for (let f = 0, jumped = -1; f < 120; f++) {
            const jump = jumped < 0 && Math.hypot(ctl.pos.x - Th.x, ctl.pos.z - Th.z) < leap;
            if (jump) jumped = f;
            // (in the air you let go of the stick over its middle, to come down there)
            const over = jumped >= 0 && Math.hypot(ctl.pos.x - Th.x, ctl.pos.z - Th.z) < 0.5;
            ctl.update(1 / 60, { wishX: over ? 0 : wishX, wishZ: over ? 0 : wishZ, run, jumpPressed: jump, jumpHeld: jumped >= 0 });
            if (ctl.grounded && on(ctl.pos)) { got = `${run ? 'running' : 'walking'} at it and jumping ${leap} m out`; break; }
          }
        }
        expect(!got, `${name}: you can get up onto ${at}, ${got}`);
      }
      // ---- the camera at every place's door, whichever way you turn, and standing before the bench at the top: what it shows
      // starts clear of the houses (nothing nearer than its near edge is drawn), it never sits on top of you, and with a wall close
      // behind it looks past your shoulder (on a phone held upright there is no room at the side: there it rises). It holds still there
      const boxes = walk.colliders.filter((c) => c.type === 'obox' && c.tag !== 'air' && c.tag !== 'rail' && Math.max(c.h[0], c.h[2]) > 0.6);
      const looks = [...walk.places.flatMap((Q) => Array.from({ length: 8 }, (_, k) => [Q, k])), [{ id: 'bench', ...walk.way.bench }, 0]];
      for (const aspect of [1.5, 0.46]) for (const [Q, k] of looks) {
        const eye = { set(x, y, z) { Object.assign(this, { x, y, z }); } }, cam = new FollowCamera({ aspect, fov: 60, position: eye, lookAt() {} }, walk), ctl = new CharacterController(walk, ASHORE), yaw = Q.yaw + (k * Math.PI) / 4;
        ctl.teleport(Q.x, Q.y + 0.05, Q.z, yaw);
        cam.snap(ctl, yaw);
        let turns = 0, was = 0, from = cam.cur;
        for (let f = 0; f < 60; f++) {
          ctl.update(1 / 30, { wishX: 0, wishZ: 0, run: false }); cam.update(1 / 30, ctl, { dx: 0, dy: 0, zoom: 0 }, false);
          if (f < 20) { from = cam.cur; continue; }   // (it settles first)
          const go = Math.abs(cam.cur - from) > 0.02 ? Math.sign(cam.cur - from) : 0;
          if (go) { if (was && go !== was) turns++; was = go; from = cam.cur; }
        }
        const P = cam.past, T = cam.target, d = [T.x + P.x - eye.x, T.y + P.y - eye.y, T.z + P.z - eye.z], far = Math.hypot(...d), [x, y, z] = ['x', 'y', 'z'].map((e, i) => eye[e] + (d[i] / far) * 0.5);
        const at = `at the ${Q.id}, turned ${k * 45}° from ${Q.id === 'bench' ? 'it' : 'the door'}${aspect < 1 ? ', on a phone' : ''}`;
        expect(far > 1.5 || (far > 1 && (Math.abs(P.s) > 0.28 || (aspect < 1 && P.y > 0.35))), `${name}: the camera is ${far.toFixed(2)} m from you ${at}, and looks into your back`);
        expect(!boxes.some((c) => inPlan(c, x, z, -0.02) && spanOf(c)[0] < y && spanOf(c)[1] > y), `${name}: the camera looks out from inside something ${at}`);
        expect(turns < 2, `${name}: the camera won't hold still ${at}: in and out ${turns} times in a second`);
      }
    }
    // ---- once the mountain has woken, neither of the two islands it moved can be walked: the port there is a camp
    const can = source[join(SRC, 'towns.js')].match(/^    return (!!I && .*WALKABLE\.has\(I\.name\) && !!townSpec\(I\.name\)).*;$/m)?.[1], { NAMES } = await load('eruption-text.js');
    expect(can, "towns.js: canWalk isn't the line this check reads");
    const canWalk = can ? new Function('WALKABLE', 'townSpec', `return (I) => ${can};`)(new Set(names), S.townSpec) : () => false, open = () => world.islands.filter(canWalk).map((I) => I.name).sort();
    expect(open().join() === [...names].sort().join(), `towns.js: the towns that can be walked are ${open().join(', ')}, not WALKABLE's`);
    world.applyEruption(true, NAMES);
    expect(open().join() === names.filter((n) => n !== 'Saltmarsh Harbor').sort().join() && world.ports.some((I) => I.camp), `after the eruption the towns that can be walked are ${open().join(', ')}`);
    world.applyEruption(false);
    expect(open().includes('Saltmarsh Harbor') === names.includes('Saltmarsh Harbor'), 'Saltmarsh Harbor is not itself again once the eruption is undone');
    return { errors, note: `${Object.keys(PLACE_TEXT).length} places with a sign and a prompt; nobody onto any of ${stalls} stalls (${hops} jumps at them); ${names.length} town${names.length === 1 ? '' : 's'} walked in the game (${names.join(', ')})` };
  },

  // The people of a town on foot (22.4): who stands where, how they move, what they say, what they cost.
  async townfolk() {
    const errors = [], expect = (ok, msg) => { if (!ok) errors.push(msg); };
    const { world } = await realWorld();
    const { buildTownLevel, PLACE_TABS } = await load('ashore/town-level.js'), { drawnHeight } = await load('island-forms.js'), { layoutTown } = await load('town-layout.js'), { meshTown, laidTop } = await load('town-shapes.js');
    const N = await load('town-near.js'), P = await load('town-people.js'), { Crowd, CROWD } = await load('ashore/town-crowd.js'), { lineOf } = await load('town-lines.js'), R = await load('town-record.js');
    const X = await load('town-text.js'), { PORCH } = await load('home-text.js'), { CASTAWAY_TEXT } = await load('castaway-text.js'), { ROSTER, whoAt } = await load('castaways.js'), { CREW, homePort } = await load('crew-rules.js'), { migrate } = await load('save.js');
    const m = source[join(SRC, 'towns.js')].match(/^export const WALKABLE = new Set\(\[([^\]]*)\]\);$/m), names = [...(m?.[1] || '').matchAll(/'([^']+)'/g)].map((x) => x[1]);
    const blank = () => R.blankTown(), notes = [];
    for (const D of ['PEOPLE', 'KEEPERS', 'FOLK', 'FIRST_WORD']) for (const n of Object.keys(P[D] || X[D])) expect(names.includes(n), `${D}: ${n} has people or words but can't be walked`);

    // ---- who has come home, by data, at every port in the world: a look and (a castaway) a line each
    const allCrew = Object.fromEntries(CREW.map((C) => [C.id, 'done'])), everyone = { next: 60, aboard: null, saved: 60 };
    let homes = 0;
    for (const I of world.ports) {
      const crew = P.crewHome(world, I, allCrew), away = P.castawaysHome(I.name, everyone), G = P.guestsAt({ crew, castaways: away });
      for (const C of crew) expect(homePort(world, C) === I && G.some((Q) => Q.id === C.id && Q.look?.skin), `${I.name}: ${C.id} lives here but isn't in the street`);
      for (const W of away) if (W.profile || W.goat) {
        homes++;
        const Q = G.find((K) => K.id === W.id), S = Q && lineOf(Q, { port: I.name, R: blank() });
        expect(S?.lines[0] === CASTAWAY_TEXT.who[W.id].home[0] && S.once === W.id, `${I.name}: ${W.id}, home again, says nothing`);
      }
    }
    for (const W of ROSTER) expect(CASTAWAY_TEXT.who[W.id].home?.length, `castaway-text.js: ${W.id} has no line at home`);
    expect(whoAt(0) && !P.castawaysHome(whoAt(0).home, { next: 1, aboard: whoAt(0).id }).length, 'a castaway still aboard is already at home');

    for (const name of names) {
      const I = world.ports.find((Q) => Q.name === name), D = P.PEOPLE[name];
      if (!D) { errors.push(`town-people.js: ${name} can be walked but nobody is in it`); continue; }
      // ---- the words: a look and two lines for every keeper; every line somebody's, everybody's line there
      for (const id of Object.keys(PLACE_TABS)) if (id !== 'grandma') expect(D.keepers[id] && X.KEEPERS[name]?.[id]?.length === 2 && X.KEEPER_NAMES[id], `${name}: the ${id} has no keeper, name or two lines`);
      expect(X.FIRST_WORD[name], `${name}: the old salt has no first word`);
      const says = D.folk.map((F) => F.says).filter(Boolean);
      for (const k of says) expect(k === 'talk' || X.FOLK[name]?.[k], `${name}: a townsperson says '${k}', which isn't in FOLK`);
      for (const k of Object.keys(X.FOLK[name] || {})) expect(says.filter((s) => s === k).length === 1, `${name}: nobody (or more than one) says FOLK's '${k}'`);
      expect(says.includes('talk'), `${name}: nobody says the harbor's talk`);
      // (a line that changes once the Yeti is free, said then and not before)
      for (const [k, F] of Object.entries(X.FOLK[name] || {})) if (F.freed) for (const freed of [false, true]) expect(lineOf({ id: k, kind: 'folk', says: k }, { port: name, R: blank(), freed })?.lines[0] === (freed ? F.freed : F.line), `${name}: '${k}' says the wrong line ${freed ? 'once the Yeti is free' : 'before the Yeti is free'}`);
      expect(new Set([...Object.keys(D.keepers), ...D.folk.map((F) => F.id)]).size === Object.keys(D.keepers).length + D.folk.length, `${name}: two people with one id`);
      const heard = new Set(), rec = blank();
      for (let v = 1; v <= 3; v++) for (const id of Object.keys(D.keepers)) { rec.walked = v; const S = lineOf({ id, kind: 'keeper', place: id }, { port: name, R: rec }); if (S?.once) R.meet(rec, S.once); if (S) heard.add(S.lines[0]); }
      for (const L of [X.FIRST_WORD[name], ...Object.values(X.KEEPERS[name]).flat()]) expect(heard.has(L), `${name}: in three visits nobody says "${L}"`);
      if (I === world.home) {
        const G = { id: 'grandma', kind: 'grandma' }, r = blank(), first = lineOf(G, { port: name, R: r });
        R.meet(r, first.once);
        expect(first.lines[0] === PORCH.walked && lineOf(G, { port: name, R: r }).lines[0] === PORCH.day && lineOf(G, { port: name, R: r, night: true }).lines[0] === PORCH.window, 'Grandma: not her first line once, then her porch by day and her window by night');
      }
      const T1 = { eyebrow: 'Harbor talk', title: '', text: 'one' };
      expect(!lineOf({ kind: 'folk', says: 'talk' }, { port: name, R: rec }) && lineOf({ kind: 'folk', says: 'talk' }, { port: name, R: rec, talk: [T1], k: 3 }).lines[0] === 'one', `${name}: the harbor's talk isn't the board's`);

      // ---- the level as the game lays it, and everybody stood up in it, whoever has come home
      const drawn = drawnHeight(I), T = layoutTown(I), M = meshTown(T, { ground: drawn }), G = buildTownLevel(I, { ground: drawn, paved: laidTop(M.ground), layout: T }), kit = N.meshNear(G), L = kit ? N.walkNear(G, kit) : G;
      const own = { crew: P.crewHome(world, I, allCrew), castaways: P.castawaysHome(name, everyone), grandma: I === world.home };
      const lots = { ...own, castaways: ROSTER.filter((W) => W.profile), crew: CREW, sable: true };
      let people = null;
      for (const [what, F] of [['alone', own], ['with Sable in port', { ...own, sable: true }], ['with a street full of guests', lots]]) {
        const got = P.placePeople(L, name, P.guestsAt(F));
        errors.push(...got.errors.map((e) => `${e} (${what})`), ...P.validatePeople(L, name, got.people).map((e) => `${e} (${what})`));
        expect(got.people.length <= P.FIGURE.most, `${name}: ${got.people.length} people (${what}), over ${P.FIGURE.most}`);
        if (what === 'with Sable in port') people = got.people;
      }
      expect(people.filter((Q) => Q.kind === 'folk').length === D.folk.length, `${name}: not all of its townsfolk are out by day`);
      const lit = people.filter((Q) => Q.night && Q.kind === 'folk').length;
      expect(lit >= 2 && lit < D.folk.length / 2, `${name}: ${lit} of ${D.folk.length} townsfolk out after dark`);

      // ---- a day and a night of it at three frame rates, with you in the way: standing on their walks, and walking at them.
      // Nobody in a wall, furniture or the water, no walker off the paving (but a foot on the grass at a corner, or to go round you), none jumps, none stands in you or stops for good
      for (const fps of [30, 60, 144]) {
        const K = new Crowd(L, people), walkers = K.list.filter((Q) => Q.route), bad = new Map(), gone = new Map(walkers.map((Q) => [Q, 0]));
        const note = (Q, what) => bad.set(`${Q.id} ${what}`, (bad.get(`${Q.id} ${what}`) || 0) + 1);
        let me = { x: 0, y: 0, z: 300 }, since = 0, aim = null;
        K.settle(0, me);
        for (let f = 0; f < fps * 300; f++) {
          const t = f / fps, Q = walkers[Math.floor(t / 15) % walkers.length], night = t > 200 && t < 260 ? 1 : 0;
          since += 1 / fps;
          if (f % (fps * 15) === 0) { const A = K.point(Q, Math.max(0, Math.min(Q.len, Q.at + Q.dir * 5))); me = { x: A.x, y: L.groundAt(A.x, A.z), z: A.z }; since = 0; aim = Math.floor(t / 15) % 2 ? Q : null; }
          // (every other time you walk straight at them)
          if (aim) { const d = Math.hypot(aim.now.x - me.x, aim.now.z - me.z), s = Math.min(d, 1.5 / fps); if (d > 0.9 && since > 1) { const x = me.x + ((aim.now.x - me.x) / d) * s, z = me.z + ((aim.now.z - me.z) / d) * s; if (P.roomAt(L, x, z)) me = { x, y: L.groundAt(x, z), z }; } }
          const was = K.list.map((q) => [q.now.x, q.now.z, q.now.window]);
          K.update(1 / fps, me, night, () => false);
          K.list.forEach((q, i) => {
            const n = q.now, step = Math.hypot(n.x - was[i][0], n.z - was[i][1]);
            if (!n.out || n.window !== was[i][2]) return;
            if (step * fps > Math.max(q.pace || 0, 0) + 5) note(q, 'jumps');
            if (q.route) gone.set(q, gone.get(q) + step);
            if (q.kind === 'grandma' || q.kind === 'sable' || q.perch) return;   // (none of them on the ground, and none of them moves)
            if (f % 4 === 0 && !P.roomAt(L, n.x, n.z, 0.22)) note(q, 'is in something, or at an edge');
            if (q.route && f % 4 === 0 && Math.hypot(n.x - me.x, n.z - me.z) > 4 && ![[0, 0], [0.35, 0], [-0.35, 0], [0, 0.35], [0, -0.35]].some(([u, v]) => L.paveAt(n.x + u, n.z + v))) note(q, 'is off the paving, and not to go round you');
            if (Math.abs(n.y - L.groundAt(n.x, n.z)) > 0.01) note(q, 'is off the ground');
            if (since > 2 && Math.hypot(n.x - me.x, n.z - me.z) < 0.35) note(q, 'stands in you');
          });
          if (night && t > 250) for (const q of K.list) if (q.now.out !== !!q.night && Math.hypot(q.now.x - me.x, q.now.z - me.z) > CROWD.change) note(q, 'is out or in at the wrong hour');
        }
        for (const [what, k] of bad) errors.push(`${name} at ${fps} a second: the ${what} (${k} frames)`);
        for (const [Q, d] of gone) expect(d > (Q.night ? 300 : 230) * Q.pace * 0.25, `${name} at ${fps} a second: the ${Q.id} walked only ${d.toFixed(0)} m in five minutes`);
      }

      // ---- the budget on foot: the town up close and as many people as it may hold
      for (const low of [false, true]) {
        const near = N.meshNear(G, { low }), c = N.nearCost(near, meshTown(T, { ground: drawn, low }), { low }), q = P.peopleCost(P.FIGURE.most, low), B = low ? N.NEAR_BUDGET.low : N.NEAR_BUDGET;
        const calls = c.calls + q.calls, tris = Math.round(c.triangles + q.triangles);
        expect(calls <= B.calls && tris <= B.triangles, `${name}${low ? ' on Low' : ''}: ${calls} draws and ${tris} triangles on foot with its people, over ${B.calls} and ${B.triangles}`);
        notes.push(`${calls} draws, ${Math.round(tris / 1000)}k${low ? ' on Low' : ''}`);
      }
      notes.unshift(`${name}: ${people.length} people, ${people.filter((Q) => Q.route).length} walking`);
    }

    // ---- the save: none before there were any, junk mended, once is once
    expect(JSON.stringify(migrate({ v: 1 }).towns) === '{}', 'an old save should have walked no towns');
    const J = R.normalizeTowns({ 'Port Haven': { walked: 2.7, met: ['salt', 'salt', 4], top: 'yes' }, Windrest: null });
    expect(JSON.stringify(J) === '{"Port Haven":{"walked":2,"top":false,"met":["salt"]}}', `a town's record is mended wrongly: ${JSON.stringify(J)}`);
    expect(JSON.stringify(migrate({ v: 1, towns: J }).towns) === JSON.stringify(J), 'a town\'s record is lost in migrate()');
    const rec = blank();
    expect(R.meet(rec, 'salt') && !R.meet(rec, 'salt') && R.hasMet(rec, 'salt'), 'what is said once is said twice');
    for (const w of ['freshState', 'continueGame', 'knowledge']) expect(/towns/.test(source[join(SRC, 'game.js')].slice(source[join(SRC, 'game.js')].indexOf(`  ${w}() {`)).split(/^ {2}\}$/m)[0]), `game.js: ${w}() leaves out the towns you have walked`);
    return { errors, note: `${notes.join('; ')}; ${homes} castaways' homes, his crew at theirs` };
  },

  // The benches at the top of the towns (Phase 22.6, town-tops.js, ashore/town-bench.js): every town's has a view that shows your
  // ship, the pier and the open sea with nothing in its way, upright phone or not; the camera's way up to it and back goes through
  // no wall; what waits beside each is real, worded, hinted at and given once, its parcel on the ground by the bench; Saltmarsh's
  // can still be found once its mountain has woken; the score's top of the way is the bench's and no house's; and a town with
  // nothing written for it (a tenth) has a plain view and no keepsake.
  async benches() {
    const errors = [], expect = (ok, msg) => { if (!ok) errors.push(msg); };
    const { world } = await realWorld(), T = await load('town-tops.js'), { PORTS } = await load('town-styles.js'), { migrate } = await load('save.js'), { MUSIC, ASHORE } = await load('config.js');
    const { STYLES } = await load('cosmetics.js'), { PAINTS, keyOf, isEarned } = await load('paints.js'), { KEEPSAKES, TOWN_TEXT } = await load('town-text.js');
    const { buildTownLevel, surfaceAt } = await load('ashore/town-level.js'), { drawnHeight } = await load('island-forms.js'), { layoutTown } = await load('town-layout.js'), { meshTown, laidTop } = await load('town-shapes.js'), N = await load('town-near.js');
    const { spanOf, inPlan, TOWN_WALK } = await load('ashore/town-ways.js'), { FollowCamera } = await load('ashore/camera.js'), { CharacterController } = await load('ashore/controller.js');
    const names = Object.keys(PORTS).filter((n) => PORTS[n].ready && !PORTS[n].sea), same = (a, b) => [...a].sort().join() === [...b].sort().join();
    expect(same(Object.keys(T.TOPS), names) && same(Object.keys(KEEPSAKES), names), "TOPS (town-tops.js) or KEEPSAKES (town-text.js) isn't a line for each town at home, by the name in PORTS");
    expect(TOWN_TEXT.sit && TOWN_TEXT.found && TOWN_TEXT.view?.length === 2 && TOWN_TEXT.view[0].includes('{port}'), 'town-text.js: the bench has no prompt, banner or line for what was left there');
    // ---- the keepsakes: a wardrobe piece or a thing at the paint yard, each somebody's, and none without a town
    const given = new Set();
    for (const [name, { piece, paint, wrap }] of Object.entries(T.TOPS)) {
      const S = STYLES.find((x) => x.id === piece), P = PAINTS.find((x) => keyOf(x) === paint);
      expect(!!S !== !!P, `${name}: its keepsake (${piece || paint}) is no wardrobe piece or paint-yard thing`);
      if (S) expect(S.source === 'town' && S.hint?.includes(name), `${name}: ${piece} should come from a town (source 'town'), its hint naming it`);
      if (P) for (const top of [false, true]) expect(!!P.earn && isEarned({ rival: { flags: {} }, wardrobe: [], paints: [], towns: { [name]: { walked: 1, top, met: [] } } }, P, {}) === top, `${name}: ${paint} should be earned by sitting there and by nothing less`);
      expect(!given.has(piece || paint) && given.add(piece || paint), `${name}: ${piece || paint} is another town's too`);
      expect(/^#[0-9a-f]{6}$/.test(wrap || ''), `${name}: the cloth round its keepsake has no colour`);
      expect(KEEPSAKES[name]?.line && !/[—{]/.test(KEEPSAKES[name].line), `${name}: no line for its keepsake's card`);
    }
    for (const S of STYLES) if (S.source === 'town') expect(given.has(S.id), `${S.id} comes from a town, and no town has it`);
    // ---- given once, and kept: a save from before there were towns, and one that walked them before there were views
    for (const old of [migrate({ v: 1 }), migrate({ v: 1, towns: { [names[0]]: { walked: 3, met: ['salt'] } } })]) {
      expect(!T.hasTop(old, names[0]) && T.takeTop(old, names[0]) && !T.takeTop(old, names[0]), 'the keepsake is not given once');
      expect(T.hasTop(migrate(JSON.parse(JSON.stringify({ v: 1, towns: old.towns }))), names[0]), 'having sat there is lost on a reload');
    }
    // ---- Saltmarsh's, once the mountain has woken: lying in the ash of the old town, under the name the town was walked by
    const { buildSaltmarshLayout } = await load('ashore/saltmarsh-layout.js'), left = buildSaltmarshLayout?.()?.leftBehind;
    expect(left && names.includes(left.port) && KEEPSAKES[left.port]?.ash, "Old Saltmarsh has nothing left behind, or not Saltmarsh's, or no line for it");
    // ---- a tenth town with nothing written yet
    const plain = T.topOf('A tenth town');
    expect(!plain.piece && !plain.paint && plain.wrap === null && Object.values(plain.view).every(Number.isFinite), 'a town with no line in TOPS should have a plain view, no keepsake and no parcel nobody can open');

    const eye = () => ({ set(x, y, z) { Object.assign(this, { x, y, z }); } }), notes = [];
    for (const name of names) {
      const I = world.ports.find((P) => P.name === name), drawn = drawnHeight(I), Y = layoutTown(I), M = meshTown(Y, { ground: drawn });
      const G = buildTownLevel(I, { ground: drawn, paved: laidTop(M.ground), layout: Y }), kit = N.meshNear(G), L = N.walkNear(G, kit), ship = { x: I.dock.x - I.x, z: I.dock.z - I.z }, B = L.way.bench;
      for (const tall of [false, true]) errors.push(...T.sitOut(L, name, { ship, tall }));
      // (a town with no line of its own still has something to look at from its bench: never the inside of a wall)
      const V = T.viewOf(L, 'A tenth town', { ship });
      expect(['x', 'y', 'z', 'yaw', 'pitch'].every((k) => Number.isFinite(V[k])), `${name}: the plain view is no view`);
      // ---- the parcel: in its own cloth, last in the batch, on the ground beside the bench
      const wrapped = N.meshNear(G, { parcel: T.topOf(name).wrap }), P = wrapped.things.position, from = kit.things.position.length;
      let lo = Infinity, hi = -Infinity, far = 0;
      for (let k = from; k < P.length; k += 3) { lo = Math.min(lo, P[k + 1]); hi = Math.max(hi, P[k + 1]); far = Math.max(far, Math.hypot(P[k] - B.x, P[k + 2] - B.z)); }
      const K = L.way.keepsake, under = surfaceAt(L, K.x, K.z, K.y + 0.5);
      expect(P.length > from, `${name}: no parcel by the bench`);
      expect(far < 3.6 && Math.abs(lo - under) < 0.12 && hi - lo < 0.8, `${name}: the parcel is ${far.toFixed(1)} m from the bench's spot, its foot ${(lo - under).toFixed(2)} m off the ground`);
      // ---- the camera, from behind you as you stand there up to the view, a drag to each side, and back: never in a wall, and no jump
      const solids = L.colliders.filter((c) => c.tag !== 'rail' && c.tag !== 'air' && spanOf(c)[1] - spanOf(c)[0] > 0.3);
      for (const aspect of [1.6, 0.46]) {
        const at = `${name}${aspect < 1 ? ', on a phone' : ''}`, pos = eye(), look = eye(), cam = new FollowCamera({ aspect, fov: 60, position: pos, lookAt: (x, y, z) => look.set(x, y, z) }, L), ctl = new CharacterController(L, ASHORE), D = T.benchOf(L), V2 = T.viewOf(L, name, { ship, tall: aspect < 1 });
        ctl.teleport(B.x, B.y + 0.05, B.z, B.yaw); cam.snap(ctl, B.yaw);
        let walls = 0, jump = 0;
        const run = (secs, dx = 0) => { for (let f = 0; f < secs * 30; f++) {
          const was = { x: pos.x, y: pos.y, z: pos.z };
          ctl.update(1 / 30, { wishX: 0, wishZ: 0, run: false }); cam.update(1 / 30, ctl, { dx, dy: 0, zoom: 0 }, false);
          // (nothing nearer than the picture's near edge is drawn: that is what must be clear)
          const l = Math.hypot(look.x - pos.x, look.y - pos.y, look.z - pos.z), [x, y, z] = ['x', 'y', 'z'].map((e) => pos[e] + ((look[e] - pos[e]) / l) * 0.22);
          jump = Math.max(jump, Math.hypot(pos.x - was.x, pos.y - was.y, pos.z - was.z));
          if (solids.some((c) => inPlan(c, x, z, -0.01) && spanOf(c)[0] < y && spanOf(c)[1] > y)) walls++;
        } };
        run(0.5); cam.sit(V2, { x: Math.sin(D.yaw), z: Math.cos(D.yaw) }); run(3);
        expect(Math.hypot(pos.x - V2.x, pos.y - V2.y, pos.z - V2.z) < 0.05, `${at}: sitting, the camera doesn't come to the view`);
        run(1, 30); run(2, -30); cam.sit(null); run(2.5);
        expect(!walls && jump < 0.9, `${at}: on its way to the view and back the camera is in a wall for ${walls} frames, and moves ${jump.toFixed(2)} m at most in one`);
        expect(!cam.seen && Math.hypot(pos.x - ctl.pos.x, pos.z - ctl.pos.z) < 12, `${at}: getting up, the camera doesn't come back to you`);
      }
      // ---- the score: everything plays by the bench, and in no street, at no door
      expect(T.climbOf(L, B) === 1 && T.climbOf(L, L.spawn) === 0, `${name}: the top of the way up isn't the bench, or the pier isn't its foot`);
      for (const Q of L.places) expect(T.climbOf(L, Q) < MUSIC.townTop - 0.05, `${name}: at the ${Q.id} the score plays as at the top (${T.climbOf(L, Q).toFixed(2)})`);
      notes.push(name);
    }
    expect(T.climbOf(null, { x: 0, y: 0, z: 0 }) === 0 && T.climbOf({ way: null }, { x: 0, y: 0, z: 0 }) === 0, 'climbOf: a level with no way up should be 0');
    return { errors, note: `${notes.length} benches, ${given.size} keepsakes` };
  },

  // Islands with shapes (Phase 11): the world is where it was before any island had
  // one (tools/world-baseline.json); plain islands, ports and landmarks keep their
  // heights to the point; and a shaped island stays inside its bound, never puts land
  // or shoals where the sea was, has no part too thin to draw, and has water in its
  // bowl that a boat can sail into, anchor in and haul its treasure from.
  async forms() {
    const errors = [];
    const expect = (ok, what) => { if (!ok) errors.push(what); };
    const { world, islandHeight, formSdf, edgeFactor, nearShore, coastPoint, traceLoops, sheltered, SHAPED, CARVED, FORMS, WATER_FORMS, SPREAD } = await realWorld();
    const { LAND_RANGE, SECRET_ISLANDS, TUMBLEDOWN, YETI } = await load('config.js');
    const Zones = await load('sea-zones.js');
    Zones.placeSeaZones(world.islands);
    const was = worldBaseline();
    const q = (v) => Math.round(v * 1000) / 1000;
    const near = (a, b, tol = 0.002) => Math.abs(a - b) <= tol;

    // ---- the tracer, on shapes with known answers: a disc, then a ring round a lagoon
    {
      const n = 81, vals = new Float32Array(n * n), ring = new Float32Array(n * n);
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const d = Math.hypot(i - 40, j - 40); vals[j * n + i] = d - 30; ring[j * n + i] = Math.max(d - 30, 12 - d); }
      const disc = traceLoops(vals, n, 0, 0, 1), two = traceLoops(ring, n, 0, 0, 1);
      expect(disc.length === 1 && near(disc[0].area, Math.PI * 900, 12), `a disc of radius 30 should trace as one loop of its area: ${disc.length} loops, ${Math.round(disc[0]?.area)}`);
      const turn = (L) => { let a = 0; for (let k = 0; k < L.length; k++) { const [ax, az] = L[k], [bx, bz] = L[(k + 1) % L.length]; a += ax * bz - bx * az; } return Math.sign(a); };
      expect(two.length === 2 && turn(two[0]) === -turn(two[1]), 'a ring should trace as two loops that run opposite ways, so filling them leaves the lagoon open');
      for (const L of [...disc, ...two]) for (let k = 0; k < L.length; k++) if (Math.hypot(L[k][0] - L[(k + 1) % L.length][0], L[k][1] - L[(k + 1) % L.length][1]) > 1.5) { errors.push('a traced loop has a gap in it'); break; }
    }

    // ---- nothing moved
    expect(world.islands.length === was.islands.length && world.reefs.length === was.reefs.length, `the world has ${world.islands.length} islands and ${world.reefs.length} reefs; it had ${was.islands.length} and ${was.reefs.length}`);
    let held = 0;
    for (const B of was.islands) {
      const I = world.islands[B.id];
      if (!I) continue;
      const shaped = !!I.form && !I.form.rings;   // (Archway Isle's cove is its old self, rings and all)
      // (two islands have taken a name since: Tumbledown Key and the Yeti's, world.js. Each is where and what it was)
      const same = I.name === (B.name === TUMBLEDOWN.was ? SECRET_ISLANDS.tumbledown : B.name === YETI.was ? SECRET_ISLANDS.yeti : B.name) && near(I.x, B.x) && near(I.z, B.z) && near(I.r, B.r) && I.biome === B.biome && near(I.peak, B.peak) && near(I.exp, B.exp) && I.seed === B.seed && I.port === B.port && near(I.treasureAngle, B.treasureAngle) && I.treasure.value === B.treasure[2];
      expect(same, `${B.name} (island ${B.id}) is not where or what it was`);
      expect(shaped || (near(I.treasure.x, B.treasure[0]) && near(I.treasure.z, B.treasure[1])), `${B.name}'s treasure has moved`);
      // (Saffron Reach's fishing jetty follows its new shore; `eruption` checks where it stands)
      expect(B.dock ? I.dock && (shaped || (near(I.dock.x, B.dock[0]) && near(I.dock.z, B.dock[1]))) : !I.dock, `${B.name}'s dock has moved`);
      expect(shaped ? I.rocks.length <= B.rocks.length : I.rocks.length === B.rocks.length && I.rocks.every((R, k) => near(R.x, B.rocks[k][0]) && near(R.z, B.rocks[k][1]) && near(R.r, B.rocks[k][2])), `${B.name}'s rocks have moved`);
      // heights, to the point: every plain island, every port, every landmark (Archway's cove among them)
      if (!shaped) {
        let s = 0;
        for (let k = 0; k < 400; k++) { const a = k * 2.399963, d = I.bound * Math.sqrt((k + 0.5) / 400); s += islandHeight(I, I.x + Math.cos(a) * d, I.z + Math.sin(a) * d); }
        expect(near(s, B.heights, 1e-5), `${B.name}'s ground is not what it was (its heights sum to ${q(s)}, not ${B.heights})`);
        held++;
      }
      expect(!(I.port || (I.landmark && I.landmark !== 'arch')) || !I.form, `${B.name} is a port or a landmark, and those keep their shape`);
    }
    world.reefs.forEach((K, i) => expect(near(K.x, was.reefs[i][0]) && near(K.z, was.reefs[i][1]) && K.rocks.length === was.reefs[i][2], `reef ${i} has moved`));
    expect(world.wreck && near(world.wreck.x, was.wreck[0]) && near(world.wreck.z, was.wreck[1]) && near(world.wreck.heading, was.wreck[2]), 'the wreck has moved');
    for (const name of Object.keys(SHAPED)) expect(world.islands.some((I) => I.name === name && I.form?.kind === SHAPED[name].form), `${name} should be a ${SHAPED[name].form}`);
    const arch = world.islands.find((I) => I.landmark === 'arch');
    expect(arch?.form?.kind === 'cove' && arch.bay && arch.coasts?.length >= 1 && arch.archPos, 'Archway Isle should be a cove, with its bay, its traced coast and its arch');

    // ---- a plain island lands as it always did: within range of its radius at that angle
    for (const I of world.islands.filter((K) => !K.form).slice(0, 30)) for (let k = 0; k < 40; k++) {
      const a = k * 2.399963, d = I.r * (0.5 + ((k * 0.618) % 1)), x = I.x + Math.cos(a) * d, z = I.z + Math.sin(a) * d, shore = I.r * edgeFactor(I, a);
      if (nearShore(I, x, z, LAND_RANGE) !== (d > shore - 5 && d < shore + LAND_RANGE)) { errors.push(`${I.name}: the landing rule has changed for a plain island`); break; }
    }
    // ...and the coast at an angle is where that radius ends, facing out
    const P0 = coastPoint(world.islands[0], 1), e0 = world.islands[0].r * edgeFactor(world.islands[0], 1);
    expect(near(Math.hypot(P0.x, P0.z), e0, 0.01) && near(P0.nx, Math.cos(1)) && near(P0.nz, Math.sin(1)), "coastPoint on a plain island should be the end of its radius at that angle");

    // ---- every shaped island
    const shapedIslands = world.islands.filter((I) => I.form && !I.form.rings);
    const notes = [];
    let added = 0;
    for (const I of shapedIslands) {
      const F = I.form, N = I.name, plain = { ...I, form: null, coasts: null, bay: null };
      // traced: closed loops, the sea on the side the game expects, bands for the chart
      expect(I.coasts.length >= 1 && I.coast === I.coasts[0] && [1.12, 1, 0.72, 0.4].every((k) => I.bands[k]?.length >= 1), `${N}: its coast and the chart's four bands should all be traced`);
      let out = 0, reach = 0, beach = 0, coastN = 0;
      for (const L of I.coasts) for (let k = 0; k < L.length; k++) {
        const [x, z] = L[k], B = L[(k + 1) % L.length], tx = B[0] - x, tz = B[1] - z, tl = Math.hypot(tx, tz) || 1, nx = tz / tl, nz = -tx / tl;
        if (formSdf(I, x + nx * 2.5, z + nz * 2.5) <= 0 || formSdf(I, x - nx * 2.5, z - nz * 2.5) >= 0) out++;
        reach = Math.max(reach, Math.hypot(x - I.x, z - I.z));
        // a beach: low ground just in from the waterline
        const up = islandHeight(I, x - nx * 4, z - nz * 4);
        coastN++;
        if (up > 0.2 && up < 4.5) beach++;
      }
      expect(out <= coastN * 0.06, `${N}: ${out} points of its traced coast have the sea on the wrong side`);
      expect(reach < I.bound, `${N}: its coast reaches ${Math.round(reach)} m out, past its bound of ${Math.round(I.bound)}`);
      expect(beach >= Math.min(coastN * 0.3, 12), `${N} (${F.kind}): only ${beach} of ${coastN} points of its coast are beach to land on`);
      const gap = Math.min(...world.islands.filter((K) => K !== I).map((K) => Math.hypot(K.x - I.x, K.z - I.z) - K.bound)) - reach;
      expect(gap >= 120, `${N}: only ${Math.round(gap)} m of water to its nearest neighbour (it needs 120)`);
      // a point of the traced coast for any angle, with the sea on the side it says
      for (let k = 0; k < 24; k++) { const P = coastPoint(I, k * 0.27); if (!(Math.abs(formSdf(I, P.x, P.z)) < 3 && formSdf(I, P.x + P.nx * 3, P.z + P.nz * 3) > 0)) { errors.push(`${N}: coastPoint at angle ${(k * 0.27).toFixed(2)} is not on the coast facing the sea`); break; } }

      // a grid over the island: heights, inland distance, and what the plain island had there
      const step = 3, half = I.bound + 30, n = Math.ceil((half * 2) / step) + 1, H = new Float32Array(n * n), D = new Float32Array(n * n);
      let top = -40, shoaled = 0, landNew = 0, odd = 0;
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        const x = I.x - half + i * step, z = I.z - half + j * step, h = islandHeight(I, x, z), old = islandHeight(plain, x, z);
        H[j * n + i] = h; D[j * n + i] = -formSdf(I, x, z);
        top = Math.max(top, h);
        if (h > 0) landNew++;
        // (where the plain island had sea: inside its coast its own lumps could dip below the waterline)
        const wasSea = formSdf(plain, x, z) > 0;
        if (wasSea && h > old + 1e-6) shoaled++;
        if (wasSea && h > 0) added++;
        if ((h > 0) !== (D[j * n + i] > 0) && Math.abs(D[j * n + i]) > 0.5) odd++;
      }
      expect(odd === 0, `${N}: its heights and its coast disagree about where the land is at ${odd} points`);
      // (so no save can be caught out: a boat afloat or a salvage site in deep water before is at least as deep now)
      // (an outline of its own can add land: world.nearestWater moves a saved boat or salvage site off it)
      expect(F.adds || shoaled === 0, `${N}: the sea is shallower than it was at ${shoaled} points, or land where it was sea`);
      const peak = F.peak ?? I.peak;   // (a carved island's hill is capped by how wide its land is)
      // (a cove's cliffs can bite the summit)
      expect(top > peak * (I.bay ? 0.7 : 0.8) && top < peak * 1.35 + 2.5, `${N}: its hill is ${top.toFixed(1)} m high; it should be about ${peak.toFixed(1)}`);
      // no part too thin for the terrain's grid: every point of land lies in a disc of land at least 16 m across
      // (T: the true distance from a point of land to the sea, on the grid)
      let thin = 0;
      const R = Math.ceil(12 / step), T = new Float32Array(n * n);
      for (let j = R; j < n - R; j++) for (let i = R; i < n - R; i++) {
        if (H[j * n + i] <= 0) continue;
        let t = 99;
        for (let b = -R; b <= R; b++) for (let a = -R; a <= R; a++) if (H[(j + b) * n + i + a] <= 0) t = Math.min(t, Math.hypot(a, b) * step);
        T[j * n + i] = t;
      }
      for (let j = R; j < n - R; j++) for (let i = R; i < n - R; i++) {
        if (H[j * n + i] <= 0) continue;
        let ok = false;
        for (let b = -R; b <= R && !ok; b++) for (let a = -R; a <= R && !ok; a++) if (T[(j + b) * n + i + a] >= 8 - step / 2 && Math.hypot(a, b) * step <= 8 + step) ok = true;
        if (!ok) thin++;
      }
      // (a cove's mouth meets its shore at square corners, and a horn's end has corners rounded tighter than
      // 8 m: a few points there are let off)
      expect(thin <= (I.bay ? 6 : 1), `${N}: ${thin} points of land are in parts less than 16 m across, too thin for the terrain to draw`);

      // ---- its treasure: under water, where a boat afloat can come within reach of it from the open sea
      {
        const fl = (c) => H[c] < -1.5 && H[c + 1] < -1.5 && H[c - 1] < -1.5 && H[c + n] < -1.5 && H[c - n] < -1.5;
        const sea = new Uint8Array(n * n), go = [n + 1];
        sea[n + 1] = 1;
        while (go.length) { const c = go.pop(); for (const d of [1, -1, n, -n]) { const e = c + d; if (e > n && e < n * n - n && !sea[e] && fl(e)) { sea[e] = 1; go.push(e); } } }
        const T0 = I.treasure, c0 = Math.round((T0.z - I.z + half) / step) * n + Math.round((T0.x - I.x + half) / step), r9 = Math.ceil(9 / step);
        let reach9 = false;
        for (let b = -r9; b <= r9; b++) for (let a = -r9; a <= r9; a++) if (Math.hypot(a, b) * step <= 9 && sea[c0 + b * n + a]) reach9 = true;
        expect(islandHeight(I, T0.x, T0.z) < -2 && reach9 && world.heightAt(T0.x, T0.z) < -2, `${N} (${F.kind}): its treasure should lie under water where a boat can come within reach of it`);
        expect(I.rocks.every((K) => formSdf(I, K.x, K.z) > K.r), `${N} (${F.kind}): a sea stack stands on its land`);
      }
      if (!F.spots) continue;
      // ---- its own water: a boat can sail in from the open sea, lie there, haul the treasure and land
      const S = F.spots, fx = Math.cos(F.face), fz = Math.sin(F.face);
      let mouth = 0;
      if (F.kind === 'crescent') {
        const [h0, h1] = S.horns;
        mouth = Math.hypot(h0.x - h1.x, h0.z - h1.z);
        expect(mouth >= 36, `${N}: the mouth between its horns is ${Math.round(mouth)} m wide (a boat needs 36)`);
        expect(S.horns.every((P) => (P.x - S.shore.x) * fx + (P.z - S.shore.z) * fz > I.r * 0.12), `${N}: its horns should open the way it faces, with the bowl's shore behind them`);
      }
      expect(sheltered(I, S.bowl.x, S.bowl.z) && islandHeight(I, S.bowl.x, S.bowl.z) < -5 && !sheltered(I, I.x - fx * I.bound, I.z - fz * I.bound), `${N}: the middle of its water should be sheltered and 5 m deep, and the sea behind it open`);
      // water a boat can sail: 5 m deep here and 18 m to every side (a pass 36 wide), joined to the open sea
      const deep = (i, j) => H[j * n + i] < -5;
      const wide = new Uint8Array(n * n), r18 = Math.round(18 / step);
      for (let j = r18; j < n - r18; j++) for (let i = r18; i < n - r18; i++) {
        let ok = deep(i, j);
        for (let k = 0; k < 8 && ok; k++) ok = deep(i + Math.round(Math.cos(k * Math.PI / 4) * r18), j + Math.round(Math.sin(k * Math.PI / 4) * r18));
        wide[j * n + i] = ok ? 1 : 0;
      }
      const seen = new Uint8Array(n * n), todo = [r18 * n + r18];
      seen[todo[0]] = 1;
      while (todo.length) { const c = todo.pop(); for (const d of [1, -1, n, -n]) { const e = c + d; if (e >= 0 && e < n * n && wide[e] && !seen[e]) { seen[e] = 1; todo.push(e); } } }
      const cell = (x, z) => Math.round((z - I.z + half) / step) * n + Math.round((x - I.x + half) / step);
      // ...and from there, anywhere she floats: 1.5 m of water here and a hull's half-length all round
      const afloat = Uint8Array.from(seen), more = [];
      for (let c = 0; c < n * n; c++) if (seen[c]) more.push(c);
      const floats = (c) => H[c] < -1.5 && H[c + 1] < -1.5 && H[c - 1] < -1.5 && H[c + n] < -1.5 && H[c - n] < -1.5;
      while (more.length) { const c = more.pop(); for (const d of [1, -1, n, -n]) { const e = c + d; if (e > n && e < n * n - n && !afloat[e] && floats(e)) { afloat[e] = 1; more.push(e); } } }
      const sailable = (x, z, within) => { const c = cell(x, z), r = Math.ceil(within / step); for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) if (Math.hypot(a, b) * step <= within && afloat[c + b * n + a]) return true; return false; };
      expect(wide[r18 * n + r18] === 1 && seen[cell(S.bowl.x, S.bowl.z)] === 1, `${N}: a boat can't sail from the open sea into the middle of its water (a pass 36 m wide and 5 deep)`);
      const Tr = I.treasure;
      expect(sheltered(I, Tr.x, Tr.z) && islandHeight(I, Tr.x, Tr.z) < -2 && sailable(Tr.x, Tr.z, 9), `${N}: its treasure should lie in its own water, under it, where a boat can come within reach to haul it`);
      // plain sea all round: water to shelter in shouldn't wear the hull
      let rough = 0;
      for (let k = 0; k < 16; k++) rough = Math.max(rough, Zones.seaAt(I.x + Math.cos(k * Math.PI / 8) * I.r * 1.2, I.z + Math.sin(k * Math.PI / 8) * I.r * 1.2).rough || 0);
      expect(rough < 0.05, `${N}: it lies in rough water (${rough.toFixed(2)}), which would wear the hull of a boat sheltering in it`);
      // no rock of its own in that water or across the way in
      expect(I.rocks.every((K) => !sheltered(I, K.x, K.z, K.r + 6)), `${N}: a sea stack stands in its sheltered water or its pass`);
      // somewhere in there to anchor and go ashore from
      let anchorage = 0;
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        const x = I.x - half + i * step, z = I.z - half + j * step;
        if (afloat[j * n + i] && formSdf(plain, x, z) < -10 && sheltered(I, x, z) && nearShore(I, x, z, LAND_RANGE)) anchorage++;
      }
      expect(anchorage > 40, `${N}: nowhere in its own water is both deep enough to lie in and within ${LAND_RANGE} m of the shore`);
      const bowlDeep = -islandHeight(I, S.bowl.x, S.bowl.z);
      expect(bowlDeep <= CARVED.floor + 0.01, `${N}: its water should be a shallow shelf, no more than ${CARVED.floor} m deep (it is ${bowlDeep.toFixed(1)})`);
    }
    // ---- the spread: every form at least twice, neighbours differ, the mix near its aims
    const count = {}, all = world.islands.length;
    for (const I of world.islands) count[I.form?.kind || 'round'] = (count[I.form?.kind || 'round'] || 0) + 1;
    for (const kind of Object.keys(FORMS)) expect((count[kind] || 0) >= 2, `only ${count[kind] || 0} of the islands ${count[kind] === 1 ? 'is' : 'are'} a ${kind}`);
    for (const A of world.islands) for (const B of world.islands) {
      if (A.id < B.id && A.form && B.form && A.form.kind === B.form.kind && Math.hypot(A.x - B.x, A.z - B.z) < SPREAD.apart) errors.push(`${A.name} and ${B.name} are both a ${A.form.kind}, ${Math.round(Math.hypot(A.x - B.x, A.z - B.z))} m apart (they should differ within ${SPREAD.apart})`);
    }
    const wet = WATER_FORMS.reduce((t, k) => t + (count[k] || 0), 0);
    expect(count.round / all > 0.18 && count.round / all < 0.34, `${count.round} of ${all} islands are round: it should be about a quarter`);
    expect(wet / all > 0.11 && wet / all < 0.22, `${wet} of ${all} islands have water to sail into: it should be about one in six`);
    for (const I of world.islands) {
      if (!I.form || I.form.rings) continue;
      expect(!I.crater, `${I.name} has a crater, and those stay round`);
      expect(I.r >= SPREAD.small || SPREAD.smallForms.includes(I.form.kind), `${I.name} is ${Math.round(I.r)} m across and a ${I.form.kind}, which doesn't read that small`);
      expect(!WATER_FORMS.includes(I.form.kind) || I.r >= SPREAD.water, `${I.name} is a ${I.form.kind} but too small for a pass and the water inside it`);
    }
    // Saffron Reach, where Saltmarsh's town will go: a long island lying across the way to Saltmarsh Harbor
    const reach = world.islands.find((I) => I.name === 'Saffron Reach'), salt = world.islands.find((I) => I.name === 'Saltmarsh Harbor');
    expect(reach?.form?.kind === 'long' && Math.abs(Math.cos(reach.form.face - Math.atan2(salt.z - reach.z, salt.x - reach.x))) < 0.1, 'Saffron Reach should be a long island with a long shore facing Saltmarsh Harbor');
    expect(shapedIslands.length >= 1, 'no island has a shape');
    // ---- a save from before: a boat or a salvage site on a shaped island's new land is moved to the nearest water
    {
      let worst = 0, tried = 0;
      for (const I of shapedIslands.filter((K) => K.form.adds).slice(0, 12)) for (let k = 0; k < 40; k++) {
        const a = k * 2.399963, d = I.bound * Math.sqrt((k + 0.5) / 40), x = I.x + Math.cos(a) * d, z = I.z + Math.sin(a) * d;
        for (const depth of [-4, -9]) {
          const P = world.nearestWater(x, z, depth);
          tried++;
          if (!(world.heightAt(P.x, P.z) < depth) || world.rockHit(P.x, P.z, 10)) { errors.push(`nearestWater leaves a point by ${I.name} in water less than ${-depth} m deep`); break; }
          if (!P.moved && (P.x !== x || P.z !== z)) errors.push('nearestWater moved a point that was already in deep water');
          worst = Math.max(worst, Math.hypot(P.x - x, P.z - z));
        }
      }
      expect(tried > 0 && worst < 400, `nearestWater moved a point ${Math.round(worst)} m: the nearest deep water should never be that far`);
    }
    return { errors, note: `${held} plain islands, ports and landmarks hold their heights to the point; ${was.islands.length} islands, ${was.reefs.length} reefs and the wreck unmoved; ${Object.entries(count).sort((x, y) => y[1] - x[1]).map(([k, v]) => `${v} ${k}`).join(', ')}; ${wet} with water to sail into; new land at ${added} points` };
  },
  // Frostspire: the layout keeps its design limits (those for ice and for
  // gusts among them), and a test climber gets from the beach to the summit,
  // and from the balcony over the bridge of ice and up the Tooth, exactly as
  // before the avalanche's trough was cut (CLIMB). The ice cave is shut on
  // three sides, and the ice slide is ridden from the summit to the beach.
  // The avalanche run (Phase 19, frostspire-run.js) keeps its limits by its own
  // numbers (validateFrostspire: validateRun with ASHORE.avalanche, and the
  // walker's rules); on foot, every crevasse is walked out of, and every row of
  // seracs, arches and drifts is got past; a clean run ends on the beach by the
  // rowboat, with the snow piled against the horns and the camp clear of it.
  // (How it plays, at three frame rates and with every coin, is the `run` group's.)
  async frostspire() {
    const { buildFrostspireLayout, validateFrostspire } = await load('ashore/frostspire-layout.js');
    const L = buildFrostspireLayout();
    const v = validateFrostspire(L);
    const errors = [...v.errors];
    const { STYLES } = await load('cosmetics.js');
    const { STEPS, LINES } = await load('story-text.js');
    for (const c of L.chests) if (c.cosmetic && !STYLES.some((s) => s.id === c.cosmetic)) errors.push(`chest: no cosmetic "${c.cosmetic}"`);
    const step = STEPS.ashore[L.spots.journal?.id];
    if (!step?.text || !step.noAnchor || !step.noRefit || !step.where) errors.push(`story: STEPS.ashore.${L.spots.journal?.id} needs text, noAnchor, noRefit and where`);
    for (const s of L.spots.looks) if (!LINES[`frost${s.text[0].toUpperCase()}${s.text.slice(1)}`]) errors.push(`story: no line for the ${s.id} spot`);
    const climber = await testClimber();
    const was = { ...climber.stats };
    const main = climber(L, L.route, 'main', errors, 2);
    const tooth = climber(L, L.tooth, 'tooth', errors, 2);
    const s = v.stats, c = climber.stats;
    // the ice cave is shut behind and at the sides: walking straight at its gold gets you there by the mouth and no other way
    const { CharacterController } = await load('ashore/controller.js');
    const { ASHORE } = await load('config.js');
    const gold = L.caches.find((g) => g.id === 'g0'), mouth = L.cave.rot + Math.PI, ways = [];
    for (let k = 0; k < 16; k++) {
      const a = mouth + (k / 16) * Math.PI * 2, ctl = new CharacterController(L, ASHORE);
      ctl.teleport(gold.x + Math.sin(a) * 5, L.groundAt(gold.x + Math.sin(a) * 5, gold.z + Math.cos(a) * 5) + 0.05, gold.z + Math.cos(a) * 5, 0);
      let near = Infinity;
      for (let i = 0; i < 240; i++) { ctl.update(1 / 60, { wishX: -Math.sin(a), wishZ: -Math.cos(a), run: true }); near = Math.min(near, Math.hypot(ctl.pos.x - gold.x, ctl.pos.z - gold.z)); }
      if (near < 1.1) ways.push(k);
    }
    if (!ways.includes(0)) errors.push("the ice cave: walking in by its mouth doesn't reach the gold");
    if (ways.some((k) => k > 3 && k < 13)) errors.push(`the ice cave: its gold can be reached through a wall (from ${ways.filter((k) => k > 3 && k < 13).map((k) => `${Math.round((k / 16) * 360)}°`).join(', ')} round from the mouth)`);
    // the ice slide: a ride down it (got on anywhere but off the top: going off the top is the avalanche's run)
    // always ends at the fall's foot (its `end`, the run's plunge's foot), quickly but not too quickly, picking
    // up the gold on the way at any frame rate, and leaves you standing on the pool's bank; stepping off the
    // tongue's end sets you off, and nothing on the climb does
    const { SlideRide, slideTouch } = await load('ashore/slide.js');
    const S = L.slide, slideGold = L.coins.filter((q) => q.slide), got = new Set(), game = { ...L, colliders: [...L.colliders, ...L.troughSolids] };
    if (Math.abs(S.end - L.run.plunge.to) > 1e-6 || Math.abs(S.end - S.land) > 0.05) errors.push(`the ice slide: it ends ${S.end?.toFixed(2)} m down, not at the fall's foot where the run's plunge does (${L.run.plunge.to.toFixed(2)})`);
    const ride = new SlideRide(S.path, ASHORE.slide, S.land, S.end).start(0, 0);
    for (let n = 0; n < 2400 && ride.step(1 / 30); n++) for (const q of slideGold) if (Math.abs(q.x - ride.at.x) < 0.75 && Math.abs(q.z - ride.at.z) < 0.75 && Math.abs(q.y - ride.at.y) < 1) got.add(q.id);
    if (ride.on || Math.abs(ride.s - S.end) > 0.01) errors.push(`the ice slide: a ride from the top ends ${(S.end - ride.s).toFixed(1)} m short of the fall's foot`);
    // getting on at the bottom is a moment's slide onto the pool
    const late = new SlideRide(S.path, ASHORE.slide, S.land, S.end).start(S.until - 0.5, 0);
    for (let n = 0; n < 2400 && late.step(1 / 60); n++);
    if (late.on || late.t > 2.5 || late.s > S.land + 0.01) errors.push(`the ice slide: getting on at its foot is a ride of ${late.t.toFixed(1)} s and ${(late.s - S.until).toFixed(1)} m (a moment, onto the pool)`);
    if (ride.t < 2.5 || ride.t > 9) errors.push(`the ice slide: the ride takes ${ride.t.toFixed(1)} s (2.5 to 9)`);
    if (ride.top < 12 || ride.top > ASHORE.slide.max) errors.push(`the ice slide: ${ride.top.toFixed(1)} m/s at its fastest (12 to ${ASHORE.slide.max})`);
    if (got.size < slideGold.length || slideGold.length < 5) errors.push(`the ice slide: a ride picks up ${got.size} of its ${slideGold.length} coins (all, and at least 5)`);
    const rider = new CharacterController(game, ASHORE), end = ride.at, fl = Math.hypot(end.tx, end.tz) || 1;
    rider.teleport(end.x, end.y + 0.05, end.z, 0);
    rider.vel.x = (end.tx / fl) * ASHORE.slide.exit; rider.vel.z = (end.tz / fl) * ASHORE.slide.exit;
    for (let i = 0; i < 120; i++) rider.update(1 / 60, {});
    if (!rider.grounded || Math.abs(rider.pos.y - L.groundAt(rider.pos.x, rider.pos.z)) > 0.2 || Math.hypot(rider.pos.x - L.pool.x, rider.pos.z - L.pool.z) > L.pool.r + 6) errors.push(`the ice slide: the ride should leave you standing on the pool's bank (${Math.hypot(rider.pos.x - L.pool.x, rider.pos.z - L.pool.z).toFixed(1)} m from the pool)`);
    const walker = new CharacterController(L, ASHORE);
    walker.teleport(S.mouth.x, S.mouth.y + 0.05, S.mouth.z, 0);
    let off = -1;
    if (slideTouch(S, walker.pos.x, walker.pos.y, walker.pos.z) >= 0) errors.push('the ice slide: standing at its mouth sets you off before you choose to');
    for (let i = 0; i < 90 && off < 0; i++) { walker.update(1 / 60, { wishX: Math.cos(S.a), wishZ: Math.sin(S.a) }); off = slideTouch(S, walker.pos.x, walker.pos.y, walker.pos.z); }
    if (off < 0 || off > S.from + 2 || walker.pos.y < S.mouth.y - 1) errors.push("the ice slide: walking off the end of its tongue doesn't set you off down it");
    for (const way of [L.route, L.tooth]) {
      for (let i = 1; i < way.length; i++) {
        const A = way[i - 1], B = way[i];
        for (let k = 0; k <= 8; k++) for (const up of [0, 0.8, 1.56]) if (slideTouch(S, A.x + (B.x - A.x) * (k / 8), A.y + (B.y - A.y) * (k / 8) + up, A.z + (B.z - A.z) * (k / 8)) >= 0) errors.push(`the ice slide: the climb touches it between ${A.x.toFixed(1)}, ${A.z.toFixed(1)} and ${B.x.toFixed(1)}, ${B.z.toFixed(1)}`);
      }
    }
    // it thins to a ghost when it would hide you (seen from outside, behind it), not while you ride it
    const { slideBetween, slideAt } = await load('ashore/slide.js');
    for (const d of [S.from + 6, (S.from + S.land) / 2, S.land - 8]) {
      const q = slideAt(S.path, d), f = Math.hypot(q.tx, q.tz), hx = q.tx / f, hz = q.tz / f;
      if (!slideBetween(S, { x: q.x + hx * 8, y: q.y + 2, z: q.z + hz * 8 }, { x: q.x - hx * 3, y: q.y, z: q.z - hz * 3 })) errors.push(`the ice slide: it doesn't know it hides someone behind it, ${d.toFixed(0)} m down`);
      if (slideBetween(S, { x: q.x - hz * 10 + hx * 2, y: q.y + 4, z: q.z + hx * 10 + hz * 2 }, { x: q.x, y: q.y + 1.1, z: q.z }, 3)) errors.push(`the ice slide: it thinks it hides someone riding it, ${d.toFixed(0)} m down`);
    }
    // the climb is as it was before the trough: the climber's time to the summit and up the Tooth, its jumps, onto
    // ice, waiting for lulls, the Tooth's jumps, second tries and hops in a gust. A change that means to move one says so here
    const CLIMB = '47.883 10.433 39 5 4.367 8 0 6';
    const climbed = `${main.toFixed(3)} ${tooth.toFixed(3)} ${s.jumps} ${s.ice} ${(c.waited - was.waited).toFixed(3)} ${s.toothJumps} ${c.retries - was.retries} ${c.gusts - was.gusts}`;
    if (climbed !== CLIMB) errors.push(`the climb is not what it was (${climbed}; it was ${CLIMB}): the avalanche's trough should leave it alone`);
    // ---- the avalanche's trough on foot (no snow coming): solid where the run is (L.troughSolids, kept out of the game's colliders until 19.5)
    const { BoulderRun, runAt, runWhere } = await load('ashore/run.js');
    const { runPilot } = await load('ashore/run-check.js');
    const foot = { ...L, colliders: [...L.colliders, ...L.troughSolids] }, R = L.run, W = L.trough, av = { crevasses: 0, rows: 0 };
    /** Someone on foot at `s` m along the run and `u` across, walking `way` (along: +1 down the trough, -1 up it; across: ±1) for `secs`, hopping when stuck: where they end up. */
    const walk = (s, u, way, secs, hop = false, until = null) => {
      const ctl = new CharacterController(foot, ASHORE), p0 = runAt(R, s, u);
      ctl.teleport(p0.x, L.groundAt(p0.x, p0.z) + 0.3, p0.z, 0);
      let at = { s, u }, still = 0;
      for (let t = 0; t < secs; t += 1 / 60) {
        const w = runWhere(R, ctl.pos.x, ctl.pos.z), q = runAt(R, w.s, 0);
        const wx = way.along * q.fx - way.across * q.fz + (way.u != null ? -q.fz * (way.u - w.u) * 0.8 : 0), wz = way.along * q.fz + way.across * q.fx + (way.u != null ? q.fx * (way.u - w.u) * 0.8 : 0);
        const l = Math.hypot(wx, wz) || 1, before = { x: ctl.pos.x, z: ctl.pos.z };
        ctl.update(1 / 60, { wishX: wx / l, wishZ: wz / l, run: true, jumpPressed: hop && still > 0.25 && ctl.grounded, jumpHeld: hop });
        still = Math.hypot(ctl.pos.x - before.x, ctl.pos.z - before.z) < 0.02 ? still + 1 / 60 : 0;
        at = runWhere(R, ctl.pos.x, ctl.pos.z);
        if (until?.(at, ctl)) return { s: at.s, u: at.u, ctl, done: true };
      }
      return { s: at.s, u: at.u, ctl };
    };
    // every crevasse: dropped in its middle, a walk out of each end to the trough's floor (no jumping)
    for (const c of W.cut) {
      av.crevasses++;
      const mid = (c.s0 + c.s1) / 2, floor = runAt(R, mid).y;
      const out = [-1, 1].filter((side) => walk(mid, (c.u0 + c.u1) / 2, { along: 0, across: side }, 3, false, (w, ctl) => side * w.u >= side * (side < 0 ? c.u0 : c.u1) && ctl.grounded && ctl.pos.y > floor - 0.2).done);
      if (out.length < 2) errors.push(`the avalanche's trough: from the middle of the crevasse ${(c.s0 - W.land).toFixed(0)} m along, a walker gets out of ${out.length} of its two ends`);
    }
    // every row of solid things (seracs, arches, drifts, the fork's serac): got past on foot, by a way through it or round it by a bank, hopping if need be
    const { runRows } = await load('ashore/run.js');
    for (const row of runRows(R).rows) {
      if (row.list.every((k) => k.kind === 'gap' || k.gate)) continue;
      av.rows++;
      let through = false;
      for (let u = -R.half - 2.5; u <= R.half + 2.5 && !through; u += 0.5) through = walk(row.s0 - 5, u, { along: 1, across: 0, u }, 5, true).s > row.s1 + 2;
      if (!through) errors.push(`the avalanche's trough: on foot, nobody gets past the ${row.list[0].o.look || row.kind} ${(row.s0 - W.land).toFixed(0)} m along`);
    }
    // a clean run ends on the beach by the rowboat, past the horns. It starts by walking off the end of the tongue
    // (the slide's touch, taken by the run: runOffTop), and the score is the avalanche's from going over until
    // you are out between the horns, and not before or after; getting on the fall lower down is the slide's, with no snow
    {
      const { runOffTop, runMusic } = await load('ashore/run.js');
      const { cueFor } = await load('music-cues.js');
      const ctl = new CharacterController(foot, ASHORE), B = new BoulderRun(foot, ASHORE), M = R.mouth;
      if (runOffTop(B, S.until - 0.5) || runOffTop(B, (S.from + S.land) / 2)) errors.push('the avalanche run: touching the fall lower down brings the snow down (it should be a plain ride to its foot)');
      ctl.teleport(M.x, M.y + 0.05, M.z, 0);
      let off = -1;
      for (let i = 0; i < 90 && off < 0; i++) { ctl.update(1 / 60, { wishX: Math.cos(S.a), wishZ: Math.sin(S.a) }); off = slideTouch(S, ctl.pos.x, ctl.pos.y, ctl.pos.z); }
      if (!runOffTop(B, off)) errors.push(`the avalanche run: walking off the end of the tongue (${off.toFixed(1)} m down) doesn't set it off`);
      const music = (st) => cueFor({ ashore: true, biome: 'cold', landmark: 'frost', climb: 0.6, run: runMusic(B, st === 'idle' ? null : ctl.run) }).cue, asked = new Set();
      if (music('idle') === 'avalanche') errors.push('the avalanche run: the score plays the avalanche with nothing coming');
      B.begin(ctl, Math.max(0, off));
      const drive = runPilot(B, {});
      for (let t = 0; t < 60 && B.state !== 'done'; t += 1 / 60) {
        B.update(1 / 60, ctl, drive(1 / 60));
        const cue = music(B.state);
        if ((B.state === 'plunge' || B.state === 'run') !== (cue === 'avalanche')) asked.add(`${B.state}: ${cue}`);
      }
      if (asked.size) errors.push(`the avalanche run: the score should be the avalanche's from the tongue to the horns, and only then (${[...asked].join(', ')})`);
      const p = ctl.pos;
      if (B.state !== 'done' || Math.hypot(p.x - L.spawn.x, p.z - L.spawn.z) > 20 || L.groundTag(p.x, p.z) === 'water') errors.push(`the avalanche run: a clean run ends ${B.state} at ${p.x.toFixed(1)}, ${p.z.toFixed(1)}, ${Math.hypot(p.x - L.spawn.x, p.z - L.spawn.z).toFixed(0)} m from the rowboat (done, within 20)`);
      av.end = Math.hypot(p.x - L.spawn.x, p.z - L.spawn.z);
      if (runOffTop(B, off)) errors.push('the avalanche run: done, and stepping off the tongue starts it again before it is put back');
    }
    // its keepsake: the parka, for the Tailor's list, with its card's words; and the lines when you are buried or out
    {
      const parka = STYLES.find((x) => x.id === 'top:parka');
      if (!parka || parka.source !== 'found:frost' || parka.secret || !parka.hint) errors.push('the avalanche run: its parka should be a top found on Frostspire, listed with a hint');
      for (const k of ['parka', 'runBuried', 'runOutHorns']) if (!LINES[k]) errors.push(`the avalanche run: no line ${k} in story-text.js`);
    }
    const T = s.trough, RS = s.run;
    const runNote = `the avalanche: ${RS.metres.toFixed(0)} m in ${RS.seconds.toFixed(1)} s (a plunge of ${RS.plunge.seconds.toFixed(1)} s), the trough ${T.metres.toFixed(0)} m, no bend tighter than ${T.radius.toFixed(0)} m in radius with anything in sight beyond it, crossed once by the way up and never nearer it than ${T.way.toFixed(1)} m; ${av.crevasses} crevasses ${T.crevasse.toFixed(1)} m deep walked out of at ${(T.rise * 57.3).toFixed(0)}° at most, ${av.rows} rows got past on foot; ends ${av.end.toFixed(0)} m from the rowboat, the snow piled ${T.camp.toFixed(0)} m clear of the camp`;
    const slideNote = `the ice slide ${S.path.length.toFixed(0)} m in ${ride.t.toFixed(1)} s, ${ride.top.toFixed(0)} m/s at its fastest, ${(s.slide.steepest * 57.3).toFixed(0)}° at its steepest, ${s.slide.clear.toFixed(1)} m clear of the climb`;
    if (c.gusts - was.gusts < L.gusts.reduce((n, g) => n + g.hops, 0)) errors.push(`the climber crossed ${c.gusts - was.gusts} hops in a gust, but the gusts are laid across ${L.gusts.reduce((n, g) => n + g.hops, 0)}`);
    return { errors, note: `${s.pieces} pieces, ${s.coins} coins, ${s.gusts} gusts; beach to the summit in ${main.toFixed(0)} s (${s.jumps} jumps, ${s.ice} onto ice, ${(c.waited - was.waited).toFixed(0)} s waiting for lulls), the Tooth in ${tooth.toFixed(0)} s (${s.toothJumps} jumps); ${c.retries - was.retries} hops needed a second try, as before the trough; ${slideNote}; ${runNote}` };
  },
  // Ladders (ashore/ladders.js), on every level that has any (the test level, ashore/moves-layout.js, Tumbledown Key and the Yeti's island):
  // each within its limits; climbed from its foot at any frame rate; offered at its head and slid down; held
  // still with the stick let go; left at the foot by stepping down or aside; jumped off backwards, about 1.5 m;
  // caught from a hop beside it and from a fall into it; never taken hold of by walking off its head, by
  // falling past it or by walking along the wall; let go of when something bumps you; a pair crossed by a
  // jump to one side. Then the test climber goes through the whole level, up and down every ladder on its way.
  // And the notches of a Spine crossed by ladder (plans/coast-notch.js), on every island in either sea that has one
  // and on generated Spines: all of that, and each notch fair (`fair`, below).
  async ladders() {
    const errors = [];
    const { ASHORE: P } = await load('config.js');
    const { Ladders, validateLadders, ladderFrame, ladderGrip, ladderTop, ladderPair } = await load('ashore/ladders.js');
    const { CharacterController } = await load('ashore/controller.js');
    const { overlaps } = await load('ashore/collide.js');
    const { buildMovesLayout } = await load('ashore/moves-layout.js');
    const { buildTumbledownLayout } = await load('ashore/tumbledown-layout.js');
    const { buildYetiLayout } = await load('ashore/yeti-layout.js');
    const A = P.ladder, levels = [['the test level', buildMovesLayout()], ['Tumbledown Key', buildTumbledownLayout()], ['the Yeti\'s island', buildYetiLayout()]];
    // (and the ladders of every island in the game's own world whose plan has them: the Cove's)
    {
      const { planFor } = await load('ashore/plans.js');
      const { world } = await realWorld();
      for (const I of world.islands) {
        if (I.port || I.isReef || I.landmark || planFor(I).plan !== 'cove') continue;
        const L = await worldLayout(I, Math.atan2(-I.z, -I.x));
        if (L.ladders?.length) levels.push([I.name, { ...L, groundAt: L.T.groundAt, groundTag: L.T.groundTag, waterY: 0 }]);
      }
    }
    // (and the Spines about ladders, each from the first of eight landings that has a notch crossed by them; and made-up ones)
    const notch = { islands: 0, far: 0, made: 0, n: 0, two: 0, gap: [Infinity, 0], down: [Infinity, 0], up: [Infinity, 0], outside: 0, inside: 0 }, notched = [];
    {
      const { planFor } = await load('ashore/plans.js'), { ordinaryIsland } = await load('ashore/island-moves.js'), { layoutLevel } = await load('ashore/modules.js');
      const { FAR } = await load('config.js'), { mulberry32 } = await load('util.js'), { World, world } = await realWorld();
      const has = (L) => L.plan === 'spine' && L.validation.ok && L.modules.some((m) => m.type === 'notch');
      const add = (name, L) => { const V = { ...L, groundAt: L.T.groundAt, groundTag: L.T.groundTag, waterY: 0 }; levels.push([name, V]); notched.push([name, V]); };
      for (const [sea, W] of [['home', world], ['far', new World(FAR.seed, 'far')]]) for (const I of W.islands) {
        const c = ordinaryIsland(I) ? planFor(I) : null, name = I.name || `far island ${I.id}`;
        if (c?.plan !== 'spine' || !c.moves.includes('ladder')) continue;
        let L = null;
        for (let k = 0; k < 8 && !(L && has(L)); k++) L = await worldLayout(I, Math.atan2(-I.z, -I.x) + ((k % 4) * 2 + (k >> 2)) * (Math.PI / 4));
        if (!has(L)) { errors.push(`${name}: a Spine about ladders, and no notch crossed by them from any of eight landings`); continue; }
        if (c.lv < 9) errors.push(`${name}: it has a notch crossed by ladders, and its level is still at ${c.lv} (plans.js: 9)`);
        notch[sea === 'home' ? 'islands' : 'far']++;
        add(name, L);
      }
      const rng = mulberry32(0x5b1e9);
      for (const biome of ['temperate', 'rocky', 'tropical', 'cold']) for (let i = 0; i < 4; i++) {
        const a = rng() * Math.PI * 2, dist = (i % 2 ? 4200 : 1900) + (biome === 'cold' ? 2500 : biome === 'rocky' ? 800 : 300) + rng() * 1200;
        const I = { id: i + 1, seed: Math.floor(rng() * 100000), x: Math.cos(a) * dist, z: Math.sin(a) * dist, r: 60 + rng() * 160, biome, landmark: null };
        const L = layoutLevel(I, { landingAngle: rng() * Math.PI * 2, plan: 'spine', moves: ['ladder'] });
        if (L.plan === 'spine' && !L.validation.ok) errors.push(`a made-up ${biome} Spine, seed ${I.seed}: ${L.validation.errors[0]}`);
        if (has(L)) { notch.made++; add(`a made-up ${biome} Spine, seed ${I.seed}`, L); }
      }
      if (notch.made < 10) errors.push(`only ${notch.made} of 16 made-up Spines have a notch crossed by ladders`);
    }
    /**
     * Is each notch on level L fair? Down a ladder and up another, one after the other on the way; no way into it from the
     * plain by any jump at its open sides; and from anywhere on its floor, run and jumped off every way, you end on your
     * feet on the floor, from where you can walk back to its middle, or on the plain no more than a safe drop below, from
     * where you can walk back to the rowboat.
     */
    const fair = (name, L) => {
      const T = L.T, ctl = new CharacterController(L, P), dt = 1 / 60, span = (a, v) => { a[0] = Math.min(a[0], v); a[1] = Math.max(a[1], v); };
      const low = T.hills.map((H, i) => ({ H, i })).filter(({ H }) => H.low), laid = L.modules.filter((m) => m.type === 'notch').length;
      if (low.length !== laid) errors.push(`${name}: ${low.length} notch floors for ${laid} notches`);
      if (laid > (L.tier === 'hard' ? 2 : 1) || laid >= T.hills.filter((H) => H.on < 0 && !H.low).length - 1 && laid > 1) errors.push(`${name}: ${laid} notches crossed by ladder on a ${L.tier} island`);
      if (laid === 2) notch.two++;
      const home = (x, z) => T.levelAt(x, z) < 0 && !!T.path({ x, z }, L.spawn);
      for (const { H, i } of low) {
        const [A, Z] = H.joins.map((h) => T.hills[h]), what = `${name}, the notch at ${H.x.toFixed(0)}, ${H.z.toFixed(0)}`;
        const at = L.route.findIndex((n, k) => n.edge === 'ladder' && Math.abs(n.y - H.top) < 0.05 && T.levelAt(n.x, n.z) === i && L.route[k + 1]);
        const up = at < 0 ? null : L.route.slice(at + 1).find((n) => n.edge === 'ladder');
        if (at < 0 || !up || Math.abs(up.y - Z.top) > 0.1 || L.route[at - 1].y < A.top - 0.1) errors.push(`${what}: not crossed down one ladder and up another`);
        const t = Math.atan2(Z.z - A.z, Z.x - A.x);
        notch.n++; span(notch.gap, Math.hypot(Z.x - A.x, Z.z - A.z) - A.Rf(t) - Z.Rf(t + Math.PI)); span(notch.down, A.top - H.top); span(notch.up, Z.top - H.top);
        if (Math.max(A.top, Z.top) - H.top > P.design.safeDrop) errors.push(`${what}: a fall of ${(Math.max(A.top, Z.top) - H.top).toFixed(1)} m into it (at most ${P.design.safeDrop})`);
        // from the plain, at every open side: a run at it and a jump, early or late, and held jumps along it
        for (let q = 0; q < 48; q++) {
          const a = (q / 48) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), r = H.Rf(a) + 2.4, x = H.x + c * r, z = H.z + s * r;
          if (T.levelAt(x, z) >= 0 || T.byFace(x, z, 0.4) || T.d(x, z) < 1) continue;
          for (const [wx, wz, wait] of [[-c, -s, 6], [-c, -s, 16], [-c, -s, 26], [-c - s, -s + c, 20], [-c + s, -s - c, 20]]) {
            ctl.teleport(x, T.groundAt(x, z) + 0.05, z, 0);
            let high = 0;
            const l = Math.hypot(wx, wz);
            for (let k = 0; k < 150; k++) { ctl.update(dt, { wishX: wx / l, wishZ: wz / l, run: true, jumpPressed: k >= wait && ctl.grounded, jumpHeld: true }); if (ctl.grounded) high = Math.max(high, ctl.pos.y); }
            notch.outside++;
            if (high > H.top - 0.3) { errors.push(`${what}: jumped into from the plain at ${x.toFixed(1)}, ${z.toFixed(1)}`); break; }
          }
        }
        // from its floor, every way off it
        for (let u = -8; u <= 8; u += 1) for (let v = -4; v <= 4; v += 1) {
          const x = H.x + Math.cos(t) * u - Math.sin(t) * v, z = H.z + Math.sin(t) * u + Math.cos(t) * v;
          if (T.levelAt(x, z) !== i || overlaps(L, { x, y: H.top + 0.06, z }, P.radius, P.height)) continue;
          for (let q = 0; q < 8; q++) {
            const wx = Math.cos(q * Math.PI / 4), wz = Math.sin(q * Math.PI / 4), jump = (u + v + q) % 2 !== 0;
            ctl.teleport(x, H.top + 0.05, z, 0);
            let wet = false, on = 0;
            for (let k = 0; k < 90 && !wet; k++) wet = ctl.update(dt, { wishX: k < 45 ? wx : 0, wishZ: k < 45 ? wz : 0, run: true, jumpPressed: jump && k === 4, jumpHeld: jump }).splashed;
            notch.inside++;
            const p = ctl.pos, off = `run off it from ${x.toFixed(1)}, ${z.toFixed(1)} towards ${q * 45}°`;
            if (wet && T.d(p.x, p.z) < 0) continue; // (a running jump clean over the beach: into the sea, as off any hill by the shore)
            if (wet || !ctl.grounded) { errors.push(`${what}: ${off}, you end ${wet ? 'in the water' : 'in the air'} at ${p.x.toFixed(1)}, ${p.y.toFixed(1)}, ${p.z.toFixed(1)}`); continue; }
            if (p.y > H.top - 0.3) {
              for (; on < 240 && Math.hypot(H.x - p.x, H.z - p.z) > 0.7; on++) { const d = Math.hypot(H.x - p.x, H.z - p.z); ctl.update(dt, { wishX: (H.x - p.x) / d, wishZ: (H.z - p.z) / d }); }
              if (on >= 240) errors.push(`${what}: ${off}, you can't walk back to its middle from ${p.x.toFixed(1)}, ${p.z.toFixed(1)}`);
            } else if (H.top - p.y > P.design.safeDrop) errors.push(`${what}: ${off}, you fall ${(H.top - p.y).toFixed(1)} m`);
            else {
              // (against a face, or on the beach, you may stand nearer it than a walk goes: a step or two away from the notch, or inland, first)
              const n = T.inland(p.x, p.z), d = Math.hypot(p.x - H.x, p.z - H.z), g = [0, 0.6, 1.2, 1.8, 2.4].flatMap((o) => [[p.x + ((p.x - H.x) / d) * o, p.z + ((p.z - H.z) / d) * o], [p.x + n.x * o, p.z + n.z * o]]);
              const key = `${Math.round(p.x)},${Math.round(p.z)}`;
              if (!known.has(name + key)) known.set(name + key, g.some(([gx, gz]) => home(gx, gz)));
              if (!known.get(name + key)) errors.push(`${what}: ${off}, there is no way back to the rowboat from ${p.x.toFixed(1)}, ${p.z.toFixed(1)}`);
            }
          }
        }
      }
    };
    const known = new Map(), span2 = ([a, b]) => `${a.toFixed(1)} to ${b.toFixed(1)}`;
    for (const [name, L] of notched) fair(name, L);
    const count = { ladders: 0, pairs: 0, hops: 0, skipped: 0 };
    let tallest = 0, secs = 0, back = [Infinity, 0];
    for (const [name, L] of levels) {
      const v = validateLadders(L, P);
      errors.push(...v.errors.map((e) => `${name}: ${e}`));
      if (v.errors.length) continue;
      tallest = Math.max(tallest, v.stats.tallest);
      /** Someone at (x, y, z), and one frame of them: the ladder if it holds them, the controller otherwise. */
      const actor = (x, y, z, yaw = 0) => {
        const ctl = new CharacterController(L, P), lad = new Ladders(L, P);
        ctl.teleport(x, y + 0.05, z, yaw);
        return { ctl, lad, step: (input = {}, dt = 1 / 60) => lad.update(dt, ctl, input) || ctl.update(dt, input) };
      };
      const stands = (x, y, z) => {
        if (overlaps(L, { x, y: y + 0.06, z }, P.radius, P.height)) return false;
        const c = new CharacterController(L, P);
        c.teleport(x, y + 0.3, z, 0);
        return c.grounded && Math.abs(c.pos.y - y) < 0.15;
      };
      for (const l of L.ladders) {
        count.ladders++;
        const what = `${name}, ladder ${l.id}`, f = ladderFrame(l), g = ladderGrip(l, 0, P), H = l.y1 - l.y0, t = ladderTop(l);
        const expect = (ok, text) => { if (!ok) errors.push(`${what}: ${text}`); };
        /** A place by its foot: `out` m further from the wall than a climber's feet, `side` m to the climber's right, at height y. */
        const at = (out, side, y = l.y0) => [g.x + f.nx * out + f.rx * side, y, g.z + f.nz * out + f.rz * side];
        const push = { wishX: -f.nx, wishZ: -f.nz, stickY: 1 }; // (the stick straight at it, the camera behind you)
        /** On the ladder `h` m up, having climbed there. */
        const onAt = (h) => {
          const a = actor(g.x, l.y0, g.z, f.yaw);
          for (let i = 0; i < 1200 && !(a.ctl.ladder?.mode === 'on' && a.ctl.ladder.h >= h); i++) a.step(push);
          return a;
        };
        // up it from the foot, whatever the frame rate
        for (const fps of [30, 60, 144]) {
          const a = actor(...at(0.3, 0));
          let time = 0, took = -1, fell = false;
          for (; time < 15 && !(a.ctl.grounded && time > 0.2 && Math.abs(a.ctl.pos.y - l.y1) < 0.1); time += 1 / fps) {
            if (a.step(push, 1 / fps).took) took = time;
            if (took >= 0 && !a.ctl.ladder && !a.ctl.grounded) fell = true;
          }
          expect(took >= 0 && took < 0.3, `walking into its foot doesn't take hold of it (${fps} frames a second)`);
          expect(!fell, `the climber came off it on the way up (${fps} frames a second)`);
          expect(time > H / A.up && time < H / A.up + 1.3, `the climb takes ${time.toFixed(2)} s at ${fps} frames a second (${(H / A.up).toFixed(2)} s of climbing, and a moment at each end)`);
          expect(Math.hypot(a.ctl.pos.x - t.x, a.ctl.pos.z - t.z) < 0.1, `the climb ends ${Math.hypot(a.ctl.pos.x - t.x, a.ctl.pos.z - t.z).toFixed(2)} m from its top (${fps} frames a second)`);
        }
        // from the head: the way down is offered there and nowhere else; down slides to the foot, onto your feet
        {
          const a = actor(t.x, t.y, t.z);
          expect(a.lad.headAt(a.ctl) === l, 'standing at its head, the way down is not offered');
          expect(a.lad.headAt(actor(...at(0.3, 0)).ctl) !== l, 'the way down is offered at its foot');
          a.lad.mount(a.ctl, l);
          let time = 0, fastest = 0, landed = 0;
          for (; time < 15 && !a.ctl.grounded; time += 1 / 60) { const ev = a.step({ stickY: -1 }); fastest = Math.max(fastest, -a.ctl.vel.y); landed = Math.max(landed, ev.landed || 0); }
          expect(a.ctl.grounded && Math.abs(a.ctl.pos.y - l.y0) < 0.1 && Math.hypot(a.ctl.pos.x - g.x, a.ctl.pos.z - g.z) < 0.1, `sliding down it leaves you at ${a.ctl.pos.x.toFixed(1)}, ${a.ctl.pos.y.toFixed(1)}, ${a.ctl.pos.z.toFixed(1)}, not on your feet at its foot`);
          expect(fastest <= A.slide + 1e-6 && fastest > A.slide * 0.8, `the slide reaches ${fastest.toFixed(1)} m/s (up to ${A.slide})`);
          expect(landed > 1 && landed <= A.slide + 1e-6, `the slide ends with a landing of ${landed.toFixed(1)} m/s (a squash, no harder than ${A.slide})`);
          expect(time < H / A.slide + 1.5, `the slide takes ${time.toFixed(1)} s`);
          // letting go of the stick on the way down stops you there
          const b = actor(t.x, t.y, t.z);
          b.lad.mount(b.ctl, l);
          for (let i = 0; i < 30; i++) b.step({ stickY: -1 });
          for (let i = 0; i < 30; i++) b.step({});
          const y = b.ctl.pos.y;
          for (let i = 0; i < 120; i++) b.step({});
          expect(b.ctl.ladder && b.ctl.ladder.h > 0.3 && Math.abs(b.ctl.pos.y - y) < 1e-6, 'letting go of the stick on the way down should stop you where you are');
        }
        // walking off its head, or falling past it, never takes hold of it (across a narrow notch you may walk on into the ladder facing it)
        {
          const a = actor(t.x, t.y, t.z);
          let held = false;
          for (let i = 0; i < 150; i++) { a.step({ wishX: f.nx, wishZ: f.nz, stickY: -1 }); held ||= a.ctl.ladder?.l === l; }
          expect(!held, 'walking off the ledge at its head takes hold of it');
          const b = actor(...at(0.2, 0, l.y0 + H * 0.6));
          for (let i = 0; i < 240 && !b.ctl.grounded; i++) { b.step({}); held ||= b.ctl.ladder?.l === l; }
          expect(!held, 'falling past it with the stick let go takes hold of it');
        }
        // on it: the stick let go hangs still; at the foot, down or a step aside lets go
        {
          const a = onAt(H / 2), y = a.ctl.pos.y;
          for (let i = 0; i < 180; i++) a.step({});
          expect(a.ctl.ladder && Math.abs(a.ctl.pos.y - y) < 1e-6, 'with the stick let go you should hang still');
          for (const [input, how] of [[{ stickY: -1, wishX: f.nx, wishZ: f.nz }, 'down on the stick'], [{ stickX: 1, wishX: f.rx, wishZ: f.rz }, 'a step to one side']]) {
            const b = actor(g.x, l.y0, g.z, f.yaw);
            b.step(push);
            for (let i = 0; i < 20; i++) b.step({});
            expect(b.ctl.ladder?.h === 0, 'holding its foot with the stick let go, you should stay there');
            for (let i = 0; i < 30; i++) b.step(input);
            expect(!b.ctl.ladder && b.ctl.grounded, `at its foot, ${how} doesn't let go of it`);
          }
          // a bump (nothing on a ladder can reach you today, but if one does): you let go, and it runs its course
          const c = onAt(Math.min(1, H / 2));
          c.ctl.knock(f.nx, f.nz, P.critter.push, P.critter.hop, P.critter.reel);
          c.step({});
          expect(!c.ctl.ladder, 'a bump should knock you off it');
        }
        // jump kicks you off backwards, about 1.5 m by the time you are back at the height you left; you land somewhere
        {
          const a = onAt(H / 2), y = a.ctl.pos.y;
          let hop = null, again = false;
          for (let i = 0; i < 900 && !a.ctl.grounded; i++) {
            a.step({ jumpPressed: i === 0, jumpHeld: true });
            again ||= !!a.ctl.ladder;
            if (hop == null && i > 3 && a.ctl.pos.y <= y) hop = (a.ctl.pos.x - g.x) * f.nx + (a.ctl.pos.z - g.z) * f.nz;
          }
          expect(a.ctl.grounded && !again, 'jumping off it should leave you on your feet somewhere, not back on a ladder');
          if (hop != null) { back = [Math.min(back[0], hop), Math.max(back[1], hop)]; expect(hop > 1.2 && hop < 1.9, `jumping off it carries you ${hop.toFixed(2)} m back (about 1.5)`); }
        }
        // a hop that misses beside it catches it, and so does a fall into it
        {
          const side = [1, -1].find((s) => stands(...at(0.25, s * (l.w / 2 + 0.4))));
          if (side) {
            count.hops++;
            const a = actor(...at(0.25, side * (l.w / 2 + 0.4)));
            let caught = false, jumped = false;
            for (let i = 0; i < 60 && !caught; i++) { const ev = a.step({ ...push, jumpPressed: i === 0, jumpHeld: true }); jumped ||= !!ev.jumped; caught = jumped && a.ctl.ladder?.l === l; }
            expect(caught, 'a hop at the wall beside it should catch it');
            for (let i = 0; i < 1200 && !a.ctl.grounded; i++) a.step(push);
            expect(a.ctl.grounded && Math.abs(a.ctl.pos.y - l.y1) < 0.1, 'caught from a hop, it should still climb to its head');
          } else count.skipped++;
          const b = actor(...at(0.3, 0, l.y0 + H * 0.6));
          for (let i = 0; i < 30 && !b.ctl.ladder; i++) b.step(push);
          expect(b.ctl.ladder?.l === l && b.ctl.ladder.h > H * 0.4, 'falling into it with the stick towards it should catch it');
        }
        // walking along the wall past its foot doesn't take hold
        {
          if (stands(...at(0, -1.6)) && stands(...at(0, 1.6))) {
            const a = actor(...at(0, -1.6));
            let held = false;
            for (let i = 0; i < 70; i++) { a.step({ wishX: f.rx, wishZ: f.rz, stickX: 1 }); held ||= !!a.ctl.ladder; }
            expect(!held && (a.ctl.pos.x - g.x) * f.rx + (a.ctl.pos.z - g.z) * f.rz > 1, 'walking along the wall past its foot takes hold of it');
          } else count.skipped++;
        }
      }
      // two side by side: a jump with the stick to one side crosses from each to the other
      for (const a of L.ladders) for (const b of L.ladders) {
        if (ladderPair(a, b, P) < 0) continue;
        count.pairs++;
        const f = ladderFrame(a), g = ladderGrip(a, 0, P), s = Math.sign((b.x - a.x) * f.rx + (b.z - a.z) * f.rz);
        const c = new CharacterController(L, P), lad = new Ladders(L, P), mid = (Math.max(a.y0, b.y0) + Math.min(a.y1, b.y1)) / 2 - a.y0;
        c.teleport(g.x, a.y0 + 0.05, g.z, f.yaw);
        for (let i = 0; i < 1200 && !(c.ladder?.mode === 'on' && c.ladder.h >= mid); i++) lad.update(1 / 60, c, { wishX: -f.nx, wishZ: -f.nz, stickY: 1 });
        const across = { stickX: s, wishX: f.rx * s, wishZ: f.rz * s, jumpHeld: true };
        lad.update(1 / 60, c, { ...across, jumpPressed: true });
        for (let i = 0; i < 90 && !c.ladder && !c.grounded; i++) lad.update(1 / 60, c, across) || c.update(1 / 60, across);
        if (c.ladder?.l !== b) errors.push(`${name}, ladders ${a.id} and ${b.id}: a jump to one side from ${a.id} doesn't reach ${b.id}`);
      }
      // the test climber, through the whole level
      const climber = await testClimber(), was = climber.stats.ladders, steps = L.route.filter((n) => n.edge === 'ladder').length;
      const before = errors.length;
      secs += climber(L, L.plan ? generatedRoute(L) : L.route, name, errors, L.plan ? 3 : 2);
      if (errors.length === before && climber.stats.ladders - was !== steps) errors.push(`${name}: the climber used ${climber.stats.ladders - was} ladders on a way that has ${steps}`);
    }
    return { errors, note: `${count.ladders} ladders on ${levels.length} level, the tallest ${tallest.toFixed(1)} m, ${count.pairs / 2} pair; a jump off carries ${back[0].toFixed(2)} to ${back[1].toFixed(2)} m back; ${count.hops} caught from a hop beside them (${count.skipped} trials had no room); the climber through the test level in ${secs.toFixed(0)} s; ${notch.n} notches crossed by ladder on ${notch.islands} islands, ${notch.far} in the far sea and ${notch.made} made up (two on ${notch.two}), ${span2(notch.gap)} m wide, ${span2(notch.down)} m down and ${span2(notch.up)} up: ${notch.outside} runs at them from the plain and none in, ${notch.inside} off their floors and none stuck` };
  },
  // Boulders (ashore/boulders.js), on every level that has any (the test level, ashore/moves-layout.js, Tumbledown Key, and
  // every island in the game's own world about boulders, laid out facing home: plans/coast-boulders.js):
  // each within its limits and a real puzzle (validateBoulders: not without the boulder, easily with it; room
  // to push it on from everywhere short of its seat; nothing in its groove; a way round it); not moved by
  // brushing past it or by a stick across its groove; rolled at its pace while you push and stopped when you
  // let go; never pulled; pushed to its seat at any frame rate with nobody ever inside it; pushed back the
  // other way; still while you stand on it; never followed over an edge by a stick still held; a block of ice sliding on by itself, and stopping short of
  // whoever is in its way; a bridge's stone sunk level with the ground for good. Then the test climber goes
  // through the whole level, pushing every boulder to its seat and using it.
  async boulders() {
    const errors = [];
    const { ASHORE: P } = await load('config.js');
    const { Boulders, validateBoulders, pushEnd, BOULDER_KINDS } = await load('ashore/boulders.js');
    const { CharacterController } = await load('ashore/controller.js');
    const { overlaps } = await load('ashore/collide.js');
    const { buildMovesLayout } = await load('ashore/moves-layout.js');
    const B = P.boulder, levels = [['the test level', buildMovesLayout()], ['Tumbledown Key', (await load('ashore/tumbledown-layout.js')).buildTumbledownLayout()]];
    // (and every island of the game's own world about boulders (18.5: island-moves.js), laid out facing home: a boulder bridge
    // between two quays or a step at the crown; the climber by its route with the walks between)
    const { planFor } = await load('ashore/plans.js'), { ordinaryIsland } = await load('ashore/island-moves.js');
    const { world } = await realWorld();
    let isles = 0;
    for (const I of world.islands.filter((I) => ordinaryIsland(I) && planFor(I).moves.includes('boulder'))) {
      const L = await worldLayout(I, Math.atan2(-I.z, -I.x));
      // (an island whose own move it is must have one; one that may have it after its own move (18.5c) has it where it fits)
      if (!L.boulders?.length) { if (planFor(I).moves[0] === 'boulder') errors.push(`${I.name}: an island about boulders with none from the side facing home (laid out by ${L.plan})`); continue; }
      levels.push([I.name, { ...L, groundAt: L.T.groundAt, groundTag: L.T.groundTag, waterY: 0, route: generatedRoute(L), generated: true }]);
      isles++;
    }
    if (isles < 10) errors.push(`only ${isles} islands in the world about boulders`);
    const count = { boulders: 0, steps: 0, bridges: 0, kinds: new Set() };
    let longest = 0, secs = 0, slowest = 0, retries = 0;
    for (const [name, L] of levels) {
      const v = validateBoulders(L, P);
      errors.push(...v.errors.map((e) => `${name}: ${e}`));
      if (v.errors.length) continue;
      count.steps += v.stats.steps; count.bridges += v.stats.bridges; longest = Math.max(longest, v.stats.longest);
      // (the limits can say no: a step's wall low enough to jump, a boulder with something in its groove)
      const step = !L.generated && L.boulders.find((b) => b.edge == null);
      if (step) {
        if (!validateBoulders({ ...L, boulders: [{ ...step, serves: { ...step.serves, y: step.y + 1.4 } }] }, P).errors.length) errors.push(`${name}: a wall 1.4 m tall passes for a step's`);
        const mid = step.track[0], post = { type: 'cyl', x: (mid[0] + step.track[1][0]) / 2, z: (mid[1] + step.track[1][1]) / 2, r: 0.2, y0: step.y, y1: step.y + 2, tag: 'wood' };
        if (!validateBoulders({ ...L, _index: null, colliders: [...L.colliders, post], boulders: [step] }, P).errors.length) errors.push(`${name}: a post standing in a groove passes`);
      }
      for (const b of L.boulders) {
        count.boulders++; count.kinds.add(b.kind);
        const what = `${name}, boulder ${b.id}`, ice = b.kind === 'ice';
        const expect = (ok, msg) => { if (!ok) errors.push(`${what}: ${msg}`); };
        /** Someone, the level's boulders, and one frame of both. `inside`: they were ever in something solid. */
        const actor = () => {
          const bo = new Boulders(L, P), ctl = new CharacterController(L, P), st = bo.get(b.id);
          const a = { bo, ctl, st, inside: false, seated: 0, sunk: 0 };
          a.step = (input = {}, dt = 1 / 60) => {
            const ev = bo.update(dt, ctl, input);
            ctl.update(dt, ev.input);
            a.inside ||= overlaps(L, ctl.pos, P.radius, P.height);
            if (ev.seated) a.seated++;
            if (ev.sunk) a.sunk++;
            return ev;
          };
          /** Stand behind it (dir 1) or ahead of it (dir -1), `gap` m off it; returns the way it would go. */
          a.behind = (dir = 1, gap = 0.02) => {
            const t = bo.heading(st, dir), h = { x: t.x, z: t.z }, d = b.r + P.radius + gap;
            ctl.teleport(st.x - h.x * d, b.y + 0.05, st.z - h.z * d, Math.atan2(h.x, h.z));
            return h;
          };
          /** Push it on to its seat as a player would: behind it, along its groove, round behind it again at a bend. */
          a.home = (dt, limit = 40) => {
            let t = 0;
            for (; t < limit && !st.home; t += dt) {
              let input = {};
              if (!st.falling && !st.sliding) {
                const h = bo.heading(st, 1), p = ctl.pos, off = Math.abs((p.x - st.x) * -h.z + (p.z - st.z) * h.x);
                if (off > 0.3 || (st.x - p.x) * h.x + (st.z - p.z) * h.z < 0) a.behind(1);
                input = { wishX: h.x, wishZ: h.z };
              }
              a.step(input, dt);
            }
            return t;
          };
          return a;
        };
        // brushing past: less than the lean, and nothing moves; nor with the stick across the groove
        let a = actor(), h = a.behind();
        for (let i = 0; i < Math.floor((B.lean - 0.05) * 60); i++) a.step({ wishX: h.x, wishZ: h.z });
        expect(a.st.s === b.at, `walking into it for less than ${B.lean} s moved it`);
        a = actor(); h = a.behind();
        const c50 = Math.cos(0.87), s50 = Math.sin(0.87);
        for (let i = 0; i < 90; i++) a.step({ wishX: h.x * c50 - h.z * s50, wishZ: h.z * c50 + h.x * s50 });
        expect(a.st.s === b.at, 'a stick 50° off its groove moved it');
        // pushing: at its pace, for as long as you push; a block of ice goes on by itself
        a = actor(); h = a.behind();
        for (let i = 0; i < 45; i++) a.step({ wishX: h.x, wishZ: h.z, run: true });
        const s0 = a.st.s;
        expect(s0 > b.at + 0.2, 'leaning into it along its groove should move it');
        if (ice) {
          for (let i = 0; i < 600 && !a.st.home; i++) a.step({});
          expect(a.st.home && !a.st.sliding, 'a block of ice, once pushed, should slide on to its seat by itself');
          expect(!a.inside, 'someone was inside something solid as it slid');
        } else {
          expect(a.ctl.push?.b === b, 'while you push, ctl.push should say so (the camera and the pose read it)');
          for (let i = 0; i < 30; i++) a.step({ wishX: h.x, wishZ: h.z, run: true });
          const pace = (a.st.s - s0) / 0.5;
          expect(Math.abs(pace - B.speed) < 0.05, `it rolls at ${pace.toFixed(2)} m/s while you push (it should be ${B.speed})`);
          expect(Math.hypot(a.ctl.pos.x - a.st.x, a.ctl.pos.z - a.st.z) < b.r + P.radius + B.reach, 'pushing, you should keep up with it');
          const s1 = a.st.s;
          for (let i = 0; i < 30; i++) a.step({});
          expect(a.st.s === s1 && !a.ctl.push, 'let go of the stick and it should stop at once');
          // no pulling
          for (let i = 0; i < 60; i++) a.step({ wishX: -h.x, wishZ: -h.z });
          expect(a.st.s === s1, 'walking away from it moved it: there is no pulling');
        }
        // a stick held on after it goes over its edge doesn't walk you off after it
        if (b.edge != null) {
          a = actor(); h = a.behind();
          for (let i = 0; i < 480; i++) a.step({ wishX: h.x, wishZ: h.z });
          expect(a.st.sunk, 'pushed with the stick held, it should go over its edge and down to its seat');
          expect(a.ctl.grounded && Math.abs(a.ctl.pos.y - b.y) < 0.05 && !a.ctl.splashed, 'holding the stick as it went over its edge walked you off after it');
        }
        // to its seat, at any frame rate, with nobody ever inside it
        for (const fps of [30, 60, 144]) {
          a = actor(); a.behind();
          const took = a.home(1 / fps);
          slowest = Math.max(slowest, took);
          expect(a.st.home, `at ${fps} frames a second it never reached its seat (${a.st.s.toFixed(1)} m along a groove of ${a.st.G.len.toFixed(1)})`);
          expect(!a.inside, `at ${fps} frames a second, pushing it left someone inside something solid`);
          expect(a.seated === 1 && a.sunk === (b.edge != null ? 1 : 0), `at ${fps} frames a second it should arrive at its seat once (it did ${a.seated} times${b.edge != null ? `, and sank ${a.sunk} times` : ''})`);
          if (fps !== 60 || !a.st.home) continue;
          const top = a.st.y + b.top;
          if (b.edge != null) {
            expect(a.st.sunk && Math.abs(top - b.y) < 0.05, `sunk, its top should be level with the ground (it is at ${top.toFixed(2)} m, the ground at ${b.y.toFixed(2)})`);
            expect(!a.bo.heading(a.st, 1) && !a.bo.heading(a.st, -1), 'sunk, it should be there for good');
          } else expect(Math.abs(top - (b.y + b.top)) < 1e-6 && !a.bo.heading(a.st, 1), 'at its seat it should stand on its groove, and go no further');
          // …and it is something to stand on
          a.ctl.teleport(a.st.x, top + 0.2, a.st.z, 0);
          for (let i = 0; i < 20; i++) a.step({});
          expect(a.ctl.grounded && a.ctl.groundOn === a.st.col && Math.abs(a.ctl.pos.y - top) < 0.02, 'you should be able to stand on it at its seat');
        }
        // back the other way, from where there is room to stand ahead of it
        const end = pushEnd(b), mid = Math.min((b.at + end) / 2 + 0.5, end - (b.r + 2 * P.radius + 0.4), Math.hypot(b.track[1][0] - b.track[0][0], b.track[1][1] - b.track[0][1]) - 0.2); // (on its first line)
        if (mid > 0.6) {
          a = actor(); a.bo.place(a.st, mid); h = a.behind(-1);
          for (let i = 0; i < 60; i++) a.step({ wishX: h.x, wishZ: h.z });
          expect(a.st.s < mid - 0.3, 'from ahead of it, it should be pushed back the other way');
          if (ice) {
            for (let i = 0; i < 600 && a.st.sliding; i++) a.step({});
            expect(a.st.s === 0 && !a.st.sliding, 'a block of ice pushed back should slide to its groove\'s start and stop');
            a.behind();
            expect(a.home(1 / 60, 20) < 20, 'from its groove\'s start a block of ice should still be pushed to its seat');
          }
          expect(!a.inside, 'pushing it back left someone inside something solid');
          // standing on it: it doesn't move, whatever the stick says, and a block of ice stops sliding
          a = actor(); a.bo.place(a.st, mid); h = a.behind();
          if (ice) { for (let i = 0; i < 20; i++) a.step({ wishX: h.x, wishZ: h.z }); expect(a.st.sliding === 1, 'a block of ice should be sliding after a shove'); }
          a.ctl.teleport(a.st.x, a.st.y + b.top + 0.02, a.st.z, 0);
          a.step({});
          const s2 = a.st.s;
          for (let i = 0; i < 12; i++) a.step({ wishX: h.x * 0.3, wishZ: h.z * 0.3 });
          expect(a.st.s === s2 && a.ctl.groundOn === a.st.col, 'it moved while someone stood on it');
          // in the way of a block of ice: it stops short, and nobody is pushed about
          if (ice) {
            a = actor(); h = a.behind();
            for (let i = 0; i < 20; i++) a.step({ wishX: h.x, wishZ: h.z });
            const px = a.st.x + h.x * 2.2, pz = a.st.z + h.z * 2.2;
            a.ctl.teleport(px, b.y + 0.05, pz, 0);
            for (let i = 0; i < 120; i++) a.step({});
            const gap = Math.hypot(a.ctl.pos.x - a.st.x, a.ctl.pos.z - a.st.z);
            expect(!a.st.sliding && !a.st.home && gap > b.r + P.radius - 0.05, 'a block of ice should stop short of whoever stands in its way');
            expect(Math.hypot(a.ctl.pos.x - px, a.ctl.pos.z - pz) < 0.1 && !a.inside, 'a sliding block of ice pushed someone about');
          }
        }
      }
      // the test climber, through the whole level
      const climber = await testClimber(), was = { ...climber.stats }, steps = L.route.filter((n) => n.edge === 'push').length;
      const before = errors.length;
      secs += climber(L, L.route, name, errors, L.generated ? 3 : 2); // (as the plans check climbs a generated level)
      retries += climber.stats.retries - was.retries;
      if (errors.length === before && climber.stats.pushes - was.pushes !== steps) errors.push(`${name}: the climber pushed ${climber.stats.pushes - was.pushes} boulders on a way that has ${steps}`);
    }
    if (count.boulders && count.kinds.size < BOULDER_KINDS.length) errors.push(`no level shows every kind of boulder (${BOULDER_KINDS.filter((k) => !count.kinds.has(k)).join(', ')} missing)`);
    return { errors, note: `${count.boulders} boulders on ${levels.length} levels (${count.steps} steps, ${count.bridges} bridges; ${isles} islands about boulders), the longest groove ${longest.toFixed(1)} m; to its seat in ${slowest.toFixed(0)} s at most; the climber through them in ${secs.toFixed(0)} s (${retries} hops needed a second try)` };
  },
  // Vines (ashore/vines.js), on every level that has any (the test level, ashore/moves-layout.js, Tumbledown Key, and every
  // island of the game's own world about vines, 18.5, laid out facing home): each
  // within its limits and fair (validateVines, by the real controller: out of reach from the bank, caught by a
  // walking jump and a running one, a moment of 0.3 s or more to let go in every swing without touching the
  // stick, down every chain; a miss, or letting go at any moment however hard you pumped, ends in the water or
  // on your feet); the limits able to say no; never taken hold of on your feet; the same swing at any frame
  // rate, and one that never dies away under you; pumped up to 65° and no further, and back down when you stop;
  // let go of with the swing's speed and a little lift, and not caught again on the way down; let go of when
  // something bumps you; an empty vine coming to rest (the limits' own test on the two levels built by hand). Then
  // the test climber goes through the whole level, across on every vine on its way.
  async vines() {
    const errors = [];
    const { ASHORE: P } = await load('config.js');
    const { Vines, validateVines, vineBase, vineChains } = await load('ashore/vines.js');
    const { CharacterController } = await load('ashore/controller.js');
    const { buildMovesLayout } = await load('ashore/moves-layout.js');
    const V = P.vine, levels = [['the test level', buildMovesLayout()], ['Tumbledown Key', (await load('ashore/tumbledown-layout.js')).buildTumbledownLayout()]];
    // (and every island of the game's own world about vines (18.5: island-moves.js), laid out facing home: its vines from a jetty on
    // each shore, plans/coast-vines.js; the climber by its route with the walks between)
    const { planFor } = await load('ashore/plans.js'), { ordinaryIsland } = await load('ashore/island-moves.js');
    const { world } = await realWorld();
    let isles = 0;
    for (const I of world.islands.filter((I) => ordinaryIsland(I) && planFor(I).moves.includes('vine'))) {
      const L = await worldLayout(I, Math.atan2(-I.z, -I.x));
      // (an island whose own move it is must have them; one that may have them after its own move (18.5c) has them where they fit)
      if (!L.vines?.length) { if (planFor(I).moves[0] === 'vine') errors.push(`${I.name}: an island about vines with none from the side facing home (laid out by ${L.plan})`); continue; }
      levels.push([I.name, { ...L, groundAt: L.T.groundAt, groundTag: L.T.groundTag, waterY: 0, route: generatedRoute(L), generated: true }]);
      isles++;
    }
    if (isles < 10) errors.push(`only ${isles} islands in the world about vines`);
    const count = { vines: 0, chains: 0, longest: 0 };
    let window = Infinity, secs = 0, period = [Infinity, 0], pumped = 0;
    for (const [name, L] of levels) {
      const v = validateVines(L, P);
      errors.push(...v.errors.map((e) => `${name}: ${e}`));
      if (v.errors.length) continue;
      count.vines += v.stats.vines; count.chains += v.stats.chains; count.longest = Math.max(count.longest, v.stats.longest);
      window = Math.min(window, v.stats.window);
      // (the limits can say no: a vine too far to reach, a far side too far to land on, a chain of four)
      const first = !L.generated && vineChains(L).find((c) => c.length === 1)?.[0];
      if (first) {
        const but = (change) => validateVines({ ...L, vines: L.vines.map((k) => (k === first ? { ...k, ...change } : k)) }, P).errors.length;
        if (!but({ x: first.x + first.dx * 1.6, z: first.z + first.dz * 1.6 })) errors.push(`${name}: vine ${first.id} hung 1.6 m further out still passes`);
        if (!but({ x: first.x - first.dx * 1.6, z: first.z - first.dz * 1.6 })) errors.push(`${name}: vine ${first.id} hung 1.6 m nearer the bank still passes`);
        if (!but({ y: first.y - 1.4 })) errors.push(`${name}: vine ${first.id} hung 1.4 m lower, feet through the bank, still passes`);
        const four = ['a', 'b', 'c', 'd'].map((id, i, all) => ({ ...first, id, from: i ? null : first.from, to: i < 3 ? null : first.to, next: all[i + 1] || null, x: first.x + first.dx * i * 3.7, z: first.z + first.dz * i * 3.7 }));
        if (!validateVines({ ...L, vines: four }, P).errors.some((e) => e.includes('chain of 4'))) errors.push(`${name}: four vines in a row pass`);
      }
      for (const k of L.vines) {
        const what = `${name}, vine ${k.id}`, base = vineBase(k, P);
        const expect = (ok, text) => { if (!ok) errors.push(`${what}: ${text}`); };
        /** Someone hung on it `a` out at `w`, and one frame of them: the vine if it holds them, the controller otherwise. */
        const hung = (a, w = 0) => {
          const ctl = new CharacterController(L, P), vs = new Vines(L, P), st = vs.get(k.id);
          vs.hang(ctl, st, a, w, 1);
          return { ctl, vs, st, step: (input = {}, dt = 1 / 60) => vs.update(dt, ctl, input) || ctl.update(dt, input) };
        };
        // on your feet you never take hold of it
        if (k.from) {
          const ctl = new CharacterController(L, P), vs = new Vines(L, P);
          ctl.teleport(k.from.x, k.from.y + 0.05, k.from.z, 0);
          let held = false;
          for (let i = 0; i < 120; i++) { held ||= !!vs.update(1 / 60, ctl, {}); ctl.update(1 / 60, {}); }
          expect(!held, 'standing where you jump from takes hold of it');
        }
        // the same swing whatever the frame rate, and it never dies away under you
        const spans = [];
        for (const fps of [30, 60, 144]) {
          const a = hung(-base);
          let far = 0, least = Infinity, turns = [], was = a.st.w, t = 0;
          for (; t < 25; t += 1 / fps) {
            a.step({}, 1 / fps);
            if (was <= 0 && a.st.w > 0) { turns.push(t); if (turns.length > 1) least = Math.min(least, far); far = 0; }
            far = Math.max(far, Math.abs(a.st.a));
            was = a.st.w;
          }
          const span = (turns[turns.length - 1] - turns[0]) / (turns.length - 1);
          spans.push(span);
          expect(a.ctl.vine && Math.abs(least - base) < 0.02, `left alone for 25 s it swings ${(least * 57.3).toFixed(1)}° out at the least, not the ${(base * 57.3).toFixed(1)}° of a fair swing (${fps} frames a second)`);
        }
        expect(Math.max(...spans) - Math.min(...spans) < 0.03, `a swing takes ${spans.map((x) => x.toFixed(2)).join(', ')} s at 30, 60 and 144 frames a second`);
        period = [Math.min(period[0], spans[1]), Math.max(period[1], spans[1])];
        // pumped: higher each time, to 65° and no further; and back down when you stop
        {
          const a = hung(-base), with_ = () => ({ wishX: k.dx * Math.sign(a.st.w || 1), wishZ: k.dz * Math.sign(a.st.w || 1) });
          let far = 0, t = 0, at = 0;
          for (; t < 40; t += 1 / 60) { a.step(with_()); far = Math.max(far, Math.abs(a.st.a)); if (!at && far > V.max - 0.03) at = t; }
          expect(at > 3 && at < 25, at ? `pumping takes it to the top in ${at.toFixed(1)} s (a few swings, not one, not a dozen)` : `pumping for 40 s only takes it ${(far * 57.3).toFixed(0)}° out`);
          expect(far <= V.max + 0.01, `pumping takes it ${(far * 57.3).toFixed(1)}° out (${(V.max * 57.3).toFixed(0)}° at most)`);
          pumped = Math.max(pumped, at);
          // against the swing does nothing for it
          const b = hung(-base);
          let most = 0;
          for (let i = 0; i < 600; i++) { b.step({ wishX: -k.dx * Math.sign(b.st.w || 1), wishZ: -k.dz * Math.sign(b.st.w || 1) }); most = Math.max(most, Math.abs(b.st.a)); }
          expect(most < base + 0.02, 'pushing against the swing pumps it');
          let late = 0;
          for (let i = 0; i < 60 * 40; i++) { a.step({}); if (i > 60 * 34) late = Math.max(late, Math.abs(a.st.a)); }
          expect(late < V.max - 0.15 && late > base - 0.02, `40 s after you stop pumping it still swings ${(late * 57.3).toFixed(0)}° out (it should die down towards ${(base * 57.3).toFixed(0)}°)`);
        }
        // letting go: the swing's speed and a little lift; and the vine you left doesn't catch you on the way down
        {
          const w = Math.sqrt(2 * (V.gravity / k.grip) * (1 - Math.cos(base))), a = hung(0, w);
          const ev = a.step({ jumpPressed: true });
          const along = a.ctl.vel.x * k.dx + a.ctl.vel.z * k.dz;
          expect(ev.jumped && !a.ctl.vine, "jump doesn't let go of it");
          expect(Math.abs(along - w * k.grip) < 0.05 && Math.abs(a.ctl.vel.y - V.lift) < 0.05, `letting go at the bottom you leave at ${along.toFixed(1)} m/s along and ${a.ctl.vel.y.toFixed(1)} up (the swing's ${(w * k.grip).toFixed(1)}, and ${V.lift} of lift)`);
          const b = hung(base * 0.98, 0);
          b.step({ jumpPressed: true });
          let again = false;
          // (the next vine of a chain may: that is what it hangs there for)
          for (let i = 0; i < 240 && !b.ctl.grounded; i++) { if (b.step({}).held && b.ctl.vine?.v === k) again = true; }
          expect(!again, 'let go of at the top of its swing, it catches you again on the way down');
          // …and swings on by itself, to rest
          for (let i = 0; i < 60 * 20; i++) b.vs.update(1 / 60, b.ctl, {});
          expect(b.st.a === 0 && b.st.w === 0, 'an empty vine is still swinging 20 s later');
        }
        // a bump (nothing can reach you on a vine today, but if one does): you let go, and it runs its course
        {
          const c = hung(0.2, 0.5);
          c.ctl.knock(1, 0, 3, 3, 0.4);
          c.step({});
          expect(!c.ctl.vine, 'a bump should knock you off it');
        }
      }
      // the test climber, through the whole level
      const climber = await testClimber(), was = climber.stats.vines, steps = L.route.filter((n) => n.edge === 'vine').length;
      const before = errors.length;
      secs += climber(L, L.route, name, errors, L.generated ? 3 : 2); // (as the plans check climbs a generated level)
      if (errors.length === before && climber.stats.vines - was !== steps) errors.push(`${name}: the climber swung on ${climber.stats.vines - was} vines on a way that has ${steps}`);
    }
    return { errors, note: `${count.vines} vines on ${levels.length} levels (${isles} of them islands of the world about vines), ${count.chains} chains (the longest of ${count.longest}); the moment to let go lasts ${window.toFixed(2)} s at the least; a swing takes ${period[0].toFixed(1)} to ${period[1].toFixed(1)} s; pumped to the top in ${pumped.toFixed(0)} s at most; the climber through every one in ${secs.toFixed(0)} s` };
  },
  // The boulder run (ashore/run.js), on every level that has one (the test gully and the ice gully, ashore/gully-layout.js,
  // Tumbledown Key, and Frostspire's avalanche), each by its own numbers (run.tune over ASHORE.chase):
  // within its limits (validateRun: spacing, sizes, ways past, every obstacle in plain sight 2 s ahead); nobody
  // walks into the gully before the idol is taken (a run with a mouth has no posts), and the idol can be taken (or
  // the mouth gone over); down a plunge the rider is never moved in a jump, and at its foot the rules take over where
  // it ends, at its speed, with the chaser `lag` s behind; a test runner that reacts 0.35 s
  // after an obstacle comes into sight gets through without a stumble, at any frame rate, in the same time, and is
  // handed back standing on the beach; one that goes for the coins gets every one; one that misses every third
  // obstacle is caught, and so is one that does nothing; any one obstacle got wrong is a stumble or a fall and
  // never the end, so every obstacle is real; two in a row got wrong is the end; runners that mash the buttons
  // at random are always through or caught in good time, never outside the gully or under its floor; and after
  // being caught everything is put back. A run with an avalanche behind it asks the score for the avalanche's cue and
  // the others for none, and the game's side (run-play.js) has real sounds and stings for both. The test gully, the ice gully and Tumbledown Key come out to the digit as they
  // did before (HELD): the seam (Phase 19.1) and Frostspire's own numbers (ASHORE.avalanche, 19.2) moved nothing.
  async run() {
    const errors = [];
    const { ASHORE } = await load('config.js');
    const { BoulderRun, runWhere, runTune } = await load('ashore/run.js');
    const { validateRun, runPilot } = await load('ashore/run-check.js');
    const { CharacterController } = await load('ashore/controller.js');
    const { buildGullyLayout } = await load('ashore/gully-layout.js');
    const { mulberry32 } = await load('util.js');
    // (a level you don't arrive on in the court says where its court is: `gully.court`)
    const levels = [['the test gully', buildGullyLayout()], ['the ice gully', buildGullyLayout('ice')], ['Tumbledown Key', (await load('ashore/tumbledown-layout.js')).buildTumbledownLayout()]];
    // (Frostspire: what stands in its trough is solid, and you walk to its mouth from the summit's middle)
    {
      const F = (await load('ashore/frostspire-layout.js')).buildFrostspireLayout(), M = F.run.mouth, a = F.slide.a;
      levels.push(['Frostspire', { ...F, colliders: [...F.colliders, ...F.troughSolids], gully: { court: { x: M.x - Math.cos(a) * 2.4, y: M.y, z: M.z - Math.sin(a) * 2.4, yaw: Math.atan2(Math.cos(a), Math.sin(a)) } } }]);
    }
    // metres, seconds and rows by validateRun, the tightest spacing and narrowest way past; a clean run's time at 30, 60 and
    // 144 frames a second; the coins one run can take; the least lead one mistake leaves; mashers through. A change that
    // means to move one of these says so here.
    const HELD = {
      'the test gully': '305.30 41.207 20 1.167 1.90 88; 43.583 43.583 43.583; 88; 0.552; 0',
      'the ice gully': '288.80 29.298 13 1.200 2.00 59; 31.625 31.625 31.618; 59; 0.520; 0',
      'Frostspire': '242.85 23.612 11 1.050 2.00 56; 25.842 25.842 25.833; 56; 0.522; 0',
      'Tumbledown Key': '327.30 44.140 21 1.253 2.00 92; 46.517 46.517 46.514; 92; 0.579; 0',
    };
    const notes = [];
    // the score: its own cue while the boulder is behind you, everything when it is close
    const { cueFor } = await load('music-cues.js');
    const on = { ashore: true, biome: 'temperate', climb: 1 }, far = cueFor({ ...on, run: { close: 0 } }), near = cueFor({ ...on, run: { close: 0.8 } });
    if (far.cue !== 'run' || far.intensity !== 2 || !far.urgent || near.intensity !== 3) errors.push(`the score on a run: ${far.cue} at ${far.intensity}, and at ${near.intensity} with the boulder close (run at 2, then 3, and at once)`);
    if (cueFor({ ...on, run: null }).cue === 'run') errors.push('the score plays the run with no boulder about');
    // a run that names its cue (the avalanche) gets that one, by the same rule; a name the score doesn't have is the boulder's
    const { CUES, STINGS } = await load('music/themes.js');
    const snowFar = cueFor({ ...on, biome: 'cold', landmark: 'frost', run: { close: 0, cue: 'avalanche' } }), snowNear = cueFor({ ...on, biome: 'cold', landmark: 'frost', run: { close: 0.8, cue: 'avalanche' } });
    if (snowFar.cue !== 'avalanche' || snowFar.intensity !== 2 || !snowFar.urgent || snowNear.cue !== 'avalanche' || snowNear.intensity !== 3) errors.push(`the score ahead of an avalanche: ${snowFar.cue} at ${snowFar.intensity}, and ${snowNear.cue} at ${snowNear.intensity} with the snow close (avalanche at 2, then 3, and at once)`);
    if (cueFor({ ...on, run: { close: 0, cue: 'no-such-cue' } }).cue !== 'run') errors.push('a run that names a cue the score doesn\'t have should get the boulder\'s');
    for (const [name, L] of levels) {
      const want = L.run.chaser === 'avalanche' ? 'avalanche' : undefined;
      if (L.run.cue !== want) errors.push(`${name}: its run asks the score for "${L.run.cue}", not ${want ? `"${want}"` : 'the boulder\'s cue (by naming none)'}`);
      if (L.run.cue && !CUES[L.run.cue]) errors.push(`${name}: its run names the cue "${L.run.cue}", and the score has none`);
    }
    // the game's side (run-play.js): sounds and stings for both chasers, the same moments for each, and every one of them real
    {
      const playSrc = source[join(SRC, 'ashore', 'run-play.js')], table = /\nconst VOICE = \{\n([\s\S]*?)\n\};/.exec(playSrc)?.[1] || '';
      const voices = Object.fromEntries([...table.matchAll(/(?:^|\n)  (\w+): \{\n([\s\S]*?)\n  \},/g)].map((m) => [m[1], m[2]]));
      const known = new Set(Object.entries(source).filter(([f]) => f === join(SRC, 'audio.js') || f.startsWith(join(SRC, 'audio') + sep)).flatMap(([, src]) => [...src.matchAll(/case '(\w+)':/g)].map((m) => m[1])));
      const moments = (text) => [...text.matchAll(/^\s+(\w+): [['{]/gm)].map((m) => m[1]).sort().join();
      for (const chaser of ['boulder', 'avalanche']) {
        const text = voices[chaser];
        if (!text) { errors.push(`run-play.js: VOICE has nothing for a run chased by the ${chaser}`); continue; }
        if (moments(text) !== moments(voices.boulder || '')) errors.push(`run-play.js: the ${chaser}'s sounds are for ${moments(text)}, the boulder's for ${moments(voices.boulder || '')}`);
        for (const [, sound] of text.matchAll(/\['(\w+)'/g)) if (!known.has(sound)) errors.push(`run-play.js: the ${chaser} plays "${sound}", a sound audio.js doesn't have`);
        for (const key of ['gate', 'flat']) {
          const id = new RegExp(`\\b${key}: '([\\w-]+)'`).exec(text)?.[1];
          if (!id || !STINGS[id]) errors.push(`run-play.js: the ${chaser}'s sting for "${key}" is "${id}", and the score has none`);
        }
      }
      if (!/musicMoment\(\) \{ return runMusic\(this\.run\b/.test(playSrc) || !/cue: B\.R\.cue/.test(source[join(SRC, 'ashore', 'run.js')] || '')) errors.push('run-play.js: musicMoment() should hand the run\'s own cue to the score (runMusic in run.js)');
    }
    for (const [name, L] of levels) {
      const before = errors.length;
      const { errors: bad, stats } = validateRun(L, ASHORE);
      for (const e of bad) errors.push(`${name}: ${e}`);
      if (bad.length) continue;
      const R = L.run, Q = runTune(R, ASHORE), M = R.idol || R.mouth;
      /** A run from the plinth (or the mouth) with what `drive(dt)` gives as the input: { B, ctl, t, why } when it is over. */
      const play = (make, fps = 60, watch = null) => {
        const ctl = new CharacterController(L, ASHORE), B = new BoulderRun(L, ASHORE);
        ctl.teleport(M.x + 0.6, M.y + 0.2, M.z + 0.6, 0);
        if (!B.near(ctl) || !B.begin(ctl)) return { B, ctl, t: 0, why: R.idol ? 'the idol could not be taken from beside its plinth' : 'the run could not be set off from its mouth' };
        const drive = make(B), dt = 1 / fps, limit = Q.length[1] + 30;
        let t = 0, why = null, over = false;
        for (; t < limit && B.state !== 'done' && !over; t += dt) {
          const ev = B.update(dt, ctl, drive(dt));
          over = !!ev?.over;
          const p = ctl.pos;
          if (![p.x, p.y, p.z, ctl.yaw].every(Number.isFinite)) why = 'the runner was nowhere';
          else if (Math.abs(B.u) > R.half - ASHORE.radius + 1e-6) why = 'the runner was outside the gully';
          else if (B.h < -Q.sink - 1e-6 || B.h > B.arc.up + 0.2) why = `the runner was ${B.h.toFixed(2)} m off the floor`;
          else if (B.state === 'run' && B.s < B.sb) why = 'the boulder passed the runner without catching them';
          watch?.(B, ev, ctl);
          if (why) break;
        }
        if (!why && t >= limit) why = `still going after ${limit} s`;
        return { B, ctl, t, why };
      };
      const pilot = (opts) => (B) => runPilot(B, opts);
      const rows = new BoulderRun(L, ASHORE).rows;

      // ---- on foot, before: the posts keep you out of the gully, and the idol is there to take
      {
        const ctl = new CharacterController(L, ASHORE), B = new BoulderRun(L, ASHORE), w = {};
        const court = L.gully?.court || L.spawn;
        ctl.teleport(court.x, court.y, court.z, court.yaw || 0);
        if (!ctl.grounded) errors.push(`${name}: you don't arrive standing on anything`);
        let near = false, far = 0;
        for (let t = 0; t < 14; t += 1 / 60) {
          B.update(1 / 60, ctl, {});
          const f = runWhere(R, ctl.pos.x, ctl.pos.z, w), k = Math.min(R.path.pts.length - 1, Math.round(f.s / R.path.step)), q = R.path.pts[k], l = Math.hypot(q.tx, q.tz);
          ctl.update(1 / 60, { wishX: q.tx / l, wishZ: q.tz / l, run: true, jumpPressed: t > 3 && Math.floor(t * 1.5) !== Math.floor((t - 1 / 60) * 1.5), jumpHeld: true }); // (and jumping at the posts)
          near ||= B.near(ctl); far = Math.max(far, w.s);
        }
        if (!near) errors.push(`${name}: walking down from where you arrive never brings you beside the ${R.idol ? 'idol' : 'mouth'}`);
        if (B.keep != null && far > B.keep) errors.push(`${name}: you can walk ${(far - B.keep).toFixed(1)} m past the posts into the gully without taking the idol`);
        if (!R.idol && B.keep == null && far < B.from + 5) errors.push(`${name}: a run with a mouth is plain ground, but a walker got no further than ${far.toFixed(1)} m (the mouth at ${B.from.toFixed(1)})`);
      }

      // ---- the plunge: ridden as an ice slide, no jump in place, and the rules take over at its foot where and as fast as it ended
      if (R.plunge) for (const fps of [30, 60, 144]) {
        const what = `${name}, the plunge at ${fps} frames a second`, dt = 1 / fps, lag = R.boulder.lag;
        let last = null, jump = 0, steered = false, ride = true, over = null, after = null;
        play(pilot({}), fps, (B, ev, ctl) => {
          const p = ctl.pos;
          if (last && (B.state === 'plunge' || !after)) jump = Math.max(jump, Math.hypot(p.x - last.x, p.y - last.y, p.z - last.z) - Math.max(B.v, last.v) * dt);
          last = { x: p.x, y: p.y, z: p.z, v: B.v, s: B.s };
          if (B.state === 'plunge') { steered ||= B.u !== 0 || B.h !== 0; ride &&= !!ctl.ride && Math.abs(B.s - B.sb - lag * Q.speed) < 1e-9; over = { s: B.s, v: B.v }; }
          else if (over && !after) after = { s: B.s, v: B.v, lead: (B.s - B.sb) / Q.speed, ride: ctl.ride, go: ev?.go };
        });
        if (jump > 0.02) errors.push(`${what}: the rider is moved ${jump.toFixed(2)} m further than their speed in a frame`);
        if (steered) errors.push(`${what}: the rider leaves the path's line (no steering down a plunge)`);
        if (!ride) errors.push(`${what}: the camera isn't told it is a ride (ctl.ride), or the chaser isn't ${lag} s behind`);
        if (!after) { errors.push(`${what}: the rules never take over`); continue; }
        if (!after.go || after.ride) errors.push(`${what}: at its foot the hand-over isn't said (ev.go), or ctl.ride is left behind`);
        if (Math.abs(after.s - R.plunge.to) > over.v * dt + 0.01) errors.push(`${what}: the rules take over ${(after.s - R.plunge.to).toFixed(2)} m from its foot`);
        if (Math.abs(after.v - over.v) > (Q.settle ?? Q.speed / Q.ramp) * dt + 0.01) errors.push(`${what}: ${over.v.toFixed(1)} m/s at its foot, ${after.v.toFixed(1)} m/s a frame later`);
        if (Math.abs(after.lead - lag) > 0.05) errors.push(`${what}: the chaser is ${after.lead.toFixed(2)} s behind at its foot (${lag})`);
      }

      // ---- a clean run: the runner who reacts late, at three frame rates
      const times = [];
      let clean = null;
      for (const fps of [30, 60, 144]) {
        let seenLate = 0;
        const r = play(pilot({}), fps, (B) => { if (B.state === 'run' && B.time > 6 && B.held.lead < Q.close - 0.05) seenLate++; });
        clean ||= r;
        const what = `${name}, a clean run at ${fps} frames a second`;
        if (r.why) { errors.push(`${what}: ${r.why}`); continue; }
        if (r.B.state !== 'done') errors.push(`${what}: the runner was ${r.B.state} ${((r.B.s - r.B.from) / Q.speed).toFixed(1)} s in`);
        if (r.B.hits || r.B.falls) errors.push(`${what}: ${r.B.hits} stumbles and ${r.B.falls} falls`);
        if (seenLate) errors.push(`${what}: the boulder came nearer than ${Q.close} s behind`);
        const p = r.ctl.pos, g = L.groundAt(p.x, p.z);
        if (r.ctl.run || !r.ctl.grounded || Math.abs(p.y - g) > 0.1 || g < L.waterY + 0.3) errors.push(`${what}: not handed back standing on dry ground past the gate (at ${p.y.toFixed(2)} m, the ground ${g.toFixed(2)})`);
        if (runWhere(R, p.x, p.z).s < R.gate + 1) errors.push(`${what}: handed back on the wrong side of the gate`);
        times.push(r.B.time);
      }
      if (times.length === 3 && Math.max(...times) - Math.min(...times) > 0.1) errors.push(`${name}: a clean run takes ${times.map((x) => x.toFixed(2)).join(', ')} s at 30, 60 and 144 frames a second`);
      if (clean && !clean.why && !(clean.B.time >= Q.length[0] && clean.B.time <= Q.length[1] + 6)) errors.push(`${name}: a clean run takes ${clean.B.time.toFixed(0)} s`);
      // …and afterwards the boulder is in the gate: nobody walks back up through it (the gate of a run with a mouth is open ground)
      if (clean && !clean.why && clean.B.state === 'done' && R.idol) {
        const { B, ctl } = clean, w = {};
        let least = Infinity;
        for (let t = 0; t < 6; t += 1 / 60) {
          B.update(1 / 60, ctl, {});
          ctl.update(1 / 60, { wishX: 0, wishZ: -1, run: true });
          least = Math.min(least, runWhere(R, ctl.pos.x, ctl.pos.z, w).s);
        }
        if (least < R.gate) errors.push(`${name}: after the run you can walk back up through the gate the boulder is jammed in`);
      }

      // ---- every coin in one run
      const greedy = play(pilot({ coins: true }));
      if (greedy.why || greedy.B.state !== 'done' || greedy.B.hits || greedy.B.falls) errors.push(`${name}: the runner who goes for the coins: ${greedy.why || `${greedy.B.state}, ${greedy.B.hits} stumbles, ${greedy.B.falls} falls`}`);
      else if (greedy.B.tally !== R.coins.length) errors.push(`${name}: the runner who goes for the coins gets ${greedy.B.tally} of ${R.coins.length} (missed ${greedy.B.coins.filter((c) => !c.taken).map((c) => c.c.id).join(', ')})`);

      // ---- mistakes: every third, all of them, each one alone, two in a row
      const third = play(pilot({ miss: (row, i) => i % 3 === 2 }));
      if (third.why || third.B.state !== 'caught') errors.push(`${name}: the runner who gets every third obstacle wrong ${third.why || `is ${third.B.state}, not caught`}`);
      const none = play(() => () => ({}));
      if (none.why || none.B.state !== 'caught') errors.push(`${name}: the runner who does nothing ${none.why || `is ${none.B.state}, not caught`}`);
      let closest = Infinity;
      rows.forEach((row, i) => {
        const what = `${name}, the ${row.kind} at ${row.s0.toFixed(0)} m got wrong`;
        const r = play(pilot({ miss: (_, j) => j === i }));
        if (r.why) errors.push(`${what}: ${r.why}`);
        else if (r.B.state !== 'done') errors.push(`${what}: one mistake alone ended the run (${r.B.state})`);
        else if (r.B.hits + r.B.falls !== 1) errors.push(`${what}: ${r.B.hits} stumbles and ${r.B.falls} falls (it should cost exactly one)`);
        else closest = Math.min(closest, r.B.least);
        if (i + 1 >= rows.length || rows[i + 1].list.some((k) => k.gate) || (rows[i + 1].s0 - row.s1) / Q.speed > 2.5) return;
        const two = play(pilot({ miss: (_, j) => j === i || j === i + 1 }));
        if (two.why || two.B.state !== 'caught') errors.push(`${what}, and the one after it: ${two.why || `the runner is ${two.B.state}: two mistakes close together should be the end`}`);
      });

      // ---- caught: flat, then everything put back
      if (!none.why && none.B.state === 'caught') {
        const B = none.B;
        if (!(B.t >= Q.flat)) errors.push(`${name}: caught, the runner lay flat ${B.t.toFixed(2)} s (${Q.flat})`);
        B.reset();
        if (B.state !== 'idle' || B.list.some((k) => k.gone || k.hit) || B.coins.some((c) => c.taken) || Math.abs(B.sb - B.start0()) > 1e-9) errors.push(`${name}: after being caught, not everything is put back`);
      }

      // ---- mashing the buttons: through or caught, never stuck
      let through = 0;
      for (let seed = 1; seed <= 40; seed++) {
        const rnd = mulberry32(seed * 7919), inp = { stickX: 0, stickY: 0, jumpPressed: false, duck: false };
        let hold = 0;
        const r = play(() => (dt) => {
          inp.jumpPressed = rnd() < dt * 2.5;
          if ((hold -= dt) <= 0) { hold = 0.1 + rnd() * 0.7; inp.stickX = rnd() * 2 - 1; inp.stickY = rnd() < 0.25 ? -1 : 0; inp.duck = rnd() < 0.15; }
          return inp;
        }, seed % 2 ? 60 : 37);
        if (r.why) errors.push(`${name}, a runner mashing the buttons (seed ${seed}): ${r.why}`);
        else if (r.B.state === 'done') through++;
        else if (r.B.state !== 'caught') errors.push(`${name}, a runner mashing the buttons (seed ${seed}): left ${r.B.state}`);
      }
      // ---- held to the digit
      const held = `${stats.metres.toFixed(2)} ${stats.seconds.toFixed(3)} ${stats.rows} ${stats.tightest.toFixed(3)} ${stats.lane.toFixed(2)} ${stats.coins}; ${times.map((x) => x.toFixed(3)).join(' ')}; ${greedy.B.tally}; ${closest.toFixed(3)}; ${through}`;
      if (HELD[name] && held !== HELD[name]) errors.push(`${name}: not what it was (${held}; it was ${HELD[name]}): a run that asks for no kind must play exactly as before`);
      if (errors.length === before) {
        const o = stats.obstacles, P = stats.plunge;
        notes.push(`${name}: ${stats.metres.toFixed(0)} m, ${stats.seconds.toFixed(0)} s at ${Q.speed} m/s${P ? ` (a plunge of ${P.metres.toFixed(0)} m in ${P.seconds.toFixed(1)} s, ${P.speed.toFixed(1)} m/s at its foot)` : ''}, ${o.log || 0} logs, ${o.gap || 0} gaps, ${o.bar || 0} bars and ${o.rock || 0} rocks in ${stats.rows} rows, never less than ${stats.tightest.toFixed(2)} s apart, the narrowest way past ${stats.lane.toFixed(1)} m; ${stats.coins} coins, all of them in one run; one mistake leaves the ${R.chaser || 'boulder'} ${closest.toFixed(2)} s behind at the least; ${through} of 40 runners mashing the buttons got through${HELD[name] ? '; as it was to the digit' : ''}`);
      }
    }
    return { errors, note: `${levels.length} run; the runner reacts ${ASHORE.chase.react} s late and finishes without a stumble at 30, 60 and 144 frames a second, is caught getting every third obstacle wrong, any two in a row, or doing nothing; ${notes.join('; ')}` };
  },
  // Tumbledown Key (ashore/tumbledown-layout.js): the level keeps its limits (its ladders, boulder, vines and run
  // by their own rules; the jungle and the gully out of reach from the beach); the test climber gets from the
  // beach to the idol by boulder, ladder and vine; the test runner takes the idol and is through the gate without
  // a stumble; the island is in the game's own world where the level expects it, with its ruin on dry ground
  // at sea; the idol's keepsake exists; and the score has its cue.
  async tumbledown() {
    const { ASHORE, SECRET_ISLANDS, TUMBLEDOWN } = await load('config.js');
    const { buildTumbledownLayout, validateTumbledown } = await load('ashore/tumbledown-layout.js');
    const { BoulderRun } = await load('ashore/run.js');
    const { runPilot } = await load('ashore/run-check.js');
    const { CharacterController } = await load('ashore/controller.js');
    const L = buildTumbledownLayout();
    const v = validateTumbledown(L, ASHORE);
    const errors = [...v.errors];
    // the climb
    const climber = await testClimber();
    const secs = climber(L, L.route, 'climb', errors, 2);
    const used = climber.stats;
    if (!errors.length && !(used.pushes === 1 && used.ladders === 4 && used.vines === 1)) errors.push(`the climber should push one boulder, climb four ladders and swing on one vine: ${used.pushes}, ${used.ladders}, ${used.vines}`);
    // the last node is beside the idol: take it, and run
    let ran = 0, tally = 0;
    if (!errors.length) {
      const end = L.route[L.route.length - 1], ctl = new CharacterController(L, ASHORE), B = new BoulderRun(L, ASHORE);
      ctl.teleport(end.x, end.y + 0.05, end.z, 0);
      if (!B.near(ctl) || !B.begin(ctl)) errors.push('where the climb ends, the idol is not within reach');
      else {
        const drive = runPilot(B, { coins: true });
        for (let t = 0; t < 120 && B.state !== 'done' && B.state !== 'caught'; t += 1 / 60) B.update(1 / 60, ctl, drive(1 / 60));
        if (B.state !== 'done' || B.hits || B.falls) errors.push(`the runner from the idol: ${B.state}, ${B.hits} stumbles, ${B.falls} falls`);
        ran = B.time; tally = B.tally;
        // …and is set down on the beach, a walk from the rowboat
        const p = ctl.pos;
        if (Math.hypot(p.x - L.exit.x, p.z - L.exit.z) > 40 || Math.abs(p.y - L.exit.y) > 2) errors.push(`the run ends ${Math.hypot(p.x - L.exit.x, p.z - L.exit.z).toFixed(0)} m from the rowboat`);
      }
    }
    // the way back for whoever doesn't run: offered at the lanterns past the gorge, to a place on the sand
    for (const id of L.fallBack.from) if (!L.checkpoints.some((c) => c.id === id)) errors.push(`fallBack: no lantern "${id}"`);
    // every pickup has an id of its own, and they start with t-
    const ids = [...L.coins, ...L.caches, ...L.chests, ...L.checkpoints, ...L.run.coins].map((c) => c.id);
    if (new Set(ids).size !== ids.length || ids.some((id) => !/^t-/.test(id))) errors.push('every pickup needs an id of its own that starts with t-');
    // the island: in the world by name, tropical, landable, an ordinary island otherwise; its ruin stands on dry ground
    const { world, islandHeight } = await realWorld();
    const I = world.islands.find((K) => K.name === SECRET_ISLANDS.tumbledown);
    if (!I) errors.push(`no island called ${SECRET_ISLANDS.tumbledown} in the world`);
    else {
      if (I.biome !== 'tropical' || I.port || I.landmark || I.isReef) errors.push(`${I.name} should be an ordinary tropical island (${I.biome}${I.port ? ', a port' : ''}${I.landmark ? ', a landmark' : ''})`);
      if (I.mark !== 'tumbledown' || !I.landmarkAt) errors.push(`${I.name} should carry its mark and where the ruin stands (world.js)`);
      else {
        for (let k = 0; k < 8; k++) {
          const a = (k / 8) * Math.PI * 2, h = islandHeight(I, I.landmarkAt.x + Math.cos(a) * TUMBLEDOWN.base * 0.71, I.landmarkAt.z + Math.sin(a) * TUMBLEDOWN.base * 0.71);
          if (h < 0.5) { errors.push(`at sea the ruin's foot is in the water (${h.toFixed(1)} m)`); break; }
        }
        const g = I.gateAt;
        if (!g || islandHeight(I, g.x, g.z) < 0.3 || islandHeight(I, g.x, g.z) > 3.5) errors.push('at sea the gate should stand on the beach');
      }
    }
    // the keepsake, and the score
    const { STYLES } = await load('cosmetics.js');
    const { IDOL } = await load('ashore/tumbledown-layout.js');
    if (!STYLES.some((s) => s.id === IDOL.cosmetic)) errors.push(`no cosmetic "${IDOL.cosmetic}" for the idol`);
    const { cueFor } = await load('music-cues.js');
    const { CUES } = await load('music/themes.js');
    const beach = cueFor({ ashore: true, biome: 'tropical', cue: L.cue, climb: 0 }), top = cueFor({ ashore: true, biome: 'tropical', cue: L.cue, climb: 1 });
    if (beach.cue !== 'tumbledown' || !CUES.tumbledown || beach.intensity !== 1 || top.intensity !== 3) errors.push(`the score ashore: ${beach.cue} at ${beach.intensity}, ${top.intensity} at the top (tumbledown, 1 then 3)`);
    const s = v.stats;
    return { errors, note: `${s.blocks} blocks, ${s.ladders} ladders (the tallest ${s.tallest} m), ${s.vines} vines (${s.window.toFixed(2)} s to let go), ${s.coins} coins; beach to idol in ${secs.toFixed(0)} s, then ${s.metres.toFixed(0)} m down the gully in ${ran.toFixed(0)} s with ${tally} of ${L.run.coins.length} coins` };
  },
  // Old Saltmarsh (ashore/saltmarsh-layout.js, Phase 13.3): the level keeps its limits (every hop, the vent's
  // throw, what crumbles, the lava's beds, the hill out of reach); the test climber gets from the strand to the
  // bell by the dock, the roofs, the stair, the stones, the columns and the vent, coming within reach of each of
  // the refugees' four spots in the quests' order, to the fifth roof, and down to the chest and back up; the chest
  // is a secret (from nowhere on the way up, at eye height or well above it, is there a clear line to it against
  // the level's colliders), and saves keep their record of it; the island in the game's own world is the
  // one the mountain woke on, volcanic and landed on with the tempered chain and not before, with its own line
  // until then; its level is picked by its name and is no plan's; nothing else is sent to fetch from it.
  async saltmarsh() {
    const { ASHORE, ERUPTION, REFITS, refitFor } = await load('config.js');
    const { buildSaltmarshLayout, validateSaltmarsh, chestSight, SALTMARSH_SPOTS } = await load('ashore/saltmarsh-layout.js');
    const { NAMES, AFTER } = await load('eruption-text.js');
    const L = buildSaltmarshLayout();
    const v = validateSaltmarsh(L, ASHORE);
    const errors = [...v.errors];
    const expect = (ok, msg) => { if (!ok) errors.push(msg); };
    // the climb, and the chest's roof
    const climber = await testClimber();
    const before = { ...climber.stats };
    const secs = climber(L, L.route, 'climb', errors, 2);
    const used = climber.stats;
    expect(errors.length || used.launches - before.launches === 1, `the climber should be thrown once, by the vent under the bell tower: ${used.launches - before.launches}`);
    const roof = climber(L, L.roofWay, 'roof', errors, 2);
    climber(L, L.leftWay, 'what was left behind', errors, 2);
    const chest = climber(L, L.chestWay, 'chest', errors, 2) + climber(L, L.chestBack, 'chest back', errors, 2);
    // the chest: hidden from the way up (validateSaltmarsh holds it at eye height; here, from a camera's height
    // over it too), off the way up, and its way down a stair nobody climbs to get to the bell
    const sight = chestSight(L, ASHORE), high = chestSight(L, { ...ASHORE, height: 4.5 });
    expect(sight.looks > 300 && !sight.seen.length, `the chest should be out of sight from all of the way up: seen from ${sight.seen.length} of ${sight.looks} places`);
    expect(!high.seen.length, `the chest should be out of sight 4.4 m over the way up too: seen from ${high.seen.length} places, the first at ${high.seen[0] && [high.seen[0].x, high.seen[0].y, high.seen[0].z].map((v) => v.toFixed(1)).join(', ')}`);
    expect(L.chestWay.slice(3).every((q) => !L.route.some((r) => r.piece && r.piece === q.piece)), 'the chest\'s way should leave the way up: no piece of it is on the route');
    expect(chestSight({ ...L, chests: [{ x: 27.6, y: 6.8, z: 35.2 }] }, ASHORE).seen.length > 0, 'the sight test should see the old chest on the fifth roof (it was in plain view)');
    // saves: the chest keeps its id, the coins that were there keep theirs, and anything new has an id of its own
    const ids = L.coins.map((c) => c.id), plain = ids.filter((id) => /^os-c\d+$/.test(id));
    expect(L.chests.length === 1 && L.chests[0].id === 'os-chest', 'Old Saltmarsh has one chest, os-chest');
    expect(plain.length === 58 && plain.every((id, i) => id === `os-c${i}`), `the coins from before the chest moved keep their ids, os-c0 to os-c57: ${plain.length}`);
    expect(['os-h0', 'os-h1'].every((id) => ids.includes(id)) && L.caches.some((c) => c.id === 'os-g5' && Math.abs(c.y - L.roofs[4].top) < 0.01), 'the hint\'s coins (os-h0, os-h1) and the fifth roof\'s gold (os-g5) have ids of their own');
    // each of the four spots is passed within reach of its item (ashore.js takes one within 1.1 m; the climber stops within 0.7 m of a node)
    expect(SALTMARSH_SPOTS.join() === 'seeds,charts,tools,bell' && SALTMARSH_SPOTS.every((k) => L.questSpots[k]), 'the four spots: seeds, charts, tools, bell');
    for (const k of SALTMARSH_SPOTS) {
      const sp = L.questSpots[k], node = L.route.find((q) => q.spot === k);
      expect(node && Math.hypot(node.x - sp.x, node.z - sp.z) + 0.7 < 1.1, `the climber doesn't come within reach of the ${k}`);
    }
    // a quest's item is put at the spot it names, and one without at the vault as before
    const ashoreSrc = source[join(SRC, 'ashore', 'ashore.js')];
    expect(/q\.spot \? L\.questSpots\?\.\[q\.spot\]/.test(ashoreSrc), 'ashore.js should put a quest\'s item at the spot it names (level.questSpots[q.spot])');
    expect(/\[NAMES\.old\]: buildSaltmarshLevel/.test(ashoreSrc), 'ashore.js should pick Old Saltmarsh\'s level by the island\'s name');
    expect(/I\.ashen \? 0 : levelVersion\(I\)/.test(ashoreSrc), 'Old Saltmarsh\'s record should not follow a plan\'s version (ashore.js, progress)');
    // the island, once the mountain has woken: volcanic, no port, no landmark, landable; and before, a port
    const { world } = await realWorld();
    const A = world.islands[ERUPTION.from];
    const canLand = new Function('I', 'ASHORE_BIOMES', `return (${ashoreSrc.match(/canLand\(I\) \{ return (.*?); \}/)?.[1] || 'null'});`);
    const { ASHORE_BIOMES } = await load('config.js');
    expect(A.port && !canLand(A, ASHORE_BIOMES), 'before the eruption Saltmarsh Harbor is a port, and nobody goes ashore on a port');
    world.applyEruption(true, NAMES);
    try {
      expect(A.name === NAMES.old && A.biome === 'volcanic' && A.ashen && !A.port && !A.landmark && !A.isReef, `after the eruption island ${ERUPTION.from} should be ${NAMES.old}: volcanic, no port, no landmark`);
      expect(canLand(A, ASHORE_BIOMES) === true, 'ashore.js canLand: Old Saltmarsh should be an island you can go ashore on');
      // the anchor: the tempered chain and not before, with its own line until then
      const { Refits } = await load('refits.js');
      const { REFIT } = await load('story-text.js');
      const need = refitFor('volcanic');
      expect(REFITS[need]?.label === 'Tempered chain', `volcanic islands are landed on with the tempered chain: ${REFITS[need]?.label}`);
      const other = world.islands.find((I) => I.biome === 'volcanic' && !I.ashen && !I.landmark && !I.port && !I.isReef);
      for (let tier = 0; tier < REFITS.length; tier++) {
        const refits = new Refits({ events: { on() {} }, state: { upgrades: { anchor: tier } }, story: { S: { flags: {} } }, world });
        const line = refits.cantLand(A);
        expect(tier >= need ? line === null : line === AFTER.tooHot, `with refit ${tier} Old Saltmarsh's shore says ${JSON.stringify(line)}`);
        if (other && tier < need) expect(refits.cantLand(other) === REFIT.cantLand.volcanic, 'another volcanic island keeps the line every volcanic island has');
      }
      expect(AFTER.tooHot === 'Still too hot to land. The shipwright may know a way.', 'the landing line is the plan\'s');
      // no plan's, no flower, and nobody else's errand
      const { RELEVELED, PLANS } = await load('ashore/plans.js');
      expect(!(NAMES.old in RELEVELED) && !Object.values(PLANS).some((P) => /saltmarsh/i.test(P.name)), 'Old Saltmarsh is pinned: not in plans.js');
      expect(!readFileSync(join(ROOT, 'tools', 'level-baseline.json'), 'utf8').includes(NAMES.old), 'Old Saltmarsh is pinned: not in tools/level-baseline.json');
      const { flowerOf } = await load('ashore/flowers.js');
      expect(flowerOf(A) === null && !L.flower && !L.critters, 'nothing grows or lives on Old Saltmarsh: no flower, no crabs or gulls');
      expect(/!A\.canLandNow\(I\) \|\| I\.ashen/.test(source[join(SRC, 'quests.js')]) && /I\.landmark \|\| I\.ashen/.test(source[join(SRC, 'refits.js')]) && /!I\.landmark && !I\.ashen/.test(source[join(SRC, 'rival.js')]), 'ordinary retrieve quests, a refit\'s fitting and Sable\'s rematch on foot should all skip Old Saltmarsh');
    } finally { world.applyEruption(false, NAMES); }
    // the score: the volcanic theme, more of it the higher you climb
    const { cueFor } = await load('music-cues.js');
    const beach = cueFor({ ashore: true, biome: 'volcanic', cue: L.cue, climb: 0 }), top = cueFor({ ashore: true, biome: 'volcanic', cue: L.cue, climb: 1 });
    expect(beach.cue === 'volcanic' && beach.intensity === 1 && top.intensity === 3, `the score ashore: ${beach.cue} at ${beach.intensity}, ${top.intensity} at the top (volcanic, 1 then 3)`);
    // Sable remembers it, in the rival's words and the friend's
    const { AFTERMATH } = await load('rival-text.js');
    expect(AFTERMATH && ['rival', 'friend'].every((k) => Array.isArray(AFTERMATH[k]) && AFTERMATH[k].length >= 2 && AFTERMATH[k].every((t) => typeof t === 'string' && t.length > 10)), 'rival-text.js: AFTERMATH needs a rival set and a friend set');
    const s = v.stats;
    return { errors, note: `${s.blocks} blocks, ${s.pieces} pieces, ${s.coins} coins, ${s.crumbles} that crumble; strand to the bell in ${secs.toFixed(0)} s (${s.jumps} jumps, ${s.launches} throw), the fifth roof in ${roof.toFixed(0)} s, the chest and back in ${chest.toFixed(0)} s (out of sight from ${sight.looks} places, the nearest ${sight.nearest.toFixed(1)} m off); ${used.retries - before.retries} hops needed a second try` };
  },
  // The ridge walk's baked data (ashore/ridge-data.js, from tools/bake-ridge.mjs): the real PR1 as one
  // line from Pico do Areeiro to Pico Ruivo with no gaps, its two summits at their surveyed heights,
  // the ground under it and round it, the Stairway to Heaven long, straight and going down, the real
  // places in their order along it, and the credits its licences ask for. Then the level on it (Ridge 2),
  // and the walk's reward (Ridge 3): the report at Pico Ruivo, the barrete at the nest, and the secret holding
  // (no hat at the Tailor, no card in the log, no picture on the chart and no dome at sea before the report).
  async ridge() {
    const errors = [];
    const expect = (ok, what) => { if (!ok) errors.push(what); };
    const { RIDGE } = await load('ashore/ridge-data.js');
    const { ridgeGrid, dataGroundAt, routeAt, routeKind, stretch } = await load('ashore/ridge-layout.js');
    const { ASHORE } = await load('config.js');
    const text = source[join(SRC, 'ashore', 'ridge-data.js')], kb = Buffer.byteLength(text) / 1024;
    expect(kb < 80, `ridge-data.js is ${kb.toFixed(1)} KB (under 80)`);
    expect(/^\/\/ GENERATED by tools\/bake-ridge\.mjs/.test(text) && text.includes('© OpenStreetMap contributors, ODbL') && /Terrain Tiles/.test(text), 'ridge-data.js should open by saying it is generated, with its credits (OpenStreetMap, ODbL; Terrain Tiles)');
    expect(!/^import /m.test(text), 'ridge-data.js is data: it imports nothing');
    const readme = readFileSync(join(ROOT, 'README.md'), 'utf8');
    expect(/OpenStreetMap/.test(readme) && /ODbL/.test(readme) && /Terrain Tiles/.test(readme), 'README.md should credit OpenStreetMap and Terrain Tiles for the ridge walk');
    expect(/^tools\/ridge-raw\/$/m.test(readFileSync(join(ROOT, '.gitignore'), 'utf8')), ".gitignore should leave out the bake's downloads (tools/ridge-raw/)");

    // the path: one way from end to end, a point a metre, the two summits where the surveyors put them
    const R = RIDGE.route, last = R[R.length - 1];
    expect(R.length === RIDGE.length + 1 && R.length > 200, `the route has ${R.length} points for ${RIDGE.length} m of path (one a metre, and more than 200)`);
    let gap = 0, back = 0, steepest = 0;
    for (let n = 1; n < R.length; n++) {
      const a = R[n - 1], b = R[n], d = Math.hypot(b[0] - a[0], b[2] - a[2]);
      gap = Math.max(gap, d, 1 / Math.max(d, 1e-6) > 2 ? 9 : 0);
      if (b[3] < a[3]) back++;
      steepest = Math.max(steepest, Math.abs(Math.atan2(b[1] - a[1], d)));
    }
    expect(gap <= 1.5, `the route has a gap of ${gap.toFixed(2)} m, or points bunched up (a point every metre: none over 1.5 m or under 0.5)`);
    expect(!back && R[0][3] === 0 && Math.abs(last[3] - RIDGE.realLength) <= 1, 'the route should run one way along the real path, from its first metre to its last');
    expect(RIDGE.realLength > 4500 && RIDGE.realLength < 7500, `the real path is ${RIDGE.realLength} m long (the PR1 is 5 to 7 km)`);
    expect(Math.abs(R[0][4] - 1818) <= 15 && Math.abs(last[4] - 1862) <= 15, `the route starts at ${R[0][4]} m and ends at ${last[4]} m (Pico do Areeiro is 1,818 m and Pico Ruivo 1,862 m: within 15 m)`);
    expect(Math.abs(last[1] - (last[4] - RIDGE.base) / RIDGE.up) < 0.1, `Pico Ruivo stands at ${last[1]} m in the level (its real height at 1:${RIDGE.up}: ${((last[4] - RIDGE.base) / RIDGE.up).toFixed(1)})`);
    expect(R[0][2] > last[2] + 100 && Math.abs(R[0][0] - last[0]) < 40, 'the walk should run north: Pico do Areeiro at the south end, Pico Ruivo at the north');
    expect(steepest < 1.2, `the path is ${(steepest * 57.3).toFixed(0)}° at its steepest (stairs are built on it: under 69°)`);

    // the ground: all of it there, the path well inside it and lying on it
    const G = ridgeGrid();
    expect(G.y.length === G.nx * G.nz && G.y.every(Number.isFinite), 'the grid of heights should decode to nx × nz numbers');
    let edge = Infinity, off = 0, offAt = 0;
    for (let n = 0; n < R.length; n++) {
      const [x, y, z] = R[n];
      edge = Math.min(edge, x - G.x0, G.x1 - x, z - G.z0, G.z1 - z);
      const d = Math.abs(dataGroundAt(x, z) - y);
      if (routeKind(n) !== 'tunnel' && d > off) { off = d; offAt = n; }
    }
    expect(edge >= 20, `the path comes within ${edge.toFixed(0)} m of the grid's edge (20 m of ground round it, at least)`);
    expect(off < 2.5, `the ground is ${off.toFixed(1)} m from the path ${offAt} m along (the path lies on the ground: within 2.5 m, which the level's bench takes up)`);
    const over = (t) => Math.max(...Array.from({ length: t[1] - t[0] + 1 }, (_, k) => dataGroundAt(R[t[0] + k][0], R[t[0] + k][2]) - R[t[0] + k][1]));
    expect(RIDGE.tunnels.length >= 3 && RIDGE.tunnels.every((t, k) => t[0] < t[1] && t[1] <= RIDGE.length && (!k || t[0] >= RIDGE.tunnels[k - 1][1])), 'the tunnels should be on the path, in order (the PR1 has five)');
    // (the 30 m data hardly knows there is rock over a tunnel: the level builds it. It is only reported here)
    const cover = Math.max(...RIDGE.tunnels.map(over));
    expect(RIDGE.stairs.every((f, k) => f[0] < f[1] && f[1] <= RIDGE.length && (!k || f[0] >= RIDGE.stairs[k - 1][1])), 'the flights of stairs should be on the path, in order');

    // the stretches, and the Stairway to Heaven above all: long, straight, going down, the crest falling away on both sides
    for (const S of RIDGE.stretches) expect(S.from < S.to && S.to <= RIDGE.length && S.along <= RIDGE.across && S.real > 0, `stretch ${S.id} should be a piece of the path drawn larger than the map`);
    const star = stretch('stairway');
    let stairNote = 'no Stairway to Heaven';
    if (!star) errors.push('the data has no stretch called "stairway" (the Stairway to Heaven)');
    else {
      const len = star.to - star.from, top = routeAt(star.from), foot = routeAt(star.to);
      const heading = (n) => Math.atan2(R[n + 3][0] - R[n][0], R[n + 3][2] - R[n][2]);
      let turn = Math.abs(heading(star.from + 1) - heading(star.to - 4));
      if (turn > Math.PI) turn = Math.PI * 2 - turn;
      expect(len >= 30, `the Stairway to Heaven is ${len} m long (at least 30)`);
      expect(top.y - foot.y >= 6, `the Stairway to Heaven drops ${(top.y - foot.y).toFixed(1)} m from the Pico do Areeiro end (down, by at least 6 m: room for 60 steps)`);
      expect((top.y - foot.y) / 60 <= ASHORE.stepUp, 'sixty steps down the Stairway to Heaven would each be higher than you can walk up');
      expect(turn <= 20 / 57.3, `the Stairway to Heaven turns ${(turn * 57.3).toFixed(0)}° from end to end (20° at most)`);
      expect(Array.from({ length: len }, (_, k) => routeKind(star.from + k)).filter((k) => k === 'stairs').length >= len * 0.9, 'the Stairway to Heaven should be stairs on the real path too');
      // (the 30 m data rounds the knife edge off: the level cuts it sheer. Here it only has to fall away on both sides)
      let crest = 0;
      for (let n = star.from; n <= star.to; n++) {
        const p = routeAt(n), a = routeAt(n - 1), b = routeAt(n + 1), l = Math.hypot(b.x - a.x, b.z - a.z), sx = -(b.z - a.z) / l, sz = (b.x - a.x) / l;
        if ([-1, 1].every((side) => dataGroundAt(p.x + sx * side * 8, p.z + sz * side * 8) < p.y - 2)) crest++;
      }
      expect(crest >= (len + 1) * 0.8, `the ground falls away on both sides along only ${Math.round((crest / (len + 1)) * 100)}% of the Stairway to Heaven (80%)`);
      stairNote = `the Stairway to Heaven ${len} m dropping ${(top.y - foot.y).toFixed(1)} m and turning ${(turn * 57.3).toFixed(0)}°`;
    }

    // the real places, in the order you come to them
    const P = RIDGE.places, order = ['areeiro', 'nest', 'rija', 'gato', 'torres', 'saddle', 'abrigo', 'ruivo'];
    for (const key of [...order, 'dome']) {
      const Q = P[key];
      if (!Q) { errors.push(`the data has no place "${key}"`); continue; }
      expect(Q.x > G.x0 && Q.x < G.x1 && Q.z > G.z0 && Q.z < G.z1 && Q.at >= 0 && Q.at <= RIDGE.length, `${Q.name} should stand on the grid, beside the path`);
    }
    if (order.every((key) => P[key])) {
      expect(order.every((key, k) => !k || P[key].at > P[order[k - 1]].at), `the places come in the wrong order along the path: ${order.map((key) => `${key} ${P[key].at}`).join(', ')}`);
      expect(P.areeiro.at <= 3 && P.areeiro.off <= 3 && P.ruivo.at >= RIDGE.length - 3 && P.ruivo.off <= 3, 'the path should start on Pico do Areeiro and end on Pico Ruivo');
      expect(P.dome.off <= 6 && P.dome.at <= 6, "the radar dome should stand by the path's start, on Pico do Areeiro");
      if (star) expect(P.nest.at < star.from && P.rija.at >= star.to - 2, 'the Stairway to Heaven should run from after the Ninho da Manta to Pedra Rija');
    }

    // the level on it (ridge-layout.js): its limits, and a test climber from the beach to Pico Ruivo
    const { buildRidgeLayout } = await load('ashore/ridge-layout.js');
    const { validateRidge } = await load('ashore/ridge-validate.js');
    const { LINES } = await load('story-text.js');
    const L = buildRidgeLayout(), v = validateRidge(L), st = v.stats;
    errors.push(...v.errors);
    for (const sp of L.spots.looks) if (!LINES[`ridge${sp.text[0].toUpperCase()}${sp.text.slice(1)}`]) errors.push(`story: no line for the ${sp.id} spot (LINES.ridge${sp.text[0].toUpperCase()}${sp.text.slice(1)})`);
    const climber = await testClimber();
    const was = { ...climber.stats };
    const walked = climber(L, L.route, 'the walk', errors, 2);
    const jumps = climber.stats.jumps - was.jumps;
    expect(jumps <= 3, `the climber jumped ${jumps} times between the beach and Pico Ruivo (a walk: at most 3)`);
    climber(L, L.nestWay, 'the spur to the nest', errors, 2);
    climber(L, L.scramble, 'the scramble', errors, 2);
    climber(L, [...L.scramble].reverse(), 'the scramble, back up', errors, 2);
    climber(L, [...L.nestWay].reverse(), 'the spur, back', errors, 2);
    // stairs met at a slant: every step up the path and the zigzag, either way, walked into from 35° off square to
    // either side with the real controller, is climbed in stride (controller.js tryStepUp). Before Ridge 4 a third of
    // them stopped you until you turned square to the riser
    const { CharacterController } = await load('ashore/controller.js');
    const stairs = slantedSteps(L, ASHORE, CharacterController);
    expect(stairs.stuck.length <= stairs.tried * 0.002, `${stairs.stuck.length} of ${stairs.tried} steps met at 35° stop the walker (at most 0.2%): ${stairs.stuck.slice(0, 4).join('; ')}`);
    const traps = walkedOff(L, ASHORE, CharacterController);
    expect(!traps.stuck.length, `walking off the path leaves you somewhere you can't get out of (pushing and jumping every way): ${traps.stuck.slice(0, 4).join('; ')}`);
    // the end of the walk: Pico Ruivo starts the report, and the chest at the nest holds the barrete
    const Rp = L.report, end = L.route[L.route.length - 1];
    expect(Rp?.kind === 'ridge' && Math.hypot(end.x - Rp.x, end.z - Rp.z) < Rp.r && Math.abs(end.y - Rp.y) < 1.5, "the walk's end should be on Pico Ruivo's report spot (level.report)");
    expect(Rp && Math.hypot(Rp.from.x - Rp.x, Rp.from.z - Rp.z) > Rp.r + 0.5 && L.pavingWithin(Rp.from.x, Rp.from.z, 1), "the report spot's `from` should be on the path, a step short of it (debug.ridge('ruivo') stands you there)");
    expect(L.chests.length === 1 && L.chests[0].cosmetic === 'hat:barrete' && Math.hypot(L.chests[0].x - L.nest.cx, L.chests[0].z - L.nest.cz) < 2, 'the chest at the Ninho da Manta should hold the barrete');

    // the secret holds: before the walk is reported, no barrete in the wardrobe, no card in the log, no picture on
    // the chart and no dome at sea; afterwards all of them. (ui/landmarks.js and sea-ridge.js both ask `revealed`.)
    const { STYLES, listed, owns } = await load('cosmetics.js');
    const { LOG, HEARS, logKinds, revealed } = await load('sightings.js');
    const { REPORTS, SIGHTINGS } = await load('story-text.js');
    const hat = STYLES.find((x) => x.id === 'hat:barrete');
    expect(hat?.secret && hat.source === 'found:ridge', 'the barrete should be a secret style, found on the ridge');
    if (hat) expect(!listed([], hat) && !owns([], 'hat', 'barrete') && listed(['hat:barrete'], hat), 'the barrete should be listed only once you own it');
    expect(STYLES.filter((x) => x.secret).every((x) => x.source.startsWith('found:')), 'only a found style can be a secret');
    const none = logKinds({}), told = logKinds({ ridge: { state: 'done' } });
    expect(!none.includes('ridge') && !logKinds({ ridge: { state: 'active' } }).includes('ridge') && told.includes('ridge') && told.length === LOG.length, 'the log should show the ridge only once its report is handed in');
    expect(!revealed({}, 'ridge') && revealed({ ridge: { state: 'done' } }, 'ridge') && revealed({}, 'whale'), "the chart and the dome ask `revealed`: it should hold the ridge back until it's told, and nothing else");
    expect(HEARS.ridge === 'chart' && SIGHTINGS.ridge?.once && SIGHTINGS.ridge.count && SIGHTINGS.ridge.first, 'the ridge needs a cartographer to hear it and the words for its card');
    for (const key of ['banner', 'bannerSub', 'again', 'added', 'title', 'text', 'label', 'status', 'eyebrow', 'done', 'pageName', 'page', 'gold']) expect(REPORTS.ridge?.[key], `REPORTS.ridge.${key} is missing`);
    expect(/^\s*ridge: \{ gold: 200 \}/m.test(readFileSync(join(SRC, 'reports.js'), 'utf8')), 'the ridge report should pay 200 gold (KINDS in reports.js)');
    const { world, islandHeight } = await realWorld();
    const { SECRET_ISLANDS } = await load('config.js');
    const I = world.islands.find((K) => K.name === SECRET_ISLANDS.ridge);
    if (!I) errors.push(`no island called ${SECRET_ISLANDS.ridge}`);
    else {
      expect(I.secret === 'ridge' && !I.landmark && world.islands.filter((K) => K.secret).length === 1, `${I.name} should carry the ridge's secret, and no landmark (nothing else should)`);
      let top = -Infinity;
      for (let x = -I.r * 1.2; x <= I.r * 1.2; x += 3) for (let z = -I.r * 1.2; z <= I.r * 1.2; z += 3) top = Math.max(top, islandHeight(I, I.x + x, I.z + z));
      const P = I.landmarkAt, h = P ? islandHeight(I, P.x, P.z) : -1;
      expect(P && h > top - 2, `the dome and the chart's picture should stand on ${I.name}'s peak (${h.toFixed(1)} m, the peak is ${top.toFixed(1)} m)`);
      const port = [...world.ports].sort((a, b) => Math.hypot(a.dock.x - I.x, a.dock.z - I.z) - Math.hypot(b.dock.x - I.x, b.dock.z - I.z))[0];
      expect(port === world.home, `the report should go to the cartographer at Port Haven, not ${port.name}`);
    }

    const levelNote = `the level: ${st.treads} slabs, ${st.railMetres.toFixed(0)} m of railing along the path in ${st.runs} runs, ${st.under} m of path under the cloud (${st.deepest.toFixed(1)} m at its deepest), ${st.colliders} colliders, ${st.coins} coins; ${Math.round(st.length)} m from the beach (${Math.round(st.zig)} of zigzag), walked in ${walked.toFixed(0)} s with ${jumps} jumps; ${stairs.tried} steps walked into at 35°, ${stairs.stuck.length} stop you; ${traps.walks} walks off the path, ${traps.stuck.length} left stuck; the Stairway ${st.steps} steps, sheer along ${Math.round(st.sheer * 100)}%`;
    return { errors, note: `${levelNote}; ${RIDGE.length} m of path for ${(RIDGE.realLength / 1000).toFixed(1)} km (${Math.round(RIDGE.length / ASHORE.walk)} s at a walk), ${RIDGE.stairs.length} flights of stairs, ${RIDGE.tunnels.length} tunnels; ${stairNote}; ground ${G.nx} × ${G.nz} within ${off.toFixed(1)} m of the path, ${cover.toFixed(1)} m of it over a tunnel at most; ${kb.toFixed(0)} KB` };
  },
  // The fight with the Yeti (Phase 20; ashore/yeti-layout.js, yeti-rules.js, yeti-pilot.js), on paper: the
  // plateau's limits and the ropes' heights (a hop where the inner ring crosses one, nothing to hop on the outer);
  // from every spot on the plateau a way out of every throw (where you are, where you'll be, a fan, a roller) for
  // a runner reacting late; every knock-back landing on plain snow; the test runner freeing him at 30, 60 and 144
  // frames a second; one standing still knocked out; one untying without looking knocked out nine times in ten,
  // and still freeing him in the end; the knock-out, cover and the gentler go doing what they say.
  async yeti() {
    const errors = [];
    const { ASHORE, YETI, REFITS } = await load('config.js');
    const { buildYetiLayout, plateauLocal, ropeHeight, ropeBoxes } = await load('ashore/yeti-layout.js');
    const { YetiFight, hitRadius, shotsFor, rollerFor, rollerStops, knockDir, coverOf } = await load('ashore/yeti-rules.js');
    const { yetiPilot, ropesAcross } = await load('ashore/yeti-pilot.js');
    const { CharacterController } = await load('ashore/controller.js');
    const { overlaps } = await load('ashore/collide.js');
    const level = buildYetiLayout(), T = level.yeti, lantern = T.lantern, Y = YETI, A = ASHORE, y0 = T.c.y, hitR = hitRadius(Y), L = {}, DT = 1 / 60;
    const all = T.ropes.map(() => true), allBoxes = T.ropes.flatMap((r) => ropeBoxes(T, r, A.stepUp));
    const solid = [T.yeti, ...T.stakes, ...T.rocks, T.lantern.post];
    const ctlAt = (x, z, vx = 0, vz = 0) => {
      const c = new CharacterController(level, A);
      c.teleport(x, y0 + 0.05, z, 0);
      c.vel.x = vx; c.vel.z = vz;
      return c;
    };
    const standable = (x, z) => { plateauLocal(T, x, z, L); return L.r < T.r - A.radius - 0.2 && !overlaps(level, { x, y: y0 + 0.02, z }, A.radius, A.height); };
    const spots = [];
    for (let x = -T.r; x <= T.r; x += 1) for (let z = -T.r; z <= T.r; z += 1) if (standable(T.c.x + x + 0.5, T.c.z + z + 0.5)) spots.push({ x: T.c.x + x + 0.5, z: T.c.z + z + 0.5 });
    const ring = spots.filter((s) => Math.hypot(s.x - T.lantern.x, s.z - T.lantern.z) > Y.fight.ring);

    // ---- the plateau and the ropes
    if (Math.abs(2 * T.r - 32) > 1e-9) errors.push(`the plateau is ${2 * T.r} m across (32)`);
    if (T.stakes.length !== 6 || T.stakes.some((s, i) => Math.abs(Math.hypot(s.x - T.c.x, s.z - T.c.z) - Y.stakes.at) > 1e-6 || (i && Math.abs(Math.cos(s.a - T.stakes[i - 1].a) - 0.5) > 1e-6))) errors.push('six stakes, 60° apart, all the same way out');
    if (Math.abs(level.groundAt(T.lantern.x, T.lantern.z) - y0) > 1e-6 || plateauLocal(T, T.lantern.x, T.lantern.z, L).r > T.r - 1) errors.push('the lantern is not on the plateau, by where the path comes up');
    const rim = [];
    for (let a = 0; a < Math.PI * 2; a += 0.05) {
      const s = Math.sin(a), c = Math.cos(a), top = Math.max(...[0.3, 0.6, 0.9].map((k) => level.groundAt(T.c.x + s * (T.r + k * Y.plateau.bankW), T.c.z + c * (T.r + k * Y.plateau.bankW))));
      if (Math.abs(Math.atan2(Math.sin(a - T.turn), Math.cos(a - T.turn))) > 0.3) rim.push(top - y0);
    }
    if (Math.min(...rim) < Y.plateau.bank - 0.05) errors.push(`the bank round the rim is ${Math.min(...rim).toFixed(2)} m high in places (${Y.plateau.bank})`);
    if (!(level.groundAt(T.c.x + Math.sin(T.turn) * (T.r + 4), T.c.z + Math.cos(T.turn) * (T.r + 4)) < y0 - 0.5)) errors.push('the path does not go down out of the gap');
    for (const k of T.knots) for (const s of k.spots) {
      if (Math.hypot(s.x - k.x, s.z - k.z) > Y.reach - 0.3) errors.push(`knot ${k.i}: where you kneel is out of reach of it`);
      if (!standable(s.x, s.z)) errors.push(`knot ${k.i}: where you kneel is not plain snow`);
    }
    const heights = [];
    for (const rope of T.ropes) {
      const top = ropeHeight(rope, T.ring.inner) + rope.thick / 2, end = Math.max(...ropeBoxes(T, rope, A.stepUp).map((b) => Math.hypot(b.c[0] - T.c.x, b.c[2] - T.c.z) + b.h[0]));
      heights.push(top);
      if (!(top > A.stepUp + 0.05 && top < A.design.jumpUp - 0.2)) errors.push(`rope ${rope.i}: ${top.toFixed(2)} m up where the inner ring crosses it (a hop: over ${A.stepUp}, well under ${A.design.jumpUp})`);
      if (end > T.ring.outer - A.radius - 0.5) errors.push(`rope ${rope.i}: it reaches ${end.toFixed(1)} m out, onto the outer ring (${T.ring.outer})`);
    }
    if (!(T.ring.outer > Y.stakes.at + 1 && T.ring.outer < T.r - 1.5)) errors.push(`the outer ring (${T.ring.outer} m) should run between the stakes and the bank`);
    /** Run round a ring of radius r from angle a0 for `secs`, hopping ropes if `hop`: how far round it got (radians). */
    const lap = (r, a0, secs, hop) => {
      const c = ctlAt(T.c.x + Math.sin(a0) * r, T.c.z + Math.cos(a0) * r);
      let a = a0, round = 0, off = 0;
      for (let t = 0; t < secs; t += DT) {
        const ahead = a + 0.25, tx = T.c.x + Math.sin(ahead) * r - c.pos.x, tz = T.c.z + Math.cos(ahead) * r - c.pos.z, d = Math.hypot(tx, tz);
        const next = ropesAcross(T, all, c.pos.x, c.pos.z, tx / d, tz / d, 2)[0];
        c.update(DT, { wishX: tx / d, wishZ: tz / d, run: true, jumpPressed: hop && c.grounded && next && next.s < 0.45 + c.speed * 0.13 && next.s > 0.3, jumpHeld: true });
        const na = Math.atan2(c.pos.x - T.c.x, c.pos.z - T.c.z);
        round += Math.atan2(Math.sin(na - a), Math.cos(na - a)); a = na;
        off = Math.max(off, Math.abs(Math.hypot(c.pos.x - T.c.x, c.pos.z - T.c.z) - r));
      }
      return { round, off };
    };
    const mid = Y.stakes.first + Math.PI / 6, walk = lap(T.ring.inner, mid, 2, false), hop = lap(T.ring.inner, mid, 12, true), outer = lap(T.ring.outer, mid, 14, false);
    if (walk.round > Math.PI / 6 + 0.05) errors.push('running round the inner ring without hopping gets past a rope');
    if (hop.round < Math.PI * 2) errors.push(`hopping round the inner ring gets ${(hop.round / Math.PI * 180).toFixed(0)}° round in 12 s, not all the way`);
    if (outer.round < Math.PI * 2 || outer.off > 0.8) errors.push(`running round the outer ring without a hop gets ${(outer.round / Math.PI * 180).toFixed(0)}° round in 14 s (${outer.off.toFixed(1)} m off it at most)`);

    // ---- a way out of every throw, from every spot: reacting `react` s after the ring shows, a runner gets clear
    const react = Y.react, dirs = Array.from({ length: 16 }, (_, k) => [Math.sin((k / 16) * Math.PI * 2), Math.cos((k / 16) * Math.PI * 2)]);
    /** From `from` (moving at (vx, vz)), the best clearance any way out leaves from shots landing in `T0` s, or from a roller. */
    const getOut = (from, vx, vz, shots, T0, roller) => {
      let best = -Infinity;
      const tries = [...dirs.map((d) => ({ d })), ...(roller ? [0.1, 0.14, 0.18, 0.22].map((j) => ({ jump: j })) : [])];
      const away = shots.length ? Math.atan2(from.x - shots[0].x, from.z - shots[0].z) : 0;
      tries.sort((a, b) => (a.d ? Math.abs(Math.cos(Math.atan2(a.d[0], a.d[1]) - away) - 1) : 3) - (b.d ? Math.abs(Math.cos(Math.atan2(b.d[0], b.d[1]) - away) - 1) : 3));
      for (const w of tries) {
        const c = ctlAt(from.x, from.z, vx, vz), sp = Math.hypot(vx, vz), R = roller && { ...roller };
        let margin = Infinity, hit = false;
        for (let t = 0; t < (R ? 3 : T0) - 1e-9 && !hit; t += DT) {
          const inp = { wishX: 0, wishZ: 0, run: true, jumpPressed: false, jumpHeld: true };
          if (t < react) { if (sp) { inp.wishX = vx / sp; inp.wishZ = vz / sp; } }
          else if (w.d) {
            inp.wishX = w.d[0]; inp.wishZ = w.d[1];
            const next = ropesAcross(T, all, c.pos.x, c.pos.z, w.d[0], w.d[1], 2)[0];
            inp.jumpPressed = c.grounded && !!next && next.s < 0.45 + c.speed * 0.13;
          } else inp.jumpPressed = c.grounded && R && (c.pos.x - R.x) * R.dx + (c.pos.z - R.z) * R.dz - R.r - Y.fight.body <= R.speed * w.jump;
          if (R) {
            R.x += R.dx * R.speed * DT; R.z += R.dz * R.speed * DT;
            if (rollerStops(T, R.x, R.z, R.r)) break;
            const d = Math.hypot(c.pos.x - R.x, c.pos.z - R.z) - R.r - Y.fight.body;
            if (c.pos.y - y0 < 2 * R.r - 0.1) { margin = Math.min(margin, d); hit ||= d < 0; }
          }
          c.update(DT, inp);
        }
        if (!R) margin = Math.min(...shots.filter((s) => !s.blocked).map((s) => Math.hypot(c.pos.x - s.x, c.pos.z - s.z) - hitR));
        plateauLocal(T, c.pos.x, c.pos.z, L);
        if (L.r > T.r || c.pos.y < y0 - 0.3) continue; // (not by leaving the plateau)
        best = Math.max(best, margin);
        if (margin > 0.6) break; // (room enough: the least of these is what's reported)
      }
      return best;
    };
    const worst = {}, cases = {};
    const note = (kind, m, s) => { cases[kind] = (cases[kind] || 0) + 1; if (!worst[kind] || m < worst[kind].m) worst[kind] = { m, s }; };
    for (const s of ring) {
      const stand = { x: s.x, z: s.z, vx: 0, vz: 0 }, radial = Math.atan2(s.x - T.c.x, s.z - T.c.z);
      note('where you are', getOut(s, 0, 0, shotsFor(T, 'here', stand, Y.flight), Y.flight), s);
      note('a fan', getOut(s, 0, 0, shotsFor(T, 'fan', stand, Y.flight), Y.flight), s);
      for (const a of [radial + Math.PI / 2, radial - Math.PI / 2, radial, radial + Math.PI]) {
        const vx = Math.sin(a) * A.run, vz = Math.cos(a) * A.run, you = { x: s.x, z: s.z, vx, vz };
        note("where you'll be", getOut(s, vx, vz, shotsFor(T, 'ahead', you, Y.flight), Y.flight), s);
        note("a fan where you'll be", getOut(s, vx, vz, shotsFor(T, 'fan', you, Y.flight), Y.flight), s);
      }
      if (Math.hypot(s.x - T.c.x, s.z - T.c.z) >= Y.roller.min && !coverOf(T, s.x, s.z)) note('a roller', getOut(s, 0, 0, [], 0, rollerFor(T, stand)), s);
    }
    for (const [kind, w] of Object.entries(worst)) if (!(w.m > 0)) errors.push(`${kind}: no way out from (${w.s.x.toFixed(1)}, ${w.s.z.toFixed(1)}) for a runner reacting ${react} s late (${w.m > -Infinity ? `${(-w.m).toFixed(2)} m short` : 'every way leaves the plateau'})`);
    const lane = Y.fan - 2 * hitR;
    if (lane < 2 * A.radius) errors.push(`a fan's snowballs are ${Y.fan} m apart: the gap between them is ${lane.toFixed(2)} m, narrower than an explorer (${2 * A.radius})`);

    // ---- every knock-back lands on plain snow: from every spot, a splash on every side, ropes taut and slack
    let knocks = 0, short = 0, far = 0;
    const bad = new Map();
    for (const taut of [true, false]) {
      level.movers = taut ? allBoxes : [];
      for (const s of spots) {
        for (let k = 0; k < 8; k++) {
          const a = (k / 8) * Math.PI * 2, d = knockDir(T, s.x, s.z, s.x + Math.sin(a) * 0.5, s.z + Math.cos(a) * 0.5, Y, A, T.ropes.map(() => taut));
          const c = ctlAt(s.x, s.z);
          c.knock(d.dx, d.dz, d.short ? Y.knock.push * 0.5 : Y.knock.push, Y.knock.hop, Y.knock.reel);
          const gap = () => Math.min(...solid.map((o) => Math.hypot(c.pos.x - o.x, c.pos.z - o.z) - o.r - A.radius)), was = gap();
          let near = Infinity;
          for (let t = 0; t < 1; t += DT) { c.update(DT, {}); for (const o of solid) near = Math.min(near, Math.hypot(c.pos.x - o.x, c.pos.z - o.z) - o.r - A.radius); }
          knocks++;
          if (d.short && Math.hypot(s.x - lantern.x, s.z - lantern.z) > Y.fight.ring) short++;
          const went = Math.hypot(c.pos.x - s.x, c.pos.z - s.z);
          if (taut === false) far = Math.max(far, went);
          plateauLocal(T, c.pos.x, c.pos.z, L);
          const why = L.r > T.r - 0.1 ? 'over the rim' : Math.abs(c.pos.y - y0) > 0.03 || !c.grounded ? `${(c.pos.y - y0).toFixed(2)} m off the snow` : near < Math.min(0.01, was - 0.02) ? 'into a stake, a rock, him or the post' : c.speed > 0.05 ? 'still sliding' : null;
          if (why && !bad.has(why)) bad.set(why, `a knock from (${s.x.toFixed(1)}, ${s.z.toFixed(1)}) ${taut ? 'with the ropes taut' : 'with no rope'}`);
        }
      }
    }
    level.movers = allBoxes;
    for (const [why, where] of bad) errors.push(`${where} lands you ${why}`);
    if (short) errors.push(`${short} knocks in the ring found no safe way to go and fell back to a short one towards him`);
    if (far > Y.knock.reach) errors.push(`a knock carries you ${far.toFixed(2)} m, further than YETI.knock.reach (${Y.knock.reach}) that knockDir keeps clear`);

    // ---- the fight, played
    /** A fight played from the lantern by `make(F, ctl)`'s input: what happened, and every knock checked as it lands. */
    const play = (make, { fps = 60, seed = 1, start = null, limit = 240, tries = 0, outs = 1, setup = null } = {}) => {
      const lv = buildYetiLayout(), F = new YetiFight(lv, { seed, tries }), c = new CharacterController(lv, A);
      c.teleport(start?.x ?? lantern.x, y0 + 0.2, start?.z ?? lantern.z, lantern.yaw);
      setup?.(F, c);
      const drive = make(F, c), dt = 1 / fps, r = { F, ctl: c, hits: 0, outs: 0, first: null, freed: null, t: 0, why: null, hitAt: [], log: [] };
      let landing = null;
      for (; r.t < limit; r.t += dt) {
        const ev = F.update(dt, c, drive(dt, F, c));
        c.update(dt, ev.input);
        if (ev.hit) { r.hits++; r.hitAt.push({ t: r.t }); landing = r.t; }
        if (landing != null && r.t - landing > 0.9) {
          landing = null;
          plateauLocal(T, c.pos.x, c.pos.z, L);
          if (F.state === 'fight' && (L.r > T.r - 0.1 || Math.abs(c.pos.y - y0) > 0.03)) r.why ||= `a hit at ${r.t.toFixed(1)} s left them ${L.r > T.r - 0.1 ? 'over the rim' : `${(c.pos.y - y0).toFixed(2)} m off the snow`}`;
        }
        if (ev.out) { r.outs++; r.first ??= r.t; if (r.outs >= outs && !ev.freed) { r.t += dt; break; } }
        if (ev.freed) { r.freed = ev.freed; break; }
      }
      r.log = F.log;
      return r;
    };
    const apart = (r, what) => {
      const L2 = r.log;
      for (let i = 0; i < L2.length; i++) for (let j = i + 1; j < L2.length && L2[j].t - L2[i].t < Y.apart; j++) {
        if (Math.hypot(L2[i].x - L2[j].x, L2[i].z - L2[j].z) < Y.splash) { errors.push(`${what}: two snowballs landed ${(L2[j].t - L2[i].t).toFixed(2)} s apart in the same place`); return; }
      }
    };
    const pilot = (opts) => (F, c) => yetiPilot(F, c, opts);
    const times = [];
    for (const fps of [30, 60, 144]) {
      const r = play(pilot({}), { fps }), what = `the test runner at ${fps} frames a second`;
      if (r.why) errors.push(`${what}: ${r.why}`);
      if (!r.freed) errors.push(`${what}: not freed in ${r.t.toFixed(0)} s (${r.hits} hits, ${r.outs} knock-outs)`);
      else if (r.hits > 2 || r.outs) errors.push(`${what}: freed him with ${r.hits} hits`);
      else times.push(`${r.t.toFixed(1)} s, ${r.hits} hit${r.hits === 1 ? '' : 's'}`);
      apart(r, what);
    }
    // ---- one standing still, in the open: knocked out; then by the lantern, three mittens and six knots, and nothing thrown till you're in
    const stand = { x: T.c.x + Math.sin(T.turn) * 8, z: T.c.z + Math.cos(T.turn) * 8 };
    const still = play(() => () => ({}), { start: stand });
    if (still.outs !== 1 || still.first > 3 * Y.stages[0].gap + Y.windUp + Y.flight + 0.5) errors.push(`one standing still: ${still.outs ? `knocked out after ${still.first.toFixed(1)} s` : 'never knocked out'}`);
    else {
      const { F, ctl } = still;
      let throws = 0;
      for (let t = 0; t < Y.out + 6; t += DT) { const ev = F.update(DT, ctl, {}); ctl.update(DT, ev.input); if (ev.wind || ev.threw) throws++; }
      if (Math.hypot(ctl.pos.x - lantern.x, ctl.pos.z - lantern.z) > 0.3 || F.mittens !== Y.hits || F.left !== 6 || F.tries !== 1 || F.state !== 'wait') errors.push(`knocked out: you come round ${Math.hypot(ctl.pos.x - lantern.x, ctl.pos.z - lantern.z).toFixed(1)} m from the lantern with ${F.mittens} mittens and ${F.left} knots (${F.state})`);
      if (throws) errors.push('knocked out: he throws at someone standing by the lantern');
      let first = null;
      for (let t = 0; t < 4 && first == null; t += DT) { const ev = F.update(DT, ctl, {}); ctl.update(DT, { wishX: -Math.sin(T.turn), wishZ: -Math.cos(T.turn) }); if (ev.wind) first = Math.hypot(ctl.pos.x - lantern.x, ctl.pos.z - lantern.z); }
      if (first == null || first < Y.fight.ring || first > Y.fight.ring + 2) errors.push(`he starts throwing ${first == null ? 'never' : `${first.toFixed(1)} m in from the lantern`} (${Y.fight.ring})`);
    }
    // ---- one untying as fast as it can without looking: knocked out nine times in ten, and free in the end all the same
    const mashers = [];
    for (let s = 1; s <= 10; s++) {
      const a = Y.stakes.first + (s / 10) * Math.PI * 2;
      const r = play(pilot({ masher: true }), { seed: s, fps: [30, 60, 144][s % 3], start: s > 3 ? { x: T.c.x + Math.sin(a) * 8, z: T.c.z + Math.cos(a) * 8 } : null, outs: 12, limit: 400 });
      mashers.push(r);
      if (r.why) errors.push(`a masher (${s}): ${r.why}`);
      apart(r, `a masher (${s})`);
    }
    const knocked = mashers.filter((r) => r.first != null).length, stuck = mashers.filter((r) => !r.freed);
    if (knocked < 9) errors.push(`one untying without looking is knocked out ${knocked} times in ten (at least nine)`);
    if (stuck.length) errors.push(`one untying without looking is still at it after ${stuck.map((r) => `${r.outs} knock-outs`).join(', ')}: nobody should be stuck`);
    // ---- behind a rock: his throws hit the rock, until he lobs one over
    const rock = T.rocks[0], ra = Math.atan2(rock.x - T.c.x, rock.z - T.c.z), behind = { x: rock.x + Math.sin(ra) * (rock.r + 0.9), z: rock.z + Math.cos(ra) * (rock.r + 0.9) };
    if (!coverOf(T, behind.x, behind.z)) errors.push('behind a rock is not cover');
    const hid = play(() => () => ({}), { start: behind });
    if (!hid.hitAt.length || hid.hitAt[0].t < Y.hide || !hid.log.some((l) => l.blocked)) errors.push(`behind a rock: ${hid.hitAt.length ? `hit after ${hid.hitAt[0].t.toFixed(1)} s` : 'never hit'}, ${hid.log.filter((l) => l.blocked).length} snowballs on the rock (a lob over it once you've hidden ${Y.hide} s)`);
    // ---- the gentler go: after two knock-outs slower; after four, what's untied stays untied
    const gentle = new YetiFight(buildYetiLayout(), { tries: Y.gentle.after });
    if (Math.abs(gentle.windUp - Y.windUp * Y.gentle.slow) > 1e-9 || Math.abs(gentle.flight - Y.flight * Y.gentle.slow) > 1e-9 || new YetiFight(buildYetiLayout(), { tries: Y.gentle.after - 1 }).slow !== 1) errors.push('after two knock-outs his wind-up and flight should be slower, and not before');
    const kept = play(() => () => ({}), { start: stand, tries: Y.gentle.keep - 1, setup: (F) => { F.knots[0].untied = F.knots[3].untied = true; F.ropes(); } });
    { const { F, ctl } = kept; for (let t = 0; t < Y.out + 0.5; t += DT) F.update(DT, ctl, {}); if (F.left !== 4 || F.level.movers.some((b) => b.rope === 0 || b.rope === 3)) errors.push(`after ${Y.gentle.keep} knock-outs the knots untied should stay untied (${F.left} left)`); }
    const reset = play(() => () => ({}), { start: stand, tries: Y.gentle.keep - 2, setup: (F) => { F.knots[0].untied = true; F.ropes(); } });
    { const { F, ctl } = reset; for (let t = 0; t < Y.out + 0.5; t += DT) F.update(DT, ctl, {}); if (F.left !== 6 || F.level.movers.filter((b) => b.rope != null).length !== allBoxes.length) errors.push(`before ${Y.gentle.keep} knock-outs every knot is tied again (${F.left} left)`); }

    // ---- the island (20.2): the climb within its limits, the test climber from the beach to the plateau's lantern and to the flower
    const { validateYeti, YETI_COAST, coastR, yetiToSea } = await load('ashore/yeti-layout.js');
    const v = validateYeti(level, A);
    errors.push(...v.errors);
    const climber = await testClimber(), climbed = climber(level, level.route, 'the climb', errors, 2), used = { ...climber.stats };
    if (!errors.length && !(used.ladders === 1 && used.gusts === 2)) errors.push(`the climber should climb one ladder and hop twice in a gust: ${used.ladders}, ${used.gusts}`);
    const flo = level.flower, way = flo.way.map(([x, z]) => ({ x, z, y: y0 }));
    const toFlower = climber(level, [...level.route.slice(0, flo.after + 1), ...way, { x: flo.x, y: flo.y, z: flo.z }], 'to the flower', errors, 2) - climbed;
    let metres = 0;
    for (let i = 1; i < level.route.length; i++) metres += Math.hypot(level.route[i].x - level.route[i - 1].x, level.route[i].z - level.route[i - 1].z);
    // ---- the island in the game's own world: the one the dice called YETI.was, renamed with no dice; cold, the plan's size, near
    // Frostharbor and far from any other level of its own; its coast where the level says; its level picked by name, at version 0
    const { SECRET_ISLANDS } = await load('config.js');
    const { formSdf } = await load('island-forms.js');
    const { flowerOf } = await load('ashore/flowers.js');
    const { levelVersion, meetLevel } = await load('ashore/plans.js');
    const { world } = await realWorld();
    const I = world.islands.find((K) => K.name === SECRET_ISLANDS.yeti), H = world.islands.find((K) => K.name === 'Frostharbor');
    let coastOff = 0, ownFar = Infinity;
    if (!I || world.islands.some((K) => K.name === Y.was)) errors.push(`the island the dice called ${Y.was} should be ${SECRET_ISLANDS.yeti}`);
    else {
      if (I.biome !== 'cold' || I.port || I.landmark || I.isReef || !I.yeti) errors.push(`${I.name} should be an ordinary cold island, with where its plateau is (world.js)`);
      if (!(I.r >= 60 && I.r <= 90)) errors.push(`${I.name} is ${I.r.toFixed(0)} m round (60 to 90)`);
      if (Math.hypot(I.x - H.x, I.z - H.z) > 1500) errors.push(`${I.name} is ${Math.hypot(I.x - H.x, I.z - H.z).toFixed(0)} m from Frostharbor (1.5 km at most)`);
      const own = world.islands.filter((K) => K !== I && (K.landmark || K.wreck || K.mountain || Object.values(SECRET_ISLANDS).includes(K.name)));
      ownFar = Math.min(...own.map((K) => Math.hypot(K.x - I.x, K.z - I.z)), Math.hypot(world.wreck.x - I.x, world.wreck.z - I.z));
      if (ownFar < 2000) errors.push(`${I.name} is ${ownFar.toFixed(0)} m from another island with a level of its own (2 km at least)`);
      YETI_COAST.forEach((d, k) => {
        const a = (k / YETI_COAST.length) * Math.PI * 2, out = yetiToSea(I, Math.sin(a) * d, Math.cos(a) * d), back = yetiToSea(I, Math.sin(a) * (d - 1.5), Math.cos(a) * (d - 1.5));
        coastOff = Math.max(coastOff, Math.abs(formSdf(I, out.x, out.z)));
        if (Math.abs(formSdf(I, out.x, out.z)) > 1.2 || formSdf(I, back.x, back.z) > 0) errors.push(`the level's coast at bearing ${a.toFixed(2)} is ${formSdf(I, out.x, out.z).toFixed(1)} m from the island's at sea`);
      });
      if (YETI_COAST.some((d, k) => Math.abs(coastR((k / YETI_COAST.length) * Math.PI * 2) - d) > 1e-9)) errors.push('coastR does not read YETI_COAST');
      if (flowerOf(I) !== 'poppy') errors.push(`${I.name} should grow the cold biome's poppy, not ${flowerOf(I)}`);
      if (levelVersion(I) !== 0) errors.push(`${I.name}'s level is no plan's: version 0, not ${levelVersion(I)}`);
      // an old save's record of Lark Rest, as a plan laid it out: still visited, its chest still found, its coins fresh
      const rec = meetLevel({ visited: true, coins: ['c1', 'c2'], caches: ['g0'], chest: true, lv: 3 }, levelVersion(I));
      if (!rec.visited || !rec.chest || rec.coins.length || rec.caches.length || rec.lv !== 0) errors.push(`an old save's record of ${Y.was}: ${JSON.stringify(rec)}`);
    }
    const ashoreSrc = source[join(SRC, 'ashore', 'ashore.js')];
    if (!/\[SECRET_ISLANDS\.yeti\]: buildYetiLevel/.test(ashoreSrc)) errors.push('ashore.js should pick buildYetiLevel by the island\'s name (SECRET_LEVELS)');

    // ---- 20.5, the game round the fight: where he sits once free; the rumour, the wail, the search circle, the freeing
    // and the hand-in on paper (yeti.js, with a stand-in for the game); every line used; the rewards
    let flow = '';
    {
      const r = T.rim;
      if (!r) errors.push('the plateau has no rim spot for him once he is free (YETI.rim)');
      else {
        const d = Math.hypot(r.x - T.c.x, r.z - T.c.z);
        if (d + T.yeti.r > T.r - 0.2) errors.push(`his spot on the rim is ${d.toFixed(1)} m out: he would sit in the bank (the plateau is ${T.r} m)`);
        for (const [what, c, room] of [...T.stakes.map((k) => ['a stake', k, 0.6]), ...T.rocks.map((k) => ['a rock', k, 0.6]), ['the lantern', T.lantern.post, 1.5], ['the flower', { ...level.flower, r: 0.3 }, 1.5], ['the path', { x: T.lantern.x, z: T.lantern.z, r: 0 }, 4]]) {
          const gap = Math.hypot(r.x - c.x, r.z - c.z) - (c.r || 0) - T.yeti.r;
          if (gap < room) errors.push(`his spot on the rim is ${gap.toFixed(2)} m from ${what} (wants ${room} m)`);
        }
        if (Math.abs(Math.atan2(Math.sin(r.yaw - Math.atan2(r.x - T.c.x, r.z - T.c.z)), Math.cos(r.yaw - Math.atan2(r.x - T.c.x, r.z - T.c.z)))) > 1e-6) errors.push('on the rim he should face out, away from the middle');
      }
      const { Yeti, PORT, FLAG } = await load('yeti.js');
      const { blankYeti: blank } = await load('ashore/yeti-rules.js');
      const { paintInfo, isEarned, keyOf } = await load('paints.js');
      const { SIGHTINGS } = await load('story-text.js');
      const { LOG } = await load('sightings.js');
      const { NEWS_LINES } = await load('home-text.js');
      const played = [], found = [];
      const state = { yeti: blank(), upgrades: { anchor: 3 }, banked: 0, stats: {}, paints: [], story: { flags: {} }, sightings: { seen: {} }, day: 5 };
      const game = {
        state, world, mode: 'sailing', boat: { pos: { x: 0, z: 0 } }, env: { night: 0 }, weather: { p: { fog: 0 } },
        events: { on() {}, emit() {} }, quests: { Q: { pinned: null }, version: 0, pin(id) { this.Q.pinned = id; } },
        audio: { play: (name, opts) => played.push([name, opts]) },
        ui: { toast() {}, refreshPort() {}, isStoryOpen: false, isFoundOpen: false, showFound: async (o) => { found.push(o); } },
        savePortState() {}, saveVoyage() {},
      };
      const Ye = new Yeti(game), other = world.ports.find((P) => P !== H);
      if (Ye.island !== I || Ye.port !== H || PORT !== H?.name) errors.push(`yeti.js should find ${I?.name} and ${PORT}`);
      if (Ye.offered(H)) errors.push('the rumour is on the board before the ice spikes are fitted');
      state.upgrades.anchor = REFITS.length - 1;
      if (!Ye.offered(H) || Ye.offered(other) || !Ye.card(H)) errors.push(`the rumour should be on ${PORT}'s board once the ice spikes are fitted, and nowhere else`);
      if (Ye.quests().length || Ye.portNote(other)) errors.push('before the rumour is taken there is nothing to track, and no talk of him anywhere but Frostharbor');
      // at sea, quest or no quest: by day and in clear weather nothing; at night in earshot a wail, nearer the louder
      const sail = (x, z, night, fog, secs = 30) => { played.length = 0; game.env.night = night; game.weather.p.fog = fog; game.boat.pos = { x, z }; for (let t = 0; t < secs; t += 0.1) Ye.update(0.1); return played.filter(([n]) => n === 'yeti-wail'); };
      const S = Y.sea, py = I.yeti;
      if (sail(py.x + S.hear * 0.5, py.z, 0, 0).length) errors.push('he wails at sea by day in clear weather');
      const close = sail(py.x + S.hear * 0.3, py.z, 1, 0), far = sail(py.x + S.hear * 0.9, py.z, 1, 0), fog = sail(py.x + S.hear * 0.5, py.z, 0, 1);
      if (!close.length || !far.length || !fog.length) errors.push('at night or in fog within earshot he should be heard at sea');
      else if (!(close[0][1].near > far[0][1].near && close[0][1].volume > far[0][1].volume)) errors.push('his wail should be nearer and louder the closer you sail');
      if (sail(py.x + S.hear + 50, py.z, 1, 1).length) errors.push(`he is heard further off than ${S.hear} m`);
      // taken: on the tracker, a search circle round the whole island (not the island itself), never stale
      Ye.take();
      const q = Ye.quests(), t = Ye.target();
      if (state.yeti.stage !== 'heard' || q.length !== 1 || q[0].id !== 'yeti' || q[0].type !== 'story' || game.quests.Q.pinned !== 'yeti') errors.push('taking the rumour should put it on the tracker, pinned');
      if (!t?.r || Math.hypot(t.x - I.x, t.z - I.z) + I.r > t.r || (Math.hypot(t.x - py.x, t.z - py.z) < 50)) errors.push('the search circle should hold the whole island, and not sit on it');
      if (Ye.offered(H)) errors.push('the rumour is still on the board once taken');
      // freed: kept with the fewest hits, his card in the log; and then the wailing stops
      Ye.freed(I, 2); Ye.freed(I, 3);
      if (state.yeti.stage !== 'freed' || state.yeti.best !== 2 || !state.sightings.seen.yeti) errors.push(`freed, the record should be freed with a best of 2 and his card in the log: ${JSON.stringify(state.yeti)}`);
      if (sail(py.x + 100, py.z, 1, 1).length) errors.push('he still wails at sea once he is free');
      const told = Ye.target();
      if (!told || Math.hypot(told.x - H.dock.x, told.z - H.dock.z) > 1 || told.r) errors.push('once he is free the tracker should point at Frostharbor');
      // told at Frostharbor (and only there): the gold, the flag (given with its card, so the yard needn't say it again), two cards
      await Ye.onDock(other);
      if (state.yeti.stage !== 'freed') errors.push('docking somewhere else should tell nobody');
      await Ye.onDock(H);
      if (state.yeti.stage !== 'told' || state.banked !== Y.gold || !state.paints.includes(FLAG) || found.length !== 2 || (state.stats.quests || 0) !== 1) errors.push(`told at Frostharbor: ${JSON.stringify({ stage: state.yeti.stage, banked: state.banked, paints: state.paints, cards: found.length })}`);
      await Ye.onDock(H);
      if (state.banked !== Y.gold || found.length !== 2) errors.push('he is told of twice');
      if (Ye.quests().length || Ye.portNote(H)?.text === undefined) errors.push('once told, nothing to track and the hunters telling your story');
      // an old save that freed him and never took the rumour is told all the same
      const s2 = { ...state, yeti: { stage: 'freed', tries: 0, best: 0 }, banked: 0, paints: [], stats: {} };
      game.state = s2;
      await Ye.onDock(H);
      if (s2.yeti.stage !== 'told' || s2.banked !== Y.gold) errors.push('freed without the rumour, docking at Frostharbor should still tell the old salt');
      game.state = state;
      flow = `told for ${Y.gold} gold and the flag; heard ${S.hear} m off at night or in fog`;
      // the rewards: the flag at the paint yard (earned once told), his card with its picture and its count, Grandma's line
      const flag = paintInfo(...FLAG.split(':'));
      if (!flag || flag.kind !== 'flag' || !flag.earn || keyOf(flag) !== FLAG) errors.push(`${FLAG} should be an earned flag at the paint yard`);
      else if (isEarned({ yeti: { stage: 'freed' } }, flag) || !isEarned({ yeti: { stage: 'told' } }, flag)) errors.push(`${FLAG} should be earned once he's told of, not before`);
      const card = SIGHTINGS.yeti;
      if (!LOG.includes('yeti') || !card?.name || !card.hint || !card.about || card.best?.length !== 3) errors.push('the Sightings tab should have his card: name, hint, about, and three ways to say how many splats');
      if (!/^\s*yeti: \(seen\) =>/m.test(source[join(SRC, 'ui', 'icons.js')])) errors.push('his Sightings card has no picture (SIGHTING_ART.yeti in ui/icons.js)');
      if (!NEWS_LINES['yeti:freed']?.did || !NEWS_LINES['yeti:freed'].says) errors.push('Grandma has nothing to say about the Yeti (yeti:freed)');
      // every line of yeti-text.js is used, by its group and key
      const words = await load('yeti-text.js'), rest = Object.entries(source).filter(([f]) => f.startsWith(SRC) && !f.endsWith('yeti-text.js')).map(([, t]) => t).join('\n');
      for (const [group, lines] of Object.entries(words)) for (const key of Object.keys(lines)) if (!rest.includes(`${group}.${key}`)) errors.push(`yeti-text.js: ${group}.${key} is never used`);
      // the island's game side is wired in: the play, and the score's moment
      if (!/this\.yeti = new YetiPlay\(this\)/.test(ashoreSrc) || !/yeti: this\.yeti\.musicMoment\(\)/.test(ashoreSrc)) errors.push('ashore.js should run YetiPlay and hand its moment to the score (musicPlace)');
    }

    const fmt = (k) => `${k} ${worst[k] ? worst[k].m.toFixed(2) : '?'} m`;
    const island = `${I?.name} (was ${Y.was}): ${I?.r.toFixed(0)} m round, ${Math.hypot(I.x - H.x, I.z - H.z).toFixed(0)} m from Frostharbor, ${(ownFar / 1000).toFixed(1)} km from any other level of its own, the coast within ${coastOff.toFixed(1)} m; the climb ${metres.toFixed(0)} m, ${v.stats.hops} hops (${v.stats.up.toFixed(2)} m up, ${v.stats.gap.toFixed(2)} m across at most), a ${v.stats.ladder} m ladder, ${v.stats.runs} runs at the cliffs; beach to the plateau's lantern in ${climbed.toFixed(0)} s (${used.jumps} jumps, ${used.waited.toFixed(1)} s waiting out the gust), then to the flower in ${toFlower.toFixed(0)} s`;
    // his look (20.3): the gallery shows him, the ropes, the snow and the poses in every light
    {
      const { SHEETS } = await load('gallery/sheets.js');
      const at = (name) => new Set((SHEETS[name]?.make({}).cells || []).filter((c) => c.q.show === 'yeti').map((c) => c.q.at));
      const all = at('yeti');
      for (const a of ['sit', 'scoop', 'throw', 'roll', 'roar', 'stand', 'wave', 'lope', 'ropes', 'knot', 'whip', 'slack', 'ball', 'fan', 'splash', 'forming', 'roller', 'burst', 'screen', 'kneel', 'hit', 'dazed', 'bonk']) if (!all.has(a)) errors.push(`the gallery's yeti sheet has no ${a}`);
      const lit = new Set((SHEETS['yeti-lights']?.make({}).cells || []).map((c) => c.q.light));
      for (const l of ['dawn', 'noon', 'sunset', 'night', 'overcast']) if (!lit.has(l)) errors.push(`the gallery's yeti-lights sheet has no ${l}`);
    }
    return { errors, note: `${island}; ${spots.length} spots on the plateau; the ropes ${Math.min(...heights).toFixed(2)} m up at the inner ring (a hop), none on the outer; a way out of every throw for a runner reacting ${react} s late, the least room to spare (of up to 0.6 m): ${Object.keys(worst).map(fmt).join(', ')} (${Object.values(cases).reduce((a, b) => a + b, 0)} throws); a fan leaves ${lane.toFixed(2)} m between its splashes; ${knocks} knocks all on plain snow, ${far.toFixed(2)} m at most; the test runner frees him in ${times.join('; ')} at 30, 60 and 144 frames a second; one standing still is knocked out in ${still.first?.toFixed(1)} s; ${knocked} of 10 untying without looking are knocked out, and all free him within ${Math.max(...mashers.map((r) => r.outs + 1))} tries; ${flow}` };
  },
  async dive(count = 150) {
    // Under the keel (23.1): the rules on paper; 23.2's test tank. The jellyfish's and the moray's bumps are 23.5's to hold to
    // clearGround; the save, the gear, the names and the jobs are `divesites`. The two made by hand (23.7), the drowned court and the lip
    // of the Deep, are held to all of it with the rest: one of each, placed after the others, nothing to take at the lip, and nowhere on
    // either to be stuck at the hose's edge or by walking off the cliff.
    const errors = [];
    const { DIVE, ASHORE } = await load('config.js');
    const { KINDS, LAID, ROUGH_ZONES, gearFor, tierFor, siteDepth, mayDive, surface, whyNot, placeSites, seedOf } = await load('dive-rules.js');
    const { DiveAir, dial, hoseFor, inBell } = await load('ashore/dive-air.js');
    const { layoutSite } = await load('ashore/dive-layout.js');
    const { divePilot } = await load('ashore/dive-pilot.js');
    const { CharacterController, jumpArc } = await load('ashore/controller.js');
    const { bandAt } = await load('sea-zones.js');
    const K = DIVE.kinds, S = DIVE.sites, G = DIVE.gear, D = DIVE.design, FPS = [30, 60, 144];

    // ---- the numbers: each tier deeper, further and longer than the last; every kind's depths on its tiers;
    // the diver's jump clears what a site asks of it
    for (let t = 1; t < G.length; t++) for (const k of ['depth', 'reach', 'air', 'cost']) if (!(G[t][k] > G[t - 1][k])) errors.push(`gear tier ${t}: its ${k} should be more than tier ${t - 1}'s`);
    if (!G[G.length - 1].lamp || G.slice(0, -1).some((g) => g.lamp)) errors.push('only the last tier of gear has the lamp');
    for (const k of KINDS) {
      const R = K[k], lo = tierFor(R.depth[0]), hi = tierFor(R.depth[1]);
      if (hi < 0 || hi > R.tier[1]) errors.push(`${k}: ${R.depth[1]} m needs tier ${hi}, not at most ${R.tier[1]}`);
      if (Math.max(lo, R.tier[0]) > R.tier[1]) errors.push(`${k}: tiers ${R.tier.join(' to ')} do not fit ${R.depth.join(' to ')} m`);
      if (G[R.tier[1]].depth < R.depth[1]) errors.push(`${k}: tier ${R.tier[1]}'s hose is ${G[R.tier[1]].depth} m, the site ${R.depth[1]} m deep`);
    }
    const arc = jumpArc(DIVE);
    if (arc.up < D.jumpUp + 0.3) errors.push(`under water a jump rises ${arc.up.toFixed(2)} m; DIVE.design.jumpUp is ${D.jumpUp}`);
    if (arc.air * DIVE.walk < D.gapWalk + 0.5 || arc.air * DIVE.run < D.gapRun + 0.5) errors.push(`under water a jump carries ${(arc.air * DIVE.walk).toFixed(2)} m walking, ${(arc.air * DIVE.run).toFixed(2)} running; design asks ${D.gapWalk} and ${D.gapRun}`);
    if (!(DIVE.walk < ASHORE.walk && DIVE.gravity < ASHORE.gravity)) errors.push('under water should be slower and floatier than ashore');

    // ---- when you may dive, and what coming up costs
    const site = { tier: 2 }, calm = { tier: 2, speed: 0, rough: 0, storm: false, dark: 0 };
    const may = [[calm, null], [{ ...calm, tier: 1 }, 'gear'], [{ ...calm, speed: DIVE.dive.speed }, 'speed'], [{ ...calm, storm: true }, 'rough'],
      [{ ...calm, rough: DIVE.dive.rough + 0.01 }, 'rough'], [{ ...calm, dark: 1 }, 'dark'], [{ ...calm, tier: 3, dark: 1 }, null]];
    for (const [now, why] of may) { const r = mayDive(site, now); if (r.ok !== !why || r.why !== why) errors.push(`mayDive(${JSON.stringify(now)}): ${JSON.stringify(r)}, not ${why || 'ok'}`); }
    const up = surface({ seen: true, coins: ['c1'], chest: false }, { coins: ['c1', 'c7'], gold: 40, items: ['pearl'], chest: true }, 'out');
    if (up.at !== 'helm' || up.gold !== 40 || up.items[0] !== 'pearl' || !up.record.chest || up.record.coins.join() !== 'c1,c7') errors.push(`coming up out of air: ${JSON.stringify(up)}`);

    // ---- the sites in the game's own world: placed with no dice and nothing moved
    const { world } = await realWorld();
    const snap = () => JSON.stringify([world.islands.map((I) => [I.id, I.name, I.x, I.z, I.r, I.biome, I.port]), world.reefs.map((R) => [R.id, R.x, R.z, R.r]), world.wreck && [world.wreck.x, world.wreck.z], world.islands.length]);
    if (/\.rng\b|mulberry32|Math\.random/.test(source[join(SRC, 'dive-rules.js')])) errors.push('dive-rules.js draws from the world\'s rng()');
    const before = snap(), sites = placeSites(world), again = placeSites(world);
    if (snap() !== before) errors.push('placing the sites changed the world');
    if (JSON.stringify(sites) !== JSON.stringify(again)) errors.push('placing the sites twice gives two lists');
    for (const k of LAID) { const n = sites.filter((s) => s.kind === k).length; if (n !== S.count[k]) errors.push(`${n} ${k} sites in the world, not ${S.count[k]}`); }
    const byHand = KINDS.filter((k) => !LAID.includes(k)), laidByRule = LAID.reduce((n, k) => n + S.count[k], 0);
    if (byHand.join() !== 'court,deep' || sites.slice(laidByRule).map((s) => s.id).join() !== 'court,deep') errors.push(`after the ${laidByRule} laid out by rule come the drowned court and the lip of the Deep, not ${sites.slice(laidByRule).map((s) => s.id).join(', ') || 'nothing'}`);
    if (sites.find((s) => s.kind === 'court')?.tier !== 2 || sites.find((s) => s.kind === 'deep')?.tier !== 3) errors.push('the drowned court is for the long hose, the lip of the Deep for the deep lamp');
    if (new Set(sites.map((s) => s.id)).size !== sites.length) errors.push('two sites share an id');
    let gap = Infinity, same = Infinity;
    for (const s of sites) {
      const why = whyNot(world, s.kind, s.x, s.z, s.depth, [...world.islands, ...world.reefs].find((F) => F.id === s.near) || s.near);
      if (why) errors.push(`${s.id}: may not be there (${why})`);
      const R = K[s.kind], d = siteDepth(s.kind, s.x, s.z);
      if (s.depth < R.depth[0] || s.depth > R.depth[1] || s.tier < R.tier[0] || s.tier > R.tier[1] || s.tier < tierFor(s.depth) || s.depth !== d.depth) errors.push(`${s.id}: ${s.depth} m on tier ${s.tier} (${R.depth.join('-')} m, tiers ${R.tier.join('-')})`);
      if (s.seed !== seedOf(s.id)) errors.push(`${s.id}: its seed is not its id's`);
      for (const o of sites) {
        if (o === s) continue;
        const m = Math.hypot(o.x - s.x, o.z - s.z);
        gap = Math.min(gap, m);
        if (o.kind === s.kind) same = Math.min(same, m);
        if (m < S.gap || (o.kind === s.kind && m < (R.apart || S.apart))) errors.push(`${s.id} and ${o.id} are ${m.toFixed(0)} m apart`);
      }
    }
    const first = sites[0], nearest = [...sites].sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z))[0];
    if (!first || first.kind !== 'reef' || bandAt(first.x, first.z) !== 'home' || first !== nearest || first.tier !== 1) errors.push(`the first site should be a reef garden in home waters, the nearest to Port Haven, on the first gear: ${first?.id}`);
    for (const z of ROUGH_ZONES) if (sites.filter((s) => s.kind === 'wreck' && s.near === z).length !== 1) errors.push(`one wreck should lie by the ${z}`);
    if (sites.some((s) => s.kind === 'ice' && s.near !== 'reach')) errors.push('ice sites lie only in the Reach');

    // ---- every site in the world laid out, within its hose, and walked on its tier's air by the test diver
    const inHose = (L) => {
      const h = L.hose, far = [];
      const pts = [...L.route, ...L.branches.flat(), ...L.coins, ...L.chests, ...(L.chest ? [L.chest] : []), ...L.bells];
      for (const p of pts) if (Math.hypot(p.x - L.line.x, p.z - L.line.z) > h.reach - DIVE.hose.edge + 1e-6 || p.y < -h.depth - 1e-6) far.push(p);
      return far;
    };
    let worldLeast = 1, worldTime = 0, outs = 0, spots = 0;
    for (const s of sites) {
      const L = layoutSite(s);
      if (!L.validation?.ok) { errors.push(`${s.id}: ${L.noRoom ? 'no room' : L.validation?.errors.slice(0, 3).join('; ')}`); continue; }
      if (L.hose.reach !== hoseFor(s.tier).reach || L.hose.depth !== hoseFor(s.tier).depth) errors.push(`${s.id}: its hose is not tier ${s.tier}'s`);
      if (inHose(L).length) errors.push(`${s.id}: ${inHose(L).length} things it needs lie past its hose`);
      for (const fps of FPS) {
        const r = divePilot(L, { tier: s.tier, fps, stop: DIVE.air.stop });
        if (!r.ok || r.out) errors.push(`${s.id} at ${fps} fps: ${r.out ? 'ran out of air' : r.errors.slice(0, 2).join('; ')}`);
        worldLeast = Math.min(worldLeast, r.least); worldTime = Math.max(worldTime, r.time);
      }
      // out of air from every fourth spot on the way: the dial runs out, the hose hauls you up, and every coin is kept
      for (let i = 1; i < L.route.length; i += 4) {
        const n = L.route[i];
        if (L.bells.some((b) => inBell(b, n.x, n.y + 0.05, n.z))) continue;
        const ctl = new CharacterController(L, DIVE), air = new DiveAir(L, DIVE, s.tier);
        ctl.teleport(n.x, n.y + 0.05, n.z, 0);
        air.air = 0.3;
        let out = 0, t = 0;
        for (; t < 1 && !air.out; t += 1 / 60) { if (air.update(1 / 60, ctl, {}).out) out++; ctl.update(1 / 60, {}); air.tether(ctl); }
        spots++;
        if (out !== 1 || !air.out || !air.update(1 / 60, ctl, {}).low) { errors.push(`${s.id}: out of air at route ${i} does not end the dive`); continue; }
        const r = surface({ coins: ['a'] }, { coins: ['b'], gold: 3 }, 'out');
        if (r.at !== 'helm' || r.record.coins.length !== 2) errors.push(`${s.id}: out of air at route ${i} loses coins`);
        outs++;
      }
    }

    // ---- the two made by hand: out to the hose's edge all round and back in, never stuck; off the cliff at the lip
    // of the Deep, walking, running and jumping, you are set back at a bell or the line, on your feet, never left falling
    let round = 0, fell = 0;
    for (const s of sites.filter((q) => K[q.kind].hand)) {
      const L = layoutSite(s), reach = L.hose.reach;
      if (!L.validation?.ok) continue;
      if (!!K[s.kind].bare !== !(L.chest || L.chests.length || L.coins.length)) errors.push(`${s.id}: ${K[s.kind].bare ? 'there should be nothing to take' : 'nothing to take'}`);
      const run = (x, z, stick, fps, secs) => {
        const ctl = new CharacterController(L, DIVE), air = new DiveAir(L, DIVE, s.tier), r = { ctl, back: 0, low: 0 };
        ctl.teleport(x, L.groundAt(x, z) + 0.05, z, 0);
        for (let i = 0; i < secs * fps; i++) {
          const inp = stick(ctl.pos, i / fps, r);
          air.update(1 / fps, ctl, inp); ctl.update(1 / fps, inp);
          if (air.tether(ctl).setBack) r.back++;
          r.low = Math.min(r.low, ctl.pos.y);
        }
        return r;
      };
      for (const fps of FPS) for (let k = 0; k < 24; k++) {
        const a = (k / 24) * Math.PI * 2, ux = Math.sin(a), uz = Math.cos(a), x = ux * (reach - 2), z = uz * (reach - 2);
        if (!Number.isFinite(L.groundAt(x, z)) || L.colliders.some((c) => (c.type === 'cyl' ? Math.hypot(x - c.x, z - c.z) < c.r + 1.5 : c.type === 'obox' && Math.hypot(x - c.c[0], z - c.c[2]) < Math.hypot(c.h[0], c.h[2]) + 1))) continue;
        let most = 0;
        const r = run(x, z, (p, t) => { most = Math.max(most, Math.hypot(p.x, p.z)); return { wishX: t < 2 ? ux : -ux, wishZ: t < 2 ? uz : -uz }; }, fps, 5), left = Math.hypot(r.ctl.pos.x, r.ctl.pos.z);
        round++;
        if (most > reach + 1e-6 || (!r.back && left > most - 2) || !r.ctl.grounded) errors.push(`${s.id} at ${fps} fps: at the hose's edge on bearing ${Math.round((a * 180) / Math.PI)}: out ${most.toFixed(1)} m of ${reach}, back in to ${left.toFixed(1)}`);
      }
      if (!L.deep) continue;
      for (const fps of FPS) for (const x of [-30, -12, -5, -2, 0, 2, 5, 12, 30]) for (const how of ['walk', 'run', 'jump', 'float']) {
        const z = L.deep.lipAt(x) - 1.5;
        if (L.colliders.some((c) => c.type === 'cyl' && Math.hypot(x - c.x, z - c.z) < c.r + 0.6)) continue;
        // (the stick held out over the edge until the hose has you back, then let go; long enough to sink all the way holding jump)
        const r = run(x, z, (p, t, q) => (q.back ? {} : { wishX: 0, wishZ: 1, run: how !== 'walk', jumpPressed: how !== 'walk' && how !== 'run' && Math.abs(t - 0.3) < 0.5 / fps, jumpHeld: how === 'float' }), fps, 14), p = r.ctl.pos;
        fell++;
        const safe = [L.line, ...L.bells].some((b) => Math.hypot(p.x - b.x, p.z - b.z) < 2);
        if (Math.hypot(x, z) < reach - 4 && r.back !== 1) errors.push(`${s.id} at ${fps} fps: off the edge at x ${x} (${how}) you are set back ${r.back} times`);
        if (!r.ctl.grounded || !Number.isFinite(p.y) || (r.back && !safe) || r.low < -L.hose.depth - DIVE.hose.under - 1) errors.push(`${s.id} at ${fps} fps: off the edge at x ${x} (${how}) you are left at ${p.x.toFixed(1)}, ${p.y.toFixed(1)}, ${p.z.toFixed(1)}${r.ctl.grounded ? '' : ', falling'}`);
      }
    }

    // ---- the hose on a plain sea bed: walking out is stopped at its reach, along its edge and back in walk on;
    // below its depth sets you back; holding jump while falling sinks slowly; the dial
    const floor = -8, plain = { colliders: [], groundAt: () => floor, waterY: -Infinity, line: { x: 0, y: floor, z: 0 }, spawn: { x: 0, y: floor, z: 0 }, bells: [] };
    let edge = '', tells = 0, taut = 0;
    for (const tier of [1, 2, 3]) {
      const h = hoseFor(tier), ctl = new CharacterController(plain, DIVE), air = new DiveAir(plain, DIVE, tier);
      ctl.teleport(0, floor + 0.05, h.reach - 3, 0);
      const step = (wish, secs) => { for (let t = 0; t < secs; t += 1 / 60) { air.update(1 / 60, ctl, {}); ctl.update(1 / 60, wish); const e = air.tether(ctl); if (e.tell) tells++; if (e.taut) taut++; } };
      step({ wishX: 0, wishZ: 1, run: true }, 3);
      const r0 = Math.hypot(ctl.pos.x, ctl.pos.z);
      if (r0 > h.reach + 1e-6 || r0 < h.reach - 0.2) errors.push(`tier ${tier}: walking out stops ${r0.toFixed(2)} m out (reach ${h.reach})`);
      const x0 = ctl.pos.x;
      step({ wishX: 1, wishZ: 0 }, 2);
      if (Math.abs(ctl.pos.x - x0) < 3) errors.push(`tier ${tier}: stuck walking along the hose's edge (${(ctl.pos.x - x0).toFixed(2)} m)`);
      const r1 = Math.hypot(ctl.pos.x, ctl.pos.z);
      step({ wishX: -ctl.pos.x / r1, wishZ: -ctl.pos.z / r1 }, 1);
      if (r1 - Math.hypot(ctl.pos.x, ctl.pos.z) < 1.5) errors.push(`tier ${tier}: stuck at the hose's edge walking back in`);
      edge += `${tier}: ${r0.toFixed(2)} of ${h.reach} m; `;
      ctl.teleport(5, floor + 0.05, 5, 0);
      ctl.pos.y = -h.depth - DIVE.hose.under - 0.5;
      if (!air.tether(ctl).setBack || Math.hypot(ctl.pos.x, ctl.pos.z) > 0.1) errors.push(`tier ${tier}: below the hose's depth you are not set back`);
      ctl.teleport(0, floor + 6, 0, 0);
      let fall = 0;
      for (let t = 0; t < 1.5; t += 1 / 60) { air.update(1 / 60, ctl, { jumpHeld: true }); ctl.update(1 / 60, { jumpHeld: true }); fall = Math.min(fall, ctl.vel.y); }
      if (fall < -DIVE.maxFall * DIVE.sink - 0.2) errors.push(`tier ${tier}: holding jump falls at ${(-fall).toFixed(2)} m/s`);
    }
    if (tells !== 3 || !taut) errors.push(`the hose's edge is told ${tells} times over three dives (once each)`);
    if (!dial(G[1].air * DIVE.air.low * 0.9, G[1].air).low || dial(G[1].air * 0.5, G[1].air).low) errors.push('the dial shows low at the wrong time');

    // ---- made-up sites of each kind: within DIVE.design, and the test diver on 12 of each at 30, 60 and 144 fps
    const made = {};
    for (const kind of LAID) {
      const m = (made[kind] = { bad: 0, least: 1, air: 0, ms: 0 }), t0 = performance.now();
      for (let i = 0; i < count; i++) {
        const dist = [800, 2000, 3000, 4500, 6500][i % 5], x = Math.cos(i * 2.4) * dist, z = Math.sin(i * 2.4) * dist, id = `check-${kind}-${i}`;
        const L = layoutSite({ id, kind, x, z, ...siteDepth(kind, x, z), seed: seedOf(id) });
        if (!L.validation?.ok) { if (m.bad++ < 3) errors.push(`${id}: ${L.noRoom ? 'no room' : L.validation?.errors.slice(0, 2).join('; ')}`); continue; }
        m.air = Math.max(m.air, L.validation.stats.air);
        if (inHose(L).length) errors.push(`${id}: past its hose`);
        if (i < 12) for (const fps of FPS) {
          const r = divePilot(L, { fps });
          m.least = Math.min(m.least, r.least);
          if (!r.ok || r.out) errors.push(`${id} at ${fps} fps: ${r.out ? 'ran out of air' : r.errors.slice(0, 2).join('; ')}`);
        }
      }
      m.ms = Math.round(performance.now() - t0);
    }
    // ---- the test tank (23.2): one of everything, within its limits, walked on the first gear's air at 30, 60 and 144 fps;
    // every spot debug.dive() stands you at is there; a made-up site of every kind lays out far and near
    const { TANK, layoutTank, madeSite, spotsOf } = await load('ashore/dive-tank-layout.js');
    const tank = layoutTank();
    let tankNote = 'the tank does not lay out';
    if (!tank.validation?.ok) errors.push(`the test tank: ${tank.noRoom || tank.validation?.errors.slice(0, 3).join('; ')}`);
    else {
      const has = { 'a crack': tank.cracks.length, 'a bubble column': tank.vents.length, 'a kelp stalk': tank.ladders.some((l) => l.look !== 'chain'), 'an anchor chain': tank.ladders.some((l) => l.look === 'chain'),
        'a current': tank.gusts.length, 'coral that gives way': tank.crumbles.length, 'a wreck': tank.hull.length, 'an air bell': tank.bells.length, 'a chest off the way': tank.chests.length };
      for (const [what, n] of Object.entries(has)) if (!n) errors.push(`the test tank has no ${what}`);
      if (tank.tier !== TANK.tier || inHose(tank).length) errors.push(`the test tank is not within the first gear's hose`);
      const spots = spotsOf(tank), want = ['line', 'bell', 'column', 'stalk', 'chain', 'current', 'crack', 'chest', 'edge'];
      for (const k of want) if (!spots[k]) errors.push(`the test tank has nowhere to stand you ${k === 'edge' ? 'at the hose\'s edge' : 'by its ' + k}`);
      if (spots.edge && Math.abs(Math.hypot(spots.edge.x, spots.edge.z) - (tank.hose.reach - 2)) > 0.01) errors.push('the tank\'s edge spot is not 2 m inside the hose');
      const times = [];
      for (const fps of FPS) {
        const r = divePilot(tank, { tier: TANK.tier, fps });
        if (!r.ok || r.out) errors.push(`the test tank at ${fps} fps: ${r.out ? 'ran out of air' : r.errors.slice(0, 2).join('; ')}`);
        times.push(`${r.time.toFixed(0)} s (${Math.round(r.least * 100)}% left at least)`);
      }
      tankNote = `the test tank: ${tank.route.length} steps, ${tank.bells.length} bells, ${tank.coins.length} coins, walked there and back in ${times.join(', ')}`;
    }
    for (const k of KINDS) for (const band of ['easy', 'medium', 'hard']) {
      const s = madeSite(k, band), L = layoutSite(s);
      if (!L.validation?.ok) errors.push(`debug.dive('${k}', { band: '${band}' }): ${L.noRoom || L.validation?.errors.slice(0, 2).join('; ')}`);
      if (s.tier !== Math.max(K[k].tier[0], Math.min(K[k].tier[1], tierFor(s.depth)))) errors.push(`debug.dive('${k}', '${band}'): tier ${s.tier} for ${s.depth} m`);
    }

    const kinds = [...LAID.map((k) => `${S.count[k]} ${k}`), ...byHand.map((k) => `the ${k} made by hand`)].join(', ');
    // ---- the look (23.3: ashore/dive.js, dive-art.js, dive-kit.js, dive-water.js): everything a site lays has a look, and the rules know nothing of it
    const artSrc = ['ashore/dive-kit.js', 'ashore/dive-art.js', 'ashore/dive.js'].map((f) => source[join(SRC, f)] || '').join('\n'), looks = new Set();
    const lookOver = (L) => { for (const q of L.pieces || []) if (q.look) looks.add(q.look); };
    if (tank.validation?.ok) lookOver(tank);
    for (const kind of LAID) for (let i = 0; i < 12; i++) { const id = `look-${kind}-${i}`, x = 900 + i * 400, L = layoutSite({ id, kind, x, z: 0, ...siteDepth(kind, x, 0), seed: seedOf(id) }); if (L.validation?.ok) lookOver(L); }
    for (const s of sites.filter((q) => K[q.kind].hand)) { const L = layoutSite(s); if (L.validation?.ok) lookOver(L); }
    for (const k of looks) if (!new RegExp(`'${k}'|\\b${k}: \\{`).test(artSrc)) errors.push(`a site lays '${k}' and the dive's art (dive-kit.js, dive-art.js) has no look for it`);
    for (const k of KINDS) if (!new RegExp(`\\b${k}: \\{`).test(source[join(SRC, 'ashore/dive-water.js')] || '')) errors.push(`dive-water.js has no water for a ${k}`);
    for (const f of ['dive-rules.js', 'ashore/dive-bits.js', 'ashore/court-layout.js', 'ashore/deep-layout.js', 'ashore/dive-layout.js', 'ashore/dive-validate.js', 'ashore/dive-air.js', 'ashore/dive-pilot.js', 'ashore/dive-tank-layout.js']) if (/(dive|court|deep)-(art|kit|water)\.js'|from 'three'/.test(source[join(SRC, f)] || '')) errors.push(`${f} reaches for the dive's look: the rules stay pure`);
    const madeNote = LAID.map((k) => `${k} ${made[k].bad ? made[k].bad + ' bad' : 'all'} (the clock's worst stretch ${Math.round(made[k].air * 100)}% of a fill less the reserve, the diver's least left ${Math.round(made[k].least * 100)}%)`).join(', ');
    return { errors, note: `${sites.length} sites in the world (${kinds}), none within ${gap.toFixed(0)} m of another, ${same.toFixed(0)} m between two of a kind; the first ${first?.id} ${(Math.hypot(first?.x, first?.z) / 1000).toFixed(1)} km out; every one walked at 30, 60 and 144 fps on its tier's air (${Math.round(worldLeast * 100)}% left at least, ${worldTime.toFixed(0)} s at most), out of air from ${outs} of ${spots} spots; at the two made by hand, ${round} walks out to the hose's edge and back and ${fell} off the cliff, each set back on your feet; the hose stops you at ${edge}${count} made-up sites of each kind: ${madeNote}; ${tankNote}` };
  },
  // The dive sites at sea and the diving gear (Phase 23.6: dive-rules.js, dive-jobs.js, dive.js, sea-dive.js, ui/dive.js):
  // the gear sold in order and only with the Copper-Clad Hull; what a site is called; its chest a walk from the line; the
  // board's jobs; the save, old ones included; the log's cards from the day you own a helmet; the words, as approved.
  async divesites() {
    const errors = [], expect = (ok, msg) => { if (!ok && errors.length < 40) errors.push(msg); };
    const { DIVE, UPGRADES } = await load('config.js');
    const R = await load('dive-rules.js'), { diveOffer } = await load('dive-jobs.js');
    const { GEAR, SITE, DOWN, LIFE, JOB, COURT, LIP } = await load('dive-text.js');
    const { layoutSite } = await load('ashore/dive-layout.js'), { TANK, layoutTank } = await load('ashore/dive-tank-layout.js');
    const { migrate } = await load('save.js'), { NAMES } = await load('eruption-text.js'), { seaAt } = await load('sea-zones.js');
    const { UNDER, HIDDEN, LOG, logKinds } = await load('sightings.js'), { honourFacts, earned } = await load('honours-rules.js');
    const { world } = await realWorld();
    const G = DIVE.gear, sites = R.placeSites(world), top = G.length - 1, bare = (s) => !!DIVE.kinds[s.kind].bare;

    // ---- the gear: none on sale before the Copper-Clad Hull, then one tier after another, and yours whatever happens to the hull
    const hull = UPGRADES.find((u) => u.key === DIVE.needs.key);
    expect(hull?.tiers[DIVE.needs.lvl]?.label === 'Copper-Clad Hull', `the gear waits for ${hull?.tiers[DIVE.needs.lvl]?.label}, not the Copper-Clad Hull`);
    for (let lvl = 0; lvl < hull.tiers.length; lvl++) {
      const N = R.nextGear(R.blankDive(), { hull: lvl });
      expect(lvl < DIVE.needs.lvl ? N === null && !R.gearSold(R.blankDive(), { hull: lvl }) : N?.tier === 1 && N.cost === G[1].cost, `with hull ${lvl} the shipwright sells ${JSON.stringify(N)}`);
    }
    for (let t = 1; t <= top; t++) {
      const N = R.nextGear({ tier: t }, { hull: 0 });
      expect(t === top ? N === null : N?.tier === t + 1 && N.cost === G[t + 1].cost, `owning tier ${t} the shipwright sells ${JSON.stringify(N)}`);
      expect(R.gearSold({ tier: t }, {}), `owning tier ${t} the gear is no longer sold`);
      const line = GEAR.tiers[t] || '';
      expect(line.includes(`${G[t].depth} m`) && line.split(': ').length === 2, `GEAR.tiers[${t}] should say its name and ${G[t].depth} m: "${line}"`);
    }

    // ---- when you may go over the side, on every site in the world with every tier: the hose first, then what the sea and sky say
    for (const s of sites) for (let t = 0; t <= top; t++) {
      const calm = { tier: t, speed: 0, rough: 0, storm: false, dark: 0 }, ok = R.mayDive(s, calm);
      expect(ok.ok === t >= s.tier && (ok.ok || ok.why === 'gear'), `${s.id} (tier ${s.tier}) with tier ${t}: ${JSON.stringify(ok)}`);
      if (!ok.ok) continue;
      expect(R.mayDive(s, { ...calm, speed: DIVE.dive.speed + 1 }).why === 'speed' && R.mayDive(s, { ...calm, storm: true }).why === 'rough', `${s.id}: you may dive at speed or in a storm`);
      expect(R.mayDive(s, { ...calm, rough: seaAt(s.x, s.z).rough }).ok, `${s.id}: too rough to dive at in fair weather, whatever your gear`);
      expect(R.mayDive(s, { ...calm, dark: 1 }).ok === !!G[t].lamp, `${s.id}: at night with tier ${t}`);
    }
    for (const why of ['slow', 'rough', 'dark', 'gear', 'noGear', 'charted', 'prompt']) expect(SITE[why], `SITE.${why} has no words`);
    expect(/rough: seaAt\(s\.x, s\.z\)\.rough/.test(source[join(SRC, 'dive.js')]), 'dive.js should judge rough water at the site, not under the boat');
    expect(DIVE.sites.over < DIVE.sites.sight && DIVE.sites.sight < DIVE.sites.gap / 2, 'you should see a site before you are over it, and never two at once');

    // ---- the lip of the Deep is not there until Sable's last chapter is done; every other site is, whatever the story says, or a save from before it
    const { FINAL_CHAPTER } = await load('rival-text.js').then((m) => (m.FINAL_CHAPTER ? m : { FINAL_CHAPTER: +(/FINAL_CHAPTER = (\d+)/.exec(source[join(SRC, 'rival.js')]) || [])[1] }));
    expect(DIVE.kinds.deep.after === FINAL_CHAPTER, `the lip of the Deep opens at chapter ${DIVE.kinds.deep.after}, Sable's last is ${FINAL_CHAPTER}`);
    for (const s of sites) for (const ch of [undefined, null, 0, 1, FINAL_CHAPTER - 1, FINAL_CHAPTER, FINAL_CHAPTER + 1]) expect(R.siteOpen(s, ch) === (s.kind !== 'deep' || ch >= FINAL_CHAPTER), `${s.id} at chapter ${ch}: open ${R.siteOpen(s, ch)}`);
    const seaSide = source[join(SRC, 'dive.js')];
    expect((seaSide.match(/this\.open\b/g) || []).length >= 4 && !/this\.sites\.(find|filter)\([^\n]*(DIVE\.sites|seen)/.test(seaSide), 'dive.js should draw, chart, offer and mark only the sites that are open (`open`)');

    // ---- the chest is a walk from the anchor line: every site in the world but the lip, which has none, and made-up ones of each kind; the tank is short on purpose
    let least = Infinity, share = 1, n = 0;
    const out = (L) => Math.hypot(L.chest.x - L.line.x, L.chest.z - L.line.z);
    const far = (L, id) => {
      const d = out(L); n++;
      expect(d >= L.hose.reach * DIVE.design.chestOut, `${id}: its chest is ${d.toFixed(1)} m from the line (${(L.hose.reach * DIVE.design.chestOut).toFixed(1)} at least)`);
      return d / L.hose.reach;
    };
    expect(sites.filter(bare).map((s) => s.id).join() === 'deep', `only the lip of the Deep has nothing to take, not ${sites.filter(bare).map((s) => s.id).join(', ')}`);
    for (const s of sites) { const L = layoutSite(s); expect(L.validation?.ok, `${s.id} does not lay out`); if (bare(s)) { expect(!L.chest && !L.chests.length && !L.coins.length, `${s.id} should have nothing to take`); continue; } if (L.validation?.ok) { least = Math.min(least, out(L)); far(L, s.id); } }
    for (const kind of R.LAID) for (let i = 0; i < 40; i++) {
      const id = `far-${kind}-${i}`, dist = [800, 2000, 3500, 6000][i % 4], x = Math.cos(i * 1.7) * dist, z = Math.sin(i * 1.7) * dist, L = layoutSite({ id, kind, x, z, ...R.siteDepth(kind, x, z), seed: R.seedOf(id) });
      if (L.validation?.ok) share = Math.min(share, far(L, id));
    }
    expect(TANK.way && layoutTank().validation?.ok, 'the test tank should still lay out, its chest near');
    const built = source[join(SRC, 'ashore/dive.js')];
    expect(/mark: 'chest', gold: DIVE\.chest/.test(built) && /mark: 'piece'/.test(built), 'dive.js: each of a site\'s two chests needs its own mark in the record');

    const { ALL_ITEMS } = { ALL_ITEMS: source[join(SRC, 'cosmetics.js')] }, prize = layoutSite(sites.find((s) => s.kind === 'court')).chests[0];
    expect(prize?.cosmetic === 'neck:carvedfish' && prize.text === COURT.chest && /S\('neck', 'carvedfish', 'Carved fish'/.test(ALL_ITEMS), 'the drowned court keeps the carved fish');

    // ---- the names: the two made by hand by their own, the rest the kind and the nearest island, no two alike, before the mountain wakes and after
    const tidy = (names, when) => {
      const all = Object.values(names);
      expect(all.length === sites.length && new Set(all).size === all.length, `${when}: two sites are called the same: ${all.filter((x, i) => all.indexOf(x) !== i).join(', ')}`);
      for (const s of sites) if (SITE.names[s.kind]) expect(names[s.id] === SITE.names[s.kind] && DIVE.kinds[s.kind].hand, `${when}: ${s.id} is called "${names[s.id]}"`); else expect(new RegExp(`^the ${SITE.kinds[s.kind]} (off|(north|south)?(east|west)? of|north of|south of) .+`).test(names[s.id]) && !/undefined|null/.test(names[s.id]), `${when}: ${s.id} is called "${names[s.id]}"`);
    };
    const names = R.siteNames(world, sites), isles = Object.fromEntries(sites.map((s) => [s.id, R.nearestIsland(world, s).id]));
    tidy(names, 'before the eruption');
    try {
      world.applyEruption(true, NAMES);
      tidy(R.siteNames(world, sites, Object.fromEntries(Object.entries(isles).map(([id, i]) => [id, world.islands[i]]))), 'after the eruption');
      for (const s of sites) for (const P of world.ports) expect(Math.hypot(P.dock.x - s.x, P.dock.z - s.z) >= DIVE.sites.dock, `after the eruption ${s.id} lies by ${P.name}'s pier`);
    } finally { world.applyEruption(false); }

    // ---- the board's jobs: none without gear, only where it reaches, never two at one site, a real place to go
    const jobs = {}, seen = new Set();
    for (const tier of [0, 1, 2, 3]) {
      let got = 0, asked = 0;
      for (const port of world.ports) for (let day = 1; day <= 40; day++) for (const [k, band] of [[500, 1800], [1500, 3200], [2600, 5200]].entries()) {
        asked++;
        const ask = (taken) => diveOffer({ sites, dive: { tier, sites: {} }, names, taken, port: port.name, P: port.dock, band, id: `${port.id}.${day}.${k}` });
        const J = ask(new Set());
        if (!J) continue;
        got++;
        const o = J.offer, s = sites.find((q) => q.id === o.dive);
        seen.add(o.dive);
        expect(s && s.tier <= tier, `with tier ${tier} the board names ${o.dive} (tier ${s?.tier})`);
        expect(o.type === 'retrieve' && o.target === `dive-${o.dive}` && o.item && o.title && o.text.includes(names[o.dive]) && !/[{}]|undefined/.test(o.text + o.title), `a job at ${o.dive}: ${JSON.stringify(o)}`);
        expect(Math.hypot(o.hint.x - s.x, o.hint.z - s.z) < o.hint.r, `a job at ${o.dive}: its search circle misses it`);
        expect(o.reward.gold > 70 && o.reward.gold < 700, `a job at ${o.dive} pays ${o.reward.gold}`);
        expect(JSON.stringify(ask(new Set())?.offer) === JSON.stringify(o), 'the same offer asked twice is two jobs');
        expect(ask(new Set([o.dive]))?.offer.dive !== o.dive, `two jobs at ${o.dive}`);
      }
      jobs[tier] = Math.round((100 * got) / asked);
      expect(tier ? got > 0 : got === 0, `with tier ${tier} the boards had ${got} dive jobs`);
    }
    expect(!sites.some((s) => bare(s) && seen.has(s.id)), 'a board sends you to the lip of the Deep, where there is nothing to bring back');
    expect(sites.every((s) => bare(s) || seen.has(s.id)), `no board ever names ${sites.filter((s) => !bare(s) && !seen.has(s.id)).map((s) => s.id).join(', ')}`);

    // ---- the save: an old one has no gear and nothing seen, a full one comes back as it was, nonsense is made good, and no island's record is made
    const old = migrate({ v: 3, ashore: { 5: { visited: true, coins: ['a'], caches: [], chest: true } } });
    expect(JSON.stringify(old.dive) === JSON.stringify(R.blankDive()), `an old save's diving: ${JSON.stringify(old.dive)}`);
    const full = { tier: 2, told: { card: true, tip: true }, sites: { [sites[0].id]: { seen: true, visited: true, chest: true, piece: false, coins: ['c1', 'c2'] }, [sites[1].id]: { ...R.blankSite(), seen: true } } };
    const back = migrate(JSON.parse(JSON.stringify({ ...old, dive: full })));
    expect(JSON.stringify(back.dive) === JSON.stringify(full), `a save's diving comes back as ${JSON.stringify(back.dive)}`);
    expect(Object.keys(back.ashore).join() === '5' && back.ashore[5].chest, 'a dive is in the islands\' records');
    for (const bad of [null, 7, 'x', [], { tier: 'two', sites: [] }, { tier: 99, told: 3, sites: { a: null, b: 5, c: { coins: 'x' } } }, { tier: -4 }, { tier: NaN }]) {
      const d = R.normalizeDive(bad);
      expect(Number.isInteger(d.tier) && d.tier >= 0 && d.tier <= top && d.told && Object.values(d.sites).every((r) => Array.isArray(r.coins)), `normalizeDive(${JSON.stringify(bad)}): ${JSON.stringify(d)}`);
    }
    const game = source[join(SRC, 'game.js')];
    for (const [re, what] of [[/dive: blankDive\(\)/, 'freshState'], [/d\.dive = s\.dive/, 'knowledge'], [/s\.dive = d\.dive/, 'continueGame']]) expect(re.test(game), `game.js: ${what}() does not carry state.dive`);

    // ---- a dive counts for no island: "Boots on the sand" is about islands, and the sea's log is the sea's
    const W = honourFacts(world), won = (d) => JSON.stringify([...earned(d, W)]);
    const dived = migrate({ v: 3, dive: full, sightings: { seen: Object.fromEntries(UNDER.map((k) => [k, { n: 1, day: 1, near: '' }])) } });
    const plain = migrate({ v: 3 });
    expect(won(dived) === won(plain), `diving earns ${won(dived)}`);

    // ---- the log: nothing from under water before the gear, all of it but the eye with it
    expect(!logKinds({}, {}, 0).some((k) => UNDER.includes(k)), 'the log shows cards from under water before the gear');
    expect(UNDER.every((k) => logKinds({}, {}, 1).includes(k) === !HIDDEN.includes(k)) && logKinds({}, { eye: { n: 1 } }, 1).includes('eye'), 'with the gear the log should show every card from under water but the hidden one');
    expect(logKinds({}, {}, 1).length === logKinds({}, {}, 0).length + UNDER.length - HIDDEN.length && LOG.every((k) => !UNDER.includes(k)), 'the log lost a card of the sea\'s');

    // ---- the words: every one used, and those approved as docs/dive-text.md has them
    const doc = readFileSync(join(ROOT, 'docs', 'dive-text.md'), 'utf8');
    const flat = (o) => (typeof o === 'string' ? [o] : Object.values(o || {}).flatMap(flat));
    for (const line of [...flat({ ...GEAR }), ...['charted', 'prompt', 'slow', 'rough', 'dark', 'gear', 'noGear'].map((k) => SITE[k]), ...['tip', 'air', 'bell', 'low', 'hose', 'up', 'out', 'hauled', 'surfaced', 'reload'].map((k) => DOWN[k]), JOB.wreck.title, ...R.LAID.map((k) => JOB[k].text), ...flat(COURT), ...flat(LIP), ...flat(JOB.court)]) expect(doc.includes(line), `not as approved in docs/dive-text.md: "${line}"`);
    const users = files.filter((f) => !f.endsWith('dive-text.js')).map((f) => source[f]).join('\n');
    for (const [name, set] of Object.entries({ GEAR, SITE, DOWN, LIFE, COURT, LIP })) for (const k of Object.keys(set)) expect(new RegExp(`${name}\\.${k}\\b`).test(users) || (name === 'LIFE' && ['jelly', 'moray'].includes(k)) || (name === 'SITE' && ['slow', 'rough', 'dark', 'gear'].includes(k)) || (name === 'DOWN' && k === 'air'), `dive-text.js: ${name}.${k} is said nowhere`);
    expect(/  diver: S\(/.test(source[join(SRC, 'ui', 'icons.js')]) && /drawHelmet/.test(source[join(SRC, 'ui', 'dive.js')]), 'the gear and the chart need a helmet to show');
    expect(R.KINDS.every((k) => new RegExp(`\\b${k}: \\d`).test(source[join(SRC, 'sea-dive.js')])), 'sea-dive.js draws every kind of site');

    return { errors, note: `${G.length - 1} tiers of gear with the ${hull.tiers[DIVE.needs.lvl].label}; ${sites.length} sites, their chests ${least.toFixed(0)} m from the line at least, ${n - sites.length} made-up ones ${Math.round(share * 100)}% of the hose; called ${Object.values(names).slice(0, 3).join(', ')}…; a dive job in ${[1, 2, 3].map((t) => `${jobs[t]}%`).join(', ')} of the salvage jobs by gear; old saves with none; no honour of an island's or the sea's for a dive` };
  },
  // What lives at a dive site (Phase 23.5: ashore/dive-life.js, dive-creatures.js, dive-life-art.js): every creature has
  // a card, a picture and words, and the log shows none before one is seen (the eye only once seen); each is placed
  // only at a kind of site it may live at, on every site in the world and on made-up ones, the same twice; the test
  // tank has one of everything and a spot to stand at each; each card is made by standing at its spot; a jellyfish's
  // bump and the moray's snap, at every one of them at 30, 60 and 144 fps, leave you on your feet on level sand within
  // the hose, carried no further than DIVE.life.reach, whatever you do with the stick; a walker is never looked at by a
  // moray, one who stands is, and one who moves on the warning is missed; the test diver is never snapped at; which of
  // the living sea's passes overhead; the rules stay pure and the art draws every one.
  async divelife(count = 60) {
    const errors = [], expect = (ok, msg) => { if (!ok && errors.length < 40) errors.push(msg); };
    const { DIVE } = await load('config.js');
    const { LAID, KINDS, placeSites, siteDepth, seedOf } = await load('dive-rules.js');
    const { layoutSite } = await load('ashore/dive-layout.js');
    const { CREATURES, CARDS, BUMPERS, OVERHEAD, livesAt, lifeFor, overheadFor } = await load('ashore/dive-life.js');
    const { DiveLife } = await load('ashore/dive-creatures.js');
    const { divePilot } = await load('ashore/dive-pilot.js');
    const { DiveAir } = await load('ashore/dive-air.js');
    const { TANK, layoutTank, madeSite, spotsOf } = await load('ashore/dive-tank-layout.js');
    const { CharacterController } = await load('ashore/controller.js');
    const { LOG, UNDER, HIDDEN, logKinds, EVENTS } = await load('sightings.js');
    const { SIGHTINGS } = await load('story-text.js');
    const F = DIVE.life, FPS = [30, 60, 144];

    // ---- the cards: a name, a hint, words and a picture each; none in the log before one is seen
    expect(UNDER.join() === CARDS.join(), `sightings.js UNDER (${UNDER.join(', ')}) should be dive-life.js's CARDS (${CARDS.join(', ')})`);
    expect(CARDS.length === 8, `${CARDS.length} creatures have cards, not eight`);
    const icons = source[join(SRC, 'ui', 'icons.js')], art = icons.slice(icons.indexOf('export const SIGHTING_ART'));
    for (const k of CARDS) {
      const T = SIGHTINGS[k];
      expect(T && T.name && T.hint && T.about, `story-text.js: SIGHTINGS.${k} needs a name, a hint and words`);
      expect(new RegExp(`^  ${k}: \\(seen\\)`, 'm').test(art), `ui/icons.js: SIGHTING_ART.${k} is missing`);
      expect(!LOG.includes(k) && !EVENTS[k], `${k} is the sea's as well as a dive's`);
      expect(F.near[k] > 0, `DIVE.life.near has no distance for ${k}`);
    }
    expect(HIDDEN.join() === CARDS.filter((k) => CREATURES[k].hidden).join() && HIDDEN.join() === 'eye', 'only the eye is hidden until seen');
    const some = logKinds({}, { shoal: { n: 1 } }), all = logKinds({}, { shoal: { n: 1 }, eye: { n: 1 } });
    expect(UNDER.every((k) => some.includes(k) === (k !== 'eye')), 'once one is seen the log should show every card from under water but the eye');
    expect(all.includes('eye') && all.indexOf('shoal') > all.indexOf(LOG[0]), 'the eye is in the log once seen, after the sea\'s cards');

    // ---- who lives where, as rules
    for (const k of CARDS) expect(CREATURES[k].kinds.every((q) => KINDS.includes(q)), `${k} lives at a kind of site that is not one`);
    expect(KINDS.filter((q) => livesAt('eye', { kind: q })).join() === 'deep' && ![...CARDS, 'jelly', 'moray'].some((k) => k !== 'eye' && livesAt(k, { kind: 'deep' })), 'the eye lives only at the lip of the Deep, and nothing else does');
    expect(livesAt('seal', { kind: 'ice' }) && !livesAt('seal', { kind: 'reef' }) && livesAt('turtleAsleep', { kind: 'reef' }) && !livesAt('turtleAsleep', { kind: 'ice' }), 'the seal under the ice, the turtle in warm water');
    expect(!livesAt('moray', { kind: 'ice' }) && LAID.every((q) => livesAt('jelly', { kind: q })), 'jellyfish at every kind of site, no moray under the ice');
    for (const q of LAID) expect(lifeFor({ kind: q, band: 'easy' }).moray === 0, `a ${q} close to home has a moray`);
    expect(overheadFor({ kind: 'whale', x: 100, z: 0 }, { x: 0, z: 0 }) === 'whale' && overheadFor({ kind: 'whale', x: F.ship + 1, z: 0 }, { x: 0, z: 0 }) === null
      && overheadFor({ kind: 'bottle', x: 0, z: 0 }, { x: 0, z: 0 }) === null && overheadFor(null, { x: 0, z: 0 }) === null && OVERHEAD.join() === 'whale,dolphins,turtles', 'overhead: a whale, dolphins or turtles near the ship as you go over, and nothing else');

    // ---- a test bench: the real controller on a site with its creatures
    const copy = (L) => ({ ...L, _index: null, colliders: [...L.colliders, ...L.life.solids] });
    const inputs = { 'let go': () => ({}), 'run on': (w) => ({ wishX: w.x, wishZ: w.z, run: true }), 'back off': (w) => ({ wishX: -w.x, wishZ: -w.z }), 'mash jump': (w, i) => ({ wishX: w.x, wishZ: w.z, jumpPressed: i % 6 === 0, jumpHeld: i % 12 < 6 }) };
    const worst = { carried: 0, bumps: 0, snaps: 0 };
    /** After a bump at `from`: where it left you has to be level sand within the hose, on your feet. */
    const landed = (L, ctl, from, y0, what) => {
      const p = ctl.pos, out = Math.hypot(p.x - L.line.x, p.z - L.line.z);
      if (!ctl.grounded || !Number.isFinite(p.y)) return `${what}: left off your feet`;
      // (whoever keeps jumping may land on what stands beside the way: only a drop is a fault)
      if (p.y < y0 - 0.6 || (!/mash/.test(what) && p.y > y0 + 0.6)) return `${what}: left ${(p.y - y0).toFixed(2)} m off the sand it bumped you on`;
      if (out > L.hose.reach + 1e-6) return `${what}: left past the hose (${out.toFixed(1)} m out)`;
      return null;
    };
    const bench = (L, id, fpsList) => {
      const life = L.life;
      for (const fps of fpsList) {
        const dt = 1 / fps;
        // each jellyfish line: stood in a jellyfish's way at both ends and the middle, on both sides, with every stick
        for (const l of life.jellies) for (const s of [0.05, 0.5, 0.95]) for (const side of [-1, 1]) for (const [name, stick] of Object.entries(inputs)) {
          const C = copy(L), ctl = new CharacterController(C, DIVE), live = new DiveLife(C, DIVE), air = new DiveAir(C, DIVE, L.tier);
          const len = Math.hypot(l.bx - l.ax, l.bz - l.az) || 1, nx = (-(l.bz - l.az) / len) * side, nz = ((l.bx - l.ax) / len) * side;
          // (the jellyfish somewhere along its line; you beside it: inside its touch, or a step outside and coming in)
          const j = live.jellies.find((q) => q.line.id === l.id), inside = name === 'let go' || name === 'back off';
          for (let i = 0; i < s * 16 * 20; i++) live.update(1 / 20, null, {});
          const off = inside ? 0.4 : F.jelly.touch + 0.25, w = { x: -nx, z: -nz };
          ctl.teleport(j.x + nx * off, l.y + 0.02, j.z + nz * off, Math.atan2(w.x, w.z));
          let hit = null, far = 0, back = false, last = 0;
          for (let i = 0; i < 40 * fps; i++) {
            // (the stick held until just after the bump, so the test walks nowhere blind; then let go, to see where it leaves you:
            // left in its way, it bumps you again each time round, so wait for a moment on your feet between two)
            const end = hit ? hit.i + 0.8 * fps : 1 * fps, inp = i > end ? {} : stick(w, i);
            air.update(dt, ctl, inp);
            ctl.update(dt, inp);
            const ev = live.update(dt, ctl, {});
            if (air.tether(ctl).setBack) back = true;
            if (ev.bumped) { if (!hit) hit = { i, x: ctl.pos.x, z: ctl.pos.z }; last = i; worst.bumps++; }
            if (hit && name === 'let go' && i - hit.i < (F.grace - 0.1) * fps) far = Math.max(far, Math.hypot(ctl.pos.x - hit.x, ctl.pos.z - hit.z));
            if (i > end + 3 * fps && (!hit || (ctl.grounded && i - last > 1.2 * fps))) break;
          }
          const what = `${id}: jellyfish line ${l.id} at ${fps} fps, ${name}`;
          expect(hit, `${what}: beside a jellyfish, never bumped`);
          if (name === 'let go') {
            expect(far <= F.reach + 1e-6, `${what}: carried ${far.toFixed(2)} m, further than DIVE.life.reach (${F.reach})`);
            worst.carried = Math.max(worst.carried, far);
          }
          const bad = landed(L, ctl, hit, l.y, what);
          if (bad) expect(false, bad);
        }
        for (const m of life.morays) {
          const what = `${id}: moray ${m.id} at ${fps} fps`;
          // one who stands on its doorstep: looked at after `wait`, snapped at `warn` later, pushed straight out
          for (const [name, stick] of Object.entries(inputs)) {
            const C = copy(L), ctl = new CharacterController(C, DIVE), live = new DiveLife(C, DIVE), air = new DiveAir(C, DIVE, L.tier), w = { x: m.x - m.dx, z: m.z - m.dz };
            const wl = Math.hypot(w.x, w.z) || 1;
            w.x /= wl; w.z /= wl;
            ctl.teleport(m.dx, m.y + 0.02, m.dz, Math.atan2(w.x, w.z));
            let reared = -1, snapped = -1, t = 0, far = 0, back = false;
            for (let i = 0; i < 9 * fps; i++) {
              const inp = snapped >= 0 && t - snapped < 0.8 ? stick(w, i) : {};
              air.update(dt, ctl, inp);
              ctl.update(dt, inp);
              const ev = live.update(dt, ctl, {});
              if (air.tether(ctl).setBack) back = true;
              t += dt;
              if (ev.reared && reared < 0) reared = t;
              if (ev.snapped && snapped < 0) { snapped = t; worst.snaps++; }
              if (snapped >= 0 && t - snapped < F.grace - 0.1) far = Math.max(far, Math.hypot(ctl.pos.x - m.dx, ctl.pos.z - m.dz));
              if (snapped >= 0 && t - snapped > 4.5) break;
            }
            expect(!back, `${what}, ${name}: set back to a bell`);
            expect(Math.abs(reared - F.moray.wait) < 0.2, `${what}: looked at whoever stands after ${reared.toFixed(2)} s, not ${F.moray.wait}`);
            expect(Math.abs(snapped - F.moray.wait - F.moray.warn) < 0.2, `${what}: snapped at ${snapped.toFixed(2)} s, not ${F.moray.wait + F.moray.warn}`);
            if (name === 'let go') { expect(far <= F.reach + 1e-6, `${what}: pushed ${far.toFixed(2)} m, further than DIVE.life.reach`); worst.carried = Math.max(worst.carried, far); }
            const bad = landed(L, ctl, null, m.y, `${what}, ${name}`);
            if (bad) expect(false, bad);
          }
          // one who walks across the doorstep, any way: never looked at. And one who stops, then moves on the warning: missed
          for (let a = 0; a < 6; a++) {
            const C = copy(L), ctl = new CharacterController(C, DIVE), live = new DiveLife(C, DIVE), ang = (a / 6) * Math.PI * 2, w = { x: Math.cos(ang), z: Math.sin(ang) };
            ctl.teleport(m.dx, m.y + 0.02, m.dz, 0);
            let looked = false;
            for (let i = 0; i < 6 * fps; i++) {
              // (round and round the doorstep at a walk, turning as it goes)
              const q = ang + i * dt * 1.4, inp = { wishX: Math.cos(q), wishZ: Math.sin(q) };
              ctl.update(dt, inp);
              if (i > 0.5 * fps && live.update(dt, ctl, {}).reared) looked = true; else if (i <= 0.5 * fps) live.update(dt, null, {});
            }
            expect(!looked, `${what}: looked at someone who never stopped walking`);
            if (a) continue;
            const C2 = copy(L), c2 = new CharacterController(C2, DIVE), l2 = new DiveLife(C2, DIVE);
            c2.teleport(m.dx, m.y + 0.02, m.dz, 0);
            let go = false, got = false, missed = false;
            for (let i = 0; i < 6 * fps; i++) {
              c2.update(dt, go ? { wishX: m.fx, wishZ: m.fz } : {});
              const ev = l2.update(dt, c2, {});
              if (ev.reared) go = true;
              if (ev.snapped) got = true;
              if (ev.missed) missed = true;
            }
            expect(missed && !got, `${what}: moving on its warning should be a miss`);
            void w;
          }
        }
      }
    };
    /** Each card on L is made by standing where debug.dive() stands you for it. */
    const cardsMade = (L, id) => {
      const S = spotsOf(L);
      for (const c of L.life.list) {
        const C = copy(L), ctl = new CharacterController(C, DIVE), live = new DiveLife(C, DIVE), sp = S[c.kind], seen = [];
        if (!sp) { expect(false, `${id}: nowhere to stand for its ${c.kind}`); continue; }
        ctl.teleport(sp.x, sp.y + 0.02, sp.z, sp.yaw);
        for (let i = 0; i < 20 * 30; i++) { ctl.update(1 / 30, {}); seen.push(...live.update(1 / 30, ctl, {}).seen); }
        expect(seen.includes(c.kind), `${id}: standing by its ${c.kind} never makes the card`);
        expect(seen.filter((k) => k === c.kind).length <= 1, `${id}: the ${c.kind}'s card is made more than once on a dive`);
        expect(Math.hypot(ctl.pos.x - sp.x, ctl.pos.z - sp.z) < 0.6 && ctl.grounded, `${id}: the spot by its ${c.kind} is not somewhere to stand`);
      }
    };
    /** L's creatures are its kind's, each where it may live; laid out twice the same. */
    const fits = (s, L, id) => {
      const want = lifeFor(s), life = L.life;
      for (const c of life.list) expect(want.cards.includes(c.kind) && (s.life || livesAt(c.kind, s)), `${id}: a ${c.kind} at a ${s.kind}`);
      if (!s.life) { expect(!life.jellies.length || livesAt('jelly', s), `${id}: jellyfish at a ${s.kind}`); expect(!life.morays.length || livesAt('moray', s), `${id}: a moray at a ${s.kind}`); }
      expect(life.jellies.length <= want.jelly && life.morays.length <= want.moray, `${id}: more in the way than its band has`);
      expect(new Set(life.list.map((c) => c.kind)).size === life.list.length, `${id}: two of one card`);
      expect(JSON.stringify(layoutSite(s).life) === JSON.stringify(life), `${id}: laid out twice, its creatures differ`);
      for (const q of life.solids) expect(q.life, `${id}: a creature's stone with no name`);
    };

    // ---- the test tank: one of everything, a spot at each
    const tank = layoutTank();
    if (!tank.validation?.ok || !tank.life) errors.push('the test tank does not lay out with its creatures');
    else {
      for (const k of CARDS) expect(tank.life.list.some((c) => c.kind === k), `the test tank has no ${k}`);
      expect(tank.life.jellies.length && tank.life.morays.length, 'the test tank needs a jellyfish line and a moray');
      const S = spotsOf(tank);
      for (const k of [...CARDS, 'jelly', 'moray']) expect(S[k], `debug.dive('${k}'): the tank has no such spot`);
      fits(TANK, tank, 'the tank');
      bench(tank, 'the tank', FPS);
      cardsMade(tank, 'the tank');
      for (const fps of FPS) { const r = divePilot(tank, { tier: TANK.tier, fps }); expect(r.ok && !r.stats.snaps, `the tank's test diver at ${fps} fps: ${r.ok ? 'snapped at by a moray' : r.errors[0]}`); }
    }

    // ---- every site in the game's own world, and made-up ones of each kind
    const { world } = await realWorld();
    const sites = placeSites(world), on = Object.fromEntries([...CARDS, 'jelly', 'moray'].map((k) => [k, 0])), by = {};
    let pilotBumps = 0, held = 0;
    const each = (s, id, fpsList, pilot) => {
      const L = layoutSite(s);
      if (!L.validation?.ok) return null;
      expect(L.life, `${id}: no creatures laid`);
      if (!L.life) return null;
      fits(s, L, id);
      bench(L, id, fpsList);
      cardsMade(L, id);
      if (pilot) for (const fps of FPS) {
        const r = divePilot(L, { tier: s.tier, fps });
        expect(r.ok && !r.out, `${id}: the test diver at ${fps} fps: ${r.out ? 'ran out of air' : r.errors[0]}`);
        expect(!r.stats.snaps, `${id}: the test diver, who keeps walking, was snapped at by a moray at ${fps} fps`);
        pilotBumps += r.stats.bumps; held = Math.max(held, r.stats.held);
      }
      return L;
    };
    for (const s of sites) {
      const L = each(s, s.id, FPS, true);
      if (!L) continue;
      (by[s.kind] ||= { n: 0, with: 0 }).n++;
      if (L.life.list.length) by[s.kind].with++;
      for (const c of L.life.list) on[c.kind]++;
      if (L.life.jellies.length) on.jelly++;
      if (L.life.morays.length) on.moray++;
    }
    for (const k of CARDS) expect(CREATURES[k].hidden ? on[k] === 1 : on[k] > 0, `${on[k]} sites in the world have a ${k}`);
    expect(by.deep?.with === 1 && by.court?.with === 1, 'the drowned court and the lip of the Deep should each have something living at them');
    // the lip's eye: far below you and out, never nearer, seen from the end and nowhere short of it, once, and then gone
    {
      const L = layoutSite(sites.find((s) => s.kind === 'deep')), E = L.life.list[0], end = L.route[L.route.length - 1];
      expect(E.kind === 'eye' && end.y - E.y > 12 && E.z - end.z > 12 && !(E.x ** 2 + E.z ** 2 < L.hose.reach ** 2 && Number.isFinite(L.groundAt(E.x, E.z))), 'the eye should be far below the lip and out over nothing');
      for (const fps of FPS) {
        const C = copy(L), ctl = new CharacterController(C, DIVE), live = new DiveLife(C, DIVE), c = live.card('eye'), S = spotsOf(L), states = [];
        ctl.teleport(S.bell.x, S.bell.y + 0.02, S.bell.z, 0);
        for (let i = 0; i < 10 * fps; i++) live.update(1 / fps, ctl, {});
        expect(c.state === 'rest', `the eye opens at ${fps} fps for somebody back at the bell`);
        ctl.teleport(S.eye.x, S.eye.y + 0.02, S.eye.z, S.eye.yaw);
        let seen = 0, high = -Infinity;
        for (let i = 0; i < 60 * fps; i++) { seen += live.update(1 / fps, ctl, {}).seen.length; if (states[states.length - 1] !== c.state) states.push(c.state); high = Math.max(high, c.py ?? c.y); }
        expect(seen === 1 && states.join() === 'turn,open,look,close,gone' && high <= E.y + 1e-6, `the eye at ${fps} fps: ${states.join(', ')}; ${seen} cards`);
      }
    }
    expect(on.jelly > 0 && on.moray > 0, 'no site in the world has a jellyfish, or none a moray');
    for (const q of LAID) expect(by[q] && by[q].with * 2 >= by[q].n, `fewer than half the world's ${q} sites have anything living at them`);
    let made = 0;
    for (const kind of LAID) for (let i = 0; i < count; i++) {
      const dist = [800, 2000, 3000, 4500, 6500][i % 5], x = Math.cos(i * 2.4) * dist, z = Math.sin(i * 2.4) * dist, id = `life-${kind}-${i}`;
      if (each({ id, kind, x, z, ...siteDepth(kind, x, z), seed: seedOf(id) }, id, [60], i < 8)) made++;
    }
    for (const kind of KINDS) for (const band of ['easy', 'medium', 'hard']) each(madeSite(kind, band), `debug.dive('${kind}', '${band}')`, [60], false);

    // ---- the rules stay pure; the art, the debug and the gallery know every one
    for (const f of ['ashore/dive-life.js', 'ashore/dive-creatures.js']) expect(!/from 'three'|\bdocument\.|import [^\n]*dive-(art|kit|water|life-art)\.js/.test(source[join(SRC, f)] || ''), `${f} should stay pure`);
    expect(!/Math\.random/.test((source[join(SRC, 'ashore/dive-life.js')] || '') + (source[join(SRC, 'ashore/dive-creatures.js')] || '')), 'what lives at a site should use no dice but its own (the site\'s seed)');
    const drawn = source[join(SRC, 'ashore/dive-life-art.js')] || '', view = source[join(SRC, 'gallery/dive-view.js')] || '';
    for (const k of CARDS) { expect(drawn.includes(`c.kind === '${k}'`), `dive-life-art.js draws no ${k}`); expect(new RegExp(`'${k}'`).test(view), `the gallery has no at=${k}`); }
    for (const k of Object.keys(BUMPERS)) expect(new RegExp(`'${k}'`).test(view), `the gallery has no at=${k}`);
    for (const k of OVERHEAD) expect(new RegExp(`\\b${k}: \\(\\) =>`).test(drawn), `dive-life-art.js has no ${k} to pass overhead`);
    expect(/\.\.\.CARDS, 'jelly', 'moray'/.test(source[join(SRC, 'debug-dive.js')] || ''), 'debug.dive() should stand you by every creature');
    const play = source[join(SRC, 'ashore/dive-play.js')] || '';
    expect(/emit\('sighting'/.test(play) && /new DiveLife\(/.test(play) && /overheadFor\(/.test(play), 'dive-play.js should make the cards, step the creatures and ask what passes overhead');
    const where = Object.entries(on).map(([k, n]) => `${k} ${n}`).join(', ');
    return { errors, note: `${sites.length} sites in the world (${where}) and ${made} made-up ones: every jellyfish and moray bumped into at ${FPS.join(', ')} fps with four sticks (${worst.bumps} bumps, ${worst.snaps} snaps, carried ${worst.carried.toFixed(2)} m at most of ${F.reach}); the test diver never snapped at, bumped ${pilotBumps} times, waited ${held.toFixed(1)} s at most for a gap` };
  },
  // The far sea on paper (Phase 24.1: far-rules.js, FAR in config.js, FAR_SEA in sea-zones.js, World(seed, 'far')):
  // the home sea hasn't moved with the far sea built; the far sea against tools/far-baseline.json (`node
  // tools/check.mjs far write` writes it); its islands, the cairn's and the harbour's, its zones and bands; every far
  // island laid out by its plan and climbed, to its flower too; provisions' sums; who may cross; how a voyage ends;
  // names; the save's record; the house's shares. And the game's side (24.2: far.js, far-crossing.js): which sea is live
  // (the waves' zones on the CPU and in the shaders, the sea loop on the live world), the edge and the crossing, the save
  // wired in (old saves home with nothing open, a reload out there out there, a save mid-crossing at the edge it left),
  // provisions bought and used, and the lines (far-text.js) all used; his last cairn (24.5: farCairn).
  async far(write) {
    const errors = [];
    const expect = (ok, what) => { if (!ok) errors.push(what); };
    const { World } = await realWorld();
    const { WORLD_SEED, FAR, DAY_LENGTH, ROUGH, UPGRADES, ASHORE_BIOMES, SECRET_ISLANDS, WORLD_HALF } = await load('config.js');
    const R = await load('far-rules.js');
    const Z = await load('sea-zones.js');
    const { planFor, PLANS, BUILT } = await load('ashore/plans.js');
    const { ordinaryIsland, movesOpen, movesAfter, moveCap, moveCapAll, MOST } = await load('ashore/island-moves.js');
    const { difficultyFor } = await load('ashore/kit.js');
    const { flowerOf } = await load('ashore/flowers.js');
    const { layoutLevel } = await load('ashore/modules.js');
    const { LAUNCHED, SAIL } = await load('restore-rules.js');
    const { NAMES } = await load('eruption-text.js');
    const { prints, BASELINE } = await import(pathToFileURL(join(ROOT, 'tools', 'level-baseline.mjs')).href);
    const q = (v) => Math.round(v * 1000) / 1000;

    // ---- the home sea hasn't moved: built before and after the far sea, the same world; its zones where they were;
    // Climb's test islands as tools/level-baseline.json has them; the islands as tools/world-baseline.json has them
    const print = (W) => JSON.stringify([W.islands.map((I) => [I.id, I.name, q(I.x), q(I.z), q(I.r), I.biome, I.seed, q(I.peak), I.form?.kind || 0, I.moves, q(I.treasure.x), q(I.treasure.z), I.treasure.value, I.dock ? [q(I.dock.x), q(I.dock.z)] : 0, I.rocks.length, I.russet || 0, I.away ?? 0, I.plan || 0]), W.reefs.map((F) => [q(F.x), q(F.z), F.rocks.length]), W.wreck && [q(W.wreck.x), q(W.wreck.z)]]);
    const zonesNow = () => JSON.stringify([Z.SEA_ZONES, [...Z.ZONE_AT]]);
    const before = new World(WORLD_SEED), zones0 = zonesNow();
    const far = new World(FAR.seed, 'far');
    const after = new World(WORLD_SEED);
    expect(print(before) === print(after), 'the home sea is not the same world once the far sea has been built');
    expect(zonesNow() === zones0, "building the far sea moved the home sea's zones");
    expect(before.sea === 'home' && far.sea === 'far' && before.zones === Z.HOME_SEA && far.zones === Z.FAR_SEA && before.half === WORLD_HALF && far.half === FAR.half, 'each world should know its sea, its zones and its size');
    const was = worldBaseline();
    expect(before.islands.length === was.islands.length && was.islands.every((B) => { const I = before.islands[B.id]; return I && q(I.x) === B.x && q(I.z) === B.z && q(I.r) === q(B.r) && I.seed === B.seed; }), 'the home sea is not the world tools/world-baseline.json has');
    expect(before.islands.every((I) => !I.russet && I.away == null && !I.plan), 'a home island has something only far islands have (russet, away, plan)');
    const want = JSON.parse(readFileSync(BASELINE, 'utf8')).islands, got = await prints(layoutLevel);
    expect(Object.keys(want).every((k) => got[k] === want[k]), "Climb's test islands are not laid out as tools/level-baseline.json has them");

    // ---- the far sea itself
    const islands = far.islands, H = far.harbour, W = FAR.wayIn, ord = islands.filter(ordinaryIsland);
    const look = (I) => (I.russet ? 'russet' : I.biome);
    expect(islands.length === FAR.islands, `the far sea has ${islands.length} islands, FAR asks for ${FAR.islands}`);
    expect(far.reefs.length === FAR.reefs && !far.wreck && far.home === null, `the far sea has ${far.reefs.length} reefs (FAR asks for ${FAR.reefs}), and no wreck and no Port Haven`);
    expect(islands.every((I) => (I.name === null || I.port) && !I.landmark && !I.secret && !I.mark && !I.yeti && I.away > 0), 'a far island has a name, a landmark or a secret, or no `away`');
    expect(H === islands[0] && H.port && far.ports.length === 3 && far.ports[0] === H && H.x === FAR.harbour.x && H.z === FAR.harbour.z && H.dock && H.russet, 'the harbour should be island 0, the far sea\'s first port, where FAR puts it');
    expect(ord.length === islands.length - 3, `${islands.length - 3 - ord.length} far islands are not ordinary (every one but the harbour and the two villages is)`);
    const russet = islands.filter((I) => I.russet);
    expect(russet.every((I) => I.biome === 'temperate'), 'a russet island is not temperate (russet is a look, not a biome)');
    expect(russet.length >= islands.length * 0.25 && russet.length <= islands.length * 0.45, `${russet.length} of ${islands.length} far islands are russet; about a third should be`);
    expect(islands.every((I) => ASHORE_BIOMES.has(I.biome)), 'a far island in a biome nobody can land in');
    expect(ord.every((I) => difficultyFor(I).tier !== 'easy'), 'an easy island in the far sea (every far island is medium or hard)');
    // the way in: open water, no island or reef within its clear water, and no rough water
    // (the great gate off the harbour is sailed through: farHarbour)
    const deep = (x, z) => { const k = far.rockHit(x, z, 8); return far.heightAt(x, z) < -3 && (!k || !!k.gate); };
    expect(islands.every((I) => Math.hypot(I.x - W.x, I.z - W.z) - I.bound >= W.clear - 1) && far.reefs.every((F) => Math.hypot(F.x - W.x, F.z - W.z) >= W.clear), `an island or a reef within ${W.clear} m of the way in`);
    expect(Z.FAR_SEA.seaAt(W.x, W.z).rough === 0 && deep(W.x, W.z) && Math.abs(W.x) < FAR.half - 250, 'the way in is not plain, open water inside the edge');
    // the cairn's island: the rule's, temperate (russet too), ordinary, its shore the nearest of those to the way in
    const C = far.cairn, shore = (I) => Math.hypot(I.x - W.x, I.z - W.z) - I.r;
    expect(C && C === R.cairnIsland(islands, W) && C.biome === 'temperate' && ordinaryIsland(C), 'the cairn is not on the island its rule gives, or that is not an ordinary temperate island');
    expect(C && ord.filter((I) => I.biome === 'temperate').every((I) => shore(I) >= shore(C)), "another temperate island's shore is nearer the way in than the cairn's");
    expect(C && shore(C) < 2000, `the cairn's island is ${C && Math.round(shore(C))} m from the way in: it should be in sight of it`);
    // the harbour on the far side, its quay facing the way in, and open water before it where its three piers will be
    expect(H.x > FAR.half * 0.6 && Math.hypot(H.x - W.x, H.z - W.z) > FAR.half * 1.5, 'the harbour is not on the far side from the way in');
    expect(Math.abs(Math.atan2(Math.sin(H.dock.angle - Math.atan2(W.z - H.z, W.x - H.x)), Math.cos(H.dock.angle - Math.atan2(W.z - H.z, W.x - H.x)))) < 0.5, "the harbour's quay doesn't face the way in");
    let quay = 0;
    for (let a = -0.35; a <= 0.351; a += 0.07) for (let d = H.dock.endR + 20; d <= H.dock.endR + 220; d += 20) {
      const x = H.x + Math.cos(H.dock.angle + a) * d, z = H.z + Math.sin(H.dock.angle + a) * d;
      quay++;
      if (!deep(x, z)) { errors.push(`no open water off the harbour's quay at ${Math.round(x)}, ${Math.round(z)}`); a = 1; break; }
    }
    // the way from the way in to the harbour's quay by water, on a 25 m grid, inside the edge's current
    const cell = 25, lim = FAR.half - 250, n = Math.floor((2 * lim) / cell) + 1, at = (i) => -lim + i * cell;
    const water = new Uint8Array(n * n);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) water[j * n + i] = deep(at(i), at(j)) ? 1 : 0;
    const idx = (x, z) => Math.round((z + lim) / cell) * n + Math.round((x + lim) / cell);
    const dist = new Float64Array(n * n).fill(Infinity), heap = [];
    const push = (d, k) => { heap.push([d, k]); let c = heap.length - 1; while (c) { const p = (c - 1) >> 1; if (heap[p][0] <= heap[c][0]) break; [heap[p], heap[c]] = [heap[c], heap[p]]; c = p; } };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let c = 0; for (;;) { const l = 2 * c + 1, r = l + 1; let m = c; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === c) break; [heap[m], heap[c]] = [heap[c], heap[m]]; c = m; } } return top; };
    const from = idx(W.x, W.z), to = idx(H.dock.x, H.dock.z);
    dist[from] = 0; push(0, from);
    while (heap.length) {
      const [d, k] = pop();
      if (d > dist[k]) continue;
      const i = k % n, j = (k - i) / n;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        const ii = i + di, jj = j + dj, kk = jj * n + ii;
        if ((!di && !dj) || ii < 0 || jj < 0 || ii >= n || jj >= n || !water[kk]) continue;
        const nd = d + cell * Math.hypot(di, dj);
        if (nd < dist[kk]) { dist[kk] = nd; push(nd, kk); }
      }
    }
    const route = dist[to];
    expect(water[from] && water[to] && Number.isFinite(route), "there is no way by water from the way in to the harbour's quay");

    // ---- against tools/far-baseline.json
    const base = {
      about: "The far sea (Phase 24) as World(FAR.seed, 'far') builds it: tools/check.mjs far holds it to this. Written by `node tools/check.mjs far write` when the far sea is meant to change.",
      seed: FAR.seed, half: FAR.half, reefs: far.reefs.length, cairn: C?.id ?? null, harbour: [q(H.x), q(H.z), q(H.dock.x), q(H.dock.z)],
      islands: islands.map((I) => ({ id: I.id, x: q(I.x), z: q(I.z), r: q(I.r), look: look(I), seed: I.seed, form: I.form?.kind || 'round', plan: I.port ? null : planFor(I).plan, moves: I.moves, tier: I.port ? null : difficultyFor(I).tier })),
    };
    const FILE = join(ROOT, 'tools', 'far-baseline.json');
    const text = (B) => JSON.stringify(B, null, 0).replace(/\},\{/g, '},\n{').replace('"islands":[', '"islands":[\n') + '\n';
    if (write === 'write') { (await import('node:fs')).writeFileSync(FILE, text(base)); }
    if (!existsSync(FILE)) errors.push('tools/far-baseline.json is missing: `node tools/check.mjs far write` writes it');
    else {
      const B = JSON.parse(readFileSync(FILE, 'utf8'));
      const moved = base.islands.filter((I, k) => JSON.stringify(I) !== JSON.stringify(B.islands[k]));
      expect(B.seed === base.seed && B.half === base.half && B.reefs === base.reefs && B.cairn === base.cairn && JSON.stringify(B.harbour) === JSON.stringify(base.harbour) && B.islands.length === base.islands.length && !moved.length,
        `the far sea is not the one tools/far-baseline.json has${moved.length ? ` (${moved.length} islands differ, the first ${moved[0].id})` : ''}: run \`node tools/check.mjs far write\` only if it was meant to change`);
    }

    // ---- its zones and bands (FAR_SEA): a calm pocket round the harbour, the Outer Swell along every edge, no home waters
    const M = Z.FAR_SEA, S = (x, z) => M.seaAt(x, z);
    expect(Z.seaNamed('far') === M && Z.seaNamed('home') === Z.HOME_SEA && Z.HOME_SEA.zones === Z.SEA_ZONES, 'seaNamed does not give each sea its own rules');
    const hz = M.zones.find((Q) => Q.id === 'harbour'), edge = M.zones.find((Q) => Q.edge);
    expect(hz && hz.x === H.x && hz.z === H.z && hz.shallow === 1 && !hz.severity, 'the harbour\'s calm water is not round the harbour');
    expect(M.zones.every((Q) => !Q.landmark) && M.zones.findIndex((Q) => Q.edge) === M.zones.length - 1, 'the far sea has a landmark\'s zone, or its edge band is not its last row');
    expect(edge && edge.severity && edge.inner <= FAR.half - 250 && edge.outer >= FAR.half && edge.inner - (edge.fadeIn ?? edge.fade) > Math.abs(W.x), 'the Outer Swell should be full from before the edge\'s current to the edge, and start past the way in');
    const roundH = Array.from({ length: 48 }, (_, a) => [H.x + Math.cos((a / 48) * Math.PI * 2) * (H.bound + 100), H.z + Math.sin((a / 48) * Math.PI * 2) * (H.bound + 100)]);
    expect(roundH.every(([x, z]) => !S(x, z).rough && S(x, z).shallow === 1), 'the harbour is in rough water, or out of its calm');
    expect(S(H.x, H.z).wave === hz.wave && M.bandAt(H.x, H.z) === 'coastal' && M.bandAt(W.x, W.z) === 'open', 'the harbour should be calm and coastal, the way in open sea');
    let homeBand = 0;
    for (let x = -FAR.half; x <= FAR.half; x += 250) for (let z = -FAR.half; z <= FAR.half; z += 250) if (M.bandAt(x, z) === 'home') homeBand++;
    expect(!homeBand, `the far sea has home waters at ${homeBand} points`);
    expect(S(FAR.half - 100, 0).rough === 1 && S(-FAR.half + 100, 0).rough === 1 && S(0, FAR.half - 100).rough === 1, 'the far sea\'s edges, near and far, are not rough');
    const kk = [1, 1, 0];
    for (const Q of M.zones) {
      expect(Q.fade >= 200 && (Q.fadeIn ?? Q.fade) >= 200, `far ${Q.id}: a fade under 200 m`);
      let last = [...M.waveFactors(Q.x, Q.z, kk)], worst = 0;
      for (let d = 1; d <= Q.outer + Q.fade + 50; d++) { const v = M.waveFactors(Q.x + d, Q.z, kk); worst = Math.max(worst, ...v.map((u, j) => Math.abs(u - last[j]))); last = [...v]; }
      expect(worst <= 0.008, `far ${Q.id}: the waves step by ${worst.toFixed(4)} in one metre`);
    }
    const compared = zonesAgree(M, ROUGH, errors);
    expect(Z.SEA_ZONE_GLSL === Z.HOME_SEA.glsl && M.glsl !== Z.SEA_ZONE_GLSL, 'the shaders should be drawing the home sea, and the far sea have zone code of its own');

    // ---- every far island laid out by its plan (spread so no two neighbours share one) and climbed, to its flower too
    const climber = await testClimber();
    const byPlan = {};
    let secs = 0, flowers = 0;
    for (const I of ord) {
      const c = planFor(I), P = PLANS[c.plan], what = `far island ${I.id} (${look(I)}, ${I.form?.kind || 'round'}, ${c.plan})`;
      byPlan[c.plan] = (byPlan[c.plan] || 0) + 1;
      expect(I.plan === c.plan && P && (!P.kinds || P.kinds.includes(I.form?.kind || 'round')) && (!P.biomes || P.biomes.includes(I.biome)), `${what}: a plan that doesn't suit its coast or its biome`);
      expect(!(I.form && c.plan === 'climb'), `${what}: a shaped island on Climb`);
      for (const J of ord) if (J.id > I.id && planFor(J).plan === c.plan && Math.hypot(I.x - J.x, I.z - J.z) < 1500) errors.push(`far islands ${I.id} and ${J.id} are ${Math.round(Math.hypot(I.x - J.x, I.z - J.z))} m apart and both laid out by ${c.plan}`);
      // (its own move first, one its plan can lay there, and after it ones its plan lays after that: 18.5c)
      expect(I.moves.length <= MOST[difficultyFor(I).tier] && (!I.moves.length || movesOpen(I).includes(I.moves[0]) || movesAfter(I, null).includes(I.moves[0])), `${what}: moves ${I.moves}, which its plan can't lay there`);
      for (const m of I.moves.slice(1)) expect([...movesAfter(I, I.moves[0]), ...movesAfter(I, null)].includes(m), `${what}: ${m}s after its ${I.moves[0]}, which its plan can't lay there`);
      const L = await worldLayout(I, Math.atan2(W.z - I.z, W.x - I.x));
      if (L.plan !== c.plan || !L.validation.ok) { errors.push(`${what}: ${L.plan !== c.plan ? 'laid out by ' + L.plan : L.validation.errors.slice(0, 2).join('; ')}`); continue; }
      const laid = new Set(L.modules.map((m) => m.type));
      expect(!I.moves.length || !BUILT.includes(I.moves[0]) || laid.has(I.moves[0]), `${what}: about ${I.moves[0]}s first, and lays none`);
      for (const m of BUILT) expect(!laid.has(m) || I.moves.includes(m), `${what}: a ${m}, on an island not about ${m}s`);
      const level = { ...L, groundAt: L.T.groundAt, groundTag: L.T.groundTag, waterY: 0 }, route = generatedRoute(L);
      secs += climber(level, route, what, errors, 3);
      const k = flowerOf(I), F = L.flower;
      if (!k) { errors.push(`${what}: no flower grows on it`); continue; }
      if (!F) { errors.push(`${what}: the ${k} has no place on its level`); continue; }
      let nodes = [...route, { type: 'ground', x: F.x, y: F.y, z: F.z }];
      if (F.from) {
        let best = 0;
        route.forEach((p, i) => { if (Math.hypot(p.x - F.from[0], p.z - F.from[1]) < Math.hypot(route[best].x - F.from[0], route[best].z - F.from[1])) best = i; });
        nodes = [...route.slice(0, best + 1), { type: 'ground', x: F.from[0], z: F.from[1], y: L.T.groundAt(F.from[0], F.from[1]) }, nodes[nodes.length - 1]];
      }
      secs += climber(level, nodes, `${what}, to the ${F.place} ${k}`, errors, 3);
      flowers++;
    }
    expect(far.ports.every((I) => !flowerOf(I)), 'a far port has a flower');
    const biomes = {};
    for (const I of ord) (biomes[I.biome] ||= []).push(I);
    for (const [b, list] of Object.entries(biomes)) for (const m of BUILT) {
      expect(list.filter((I) => I.moves[0] === m).length <= moveCap(list.length), `far ${b}: the ${m} is the own move of more islands than ${moveCap(list.length)}`);
      expect(list.filter((I) => I.moves.includes(m)).length <= moveCapAll(list.length), `far ${b}: more islands about ${m}s than ${moveCapAll(list.length)}`);
    }

    // ---- provisions: the slowest sails (the first sails, in the lightest wind, beating dead into it all the way, at the
    // share of the best speed made good debug-income.js takes) reach the harbour from the way in on full lockers with a
    // day to spare, the crossing out paid for
    const pos = source[join(SRC, 'boat.js')].match(/export function pointOfSail\(a\) \{([\s\S]*?)\n\}/)?.[1];
    const winds = [...(source[join(SRC, 'weather.js')].match(/export const WEATHER = \{([\s\S]*?)\n\};/)?.[1] || '').matchAll(/wind: ([\d.]+)/g)].map((m) => +m[1]);
    const practical = Number(source[join(SRC, 'debug-income.js')].match(/const PRACTICAL = ([\d.]+);/)?.[1]);
    const speedK = source[join(SRC, 'boat.js')].includes('wind.strength * 15 * up.sail');
    if (!pos || !winds.length || !practical || !speedK) errors.push("can't read the boat's speed rule (boat.js), the winds (weather.js) or PRACTICAL (debug-income.js): update this check");
    let slowest = 0, reach = null;
    if (pos && winds.length && practical) {
      const lerp = (a, b, t) => a + (b - a) * t, pointOfSail = new Function('lerp', `return (a) => {${pos}\n}`)(lerp);
      let up = 0;
      for (let a = 0; a <= Math.PI / 2; a += 0.005) up = Math.max(up, pointOfSail(a) * Math.cos(a));
      slowest = Math.min(...winds) * up * 15 * UPGRADES.find((U) => U.key === 'sail').tiers[0].value * practical;
      reach = R.lockersReach(route, slowest);
      expect(reach.spare >= FAR.stores.spare, `the slowest sails (${slowest.toFixed(2)} m/s) take ${reach.days.toFixed(2)} days over the ${Math.round(route)} m to the harbour, leaving ${reach.spare.toFixed(2)} of ${FAR.stores.lockers} after the crossing: a day to spare is wanted`);
    }
    const full = R.buyStores(0, R.storesPrice(FAR.stores.lockers), 99);
    expect(full.stores === FAR.stores.lockers && full.gold === 0 && R.storesPrice(FAR.stores.lockers) === FAR.stores.lockers * FAR.stores.day, 'full lockers should cost lockers × a day\'s price, and fill them');
    const some = R.buyStores(0, FAR.stores.day * 3 + 50, 8), topped = R.buyStores(7.5, 10000, 8), none = R.buyStores(2, FAR.stores.day - 1, 3);
    expect(some.bought === 3 && some.gold === 50 && topped.bought === 0 && topped.stores === 7.5 && none.bought === 0 && none.gold === FAR.stores.day - 1, 'buying provisions: whole days, as many as the gold pays and the lockers hold');
    expect(R.useStores(8, DAY_LENGTH) === 7 && R.useStores(0.5, DAY_LENGTH * 3) === 0 && R.useStores(1, -50) === 1 && R.storesOut(0) && !R.storesOut(0.01), 'provisions go by the day and never below nothing');
    expect(R.afterCrossing(FAR.stores.lockers) === FAR.stores.lockers - FAR.stores.crossing && R.afterCrossing(1) === 0, 'the crossing out takes its days from the lockers');

    // ---- who may cross: only his ship, launched and sailed with Grandma, with stores aboard; your own boat is turned as ever
    const ready = { stage: LAUNCHED, sail: SAIL.done };
    expect(R.mayCross({ ship: 'own', stores: 8, restore: ready }) === 'own' && R.mayCross({ ship: 'his', stores: 8, restore: { stage: LAUNCHED, sail: SAIL.back } }) === 'notYet'
      && R.mayCross({ ship: 'his', stores: 8, restore: null }) === 'notYet' && R.mayCross({ ship: 'his', stores: FAR.stores.crossing, restore: ready }) === 'stores'
      && R.mayCross({ ship: 'his', stores: FAR.stores.crossing + 1, restore: ready }) === null, 'who may cross the edge is not: his ship only, after the sail with Grandma, with more than the crossing\'s stores aboard');
    const edgeCode = source[join(SRC, 'boat.js')].match(/\/\/ world edge[\s\S]*?half - 20\);/)?.[0] || '';
    expect(/const half = world\.half \?\? WORLD_HALF, edge = half - EDGE;/.test(edgeCode) && !/\bship\b|stores|crossing\s*\?/.test(edgeCode.replace(/^\s*\/\/.*$/gm, '')), "the edge's current (boat.js) should turn every ship at its own sea's edge (world.half), his included: only the crossing (far.js) takes her past it");

    // ---- how a voyage ends: home with the gold when the stores run out or you turn; a wreck loses the gold, at the last far port docked at
    const end = (why, f) => JSON.stringify(R.voyageEnds(why, f));
    expect(end('stores', {}) === '{"port":"home","gold":"kept"}' && end('turn', { last: 'far:0' }) === '{"port":"home","gold":"kept"}'
      && end('wreck', { last: null }) === '{"port":"home","gold":"lost"}' && end('wreck', undefined) === '{"port":"home","gold":"lost"}' && end('wreck', { last: 'far:0' }) === '{"port":"far:0","gold":"lost"}', 'a voyage ends at the wrong port, or keeps the wrong gold');

    // ---- names: what may be typed; suggestions from the game's own parts, never one in use in either sea; a record kept by id
    const ok = ["Gran's Rest", 'Mary-Jane Key', 'Île des Pins', 'x'.repeat(FAR.names.most), '  Wide   Cay  '], bad = ['', '   ', '<b>Cay</b>', 'x'.repeat(FAR.names.most + 1), '1234', 'Rock & Roll', "''", '--', 'Cay;', null, undefined];
    for (const s of ok) expect(R.cleanName(s) === s.replace(/\s+/g, ' ').trim(), `"${s}" should be a name`);
    for (const s of bad) expect(R.cleanName(s) === null, `"${s}" should not be a name`);
    const used = R.namesInUse(before.islands.map((I) => I.name), Object.values(SECRET_ISLANDS), [NAMES.old, NAMES.new, before.wreck?.name], { 'far:3': 'Gull Rock' });
    expect(R.nameInUse('gull  rock', used) && R.nameInUse('Port Haven', used) && R.nameInUse(SECRET_ISLANDS.tumbledown, used), 'namesInUse should fold case and spaces, and hold every name in the home sea');
    let suggested = 0;
    for (const I of [...islands, ...before.islands.slice(0, 40)]) {
      const s = R.suggestNames(I, used);
      suggested += s.length;
      expect(s.length === 3 && new Set(s).size === 3 && s.every((x) => R.cleanName(x) === x && !R.nameInUse(x, used)) && JSON.stringify(R.suggestNames(I, used)) === JSON.stringify(s), `island ${I.id}: suggestions ${JSON.stringify(s)} (three, names, none in use, the same each time)`);
    }
    expect(R.recordKey('far', islands[5]) === 'far:5' && R.recordKey('far', { ...islands[5], name: 'Anything' }) === 'far:5' && R.recordKey('home', before.islands[5]) === 5, "an island's record should be kept by its id (far:<id> out there), never by its name");

    // ---- the save's record (24.2 wires it in): an old save has none, and is in the home sea with nothing open
    const blank = R.normalizeFar(undefined);
    expect(JSON.stringify(blank) === JSON.stringify({ open: false, trips: 0, stores: 0, names: {}, seen: [], map: null, finished: null, cairn: false, harbour: false, ports: [], last: null, raced: null, quay: false, greet: 0, house: 0, lamp: false, told: [] }) && R.seaOfSave(undefined) === 'home' && R.seaOfSave('far') === 'far' && R.seaOfSave('elsewhere') === 'home', 'an old save should be in the home sea with nothing open');
    const junk = R.normalizeFar({ open: 'yes', trips: -3, stores: 40, names: { 'far:2': ' Fair  Isle ', 'far:3': '<script>', 7: 'Home Rock' }, seen: ['far:1', 'far:1', 4], house: 9, told: ['own', 'own', 'notYet', 3] });
    expect(!junk.open && junk.trips === 0 && junk.stores === FAR.stores.lockers && JSON.stringify(junk.names) === '{"far:2":"Fair Isle"}' && junk.seen.join() === 'far:1' && junk.house === FAR.house.shares && junk.told.join() === 'own', `a bad record should be made good: ${JSON.stringify(junk)}`);

    // ---- the house: three shares, each paid once, only after the Deep and once the harbour is found
    expect(R.nextShare({ harbour: true, house: 0 }, false) === null && R.nextShare({ harbour: false, house: 0 }, true) === null, 'the house can be paid for before the Deep, or before the harbour is found');
    let rec = { ...blank, harbour: true }, gold = FAR.house.share * FAR.house.shares + 10;
    const paid = [];
    for (let i = 0; i < FAR.house.shares + 2; i++) { const p = R.payShare(rec, gold, true); rec = p.far; gold = p.gold; paid.push(p.paid); }
    expect(paid.join() === [...Array.from({ length: FAR.house.shares }, (_, i) => i + 1), '', ''].join() && gold === 10 && rec.house === FAR.house.shares, `the house's shares: paid ${paid.join()}, ${gold} gold left`);
    expect(R.payShare({ ...blank, harbour: true }, FAR.house.share - 1, true).paid === null, 'a share was paid without the gold for it');

    const game = await farGame(far, before, errors);
    const chart = await farChart(far, before, errors);
    const cairn = await farCairn(far, before, climber, errors);
    const port = await farHarbour(far, before, errors);
    const villages = await farVillages(far, before, (I) => dist[idx(I.x + Math.cos(I.dock.angle) * (I.dock.endR + 40), I.z + Math.sin(I.dock.angle) * (I.dock.endR + 40))], (m) => R.lockersReach(m, slowest).spare, errors);

    const told = (o) => Object.entries(o).map(([k, v]) => `${v} ${k}`).join(', ');
    return { errors, note: `${game}; ${chart}; ${cairn}; ${port}; ${villages}; the home sea unmoved with the far sea built; ${islands.length} far islands (${told(islands.reduce((o, I) => ((o[look(I)] = (o[look(I)] || 0) + 1), o), {}))}) and ${far.reefs.length} reefs as tools/far-baseline.json has them; the cairn on island ${C?.id}, ${C && Math.round(shore(C))} m from the way in; the harbour ${Math.round(route)} m from it by water, open water off its quay at ${quay} points; ${ord.length} islands by their plans (${told(byPlan)}), all laid out and climbed and ${flowers} to their flowers, ${Math.round(secs / Math.max(1, ord.length))} s each; the far sea's shader and CPU agree at ${compared} points; the slowest sails ${slowest.toFixed(2)} m/s, ${reach ? reach.days.toFixed(2) : '?'} days to the harbour, ${reach ? reach.spare.toFixed(2) : '?'} to spare on full lockers (${R.storesPrice(FAR.stores.lockers)} gold); ${suggested} names suggested, none in use` };
  },
};

/**
 * The far harbour as a port (Phase 24.6b: far-harbour.js, far-port.js, far-sable.js; the `far` group): its three piers and
 * the great gate in the water, Sable's race in, the words of the board, the house and the pier, the save, and that nothing
 * there goes by its island's number, which is Port Haven's too. Pushes what is wrong onto `errors`; returns a note.
 */
async function farHarbour(far, home, errors) {
  const expect = (ok, what) => { if (!ok) errors.push(what); };
  const HB = await load('far-harbour.js'), R = await load('far-rules.js'), { FAR, AGROUND, SIZE_SCALE } = await load('config.js');
  const { FAR_TEXT: T } = await load('far-text.js'), { SEAS } = await load('story-text.js'), { migrate } = await load('save.js');
  const src = (f) => source[join(SRC, f)] || '', I = far.harbour, G = HB.gateOf(I), piers = HB.piersOf(I), D = I.dock;
  const out = (p) => (p.x - I.x) * Math.cos(D.angle) + (p.z - I.z) * Math.sin(D.angle);

  // ---- three piers, the dock's own in the middle, each reaching water a boat floats in, the way to each clear of the others
  expect(piers.length === 3 && piers[1].o === 0 && piers.every((P, i) => !i || P.o - piers[i - 1].o > 16), `the harbor should have three piers side by side: ${piers.map((P) => P.o).join(', ')}`);
  // ---- the great gate: its posts the only things to hit, room for any ship between them and under the beam, square to the dock
  const posts = HB.gateRocks(I), hits = I.rocks.filter((k) => k.gate);
  expect(posts.length === 2 && hits.length === 2 && hits.every((k, i) => Math.hypot(k.x - posts[i].x, k.z - posts[i].z) < 0.01), "the great gate's two posts should be in the harbour's rocks (world.js)");
  const gap = Math.hypot(hits[0].x - hits[1].x, hits[0].z - hits[1].z) - hits[0].r - hits[1].r, scale = Math.max(...(SIZE_SCALE || [1.6]), 1.6);
  expect(gap > 8 * scale, `the great gate is ${gap.toFixed(1)} m between its posts: too narrow to sail through`);
  expect(FAR.roads.gate.clear >= 20, `the great gate's beam is ${FAR.roads.gate.clear} m over the water: a mast would hit it`);
  const gx = I.x + G.x, gz = I.z + G.z;
  expect(!far.rockHit(gx, gz, gap / 2 - 0.5) && far.heightAt(gx, gz) < AGROUND - 1, 'the middle of the great gate is not clear water');
  let clear = 0;
  for (const P of piers) for (let k = 0; k <= 20; k++) {   // from the gate to each pier's head, a hull's breadth of water all the way
    const f = k / 20, a = D.angle, ex = I.x + Math.cos(a) * (P.endR + 8) + Math.sin(a) * P.o, ez = I.z + Math.sin(a) * (P.endR + 8) - Math.cos(a) * P.o, x = gx + (ex - gx) * f, z = gz + (ez - gz) * f;
    if (far.heightAt(x, z) < AGROUND && !far.rockHit(x, z, 3)) clear++; else { errors.push(`the way from the great gate to the pier at ${P.o} m runs aground ${Math.round(f * 100)}% of the way in`); break; }
  }
  expect(I.rocks.filter((k) => !k.gate).every((k) => Math.hypot(k.x - gx, k.z - gz) > 40), "a rock stands in the great gate's way");

  // ---- Sable's race in: from off the last island, through the gate, to the third pier, on open water
  const last = HB.lastIsland(far), M = HB.meetingPlace(far), C = HB.raceIn(far, M.x, M.z), water = HB.knownWater(far), [gate, finish] = C.gates;
  expect(last && last !== I && !last.port, 'there is no last island before the harbour');
  expect(far.heightAt(M.x, M.z) < -6 && !far.rockHit(M.x, M.z, 20), 'Sable waits for you on land or a rock');
  expect(C.gates.length === 2 && gate.bare && Math.hypot(gate.x - gx, gate.z - gz) < 0.01 && gate.r < gap / 2 + 1, "the race's first mark should be the great gate, between its posts, with no buoy");
  expect(far.heightAt(finish.x, finish.z) < AGROUND - 1 && !far.rockHit(finish.x, finish.z, 6) && out(finish) > piers[2].endR + 8 && out(finish) < out({ x: gx, z: gz }) - 15, 'the race should end in open water inside the gate, off the third pier');
  expect(!water.rockHit(hits[0].x, hits[0].z, 3) && far.rockHit(hits[0].x, hits[0].z, 3), "Sable's helm should know the gate's posts, and no other rock less");
  const leg = Math.hypot(gate.x - M.x, gate.z - M.z), hx = (gate.x - M.x) / leg, hz = (gate.z - M.z) / leg;
  for (let d = 0; d < leg - 30; d += 15) for (const o of [-14, 0, 14]) { const x = M.x + hx * d - hz * o, z = M.z + hz * d + hx * o; if (far.heightAt(x, z) > -4 || far.rockHit(x, z, 3)) { errors.push(`the race in is over shoal or rock ${Math.round(d)} m from its start`); d = 1e9; break; } }
  expect(leg > 600 && leg < 2200, `the race in is ${Math.round(leg)} m to the gate: about a minute's sailing, not more`);
  const B = HB.redwingBerth(I);
  expect(far.heightAt(B.x, B.z) < 0 && Math.hypot(B.x - D.x, B.z - D.z) > 14, `the Redwing's berth is ${Math.hypot(B.x - D.x, B.z - D.z).toFixed(0)} m from yours, or aground`);

  // ---- the harbour's talk and Sable's lines: every one is said, and only when it should be
  const S = FAR.house.shares, over = (f, done, days = 12) => new Set(Array.from({ length: days }, (_, i) => R.harborTalk(f, done, i + 1)));
  const named = { 'far:1': 'A', 'far:2': 'B', 'far:3': 'C' }, said = [over({}, false), over({ house: 0 }, true), over({ house: S }, true), over({ house: S, names: named }, true)].map((s) => [...s].sort().join());
  expect(said.join('|') === 'sails,shut|sails,sold|lit,sails|chart,lit,sails', `the harbor's talk by where things stand: ${said.join(' | ')}`);
  expect(Object.keys(T.harbor.talk).every((k) => T.harbor.talk[k].title && T.harbor.talk[k].text && said.join().includes(k)), 'a line of harbor talk is never said, or has no words');
  const n = T.sable.pier.length, lines = (house) => new Set(Array.from({ length: 20 }, (_, i) => R.pierLine({ house }, n, i + 1)));
  expect(lines(0).size === n && Math.max(...lines(0)) === n - 1 && lines(S).size === n + 1 && T.sable.up, "Sable's lines by the pier: all of them come round, and the last only once they sleep at the house");
  // ---- the words are all there, and none names what the game never names; no line is left unused
  const words = [T.harbor.name, T.harbor.banner, T.harbor.found, T.harbor.wake, ...T.sable.hail, T.sable.prompt, T.sable.win, T.sable.lose, ...T.sable.pier, T.sable.up, T.house.title, T.house.text, T.house.pay, ...T.house.shares, ...T.house.paid, SEAS.pocket];
  expect(words.every((w) => typeof w === 'string' && w.length > 2) && T.sable.quay.length === 3 && T.house.light.length === 2 && T.house.shares.length === S && T.house.paid.length === S && SEAS.pocket.startsWith(T.harbor.name), "a line of the harbour's is missing, or there isn't one for each share");
  const icons = src('ui/icons.js');
  for (const c of [...T.sable.quay, ...T.house.light]) expect(c.title && c.text && new RegExp(`^  ${c.art}: \\(`, 'm').test(icons), `the card "${c.title}" has no words, or no picture (${c.art}) in ui/icons.js`);
  const port = src('far-port.js'), sable = src('far-sable.js'), used = port + sable + src('far.js') + src('world.js') + src('ui/port.js') + src('ui/far-chart.js');
  // (a port's own banner, found and wake are asked for through wordsOf: the villages' are the same three)
  for (const k of ['wordsOf(I).banner', 'wordsOf(I).found', 'wordsOf(I).wake']) expect(used.includes(k), `${k} is never used`);
  for (const k of ['harbor.talk', 'house.paid', 'house.light', 'sable.quay', 'sable.pier', 'sable.up', 'house.pay']) expect(new RegExp(`\\b${k.replace('.', '\\.')}\\b`).test(used), `FAR_TEXT.${k} is never used`);
  for (const k of ['title', 'goal', 'hail', 'prompt', 'win', 'lose']) expect(new RegExp(`\\bT\\.${k}\\b`).test(sable), `FAR_TEXT.sable.${k} is never used`);
  const tpl = (await load('town-east-hill.js')).HILL_HOUSE;
  expect(Object.keys(tpl).length === S + 1 && tpl.hill3.lamp > 0 && !tpl.hill0.lamp && !tpl.hill1.lamp && !tpl.hill2.lamp, "the house should have a look for each share, and its lamp only with the last");

  // ---- the harbour's island is number 0, as Port Haven is: docking there leaves the home sea's records alone
  const game = src('game.js'), body = (name) => game.match(new RegExp(`^  (?:async )?${name}\\([^)]*\\) \\{[\\s\\S]*?^  \\}`, 'm'))?.[0] || '';
  expect(I.id === home.home.id, 'the harbour no longer shares its number with Port Haven (then this group, and far-port.js, say something untrue)');
  expect(/if \(far\) this\.far\.port\.tied\(I\); else s\.savePort = I\.id;/.test(body('arriveAtPort')) && /emit\(far \? 'farDock' : 'dock', I\)/.test(body('arriveAtPort')), "docking at the far harbour should leave savePort and the home sea's 'dock' alone (game.js arriveAtPort)");
  expect(/if \(this\.far\?\.out\) this\.far\.port\.left\(\); else this\.events\.emit\('setSail'/.test(body('setSail')) && /if \(!far\) this\.events\.emit\('respawn'/.test(body('respawn')), "leaving the far harbour, or coming to there, should not be the home sea's 'setSail' or 'respawn'");
  expect(!/emit\('(dock|setSail|respawn)'/.test(port + sable), "the far harbour should not say the home sea's 'dock', 'setSail' or 'respawn'");
  const board = src('ui/port.js').match(/^  refreshQuests\([\s\S]*?^  \}/m)?.[0] || '';
  expect(board.indexOf('far?.port.here === port') > 0 && board.indexOf('far?.port.here === port') < board.indexOf('.board('), "the far harbour's board should come before the home sea's jobs, which go by a port's number (ui/port.js)");
  const walk = src('towns.js').match(/^export const WALKABLE = new Set\(\[([^\]]*)\]\);$/m)?.[1] || '';
  expect(walk && !walk.includes(I.name), `${I.name} can be walked: that is the second half of 24.6b (then drop this line)`);

  // ---- the save: what the harbour keeps comes through a save and a reload; nonsense is made good; an old save has none
  const kept = { harbour: true, last: 'far:0', raced: 'won', quay: true, greet: 14, house: 2, lamp: false }, thro = R.normalizeFar(JSON.parse(JSON.stringify({ ...R.normalizeFar(undefined), ...kept })));
  expect(Object.entries(kept).every(([k, v]) => thro[k] === v), `the harbour's record doesn't come through a save: ${JSON.stringify(thro)}`);
  const bad = R.normalizeFar({ last: 'home', raced: 'maybe', quay: 1, greet: -4, lamp: 'yes', house: -2 });
  expect(bad.last === null && bad.raced === null && !bad.quay && bad.greet === 0 && !bad.lamp && bad.house === 0, `a bad record of the harbour's should be made good: ${JSON.stringify(bad)}`);
  const old = migrate({ v: 2, banked: 5, savePort: 0, discovered: [0], far: { open: true, trips: 2, stores: 3, names: named, seen: ['far:0'], cairn: true, harbour: false, house: 0, told: [] }, sea: 'far', voyage: null });
  expect(old.sea === 'far' && old.far.trips === 2 && old.far.cairn && Object.keys(old.far.names).length === 3 && old.far.last === null && old.far.raced === null, 'a save from before the harbour could be docked at (24.5) should keep its far sea, with nothing of the harbour done');
  // the island as the save has the house: mended by the world, laid out by it
  expect(far.mendHouse(2) && far.harbour.house === 2 && !far.mendHouse(2) && far.mendHouse(0), 'world.js mendHouse should set the house on the hill, and say when it changed');
  return `the harbor's gate ${gap.toFixed(0)} m wide with ${clear} points of clear water on to its three piers; Sable's race in ${Math.round(leg)} m from off island ${last.id}; ${words.length} lines and ${T.sable.quay.length + T.house.light.length} cards`;
}

/**
 * The two fishing villages as ports (Phase 24.7: farPorts in far-rules.js, world.js placeVillages, far-port.js; the `far`
 * group): the islands the rule gives and no others, round, with a dock and open water off it and a way to it on full
 * lockers; their words as docs/far-sea-text.md has them, each said; the save (found, last docked at, an old save's name on
 * one let go), a wreck coming to one, and nothing there but talk. `route(I)` is the metres by water from the way in to off its quay, and
 * `spare(m)` the days left on the slowest sails. Pushes what is wrong onto `errors`; returns a note.
 */
async function farVillages(far, home, route, spare, errors) {
  const expect = (ok, what) => { if (!ok) errors.push(what); };
  const R = await load('far-rules.js'), { FAR, AGROUND } = await load('config.js'), { FAR_TEXT, wordsOf } = await load('far-text.js');
  const { migrate } = await load('save.js'), { flowerOf, flowerFrom } = await load('ashore/flowers.js');
  const src = (f) => source[join(SRC, f)] || '', V = FAR.villages, both = Object.entries(far.villages), notes = [];

  // ---- the rule gives the same two islands in a world already built, by the numbers the save knows them by
  const again = R.farPorts(far.islands);
  expect(both.length === 2 && both.every(([k, I]) => again[k] === I && I.id === V.ids[k] && R.VILLAGE_KEYS[k] === `far:${I.id}` && R.recordKey('far', I) === R.VILLAGE_KEYS[k]), `the villages are not where farPorts puts them, or FAR.villages.ids is out of date: ${both.map(([k, I]) => `${k} ${I.id}`)}`);
  expect(far.ports.length === 3 && far.ports[1] === far.villages.north && far.ports[2] === far.villages.south && far.villages.north.z < 0 && far.villages.south.z > 0, 'the far sea should have three ports: the harbour, the northern village and the southern');
  expect(R.villageOf(far.harbour) === null && home.islands.every((I) => R.villageOf(I) === null), 'the harbour, or an island at home, is taken for a village');
  const doc = readFileSync(join(ROOT, 'docs', 'far-sea-text.md'), 'utf8').replace(/\*\*/g, '').replace(/\s+/g, ' ');
  for (const [k, I] of both) {
    const T = FAR_TEXT.villages[k], D = I.dock, what = `${T.name} (far island ${I.id})`;
    expect(I.name === T.name && I.port && !I.form && !I.plan && !I.moves.length && !I.piece && !I.russet && !I.hisCairn && I.biome === { north: 'cold', south: 'tropical' }[k], `${what}: should be a plain round port in its own ground`);
    const next = Math.min(...far.islands.filter((J) => J !== I).map((J) => Math.hypot(I.x - J.x, I.z - J.z) - I.r - J.r));
    expect(I.r >= V.r && next >= V.apart && Math.hypot(I.x - FAR.wayIn.x, I.z - FAR.wayIn.z) - I.r >= V.wayIn, `${what}: too small (${Math.round(I.r)} m), too near another island (${Math.round(next)} m) or by the way in`);
    // open water off the quay, and the way there from the way in with a day to spare
    let shoal = 0;
    for (let a = -0.2; a <= 0.201; a += 0.1) for (let d = D.endR + 15; d <= D.endR + 200; d += 15) { const x = I.x + Math.cos(D.angle + a) * d, z = I.z + Math.sin(D.angle + a) * d; if (far.heightAt(x, z) > AGROUND - 1 || far.rockHit(x, z, 8)) shoal++; }
    expect(!shoal, `${what}: ${shoal} points of shoal or rock off its quay`);
    expect(far.zones.seaAt(D.x, D.z).rough === 0, `${what}: its dock is in rough water`);
    const m = route(I);
    expect(Number.isFinite(m) && spare(m) >= FAR.stores.spare, `${what}: ${Math.round(m)} m from the way in by water, ${spare(m).toFixed(2)} days to spare on the slowest sails`);
    // its words: as approved, one a day and every one said
    expect(wordsOf(I) === T && [T.name, T.banner, T.found, T.wake, ...T.talk.flatMap((c) => [c.title, c.text])].every((s) => s && doc.includes(s)), `${what}: its words are not as docs/far-sea-text.md has them`);
    const said = Array.from({ length: 30 }, (_, i) => R.villageTalk(T.talk.length, i + 1));
    expect(T.talk.length === 3 && new Set(said.slice(0, 3)).size === 3 && said.every((n, i) => n === said[i % 3]), `${what}: its talk should come round one a day: ${said.join()}`);
    // the save: found by its key; a wreck comes to it; an old save's name and sight of the bare island let go, the rest kept
    const key = R.recordKey('far', I), kept = R.normalizeFar(JSON.parse(JSON.stringify({ ...R.normalizeFar(null), ports: [key], last: key, seen: [key] })));
    expect(R.portFound(kept, I) && !R.portFound(kept, far.harbour) && !R.portFound(R.normalizeFar(null), I) && kept.last === key && kept.seen.includes(key), `${what}: found or last docked at doesn't come through a save`);
    expect(JSON.stringify(R.voyageEnds('wreck', kept)) === JSON.stringify({ port: key, gold: 'lost' }), `${what}: a wreck after docking there should come to it`);
    const old = migrate({ v: 2, banked: 5, savePort: 0, discovered: [0], sea: 'far', far: { open: true, trips: 1, stores: 3, names: { [key]: 'Fair Isle', 'far:3': 'Gull Rock' }, seen: [key, 'far:3'], harbour: true, last: 'far:0' }, voyage: null });
    expect(!(key in old.far.names) && old.far.names['far:3'] === 'Gull Rock' && old.far.seen.join() === 'far:3' && old.far.last === 'far:0' && old.far.harbour && !old.far.ports.length, `${what}: an old save should let go of the name and sight of its island, and nothing else: ${JSON.stringify(old.far)}`);
    expect(!flowerOf(I) && flowerFrom(I), `${what}: should have no flower now, and still say which grew there, for a page pressed before it was a village`);
    notes.push(`${T.name} on island ${I.id}, ${Math.round(m)} m by water (${spare(m).toFixed(1)} days to spare)`);
  }
  expect(R.normalizeFar({ ports: ['far:3', 'far:7', 'far:7', 4, null] }).ports.join() === 'far:7' && R.normalizeFar({ ports: 'far:7' }).ports.length === 0, 'a bad list of villages found should be made good');

  // ---- nothing but talk there: no work, no house, no Sable; and by their keys, never their bare numbers (some home island's too)
  const port = src('far-port.js');
  expect(/houseCard\(\) \{\s*const n = this\.atHarbour \?/.test(port) && /if \(!this\.atHarbour \|\|/.test(port) && /\|\| this\.scene \|\| !this\.atHarbour\) return;/.test(port), "the house, Sable's line and the quay's cards should be the harbour's alone (far-port.js atHarbour)");
  expect(/for \(const I of this\.far\.world\.ports\)/.test(port) && /R\.ports\.push\(key\)/.test(port), 'every far port should be docked at, and a village found by its key (far-port.js)');
  const walk = src('towns.js').match(/^export const WALKABLE = new Set\(\[([^\]]*)\]\);$/m)?.[1] || '';
  expect(walk && both.every(([, I]) => !walk.includes(I.name)), 'a village can be walked: that is the second half of 24.7 (then drop this line)');
  return notes.join('; ');
}

/**
 * The far sea's game side (Phase 24.2: far.js, far-crossing.js, far-text.js; the `far` group): which sea is live, the
 * edge and the crossing, the save, provisions bought and used, the lines. `far` and `home` are the two
 * Worlds. Pushes what is wrong onto `errors`; returns a note.
 */
async function farGame(far, home, errors) {
  const expect = (ok, what) => { if (!ok) errors.push(what); };
  const { FAR, WORLD_HALF, EDGE, DAY_LENGTH } = await load('config.js');
  const R = await load('far-rules.js');
  const Z = await load('sea-zones.js');
  const Wv = await load('waves.js');
  const { migrate } = await load('save.js');
  const { FAR_TEXT } = await load('far-text.js');
  const src = (f) => source[join(SRC, f)] || '';
  const game = src('game.js'), farJs = src('far.js'), crossJs = src('far-crossing.js');

  // ---- which sea is live: the waves follow the sea the crossing makes live, on the CPU and in every shader that follows it
  const H = Z.HOME_SEA, F = Z.FAR_SEA, P = far.harbour, k = [1, 1, 0];
  expect(Wv.waveSea() === H, 'the waves should follow the home sea until a crossing says otherwise');
  const hf = [...H.waveFactors(P.x, P.z, k)], ff = [...F.waveFactors(P.x, P.z, k)], plain = [0, 2200];
  const same = JSON.stringify(H.waveFactors(plain[0], plain[1], k)) === JSON.stringify(F.waveFactors(plain[0], plain[1], k));
  Wv.updateWaves(37.5, 0.8, 0.6, 1);
  const homeH = Wv.waveHeight(P.x, P.z), homePlain = Wv.waveHeight(plain[0], plain[1]);
  const mat = Wv.followSea({ vertexShader: `a\n${Wv.WAVE_GLSL}\nb`, fragmentShader: `${Wv.WAVE_GLSL}`, needsUpdate: false });
  Wv.setWaveSea(F);
  const farH = Wv.waveHeight(P.x, P.z), farPlain = Wv.waveHeight(plain[0], plain[1]);
  const onFar = mat.needsUpdate && mat.vertexShader.includes(F.glsl) && mat.fragmentShader.includes(F.glsl) && !mat.vertexShader.includes(H.glsl) && Wv.waveUniforms.uSeaZone.value === F.at;
  const late = Wv.followSea({ vertexShader: Wv.WAVE_GLSL, fragmentShader: '' });
  const lateOk = late.vertexShader.includes(F.glsl);
  Wv.setWaveSea(H);
  const back = mat.vertexShader === `a\n${Wv.WAVE_GLSL}\nb` && mat.fragmentShader === Wv.WAVE_GLSL && Wv.waveUniforms.uSeaZone.value === Z.ZONE_AT && Wv.waveHeight(P.x, P.z) === homeH;
  expect(JSON.stringify(hf) !== JSON.stringify(ff) && farH !== homeH && same && farPlain === homePlain, `the CPU's waves don't follow the live sea: at the far harbour ${homeH.toFixed(3)} m at home, ${farH.toFixed(3)} m out there (their zones ${JSON.stringify(hf)} and ${JSON.stringify(ff)})`);
  expect(onFar && lateOk && back, "a shader that follows the sea (waves.js followSea) isn't given the live sea's zone code and centres, or isn't given the home sea's back");
  expect((src('ocean.js').match(/followSea\(/g) || []).length === 1 && (src('world.js').match(/= followSea\(ringMaterial\(/g) || []).length === 2, "the ocean's shader and the surf's (world.js) should follow the live sea");
  expect(/setWaveSea\(W\.zones\)/.test(farJs) && /setShoreMap\(/.test(farJs) && /g\.streamer = /.test(farJs), 'far.js useSea should switch the waves, the shallows and the islands drawn');
  // the sea loop asks the live sea's world and zones; everything kept by an island's id stays on the home world
  expect(/get seaWorld\(\) \{ return this\.far\?\.out \? this\.far\.world : this\.world; \}/.test(game)
    && /boat\.simulate\([^;]*this\.seaWorld/.test(game) && /const Z = this\.seaWorld\.zones;/.test(game) && /this\.seaWorld\.near\(b\.x, b\.z\)/.test(game)
    && !/\b(bandAt|zoneWeather)\(/.test(game.replace(/Z\.(bandAt|zoneWeather)\(/g, '')), "game.js's sea loop should sail, weather and treasure-hunt the live sea (seaWorld, its zones)");
  expect(/const home = this\.mode !== 'title' && !this\.far\?\.away;/.test(game) && /const away = !!this\.far\?\.away;/.test(game), "out there the home sea's systems and spots should keep still (game.js: far.away)");
  expect(/seaWorld/.test(src('rough-water.js')) && /g\.far\?\.away/.test(src('rough-water.js')), 'rough water should ask the live sea for open water, and send no growler past the edge');

  // ---- the edge: every edge of the home sea leads out, only the far sea's near (west) edge leads home; its current is boat.js's
  const at = EDGE - 10; // (in the current)
  const homeEdges = [[WORLD_HALF - at, 0], [-WORLD_HALF + at, 300], [100, WORLD_HALF - at], [0, -WORLD_HALF + at]].map(([x, z]) => R.edgeLeadsTo('home', x, z, WORLD_HALF));
  const farEdges = [[-FAR.half + at, 0], [FAR.half - at, 0], [0, FAR.half - at], [0, -FAR.half + at], [-FAR.half + at, FAR.half - at - 50]].map(([x, z]) => R.edgeLeadsTo('far', x, z, FAR.half));
  expect(homeEdges.every((t) => t === 'far') && farEdges.join() === 'home,,,,home' && R.edgeLeadsTo('home', 0, 0, WORLD_HALF) === null && R.edgeLeadsTo('far', FAR.wayIn.x, FAR.wayIn.z, FAR.half) === null,
    `the edges lead to the wrong places: home ${homeEdges.join()}, far (west, east, south, north, north-west) ${farEdges.join()}`);
  const ways = [[1, 0, Math.PI / 2], [-1, 0, -Math.PI / 2], [0, 1, 0], [0, -1, Math.PI]];
  expect(ways.every(([x, z, h]) => R.outward(x * 5000, z * 5000) === h) && FAR.wayIn.heading === R.outward(5000, 0), 'the way out across an edge is not straight across it');
  expect(!R.inCurrent(FAR.wayIn.x, FAR.wayIn.z, FAR.half) && R.inCurrent(WORLD_HALF - EDGE + 1, 0, WORLD_HALF) && !R.inCurrent(WORLD_HALF - EDGE - 1, 0, WORLD_HALF), "the way in is in the far edge's current, or the current is not EDGE from the edge");
  expect(/mayCross\(\{ ship: st\.restore\?\.ship, stores: this\.R\.stores, restore: st\.restore \}\)/.test(farJs) && /edgeLeadsTo\(this\.live/.test(farJs), 'far.js should offer the crossing only where an edge leads somewhere, and only to a ship mayCross lets through');

  // ---- the crossing: two days on, out; home at dusk if it can; the crossing's days taken only at its end; the scene ends where it should
  const out = R.crossingEnds('far', 12, 0.3), home1 = R.crossingEnds('home', 12, 0.3), home2 = R.crossingEnds('home', 12, 0.9);
  expect(out.day === 12 + FAR.stores.crossing && out.dayT === 0.3 && home1.day === 12 && home1.dayT === FAR.crossing.dusk && home2.day === 12 && home2.dayT === 0.9, 'the calendar after a crossing: out, the crossing\'s days on; home, at dusk if it is not past it');
  expect(FAR.crossing.seconds >= 40 && FAR.crossing.seconds <= 90 && FAR.crossing.close + FAR.crossing.lift < FAR.crossing.seconds, "the crossing's scene should be about a minute, the haze in and out inside it");
  const run = (FAR.crossing.seconds - FAR.crossing.close) * FAR.crossing.speed, runStart = FAR.wayIn.x - run;
  expect(-runStart < FAR.half - EDGE && far.heightAt(runStart, FAR.wayIn.z) < -3 && !far.rockHit(runStart, FAR.wayIn.z, 10), `the crossing's run in to the way in starts at x ${Math.round(runStart)}: it should be open water inside the far edge's current`);
  expect(/R\.stores = afterCrossing\(R\.stores\)/.test(farJs) && /R\.open = true;/.test(farJs) && /R\.trips\+\+/.test(farJs) && /crossingEnds\(to, st\.day, st\.dayT\)/.test(crossJs), "far.js should take the crossing's days from the lockers at its end, and open the edge; the scene should move the calendar by crossingEnds");
  expect(/voyageEnds\(C\.why === 'stores' \? 'stores' : 'turn', R\)/.test(farJs) && /voyageEnds\('wreck', this\.R\)/.test(farJs) && /this\.far\?\.away\) this\.wreckPort = this\.far\.wrecked\(\)/.test(game), 'the crossing home and a wreck out there should end as voyageEnds says');

  // ---- provisions by the day: used only out there, at the helm; out, the crew turn her for home
  let st = FAR.stores.lockers, days = 0, gone = null;
  for (let t = 0; t < DAY_LENGTH * 12; t += 1 / 30) { st = R.useStores(st, 1 / 30); if (R.storesOut(st)) { gone = t; break; } days = Math.max(days, R.daysLeft(st)); }
  expect(gone != null && Math.abs(gone - DAY_LENGTH * FAR.stores.lockers) < 1 && R.daysLeft(FAR.stores.lockers - 0.01) === FAR.stores.lockers && R.daysLeft(0.001) === 1 && R.daysLeft(0) === 0, `full lockers should last ${FAR.stores.lockers} days of ${DAY_LENGTH} s (gone after ${gone} s)`);
  expect(/if \(!this\.out \|\| this\.crossing \|\| g\.mode !== 'sailing'\) return;\s*const was = daysLeft\(R\.stores\);\s*R\.stores = useStores\(R\.stores, dt\);/.test(farJs) && /storesOut\(R\.stores\)[\s\S]{0,80}this\.cross\('home', 'stores'\)/.test(farJs), 'provisions should go by the second only out there at the helm, and running out should turn her for home');
  expect(/buyStores\(R\.stores, st\.banked, days\)/.test(farJs) && /st\.restore\?\.ship !== 'his'/.test(farJs) && /shelfAt\(I\) \{ return !!I && \(I === this\.game\.world\.home && canSwitch\([^)]*\) \|\| !!this\.world\?\.ports\.includes\(I\)\); \}/.test(farJs), 'provisions should be bought at Port Haven once she has sailed with Grandma, and at a far port, and nowhere else; for his ship only');

  // ---- the save: an old save is home with nothing open; out there, a reload is out there; mid-crossing, at the edge it left
  const old = migrate({ banked: 5, discovered: [0] });
  expect(old.sea === 'home' && JSON.stringify(old.far) === JSON.stringify(R.normalizeFar(null)), 'an old save should load in the home sea with nothing of the far sea open');
  const there = migrate(JSON.parse(JSON.stringify({ sea: 'far', far: { open: true, trips: 1, stores: 3.5, seen: ['far:15'] }, voyage: { x: -3900, z: 40, heading: 1.5 } })));
  expect(there.sea === 'far' && there.far.open && there.far.stores === 3.5 && there.far.seen.join() === 'far:15', 'a save out there should load out there, its stores and what was seen kept');
  const from = { from: 'home', x: WORLD_HALF - 200, z: 12, heading: Math.PI / 2 };
  const mid = R.voyageAt('home', { x: 9000, z: 0, heading: 0 }, from), midFar = R.voyageAt('far', { x: -4500, z: 0, heading: 1 }, { ...from, from: 'far', x: -4800 });
  const plainAt = R.voyageAt('far', { x: 10, z: 20, heading: 3 });
  expect(mid.sea === 'home' && mid.x === from.x && mid.z === from.z && mid.heading === from.heading && midFar.sea === 'far' && midFar.x === -4800 && plainAt.sea === 'far' && plainAt.x === 10, 'a save mid-crossing should be at the edge it left, in the sea it left');
  expect(R.edgeLeadsTo(mid.sea, mid.x, mid.z, WORLD_HALF) === 'far', 'a save mid-crossing out should load at an edge that leads out again');
  expect(/sea: 'home', far: normalizeFar\(null\)/.test(game) && /d\.sea = s\.sea; d\.far = s\.far;/.test(game) && /s\.sea = seaOfSave\(d\.sea\); s\.far = normalizeFar\(d\.far\);/.test(game)
    && /this\.far \? this\.far\.voyageAt\(\)/.test(game) && /d\.sea = at\.sea;/.test(game) && /if \(this\.far\?\.load\(v\)\)/.test(game) && /d\.far = normalizeFar\(d\.far\);\s*d\.sea = seaOfSave\(d\.sea\);/.test(src('save.js')),
  'the save should carry state.sea and state.far (freshState, knowledge, continueGame, migrate), a voyage should be saved where voyageAt says, and a save out there loaded out there');
  expect(/game\.mode === 'crossing'\) game\.saveVoyage\(\)/.test(src('main.js')), 'closing the tab mid-crossing should save the voyage (at the edge it left)');

  // ---- far islands ashore (24.4): landed on from the sea out there, their records and flowers by their far key, named from the beach
  const ashoreSrc = src('ashore/ashore.js');
  expect(/const out = !!this\.far\?\.out && !this\.far\.crossing;/.test(game) && /\(!away \|\| out\) && this\.ashore/.test(game) && !/this\.far\.interaction\(/.test(game), 'out there a far island should be landed on as any island is (ashore.interaction), with no stand-in prompt at sea');
  expect(/this\.game\.seaWorld\.near\(x, z\)/.test(ashoreSrc), 'the landing should look for an island in the sea the boat is in (game.seaWorld)');
  expect(/keyOf\(I\) \{ return recordKey\(this\.far \? 'far' : 'home', I\); \}/.test(ashoreSrc) && /const k = this\.keyOf\(I\);\s*return \(A\[k\] =/.test(ashoreSrc), 'a far island\'s record should be kept under its far key (ashore.js progress, keyOf)');
  expect(/id = this\.ashore\.keyOf\(I\)/.test(src('ashore/flower-play.js')), 'a far island\'s flower should be picked under its far key (flower-play.js)');
  expect(/if \(this\.far\) this\.offerName\(I\);/.test(ashoreSrc) && /this\.game\.far\.landed\(I\)/.test(ashoreSrc), 'standing on a far island\'s beach should bring up its naming card (far.landed)');
  expect(/this\.far \? null : this\.game\.rival\?\.landEncounter\(I\)/.test(ashoreSrc) && /!this\.far \? quests\.itemsOn|quests && !this\.far \?/.test(ashoreSrc), 'no race and no quest item should wait on a far island (their ids are the far sea\'s own)');

  // ---- the lines (far-text.js, the approved words): every one asked for, by its key, somewhere
  const users =['far.js', 'far-port.js', 'far-sable.js', 'world.js', 'ui/port.js', 'far-crossing.js', 'ui/stores.js', 'ui.js', 'game.js', 'ui/far-chart.js', 'ui/book.js', 'ashore/cairn-play.js'].map(src).join('\n');
  const leaves = [];
  const walk = (o, path) => { for (const [k, v] of Object.entries(o)) { if (Array.isArray(v) || typeof v === 'string') leaves.push([...path, k]); else walk(v, [...path, k]); } };
  walk(FAR_TEXT, []);
  // (the harbour's talk is asked for by the key harborTalk gives: farHarbour asks that every one is said)
  const unused = leaves.filter((p) => p[1] !== 'talk' || p.length < 4).filter((p) => !p.every((k) => new RegExp(`[.\\[]${k}\\b|'${k}'`).test(users)));
  expect(!unused.length, `far-text.js lines nothing asks for: ${unused.map((p) => p.join('.')).join(', ')}`);
  // (as docs/far-sea-text.md has them: a line changed in one is changed in both)
  const doc = readFileSync(join(ROOT, 'docs', 'far-sea-text.md'), 'utf8').replace(/\n> ?/g, ' ').replace(/\s+/g, ' ');
  for (const k of ['name', 'banner', 'prompt', 'eyebrow', 'title', 'page', 'sign', 'after']) expect(doc.includes(FAR_TEXT.cairn[k]), `his cairn's ${k} is not as docs/far-sea-text.md has it: "${FAR_TEXT.cairn[k]}"`);
  expect(!/^\W*placeholder/im.test(src('far-text.js')), 'far-text.js holds the approved words: no line should be a placeholder');

  return `the waves on the live sea (${farH.toFixed(2)} m at the far harbour out there, ${homeH.toFixed(2)} m with the home sea's zones), the edges, the crossing, provisions (${FAR.stores.lockers} days last ${FAR.stores.lockers * DAY_LENGTH} s), saves old, out there and mid-crossing, ${leaves.length} lines all used`;
}

/**
 * His last cairn (Phase 24.5: ashore/far-cairn.js, ashore/cairn-play.js; the `far` group): on one far island and no
 * other in either sea; from eight landings on dry sand near where you land, clear of everything there, and walked to
 * by the test climber from the landing; on the beach at sea, towards the way in; its page kept in the save and shown
 * escaped; the island's name his, nobody's to give or use again. Pushes what is wrong onto `errors`; returns a note.
 */
async function farCairn(far, home, climber, errors) {
  const expect = (ok, what) => { if (!ok) errors.push(what); };
  const { FAR, ASHORE } = await load('config.js');
  const { CAIRN, CAIRN_AT_SEA, LIFTED, STONES, PAGE_Y, cairnAtSea } = await load('ashore/far-cairn.js');
  const { drawnHeight } = await load('island-forms.js');
  const { FAR_TEXT } = await load('far-text.js');
  const R = await load('far-rules.js');
  const src = (f) => source[join(SRC, f)] || '';
  const I = far.cairn, W = FAR.wayIn;

  // ---- one island has it, and it has no name but his
  expect([...far.islands, ...home.islands].filter((J) => J.hisCairn).length === 1 && I.hisCairn, "his cairn should be on the cairn's island and no other, in either sea");
  expect(!I.name && !home.islands.some((J) => J.name === FAR_TEXT.cairn.name || J.name === FAR_TEXT.harbor.name) && R.cleanName(FAR_TEXT.cairn.name) === FAR_TEXT.cairn.name, `${FAR_TEXT.cairn.name} or ${FAR_TEXT.harbor.name} is an island in the home sea already`);
  const farJs = src('far.js'), pageJs = src('ui/far-chart.js');
  expect(/called\(I\) \{ return nameOf\(this\.R, I\) \|\| \(I\?\.hisCairn \? T\.cairn\.name : I\?\.port \? I\.name : null\); \}/.test(farJs) && /I\.hisCairn && T\.cairn\.banner/.test(farJs), "far.js should call the cairn's island by his name for it, and say so as it is sighted");
  expect(/if \(I\.hisCairn\) \{ this\.drawHisName\(/.test(pageJs) && /T\.chart\.his/.test(pageJs), "the far page should letter the cairn's island in his hand, named by him");

  // ---- ashore, landed on from every eighth of the way round
  let walked = 0, furthest = 0;
  for (let k = 0; k < 8; k++) {
    const what = `his cairn, landed on from ${k * 45}° round`, L = await worldLayout(I, Math.atan2(W.z - I.z, W.x - I.x) + (k * Math.PI) / 4), C = L.hisCairn;
    if (!C) { errors.push(`${what}: no place for it`); continue; }
    const from = Math.hypot(C.x - L.spawn.x, C.z - L.spawn.z);
    furthest = Math.max(furthest, from);
    expect(C.place === 'shore' && L.T.groundTag(C.x, C.z) === 'sand' && L.T.groundAt(C.x, C.z) > 0.2, `${what}: it should stand on dry sand (${C.place}, ${L.T.groundTag(C.x, C.z)}, ${L.T.groundAt(C.x, C.z).toFixed(2)} m)`);
    expect(from < 20, `${what}: ${from.toFixed(1)} m from where you land, too far to come on by yourself`);
    const near = (p, r) => p && Math.hypot(p.x - C.x, p.z - C.z) < CAIRN.r + r;
    expect(!near(L.piece, L.piece?.r || 0) && !near(L.flower, 0.8) && !near(L.spawn, ASHORE.radius), `${what}: on top of the set piece, the flower or where you land`);
    const reach = Math.hypot(C.stand.x - C.x, C.stand.z - C.z);
    expect(reach <= CAIRN.r + CAIRN.near && reach > STONES[0][0] + ASHORE.radius && Math.abs(L.T.groundAt(C.stand.x, C.stand.z) - C.y) < 0.6, `${what}: where you stand to look at it, you can't lift its stone`);
    // the walk to it, on the level with its stones and pole in it, and a step in to where the stone is lifted
    const level = { ...L, colliders: [...L.colliders, ...(L.piece?.colliders || []), ...C.colliders], groundAt: L.T.groundAt, groundTag: L.T.groundTag, waterY: 0 };
    const node = (x, z) => ({ type: 'ground', x, z, y: L.T.groundAt(x, z) }), route = generatedRoute(L), bad = errors.length;
    let on = 0;
    if (C.way.length) route.forEach((p, i) => { if (Math.hypot(p.x - C.way[0][0], p.z - C.way[0][1]) < Math.hypot(route[on].x - C.way[0][0], route[on].z - C.way[0][1])) on = i; });
    climber(level, [...route.slice(0, on + 1), ...C.way.map(([x, z]) => node(x, z)), node(C.stand.x, C.stand.z)], what, errors, 3);
    if (errors.length === bad) walked++;
  }
  expect(LIFTED.stand > STONES[0][0] && PAGE_Y > 0.8 && PAGE_Y < 1.4, 'the top stone should be in reach of the hands of someone standing at the stack');

  // ---- at sea: on the beach, above the water, on the side you come from
  const at = cairnAtSea(I, drawnHeight(I)), d = Math.hypot(W.x - I.x, W.z - I.z);
  expect(at && at.y > 0.4 && at.y < 3 && (at.x * (W.x - I.x) + at.z * (W.z - I.z)) / d > I.r * 0.4, `at sea it should stand on the beach that faces the way in: ${JSON.stringify(at)}`);
  expect(/if \(F\.hisCairn\) this\.buildCairnSea\(/.test(src('world.js')) && CAIRN_AT_SEA > 1, 'world.js should build it at sea, on its island');

  // ---- the page: kept the first time it is read and saved at once, there to read again, his words as text; old saves have not read it
  const play = src('ashore/cairn-play.js'), story = src('ui/story.js');
  expect(/first = !R\.cairn;\s*if \(first\) \{\s*R\.cairn = true;[\s\S]{0,80}g\.saveVoyage\(\);/.test(play) && /page: \{ text: T\.page, sign: T\.sign \}/.test(play) && /if \(first\) g\.ui\.toast\(T\.after/.test(play), 'the page should be kept and saved the first time it is read, and shown every time');
  expect(/esc\(page\.text\)/.test(story) && /esc\(page\.sign\)/.test(story), 'showFound should escape a page and its sign-off');
  expect(R.normalizeFar({ open: true, trips: 2 }).cairn === false && R.normalizeFar({ cairn: true }).cairn === true && R.normalizeFar(JSON.parse(JSON.stringify(R.normalizeFar({ cairn: true })))).cairn === true, 'whether the page has been read should be kept in state.far, and an old save has not read it');
  return `his cairn on island ${I.id} (${FAR_TEXT.cairn.name}) and no other, on sand ${furthest.toFixed(1)} m at most from the landing, walked to from ${walked} of 8 landings, at sea on the beach ${at?.y.toFixed(1)} m up`;
}

/**
 * The chart's far page and naming (Phase 24.3: far-rules.js, far.js, ui/far-chart.js; the `far` group): which islands
 * you name and what a name may be, a name kept by the island's id and changed only in port, the map finished once
 * every one is named, the page's grid inked and kept, the save, names shown escaped, and the home chart as it was.
 * `far` and `home` are the two Worlds. Pushes what is wrong onto `errors`; returns a note.
 */
async function farChart(far, home, errors) {
  const expect = (ok, what) => { if (!ok) errors.push(what); };
  const { FAR_TEXT } = await load('far-text.js');
  const { FAR, SECRET_ISLANDS } = await load('config.js');
  const R = await load('far-rules.js');
  const { NAMES } = await load('eruption-text.js');
  const { migrate } = await load('save.js');
  const src = (f) => source[join(SRC, f)] || '';
  const farJs = src('far.js'), chartJs = src('ui/chart.js'), pageJs = src('ui/far-chart.js'), game = src('game.js');

  // ---- which islands you name: every one but the harbour and the two villages (their towns' names) and his cairn's (he named it); no reef
  const mine = far.islands.filter((I) => R.nameable(I, far));
  expect(!R.nameable(far.harbour, far) && !R.nameable(far.cairn, far) && far.reefs.every((I) => !R.nameable(I, far)) && Object.values(far.villages).every((I) => !R.nameable(I, far)) && mine.length === far.islands.length - 4,
    `the islands you name should be every far island but the harbour, the villages and the cairn's (${mine.length} of ${far.islands.length})`);

  // ---- a name: made good, never one in use in either sea, kept by the island's id; its own name is not in its way
  const used = (rec) => R.namesInUse(home.islands.map((I) => I.name), Object.values(SECRET_ISLANDS), [NAMES.old, NAMES.new, home.wreck?.name, FAR_TEXT.cairn.name, FAR_TEXT.harbor.name, FAR_TEXT.villages.north.name, FAR_TEXT.villages.south.name], rec.names);
  const A = mine[0], B = mine[1], rec0 = R.normalizeFar(null);
  const a = R.giveName(rec0, A, "  Gran's   Rest ", used(rec0), far);
  expect(a.name === "Gran's Rest" && a.far.names[`far:${A.id}`] === "Gran's Rest" && Object.keys(rec0.names).length === 0 && R.nameOf(a.far, A) === "Gran's Rest" && R.nameOf(a.far, B) === null,
    `a name should be made good and kept under the island's record key, the record it came from untouched: ${JSON.stringify(a)}`);
  const why = (rec, I, text) => R.giveName(rec, I, text, used(rec), far).why || null;
  expect(why(a.far, B, "gran's  REST") === 'taken' && why(a.far, B, 'Port Haven') === 'taken' && why(a.far, B, SECRET_ISLANDS.ridge) === 'taken' && why(a.far, B, NAMES.new) === 'taken' && why(a.far, B, FAR_TEXT.cairn.name) === 'taken' && ['harbor', 'villages.north', 'villages.south'].every((k) => why(a.far, B, k.split('.').reduce((o, p) => o[p], FAR_TEXT).name) === 'taken'),
    'a name in use, in either sea, should not be given to another island');
  expect(why(a.far, A, "GRAN'S REST") === null && why(a.far, B, '<b>x</b>') === 'bad' && why(a.far, B, '') === 'bad' && why(a.far, B, 'x'.repeat(FAR.names.most + 1)) === 'bad'
    && why(a.far, far.harbour, 'Fine Name') === 'not' && why(a.far, far.cairn, 'Fine Name') === 'not' && Object.values(far.villages).every((I) => why(a.far, I, 'Fine Name') === 'not'),
    "an island's own name should not stand in its way; a name that can't be one, or an island you don't name, should be refused");
  const re = R.giveName(a.far, A, 'Kettle Rock', used(a.far), far);
  expect(re.far && R.nameOf(re.far, A) === 'Kettle Rock' && Object.keys(re.far.names).length === 1 && R.recordKey('far', A) === `far:${A.id}`, 'a renamed island should keep one name, under the same record key');
  expect(R.mayRename('docked') && !R.mayRename('sailing') && !R.mayRename('ashore') && !R.mayRename('crossing'), 'a name should be changed in port only, never at sea');

  // ---- the map finished: once every island you name has a name, on the day of the last, and kept
  let rec = rec0, now = 0, day = 0;
  for (const [i, I] of mine.entries()) {
    const n = R.giveName(rec, I, R.suggestNames(I, used(rec))[0], used(rec), far);
    if (!n.far) { errors.push(`island ${I.id} could not be given its own first suggestion (${n.why})`); break; }
    rec = n.far;
    const f = R.finishMap(rec, far, 10 + i);
    if (f.now) { now++; day = f.far.finished; }
    rec = f.far;
    if (i < mine.length - 1 && (R.mapFinished(rec, far) || rec.finished)) { errors.push(`the map is finished with ${i + 1} of ${mine.length} named`); break; }
  }
  const counted = R.namedCount(rec, far);
  expect(now === 1 && day === 10 + mine.length - 1 && R.mapFinished(rec, far) && counted.named === mine.length && counted.of === mine.length, `the map should be finished once, on the day of the last name (${now} times, day ${day})`);
  const later = R.finishMap(R.giveName(rec, A, 'Last Look Isle', used(rec), far).far, far, 99);
  expect(!later.now && later.far.finished === day, 'a name changed after the map is finished should not finish it again, or move its day');
  expect(new Set(Object.values(rec.names).map((n) => n.toLowerCase())).size === mine.length, 'every far island should end with a name of its own');

  // ---- the page's grid: inked round the boat, kept packed, and nothing else on it
  const bits = R.blankMap(), C = FAR.map.cell, In = FAR.wayIn;
  expect(R.FAR_MAP.res * C >= FAR.half * 2 && R.inkedCells(bits) === 0 && R.unpackMap(R.packMap(bits)).every((v) => v === 0), 'a blank page should have nothing on it');
  const first = R.inkAround(bits, In.x, In.z, FAR.map.ink), again = R.inkAround(bits, In.x, In.z, FAR.map.ink);
  const want = Math.PI * (FAR.map.ink / C) ** 2;
  expect(first > want * 0.85 && first < want * 1.15 && again === 0 && R.inkedCells(bits) === first, `inking round the way in should ink the cells within ${FAR.map.ink} m once (${first}, about ${Math.round(want)} wanted; again ${again})`);
  const { cx, cz } = R.mapCell(In.x, In.z), farCell = R.mapCell(In.x + FAR.map.ink + C * 2, In.z);
  expect(R.isInked(bits, cx, cz) && !R.isInked(bits, farCell.cx, farCell.cz) && !R.isInked(bits, -1, cz) && !R.isInked(bits, R.FAR_MAP.res, cz), 'the cell the boat is in should be inked, and nothing further off or off the page');
  const corner = R.blankMap();
  R.inkAround(corner, FAR.half - 10, FAR.half - 10, FAR.map.ink); R.inkAround(corner, -FAR.half + 10, -FAR.half + 10, FAR.map.ink);
  for (let x = -FAR.half + 30; x < FAR.half; x += 40) R.inkAround(bits, x, 0, FAR.map.ink); // (a run right across the sea)
  const packed = R.packMap(bits), back = R.unpackMap(packed);
  expect(back.length === bits.length && back.every((v, i) => v === bits[i]) && packed.length < 2400 && R.inkedCells(corner) > 0, `the page should pack and unpack as it was, small (${packed.length} characters), its corners inkable`);
  const cross = [...Array(R.FAR_MAP.res).keys()].every((x) => R.isInked(bits, x, R.mapCell(0, 0).cz));
  expect(cross, 'a run right across the far sea should leave an unbroken band of ink');
  expect(['', 'not base64 !!', R.packMap(new Uint8Array(10)), null, 42].every((s) => R.inkedCells(R.unpackMap(s)) === 0 && R.unpackMap(s).length === bits.length), 'a page that is not one should unpack blank');

  // ---- the save: names, the page and the day it was finished come back as they went; an old save has none
  const saved = migrate(JSON.parse(JSON.stringify({ sea: 'far', far: { ...rec, open: true, map: packed } })));
  expect(saved.far.map === packed && saved.far.finished === day && JSON.stringify(saved.far.names) === JSON.stringify(rec.names), 'a save should keep the far page, its names and the day it was finished');
  const old = migrate({ banked: 5, discovered: [0], far: { open: true, names: { 'far:3': 'Fine Isle' } } });
  expect(old.far.finished === null && old.far.map === null && old.far.names['far:3'] === 'Fine Isle', "a save from before the far page should load with no page drawn, its names kept");
  expect(R.normalizeFar({ finished: 'soon' }).finished === null && R.normalizeFar({ finished: 0 }).finished === null && R.normalizeFar({ finished: 12.7 }).finished === 12, 'a bad finished day should be made good');

  // ---- the game's side: inked out there as she sails and kept at once; names given, kept and saved at once; changed only in port
  expect(/const now = daysLeft\(R\.stores\);\s*this\.inkWake\(dt\);/.test(farJs) && /inkAround\(this\.mapBits\(\), b\.x, b\.z, FAR\.map\.ink\)\) \{\s*this\.R\.map = packMap\(this\.bits\);/.test(farJs),
    'far.js should ink the far page round the boat only out there at the helm, and keep it in the record at once');
  expect(/this\.R\.names = r\.far\.names;/.test(farJs) && /if \(g\.mode === 'docked'\) g\.savePortState\(\); else g\.saveVoyage\(\);\s*return r\.name;/.test(farJs) && /events\.emit\('name', I, r\.name\)/.test(farJs),
    'far.js setName should keep a name in the record, save at once and say so (the `name` event)');
  expect(/if \(!mayRename\(this\.game\.mode\)\) \{ this\.game\.ui\.toast\(T\.chart\.notHere/.test(farJs) && /rename \? !own \|\| !mayRename\(g\.mode\) : own/.test(farJs), 'a name should be changed only in port, and a first name only given to an island with none');
  expect(/usedNames\(\) \{[\s\S]{0,120}namesInUse\(w\.islands\.map\(\(I\) => I\.name\), Object\.values\(SECRET_ISLANDS\), \[NAMES\.old, NAMES\.new, w\.wreck\?\.name, T\.cairn\.name, T\.harbor\.name, T\.villages\.north\.name, T\.villages\.south\.name\], this\.R\.names\)/.test(farJs),
    "the game's names in use should be every name in the home sea (its islands, the secret ones, Saltmarsh's two, the wreck), the four the far sea has already (his cairn's, the harbor's, the villages') and those given");
  expect(/if \(acts\.pause && this\.ui\.isNameOpen\)/.test(game) && /\|\| this\.ui\.isNameOpen;/.test(game) && !/noChart/.test(game), 'the naming card should stop the game while it is up and close with Escape; the chart should open out there');

  // ---- names shown escaped: never into the page as HTML unescaped (the card sets them as text, the canvas draws them)
  const htmlIn = (text) => [...text.matchAll(/innerHTML\s*=([\s\S]*?);\n/g)].flatMap((m) => [...m[1].matchAll(/\$\{([^}]*)\}/g)].map((x) => x[1]));
  const loose = [...htmlIn(pageJs), ...htmlIn(farJs)].filter((e) => !/^esc\(/.test(e.trim()));
  expect(!loose.length, `the far page and far.js should escape everything they put into the page as HTML: ${loose.join(', ')}`);
  expect([...farJs.matchAll(/\btext: ([^,}]+)/g)].every((m) => /^esc\(|^T\.name\.text$/.test(m[1].trim())), "far.js should escape every card item's text (showFound's items are HTML)");
  expect(/\.textContent = title;/.test(pageJs) && /b\.textContent = s;/.test(pageJs) && !/innerHTML/.test(pageJs.match(/showNameCard\([\s\S]*?\n  \}/)?.[0] || 'innerHTML'), 'the naming card should set its title and suggestions as text');
  expect(R.cleanName('<i>Isle</i>') === null && R.cleanName('Rock &amp; Roll') === null && R.cleanName('"Quoted"') === null, 'a name should never hold what HTML would read: only an apostrophe gets past cleanName, and it is escaped');

  // ---- the home chart: drawn as it was unless the far page is showing; the chart opens at the sea you are in
  expect(/drawMap\(now\) \{\s*if \(this\.map\.page === 'far'\) return this\.drawFarMap\(now\);/.test(chartJs) && /this\.map\.page = this\.game\.far\?\.away \? 'far' : 'home';/.test(pageJs)
    && /btn\.classList\.toggle\('hidden', !this\.farPageOpen\)/.test(pageJs) && /get farPageOpen\(\) \{ return !!\(this\.game\.state\?\.far\?\.open \|\| this\.game\.far\?\.away\); \}/.test(pageJs),
    'the chart should open at the sea you are in, the far page only past the edge, and the button to turn to it only once the edge has been crossed');
  expect(/mapHalf\(\) \{ return this\.map\.page === 'far' \? FAR\.half : WORLD_HALF; \}/.test(pageJs) && /const x0 = X\(-WORLD_HALF\), y0 = Y\(-WORLD_HALF\), ws = WORLD_HALF \* 2 \* z;/.test(chartJs),
    "the home chart should keep the home sea's size (mapHalf: WORLD_HALF on the home page)");

  return `${mine.length} far islands to name (the harbour and the cairn's are not yours), names kept by id and changed in port, the map finished on the last; the far page ${R.FAR_MAP.res}² cells of ${C} m (${packed.length} characters packed, across the sea), names shown escaped`;
}

/**
 * The ridge walk's steps met at a slant (Ridge 4): for every slab that is a step up from the one before it, either
 * way along the path and the zigzag, a walker on the lower slab steers into it from 35° off square to each side,
 * with the real controller. Returns how many were tried and where one was still on the lower slab after a second
 * and a half.
 */
function slantedSteps(L, P, CharacterController) {
  const level = { colliders: L.colliders, groundAt: L.groundAt, waterY: -50 }, stuck = [];
  let tried = 0;
  for (const [name, line] of [['main', L.main], ['zig', L.zig]]) {
    const T = L.treads.filter((t) => t.line === name).sort((a, b) => a.s - b.s);
    for (let i = 0; i + 1 < T.length; i++) for (const dir of [1, -1]) {
      const a = dir > 0 ? T[i] : T[i + 1], b = dir > 0 ? T[i + 1] : T[i];
      if (b.top - a.top < 0.12) continue;
      const q = line.at(a.s), hx = q.tx * dir, hz = q.tz * dir;
      for (const turn of [0.61, -0.61]) {
        const wx = hx * Math.cos(turn) - hz * Math.sin(turn), wz = hx * Math.sin(turn) + hz * Math.cos(turn);
        const ctl = new CharacterController(level, P);
        ctl.teleport(q.x - wx * 0.3, a.top + 0.05, q.z - wz * 0.3, Math.atan2(wx, wz));
        let up = false;
        for (let k = 0; k < 96 && !up; k++) { ctl.update(1 / 60, { wishX: wx, wishZ: wz }); up = ctl.grounded && ctl.pos.y > b.top - 0.04; }
        tried++;
        // (off the side of the path or along a railing is not stuck: only still standing on the lower slab)
        if (!up && Math.abs(ctl.pos.y - a.top) < 0.08) stuck.push(`${name} ${a.s.toFixed(1)} m ${dir > 0 ? 'on' : 'back'}, ${turn > 0 ? 'left' : 'right'}`);
      }
    }
  }
  return { tried, stuck };
}

/**
 * Walking off the ridge walk's path, with the real controller: from every other metre of every line, both ways,
 * off either side at an angle, walking or jumping, then letting go. Wherever that leaves you (dedupe by place), is
 * there a way out: does pushing and jumping in any of eight directions take you more than 1.2 m? A slot at the foot
 * of a bank, too steep to stand (so no jump) and walled by a paving edge too high to step, held you fast.
 */
function walkedOff(L, P, CharacterController) {
  const level = { colliders: L.colliders, groundAt: L.groundAt, waterY: -50 }, ends = [], stuck = [];
  let walks = 0;
  for (const [name, line] of [['main', L.main], ['zig', L.zig], ['rim', L.rim]]) for (let s = 0.5; s < line.length; s += 2) {
    const q = line.at(s);
    for (const dir of [1, -1]) for (const side of [1, -1]) for (const jump of [false, true]) {
      const hx = q.tx * dir, hz = q.tz * dir, wx = hx * 0.83 - q.tz * side * 0.56, wz = hz * 0.83 + q.tx * side * 0.56;
      const c = new CharacterController(level, P);
      c.teleport(q.x, q.y + 0.4, q.z, Math.atan2(wx, wz));
      for (let k = 0; k < 10; k++) c.update(1 / 60, {});
      for (let k = 0; k < 50; k++) c.update(1 / 60, { wishX: wx, wishZ: wz, jumpPressed: jump && k === 2, jumpHeld: jump && k < 20 });
      for (let k = 0; k < 60; k++) c.update(1 / 60, {});
      walks++;
      if (c.pos.y < L.groundAt(c.pos.x, c.pos.z) - 2) continue;
      if (!ends.some((e) => Math.hypot(e.x - c.pos.x, e.z - c.pos.z) < 0.25 && Math.abs(e.y - c.pos.y) < 0.3)) ends.push({ x: c.pos.x, y: c.pos.y, z: c.pos.z, from: `${name} ${s} m` });
    }
  }
  for (const e of ends) {
    let far = 0;
    for (let a = 0; a < 8 && far < 1.2; a++) {
      const c = new CharacterController(level, P);
      c.teleport(e.x, e.y + 0.02, e.z, 0);
      for (let k = 0; k < 120 && far < 1.2; k++) { c.update(1 / 60, { wishX: Math.sin(a * Math.PI / 4), wishZ: Math.cos(a * Math.PI / 4), jumpPressed: k % 40 === 10, jumpHeld: k % 40 >= 10 && k % 40 < 30 }); far = Math.max(far, Math.hypot(c.pos.x - e.x, c.pos.z - e.z)); }
    }
    if (far < 1.2) stuck.push(`at (${e.x.toFixed(1)}, ${e.y.toFixed(1)}, ${e.z.toFixed(1)}), off ${e.from}`);
  }
  return { walks, stuck };
}

/** How far a bump carries you on the flat if you do nothing (m), with the real controller. */
function carriedFlat(P, CharacterController) {
  const ctl = new CharacterController({ colliders: [], groundAt: () => 0, waterY: -9 }, P);
  ctl.teleport(0, 0, 0, 0);
  ctl.knock(1, 0, P.critter.push, P.critter.hop, P.critter.reel);
  for (let k = 0; k < 120; k++) ctl.update(1 / 60, {});
  return ctl.pos.x;
}

/** How high a held jump from a standstill rises (m), with the real controller. */
function jumpTop(P, CharacterController) {
  const ctl = new CharacterController({ colliders: [], groundAt: () => 0, waterY: -9 }, P);
  ctl.teleport(0, 0, 0, 0);
  let top = 0;
  for (let k = 0; k < 120; k++) { ctl.update(1 / 120, { jumpPressed: k === 0, jumpHeld: true }); top = Math.max(top, ctl.pos.y); }
  return top;
}

/**
 * The ground round a layout's crabs and gulls (ashore/critters.js), looked
 * over point by point on a finer grid than they were placed with: wherever a
 * bump can leave you (a crab's touch and a bump's reach from its line; a
 * gull's patch and a little more) is dry, level with where you stood, not
 * ice, in no gust and clear of everything you climb on. Ground well above
 * you is a rock face: you can't be knocked up it. Problems go into `errors`;
 * returns how many points it looked at.
 */
function critterGround(L, P, what, errors) {
  const C = P.critter, T = L.T, G = 0.5;
  const inPoly = (poly, x, z) => {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [xi, zi] = poly[i], [xj, zj] = poly[j];
      if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
    }
    return inside;
  };
  const wrong = (x, z, y, pieces) => {
    const h = T.groundAt(x, z);
    if (h > y + 1.2) return null;
    if (!(h >= 0.45)) return `water at ${x.toFixed(1)}, ${z.toFixed(1)}`;
    if (h < y - 1) return `a drop of ${(y - h).toFixed(1)} m at ${x.toFixed(1)}, ${z.toFixed(1)}`;
    if (L.snow && T.groundTag(x, z) === 'ice') return `ice at ${x.toFixed(1)}, ${z.toFixed(1)}`;
    const p = pieces.find((q) => inPoly(q.foot, x, z));
    if (p) return `a ${p.kind} at ${x.toFixed(1)}, ${z.toFixed(1)}`;
    const g = (L.gusts || []).find((q) => q.y < y + 2.5 && q.y + q.up > y && Math.abs((x - q.x) * q.dx + (z - q.z) * q.dz) < q.along && Math.abs((x - q.x) * q.dz - (z - q.z) * q.dx) < q.across);
    return g ? `a gust at ${x.toFixed(1)}, ${z.toFixed(1)}` : null;
  };
  let n = 0;
  const look = (name, ax, az, bx, bz, reach, y) => {
    const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1;
    // (only the pieces anywhere near)
    const far = reach + Math.hypot(dx, dz) / 2 + 0.5, pieces = L.pieces.filter((q) => q.foot.some(([fx, fz]) => Math.hypot(fx - (ax + bx) / 2, fz - (az + bz) / 2) < far));
    for (let x = Math.min(ax, bx) - reach + 0.13; x <= Math.max(ax, bx) + reach; x += G) {
      for (let z = Math.min(az, bz) - reach + 0.07; z <= Math.max(az, bz) + reach; z += G) {
        const s = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
        if (Math.hypot(x - ax - dx * s, z - az - dz * s) > reach) continue;
        n++;
        const w = wrong(x, z, y, pieces);
        if (w) { errors.push(`${what}: ${name} could bump you into ${w}`); return; }
      }
    }
  };
  for (const c of L.critters.crabs) look(`${c.id} (${c.place})`, c.ax, c.az, c.bx, c.bz, C.crab.touch + C.reach, c.y);
  for (const g of L.critters.gulls) look(`${g.id} (${g.place})`, g.x, g.z, g.x, g.z, g.r + 0.6, g.y);
  return n;
}

/**
 * A test climber: the real controller, steered by a simple pilot from node to
 * node of a route. It walks, runs at wide gaps, and jumps at a ledge too high
 * to step onto or where the footing ends. Returns
 * (level, nodes, label, errors, tries = 1) => seconds taken; problems go into
 * `errors`. With tries > 1 a missed hop is tried again from its start at the
 * other pace (walk ↔ run), as a player would; stats.retries counts them.
 * `level` needs groundAt, colliders and pieces (with footprints). Its vents
 * and crumbling pieces (hazards.js) work as in the game: on a 'launch' edge
 * the climber steps into the vent's mouth and pushes for the ledge all the
 * way up; crumbling pieces fall if it dawdles. Ice slides under it and gusts
 * push it as they do you: before a hop that a gust blows across it waits on
 * the rest for the gust to die away (stats.gusts, stats.waited). Caught on a
 * rail or a corner, it steps aside for a moment (stats.dodges). A level's
 * crabs and gulls (critters.js) are about as in the game, and bump it back
 * when it walks into them (stats.bumps, stats.swoops). A node reached by a
 * ladder (`edge: 'ladder'`, `ladder: id`) it climbs, or slides down from its
 * head (stats.ladders). A node reached by a boulder (`edge: 'push'`,
 * `boulder: id`) it gets to by pushing that boulder to its seat (stats.pushes);
 * the hop onto it is the next node. A node reached by a vine (`edge: 'vine'`,
 * `vine: id`) it gets to by jumping at that vine (or hanging on it already,
 * from the vine before), never touching the stick, and letting go a moment
 * into the stretch that takes it across (stats.vines).
 */
async function testClimber() {
  const { footGap, nodeFoot, supportAt } = await load('ashore/grove-layout.js');
  const { CharacterController } = await load('ashore/controller.js');
  const { Hazards, inGust } = await load('ashore/hazards.js');
  const { Critters } = await load('ashore/critters.js');
  const { Ladders, ladderFrame, ladderGrip } = await load('ashore/ladders.js');
  const { Boulders } = await load('ashore/boulders.js');
  const { Vines, vineFlight, vineLands } = await load('ashore/vines.js');
  const { ASHORE } = await load('config.js');
  /**
   * A vine step: to node B by the vine it names (`edge: 'vine'`). Straight at it from where it stands, a jump
   * where the ground ends, and it hangs there without pumping; a tenth of a second into the stretch in which
   * letting go takes it across (vineFlight tries each moment), it lets go, and holds the stick the way it is
   * going. Ends on the next vine, or on its feet at B. Returns what went wrong, or null; `clock.t` runs on.
   */
  const swingOn = (L, ctl, vs, B, clock) => {
    const st = vs.get(B.vine);
    if (!st) return `no vine "${B.vine}" on this level`;
    const v = st.v;
    let held = false, good = 0, wet = false;
    for (let k = 0; k < 60 * 30; k++) {
      const H = ctl.vine, p = ctl.pos;
      let input;
      if (H && H.v === v) {
        held = true;
        good = vineLands(v, H.dir, vineFlight(L, ASHORE, v, st.a, st.w, H.dir)) ? good + 1 : 0;
        // (a vine that has to be pumped: lean the way it is going until letting go will do)
        const lean = v.pump ? Math.sign(st.w || H.dir) : 0;
        input = good >= 6 ? { jumpPressed: true, wishX: v.dx * H.dir, wishZ: v.dz * H.dir } : { wishX: v.dx * lean, wishZ: v.dz * lean };
      } else if (H) break; // (on the next vine)
      else if (held) { if (ctl.grounded) break; input = { wishX: v.dx, wishZ: v.dz }; }
      else input = { wishX: v.dx, wishZ: v.dz, jumpHeld: true, jumpPressed: ctl.grounded && supportAt(L, p.x + v.dx * 0.4, p.z + v.dz * 0.4, p.y + 0.4) < p.y - 0.5 };
      if (!vs.update(1 / 60, ctl, input) && ctl.update(1 / 60, input).splashed) { wet = true; break; }
      clock.t += 1 / 60;
    }
    if (!held) return `the climber never caught vine ${v.id}${wet ? ' (it fell in the water)' : ''}`;
    if (wet) return `the climber let go of vine ${v.id} and fell in the water`;
    if (v.next != null) { if (ctl.vine?.v.id !== v.next) return `from vine ${v.id} the climber didn't catch vine ${v.next}`; }
    else if (ctl.vine || !ctl.grounded) return `the climber is still on vine ${v.id}, or in the air, after 30 s`;
    else if (Math.hypot(B.x - ctl.pos.x, B.z - ctl.pos.z) > 2.5 || Math.abs(ctl.pos.y - B.y) > 0.5) return `vine ${v.id} left the climber at ${ctl.pos.x.toFixed(1)}, ${ctl.pos.y.toFixed(1)}, ${ctl.pos.z.toFixed(1)}, not near ${B.x.toFixed(1)}, ${B.y.toFixed(1)}, ${B.z.toFixed(1)}`;
    climb.stats.vines++;
    return null;
  };
  /**
   * A push step: node B is reached by pushing the boulder it names to its seat (`edge: 'push'`). Round behind
   * it, onto its line, and lean into it along its groove; at a bend, round behind it again. One that goes on by
   * itself (off an edge, a block of ice) is left to. Returns what went wrong, or null; `clock.t` runs on.
   */
  const shove = (L, ctl, bo, B, clock) => {
    const st = bo.get(B.boulder);
    if (!st) return `no boulder "${B.boulder}" on this level`;
    const far = st.b.r + ASHORE.radius + 0.02;
    for (let k = 0; k < 60 * 40 && !st.home; k++) {
      const p = ctl.pos;
      let input = {};
      if (!st.falling && !st.sliding) {
        const t = bo.heading(st, 1);
        if (!t) return `boulder ${st.b.id} can't be pushed on from ${st.s.toFixed(1)} m along its groove`;
        const tx = t.x, tz = t.z, dx = st.x - tx * far - p.x, dz = st.z - tz * far - p.z, d = Math.hypot(dx, dz) || 1;
        const off = Math.abs((p.x - st.x) * -tz + (p.z - st.z) * tx), behind = (st.x - p.x) * tx + (st.z - p.z) * tz > 0;
        input = off < 0.45 && behind ? { wishX: tx, wishZ: tz } : { wishX: dx / d, wishZ: dz / d };
      }
      ctl.update(1 / 60, bo.update(1 / 60, ctl, input).input);
      clock.t += 1 / 60;
    }
    if (!st.home) return `the climber couldn't push boulder ${st.b.id} to its seat (after 40 s it is ${st.s.toFixed(1)} m along a groove of ${st.G.len.toFixed(1)})`;
    climb.stats.pushes++;
    return null;
  };
  /**
   * A ladder step: to node B by the ladder it names (`edge: 'ladder'`). Up: walk into its foot, the stick at
   * it, and climb until it sets you down at its head. Down: at its head take the way down that is offered,
   * and slide. Returns what went wrong, or null; `clock.t` runs on.
   */
  const rungs = (L, ctl, lad, B, clock) => {
    const l = (L.ladders || []).find((k) => k.id === B.ladder);
    if (!l) return `no ladder "${B.ladder}" on this level`;
    const f = ladderFrame(l), down = B.y < ctl.pos.y - 0.5, g = ladderGrip(l, 0, ASHORE);
    let held = false;
    for (let k = 0; k < 60 * 25; k++) {
      const p = ctl.pos;
      let input;
      if (ctl.ladder) { held = true; input = down ? { stickY: -1 } : { wishX: -f.nx, wishZ: -f.nz, stickY: 1 }; }
      else if (held) { if (ctl.grounded) break; input = {}; }
      else if (down) {
        // to the top spot, then the prompt
        const dx = l.top.x - p.x, dz = l.top.z - p.z, d = Math.hypot(dx, dz);
        if (d < 0.25 && ctl.grounded) { if (lad.headAt(ctl) !== l) return `the way down ladder ${l.id} isn't offered at its head`; lad.mount(ctl, l); continue; }
        input = { wishX: dx / (d || 1), wishZ: dz / (d || 1) };
      } else {
        // square up to the foot, then straight at it
        const dx = g.x - p.x, dz = g.z - p.z, d = Math.hypot(dx, dz);
        input = d > 0.15 ? { wishX: dx / d, wishZ: dz / d } : { wishX: -f.nx, wishZ: -f.nz, stickY: 1 };
      }
      if (!lad.update(1 / 60, ctl, input)) ctl.update(1 / 60, input);
      clock.t += 1 / 60;
    }
    if (!held) return `the climber never took hold of ladder ${l.id}`;
    if (ctl.ladder || !ctl.grounded) return `the climber is still on ladder ${l.id}, or in the air, after 25 s`;
    if (Math.hypot(B.x - ctl.pos.x, B.z - ctl.pos.z) > 0.7 || Math.abs(ctl.pos.y - B.y) > 0.3) return `ladder ${l.id} left the climber at ${ctl.pos.x.toFixed(1)}, ${ctl.pos.y.toFixed(1)}, ${ctl.pos.z.toFixed(1)}, not at ${B.x.toFixed(1)}, ${B.y.toFixed(1)}, ${B.z.toFixed(1)}`;
    climb.stats.ladders++;
    return null;
  };
  const climb = (L, nodes, label, errors, tries = 1) => {
    const ctl = new CharacterController(L, ASHORE);
    const hz = new Hazards(L, ASHORE);
    const lad = new Ladders(L, ASHORE);
    const bo = new Boulders(L, ASHORE);
    const vs = new Vines(L, ASHORE);
    const cr = L.critters ? new Critters(L, ASHORE) : null;
    const critters = () => { const ev = cr?.update(1 / 60, ctl); if (ev?.bumped) climb.stats.bumps++; if (ev?.swooped) climb.stats.swoops++; };
    ctl.teleport(nodes[0].x, nodes[0].y + 0.05, nodes[0].z, 0);
    let t = 0;
    for (let i = 1; i < nodes.length; i++) {
      const A = nodes[i - 1], B = nodes[i], wide = footGap(nodeFoot(A), nodeFoot(B)) > 1.5;
      const what = `${label}[${i}] ${A.piece?.kind || 'ground'}→${B.piece?.kind || 'ground'}`;
      // by a ladder, up or down (ladders.js)
      if (B.edge === 'ladder') {
        const clock = { t }, wrong = rungs(L, ctl, lad, B, clock);
        t = clock.t;
        if (wrong) { errors.push(`${what}: ${wrong}`); return t; }
        continue;
      }
      // by a vine (vines.js)
      if (B.edge === 'vine') {
        const clock = { t }, wrong = swingOn(L, ctl, vs, B, clock);
        t = clock.t;
        if (wrong) { errors.push(`${what}: ${wrong}`); return t; }
        continue;
      }
      // by pushing a boulder to its seat (boulders.js)
      if (B.edge === 'push') {
        const clock = { t }, wrong = shove(L, ctl, bo, B, clock);
        t = clock.t;
        if (wrong) { errors.push(`${what}: ${wrong}`); return t; }
        continue;
      }
      // a gust blows across this hop: `first` if it is the hop off the rest, where you wait
      const gust = hz.gusts.find((g) => g.hops && inGust(g, (A.x + B.x) / 2, Math.max(A.y, B.y) + 0.5, (A.z + B.z) / 2));
      const first = gust && A.piece?.id === gust.from;
      if (gust) climb.stats.gusts++;
      if (B.piece?.tag === 'ice') climb.stats.ice++;
      let problem = null;
      for (let attempt = 0; attempt < tries; attempt++) {
        if (attempt) { climb.stats.retries++; hz.reset(); ctl.teleport(A.x, A.y + 0.05, A.z, 0); }
        const run = attempt % 2 ? !wide : wide;
        problem = null;
        let held = 0, best = Infinity, still = 0, side = 0, dodge = 0;
        // wait for the lull: set off just after the gust has died away (on a second try, from the rest again)
        let wait = !!gust && (first || attempt > 0);
        for (let k = 0; ; k++) {
          if (wait && gust.state === 'calm' && gust.calm > ASHORE.gust.rest + ASHORE.gust.warn - 0.5) wait = false;
          if (wait) { ctl.update(1 / 60, {}); hz.update(1 / 60, ctl); critters(); t += 1 / 60; climb.stats.waited += 1 / 60; if (k > 60 * 20) wait = false; continue; }
          const p = ctl.pos, d0 = Math.hypot(B.x - p.x, B.z - p.z), d = d0 || 1;
          // a spot on the ground counts if you're on something just above it (a bridge's end, say; or where you stand already)
          if (ctl.grounded && d0 < 0.7 && p.y - B.y > -0.25 && p.y - B.y < (B.piece ? 0.25 : 0.6)) break;
          if (k > 60 * 25) { problem = `the climber got stuck at ${p.x.toFixed(1)}, ${p.y.toFixed(1)}, ${p.z.toFixed(1)}`; break; }
          if (p.y < Math.min(A.y, B.y) - 2.5) { problem = `the climber fell (to ${p.y.toFixed(1)} m)`; break; }
          // a launch: into the vent's mouth, then pushing for the ledge all the way up, as a player would
          const launch = B.edge === 'launch';
          const to = launch && ctl.grounded ? A : B;
          const dx = to.x - p.x, dz = to.z - p.z, dl = Math.hypot(dx, dz) || 1;
          // the footing ends if both looks ahead find nothing near (one alone may fall in a seam between joined steps)
          const ahead = Math.max(...[0.45, 0.65].map((s) => supportAt(L, p.x + (dx / dl) * s, p.z + (dz / dl) * s, p.y + 0.4)));
          const wall = B.y > p.y + ASHORE.stepUp && (B.piece ? footGap(B.piece.foot, [[p.x, p.z]]) < 0.75 : d < 1.2);
          const jump = !launch && ctl.grounded && !B.walk && (wall || ahead < p.y - 0.5); // (`walk`: a level says this stretch needs no jump, and the climber holds it to that)
          if (jump) held = 30;
          const near = launch && to === A && dl < 0.15; // (stand still in the mouth)
          // caught on a rail or a corner (no nearer for half a second on the ground): step
          // aside for a moment, one way then the other, as a player steers round it
          if (d < best - 0.03) { best = d; still = 0; } else if (ctl.grounded && !launch && (still += 1 / 60) > 0.5) { still = 0; dodge = 0.35; side = side > 0 ? -1 : 1; climb.stats.dodges++; }
          let wx = dx / dl, wz = dz / dl;
          if (dodge > 0) { dodge -= 1 / 60; wx = 0.5 * dx / dl - side * 0.85 * dz / dl; wz = 0.5 * dz / dl + side * 0.85 * dx / dl; }
          if (ctl.update(1 / 60, { wishX: near ? 0 : wx, wishZ: near ? 0 : wz, run, jumpPressed: jump, jumpHeld: held-- > 0 })?.jumped) climb.stats.jumps++;
          if (hz.update(1 / 60, ctl).launched) {
            climb.stats.launches++;
            if (B.piece?.kind === 'vent') break; // (hopped into the mouth on the way to the vent: thrown already)
          }
          critters();
          t += 1 / 60;
        }
        if (!problem) break;
      }
      if (problem) { errors.push(`${what}: ${problem}`); return t; }
    }
    return t;
  };
  climb.stats = { retries: 0, launches: 0, dodges: 0, ice: 0, gusts: 0, waited: 0, bumps: 0, swoops: 0, jumps: 0, ladders: 0, pushes: 0, vines: 0 };
  return climb;
}

/**
 * A generated layout's main route as climber nodes: a walked stretch follows
 * its walk polyline (a straight line across the meadow could cut through
 * the cliff), and the summit is the end.
 */
function generatedRoute(L) {
  const out = [];
  const same = (a, x, z) => Math.hypot(a[0] - x, a[1] - z) < 0.05;
  for (const n of L.route) {
    const prev = out[out.length - 1];
    if (prev && n.type === 'ground' && n.edge === 'walk' && prev.type === 'ground') {
      const w = L.walks.find((line) => same(line[line.length - 1], n.x, n.z));
      if (w) for (const [x, z] of w.slice(1, -1)) out.push({ type: 'ground', x, z, y: L.T.groundAt(x, z) });
    }
    out.push(n);
  }
  const last = L.walks[L.walks.length - 1];
  for (const [x, z] of last) out.push({ type: 'ground', x, z, y: L.T.groundAt(x, z) });
  return out;
}

// --------------------------------------------------------------------- main
const flags = process.argv.slice(2).filter((a) => a.startsWith('--')), [only, given] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const arg = given == null ? undefined : Number.isNaN(Number(given)) ? given : Number(given);
if (only && !checks[only]) {
  console.error(`Unknown check "${only}". Choose from: ${Object.keys(checks).join(', ')}`);
  process.exit(2);
}
if (flags.includes('--child')) await runChild(only, arg, checks[only]);
else process.exit((await runGroups(only ? [only] : Object.keys(checks), arg, { fresh: flags.includes('--fresh') })) ? 1 : 0);
