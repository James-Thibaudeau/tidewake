// The gallery's look at the pressed-flower book's flowers (ashore/flower-art.js,
// the rules ashore/flowers.js): one flower as it grows on its island, on the
// floor, swaying and (after dark) glowing as it does in the game. `kind` is
// which (thrift, campion, … moonflower; `all` stands the eleven in a row);
// `explorer=1` stands the explorer beside it, for its size. The `flowers`
// sheet is every kind by day and by night.
import * as THREE from 'three';
import { buildFlower } from '../ashore/flower-art.js';
import { FLOWER_KINDS } from '../ashore/flowers.js';
import { Explorer } from '../explorer.js';
import { profileFrom } from './subjects.js';

export const FLOWER_CHOICES = [...FLOWER_KINDS, 'all'];

export function flowerView(q, stage) {
  const warnings = [];
  let kind = q.kind || 'thrift';
  if (!FLOWER_CHOICES.includes(kind)) { warnings.push(`kind=${kind} is not a flower (${FLOWER_CHOICES.join(', ')})`); kind = 'thrift'; }
  const group = new THREE.Group();
  stage.add(group);
  const kinds = kind === 'all' ? FLOWER_KINDS : [kind];
  const arts = kinds.map((k, i) => {
    const A = buildFlower(k);
    A.group.position.x = (i - (kinds.length - 1) / 2) * 0.8;
    group.add(A.group);
    return A;
  });
  let ex = null;
  if (q.explorer === '1') {
    ex = new Explorer(profileFrom({}, warnings));
    ex.setPose('ground');
    ex.root.position.set(kinds.length * 0.4 + 0.5, 0, 0);
    group.add(ex.root);
  }
  return {
    group, ground: 'floor', warnings, note: kind,
    update(dt, t, env) { for (const A of arts) A.update(t, env.night); ex?.update(dt, t, { footSpeed: 0, lookRel: 0 }); },
    dispose() { for (const A of arts) A.dispose(); ex?.dispose(); },
  };
}
