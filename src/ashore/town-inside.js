// Going up inside a building of a town (Phase 24.7: Lionhead's pagoda): while you are in it, it is cut open at the
// floor you are on, so the view looks straight in at the stair from the front (camera.js, `level.faces`), and what is
// drawn inside is all of it up to there (town-near-inside.js). The building is the sea's own (sea-town.js), whose batch
// has it last, a storey at a time (town-shapes.js `cuts`), so cutting it is drawing less of that batch and costs nothing;
// come out of the door, or go aboard, and it is whole again. The inside is one draw, and only while you are in there.
//   const inside = buildInside({ level, sea, low, things, cuts });   // null for a town with no such building (`things`: the near kit's
//                                                                  // batch, `cuts`: where each storey's begin in it, town-near.js)
//   group.add(inside.mesh); inside.update(pos, grounded, night); … inside.dispose();
import * as THREE from 'three';
import { meshInside } from '../town-near-inside.js';

const DAY = new THREE.Color(1, 1, 1), NIGHT = new THREE.Color(0.86, 0.8, 0.72);

export function buildInside({ level, sea, low = false, things = null, cuts = null }) {
  const M = sea?.mesh;
  if (!level.inside || !M?.cuts) return null;
  const A = meshInside(level, { low }), g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(A.position, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(A.normal, 3));
  g.setAttribute('color', new THREE.BufferAttribute(A.color, 3));
  g.computeBoundingSphere();
  // (lamplit, its light in its colours: the sun and the moon are outside)
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true }), mesh = new THREE.Mesh(g, mat);
  mesh.visible = false;
  // the batches the building is in, and the glow of its lanterns: each storey's goes with it
  const of = (B) => sea.group.children.find((o) => o.isMesh && o.geometry.attributes.position.array === B.position)?.geometry;
  const walls = of(M.buildings), panes = of(M.panes), glows = sea.group.children.find((o) => o.isPoints)?.geometry, F = level.inside.frame, near = level.inside.storeys[0].w;
  const sizes = glows?.attributes.aSize, full = sizes && sizes.array.slice(), lampsAt = glows?.attributes.position;
  let at = -1;
  const out = {
    mesh, triangles: A.triangles, whole: Infinity,
    get storey() { return at; },
    /** `pos`: your feet; `grounded`: you stand on something (a hop doesn't take you up a storey). */
    update(pos, grounded, night = 0) {
      const i = level.inside.at(pos.x, pos.y, pos.z);
      if (grounded || (i < 0) !== (at < 0)) cut(i);
      mat.color.lerpColors(DAY, NIGHT, night);
    },
    dispose() { cut(-1); g.dispose(); mat.dispose(); },
  };
  function cut(i) {
    if (i === at) return;
    at = i;
    mesh.visible = i >= 0;
    if (i >= 0) g.setDrawRange(0, A.ends[i]);
    walls?.setDrawRange(0, i < 0 ? Infinity : M.cuts.buildings[i]);
    panes?.setDrawRange(0, i < 0 ? Infinity : M.cuts.panes[i]);
    // (at the top the gallery is there, and what waits on it, until it is yours)
    if (cuts) things.setDrawRange(0, i < 0 || i === cuts.length - 1 ? out.whole : cuts[i]);
    // (and its great light with its beam: you are in the room with it)
    for (const o of sea.group.parent?.children || []) if (o.name === 'lamp') for (const m of o.isSprite ? [o] : o.children) m.visible = i < 0;
    if (sizes) {
      for (let k = 0; k < full.length; k++) sizes.array[k] = i >= 0 && lampsAt.getY(k) > M.cuts.at[i] && Math.hypot(lampsAt.getX(k) - F.x, lampsAt.getZ(k) - F.z) < near ? 0 : full[k];
      sizes.needsUpdate = true;
    }
  }
  return out;
}
