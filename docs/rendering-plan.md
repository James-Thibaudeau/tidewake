# Phase 25: The light on the water (a plan for the renderer)

**Status: 25.1 (measuring), 25.2 (the bones), 25.3 (the finish) and 25.4 (the air) are
built. 25.5 (light from the sky, and what things are made of, on the ship and one beach) is
built, and on 2026-12-27 its look got its yes: everything gets it. 25.6 (surfaces everywhere)
is built, in four parts. 25.8 (the sea
reflects) and 25.8b, which steadies it, are built and played. 25.7 (where things touch), 25.9 (movement)
and 25.10 (together) are built and wait to be played. Left: a phone and an older laptop to be measured.** A frame costs 40% less at sea than before 25.2, with steadier edges, and each
hour and weather has an exposure and colours of its own. Written 2026-12-25
against `a48168b`; the costs below are from before 25.2 (after it: *As built: 25.2*).

The game should still look drawn: flat bands, ink lines, a few clear
colours. What changes is the light that fills the bands. Brass should catch
the sky, wet planks should shine, a barrel should sit on the deck and not
float over it, and an island ten minutes off should look ten minutes off.

**The rule for every piece: physical in, drawn out.** Light, reflection and
distance are worked out properly, then cut into the same hard-edged bands
the game has now. Anything that turns a flat colour into a smooth gradient
is a bug, however real it looks.

---

## Where we are

Read from the code.

| Asked for | Today | So the work is |
| --- | --- | --- |
| Image lighting (HDRI) | None. One hemisphere light and the sun | New |
| Physical materials, normal and roughness maps | None. Toon material, vertex colours, no image textures, mostly no UVs | New, and the largest piece |
| Contact shadows | Sun shadow maps with hard cel edges (3 cascades on desktop, 2 on touch); nothing where things touch | New |
| Atmospheric depth | Linear fog to the horizon's colour | Replace |
| Reflections | The sea mixes in one flat sky colour, at about a quarter strength | New |
| Tone mapping | Khronos Neutral, after a tint and saturation grade | Tune |
| Bloom | HDR, threshold 1.0, intensity 1.3 | Turn down |
| Temporal anti-aliasing | SMAA | Replace on High |
| Motion blur | None, and nothing records motion | New |

What helps:

- **One material factory.** Nearly everything lit goes through
  `toonMaterial()` in `src/toon.js`, and `fx.js` already patches three.js's
  own toon shader once for all of them. New lighting goes in the same way.
- **One fog chunk.** Every built-in material (toon, ink, plain, sprites)
  uses three.js's fog, and so do the sea and a few of our own shaders, so
  changing that chunk changes the air on nearly all of it at once.
- **The sea is drawn last of the solid things** (`renderOrder` 1). The
  picture of everything else exists by then, ready to be reflected.
- **The gallery** has fixed cameras and fixed light, for before and after.

What makes it hard:

- **38 source files colour geometry by hand** (two are the gallery's), and
  nothing says what a colour is made of.
- **There is little time to spare, and the sea takes most of it.** See the
  next section.

### What a frame costs

Milliseconds a frame on High at 2048×1536 on the development Mac (Apple M6),
from `await tidewake.debug.views()` (25.1): ten fixed views, each part's cost
being the frame with it less the frame without it. Measured again after
merging 23.7 and 24.6b, forwards and then backwards, undisturbed readings
came within about 0.5 ms of these. A busy Mac spoils a reading (one frame
read 17 ms, 15 of it the page's own work), so if `js` is well over 1, measure
that view again.

| View | Frame | The sea | Effects | Shadow maps | Drawing at 75% saves |
| --- | --- | --- | --- | --- | --- |
| Port Haven from the sea, day | 5.6 | 3.6 | 0.9 | 0.4 | 2.1 |
| Lanternfall from the sea, night | 5.1 | 3.1 | 0.9 | 0.3 | 1.9 |
| Off Frostspire, day | 4.9 | 3.1 | 0.6 | 0.3 | 1.8 |
| Off Frostspire, storm | 5.3 | 3.5 | 0.9 | 0.3 | 2.0 |
| Open sea, sunset | 5.7 | 3.8 | 0.8 | 0.4 | 2.3 |
| The Elder Grove on foot, day | 2.2 | 0.1 | 0.8 | 0.3 | 0.7 |
| Sunken Temple Isle on foot, night | 3.1 | 1.3 | 0.7 | 0.2 | 1.1 |
| The ridge walk, day | 4.2 | 2.3 | 0.8 | 0.2 | 1.6 |
| Under water, a reef | 2.8 | none | 0.8 | 0.2 | 1.0 |
| Port Haven on foot, day | 2.4 | 0.0 | 1.1 | 0.4 | 0.6 |

- **The sea was 60 to 67% of every view from the deck** when this was measured.
  Its shader was the one place worth making cheaper, and has been, twice: it is
  29 to 42% now (*The sea, cheaper again* below). All the effects together are about 1 ms.
- **Drawing at 75% saves 1.8 to 2.3 ms at sea**, more than the 1.6 this plan
  first counted on, but only 0.6 to 1.1 in most places on foot, where frames
  are quick already.
- Draw calls and triangles hardly matter here: the page's own work is 0.3 to
  0.9 ms, and ink hulls cost 0.2 at most.
- STATUS.md records **15 to 17 ms** on High at 3000×2000 for an earlier
  change. These numbers don't scale to that; the difference isn't explained.
- An M6 is a fast machine, and nobody has measured the M1 this has to hold 60
  on. `views()` runs in any browser, so it is one line in the console there.
- So this can't be a pile of new passes on top. **It has to pay for itself**,
  by drawing fewer pixels, letting TAA rebuild the rest, and a cheaper sea.

---

## Decisions

Each is my recommendation, with what I turned down.

1. **Stay on WebGL 2 and the `postprocessing` library.** Moving to
   three.js's WebGPU renderer would bring ready-made TAA and motion blur,
   but every custom shader here is written for WebGL, as are the shadow
   cascades and the library. That is a rewrite before the first new pixel.
2. **The HDRI is the game's own sky.** A photographed `.hdr` is right for
   one hour and one weather. This game has a twelve-minute day, storms,
   ashfall and northern lights. So the live sky is drawn into a small HDR
   cube, and everything is lit from that: the same technique, from a
   picture that is always the right one.
3. **Keep the toon material and give it physical inputs.** Swapping in
   `MeshStandardMaterial` would lose the bands, the rim light and the
   shadow patch, and then need them all put back.
4. **Surface maps are painted by code as the game loads.** No image files
   and no build step, as now. They are laid on by position in space
   (triplanar), since the models have no UVs.
5. **No new dependencies.** The library has no TAA, motion blur or
   screen-space reflections, and three.js's own TAA is for WebGPU. Those
   passes are ours to write.
6. **Low stays exactly as it is.** It is what phones run, and the fallback
   if anything here goes wrong.

**Turned down:** film grain, chromatic aberration and lens dirt (they fight
flat colour); automatic exposure (it pumps, and the gallery would never give
the same picture twice); a second drawing of the world for planar
reflections (up to 734,000 more triangles); a depth pre-pass (the same).

---

## The pieces

### Light from the sky

- `render/sky-light.js` draws the sky dome into a 64-pixel HDR cube, one
  face a frame. The sun moves half a degree a second, so six frames is
  never stale. The sun's disc is left out: the sun is already a light.
- **Why not three.js's own filter (PMREM):** I timed it at 1.8 to 2.4 ms a
  go on the M6. That is a visible hitch on anything slower. Mip levels of
  the small cube are rough enough for banded reflections. PMREM stays in the
  gallery as the reference to compare with.
- **Ambient:** nine numbers (spherical harmonics) from the cube take over
  from the hemisphere light, eased over a second or so. The shaded band then
  takes the colour of the sky it faces. Brightness is matched to today's, so
  nights stay readable.
- Below the horizon the cube holds the sea's colour, or the ground's ashore.
- Under water, the creator and the paint yard's preview have fixed light of
  their own. Each gets a fixed cube.

### What things are made of

- `render/surfaces.js` (pure data): about 20 surfaces, each with roughness,
  metalness, bump strength and grain size. Wood, planed wood, sailcloth,
  rope, stone, masonry, sand, earth, grass, leaf, snow, ice, plaster, tile,
  brass, iron, skin, cloth, and `plain`.
- `render/surface-maps.js` paints them into one texture array at load:
  bump direction, roughness and crevice shade. One texture slot. The busiest
  shader I saw uses 5 of the 16 available.
- Each vertex carries its surface's number (`aSurf`). `part()` in `props.js`
  and in `outfit-kit.js` cover much of it; the files that colour geometry
  themselves are done area by area. Geometry with no number should read as
  0, `plain`, and look as it does today, so the sweep can land in pieces.
  **Merging needs care:** three.js won't merge shapes when only some have
  the attribute, so the merge helpers fill it in.
- The four hand-painted grounds (the ridge walk, the towns, Tumbledown's
  ground and stone) keep their drawing and gain roughness.

**Keeping it drawn.** This is where the style is won or lost:

- **The light-and-shade band ignores the bump maps.** It uses the plain
  shape. Bumps there would break the clean edge between the two bands into
  specks.
- **Highlights are one hard shape**, sized by roughness, broken up by the
  bumps. Rough things have none.
- **Reflections come in three steps**, and only on what is smooth: brass,
  ice, glass, wet wood.
- **Detail fades out** between about 15 and 55 m, as Tumbledown's does.
- **Rain wets things:** roughness drops and colour deepens on what faces up.

### Where things touch

- **Ambient occlusion** at half size from the depth buffer, then
  **contact shadows**: a short march (about half a metre) towards the sun.
  Together they give the dark line under a barrel, a boot or an eave.
- Both are cut to **two tones** of the shade colour, never a grey smudge.
  They are laid on before the ink, not on the sky, the sea or anything that
  glows, and not twice where the sun's shadow already lies.
- The sun's shadow maps stay. Their edges are ragged close up (long tree
  shadows on a beach show it), so the near cascade is tightened round you
  on foot.

### Air

- The fog chunk becomes **air that thins with height**: haze pools on the
  water, peaks stand clear. It turns warm towards the sun, cool away from it.
- **How far you can see must not change.** Storms, fog banks and ashfall
  hide things on purpose. At each weather's range the new air is as thick as
  the old, and the check holds it to that.
- **The rest one by one:** port windows have a fog of their own (`SOFT_FOG`
  in `sea-town.js`), some things are drawn with `fog: false`, and 12 of the
  18 files with shaders of their own never use the shared chunk (the wake,
  the beams, the ridge's cloud, fireworks).
- **Light shafts** through cloud and rigging when the sun is low, on Ultra.

### Reflections on the sea

- **Three layers:** the sky from the cube, then what is on screen (hull,
  cliffs, a port's lights) by marching through a copy of the solid scene,
  with the cube wherever that finds nothing.
- Strength by Fresnel's law, which the shader works out already and then
  scales down to a quarter. Rough seas blur and break it up.
- **Drawn, not mirrored:** wave slopes tear reflections into horizontal
  strokes, in the same bands. Still water ashore comes nearest a mirror.
- Foam, shallows and shadows on the sea keep their rules and their checks.
- **Limit:** what is off screen can't be reflected. It fades to sky at the
  screen's edges.

### Steady edges (TAA)

- `render/taa.js`: each frame is drawn a fraction of a pixel off, and blended
  with the last ones. It replaces SMAA on High and Ultra.
- **Motion:** still things come from depth and the camera's move. Movers
  (ships, people, Sable, the kraken, boulders) are drawn again into a small
  motion buffer, by a short list. No need to touch every shader.
- **Ink is found before TAA**, on the same shifted frame, so lines settle
  instead of crawling.
- **It draws at 75% size and rebuilds to full.** That is 56% of the pixels,
  and where the time for the rest comes from.
- Things with no depth of their own (rain, sparks, spray, glitter) would
  smear, so they are marked to trust the new frame.
- **History is dropped at every cut:** stepping ashore, the port screen, the
  creator, a respawn, a teleport, a resize.
- The gallery and `debug.frame()` draw single frames, so they need a
  *settle* call that draws 16 before a picture is taken.

### Motion blur

- Along the motion buffer, a quarter-frame shutter, 12 pixels at most. You
  feel it in a hard turn, a slide or a boulder run, and not in a walk.
- You and your ship stay sharp.
- A switch of its own in Settings, and off for anyone whose system asks for
  reduced motion.

### The finish

In this order: **ink → motion blur → bloom → exposure → tone curve → grade →
dither**.

- **Exposure** is a table by hour and weather, eased. A storm breaking feels
  like coming out of a cabin.
- **Tone curve:** compare Neutral (now), AgX and a filmic curve on the same
  gallery sheet. I expect a filmic curve bent to keep the palette. Hull
  paints must still match their swatches in the paint yard.
- **Grade:** a small colour table per mood (noon, gold, night, storm, ash,
  under water) in place of one tint.
- **Bloom:** about half today's strength. Sun, lamps, lava and the northern
  lights only.
- **Dither** by half a step, which ends the banding in the night sky.
- **Soft background** in the creator and at a town's bench. Never in play.

---

## What every kind of thing gets

"Everywhere" is the part that is easy to miss. The code makes materials of
these kinds, and each has an answer:

| Kind | Sky light, surface | Contact shade | Air | TAA |
| --- | --- | --- | --- | --- |
| Toon: islands, towns, ships, people, props, creatures | Yes | Yes | Yes | Motion if it moves |
| Ink hulls | No: ink is ink | No | Yes | Moves with its owner |
| The sea and Tumbledown's falls | Reflection only | No | Yes | Depth and camera |
| Sky, clouds | They are the light | No | No | Camera's turn only |
| Plain colour, solid: lamps, panes, lava | No: they glow | No | Yes | As toon |
| See-through: smoke, foam, wake, beams, sprites | Tinted by ambient | No | Yes | Trust the new frame |
| Points and lines: rain, sparks, stars | No | No | As now | Trust the new frame |
| Under water | A fixed cube | Yes | Its own water fog | As toon |
| Creator, paint yard preview | A fixed cube | Creator only | No | Creator only |

A new check, `render`, holds the code to this table. Every material made in
`src/` must be of a kind it knows, and every painted shape must have a
surface or be on the list of those still to do.

---

## Quality and budget

Four settings in place of two. Old saves keep what they have: `low` and
`high` keep their names.

| | Low | Medium | High | Ultra |
| --- | --- | --- | --- | --- |
| For | Phones, as now | Good phones, old laptops | Default on desktop | Strong graphics cards |
| Drawn at | 100% of a 1× screen | 75% | 75%, down to 60% if slow | 100% |
| Edges | None, as now | SMAA | TAA | TAA |
| Sky light, surfaces | No | Yes, no bumps | Yes | Yes |
| Contact shade | No | Occlusion only | Both | Both, finer |
| Sea reflects | Flat colour | Sky | Sky and screen | Finer |
| Motion blur | No | No | Yes | Yes |
| Shafts, soft background | No | No | Creator only | Yes |

If High runs slow, drawn size drops a step at a time, and comes back slowly
so it doesn't hunt.

**Targets at 2048×1536 on the development Mac.** These are limits I am
setting, not measurements:

| | Limit, ms |
| --- | --- |
| Sky cube and ambient | 0.1 |
| Surfaces (in the main draw) | 0.6 |
| Occlusion and contact shadows | 0.5 |
| Sea reflections, on top of a cheaper sea | 0.5 |
| TAA and motion buffer | 0.5 |
| Motion blur | 0.2 |
| Finish, against today's | 0 |
| **Added** | **2.4** |
| **Saved by drawing at 75%** (measured, at sea) | **1.8 to 2.3** |
| **Saved in the sea's shader** (25.2) | **at least 0.5** |
| **High, worst view** | **5.7 at most (5.7 now)** |
| **Medium, worst view** | **5.0 at most** |

High must end up no dearer than it is today. On foot the 75% saves less, but
no view on foot is over 4.2 ms, so there is room. If the sea can't be made
cheaper, later pieces get cut to fit. The order to cut: shafts, contact
shadows, screen reflections.

---

## In smaller PRs

Each leaves the game playable, with a `?fx=` name so it can be turned off
and compared.

| PR | What it adds | Depends on |
| --- | --- | --- |
| 25.1 | **Measure. Built.** `debug.passes()` and `debug.views()`, the four settings, the gallery sheet `render`, the `render` check. No change in looks (see *As built* below) | — |
| 25.2 | **Bones. Built.** `fx.js` split into `src/render/`; a copy of the solid scene before the sea; the motion buffer; TAA; drawing at 75%; a cheaper sea that looks the same (see *As built: 25.2*) | 25.1 |
| 25.3 | **Finish. Built.** Exposure, tone curve, a mood for each hour and weather, bloom for lights alone, dither (see *As built: 25.3*) | 25.1 |
| 25.4 | **Air. Built.** The new fog chunk; every weather's range held (see *As built: 25.4*) | 25.1 |
| 25.5 | **Sky light and one slice. Built.** The cube, the ambient, the toon patch, surface maps, on **your ship and one beach only** (see *As built: 25.5*) | 25.2, 25.3 |
| — | **You look at it and say yes, or what to change. Yes, everywhere (2026-12-27)** | 25.5 |
| 25.6 | **Surfaces everywhere. Built**, in four parts at once: (a) people, creatures, other ships and the dive sites; (b) every generated island and the shared props; (c) the towns; (d) the hand-built levels and their landmarks at sea (see *As built: 25.6a* to *25.6d*) | the yes; (b) first, as the others use its props |
| 25.7 | **Where things touch. Built, waiting to be played.** Occlusion, contact shadows, the near cascade (see *As built: 25.7*) | 25.2, 25.5 |
| 25.8 | **The sea reflects. Built** (see *As built: 25.8*) | 25.2, 25.5 |
| 25.8b | **Touch-up: steadier reflections. Built and played** (see *As built: 25.8b*) | 25.8 |
| 25.9 | **Movement. Built, waiting to be played.** Motion blur, light shafts, the soft background (see *As built: 25.9*) | 25.2 |
| 25.10 | **Together. Built, waiting to be played, and a phone and an older laptop to be measured.** High's size follows the frame rate, the check's list is empty, `?measure` (see *As built: 25.10*) | all |

- **25.3 and 25.4 can run beside 25.2** once 25.1 is in: the finish, the fog
  chunk and the frame's bones are different code. All three touch `fx.js`,
  so 25.2 should land its split first.
- **25.6's four parts can run at once.** They touch different files. (b) has the shared props, so it
  merges before (d), which then merges `main` into its own and checks again. (a) and (c) went in first.
- **The slice comes before the sweep on purpose.** Whether it still looks
  like Tidewake can only be judged by looking, and it is cheap to change on
  one ship and dear across 38 files.
- **If you want the most for the least:** 25.1, 25.3, 25.4 and 25.7's
  occlusion would change the picture most for the least risk. 25.7 can go
  without TAA, a little noisier.

### As built: 25.1

- **Settings:** `render/tiers.js` (pure). Medium and Ultra exist and work, but
  draw what High draws, so **they aren't on the pause menu yet** (`offered`):
  a button that changes nothing would only confuse. Each goes on the menu
  with the first PR that makes it look different.
- **No timers on the graphics card.** They were tried first
  (`EXT_disjoint_timer_query_webgl2`) and gave nonsense on the Mac: a pass that
  does next to nothing read 4 ms. Parts are timed by leaving them out instead,
  which works in any browser. So the governor that lowers the drawn size
  when High runs slow must go by the time between frames.
- **The check** keeps `tools/render-kinds.json`: every kind of material, the 18
  files with shaders of their own, and the 36 that colour shapes by hand and
  haven't said what they are made of. A new one fails until it is listed.
- **Before pictures** aren't kept as files. The sheet `render` draws the same
  35 cells every time, so *before* is that sheet on `main`.

### As built: 25.2

Milliseconds a frame at 2048×1536 on the development Mac, before and after,
measured one after the other on 2026-12-26 (`debug.views()`):

| View | Before | High | Medium | Ultra |
| --- | --- | --- | --- | --- |
| Port Haven from the sea, day | 5.4 | 3.0 | 2.5 | 4.1 |
| Lanternfall from the sea, night | 5.0 | 3.0 | 2.4 | 4.0 |
| Off Frostspire, day | 4.7 | 2.8 | 2.2 | 3.8 |
| Off Frostspire, storm | 5.3 | 3.0 | 2.5 | 4.2 |
| Open sea, sunset | 5.6 | 3.2 | 2.6 | 4.4 |
| The Elder Grove on foot, day | 2.1 | 2.0 | 1.4 | 2.3 |
| Sunken Temple Isle on foot, night | 3.0 | 2.2 | 1.6 | 2.8 |
| The ridge walk, day | 4.2 | 2.6 | 2.0 | 3.6 |
| Under water, a reef | 2.8 | 2.3 | 1.7 | 3.1 |
| Port Haven on foot, day | 2.4 | 2.1 | 1.5 | 2.5 |

So High has **2.5 ms to spare** under its limit of 5.7 for what comes next. TAA is
0.5 of it and the motion buffer up to 0.1 when a hundred things move: a hair over
the 0.5 set for the two together.

- **The frame** is `render/pipeline.js`: the scene, what moved, ink, TAA, then the
  finish. `fx.js` is the door. Medium and Ultra are on the pause menu now, since
  each looks different.
- **The cheaper sea** reads its noise from a small table (`sea-noise.js`) in place
  of a hash worked out at every step: the same numbers, so the same waves and
  foam. The `foam` check holds the table to the hash. Low keeps the hash.
- **What moved** is found, not listed: whatever three.js has just drawn as solid is
  compared with where it was a frame ago (`render/motion.js`): things, people by
  their bones, crowds by their parts, and shapes the page bends itself (sails,
  flags). A new mover needs nothing.
- **What TAA must not blend** says so. Alpha in the scene's picture is how far to
  trust the new frame; `quick(object)` (`render/drawing.js`) opens it for something
  gone or elsewhere by the next frame: rain, sparks, lightning, spray. The sea says it
  for glitter and for foam finer than a pixel. A mesh with `colorWrite: false` must be
  wrapped in `unseen()`, or it opens alpha for whatever comes after it; the `render`
  check asks.
- **Ink softened, and it could be fixed** (the risk below). What it took: colours are
  blended, and the past is *kept*, squashed and as the eye sees light, or dark lines thin
  out a little every frame that something moves; the ink hulls are never narrower
  than 1.2 pixels, up to three times their own width; the motion buffer draws them as
  wide as the scene did; and two frames' motions are compared, so what was behind a
  rope a moment ago has no past.
- **The sea, cheaper again** (after 25.5). Half of what the sea still cost was foam, worked out on every pixel and
  seen on about one in eight. Now each kind of foam is worked out only where it can show, and so are the bend in far
  waves, storm swells, gusts, rain and glitter. At 2048×1536 on High, on the development Mac, in ms:

  | View | The sea before | After |
  | --- | --- | --- |
  | Deep water, clear | 1.26 | 0.88 |
  | Port Haven, day | 1.23 | 0.91 |
  | Lanternfall, night | 1.22 | 0.88 |
  | Off Frostspire, day | 1.11 | 0.80 |
  | A shelf, fresh breeze at sunset | 1.43 | 1.19 |
  | Deep water, storm | 1.55 | 1.28 |

  A second run gave 16 to 30% less. Low is 18 to 23% cheaper, Medium 16 to 29%, Ultra 14 to 28%.
  **The picture is the same**: finished pictures of the old sea and the new, at the same moment, in 15 seas on High and five or six
  on each other setting. At most 0.004% of a picture is more than one step in 255 out, and the worst pixel is 18 out, on Low.
  Tried and left out, because they changed it: dropping the faint foam far off that comes of a streak's soft edge
  (about a tenth more off the sea; up to 1.8% of the picture changed), and working the slow patterns out at the
  grid's corners (about 3%; it moved some foam edges).
- **The copy before the sea** (`?fx=…,copy`) is taken in the middle of the one draw, just
  before the sea, colour and depth. It works in Chrome's engine and in WebKit, which is
  Safari's (tried off screen, not in Safari itself). No setting takes it: 25.8 tried it for the sea's reflections and draws a picture of its own instead.
- **A single picture has to settle**: `fx.settle` draws 16 frames. `debug.frame()` and
  the gallery do; `debug.draw()` draws one, for the clock.
- **What looks different on High and Ultra:** far off, the finest foam and glints are
  fainter, because they no longer flicker, and a far town's ink is a touch firmer.
  Medium's ropes are softer: SMAA can't bring back what a 75% frame leaves out.
- **Not done here:** lowering the drawn size when High runs slow (25.10). Nobody has
  tried it on an M1, a phone or a 1× screen.

### As built: 25.3

- **The numbers** are `render/look.js` (pure): the curve, the bloom, and `MOODS`, one row
  each for noon, gold, night, grey, storm, ash, under water and the creator's studio.
  `finish.js` draws with them, and the same sum on the CPU (`finished`) lets the `render`
  check hold them. The two agree to within one level of 255 in five scenes compared.
- **The curve is a filmic one, ours** (`?tone=neutral|agx` for three.js's two). On the
  same sheets AgX greyed everything, and Neutral shut up the darks of storms and nights.
  Neutral's richness at noon turned out to be the little it takes off a colour's weakest
  part, so that is a number of each mood now (`deep`).
- **Exposure** runs from 1.02 at noon to 1.14 at night and 1.2 in a storm, and follows
  the weather a little late: a storm takes some 20 seconds to clear, and the picture is
  a touch bright all the while. A cut takes it at once.
- **Bloom** starts at 1.2, at half the strength. Measured: white sails, snow and sky stop
  at about 1, and only lights pass 1.2. It goes by a colour's strongest channel, or
  red lava would never glow.
- **Paints** in the sun are 7.4 from their swatches on average (Lab), and were 8.2. The
  check holds that, and that no skin tone sinks more than 5.2 in lightness.
- **Dither** is on whatever is drawn last. The longest flat band in the night sky went
  from 39 pixels to 16.
- **Cost:** 0.04 ms a frame more on average over the ten views, 0.15 at most (Port Haven
  on foot); under 0.1 is noise. The budget was 0.
- **Low** is as it was: nothing of this is built for it.
- **Not here:** the soft background, which is 25.9's. A sunlit wall seen edge-on at sunset
  is still very bright: that is the rim light, not the bloom, and is 25.5's to look at.

### As built: 25.4

- **The rule** (`render/air-rules.js`, pure, written for the CPU and in GLSL): the air
  starts from the fog the game already sets and takes some away by height. Haze falls
  off with height, a third as much at 45 m. **From 90% thick on it is the old fog
  exactly**, however high a thing stands, so nothing shows from further off than it did.
- **Thick weather is thick all the way up.** Height clears nothing when you can see
  under 500 m and all it can from 1,700 m. So a fog bank, ashfall and the crossing's haze
  are the old fog at every height, and in a storm a volcano is still hidden.
- **Colour:** at golden hour what is far off fades to gold towards the sun and to pink away
  from it; on a fair day it is a little warmer and a little cooler. It goes with
  overcast, ash and night. The first try drew a mustard band along the horizon at sunset:
  the sky behind has to match, so it is much fainter than it could be.
- **In the shader** (`render/air.js`): five text edits to three.js's four fog chunks, all
  looked for before any is made. Height and direction are worked out at each corner and
  the thickness at each pixel. The frame's sky is four vectors that every
  material shares: no new versions of a shader. A shader of ours that takes three's fog
  spreads `fogUniforms()` into its uniforms.
- **The check `air`** takes every weather's fog, plain and through the spyglass, the
  eruption's trips and the crossing, and holds: the same from 90% on, never thicker than
  before, thick weather unchanged, what lies on the water within 0.03 of the old from a
  deck, and the GLSL to the CPU.
- **Brought into the air:** the port windows (they still shine through more than half of
  it, as they did), the wake (it had no fog at all; the Redwing's now fades with its
  hull) and the ridge's cloud from outside.
- **Left out, on purpose** (`outOfAir` in `tools/render-kinds.json`, a reason for each of
  28 files; the `air` check asks for one):
  - the glow of lamps, lava, lighthouses and flashes is light added to the picture:
    haze would add a pale square, and how far a lamp carries is part of finding a port;
  - the beams over a quest, a race and Sable's flare are there to steer by;
  - fireworks are light, and their smoke is gone in seconds;
  - rain, wind and lightning are weather, and the sky is what the air fades into;
  - people's soft shadows and the Yeti's snow are only ever near;
  - under water has its own fog, and inside the ridge's cloud the fog is the game's. Both
    are as they were: six dives compared, no pixel different.
- **Low** has none of it compiled: 15 views of the running game, before and after, not one
  value different.
- **Cost:** about 0.1 ms a frame at most. High at 2048×1536 on the development Mac, the mean of
  two runs each way, in turn, on 2026-12-26 (`debug.views()`):

  | View | Before | With the air |
  | --- | --- | --- |
  | Port Haven from the sea, day | 3.28 | 3.36 |
  | Lanternfall from the sea, night | 3.24 | 3.32 |
  | Off Frostspire, day | 3.01 | 3.12 |
  | Off Frostspire, storm | 3.27 | 3.34 |
  | Open sea, sunset | 3.43 | 3.47 |
  | The Elder Grove on foot, day | 2.20 | 2.21 |
  | Sunken Temple Isle on foot, night | 2.37 | 2.39 |
  | The ridge walk, day | 2.79 | 2.89 |
  | Under water, a reef | 2.44 | 2.48 |
  | Port Haven on foot, day | 2.29 | 2.30 |

- **Not done here:** light shafts (25.9) and light from the sky (25.5). Nobody has tried it on a
  phone or an M1.

### As built: 25.5

- **The slice** is the player's ship and the beach at **Thorn Cove** (sand, rocks, crates, barrels, the palms,
  the rowboat; it was in `ashore/beach-surfaces.js`, now `land-surfaces.js`: *As built: 25.6b*). `Boat` is
  one class, so the Redwing and grandfather's ship have it too. Everything else is `plain`.
  What does reach everywhere is the light in the shade.
- **The cube** (`render/sky-light.js`): the dome's own shader looked at from the middle of a
  cube, one face a frame, read back without waiting. The sun, the moon, stars and lightning
  are left out of it. Below the horizon is the sea, or the ground ashore, dimmed as the
  hemisphere light is from below.
- **The ambient** (`render/sky-rules.js`, pure): the cube's nine numbers mixed half and half
  with the old hemisphere light by day (`SKY.share`; 0.3 at night), then brought to exactly the
  brightness that light had. All sky was tried at 0.7: sand at sunset went salmon pink.
  Under water the nine numbers are the old light's own, and the creator keeps its own lamp.
- **Surfaces** (`render/surfaces.js`, pure): 22 and `plain`. Their marks are painted by code at
  load (`surface-paint.js`, pure; 1.5 MB with no file to fetch, about 70 ms in Node) into one
  texture array, laid flat on whichever side of the shape it is, with the grain along the
  number's axis. `aSurf` is one float; where a shape has none, three.js hands the shader a 0.
- **How it stays drawn** (`render/toon-light.js`): the light and its shade are worked out from
  the plain shape, never the bumped one. A mark is one darker tone, cut hard. A highlight is one
  shape. A mirrored sky has three steps. Nothing goes over 1.12, so none of it blooms.
- **Learnt on the way, for 25.6:**
  - Gold mirrors the sky's *brightness*, hardly its hue (a tenth): with a third it was lemon
    green. A colour that is too bright is brought down whole; clipped channel by channel,
    gold also goes green.
  - Bumps on a big flat side tear its highlight into stripes, so `planed` has none.
  - Pools of rain over a tenth or so stronger than this read as ice.
- **Sand** near the sea turns wet along a wandering line, by height above the water.
- **The bright wall at sunset** (sheet `render`, *street · sunset*) was the rim light: it
  took a flat wall seen edge-on for a rim. It asks for some curve in the surface now, so flat
  sides have no rim anywhere in the game.
- **Settings:** the effects are `skylight`, `surfaces` and `bumps` (highlights broken up; not on
  Medium). `?fx=edges,bloom,grade,taa,shadows,rim,air` is High without them. **Low** has none of
  it compiled (looked for in its 38 programs), and with every effect off nine views of the ship
  and the beach are as they were (the most any pixel differs is 9 of 255, on the hull's edges).
- **The check `render`** holds: the ambient's brightness and its direction; every surface in
  bounds, painted, joined to itself, and cut and not smudged; `plain` nothing at all; the shade's
  edge blind to bumps; every colour on the ship in `boat/made-of.js`.
- **Gallery:** `show=surface` (every surface on a ball and a block), sheets `surfaces`,
  `surfaces-ship`, `surfaces-beach`; a level takes `at=beach|sand`.
- **Cost:** 0.0 to 0.2 ms a frame in nine views, against 0.7 allowed. High at 2048×1536 on
  the development Mac, one run each, in turn and in the same tab, on 2026-12-26. (In the
  pane's front tab either version reads 1 to 3 ms more, so only compare within a tab. The open
  sea's 0.7 is one reading: in three earlier pairs, on a busier machine, it was 0.1.)

  | View | Before | With 25.5 |
  | --- | --- | --- |
  | Port Haven from the sea, day | 3.47 | 3.49 |
  | Lanternfall from the sea, night | 3.34 | 3.54 |
  | Off Frostspire, day | 3.21 | 3.28 |
  | Off Frostspire, storm | 3.36 | 3.42 |
  | Open sea, sunset | 3.58 | 4.31 |
  | The Elder Grove on foot, day | 2.16 | 2.31 |
  | Sunken Temple Isle on foot, night | 2.42 | 2.50 |
  | The ridge walk, day | 2.97 | 2.93 |
  | Under water, a reef | 2.48 | 2.55 |
  | Port Haven on foot, day | 2.26 | 2.36 |

  On the dressed beach in a storm `passes()` puts surfaces at 0.18 ms and the sky light at 0.
- **Still weak:** from the ship's usual distance she looks nearly as she did (marks are gone by
  55 m, and small well before that); the decks and sails keep their own painted pictures and
  take no highlight or rain; the highlights on dark hulls are faint; sunset sand is a shade
  pinker than it was. Nobody has played it by hand, nor on a phone or an M1.

### As built: 25.6a

People, creatures, the other ships and the dive sites say what they are made of. Only surfaces changed: no shape,
colour, collider or triangle.

- **How a thing says it** (`src/made.js`): a colour that carries a surface, `made('brass', '#c9973a')`, given to `part`
  wherever a colour goes (`outfit-kit.js`'s and `dive-kit.js`'s take them; `making(part)` makes any other do so). A plain
  colour says nothing, so what isn't named stays as it was: skin, hair, fur, feathers and nearly all cloth.
- **Three new surfaces**, last in the list: `leather` (boots, belts, straps, gloves, bags: a small soft highlight and
  flecks), `hide` (wet skin: whales, dolphins, seals, the ray, the moray, the kraken: one hard highlight, faint streaks) and
  `shell` (crabs, turtles, the clam, horn and hoof: growth lines).
- **People:** what shows is leather, buckles, buttons, goggles, tools and shell beads. **Creatures:** hide and shell; the
  Yeti has a wet nose and a net of rope. **At sea:** the iceberg is ice, the bottle glass, the castaway's sandbar sand,
  bark and stone, the slipway and the wreck's buoy timber, rope and iron.
- **Under water** nothing takes the rain (`dive-water.js` holds `uWet` at 0 for all it draws). Brass and copper, iron, hide
  and shell say so. Wood, rock, coral, masonry and sand don't: the water's own shader already paints
  their marks. Ice doesn't either: it mirrored a night sky that can't be seen from down there, as bright panels.
- **Plain on purpose** (25.10 took the last names off the check's list): `ghost-model.js` (see-through and glowing, no toon material),
  `ashore/dive-art.js` (what it draws itself is the sea floor, which the water paints) and `ashore/deep-art.js` (a shader of
  its own).
- **A bug met on the way, mended in 25.6b:** `sqrt( own )` in `toon-light.js` gives no number at all where a multisampled edge pushes a
  blended colour just under 0, for anything that mirrors the sky. In rain that is whatever faces up and takes the wet. It came out as black
  blocks in the kraken's reflection, and a pixel or so on Thorn Cove's beach in a storm. 25.6b has `sqrt( max( own, 0.0 ) )`: with it those views count no bad
  pixels, and the ship and Thorn Cove are the same to the pixel in 28 views.
- **Wet hide has no mirror,** by its look and not to dodge that: with one, faint bands of sky broke up the whale's two flat tones.
- **Looks different, beyond the shine:** the low sand of the castaway's bar turns wet along a wandering line, as Thorn Cove's
  does, and the kraken carries a row of small highlights, one a segment.
- **Cost:** nothing that could be measured, against 0.6 ms allowed. The scene alone was drawn at 4096×3072 and the times brought back
  to High's size. Surfaces switched on and off in turn (about 50 readings each, the quiet end): −0.2 to 0.2 ms in Port Haven on foot, a dive, and by a
  whale and an iceberg. High built with and without surfaces, two loads each in one tab, the lowest reading: 0.70 and 0.75 ms in the town, 1.06 and 1.48
  in the dive, 1.39 and 1.89 by the whale. The graphics card was busy with other sessions and whole frames swung by 5 ms
  (some of those runs read 1 to 3 ms more with surfaces in, others less), so `views()` is worth running again on a quiet machine.
- **Low** is as it was: 18 views before and after, the same but for a few dozen pixels of the Redwing's sail, whose weave is random at each load.
- **Not tried:** Medium and Ultra, a phone, an M1, a town's people in full rain, the slipway from close up.
- **Left:** `sea-ambient.js` (leaping fish, the gulls in the wake) is plain. The diver's own clothes dried slowly under water after rain (mended in 25.10).

### As built: 25.6b

- **Every generated island and every shared prop says what it is made of**, at sea and on foot: tropical, temperate, cold, volcanic, rocky and the
  far sea's russet, their set pieces, ladders, vines, boulders, flowers, the rowboat and his last cairn. The towns and the hand-built levels use the same props, so
  their crates, palms and rocks are dressed too; the rest of them is 25.6c and d.
- **By its paint.** `src/land-surfaces.js` (pure; it takes over from `ashore/beach-surfaces.js`) is a table from a colour to a surface. `landPart` in `props.js` is `part` with
  the table behind it; `part` itself still says nothing, so nobody's things are dressed for them. The ground goes by what each point is painted as (`groundKinds`, and `seaGroundKinds`
  for the same island from the deck).
- **Two new surfaces.** `cliff`, for big faces of rock: `stone`'s cracks came round every 2.6 m in a row on anything bigger than a boulder. `ash`, for black ground: rain pools and
  the wet edge by the sea mirror the sky, and on black that was pale lakes in a storm and bright blue at noon, so ash takes neither. Clumps of leaves are `grass`, because `leaf`'s shine
  made balloons of them; single leaves and fronds are `leaf`.
- **Two faults of 25.5's, found on the way** (`toon-light.js`; no change of look). Things that mirror the sky, seen from far off, could come out as no number at all on some pixels, and the bloom
  spread that into black blocks. And how a surface takes rain went triangle by triangle, so snow beside grass had saw-teeth in a storm; it blends now, as the paint does.
- **Black blocks in the sea's reflection, looked for** in the small picture it is painted from: nothing dressed here puts a bad pixel in it, in 540 views (all 101 islands that aren't ports, from the deck and
  off the beach, at noon and in a storm; ports, still water ashore, the kraken, ships). With the first of those two faults put back, 29 of 98 views had some. What was left came from the glow over a landing
  beacon (`beaconMat` in `world.js`), off 76 of the 101 islands: older than this step, and mended on its own in [#251](https://github.com/James-Thibaudeau/tidewake/pull/251).
- **What stays plain, and why:** the gulls and leaping fish of `sea-ambient.js`, too small, quick and far off for a mark to show, and whatever glows: lava, embers, lamps, the hot spring's water, the moonflowers.
- **Cost:** 0.1 to 0.2 ms a frame off an island on High, 0.15 to 0.55 on foot, the dearest on a tropical island in a storm; 0.6 was allowed. Measured on the development Mac at
  2048×1536 against High without surfaces, both versions as two frames of one page, timed turn and turn about, the quiet end of 20 to 24 readings, three runs of seven views. In two separate tabs the
  tab in front came out about 1 ms dearer at sea whichever version it held. (That was before 25.9 was merged.) The middle run was on a busier machine, and two of its seven views came out at 0.7 and 0.8.
- **Low is as it was, pixel for pixel**, in 28 of 29 pictures. The other is the ship, which differs by 3 steps in 255 at most, no more than the old game differs from itself.
- **Looked at:** 27 gallery sheets, before and after, every cell: each biome at noon, sunset, night and in a storm, from the deck and on foot, the set pieces, the plans, the cairn.
  A new sheet, `surfaces-islands`, has a row for each biome. In the running game: an island of each biome, every hand-built level and every town opened once, looking for black pixels and errors,
  and a short tour on each of the four settings.
- **Still weak:** past about 55 m the marks have faded out, so from the deck an island shows little of it but its colours and its wet sand. Volcanic ground in a storm is very dark, as it was.
- **Not tried:** a phone, Safari, an M1. Nobody has played it by hand.

### As built: 25.6c

The port towns: all four styles, the eastern in its three looks, from the sea and on foot, with their
features, the pagoda inside and out, and New Saltmarsh.

- **Who says it** (`town-made.js`, pure): a table for every style and palette, from each slot of a
  palette (`roof`, `wall`, `door`) and each colour a part names outright to a surface and the way its
  grain runs. A town's triangles are laid by code of its own, not joined from three.js shapes, so
  `town-shapes.js` and the near kit put the number on each corner as they lay it. No shape, colour,
  collider or count of triangles changed (every batch compared, corner by corner).
- **How it is drawn** (`town-material.js`): marks are laid by a shape's own position, and a town is one
  shape with its houses turned every way. So each corner also carries how far its house is turned
  (`aTurn`), and the towns' material turns the marks back, so courses run along a wall and not across it.
- **Five new surfaces**, at the end of `surfaces.js`: `thatch`, `roof`, `boards`, `brick`, and `drawn`,
  for ground whose own shader paints it: it takes the rain and nothing else.
- **Learnt on the way:**
  - **A big flat side must be dull.** Tiles and planed boards have a highlight, which on a ship's rail is
    a streak. A whole roof or wall faces one way, so all of it flashed pale at once at some hours.
    `roof` and `boards` are `tile` and `wood` without it, and hold no pools: rain on a slope turned red roofs purple.
  - **On Low a second material isn't free.** three.js draws in the order of its materials, and where two
    pieces touch, the order decides a pixel on the edge. So with no surfaces a town is drawn with the
    props' own material, as it was.
- **Plain on purpose:** panes, lamps, paper lanterns and screens, which glow; smoke and steam; fish, fruit, flowers and
  notices, too small for a mark. Window glass by day is a pane too, so it mirrors nothing.
- **Low** is as it was: 0 pixels differ in all twelve ports from four places, up the pagoda, in the camp,
  and in a street in a storm. High without `surfaces` likewise.
- **From 400 m** a town looks as it did (at most 0.7% of a picture's pixels differ at all) and flickers no more as the camera slides.
- **The checks** `towns` and `townnear` fail on a colour nobody has said is made of something, on
  anything that glows and isn't plain, and on a wall or roof with a shine.
- **Cost on High**, 2048×1536, development Mac: **0.24 to 0.42 ms** a frame on a street in the quietest readings, against 0.6
  allowed for every surface there is (Port Haven at noon 2.61 to 3.02 without and 3.02 to 3.26 with; Brightwater in a
  storm 2.93 to 3.27 and 3.19 to 3.59). Other sessions were using the graphics card, and single readings wandered by several ms.
- **Still weak:** in rain the pools in a street have straight edges where they mirror the sky's steps;
  marks are gone by 55 m, so from the pier's end the far side of a town is as it was. In a street the picture
  shimmers a little more as the camera slides (at worst Driftwood Landing: 5.4 steps of 255 a pixel against 4.7), all of it small: jumps over 24 steps are as many as before. Nobody has played it by hand, nor on a phone, in Safari or on an M1.

### As built: 25.6d

![Eight places before and after: bark, cracked stone, rope with its lay, tiles, planks, rock, and a painted beach that keeps its drawing in the rain](images/surfaces-landmarks.jpg)

- **What says what it is made of now:** Archway Isle, Mount Cinderhorn, Frostspire and the avalanche, the Elder Grove, the Sunken
  Temple, Tumbledown Key, Old Saltmarsh with its mountain and the fishing jetty, the Yeti's plateau, the ridge walk, grandfather's
  wreck, both boulder-run gullies and the test level; on foot, and as they are seen from the sea. Moon Island's flowers too.
- **How** (`src/dress.js`): a place has a table of its own colours by surface, next to its palette, and `dress(parts, table)` goes over
  the parts just before they are merged. Every point goes by its nearest colour. A ground, whose colours don't say, has a rule by
  height and slope. A part that says already what it is made of is left as it is, so shapes shared with 25.6b's files can say their own.
- **No surface of its own.** The grounds and stone painted by shaders of their own (`tumbledown-ground.js`, `ridge-ground.js`) are 25.6c's `drawn`: they keep their drawing and take the rain.
  After `main` was merged in, the arch, Frostspire's towers, the Horn and every cut face went from `stone` to 25.6b's `cliff`, black ground (Cinderhorn, Old Saltmarsh, the wreck's reef) from `earth` and `stone`
  to its `ash`, and Old Saltmarsh's burnt roofs to 25.6c's `roof`.
- **Only the number was added.** Every shape in 26 gallery subjects has the positions, normals, colours and order it had on main, by hash.
  **Low** draws the same picture with the numbers and without them: 0 pixels differ in ten levels and off Frostspire at sea.
- **Learnt on the way:**
  - `leaf` has a shine, and on a round clump over half a metre it lands as one hard pale disc, like a balloon. Clumps and pines are `grass`; `leaf` is for single fronds.
  - Ice next to snow on a ground's grid has saw-teeth for an edge, because only one of them mirrors. A glacier's ground is all snow; ice is for what stands on it.
  - Dark ground must not hold water: as `sand`, `earth` or `cliff` it had a bright blue edge by the sea at noon and pale lakes in a storm. `ash` has neither.
  - The wreck's low cove is `earth`: it never rises far enough to dry, and as `sand` all of it would mirror the sky.
- **Plain on purpose:** lava, embers, lamps, lit panes, glowing flowers and fungus, smoke and steam, paper, the radar ball, gulls, and the temple's turtles and fish.
- **Cost on High:** 0.03 to 0.15 ms a frame at 2048 × 1536, in ten levels and off Frostspire at sea; the budget is 0.6. Drawn at 4096 × 3072 with surfaces on and off in turn, 30 times each, the middle of
  the differences over four, on a quiet Mac (busier, before the merge, it read up to 0.35).
- **Black patches** in the sea's reflection of Frostspire's ice slide, from far off, went with 25.6b's line in `toon-light.js`: none in 26 views of ten places, at noon and in a storm, each at five distances.
- **Still weak:** marks fade from 15 m and are gone by 55 m, so from the deck the landmarks look nearly as they did. Rock in a storm mirrors in broad pale sides, as 25.5's does. Nobody has played it by hand, nor on a phone, in Safari or on an M1.

### As built: 25.7

- **Where it happens** (`render/contact.js`): in the middle of the scene's draw, not after it. While a
  pipeline draws, the sky and everything solid and toon go first, then an empty mark whose turn it is to
  do this work, then ink hulls, lamps, panes, the sea and what is see-through. So the sky, the sea,
  ink and whatever glows are never darkened, with nothing to ask of them.
- **The passes:** how far off everything is, at half size; the looks (how much sky is hidden, and a
  march of up to half a metre towards the sun); the looks evened over each block and steadied by
  the last frame's; then laid over the scene at its own size, asking the sun's shadow maps there
  whether the sun is hidden already.
- **The tones** (`render/contact-rules.js`, pure) are worked out from the light of the moment, as the
  toon material's own shaded band is, so they follow if 25.5's light is changed. A contact shadow in
  the sun is the very colour of the sun's own shadow. In the shade only the deep tone shows.
- **The sun's shadows on foot** (`render/cel-shadows.js`): the near cascade ends at 15 m in place of 39,
  so its map is about two and a half times as fine round you, and a shadow starts 11 cm from what
  throws it in place of 42. three.js turned its looks at the map differently at each pixel, which was the ragged
  fringe; the same looks everywhere give a clean edge, at sea too. The last cascade is where it was, and
  the check `seashadow` passes as it stood.
- **Learnt on the way:**
  - Under a thin ledge far off, TAA's shift of a fraction of a pixel decides whether a row of looks finds
    the ledge, and the shade blinked. The last frame's looks now have most of the say (`keep`), held close to
    what is round about now, so a running boot leaves no trail.
  - A shadow is not looked for where the sun only skims a surface (`graze`): it came out as scratches.
  - Every test voyage given `upgrades: 'max'` has a card open that stops the game. A "walk" from the console
    that doesn't say how far it went may not have moved.
- **For 25.9, the order in a frame:** scene (contact shade inside it, before the sea) → what moved → ink →
  TAA → finish. Contact shade leaves nothing behind for later passes and doesn't touch the scene's alpha. What the sea
  mirrors (25.8) is a picture of its own, drawn before all this, without contact shade.
- **Settings:** `occlusion` on Medium, High and Ultra, `contact` on High and Ultra; Ultra looks twice as many ways round.
  `?fx=` takes both names. Low has neither, and no shadow maps to tighten. The creator has it; the paint yard's picture doesn't.
- **The check `render`** holds the tones (two, never lighter than their limit, the sun's own shade), the settings, and that the shader and the CPU go by the same numbers.
- **Cost on High**, 2048×1536, development Mac: **0.46 ms** in town on foot, 0.44 in the grove, 0.39 at the temple by night,
  0.17 off Port Haven, against 0.5 allowed (the pass drawn eight times a frame and divided; the middle half of the readings in town: 0.40 to 0.56). Contact
  shadows are 0.04 to 0.13 of that. Medium 0.3 to 0.4, Ultra 1.4 to 1.5. The ten views, the middle of five rounds each, one version
  after the other in the same tab on 2026-12-27:

  | View | Before | With 25.7 |
  | --- | --- | --- |
  | Port Haven from the sea, day | 3.28 | 3.28 |
  | Lanternfall from the sea, night | 3.25 | 3.28 |
  | Off Frostspire, day | 2.99 | 2.98 |
  | Off Frostspire, storm | 3.22 | 3.31 |
  | Open sea, sunset | 3.40 | 3.44 |
  | The Elder Grove on foot, day | 2.45 | 2.52 |
  | Sunken Temple Isle on foot, night | 2.39 | 2.54 |
  | The ridge walk, day | 2.71 | 3.00 |
  | Under water, a reef | 2.65 | 2.81 |
  | Port Haven on foot, day | 2.55 | 2.70 |

  Other work was running on the machine. In its busy spells both versions read up to 2 ms or more higher (one round had the town at
  7.3 with this and 5.6 without), and a single `passes()` then put the pass at 0.67.
- **What looks different:** boots, barrels, posts and walls sit on the ground; sills, signs, eaves and hat brims throw a
  clean shade; shadows on foot reach the feet that throw them. From a ship's distance hardly anything changes. **A wide-brimmed
  hat shades the whole face at noon**, where the old shadow missed it. Kept on purpose (`footBias` sets it).
- **Flicker**, over the same walk with and without: no more in the grove, on the pier or in a street on High. On Medium, which has no
  TAA, about 5% more on the pier and none in the grove.
- **Still weak:** what is off the picture or behind something throws no contact shade, as it only knows what is in the picture.
  A few small teeth are left under one gable's eave, and the comb of teeth under the grass on an island's steps, which is the shadow map's own, is a little longer than it was.
  Under water there is only a faint line. Nobody has played it by hand, nor on a phone, in Safari or on an M1.

### As built: 25.8

![The old sea, the second try and what is there now: a ship at noon, Lanternfall at noon, sunset and night, Frostspire at sunset, still water ashore](images/sea-mirror.jpg)

- **The third try.** The first copied every window and roof edge into the water, and whoever played it said the sea lost some of
  its cartoon style. The second painted flat dashes, but laid them on a fixed grid of directions, each on or off, and found their
  colour in the picture on screen: they blinked as the camera turned, and land dropped out as it left the screen. This one blinks no more.
- **A picture of its own** (`render/sea-picture.js`): before each frame the ship and the land are drawn once more, small (`mirrored` in `tiers.js`:
  384 pixels across on High, 768 on Ultra), as seen from under the water. Nothing depends on what is on screen. Left out: the sea and what lies on it, the sky, clouds and rain, outlines,
  land over 1.5 km off, parts of a ship under 0.7 m, and whatever says `userData.unmirrored` (Frostspire's ring of cloud).
- **Painted** (`render/sea-mirror.js`): the picture is cut into low rows. Each takes nearly one line of it, pushed a little to one side, bowed, and
  drawn out thin at its ends. They are as tall on the screen near and far. Each dash takes 16% of the water's own colour.
- **Nothing blinks**, by rule: place, colour and thickness change only by degrees with the camera, the sea and the clock, and no choice is made for a whole dash at once.
- **Waves:** dashes thin and fade over waves of 1.2 to 5 m. Still water ashore has the fullest ones. The mirror's level is the ship's, so a swell doesn't part her from her reflection.
- **The sky** is a thin band far off, with an edge that lies on the water. The large glints of the second try are gone. The rest is the old sea.
- **Strength** is Fresnel's law, and it fades out 1 to 1.5 km off.
- **Nothing mirrored glows:** it is held under 1.1, and bloom starts at 1.2. A lit window, a lamp and its halo shine in the water.
- **Foam, glitter, shallows and shadows** lie over it by their own rules. `foam`, `seashadow`, `still` and `rogue` pass unedited.
- **Settings:** the effect is `mirror`. Medium has the sky alone. **Low** compiles none of it: 0 pixels differ from before in three seas. With the mirror
  switched off, Medium and Ultra are the old sea to the pixel in the views compared.
- **The check `render`** holds: the limit under bloom; a picture only where the sea mirrors, and how large; Low's old line.
- **Gallery:** sheet `sea-mirror`. `debug.passes()` has *sea mirrors* and *…what stands over it*.
- **Flicker, measured.** The camera creeps by less than a pixel a frame with time all but stopped, and the pixels that jump in colour are counted, with
  the mirror and without. What the mirror adds, in % of the lower 70% of the picture:

  | View | Second try, turning / tilting | Now, turning / tilting |
  | --- | --- | --- |
  | Port Haven, day | 0.40 / 0.52 | none / 0.08 |
  | Lanternfall, night | 0.22 / 0.43 | 0.05 / 0.51 |
  | Off Frostspire, day | 0.43 / 0.70 | 0.07 / 0.32 |

  Looking up and down over a lit town at night still counts as many: there the lights slide past each other. Frame by frame it reads as movement, not blinking.
- **Cost.** High at 2048×1536 on the development Mac, 2026-12-27, with 25.7 in, switched off and on in turn within one page, the
  quiet end (a fifth of the way up; a quarter on foot) of 24 to 40 readings, in ms:

  | View | Off | On | More |
  | --- | --- | --- | --- |
  | Port Haven from the sea, day | 4.08 | 4.60 | 0.52 |
  | Lanternfall from the sea, night | 3.98 | 4.65 | 0.67 |
  | Off Frostspire, day | 3.67 | 4.13 | 0.46 |
  | Off Frostspire, storm | 4.03 | 4.55 | 0.52 |
  | Open sea, sunset | 4.42 | 4.90 | 0.48 |
  | The Elder Grove on foot (at 512 across) | 2.67 | 3.10 | 0.43 |
  | Port Haven on foot (at 512 across) | 3.02 | 3.52 | 0.50 |

  **0.53 on average at sea, a little over the 0.5 allowed.** An earlier run at 512 across gave 0.38 on average and 0.70 at most, so readings wander by
  about 0.2. All of these are under High's 5.7. More than half is the page's own work of asking for a second picture (about 60 to 95 draws), so fewer things in it is what saves,
  not fewer pixels. The temple, the ridge walk and a dive weren't timed, nor Ultra or Medium. If it must go, drop `mirrored` from High, and it has the sky alone, as Medium.
- **Still weak:**
  - From the usual camera behind the ship you look down on her, and her own reflection is short.
  - Clouds and what is see-through straight in the scene (rain, sparks, wind lines) aren't mirrored.
  - The pale ring round a shore and the surf cover what is mirrored there.
- **Played by hand on 2026-12-27:** much better than the second try, but it still flickers a little by day and more at night. Merged as it is; the rest is 25.8b.
- **Not tried:** a phone, Safari, an M1, another make of graphics card.

### As built: 25.8b

![25.8 beside 25.8b: a ship and Frostspire at noon, Lanternfall from a deck 400 m off at noon and at night](images/sea-mirror-steady.jpg)

The sea's reflections flickered a little by day and more at night. Of the three guesses written down here, one was right, one was half right and one was wrong,
and there was a fourth cause nobody had guessed. Each was measured on its own:

- **The rows (right, but it was the ship's).** Rows keep their places in the world, and the camera goes round the ship, so as you turned they raced
  through her reflection. This was by far the most of it: 1 to 6% of the pixels there jumped. Her rows are now laid round her (`HERS` in `sea-mirror.js`); the land behind and beside her keeps the world's.
- **The waves (not guessed).** A passing wave throws the rows up and down by its slope. Far off a row is much thicker than a wave, and as you looked up or down the
  slices over land were thrown about. The waves now lean them less (`lean`: 0.08, was 0.13) and less still with distance: half as much 60 m off from the usual camera, next to nothing at 200.
- **Small bright lights (half right).** They did swell and sink, but not for being bright: holding them to 1 before the blur changed little. The blur was the picture's smaller
  sizes (mipmaps), whose pixels stand on a grid, so a window was strong in the middle of one and weak between four. `sea-picture.js` blurs it properly now, along and then across, and looks at
  each pixel in 8 places instead of 4.
- **The last frame (wrong).** Easing the picture into the last one halved its own flicker, which the blur does better, and with the blur in it put a tilt at night back to where 25.8 had it. Left out.

- **Pixels that are no number (not guessed; 25.6a met some on the kraken and said to look).** The beams of light over treasure islands put a few into the picture: `pow(1.0 - vUv.y, 1.6)` in `world.js`,
  where a pixel looked at in several places read a hair past the beam's top. 25.8's mipmaps made small black ticks of them now and then, and the first go at the blur made black blotches (22 of 384 views round the ship). Now the blur
  leaves such a pixel out and fills its place from its neighbours, whatever drew it: they were in about a quarter of the views, and past the blur in none (High, Ultra and a storm). A picture without any comes out as before, to within
  rounding. Neither ship makes any (0 in 2,160 views with the beams hidden). The beams and the other glows are mended at the source as well now ([#251](https://github.com/James-Thibaudeau/tidewake/pull/251)); the blur still leaves out whatever comes next.

- **Flicker, measured.** At the speed of a real turn or tilt, 60 frames a second, with the mirror and without: the pixels where what it adds goes up and down again from one
  frame to the next (outside what the frames before and after it have), in %. Nothing is carried over from frame to frame by TAA, and the land is followed as it lies in the world, the ship as she stands on the screen, in open water. The mean
  of five runs, as it depends on the waves of the moment; the worst run now is better than the best before in every row but the tilt off Frostspire, where they are the same:

  | | Turning: 25.8 | 25.8b | Tilting: 25.8 | 25.8b |
  | --- | --- | --- | --- | --- |
  | Land: Lanternfall, night | 0.09 | 0.01 | 0.15 | 0.01 |
  | Land: Port Haven, day | 0.06 | 0.01 | 0.18 | 0.03 |
  | Land: off Frostspire, day | 0.29 | 0.10 | 0.63 | 0.26 |
  | The ship: night | 4.92 | 1.64 | 5.97 | 0.54 |
  | The ship: day | 1.81 | 0.14 | 3.22 | 0.11 |
  | The ship: sunset | 0.83 | 0.09 | 1.40 | 0.02 |

  In a turn twice as fast her reflection goes from 6.6% to 2.6% at night, from 3.8 to 0.2 by day and from 1.8 to 0.2 at sunset.
- **The old count** (*Flicker, measured* in 25.8: a camera that creeps) hardly sees any of this, as it was feared. The mean of three runs, before and after: tilting over Lanternfall at night 0.26 and 0.17,
  tilting at Port Haven -0.01 and -0.22, the other four within 0.1 of nothing both times. (The table in 25.8 has 0.51 for that night. The same version read 0.15 to 0.54 here.)
- **What looks different: land seen from far off and low down.** Its reflection was thin broken streaks and is now the same painted slices as everywhere else, tidier than it was (the lower two rows of the picture above; from the
  usual camera it shows less). The streaks *were* the waves' lean, so they can't be had without some of its flicker. In a tilt over Lanternfall at night (the mean of three runs) 25.8 had 0.14%, this has
  0.01, and the reaches that kept some of the streaks 0.04 to 0.08. Keeping the lean and letting go of the rows instead came to 0.05, and the slices melted into a wash. To have them back, raise the second number of `MIRROR.lean` (400) to 6400: 0.06, a little under half of 25.8's. The ship, cliffs near to and still water ashore look as they did.
- **Low and Medium** are as they were: Low compiles none of it, and on the sheet `sea-mirror` Medium has 0 pixels different in the 20 cells of islands, ports and still water (in the 12 with the ship, no more than between
  two goes of the old version: her crew move). `foam`, `seashadow`, `still` and `rogue` pass unedited. Nothing mirrored passes 1.1.
- **Cost: as 25.8, within 0.05 ms.** Its two parts were timed apart, old and new in turn within one page, many times over (High, 2048×1536, development Mac, the quiet end of 30 readings, five views at sea): the picture 0.32 ms, was 0.34; the sea's
  shader 0.04 more. Whole frames couldn't settle it, as other work kept the machine at about twice its usual time: there the new one read from 0.05 less to 0.3 more.
- **Still weak:** the ship at night, in a turn: her sails, lit by her lamp, are mirrored large and bright, and their edges still jump a little as they swing past. At Lanternfall the larger waves still move the bright slices a little near to.
- **Played by hand on 2026-12-27:** the far port's tidier slices and the ship at night both look fine.
- **Not tried:** a phone, Safari, an M1, another make of graphics card.

### As built: 25.9

- **The order in a frame:** … ink → TAA → shafts worked out → soft background → motion blur → bloom, the shafts added, exposure, tone. All
  three work on TAA's finished picture, and TAA never sees what they made of it, so nothing smeared is smeared again. How much of each and
  when is `render/lens-rules.js` (pure).

**Motion blur** (`render/motion-blur.js`; High and Ultra)

- **Length:** what a thing moves in a quarter of a sixtieth of a second, by the clock and not by the frame, so it is as long at 30 frames a second as at
  144. The first pixel a frame doesn't count, and it is never over 12 pixels (in a picture 1536 high; in step with the size).
- **Only at the helm, on a slide and on a run** (`blurFor`). The plan wanted none on a walk, and no length could tell the two apart: walking sideways
  swings the camera faster than a hard turn at sea does. So on foot it is off, and eases in as a slide or a run starts. Off through the spyglass.
- **You and your ship are sharp**, and nothing is smeared across you: the motion buffer marks both (`mover.yours`), and TAA hands on how far
  each pixel moved in its picture's alpha, so the blur reads each spot once. A pixel mixes only with those that move as it does.
- **Cuts:** a frame after a cut has no smear. Looked at frame by frame: docking, casting off, the wardrobe, landing, stepping ashore and back, a teleport: none.
  In a wreck the sea's last movement eases out in the first moments, then none.
- **The switch** is *Motion blur* in the pause menu; it works at once. It is off and can't be pressed on Low and Medium, with effects off, and where the system asks for reduced motion (the note says why).
  It is kept with the settings (`blur`), not in the save; settings from before it have it on.

**Light shafts** (`render/light-shafts.js`; Ultra)

- The bright sky close round the sun is drawn small, and each pixel looks along its own way to the sun: what stands before it throws a dark ray, a gap a bright one.
- **A bare sun throws none.** The first two tries put a warm veil over the ship whenever the sun was low. Now they show only when a sail, ropes, a roof, a hill or a
  cloud is before it. They are gone once the sun's sine is 0.2: higher, the open sky beside it is too dim to be told from a hidden one, and the veil was back.
- None in a storm, fog, ash, under cloud, under water or at night.

**The soft background** (`render/soft-focus.js`): in the creator on High and Ultra, at a town's bench on Ultra. A view asks for it (`view.soft`), and only those two may; the
check says so. At the bench it fades with the light, as it put out the stars.

- **Low and Medium** draw what they drew: 0 pixels differ from before in the same five seeded moments (sea, hard turn, sunset, bench, creator). High with the switch off is at most 2 steps of 255 out in 0.3%
  of values at sea, and 14 in 0.1% at the bench (two runs of the old one differ there by 1).
- **`?fx=`** takes `blur`, `shafts` and `soft`. `debug.passes()` has *motion blur*, *light shafts* and *soft background*. Gallery: sheet `shafts`, view `against` (on Ultra: `quality=ultra`).
- **The checks:** `render` holds who has what, the lengths at any frame rate and size, where the blur may be, when there may be shafts, and who may ask for a soft background; `save` holds old settings.
- **Cost**, 2048×1536, development Mac, 2026-12-27, each pass drawn many times over and divided, in ms:

  | | Setting | Cost |
  | --- | --- | --- |
  | Motion blur, the whole picture smearing (a hard turn) | High | **0.25 to 0.27** |
  | Motion blur, sailing nearly straight | High | 0.07 |
  | Motion blur, nothing moving | High | 0.08 to 0.09 |
  | Light shafts, all three small passes | Ultra | 0.06 |
  | Soft background, creator and bench alike (not in play) | High, Ultra | 0.5 to 0.6 |

  **At its worst the blur is a little over the 0.2 allowed**, and under it otherwise. Fewer looks along a smear would mend that and show as copies.
  **High's worst view was not timed again with this in.** 25.8 left it at 4.90 (open sea, sunset), so with the blur at its worst it should come to about 5.2, against 5.7
  allowed. That is a sum, not a reading: other sessions kept the graphics card at 97% all evening, and the same view read three times what it had that afternoon. Run `tidewake.debug.views()` when the machine is quiet.
- **Still weak:**
  - Something behind you that moves fast is cut off sharp at your outline, as nothing is known of what you hide.
  - Shafts know only the sky in the picture: a sun more than a quarter of the picture's height outside it throws none.
  - They are faint, on purpose. `SHAFTS.strength` and `BLUR.shutter` are the dials.
- **Not tried:** by hand, on a phone, in Safari, on an M1, or on another make of graphics card.

### As built: 25.10

**High keeps up by drawing smaller** (`render/pace.js`, pure; `least` in `tiers.js`)

- **The sizes:** 75%, 70%, 65%, 60% of the canvas's width and height. TAA builds the full size from each, so a step can't be told apart from the
  frames round it: with the camera turning, the picture changes as much from frame to frame at a step as before and after it (6.9 steps of 255 a pixel; a cut is 10).
- **It goes by the real time between frames,** the only thing a browser on a Mac will say. So it never knows how much room there is, only that there is too little.
  - *Down:* two looks of a second and a half in which frames took over 1.12 times a sixtieth of a second (under 54 a second). Then a step for each slow look more. From 75% to 60% in about 9 s.
  - *Up:* a try, a step after 20 s with no trouble. If it runs slow again within a minute it goes back and the next try waits twice as long, up to 320 s. That is what keeps it from hunting:
    a machine that can only hold 65% tries six times in its first sixteen minutes, further apart each time.
  - *No use:* a screen that shows 30 or 50 pictures a second, or a page busy with something other than drawing, is no quicker for a smaller picture. If 60% hasn't helped,
    75% comes straight back and that pace is taken as it is for two minutes, then four, and so on.
- **What isn't slow:** a hitch (one long frame among short ones), a hidden tab, a level being built, a cut, a change of the window's size. A 120 or 144 Hz screen is no reason to draw less: the goal is 60.
- **A new place starts fresh:** stepping ashore or back forgets how long the last try had to wait, not the size.
- **Single pictures and timings are at 75%:** `settle`, the gallery, `bench`, `passes` and `views` hold it (`fx.atWhole()`). `?draw=` keeps the size still.
- **Low, Medium and Ultra never change size.**

**What is left on the check's list: nothing.** `noSurface` is now `plain`, a file and why it is right to say nothing.

- The wreck's rail posts, broken mast and scattered planks at dive sites (`ashore/dive-art.js`) say what they are made of. Its sand, rock and coral are the water's own paint.
- `ashore/deep-art.js` is a shape in the dark under a shader of its own, and `ghost-model.js` is light, see-through.

**Balance.** Every *Still weak* above was gone through.

- **Mended:** a diver's clothes are dry at once under water after rain, as everything else down there is, in place of drying slowly down there.
- **Left, because mending it is a change of look or costs time there may not be:** marks gone by 55 m; sails and decks taking no highlight; rock's broad pale sides in a storm; the straight edges of pools in a street;
  volcanic ground dark in a storm; no contact shade from what is off the picture; teeth under a gable's eave and under grass on steps; her lamplit sails jumping a little in the water at night; the blur's sharp cut at your outline; shafts only from the sky in the picture.
- **Left for another PR:** `sea-ambient.js` (leaping fish, the gulls in the wake) is plain. It was being worked on elsewhere.

**Measuring a phone or a laptop** (`measure.js`)

- Open the game with `?measure` on the address and press *Start*. Each setting is loaded in turn (Ultra not on a phone) and put before five fixed views: the sea at sunset, a port by night, a town on foot by day and by night (27.1), the Elder Grove.
  At the end there is a table to copy: frames a second as played, ms a frame in brackets, and where High ran slow, what it came to once its size had followed (*smaller*).
- It saves nothing and sends nothing: a voyage and settings already on the device were the same after it as before.
- Before a branch is online, `python3 tools/serve.py --lan` serves it to a phone on the same Wi-Fi and prints the address.

**Checked**

- `render` plays the rule against made-up machines and screens: 30 to 144 Hz, too slow for 75%, too slow for anything, hitches, gaps, cuts; and that only High has it.
- In the running game from the console, frames made to seem slow (`debug.pace`): at sea and in the Elder Grove it steps down within seconds and is back at 75% within about a minute and a half, with no going to and fro; across stepping back aboard; through a change of
  the window's size; not at all for a 400 ms hitch every 5 s. No errors in the console.
- **Old against new, pixel for pixel**, eight seeded moments (two ports, a storm, sunset, the Elder Grove, a town, two dives): **Low 0 pixels differ in all eight.** Medium, High and Ultra 0 in seven; the eighth is the wreck, whose timber changed
  (498 to 583 pixels of 480,000, by 12 of 255 at most).
- Gallery sheets `render`, `dive`, `dive-tank` and `dive-lip` before and after, every cell.
- **The budget holds.** `views()` at 2048×1536 on the development Mac, just after midnight on 2026-12-28, each run started when the graphics card had been under 25% busy for three seconds. In ms:

  | View | High | High again | Medium | Medium again |
  | --- | --- | --- | --- | --- |
  | Port Haven from the sea, day | 4.05 | 4.00 | 2.71 | 3.35 |
  | Lanternfall from the sea, night | 4.06 | 4.05 | 2.68 | 3.22 |
  | Off Frostspire, day | 3.57 | 3.61 | 2.32 | 2.32 |
  | Off Frostspire, storm | 3.96 | 3.91 | 2.71 | 2.91 |
  | Open sea, sunset | 4.11 | 4.10 | 2.89 | 3.11 |
  | The Elder Grove on foot, day | 3.25 | 3.17 | 2.10 | 2.36 |
  | Sunken Temple Isle on foot, night | 3.21 | 3.11 | 2.08 | 2.10 |
  | The ridge walk, day | 3.54 | 3.50 | 2.50 | 2.49 |
  | Under water, a reef | 2.93 | 2.90 | 2.21 | 2.26 |
  | Port Haven on foot, day | 3.50 | 3.54 | 2.31 | 2.31 |

  **High's worst view is 4.1, against 5.7 allowed. Medium's is 2.9 to 3.4, against 5.0.** The two High runs agree within 0.1; the second Medium run was disturbed a little in the two ports.
  These are still views: in a hard turn the motion blur adds about 0.2 to High.
  Earlier that evening another program held the card at 78 to 100% and the same views read two to four times as much; those readings were thrown away. `passes()` was only got on the busy card, so what each part costs isn't given.
- **Not tried:** by hand, on a phone, in Safari, on an M1, on another make of graphics card, or on a machine that is really too slow for High: the slow frames were pretended.

### Files

In `src/render/`, built: `tiers.js` (pure), `pipeline.js`, `drawing.js`, `motion.js`, `ink.js`,
`taa.js`, `finish.js`, `look.js` (pure), `cel-shadows.js`, `quad.js`, `air.js`, `air-rules.js` (pure),
`sky-light.js`, `sky-rules.js` (pure), `surfaces.js` (pure), `surface-paint.js` (pure), `surface-maps.js`,
`surface-geo.js`, `toon-light.js`, `contact.js`, `contact-rules.js` (pure), `sea-mirror.js`, `sea-picture.js`,
`lens-rules.js` (pure), `motion-blur.js`, `light-shafts.js`, `soft-focus.js`, `pace.js` (pure). `fx.js` stays as the
door the game knocks on. Changed most: `toon.js`, `ocean.js`, `sky.js`,
`main.js`, `save.js` and `ui.js` (the settings), `props.js`, `outfit-kit.js`.
What the islands and the props are made of is `src/land-surfaces.js` (pure). `src/measure.js` is `?measure`.

---

## Checking it

- `node tools/check.mjs` as always. `foam`, `seashadow`, `still` and `rogue`
  read the sea's shaders and must pass untouched.
- **Gameplay is unchanged** if `game.update()` and every rules file are
  untouched. No PR here should need to edit one.
- **Looks:** before and after sheets of ships, islands, towns, people and the
  sea at noon, sunset, night, storm and under water. Every cell read.
- **Style tests on the slice**, by counting colours: a sunlit plank has no
  more tones than the bands allow, and the edge of the shade is one line.
- **TAA:** a mast turning against the sky, rain, fireworks, the sea's glitter,
  someone walking past a fence. Then every cut listed above.
- **Shader patches:** they are text edits to three.js r187. Each looks for its
  text first and falls back with a warning, as `patchToonShadows` does.
- **Stutter:** shaders are warmed up behind the loading and landing fades. One
  short session went from 50 shader programs to 124, so new options are
  numbers passed in, not new versions of a shader.

## Risks

- **It stops looking like Tidewake.** The biggest one. Hence the rule at the
  top, and the slice.
- **TAA smears hard edges.** Cel shading is all hard edges. If ink softens or
  ghosts and can't be fixed in 25.2, keep SMAA at full size and cut the plan
  to fit the time that leaves.
- **Copying depth before the sea is drawn** inside one render pass may not
  work cleanly on every browser. 25.2 tries it first, in Safari too.
- **Other work in flight.** 24.6b and 24.7 add towns, and 23.7 adds dive
  sites. After 25.5, new shapes should name their surface from the start.
- **Nobody has tried High on a phone or an older laptop.** `?measure` (25.10) is there for it.

## Decided (2026-12-25)

1. **An M1 laptop must hold 60 frames a second on High**, at 75% size.
   Nobody has measured one yet. `?measure` (25.10) does it for whoever has one.
2. **The HDRI is the live sky**, not a photographed file (decision 2 above).
3. **Motion blur starts on, faint, on High and Ultra**, with a switch of its
   own, and off for anyone whose system asks for reduced motion.
