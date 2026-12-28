// How a town is drawn (docs/rendering-plan.md, 25.6c): its triangles as geometry, and the toon material they wear. It is
// the props' material but for one thing. A town is one batch in its island's space, with every house in it turned its own
// way, and the marks of a surface (render/toon-light.js) are laid on straight along a shape's own space: planks and courses
// of tiles would run askew over every roof. So each corner says how its house is turned (`aTurn`, from town-shapes.js's
// `turn`), and the marks are laid by where it is on the house. What it is made of is `aSurf`, as anywhere (town-made.js).
//   townGeometry(A)     a batch of town-shapes.js's as geometry
//   townMaterial()      what a town's buildings, small things and near kit are drawn with
//   turned(material)    the same for a toon material of another sort (the ground: sea-town.js)
//   dressed(geo, entry, yaw)   a three.js shape turned by `yaw`, told what it is made of (New Saltmarsh: sea-camp.js)
//   lamplit(material)   the marks alone, on a material that no sun or sky lights (inside the pagoda: ashore/town-inside.js)
// On Low there are no surfaces, and it is the props' own material: one of its own would be drawn at another moment, and where
// two things touch at the same depth it is the first drawn that shows.
import * as THREE from 'three';
import { propMaterial } from './props.js';
import { toonGradient, toonMaterial } from './toon.js';
import { NO_SURFACE, surfaceUniforms } from './render/toon-light.js';
import { AXIS, surfacesGlsl } from './render/surfaces.js';
import { made, surfFor, TILT } from './town-made.js';

// surfaces are compiled in (fx.js, before anything is built)
const surfacesIn = () => !!surfaceUniforms.uSurfMaps.value;

// where a point is on its house, and which way it faces there (a roof at 45° counts as a top)
const LAID = 'vSurfNor = normal;';
const TURNED = /* glsl */ `${LAID}
		float townC = cos( aTurn ), townS = sin( aTurn );
		vSurfPos.xz = mat2( townC, townS, - townS, townC ) * vSurfPos.xz;
		vSurfNor = vec3( townC * normal.x - townS * normal.z, normal.y * ${TILT.toFixed(2)}, townS * normal.x + townC * normal.z );`;

/** Toon material `m` with its surfaces laid by `aTurn`: only where surfaces are compiled in at all. */
export function turned(m) {
  const compile = m.onBeforeCompile, key = m.customProgramCacheKey;
  m.onBeforeCompile = function (shader, renderer) {
    compile.call(this, shader, renderer);
    if (shader.vertexShader.includes(LAID)) shader.vertexShader = 'attribute float aTurn;\n' + shader.vertexShader.replace(LAID, TURNED);
  };
  m.customProgramCacheKey = function () { const k = key.call(this); return k.includes('|surfaces') ? `${k}|turned` : k; };
  m.defaultAttributeValues = { ...NO_SURFACE, aTurn: [0] };
  return m;
}

let own = null;
export function townMaterial() {
  if (!surfacesIn()) return propMaterial;
  return (own ||= turned(toonMaterial({ vertexColors: true, gradientMap: toonGradient() })));
}

/** A batch of town-shapes.js's (`done()`) as geometry; one of panes has when each lights in place of what it is made of. */
export function townGeometry(A) {
  const g = new THREE.BufferGeometry(), set = (name, array, size) => array && g.setAttribute(name, new THREE.BufferAttribute(array, size));
  set('position', A.position, 3); set('normal', A.normal, 3); set('color', A.color, 3);
  set('aWarm', A.warm, 3); set('aLit', A.lit, 2);
  if (surfacesIn()) { set('aSurf', A.surf, 1); set('aTurn', A.turn, 1); }
  g.computeBoundingSphere();
  return g;
}

/** All of `geo` (loose triangles, already turned by `yaw` about y) is made of `entry`, as town-made.js writes it. Gives it back. */
export function dressed(geo, entry, yaw = 0) {
  const m = made(entry), P = geo.attributes.position, N = geo.attributes.normal, surf = new Float32Array(P.count), c = Math.cos(yaw), s = Math.sin(yaw);
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < P.count; i++) [c * P.getX(i) - s * P.getZ(i), P.getY(i), s * P.getX(i) + c * P.getZ(i)].forEach((v, k) => { lo[k] = Math.min(lo[k], v); hi[k] = Math.max(hi[k], v); });
  const [w, h, d] = hi.map((v, k) => v - lo[k]), wide = w >= d ? 0 : 2, long = h > w && h > d ? 1 : wide;
  for (let i = 0; i < P.count; i += 3) {
    const [x, y, z] = ['getX', 'getY', 'getZ'].map((get) => N[get](i) + N[get](i + 1) + N[get](i + 2)), l = Math.hypot(x, y, z) || 1;
    surf.fill(surfFor(m, (c * x - s * z) / l, y / l, (s * x + c * z) / l, long, wide), i, i + 3);
  }
  geo.setAttribute('aSurf', new THREE.BufferAttribute(surf, 1));
  geo.setAttribute('aTurn', new THREE.BufferAttribute(new Float32Array(P.count).fill(yaw), 1));
  return geo;
}

const LAMPLIT_VERT = /* glsl */ `
attribute float aSurf;
attribute float aTurn;
flat varying float vSurf;
varying vec3 vSurfPos;
varying vec3 vSurfNor;
`;
const LAMPLIT_FRAG = /* glsl */ `
uniform highp sampler2DArray uSurfMaps;
flat varying float vSurf;
varying vec3 vSurfPos;
varying vec3 vSurfNor;
${surfacesGlsl()}
`;
// (laid as render/toon-light.js lays them, for things never more than a few metres off)
const LAMPLIT_MARKS = /* glsl */ `#include <color_fragment>
	{
		vec3 px = dFdx( vSurfPos ), py = dFdy( vSurfPos );
		int no = int( vSurf + 0.5 ), id = no % ${AXIS}, axis = no / ${AXIS};
		if ( no > 0 ) {
			vec3 an = abs( vSurfNor );
			int side = an.x > an.y ? ( an.x > an.z ? 0 : 2 ) : ( an.y > an.z ? 1 : 2 ), u = axis == side ? ( side + 1 ) % 3 : axis, v = 3 - u - side;
			vec4 B = SURF_B[ id ];
			vec2 at = vec2( vSurfPos[ u ], vSurfPos[ v ] ), ax = vec2( px[ u ], px[ v ] ), ay = vec2( py[ u ], py[ v ] );
			float there = 1.0, soft = clamp( max( length( ax ), length( ay ) ) * B.x * 25.6, 0.05, 0.5 );
			if ( SURF_C[ id ].x > 0.5 ) there = smoothstep( 0.42, 0.52, textureGrad( uSurfMaps, vec3( at / 11.3, 0.0 ), ax / 11.3, ay / 11.3 ).b );
			vec4 M = textureGrad( uSurfMaps, vec3( at * B.x + float( side ) * 0.37, float( id ) ), ax * B.x, ay * B.x );
			diffuseColor.rgb *= ( 1.0 - B.y * there * smoothstep( 0.5 - soft, 0.5 + soft, M.a ) ) * ( 1.0 - B.z * smoothstep( 0.5 - soft, 0.5 + soft, M.b ) );
		}
	}`;

/** MeshBasicMaterial `m` with the marks of what its shapes are made of, and nothing that needs a light: only where surfaces are compiled in at all. */
export function lamplit(m) {
  m.onBeforeCompile = (shader) => {
    if (!surfacesIn()) return;
    shader.uniforms.uSurfMaps = surfaceUniforms.uSurfMaps;
    shader.vertexShader = LAMPLIT_VERT + shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n\tvSurf = aSurf;\n\tvSurfPos = position;\n\t${TURNED}`);
    shader.fragmentShader = LAMPLIT_FRAG + shader.fragmentShader.replace('#include <color_fragment>', LAMPLIT_MARKS);
  };
  m.customProgramCacheKey = () => (surfacesIn() ? 'lamplit|surfaces' : 'lamplit');
  m.defaultAttributeValues = { ...NO_SURFACE, aTurn: [0] };
  return m;
}
