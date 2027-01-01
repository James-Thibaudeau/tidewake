# Tidewake

A cel-shaded sailing game for the browser: three.js as plain ES modules from a
CDN import map in `index.html`. **No build step, no package.json, no
dependencies to install.** It deploys from `main` to GitHub Pages as-is.

## Start here

- What's done, what's next, known issues: `docs/STATUS.md`. Update it in the
  same PR as the change.
- Which file does what: "Project structure" in `README.md`. Every source file
  also opens with a comment saying what it owns.
- Designs: `docs/feature-plan.md` (not built yet), `docs/shipped-plans.md`
  (built; reference only, about 8,700 lines, read one section), `docs/rival-captain.md`,
  `docs/elder-grove-level.md`, `docs/archway-isle-level.md`,
  `docs/sunken-temple-level.md`, `docs/mount-cinderhorn-level.md`,
  `docs/frostspire-level.md`, `docs/rendering-plan.md` (Phase 25, the renderer; 25.1 to 25.4 are built, all ten are built, 25.7, 25.9 and 25.10 to be played, a phone and an older laptop to be measured).

## Check your work

```bash
node tools/check.mjs
```

No browser. Run it after every change. It checks syntax,
that every import resolves to a real export and is used, that no helper was
left behind when code moved between files, text keys (`LINES.x`), element
ids, every prop a level or the sea asks for by name (`props`), trees at sea (every light shape as tall, wide and of the same paint as its full one,
when a tree turns light and back, what is in view or throws a shadow into it, and every walked town's plants counted: none moved, and what is drawn of them on Low, `trees`), save migration, Grandma's porch (her lines, what a save has to tell her, her gifts, an old save's
record, `home`), things drawn as one (every part of you drawn once, whatever changes a ship's look joins her afresh, moored and unmoored, what is drawn the run of what shows, the bones sent before the picture and only when moved, `joined`), his old crew (each at a real port before and after the eruption, every favour finishable in the
game's own world, their keepsakes, words and looks, old saves, `crew`), honours (every one a name, a line and a group with a stamp;
none on a fresh save, each one's proof earns it, and a save with everything done in the game's own world earns every one in play, each
chest counted a real chest on its level; bars never past their total and nothing taken back; an old save's quietly, with one count; the
secret not on the page, in the total or in another line until earned, hidden ones blank, waiting ones nowhere; the rewards once each;
nothing else reads the record; ids for good, `tools/honours-ids.json`, `honours`), the paint yard's catalogue (`paints`), fireworks (every shell makes sparks, the grand finale is forty shells the sky can hold, `fireworks`), the sea zones (home waters hold Port Haven and the
wreck; the CPU and the shaders agree, `seazones`), the renderer's settings and lists (Low as it always was; every kind of material, file of shaders and hand-coloured shape one the plan knows of) and the picture's finish (paints in the sun near their swatches, no face sunk in the dark, nights and storms you can see into, no jump between moods, only lights glowing, nothing the sea mirrors bright enough to, the light from the sky as bright as the light it stands in for, every surface in bounds and painted, `plain` nothing at all, the shade's edge blind to bumps, a smear as long at any frame rate and none on a walk or a cut, nothing soft in play, High's drawn size on made-up machines and screens: smaller within seconds of running slow, back without hunting, and never for a hitch, a hidden tab, a cut or a slow screen, `render`), the air (every weather hides what it hid, thick weather all the way up; the shaders' rules are the CPU's; whatever stands out of it has a reason, `air`), the sea's foam (nothing races when the wind turns, anywhere
in the world; the drift follows the wind; no jump when a clock wraps; no lace past the shelf's edge and no
caps below a light wind; the shaders' rules are the CPU's, and the table their noise is looked up in is the CPU's hash, `foam`), the shadows on the sea (whole by day, none by dusk, at night or under cloud, gone before the shadow maps end, nothing compiled in on Low, `seashadow`), how the boat rides the
wave set in plain sea, in home waters and over a rogue wave (pitch and bow slams,
`ride`), still water ashore (the sea by every stepping stone standing in it is still, on every coast island
in the game's own world and generated ones; the CPU and the shaders read the same numbers, `still`), rough water's rogue waves and ice (the wave is the same on the CPU as
in the shaders, always arrives and costs the right share of the hull, `rogue`), Sable's rematches at sea (every race finds a course from every port,
before and after the eruption, under any wind; none in home waters, rough water or over land, `rematch`),
150 generated ashore layouts per landable biome (and that the ground round every crab and gull on them is safe to be bumped on), a test
climber (the real controller, steam vents, crumbling basalt, ice, gusts of wind, crabs and gulls included) that
walks 12 generated islands per biome (by every level plan) to the summit, how high a vent's throw
really goes, crabs and gulls (what a bump does to the real controller, the ways past a crab, a gull that only
catches whoever stands still, and every one of them on 8 islands per biome bumping a test explorer who is
never left in the water, down a drop, on ice or on the climb, `critters`), level plans (Climb lays out 600 made-up islands as it did before Phase 18,
every ordinary island in the game's own world is laid out by its plan and climbed, the ones on a plan that
follows their coast from four landings and no two neighbours on the same one, every island's move one its plan can lay
there, no move on more than a third of a biome's islands as its own nor half in all, an island's own move laid from every landing and met first, up to three moves away from home, and old
saves keep visited and their chests when an island's level changes, `plans`), the pressed-flower book (one flower on every island it grows on, in the game's own world and on generated islands by every plan, and the test climber to each of them and to every landmark's; none on a port, the ridge walk or Tumbledown; every kind named and drawn; the rewards real; old saves, `flowers`), the living sea's rules (what turns up where, bounties, 3,000
placements in a toy sea, and every kind that goes past the edge placed in the real far sea), castaways (every one has a real home port and words, the sandbar run
on paper every way it can end with nobody left on it, someone aboard through a wreck and a reload,
the fifth rescue's lifebuoy, `castaway`), the pen pal (every topic has words, the six letters in order on their days,
the meeting only at night, old saves' notes, every Sightings card with its picture, `penpal`), the northern lights (only on a clear night in the cold north, a
display from swell to fade, the sky's and the sea's shaders wired to it, `aurora`), the score (themes parse and stay in key, every
note is in its instrument's range, changes of cue, the rain and night
colours, which cue each situation gets at sea and ashore, a theme for every
biome and landmark, more of it the higher you climb, no flip-flopping at a
band's, an island's or a landmark's edge, a dive's cue a layer more the deeper and its sounds past the muffle,
a festival's a layer more the nearer the dance, only its first by day, `music`), the Elder Grove (its limits, and the climber from the beach
to the crown), Archway Isle (its limits, and the climber from the cove
over the arch and up the stack), Mount Cinderhorn (its limits and its
vents' throws, and the climber from the beach down into the crater, out by
the chimney and up the Horn, `cinderhorn`), Frostspire (its limits, the
rules for ice and gusts, the climber from the beach to the summit and
over the bridge of ice up the Tooth, the ice cave's walls, and a ride down
the ice slide to the fall's foot; the avalanche: snowed in until the summit, with nothing you need under it and the climb the same over it; off the tongue is the run and lower down a plain ride, the runner out
between the horns, the `avalanche` cue from the tongue to the horns and nowhere else, the parka and its words, `frostspire`), ladders (every ladder on every level that has one
within its limits, climbed, slid down, hung on, jumped off, caught from a hop beside it and never taken hold of
by walking past, and the test climber through the test level; a Spine's notches, on every island that has one and on made-up ones: the climber down
and up, no way in from the plain, nowhere to be stuck, `ladders`), boulders (every boulder on every level that has one
within its limits and a real puzzle: no way up or over without it, two easy hops with it; not moved by brushing past,
rolled at its pace and stopped when you let go, never pulled, never left where it can't be pushed on, still while you
stand on it, a block of ice sliding on by itself, a stone sunk in a gap for good, `boulders`; the bridge between two hilltops on every Twin peaks about boulders and on made-up ones: no way over without it, there and back with it, no fall past a safe one and a way back from every miss, none near home, `hilltops`), vines (every vine on every level that has one
within its limits and fair: out of reach from the bank, caught by a walking jump and a running one, a moment to let go in every
swing without touching the stick, down every chain, every miss and every letting go into the water or onto your feet; the same
swing at any frame rate, pumped to 65° and no further, and the test climber across every one, every island in the game's own world about vines included, `vines`), caves (on every Sinkhole and Falls of both seas from four landings and on made-up ones: in and out on foot, no wall run or
jumped through, nobody stuck, the hill over one whole underfoot, the gold behind a fall reached, the camera never in the rock nor with rock between it and you, `caves`), waterfalls you swim up (the same islands: up every one with the stick held at any frame rate,
through a surge by a leap and back a little without one, let go of and set on your feet, never taken hold of by walking past, the climber to the summit, `swim`), boulder runs (every run on every level that has one within its limits; a test runner
reacting late finishes clean at any frame rate and can take every coin, one mistake is survived, two in a row or doing nothing is caught, `run`), Tumbledown Key (its limits, the climber from the beach to the idol by boulder, ladder and vine, the runner down to the gate with every coin, the island in the game's own world, its keepsake and its cue, `tumbledown`), Old Saltmarsh (its limits, the climber from the strand to the bell by way of its four quest spots, to the fifth roof, and down to the chest and back, the chest out of sight from all of the way up, a crumbled cap landing you in the lava, the island in the game's own world after the eruption, not landable below the tempered chain, out of the plans and the level baseline, `saltmarsh`), the fight with the Yeti (the ropes a hop at the inner ring and nothing on the outer,
from every spot on the plateau a way out of every throw for a runner reacting late, every knock-back on plain snow, the test runner
freeing him at 30, 60 and 144 frames a second, one standing still and nine in ten untying without looking knocked out, cover and the
gentler go; the island in the game's own world and its coast, the climber from the beach to the plateau and the flower, nowhere up
the cliffs but the way laid, old saves' records, `yeti`), dive sites (how many of each kind in the game's own world, each where its kind may be,
placed with no dice and nothing else moved; 150 of each kind laid out within their limits; the test diver on every site in
the world and on 12 of each kind at 30, 60 and 144 frames a second on its gear's air; out of air anywhere ending at the helm
with the coins kept; facing the way as you come down, home from both chests to the anchor line, and up from anywhere round it; stopped at the hose's edge and never stuck there; the two made by hand, the drowned court and the lip of the Deep, one of each after the rest, off the lip's cliff every way and set back on your feet; the sea floor as drawn, on Low and the rest: its triangles, how far from the ground you walk on, no seam in it, `dive`), the sites at sea and the gear (the three tiers in order and only with the Copper-Clad Hull,
when you may dive at every site, its chest a walk from the anchor line, what each is called before the eruption and after, the board's jobs only where your gear reaches,
the lip shut until Sable's last chapter, with nothing to take and on no board, old saves, no honour of an island's for a dive and its own four earned by diving, what the gear costs, pays and a chest holds climbing by tier, what Chips, Sable and Grandma say of it and when, the log's cards from the day you own a helmet, the words as approved, `divesites`), what lives at them (every creature a card, a picture and words, none in the log
before one is seen; each only at a kind of site it may live at, on every site in the world and 60 made-up ones of each kind; every
jellyfish and moray bumped into at 30, 60 and 144 frames a second, leaving you on your feet on level sand within the hose; a diver who
keeps walking never caught by a moray; each card made by standing at its spot, `divelife`) and the mountain behind Saltmarsh
(every volley leaves the slowest rudder a way out, even turning a moment late, what a hit costs, the two
islands and their docks in the game's own world, nothing else moved, the ashfall over the channel
and the shader's copy of it, the port moved to a camp on Saffron Reach and back, saves from after it,
the score's cues, the keepsake and the beach's picture, the refugees' five quests (words, a real reward each,
offered one at a time, a save from any count, the crates in open water) and New Saltmarsh's four looks (each on ground that takes it, clear of the pier,
nothing taken down as it grows), `eruption`) and islands with shapes (the world against `tools/world-baseline.json`,
plain islands' heights to the point, water a boat can sail into on every crescent,
atoll, cove and hook, every treasure within reach, and the spread of forms over
the sea, `forms`) and set pieces (every kit named and drawn, with
solids on its ground; every ordinary island in both seas one that fits its biome and plan, none alike within
`APART`; each laid on its level clear of everything there, at the top or a low plan's floor, and the test climber
to it; its spot at sea; and on generated islands by every plan, `pieces`), frozen ponds (which cold islands of both seas have one, from four landings each; the island the same without it; level, icy underfoot, clear of everything, the test climber
up and over it, nobody sliding off it into water or off a drop, `ponds`) and port towns (every port a style and a feature of its own; each
town that is built on ground that takes it, clear of the pier and the slipway, its
feature seen from the way in and on its own site (a gate astride the pier, a great light
twice any other, houses on piles at the water's edge, a stair from the quay to the chapel strung with lanterns all the way, on the ground from its foot to the terrace, with nothing on it,
five mills along the ridge, nothing a boat can sail into, the docked camera never inside a building), Lanternfall the brightest port, its windows lighting one at a time, and its draws and
triangles counted against the budget; the eastern kit in its three palettes: Rowanmouth at each share of its house, and the two fishing villages on their own islands, `towns`) and walking the ports (each port's town as a level: every place and the way up to
its bench walked from the pier and back by the real controller without a jump, a way back to the pier from anywhere you can get to, into Brightwater's bull ring and out, up to both who live there, nobody onto its stands,
no fall over `safeDrop` but into the water, `townwalk`; New Saltmarsh held to the same at each of its four looks: every fire, bed, frame, door and trodden path too, nobody up on the bare stone or a tent, the paths under nothing and the townsfolk's way along them, the places staying put once there are houses, and the two clock towers' stairs as they were, `campwalk`; and up close: its near kit inside what it may cost with its people still to come, every colour made of something, nothing on a path, in a place's spot or on the way to the bench, a door to every tent and house and a sign to every keeper, washing over your head and across nobody's door, every rail and tread drawn, and the camp walked with all of it in it, `campnear`; its people: the same ones at every look, nobody at a door that isn't built, the walkers on the paths, more round the fires after dark and nobody turning up there before your eyes, every line as approved, said, and true at the count it is said at, the harbor's talk too, a save from each count, `campfolk`; festivals on paper: 400 days hour by hour with crossings and reloads, every seventh from dawn to dawn, which towns at each stage of the mountain, the favours as `docs/festival-text.md` has them, and in every town and at each look of the camp the ring, the string over it, the camp's boards under it, stalls, strings, lost things and dash placed clear of everything, everybody still with room, the tour and every favour walked, the camera, and the triangles within what is planned, `festival`; the stalls' three games: each won by a careful player who acts as late as a person does and lost by one who does nothing, mashes or guesses, at 30, 60 and 144 frames a second, every shuffle
there is counted, and the lantern dash run through every town with the stalls in the way, its candle what that town's streets say, `games`; its prizes: one a game, seen nowhere and given out by nothing until there are stalls, old saves' looks as they were, `prizes`; the town as the game lays it, feet and furniture on the ground as it is drawn and the camera out of the houses at every door, upright phone or not, looking past your shoulder where a wall is close and never hunting, which towns can be walked and which the port screen offers, New Saltmarsh from a save with each count of its quests, `townplay`; its people: everybody on the ground as it is drawn with room round them, a day and a night of their walks at 30, 60 and 144 frames a second with you in the way, every line somebody's and said, whoever has come home at every port, the budget on foot with them in it, old saves, `townfolk`; the benches at the top: each view shows your ship with nothing in its way on both shapes of screen, the camera's way up and back never in a wall, a keepsake each that is real, hinted at and given once, Saltmarsh's findable after its mountain wakes, old saves, a town with no line of its own, New Saltmarsh's view at each look and its pin there once its bell hangs and not before, `benches`; Rowanmouth held to all four as the home ports are, at every share of its house, its two side piers and Sable's place on the third walked out and back) and the ridge walk (its baked data: one
line from summit to summit with no gaps, the Stairway to Heaven long, straight and
going down, the credits; and its level: the paving's steps, railings, tunnels, lanterns
and hops within the plan's limits, the cloud (what stands above it, how much of the path goes under, who is
lost in it), the climber from the beach to Pico Ruivo on foot, every step walked into at an angle, nowhere off the path you can't get out of, and its reward: the
report on Pico Ruivo, the barrete at the nest, and nothing showing before the report,
`ridge`) and grandfather's ship (the restoration's stages and saves, `restore`; her hull style bigger than any tier,
no stat differing between the two ships, the launch's words, old saves keeping their own boat, water under her all
the way down the ways, open water round the rock, her berth clear of every pier, `launch`) and the far sea on paper (the home sea unmoved with it built, the far sea against `tools/far-baseline.json`, the cairn's
island and the water to the harbour's quay, its zones on the CPU and in its shader, every far island laid out, climbed and to its flower, provisions'
sums, who may cross, how a voyage ends, names (kept by id, never one in use, changed only in port, shown escaped), his last cairn (on one island, on sand by every landing, walked to by the climber, its page kept, its words as approved), the far page inked and kept, the map
finished once every island you name is named, the save's record and the house's shares; Rowanmouth: its gate wide enough and clear water through it to three piers, Sable's race in over open water, every line of its board and theirs said and only when it should be, docking and walking there leaving the home sea's records alone, saves from before it; the two villages: the islands the rule gives, the way to each by water, their words, a wreck coming to one, an old save's name let go, `far`) and the far sea put together (Wren's calls at every bearing, his crew's lines once each, Grandma's far news as it happens and not before, all as `docs/far-sea-text.md` has it, `voyage`). One group at a time:
`node tools/check.mjs imports`.

Each group runs in a process of its own, several at a time (half the cores,
up to 6; `TIDEWAKE_CHECK_JOBS=2` for fewer when other sessions are checking
too). A group whose inputs haven't changed since it last passed, in any
worktree, isn't run again: its line says *unchanged since it passed*. So a
run after a small change takes seconds to a minute, and a cold run two to three
minutes (`--fresh` runs every group). The cache keeps what each group read
(`tools/check-runner.mjs`, in the git folder); a group can only read files
through `readFileSync`, `existsSync` and `readdirSync` from that module, or
`source` and `files` in `tools/checks/lib/source.mjs`, or the cache won't see them.

A group is a file, `tools/checks/<group>.mjs`, and adding the file adds the group.
Keep what only it needs in it: a change there runs that group alone, a change in
`tools/checks/lib/` every group that imports it, and a change to `check-runner.mjs`
all of them. The slowest (`layout`, `plans`, `climb`, `still`, `pieces`, `critters`,
`flowers`) are split into parts that run side by side: `part.mine()` says which
layouts are a part's own, and limits on a total go in `finish` (the head of
`check-runner.mjs`). `plans` lays out the world's islands from four sides for `still` too.

It can't see rendering or behaviour. For those, use the browser: the game
for behaviour, the gallery for looks, the jukebox for the score.

## Test, look, listen

Three project skills in `.claude/skills/` hold the recipes; load the one
that fits before you start:

- **`browser-test`**: behaviour in the running game, driven from the console
  with `tidewake.debug` (start the `tidewake` entry in `.claude/launch.json`).
  The preview origin may hold the user's real save: `debug.start()` backs it
  up, and **always finish with `debug.restoreSave()`**.
- **`gallery`**: how something looks, in `gallery.html`. After changing how
  something looks, take the contact sheet that covers it and read every cell.
- **`jukebox`**: how the score sounds, in `jukebox.html`. After changing a
  theme, an instrument or a level, run `jukebox.measure()` (cues within about
  2 dB of each other, no clipping) and say in the PR that nobody has listened.

## How the code is wired

`src/main.js` builds everything and hands it to one `Game` (`src/game.js`),
which the other systems hang off:

```
game.world  .streamer  .boat  .ocean  .env (sky)  .weather  .input  .audio  .fx
game.ui  .creator  .story  .ashore  .quests  .rival  .refits  .reports  .seaEvents  .rescue  .penPal  .rough  .paintYard  .fireworks  .eruption  .home  .crew  .restore  .launch  .honours  .yeti  .dive  .far  .debug
game.seaWorld  the world of the sea the boat is in (game.world, the home sea, is always the home sea)
game.state     everything that is saved (see below)
game.mode      title | sailing | crossing | docking | docked | landing | ashore | wrecking | wrecked
game.view      { scene, camera } being drawn: the sea, or the ashore level
game.events    emitter: dock, setSail, farDock, discover, haul, wreck, respawn, upgrade, cosmetic, paint, outfit, pickup, sighting, rogue, finale, restore, flower, chest, name, yeti
```

- **Systems react to events** (`src/events.js`) instead of patching game
  rules: quests, story and the rival all listen.
- **Writing is kept apart from logic**: `story-text.js`, `rival-text.js`.
  Sea events are rolled by `sea-events.js` from the rules in `sightings.js`;
  each one is an actor with `start`, `update`, `leave`, `stop` and `done`
  (`sea-life.js`, `sea-wonders.js`, `sea-castaway.js`, `sea-aurora.js`, `ghost-ship.js`). A kind with
  `sky: true` (the northern lights) has no place on the sea and is the one
  event kept when you step ashore. A kind with `rescue: true` (the castaway) has
  a quest of its own instead of a report: `castaways.js` holds its rules and the
  sandbar's phases (pure), `rescue.js` the passenger and the hand-in, and when it
  ends with somebody still on the sand a fishing boat has them. The pen pal has no actor:
  its answer is the director's next bottle once due (`applyPenPal` makes bottles likelier),
  `pen-pal-rules.js` the rules, `pen-pal.js` the card, the letter over the side and the meeting. The director also
  gives Sable their cue (`rival.spawn()`), so only one thing is out there.
  Past the edge (24.9) the same director runs in the far sea: it reads `this.world` (`game.seaWorld`), its `half` for the water's bands
  (`regionAt(z, half)`) and `this.out`. A kind whose story is the home sea's is `home` in `EVENTS` and stays there; a home board's circles count for
  nothing out there; news from out there is Port Haven's and has `day: null` until you are home (`newsHome` in `sightings.js`, for `reports.js`).
  The grandparents are never named.
- **The sea's foam**: `sea-foam.js` (pure) holds the rules (`foamState`, `foamLace`, `foamCover`, `foamBreak`: how much
  by the wind and by distance from a shore, and when a crest breaks along its length) and the same rules as GLSL (`FOAM_RULES_GLSL`, `FOAM_GLSL`),
  which `ocean.js` draws the sea with and `world.js` the surf. Foam moves only by offsets the game steps
  each frame (`ocean.setWind(x, z, strength, dt)` → `stepFoam`, and `moveFoam` as the camera goes): its
  frame turns slowly after the wind, round the camera. Nothing in the foam may read `uTime` or turn round
  the world's middle; the `foam` check holds it to that. The numbers are `SEA_FOAM` in `config.js`.
  Most of the sea has no foam, so `seaFoam` works each kind out only where it can show: ask `foamRag()` and `foamWarp()` for the shared noise
  (worked out the first time), and leave a pixel out only by a bound that couldn't have come to anything (`FOAM_MOST`, held by the check). What takes `dFdx`
  or `fwidth` must be worked out by a block of four pixels together or not at all (`ask`). The picture may not change: compare old and new by pixels.
- **The renderer** (Phase 25; 25.1 to 25.5 and 25.7 to 25.9 so far): `fx.js` is the door (`render(view, dt)`, `settle` for a single picture, `?fx=` and `?draw=`),
  `render/pipeline.js` the frame: the scene at the setting's share of the canvas (`draw`), what moved (`motion.js`, found from what was drawn: a new
  mover needs nothing), ink (`ink.js`), TAA (`taa.js`: High and Ultra), then bloom, grade and tone (`finish.js`); `cel-shadows.js` is the sun's shadow maps.
  What a thing in the scene has to know of the frame is `drawing` in `render/drawing.js`. **Something gone or elsewhere by the next frame** (a spark, rain, a
  flash) is wrapped in `quick(object)`, or TAA smears it; a mesh with `colorWrite: false` in `unseen(object)`; a shader that sets `gl_PointSize` by the
  canvas multiplies by `drawing.drawn`; what fades as it gets finer than a pixel goes by `drawing.fine`. The scene's alpha is TAA's: nothing else may use it.
  Points the page moves itself (`position.needsUpdate`) are followed; a vertex shader's own moving is not.
  `render/look.js` (pure) is the finish as numbers: the tone curve, `BLOOM` and `MOODS`, a row for each hour and weather (`moodOf`; `fx.js` says which, `finish.js` eases to it). Lit things come to
  about 1 and only lights pass 1.2, where bloom starts: something new that should glow has to be brighter than that. `finished` is the shader's sum on the CPU: change both.
  **The air** (25.4): `render/air-rules.js` (pure) is how thick the haze is by distance and height and what colour, `render/air.js` puts it in three's fog
  chunk (not on Low: `hasAir()`). A shader that includes three's fog chunks spreads `fogUniforms()` into its uniforms. `sky.js` gives its fog the hour's colours (`fog.air`); a fog
  without them (a dive's) is plain fog, and `fog.airK` takes it away by degrees. How far you can see is `near` and `far`, as ever. What the
  air doesn't reach (`fog: false`, a shader without the chunks) says why in `outOfAir` in `tools/render-kinds.json`.
  **Light from the sky** (25.5): `render/sky-light.js` draws the live sky into a small cube, a face a frame, and its nine numbers (`sky-rules.js`, pure) are the light
  in the shade, in place of `env.hemi` (hidden, but still where the brightness comes from: go on setting it). Something drawn with a light of its own goes through `fx.apart(name, draw)`, as the paint yard's preview does.
  **What things are made of**: a number a point, `aSurf`, set by `madeOf(geo, name, axis)` in `render/surface-geo.js`; none is `plain`, as things always looked. Before any merge: `evenSurfaces(parts)`.
  The table is `render/surfaces.js` (pure; a new surface goes at the end, and is painted in `surface-paint.js`), the shader `toon-light.js`, on every material `toonMaterial` makes. The light and its shade never see
  the bumps. The look is judged and wanted everywhere (2026-12-27); 25.6 is the sweep. **The ship** says by `boat/made-of.js` (a new colour given to `part()` there says what it is). **Islands and the shared props** (25.6b) say by their paint:
  `land-surfaces.js` (pure) is the table, a colour to a surface, and `landPart(geo, color, t)` in `props.js` is `part()` with it behind (`dress` for a shape painted already; `t.surf` and `t.along` where the paint says the wrong thing).
  `part()` itself says nothing. A new colour in a file that uses `landPart` goes in the table, and a ground's new paint in `groundKinds` (`seaGroundKinds` for the same island at sea, so that both are made of the same): the `render` check asks.
  Big faces of rock are `cliff` and black ground `ash`, not `stone` and `earth`; a clump of foliage is `grass`, not `leaf`, whose shine makes a balloon of it. What glows is `plain`. A file that says it of nothing has its reason in `plain` in `tools/render-kinds.json`: nothing is left over (25.10).
  **The towns** (25.6c) say by the slots of their palettes, in `town-made.js`: *Port towns* below.
  **The hand-built levels and the landmarks at sea** (25.6d) say it through `dress.js`: `dress(parts, MADE)` just before the merge, in place of `evenSurfaces`, where `MADE` is the place's table by its own colours
  (`paints({ stone: [C.rock], … })`, beside `C`: a new colour there goes in it), one name, or a rule for a ground (`groundMade`). A ground painted by a shader of its own is `drawn`. Big round foliage is `grass`, not `leaf`.
  People, creatures, the castaway, the slipway and dives (25.6a) say it by colour: `made('brass', '#c9973a')` (`made.js`) goes to `part` wherever a colour does (`making(part)` for a `part` that
  doesn't take them yet; `t.along` is the grain), and a plain colour says nothing: skin, hair, fur and most cloth. Under water, what `dive-water.js` paints itself (wood, rock, coral, masonry, sand) and ice stay plain.
  **Where things touch** (25.7): `render/contact.js` darkens corners and carries the sun's shadows their last half metre, in the middle of the scene's draw: after what is solid and toon, before
  ink hulls, lights, the sea and what is see-through (so a new material that glows has only to not be a toon one). `render/contact-rules.js` (pure) is its reach, its two tones (made from the light there is, never a colour) and how fine each setting looks.
  On foot `tightenShadows` (`cel-shadows.js`) draws the near shadow cascade close round you. Its cost: 0.5 ms at most on High.
  **The sea reflects** (25.8): `render/sea-mirror.js` (`MIRROR`, `MIRROR_GLSL`) is laid into `ocean.js` by `takeMirror`: the sky on Medium (the effect `mirror`), and on High and Ultra
  the ship and the land too, painted in thin flat slices from a small picture of the scene as seen from under the water, which `render/sea-picture.js` draws before each frame (`mirrored` pixels across). Never by what is on screen, and
  nothing in it may be picked for a whole slice at once: it blinked as you looked round. Three more things keep it still (25.8b): the ship's slices are laid round her and not in the world (`HERS`), the waves lean slices less the further off they are (`MIRROR.lean`), and the picture is softened by a true blur, never by mipmaps (it leaves out pixels that are no number: any blur spreads them into black blotches). What shouldn't be mirrored says `userData.unmirrored` (a direct child of a part of an island); see-through things straight in the scene, outlines and a ship's small parts never are. Nothing it mirrors passes 1.1.
  **The lens** (25.9), after TAA and before the finish: `render/lens-rules.js` (pure) says how much and when, `fx.js` `lens()` asks it each frame. **Motion blur** (`motion-blur.js`: High and Ultra,
  a switch in the pause menu, `settings.blur`; off where the system asks for less motion, `fx.calm`) is only at the helm, on a slide and on a run (`blurFor`: a new fast ride has to be named there); you and your ship stay
  sharp (`mover.yours`). On a frame that will smear, the alpha of TAA's picture is how far each pixel moved, so never put that picture on the screen as it is. **Shafts** (`light-shafts.js`, Ultra)
  come from the sky round a low sun, only past something that stands before it. **A soft background** (`soft-focus.js`) is asked for by the view, `view.soft = { at, from, whole, k }`: only the creator and a
  town's bench may, `softAt` in `tiers.js` says on which setting, and whoever sets it clears it.
  **When frames run slow** (25.10) High draws the scene smaller, a step at a time from 75% to 60% (`least` in `tiers.js`), and comes back slowly: `render/pace.js` (pure) is the rule, over the real time between frames, which only
  `main.js`'s loop hands it (`fx.keepPace`). `flags.draw` therefore changes as the game runs (`pipeline.drawAt`; it is no cut, and TAA keeps its picture): read it each frame, never once. A single picture and anything timed is at the setting's own size
  (`fx.atWhole()`, handed back when done; `bench`, `passes`, `views` and `settle` do). Low, Medium and Ultra never change, nor does a page with `?draw=`. `debug.pace({ ms })` pretends frames are slow.
  `?measure` (`measure.js`) times every setting on whatever device opens it and saves nothing (`keepNothing` in `save.js`); `python3 tools/serve.py --lan` lets a phone on the same network open it.
  `render/tiers.js` (pure) is the four quality settings (`tierOf(quality)`: effects, pixels, size drawn, whether the
  pause menu offers it); everything else in the game only asks `quality === 'low'`. `tidewake.debug.passes()` says what each part of the view costs and
  `views()` times ten fixed ones (`debug-render.js`); `foot()` counts a frame on foot in every walked town by part (`debug-foot.js`: the same numbers every time); the gallery's sheet `render` is one of everything in every light. The `render` check keeps
  `tools/render-kinds.json`: a new kind of material, file with shaders of its own or file that colours shapes by hand goes in it.
- **Things drawn as one** (27.3, 27.4): `joined.js` makes one skinned mesh of many rigid parts (`new Joined(root, parts, material, ink?, skeleton?)`): one bone a part, points in their own part's space; the parts' own nodes go on moving as ever. An explorer's
  body is two of them (`RIGID` in `explorer.js`; `hem` and `tail` bend and stay meshes). Your ship's fittings are three while a town borrows her (`boat.moor(true)` in `towns.lend`, `moor(false)` as it gives her back; `boat/moored.js`):
  the parts themselves are then in no layer, so **whatever changes a ship's look ends in `this.remoor()`**. The order of parts matters: one run is drawn, from the first in sight to the last, so what is often hidden or out of sight goes at an end.
  Materials must know of the bones: `toonMaterial(…, JOINS)`, `joinedInk`; in shaders it is `ONE_BONE` (`render/drawing.js`, `motion.js`, `toon-light.js`). Bones are sent before the picture is begun (`initTexture`): in the middle of it they cost more than the draws saved.
  A skeleton of your own takes that from `Bones`, its mesh's `onBeforeRender` being `drawnBy` (the townsfolk's). The Redwing is moored by `towns.lend` too. See-through things are drawn in the order of the middles of their bounding balls: a new ball may be wider, but keeps its middle (the smoke's, `sea-town.js`).
- **Shadows on the sea**: `sea-shadow.js` (pure) reads the sun's shadow maps that `fx.js` draws for the land
  (`castFrom`, `stepCast`), and hands the water one hard-edged band: `castShade(world)` in `ocean.js`, joined to the
  clouds' shadows by `max`, so nothing is darkened twice, and `castTint(world)` for what lies on the water in a layer of
  its own (the surf, the pale ring, the wake). A new layer of that sort goes through `takeCast(material)`, and asks before
  any `discard`. Low has no shadow maps, so none of it is compiled.
- **The score**: `music-cues.js` says which cue the game wants
  (`cueFor`, from `game.musicNow()`), `music/score.js` turns the cue into bars of notes,
  `audio/music.js` writes them onto the audio clock and
  `audio/instruments.js` plays them. The game never plays a note itself.
  An island's cue is named after its biome, a landmark's after the landmark
  (`music/island-themes.js` says how): a landmark that becomes walkable only
  needs a cue with its name, and `layers` with `from: 1 | 2 | 3` for the
  beach, the way up and the top. A boulder run plays `run`, or the cue its
  level names (`run.cue`: the avalanche's); its sounds and stings go by its
  chaser (`VOICE` in `ashore/run-play.js`).
- **The mountain behind Saltmarsh** (Phase 13): `eruption-rules.js` says what is fair (the trips, volleys
  with a way out, what a hit costs) and `eruption.js` is the game's side (the omens, the call, the end);
  `eruption-run.js` runs the three trips, `eruption-fire.js` the fireballs and `eruption-folk.js` the townsfolk on the shore. Afterwards
  `world.applyEruption()` swaps the two islands (Old Saltmarsh burning, the port a camp on Saffron Reach)
  and `movePort()` carries a save's port-keyed state across; anything placed by the ports as first laid
  out reads `world.firstPorts`.
  Afterwards (13.3a) the refugees' five quests are `REFUGEE_QUESTS` in `eruption-rules.js` (`refugeeOffer` says
  what New Saltmarsh's board shows; `state.eruption.quests` counts them) and `eruption-quests.js` is the game's
  side (`game.eruption.refugees`: the card, the crates afloat, handing in). The quest under way is an ordinary
  quest in `state.quests.active` marked `refugee: <id>`, as the old crew's are marked `crew`: no slot, no giving
  up. The four that fetch something from Old Saltmarsh name a `spot`, and wait until that island can be landed
  on. New Saltmarsh is not a port town of Phase 14: `camp-layout.js` (pure) lays out its four looks from the
  coast (`layoutCamp(I, stage)`; the stage is `townStage(quests)` in `eruption-rules.js`), `sea-camp.js` draws them, and `world.growTown(stage)`
  with `streamer.rebuild` shows the next.
  On foot (26.1, 26.3) it is `buildCampLevel(I, { stage, ground })` in `ashore/camp-level.js` (pure), a level with what `buildTownLevel` gives, walked by `towns.js` as any town, at the look the sea has drawn (`CAMP_BUTTON` in `towns.js` takes it off the port screen).
  Its people (26.4) are `camp-people.js` (pure), in `PEOPLE` as any town's: the same ones at every look, `looks` giving a place from a look on, `seat: [fire, n]` a log to sit on (`walkCamp`'s `seats`) and `eve` where they are after dark. **Lines go by how many
  refugees' quests are done, places by the look**: `KEEPERS`, `FOLK` and `AFTER.talk` (`from`, `until`) are tables by count, and a new line has to be true from its count on (`campfolk` asks). The words are approved in `docs/new-saltmarsh-text.md`: a line is changed in both.
  Whoever sits has a collider (`bodiesOf`); nobody is moved while you could see where they are or where they are going.
  `layoutCamp` also gives its trodden `paths` (`CAMP.paths`, by `[s, d]`: the same at every look, so a path has to be clear of what stands there at all four) and `places` (`campPlaces`). Whatever `sea-camp.js` draws
  that you could walk into has its collider in `standing` there: change both.
  Its look (26.2): `sea-camp.js` builds that level itself and draws from it (the paths, the steps, the scaffolding's stair and rails: `railRuns`, `stairRuns`), so what you see is what holds you. Up close `camp-near.js` (pure) says
  what stands where at each look (`nearCamp`; the things themselves are `camp-things.js`) and counts it (`CAMP_NEAR`), and `ashore/camp-art.js` draws it: `buildCampNear({ level, sea, low, parcel })`, as `buildTownNear`, `sea` being what `buildCamp` gave.
  Anything new goes through `nearCamp`'s `free`; a camp that costs more from the sea, in triangles or draws, has its new numbers put in `CAMP_SEA` (`tools/checks/lib/towns.mjs`).
  `world.js` keeps the layout half (everything above its `rendering` line) free of three.js at run time,
  because `tools/check.mjs` loads that half in Node to build the real world (`realWorld()`).
- **Island shapes** (Phase 11): `island-forms.js` says where an island's coast runs and how high
  its ground is. A plain island has no `I.form`; a shaped one (`SHAPED`, by name) has a signed
  distance, a traced coast (`I.coasts`) and named spots. Crescents, atolls, hooks and kidneys
  are one carving code (`SHAPES`: water cut from the plain island); coves use the bay Archway
  Isle has; the rest have outlines of their own (`OUTLINES`). `assignForms` gives every island
  its form: ports, landmarks and craters stay round, `SHAPED` names a few, the rest go by seed
  so neighbours differ. Saffron Reach is a long island, so Phase 13's town is placed from its
  coast. Anything that needs the shore asks `formSdf`, `nearShore`, `sheltered` or `coastPoint`, not `I.r * edgeFactor(...)`, which is only a plain
  island's coast. Shaping an island must draw nothing from the world's `rng()`.
- **Port towns** (Phase 14): `town-styles.js` says which port has which style and feature, and holds
  each style's kit as data (templates as lists of parts, palettes, rows, lights); `town-layout.js`
  stands a town on its island (`layoutTown(I)`: the quay, streets, square, lots, held ground, and the
  `exclusions` the island's trees keep out of); `town-shapes.js` turns that into a few batches of
  triangles and counts them; `sea-town.js` draws them, lights the panes one at a time after dusk and
  runs what moves. The home kit is in `town-styles.js`, the northern in `town-north.js`, the southern in `town-south.js`, the eastern (the far sea's, 24.6a: three looks of the same buildings,
  one a palette, by `templatesFor`; paper screens for windows; no writing anywhere) in `town-east.js`: Rowanmouth's (vermilion; its gate and house are `town-east-hill.js`), Warmwell's (snow) and Lionhead's (red tile; the hot springs and the pagoda are `town-east-villages.js`; a template's `steam` is puffs in the smoke's draw; `wide` in a `PORTS` entry keeps a small town's rows short),
  the features off the square in `town-features.js`, what kits share in `town-bits.js`. A feature stands on the site
  `FEATURE_SITES` gives it (the `line` makes the main street a stair hung with lanterns; the `ridge` stands five mills along one contour); that stair is laid step by step by `town-stair.js` (`stairOf(P, ground)`: what is drawn, what you walk on and where its
  lanterns' posts stand all ask it; the street's flight lies on the hill and is walked as paving, the one with a `top` is built up and solid); a lot's `footing` says whether it stands on the ground, at the water's edge or
  on piles. A kit that draws its own lighthouse hands its lamp to `buildPort` (`T.light`).
  A port with `sea: 'far'` is the far sea's: `portsOf(sea)` gives a sea's own, and anything that means the nine at home asks it or `world.ports`, never `PORTS` whole.
  A port has a town when `PORTS[name].ready`; the rest keep `buildPort`'s huts.
  What a town is made of (25.6c): `town-made.js` (pure) says it for every slot of every palette and every colour a part names outright (`SLOTS`, `BY_LOOK`, `HEXES`, `GROUND`; the `towns` and `townnear`
  checks fail on one it doesn't know), `town-shapes.js` and the near kit lay it with their triangles (`surf`, and `turn`: how the house is turned, so that its courses run along its walls), and
  `town-material.js` draws it (`townGeometry`, `townMaterial()`; on Low, or with no surfaces, that is the props' own material, or pieces that touch are drawn in another order). What glows stays plain.
  Walls and roofs are made of what is dull (`roof`, `boards`, `thatch`, `plaster`, `masonry`): with a shine a big flat side flashes whole. A street up close is `drawn`: `ashore/town-ground.js` paints it, and it only takes the rain.
  Laying out a town must draw nothing from the world's `rng()`. Things that live on islands get
  `update(time, night, boat, env)`: `env` is the hour, the wind and how far weather dims a lamp.
  Up close (22.3): `town-near.js` (pure) is each style's near kit (`NEAR_KITS`: `home`, `northern` in `town-near-north.js`, `southern` in `town-near-south.js` and `eastern` in `town-near-east.js` (the far sea's; no writing on it either: a sign is the thing itself), each told as its differences by `over`, with `looks` by palette) laid on a
  town level (`nearTown(level)`: door frames, sills, signs, goods, benches, kerbs, washing), its triangles
  (`meshNear`) and `NEAR_BUDGET`; `ashore/town-art.js` draws it with the town's ground textured
  (`buildTownNear({ level, sea, low })`, `ashore/town-ground.js`) and hands back the furniture's colliders
  (`solids`), which the level hasn't, and the level to walk with them in it (`level`: `walkNear`). It is one batch with the town's own small things (27.4: `together`, them first, because the parcel and the pagoda's storeys are
  cut off the end), and the sea's own draw of those is left out by its layer (`leaveOut`), never by `visible`, which is the streamer's. Anything new standing in a street goes through `nearTown`'s `free`.
  In a far town, with no feature to climb, the way up is a bench beside the town's own path (at Rowanmouth short of the house's terrace, whatever has been paid for it) (`pathWay` in `ashore/town-ways.js`).
  Rowanmouth is walked in the game; Warmwell and Lionhead so far only in the gallery (`show=street&port=Warmwell`) and by the `townnear` check.
- **Walking a town** (Phase 22: all nine towns at home, Saltmarsh Harbor until its mountain wakes; 24.6b: Rowanmouth): *Step ashore* on the port screen
  (`towns.js`, `game.towns`; `WALKABLE` says which ports) walks the town as an ashore level: `ashore/town.js`
  builds `buildTownLevel(I, { ground, paved, layout })` (`ashore/town-level.js`) on the ground as the sea draws it (`drawnHeight` in `island-forms.js`,
  `laidTop` in `town-shapes.js`), draws the way up and the near kit, and lends the level the sea's
  own islands and boat (moved under it, given back on leaving) and the ocean's shore map, so nothing is built twice.
  `ashore/town-play.js` (`ashore.town`) is the places' rings, signs and prompts; a place opens its pane of the
  port screen (`towns.openPlace`, `#portScreen.town`), and the way aboard at the pier is the level's `exit`
  (`ashore.aboard()`: docked again). While walking, `game.inPort` is true (save as docked, music as docked),
  and the town keeps still while a pane is open (`towns.held`). The town is one of the sea the boat is in (`game.seaWorld`), and **nothing about walking it goes by a port's bare name or
  number**: its record is `state.towns[townKey(I)]` (`town-record.js`: a home port's name, a far port's `far:<id>`), and whether Sable is there `towns.sableIn(I)`. Something built in the town while you
  walk it goes through `towns.relay(change, look)` (what the sea has built is lent to the walk: the town is given back and laid again under a dark screen, you where you stood) and `towns.show(look)` looks at it over the roofs. `level.streets` has the camera keep out of the houses (`STREET` in
  `ashore/camera.js`; `level.screens` is what juts out over your head, in its way but not in yours). The words are `town-text.js`; the debug is
  `debug-town.js` (`tidewake.debug.town(port?, at?)`).
  Brightwater's bull ring is walked into (`RING` in `town-features.js`; `arenaOf` in `town-bits.js` is its shape for what is drawn and what you walk on alike; `level.way.ring`, its sand and its gate). A feature whose front door is walked to
  gives an `approach` (`bend`, `foot`, `stair`, `w`, `landing`): the path bends to its foot, and a stair climbs along its terrace from there. The matador and the bull have a `body` in `PEOPLE` (`bodiesOf` puts them in `level.movers`): they are the only two you can't walk through.
  Its people (22.4): `town-people.js` (pure) is who and where (`PEOPLE` by town: keepers' looks, townsfolk with a place or a
  walk in the town's own `[s, d]`; `guestsAt` for Grandma, Sable, his crew and the castaways, by where they live, at the town's `spots` for them where it has any;
  `placePeople(level, port, guests)` on the level as walked, `validatePeople`, `FIGURE` and `peopleCost`), `ashore/town-crowd.js` (pure)
  how they move (`Crowd`: each person's `now`; no colliders, they go round you), `town-lines.js` (pure) which line
  (`lineOf`), `town-record.js` (pure) the save's `state.towns` and its keys (`townKey`), `ashore/town-folk-art.js` the look (one skinned mesh, its ink
  and the soft quads: 3 draws however many; the shapes are `pieces(q)` in `eruption-folk-art.js`, where `q = 1` is the eruption's and must stay as it is)
  and `ashore/town-people-play.js` (`ashore.town.people`) the game's side. Lines go on the hail banner (`ui.hail(…, { town: true })`).
  What the harbor is saying comes from `towns.harborTalk(I)`, for the board and the townsfolk alike: new harbor talk goes there (`said`, where the street needs the title too).
  The bench at the top (22.6) is data a town: `TOPS` in `town-tops.js` (pure: how the view is framed, the keepsake as a wardrobe `piece` or a `paint`, its
  cloth) and its card in `KEEPSAKES` (`town-text.js`); a town with neither has a plain view and no keepsake. `sitOut` says what is wrong with a view.
  `ashore/town-bench.js` (`ashore.town.bench`) is the game's side (*Sit*, the record `state.towns[townKey(I)].top`, kept only where something waits, `topWaits`, the card; Old Saltmarsh's
  `level.leftBehind`), `explorer-sit.js` the pose (`ctx.sit`), `camera.js` `sit()` the lift to the view. The pieces are `outfit-town.js` (source `'town'` in
  `cosmetics.js`; a far town's is `secret` as well, so that a locked one doesn't name the port), and Lanternfall's lantern is a part of the ship, `masthead` (`boat/mast-lantern.js`). The way up is drawn by `town-near-way.js` in the near kit's
  batch, so `NEAR_BUDGET` counts it: what 27.4 raised it by is a festival's (28), so anything else new in a street needs a trim. With a wall close behind you the camera looks past your shoulder
  (`pastShoulder` in `camera.js`), or over your head on an upright phone. On foot the cues are `haven-walk` and `harbour-walk`, a layer more near the top (`climbOf`).
- **Festivals** (Phase 28; only 28.1 and 28.4a, on paper, and 28.5, its score: nothing in the game reads these yet): `festival-rules.js` (pure) is when (`festivalOn(day, dayT)`: the day it *began* on, so after midnight it is still that one:
  never ask `day % 7`; `festivalAt(port, …)`), who asks for what (`FAVOURS`, people by their ids in `PEOPLE`) and the record's shape (`blankFest`, `normalizeFest`; `town-record.js` doesn't keep it yet). `festival-lay.js` (pure) is where it all stands:
  `layFestival(L, port, cords)` on the level as walked, `cords` the near kit's, by the level alone and with no dice; `walkFestival` puts the stalls and the poles of the string over the dance (`over`) among its colliders; `dark` is the washing cord taken in for that string; `floor` the camp's boards (a level deck: whoever dances there stands at `floor.top`, not on the ground); the numbers are `LAY`, the look for counting `FESTIVAL_PARTS`.
  Somebody moved in `PEOPLE`, or a piece added to a near kit, may move a town's festival: the `festival` check says if it no longer fits. What each town showed is *28.1 as built* in `docs/feature-plan.md`.
  `festival-games.js` (pure) is the stalls' games (28.4a): `RingToss`, `ThreeCups(rand)`, `LanternDash(F.dash, candleIn(port, look))`, each run by `update(dt, input)`, which hands back the sounds to play, and drawn from its own state; `over` is `{ won, n, time }`.
  They know of no fee, prize or record. Each has a test player (`tossPlayer`, `cupsPlayer`, `dashPlayer`). A town's candle is a number in `FESTIVAL.dash.candle`: after a change to a town's streets the `games` check says what to put. What 28.4b does with them is *28.4a as built*.
  Its score (28.5; nothing asks for it yet) is the cue `festival` (theme `quayside`), before the walking cues in `RULES`: the director's `s.town.fest = { dark, ring, was }`, a layer more within each of `MUSIC.ringLevels` metres of the dance after dark and
  the first alone by day, by `festivalLevel` in `music-cues.js`. Its sounds are `audio/festival.js` (`FESTIVAL_SOUNDS`), tried in the jukebox; which is for what is *28.5 as built*. The score's drum letter `c` is hands clapping.
  Its prizes' looks (28.4c) are `outfit-festival.js`: `hat:crown`, `extra:mask`, `extra:garland` (source `'festival'`). Nothing gives one out or lists one while `PRIZES_OUT` in `cosmetics.js` is false; the stalls turn it on.
- **Trees at sea** (27.2): what grows on an island (trees, bushes, flowers, stones) is one `Plants` (`plants.js`), which three.js has make its lists anew before each picture: what is in view, or throws a shadow into it, near ones
  as they are, the far ones of every kind in one mesh. Where it all stands is `plant-lay.js` (pure, the island's own dice: a draw put in or left out moves every tree in the world), which is drawn and in which shape `plant-rules.js` (pure: `PLANTS`, a row a kind; `TALL`, when a
  tree turns light and back). A tree's shape is a list of parts in `plant-shapes.js` (pure; `treeParts(kind, light)`): both shapes are written in the same lines, and the props are built from the full ones. A new plant needs a row in `PLANTS`; a big one a light shape.
  Its instances are another list from frame to frame and none of them moves: `userData.still` says so to `render/motion.js`. Levels ashore draw their trees themselves.
- **Fireworks**: `fireworks/shells.js` says what a shell is (points, as numbers), `fireworks/sky.js`
  draws every spark as one GPU point and lights the sea under a burst, and `fireworks.js` is the
  game's side: the hold, F and G, the grand finale, Sable's answer, a port's cheer.
  `game.fireworks.finale({ free: true, from })` runs one from code without spending the player's.
- **Honours** (Phase 21): `honours-rules.js` (pure) is the list, each honour a rule over the save
  (`{ id, group, when(d, W), count?, hidden?, secret?, waits?, proof }`; `W` is `honourFacts(world, sites)`, `sites` being `game.dive.sites`), what is
  earned (`look`), the page's rows (`listed`), the rewards and when a banner may show (`canShow`); the words are
  `honours-text.js`. `honours.js` is the game's side (`game.honours`, its facts `game.honours.facts`): it only
  listens to events and looks the save over, never the other way round, and the record (`state.honours`: `got`,
  `noted`, `fresh` for the journal's dot, `caught` for an old save's count) is read by no other system. The page
  is `ui/honours.js`. **A feature brings its honours**: a new honour is an entry in its group's list in `honours-rules.js`
  (`SEA`, `STORY`, … `DIVES`, `PORT`) with a `proof`, its name and line in `HONOUR_TEXT`, and its id added to `tools/honours-ids.json` for good (ids never change or go). One that
  waits for a phase not built yet has `waits`; the phase that builds it drops it. A save that loads with one it
  has already earned gets it quietly, counted in the one banner.
- **Grandfather's ship** (Phase 10): `restore.js` is the six stages at the slipway, `launch.js` what comes
  after (the launch, the sail with Grandma, switching ships); the rules and the save's record are
  `restore-rules.js`, the words `restore-text.js`. His ship is a hull *style*, not a tier (`HIS` in
  `boat/parts.js`, built by `boat/his-ship.js`): `boat.setShip('his' | 'own')` picks the look and
  `boat.style` is the index into `HULL_STYLE`, `SIZE_SCALE` and the figurehead mounts; stats still come
  only from `applyUpgrades`. Each ship has its own livery (`paintYard.livery`). She is never named.
- **Characters**: everybody (you, Sable, Grandma, the old crew) is an `Explorer` (`explorer.js`) dressed by `outfits.js`,
  with the head in `outfit-head.js`, `outfit-face.js`, `outfit-hair.js` and `outfit-hats.js`. What keeps things from clipping:
  a new hat needs an entry in `FITS` (`pressHair` presses the hair inside it), a peak is `peak`; what lies on the clothes is placed by
  their surface, a `Cloth` (`outfit-cloth.js`: `sheet`, `shell`, `band`, `cord`, `collar`, `stud`, `pin`, `hang`), never by a number. `wornRadius` in `outfits.js`
  is the outside of the clothes: something thick laid on a garment's front goes in it too, or what is worn over that sinks in. `taut(W)` is the surface for what is pulled
  tight, `mantle(W)` (`outfit-worn.js`, with the neckwear and bags) for what hangs from the shoulders, with `capeSleeves` over the arms. A detail thinner than the ink line is `flat`, a small thing `thin`; what
  hangs below the hips (under `HEM_Y`) goes on the `hem` bone, and `explorer-cloth.js` bends it with the thighs. A scarf's tail is one piece on the `tail` bone, straight along +z (`tailStrip`), which `TailCloth` there curves: no joint in it. After a change: sheets `collars`, `pendants`, `cloaks`, `tails`, `straps`, `hems`.
- **`UI`, `Boat` and `SoundSystem` are each one class split over several
  files.** The core is `src/ui.js` / `src/boat.js` / `src/audio.js`; the rest
  is mixed in from `src/ui/`, `src/boat/` and `src/audio/` (see the header of
  each core file for the map). Methods are
  called as `this.method()` wherever they live, so grep the method name to
  find it. New methods go in the part file that fits.
- **The pressed-flower book** (15.2): `ashore/flowers.js` (pure) says which flower grows on an island
  (`flowerOf(I)`: by landmark, Moon Island's moonflower, a russet island's ember, then biome; none on ports, the ridge walk or
  Tumbledown) and where on a generated level (`placeFlower`, called by `layoutLevel` after the critters
  with dice of its own: `L.flower`); a landmark's layout gives its own (`flower: { x, y, z, after, way }`).
  Ashore, `ashore/flower-play.js` (`Picking`) offers it and plays the pick (`explorer-pick.js`); the record
  is `state.home.flowers` (`picked` in your hat band, `pressed` in the book), pressed by `home.js` at Port
  Haven. The book's page, the porch card and the chart's mark are `ui/book.js`, its pictures
  `ui/flower-pictures.js`, the words `FLOWER_TEXT` in `home-text.js`.
- **Crabs and gulls** (4.12): `ashore/critters.js` says where a generated island's go (`placeCritters`,
  called last by `layoutLevel` with dice of its own, so islands are laid out as they were) and what
  they do (`Critters`, run by `ashore.js` and by the test climber alike); `ashore/critter-art.js`
  draws them. A bump is `ctl.knock()` and nothing more. One may only be placed where `clearGround`
  says a bump is safe; anything new that can hurt underfoot has to be added there.
- **Ladders** (17.1; the pattern for boulders and vines): a level lists `level.ladders` and nothing more.
  `ashore/ladders.js` is the rules (`Ladders.update` runs before the controller each frame and, while you
  hold on, moves it in the controller's place, leaving `ctl.ladder` for the camera and the pose; `validateLadders`
  holds a level's to `ASHORE.design`), `ashore/ladder-art.js` the look, `explorer-ladder.js` the pose. A ladder
  has no collider. The test level (`ashore/moves-layout.js`, `moves.js`; `tidewake.debug.moves()`) has every
  move of Phase 17 in a row; a level with ladders goes in the `ladders` check's list.
- **Boulders** (17.2): a level lists `level.boulders` (a groove, where the boulder starts, its seat at the
  groove's end, and `serves`, the place it lets you reach; `edge` makes it a bridge: pushed that far it goes
  on down into the gap by itself). `ashore/boulders.js` is the rules: `Boulders.update` runs before the
  ladders and the controller each frame, moves the boulders, and hands back the stick to give the controller
  (`ev.input`: held to the groove while you lean and push), leaving `ctl.push` for the camera and the pose.
  A boulder is a moving collider: `level.movers`, a short list `collide.js` checks beside its grid, so one
  `Boulders` per level at a time. `validateBoulders` holds a level's to `ASHORE.design` and proves each is a
  puzzle with the real controller (`reaches`). `ashore/boulder-art.js` is the look, `explorer-push.js` the
  pose. A level with boulders goes in the `boulders` check's list, and gets no race (Sable can't push).
- **Vines** (17.3): a level lists `level.vines` (where each hangs, its length and knot, the plane it swings
  in, `from` and `to`, and `next` in a chain). `ashore/vines.js` is the rules: `Vines.update` runs before the
  ladders and the controller each frame and, while you hang, moves the controller in its place, leaving
  `ctl.vine` for the camera (side-on, and until you land) and the pose. It also turns the stick for you after
  you let go (`steer`), because the camera has come round. The same file holds what makes a vine fair
  (`vineFlight`, `vineWindows`, `validateVines`: by the real controller, a moment of `design.vineWindow` to let
  go in every swing, every miss into water or onto your feet; a vine with `pump: true` is the other way about:
  a plain swing must fall short and leaning on the stick must get you across within `design.vinePump` swings). `ashore/vine-art.js` is the look,
  `explorer-vine.js` the pose. A level draws what a vine hangs from. A level with vines goes in the `vines`
  check's list.
- **Swimming up a waterfall** (18.5f): a level lists `level.swims` (the foot of each fall, its height, which way it faces) and nothing more. `ashore/swim.js` (pure) is the rules:
  `Swims.update` runs before the controller each frame and, while you swim, carries it in its place, leaving `ctl.swim` for the camera and the pose (`explorer-swim.js`); the surges are the fall's own
  clock (`ASHORE.swim.surge`), so the look (`ashore/swim-art.js`) draws them where the rules have them. `validateSwims` holds a level's to `ASHORE.design`. Its sounds are in `audio/ashore.js`.
  A level with one goes in the `swim` check's list, and gets no race (Sable can't swim up).
- **Caves** (18.5f): a hill is one height at each spot, so a cave is kept beside it (`L.caves`, made by `makeCave` in `ashore/caves.js`, pure): a line with a width, a floor, a roof. **The ground then has two heights
  there**: `groundAt(x, z, y)` gives the cave's floor to whoever is under its roof and the hill's top to anyone who gives no height, so whatever asks for the ground under something that may be in a cave passes its `y`. Laid by
  `plans/coast-caves.js` (`caveThrough`: a Sinkhole's way in; `caveBehind`: a hollow behind a waterfall), drawn by `ashore/cave-art.js`. The walls you bump into are unseen and stand inside the rock as drawn, so the camera asks
  `level.lining(x, y, z)` (is that in the drawn rock?) as well as the colliders. `level.roof(x, y, z)` says what is under a roof: no rain (`weather.roof`) or snow falls there, and your lantern is lit by day. A walk through a cave
  has a height (`w.y`): what is placed by the walks on the open ground leaves it out.
- **The boulder run** (17.4): a level lists `level.run` (a path, the idol, the gate, obstacles and coins in
  `s` along and `u` across) and nothing more. `ashore/run.js` is the rules: while a run is on,
  `BoulderRun.update` moves the controller in the controller's place (on rails, like an ice slide), leaving
  `ctl.run` for the camera and the pose. A run may be of another kind (19.1): `tune` (numbers over `ASHORE.chase`),
  `mouth` in place of the idol, `plunge` (ridden as an ice slide first), `chaser`; see the head of `run.js`.
  `ashore/run-check.js` holds `validateRun` (a level's run to `ASHORE.chase`, or its `tune`; `ASHORE.run` is the
  running speed) and `runPilot`, the test runner. `ashore/run-play.js` is the game's side (`Running`: sounds,
  coins, the record `state.ashore[id].run`), `ashore/run-art.js` the look, `explorer-run.js` the pose. The test
  gully (`ashore/gully-layout.js`, `gully.js`; `tidewake.debug.run()`, and `run('ice')` for the ice gully, with a
  mouth, a plunge and an avalanche) has one of everything; a level with a
  run goes in the `run` check's list, and gets no race.
  A run whose `chaser` is `'avalanche'` (19.3) is drawn in ice: `ashore/ice-kit.js` is what stands in the way by
  its `look` (`drift`, `column`, `arch`, `icicles`, `serac`, `pillar`, `horn`) and each one under snow,
  `ashore/avalanche-art.js` the avalanche in the boulder's place (pooled, casting no shadow: `userData.noCast`), and
  `explorer-run.js` poses the slide whole (`sledding(ctl.run)`; `runLean` is how far `ashore.js` turns the figure,
  which for a slide is only on the plunge). A new look for an obstacle in ice goes in the kit, with its buried look.
  A run's puffs, the sound of a fall in a gap and the fade when you are caught go by its chaser too (`VOICE`: snow and a
  white fade for the avalanche), and so do the words (`LINES.runBuried`, `runOutHorns`). Out ahead of an avalanche
  you are white with powder and shake it off (`dustWith`, and `running.shake` for the pose).
  **Frostspire's avalanche** (19.5): the level hands `run` with `back` (where you dig out when caught: the summit) and
  `rearm` (climb back above it and the run is ready again), and `keepsake` (the parka, as Tumbledown's `idol`). Its
  `slide` has no mouth and ends at the fall's foot (`slide.end`): going off the top is the run (`runOffTop` in
  `run.js`, asked by `slide.js` through `running.offTop`), touching the fall lower down a plain ride. The cornice on
  the rim (`frostspire-art.js`) goes by the run's state (`chase` in `level.update`).
  Until you stand on the summit the run is snowed in (`run.shut`; `runSnow` in `run.js` says how it lies: `shut`, `open` or `over`;
  `Running.settle` moves the snow by the level's `snowIn(k, lies)`): the ground you see and walk on is `level.groundAt`, which changes,
  and the trough with no snow in it `run.ground`; what stands in it is in `level.colliders` only while it shows. The coins count only while it is open. The camera eases from the
  slide's into the run's over `HAND_OVER` after a plunge (`ashore/camera.js`). `runMusic` is the run's moment
  for the score.
- **Tumbledown Key** (17.5): the island the world's dice called Shell Islet (`TUMBLEDOWN.was`; `world.js`
  renames it with no dice) has a hand-built level, picked by name in `ashore.js` like the ridge walk's but
  meant to be found: `ashore/tumbledown-layout.js` (pure) lists its ladders, boulder, vines and run,
  `tumbledown.js` builds it, `tumbledown-art.js` draws it, and `tumbledown-ground.js` is the texture of its
  sand, ground and masonry and its moving water (shaders over the vertex colours). The level asks for its own cue (`level.cue`),
  gives the idol (`level.idol`, a pendant, by `run-play.js`) and offers a way back down (`level.fallBack`).
  At sea `sea-tumbledown.js` and on the chart `ui/landmarks.js` (`I.mark`) show where the great stone is,
  from the run's record (`run.done`, and `run.all` for every coin in one run).
- **Old Saltmarsh** (13.3b): after `world.applyEruption()` the old island has a hand-built level, picked by
  name in `ashore.js` (`NAMES.old`) like Tumbledown Key's, and so out of `planFor`, `PLANS`, `RELEVELED` and
  the level baseline (its record keeps `lv: 0`). `ashore/saltmarsh-layout.js` (pure) lays the town's four
  terraces, the stream of lava down them, the route and `questSpots` (`SALTMARSH_SPOTS`: `seeds`, `charts`,
  `tools`, `bell`, each further up than the last); `saltmarsh.js` builds it and `saltmarsh-art.js` draws it.
  The refugees' quests 2 to 5 are ordinary retrieve quests with `spot`: `ashore.js` puts such a quest's item
  at `level.questSpots[q.spot]`, and any other at the vault. Its lava is `level.pools` with straight sides
  (`{ x0, z0, x1, z1, y, floor }`: `hazards.js`). It is landed on with the tempered chain; below it
  `refits.cantLand` says `AFTER.tooHot`. Ordinary retrieve quests, a refit's fitting and Sable's rematch skip
  an `ashen` island. Sable's lines about it are `AFTERMATH` in `rival-text.js`.
- **The Yeti** (Phase 20): the island the world's dice called Lark Rest (`YETI.was`; `world.js` renames it with no dice and gives it `I.yeti`)
  has a hand-built level, picked by name in `ashore.js` like Tumbledown Key's. `ashore/yeti-layout.js` (pure) lays out the climb
  (`buildYetiLayout`: the island turned half round so the plateau sits at the level's middle; `YETI_COAST` is its coast as the
  level is laid on it, checked against `formSdf`; `validateYeti` holds it to `ASHORE.design`) and the plateau
  (`level.yeti`: the stakes, the knots and where you kneel at them, the ropes as lines with heights, the rocks, the lantern;
  `ropeBoxes` is a taut rope as the controller meets it), `ashore/yeti-rules.js` (pure) is the fight (`YetiFight`: call
  `update(dt, ctl, input)` before the controller and give the controller `ev.input`; it keeps `level.movers` to the taut
  ropes; `shotsFor`, `knockDir` and the rest say what is fair) and `ashore/yeti-pilot.js` the test runner (`yetiPilot`).
  `ashore/yeti.js` builds the level and hands the fight to `ashore.js` as `level.fight` (`update` before the controller, the
  *"Untie"* prompt, and `pose` for the explorer). The look (20.3): `ashore/yeti-art.js` is him (a skeleton posed by hand:
  `buildYeti().update(dt, t, act)`, `act.pose` sit | scoop | throw | roll | roar | stand | wave | lope, and the net),
  `ashore/yeti-ropes.js` the stakes, knots and ropes (taut, whipping back, slack), `ashore/yeti-snow.js` what he throws
  and the snow on the screen; `yeti.js` says which pose the fight wants (`level.art`; `art.act` holds one, for the
  gallery). The explorer's poses are `explorer-yeti.js` (`ctx.yeti`: kneel, splat, dazed, bonk). The gallery's subject
  is `gallery/yeti-view.js`. The save's record is `state.yeti` (`normalizeYeti` in `yeti-rules.js`: `stage` none | heard | freed | told,
  `best`; `tries` is never written).
  The numbers are `YETI` in `config.js`. His music (20.4) is the cue `yeti` (the director's `s.yeti = { left }`) and the stings
  `yeti-freed` and `yeti-out`; his sounds are `audio/yeti.js` (`YETI_SOUNDS`: the wail, `near` 0-1, the call and its answer, roar,
  laugh, a snowball's whoosh, splat and roll, the rope's whip), tried in the jukebox (`jukebox.sound`).
  The game round it (20.5): `yeti.js` (`game.yeti`) is the rumour on Frostharbor's board, the story quest and its search circle,
  the wail at sea, the record when he's freed (`freed(I, hits)`: the `yeti` event) and telling the old salt (the gold and the flag,
  `flag:footprint`); `sea-yeti.js` is him on his rim at sea once free (`env.yeti`); `ashore/yeti-play.js` (`YetiPlay`, run by
  `ashore.js`) is the game's side ashore: the mittens (`ui.setMittens`), sounds, words, the knock-out's fade, the score's moment,
  saving the freeing. Once free, `ashore/yeti.js` plays the freeing scene and him at home on the rim (`fight.set({ freed, home })`),
  saying what he did as `fight.cues`; `level.arena` hands the camera a second subject to keep in shot (`camera.js`). The words
  are `yeti-text.js`; his chart mark is `I.mark = 'yeti'`, shown once free.
- **Under the keel** (Phase 23): `dive-rules.js` (pure)
  is the gear's tiers, each kind of site and where it may lie (`whyNot`), placing them in the world with no dice
  (`placeSites(world)`: a list, the world unchanged), when you may go over the side (`mayDive`) and what coming up costs
  (`surface`: nothing but the walk). A site's level is `ashore/dive-layout.js` (`layoutSite(site)`, on the plans' kit, by
  its kind's ways), held to `DIVE.design` by `ashore/dive-validate.js`; `ashore/dive-air.js` is the dial, the air bells
  and the hose (`DiveAir`: `update` before the controller, `tether` after it), and `ashore/dive-pilot.js` the test diver.
  The diver is the on-foot controller with `DIVE` (in `config.js`) in place of `ASHORE`.
  In the game a level with `dive` is one (`ashore.js` builds its controller, hazards and ladders on `DIVE`, borrows only the
  sky's light, and its water is the level's fog); `ashore/dive-play.js` is the game's side (`Diving`: the dial, a bell, the
  hose, hauled up out of air to the helm). The test tank is `ashore/dive-tank-layout.js` (pure: `TANK`, a site whose `way` has
  one of every leg; `spotsOf`). The look (23.3): `ashore/dive.js` builds any site's level (`buildDiveLevel`: `level.moor(boat)` lends it the sea's
  own boat, moored over the anchor line and given back on `dispose`), `ashore/dive-art.js` draws the layout by its kind, `ashore/dive-floor.js` (pure) is the sea floor's triangles (`floorMesh(L, low)`: Low's follow `seaFloor`'s noise square by square, so a new floor there needs its own), `ashore/dive-kit.js` is the parts
  (a new `look` a layout lays needs one there: the `dive` check asks), `ashore/dive-water.js` the water (`diveWater(L)`: the fog's colour and reach per kind,
  the materials everything under water is drawn in, with the net of light; `buildSurface`, `buildShafts`, `buildMotes`) and `explorer-dive.js` the diver
  (`diveGear` by tier, `poseDive` from `ctx.dive`). In an air bell its shell is not drawn (`level.openBell(id)`, `seeBells`
  in `dive-art.js`) and the camera looks for a view with room (`cam.pocket`, set only by `dive-play.js`). A kelp site's rock (`rockForm`) must keep its
  flat top at its collider's edge. The gallery's subject is `gallery/dive-view.js` (`show=dive`, drawn in a scene of its own: `subject.under`);
  the debug is `debug-dive.js`. The words are `dive-text.js` (approved in `docs/dive-text.md`; its section 8 lists the ones still to be read).
  Its sound (23.4): the cue is `under` (theme `fathom`; the director's `s.dive = { depth, was }`, a layer more past each of
  `MUSIC.depthLevels` by `diveLevel` in `music-cues.js`, from `Diving.musicMoment()`); `audio/dive.js` (`DiveSounds`,
  `DIVE_SOUNDS`) is the muffle (the sea's bus and the on-foot sounds' each through a filter while `audio.setDive(...)` says
  you are under; the score is not muffled), the bed of water, the helmet's breath and the dive's moments, which play on a
  bus of their own (`this.wet`) past the filters. `dive-play.js` calls them; they are tried in the jukebox
  (`jukebox.sound`, `jukebox.under()`).
  At sea (23.6): `dive.js` (`game.dive`) places the sites as the game starts, charts one on first sight, gives the prompt by its
  buoy (`interaction`: *"Dive"* or why not; the sea is judged at the site, not under the boat), takes you over (`over`: `ashore.enter` with an island of
  its own whose `record` is the save's, so `state.ashore` never sees a dive) and sells the gear (`card`, `buy`). The save is `state.dive`
  (`tier`, `told`, `sites[id]` = `{ seen, visited, chest, piece, coins }`: `normalizeDive`); a dive counts for no island's honour, only for its own four (`DIVES` in `honours-rules.js`: 23.8). `sea-dive.js` is a site from the
  deck, `ui/dive.js` the gear's card and the chart's helmets, `dive-jobs.js` (pure) the board's jobs (`q.dive`: a retrieve quest whose item is at the site's
  chest, in a salvage job's place, with dice of its own). A site is called by its kind and nearest island (`siteNames`). They are the home sea's only.
  The debug is `divesites()`, the gallery's subject `gallery/site-view.js` (`show=site`).
  What lives there (23.5): `ashore/dive-life.js` (pure) says who lives at which kind of site (`CREATURES`: the eight with
  cards; `BUMPERS`: jellyfish and the moray; `livesAt`, `lifeFor`) and puts them on a site (`placeLife`, called by
  `layoutSite` once the layout is valid, with dice of its own: `L.life` = `list`, `jellies`, `morays`, `solids`), only where
  `clearSea` says a bump is safe; `ashore/dive-creatures.js` (pure) is what they do (`DiveLife.update(dt, ctl, opts)` after
  the controller, as the crabs: `seen`, `bumped`, `reared`, `snapped`; a bump is `ctl.knock()` and nothing more);
  `ashore/dive-life-art.js` draws them from that state. `dive-play.js` makes the cards (the `sighting` event; `UNDER` and
  `HIDDEN` in `sightings.js`: shown in the log from the day you own the gear) and asks `overheadFor` which of the living sea's passes
  over. The eye lives only at a site of kind `deep`; the tank has one. A new creature is an entry in `CREATURES`, a
  place in `placeLife`, a case in `DiveLife.stepCard`, a branch in the art, its words and picture; the numbers are `DIVE.life`.
  The two sites made by hand (23.7; `hand` in `DIVE.kinds`, so not in `LAID`, which is the kinds laid out by rule; `KINDS` is all): `placeByHand`
  puts them after the rest, ids `court` and `deep`; `ashore/court-layout.js` and `ashore/deep-layout.js` lay them (what every layout shares is
  `ashore/dive-bits.js`), and what only their own art draws is `L.court` and `L.deep`, their colliders marked `made`
  (`ashore/court-art.js`, `ashore/deep-art.js`). The lip is `bare` (no chest, no coins: guard `L.chest`) and has `after`: ask `game.dive.open`,
  not `sites`, for what is there to be found (`siteOpen`, by `state.rival.chapter`). Its eye is laid by the site (`L.eye`), seen from `watch`, once a dive;
  the camera looks down at it through `level.arena` (`pitch`, `lean`). The trench is `trenchOf(world)` in `race-course.js`, for `rival.js` and the lip alike.
  Together (23.8): `dived(d)` in `dive-rules.js` says whether a save has been over the side. Asked by Grandma's `dive:first`, the honours and Sable's one line about it
  (`FRIEND.dived`, by `friendGreeting` in `rival-text.js`: the mountain's lines, then this once, then the usual ones); Chips says his by `afterText` in `crew-rules.js`.
  The money is `DIVE.gear`'s costs, `DIVE.chest` and `DIVE.job` (each by the gear a site needs): measure a change with `debug.income({ gear: 0-3 })`, whose captain takes dive jobs.
  Under water a phone's banner and toasts have places of their own (`body.diving` in `style.css`).
- **Past the edge of the chart** (Phase 24: the far sea can be sailed, charted as you go, its islands landed on and named, his last cairn found, and its three ports docked at and walked): `new World(FAR.seed, 'far')`
  builds a second sea by the same rules (`generateFar`; `FAR` in `config.js`); `world.sea`, `world.zones` (its rules) and `world.half`
  say which. `sea-zones.js` is a table per sea (`makeSea`, `HOME_SEA`, `FAR_SEA`, `seaNamed`); its plain exports are the home sea's.
  `far-rules.js` (pure) is the rest: the islands' looks (russet is temperate with `I.russet`), the cairn's island, who may cross,
  provisions, where an edge leads, the crossing's calendar, how a voyage ends, names (which islands you name, `nameable`; `giveName`;
  changed only in port, `mayRename`; the map finished, `finishMap`), the far page's grid (`FAR_MAP`, `inkAround`, `packMap`), the save's record (`state.far`: `normalizeFar`;
  `state.sea`: `seaOfSave`) and the house. Far islands have no `name` until given one, `I.plan` from `spreadPlans` and `I.away` for how
  hard they are. The home sea must stay exactly as it is.
  Which sea is live (24.2): `game.world` is always the home sea, because everything kept by an island's id (quests, the story, the
  crew, the chart, honours) is the home sea's; the boat's sea is `game.seaWorld`. `far.js` (`game.far`) switches it (`useSea`: the
  islands built, by swapping `game.streamer`; the ocean's shore map; the waves' zones on the CPU and in every shader that asks
  `followSea`, by `setWaveSea` in `waves.js`), offers the edge's card, runs the crossing (`far-crossing.js`, `game.mode` `crossing`),
  provisions by the day and running out, a wreck out there, the far page inked round the boat (`inkWake`) and naming (`offerName`,
  `setName`: the `name` event; `landed(I)` is the beach's call, from `ashore.js` as a far level comes in). Far islands are landed
  on as any (24.4): `ashore.js` keeps a far island's record, and its flower's, under `far:<id>` (`keyOf`, `recordKey`), calls it
  what you named it (`nameOf`) and offers no race, quest item or story there. Russet islands have a look of their own
  (`BIOMES.russet` in `world.js`, `PALETTE`/`DECOR.russet` in `levelgen.js` by `L.look`) and a flower (`ember`); the book's far
  page is `farPages` in `ashore/flowers.js`, drawn after the home pages by `ui/book.js`. The chart's far page and the naming card are `ui/far-chart.js`: the chart opens at the sea
  you are in (`map.page`), and once the edge is crossed a button turns to the other page. Out there (`far.away`) the home sea's systems that live by its
  islands keep still and its spots (ports, Sable, salvage) are not offered (the living sea does run: `sea-events.js`); anything new that runs at sea and reads
  `game.world`'s islands by place must do the same or ask `game.seaWorld`. A material that draws the waves follows the sea with
  `followSea(material)`. Its words are `far-text.js`, as `docs/far-sea-text.md` (approved) has them: a line is changed in both.
  Rowanmouth (24.6b) is the far sea's port, `far.world.harbour`, and **its island is number 0, as Port Haven's is**: nothing there may go by a
  port's or an island's bare id. So docking there says `farDock` (and leaving, or coming to there, says nothing) in place of `dock`,
  `setSail` and `respawn`, `savePort` stays the port at home, and what is kept is `state.far`'s (`last`, by `recordKey`: where a wreck out there comes to and a
  docked save loads; `harbour`, `raced`, `quay`, `greet`, `house`, `lamp`). `far-harbour.js` (pure) says where its piers, gate, Redwing's berth and race are;
  `far-port.js` (`far.port`) is the port (its board has no jobs: `towns.harborTalk` and `ui/port.js` ask `far.port.here`; the house's shares, `world.mendHouse`);
  `far-sable.js` (`far.sable`) is Sable out there, driving `rival.act` with its own helm while `rival.update` keeps still.
  On foot (24.6b) it is a town as any (*Walking a town*): Sable stands at `level.sable` on the third pier (`sableStand` in `far-harbour.js`) and says the day's line there instead of as you cast off (`far.sable.inPort`,
  `far.port.greeted`), all three piers are ground (`town-level.js`), and a share of the house paid at the board shows at once (`far-port.js` `pay`, `light`). A walk there counts for no honour of the home towns'.
  The fishing villages (24.7), Warmwell and Lionhead, are ports too: `world.ports` is all three out there, `world.villages` is `{ north, south }` (`I.village`; ask `villageOf(I)`).
  `farPorts` (far-rules.js) picks their islands and `world.placeVillages` makes them ports **after everything else is laid out**, so nothing else moves; their numbers are
  `FAR.villages.ids`, which the save's keys (`VILLAGE_KEYS`) go by. `far-port.js` serves all three (`tied`, `woke`, `talk`; `atHarbour` for what is Rowanmouth's alone), the words are
  `wordsOf(I)`, found ones are `state.far.ports`. They have talk on the board and no work, and are walked as any town.
  Warmwell's way up (`springsWay` in `ashore/town-ways.js`) is a path laid by the springs' own template (`HOT_SPRINGS.walk`, `spur`; `waters` are the pools: `level.way.pools`, waded into by `town-play.js` `wade`).
  Lionhead's (`pagodaWay`) is **inside** the pagoda: `STOREY` in `town-east-villages.js` is its storeys, `level.inside.at(x, y, z)` which one you are in (-1: outside). Its batch is laid a storey at a time (`cuts` in `town-shapes.js`, and in `town-near.js` for what the near kit
  puts on it), so `ashore/town-inside.js` cuts it open above your feet by drawing less of it, and draws the inside (`town-near-inside.js`, pure). Colliders tagged `shell` (its walls and what hangs on them) and `inside` are out of the camera's way while you are in there: anything new on the pagoda needs the tag, and `townplay` walks the camera up to prove it.
  Somebody stood where nobody walks (in a pool, on a roof) is `fixed` in `PEOPLE`.
  His crew out there (24.8): `far-calls.js` (pure) is Wren's calls by bearing (`callFor`, `reefCall`) and who speaks next (`speaker`), `far-crew.js` (`far.crew`) the game's side; who has said
  what is `state.far.said`. Grandma's news of the far sea is marked `far` in `NEWS`: told as any, but never part of "everything" (`READY_KEYS`). Its cues are `far` and, near a russet island, `far-russet`
  (`musicNow`'s `far` and `russet`); its honours are the group `far` (`PAST` in `honours-rules.js`), read from `state.far` alone. The `voyage` check holds all of it to `docs/far-sea-text.md`.
  His last cairn (24.5) is on one island (`I.hisCairn`; `L.cairn` is a cold island's own, another thing): `ashore/far-cairn.js` (pure) says how
  big it is and where it stands, ashore (`placeCairn`, last in `layoutLevel`, by `placeKit` as the set pieces) and at sea (`cairnAtSea`),
  `ashore/far-cairn-art.js` is the look and `ashore/cairn-play.js` (`ashore.cairn`) the stone and the page (`state.far.cairn`). That island has his
  name, not yours: ask `far.called(I)` (a name or null) or `far.label(I)` (never null) for what a far island is called.
- **Level plans** (Phase 18): an ordinary island's level is laid out by its plan. `ashore/plans.js`
  says which (`planFor(I)`: by the island's coast, and Climb, the old layer cake, for round ones) and holds `PLANS`;
  a plan is a file in `ashore/plans/` with `{ name, lv, can, modules, layout(I, opts) }`, and what plans
  share is `ashore/kit.js`. The six that follow a coast (Ring, Twin peaks, Islets, Spine, Horn, Cove: 18.2)
  are short files over `plans/coast-ground.js` (ground from `formSdf`, flat-topped hills, ways on foot),
  `plans/coast.js` (the kit: `startCoast`, landing, walks, climbs, the chest, `finish`) and
  `plans/coast-links.js` (`cross` water, `span` two hilltops, `ladderUp`); the five for round islands (Tower,
  Terraces, Gorge, Sinkhole, Falls: 18.3) are laid on the same kit through `plans/inland.js` and `plans/coast-down.js` (`descend`, `ventUp`) (`up`: the way up by
  tier and biome; `relax`: sizes eased try by try; `snug` walls), may lay water of their own before the ground
  (`cuts`: a stream, a pool) and hand what to draw to `L.inland`, drawn by `inland-art.js`; a step that finds no room
  throws `NoRoom`, the layout is rolled again, and after forty tries the island goes to the plan's
  `fallback`. Such a plan says its `kinds` (coasts) and `biomes`; `coast-art.js` draws its ground and
  `levelgen.js` asks `T.coast`. No two neighbours within 1.5 km share a plan, Climb included (`OWN` in `plans.js`). `modules.js` runs the plan (`layoutLevel`, `opts.plan` to force one),
  validates the layout and places its crabs and gulls, so levelgen, the pacer and the checks work on
  any plan. `lv` is the version of an island's level, saved in its record (`state.ashore[id].lv`):
  when it changes, the record keeps visited and the chest and its coins start fresh (`meetLevel`);
  `RELEVELED` in `plans.js` lists the islands whose level has changed, and the next number to use (a
  plan's own `lv` moves every island on it).
  An island's moves (18.5): `ashore/island-moves.js` (pure; `assignMoves`, called by `world.js` with no dice) gives
  every ordinary island its own move, one of `MOVES` (ladder, vine, boulder) from its plan's `can`, a third of a biome's
  islands at most, and away from home up to two more after it (18.5c: `I.moves`, the own move first; two on a medium
  island, three on a hard one, no move on more than half a biome's islands). A plan says what it lays as an own move
  (`can`; `too`: learnt since, given only to islands with none) and after each own move (`more`); `planFor(I).moves`
  hands them to the plan, which asks `C.has(m)` (the own move, or another once the own is laid: it is met first),
  `C.about(m)` (the island has it at all: for ground that must be ready) and `C.own(m)`. `layoutLevel` rolls again a
  layout that leaves out the own move where it is in `BUILT`; the others are laid where they fit, and an island with no
  room for one at all is in `NOT_AFTER`. Vines over water are `plans/coast-vines.js` (`vinesOver`, from
  `cross`: a jetty on each shore and a timber frame, `L.frames`, drawn by `timberParts` in `vine-art.js`), held to
  `validateVines` as they are hung; a ladder only where the island is about ladders (`climbOrLadder`); a Spine about ladders has a notch or two between its knolls gone
  down into and out of by ladder (`plans/coast-notch.js`: the floor is a saddle, a hill with `low: true`, too high to jump onto from the plain). Boulders
  are `plans/coast-boulders.js` (`boulderOver`, from `cross`: a bridge between two quays over deep water; `boulderUp`
  and `crownStep`: a step a boulder is pushed to, at a terrace's face or the crown; `crownOrStep`: that or the
  staircase) and, on Twin peaks away from home, `plans/coast-tor.js` (18.5e: a bridge over dry land from one hilltop to a small hill, a tor, in the neck: `torSite`
  before anything is laid, `boulderSpan` over a stump that catches the boulder), held to `validateBoulders` as they are laid. The plans' own (18.5c): a Horn about vines cuts a break in
  its arm (`cuts`, `overBreak`), a Sinkhole is gone into by a cave through its ring and crosses its pool by vines or a boulder (`overPool`), the Falls' first fall away from home is swum up (`plans/coast-swim.js`) and a later one has a cave behind it, a Tower's stair gives
  way step by step (`crumble` in `C.climb`: `L.crumbles`, drawn and steamed where there is no lava by `buildLooseLife`
  in `volcanic-life.js`). A far island's changed level goes by its number (`FAR_RELEVELED`).
  An island's set piece (18.4): `ashore/set-pieces.js` (pure) is the kits (`SET_PIECES`: the biomes and plans each
  fits, the ground it takes, its solids), who gets which (`assignPieces`, called by `world.js` with no dice: `I.piece`,
  none alike within `APART`), where it stands (`placePiece`, last in `layoutLevel` with no dice: `L.piece`, at the
  summit, a Gorge's or Sinkhole's floor, or for a `shore` kit the sand by the landing, with a `way` to it from the walk; its colliders stay in `L.piece`, so the
  level baseline doesn't see it) and its spot at sea (`seaSpot`, drawn by `world.buildSetPieceSea`).
  `ashore/set-piece-art.js` is the look (the last six kits in `set-piece-more.js`, what both share in `set-piece-bits.js`),
  `set-piece-text.js` the words, `ui/island-card.js` the chart's card.
  A new kit is an entry in `SET_PIECES`, a function in `MORE_KITS` and a name in `PIECE_TEXT`. It reshuffles which island has
  which: `I.piece` is worked out as the world is built and may be saved nowhere.
  A cold island's frozen pond: `ashore/frozen-pond.js` (pure; `placePond`, after all of the above, with no dice: `L.ponds`; Climb lays its own) puts ice where there is
  room clear of everything laid, and `T.setPond` (`plans/coast-ground.js`, `BED`) levels the ground under it, for your feet and for the mesh alike (`T.levelled` in `coast-art.js`).
  No coins on it (they are saved by number). Anything new placed on an island goes in before it and in what it keeps clear of; the `ponds` check has the landings with no room (`NONE`).
  Climb is held to `tools/level-baseline.json`: a change that moves an island needs a new `lv`.
- **Pure modules stay pure**: `ashore/ladders.js`, `ashore/boulders.js`, `ashore/vines.js`, `ashore/swim.js`, `ashore/caves.js`, `ashore/run.js`, `ashore/run-check.js`, `ashore/gully-layout.js`, `ashore/moves-layout.js`, `ashore/tumbledown-layout.js`, `ashore/saltmarsh-layout.js`, `ashore/yeti-layout.js`, `ashore/yeti-rules.js`, `ashore/yeti-pilot.js`, `ashore/town-level.js`, `ashore/camp-level.js`, `ashore/town-ways.js`, `ashore/town-walk.js`, `town-text.js`, `town-people.js`, `camp-people.js`, `town-lines.js`, `town-record.js`, `ashore/town-crowd.js`, `ashore/dive-layout.js`, `ashore/dive-bits.js`, `ashore/court-layout.js`, `ashore/deep-layout.js`, `ashore/dive-validate.js`, `ashore/dive-air.js`, `ashore/dive-pilot.js`, `ashore/dive-tank-layout.js`, `ashore/dive-floor.js`, `ashore/dive-life.js`, `ashore/dive-creatures.js`, `dive-rules.js`, `dive-jobs.js`, `dive-text.js`, `yeti-text.js`, `far-text.js`, `far-rules.js`, `far-calls.js`, `far-harbour.js`, `island-names.js`, `ashore/modules.js`, `ashore/kit.js`, `ashore/plans.js`, `ashore/plans/`, `ashore/critters.js`, `ashore/flowers.js`, `ashore/set-pieces.js`, `ashore/far-cairn.js`, `ashore/frozen-pond.js`, `set-piece-text.js`, `ashore/still-water.js`, `ashore/grove-layout.js`, `ashore/archway-layout.js`, `ashore/cinderhorn-layout.js`, `ashore/frostspire-layout.js`, `ashore/frostspire-run.js`, `ashore/ridge-data.js`, `ashore/ridge-layout.js`, `ashore/ridge-validate.js`, `collide.js`,
  `controller.js`, `ashore/slide.js`, `shapes.js`, `island-forms.js`, `town-layout.js`, `town-stair.js`, `camp-layout.js`, `camp-near.js`, `camp-things.js`, `town-styles.js`, `town-north.js`, `town-south.js`, `town-east.js`, `town-east-parts.js`, `town-east-hill.js`, `town-features.js`, `town-bits.js`, `town-made.js`, `town-shapes.js`, `town-near.js`, `town-near-north.js`, `town-near-south.js`, `town-near-east.js`, `town-near-way.js`, `town-near-inside.js`, `town-tops.js`, `plant-shapes.js`, `plant-rules.js`, `plant-lay.js`, `festival-rules.js`, `festival-lay.js`, `festival-games.js`, `save.js`, `paints.js`, `config.js`, `util.js`, `render/tiers.js`, `render/look.js`, `render/sky-rules.js`, `render/surfaces.js`, `render/surface-paint.js`, `land-surfaces.js`, `render/contact-rules.js`, `render/lens-rules.js`, `render/pace.js`, `sea-zones.js`, `sea-foam.js`, `sea-noise.js`, `render/air-rules.js`, `waves.js`, `rogue.js`, `race-course.js`, `sea-aurora.js`, `castaways.js`, `castaway-text.js`, `pen-pal-rules.js`, `pen-pal-text.js`, `eruption-rules.js`, `eruption-text.js`, `home-news.js`, `home-text.js`, `restore-rules.js`, `restore-text.js`,
  `crew-rules.js`, `crew-text.js`, `honours-rules.js`, `honours-text.js`, `cosmetics.js`, `sightings.js`, `fireworks/shells.js`, `music-cues.js`, `music/notation.js`, `music/themes.js`, `music/island-themes.js`, `music/score.js` and the text files import no three.js and touch no DOM at
  load, so `tools/check.mjs` can run them in Node. Keep it that way.
- **The ridge walk** (an easter egg: Spindle Highlands' level, picked by the island's name in
  `ashore.js`, and nothing in the game may point to it): `ashore/ridge-data.js` is generated by
  `tools/bake-ridge.mjs` from a real path and real heights. Never edit it by hand: change the
  bake's dials and run it again (it needs the network only when `tools/ridge-raw/` is empty).
  `ridge-layout.js` lays the level on it (paving in slabs, the ground's cuts, railings in runs, tunnels
  and their ribs), `ridge-validate.js` holds it to its limits, `ridge.js` builds it, `ridge-art.js` draws
  it, `ridge-ground.js` is the texture of its ground (sand, turf, rock) and `ridge-cloud.js` is the cloud (`CLOUD_DECK`: the peaks above it, the low path under it, fog when
  you are in it; its billows cast no shadow, `userData.noCast`). Its pickups' ids start with `r-`. Its reward: standing on Pico Ruivo is a report
  (`level.report` → `reports.walked`), and until it is told nothing shows: the log, the chart and the
  dome at sea (`sea-ridge.js`) ask `revealed` in `sightings.js`, the Tailor asks `listed` in `cosmetics.js`.
- Tuning numbers live in `src/config.js`; on-foot limits are `ASHORE` there,
  and ashore levels must keep required jumps inside `ASHORE.design`.

## Saved state

`game.state` is created by `freshState()` in `src/game.js` and loaded by
`continueGame()` through `migrate()` in `src/save.js`. To add a saved field:

1. add it with a default in `freshState()`;
2. fill the default for old saves in `migrate()`;
3. copy it across in `continueGame()` and write it out in `knowledge()` /
   `savePortState()`.

Progress is banked at ports; `saveVoyage()` only remembers the boat mid-trip.
The save key stays `tidewake.save.v1`; the data inside carries `v`.

## House style

- Plain modern JavaScript, 2 spaces, single quotes, semicolons. No new
  dependencies and nothing that needs a build.
- One-line imports (`import { a, b } from './x.js';`) and top-level
  declarations in column 0: `tools/check.mjs` reads the source with regular
  expressions and relies on both.
- Every file opens with a comment on what it owns. Keep new files under
  about 600 lines; split along a seam before a file gets hard to read whole.
- User-facing text: plain, short, no jargon.

## Git

- Several sessions work on this repo at once. **Work in your own worktree**,
  not the shared checkout: branches get switched under you there, and
  uncommitted work has ended up on the wrong branch. Each worktree serves on
  its own port (`autoPort` in `launch.json`).
- If you must use the shared checkout, run `git branch --show-current` right
  before committing or pushing, and push with `HEAD:refs/heads/<branch>`.
- One branch per change (`feature/…`, `fix/…`, `chore/…`) → PR → merge commit
  (`gh pr merge --merge`) → delete the branch locally and on origin. Ask
  before committing, merging or deleting.
- After the merge, clean up your worktree as part of deleting the branch:
  stop its preview server, step out to the main checkout, then
  `git worktree remove <path>` and `git worktree prune`. Remove the worktree
  before `git branch -d`: git won't delete a branch that a worktree still
  has checked out. Only remove your own: `git worktree list` shows the
  others, and a `locked` one belongs to a session that is still running.
- The `land` skill does all of this in order (commit, PR, merge, clean up)
  when the user asks for it. The `next` skill answers "what should we do
  next" from the plan's headings without reading the whole plan.
