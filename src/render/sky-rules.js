// The light from the sky, as numbers (sky-light.js draws the sky they are worked out from). Light that comes from all
// round is kept as nine numbers for each of red, green and blue (spherical harmonics), in three.js's own order, so its
// LightProbe can carry them: the first is how much there is in all, the next three how much more comes from above,
// from the south and from the east, and the last five anything finer.
//
//   project     a cube of the sky  → the nine
//   fromHemi    a hemisphere light → the nine, exactly: a scene with fixed light looks as it did
//   ambientOf   the sky's light as a thing in the scene gets it: how bright the hemisphere light would have been, so
//               nights stay readable, and the colour of the sky each side faces
//
// No three.js here: tools/check.mjs reads it in Node (the `render` check).

/** The pixels a side of the cube has, and every how many of them the ambient is worked out from. */
export const SKY = {
  size: 64, every: 4,
  // Of the ambient's colour and direction, how much is the sky's own; the rest is the hemisphere light's, which is a
  // good deal paler. Less by night, when the sky is so deep a blue that a face lit by it alone would be hard to make out.
  share: { day: 0.5, night: 0.3 },
  // …and the finest five are held back a little: whole, they overshoot into rings round a low sun
  fine: 0.7,
  ease: 1,           // seconds the ambient takes to follow the sky
  ashore: 0.55,      // on land, how far what is below the horizon goes from the sea's colour to the ground's
};
/** The ground's colour, as bright as the light says (linear). */
const GROUND = [0.36, 0.27, 0.16];

export const lum = (r, g, b) => 0.2126 * r + 0.7152 * g + 0.0722 * b;

/** Which way a point of a cube's face looks: `s`, `t` from -1 to 1 across the texture, faces +x -x +y -y +z -z. (Not a unit vector.) */
export function faceDir(face, s, t) {
  switch (face) {
    case 0: return [1, -t, -s];
    case 1: return [-1, -t, s];
    case 2: return [s, 1, t];
    case 3: return [s, -1, -t];
    case 4: return [s, -t, 1];
    default: return [-s, -t, -1];
  }
}

/** The nine shapes, for a unit vector (as three.js's SphericalHarmonics3.getBasisAt). */
export function basis(x, y, z) {
  return [0.282095, 0.488603 * y, 0.488603 * z, 0.488603 * x, 1.092548 * x * y, 1.092548 * y * z, 0.315392 * (3 * z * z - 1), 1.092548 * x * z, 0.546274 * (x * x - y * y)];
}

/** The nine of one face: `at(col, row)` is the light there, [r, g, b]. Added up over the six, they are the sky's. */
export function project(face, at, out = new Float64Array(27)) {
  const { size, every } = SKY, cell = (2 * every) / size;
  out.fill(0);
  for (let row = every >> 1; row < size; row += every) for (let col = every >> 1; col < size; col += every) {
    const s = (2 * (col + 0.5)) / size - 1, t = (2 * (row + 0.5)) / size - 1, d = faceDir(face, s, t), l = Math.hypot(...d);
    const w = (cell * cell) / (l * l * l), B = basis(d[0] / l, d[1] / l, d[2] / l), c = at(col, row);
    for (let i = 0; i < 9; i++) for (let k = 0; k < 3; k++) out[i * 3 + k] += c[k] * B[i] * w;
  }
  return out;
}

// what a surface gets from each of the nine: three.js's numbers (shGetIrradianceAt)
const ALL = 0.886227, SIDE = 2 * 0.511664;

/** A hemisphere light's nine: `sky` and `ground` are its colours times its strength, [r, g, b]. */
export function fromHemi(sky, ground, out = new Float64Array(27)) {
  out.fill(0);
  for (let k = 0; k < 3; k++) { out[k] = (sky[k] + ground[k]) / 2 / ALL; out[3 + k] = (sky[k] - ground[k]) / 2 / SIDE; }
  return out;
}

/** The light on a surface facing (x, y, z), from the nine (as three.js's shader works it out). */
export function lightOn(sh, x, y, z) {
  const f = [ALL, SIDE * y, SIDE * z, SIDE * x, 0.858086 * x * y, 0.858086 * y * z, 0.743125 * z * z - 0.247708, 0.858086 * x * z, 0.429043 * (x * x - y * y)];
  return [0, 1, 2].map((k) => f.reduce((n, v, i) => n + v * sh[i * 3 + k], 0));
}

/**
 * The ambient: `sky` (the nine of the cube) made as bright in all as the hemisphere light `sky9`, and mixed into it by
 * SKY.share. `night` 0-1.
 */
export function ambientOf(sky, hemi, night, out = new Float64Array(27)) {
  const want = lum(hemi[0], hemi[1], hemi[2]), have = lum(sky[0], sky[1], sky[2]);
  const share = have > 1e-6 ? SKY.share.day + (SKY.share.night - SKY.share.day) * night : 0, k = share ? want / have : 0;
  for (let i = 0; i < 27; i++) out[i] = hemi[i] * (1 - share) + sky[i] * k * share * (i > 11 ? SKY.fine : 1);
  return out;
}

/**
 * What is below the horizon, [r, g, b]: the hemisphere light's colour from below (`sea`), or on land the ground's, as
 * much darker than the sky in the cube (`sky`, its brightness) as that light is from below than from above (`above`).
 */
export function belowOf(sea, above, sky, ashore, out = [0, 0, 0]) {
  const k = ashore ? SKY.ashore : 0, l = lum(...sea) / lum(...GROUND), dim = sky / Math.max(lum(...above), 1e-4);
  for (let i = 0; i < 3; i++) out[i] = (sea[i] + (GROUND[i] * l - sea[i]) * k) * dim;
  return out;
}
