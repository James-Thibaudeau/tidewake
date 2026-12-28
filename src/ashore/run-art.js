// How a boulder run looks (the rules are run.js): the idol on its plinth, the
// posts that shut the gully until it is taken (a run with a mouth has neither,
// unless it asks for posts), everything in the way (trunks
// and broken columns to jump, streams and cracks, lintels and mats of roots to
// duck under, rocks and pillars to steer round, the gate's posts and lintel),
// the run's coins (pale ones have paid already), the boulder and its shadow,
// and a few stars over whoever it flattens. Everything follows the rules'
// state: what the boulder has rolled over is gone until the run is put back.
// The gully itself, and the holes its gaps are, belong to the level.
//
// A run whose chaser is an avalanche (run.chaser) is the same in ice: what is
// in the way comes from ice-kit.js, the snow behind you is avalanche-art.js in
// the boulder's place, and what it has gone over is not gone but buried (a
// heap of snow against it). The horns it ends between have no lintel, and
// nobody sees stars: caught, a mitten comes up out of the snow (explorer-run.js).
// While such a run is snowed in (runSnow in run.js) none of it shows: it goes
// down into the snow as the snow comes over it, and up out of it again.
import * as THREE from 'three';
import { part, merge, jitter, propMaterial, thinOutline } from '../props.js';
import { toonMaterial } from '../toon.js';
import { runAt, runWhere } from './run.js';
import { iceChunks, buriedChunks, ICE_MADE } from './ice-kit.js';
import { buildAvalanche } from './avalanche-art.js';
import { dress, paints } from '../dress.js';

const LOOK = {
  trunk: ['#7a5230', '#a9825a'], column: ['#b9b3a2', '#d6d0bf'], lintel: ['#a39c8a', '#c4bda9'], roots: ['#6e4a2a', '#4f7a3a'],
  rock: ['#8f8a80', '#aaa598'], pillar: ['#9a937f', '#bdb6a0'], gate: ['#a39c8a', '#cfc8b2'], plinth: ['#b9b3a2', '#d6d0bf'],
};
// what each is (dress.js): a trunk is bark with sawn ends; the idol and the coins are only their gold
const STONES = ['column', 'lintel', 'rock', 'pillar', 'gate', 'plinth'].flatMap((k) => LOOK[k]);
const MADE = paints({ bark: [LOOK.trunk[0], LOOK.roots[0]], wood: [LOOK.trunk[1]], grass: [LOOK.roots[1]], stone: STONES });

/** The boulder: a ball of rock with paler and darker patches, so you can see it turn. Its middle at the origin. */
function boulderGeometry(r) {
  const P = [part(jitter(new THREE.IcosahedronGeometry(r * 0.97, 2), r * 0.035, 17), '#8b8579')];
  // (patches: caps of other stone let into its surface)
  for (let i = 0; i < 11; i++) {
    const a = i * 2.4, y = ((i * 0.37) % 1) * 2 - 1, q = Math.sqrt(1 - y * y), k = 0.2 + ((i * 7) % 5) * 0.045;
    const g = new THREE.SphereGeometry(r * k, 7, 5);
    g.scale(1, 1, 0.35);
    g.lookAt(new THREE.Vector3(Math.cos(a) * q, y, Math.sin(a) * q));
    P.push(part(g, i % 3 ? '#a39d8f' : '#6f6a60', { x: Math.cos(a) * q * r * 0.93, y: y * r * 0.93, z: Math.sin(a) * q * r * 0.93 }));
  }
  const geo = merge(dress(P, 'stone'));
  for (const g of P) g.dispose();
  return geo;
}

/** One obstacle, as parts in its own space: x across the gully, y up, z the way you run; its near edge's middle at the origin. */
function obstacleParts(k) {
  const P = [], w = k.u1 - k.u0, len = k.s1 - k.s0, o = k.o, C = LOOK[o.look] || LOOK[k.gate ? 'gate' : k.kind === 'rock' ? (len > 3 ? 'pillar' : 'rock') : k.kind === 'log' ? 'trunk' : 'lintel'];
  if (k.kind === 'log') {
    const r = k.h / 2;
    if (o.look === 'column') {
      // a broken column: its drums, fallen in a row
      const n = Math.max(2, Math.round(w / 1.3));
      for (let i = 0; i < n; i++) P.push(part(new THREE.CylinderGeometry(r, r, w / n - 0.08, 10), i % 2 ? C[0] : C[1], { x: -w / 2 + (i + 0.5) * (w / n), y: r, z: len / 2, rz: Math.PI / 2, rx: (i % 3 - 1) * 0.05 }));
    } else {
      P.push(part(new THREE.CylinderGeometry(r, r * 1.08, w, 9), C[0], { y: r, z: len / 2, rz: Math.PI / 2 }));
      for (const s of [-1, 1]) P.push(part(new THREE.CylinderGeometry(r * 0.8, r * 0.8, 0.04, 9), C[1], { x: s * (w / 2 + 0.01), y: r, z: len / 2, rz: Math.PI / 2 }));
      P.push(part(new THREE.CylinderGeometry(r * 0.22, r * 0.3, r * 1.4, 5), C[0], { x: w * 0.22, y: r * 1.9, z: len / 2, rz: -0.5 }));
    }
  } else if (k.kind === 'bar') {
    // a beam at head height on a post each side; hanging roots make a curtain of it
    const t = 0.42, y = k.h + t / 2;
    P.push(part(new THREE.BoxGeometry(w + 0.5, t, len + 0.3), C[0], { y, z: len / 2 }));
    P.push(part(new THREE.BoxGeometry(w + 0.7, 0.08, len + 0.5), C[1], { y: k.h + t + 0.04, z: len / 2 }));
    for (const s of [-1, 1]) P.push(part(new THREE.BoxGeometry(0.4, k.h + 0.02, len + 0.1), C[0], { x: s * (w / 2 + 0.05), y: k.h / 2, z: len / 2 }));
    if (o.look === 'roots') for (let i = 0; i < 9; i++) P.push(part(new THREE.BoxGeometry(0.07, 0.3 + (i % 3) * 0.16, 0.05), C[1], { x: -w / 2 + (i + 0.6) * (w / 9.2), y: k.h - 0.12 - (i % 3) * 0.08, z: len / 2 + ((i % 2) - 0.5) * 0.2 }));
  } else if (k.gate) {
    P.push(part(new THREE.BoxGeometry(w, k.h, len), C[0], { x: 0, y: k.h / 2, z: len / 2 }));
    P.push(part(new THREE.BoxGeometry(w + 0.3, 0.3, len + 0.3), C[1], { y: k.h + 0.15, z: len / 2 }));
  } else if (len > 3) {
    // a pillar of rock the gully forks round: a wall with a prow at each end
    P.push(part(new THREE.BoxGeometry(w, 2.4, len - w), C[0], { y: 1.2, z: len / 2 }));
    for (const z of [w / 2, len - w / 2]) P.push(part(new THREE.CylinderGeometry(w / 2, w / 2 * 1.08, 2.4, 8), C[0], { y: 1.2, z }));
    P.push(part(new THREE.BoxGeometry(w * 0.8, 0.12, len - w), C[1], { y: 2.46, z: len / 2 }));
    for (const z of [w / 2, len - w / 2]) P.push(part(new THREE.CylinderGeometry(w * 0.4, w * 0.4, 0.12, 8), C[1], { y: 2.46, z }));
  } else {
    // rocks, heaped across what they block
    const n = Math.max(1, Math.round(w / 1.25));
    for (let i = 0; i < n; i++) {
      const rw = w / n, h = 1.5 + ((i * 7 + Math.round(k.s0)) % 4) * 0.22;
      const g = jitter(new THREE.DodecahedronGeometry(1, 0), 0.08, 5 + i + Math.round(k.s0));
      g.scale(rw * 0.56, h * 0.6, len * 0.56);
      P.push(part(g, i % 2 ? C[0] : C[1], { x: -w / 2 + (i + 0.5) * rw, y: h * 0.5, z: len / 2, ry: i * 0.9 }));
    }
  }
  return P;
}

// a run that isn't snowed in; and how far down into the snow what stands in one goes (m): out of sight, whatever it is
const OPEN = { lies: 'open', k: 0 }, DEEP = { gate: 6, rest: 3.4 };

/**
 * A level's run, drawn: { group, update(dt, t, ctl), dispose() }.
 * `run`: the level's BoulderRun (run.js), whose state it follows; `paid`: the
 * ids of its coins that have paid already (they show pale); `ground(x, z)`:
 * the level's ground (the snow an avalanche leaves lies on it), with no snow over it if the run is ever snowed in.
 */
export function buildRun(run, paid = [], { ground = null } = {}) {
  const R = run.R, group = new THREE.Group(), own = [], mats = [], snow = R.chaser === 'avalanche';
  group.name = 'run';
  const mesh = (parts, name, ink = true) => {
    const geo = merge(dress(parts, snow ? ICE_MADE : MADE));
    for (const g of parts) g.dispose();
    own.push(geo);
    const m = new THREE.Group();
    m.name = name;
    m.add(new THREE.Mesh(geo, propMaterial));
    if (ink) m.add(new THREE.Mesh(geo, thinOutline));
    group.add(m);
    return m;
  };
  const stand = (m, s, u, drop = 0) => { const at = runAt(R, s, u); m.position.set(at.x, at.y - drop, at.z); m.rotation.set(0, at.yaw, 0); return m; };

  /** Chunks of the ice kit, each stood where it belongs down the path, as one mesh (null if there is nothing). */
  const baked = (chunks, name, ink = true) => {
    const parts = [], at = {}, m = new THREE.Matrix4();
    for (const c of chunks) {
      runAt(R, c.s, c.u, 0, at);
      m.makeRotationY(at.yaw).setPosition(at.x, at.y, at.z);
      for (const g of c.parts) parts.push(g.applyMatrix4(m));
    }
    return parts.length ? mesh(parts, name, ink) : null;
  };

  // ---- everything in the way: each its own mesh, since the boulder takes them one at a time
  // (in ice, `under` is the snow heaped on it once the avalanche has gone over: it comes up out of the floor)
  const things = [];
  for (const k of run.list) {
    if (k.kind === 'gap') continue;
    if (snow) things.push({ k, m: baked(iceChunks(k, R.half), 'run:' + k.kind), under: baked(buriedChunks(k, R.half), 'run:buried', false), up: 0 });
    else things.push({ k, m: stand(mesh(obstacleParts(k), 'run:' + k.kind), k.s0, (k.u0 + k.u1) / 2) });
  }
  // the gate's lintel, over the way through
  const posts = snow ? [] : run.list.filter((k) => k.gate);
  if (posts.length) {
    const C = LOOK.gate, h = Math.max(...posts.map((k) => k.h));
    stand(mesh([part(new THREE.BoxGeometry(2 * R.half + 1, 0.7, 1.5), C[0], { y: h + 0.65, z: 0.6 }), part(new THREE.BoxGeometry(2 * R.half + 1.4, 0.14, 1.8), C[1], { y: h + 1.07, z: 0.6 })], 'run:gate'), posts[0].s0, 0);
  }
  // the gaps: water in a stream, the dark in a crack (the level cuts the hole)
  const gapMats = { stream: new THREE.MeshBasicMaterial({ color: snow ? '#7fd3ee' : '#5fb6d6' }), crack: new THREE.MeshBasicMaterial({ color: snow ? '#173a5c' : '#1d1a22' }) };
  const holes = [];
  mats.push(gapMats.stream, gapMats.crack);
  for (const k of run.list) {
    if (k.kind !== 'gap') continue;
    if (snow) holes.push(baked(iceChunks(k, R.half), 'run:lips'));
    const stream = k.o.look !== 'crack', g = new THREE.PlaneGeometry(k.u1 - k.u0 + 0.5, k.s1 - k.s0 + 0.2);
    g.rotateX(-Math.PI / 2);
    own.push(g);
    const m = new THREE.Mesh(g, stream ? gapMats.stream : gapMats.crack);
    m.name = 'run:gap';
    group.add(stand(m, (k.s0 + k.s1) / 2, (k.u0 + k.u1) / 2, stream ? 0.45 : 0.95));
    holes.push(m);
  }

  // ---- the plinth and the idol, and the posts across the gully
  const I = R.idol, C = LOOK.plinth, w = I ? runWhere(R, I.x, I.z) : null;
  let plinth = null, idol = null, keep = null;
  if (I) {
    plinth = stand(mesh([
      part(new THREE.CylinderGeometry(0.62, 0.72, 0.16, 8), C[0], { y: 0.08 }),
      part(new THREE.CylinderGeometry(0.42, 0.5, 0.78, 8), C[1], { y: 0.55 }),
      part(new THREE.CylinderGeometry(0.58, 0.46, 0.12, 8), C[0], { y: 1.0 }),
    ], 'run:plinth'), w.s, w.u);
    const idolMat = toonMaterial({ color: '#ffcf4a', emissive: '#7a5200', emissiveIntensity: 0.4 });
    mats.push(idolMat);
    const idolGeo = merge([
      part(new THREE.CylinderGeometry(0.15, 0.2, 0.34, 7), '#ffffff', { y: 0.17 }),
      part(new THREE.SphereGeometry(0.17, 9, 7), '#ffffff', { y: 0.46 }),
      part(new THREE.ConeGeometry(0.1, 0.2, 5), '#ffffff', { y: 0.7 }),
      part(new THREE.BoxGeometry(0.5, 0.07, 0.09), '#ffffff', { y: 0.28 }),
    ]);
    own.push(idolGeo);
    idol = new THREE.Group();
    idol.name = 'run:idol';
    idol.add(new THREE.Mesh(idolGeo, idolMat), new THREE.Mesh(idolGeo, thinOutline));
    group.add(idol);
  }
  if (run.keep != null) {
    const teeth = [];
    for (let i = 0; i < 5; i++) teeth.push(part(new THREE.CylinderGeometry(0.24, 0.3, 1.5, 6), i % 2 ? LOOK.gate[0] : LOOK.gate[1], { x: (i - 2) * ((2 * R.half - 0.8) / 4), y: 0.75 }));
    keep = mesh(teeth, 'run:posts');
  }

  // ---- the boulder, and the shadow that runs ahead of it; or the avalanche (avalanche-art.js)
  const B = R.boulder, ball = new THREE.Group(), ballGeo = snow ? null : boulderGeometry(B.r), slide = snow ? buildAvalanche(run, { ground }) : null;
  const shadeGeo = new THREE.CircleGeometry(1, 20), shadeMat = new THREE.MeshBasicMaterial({ color: '#10131c', transparent: true, opacity: 0.3, depthWrite: false });
  shadeGeo.rotateX(-Math.PI / 2);
  own.push(shadeGeo); mats.push(shadeMat);
  const shade = new THREE.Mesh(shadeGeo, shadeMat);
  if (slide) group.add(slide.group);
  else {
    own.push(ballGeo);
    ball.name = 'run:boulder';
    ball.add(new THREE.Mesh(ballGeo, propMaterial), new THREE.Mesh(ballGeo, thinOutline));
    shade.name = 'run:shadow';
    shade.renderOrder = 2;
    group.add(ball, shade);
  }

  // ---- coins: gold, or pale if they have paid already
  const coinGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.07, 14).rotateX(Math.PI / 2);
  const gold = toonMaterial({ color: '#ffd54a', emissive: '#6a4a00', emissiveIntensity: 0.35 }), pale = toonMaterial({ color: '#e9e4d2', emissive: '#55524a', emissiveIntensity: 0.2, transparent: true, opacity: 0.6 });
  own.push(coinGeo); mats.push(gold, pale);
  const was = new Set(paid), coins = [gold, pale].map((mat, i) => {
    const list = run.coins.filter((c) => was.has(c.c.id) === !!i).map((c) => ({ c, at: runAt(R, c.c.s, c.c.u, c.c.h || 0, {}) }));
    const m = new THREE.InstancedMesh(coinGeo, mat, Math.max(1, list.length));
    m.name = i ? 'run:coins:paid' : 'run:coins';
    m.count = 0; m.frustumCulled = false;
    group.add(m);
    return { m, list };
  });

  // ---- stars round the head of whoever it flattened
  const starGeo = new THREE.OctahedronGeometry(0.13, 0), starMat = new THREE.MeshBasicMaterial({ color: '#fff3a8' });
  own.push(starGeo); mats.push(starMat);
  const stars = new THREE.Group();
  stars.name = 'run:stars';
  for (let i = 0; i < 5; i++) stars.add(new THREE.Mesh(starGeo, starMat));
  stars.visible = false;
  group.add(stars);

  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1), v = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0), right = new THREE.Vector3(), at = {}, b = {};
  let sunk = 0, flatT = 0;
  return {
    group,
    /** Once a frame. `ctl`: the controller (its place, for the stars). `over`: how it lies, if it is snowed in ({ lies, k }: run-play.js). */
    update(dt, t, ctl, over = OPEN) {
      const st = run.state, idle = st === 'idle';
      // what the boulder has rolled over is gone; what the snow has gone over is under a heap of it
      for (const h of holes) h.visible = over.k < 1;
      for (const o of things) {
        if (!snow) { o.m.visible = !o.k.gone; continue; }
        // (under the snow with the rest; but once the run is over, what it ends between stands)
        const under = o.k.gate && over.lies === 'over' ? 0 : over.k;
        o.m.visible = under < 1;
        o.m.position.y = -under * (o.k.gate ? DEEP.gate : DEEP.rest);
        if (!o.under) continue;
        o.up += ((o.k.gone ? 1 : 0) - o.up) * (o.k.gone ? 1 - Math.exp(-7 * dt) : 1);
        o.under.visible = o.up > 0.01 && under < 1;
        o.under.position.y = -(1 - o.up) * 2.2 - under * DEEP.rest;
      }
      slide?.update(dt, t, ctl);
      run.boulder(b);
      if (I) {
        idol.visible = idle;
        idol.position.set(I.x, I.y + 1.1 + Math.sin(t * 2) * 0.03, I.z);
        idol.rotation.y = t * 0.8;
        plinth.visible = idle || b.s < w.s - B.r * 0.7;
      }
      // the posts sink as the idol is lifted, and are back when the run is
      sunk += ((idle ? 0 : 1) - sunk) * (1 - Math.exp(-(idle ? 30 : 3.5) * dt));
      if (keep) { stand(keep, run.keep, 0, sunk * 1.7); keep.visible = sunk < 0.98; }
      // the boulder turns as far as it has rolled
      ball.position.set(b.x, b.y, b.z);
      right.set(Math.cos(b.yaw), 0, -Math.sin(b.yaw));
      ball.quaternion.setFromAxisAngle(right, b.roll);
      const close = ctl?.run?.close || 0;
      // its shadow lies on the gully's floor (tilted to its slope), from under the boulder out ahead of it:
      // the nearer the boulder, the longer and darker, until it falls over you
      const long = B.r * (1.15 + 2.1 * close), mid = Math.min(R.path.length - 0.5, b.s + long - B.r * 0.9);
      runAt(R, mid + 0.5, 0, 0, at);
      const y1 = at.y;
      runAt(R, mid - 0.5, 0, 0, at);
      const y0 = at.y;
      runAt(R, mid, 0, 0, at);
      shade.position.set(at.x, at.y + 0.07, at.z);
      shade.rotation.set(-Math.atan2(y1 - y0, 1), at.yaw, 0, 'YXZ');
      shade.scale.set(B.r * 1.05, 1, long);
      shadeMat.opacity = 0.26 + 0.3 * close;
      // coins turn and bob, as everywhere
      for (const K of coins) {
        let n = 0;
        for (const c of K.list) {
          if (c.c.taken || over.lies !== 'open') continue;
          q.setFromAxisAngle(up, t * 2.4 + c.at.x);
          v.set(c.at.x, c.at.y + 0.55 + Math.sin(t * 2 + c.at.z) * 0.08, c.at.z);
          K.m.setMatrixAt(n++, m4.compose(v, q, one));
        }
        K.m.count = n;
        K.m.instanceMatrix.needsUpdate = true;
      }
      // flattened: stars going round
      const flat = st === 'caught' && !!ctl && !snow;
      flatT = flat ? flatT + dt : 0;
      stars.visible = flat && flatT > 0.25;
      if (stars.visible) {
        stars.position.set(ctl.pos.x, ctl.pos.y + 0.75, ctl.pos.z);
        stars.children.forEach((s, i) => {
          const a = t * 4 + i * 1.2566;
          s.position.set(Math.cos(a) * 0.6, Math.sin(t * 6 + i) * 0.08, Math.sin(a) * 0.6);
          s.quaternion.copy(q2.setFromAxisAngle(up, a * 2));
        });
      }
    },
    dispose() {
      group.removeFromParent();
      slide?.dispose();
      for (const K of coins) K.m.dispose();
      for (const g of own) g.dispose();
      for (const m of mats) m.dispose();
    },
  };
}
