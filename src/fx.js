// Visual effects layered over the plain renderer: the door the game knocks on. What draws them is in render/:
//   tiers       which quality setting runs what, and at what size
//   pace        the size High is drawn at while frames run slow
//   pipeline    the order of a frame: scene, motion, ink, TAA, bloom + exposure + tone + mood, SMAA
//   look        the finished picture's exposure, tone curve and moods, as numbers
//   air         the haze between you and a thing, in place of three's plain fog
//   sky-light   the sky in a small cube: the light in the shade, and what smooth things mirror
//   toon-light  what things are made of, in the toon material
//   contact     the dark line where things touch: occlusion, and the last half metre of the sun's shadows
//   sea-mirror  what the sea mirrors: the sky, and the ship and the land, from a small picture of them (sea-picture)
//   cel-shadows three's cascaded shadow maps (CSM addon), folded into the 2-tone cel band
//   motion-blur, light-shafts, soft-focus   what the lens does to a finished frame (lens-rules: how much of each, and when)
//   drawing     what a thing in the scene may ask for, or be asked, while a frame is drawn
// The rim light is the toon material's (toon.js). This file turns them on and has them follow the sky's
// sun or moon, the weather and the view.
//
// Everything is optional (Low: nothing). For A/B comparisons `?fx=0` disables every effect and `?fx=bloom,shadows`
// picks a subset (names: EFFECTS in render/tiers.js); `?draw=0.6` draws the scene at that share of the canvas, and
// `?tone=neutral|agx` swaps the tone curve for one of three.js's. The look before TAA is `?fx=edges,bloom,grade,smaa,shadows,rim&draw=1`.
import * as THREE from 'three';
import { rimUniforms, glowBoost } from './toon.js';
import { stepCast } from './sea-shadow.js';
import { EFFECTS, tierOf } from './render/tiers.js';
import { Pace } from './render/pace.js';
import { TONES } from './render/look.js';
import { buildShadows, tightenShadows } from './render/cel-shadows.js';
import { Pipeline } from './render/pipeline.js';
import { installAir, setAir } from './render/air.js';
import { SkyLight } from './render/sky-light.js';
import { installMirror, setMirror } from './render/sea-mirror.js';
import { SeaPicture } from './render/sea-picture.js';
import { fromHemi, lightOn } from './render/sky-rules.js';
import { blurFor, shaftsFor } from './render/lens-rules.js';
import { installSurfaces, surfaceUniforms, stepWet } from './render/toon-light.js';
import { clamp, lerp } from './util.js';

const POST = ['edges', 'bloom', 'grade', 'smaa', 'taa', 'copy', 'occlusion', 'contact'];

/** Which effects to run for this quality setting (and ?fx= override), and the share of the canvas to draw at. */
export function fxFlags(quality) {
  const Q = new URLSearchParams(location.search), q = Q.get('fx'), T = tierOf(quality);
  let on;
  if (q === '0' || q === 'off') on = [];
  else if (q && q !== '1' && q !== 'on') on = q.split(',').map((s) => s.trim());
  else on = T.effects;
  const f = Object.fromEntries(EFFECTS.map((k) => [k, on.includes(k)]));
  f.post = POST.some((k) => f[k]);
  f.tone = TONES.includes(Q.get('tone')) ? Q.get('tone') : TONES[0];
  f.mirrored = f.mirror ? T.mirrored || 0 : 0;
  f.touch = T.touch || 1;
  // (the lens works on TAA's picture and what TAA knows of how things move; the finish adds the shafts)
  f.blur &&= f.taa; f.soft &&= f.taa; f.shafts &&= f.taa && f.grade;
  f.softAt = f.soft ? T.softAt || [] : [];
  const asked = parseFloat(Q.get('draw'));
  f.draw = f.post ? clamp(asked || T.draw, 0.25, 1) : 1;
  f.least = f.post && f.taa && !asked && T.least ? T.least : f.draw; // (a size asked for is kept)
  return f;
}

// ------------------------------------------------------------ the system
const _v = new THREE.Vector3();
const _c = new THREE.Color();
const _nine = new Float64Array(27);
const CALM = '(prefers-reduced-motion: reduce)';
const _sky = { fixed: null, golden: 0, night: 0, overcast: 0, storm: 0, ash: 0 };

export class FX {
  constructor(renderer, scene, camera, quality) {
    this.renderer = renderer;
    this.flags = fxFlags(quality);
    const f = this.flags;
    this.frame = 0;
    this.camState = '';
    this.setupMats = new WeakSet();
    this.enabled = true; // master switch for A/B: tidewake.fx.setEnabled(false)
    this.blurOn = true;  // the player's switch for motion blur (the pause menu)
    this.asksCalm = typeof matchMedia === 'undefined' ? null : matchMedia(CALM);

    rimUniforms.uRimStrength.value = 0;
    glowBoost.value = f.bloom ? 2.4 : 1;

    if (f.air) installAir(); // (before anything is compiled)
    if (f.surfaces) installSurfaces(renderer, { bumps: f.bumps });
    if (f.skylight) this.skyLight = new SkyLight(renderer);
    this.seen = null; // what the light from the sky has to know of the next picture (update, lightFrom)
    if (f.post) this.pipeline = new Pipeline(renderer, camera, f);
    this.whole = f.draw; // the setting's own size: f.draw goes under it while frames run slow (keepPace)
    this.pace = this.pipeline && f.least < f.draw ? new Pace(f.draw, f.least) : null;
    this.held = 0;
    if (f.mirror) installMirror(!!f.mirrored);
    if (f.mirrored) this.seaPicture = new SeaPicture(renderer, f.mirrored);
    if (f.shadows) Object.assign(this, buildShadows(renderer, scene, camera)); // (csm, rig)
  }

  /** Make a toon material receive CSM shadows, keeping its own shader patches. */
  setupMaterial(m) {
    if (this.setupMats.has(m)) return;
    this.setupMats.add(m);
    const prev = m.onBeforeCompile;
    this.csm.setupMaterial(m);
    const hook = m.onBeforeCompile;
    m.onBeforeCompile = function (shader, renderer) {
      prev.call(this, shader, renderer);
      hook.call(this, shader, renderer);
    };
    m.needsUpdate = true;
  }

  /** Flag new toon meshes as shadow casters/receivers (islands stream in, outfits rebuild). `userData.noCast`: receive only. */
  scan(scene) {
    scene.traverse((o) => {
      if (!o.isMesh || o.userData.fxShadow) return;
      const m = o.material;
      if (!m || Array.isArray(m) || !m.isMeshToonMaterial) return;
      o.userData.fxShadow = true;
      o.castShadow = !m.transparent && !o.userData.noCast;   // (noCast: lit and shadowed, but casts none)
      o.receiveShadow = true;
      this.setupMaterial(m);
    });
  }

  /** Does the player's system ask for less motion? Then there is no motion blur, whatever the switch says. */
  get calm() { return !!this.asksCalm?.matches; }

  /** What the lens does in this moment (render/lens-rules.js). */
  lens(game, view, fixed) {
    const P = this.pipeline, env = game.env, w = game.weather?.p, B = P?.blur;
    if (B) {
      const on = this.blurOn && !this.calm, ctl = game.ashore?.ctl;
      B.want = on && fixed !== 'studio' ? blurFor({ mode: game.mode, spyglass: !!game.spyOn, ride: ctl?.ride, run: ctl?.run }) : 0;
      if (!on) B.k = 0;
      // (you and your ship stay sharp)
      P.mover.yours = B.want || B.k > 0 ? [game.boat?.group, game.boat?.explorer?.root].filter(Boolean) : null;
    }
    if (P?.shafts) {
      P.shafts.k = shaftsFor({ up: env.sunDir.y, overcast: env.overcast, storm: w?.storm, ash: w?.ash, fog: w?.fog, fixed }) * (view.scene.fog?.airK ?? 1);
      P.shafts.dir.copy(env.sunDir);
      P.shafts.color.copy(env.uniforms.uSunCol.value);
    }
  }

  /** The canvas has a new size (the renderer's own, set already). */
  setSize() { this.pipeline?.setSize(); this.pace?.cut(); }

  /** The running game's next frame comes `seconds` after its last (main.js, and nobody else: a frame drawn by hand is never slow). High draws a little smaller while they run slow (render/pace.js). */
  keepPace(seconds, view) {
    if (this.pace && this.enabled && !this.held) this.pipeline.drawAt(this.pace.frame(seconds, view.scene));
  }

  /** Draw at the setting's own size, however slow it is, until the function this hands back is called: for a picture, and for the clock. */
  atWhole() {
    if (!this.pace) return () => {};
    this.held++;
    this.pipeline.drawAt(this.whole);
    let done = false;
    return () => { if (done) return; done = true; if (!--this.held) { this.pipeline.drawAt(this.pace.draw); this.pace.cut(); } };
  }

  /** Flip every effect off/on at runtime (for side-by-side comparisons). */
  setEnabled(on) {
    this.enabled = on;
    glowBoost.value = on && this.flags.bloom ? 2.4 : 1;
    if (!on) rimUniforms.uRimStrength.value = 0;
    surfaceUniforms.uSurfOn.value = on ? 1 : 0;
    setMirror(on);
    if (!on && this.seen) this.skyLight?.rest(this.seen.env);
    if (this.csm) {
      this.rig.visible = on;
      this.renderer.shadowMap.enabled = on;
    }
  }

  /** Per frame: follow the sky's sun/moon, the active view and the weather. */
  update(game, view) {
    const env = game.env, cam = view.camera;
    const f = this.flags;
    const shadowView = view.scene === game.scene || view.scene === game.ashore?.scene;
    // (where there is no sky the light is the place's own: the creator's studio, or under water)
    const fixed = env.sky.parent === view.scene ? null : view.scene === game.creator?.scene ? 'studio' : 'under';
    const w = game.weather?.p, ashore = !!game.ashore?.active || !!game.onLand;
    this.seen = { env, fixed, ashore, shadowView, rain: fixed ? 0 : w?.rain ?? 0 };
    if (!this.enabled) {
      if (this.csm) env.sun.visible = true;
      stepCast(null);
      env.uniforms.uSunHDR.value = env.uniforms.uAuroraHDR.value = 1;
      this.frame++;
      return;
    }

    if (this.csm) {
      if (shadowView && this.rig.parent !== view.scene) view.scene.add(this.rig);
      env.sun.visible = false; // the cascade lights are the sun now
      _v.copy(env.lightDir).negate();
      this.csm.lightDirection.copy(_v);
      for (const L of this.csm.lights) {
        L.color.copy(env.sun.color);
        L.intensity = env.sun.intensity;
      }
      const near = tightenShadows(this.csm, ashore || game.onFoot);
      const state = `${cam.fov.toFixed(2)}|${cam.aspect.toFixed(3)}|${near}`;
      if (state !== this.camState) { this.camState = state; this.csm.updateFrustums(); }
      if (shadowView) {
        if (this.frame % 20 === 0) this.scan(view.scene);
        this.csm.update();
      }
      stepCast(shadowView ? this.csm : null, env);
    }

    if (f.bloom) { env.uniforms.uSunHDR.value = 6; env.uniforms.uAuroraHDR.value = 1.3; }

    if (f.rim) {
      const day = 1 - env.night;
      rimUniforms.uRimStrength.value = 2.0 * lerp(0.35, 1, day) * (1 - env.overcast * 0.75);
      rimUniforms.uRimColor.value.copy(env.sun.color).lerp(_c.set(1, 1, 1), 0.25);
      rimUniforms.uRimDir.value.copy(env.lightDir).transformDirection(cam.matrixWorldInverse);
    }

    if (f.grade) {
      _sky.fixed = fixed;
      _sky.golden = env.golden; _sky.night = env.night; _sky.overcast = env.overcast; _sky.storm = w?.storm ?? 0; _sky.ash = w?.ash ?? 0;
      this.pipeline.grade.aim(_sky);
    }

    this.lens(game, view, fixed);

    if (f.edges) {
      const u = this.pipeline.ink.uniforms;
      // the creator is a close-up, where full-weight lines read heavy
      const studio = view.scene === game.creator?.scene;
      const pr = this.renderer.getPixelRatio() * f.draw; // (in pixels of the frame as drawn)
      u.uThickness.value = Math.max(1, pr * (studio ? 0.5 : 0.75));
      u.uStrength.value = studio ? 0.55 : 1;
      const fog = view.scene.fog;
      const far = fog ? Math.min(fog.far * 0.45, 520) : 420;
      u.uFade.value.set(far * 0.3, far);
    }

    this.frame++;
  }

  /** The light from the sky, and how wet it has made things, for the picture about to be drawn. `whole`: as it comes to rest. */
  lightFrom(view, dt, whole = false) {
    const S = this.seen;
    if (!S || !this.enabled) return;
    this.skyLight?.update(S.env, view.scene, { fixed: S.fixed, ashore: S.ashore, dt, whole });
    stepWet(S.rain, dt, whole || S.fixed === 'under', S.fixed === null); // (under water rain is nothing: your clothes don't dry there, they are as dry as they look)
    if (this.pipeline?.contact) this.touchLight(view, S);
  }

  /** What the shade where things touch is made of (contact.js): the light this view has. */
  touchLight(view, { env, fixed, shadowView }) {
    let sun = env.sun, sh = this.skyLight && !this.skyLight.off ? this.skyLight.out : null, way = _v.copy(env.lightDir);
    if (fixed === 'studio' || !sh) {
      // (the creator's lamps are its own)
      const own = fixed === 'studio' ? view.scene.children : [], hemi = own.find((o) => o.isHemisphereLight) || env.hemi, s = hemi.color, g = hemi.groundColor, I = hemi.intensity;
      sun = own.find((o) => o.isDirectionalLight) || sun;
      if (sun !== env.sun) way = way.copy(sun.position).sub(sun.target.position).normalize();
      sh = fromHemi([s.r * I, s.g * I, s.b * I], [g.r * I, g.g * I, g.b * I], _nine);
    }
    const csm = shadowView ? this.csm : null;
    _c.copy(sun.color).multiplyScalar(csm || sun.visible ? sun.intensity : 0);
    this.pipeline.contact.light(way, _c, lightOn(sh, 0, 1, 0), lightOn(sh, 0, -1, 0), csm);
  }

  render(view, dt) {
    setAir(view.scene.fog, this.enabled, !this.pipeline);
    this.lightFrom(view, dt);
    if (this.enabled) this.seaPicture?.draw(view);
    if (this.pipeline && this.enabled) this.pipeline.render(view, dt);
    else this.renderer.render(view.scene, view.camera);
  }

  /** Draw something with a light of its own (`draw`: the paint yard's picture of the ship): dry, and mirroring a fixed sky (sky-light.js), whatever it is like outside. */
  apart(name, draw) {
    const S = this.seen, wet = surfaceUniforms.uWet.value;
    if (!S || !this.enabled || !this.skyLight || this.skyLight.off) return draw();
    this.skyLight.use(name, S.env);
    surfaceUniforms.uWet.value = 0;
    try { draw(); } finally { this.skyLight.use(S.fixed, S.env); surfaceUniforms.uWet.value = wet; }
  }

  /** A picture drawn once, of a view that is standing still (the gallery, a screenshot): with TAA, as it looks once it has come to rest. */
  settle(view, dt) {
    if (!this.pipeline?.taa || !this.enabled) { this.lightFrom(view, dt, true); this.render(view, dt); return; }
    setAir(view.scene.fog);
    this.lightFrom(view, dt, true);
    this.seaPicture?.draw(view);
    const back = this.atWhole();
    try { this.pipeline.settle(view, dt); } finally { back(); }
  }
}
