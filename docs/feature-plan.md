# Tidewake feature plan

Designs for work that **hasn't shipped yet**:
- Phase 4.12: crabs and gulls ashore;
- Phase 10: restoring grandfather's ship and sailing her (10.3 and 10.4);
- Phase 11: islands with shapes (all built; its design is still below until it moves to shipped-plans.md);
- Phase 13: the mountain wakes (13.2 and 13.3);
- Phase 14: port towns (14.1 to 14.4);
- the platforming ideas not yet tried, and what is left of the look-dev
  gallery.

What is done, what's next and known issues live in [STATUS.md](STATUS.md). The designs
of everything that has shipped (phases 0–9 and 12, the paint yard and
fireworks, the landmarks on the chart, the first platforming improvements
and the gallery) are in [shipped-plans.md](shipped-plans.md). When a piece
ships, move its design there in the same PR.

---

## Phase 4.12: Crabs and gulls

The last piece of Phase 4 (ashore content). The rest has shipped; its
design and PR table are in [shipped-plans.md](shipped-plans.md).

- **Gentle obstacles:** crabs that bump you back and gulls that swoop, on
  every biome, but no combat.
- Branch `feature/ashore-critters`. Every biome has shipped, so it can land
  any time; nothing waits on it.

---

## Phase 10: Things worth buying at the end

Late in the game, gold has nowhere to go. Every upgrade together costs about
23,600, the refits 1,750 and everything at the Tailor about 1,200. After
that, the only thing left to buy is repairs. Meanwhile quests and treasure
keep paying 60–400 a time.

This phase adds three things to spend on, each a different size:
- **Restoring grandfather's ship:** one long project you work towards, with
  a story ending.
- **The paint yard:** your ship's look, bought a piece at a time.
- **Fireworks:** small, repeatable fun.

The paint yard (10.1, [#65](https://github.com/James-Thibaudeau/tidewake/pull/65))
and fireworks (10.2, [#69](https://github.com/James-Thibaudeau/tidewake/pull/69))
have shipped; their designs are in [shipped-plans.md](shipped-plans.md).
What is left is the restoration and his ship.

Rules for all three:
- **Nothing makes the ship stronger.** Upgrades stay the only stats, so the
  sea zones' damage targets (Phase 9) and the story's soft gates still
  hold.
- **What you see is what you paid for.** Every purchase shows on the ship,
  at Port Haven or in the sky.
- **Prices follow measured income.** Before tuning, log the gold earned per
  hour in late-game play. Set the restoration's total at about 5–8 hours of
  that. The numbers below are starting points.

### Restoring grandfather's ship

Grandfather's ship lies wrecked on the rock just past the point, where the
game begins. The epilogue ends with Grandma saying *"Just remember to come
home."* This project lets you bring *him* home: raise his ship, rebuild her
at Port Haven and sail her again.

**When it opens:** after the epilogue (the chest's letters read). The
shipwright at Port Haven brings it up the next time you dock: *"I've been
looking at her from the harbor wall for years. She's not as broken as she
looks."* It is tracked like the refit quest: no side-quest slot, always on
the tracker.

**Stages.** Each stage costs gold at Port Haven's shipwright, and most also
need something brought from out in the world, using the Phase 4 retrieve
mechanic: it waits in a landmark's vault while that stage is active, and is
never lost in a wreck.

| Stage | What happens | Gold | Brought from |
| --- | --- | --- | --- |
| 1. Raise her | Barrels and a salvage crew float her off the rock; she is towed into a slipway beside Port Haven's dock | 2,000 | — |
| 2. Mend the hull | New planks over the broken back; the stern section is joined back on | 4,000 | Oak heartwood from the Elder Grove |
| 3. A new keel | A new keel is laid under her, and she sits upright in the slipway | 4,000 | Iron bolts from Archway Isle's storm cave |
| 4. Step the mast | A new mast and yards; her old figurehead goes back on the bow | 5,000 | Her figurehead, from the Sunken Temple |
| 5. Sails and rigging | Canvas, rope and her flag | 5,000 | Sailcloth from Mount Cinderhorn's traders' cache |
| 6. His cabin | The cabin restored: bunk, chart table, his lamp | 3,000 | His logbook's last page, from Frostspire |
| Launch | The slipway scene (below) | — | — |

About 23,000 in all: roughly what the upgrades cost, spent again on
something that isn't a stat. The items are suggestions, to settle with each
landmark's design. A stage whose landmark isn't walkable yet asks for gold
only.

**Seeing it happen:**
- **At sea:** once raised, the wreck site keeps only its rocks, with a buoy
  where she lay. In the slipway at Port Haven you can see each stage from
  the water as you sail in: bare ribs, a planked hull, the mast, sails
  furled, the cabin lamp lit at night.
- **The walkable wreck** (the first ashore level, `ashore/wreck.js`) is
  only needed before the epilogue, so raising her retires it. The rocks stay
  as a small landing spot with a plaque.
- **Each stage ends** with a short card in the journal's voice, read from
  the cabin: what he wrote about this part of her. The text goes in
  `story-text.js`.
- **Writing rule:** his ship is never named, like the grandparents. The
  nameboard on her stern stays blank. At the launch, Grandma explains why:
  *"He said a name was for a ship that might not come back."*

**The launch:** with stage 6 paid for, the next dock at Port Haven plays a
scene: the harbor gathers, Grandma breaks a bottle on the bow, she slides
down the slipway, and the town sets off fireworks (*Fireworks* in
[shipped-plans.md](shipped-plans.md)). Then you sail
her once round the point at sunset with Grandma aboard, past the rock where
she lay.

**Afterwards: she is yours to sail.**
- At Port Haven's shipwright you can switch between your own ship and his.
  She takes **your current upgrades**, so she is never stronger or weaker.
  The choice is a look and a feeling, not stats.
- Grandma waves from the dock when you sail in on her.

**Her model: bigger and grander than any tier.** She has to look special
next to even a maxed ship.
- **How:** a hull style in `boat/model.js`, built from the wreck's lines
  (`ashore/wreck.js`), made whole. Switching ships swaps the hull style, so
  everything already built on the boat keeps working: the rig, the sails,
  the explorer at the helm, the anchor, the livery and the wake.
- **Size:** `sizeScale` 1.4, against 1.25 for the largest tier (the
  Leviathan Flagship, `SIZE_SCALE` in `boat/parts.js`).
- **Ornate:**
  - a raised stern castle with his cabin's gallery windows, lit at night;
  - carved and gilded scrollwork along the rails and round the stern;
  - her own figurehead, the one brought back from the Sunken Temple;
  - always a bowsprit;
  - a small mizzen mast aft, just for looks;
  - a brass bell by the helm, his lantern at the stern;
  - a long red pennant like his scarf;
  - the pressed-flower emblem from Grandma's book on the mainsail.
- **What stays yours:** your sail tier still sets the sail size and cloth,
  and your upgrades set every stat. The mizzen sail doesn't add speed.
- **Paint:** her default colours are his: dark varnished wood and cream
  trim. The paint yard works on her as on any ship, and each ship keeps its
  own livery. Her figurehead can be swapped like any other.

**What being bigger touches.** `sizeScale` already scales the terrain
probes (`boat.js`), the wake, where the explorer stands, the tow line
(`tow.js`) and how close Sable sails (`rival.js`). So most of it follows by
itself. Check:
- **Tight water:** she is bigger, so narrow gaps are tighter: Archway Isle's
  bay, the sea arch and the reefs. That's a fair trade for the look, but
  every landmark approach and the kraken trench must still be passable.
- **Docks:** she has to fit at every port without poking through the pier.
  Scale the berth offset with `sizeScale` if needed.
- **Camera:** the sailing camera pulls back in proportion, as it should
  already for hull 4–5.
- **Landing and hauling:** distances are measured from the boat's centre,
  so a bigger hull puts its edge closer to the shore. Check that the landing
  and treasure prompts still feel right.
- **Gallery:** `gallery.show({ show: 'ship', hull: 'his', view: 'sail' })`
  and a `his-ship` sheet: every view and every light, beside hull 5 for
  scale.

**Save:** `restore = { stage: 0–7, ship: 'own' | 'his' }`, added the usual
three ways (`freshState()`, `migrate()`, `continueGame()` /
`savePortState()`). Stage 7 means launched.

### Phase 10 in smaller PRs

| PR | Branch | What it adds | Depends on |
| --- | --- | --- | --- |
| 10.1 | (done, #65) | The paint yard: paints, cloth, emblems, flags, figureheads, earned paints; the crimson dye moved in; gallery sheets | — |
| 10.2 | (done, #69) | Stores, rockets, specials and the finale; the sea flash; Sable's answer | — |
| 10.3 | `feature/restore-ship` | The restoration quest and its six stages at the slipway; the wreck site retired; the stage cards | The epilogue and the five landmarks (all done) |
| 10.4 | `feature/his-ship` | His ship as a hull style (bigger and more ornate than any tier); the launch scene with the town's fireworks; the sail with Grandma; switching ships at Port Haven | 10.2 (done), 10.3 |

**Done when:** a late-game captain has something worth saving up for; the
paint yard's choices show on every hull tier and on his ship; fireworks
work at sea and at anchor, day and night, on Low; his ship is raised,
rebuilt stage by stage in sight of the harbor, launched and sailed; and no
purchase changes a stat.

---

## Phase 11: Islands with shapes

Today every island but one has the same shape: a lumpy circle. The coast
comes from `edgeFactor` in `world.js`, which gives a radius for each angle,
so an island can be fatter on one side but can never be a crescent, a ring
or a hook. Archway Isle is the exception. A bay cut into it (`bayFor`,
`baySdf`) makes it a U you sail into, and that one change is why you
remember it from the sea and on the chart. This phase gives the other
islands a mix of shapes (crescents, rings, coves, twins, hooks and more), so
the archipelago has variety. The point is variety, not shapes that match
names, though a name that fits can pick its shape (Moon Island becomes a
crescent).

Goals:
- You can tell islands apart by their outline on the chart and their
  silhouette from the deck.
- **Variety, spread out.** Wherever you sail, the islands in sight look
  different from each other.
- **Shapes make places to sail**, not only things to look at: lagoons, coves
  and the bowl of a crescent that you can sail into, anchor in and land
  from.
- **The world doesn't move.** Every island keeps its centre, size, biome,
  name, id and treasure angle. Only coasts change.

### How a shape is made

- **A shape is a signed distance.** A form is a few primitives in
  island-local units, scaled by `r`: disc, ellipse, capsule (a fat line),
  arc (a fat curve) and cut (the bay from Archway Isle). They combine by
  union and subtraction. `formSdf(I, x, z)` is negative on land and 0 at the
  coast. The coast still wobbles: the noise that `edgeFactor` uses today is
  added along the edge, so no shape looks drawn with a compass.
- **Height follows the shape.** Today a point's height comes from how far it
  is from the centre (`s = 1 - d / edge`). A shaped island uses how far the
  point is inland instead: `s = -sdf / depth`, where `depth` is the furthest
  inland point. So the ridge runs down the middle of the shape: along a
  crescent's arc, round an atoll's ring, out along a point. A form can also
  taper its peak, so a crescent's horns are low sand and the middle of the
  arc is a hill.
- **Plain islands don't change.** The form `round` is today's code exactly.
  Ports, Port Haven and every island left `round` use it, and the check
  holds their heights to today's, point for point.
- **Pure, and out of `world.js`.** `world.js` is 1,045 lines and needs
  three.js. Move the island layout (names, `add()`, `islandHeight`,
  `edgeFactor`, the bay) into a pure `src/island-layout.js`, and the forms
  into a pure `src/island-forms.js`. Then `tools/check.mjs` can build the
  real world in Node instead of reading `world.js` with regular expressions.
- **No new draws from the world's `rng()`.** A form and its facing come from
  the name and `I.seed`, which already exist. `add()` and `finishIsland()`
  make the same number of `rng()` calls as today, so every island, reef,
  port and the wreck stay where they are.
- **Inside the bound.** Every form stays inside `I.bound` (`r × 1.32`).
  Islands are placed at least `(r1 + r2) × 1.35 + 170` apart, so a form
  can't reach its neighbour, and the streamer's grid and `heightAt` don't
  change.

### What has to follow the coast

All of these assume today that the coast is a radius at an angle. Each one
moves to the shape:

| What | Where | Change |
| --- | --- | --- |
| Terrain | `buildTerrain` | Nothing: it is a square grid already. Thin parts (horns, rings) must be at least 3 cells wide: about 16u |
| Chart coastline | `I.coast`, `ui/chart.js` | Traced from the height field (marching squares at h = 0) instead of 72 rays. A coast can be more than one loop (a cluster's rocks), so it becomes `I.coasts`, a list. The chart's halo and inner colour bands are the coast scaled about the centre (1.12, 0.72, 0.4), which goes wrong round a lagoon; draw them as lines of equal inland depth instead |
| Shallows and foam | `ringGeometry` | A strip along each coast loop, pushed out along its normal, instead of a ring round the centre |
| The sea's shore map | `shores()` | Uses `formSdf` |
| Landing | `ashore.landingIsland` | Distance to the coast from either side, so you can land from inside a crescent or a lagoon. This replaces `inBay` |
| Treasure, sea stacks, camps | `finishIsland`, `story.campOn` | Walk out from the coast point nearest the old angle, not along a ray from the centre (a ray from Moon Island's centre starts in the water) |
| Props | `buildDecor`, `buildPort`, `buildLandmark` | Placed by inland depth and the form's named spots (below), not by a fraction of the radius |

- **Named spots.** Each form lists a few points, in local units, for props
  and life: a crescent's two horns and the middle of its bowl, a ring's
  passes, the tip of a point.
- **Passes.** Water a boat should reach (a lagoon, a cove, a crescent's
  bowl) opens to the sea through a pass at least 36u wide and 5u deep. That
  fits the largest hull, and grandfather's ship (Phase 10, `sizeScale` 1.4).

### The forms

About a dozen general shapes. None of them belongs to a name.

| Form | Shape | Water you can sail into |
| --- | --- | --- |
| round | Today's lumpy circle | — |
| crescent | A disc with an offset disc taken out: low sandy horns, a hill in the middle of the arc | The bowl |
| ring | An atoll: a low ring round a shallow lagoon, with one or two passes. A tall island keeps its peak on one side, as the rim of an old crater | The lagoon |
| cove | Archway Isle's bay, its mouth facing by seed. Beaches all round; cliffs only on rocky islands | The cove |
| hook | A curved arm round a sheltered bight | The bight (open, no pass needed) |
| twin | Two hills joined by a low sand neck | — |
| kidney | A bean, pushed in on one side | — |
| teardrop | Round at one end, tapering to a tail | — |
| point | A round island with a long headland running out to a point | — |
| long | About three times as long as it is wide, with a bend | — |
| lobed | Four or five broad lobes round a middle | — |
| cluster | Three to five rocky knobs, joined under water or only just above it | — |
| bar | A low sand bar in a gentle arc, with a tail of sand | — |

**How islands get them:**
- **By seed, spread out.** Go through the islands in id order. Each one
  takes a form from its seed, skipping any form (other than round) already
  used within 1.5 km. So wherever you sail, the islands in sight differ.
- **The mix.** About a quarter of the islands stay round. About one in six
  gets water you can sail into (crescent, ring, cove or hook). The rest are
  spread over the other forms.
- **Size.** Some forms don't read when they are small. Under 60u an island
  can only be round, twin, teardrop, cluster or bar. Forms with a lagoon or
  a cove need at least 110u, so the pass and the water inside fit.
- **A name can nudge, but doesn't have to.** A short table of hints
  (`NAME_HINTS`) gives a fitting name its form when the size and the spread
  allow it: Moon → crescent, Atoll and Lagoon → ring, Cove → cove, Point →
  point, Reach → long. A hint loses to the spread and the size rules, and
  most islands have no hint: they get a form for variety alone.

**Landmarks keep their shapes.** The Elder Grove's giant tree and Archway
Isle's arch already make them stand out from the deck.
- **The Elder Grove stays exactly as it is.** It gets no form (no leaf, no
  lobes), and its coast and heights don't change.
- **Archway Isle** moves onto the form system unchanged, as a cove with
  cliffs.
- **The Sunken Temple, Mount Cinderhorn and Frostspire** stand out through
  their sea-view rebuilds (4.7, 4.9, 4.11), as the Elder Grove does through
  its tree. Their designs can still use a form if they want a shaped coast,
  but none needs one. If Cinderhorn or Frostspire gets one, it must still
  fit inside its rough water's calm pocket (Phase 9.2; the `seazones`
  check).

### Moon Island, the first one

Moon Island (radius 244, temperate, 3.2 km from Port Haven, peak 35) is the
first crescent. It ships with the system in 11.1 as the test case: big
enough to read, close enough to visit early, and its name fits.

- **Shape:** the outer disc is the island's radius. A disc of about `0.72 r`
  is taken out, offset by `0.42 r`. The horns are about 25u wide at the
  tips, low and sandy, each trailing a sand bar. The hill is in the middle
  of the arc, at today's peak.
- **Facing:** the horns open east (+x), where the moon rises (`moonDir` in
  `sky.js`), so from inside the bowl the moon comes up between them.
- **The bowl:** sheltered water inside the crescent, shallow and turquoise
  (the shore map's `shoal` tint), wide open to the sea between the horns.
  The treasure lies in the bowl, and you can anchor and go ashore from
  inside it.
- **At night:** moonflowers along the bowl's shore open after dusk and glow
  faintly (pale and bright enough to bloom, like the fireflies).
- **From the sea:** a long low hill with two sand horns. From the crow's nest
  and on the chart, plainly a crescent.
- **Later, maybe:** calmer waves in the bowl, as a small `lee` row in
  `sea-zones.js`. Not in 11.1.

### Not in this phase

- **Ports** keep their shape: docks, towns and Port Haven's home waters
  depend on it.
- **Landmarks** keep theirs (see above).
- **Shapes that spell out a name** (a whale, a crab, a turtle) aren't
  planned. Each would be one more form if it's wanted later.
- **Ashore levels** are still generated from the biome and seed, so landing
  on Moon Island still gives a round level. A level that follows its island
  (walking the crescent from horn to horn) is a later idea; Archway Isle
  shows what one costs when it is built by hand.
- No new, moved or renamed islands.

### Saves

Nothing new is saved. Everything keyed by island id (treasure taken, ashore
progress) stays right, and the chart's fog of war doesn't care about
coasts. Two things can be caught out by a coast that moved:
- **A saved quest spot** (a salvage site or search point) that is now on
  land or too shallow: on load, move it to the nearest water 10u deep.
- **The boat saved mid-voyage** next to a reshaped coast: on load, if it is
  aground, move it to the nearest deep water.

### Checks and tools

- **`tools/check.mjs`** gets a `forms` group that builds the real world in
  Node:
  - every island, reef, port, treasure angle and the wreck is where it is
    today (held against a list taken from `main` before 11.1);
  - round islands, ports and the Elder Grove give today's heights exactly;
  - every form stays inside its bound and leaves at least 120u of water to
    the nearest other coast;
  - every pass is at least 36u wide and 5u deep, and its water joins the
    open sea (a flood fill);
  - every thin part is at least 16u across, so the terrain grid can draw it;
  - every treasure lies in water a boat can reach, every camp on a beach,
    and every landable island has a stretch of beach to land on;
  - no two islands within 1.5 km share a form other than round, every
    form is used at least twice, and the mix is near its aims (about a
    quarter round, about one in six with water to sail into).
- **Gallery:** an `island` subject at sea
  (`gallery.show({ show: 'island', name: 'Moon Island', view: 'chart' })`)
  with the views `chart` (straight down), `deck` (from the boat, 400u out)
  and `crow` (from the crow's nest), and a `forms` sheet: every form from
  above and from the deck.
- **Cost:** `islandHeight` runs for every terrain vertex and every probe
  under the boat. Keep each form to six primitives or fewer, and measure
  `debug.bench()` while sailing past Moon Island on Low.

### Phase 11 in smaller PRs

| PR | Branch | What it adds | Depends on |
| --- | --- | --- | --- |
| 11.1 | (done) | The form system: `island-layout.js` and `island-forms.js` out of `world.js`; heights by inland depth; traced coasts, with the shallows and foam along them; landing, treasure, stacks, camps and props placed from the coast; Archway Isle moved onto it unchanged; Moon Island; the gallery's `island` subject and the `forms` check | — |
| 11.2 | (done) | The forms with water to sail into (ring, cove, hook, more crescents), their passes and treasure inside | 11.1 |
| 11.3 | (done) | The other forms (twin, kidney, teardrop, point, long, lobed, cluster, bar), the name hints, and the spread over every island | 11.2 |
| 11.4 | (done, #56) | Landmarks on the chart and the minimap: `ui/landmarks.js`, a picture per landmark, `I.landmarkAt` | — |

- 11.1 as built is in [STATUS.md](STATUS.md). It left three things for the
  PRs below: the `World` class is still in `world.js` (no `island-layout.js`
  yet); `story.campOn` still walks a ray from the centre; and the save
  fix-up (*Saves*, above) isn't written, because a crescent only takes land
  away. The first form that adds land, or the first shaped island that can
  hold a camp, needs them.
- 11.2 as built is in [STATUS.md](STATUS.md) too. Three things it found
  that 11.3's spread must keep to: a form with water goes only on an island
  in plain sea (the check refuses rough water round one); a carved island's
  hill is capped by how wide its land is, so a tall island made a ring
  becomes a low one unless its lagoon is put off to one side (not built);
  and a cove's bay is sized from the shore it opens through, so on a small
  island it is small.
- 11.2 gives its forms only to a handful of islands picked by hand, to judge
  them. 11.3 then runs the spread over the whole world once every form
  exists.
- The landmark PRs (4.7, 4.9, 4.11) shipped without shaped coasts.
- 11.4 needed none of the forms, so it was built first. Its design
  (*Landmarks on the chart*) is in [shipped-plans.md](shipped-plans.md).

**Done when:** wherever you sail, the islands in sight look different from
one another; Moon Island is a crescent you can sail into by moonlight;
rings, coves and crescents have water you can reach; every landmark you
have found shows its picture on the chart and the minimap; landmarks, round
islands and ports haven't changed by a point; and every island, port and
treasure angle is where it was.

---

## Phase 13: The mountain wakes (the eruption)

A mid-game set piece. The mountain behind a port town turns out to be a
volcano. You answer the town's call, and so does Sable: for once you sail
on the same side. Between you, you carry the town to the next island in
three trips, each under heavier fire and on a rougher sea. Afterwards the
town rebuilds there, the old island becomes a volcanic level, and the
refugees ask you to fetch what they left behind.

It is the first thing in the game that changes the world for good.

Decisions (open to change):
- **The town is Saltmarsh Harbor**, and it moves to **Saffron Reach**.
  See *Where* below.
- **It belongs to Sable's story**, between the relic scramble and
  *Dismasted*. It is the first time Sable drops the rivalry, and the
  reason the next chapters make sense.
- **Nobody is lost, and the run can't be failed.** The danger is to your
  hull, not to the townsfolk. Sinking costs you the trip, not the town.
- **Damage is a share of the hull**, as rogue waves are, so it is fair at
  the hull you are expected to have and still bites on a better one.
- **The town repairs your ship for free at the end**, as thanks, so the
  run never costs gold on top of hull.

### Where

| | Saltmarsh Harbor (island 6) | Saffron Reach (island 71) |
| --- | --- | --- |
| Position | 3300, 1100 | 3951, 744 |
| Radius, peak | 177u, 31u today | 139u, 97u |
| Biome | Temperate | Tropical |
| From Port Haven | 3,480u | 4,020u |
| From Mount Cinderhorn | 2,420u | 2,240u |

- They are 742u apart, centre to centre: about 430u of open channel, and
  a crossing of about 600u from dock to jetty. Short enough for three
  round trips, long enough for things to go wrong.
- Saltmarsh is in Mount Cinderhorn's part of the sea, with small volcanic
  islands round it (Willow Rest is 1,070u off). The town calls it
  *"Cinderhorn's little sister"* afterwards.
- It sits on the way to chapter VI, so the eruption happens where the
  story is already sending you.
- Neither island is in rough water or home waters, and no race course or
  landmark is near.

**The mountain has to be there first.** Saltmarsh's hill is 31u high
today: nobody would call it a mountain. Raise the island's `peak` to
about 95u in `world.js`, keeping the `rng()` call so nothing else in the
world shifts. An island's coast comes from its radius, not its peak, so
the shore and the dock should stay put: check that they do, and look at
where the town's houses land.

**Omens**, so the eruption is a surprise but not a cheat. All small:
- a wisp of "cloud" that always sits on the summit;
- harbour talk at Saltmarsh: warm springs, the well tasting of matches,
  goats that won't graze the top;
- from Journal IV on, a low rumble now and then while docked there.

### When

It opens when all of these hold:
- the relic scramble is over (`rival.chapter >= 5`), which means Journal V
  is found and the hull is at least 2;
- a new day has started since the last meeting with Sable;
- nothing else of Sable's is live.

*Dismasted* (chapter 5's encounter) then waits until the eruption is done.
`rival.chapter` is **not** renumbered, so saves stay as they are; the
eruption keeps its own state (see *Saves*).

| chapter | Next encounter | Opens when |
| --- | --- | --- |
| 4 | 5 Relic scramble | Journal V |
| 5 | **The mountain wakes** | A new day |
| 5 | 6 Dismasted | Journal VI, Hull 2, **the eruption done** |

An old save that is already past chapter 5 gets the eruption at the next
chance. Sable's lines have a second set for when you are already friends.

### The call

1. **Smoke.** Within about 2,500u of Saltmarsh, or at the next port you
   dock at: a boom from over the horizon, a column of smoke that wasn't
   there, the town's bell. A tracked quest appears, *"Smoke over
   Saltmarsh"*, with a mark on the chart. At ports it is the top card on
   the Quest Board.
2. **No clock.** The mountain smokes and rumbles until you come. Nothing
   is lost by finishing what you were doing first.
3. **Arrival.** Within about 500u, the run begins. The Redwing comes in
   from the other side under full sail. Sable hails you: no race today,
   there are people on that dock. Sable's theme plays, then gives way.

### The evacuation

Three trips. A trip is: take townsfolk aboard at Saltmarsh's dock, cross
to a jetty of fishing boats on Saffron Reach's near shore, put them
ashore, come back. Sable does the same, half a trip out of step, so you
pass the Redwing in mid-channel each way.

- **Boarding and landing:** come alongside under 6 kn and hold the prompt
  (*"Take townsfolk aboard"*, *"Put them ashore"*) for about 4 s. The port
  menu does not open. Nothing is aimed at a boat while it is alongside.
- **A loaded boat is heavier:** about 10% slower and slower to turn, so
  the loaded crossings are the hard ones and the empty runs back are a
  breather.
- **The HUD** shows the count in the race panel (`ui.setRace`): *"Safe
  ashore: 24 of 90. You 14, Sable 10."* The numbers always work out: what
  you don't carry on a trip, Sable does.
- **Each trip is worse than the last:**

| | Trip 1 | Trip 2 | Trip 3 |
| --- | --- | --- | --- |
| The mountain | Smoke and sparks | Lava on the flank, the town's edge alight | The summit goes; ash turns day to dusk |
| Fireballs aimed at you | One every 9–12 s | One every 6–8 s, sometimes a pair | A volley of three every 5–6 s |
| Warning before each lands | 3.5 s | 3.0 s | 2.5 s |
| Stray fireballs in the channel | Few | Some | Many |
| The sea | Severity 1: a heavy swell | Severity 2: steep chop | Severity 3: as bad as the Reach |
| Seeing | Clear | Haze | Ashfall: about 250u |
| Set piece | — | — | The flank slides into the sea: one great wave |

The empty run back after a trip already has the next trip's sea and fire,
so the step up is felt before the boat is full again.

**Fireballs.** Built like rogue waves: announced, then dodged or paid for.
- Each one shows where it will land before it does: a glowing ring on the
  water that tightens, a streak across the sky and a falling whistle.
- **Aimed** ones lead the boat: they land where you will be if you hold
  your course and speed. Turning, reefing or letting the sails out all
  work. **Strays** fall at random in the channel so the sea looks under
  fire; they hurt the same if you sail into one.
- **A direct hit** (within about 6u of the hull) costs a share of the
  hull and starts a small fire on deck for show. **A near miss** (out to
  about 14u) costs a little, shoves the boat and throws spray over the
  camera. Outside that: a column of steam.
- **Always a way out.** A volley lands in a line across your course with
  one gap wide enough for the slowest rudder to reach in the warning
  time. The rules are a pure module, so the check proves the gap exists.
- Fireballs are pooled, with glow meshes and bloom, and **no lights
  added at runtime** (that recompiles every shader).

**The sea.** A new zone, `ashfall`, in `sea-zones.js`: a disc over both
islands and the channel, with a strength the game sets (0 at rest, rising
by trip, fading over about 20 s so the boat's motion never jumps). It
reuses rough water's swell floor and battering. Both docks get a small
calm, like the calm in a moat (`uCalm`). At strength 0 it is not there,
which is how it passes the check that no rough zone covers a port.

**The great wave**, once, on the last loaded crossing. The mountain's
flank goes into the sea behind you: a warning, Sable shouting to turn
into it, and one rogue wave (`rogue.js`) from astern. Run before it and
it costs double, as any rogue wave does. Turn, meet it bow-on with the
sails reefed, then turn back for the jetty. This is the moment the run
is remembered for.

**Sable in the run.** The Redwing is sailed by `AutoHelm` between the two
landings. Fireballs fall round her but don't damage her, except once, by
script: on trip 3 one clips her mainmast. She carries on. That is the
mast that comes down in the next chapter. Each pass in mid-channel has a
short hail: a boast on trip 1, a warning on trip 2, on trip 3 only *"Go!"*
On the last trip Sable waits at the dock for the harbourmaster, who won't
leave the bell, and is the last ship out of the ash.

**If the hull runs out.** No wreck: your last port may be the one on
fire. The screen fades; the Redwing or a fishing boat pulls everyone out
of the water; you come to at the jetty on Saffron Reach with the hull
patched to 30%. The people aboard count as Sable's, the trip is sailed
again, and no gold or cargo is lost.

**A floor between trips.** Each time you put people ashore, the town's
fishermen patch a hull that is under 25% back up to 25%. It keeps trip 3
possible after a bad trip 2 without making damage free.

**Quitting mid-run** saves the trip number. Loading puts you at the
landing you last touched, at the start of that trip.

**Everything else waits.** The sea events director sends nothing. The
weather is the eruption's own: no storm or fog starts. Parcels and other
cargo in the hold are untouched.

### Damage by hull

The quest is meant for Hull 2 with the first keel. Damage is a share of
the hull's full strength, so a stronger hull doesn't simply shrug it off,
but upgrades past the expected ones still buy something:

- **Hull:** the share falls by a tenth for each hull tier above 2, and by
  no more than 30%. Below Hull 2 can't happen: the gate needs it.
- **Keel:** counts for `keel × 0.3`. Less than in rough water (`× 0.6`),
  because this is the hull's test.
- **Rudder and sails** help the honest way: a boat that turns faster
  dodges more.

| Hull | Direct hit, no keel | Near miss |
| --- | --- | --- |
| 2 (the expected boat) | 14% | 4% |
| 3 | 12.6% | 3.6% |
| 4 | 11.2% | 3.2% |
| 5 and up | 9.8% | 2.8% |

**Targets for the whole run**: three trips, the sea's battering and the
great wave included, the patch between trips not. A test pilot tunes to
these, as `debug.cross()` does for the Reach.

| Boat | Sailed well (dodging, reefed when it's rough, bow-on to the wave) | Sailed badly (straight lines, full sail, wave from astern) |
| --- | --- | --- |
| Hull 2, keel 1 (expected) | 30–45% of the hull | Sunk once, on trip 3 |
| Hull 3, keel 2 | 25–35% | 75–90% |
| Max hull and keel | 15–25% | 55–70% |

So the expected boat finishes shaken but afloat if sailed with care, and
a maxed boat sailed carelessly still loses more than half. All the
numbers are `ERUPTION` in `config.js`. The channel is short, so most of
the cost should come from fireballs and the wave, not the battering: if
the steady wear alone passes about 10% for the expected boat, turn the
zone's wear down and keep its swell.

### Afterwards

- **On the beach.** A story card on Saffron Reach: the town counted and
  whole, the mountain burning across the water. Sable, sooty, reads out
  the tally. If you carried more, they say so, grudgingly. It goes in
  the journal's Captain Sable tab, and what you learn about them is the
  point: Sable turns toward smoke, not away from it.
- **Thanks.** The hull is repaired in full, free, there and then
  (*"Hull repaired: the town's thanks"*). You also get a keepsake to
  wear (suggested: an ash-grey neckerchief). No gold: nobody there has
  any.
- **The friendship.** `rival.flags.eruption = { you, sable }` is kept,
  and later text can lean on it: *Dismasted* (you stop for Sable because
  Sable stopped for Saltmarsh), the letter, and the Deep.

**The world changes**, and stays changed:

| | Before | After |
| --- | --- | --- |
| Saltmarsh's island | A port, temperate, a green mountain | Not a port. Volcanic, a crater, lava to the sea, a plume you can see for miles. Suggested name: **Old Saltmarsh** |
| Saffron Reach | A tropical island you could land on | The port. Suggested name: **New Saltmarsh** |
| The chart | A port mark at Saltmarsh | A volcano mark there; the port mark on Saffron Reach |
| The channel | Plain sea | Plain sea again, with pumice and steam near the old shore |

- **The new port works from the first day**: Quest Board, repairs,
  shipwright, tailor. Ports are menus, so nothing is held back. What
  grows is the look, and **it is never finished**: New Saltmarsh is a
  town going up for as long as the game lasts.

  | Refugees' quests done | What you see from the sea |
  | --- | --- |
  | 0–1 | A camp: tents, cook fires, the fishing jetty, stacks of salvaged timber. Four posts mark where the bell tower will stand |
  | 2 | Gardens dug behind the camp; the first house frames; the tower's first stage, in scaffolding |
  | 3–4 | The first finished houses among the frames; a crane on the quay; the tower at its full height, scaffolded, its belfry empty |
  | 5 | The bell hangs in the tower, **still in its scaffolding**, and rings when you dock. About half the houses are finished; the rest are frames, with ladders, timber and a few tents still standing |

  - The last look is where it stays. No quest and no passing of days
    takes the scaffolding down.
  - At night: lit windows in the finished houses, lanterns hung on the
    scaffolding, and the camp's fires.
- **The old island at sea** uses the parts built for Mount Cinderhorn
  (`sea-volcano.js`, 4.9) at a smaller size: the crater's rim, the lava
  river, the smoke. The old dock and a few roofs still show through the
  ash on the harbour side.
- **How it is done:** the world is still generated from its seed. Both
  islands get a dock at generation (the second placed with its own RNG,
  like the wreck, so nothing else moves), and `world.applyEruption()`
  swaps the two islands' roles when the save says the eruption is done.
- **Everything keyed to the port follows it** from island 6 to island
  71: the Quest Board, parcels addressed to Saltmarsh, the last port for
  wrecks, the discovered set, the ports that have cheered a firework,
  where Sable refits and visits, where a sighting is reported. One
  helper does the mapping; about ten loops over `world.ports` and thirty
  uses of `.port` need a look.

### Old Saltmarsh, the level

Once the old island is volcanic, it is landed on like any volcanic
island: with the **tempered chain** (refit 3). That is the refit of
chapter VI, so the eruption gives a second reason to earn it, and the
refugees' quests open at the same time as Mount Cinderhorn.

- It is a **generated volcanic level** (4.8: lava, crumbling basalt,
  steam vents), not a hand-built landmark, with a few pieces of its own
  in `ashore/modules.js`: the old dock as the landing, roofs half under
  ash to hop across, the stump of the bell tower, the market square
  split by a lava stream.
- Before the tempered chain, the landing line is its own: *"Still too
  hot to land. The shipwright may know a way."*
- The test climber walks it to the top, like every other level.

### The refugees' quests

Retrieve quests (built in 4.0) on New Saltmarsh's board, under their own
heading. The item is only on the island while its quest is active, rides
in the hold, and goes back to the island if you are wrecked. One at a
time, each further up the level than the last.

| # | Quest | Where on Old Saltmarsh | Needs | Reward |
| --- | --- | --- | --- | --- |
| 1 | **What floats**: fish the town's crates out of the channel | At sea, five pickups | Nothing: open the day after | Gold |
| 2 | **The seed box**, for the new gardens | The first houses above the dock | Tempered chain | Gold; gardens at the new port |
| 3 | **The harbourmaster's charts** | The harbour office, across the lava stream | Quest 2 | Gold; an uncharted island is revealed (the map-fragment variant); the town grows |
| 4 | **The shipwright's tools** | The yard, along the crumbling basalt | Quest 3 | Gold; a paint for the paint yard (suggested: cinder black) |
| 5 | **The bell** | The tower's stump, near the top, by steam vent | Quest 4 | No gold. The bell is hung in the scaffolded tower; the port rings it when you dock. The town has its voice back, and goes on building |

- Quest 1 needs no landing, so there is something to do for the town on
  day one, before the tempered chain.
- **Later, maybe:** Sable is on the island for the bell and you bring it
  down together (`LandRace` with a new kind where finds are shared, not
  raced). Not needed for the phase to be done.

### Music and sound

- A cue of its own in `music-cues.js`, above the weather and below the
  title: urgent, like the storm's (the 1.5 s hold), rising a layer each
  trip, with Sable's theme in it once the Redwing is in sight. A quiet,
  warm version on the beach afterwards.
- New sounds: the first boom, the whistle and splash of a fireball, a
  hit on the hull, the flank coming down, the town's bell.
- Nobody can hear them from here: measure them offline and in the
  jukebox, say so in the PR, and they need the user's ears before they
  count as done.

### Saves

`state.eruption = { stage, trip, you, sable, quests }`:
- `stage`: `none` → `omen` → `called` → `run` → `done`;
- `trip`: 1–3 during the run;
- `you`, `sable`: how many each carried;
- `quests`: how many of the refugees' quests are done (the town's look).

Added in `freshState()`, defaulted in `migrate()`, copied in
`continueGame()` and written at ports, as usual. The run itself is
remembered by `saveVoyage()`. `applyEruption()` runs on load, before
anything asks the world for its ports.

### Modules

```
src/
  eruption-rules.js   pure: the trips, where fireballs are aimed, the gap in a
                      volley, what a hit costs by hull and keel
  eruption.js         the event: stages, boarding, the count, fireballs, the
                      great wave, the fade if the hull runs out, the free repair
  eruption-text.js    every line: the call, the town, the beach, the quests
  rival.js            the gate before Dismasted; the Redwing's shuttle; the mast
  rival-text.js       Sable's hails, in a rival set and a friend set
  sea-zones.js        the `ashfall` zone and its strength
  world.js            Saltmarsh's peak, both docks, applyEruption(), the camp
  config.js           ERUPTION
```

`eruption-rules.js` and `eruption-text.js` join the list of pure modules.

### Checks and tools

- **`tools/check.mjs`** gets an `eruption` group:
  - every volley, at every trip, leaves a gap the slowest rudder can
    reach in the warning time, loaded;
  - the damage table: shares fall with hull tier, never by more than 30%;
  - the two islands are where this plan says, far enough apart, and
    clear of rough water, home waters and the landmarks;
  - Saffron Reach is not the relic scramble's island, a refit fitting's
    island or an active quest's target when the eruption opens (or the
    event waits);
  - a save from before loads with `eruption.stage === 'none'`, and a
    `done` save has its port-keyed state on island 71;
  - the `seazones` rule "every rough zone has a port within 2,000u"
    still holds for the Cinder Rip with the port moved (it is nearer).
- **Debug:** `tidewake.debug.eruption('omen' | 'call' | 1 | 2 | 3 |
  'done')` jumps to a stage beside the dock; `debug.evacuate({ badly:
  true })` is the test pilot: it sails the whole run and says what each
  trip cost and to what.
- **Gallery:** a subject `eruption` (`trip: 0–3`, and `after: true` for
  Old Saltmarsh), the new port's four looks, and a sheet of all of them
  under each light. The ash sky is judged there, not in the game.

### Phase 13 in smaller PRs

| PR | Branch | What it adds | Depends on |
| --- | --- | --- | --- |
| 13.1 | (done, #75) | Saltmarsh's mountain and its omens; both docks; `eruption-rules.js`, `ERUPTION` and the `eruption` check. Nothing erupts yet | — |
| 13.2 | `feature/eruption` | The call, Sable, the three trips, fireballs, the `ashfall` zone, the great wave, the damage targets and the test pilot, the beach, the free repair, the port moved to a camp on Saffron Reach, the old island burning at sea (not yet landable), the music and sounds | 13.1, 4.9 (the volcano's sea art), the text written and approved |
| 13.3 | `feature/old-saltmarsh` | Old Saltmarsh as a level with its town pieces; the five refugees' quests; the new town growing | 13.2 |

13.2 is the big one and can't sensibly be split: a run without its
aftermath leaves the world half changed.

**Done when:** the call reaches a player wherever they are and waits for
them; the three trips feel worse each time and the test pilot hits the
damage targets; sinking never loses the town, gold or cargo; the hull is
repaired free at the end; the port is on Saffron Reach in every system
that knows about ports, in new saves and old; Old Saltmarsh can be landed
on with the tempered chain and climbed; the refugees' quests can all be
finished and the town shows it; and Sable's later chapters remember it.

---

## Phase 14: Port towns

Today every port looks the same from the sea: a pier, a lighthouse and up
to five identical huts (`buildPort` in `world.js`). You can't tell
Lanternfall from Frostharbor without reading the name. This phase gives
each of the nine ports a real town, in the style of its part of the sea,
with one feature nobody else has, and lights that come on at dusk.

Goals:
- **A town, not a camp.** A quay, streets, a square and 35–60 buildings
  climbing the hill behind the dock.
- **You know where you are.** From 400u out, by day or night, you can name
  the port from its outline alone.
- **Worth arriving at after dark.** Windows and lanterns light up at dusk,
  and a port's glow is how you find it at night.
- **Ports stay menus.** Nothing here is walkable, nothing is saved, and no
  island, dock or treasure moves.

Decisions (open to change):
- **Style follows latitude**, not biome: northern ports are British,
  southern ports Spanish Caribbean, and the middle band keeps the look of
  today's huts, grown up.
- **One feature a port**, big enough to be its silhouette (15–30u tall or
  wide; today's lighthouse is 14u).
- **The town faces the dock.** It stays within about 80° of the dock on
  either side, so the far shore stays wild and the port's treasure (placed
  at least 108° round from the dock) is never built over.

### The ports

North is −z. Positions are the game's own (`realWorld()`).

| Port | Position | Radius, peak | Biome | Style | Its feature |
| --- | --- | --- | --- | --- | --- |
| Port Haven | 0, 0 | 150u, 34u | Temperate | Home | **The clock tower** on the harbour square, its face lit at night |
| Saltmarsh Harbor | 3300, 1100 | 178u, 95u | Temperate | Home | **The bell tower**, and salt pans along the shore |
| Driftwood Landing | −4600, −1100 | 132u, 26u | Temperate | Home, in grey timber | **The upturned hull**: an old ship turned keel-up for a town hall, with houses on stilts and boardwalks over the shallows |
| Northwatch | 1300, −3300 | 158u, 38u | Tropical | Northern | **The fort and the great light**: a stone battery on the headland, and a banded lighthouse twice the height of any other |
| Coralgate | 4600, −3900 | 131u, 33u | Rocky | Northern, in pink coral stone | **The gate**: a harbour wall with a great arch over the foot of the pier; you walk into town through it |
| Frostharbor | −5700, −5500 | 130u, 28u | Cold | Northern, snowbound | **The longhall**: carved gables, a fire basket burning at each end, snow on every roof and smoke from every chimney |
| Lanternfall | −2900, 2400 | 154u, 43u | Tropical | Southern | **The lantern stair**: a long stair from the hilltop chapel to the quay, hung with hundreds of paper lanterns. The brightest port at night |
| Brightwater | −1700, 5000 | 135u, 29u | Tropical | Southern | **The bull ring**: a round arcaded arena above the town, flags round its rim |
| Windrest | 5900, 5600 | 156u, 27u | Tropical | Southern | **The windmills**: five white mills along the ridge, canvas sails turning with the wind |

- Each feature comes from the port's name where the name offers one
  (Lanternfall, Northwatch, Coralgate, Windrest, Driftwood Landing).
- The bull ring is a building only: an empty sand floor and flags.
  Nothing is staged in it.
- **Port Haven is home, so it stays small and snug** (about 40 buildings).
  It also has **Grandma's cottage**: alone on the hill above the town, with
  a garden, and one window that is lit every night, whatever the hour.
  (*"Just remember to come home."*)

### The three styles

A style is a kit: a handful of building templates, a palette and the small
things that go round them. Ports that share a style differ by palette,
material and feature.

| | Home (z between −2,000 and 2,000) | Northern (z under −2,000) | Southern (z over 2,000) |
| --- | --- | --- | --- |
| Looks like | A fishing village: today's hut, grown up | A British harbour town | A Spanish Caribbean port |
| Walls | Cream and whitewash, some timber frames | Grey and honey stone, brick, black-and-white half-timber | Whitewash and pastel stucco: ochre, coral, sky blue |
| Roofs | Steep, red tile and thatch | Steep slate, tall chimneys, gables to the street | Low terracotta tile, flat roofs with parapets |
| Windows | Small and square, with shutters | Tall sashes, bay windows on the quay | Arched, with shutters and iron balconies |
| Public buildings | A chapel with a short spire, a market cross | A church with a square tower, a customs house, a pub with a hanging sign | A white mission church with a bell gable, an arcaded plaza with a fountain |
| On the quay | Net lofts, fish racks, rowing boats | Stone warehouses, a crane, bollards and chains | Awnings, market stalls, palms in tubs |
| Lighthouse | Today's: white with a red band | Stone, with a black lantern room | White and square, with a tiled dome |
| At night | Lamps in windows, a lantern at each door | Gas lamps on posts along the quay | Lanterns strung across the streets |

- **Templates:** a cottage, a house of two storeys, a tall house of three,
  a row of three, a warehouse, a tavern, the church and the lighthouse.
  Eight a style, each with a mirrored and a recoloured variant, so a street
  doesn't repeat.
- **Sizes:** houses are 4–6u wide and 3–8u tall, against today's 3u hut.
  Check them beside a hull 1 and a hull 5 at the pier: a town must not make
  the ship look like a toy, or the other way round.
- **Frostharbor** uses the northern kit with snow on the roofs, steeper
  gables and dark tarred timber in place of stone.
- **Driftwood Landing** uses the home kit in grey, unpainted timber, with
  its waterfront row raised on stilts.

### How a town is laid out

A pure module, `town-layout.js`, turns an island into a list of lots:
where each building stands, which way it faces and what kind it is.

1. **The quay.** A stone waterfront along the shore, 60–90u long, either
   side of the foot of the pier. Warehouses and the tavern face the water.
2. **The main street** runs from the foot of the pier uphill to the square.
3. **The square**, 40–60u inland, holds the church and the market.
4. **Side streets** follow the contour of the hill. Houses stand in rows
   along them, **fronts to the sea**, so from the water you see doors and
   windows, not back walls. Rows are close near the quay and thin out to
   cottages with gardens higher up.
5. **The feature** takes the site its kind asks for: the square (clock
   tower, bell tower), the headland beside the dock (the fort), the foot of
   the pier (the gate), the hilltop or ridge (the bull ring, the windmills,
   the longhall), the shallows (the upturned hull), or a line from hilltop
   to quay (the lantern stair).
6. **The lighthouse** stays where it stands today.

Rules:
- **It comes from what exists.** The layout reads `islandHeight`,
  `edgeFactor`, `I.dock` and `I.seed`, and makes **no draws from the
  world's `rng()`**, so nothing else in the world moves.
- **Buildings stand on plinths.** Today a hut needs nearly flat ground,
  which is why towns are thin. Each building gets a stone footing sunk into
  the slope, so a row can step up a hill.
- **Nothing in the water, on the pier or on a cliff.** A lot needs ground
  over 1.5u high and a slope its plinth can take.
- **Trees keep out, gardens stay.** The town's footprint joins the
  `exclusions` list that `buildDecor` already respects; the layout places
  its own garden trees and the plaza's palms.
- **Reserved lots.** A layout can hold ground back: the slipway beside
  Port Haven's dock, for grandfather's ship (Phase 10).

### Lights at night

No lights are added at run time (that recompiles every shader). Everything
is a bright flat colour that the bloom picks up, as the jetty lamp on
Saffron Reach and the ghost ship's stern windows already are.

- **Windows.** All of a town's window panes are one mesh with one material.
  By day they are glass blue. As `night` rises from about 0.25 to 0.6 they
  turn warm yellow one by one: each pane carries its own threshold, so the
  town lights up over a minute, not at a switch. About two in three end up
  lit; the rest stay dark.
- **Lamps and lanterns.** Quay lamps, door lanterns and strung lanterns
  are one batch of glow dots a town (one draw), in the style's colour:
  warm white gas in the north, orange and red paper in the south.
- **The feature has its own light:** the clock's face, the fort's signal
  fire, the fire baskets at the longhall, lamps under the gate's arch, a
  ring of lanterns round the bull ring, and the lantern stair, which is
  several hundred dots by itself.
- **On the water.** Warm streaks under the quay lamps, drawn as flat
  quads on the sea beside the quay. Try this first; touching the ocean
  shader (as `uLantern` does for the boat) is the fallback, not the plan.
- **From far off.** At the far level of detail the lights stay and one
  soft glow sits over the town, so a port shows on the night horizon
  before its houses do.
- **Weather.** Rain and fog dim and soften the lights; they never go out.
- **With effects off** (`?fx=0`) lit windows are still plainly lit: bloom
  adds the glow, not the light.

### Life by day

Small, cheap and all for show:
- smoke from chimneys (the puffs `sea-volcano.js` already makes), thick in
  Frostharbor, thin in the south;
- flags and washing lines that fly with the wind, and Windrest's mills
  turning with its strength (the town's `update` gains the wind);
- rowing and fishing boats moored along the quay, riding the swell (the
  boats built for Saffron Reach's jetty in `sea-saltmarsh.js`);
- gulls over the quay (4.12's, if it has shipped).

Nobody walks the streets. Townsfolk are a later idea, and so are bells and
harbour sounds.

### Cost

A town replaces about 14 draw calls (five huts, a lighthouse and a pier,
each with an outline) with far more geometry. It must not cost frames.

- **Templates are built once a style and drawn as instances**, so a town
  is about a dozen draws however many houses it has: the templates, their
  outlines, the windows, the lamps, the feature.
- **Budget, as a starting point:** 16 draw calls and 30,000 triangles a
  town at full detail. Measure today's port with `debug.profile()` first,
  and `debug.bench()` sailing into Port Haven on Low before and after.
- **Level of detail** follows the streamer's three states: *near* (under
  450u) draws everything; *mid* drops the outlines and the small things
  (stalls, barrels, fences, washing); *far* (over 1,000u) draws the houses
  as plain blocks, the feature and the lights.
- **On Low:** no window mullions, half the lamps, no streaks on the water.
- **Building a town** happens when its island streams in. Keep it under a
  few milliseconds, or spread it over frames.

### What it touches

| What | Change |
| --- | --- |
| `buildPort` | Hands over to `sea-town.js`. The pier, the dock and the lighthouse's lamp and beam (`streamer.lamps`) stay as they are |
| The docked view | Check that the camera behind the port menu shows the town, not open sea |
| Fireworks | A port's cheer and the launch's finale now go up over a real town: check where they are fired from |
| **The eruption (Phase 13)** | Saltmarsh's town is the one that burns. 13.2 buries this town's roofs in ash and leaves the bell tower standing as a stump. New Saltmarsh's four looks (*Afterwards* in Phase 13) are built from the home kit with palms and awnings, plus a building set of its own: frames, scaffolding, ladders, a crane, tents. It is never finished: the bell is hung in a tower still in scaffolding, and that scaffolding is New Saltmarsh's feature, as the bell tower was the old town's. The town follows `I.port`, so `applyEruption()` moves it with everything else |
| **Grandfather's ship (Phase 10)** | The slipway's lot is reserved at Port Haven; the stages are seen against the town; "the harbor gathers" has a harbour to gather in |
| Islands with shapes (Phase 11) | Nothing: ports keep their round coast |
| The gallery's `eruption` subject | Its `town` and `dock` places show the new town; retake the `saltmarsh` sheet |
| The chart | Later (14.4): a port shows its feature as a small picture once discovered, as landmarks do (`ui/landmarks.js`) |

### Saves

Nothing is saved. A town comes from its island and the style table, so
old saves get the new towns at once.

### Modules

```
src/
  town-layout.js     pure: the quay, streets, square, lots and the feature's
                     site, from an island's heights, dock and seed
  town-styles.js     pure: the three kits as data (templates, palettes, lamps)
                     and the table of ports (style, palette, feature, size)
  sea-town.js        draws a town from a layout and a style: instanced
                     templates, windows, lamps, smoke, flags, boats, its
                     levels of detail; returns { group, outlines, detail,
                     update, dispose } like the landmarks' sea views
  sea-town-features.js   the nine features, one builder each
  world.js           buildPort calls sea-town.js; the layout half asks
                     town-layout.js for each port's footprint
```

`town-layout.js` and `town-styles.js` join the list of pure modules.

### Checks and tools

- **`tools/check.mjs`** gets a `towns` group, on the real world:
  - every port has a style and a feature, and no two share a feature;
  - every port's layout has its quay, main street, square, church,
    lighthouse and feature, and at least 30 buildings;
  - no lot is in the water, on the pier, on ground too steep for its
    plinth, or overlapping another;
  - the town stays within 80° of the dock, and the treasure is clear of it;
  - the feature can be seen from the approach: a line from 400u out along
    the dock's bearing to its top clears the hill and the other roofs;
  - Port Haven's slipway lot is free;
  - every island, port, dock and treasure is where it is today (the
    `eruption` group's list already holds this);
  - by count, every town is inside the triangle and draw-call budget.
- **Gallery:** a subject `town`
  (`gallery.show({ show: 'town', port: 'Lanternfall', at: 'quay', view: 'spot', light: 'night' })`)
  with `at=quay|street|square|feature|light` and the views `deck` (from
  400u out on the approach), `crow` and `chart` (straight down). Sheets:
  - `towns`: every port from the deck at noon, sunset and night;
  - `town-places`: one port, place by place, by day and by night;
  - `town-kits`: each style's templates side by side, beside a ship for
    scale;
  - `towns-low`: every port at night on Low.
- **The test for "unique":** the `towns` sheet with the labels covered.
  If two ports can be mixed up, one of them isn't done.

### Phase 14 in smaller PRs

| PR | Branch | What it adds | Depends on |
| --- | --- | --- | --- |
| 14.1 | `feature/port-towns` | The system: `town-layout.js`, `town-styles.js`, `sea-town.js`; the home kit; windows and lamps at night; levels of detail; the `towns` check and the gallery's `town` subject. **Port Haven** complete, with its clock tower, Grandma's cottage and the slipway's lot. Other ports keep today's huts | — |
| 14.2 | `feature/southern-ports` | The southern kit; Lanternfall and its lantern stair, Brightwater and its bull ring, Windrest and its windmills | 14.1 |
| 14.3 | `feature/northern-ports` | The northern kit; Northwatch's fort and great light, Coralgate's gate, Frostharbor's longhall; and the two home ports left: Saltmarsh Harbor's bell tower and salt pans, Driftwood Landing's upturned hull and stilts | 14.1 |
| 14.4 | `feature/port-pictures` | Each port's feature as its picture on the chart and the minimap; the lights' streaks on the water if they were held back | 14.2, 14.3 |

- 14.1 is to Port Haven what 11.1 is to Moon Island: one town, close to
  home, to judge the system by before eight more are built on it.
- 14.2 and 14.3 don't depend on each other and can be built side by side.
- **With Phase 13:** if 14.3 ships before 13.2, the eruption buries a real
  town and 13.3's New Saltmarsh grows from the home kit. If 13.2 ships
  first, 14.3 restyles what it left: the ash-covered roofs on the old
  island and the camp on Saffron Reach.

**Done when:** every port is a town with a quay, streets and a square;
you can name each one from the sea by its outline, by day and by night;
windows and lanterns come on at dusk and a port's glow shows on the
horizon; sailing into the largest town on Low costs no more than today's
port did, within a millisecond a frame; and no island, dock or treasure
has moved.

---

## Platforming feel: possible improvements

Ideas, not decisions. The on-foot controller already has coyote time, jump
buffering, variable jump height, step-up, ground snapping and a hard brake
on reversals. What's left is the shape of the jump, how easy it is to judge
depth, and forgiveness at ledges. Each one can be tried on its own; the
first three are the likeliest wins. Only playing them can say whether they
help.

Ideas 1–3 (a shadow straight down, a better jump arc, drawing between
physics steps) have shipped; their design is in
[shipped-plans.md](shipped-plans.md). These are the rest, not started.

4. **Forgiveness at ledges.**
   - Step up in the air: `tryStepUp` only runs when grounded, so a jump a
     few centimetres short catches the feet on the lip and slides down the
     wall. Allow a small one (about 0.25 m) near the apex or falling, while
     pushing into the wall. It may be why Archway's climber has three hops
     that need a second try.
   - Corner correction: a head that clips the edge of a ceiling or the
     underside of a ledge is nudged a few centimetres aside instead of the
     jump ending.
5. **Steadier camera height in jumps.** In the air the camera's height
   still follows the head, only slower (`ashore/camera.js`, `t.y`), so
   every hop bobs the view. Hold the height of the last ground stood on,
   and move only on landing somewhere higher or falling below it, so jumps
   read against a still horizon.
6. **More feedback.**
   - Dust on take-off and landing, and sand kicked up on a sharp turn at a
     run.
   - The landing squash only plays for falls over 6 m/s
     (`ashore.js`, `ev.landed > 6`); a small one on every landing makes
     plain hops feel grounded.
   - A short `navigator.vibrate` on hard landings on touch devices.
7. **Smaller things.**
   - Timers: coyote 0.1 s and buffer 0.12 s suit a keyboard; about 0.13 s
     and 0.15 s forgive a touch screen's extra lag.
   - Running: holding Shift the whole way is a chore. On a keyboard, run
     after about 0.5 s of steady walking, or make Shift a toggle. (Touch
     already runs with the stick at its rim.)
   - Gamepad: `input.js` reads none. An analog stick changes 3D platforming
     more than any tuning number.

---

## Tooling: the look-dev gallery, what's left

The gallery itself has shipped (`gallery.html`; how to use it is in
`CLAUDE.md`, its design in [shipped-plans.md](shipped-plans.md)). These ideas
are not built and not scheduled:

- **Live sliders** for the few numbers being tuned (sea colours, rim
  strength, ink width) with a "copy values" button. Hand-rolled, or a slider
  library from the CDN loaded by the gallery page only: that would be the one
  exception to "no new dependencies", so decide before building.
- **A shot list per polish pass:** agree which gallery views and sheets count
  as done, ideally with a reference image, before the work starts.
- **Before and after in one image:** keep a sheet from `main` and draw it
  beside the same sheet from the branch (today: two screenshots).
- **More subjects** as they are needed: the kraken, the rival's foot-race
  pacer, sea props placed as on an island, weather (rain, fog).
- The gallery is also where an imported model or painted texture would be
  judged, if the game ever takes assets as well as code.

---

## Delivery

One feature branch and PR per phase, matching how the repo already works
(`feature/...` → PR → merge):

| PR | Branch | Depends on |
| --- | --- | --- |
| 4.12 | `feature/ashore-critters` | Any biome (all done) |
| P10 | 10.3 and 10.4: see *Phase 10 in smaller PRs* | P2b's epilogue and the five landmarks, all done |
| P11 | 11.1 to 11.3: see *Phase 11 in smaller PRs* | — |
| P13 | 13.2 and 13.3: see *Phase 13 in smaller PRs* | P8 (Sable), P9 (zones and rogue waves), 4.8 and 4.9, all done |
| P14 | 14.1 to 14.4: see *Phase 14 in smaller PRs* | — (14.3 and 13.2 meet at Saltmarsh, in either order) |

Rows for the phases that have shipped are in [shipped-plans.md](shipped-plans.md).

**Verification each PR:** `node tools/check.mjs`, then the browser preview
(the `tidewake` entry in `.claude/launch.json`; how to drive it is in
`CLAUDE.md`):
- Load a pre-change save.
- Play the new loop end to end at desktop and phone sizes.
- Check the console for errors.
- Leave a screenshot or two on the PR.

## Risks and open questions

- **Controller feel** decides whether the platforming is fun. Budget time to
  tune it, and expose the constants in `config.js` (`ASHORE`) so they're easy
  to adjust.
- **Mobile 3D platforming** with a virtual stick is hard. Keep jumps generous
  and the camera auto-framing.
- **Story pacing:** the soft gates assume certain upgrade levels at each
  chapter. Once P2b is playable, check that a player can afford the next
  chapter's upgrades by doing side quests, without grinding.
- **Port islands:** should ports be explorable towns later? That's out of
  scope here. Ports stay menus.
- **Event frequency:** too many events make them wallpaper. Start rare,
  then tune from playtests.
- **Rough water that punishes more than it thrills:** a wreck in the Reach
  means a long sail back from port. If playtests find it frustrating, lower
  the rogue waves' damage first, and keep the look and the swell.
- **One weather for the world:** a storm that starts while you're far out
  is still blowing when you sail home, until home waters break it up. If
  that reads as odd, the next step is a storm front with a position, which
  is a much bigger change.
- **Restoration pricing:** the late-game income is a guess today. If the
  restoration takes too long, players stop before the launch, which is the
  best part. Measure income first, and keep the total within an evening or
  two of play.
- **Shapes that only read from above:** from the deck, a crescent is mostly
  a long hill. If shaped islands don't feel different at sea, lean on height
  (taper the peak along the shape) and on the signature touches before
  adding more forms.
- **Music nobody has heard:** Claude can measure a cue but not hear it,
  so every theme needs a listen on real speakers before it ships. Budget
  for listening sessions in the jukebox, and expect a round of changes per
  theme.
- **Music that wears thin:** long sails hear the same cue for minutes. If
  it starts to grate, add more rest (bed only) before adding more tunes.
- **A port that moves:** the eruption (Phase 13) is the first change to the
  world that a save has to carry. Anything that remembers a port by its
  island can be left pointing at a volcano. Find them all before building
  the run, and test with a save that has a parcel for Saltmarsh, a wreck
  whose last port was Saltmarsh, and Sable refitting there.
- **An eruption that punishes more than it thrills:** three trips under
  fire is long. If playtests find it a slog, cut the empty run back short
  (start the next trip's boarding from mid-channel) before cutting a trip,
  and lower what a direct hit costs before lowering how many fall.
- **Names:** Old Saltmarsh, New Saltmarsh and the `ashfall` zone are
  working names.
- **Towns that cost frames:** a port is the one place every player sails
  into slowly, again and again, so a stutter there is felt more than
  anywhere. Set the budget from a measurement of today's port before
  drawing a single house, and cut small things (stalls, fences, mullions)
  before cutting houses.
- **Nine towns is a lot of art:** three kits carry most of it, but nine
  features are nine hand-built models. If it runs long, ship 14.2 and 14.3
  a port at a time; a port with a town and no feature yet is still better
  than five huts.
- **Styles against biomes:** style follows latitude, but Northwatch, a
  northern port, was dealt a tropical island: palms round a British town.
  Either keep it as the odd one out, or give it a temperate biome after
  the world's `rng()` calls, as Saltmarsh's peak is raised. Look at what
  else reads a port's biome before choosing.
- **A town nobody can walk in:** a full town invites landing. Ports stay
  menus in this phase; if the towns make that feel like a locked door,
  that is the argument for explorable ports later, not a reason to build
  smaller towns.
- **Retiring the walkable wreck:** it is the first ashore level. Raising her
  removes it, so make sure nothing after the epilogue still points there
  (quests, hints, the chart's markers).

Risks the work has since settled are in [shipped-plans.md](shipped-plans.md).
