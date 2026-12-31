// The little brass lantern an explorer carries at the hip ashore: yours, and
// Sable's in a foot race. Put away by day, lit at dusk and in a cave. Its light stays in the
// scene all day, dark: a light that comes and goes has every shader on the
// island built again.
import * as THREE from 'three';
import { part, merge, propMaterial, thinOutline } from '../props.js';

let handGeo = null;
const handGlow = new THREE.MeshBasicMaterial({ color: '#ffd98a' });

function lanternGeometry() {
  if (handGeo) return handGeo;
  handGeo = merge([
    part(new THREE.BoxGeometry(0.16, 0.03, 0.16), '#7a5426', { y: 0.0 }),
    part(new THREE.BoxGeometry(0.16, 0.03, 0.16), '#7a5426', { y: 0.2 }),
    part(new THREE.ConeGeometry(0.12, 0.08, 4), '#7a5426', { y: 0.25, ry: Math.PI / 4 }),
    part(new THREE.TorusGeometry(0.05, 0.012, 4, 8), '#c9a44a', { y: 0.32 }),
    ...[[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([a, b]) => part(new THREE.BoxGeometry(0.02, 0.2, 0.02), '#7a5426', { x: a * 0.07, y: 0.1, z: b * 0.07 })),
  ]);
  return handGeo;
}

/** Hang a lantern at explorer `ex`'s left hip. Returns { group, body, light, flame }. */
export function hangLantern(ex) {
  const geo = lanternGeometry();
  const g = new THREE.Group(), body = new THREE.Group();
  const flame = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), handGlow);
  flame.position.y = 0.1;
  body.add(new THREE.Mesh(geo, propMaterial), new THREE.Mesh(geo, thinOutline), flame);
  const light = new THREE.PointLight(0xffc878, 0, 16, 1.5);
  light.position.y = 0.12;
  g.add(body, light);
  // at the left hip, just in front of the satchel (it rides on the pelvis)
  g.position.set(0.23, -0.06, 0.09);
  ex.pelvis.add(g);
  return { group: g, body, light, flame };
}

/** Light it for the hour, or for the dark you are in (`night` 0..1) and swing it with the walk (`speed`, m/s). `phase` keeps two from flickering as one. */
export function lightLantern(h, night, t, speed, phase = 0) {
  const u = t + phase;
  const flick = 1 + Math.sin(u * 9) * 0.04 + Math.sin(u * 23) * 0.03;
  h.light.intensity = night * 7 * flick;
  h.body.visible = night > 0.05;
  h.group.rotation.x = Math.sin(u * 3.1) * 0.12 * Math.min(1, speed / 3);
}
