// What things are made of, in the toon material: every one that toon.js makes gets this patch (surfacePatch), and it does
// something only where a shape says it is made of something (`aSurf`, surfaces.js). A shape that says nothing is `plain` and
// is drawn as it always was. On Low, and with ?fx= that leaves `surfaces` out, nothing here is compiled in.
//
// What is drawn, and what keeps it drawn:
//   marks        seams, cracks and ripples, one darker tone cut hard, and a second tone of the thing's own colour in broad
//                pieces. Laid on by the shape's own space, so they go with a ship as she rolls; gone 55 m off
//   light, shade the same clean edge as ever: IT NEVER SEES THE BUMPS, only the plain shape
//   highlights   one hard shape where the sun is thrown back, its size by how rough the thing is, broken up by the bumps
//   mirrors      the sky's cube (sky-light.js) in three steps of brightness, on what is smooth: brass, glass, ice, wet sand
//   rain         what faces up goes darker, and lies in hard-edged pools that mirror the sky
// None of it goes over surfaces.js's MOST, so nothing here blooms.
import * as THREE from 'three';
import { FADE, MOST, SHINE, STEPS, WET, AXIS, SURFACES, SURFACE_NAMES, SHORE, surfacesGlsl } from './surfaces.js';
import { surfaceMaps } from './surface-maps.js';
import { skyUniforms } from './sky-light.js';

export const surfaceUniforms = { uSurfMaps: { value: null }, uSurfOn: { value: 0 }, uSurfBump: { value: 0 }, uWet: { value: 0 }, uShore: { value: -1e4 } };
let installed = false;

/** Before anything is drawn (fx.js), for a setting that has the effect `surfaces`. `bumps`: highlights break up (not on Medium). */
export function installSurfaces(renderer, { bumps = true } = {}) {
  installed = true;
  surfaceUniforms.uSurfMaps.value = surfaceMaps(renderer);
  surfaceUniforms.uSurfOn.value = 1;
  surfaceUniforms.uSurfBump.value = bumps ? 1 : 0;
}

/** Rain wets things in a few seconds, and they dry slowly. `rain`: 0-1; `whole`: as it comes to rest; `sea`: the view has a sea, at a height of 0. */
export function stepWet(rain, dt, whole = false, sea = true) {
  surfaceUniforms.uShore.value = sea ? SHORE : -1e4;
  const U = surfaceUniforms.uWet, to = Math.min(1, rain * 1.4);
  U.value = whole ? to : U.value + (to - U.value) * (1 - Math.exp(-dt / (to > U.value ? WET.on : WET.off)));
  if (U.value < 0.004 && !to) U.value = 0;
}

const SAND = SURFACE_NAMES.indexOf('sand'), WET_SAND = SURFACE_NAMES.indexOf('wetSand');
const num = (n) => (Number.isInteger(n) ? n.toFixed(1) : String(n));

const VERT_HEAD = /* glsl */ `
attribute float aSurf;
flat varying float vSurf;
varying float vSurfWet; // (how it takes the rain blends from point to point, as the paint does: where snow meets grass the wet has no teeth)
varying vec3 vSurfPos;
varying vec3 vSurfNor;
const float SURF_WET[${SURFACE_NAMES.length}] = float[${SURFACE_NAMES.length}](${Object.values(SURFACES).map((S) => num(S.wet)).join(', ')});
`;
// (in metres, whatever the thing is scaled by: a mast is a short pole drawn out)
const VERT = /* glsl */ `
#include <begin_vertex>
	{
		mat3 surfTurn = mat3( modelMatrix );
		#ifdef USE_INSTANCING
			surfTurn = surfTurn * mat3( instanceMatrix );
		#elif defined( ONE_BONE )
			surfTurn = surfTurn * mat3( boneMatX ); // (joined.js)
		#endif
		vSurf = aSurf;
		vSurfWet = SURF_WET[ int( aSurf + 0.5 ) % ${AXIS} ];
		vSurfPos = position * vec3( length( surfTurn[ 0 ] ), length( surfTurn[ 1 ] ), length( surfTurn[ 2 ] ) );
		vSurfNor = normal;
	}
`;

const HEAD = /* glsl */ `
uniform highp sampler2DArray uSurfMaps;
uniform samplerCube uSkyCube;
uniform float uSkyMean;
uniform float uSkyOn;
uniform float uSurfOn;
uniform float uSurfBump;
uniform float uWet;
uniform float uShore;
flat varying float vSurf;
varying float vSurfWet;
varying vec3 vSurfPos;
varying vec3 vSurfNor;
${surfacesGlsl()}
vec4 surfA = vec4( 1.0, 0.0, 0.0, 0.0 ); // rough, metal, mirror, bump: of this point (plain: nothing)
vec3 surfN = vec3( 0.0 );                // which way it leans, bumps and all
vec3 surfShine = vec3( 0.0 );            // the highlights on it
float surfCut( const in float v, const in float soft ) { return smoothstep( 0.5 - soft, 0.5 + soft, v ); }
/** A highlight from one light: one hard shape round where it is thrown straight back at the eye. */
void surfGlint( const in IncidentLight light, const in float facing, const in vec3 toEye, const in vec3 color ) {
	if ( surfA.x >= ${num(SHINE.none)} || facing < 0.5 ) return;
	float edge = cos( mix( ${num(SHINE.least)}, ${num(SHINE.most)}, surfA.x / ${num(SHINE.none)} ) );
	float on = smoothstep( edge, edge + ( 1.0 - edge ) * 0.22, dot( surfN, normalize( light.direction + toEye ) ) );
	surfShine += light.color * mix( vec3( 1.0 ), color * 1.6, surfA.y ) * ( on * ${num(+(SHINE.strength / Math.PI).toFixed(5))} * ( 1.15 - surfA.x ) );
}
`;

// Before the lights: what is here, its marks on its colour, and which way it leans.
const MARKS = /* glsl */ `
	surfN = normal;
	{
		// (slopes are worked out before anything is asked: they are wrong inside an if)
		vec3 surfPx = dFdx( vSurfPos ), surfPy = dFdy( vSurfPos ), eyeX = dFdx( - vViewPosition ), eyeY = dFdy( - vViewPosition );
		int surfNo = int( vSurf + 0.5 );
		if ( surfNo > 0 && uSurfOn > 0.5 ) {
			int id = surfNo % ${AXIS}, axis = surfNo / ${AXIS};
			vec4 B = SURF_B[ id ];
			float wets = vSurfWet;
			if ( id == ${SAND} ) {
				// sand the sea has just been over, along a line of its own (metres up, and wandering)
				vec3 world = cameraPosition - vViewPosition * mat3( viewMatrix );
				float edge = textureGrad( uSurfMaps, vec3( world.xz / 7.0, 0.0 ), surfPx.xz / 7.0, surfPy.xz / 7.0 ).a;
				if ( world.y < uShore + edge * 0.5 ) { id = ${WET_SAND}; B = SURF_B[ id ]; wets = B.w; diffuseColor.rgb *= vec3( 0.74, 0.69, 0.62 ); }
			}
			surfA = SURF_A[ id ];
			float near = 1.0 - smoothstep( ${num(FADE[0])}, ${num(FADE[1])}, length( vViewPosition ) );
			if ( near > 0.0 ) {
				// laid flat on whichever side of the shape this is, its grain along \`axis\`
				vec3 an = abs( vSurfNor );
				int side = an.x > an.y ? ( an.x > an.z ? 0 : 2 ) : ( an.y > an.z ? 1 : 2 );
				int u = axis == side ? ( side + 1 ) % 3 : axis, v = 3 - u - side;
				vec2 at = vec2( vSurfPos[ u ], vSurfPos[ v ] ), ax = vec2( surfPx[ u ], surfPx[ v ] ), ay = vec2( surfPy[ u ], surfPy[ v ] );
				float there = near;
				if ( SURF_C[ id ].x > 0.5 ) {
					vec4 D = textureGrad( uSurfMaps, vec3( at / 11.3, 0.0 ), ax / 11.3, ay / 11.3 );
					there *= surfCut( D.b + 0.03, 0.05 );
					at += ( D.ba - 0.5 ) * 0.55; // (and pulled about, so the tile doesn't show)
				}
				vec4 M = textureGrad( uSurfMaps, vec3( at * B.x + float( side ) * 0.37, float( id ) ), ax * B.x, ay * B.x );
				float soft = clamp( max( length( ax ), length( ay ) ) * B.x * 128.0 * 0.2, 0.05, 0.5 );
				diffuseColor.rgb *= ( 1.0 - B.y * there * surfCut( M.a, soft ) ) * ( 1.0 - B.z * near * surfCut( M.b, soft ) );
				vec2 lean = ( M.rg * 2.0 - 1.0 ) * ( surfA.w * there * uSurfBump );
				vec3 q1 = cross( eyeY, normal ), q0 = cross( normal, eyeX );
				vec3 along = q1 * ax.x + q0 * ay.x, across = q1 * ax.y + q0 * ay.y;
				float far2 = max( dot( along, along ), dot( across, across ) );
				surfN = normalize( normal + ( along * lean.x + across * lean.y ) * ( far2 > 0.0 ? inversesqrt( far2 ) : 0.0 ) );
			}
			if ( uWet > 0.0 && wets > 0.0 ) {
				float up = smoothstep( 0.5, 0.6, inverseTransformDirection( normal, viewMatrix ).y );
				if ( up > 0.0 ) {
					float lie = textureGrad( uSurfMaps, vec3( vSurfPos.xz / ${num(WET.patch)}, 0.0 ), surfPx.xz / ${num(WET.patch)}, surfPy.xz / ${num(WET.patch)} ).a;
					float pool = up * near * surfCut( lie + ( uWet - 1.0 ) * 0.4 - 0.05, 0.03 ) * min( wets * 12.5, 1.0 );
					diffuseColor.rgb *= 1.0 - wets * uWet * up;
					surfA.x = mix( surfA.x, ${num(WET.rough)}, pool );
					surfA.z = max( surfA.z, ${num(WET.mirror)} * pool );
					surfN = normalize( mix( surfN, normal, pool * 0.7 ) );
				}
			}
		}
	}
	#include <lights_toon_fragment>
`;

// After them: the highlights, and what it mirrors.
const FINISH = /* glsl */ `
	if ( surfA.x < 1.0 ) {
		vec3 before = outgoingLight;
		if ( surfA.z > 0.0 && uSkyOn > 0.5 ) {
			vec3 toEye = normalize( vViewPosition );
			vec3 sky = textureLod( uSkyCube, inverseTransformDirection( reflect( - toEye, surfN ), viewMatrix ), surfA.x * 6.0 ).rgb;
			float l = max( dot( sky, vec3( 0.2126, 0.7152, 0.0722 ) ), 1e-4 ), bright = l / uSkyMean;
			float lit = bright < ${num(STEPS.at[0])} ? ${num(STEPS.light[0])} : bright < ${num(STEPS.at[1])} ? ${num(STEPS.light[1])} : ${num(STEPS.light[2])};
			vec3 hue = sky / l;
			// metal: its own colour, lighter and darker as the sky it shows is; anything else: the sky laid over it, more at a glancing angle
			float away = 1.0 - max( dot( surfN, toEye ), 0.0 ), glance = 0.25 + 0.25 * step( 0.45, away ) + 0.5 * step( 0.72, away );
			// (…and where it shows something dark, deeper in its own colour: gold goes amber and not olive)
			// (max: far off, some graphics cards make the bare root of a small number no number at all, and that spreads through the bloom as black blocks)
			vec3 own = material.diffuseColor / max( max( material.diffuseColor.r, material.diffuseColor.g ), max( material.diffuseColor.b, 1e-3 ) );
			vec3 metal = outgoingLight * mix( vec3( 1.0 ), mix( vec3( 1.0 ), hue, 0.1 ) * mix( sqrt( max( own, 0.0 ) ), vec3( 1.0 ), clamp( lit, 0.0, 1.0 ) ) * lit, surfA.z );
			vec3 other = mix( outgoingLight, hue * ( lit * uSkyMean ), surfA.z * glance );
			outgoingLight = mix( other, metal, surfA.y );
		}
		outgoingLight += surfShine;
		// (held down whole, not a colour at a time: that would turn gold green)
		float most = max( outgoingLight.r, max( outgoingLight.g, outgoingLight.b ) ), least = max( before.r, max( before.g, before.b ) );
		outgoingLight *= min( 1.0, max( least, ${num(MOST)} ) / max( most, 1e-4 ) );
	}
	#include <opaque_fragment>
`;

const DIRECT = 'reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );';
const NEEDS = ['#include <lights_toon_pars_fragment>', '#include <lights_toon_fragment>', '#include <opaque_fragment>'];
let warned = false;

/** The toon shader with surfaces in it, or as it is if three.js's has changed. */
function patchShader(shader) {
  const chunk = THREE.ShaderChunk.lights_toon_pars_fragment;
  if (NEEDS.some((t) => !shader.fragmentShader.includes(t)) || !shader.vertexShader.includes('#include <begin_vertex>') || chunk.split(DIRECT).length !== 2) {
    if (!warned) console.warn('render: three.js toon shader changed; things are drawn with no surfaces. Update render/toon-light.js.');
    warned = true;
    return;
  }
  Object.assign(shader.uniforms, surfaceUniforms, skyUniforms);
  shader.vertexShader = VERT_HEAD + shader.vertexShader.replace('#include <begin_vertex>', VERT);
  // (the light's own shadow, where cel-shadows.js has put it in the chunk: read before the chunk forgets it)
  const shadow = chunk.includes('toonShadow') ? 'toonShadow' : '1.0', open = chunk.indexOf('{', chunk.indexOf('void RE_Direct_Toon')) + 1;
  const pars = `${chunk.slice(0, open)}\n\tfloat surfFacing = min( dot( geometryNormal, directLight.direction ) * 0.5 + 0.5, ${shadow} );${chunk.slice(open).replace(DIRECT, `${DIRECT}\n\tsurfGlint( directLight, surfFacing, geometryViewDir, material.diffuseColor );`)}`;
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <lights_toon_pars_fragment>', () => HEAD + pars)
    .replace('#include <lights_toon_fragment>', () => MARKS)
    .replace('#include <opaque_fragment>', () => FINISH);
}

/** Give toon material `base` its surfaces, round a patch of its own (`patch`: toon.js, toonMaterial). Asked as it is compiled: materials are made before the settings are known. */
export function surfacePatch(base, patch = {}) {
  const own = patch.onBeforeCompile;
  base.onBeforeCompile = function (shader, renderer) {
    own?.call(this, shader, renderer);
    if (installed) patchShader(shader);
  };
  base.customProgramCacheKey = () => `${patch.cacheKey ?? (own ? own.toString() : '')}${installed ? '|surfaces' : ''}`;
}
/** A shape with no number is plain: what the shader reads where there is none. (three.js sets it before each draw.) */
export const NO_SURFACE = { aSurf: [0] };
