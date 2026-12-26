// How tools/check.mjs runs its groups (tools/checks/*.mjs): each in a process of its own, several at
// a time, and not at all when nothing it read has changed since it last passed.
//
// A group runs in a child (`node tools/check-runner.mjs --child <group>`), which keeps
// a list of everything it read: every module it imported (a module hook; its own file and
// what it shares in tools/checks/lib/ among them), every
// file it read through this module's readFileSync / existsSync / readdirSync, and
// every source file it looked at through lib/source.mjs's `source`; looking through all
// of `files` or `source` counts as reading the whole of src/. When it passes, that
// list is kept with a hash of each file, in the cache (in the repository's
// shared git folder, so every worktree shares it). Next time, if every file on
// the list hashes the same, and this file is as it was, the
// group passed before on exactly these inputs, and every check is seeded, so
// it isn't run again. A failure is never kept.
//
// A slow group is split into parts, each a job of its own (its own process, its own place in the cache):
//
//   export const parts = 4;
//   export default async function layout(count = 150, part) { … return { errors, tally }; }
//   export function finish(tally) { … return { errors, note }; }
//
// Every part goes through the same loops and does the layouts that are its own: `part.mine(i)` for the i-th, or
// `part.mine()` for one in turn; `part.first` is true in one of them, for what is done once. Dice are rolled
// whether or not the layout is its own, so the islands are the same however many parts there are. The parts'
// tallies are added together (numbers summed, lists joined, objects key by key: a largest or a smallest goes in a
// list) and `finish` judges the whole: a limit on a total belongs there, not in a part.
//
// Two groups that need the same layouts share them: the one that lays them out looks them over for the other too and
// returns `lent: { still: { errors, tally } }`, and the other says `export const borrows = 'plans';`. Its `finish` gets
// both its own parts' tallies and the lent ones, added together.
//
//   TIDEWAKE_CHECK_JOBS=2 node tools/check.mjs   at most 2 at a time (default: half the cores, up to 6)
//   node tools/check.mjs --fresh                 run every group, cached or not
import { fork, execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import * as fs from 'node:fs';
import { registerHooks } from 'node:module';
import { availableParallelism, tmpdir } from 'node:os';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(ROOT, 'src');
const SELF = fileURLToPath(import.meta.url);
const CHECKS = join(ROOT, 'tools', 'checks');
const KEEP = 24; // entries kept per job: one for each branch in flight, and some
const MARK = 'tidewake-check-result';

// ------------------------------------------------------------------- hashing
const sha = (data) => createHash('sha1').update(data).digest('hex');
const MISSING = '-';
/** All of src/ as lib/source.mjs reads it (its .js files), from each file's path and hash. */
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
/** This file and node: a cached pass holds only while these are as they were. (A group's own file is on its list.) */
const toolsKey = () => sha([fingerprint('f:tools/check-runner.mjs'), process.version].join(' '));

// -------------------------------------------------------------------- groups
/** Every group: a file in tools/checks/. */
export const groupNames = () => fs.readdirSync(CHECKS).filter((f) => f.endsWith('.mjs')).map((f) => f.slice(0, -4)).sort();
const groupModule = (name) => import(pathToFileURL(join(CHECKS, name + '.mjs')).href);
/** The jobs a group is run in: itself, or its parts. */
const jobsOf = (group, M) => (M.parts ? Array.from({ length: M.parts }, (_, index) => ({ id: `${group}.${index + 1}`, group, index })) : [{ id: group, group, index: 0 }]);
/** Which of the layouts are part `index` of `of`'s. */
function partOf(index, of) {
  let turn = 0;
  return { index, of, first: index === 0, mine: (i = turn++) => i % of === index };
}
/** Two parts' tallies added together. */
function add(a, b) {
  if (a == null || b == null) return a ?? b;
  if (typeof a === 'number' && typeof b === 'number') return a + b;
  if (Array.isArray(a) && Array.isArray(b)) return [...a, ...b];
  if (typeof a === 'object' && typeof b === 'object') { const out = { ...a }; for (const [k, v] of Object.entries(b)) out[k] = add(out[k], v); return out; }
  if (a !== b) throw new Error(`the parts' tallies don't add up: ${JSON.stringify(a)} and ${JSON.stringify(b)}`);
  return a;
}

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
 * lib/source.mjs's `files` and `source` (read before a group looks at them), as views that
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

/** The pass this job's inputs had before, or null. */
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

/** Keep a pass: the job's inputs (`deps`: what it read, and the hash of what it was given), what it said and its time. */
function keep(dir, name, tools, { deps, note, tally, lent, ms }) {
  const at = join(dir, name);
  writeJson(join(at, sha(tools + JSON.stringify(deps)) + '.json'), { tools, deps, note, tally, lent, ms, at: Date.now() });
  try { // (the newest KEEP)
    const old = fs.readdirSync(at).filter((f) => f.endsWith('.json')).map((f) => [f, fs.statSync(join(at, f)).mtimeMs]).sort((a, b) => b[1] - a[1]).slice(KEEP);
    for (const [f] of old) fs.rmSync(join(at, f), { force: true });
  } catch { /* another run tidied first */ }
}

const ago = (ms) => (ms < 90e3 ? `${Math.round(ms / 1e3)} s` : ms < 90 * 60e3 ? `${Math.round(ms / 60e3)} min` : ms < 36 * 3600e3 ? `${Math.round(ms / 3600e3)} h` : `${Math.round(ms / 86400e3)} days`);

// ------------------------------------------------------------------ the child
/** In a child: run one job, noting what it reads, and hand the result to the parent. */
async function runChild(group, index, arg) {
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
  try {
    const M = await groupModule(group);
    result = await M.default(arg, M.parts ? partOf(index, M.parts) : undefined);
  } catch (e) { result = { errors: [e.stack || String(e)], crashed: true }; }
  const ms = Math.round(performance.now() - t0);
  // (all of src/ covers each of its .js files)
  const deps = Object.fromEntries([...reads].filter(([k]) => !(reads.has('src') && k.startsWith('f:src/') && k.endsWith('.js'))).sort());
  reads = null;
  process.send({ [MARK]: true, ...result, ms, deps }, () => process.exit(0));
}

// ----------------------------------------------------------------- the parent
/** Run one job in a child of its own: its result, or a crashed one. */
const runJob = (job, arg) => new Promise((done) => {
  const kid = fork(SELF, ['--child', job.group, String(job.index), ...(arg === undefined ? [] : [String(arg)])], { cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe', 'ipc'] });
  let out = '', result = null;
  kid.stdout.on('data', (d) => { out += d; });
  kid.stderr.on('data', (d) => { out += d; });
  kid.on('message', (m) => { if (m?.[MARK]) result = m; });
  kid.on('exit', (code, signal) => {
    if (out.trim()) console.log(`---- ${job.id} printed:\n${out.trimEnd()}`);
    done(result || { errors: [`the process of ${job.id} ended (${signal || `code ${code}`}) without a result`], crashed: true, ms: 0, deps: {} });
  });
});

/** A group's result from its jobs' (`results`, in order): its own, and what another group's jobs lent it. */
async function together(G, results) {
  const errors = [];
  let tally, crashed = false;
  for (const [i, r] of results.entries()) {
    const own = G.jobs[i].group === G.name, given = own || r.crashed ? r : r.lent?.[G.name];
    if (!given) { errors.push(`${G.jobs[i].id} lent ${G.name} nothing`); crashed = true; continue; }
    if (r.crashed) crashed = true;
    errors.push(...given.errors.map((e) => (own ? e : r.crashed ? `${G.jobs[i].id}, which this group shares, crashed: ${e}` : e)));
    if (!r.crashed) tally = add(tally, given.tally);
  }
  if (crashed) return { errors, note: 'crashed' };
  if (!G.M.finish) return { errors, note: results[0].note };
  try { const end = await G.M.finish(tally); return { errors: [...errors, ...end.errors], note: end.note }; }
  catch (e) { return { errors: [...errors, e.stack || String(e)], note: 'crashed' }; }
}

/**
 * Run `names` (all of the groups, or one), the cached jobs not at all,
 * the rest `limit` at a time, longest first. Prints each group as its last job ends. Returns how
 * many failed.
 */
export async function runGroups(names, arg, { fresh = false } = {}) {
  const limit = Math.max(1, Number(process.env.TIDEWAKE_CHECK_JOBS) || Math.min(6, Math.floor(availableParallelism() / 2)));
  const dir = cacheDir(), tools = toolsKey(), t0 = performance.now();
  const timings = readJson(join(dir, 'timings.json')) || {}, took = {};
  let failed = 0, skipped = 0;
  const print = (name, r, how) => {
    if (r.errors.length) {
      failed++;
      console.log(`FAIL ${name} (${r.note}, ${how})`);
      for (const e of r.errors.slice(0, 25)) console.log('  ' + e.replace(/\n/g, '\n  '));
      if (r.errors.length > 25) console.log(`  …and ${r.errors.length - 25} more`);
    } else console.log(`ok   ${name} (${r.note}, ${how})`);
  };
  // the groups and their jobs (one job may be two groups')
  const groups = [], jobs = new Map(), results = new Map();
  for (const name of names) {
    try {
      const M = await groupModule(name), list = [...jobsOf(name, M), ...(M.borrows ? jobsOf(M.borrows, await groupModule(M.borrows)) : [])];
      for (const j of list) if (!jobs.has(j.id)) jobs.set(j.id, j);
      groups.push({ name, M, jobs: list });
    } catch (e) { print(name, { errors: [e.stack || String(e)], note: 'its file does not load' }, '0 ms'); }
  }
  const argOf = (job) => (names.length === 1 && job.group === names[0] ? arg : undefined);
  const todo = [];
  for (const job of jobs.values()) {
    const hit = !fresh && argOf(job) === undefined && cached(dir, job.id, tools); // (`layout 500`, `far write`: always run)
    if (hit) results.set(job.id, { errors: [], ...hit, cached: true });
    else todo.push(job);
  }
  const settle = async (G) => {
    if (G.told || !G.jobs.every((j) => results.has(j.id))) return;
    G.told = true;
    const all = G.jobs.map((j) => results.get(j.id)), ran = all.filter((r) => !r.cached), r = await together(G, all);
    if (!ran.length) skipped++;
    const inParts = all.length > 1 ? ` in ${all.length} parts${ran.length < all.length ? `, ${all.length - ran.length} of them unchanged since they passed` : ''}` : '';
    print(G.name, r, ran.length ? `${ran.reduce((s, x) => s + x.ms, 0)} ms${inParts}` : `unchanged since it passed ${ago(Date.now() - Math.max(...all.map((x) => x.at)))} ago`);
  };
  for (const G of groups) await settle(G);
  todo.sort((a, b) => (timings[b.id] ?? 1e9) - (timings[a.id] ?? 1e9));
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(limit, todo.length) }, async () => {
    for (let job; (job = todo[next++]) !== undefined;) {
      const r = await runJob(job, argOf(job));
      results.set(job.id, r);
      if (!r.errors.length && !Object.values(r.lent || {}).some((l) => l.errors.length) && argOf(job) === undefined) {
        took[job.id] = r.ms;
        keep(dir, job.id, tools, r);
      }
      for (const G of groups) await settle(G);
    }
  }));
  try { writeJson(join(dir, 'timings.json'), { ...readJson(join(dir, 'timings.json')), ...took }); } catch { /* only for the order next time */ }
  const ran = names.length - skipped, s = ((performance.now() - t0) / 1e3).toFixed(0);
  console.log(`${failed ? `${failed} of ${names.length} groups FAILED` : `all ${names.length} groups ok`}: ${ran} run${ran ? ` (${todo.length} jobs, ${Math.min(limit, todo.length)} at a time)` : ''}, ${skipped} unchanged since they passed (--fresh runs them too); ${s} s`);
  return failed;
}

// (not awaited: the group's file imports this one, which has to have finished loading by then)
if (process.argv[1] === SELF && process.argv[2] === '--child') {
  const [group, index, given] = process.argv.slice(3);
  runChild(group, Number(index), given === undefined || Number.isNaN(Number(given)) ? given : Number(given));
}
