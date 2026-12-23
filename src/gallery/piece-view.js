// The gallery's look at set pieces (Phase 18.4: the rules ashore/set-pieces.js,
// the look ashore/set-piece-art.js and set-piece-more.js): one kit on the floor, as it stands ashore,
// its moving parts going. `kind` is which (windmill, lighthouse, … hull; `all`
// stands them in a row); `explorer=1` stands the explorer beside it, for its
// size. On its island: `show=level&at=piece&piece=<kind>`; at sea, on the real
// island that has it: `show=island&piece=<kind>&at=piece`. The sheets are
// `pieces`, `pieces-round`, `pieces-new`, `pieces-ashore` and `pieces-sea`.
import * as THREE from 'three';
import { buildSetPiece } from '../ashore/set-piece-art.js';
import { PIECE_KINDS, SET_PIECES } from '../ashore/set-pieces.js';
import { Explorer } from '../explorer.js';
import { profileFrom } from './subjects.js';

export const PIECE_CHOICES = [...PIECE_KINDS, 'all'];

export function pieceView(q, stage) {
  const warnings = [];
  let kind = q.kind || 'windmill';
  if (!PIECE_CHOICES.includes(kind)) { warnings.push(`kind=${kind} is not a set piece (${PIECE_CHOICES.join(', ')})`); kind = 'windmill'; }
  const group = new THREE.Group();
  stage.add(group);
  const kinds = kind === 'all' ? PIECE_KINDS : [kind];
  let x = 0;
  const arts = kinds.map((k, i) => {
    const A = buildSetPiece(k, { seed: i });
    x += i ? SET_PIECES[kinds[i - 1]].r + SET_PIECES[k].r + 1 : 0;
    A.group.position.x = x;
    group.add(A.group);
    return A;
  });
  group.position.x = -x / 2;
  let ex = null;
  if (q.explorer === '1') {
    ex = new Explorer(profileFrom({}, warnings));
    ex.setPose('ground');
    ex.root.position.set(x + SET_PIECES[kinds[kinds.length - 1]].r + 0.9, 0, 0.6);
    group.add(ex.root);
  }
  const tall = Math.max(...kinds.map((k) => SET_PIECES[k].tall));
  return {
    group, ground: 'floor', warnings, note: kind,
    spot: { x: 0, y: tall * 0.45, z: 0, span: Math.max(tall + 2, x + 6), yaw: 0.6, pitch: 0.18 },
    update(dt, t) { for (const A of arts) A.update(dt, t); ex?.update(dt, t, { footSpeed: 0, lookRel: 0 }); },
    dispose() { for (const A of arts) A.dispose(); ex?.dispose(); },
  };
}
