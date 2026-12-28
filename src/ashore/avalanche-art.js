// How an avalanche looks: what a run's chaser is drawn as when the run says
// `chaser: 'avalanche'` (the rules are run.js, which only move one point down
// the path; run-art.js draws the rest of the run and calls this).
//   the front    a roll of white billows from bank to bank and twice your
//                height, turning over as it comes, with lumps of blue ice
//                turning over in it; it stands taller the nearer it is
//   the body     heaps of snow following it down, lower the further back
//   the powder   streaming off its crest and boiling at its foot; blown on
//                past you along the trough when it is close, with bits of ice
//                bouncing after it
//   what it      the trough behind it lies full of snow (and run-art.js heaps
//   leaves       it against whatever stood there); at the gate it slumps into
//                a heap between the horns, and a cloud of powder rolls on out
//                over you and settles
//   you          spray from your heels all the way, a burst of it when you
//                tumble or land; caught, a mound where you were (the mitten
//                that comes up out of it is explorer-run.js)
// A few soft shapes drawn many times over, as the ridge walk's cloud is:
// nothing here casts a shadow or adds a light, and every puff is pooled.
import * as THREE from 'three';
import { part, merge, jitter, propMaterial, propOutline, thinOutline } from '../props.js';
import { toonGradient, toonMaterial } from '../toon.js';
import { mulberry32 } from '../util.js';
import { runAt, runStart } from './run.js';
import { dress } from '../dress.js';

const SNOW = '#f6f9ff', SHADE = '#c3d4ea', ICE = '#a4d6ec', DEEP = '#6fabd0';
const PUFFS = 130, BITS = 6;
const ROWS = [[1.9, 3.3, 1.25], [3.7, 2.7, 1.2], [5.8, 2.15, 1.1], [8.3, 1.65, 1.0], [11.2, 1.25, 0.95], [14.6, 0.95, 0.9]];   // the body: [m behind the front, how high its top, how big its heaps]
const DEPOSIT = { thick: 0.62, every: 1.2, lump: 0.16 };   // the snow left in the trough: how deep at its middle (m), a row of it every so far, how uneven

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const smooth = (u) => { const k = clamp(u, 0, 1); return k * k * (3 - 2 * k); };

/** A soft ball with round normals (so a clump of them reads as one shape). */
function ball(r, detail, seed) {
  const g = jitter(new THREE.IcosahedronGeometry(r, detail), r * 0.06, seed), p = g.attributes.position, n = g.attributes.normal, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.set(p.getX(i), p.getY(i), p.getZ(i)).normalize(); n.setXYZ(i, v.x, v.y, v.z); }
  return g;
}

/** A billow: two balls in a clump, white with a blue-grey side, so that you can see it turn. */
function billowGeometry() {
  const P = [[0.12, 0, 0.05, 1, 1], [-0.6, 0.1, -0.4, 0.74, 3]].map(([x, y, z, r, seed]) => part(ball(r, 1, seed), SNOW, { x, y, z, c2: SHADE, split: 0.3, soft: 0.3 }));
  const g = merge(dress(P, 'snow'));
  for (const q of P) q.dispose();
  return g;
}

/** A lump of ice: angular, pale on its upper faces and deep blue under. */
function iceGeometry() {
  const P = [part(jitter(new THREE.DodecahedronGeometry(1, 0), 0.16, 4), ICE, { sx: 1.15, sy: 0.8, c2: DEEP, split: 0.4, soft: 0.25 })];
  const g = merge(dress(P, 'ice'));
  P[0].dispose();
  return g;
}

/** A puff of powder: small, soft, white. */
function puffGeometry() {
  const P = [[0, 0, 0, 1, 5], [0.7, -0.1, 0.2, 0.66, 6], [-0.6, 0.1, -0.3, 0.7, 7]].map(([x, y, z, r, seed], i) => part(ball(r, i ? 0 : 1, seed), '#ffffff', { x, y, z, sy: 0.85, c2: '#d3e0f0', split: 0.35, soft: 0.25 }));
  const g = merge(P);
  for (const q of P) q.dispose();
  return g;
}

/**
 * A run's avalanche, drawn: { group, update(dt, t, ctl), dispose() }.
 * `run`: the level's BoulderRun, whose state it follows. `ground(x, z)`: the
 * level's ground, if the trough's floor tilts (the snow left in it lies on that).
 */
export function buildAvalanche(run, { ground = null } = {}) {
  const R = run.R, r = R.boulder.r, W = R.half + 1.1, len = R.path.length;
  const group = new THREE.Group(), own = [], rng = mulberry32(1903);
  group.name = 'run:avalanche';
  const quiet = (m, name) => { m.name = name; m.frustumCulled = false; m.userData.noCast = true; m.count = 0; group.add(m); return m; };

  // ---- the front and the body: billows, the first of them inked
  const cols = Math.max(5, Math.round((2 * W) / 1.25)), RING = 6, wheel = [], core = [], rows = [];
  for (let c = 0; c < cols; c++) {
    const x = -W + (c + 0.5) * ((2 * W) / cols);
    for (let j = 0; j < RING; j++) wheel.push({ x: x + (rng() - 0.5) * 0.5, a: (j / RING) * Math.PI * 2 + c * 0.9 + rng() * 0.4, rho: r * (0.46 + 0.1 * rng()), size: r * (0.44 + 0.14 * rng()), ph: rng() * 6.28, spin: rng() * 6.28 });
    core.push({ x, size: r * (0.66 + 0.08 * rng()), ph: rng() * 6.28 });
  }
  for (const [d, top, size] of ROWS) {
    const n = Math.max(4, cols - 1);
    for (let c = 0; c < n; c++) rows.push({ d: d + (rng() - 0.5) * 0.8, u: -W + (c + 0.5) * ((2 * W) / n) + (rng() - 0.5) * 0.5, top: top * (0.85 + 0.3 * rng()), size: size * (0.85 + 0.3 * rng()), ph: rng() * 6.28, spin: rng() * 6.28 });
  }
  const MOUND = 4, inked = wheel.length + core.length + MOUND, total = inked + rows.length;
  const billowGeo = billowGeometry();
  const billows = quiet(new THREE.InstancedMesh(billowGeo, propMaterial, total), 'run:avalanche:billows');
  const ink = quiet(new THREE.InstancedMesh(billowGeo, propOutline, total), 'run:avalanche:ink');
  ink.instanceMatrix = billows.instanceMatrix;
  billows.receiveShadow = true;
  own.push(billowGeo);

  // ---- ice: lumps turning over in the front, and bits of it bouncing on past you
  const lumps = [];
  for (let i = 0; i < 9; i++) lumps.push({ x: -W * 0.85 + (i / 8) * W * 1.7 + (rng() - 0.5) * 0.4, a: rng() * 6.28, rho: r * (0.86 + 0.12 * rng()), size: 0.34 + 0.3 * rng(), spin: rng() * 6.28 });
  const iceGeo = iceGeometry();
  const ice = quiet(new THREE.InstancedMesh(iceGeo, propMaterial, lumps.length + BITS), 'run:avalanche:ice');
  const iceInk = quiet(new THREE.InstancedMesh(iceGeo, thinOutline, lumps.length + BITS), 'run:avalanche:ice-ink');
  iceInk.instanceMatrix = ice.instanceMatrix;
  own.push(iceGeo);
  const bits = [];   // { s, u, h, vs, vu, vh, size, spin, age }

  // ---- powder: one pool of puffs for the crest, the foot, what blows past, your spray and the cloud at the end
  const puffGeo = puffGeometry(), puffMat = toonMaterial({ vertexColors: true, gradientMap: toonGradient() }, { rim: false });
  const puffs = quiet(new THREE.InstancedMesh(puffGeo, puffMat, PUFFS), 'run:avalanche:powder');
  own.push(puffGeo, puffMat);
  let live = [];
  const puff = (x, y, z, vx, vy, vz, size, life, g = 2, drag = 1.2) => {
    if (live.length >= PUFFS) live.shift();
    live.push({ x, y, z, vx, vy, vz, size, life, g, drag, age: 0, spin: rng() * 6.28 });
  };

  // ---- what it leaves: the trough full of snow, a row at a time as the front passes
  const s0 = runStart(R) + 1.5, s1 = R.gate - r * 0.6, ACROSS = [-1, -0.82, -0.55, -0.2, 0.2, 0.55, 0.82, 1], pos = [], col = [], idx = [], c = new THREE.Color(), lo = new THREE.Color(SHADE), hi = new THREE.Color(SNOW), at = {};
  const depRows = Math.max(2, Math.floor((s1 - s0) / DEPOSIT.every) + 1);
  for (let j = 0; j < depRows; j++) {
    const s = Math.min(s1, s0 + j * DEPOSIT.every);
    ACROSS.forEach((a, i) => {
      runAt(R, s, a * W, 0, at);
      const n = Math.sin(s * 1.7 + i * 2.3) * 0.5 + Math.sin(s * 0.63 - i * 1.1) * 0.5, base = ground ? Math.max(ground(at.x, at.z), at.y - 0.4) : at.y;
      // (deep down the middle, thinning onto the banks, where its edge goes under them)
      pos.push(at.x, base + DEPOSIT.thick * (1 - 0.72 * a * a) + DEPOSIT.lump * n - (Math.abs(a) === 1 ? 0.5 : 0), at.z);
      c.copy(lo).lerp(hi, clamp(0.62 + 0.5 * n, 0, 1));
      col.push(c.r, c.g, c.b);
    });
  }
  const AW = ACROSS.length;
  for (let j = 0; j < depRows - 1; j++) for (let i = 0; i < AW - 1; i++) {
    const a = j * AW + i, b = a + 1, d = a + AW, e = d + 1;
    idx.push(a, b, d, b, e, d);
  }
  const depGeo = new THREE.BufferGeometry();
  depGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  depGeo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  depGeo.setIndex(idx);
  dress([depGeo], 'snow', 0);
  depGeo.computeVertexNormals();
  const deposit = new THREE.Mesh(depGeo, propMaterial);
  deposit.name = 'run:avalanche:deposit';
  deposit.frustumCulled = false; deposit.receiveShadow = true; deposit.userData.noCast = true;
  group.add(deposit);
  own.push(depGeo);

  const F = new THREE.Matrix4(), M = new THREE.Matrix4(), L = new THREE.Matrix4(), e = new THREE.Euler(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(), X = new THREE.Vector3(1, 0, 0), ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
  /** The frame `s` m down the path: x across, y off the floor, z the way it runs. */
  const frame = (s, out) => {
    runAt(R, clamp(s, 0, len), 0, 0, at);
    return out.makeRotationFromEuler(e.set(-Math.asin(clamp(at.ty, -1, 1)), at.yaw, 0, 'YXZ')).setPosition(at.x, at.y, at.z);
  };
  let was = 'idle', rest = 0, near = 0, tumbling = false, inAir = false, fallen = false, jammed = false, had = false, heelT = 0, crestT = 0, footT = 0, pastT = 0, bitT = 0, buried = 0, spent = 0;
  const reset = () => { live = []; bits.length = 0; rest = 0; near = 0; tumbling = inAir = fallen = jammed = had = false; buried = 0; spent = 0; puffs.count = 0; };

  return {
    group,
    /** Once a frame. `ctl`: the controller (where you are, and how the run has you: ctl.run). */
    update(dt, t, ctl) {
      const st = run.state, H = ctl?.run || null, Q = run.Q;
      if (st === 'idle') {
        if (was !== 'idle') reset();
        was = st; group.visible = false;
        return;
      }
      group.visible = true;
      was = st;
      // (once it has you it is spent: the front slumps a few metres on, and what followed it sinks into the trough)
      const caught = st === 'caught', sb = caught ? Math.min(run.sb, run.s + 4.2) : run.sb, atRest = run.jam >= 0 || st === 'done' || (caught && run.sb > run.s + 3);
      spent += ((caught ? 1 : 0) - spent) * (1 - Math.exp(-5 * dt));
      // it grows out of the snow that let go, stands taller as it closes, and slumps when it stops
      const appear = st === 'plunge' || st === 'start' ? smooth(run.t / 0.9) : 1;
      near += ((H && (st === 'run' || st === 'caught') ? H.close : 0) - near) * (1 - Math.exp(-4 * dt));
      rest += ((atRest ? 1 : 0) - rest) * (1 - Math.exp(-2.2 * dt));
      const g = appear * (1 + 0.24 * near), roll = sb / (r * 1.3), tall = 1 - 0.34 * rest, long = 1 + 0.3 * rest, mid = r * 0.8 * (1 - 0.2 * rest);
      frame(sb, F);
      let n = 0;
      // the front: billows on a wheel, turning over forwards
      for (const b of wheel) {
        const a = b.a - roll, k = b.size * g * (1 + 0.1 * Math.sin(t * 2.6 + b.ph));
        L.compose(v.set(b.x, (mid + b.rho * Math.sin(a)) * g * tall, b.rho * Math.cos(a) * g * long), q.setFromAxisAngle(X, roll + b.spin), sc.set(k, k * tall, k));
        billows.setMatrixAt(n++, M.multiplyMatrices(F, L));
      }
      for (const b of core) {
        const k = b.size * g * (1 + 0.06 * Math.sin(t * 2.1 + b.ph));
        L.compose(v.set(b.x, mid * g * tall, 0), q.setFromAxisAngle(X, roll * 0.5 + b.ph), sc.set(k, k * tall, k * long));
        billows.setMatrixAt(n++, M.multiplyMatrices(F, L));
      }
      // caught: a mound where you were, once the front has gone over
      buried += ((st === 'caught' && sb > run.s - 0.6 ? 1 : 0) - buried) * (1 - Math.exp(-9 * dt));
      for (let i = 0; i < MOUND; i++) {
        if (buried < 0.02 || !ctl) { billows.setMatrixAt(n++, ZERO); continue; }
        const a = i * 1.9, d = i ? 0.55 : 0, k = (i ? 0.5 : 0.68) * buried;
        runAt(R, run.s - 0.35 + Math.cos(a) * d, run.u + Math.sin(a) * d, 0, at);
        billows.setMatrixAt(n++, M.compose(v.set(at.x, at.y + 0.2 * buried, at.z), q.setFromAxisAngle(X, a), sc.set(k * 1.25, k * 0.82, k * 1.25)));
      }
      // the body, following the front down: each row a little lower (it closes up into the heap at rest)
      for (const b of rows) {
        const s = sb - b.d * (1 - 0.4 * rest) * (0.6 + 0.4 * appear);
        if (s < 0.2 || spent > 0.97) { billows.setMatrixAt(n++, ZERO); continue; }
        const k = b.size * g * (1 - spent), y = Math.max(0.15, b.top * g * (1 + 0.12 * rest) * (1 - spent) - k * 0.95) + 0.07 * Math.sin(t * 3.1 + b.ph);
        frame(s, M);
        L.compose(v.set(b.u, y, 0), q.setFromAxisAngle(X, roll * 0.45 + b.spin), sc.set(k, k * 0.92, k));
        billows.setMatrixAt(n++, M.multiply(L));
      }
      billows.count = n; ink.count = inked;
      billows.instanceMatrix.needsUpdate = true;

      // ice turning over in the front, standing a little proud of it
      n = 0;
      for (const b of lumps) {
        const a = b.a - roll, k = b.size * g;
        L.compose(v.set(b.x, (mid + b.rho * Math.sin(a)) * g * tall, b.rho * Math.cos(a) * g * long), q.setFromAxisAngle(X, roll * 1.6 + b.spin), sc.set(k, k, k));
        ice.setMatrixAt(n++, M.multiplyMatrices(F, L));
      }

      // ---- the powder
      runAt(R, clamp(sb, 0, len), 0, 0, at);
      const moving = !atRest && appear > 0.3 && dt > 0, vf = Q.speed, f = { x: at.fx, z: at.fz };
      const crest = (u, y, z) => v.set(u, y * g, z * g).applyMatrix4(F);
      if (moving) {
        // off the crest: left behind and lifted, a mane
        for (crestT += dt * (16 + 14 * near); crestT > 1; crestT--) {
          crest((rng() * 2 - 1) * W, mid + r * (0.75 + 0.3 * rng()), (rng() - 0.3) * r * 0.6);
          puff(v.x, v.y, v.z, f.x * vf * 0.45 + (rng() - 0.5) * 2, 1.4 + 2.2 * rng(), f.z * vf * 0.45 + (rng() - 0.5) * 2, 0.5 + 0.5 * rng(), 0.8 + 0.5 * rng(), -0.6, 0.8);
        }
        // at its foot: boiling out ahead of it
        for (footT += dt * 20; footT > 1; footT--) {
          crest((rng() * 2 - 1) * W, 0.25 + 0.5 * rng(), r * (0.85 + 0.25 * rng()));
          puff(v.x, v.y, v.z, f.x * vf * 1.08 + (rng() - 0.5) * 1.5, 0.6 + 1.2 * rng(), f.z * vf * 1.08 + (rng() - 0.5) * 1.5, 0.36 + 0.3 * rng(), 0.4 + 0.25 * rng(), 1.5, 0.6);
        }
        // close: blown on past you down the trough's sides, and bits of ice after it
        for (pastT += dt * 16 * Math.max(0, near - 0.25); pastT > 1; pastT--) {
          const side = rng() < 0.5 ? -1 : 1;
          crest(side * (R.half * (0.45 + 0.5 * rng())), 0.3 + 1.3 * rng(), r);
          puff(v.x, v.y, v.z, f.x * vf * (1.5 + 0.5 * rng()), 0.4 + 0.8 * rng(), f.z * vf * (1.5 + 0.5 * rng()), 0.26 + 0.2 * rng(), 0.7 + 0.4 * rng(), 0.6, 0.35);
        }
        bitT += dt * 2.6 * Math.max(0, near - 0.35);
        if (bitT > 1 && bits.length < BITS) {
          bitT = 0;
          const side = rng() < 0.5 ? -1 : 1;
          bits.push({ s: sb + r, u: side * R.half * (0.5 + 0.4 * rng()), h: 0.8 + rng(), vs: vf * (1.45 + 0.3 * rng()), vu: (rng() - 0.5) * 0.8, vh: 2 + 2 * rng(), size: 0.16 + 0.1 * rng(), spin: rng() * 6.28, age: 0 });
        }
      }
      // it has stopped: a cloud of powder rolls on out between the horns and settles
      if (run.jam >= 0 && !jammed && st !== 'done') {
        // (low and small: it washes round your knees where you sit, and never hides you)
        for (let i = 0; i < 26; i++) {
          crest((rng() * 2 - 1) * W * 0.8, 0.3 + 1.9 * rng(), r * 0.7);
          const out = 4 + 7 * rng();
          puff(v.x, v.y, v.z, f.x * out + (rng() - 0.5) * 3, 0.3 + 1.1 * rng(), f.z * out + (rng() - 0.5) * 3, 0.4 + 0.45 * rng(), 1.3 + 0.9 * rng(), 1.6, 1.5);
        }
      }
      jammed = run.jam >= 0;

      // ---- you: spray from your heels, a burst when you tumble, land or fall in
      if (H && ctl && dt > 0 && (st === 'run' || st === 'plunge' || st === 'out')) {
        const p = ctl.pos, fx = Math.sin(H.heading), fz = Math.cos(H.heading), sp = Math.hypot(ctl.vel.x, ctl.vel.z), down = st === 'plunge';
        const burst = (count, power) => {
          for (let i = 0; i < count; i++) {
            const a = (i / count) * 6.28 + rng();
            puff(p.x + Math.sin(a) * 0.3, p.y + 0.15, p.z + Math.cos(a) * 0.3, ctl.vel.x * 0.5 + Math.sin(a) * 3 * power, 1.4 + 2.4 * rng() * power, ctl.vel.z * 0.5 + Math.cos(a) * 3 * power, 0.24 + 0.2 * rng(), 0.45 + 0.3 * rng(), 5, 1.4);
          }
        };
        const tumble = H.stumble > 0.15 && !H.fell;
        if (tumble && !tumbling) burst(14, 1);
        if (H.fell && !fallen) burst(10, 0.8);
        if (inAir && !H.air && !H.fell) burst(8, 0.6);
        tumbling = tumble; fallen = H.fell; inAir = H.air;
        if (!H.air && !H.fell && sp > 2) {
          for (heelT += dt * (tumble ? 46 : H.duck ? 34 : 26); heelT > 1; heelT--) {
            const side = rng() < 0.5 ? -1 : 1, a = tumble ? rng() * 6.28 : 0, out = tumble ? 2.6 : 1 + 1.6 * rng();
            const lx = tumble ? Math.sin(a) : -fz * side, lz = tumble ? Math.cos(a) : fx * side;
            puff(p.x + fx * (down ? 0.2 : 0.42) + lx * 0.16, p.y + 0.06, p.z + fz * (down ? 0.2 : 0.42) + lz * 0.16,
              ctl.vel.x * 0.3 + lx * out, (down ? 0.6 : 1.3) + 1.5 * rng(), ctl.vel.z * 0.3 + lz * out, 0.12 + 0.1 * rng(), 0.3 + 0.16 * rng(), 6, 1.6);
          }
        }
      } else if (st === 'caught' && !had && ctl) {
        // (the moment it has you: thrown up all round)
        for (let i = 0; i < 16; i++) { const a = i * 0.39; puff(ctl.pos.x + Math.sin(a) * 0.5, ctl.pos.y + 0.3, ctl.pos.z + Math.cos(a) * 0.5, Math.sin(a) * 3.5, 2 + 2.5 * rng(), Math.cos(a) * 3.5, 0.4 + 0.3 * rng(), 0.6 + 0.3 * rng(), 4, 1.2); }
      }

      had = st === 'caught';

      // the puffs: each swells, drifts and shrinks to nothing
      const keep = [];
      for (const d of live) {
        d.age += dt;
        if (d.age >= d.life) continue;
        const drag = Math.exp(-d.drag * dt);
        d.vx *= drag; d.vz *= drag; d.vy = d.vy * drag - d.g * dt;
        d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt;
        keep.push(d);
      }
      live = keep;
      n = 0;
      for (const d of live) {
        const k = d.age / d.life, s = d.size * (0.5 + 0.5 * Math.min(1, k * 6)) * (1 + 0.8 * k) * (1 - k * k * k);
        puffs.setMatrixAt(n++, M.compose(v.set(d.x, d.y, d.z), q.setFromAxisAngle(X, d.spin + k), sc.set(s, s, s)));
      }
      puffs.count = n;
      puffs.instanceMatrix.needsUpdate = true;

      // bits of ice, bouncing down the trough until they are well past you
      let m = lumps.length;
      for (let i = bits.length - 1; i >= 0; i--) {
        const b = bits[i];
        b.age += dt; b.vh -= 16 * dt;
        b.s += b.vs * dt; b.u = clamp(b.u + b.vu * dt, -R.half + 0.3, R.half - 0.3); b.h += b.vh * dt;
        if (b.h < b.size * 0.6) { b.h = b.size * 0.6; b.vh = Math.abs(b.vh) * 0.55 + 0.6; }
        if (b.age > 2.2 || b.s > len - 1) { bits.splice(i, 1); continue; }
        runAt(R, b.s, b.u, b.h, at);
        const k = b.size * Math.min(1, (2.2 - b.age) * 3);
        ice.setMatrixAt(m++, M.compose(v.set(at.x, at.y, at.z), q.setFromAxisAngle(X, b.spin + b.age * 9), sc.set(k, k, k)));
      }
      ice.count = iceInk.count = m;
      ice.instanceMatrix.needsUpdate = true;

      // the trough behind it: full of snow as far as the back of the front
      const shown = clamp(Math.floor((sb - r * 0.9 - s0) / DEPOSIT.every), 0, depRows - 1);
      deposit.visible = shown > 0;
      depGeo.setDrawRange(0, shown * (AW - 1) * 6);
    },
    dispose() {
      group.removeFromParent();
      for (const m of [billows, ink, ice, iceInk, puffs]) m.dispose();
      for (const o of own) o.dispose();
    },
  };
}
