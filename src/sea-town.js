// A port's town as seen from the sea (docs/shipped-plans.md, "Port towns"): draws
// what town-layout.js laid out and town-shapes.js turned into triangles. A town is
// a dozen draws however many houses it has:
//   the ground      the quay, the streets, the square and every plinth
//   the buildings   every house, the church and the feature in one batch, and its ink
//   the blocks      the same as plain blocks, for far off
//   small things    barrels, racks, stalls, fences, washing, the windows' glazing bars, and
//                   their ink (no ink on Low, and no glazing bars)
//   the panes       every window, lantern glass and clock face: blue by day, and after
//                   dusk each lights at its own moment, so the town lights up one window
//                   at a time. A third go dark again late; Grandma's never does
//   the lamps       a soft glow round every lantern, one batch of dots
//   Grandma's lamp  a bright glow in her window every night you're away (env.home.lamp: home.js)
//   and the life    boats on the swell, chimney smoke, the clock's hands, windmills' sails
//                   turning with the wind, a hot spring's steam, the lamps' streaks on the water (not on Low), a
//                   glow over the town from far off
// No light is added to the scene: everything lit is a bright flat colour that the
// bloom picks up, and is plainly lit without it.
import * as THREE from 'three';
import { propMaterial, thinOutline } from './props.js';
import { glowBoost, toonGradient, toonMaterial } from './toon.js';
import { townGeometry, townMaterial, turned } from './town-material.js';
import { fishingBoat } from './sea-saltmarsh.js';
import { WAVE_GLSL, waveUniforms, rideWaves } from './waves.js';
import { MOORED } from './config.js';
import { meshTown, townCost, ballArrays, BOAT_TRIANGLES } from './town-shapes.js';
import { TOWN_NIGHT } from './town-styles.js';
import { smoothstep, clamp, lerp, TAU } from './util.js';
import { sizePoints } from './render/drawing.js';
import { fogUniforms } from './render/air.js';

// ---- what every town shares: one material a batch, and the hour they all keep
const lights = { uNight: { value: 0 }, uLate: { value: 0 }, uBoost: { value: 1 }, uDim: { value: 1 } };
const streakU = { uStreak: { value: 0 }, uColor: { value: new THREE.Color('#ffa64a') } };

// the air covers a lit pane less than it covers a wall: a town's lights carry through haze
const SOFT_FOG = /* glsl */ `
vec3 paneClear = gl_FragColor.rgb;
#include <fog_fragment>
gl_FragColor.rgb = mix( gl_FragColor.rgb, paneClear, 0.55 * vOn );`;

let made = null;
function materials(glowMap) {
  if (made) return made;
  const ground = turned(toonMaterial({ vertexColors: true, gradientMap: toonGradient(), polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }, { rim: false }));
  // a pane shows its day colour until `night` passes its own mark (aLit.x), and goes dark again when the late hours pass aLit.y
  const panes = new THREE.MeshBasicMaterial({ vertexColors: true });
  panes.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, lights);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 aWarm;\nattribute vec2 aLit;\nuniform float uNight;\nuniform float uLate;\nvarying vec3 vWarm;\nvarying float vOn;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWarm = aWarm;\nvOn = smoothstep(aLit.x, aLit.x + 0.03, uNight) * (1.0 - smoothstep(aLit.y, aLit.y + 0.04, uLate));');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uNight;\nuniform float uBoost;\nuniform float uDim;\nvarying vec3 vWarm;\nvarying float vOn;')
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb * mix(1.0, 0.14, uNight), vWarm * uBoost * uDim, vOn);')
      .replace('#include <fog_fragment>', SOFT_FOG);
  };
  panes.customProgramCacheKey = () => 'tidewake-town-panes';
  // the lamps' glow: one dot each, its own size, never smaller than a couple of pixels however far off
  const lamps = new THREE.PointsMaterial({ map: glowMap, vertexColors: true, size: 1, sizeAttenuation: true, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  lamps.onBeforeCompile = (sh) => {
    sizePoints(sh);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aSize;')
      .replace('gl_PointSize = size;', 'gl_PointSize = size * aSize;')
      .replace('#include <logdepthbuf_vertex>', 'gl_PointSize = max(gl_PointSize, 2.5);\n#include <logdepthbuf_vertex>');
  };
  lamps.customProgramCacheKey = () => 'tidewake-town-lamps';
  // the lamps' light on the water: a broken streak that rides the waves
  const streaks = new THREE.ShaderMaterial({
    uniforms: { ...fogUniforms(), ...waveUniforms, ...streakU },
    vertexShader: /* glsl */ `
${WAVE_GLSL}
varying vec2 vUv;
#include <fog_pars_vertex>
void main() {
  vUv = uv;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  wp.y = waveHeight(wp.xz) + position.y;
  vec4 mvPosition = viewMatrix * wp;
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`,
    fragmentShader: /* glsl */ `
uniform vec3 uColor;
uniform float uStreak;
uniform float uTime;
varying vec2 vUv;
#include <fog_pars_fragment>
void main() {
  float side = 1.0 - abs(vUv.x - 0.5) * 2.0;
  float dash = 0.5 + 0.5 * sin(vUv.y * 30.0 - uTime * 2.2 + sin(vUv.x * 9.0 + uTime) * 1.5);
  float a = min(1.0, pow(max(1.0 - vUv.y, 0.0), 1.2) * smoothstep(0.0, 0.4, side) * mix(0.5, 1.0, dash) * uStreak);
  gl_FragColor = vec4(uColor, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}`,
    transparent: true, depthWrite: false, fog: true, blending: THREE.AdditiveBlending,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  });
  const smoke = toonMaterial({ vertexColors: false, gradientMap: toonGradient(), transparent: true, opacity: 0.5, depthWrite: false }, { rim: false });
  const hands = new THREE.MeshBasicMaterial({ color: 0x2a2320 });
  return (made = { ground, panes, lamps, streaks, smoke, hands });
}

/** A ball round all of these: [x, y, z, r], `r` how far what is there ever gets. So a town behind you is not drawn for its smoke. */
function reachOf(list) {
  const box = new THREE.Box3(), at = new THREE.Vector3(), ball = new THREE.Sphere();
  for (const [x, y, z, r] of list) box.expandByPoint(at.set(x - r, y - r, z - r)).expandByPoint(at.set(x + r, y + r, z + r));
  return box.getBoundingSphere(ball);
}

const BOAT_PAINT = ['#f1ece0', '#bfe0e6', '#f3c9c2', '#f5dc9a', '#cfe6c4', '#e9e2d0'];
const SMOKE_DAY = new THREE.Color('#d9d6d0'), SMOKE_NIGHT = new THREE.Color('#5d6274'), STEAM_DAY = new THREE.Color('#ffffff'), STEAM_NIGHT = new THREE.Color(1.9, 1.9, 1.9);   // (over white: it catches what light there is)

/**
 * Build a town in its island's own space.
 *   layout    town-layout.js's layoutTown(I)
 *   ground    the island's height as it is drawn, at a point of its own space
 *   at        [x, z] where the island is in the world (the boats ride the sea where they are drawn)
 *   low       the Low quality town: no glazing bars, half the lamps' glow, no streaks on the water, no ink on the small things
 *   glowMap   a soft dot, for the lamps (none = no glow)
 * Returns { group, outlines (to hide when far), detail (to show only when near), far
 * (to show only when far), setLod('near' | 'mid' | 'far') for whoever has no streamer,
 * update(time, night, boat, { dayT, wind, dim }), dispose(), cost (by count: town-shapes.js),
 * mesh (what it was built from) }.
 */
export function buildSeaTown({ layout, ground, at = [0, 0], low = false, glowMap = null }) {
  const M = meshTown(layout, { ground, low }), mat = materials(glowMap);
  const group = new THREE.Group();
  group.name = 'town';
  const outlines = [], detail = [], far = [], own = [];
  const add = (mesh, list) => { mesh.userData.own = true; group.add(mesh); if (list) list.push(mesh); return mesh; };

  add(new THREE.Mesh(townGeometry(M.ground), mat.ground));
  const bGeo = townGeometry(M.buildings), sGeo = townGeometry(M.small);
  add(new THREE.Mesh(bGeo, townMaterial()), outlines);
  add(new THREE.Mesh(bGeo, thinOutline), detail);
  add(new THREE.Mesh(townGeometry(M.blocks), townMaterial()), far);
  add(new THREE.Mesh(sGeo, townMaterial()), detail);
  if (!low) add(new THREE.Mesh(sGeo, thinOutline), detail);
  const panes = add(new THREE.Mesh(townGeometry(M.panes), mat.panes));
  panes.renderOrder = 1;

  // ---- the lamps' glow, and their streaks on the water
  const shown = M.lamps.filter((l) => !l.dim);
  let lamps = null;
  if (glowMap && shown.length) {
    const g = new THREE.BufferGeometry(), p = new Float32Array(shown.length * 3), c = new Float32Array(shown.length * 3), sz = new Float32Array(shown.length);
    shown.forEach((l, i) => { p.set([l.x, l.y, l.z], i * 3); c.set(l.color, i * 3); sz[i] = l.size; });
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('aSize', new THREE.BufferAttribute(sz, 1));
    g.computeBoundingSphere();
    lamps = add(new THREE.Points(g, mat.lamps));
    lamps.renderOrder = 4;
  }
  const nightOnly = new THREE.Group();   // (the streamer shows and hides what is in it by distance; the hour shows and hides the group)
  group.add(nightOnly);
  if (!low && M.streaks.length) {
    const p = [], uv = [];
    for (const S of M.streaks) {
      const x0 = S.x + S.nx * 2.6, z0 = S.z + S.nz * 2.6, x1 = x0 + S.nx * 17, z1 = z0 + S.nz * 17, tx = -S.nz, tz = S.nx;
      const a = [x0 - tx * 0.9, 0.12, z0 - tz * 0.9], b = [x0 + tx * 0.9, 0.12, z0 + tz * 0.9], d = [x1 + tx * 1.7, 0.12, z1 + tz * 1.7], e = [x1 - tx * 1.7, 0.12, z1 - tz * 1.7];
      p.push(...a, ...b, ...d, ...a, ...d, ...e, ...a, ...d, ...b, ...a, ...e, ...d);
      uv.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1, 0, 0, 1, 1, 1, 0, 0, 0, 0, 1, 1, 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    const streaks = new THREE.Mesh(g, mat.streaks);
    g.computeBoundingSphere(); g.boundingSphere.radius += 12;   // (they ride the waves)
    streaks.renderOrder = 3; streaks.userData.own = true;   // over the shallows and the surf
    nightOnly.add(streaks);
    outlines.push(streaks);
  }
  // from far off: one soft glow over the town, so a port shows on the night horizon before its houses do
  const glowMat = new THREE.SpriteMaterial({ map: glowMap, color: 0xffb964, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const glow = new THREE.Sprite(glowMat);
  glow.position.set(M.centre.x, M.centre.y + 4, M.centre.z);
  glow.scale.set(M.centre.r * 3.2, M.centre.r * 1.5, 1);
  glow.visible = false;
  group.add(glow);
  own.push(glowMat);
  // the lamp in Grandma's window, lit every night you're away
  let lamp = null;
  if (M.cottageLamp && glowMap) {
    const lampMat = new THREE.SpriteMaterial({ map: glowMap, color: 0xffc06a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    lamp = new THREE.Sprite(lampMat);
    lamp.position.set(...M.cottageLamp);
    lamp.scale.setScalar(5.5);
    lamp.visible = false;
    lamp.renderOrder = 4;
    group.add(lamp);
    own.push(lampMat);
  }

  // ---- boats along the quay, riding the swell, and pulled up the beach
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3(), col = new THREE.Color(), ride = {};
  let boats = null;
  if (M.berths.length) {
    const geo = fishingBoat('#ffffff'), n = M.berths.length, SIZE = 1.25;
    if (geo.attributes.position.count / 3 > BOAT_TRIANGLES) console.warn(`sea-town.js: a boat is ${geo.attributes.position.count / 3} triangles, more than town-shapes.js counts (${BOAT_TRIANGLES})`);
    boats = add(new THREE.InstancedMesh(geo, propMaterial, n), detail);
    const ink = add(new THREE.InstancedMesh(geo, thinOutline, n), detail);
    ink.instanceMatrix = boats.instanceMatrix;
    M.berths.forEach((B, i) => {
      boats.setColorAt(i, col.set(BOAT_PAINT[i % BOAT_PAINT.length]));
      const y = B.ashore ? ground(B.x, B.z) - 0.15 : 0;
      q.setFromEuler(e.set(B.ashore ? -0.06 : 0, B.yaw, B.ashore ? 0.3 : 0, 'YXZ'));
      boats.setMatrixAt(i, m.compose(v.set(B.x, y, B.z), q, sc.setScalar(SIZE)));
    });
    boats.computeBoundingSphere();
    ink.boundingSphere = boats.boundingSphere;
    boats.userData.size = SIZE;
  }

  // ---- chimney smoke: three puffs a chimney, rising and leaning with the wind; and a hot spring's steam,
  // whiter, wider and slower, and thicker after dark (the same puffs, so no draw of its own)
  let smoke = null, reach = null;
  const PUFFS = 3;
  if (M.smoke.length + M.steam.length) {
    const B = ballArrays(), g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(B.position, 3)); g.setAttribute('normal', new THREE.BufferAttribute(B.normal, 3));
    smoke = add(new THREE.InstancedMesh(g, mat.smoke, (M.smoke.length + M.steam.length) * PUFFS), outlines);
    smoke.frustumCulled = false;
    reach = reachOf([...M.smoke, ...M.steam].map(([x, y, z, big = 1]) => [x, y + 2.3, z, 9 + big]));
    for (let i = 0; i < smoke.count; i++) smoke.setColorAt(i, SMOKE_DAY);
  }

  // ---- the clock's hands: an hour hand and a minute hand a face
  let hands = null;
  if (M.clock.length) {
    const g = new THREE.BoxGeometry(1, 1, 0.06).translate(0, 0.4, 0);
    hands = add(new THREE.InstancedMesh(g, mat.hands, M.clock.length * 2), detail);
  }
  // ---- the windmills' sails: one set a mill, turned with the wind (standing still from far off, in the mill's block)
  let sails = null, sailInk = null, sailTurn = 0, sailAt = null;
  if (M.mills.length) {
    const g = townGeometry(M.sails);
    sails = add(new THREE.InstancedMesh(g, townMaterial(), M.mills.length), outlines);
    sailInk = add(new THREE.InstancedMesh(g, thinOutline, M.mills.length), detail);
    sailInk.instanceMatrix = sails.instanceMatrix;
    sails.boundingSphere = sailInk.boundingSphere = reachOf(M.mills.map((S) => [S.x, S.y, S.z, g.boundingSphere.center.length() + g.boundingSphere.radius + 0.5]));
  }
  const Z = new THREE.Vector3(0, 0, 1), Y = new THREE.Vector3(0, 1, 0);
  const setClock = (hours) => {
    M.clock.forEach((C, i) => {
      const out = [Math.sin(C.yaw), Math.cos(C.yaw)];
      for (const [j, turn, len, wid] of [[0, (hours % 12) / 12, C.r * 0.52, 0.2], [1, hours % 1, C.r * 0.82, 0.13]]) {
        q.setFromAxisAngle(Y, C.yaw).multiply(q2.setFromAxisAngle(Z, -turn * TAU));
        hands.setMatrixAt(i * 2 + j, m.compose(v.set(C.x + out[0] * (0.09 + j * 0.03), C.y, C.z + out[1] * (0.09 + j * 0.03)), q, sc.set(wid, len, 1)));
      }
    });
    hands.instanceMatrix.needsUpdate = true;
  };
  if (hands) { setClock(10 + 10 / 60); hands.computeBoundingSphere(); }

  const N = TOWN_NIGHT;
  let clockAt = -1;
  function update(time, night = 0, boat = null, env = {}) {
    const dim = env.dim ?? 1, dayT = env.dayT;
    lights.uNight.value = night;
    lights.uBoost.value = Math.min(glowBoost.value, 1.7);
    lights.uDim.value = dim;
    // the late hours: 0 from dawn to the middle of the evening, 1 by the small hours
    const since = dayT == null ? 0 : (dayT - 0.75 + 1) % 1;   // of a day, since dusk
    lights.uLate.value = since < 0.5 ? smoothstep(0.1, 0.32, since) : 0;
    const lit = smoothstep(N.from - 0.03, N.from + 0.15, night);
    if (lamps) { lamps.visible = lit > 0.01; mat.lamps.opacity = lit * dim * 0.9; }
    nightOnly.visible = lit > 0.01;
    streakU.uStreak.value = lit * dim * 1.25;
    // the glow over the town comes up as the town falls behind
    const away = boat ? Math.hypot(boat.x - at[0] - M.centre.x, boat.z - at[1] - M.centre.z) : 0;
    glowMat.opacity = lit * dim * 0.42 * smoothstep(550, 1100, away);
    glow.visible = glowMat.opacity > 0.01;
    if (lamp) {
      lamp.material.opacity = env.home?.lamp ? lit * dim * (0.85 + 0.1 * Math.sin(time * 2.3) * Math.sin(time * 3.7)) : 0;
      lamp.visible = lamp.material.opacity > 0.01;
    }

    if (boats && boats.visible) {
      const SIZE = boats.userData.size;
      M.berths.forEach((B, i) => {
        if (B.ashore) return;
        // laid along the waves from bow to stern and side to side, so the sea never comes aboard
        const R = rideWaves(at[0] + B.x, at[1] + B.z, B.yaw, MOORED.len * SIZE, MOORED.beam * SIZE, ride);
        q.setFromEuler(e.set(R.pitch + Math.sin(time * 0.7 + i * 1.7) * 0.015, B.yaw, R.roll + Math.sin(time * 1.1 + i * 3.4) * 0.03, 'YXZ'));
        boats.setMatrixAt(i, m.compose(v.set(B.x, R.y - MOORED.sink * SIZE + Math.sin(time * 0.9 + i * 1.7) * 0.03, B.z), q, sc.setScalar(SIZE)));
      });
      boats.instanceMatrix.needsUpdate = true;
    }
    if (smoke && smoke.visible) {
      const w = env.wind, wx = w ? clamp(w.x, -1.2, 1.2) : 0.35, wz = w ? clamp(w.y, -1.2, 1.2) : 0.15;
      col.copy(SMOKE_DAY).lerp(SMOKE_NIGHT, smoothstep(0.3, 0.8, night));
      M.smoke.forEach(([x, y, z], i) => {
        for (let j = 0; j < PUFFS; j++) {
          const k = (time * 0.11 + j / PUFFS + i * 0.37) % 1, s = lerp(0.22, 0.85, k) * smoothstep(0, 0.12, k) * (1 - smoothstep(0.55, 1, k));
          q.setFromAxisAngle(Y, i + j * 2.1 + time * 0.2);
          smoke.setMatrixAt(i * PUFFS + j, m.compose(v.set(x + wx * k * k * 5 + Math.sin(i * 2.4 + j) * 0.15, y + k * 4.6, z + wz * k * k * 5), q, sc.set(s, s * 0.85, s)));
          smoke.setColorAt(i * PUFFS + j, col);
        }
      });
      const cold = smoothstep(0.2, 0.8, night), first = M.smoke.length * PUFFS;
      col.copy(STEAM_DAY).lerp(STEAM_NIGHT, cold);
      M.steam.forEach(([x, y, z, big], i) => {
        for (let j = 0; j < PUFFS; j++) {
          const k = (time * 0.07 + j / PUFFS + i * 0.29) % 1, s = big * lerp(0.35, 0.9, k) * lerp(0.8, 1.2, cold) * smoothstep(0, 0.15, k) * (1 - smoothstep(0.5, 1, k));
          q.setFromAxisAngle(Y, i * 1.3 + j * 2.1 + time * 0.1);
          smoke.setMatrixAt(first + i * PUFFS + j, m.compose(v.set(x + wx * k * k * 3.5 + Math.sin(i * 2.4 + j * 2) * 0.4, y + k * lerp(3.2, 4.6, cold), z + wz * k * k * 3.5), q, sc.set(s, s * 0.7, s)));
          smoke.setColorAt(first + i * PUFFS + j, col);
        }
      });
      // Left out when out of view, from the second picture on. Three.js measures its ball at the first, and only the ball's size is changed here: see-through
      // things are drawn in the order of their middles, and with another one the lighthouse's beam and the smoke before it changed places
      if (reach && smoke.boundingSphere) { smoke.boundingSphere.radius = reach.radius + smoke.boundingSphere.center.distanceTo(reach.center); smoke.frustumCulled = true; reach = null; }
      smoke.instanceMatrix.needsUpdate = true;
      smoke.instanceColor.needsUpdate = true;
    }
    if (hands && hands.visible && dayT != null && Math.abs(dayT - clockAt) > 0.0004) { clockAt = dayT; setClock(dayT * 24); }
    if (sails) {
      // a turn every eight seconds or so in a fair breeze, slower in a light one, never quite still
      const dt = sailAt == null ? 0 : clamp(time - sailAt, 0, 0.25), w = env.wind ? Math.hypot(env.wind.x, env.wind.y) : 0.6;
      sailAt = time;
      sailTurn += dt * (0.2 + 0.75 * Math.min(1.4, w));
      if (sails.visible) {
        M.mills.forEach((S, i) => {
          q.setFromAxisAngle(Y, S.yaw).multiply(q2.setFromAxisAngle(Z, -(sailTurn + S.phase)));
          sails.setMatrixAt(i, m.compose(v.set(S.x, S.y, S.z), q, sc.setScalar(1)));
        });
        sails.instanceMatrix.needsUpdate = true;
      }
    }
  }

  /** Show what belongs at a distance (the game's streamer does the same from the three lists). */
  function setLod(state) {
    for (const o of outlines) o.visible = state !== 'far';
    for (const o of detail) o.visible = state === 'near';
    for (const o of far) o.visible = state === 'far';
  }
  setLod('near');
  update(0, 0);
  return { group, outlines, detail, far, sailInk, setLod, update, dispose() { for (const o of own) o.dispose(); }, cost: townCost(M), mesh: M };
}
