// The air (docs/rendering-plan.md): how thick the haze is between you and a thing, and what colour. Numbers and
// shader text only; air.js puts them into three's fog and gives them each frame's sky.
//
// It starts from the fog the game sets (near, far: sky.js by the weather, the eruption's ash, the crossing), whose
// thickness goes from 0 at `near` to 1 at `far`, and changes two things about it:
//
//   height   the haze lies on the water, so what stands up out of it is clearer, by how much air on the way there is
//            up out of the haze as well. But HOW FAR YOU CAN SEE IS THE WEATHER'S AND NEVER CHANGES: where the old
//            fog was AIR.held thick or more, this is the same to the last digit, however high a thing stands. And
//            thick weather (a fog bank, ashfall, the crossing's haze) is thick all the way up: see `clears`
//   colour   what a thing fades into is the sky it stands against: the horizon's colour the way you are looking,
//            gold towards a low sun and not away from it; nearer than that, a little warmer towards the sun and
//            cooler away
//
// Below, each rule is written twice, for the CPU and in GLSL; the `air` check holds the one to the other, and every
// weather to its range. No three.js here: tools/check.mjs reads it in Node.
import { smoothstep } from '../util.js';

export const AIR = {
  held: 0.9,           // from this thick on, the air is the old fog exactly
  haze: 45,            // m: this far up there is a third as much haze (1/e) as on the water
  clears: [500, 1700], // m of sight (the fog's far): under the first, height clears nothing; from the second, all it can
};

/** How much height clears the air when you can see `far` metres, 0-1. */
export const clears = (far) => smoothstep(AIR.clears[0], AIR.clears[1], far);

/** The haze between an eye `eye` metres up and a thing `y` metres up, as a share of what lies along the water, 0-1. */
export function hazeBetween(eye, y) {
  const a = Math.exp(-Math.max(eye, 0) / (2 * AIR.haze)), b = Math.exp(-Math.max(y, 0) / (2 * AIR.haze));
  return (a * a + 4 * a * b + b * b) / 6; // (Simpson's rule: both ends and the middle)
}

/** What the old fog's thickness `f` (0-1) comes to, `thin` being the share of haze that height takes away (0-1). */
export function airThick(f, thin) {
  const u = Math.min(f / AIR.held, 1), g = 1 - u * u;
  return f * (1 - thin * g * g);
}

/** All of it: how thick the air is on a thing `depth` metres off and `y` up, from `eye` up, in a fog of near and far. */
export const airAt = (depth, y, eye, near, far) => airThick(smoothstep(near, far, depth), clears(far) * (1 - hazeBetween(eye, y)));

/** How far a direction leans to the sun's side, 0 (away) to 1 (towards it), from the cosine between them on the level: the sky's own fall-off (sky.js, `side`). */
export const airLean = (cos) => Math.min(Math.max(cos * 0.5 + 0.5, 0), 1) ** 2.2;

// ---- in GLSL. uAir, four vec4s that air.js fills:
//   [0]  xy the sun's bearing on the level (x, z), z 1 / (2 haze), w how much height clears (0: the old fog)
//   [1]  what the air's colour differs by from the fog's, away from the sun…  [2] …and towards it
//   [3]  how much warmer towards the sun (and cooler away) before it is thick
export const AIR_VEC4S = 4;

/**
 * For a shader that works the air out for itself, at each pixel (ashore/ridge-cloud.js): airAlong(the way from the eye
 * to the place, in the world) is (how much height takes away, the lean); airThick as above; and airColor(the fog's
 * colour, how thick the air is, the lean).
 */
const ALONG = /* glsl */ `
	uniform vec4 uAir[ ${AIR_VEC4S} ];
	vec2 airAlong( const in vec3 way ) {
		float a = exp( - max( cameraPosition.y, 0.0 ) * uAir[ 0 ].z ), b = exp( - max( cameraPosition.y + way.y, 0.0 ) * uAir[ 0 ].z );
		float haze = ( a * a + 4.0 * a * b + b * b ) / 6.0;
		float cosine = dot( way.xz, uAir[ 0 ].xy ) / max( length( way.xz ), 0.001 );
		return vec2( uAir[ 0 ].w * ( 1.0 - haze ), pow( clamp( cosine * 0.5 + 0.5, 0.0, 1.0 ), 2.2 ) );
	}
`;
export const AIR_GLSL = /* glsl */ `
${ALONG}
	float airThick( const in float f, const in float thin ) {
		float u = min( f / ${AIR.held.toFixed(2)}, 1.0 ), g = 1.0 - u * u;
		return f * ( 1.0 - thin * g * g );
	}
	vec3 airColor( const in vec3 haze, const in float thick, const in float lean ) {
		return haze + mix( uAir[ 1 ].rgb, uAir[ 2 ].rgb, lean ) + uAir[ 3 ].rgb * ( ( lean * 2.0 - 1.0 ) * ( 1.0 - thick ) );
	}
`;

// Where they go in three's fog chunks: [chunk, the text it must have, what takes its place]
export const AIR_PATCHES = [
  ['fog_pars_vertex', 'varying float vFogDepth;', `varying float vFogDepth;\n\tvarying vec2 vAir;\n${ALONG}`],
  ['fog_vertex', 'vFogDepth = - mvPosition.z;', 'vFogDepth = - mvPosition.z;\n\tvAir = airAlong( mvPosition.xyz * mat3( viewMatrix ) ); // (the way there from the eye, in the world)'],
  ['fog_pars_fragment', 'varying float vFogDepth;', `varying float vFogDepth;\n\tvarying vec2 vAir;\n${AIR_GLSL}`],
  ['fog_fragment', 'float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );', 'float fogFactor = airThick( smoothstep( fogNear, fogFar, vFogDepth ), vAir.x );'],
  ['fog_fragment', 'mix( gl_FragColor.rgb, fogColor, fogFactor )', 'mix( gl_FragColor.rgb, airColor( fogColor, fogFactor, vAir.y ), fogFactor )'],
];
