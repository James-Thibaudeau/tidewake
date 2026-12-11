// How tools/check.mjs runs its groups: each in a process of its own, several at
// a time, and not at all when nothing it read has changed since it last passed.
//
// A group runs in a child (`node tools/check.mjs --child <group>`), which keeps
// a list of everything it read: every module it imported (a module hook), every
// file it read through this module's readFileSync / existsSync / readdirSync, and
// every source file it looked at through check.mjs's `source`; looking through all
// of `files` or `source` counts as reading the whole of src/. When it passes, that
// list is kept with a hash of each file, in the cache (in the repository's
// shared git folder, so every worktree shares it). Next time, if every file on
// the list hashes the same, and check.mjs and this file are as they were, the
// group passed before on exactly these inputs, and every check is seeded, so
// it isn't run again. A failure is never kept.
//
//   TIDEWAKE_CHECK_JOBS=2 node tools/check.mjs   at most 2 groups at a time (default: half the cores, up to 6)
//   node tools/check.mjs --fresh                 run every group, cached or not
import { fork, execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import * as fs from 'node:fs';
import { registerHooks } from 'node:module';
import { availableParallelism, tmpdir } from 'node:os';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(ROOT, 'src');
const CHECK = join(ROOT, 'tools', 'check.mjs');
const KEEP = 24; // entries kept per group: one for each branch in flight, and some
const MARK = 'tidewake-check-result';

// ------------------------------------------------------------------- hashing
const sha = (data) => createHash('sha1').update(data).digest('hex');
const MISSING = '-';
/** All of src/ as check.mjs reads it (its .js files), from each file's path and hash. */
const srcHash = (pairs) => sha(pairs.map(([f, h]) => `${f} ${h}`).sort().join('\n'));
function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : e.name.endsWith('.js') ? [join(dir, e.name)] : []));
}
const own = (p) => {
  const r = relative(ROOT, resolve(p));
  return r && !r.startsWith('..') && !r.startsWith(sep) ? r.split(sep).join('/') : null;
};

const memo = new Map();
/** What one entry of a group's list is now: a file's hash, a folder's names, or all of src/. */
function fingerprint(key) {
  if (memo.has(key)) return memo.get(key);
  let v;
  if (key === 'src') v = srcHash(walk(SRC).map((f) => [own(f), fingerprint('f:' + own(f))]));
  else {
    const p = join(ROOT, key.slice(2));
    try { v = key[0] === 'f' ? sha(fs.readFileSync(p)) : sha(fs.readdirSync(p).sort().join('\n')); }
    catch (e) { v = e.code === 'EISDIR' ? 'folder' : MISSING; }
  }
  memo.set(key, v);
  return v;
}
/** check.mjs, this file and node: a cached pass holds only while these are as they were. */
const toolsKey = () => sha([fingerprint('f:tools/check.mjs'), fingerprint('f:tools/check-runner.mjs'), process.version].join(' '));

// ------------------------------------------------------------- what a group read
// While a group runs in a child: 'f:<path from the root>' (a file), 'd:<path>' (a folder's
// names) or 'src' (all of src/), each with the hash of exactly what the group was given.
let reads = null;
const note = (kind, p, hash) => { const r = reads && own(p); if (r) reads.set(kind + r, hash); };

/** node:fs's, noting what was read. */
export function readFileSync(p, ...rest) {
  let data;
  try { data = fs.readFileSync(p, ...rest); } catch (e) { note('f:', p, e.code === 'EISDIR' ? 'folder' : MISSING); throw e; }
  note('f:', p, sha(data));
  return data;
}
export function existsSync(p) {
  const there = fs.existsSync(p);
  if (reads) { let h = MISSING; if (there) { try { h = sha(fs.readFileSync(p)); } catch { h = 'folder'; } } note('f:', p, h); }
  return there;
}
export function readdirSync(p, ...rest) {
  const names = fs.readdirSync(p, ...rest);
  note('d:', p, sha(names.map((e) => e.name ?? e).sort().join('\n')));
  return names;
}

/**
 * check.mjs's `files` and `source` (read before any group runs), as views that
 * note what a group looks at: one file by name, or all of src/.
 */
export function watchSources(files, source) {
  const all = () => { if (reads && !reads.has('src')) reads.set('src', srcHash(Object.entries(source).map(([f, text]) => [own(f), sha(text)]))); };
  const one = (k) => { if (reads && typeof k === 'string') note('f:', k, Object.hasOwn(source, k) ? sha(source[k]) : MISSING); };
  const list = new Proxy(files, { get(t, k, r) { all(); return Reflect.get(t, k, r); } });
  const text = new Proxy(source, {
    get(t, k, r) { one(k); return Reflect.get(t, k, r); },
    has(t, k) { one(k); return Reflect.has(t, k); },
    ownKeys(t) { all(); return Reflect.ownKeys(t); },
  });
  return { files: list, source: text };
}

// --------------------------------------------------------------------- cache
function cacheDir() {
  let base;
  try { base = resolve(ROOT, execFileSync('git', ['rev-parse', '--git-common-dir'], { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()); }
  catch { base = tmpdir(); }
  return join(base, 'tidewake-check');
}
const readJson = (p) => { try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch { return null; } };
const writeJson = (p, v) => { // (whole or not at all: other runs read these at the same time)
  fs.mkdirSync(dirname(p), { recursive: true });
  const tmp = `${p}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(v));
  fs.renameSync(tmp, p);
};

/** The pass this group's inputs had before, or null. */
function cached(dir, name, tools) {
  const at = join(dir, name);
  let names;
  try { names = fs.readdirSync(at).filter((f) => f.endsWith('.json')); } catch { return null; }
  for (const f of names) {
    const e = readJson(join(at, f));
    if (e?.tools === tools && Object.entries(e.deps).every(([k, v]) => fingerprint(k) === v)) return e;
  }
  return null;
}

/** Keep a pass: the group's inputs (`deps`: what it read, and the hash of what it was given), its note and time. */
function keep(dir, name, tools, deps, note, ms) {
  const at = join(dir, name);
  writeJson(join(at, sha(tools + JSON.stringify(deps)) + '.json'), { tools, deps, note, ms, at: Date.now() });
  try { // (the newest KEEP)
    const old = fs.readdirSync(at).filter((f) => f.endsWith('.json')).map((f) => [f, fs.statSync(join(at, f)).mtimeMs]).sort((a, b) => b[1] - a[1]).slice(KEEP);
    for (const [f] of old) fs.rmSync(join(at, f), { force: true });
  } catch { /* another run tidied first */ }
}

const ago = (ms) => (ms < 90e3 ? `${Math.round(ms / 1e3)} s` : ms < 90 * 60e3 ? `${Math.round(ms / 60e3)} min` : ms < 36 * 3600e3 ? `${Math.round(ms / 3600e3)} h` : `${Math.round(ms / 86400e3)} days`);

// ------------------------------------------------------------------ the child
/** In a child: run one group, noting what it reads, and hand the result to the parent. */
export async function runChild(name, arg, check) {
  reads = new Map();
  registerHooks({
    load(url, context, nextLoad) {
      const out = nextLoad(url, context);
      if (url.startsWith('file:') && out.source != null) note('f:', fileURLToPath(url), sha(out.source));
      return out;
    },
  });
  const t0 = performance.now();
  let result;
  try { result = await check(arg); }
  catch (e) { result = { errors: [e.stack || String(e)], note: 'crashed' }; }
  const ms = Math.round(performance.now() - t0);
  // (all of src/ covers each of its .js files)
  const deps = Object.fromEntries([...reads].filter(([k]) => !(reads.has('src') && k.startsWith('f:src/') && k.endsWith('.js'))).sort());
  reads = null;
  process.send({ [MARK]: true, errors: result.errors, note: result.note, ms, deps }, () => process.exit(0));
}

// ----------------------------------------------------------------- the parent
/**
 * Run `names` (all of check.mjs's groups, or one), the cached ones not at all,
 * the rest `jobs` at a time, longest first. Prints each as it ends. Returns how
 * many failed.
 */
export async function runGroups(names, arg, { fresh = false } = {}) {
  const jobs = Math.max(1, Number(process.env.TIDEWAKE_CHECK_JOBS) || Math.min(6, Math.floor(availableParallelism() / 2)));
  const dir = cacheDir(), tools = toolsKey(), t0 = performance.now();
  const timings = readJson(join(dir, 'timings.json')) || {};
  const useCache = arg === undefined && !fresh; // (`layout 500`, `far write`: always run)
  let failed = 0, skipped = 0;
  const print = (name, r, extra) => {
    if (r.errors.length) {
      failed++;
      console.log(`FAIL ${name} (${r.note}, ${r.ms} ms)`);
      for (const e of r.errors.slice(0, 25)) console.log('  ' + e.replace(/\n/g, '\n  '));
      if (r.errors.length > 25) console.log(`  …and ${r.errors.length - 25} more`);
    } else console.log(`ok   ${name} (${r.note}, ${extra || `${r.ms} ms`})`);
  };
  const todo = [];
  for (const name of names) {
    const hit = useCache && cached(dir, name, tools);
    if (hit) { skipped++; print(name, { errors: [], note: hit.note }, `unchanged since it passed ${ago(Date.now() - hit.at)} ago`); }
    else todo.push(name);
  }
  todo.sort((a, b) => (timings[b] ?? 1e9) - (timings[a] ?? 1e9));
  const one = (name) => new Promise((done) => {
    const kid = fork(CHECK, ['--child', name, ...(arg === undefined ? [] : [String(arg)])], { cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe', 'ipc'] });
    let out = '', result = null;
    kid.stdout.on('data', (d) => { out += d; });
    kid.stderr.on('data', (d) => { out += d; });
    kid.on('message', (m) => { if (m?.[MARK]) result = m; });
    kid.on('exit', (code, signal) => {
      if (out.trim()) console.log(`---- ${name} printed:\n${out.trimEnd()}`);
      done(result || { errors: [`the group's process ended (${signal || `code ${code}`}) without a result`], note: 'crashed', ms: 0, deps: {} });
    });
  });
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(jobs, todo.length) }, async () => {
    for (let name; (name = todo[next++]) !== undefined;) {
      const r = await one(name);
      print(name, r);
      if (!r.errors.length) {
        timings[name] = r.ms;
        if (arg === undefined) keep(dir, name, tools, r.deps, r.note, r.ms);
      }
    }
  }));
  try { writeJson(join(dir, 'timings.json'), { ...readJson(join(dir, 'timings.json')), ...timings }); } catch { /* only for the order next time */ }
  const ran = names.length - skipped, s = ((performance.now() - t0) / 1e3).toFixed(0);
  console.log(`${failed ? `${failed} of ${names.length} groups FAILED` : `all ${names.length} groups ok`}: ${ran} run${ran ? ` (${Math.min(jobs, ran)} at a time)` : ''}, ${skipped} unchanged since they passed (--fresh runs them too); ${s} s`);
  return failed;
}
