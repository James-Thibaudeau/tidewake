// What the picture being drawn now asks of the things in it. pipeline.js sets these round the draw of the scene;
// outside it (Low, effects off, a preview) they are as if there were no pipeline.
//
//   drawn     the share of the canvas's width and height the scene is drawn at. A point's size is in pixels, so
//             whatever sets gl_PointSize by the canvas multiplies by it (`uDrawn`; three's own points: sizePoints)
//   fine      a pixel of the finished picture, in pixels of the frame being drawn: TAA fills in what is finer than the
//             frame, so whatever fades out as it gets too small to draw judges by this (`uFine`)
//   ink       how wide a pixel's share of ink is at 1 m (`uInkPixel`), 0 without TAA: see INK_WIDTH_GLSL
//   trust     1 while the picture's alpha says how far TAA should trust the new frame over the ones before (taa.js)
//
// Alpha is free for that because nothing reads it: a solid thing writes none (pipeline.js masks it), and what is
// gone or elsewhere by the next frame (rain, a spark, spray) is `quick`: it writes how much of the pixel it covers.
// A little goes a long way: TRUST_ALL of cover is all the trust there is, so a thing that only adds light can say it with next to nothing.
import * as THREE from 'three';

export const drawing = {
  drawn: { value: 1 },
  fine: { value: 1 },
  trust: { value: 0 },
  ink: { value: 0 },
  gl: null,            // the context, while alpha is being kept for trust
  beforeSea: null,     // called just before the sea is drawn, when somebody wants what is behind it (pipeline.js)
};

/**
 * An ink hull's width, in its own space. Far off it is a fraction of a pixel: one frame draws that as a full line here
 * and nothing there, and TAA would blend those into grey. So with TAA it is kept INK_PIXELS wide (less in a picture under
 * INK_FROM pixels high, where a pixel is more of what you see), up to INK_MOST times its own width; further off it thins out.
 */
export const INK_PIXELS = 1.2;
export const INK_FROM = 1500;
export const INK_MOST = 3;
export const INK_WIDTH_GLSL = /* glsl */ `
uniform float uInkPixel;
#ifdef ONE_BONE
attribute float aWide; // (each part's share of the width: joined.js)
#endif
float inkWidth(float w, mat4 toEye, vec3 p) {
#if defined(USE_SKINNING) && !defined(ONE_BONE)
  return w; // (people and creatures: near enough, and only their bones know where they are)
#else
#ifdef ONE_BONE
  w *= aWide;
#endif
  return clamp(uInkPixel * -(toEye * vec4(p, 1.0)).z / length(toEye[0].xyz), w, w * ${INK_MOST.toFixed(1)});
#endif
}
`;
/** From a hull's own space to the eye's. */
export const INK_TO_EYE = `
#ifdef USE_INSTANCING
  mat4 inkToEye = modelViewMatrix * instanceMatrix;
#elif defined(ONE_BONE)
  mat4 inkToEye = modelViewMatrix * getBoneMatrix(skinIndex.x);
#else
  mat4 inkToEye = modelViewMatrix;
#endif
`;

/** This much cover, and the new frame is trusted whole. */
export const TRUST_ALL = 1 / 16;

/** `object` is somewhere else by the next frame, or changes where it stands: TAA takes it as it is now. */
export function quick(object) {
  const before = object.onBeforeRender, after = object.onAfterRender;
  object.onBeforeRender = function (...args) { before.apply(this, args); drawing.gl?.colorMask(true, true, true, true); };
  object.onAfterRender = function (...args) { after.apply(this, args); drawing.gl?.colorMask(true, true, true, false); };
  return object;
}

/** `object`'s material has `colorWrite: false`: three opens every channel again for whatever is drawn after it, alpha too. This shuts alpha. */
export function unseen(object) {
  const after = object.onAfterRender;
  object.onAfterRender = function (...args) { after.apply(this, args); if (drawing.gl) { args[0].state.buffers.color.setMask(true); drawing.gl.colorMask(true, true, true, false); } };
  return object;
}

/** three's own points are sized for the canvas: size them for what is being drawn into. A material with a patch of its own calls this from it. */
export function sizePoints(shader) {
  shader.uniforms.uDrawn = drawing.drawn;
  shader.vertexShader = 'uniform float uDrawn;\n' + shader.vertexShader.replace('#include <logdepthbuf_vertex>', 'gl_PointSize *= uDrawn;\n#include <logdepthbuf_vertex>');
}
THREE.PointsMaterial.prototype.onBeforeCompile = sizePoints;
