// The sun's shadows on the land: three's cascaded shadow maps (the CSM addon), folded into the 2-tone cel band
// so a cast shadow matches a self-shadowed side. fx.js builds them and has them follow the sun; the sea reads the
// same maps (sea-shadow.js).
import * as THREE from 'three';
import { CSM } from 'three/addons/csm/CSM.js';
import { castFrom } from '../sea-shadow.js';
import { isTouch } from '../config.js';

/** Which way round the five looks at a shadow map lie (radians), and how far a surface is lifted off itself to be asked about (m). contact.js asks the same way. */
export const LOOKS_TURN = 0.6, LIFT = 0.04;

// CSM multiplies the light colour by the shadow term, which on a toon
// material darkens an already-dark side a second time. Instead, hand the
// shadow to the toon BRDF, which treats it as "facing away from the light":
// cast shadows land in exactly the same band as self-shadowed faces.
function patchToonShadows() {
  const C = THREE.ShaderChunk;
  if (C.lights_toon_pars_fragment.includes('toonShadow')) return;
  // These are string patches against three's own chunks, so check every
  // match before applying any: after a three.js upgrade that moves the code,
  // shadows fall back to three's plain multiply instead of breaking shaders.
  // directional lights only (the spot-light line has the same start)
  const CALL = 'directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap';
  const CLOSE = 'vDirectionalShadowCoord[ i ] ) : 1.0;';
  const FADE = 'directLight.color = mix( prevColor, directLight.color, shouldFadeLastCascade ? ratio : 1.0 );';
  const TOON = 'vec3 irradiance = getGradientIrradiance( geometryNormal, directLight.direction ) * directLight.color;';
  const count = (str, sub) => str.split(sub).length - 1;
  // three turns its five looks at the map a different way at every pixel, to blur the edge with grain. Here the edge is
  // cut to a line, so the grain is a ragged fringe on it: the same five looks everywhere give a clean one.
  const GRAIN = 'float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;';
  if (count(C.shadowmap_pars_fragment, GRAIN)) C.shadowmap_pars_fragment = C.shadowmap_pars_fragment.replaceAll(GRAIN, `float phi = ${LOOKS_TURN.toFixed(2)};`);
  else console.warn('render: three.js shadow chunk changed; the edges of shadows are ragged again. Update patchToonShadows() in render/cel-shadows.js.');
  const frag = C.lights_fragment_begin;
  const calls = count(frag, CALL);
  if (!calls || calls !== count(frag, CLOSE) || !frag.includes(FADE) || !C.lights_toon_pars_fragment.includes(TOON)) {
    console.warn('render: three.js shadow chunks changed; cel shadows fall back to plain shadows. Update patchToonShadows() in render/cel-shadows.js.');
    return;
  }
  C.lights_pars_begin += /* glsl */ `
float toonShadow = 1.0;
float toonShadowMask(const in float s) {
#ifdef TOON
  toonShadow = s;
  return 1.0;
#else
  return s;
#endif
}`;
  C.lights_fragment_begin = frag
    .replaceAll(CALL, 'directLight.color *= toonShadowMask( ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap')
    .replaceAll(CLOSE, 'vDirectionalShadowCoord[ i ] ) : 1.0 );')
    .replace(FADE, FADE + '\n\t\t\t\t\ttoonShadow = mix( 1.0, toonShadow, shouldFadeLastCascade ? ratio : 1.0 );');
  C.lights_toon_pars_fragment = C.lights_toon_pars_fragment.replace(TOON, /* glsl */ `#ifdef USE_GRADIENTMAP
	float toonNL = min( dot( geometryNormal, directLight.direction ) * 0.5 + 0.5, toonShadow );
	vec3 irradiance = vec3( texture2D( gradientMap, vec2( toonNL, 0.0 ) ).r ) * directLight.color;
	#else
	vec3 irradiance = getGradientIrradiance( geometryNormal, directLight.direction ) * directLight.color * mix( 0.7, 1.0, toonShadow );
	#endif
	toonShadow = 1.0;`);
}

// Where each shadow cascade ends, in metres from the camera; the last is where shadows stop.
const SHADOW_SPLITS = { desktop: [39, 88, 700], touch: [39, 140] };
// …and on foot, where you are a few metres from what throws them: the near one drawn close round you, so its map is some
// two and a half times as fine there. The last stays where it is: that is how far off shadows are seen, and what the sea goes by.
const ON_FOOT = { desktop: [15, 60, 700], touch: [15, 140] };
// How far towards the sun a cascade looks for what throws a shadow into it (`margin`), and how deep its map
// is (`far`), in metres. With a low sun a tall mountain shades the sea a kilometre off: at 300 m the water in
// its lee was lit. The bias stays the same in metres whatever the depth;
// the finer maps on foot need less (`footBias`, the near one and the next), so a shadow starts nearer what throws it,
// and the near one's looks can lie further apart in it (`footRadius`, texels), which rounds off its steps.
const SHADOW_DEPTH = { margin: 1000, far: 2800, bias: 0.42, footBias: [0.11, 0.22], footRadius: 1.8 };

/** Shadow maps on, and the cascades that draw them: { csm, rig }, the rig already in the scene. */
export function buildShadows(renderer, scene, camera) {
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const rig = new THREE.Group();
  rig.name = 'fx-shadow-rig';
  // The cel band turns the last cascade's fade into a step: where shadows stop, a mountainside that
  // should be in shade shows a lit slab with a hard edge that slides as you sail. So the last cascade
  // reaches past a big island seen from offshore, and the near ones stay as fine as they were.
  const splits = [...(isTouch ? SHADOW_SPLITS.touch : SHADOW_SPLITS.desktop)];
  const csm = new CSM({
    camera, parent: rig,
    cascades: splits.length,
    maxFar: splits.at(-1),
    mode: 'custom',
    customSplitsCallback: (n, near, far, breaks) => { for (const m of splits) breaks.push(Math.min(1, m / far)); },
    shadowMapSize: isTouch ? 1024 : 2048,
    lightDirection: new THREE.Vector3(-1, -1, -1).normalize(),
    lightIntensity: 2,
    lightNear: 1, lightFar: SHADOW_DEPTH.far, lightMargin: SHADOW_DEPTH.margin,
    shadowBias: -SHADOW_DEPTH.bias / SHADOW_DEPTH.far,
  });
  csm.fade = true;
  for (const L of csm.lights) L.shadow.normalBias = LIFT;
  patchToonShadows();
  csm.splits = splits; // (tightenShadows changes them)
  castFrom(csm); // (the sea reads the same maps: sea-shadow.js)
  scene.add(rig);
  return { csm, rig };
}

/** Draw the near cascade close round you (`onFoot`), or as it is at sea; returns which. The caller has the cascades worked out again when it changes. */
export function tightenShadows(csm, onFoot) {
  onFoot = !!onFoot;
  if (csm.onFoot === onFoot) return onFoot;
  csm.onFoot = onFoot;
  const to = (onFoot ? ON_FOOT : SHADOW_SPLITS)[isTouch ? 'touch' : 'desktop'];
  csm.splits.splice(0, to.length, ...to);
  csm.lights.slice(0, -1).forEach((L, i) => { L.shadow.bias = -(onFoot ? SHADOW_DEPTH.footBias[i] : SHADOW_DEPTH.bias) / SHADOW_DEPTH.far; });
  csm.lights[0].shadow.radius = onFoot ? SHADOW_DEPTH.footRadius : 1;
  return onFoot;
}
