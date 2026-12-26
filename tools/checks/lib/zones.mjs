// A sea's zones on the CPU and in its shader, held to each other (the `seazones` and `far` groups).

/**
 * A sea's zones on the GPU and on the CPU (sea-zones.js, makeSea): its shader's text (`M.glsl`) has one line a
 * zone that says what its table says, and run as the graphics card would it gives what the CPU gives all over
 * the sea. Each line is read back and worked out by hand. Returns how many points were compared.
 */
export function zonesAgree(M, ROUGH, errors) {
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
