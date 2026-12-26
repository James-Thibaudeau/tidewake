#!/usr/bin/env node
// Checks that need no browser and no dependencies:
//
//   node tools/check.mjs            everything: each group in a process of its own (the slowest in several), several at
//                                   a time; one whose inputs haven't changed since it passed is not run again
//   node tools/check.mjs --fresh    everything, cached or not
//   node tools/check.mjs imports    one group
//   node tools/check.mjs layout 500 layouts for 500 synthetic islands (default 150)
//   node tools/check.mjs far write  writes tools/far-baseline.json (only when the far sea is meant to change)
//
// Run it after every change. It catches the mistakes that otherwise only show
// up as a blank page or an island nobody can climb.
//
// A group is a file in tools/checks/, named after it: `export default` a function that returns
// { errors: [string], note }, and a comment at the top on what it holds the game to. Adding the file adds the
// group. What groups share is in tools/checks/lib/; how they are run, cached and split into parts is
// tools/check-runner.mjs. Keep each group's code in its own file: a change there runs that group again, a
// change to a file in lib/ every group that imports it.
import { groupNames, runGroups } from './check-runner.mjs';

const args = process.argv.slice(2), flags = args.filter((a) => a.startsWith('--')), [only, given] = args.filter((a) => !a.startsWith('--'));
const arg = given == null ? undefined : Number.isNaN(Number(given)) ? given : Number(given);
const groups = groupNames();
if (only && !groups.includes(only)) {
  console.error(`Unknown check "${only}". Choose from: ${groups.join(', ')}`);
  process.exit(2);
}
process.exit((await runGroups(only ? [only] : groups, arg, { fresh: flags.includes('--fresh') })) ? 1 : 0);
