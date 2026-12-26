// Every file in src/ parses (`node --check`).
import { execFileAsync, files } from './lib/source.mjs';

export default async function syntax() {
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
}
