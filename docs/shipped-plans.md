# Tidewake: plans that have shipped

The original designs for work that is now built, kept for reference: the
reasoning behind the data model, the story and its writing rules, the ashore
level rules, the sea and the score. Phases 0–9, 11 and 12 are here whole; so are
the parts of later phases that have shipped (the paint yard and fireworks
from Phase 10, the town system
and Port Haven from Phase 14), all seven platforming improvements and
the look-dev gallery. Many sections end with an
*As built* or *Shipped* note on where the build differs. The code is the
source of truth where the two disagree. Current state is in
[STATUS.md](STATUS.md); designs for work still to come are in
[feature-plan.md](feature-plan.md).

Contents: [The original plan](#the-original-plan) ·
[How the codebase fitted](#how-the-codebase-fits-what-we-build-on) ·
[Phase 0, foundations](#phase-0-foundations-one-pr-no-visible-feature) ·
[Phase 1, character customization](#phase-1-character-customization) ·
[Phase 2, quests and the main story](#phase-2-quest-system-sea-only-quest-types) ·
[Phase 3, going ashore](#phase-3-going-ashore-core-loop-one-biome) ·
[Phase 4, ashore content](#phase-4-ashore-content-and-retrieval-quests) ·
[Phase 5, polish](#phase-5-polish) ·
[Phase 6, anchor refits](#phase-6-anchor-refits-biome-gates) ·
[Phase 7, a living sea](#phase-7-a-living-sea-random-ocean-events) ·
[Phase 8, the rival captain](#phase-8-the-rival-captain) ·
[Phase 9, sea zones](#phase-9-sea-zones-calm-home-waters-rough-far-waters) ·
[Phase 10, the paint yard and fireworks](#phase-10-so-far-the-paint-yard-and-fireworks) ·
[Phase 11, islands with shapes](#phase-11-islands-with-shapes) ·
[Phase 11.4, landmarks on the chart](#phase-114-landmarks-on-the-chart) ·
[Phase 12, music](#phase-12-music-that-knows-where-you-are) ·
[Phase 14.1, port towns](#phase-141-port-towns-the-system-and-port-haven) ·
[Platforming feel](#platforming-feel-what-has-shipped) ·
[The look-dev gallery](#tooling-the-look-dev-gallery) ·
[Platforming: ledges and controls](#platforming-feel-forgiveness-at-ledges-and-smaller-things) ·
[Delivery](#delivery) ·
[Risks that were settled](#risks-that-were-settled) ·
[File plan](#file-plan)

---

## The original plan

Three big features, built in an order where each one ships on its own and
the later ones build on the earlier ones:

1. **Character customization**: a creator when you start a voyage, plus a
   Tailor at every port.
2. **Quest system**: a quest board at each port. Quests send you to chart
   islands, carry cargo between ports and fetch items from islands.
3. **Going ashore**: drop anchor at an island and explore it as a separate 3D
   platforming level, looking for gold, cosmetics and quest items.

Decisions already made:
- Ashore levels are **3D, in a separate scene**. They are generated from the
  island, not walked on the real heightfield.
- Customization is available **on a new voyage and at a port Tailor**.

---

## How the codebase fits (what we build on)

| Area | Today | What changes |
| --- | --- | --- |
| `game.js` | One `Game` class with modes `title / sailing / docking / docked / wrecking / wrecked` | Add modes `creator`, `landing`, `ashore`, `embarking`. Move the ashore logic into its own module so `game.js` doesn't grow past ~700 lines. |
| `explorer.js` | Chibi explorer built from merged primitives with a hard-coded palette `C`. Legs are one static merged mesh. Arms use two-bone IK on the helm. | Build from an **appearance profile**. Swappable hair, hat and outfit parts. Articulated legs so the explorer can walk, run and jump. |
| `save.js` / `knowledge()` | `localStorage` JSON, `v: 1`, fields are added as they're needed | Bump to `v: 2` and add `profile`, `wardrobe`, `quests`, `ashore` and `hold`. Every load fills in defaults, so v1 saves keep working. |
| `input.js` | Edge-triggered actions (`sailUp`, `action`…) plus held steer/spy | Add a **movement layer**: a held 2D move vector, `jump` and `run`, and a virtual joystick on touch. Bindings change with the mode. |
| `main.js` | Renders the single `scene` | Renders `game.view.scene`, so the game can swap in the ashore scene. |
| `sky.js`, `ocean.js`, `weather.js` | Sky, ocean and rain all follow the camera | Their objects can be **moved into the ashore scene** while you're on land, so time of day, weather and the sea around the island match for free. |
| `ui.js` + `index.html` | Port sheet with Shipwright grid; title, map, pause, wreck screens | Port sheet gets tabs (**Shipwright · Tailor · Quest Board**). New creator screen, quest tracker, journal and ashore HUD. |

---

## Phase 0: Foundations (one PR, no visible feature)

Groundwork the three features share. It lands first so the feature PRs stay
focused.

1. **Save schema v2** (`save.js`, `game.js`)
   - `migrate(d)`: fills defaults for `profile`, `wardrobe: [...starterIds]`,
     `quests: { active: [], done: [], boards: {} }`, `ashore: {}` and
     `hold: []` (quest cargo), then sets `v = 2`.
   - The fields go into `knowledge()` (things that always persist) or
     `savePortState()` (things that persist when banked), following the
     current split.
2. **Game events** (`src/events.js`, a ~20-line emitter)
   - `game.emit('discover', I)`, `'dock'`, `'haul'`, `'wreck'`, `'pickup'`,
     `'ashore:enter'`, `'ashore:leave'`. The quest system and achievements
     listen for these, so they never have to patch game rules directly.
3. **View switching** (`main.js`, `game.js`)
   - `game.view = { scene, camera }` and `main.js` renders that view. For now
     it's always the sea scene.
4. **Input movement layer** (`input.js`)
   - `input.move` gives a camera-relative `{x, y}` from WASD/arrows or a touch
     stick. Also `jump` (edge-triggered), `run` (held) and
     `input.setScheme('sea' | 'land' | 'menu')`.
   - On land, Space jumps and E interacts. At sea, Space keeps its current job
     as the action key.
   - Touch: reuse the tiller's drag code for a left-hand joystick, plus Jump
     and Action buttons on the right.
5. **Articulated explorer** (`explorer.js`)
   - Split the merged leg mesh into per-leg `hip → knee` groups (with
     boot/sock/shin parts) and give the arms a free-swing mode when they
     aren't gripping.
   - `explorer.setPose('helm' | 'ground' | 'preview')`. The helm pose keeps
     today's IK behaviour exactly.
   - Procedural cycles for ground mode: idle, walk, run, jump-rise, fall,
     land squash, plus an optional ledge-hang.

**Done when:** the game plays exactly as before, an old save loads, and you
can type `tidewake.boat.explorer.setPose('ground')` in the console to see the
walk cycle on deck.

---

## Phase 1: Character customization

### Appearance profile

```js
profile = {
  name: 'Captain',
  skin: 'tone4',             // from SKIN_TONES
  eyes: { color: 'amber', shape: 'round' },
  hair: { style: 'spiky', color: 'chestnut' },
  brows: 'auto',             // follows hair colour
  face: { blush: true, freckles: false },
  hat: 'pith',               // or 'none'
  top: { style: 'vest', color: 'moss', shirt: 'cream' },
  bottom: { style: 'shorts', color: 'khaki' },
  boots: { style: 'chunky', color: 'leather' },
  neck: { style: 'scarf', color: 'red' },
  extra: 'satchel',
}
```

### Cosmetics catalogue (`src/cosmetics.js`)

Each item has an `id`, a `slot`, a `name`, a `source` and a `build` function or
palette reference:
- **Body (always free):** 8 skin tones, 10 eye colours, 3 eye shapes (round,
  sharp, sleepy), blush and freckles toggles.
- **Hair:** 6 styles to start (spiky, bob, long ponytail, twin buns, buzz,
  curly), 12 colours including a few fantasy ones (sea-teal, coral pink).
- **Hats:** pith helmet, tricorn, bandana, straw hat, captain's cap, none.
- **Tops:** explorer vest, sailor shirt, long coat, tank top, poncho.
  **Bottoms:** shorts, trousers, skirt, rolled cargo pants. **Boots** and
  **neckwear** (scarf, neckerchief, none).
- **Sources:** `starter` (owned from the start), `tailor` (costs gold),
  `found:<biome>` (from island chests), `quest:<id>` (quest reward). The
  rarest items are ashore-only, such as Frostspire's fur hood and the Sunken
  Temple's gold circlet.
- Colours come from **curated swatch palettes** that look good with the toon
  gradient and ink outlines. There's no free colour picker, which keeps the
  art style consistent.

### Building the explorer from a profile

- `new Explorer(profile)` and `explorer.setAppearance(profile)` rebuild only
  the merged meshes whose slots changed. Rebuilding the whole character is a
  few hundred triangles, so it's instant.
- `faceTexture({ irisColors, shape, brow, blush, freckles })` builds the
  canvas face from parameters. It already draws everything procedurally, so
  this is mostly a matter of passing values in.
- Hair styles and hats are small builder functions that return parts
  relative to the head centre `HC`. The hat and hair builders need to agree
  on a `hatFit`, so hair that would poke through a hat gets a flattened
  variant.
- **One explorer instance** is reparented between the boat, the creator
  studio and the ashore scene, so there's a single source of truth for how
  the character looks.

### Creator screen (`src/creator.js`, `#creatorScreen`)

- **Studio view:** a small studio scene (backdrop disc, key and rim light)
  with the explorer in `preview` pose, turning slowly. Drag to rotate, with a
  zoom preset for face or full body. It uses the main renderer through
  `game.view`, not a second WebGL context, which matters on mobile.
- **Layout:** a panel with tabs for **Body · Hair · Outfit · Accessories**,
  each showing swatch rows and item cards. There's also a name field,
  Randomize and Done.
  - Desktop: the panel sits on the right and the character on the left.
  - Phone: the character fills the top 45% and the panel scrolls underneath.
- **Flow:** New Voyage → creator → `startNew(profile)`. Continue skips the
  creator.

### Port Tailor tab

- Opens the same creator in **wardrobe mode**. Body features stay editable,
  you can equip owned items, and tailor items are on sale with a price
  (banked gold).
- Locked items show a silhouette and a hint, e.g. *"Found in the frozen
  north"*.
- Free to change, saved immediately.

**Done when:** a new voyage opens the creator, the chosen look shows at the
helm and through the spyglass's eye position, the look survives a reload, and
the Tailor sells and equips items. It also needs to look right at all six hull
and wheel tiers, since the explorer is repositioned per tier in
`applyUpgrades`.

---

## Phase 2: Quest system (sea-only quest types)

This phase ships quests that don't need going ashore, so the system is proven
before Phase 3. Retrieval quests are added in Phase 4.

### Data model (`src/quests.js`)

```js
// template (authored)
{ type: 'chart' | 'deliver' | 'salvage' | 'retrieve', giverRole, titleFn, textFn, rewardFn, pickTarget }

// instance (saved)
{ id, type, from: portId, target: islandId|portId, item?, reward: { gold, cosmetic? },
  acceptedDay, deadlineDay?, state: 'active' | 'ready' | 'done' | 'failed', hint: { x, z, r } }
```

### Quest types

| Type | Goal | Completes | Notes |
| --- | --- | --- | --- |
| **Chart** | Discover a named, uncharted island | On `discover` (sailing past or through the spyglass), then hand it in at any port | The map shows a **search circle** offset from the real island, so you still have to explore. Better spyglass tiers make these easier, which ties into upgrades. |
| **Deliver** | Carry a parcel from port A to port B | On docking at B | The parcel takes a **hold slot**. If you're shipwrecked it's lost and the quest goes back to port A to pick up again, the same way `pending` treasure works now. Some parcels pay a bonus if delivered within N in-game days. |
| **Salvage** | Haul up a specific sunken treasure or wreck | On `haul`, then dock anywhere | Reuses the treasure system, with a quest-only wreck spawned at a seeded spot. |
| **Retrieve** *(Phase 4)* | Bring back an item from an island | Pick it up ashore, then hand it in at the giving port | Needs going ashore. |

### Generation and the quest board

- Each port has a **board of 3 offers**, seeded by `(portId, day)` so it
  refreshes each in-game day and the same day always shows the same offers.
- Targets are chosen by distance bands (near, mid, far), with gold scaling by
  distance and danger (storms are more common far out).
- Chart quests prefer undiscovered islands. Once everything is charted they
  switch to salvage and deliver.
- Up to **3 active quests**.
- **Quest givers:** each port gets 2 or 3 named characters with roles
  (Harbormaster, Cartographer, Merchant, Old Salt). These are flavour text and
  a portrait, not 3D NPCs.
- **Main story:** the board is for side work. The main story is a separate,
  authored quest line (see *Main story: Grandfather's Journals* below).
  Smaller authored side chains per region (e.g. *"The Lantern Keeper"*) can
  come later, using the same story engine.

### Tracking UI

- **HUD tracker** under the hull panel: the pinned quest's title, a bearing
  arrow and distance. A marker also sits on the compass strip.
- **Minimap and sea chart:** target rings, search circles and port flags.
  Tap or click a quest on the chart to pin it.
- **Journal** (`J` / pause menu): lists active and completed quests and lets
  you abandon one.
- **Hand-in:** happens automatically on docking, with a banner and the reward
  toast before the port sheet opens. Gold is banked straight away, since
  docking banks gold anyway.

**Done when:** you can take chart, deliver and salvage quests from boards,
follow them on the HUD and map, hand them in, and get gold or cosmetics.
Wrecking with a parcel aboard handles it correctly, and everything persists
across reloads.

### Main story: Grandfather's Journals

**No names.** The grandparents are never named, so players can picture their
own. He is only ever "your grandfather", "Grandpa" or, to the townsfolk, "the
old captain". She is "your grandmother" or "Grandma". His ship stays unnamed
too ("your grandfather's ship", "the wreck"), because a ship's name would
point back to him. The journals are signed with a simple sign-off and no
name. NPCs never say his name, and no portraits show either grandparent's
face.

**The player is "grandchild".** The story never assumes the player's gender,
so any captain the creator makes fits. Story text speaks to the player as
"you", NPCs use the captain name chosen in the creator, and the journals say
"my grandchild" or "the little one". No text uses he/she for the player.

**Premise.** The player is the grandchild of a famous explorer whose ship went
down on the rocks just off Port Haven years ago. The town gives you a little
boat, and your first errand is to sail out to your grandfather's wreck.
Aboard you find Journal I and his old brass spyglass. The journal admits that
the old man had a habit of leaving his journals behind wherever he set them
down, and that they're scattered across the archipelago. Each one fills in
more of his life. Together they build to the twist: for all the bravado of
an adventurer's life, he secretly longed for home and his family.

**Structural idea: the wreck is the twist.** The wreck is a stone's throw
from Port Haven. Early on that reads as bad luck. The last journal reveals
that he had finally turned for home, so he wasn't setting out when he sank.
He was a few hours from his own harbour. The very first location becomes the
emotional payoff, and an epilogue sends the player back there.

#### Chapters

Journals are ordered by distance from home, so the story drives the player
outward at the pace the upgrades allow. Each journal ends with a clue that
puts a **search circle** on the chart for the next one, the same mechanic as
chart quests. The tone moves from bravado, to a few cracks, to longing.

| # | Where | Gate (soft) | Beat |
| --- | --- | --- | --- |
| Prologue | Port Haven | New voyage, after the creator | Short parchment story cards. Grandma, or an old harbormaster who sailed with your grandfather, hands over the boat. *"Your grandfather's wreck is just past the point. Go and pay your respects."* This replaces the first tutorial toasts: sailing to the wreck **is** the tutorial for sails, steering and wind. |
| I | Grandfather's wreck, a hand-placed wreck on rocks near Port Haven | None | Search the wreck → **Journal I + Brass Spyglass** (spyglass tier 1, free). Grand, boastful tone: the thrill of the open sea. Admits he left "the rest of my scribblings" across the isles. Clue to II. |
| II | A nearby island camp (temperate) | Base boat | First voyages, naming islands. A throwaway line about missing his wife's cooking. |
| III | The Elder Grove | Sails 1 (+ Anchor 0 once ashore) | He's carved his family's initials into the great tree, and plays it off as a joke. |
| IV | Archway Isle | Rudder 1 (+ Anchor 1) | A near-death squall. He writes a letter home and then doesn't send it. |
| V | Sunken Temple Isle | Hull 1–2 (+ Anchor 2) | Treasure, fame, his proudest discovery. Ends on *"and no one to show it to."* |
| VI | Mount Cinderhorn | Keel 2 (+ Anchor 3) | He counts the birthdays he's missed, including the year his grandchild was born. |
| VII | Frostspire, at the far north | Hull/Keel 3, storms (+ Anchor 4) | The coldest, loneliest entry. He decides the adventure isn't worth what it cost. *"I am going home."* |
| Epilogue: "The Letter Home" | Back to the wreck, then Port Haven | All journals | The wreck now has a newly searchable sea chest (story flag). Inside are the unsent letters and a gift for the family. A **deliver** quest takes them to Grandma in Port Haven. Closing story cards end on the realisation that he was almost home. **Reward:** his red scarf and pith helmet (unique cosmetics) and the title *Wayfarer*. Free roam continues afterwards. |

The exact clue locations for II–VII are seeded, but they're fixed per world
because `WORLD_SEED` is fixed. Each chapter's search circle is wide enough
that the chart, the spyglass and actually exploring all matter.

#### How it plugs into the quest system

- **Story track:** `src/story.js` holds chapter data: location, clue text,
  journal text, rewards and the flags each chapter needs. Story quests are
  normal quest instances with `type: 'story'`. They **don't use any of the 3
  side-quest slots**, are always pinned by default, and can't be abandoned.
- **Grandfather's camps** (Phase 2 version): each journal island gets a small
  beach camp prop (tent, flag on a pole and a cairn) that you can see from
  the sea. Sailing slowly near it gives **Search the camp** → the journal,
  using the same interaction as hauling treasure. That way the whole story is
  playable before going ashore exists.
- **Journal reader:** the Journal screen (`J`) gets two tabs, **Quests** and
  **Grandfather's Journals**. The journals tab shows parchment pages in a
  handwriting font (e.g. Caveat from Google Fonts), and pages you haven't
  found yet appear as torn stubs. Finding a journal opens it once right away,
  and you can reread it any time.
- **Spyglass change:** shipwright spyglass tier 1 is no longer sold. The card
  reads *"Find your grandfather's spyglass"* until Journal I is found, and
  tiers 2–5 are bought as usual. The *"Buy a spyglass at a port"* hint in
  `game.js` changes to point at the wreck.
- **Save:** `story: { chapter, journals: [ids], flags: {...}, seenCards: [...] }`.
  Journals are saved the moment you find them, and are never lost in a
  shipwreck. The spyglass reward sets `upgrades.spyglass = max(current, 1)`.
- **Existing saves:** saves from before the story start at Chapter I. If they
  already own a spyglass, they still get Journal I at the wreck, but no
  duplicate spyglass.
- **World placement:** the wreck and camps are added **after** island
  generation, using their own seeded RNG. Drawing from the world's `rng()`
  stream would reshuffle every island and break existing saves and charts.
  The wreck needs collision rocks like the arch so you can't sail through it,
  plus its own entry on the minimap and chart.

#### Writing

- Each journal is about 150–250 words in the grandfather's voice, about 1,500 words for
  the whole story. The writing is the heart of this feature, so drafting all
  eight is a separate task to review before any code depends on them.
- The prologue and epilogue use 3–5 short story cards each: parchment, a
  simple painted-style illustration made from CSS/SVG shapes, and tap or
  Space to advance.

#### Later phases

- **Phase 3:** the wreck becomes the **first ashore level**, a short,
  safe tutorial walk across the broken hull to the captain's cabin in the
  torn-off stern. It teaches moving and jumping right after the sailing
  tutorial.
- **Phase 4:** journals III–VII move from the beach camps into the
  corresponding landmark levels' vaults. The camp stays as the landing spot,
  with a note pointing inland. Journal II stays at a beach camp so early play
  doesn't depend on platforming skill.

---

## Phase 3: Going ashore (core loop, one biome)

### Unlocking it: grandfather's anchor

You can't go ashore until your ship carries an anchor, and the anchor is his.

1. **Trigger:** buying the **Oak Planking** hull (hull tier 1, 120 gold).
   The shipwright says something like *"A hull this sound can carry a proper
   anchor. Your grandfather's ship had the finest in the harbor, and it'll
   still be on the bottom by the wreck."* Saves that already own hull 1 or
   better get the quest the next time they dock.
2. **Quest:** "Grandfather's anchor". It works like the main story: always
   tracked, takes no side-quest slot, and can't be abandoned. It runs
   alongside whatever journal chapter you're on.
3. **Salvage:** a marked spot on the seabed beside the wreck, using the same
   haul interaction as salvage quests. If you're shipwrecked while carrying
   it, it sinks back to that spot.
4. **Fitting:** dock at any port and the shipwright fits it for free. A
   "Found!" pop-up shows the anchor and explains how to go ashore.
5. **On the boat:** the anchor hangs at the bow on every hull tier. It drops
   on its chain when you go ashore and is hauled back up when you return.
6. **Before you have it:** slowing near an island's coast shows a hint instead
   of the action: *"You'll need an anchor to go ashore."*

Save: `story.flags.anchor = 'quest' | 'aboard' | 'fitted'`.

### Landing flow

1. Once the anchor is fitted, sailing slowly near any non-reef, non-port
   island's coast (within ~40u of the shore and slower than 6 kn) shows the
   prompt **Drop anchor & go ashore**.
2. The boat anchors: sails are furled, the boat is pinned in place, and it
   **can't be damaged while anchored**. The game saves the voyage.
3. The screen fades. `Ashore.enter(I)` builds the level, moves the sky, ocean
   and weather objects into the ashore scene, sets `game.view`, reparents the
   explorer in `ground` pose and switches the input scheme to `land`.
4. You start on a beach next to a beached rowboat. Walking up to the rowboat
   and pressing E, or choosing **Return to ship** from the pause menu, reverses
   the steps. You end up back aboard, anchored where you were.
5. If you quit while ashore, Continue puts you back aboard the anchored ship.
   Pickups are saved as they happen, so nothing is lost.

### Level generation (`src/ashore/levelgen.js`, `modules.js`)

- **Deterministic** from `I.seed`, `I.biome`, `I.r`, `I.landmark` and the
  quests that are active.
- **Module stitching:** a graph of 6 to 12 **room modules**, each with entry
  and exit sockets, placed along a route that climbs from the beach to a
  **summit or vault**. One or two **side branches** hold the secret cosmetic
  chest.
- **Module types:** beach start, stepping stones over water, broken ruins
  (columns and lintels), tree-top hops, cliff ledges, rope bridge, cave
  passage, vista summit. Each biome reskins and extends the pool.
- **Difficulty** scales with distance from Port Haven and island size: gap
  widths, moving platforms, crumbling platforms, slippery ice.
- **Geometry:** merged toon parts per module, reusing `props.js` (trees,
  rocks, pillars, chests, arch) plus new platform pieces. Coins use
  `InstancedMesh`. The level is disposed on leave.

### Character controller (`src/ashore/controller.js`)

- Custom kinematic controller, no physics library: there's no build step and
  rapier/cannon are heavy for this.
- **Capsule vs.** axis-aligned boxes, oriented boxes, vertical cylinders and a
  low-res ground heightfield. The colliders are generated alongside each
  module's geometry.
- **Movement feel:** acceleration and friction, camera-relative movement,
  coyote time (0.1s), jump buffer (0.12s), variable jump height, air control,
  a step-up for small ledges and a slope limit. Moving platforms carry the
  player.
- **Falling** into water, lava or the void fades out and respawns you at the
  **last checkpoint** (lanterns you light by walking past). There's no health
  ashore, which keeps the game's no-combat tone.
- **Camera:** a third-person orbit reusing the sea camera's drag and pinch,
  with auto-follow behind the player when they move, collision pull-in
  against level geometry and a slight look-ahead.

### Pickups (first pass)

- **Coins and gold caches** go into the hold, so they're at risk until you
  bank them at a port, just like the sea economy today.
- **Cosmetic chests** (one per island, one-time) unlock an item from that
  biome's pool straight away. They are **never lost** on a wreck.
- Per-island progress is saved: `ashore[islandId] = { coins: bitset,
  chests: [...], visited: true }`.
- The sea chart marks islands as *explored* or *chest found*.

### First biome

Phase 3 ships **temperate** only, to prove the loop end to end. Other islands
show the prompt but say *"Too treacherous to land (coming soon)"*. Another
option is to allow only temperate islands at first.

**Done when:** buying the Oak hull starts the anchor quest, hauling and
fitting it unlocks landing, and you can land on any temperate island, platform to its summit,
collect coins and a cosmetic chest, return to the ship and bank the coins. It
should run at 60fps on desktop and stay playable on a phone with the touch
stick.

---

## Phase 4: Ashore content and retrieval quests

**Shipped**, the crabs and gulls (4.12) last: their design, as built, is
*Crabs and gulls* below. What was built is under Phase 4 in [STATUS.md](STATUS.md).

- **Biomes:**
  - Tropical: palm-top hops, tide pools, rope bridges.
  - Cold: ice that slides, snow pines, wind gusts.
  - Volcanic: lava, crumbling basalt, steam vents that launch you (the
    launch mechanic is built here, not in the Elder Grove).
  - Rocky: sheer ledges, arches, sea-stack hops.
- **Landmark levels:** bigger, partly hand-authored set pieces, each holding
  a unique cosmetic and one of the grandfather's journals (III–VII move here
  from the beach camps).
  - Sunken Temple: flooded ruins.
  - Frostspire: a vertical climb.
  - Mount Cinderhorn: a crater descent.
  - Elder Grove: the canopy.
  - Archway Isle: a cliff traverse.
- **Retrieve quests:** the quest item spawns at the vault or end of a branch
  only while the quest is active. It's carried in the hold, and a wreck
  returns it to the island. A variant, *"Find the lost map fragment"*,
  reveals an uncharted island when you hand it in, which links ashore play
  back to charting.
- **Gentle obstacles:** crabs that bump you back and gulls that swoop, but no
  combat.

### Phase 4 in smaller PRs

Phase 4 is too big for one PR. It ships as the pieces below, in this order.
Each one is playable on its own and leaves `main` working.

Two rules hold for every piece:
- **A biome PR ships with its anchor refit** (Phase 6), so the biome is
  gated the moment it can be landed on.
- **A landmark PR also rebuilds that landmark's sea view** to the standard
  of the Elder Tree (`src/elder-tree.js`): a detailed, hand-built model that
  reads from far off and has life in it (movement, weather of its own,
  something at night). Today the other four are a few props: ten pillars, one
  arch, some smoke puffs and extra ice.

| PR | Branch | What it adds | Depends on |
| --- | --- | --- | --- |
| 4.0 | (done, #20 and the retrieve quests) | The Elder Tree at sea; the vault; retrieve quests and the map fragment | P3 |
| 4.1 | (done, #33) | The Elder Grove as a walkable level: beach, old wood, roots and vault, the trunk spiral, the owl hollow, the owl bough, the crown. No story yet: Journal III stays at the camp | 4.0 |
| 4.2 | (done, #34) | The note in the tent, Journal III at the carving, the flower crown in the crown chest, the owl guide and its hoot, fireflies at night. Chapter III points at the level | 4.1 |
| 4.3 | (done, #35) | The refit system (Phase 6): `upgrades.anchor`, the shipwright's refit quest, the fitting at a vault, the anchor model per tier, the per-biome "can't land" lines. No new biome yet | 4.0 |
| 4.4 | (done, #37) | Rocky islands (sheer ledges, arches, sea-stack hops) and the grapnel refit, tier 1 | 4.3 |
| 4.5a | (done, #39) | Archway Isle as a walkable level: the U-shaped island, the cliff traverse round the bay, the storm cave vault, the seaward stack; the great arch rebuilt at sea. No story yet | 4.4 |
| 4.5b | (done, #45) | Archway Isle's story: Journal IV at the keystone, the sou'wester, the storm lantern; the crab report quest and the crab pin | 4.5a |
| 4.6 | (done, #57) | Tropical islands (palm-top hops, tide pools, rope bridges) and the coral flukes, tier 2. Sable's relic scramble moves here | 4.3 |
| 4.7 | (done) | The Sunken Temple: flooded ruins, Journal V, the gold circlet; the temple rebuilt at sea | 4.6 |
| 4.8 | (done, #67) | Volcanic islands (lava, crumbling basalt) with the steam-vent launch, and the tempered chain, tier 3 | 4.3 |
| 4.9 | (done, #71) | Mount Cinderhorn: the crater descent, Journal VI, the smoked goggles; the volcano rebuilt at sea | 4.8 |
| 4.10 | (done, #70) | Cold islands (ice that slides, snow pines, wind gusts), with the slide and the gust built for any level, and the ice spikes, tier 4. Until 4.11 Frostspire is a generated cold island | 4.3 |
| 4.11 | (done, #77) | Frostspire: the vertical climb, Journal VII, the fur hood; the spire rebuilt at sea | 4.10 |
| 4.12 | (done, #85) | Crabs that bump you back and gulls that swoop, on every biome's generated islands | any biome |

Notes:
- 4.1 and 4.3 don't touch the same files, so they can be built side by side.
- Which cosmetic goes with which landmark (after the flower crown) is a
  suggestion, to be settled in each landmark's design.
- Each landmark gets a short design file like
  [elder-grove-level.md](elder-grove-level.md) before it is built:
  [archway-isle-level.md](archway-isle-level.md),
  [sunken-temple-level.md](sunken-temple-level.md),
  [mount-cinderhorn-level.md](mount-cinderhorn-level.md),
  [frostspire-level.md](frostspire-level.md).
- 4.12 can land any time after 4.4; it is last because nothing waits on it.

### Crabs and gulls (4.12)

The plan was two lines: *gentle obstacles: crabs that bump you back and
gulls that swoop, on every biome, but no combat.* As built
(`ashore/critters.js` for the rules, `ashore/critter-art.js` for the look):

- **A bump is the whole of it.** No health, nothing dropped, no respawn. A
  bump knocks you 1.5 m with a small hop, and for the 0.45 s it lasts you
  can't steer or jump, so it is the same 1.5 m whatever you do.
- **A crab** owns a line 3 to 5 m long across a walk you take. Near it, it
  lifts its claws and sidles across to stand in your way. Touch it and it
  bumps you straight back, then runs to the far end and sulks, so the way
  is open. Three ways past without a bump: round the end of its line, past
  it at a run, or over it with a jump.
- **A gull** owns a round patch of ground and circles over it. Stay on the
  patch a few seconds and it cries, hangs in the air behind you, then
  dives at where you stood when it set off. Keep walking and it misses.
  Stand and it bumps you towards the middle of its patch. Its shadow on
  the ground shows where it is. It roosts at night.
- **Safety comes from placement, and is checked.** A bump can only happen
  where everything it could carry you to is plain ground: no water or
  lava, no drop, no ice, no gust, nothing you climb on. A crab's line has
  3.6 m of that all round. A gull bumps inwards, so its patch only has to
  be wider than a bump is long. `node tools/check.mjs critters` has every
  crab and gull on 40 islands bump a test explorer, who then steers every
  way a player might; `climb` runs the test climber to every summit with
  them about; `layout` looks over the ground round all of them on 750
  islands.
- **Islands are as they were.** Critters are placed last with dice of
  their own, so coins, caches and pieces (saved by id) have not moved.
- **One of each per biome**, told apart by colour: shore crab, rock crab,
  orange crab with red claws, cinder crab, ice crab; herring gull,
  black-backed gull, tern, sooty gull, skua.
- **Not on the landmarks.** The five hand-built levels are tuned move by
  move; Archway Isle keeps the gulls it had, which only fly off.
- **They stand down for Sable's race**, because the pacer runs the route
  at a set pace and takes no notice of them.

Ideas left out: a crab that carries a coin off (something to chase), a
gull that steals your hat for a moment, and crabs that only come out at
low tide or at night.

---

## Phase 5: Polish

The design, as it stood before it was built (2026-11-25):

- **Audio** (`audio.js`, all procedural): footsteps per surface, jump and
  land sounds, a coin chime, chest fanfare, a biome ambience bed and an
  ashore music variant of the existing score.
- **Tutorial hints** the first time you go ashore, the first time you open
  the quest board and the first time you visit the Tailor.
- **Mobile:** joystick dead-zone tuning, bigger hit targets, a lower decor
  budget on `quality: 'low'`.
- **Performance:** a profile pass covering draw calls per module, outline
  cost and geometry disposal when you leave an island.
- **README:** controls table for ashore, plus new tips.
- **Water improvements** (`src/ocean.js`, `src/waves.js`, `WAVE_DEFS` in
  `src/config.js`). The sea used to tile into a checkerboard. The first pass
  fades wave colouring with distance and varies it by region (shader only).
  Two ideas are left:
  - **Bigger features to read.** Soft cloud shadows drifting with the wind,
    darker gust bands running downwind, and a subtle tint for deeper and
    shallower water, so the eye has something larger than one wave. Shader
    only; the boat's motion doesn't change. Cloud shadows should follow the
    weather's cloud cover and fade at night.
  - **Retune the wave set.** The two biggest waves cross at about 63°,
    which makes an egg-crate, and rows of crests still show a few hundred
    metres out. Use more waves, with directions within about 40° of each
    other and wavelengths that aren't simple multiples, for long rolling
    crests. `waveHeight` runs on the CPU and the GPU from the same table, so
    this changes how the boat rides: re-check handling, storm swell, shore
    foam and the kraken. Each extra wave costs shader time (the ocean
    samples the waves five times a pixel), so measure on Low.

### As built

One PR. What differs from the design above, and the decisions taken; the
detail and the measurements are in [STATUS.md](STATUS.md).

- **Sound** lives in `src/audio/ashore.js`, mixed into `SoundSystem` the way
  `UI` and `Boat` are split. Footsteps come from the explorer's stride (a
  footfall each time `gait` passes a half) and the controller's `groundTag`,
  so they match the feet and the surface. The ambience is a table by biome
  (`AMBIENCE`); only temperate and rocky have entries, and each later biome
  adds its own line. The "ashore music variant" is the same melody walk on a
  different voice, not a second score.
- **Tutorial hints** were already in: the first-landing toast (#11) and the
  notes at the top of the Quest Board and Tailor tabs (#25).
- **Mobile:** bigger targets, and a press that lands just outside the stick
  or Jump still counts. The dead zone moved to `TOUCH` in `config.js` but
  kept its value: it can't be tuned without a phone in hand.
- **Performance:** the profile pass found nothing leaking on leaving an
  island, and platforms already merged into one mesh. What it did find: the
  sea's shader ran for water hidden behind land (it was drawn first), and
  every lantern post had a light of its own, paid for by every pixel and
  rebuilt into every shader when their number changed. Both are fixed. The
  tools stay: `tidewake.debug.profile()` and `debug.bench()`.
- **Water, bigger features:** built as designed, shader only. The depth
  tint needed to know where the shores are, so the world's shores are drawn
  into a small map at load (`shoreMap`, 1024×1024, one byte a texel); reefs
  are in it too, which makes them easier to spot from the helm. Cloud
  shadows use the sky's own cloud pattern and drift, moved to where the sun
  would throw them. `?sea=0` turns the three off for comparing.
- **Water, the wave set:** the first try, six waves within 40° led by one
  big one, got rid of the grid and read as stripes instead. The set that
  shipped has seven, with the three biggest close in size and within 36° of
  each other (all seven within 52°), so crests are long but weave and end.
  The storm swell was left alone. The colouring pass gets height and slope
  from one evaluation of each wave instead of four, which more than pays for
  the two extra waves.
- **How the boat rides** is now checked: `node tools/check.mjs ride`.

---

## Phase 6: Anchor refits (biome gates)

**Shipped** alongside the Phase 4 biomes: 4.3 built the refit system, and
4.4, 4.6, 4.8 and 4.10 each added a tier. What was built is under 4.3 in
[STATUS.md](STATUS.md).

Grandfather's anchor is the key to going ashore, so it also becomes the key
to each new biome. Instead of the shipwright selling new anchors, they
**refit grandfather's anchor** a piece at a time. That keeps the story thread:
by the end it is still his anchor, just one that has been everywhere.

This replaces the Phase 3 placeholder (*"too treacherous to land on (yet)"*).
When a biome ships in Phase 4, it ships with its refit, so the two phases
interleave: each Phase 4 biome PR adds one refit tier.

### Tiers

The order follows the main story: each refit opens the biome of the next
journal's landmark, so the refits and the journals move outward together.
The upgrade each tier needs matches that chapter's soft gate.

| Tier | Refit | Unlocks | Next journal | Shipwright needs | Small perk |
| --- | --- | --- | --- | --- | --- |
| 0 | Grandfather's anchor (as found) | Temperate | III, The Elder Grove | The anchor quest (done) | — |
| 1 | Grapnel arms | Rocky | IV, Archway Isle | Gold + Rudder 1 + a fitting from a temperate vault | Landing range grows from ~40u to ~55u from shore |
| 2 | Coral flukes | Tropical | V, Sunken Temple Isle | Gold + Hull 2 + a fitting from a rocky vault | Drop anchor at up to 8 kn instead of 6 |
| 3 | Tempered chain | Volcanic | VI, Mount Cinderhorn | Gold + Keel 2 + a fitting from a tropical vault | Anchor holds in storms (see *Sea time while ashore* under Risks) |
| 4 | Ice spikes | Cold | VII, Frostspire | Gold + Hull 3 + a fitting from a volcanic vault | Anchor art becomes gilded, a visible trophy |

- **The loop:** exploring a biome turns up the fitting that opens the next
  one. The fitting spawns in the vault of the nearest island of the right
  biome only while the refit quest is active, using the Phase 4 retrieve
  mechanic. It is **never lost** in a wreck, like story items.
- **Refit quest:** works like the anchor quest. It is always tracked, takes
  no side-quest slot, and puts a search circle on the chart. The shipwright
  explains it when you can afford the hull or keel the tier needs.
- **On the boat:** each tier changes the anchor model at the bow, so you can
  see your progress.
- **Locked biomes** show *"Your anchor won't grip bare rock. Ask the
  shipwright."* (wording per biome) instead of the generic line.
- **Save:** `upgrades.anchor = 0–4`. `story.flags.anchor` stays as the
  original quest flag.

**Interplay with the main story:** Phase 4 moves journals III–VII into
landmark levels, so refit tiers become story gates too. That is deliberate:
finding a journal and refitting the anchor are the two halves of each
chapter. Difficulty still rises within a biome by distance from Port Haven,
so Archway Isle, the first rocky level most players reach, should be tuned
gentler than the rocky islands further out.

**Done when:** each landable biome needs its refit, refits are fitted at any
port, the anchor model changes per tier, and an old save with anchor `fitted`
starts at tier 0.

---

## Phase 7: A living sea (random ocean events)

The ocean should feel inhabited between islands. A small **event director**
rolls for an encounter every few minutes of sailing and places it ahead of
the ship, close enough to see but not in your path.

**Shipped** (see [STATUS.md](STATUS.md)): all of it. What was built differs
from the text below in a few places: bounties need the kind's own hour and
weather; a bottle's first message is a letter to carry, then charts and
notes; the ghost ship's chain leads to an island you can already land on
(there is no hand-built cove); and Sable's encounters keep their places and
only take their moment from the director. The link to Phase 9's sea zones
waits for Phase 9.

### Event director (`src/sea-events.js`)

- **Rolls** about every 3–6 minutes of sailing time, never while docking, in
  a race or during the rival's scenes. There's a cooldown so two events never
  overlap.
- **Weighting** by region (latitude, like `biomeFor`), time of day, weather
  and story progress. Rare events have a pity timer so everyone sees them
  eventually.
- **Placement:** 150–300u away, off the bow quarter, and never on an
  island. Events last 30–120 seconds, then dive, sail off or fade.
- **Seeded RNG of its own**, so it never touches the world's `rng()` stream
  (same rule as the wreck and camps).
- **"Witnessed"** means it came within ~80u, or you held it in the spyglass
  for 2 seconds. Better spyglasses can witness events from further away,
  which gives spyglass upgrades a second job.
- Emits `game.emit('sighting', { kind, x, z, day })` for quests and the log.

### Events

| Event | Where and when | What happens | Interaction |
| --- | --- | --- | --- |
| **Whale** | Temperate and cold, any weather but storms | Spout visible from far away, then a slow breach with a big splash | Sail alongside slowly to stay with it; it sounds with a tail-flip |
| **Dolphin pod** | Tropical and temperate, clear or breezy | 4–8 dolphins leaping in arcs | Sail fast (>12 kn) and they ride your bow wave, giving a small speed boost while they stay |
| **Ghost ship** | Any region, **night only**, likelier in fog, rare | A pale, see-through ship with green lanterns sails silently past | Follow it and it leads you somewhere (a hidden salvage spot); it fades at dawn or if you get too close |
| **Sea turtles** | Tropical, daytime | A slow line of turtles surfacing | Sail slowly through them without touching any |
| **Glowing bloom** | Warm waters, night | The sea glows blue around you, and your wake glows too | Visual only, a reward for sailing at night |
| **Waterspout** | Storms | A spinning column that drifts across the sea | A hazard to steer around; hull damage if you sail into it |
| **Iceberg calving** | Cold | A berg sheds a slab and leaves new floating ice | Visual, plus a short-lived collision hazard |
| **Message in a bottle** | Anywhere, uncommon | A glinting bottle bobbing on the swell | Haul it up: lore, a treasure hint, or a report quest |

Start with **whale, dolphins and ghost ship**. The rest can follow one at a
time.

### Sightings log

- A third Journal tab, **Sightings**, with a card per event kind: a drawing,
  how many times you've seen it and where you first did. Unseen kinds show as
  silhouettes with a hint (*"Seen on foggy nights"*).
- Milestones give cosmetics, e.g. a whale-tail pendant for five whales, or a
  lantern hat for the ghost ship.

### Report quests (new quest type `report`)

Seeing an event can start a quest to tell someone about it:

- **On first sighting** of a kind, or on any sighting a port has asked for,
  you get *"Report the whale sighting to the Cartographer at [port]. They're
  charting the migration."* Each event kind has a giver role that cares:
  - Cartographer: whales, turtles (migration routes)
  - Harbormaster: waterspouts, icebergs (hazard warnings)
  - Old Salt: the ghost ship (*"So she's sailing again…"*)
  - Merchant: dolphins (good luck for a trade run, so they pay for the news)
- **Which port:** the nearest port with that giver, so the reward depends on
  sailing there rather than on luck.
- **Stale news:** a report expires after a few in-game days. It takes no side
  quest slot, so it never crowds out board work.
- **Bounties:** boards can also post *"Sighting wanted: whales in the northern
  waters"*. While one is active, the director weights that event up in that
  area, and the map shows a search circle.
- **Hand-in** happens on docking, like other quests.
- **The first one has shipped:** Archway Isle (4.5b) has a one-off report
  quest, the upside-down crabs under the arch, reported to a naturalist (see
  [archway-isle-level.md](archway-isle-level.md)). It lives in
  `src/reports.js`: `sight(kind, at)` starts a report, kept in
  `state.quests.reports`, and it emits `sighting`. Phase 7 builds on that
  instead of starting it.

### Ghost ship side chain (later)

The ghost ship is a natural fit for the *"small authored side chains"* idea
in Phase 2. Seeing it three times unlocks a short chain: follow it to a hidden
cove, find the captain's log ashore, and learn why it can't make port. It can
use the same story engine as the journals.

### Ambient life

Cheap, always-on touches that don't count as events: gulls that follow the
boat near land, fish jumping in calm water, and seabirds circling over reefs.

**Done when:** whales, dolphins and the ghost ship appear with the right
weighting, the Sightings tab records them, a first sighting starts a report
quest that pays out at the right port, and events never stack up or appear
inside islands.

---

## Phase 8: The rival captain

A rival captain who keeps turning up, challenges you to races at sea and on
land, and has a story of their own that you piece together one encounter at
a time. It ends with you saving them from a kraken.

### Who they are (draft, open to change)

- **Captain Sable** (working name). About your age, sails alone in the
  *Redwing*, a fast ship with **crimson sails**, so you can recognise them
  from a long way off. The Redwing is rigged to match your own upgrades (and
  never worse than a Clipper Rig on an Oak hull), so she grows as your ship
  does.
- **The link to your story:** Sable's grandmother was your grandfather's
  great rival. The two of them raced each other across the isles for decades.
  Sable grew up on those stories and was raised to beat "the old captain's
  line". Now that the old captain is gone, you are the next best thing.
- **The mirror:** your grandfather learned too late that fame wasn't worth
  what it cost. Sable is still in the middle of that mistake: no crew, no
  home port (they sold the family house to buy the Redwing), and nothing but
  the next win. The rival story is the same lesson as the journals, seen from
  the outside, and this time you get to change the ending.
- **The tie-in:** one of the unsent letters in the epilogue sea chest is
  addressed to Sable's grandmother. Delivering it to Sable is what opens the
  final chapter.

Sable follows the main story's rules: the grandparents are never named (to
Sable, he's "your grandfather" or "the old captain"), and nothing assumes
the player's gender.

### Encounters

Encounters are gated like journals, by story chapter and upgrades, so Sable
keeps pace with you. **The story moves on whether you win or lose.** Winning
gives gold and a different line of dialogue, and the final chapter remembers
your record.

| # | Name | Where | Challenge | What you learn |
| --- | --- | --- | --- | --- |
| 1 | Crossed bows | Off Port Haven, after Journal I | Sable cuts across your bow and dares you to a short race to the point | Sable knows exactly who your grandfather was |
| 2 | Open water | Between two mid-range ports | A buoy race through 3 checkpoints, where reading the wind matters | The two grandparents raced each other for decades |
| 3 | King of the hill | A temperate island, ashore | Race Sable to the summit | Sable sails alone, with no crew |
| 4 | Fog run | Fog, rocky waters | A race through fog using the compass and spyglass | Sable sold their family home to buy the Redwing |
| 5 | Relic scramble | A tropical island, ashore | First to find 3 relics on the level | Sable has never once been back to their home port |
| 6 | Dismasted | After a storm, far out | No race: Sable's mast is down, and you tow them to port | Sable admits they don't know what they'd do if they stopped |
| Finale | The deep | A hand-placed deep-water trench | Rescue Sable from a kraken | — |

### The kraken (finale)

- **Trigger:** you've delivered the letter to Sable, and Sable has sailed
  off to the trench to prove something one last time. At dusk a distress
  flare goes up on the horizon, and the HUD tracks it.
- **No combat**, matching the rest of the game. The kraken is a set piece to
  survive, not a boss to beat:
  1. Tentacles rise around the trench. Each one is telegraphed by a dark
     shadow and bubbles a couple of seconds before it slams down. Steer
     through the gaps to reach Sable's ship.
  2. Come alongside and throw a line, using the haul interaction.
  3. Tow Sable out towards the shallows, where the kraken can't follow.
     Towing makes you slower, so the last stretch is the tense part.
  4. Optional: your lantern or a flare makes nearby tentacles flinch away,
     a nod to the ashore lantern.
- **Failure** sends you back to the edge of the trench with no hold loss.
  It's a story beat, not a punishment.
- **Ending:** story cards on the deck in the shallows. Sable reads the
  letter properly at last.
- **Reward:** Sable's crimson sail colour for your ship, a cosmetic (their
  hat), and a title. Afterwards Sable is a friend: they turn up at ports with
  a friendly line, and you can ask for a rematch on any race for gold.

### How it works

- **Delivery:** an encounter is a special event from the Phase 7 director,
  with top priority once its conditions are met. Ports also spread rumours
  (*"Crimson sails were seen off Archway Isle"*) that put a search circle on
  the chart. If you miss Sable, they turn up again later.
- **Sea races** (`src/race.js`): buoy checkpoints, a countdown, and a
  rival boat that uses the same boat physics with a simple steering AI
  that respects the wind. Rubber-banding is gentle. This needs `boat.js` to
  support a second, AI-controlled boat with its own livery.
- **Land races:** Sable follows the level's main route at a set pace and
  takes canned jump arcs, so they don't need the full character controller.
  Sable reuses the explorer rig with a fixed profile.
- **Dialogue:** hails appear as a banner when the ships are close, and
  bigger moments use story cards.
- **Save:** `rival: { chapter, wins, losses, flags }`.

**Done when:** all six encounters and the kraken finale can be played in
order, losing never blocks the story, the letter hand-off opens the finale,
and Sable stays on as a friend afterwards.

---

## Phase 9: Sea zones (calm home waters, rough far waters)

**Shipped** in three PRs, 9.1 to 9.3. The *As built* notes below say where
it differs from the plan; what was built and measured is under Phase 9 in
[STATUS.md](STATUS.md).

Today the sea is the same everywhere. There is one weather for the whole
world, and the waves only change with it, so reaching Frostspire feels like
reaching anywhere else. This phase gives the map a shape you can feel at the
helm:
- **home waters** that are clear, shallow and safe;
- **open sea** further out, where storms come more often;
- **rough water** round the hardest places to reach, rough even under a
  clear sky.

Goals:
- Leaving home feels like leaving home: first the water changes colour, then
  the weather gets worse.
- Reaching Frostspire is an event. You see the white water from far off, you
  get ready, and you're relieved to come through it.
- Rough water tests how you sail, not only what you've bought. A starting
  hull can cross the Frostspire Reach if it is sailed well. A maxed hull
  still takes real damage if it is sailed carelessly.

### Bands and zones

Distances are from Port Haven (0, 0). Every landmark is 5,000–6,000u out,
so all of them sit in the open sea.

| Where | Water | Storms |
| --- | --- | --- |
| **Home waters**: within ~1,000u, fading out over ~400u | Clear and shallow: turquoise, with sand and ripples showing below. Waves half as big | Never start here. A storm that is already blowing breaks up soon after you arrive |
| **Coastal sea**: ~1,000–3,500u | As today | As today |
| **Open sea**: beyond ~3,500u | As today, a shade darker | Rain and storms come about twice as often and last longer |
| **Rough water**: named zones round the far landmarks | Tall swells and heavy chop in any weather, and rogue waves | As open sea. A storm on top makes it the worst water in the game |

### Home waters (the shallows)

- **Look, shader only** (`ocean.js`). A `shallowK` factor (1 inside, 0
  past the fade) mixes the deep colours (`uDeep`, `uMid`, `uTrough`)
  towards turquoise and draws a fake seabed under the surface: sand, ripple
  bands and slow caustic lines. The seabed pattern is offset by the view
  direction times a pretend depth, so it slides under the water like real
  depth. No seabed geometry. Foam and wave faces stay on top, so it is still
  the same cel-shaded sea. The effect fades with distance from the camera:
  far water stays opaque.
- The edge is a lumpy bank, not a perfect circle.
- **Waves** are half as big inside (wave scale and swell × 0.5, on the CPU
  and the GPU; see *Waves that change by place*).
- **No grounding:** the shallows are only a look. Ground stays where the
  terrain is.
- Grandfather's wreck sits near Port Haven, so it is inside the shallows.
  Check it still reads well there.
- Phase 5 built the weaker version of this for every shore: paler water
  over the shallows round each island and reef, from a map of the world's
  shores (`shoreMap` in `ocean.js`). Home waters are the stronger,
  see-through version, and should start from that map and its `shoal`
  factor rather than add a second one.

### Storms by distance

The weather stays one state machine for the whole world (`Weather` in
`weather.js`): the sky, rain and light are one scene. What changes is how it
picks the next state. The pick is weighted by the band the boat is in when
the timer runs out.

- **Home waters:** never pick `storm`; rain is half as likely. This is the
  general version of today's `calmTimer`, which keeps the first 5 minutes of
  a new voyage calm. Keep `calmTimer` for the prologue.
- **Coastal sea:** today's table (`NEXT`).
- **Open sea and rough water:** storm and rain weights × 1.5; a storm lasts
  120–220 s instead of 80–170 s. Fog is likelier in the Frostspire Reach.
  (As built in 9.1. The first plan was × 2, but with the longer storms that
  measured 21% of the time in a storm against the coast's 7.7%, nearer
  three times than the "about double" below; × 1.5 gives 16%. The numbers
  are `BANDS` in `sea-zones.js`.)
- **Storms blow out at home:** sail into home waters during a storm and its
  timer drops to at most 40 s, then it eases to rain or overcast. The swell
  there is already halved, so the relief is immediate. Running for home in a
  storm becomes a real choice.
- **Targets**, measured by a test pilot sailing for a long time in each
  band: the share of time spent in a storm is about 0% at home, today's
  rate on the coast (measure it first), and about double that in the open.

### Rough water

Named zones round the hardest landmarks to reach. Each is a ring: rough
water in a band, with a calmer pocket round the island so you can land,
anchor and catch your breath.

| Zone | Round | Severity | Ring, from the island's centre | Character |
| --- | --- | --- | --- | --- |
| **The Frostspire Reach** | Frostspire (radius 300) | 3 | Rough from 600u to 1,500u, worst near 900u | Tall cold swells, rogue waves, ice growlers, fog more often |
| **The Cinder Rip** | Mount Cinderhorn (radius 330) | 2 | Rough from 600u to 1,200u | Steep chop, gusts that swing the wind, steam on the water |
| **The Outer Swell** | The last ~600u before the world-edge current | 1 | A band along the edge | Long heavy swells: a sign you are near the edge |

(As built in 9.2: the Outer Swell starts 100u further out, filling in from
6,250u and full from 6,450u, to stay clear of Windrest's dock. It is not a
ring, so its row is marked `edge` and measured along the further axis; it
gives way inside a ring's calm pocket, because Frostspire's north shore lies
in the band.)

- **Danger follows the story**, like the refits: the Reach guards the last
  chapter (VII), the Rip the one before it (VI).
- **No zone** at Archway Isle (the first rocky level, tuned gentle), the
  Elder Grove or the Sunken Temple, for now. Adding a zone is one row in the
  table.
- **Severity** scales every effect below: the wave and swell boost, the
  damage and how often rogue waves come.

**From outside, you can see it.** The band shows as a pale, broken line on
the horizon: whitecaps, darker water and flying spray, well before you reach
it. Once charted, the chart draws the band hatched, with its name. Sailing
in shows the name like a discovery: *"The Frostspire Reach"*.

**At the helm:**
- **Swell in any weather.** The swell inside is at least a floor set by
  severity (about 0.5, 0.8 and 1.1, where a full storm is 1.0), so the
  existing bow slams (`checkBowSlam`) fire under a clear sky.
- **A steady battering**, like a storm's, and less with the sails reefed.
  It is resisted differently, though. Storms use `1 - keel`, so a max keel
  (0.93) makes storms almost harmless. Rough water uses `1 - keel × 0.5`, so
  a max keel only halves it and the hull's strength does the rest. That is
  what keeps it treacherous for a maxed ship. The hull becomes the rough
  water stat; the keel stays the storm stat.
  (As built in 9.3: the battering goes by the metre sailed and as a share of
  the hull, 21% of it for each kilometre through the Reach's worst with bare
  poles, and the keel takes off `keel × 0.6`. Counted in hull points a second
  it weighed on a slow small boat and hardly at all on a fast big one, and
  the targets below could not be reached. So a bigger hull no longer buys a
  smaller share: it buys more points to lose, and the keel and how you sail
  decide the share.)
- **Rogue waves** (9.3): one every 20–40 s in the Reach, rarer at lower
  severity. Each is announced: a warning (*"Big wave off the port bow!"*), a
  sound, and a tall dark crest rising for about 4 s before it arrives. Meet
  it bow-on with reefed sails and it costs a little. Take it side-on or
  under full sail and it costs a lot, shoves you sideways and rolls the
  camera. This is where skill beats upgrades. The wave is one moving ridge
  added to `waveHeight`, so the boat rides it like any other wave.
  (As built: a strike costs a share of the hull, 1.5% bow-on and reefed, 55%
  side-on under full sail with no keel. The first comes 10–18 s after you
  are well in. A wave can't be outrun: it closes on a boat running before
  it, which costs twice what meeting it does, and keeps its crest on a boat
  running along it. The warning follows the wave as you turn. The Rip and
  the Outer Swell have them too, rarer and smaller. `ROGUE` in `config.js`.)
- **Ice growlers** (9.3, the Reach only): small chunks of floating ice
  drifting in the band. Hitting one is a rock strike (the existing collision
  damage). Easy to steer round in clear weather, hard in fog.
  (As built: Phase 7's loose ice, about 40 in sight, placed by hashing so
  nothing is saved; none in the calm pocket or within 70 m of a shore. Fog
  is three times as likely to come next while you are in the Reach.)
- **Warnings:** *"Rough water: reef your sails"* under full sail, *"Rough
  water: hull taking a beating"* otherwise.
- **Wrecking** there works as anywhere else: back to your last port, cargo
  lost. The calm pocket doesn't repair the hull; ports do.

**Damage targets**, for one crossing of the Reach straight through its worst
part, in clear weather. The test pilot tunes to these.

| Boat | Sailed well (reefed, bow-on to rogue waves) | Sailed badly (full sail, side-on) |
| --- | --- | --- |
| Starting hull, no keel (100) | 35–50% of the hull | Wrecked |
| Hull 3 and keel 2 (about what landing at Frostspire needs) | 20–30% | 60–80% |
| Max hull and keel (600) | 10–15% | 35–50% |

(As measured in 9.2, with the steady battering and bow slams but no rogue
waves yet: 25–35% and 50–59% for the starting hull, 4–5% and 7–9% for hull 3
and keel 2, 1% and 2% for the best of everything. The battering is in hull
points, the same for every boat, and a fast boat is through in a third of
the time, so the two bigger boats cannot reach their rows by tuning it.
9.3's rogue waves need to cost a share of the hull, or the battering needs
to go by the metre sailed. The numbers are `ROUGH` in `config.js`; the full
table is under 9.2 in [STATUS.md](STATUS.md).)

(As measured in 9.3, which did both: 37–51% and wrecked for the starting
hull, 20–26% and 68–71% for hull 3 and keel 2, 13–14% and 47–48% for the
best of everything. The test pilot is `tidewake.debug.cross()`; the table
and where each share went are under 9.3 in [STATUS.md](STATUS.md).)

So a starting boat can get in, chart Frostspire and get out again only with
no mistakes and no storm. A maxed boat gets through comfortably if sailed
well, but a careless run still costs half the hull.

### Waves that change by place

- **A new pure module, `src/sea-zones.js`** (no three.js, no DOM): the zone
  table, `bandAt(x, z)` (home, coastal or open) and `seaAt(x, z)` → `{
  shallow, rough, severity, zone }`, with smooth fades. Zone centres come
  from the landmark islands, looked up by their `landmark` key after the
  world is built. Nothing draws from the world's `rng()`, so the world
  doesn't change.
- **`waveHeight` gets a factor per point** in `waves.js`: the wave scale and
  swell are multiplied, and the swell floored, by what the zones say at that
  point. The CPU and GLSL versions are generated from the same table, as the
  waves already are. The zones reach the GPU as a small uniform array (up to
  8). This is the same idea as `uCalm` in `ocean.js` (still water in a
  moat).
- **Wide fades** (at least 200u), so the boat's motion never jumps and the
  water shows no seam.
- **Cost:** the ocean samples the waves five times a pixel. Work out the
  zone factor once per pixel and once per vertex and pass it in, rather
  than once per sample. Measure on Low. The CPU only asks at the boat, the
  Redwing and floating props, so its cost is tiny.
- Shore foam and the other wave-aware materials include `WAVE_GLSL`, so they
  follow along. Check the shore foam round Frostspire.

### How it fits with the rest

- **Refits:** the ice spikes (tier 4) need Hull 3, so a player who can land
  at Frostspire has a boat that can cross the Reach with care. Going earlier
  just to chart it is possible, at real risk. That's the point.
- **Story:** chapter VII can mention the Reach (*"the water round the spire
  never sleeps"*). Text goes in `story-text.js`, reviewed like the journals.
  The shipwright gets a line about it when you buy Hull 3.
- **Rival:** race courses (`race.js`) and the kraken trench stay out of
  rough water and home waters; add that to the course planner's checks.
  Sable could later race you *through* the Reach, as a written encounter.
- **Phase 7 events:** the director reads `seaAt`. Waterspouts are likelier
  in rough water; turtles and the glowing bloom look best in the clear home
  shallows.
- **Treasure** and salvage inside rough water are worth more (× 1.5), so
  there's a reason to go in besides the landmark. Optional; tune after.
  (Built in 9.2: up to × 1.5 by how far in the find lies, the same in every
  zone. `ROUGH.gold` in `config.js`.)
- **Ashore:** the anchored ship stays safe, as today. You land from the calm
  pocket.
- **Save:** nothing new. The chart's hatching comes from the fog-of-war
  cells you've already charted.

### Checks and tools

- **`tools/check.mjs`** gets a `seazones` group (the module is pure):
  - home waters contain Port Haven and grandfather's wreck;
  - every rough zone's calm pocket holds its whole island plus landing
    range;
  - no rough zone covers a port;
  - every rough zone has a port within ~2,000u of its outer edge, so you
    can repair before and after the run. If one doesn't, move the zone,
    never a port: moving islands changes the world;
  - the generated GLSL includes the zone code, and the CPU and GLSL tables
    match.
- **`tidewake.debug.zone()`** reports the band, the zone and the factors at
  the boat (built in 9.1; `debug.sea()` is Phase 7's, for spawning sea
  events). `debug.teleport('Frostspire')` and `debug.weather('storm')`
  already exist. `debug.rogue()` sends a rogue wave now and `debug.cross()`
  is the test pilot (built in 9.3, with the `rogue` group in
  `tools/check.mjs` and the gallery's `rogue` parameter and sheet).
- **Gallery:** a `zone` parameter for any subject at sea, `zone: 'shallows'
  | 'bank' | 'coastal'` (built in 9.1, with the `shallows` and `sea-zones`
  sheets), then `'open'`, `'rough'` and `'offing'` with `severity` (built in
  9.2, with the `rough` sheet), and a sheet of all of them under every light
  (`sea-zones`). The shallows are judged there, not in the game.

### Phase 9 in smaller PRs

| PR | Branch | What it adds | Depends on |
| --- | --- | --- | --- |
| 9.1 | `feature/home-waters` | `sea-zones.js` with the bands; storms by distance; storms blow out at home; the clear shallows and calmer waves at home, judged on the gallery's `sea` sheets | — |
| 9.2 | `feature/rough-water` | The Reach, the Rip and the Outer Swell: waves by place, swell floor, damage, warnings, the name on entering, chart hatching; races and the kraken kept out | 9.1 |
| 9.3 | `feature/rogue-waves` | Rogue waves, ice growlers in the Reach, and tuning to the damage targets | 9.2 |

- Phase 5 retuned the wave set (`WAVE_DEFS`) and measured how the boat
  rides it. Waves by place start from that table; `node tools/check.mjs
  ride` holds pitch and bow slams to today's numbers, so extend it with a
  case for each zone.
- 9.1 is worth doing early: it makes the first minutes of the game prettier
  and safer.

**Done when:** home waters are clear and calm, and storms neither start nor
last there; storms are measurably more common far out; the Frostspire Reach
can be seen from outside it, a starting boat sailed well can cross it, and it
still costs a maxed boat real hull; the test pilot hits the damage targets;
and the world itself hasn't moved.

---

## Phase 10, so far: the paint yard and fireworks

Phase 10 gives gold somewhere to go late in the game. Its aims and rules,
and restoring grandfather's ship and sailing her (10.3 and 10.4), are still
to come: they are in [feature-plan.md](feature-plan.md). These two parts
have shipped: the paint yard in 10.1
([#65](https://github.com/James-Thibaudeau/tidewake/pull/65)) and fireworks
in 10.2 ([#69](https://github.com/James-Thibaudeau/tidewake/pull/69)). What
was built is under Phase 10 in [STATUS.md](STATUS.md).

### The paint yard

A **Paint yard** section on the shipwright's tab, with a side view of your
ship that updates as you pick. The ship can already be repainted: Sable's
Redwing uses `setLivery({ hull, trim, deck, sail, flag, pennant, emblem })`
in `boat/rig.js`, and Sable's reward, the crimson sail dye, is one use of
it. The paint yard turns that into a shop.

**What you buy:**

| Kind | Examples | Price each |
| --- | --- | --- |
| **Paints** for hull, trim and deck | Harbor blue, sea green, mustard, whitewash, tar black, cherry red | 200–600 |
| **Sail cloth** | Cream, sky blue, rose, sunset orange, striped | 400–1,000 |
| **Sail emblems** | Compass rose, anchor, owl, crab, wave, star | 500–1,200 |
| **Flags and pennants** | Plain colours, chequered, swallowtail | 150–400 |
| **Figureheads** | Mermaid, dolphin, owl, sea serpent, the gilded eagle (today's) | 1,500–3,000 |

- **Bought once, used for good:** like the Tailor, you buy a paint or an
  emblem once, then put it on any part as often as you like for free. That
  keeps trying looks fun.
- **"Tier default"** stays as a choice for every part, so a painted ship
  can go back to its tier's look. Parts you never touch keep following the
  tier, as `applyColors()` does now.
- **Earned paints:** a few can't be bought, only unlocked, then they're
  free:
  - **crimson** sail cloth (Sable's reward, already in the game);
  - **gold leaf** trim, for charting every island;
  - **kraken ink** hull, for the tow out of the Deep;
  - the **owl** emblem, from the Elder Grove's owl.

  Their tiles show how to earn them, like locked clothes do.
- **Figureheads** sit where today's gilded eagle goes at hull 2 and up.
  Below hull 2 there's no bow to put one on, so the shop says so.
- **The crimson dye moves here.** Today it is a toggle in `rival.js`
  (`flags.dye`, `flags.dyeOn`). It becomes an owned sail cloth in the
  paint yard; `migrate()` turns `dyeOn` into a crimson sail.

**Save:** `paints: []` (owned ids) and `livery: { hull, trim, deck, sail,
flag, pennant, emblem, figurehead }` (each a paint id or null), added the
usual three ways. With grandfather's ship, each ship keeps its own livery.

**Gallery:** the `ship` subject takes the livery parameters
(`gallery.show({ show: 'ship', tier: 4, hull: 'harbor-blue', emblem: 'owl' })`),
plus two sheets: `paints` (every hull paint on tiers 0, 2 and 4) and
`figureheads` (every figurehead, bow view).

**Shipped** (10.1; see [STATUS.md](STATUS.md)). The paint yard became a tab of its
own at every port ([#66](https://github.com/James-Thibaudeau/tidewake/pull/66)), not a section on the shipwright's
tab; the rest of what differs is under 10.1 there.

### Fireworks

Something to set off from your ship, for no reason except that it's fun,
and best at night.

**Buying:** a **Stores** section on the shipwright's tab.

| Item | What you get | Price |
| --- | --- | --- |
| Box of rockets | 6 single bursts in mixed colours | 120 |
| Festival crate | 20 rockets and 4 specials | 450 |
| Grand finale | One long show: about 30 seconds, 40 shells | 1,500 |

**Shells:**
- **Kinds:** peony (a round burst), willow (gold trails that droop),
  crossette (splits in four), ring, and crackle (glitter and pops).
- **Specials:** a heart, a star, an owl's face, and Sable's crimson wing
  (earned with the crimson dye).

**Setting them off:**
- Press **F** while sailing or anchored (a button on touch). The rocket goes
  up from the stern and bursts about 60 m up.
- The **Grand finale** runs by itself once lit. You can keep steering.
- **Carrying:** you hold up to 40 shells. They aren't lost in a wreck.
  Ruining something fun as a punishment isn't worth it.

**How it looks and sounds:**
- **Look:** GPU point sprites, additive, bright enough to bloom (use
  `glowBoost` as Sable's flare in `rival.js` does). The burst briefly
  colours the sea below it, the way lightning flashes it now. The trails
  drift with the wind.
- **Sound:** procedural, in `audio.js`: a whoosh going up, then the boom
  late by the distance, as the thunder is.
- **Daytime:** they still work, just paler. Smoke puffs read better than
  sparks then.
- **Low quality:** fewer sparks per shell, and one show at a time.

**Who notices:**
- **Sable:** if she's in sight, she sometimes answers with one of her own.
  That's a few lines in `rival-text.js`.
- **Ports:** set one off by a port at night and you get a cheer, and a one-time toast
  per port.
- **The launch** of grandfather's ship ends with the town's own show: a
  free Grand finale that doesn't come out of your hold.

**Save:** `fireworks: { rocket, special, finale }`, counts, added the usual
three ways.

**New file:** `src/fireworks.js` (shells, sparks, the finale's timing),
hanging off `game.fireworks`. The gallery gets a `fireworks` subject that
holds each shell at its peak, so they can be judged one at a time.

**Shipped** (10.2; see [STATUS.md](STATUS.md)). What was built differs from
the above in these ways:
- **Stores is a tab of its own** at every port, as the paint yard became,
  not a section on the shipwright's tab.
- **F sets off what is loaded; G changes it** (rockets, specials, the grand
  finale). The finale has to be loaded on purpose, so nobody burns 1,500
  gold by pressing F once too often.
- **The hold takes 40 rockets and specials together**, and up to 3 grand
  finales crated apart.
- **"Anchored" means stopped, not ashore.** F works whenever you are
  sailing, under way or lying still. On an island the sea isn't drawn, so
  there is nothing to set off there.
- **The camera looks up** while one of yours is in the air: a burst 60 m
  over the ship is out of the chase camera's picture otherwise.
- **By day the smoke takes the shell's colour**, as daytime fireworks do.
- **The code is three files:** `fireworks.js` (the game's side),
  `fireworks/shells.js` (the shells and the finale's order, pure) and
  `fireworks/sky.js` (the sparks). The sounds are `audio/fireworks.js`.
- **For 10.4:** `game.fireworks.finale({ free: true, from: { x, z, heading } })`
  runs the town's show from a fixed place without touching the hold.

---

## Phase 11: Islands with shapes

**Shipped** in four PRs, 11.1–11.4. *Today* below means before this phase.
What was built, and where it differs from the plan, is under Phase 11 in
[STATUS.md](STATUS.md).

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
  fits the largest hull, and grandfather's ship (Phase 10 in
  [feature-plan.md](feature-plan.md), `sizeScale` 1.4).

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
first crescent. It shipped with the system in 11.1 as the test case: big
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
  PRs below: the `World` class stayed in `world.js` (no `island-layout.js`);
  `story.campOn` still walked a ray from the centre; and the save fix-up
  (*Saves*, above) wasn't written, because a crescent only takes land away.
  The first form that added land, or the first shaped island that could hold
  a camp, would need the last two. 11.3 wrote them; the `World` class hasn't
  moved.
- 11.2 as built is in [STATUS.md](STATUS.md) too. Three things it found
  that 11.3's spread had to keep to: a form with water goes only on an island
  in plain sea (the check refuses rough water round one); a carved island's
  hill is capped by how wide its land is, so a tall island made a ring
  becomes a low one unless its lagoon is put off to one side (not built);
  and a cove's bay is sized from the shore it opens through, so on a small
  island it is small.
- 11.2 gave its forms only to a handful of islands picked by hand, to judge
  them. 11.3 then ran the spread over the whole world once every form
  existed.
- The landmark PRs (4.7, 4.9, 4.11) shipped without shaped coasts.
- 11.4 needed none of the forms, so it was built first. Its design
  (*[Landmarks on the chart](#phase-114-landmarks-on-the-chart)*) is the next
  section.

**Done when:** wherever you sail, the islands in sight look different from
one another; Moon Island is a crescent you can sail into by moonlight;
rings, coves and crescents have water you can reach; every landmark you
have found shows its picture on the chart and the minimap; landmarks, round
islands and ports haven't changed by a point; and every island, port and
treasure angle is where it was.

---

## Phase 11.4: Landmarks on the chart

Part of [Phase 11, islands with shapes](#phase-11-islands-with-shapes),
above. This piece needed none of the island forms, so it was built first
([#56](https://github.com/James-Thibaudeau/tidewake/pull/56)); what was
built is under 11.4 in [STATUS.md](STATUS.md).

Once you have found a landmark island, the chart and the minimap draw its
landmark on it: the Elder Tree at the Elder Grove, the arch at Archway Isle,
and so on. Today a landmark shows on the chart as a plain island with a
name, like any other. The only picture is grandfather's wreck
(`drawWreck`).

- **When:** from the moment the island is discovered (`state.discovered`),
  which is also when its name appears. Before that it is a plain island
  under the fog, so the picture is a reward for finding it.
- **The pictures**, drawn in the chart's own style like `drawWreck`: canvas
  paths, flat fills and a dark ink outline, readable at a glance.

  | Landmark | Picture | Where it is drawn |
  | --- | --- | --- |
  | The Elder Grove | The Elder Tree: a broad round canopy over a thick trunk and spreading roots | The hilltop, where the sea view stands it (the island's centre) |
  | Archway Isle | The arch, its two legs on the arms of the bay | `I.archPos`, turned to span the bay's mouth as it does at sea |
  | Sunken Temple Isle | A few columns under a broken pediment, with a line of water at their feet | The temple's spot at sea |
  | Mount Cinderhorn | A cone with a glowing orange crater and a puff of smoke | The crater |
  | Frostspire | A tall white needle shaded ice-blue | The spire's peak |

- **One spot for each, shared with the sea view.** `finishIsland` sets
  `I.landmarkAt = { x, z, rot }`, and `buildLandmark` and the chart both
  use it, so the picture is always where the thing is. Archway Isle's is
  `archPos`.
- **Size:** a fixed size on screen, like the port anchors: about 22 px on
  the chart (times `dpr`), whatever the zoom, so a landmark still reads
  zoomed right out. When zoomed in far enough that the island is bigger
  than the picture, it grows with the zoom, up to about half the island's
  width. On the minimap it is the size of a port anchor.
- **Order:** above the island and the fog, below the name, quest markers
  and the boat. The name moves up to clear the picture.
- **Code:** a new UI part, `src/ui/landmarks.js` (`chart.js` is 550 lines),
  with one drawing function per landmark, keyed by `I.landmark` (`grove`,
  `arch`, `ruins`, `volcano`, `frost`). A landmark with no function draws
  nothing, so a new one can't break the chart.
- **When a landmark's sea view is rebuilt** (4.7, 4.9, 4.11), that PR checks
  that the picture still matches it, and changes the drawing if it doesn't.
- **Checking it:** in the game. `debug.teleport` to each landmark until it
  is discovered, then open the chart zoomed out and zoomed in, at desktop
  and phone sizes, and look at the minimap beside it. Load an old save that
  has already found some landmarks: their pictures appear with nothing
  new saved.

---

## Phase 12: Music that knows where you are

**Shipped** in four PRs: 12.1 ([#59](https://github.com/James-Thibaudeau/tidewake/pull/59)), 12.2 ([#61](https://github.com/James-Thibaudeau/tidewake/pull/61)),
12.3 ([#76](https://github.com/James-Thibaudeau/tidewake/pull/76)) and 12.4 ([#64](https://github.com/James-Thibaudeau/tidewake/pull/64)). The *As built* notes after the
PR table say where it differs from the plan; what was measured, and which
cues still need a listen, is under Phase 12 in [STATUS.md](STATUS.md).

Today the score is two things in `audio.js`: a wandering pentatonic pluck
line (`musicNote`, in D, or A when it's stormy) that plays a note every
second or two, and a storm score (`updateStormScore`: a drone, low hits and
slow notes) that fades in with the weather. On foot the same line plays a
fourth lower on a mallet (`landNote` in `audio/ashore.js`). The notes are a
random walk, so there are no tunes, and it sounds the same everywhere.

This phase gives the game a score: real tunes, a theme for each part of the
sea, each biome, each landmark and Sable, and changes that follow you.

Goals:
- **You can tell where you are with your eyes shut:** the home shallows,
  the open sea, fog, a storm, the Frostspire Reach, an island's biome.
- **Tunes you'd hum.** Each biome and landmark has a melody of its own,
  and Sable has a theme you hear before you see the crimson sails.
- **Changes never jar.** Music moves on the next bar, with crossfades, and
  never flips back and forth at the edge of a zone.
- **It stays under the sea.** Quiet, with room to breathe: long stretches
  of only a bed, like today's sparse plucks. The sea is still the main
  sound.

All of it is written in code, as the sound is today: no recorded tracks
and no audio files. That keeps the game free of assets and lets the music
follow the game bar by bar. A Claude session composes and builds it. It
can't hear the result, only measure it (levels, clipping), so you listen
and say what's wrong; the jukebox (below) makes that quick.

Most of the gap between today's music and a real score is the instruments,
not the notes, so 12.1 replaces today's few voices with better ones
(below).

### How the music is made

- **A score is data.** Each theme has a key and mode, a tempo, a time
  signature, chords bar by bar, a few melodic phrases and its layers. It is
  written in a small text notation (`'D4 . F#4 A4 | B4 - A4 .'`) that a
  pure parser reads. Themes live in `src/music/themes.js`, kept apart from
  the player the same way `story-text.js` keeps the writing apart.
- **Layers by intensity.** Every cue has a bed (pad or drone), bass, rhythm,
  melody and counter-melody. The director sets an intensity from 0 to 3
  (a bed only, up to everything), from speed, wind, a race or how high you
  are on Frostspire.
- **Variation, not a loop.** Phrases are picked, moved onto the chord and
  sometimes ornamented, using a seeded RNG of the music's own (it never
  touches the world's `rng()`). A theme plays a full statement, then 30–90 s
  of bed only. That keeps today's sparseness, and long sails don't wear the
  tune out.
- **A real clock.** Notes are scheduled about 0.2 s ahead on the audio
  context's clock (the usual look-ahead scheduler), so timing holds even
  when a frame is slow. The game clock only tells the player which cue and
  intensity it wants.
- **Changes on the bar.** A new cue starts on the next bar line. Cues in
  the same key share the bed and crossfade over two bars. Between keys, the
  melody drops out first, and the bed moves through a note both keys share.
- **No flip-flopping.** A wanted cue must hold for about 8 s before the
  music follows it. Zone edges already fade over 200u or more, so this is
  just a guard.
- **One-shots in key.** `discover`, `treasure`, `dock` and the other musical
  one-shots are played in the current cue's key, so they sit in the music
  instead of on top of it.
- **Instruments.** New voices, all made from oscillators and noise as
  today, with no samples:
  - plucked string (Karplus–Strong: guitar, harp, a ukulele);
  - FM bells and mallets (celesta, music box, marimba, a steel drum);
  - squeezebox (detuned reeds through a formant filter);
  - flute and tin whistle (sine plus breath noise);
  - fiddle (a bowed saw with vibrato);
  - a low strings pad;
  - frame drum, bodhrán and shaker.

  A reverb from a generated impulse (decaying noise) replaces the feedback
  echo on the music bus. Voices are built at `unlock()`; if any are costly,
  their notes can be pre-rendered through an `OfflineAudioContext`.
- **Where it lives:** the director's rules go in a pure
  `src/music-cues.js` (`cueFor(situation)` → `{ cue, intensity }`), so
  `tools/check.mjs` can test it. The player and instruments are mixed into
  `SoundSystem` from `src/audio/music.js` and `src/audio/instruments.js`,
  like `audio/ashore.js`. Today's `musicNote`, `landNote` and storm score
  are retired once their cues replace them.

### The main theme

One tune that the rest of the score borrows from: **the Tidewake theme**,
grandfather's tune. It plays in full on the title screen and in the home
shallows, in fragments on the coastal sea, and it's quoted inside each
landmark's theme, because he went there first. The journals' story cards
and the epilogue can use it too.

### Cues at sea

Which cue plays at sea, in priority order. The first that applies wins.

| Priority | Cue | When | Feel | Instruments |
| --- | --- | --- | --- | --- |
| 1 | **Sable** | An encounter, race, tow or the kraken (below) | Sable's theme | — |
| 2 | **Rough water in a storm** | In a zone (`seaAt().rough`) and the weather is `storm` | The worst water in the game: the zone's theme over the storm's drums | Both |
| 3 | **Storm** | `storm` above ~0.4 | Driving and dark, with a pulse. Today's storm score, rewritten with real tunes | Low drums, low strings, squeezebox stabs |
| 4 | **Rough water** | In a zone | Heavy and rolling, in 6/8. Each zone has its own colour: the Reach glassy and cold, the Rip hot and low, the Outer Swell wide and slow | The zone's biome instruments over a heavy bass |
| 5 | **Fog** | Thick fog (`weather.p.fog` under ~0.4) | Still and uncertain. No pulse, whole-tone hints, a far-off bell | Bells, a bowed drone |
| 6 | **Near a landmark** | Within ~800u of a landmark island | That landmark's theme, as heard from the sea (quieter, fewer layers) | The landmark's |
| 7 | **Home waters** | `bandAt()` is home | Warm and bright: the main theme in full | Guitar, flute, light shaker |
| 8 | **Coastal sea** | `bandAt()` is coastal | Today's mood, but with tunes: sparse, wandering, main-theme fragments | Harp, squeezebox bed |
| 9 | **Open sea** | `bandAt()` is open | Wider and lonelier: long notes, lower, more space | Low strings, a solo fiddle |

- **Rain** is not a cue of its own. It turns the cue playing to its minor
  colour and drops the rhythm.
- **Night** is a colour too, as today: any calm cue slows, loses its
  rhythm and gains a celesta.
- **The region colours the sea.** The coastal and open cues take their
  instruments from the region's biome (the latitude `biomeFor` uses). Sail
  north and the marimba gives way to bells, before you see any ice.
- **In port** a harbour tune plays: the main theme, slow, on squeezebox.
  Port Haven plays it on guitar, as home.
- **Silence counts.** The ghost ship fades the score to nothing and plays
  a detuned music box in the distance. A whale breaching gets a long, low
  phrase. Other sea events leave the music alone.

### Biomes and landmarks

Each biome has a theme. It plays in full ashore and colours the sea of its
region. Each landmark has a theme in its biome's palette that quotes the
main theme. The keys and instruments are a starting point for each theme's
design.

| Biome | Feel | Key | Instruments |
| --- | --- | --- | --- |
| Temperate | Pastoral, gentle, the home key | D major | Harp, flute, fiddle |
| Rocky | Windswept and stoic | E Dorian | Tin whistle, bodhrán, a drone |
| Tropical | Bright and bouncy, syncopated | G Mixolydian | Marimba, steel drum, shaker, ukulele |
| Volcanic | Hot, low and tense | C Phrygian | Hand drums, bass marimba, a bowed drone |
| Cold | Sparse, glassy and slow | B minor, Lydian for wonder | Celesta, music box, bowed glass, strings |

| Landmark | Feel | Follows |
| --- | --- | --- |
| The Elder Grove | Old, warm and woody; the owl's hoot is part of the tune | Layers add as you climb the trunk spiral; the crown gets the full theme |
| Archway Isle | Wind, then something heroic on the traverse | The storm cave drops to a drone; the arch top gets the full theme |
| Sunken Temple | Watery, mysterious, echoing | Muffled (a low-pass) when you're in a flooded room |
| Mount Cinderhorn | Ominous ritual drums | Louder drums as you descend into the crater |
| Frostspire | A slow build | Height sets the intensity, so the summit is the peak of the music |

- **At sea**, every landmark has its theme from the start (cue 6 above),
  whether or not it is walkable yet.
- **Ashore**, the Elder Grove and Archway Isle get theirs in 12.3. The
  Sunken Temple, Cinderhorn and Frostspire get theirs in their own landmark
  PRs (4.7, 4.9, 4.11), which then also tune the sea version.
- **Ordinary islands** play their biome theme, a little thinner than at a
  landmark.
- **The walkable wreck** plays the main theme, slowly, on one instrument.

### Sable's theme

A rakish minor jig (A Dorian, 6/8) on the fiddle, with a swagger. It is
written once and turns up in these forms:

| Moment | Version |
| --- | --- |
| Crimson sails sighted | Two bars on a horn, faint, as if carried on the wind, before Sable is in view |
| A race | The full jig at tempo, with drums. Intensity follows who is ahead |
| The fog run | Only the bass line and a heartbeat drum |
| The foot race ashore (the pacer) | Quick and light, on whistle |
| The tow | Slow, tired and kind, in a major key |
| The kraken | Sable's theme in the bass, under the storm score, huge and slow |
| Won or lost | A short phrase that ends up or down |

The director reads `rival.act?.type` and `rival.racing`. Where each version
goes in the story follows [rival-captain.md](rival-captain.md).

### Settings and saves

- **A music volume** slider beside the music on/off setting. It is saved
  with the other settings, not in the save.
- **Low quality** plays fewer layers and fewer voices at once.
- **Saves:** nothing new.

### Checks and tools

- **`tools/check.mjs`** gets a `music` group (the themes and
  `music-cues.js` are pure):
  - every theme parses, its phrases fit their bars, and every note is in
    its instrument's range;
  - every biome, landmark, sea cue and Sable moment has a theme;
  - `cueFor` picks the right cue for a table of situations (home and clear
    → home; a storm in the Reach → rough water in a storm; a race anywhere
    → Sable);
  - a simulated ten-minute sail back and forth across a band edge changes
    cue no more than once each crossing.
- **`jukebox.html`** on the same dev server, like the gallery: every cue
  as a button, with sliders for intensity, night and rain, and a button
  that changes cue on the next bar so a transition can be heard. This is
  where music is judged, as the gallery is for looks. You do the listening;
  every theme needs your ears before it ships.
- **`tidewake.debug.music()`** says what's playing (cue, intensity, layers,
  key, bar); `debug.music('sable-race')` forces a cue.
- **Measuring:** render each cue for 60 s through an `OfflineAudioContext`
  (as the sound effects are checked now) and hold every cue to the same
  loudness within about 2 dB, with no clipping. Measure `debug.bench()` on
  Low while a full-intensity cue plays.

### Phase 12 in smaller PRs

| PR | Branch | What it adds | Depends on |
| --- | --- | --- | --- |
| 12.1 | `feature/music-engine` | The score player (clock, bars, notation, layers, changes on the bar), the new instruments and reverb, the main theme, the home, coastal and open cues, one-shots in key, `jukebox.html`, the `music` check | — |
| 12.2 | `feature/sea-music` | Storm (rewritten), fog, rough water per zone, rain and night colours, the harbour tune, the title screen; the director's priorities and the 8 s hold; the ghost ship's silence and the whale's phrase | 12.1, Phase 9.2 (done) |
| 12.3 | `feature/island-music` | The five biome themes, ashore and as the sea's colour; the five landmark themes at sea; the Elder Grove and Archway Isle ashore, following the climb | 12.1 |
| 12.4 | `feature/sable-theme` | Sable's theme and its versions | 12.1 |

- 12.2, 12.3 and 12.4 only add themes and rules, so after 12.1 they can be
  built side by side. They all add rows to `music-cues.js`, so agree on its
  table first.
- 12.1 is the one to get right: if the instruments sound good in the
  jukebox, the rest is composing.

(As built in 12.1: the sequencer is a fourth pure module,
`src/music/score.js`, beside the notation and the themes, so the check can
play every cue through on paper. Intensity comes from the boat's speed
alone so far. The plucked strings are worked out in plain code, a note at a
time, and kept: an audio graph can't loop a delay as short as a string's
period. The open sea's theme is in E Dorian, which has D major's notes but is
another key to the player, so it also exercises the change between keys.
The "wider and lonelier" of the table above is dropped (decided
2026-11-26): the open sea is the most exciting of the three bands, a
journey into the unknown, fast and driving. The first version, slow and
in B minor, was judged too sad. After a listen the cues were
made livelier than the tables above describe: quicker, with a rolling
accompaniment from the start, and rests of 20–60 s rather than 30–90. The
title screen and the ports
play the cue of the band they are in until 12.2 gives them their own. The
old storm score and the on-foot line still play, with the new score
giving way to them, until 12.2 and 12.3. The jukebox has intensity, volume,
the rests, Low quality and each instrument by itself; its night and rain
sliders come with those colours in 12.2, and so should the music volume
setting, which has no PR of its own above. What was measured is under 12.1
in [STATUS.md](STATUS.md).)

(As built in 12.2: the three rough zones share one theme, each in its own
key and on its own instruments, so a cue can now name a key. The rain
colour is the Dorian on the same note, not the plain minor: after the
listening on 12.1, sad was the wrong direction. Night only colours the
cues marked calm (home, coastal and the ports); the open sea keeps its
pace. Docked comes above the weather in the priorities, and the title
above everything. The ghost ship's cue has no bed, so its rests are
silence. Fog also needs no rain, or the tail of a storm would bring it
on. The whale's phrase is a one-off played over the cue, not a cue. A
storm's cues are urgent: a 1.5 s hold instead of 8, and one bar between
keys instead of two, so the music arrives with the storm.)

(As built in 12.4: Sable comes second, under the title only, and above
being ashore, so the foot race has its music. The horn plays the first two
bars in the key of the cue that is on, 450 m before the Redwing can appear;
crossing bows, where Sable used to appear at once, now waits 5 s after it.
The tow is in A Mixolydian, the major mode that keeps the theme's G chord,
and also plays while Sable is adrift. A race goes up to every layer while
you lead or it's close, and down one while Sable leads by 30 m. What was
measured is under 12.4 in [STATUS.md](STATUS.md).)

(As built in 12.3: the islands' themes and cues are in
`src/music/island-themes.js`. A biome's cue is named after the biome and a
landmark's after the landmark, so the director plays a landmark's own cue
ashore as soon as one with its name exists, and the biome's until then: the
Sunken Temple and Cinderhorn were walkable before this and still wait for
theirs. Ashore the intensity is how far up the level you are, for every
island, not only the landmarks. The sea's colour is the band's own tune and
key with some instruments changed, so it crossfades; it goes by the nearest
island within 600 m, and by latitude only where there is none, since rocky
and volcanic islands have no latitude of their own. A landmark's theme at
sea plays more the nearer you are, not the faster. Rough water comes above
a landmark, as the table says, which hides Cinderhorn's and Frostspire's
themes at sea almost to the shore: a question for a listen. The wreck's
single guitar has no bed. Stepping ashore takes the short hold. What was
measured is under 12.3 in [STATUS.md](STATUS.md).)

**Done when:** each band, weather and rough zone at sea has its own music,
and you can hear where you are; every biome and landmark has a theme you
could hum; Sable's theme comes before their sails; music changes on the bar
and never flip-flops; every cue has been listened to on real speakers; and
it runs on Low with no drop in frame rate.

---

## Phase 14.1: Port towns, the system and Port Haven

Part of Phase 14, port towns, whose other three PRs are still to come in
[feature-plan.md](feature-plan.md): the goals, the table of ports, the
three styles and what a town touches are there. This is the part that is
built: how a town is laid out, lit and drawn, what it costs and how it is
checked, with Port Haven as the one town to judge it by. What was measured
is under 14.1 in [STATUS.md](STATUS.md).

Before this, every port was a pier, a lighthouse and up to five identical
huts. Port Haven is now a fishing village of 47 buildings: a stone quay, a
main street from the pier to a square, a clock tower 23 m tall at its head,
a chapel, a tavern and net lofts on the waterfront, rows of houses up the
hill, and Grandma's cottage alone above them all. The other eight ports
keep their huts until their kits and features are built.

### A town is data

Three pure modules make a town, and one draws it:

```
src/
  town-styles.js   the table of ports (style, palette, feature, which are built) and
                   each style's kit: building templates, small things, palettes, how
                   the rows climb the hill, the lights. The budget
  town-layout.js   where everything stands, from the island's heights, coast, dock
                   and seed
  town-shapes.js   the layout and the kit as triangles: plain arrays, a few batches
                   a town. What a town costs, by count
  sea-town.js      wraps the arrays in geometry and draws them: the batches, the
                   panes' and lamps' shaders, the levels of detail, what moves
```

- **A template is a list of parts**, in a notation of six shapes (a box, a
  pitched roof, a pyramid, a cylinder, a rough ball, a flat panel on a
  wall), each with a colour named by slot (`wall`, `roof`, `door`…). A lot
  picks its own colours from the port's palette, so two houses from one
  template are rarely the same, and half are mirrored.
- **Nothing is instanced.** The plan asked for templates drawn as
  instances; that is two draws a template (the mesh and its ink), sixteen
  for the eight before anything else. Instead every building of a town is
  written into one batch of triangles in its own colours, so the buildings
  are one draw and their ink another, however many there are.
- **Because it is all plain maths**, `tools/check.mjs` builds the same town
  in Node and counts its triangles one by one.

### How a town is laid out

`layoutTown(I)` reads the island's heights (`islandHeight`), its coast
(`edgeFactor`), its dock and its seed, and makes **no draw from the world's
`rng()`**, so nothing else in the world moves. It works in two measures:
`d`, how far up the hill, and `s`, how far along it from the pier's own
line.

1. **The frame is the hill's own contours.** A row of houses keeps to one
   `d`, which is the coast's line, smoothed, drawn in towards the middle of
   the island. On an island whose height falls off from its middle that is
   a contour, so a row stands level and its lane with it. (Rows a fixed
   distance in from the coast were tried first: Port Haven's dock stands on
   a sharp point, and they swung round by fifty degrees.)
2. **The quay**: a stone waterfront along the shore either side of the foot
   of the pier, with a wall down into the water, bollards, and a lantern on
   a post every 15 m. The pier runs out of it.
3. **The main street** runs up the pier's own line to the square.
4. **The square squares up to the pier**, not to the hill, with the feature
   at the head of the main street, so you look straight up the street at it
   as you sail in. The church stands behind it to one side, and the market
   cross and its stalls to the other.
5. **Rows** fill outwards from the main street, either side: each row of
   the kit says how far up it is, how far along it runs and what stands in
   it (net lofts and the tavern on the quay; rows of three, houses and tall
   houses behind; cottages with gardens higher up). **Fronts face
   downhill**, so from the water you see doors and windows.
6. **Grandma's cottage** stands alone 30 m above the last row, on the side
   away from the church, facing the way you sail in.
7. **The lighthouse stays where it stood**: the rule for it moved out of
   `buildPort` into `lighthouseSpot`, and lots keep clear of it.

Rules:
- **A lot's floor is a doorstep above the ground at its front, and its
  back sinks into the hill** (up to 1.6 m), on a stone plinth that goes
  down to the lowest ground under it. Steps lead up to a door that stands
  high. A lot needs ground over 1.5 m and no more than 3.4 m of fall.
- **Where a building can't stand, a narrower one may**; failing that the
  row moves along. Nothing stands on the pier, in the lighthouse, on the
  square, on another lot, or more than 80° round from the dock.
- **Held ground.** Port Haven's slipway (Phase 10.3) is a lot 13 m wide
  beside the dock, from 12 m out in the water to 16 m up the beach. Nothing
  is built, paved or stood on it; the quay stops short of it.
- **Trees keep out.** Every lot, everything paved and the slipway join the
  `exclusions` that `buildDecor` respects, so the island's own trees grow
  round the town and between its gardens. The layout plants fruit trees of
  its own in the gardens.

### Lights at night

No light is added to the scene. Everything lit is a bright flat colour
that the bloom picks up, and is plainly lit without it.

- **Windows** are one batch with one material. A pane is glass blue by
  day. As `night` rises from 0.25 to 0.6 each lights at its own moment, two
  in three of them in the end. Late at night two in five of those go dark
  again (a town goes to bed), so the small hours are quieter than the
  evening. **Grandma's window is the first to light and never goes dark.**
  The tavern's are lit early and all night; the church's are coloured.
- **Lanterns**: at every door and on the quay's posts. The glass is a pane
  like any other; the glow round it is one batch of dots for the whole
  town, never smaller than a couple of pixels, so the lights still show
  from far off.
- **The clock** has a lit face on each side, and its hands tell the game's
  own hour.
- **On the water**, a broken warm streak lies out from each quay lamp, on
  flat quads that ride the waves as the surf does. No change to the ocean's
  shader was needed.
- **From far off** one soft glow sits over the town, coming up between
  550 m and 1,100 m, so a port shows on the night horizon first.
- **Weather** dims every light (`lampDim`): to about two thirds in rain and
  fog, half in a storm. They never go out. Fog thins a lit pane less than
  it thins a wall.

### Cost

Measured first, as the plan asked: on Low at 1280×720, sailing into Port
Haven with its huts drew about 150 draws and 470,000 triangles in 2.1 ms.
The five huts were 10 draws and 560 triangles of that.

- **The budget** (`TOWN_BUDGET`): 16 draws and 30,000 triangles a town up
  close, 14 and 24,000 on Low, 5 and 6,000 from far off. Port Haven is 12
  draws and 26,800 triangles (10 and 20,600 on Low; 4,500 from far off).
- **What it costs in a frame:** nothing that can be measured. With the
  town or the huts, in the same session, a frame is 2.0 to 2.2 ms either
  way; the town draws 15,700 more triangles (3%) and one draw call fewer,
  because about thirty trees stand aside for it.
- **Levels of detail**, on the streamer's three states: *near* (under
  450 m) everything; *mid* drops the ink, the small things, the boats and
  the clock's hands; *far* (over 1,000 m) draws the houses as plain blocks,
  the feature whole, the panes and the lamps.
- **On Low:** no glazing bars, half the lamps' glow, no streaks on the
  water, no ink on the small things.
- **Building it** as the island streams in takes 6 to 7 ms on top of the
  island's own 3 to 4 ms, once.

### Checks and tools

- **`node tools/check.mjs towns`**, on the real world: every port has a
  style by its latitude and a feature of its own; a kit's houses are the
  size the plan asks and its palettes hold every colour its parts name;
  and for each town that is built: its quay, main street, square, church,
  lighthouse and feature, 35 to 60 buildings, every lot on dry ground its
  plinth can take and clear of the pier, the lighthouse, the slipway and
  every other lot, nothing more than 80° round from the dock, the treasure
  clear of it all, fronts to the sea, the feature seen from a deck 400 m
  out and over every other roof, the slipway free from the water to the
  beach, Grandma's cottage alone above the town, the windows lighting one
  at a time in the right shares and hers first, and the count of draws and
  triangles inside the budget at every distance, on High and on Low. That
  no island, dock or treasure moved is still the `forms` group's, against
  `tools/world-baseline.json`.
- **The gallery's `town` subject** builds the real island with the game's
  own streamer: `gallery.show({ show: 'town', at: 'quay', view: 'spot',
  light: 'night' })`. `at` is `quay`, `street`, `square`, `feature`,
  `light` (the lighthouse), `cottage`, `slipway` or `beach`; the views
  `deck` (from 400 m out on the way in), `crow` and `chart` are the town's
  own; `low=1`, `lod=mid|far` and `ship=<tier>` show it on Low, from
  further off, and with a ship at the pier for scale. Sheets: `towns`
  (every built port at noon, sunset and night), `town-places` (one port
  place by place, by day and by night) and `town-far` (near, mid and far,
  on High and on Low).

---

## Platforming feel: what has shipped

Ideas, not decisions. The on-foot controller already has coyote time, jump
buffering, variable jump height, step-up, ground snapping and a hard brake
on reversals. What's left is the shape of the jump, how easy it is to judge
depth, and forgiveness at ledges. Each one can be tried on its own; the
first three are the likeliest wins. Only playing them can say whether they
help.

(As built in [#63](https://github.com/James-Thibaudeau/tidewake/pull/63):
what was built is in [STATUS.md](STATUS.md). The jump uses the numbers
below. Generated islands keep the old jump's numbers for their optional
climbs, so no island changes. Ideas 5 and 6 followed; their as-built
note is under them. Ideas 4 and 7 are in
[their own section](#platforming-feel-forgiveness-at-ledges-and-smaller-things).)

1. **A shadow straight down under the explorer.** The biggest depth cue in
   a 3D platformer. Today the only shadow is the `shadows` effect
   (`fx.js`): cast at the sun's angle, gone with `?fx=0` and maybe on Low.
   A dark disc projected straight down onto whatever is below, shrinking
   and fading with height, shows where you'll land at every quality. It
   matters most on a phone.
2. **A better jump arc.** Gravity is the same up and down
   (`ashore/controller.js`, `step`), so the fall is floaty, and letting go
   of jump early cuts upward speed to 0.45 at once, a kink in the arc.
   - Fall faster: about 1.6× gravity once the explorer stops rising.
   - Hang at the top: about 0.6× gravity while jump is held and vertical
     speed is within ±1.5 m/s, so the apex is easy to steer.
   - Smoother cut: letting go early doubles gravity while still rising,
     instead of the one-off `jumpCut`.
   - There is room. A run-jump covers about 4.5 m on the flat today against
     `ASHORE.design.gapRun` of 3.4 m. With 1.6× fall gravity and the same
     `jumpVel` the apex stays 1.54 m, the jump takes about 0.57 s and a
     run-jump covers about 4.0 m. `node tools/check.mjs` (the climbers)
     says whether every required jump still makes it.
3. **Draw between physics steps.** Physics runs at a fixed 1/120 s and the
   explorer and camera are drawn exactly where the last step left them
   (`ashore/ashore.js`, `update`). At 60 or 120 Hz that lines up; at 90,
   100 or 144 Hz some frames get two steps and some none, a slight stutter
   when running. Keep the previous step's position and draw the blend
   (`acc / STEP`).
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

(As built, 5 and 6: the camera holds the feet height of the last ground
stood on (`FollowCamera.floorY`) and follows only below it, or more than
`ASHORE.feel.camHold` (2.4 m) above it, so a vent's throw stays in frame;
on the ground and on a slide it follows as before. Item 6 is
`ashore/feel.js`: the dust is one instanced mesh of small cel puffs,
tinted by the ground's tag. The plan's premise about the squash was half
right: the explorer's own animation (`explorer.js`) already sank into any
landing over 1.5 m/s. What changed is that every landing now asks for at
least `ASHORE.feel.squash`, and the extra call no longer waits for 6 m/s.
The buzz is for landings over 17 m/s (a drop of about 3 m) on a touch
screen, 18–40 ms; `navigator.vibrate` does nothing where it isn't
supported, iOS Safari included. The gallery holds the dust:
`show=outfit&dust=jump|land|turn&surface=…`, and the `dust` sheet.)

---

## Tooling: the look-dev gallery

Not a game feature: a page for looking at the art. Proposed and built
2026-11-25.

**Why.** Every shape and colour is numbers in code, and the only way to see
one was to play to it: start a voyage, get to the place, take a screenshot
from wherever the camera is. `tools/check.mjs` answers in a second for
logic; nothing did that for looks. Outfits showed the cost most: 37 styles on
one body, each fix checked against the few combinations someone thought to
try, so `outfits.js` needed four fit passes.

**What was built.** A separate `gallery.html` beside `index.html`, with its
code in `src/gallery/`. It imports the game's modules and builds its own
small scene, so the game is untouched (no game file changed) and there is
still no build step.

- **One subject at a time,** picked in the URL so a view can be linked and
  reloaded: `?show=outfit&top=coat&extra=satchel`, `?show=ship&tier=4`,
  `?show=prop&id=camp`, `?show=grove&kind=fungus`.
  - Subjects: `outfit` (the explorer), `ship` (by upgrade tier, or the
    Redwing), `prop`, `tree` (the Elder Tree), `wreck`, `grove` (the level,
    or one piece), `level` (a generated island by biome and seed, or one
    piece).
- **Fixed cameras:** `front`, `quarter`, `side`, `back`, `rear` and `top`
  frame the subject; `sail` and `foot` are the game's own lens and distance
  (small details vanish there); `face`, `helm` and `bow` are close-ups.
- **Lighting presets:** `noon`, `sunset`, `night`, `overcast`. They set a
  time of day and a weather and let `sky.js` do the rest, so the gallery
  can't drift from the game's look. The ocean and the effects (`?fx=`) are
  the game's own too.
- **Poses** for the explorer: `stand`, `walk`, `run`, `jump`, `fall`;
  `phase` holds a stride at one point. The helm pose is seen on a ship.
- **Contact sheets:** `?sheet=tops-back` and the like draw a grid into one
  image, such as every top with every bag from behind. A sheet takes the
  parameters already in the URL, so it can be narrowed (`&bottom=skirt`).
- **Console helpers** on `window.gallery`, in the style of `tidewake.debug`:
  `show()`, `set()`, `view()`, `light()`, `sheet()`, `step()`, `frame()`,
  `state()`, `list()`. They work in a hidden preview tab.
- **Mistakes are reported, not guessed:** an unknown style, view or
  parameter shows as a warning in the caption and in `state()`.

**Decisions.**
- Subjects are built by the game's own builders (`Explorer`, `Boat`,
  `propMesh`, `generateLevel`…), never copies. None of them needed a `Game`:
  `fx.update` is handed a small stand-in for the fields it reads.
- Every show starts from time zero with the same sky, and the explorer's
  idle glances are turned off, so two screenshots of the same URL match and
  a before/after pair shows only the change.
- `tools/check.mjs gallery` checks that the page's import map matches the
  game's, that the game never imports the gallery, and that every sheet asks
  for styles, views, lights and poses that exist.

What is left (live sliders, a shot list, before/after in one image) is in
[feature-plan.md](feature-plan.md).

---

## Platforming feel: forgiveness at ledges and smaller things

Ideas 4 and 7 of *Platforming feel: possible improvements*, as they were
planned, each with how it was built (ideas 1–3, 5 and 6 are above).

4. **Forgiveness at ledges.**
   - Step up in the air: `tryStepUp` only runs when grounded, so a jump a
     few centimetres short catches the feet on the lip and slides down the
     wall. Allow a small one (about 0.25 m) near the apex or falling, while
     pushing into the wall. It may be why Archway's climber has three hops
     that need a second try.
   - Corner correction: a head that clips the edge of a ceiling or the
     underside of a ledge is nudged a few centimetres aside instead of the
     jump ending.

   *As built:* the step in the air is `ASHORE.airStep`, 0.15 m, not 0.25.
   The plan's premise was only half right: the capsule's rounded feet
   already ride over a lip up to about 0.18 m above a jump's height. On
   top of that, 0.15 m gets a held jump onto a lip 0.31 m above its
   height, and 0.25 m would have made it 0.36 m, a quarter of the jump;
   both clear the same climber hops. It runs when the explorer is in the
   air, rising slower than `hangSpeed` or falling, and steering into the
   wall (not drifting into it). The corner correction is `ASHORE.corner`,
   0.12 m: the head is moved at most that far along the sideways part of
   the ceiling's push (`ceilX`, `ceilZ` from `collide.js`), so a head
   mostly under a ceiling still stops. Of Archway's three hops, one now
   makes it; the other two were real misses, the feet half a metre or more
   below the lip or past the ledge, which no small step should save.

7. **Smaller things.**
   - Timers: coyote 0.1 s and buffer 0.12 s suit a keyboard; about 0.13 s
     and 0.15 s forgive a touch screen's extra lag.
   - Running: holding Shift the whole way is a chore. On a keyboard, run
     after about 0.5 s of steady walking, or make Shift a toggle. (Touch
     already runs with the stick at its rim.)
   - Gamepad: `input.js` reads none. An analog stick changes 3D platforming
     more than any tuning number.

   *As built:* the touch timers are `ASHORE.touch` (0.13 s and 0.15 s),
   used while the page is in touch mode (`body.touch`, the same switch that
   shows the touch controls); a keyboard or a pad keeps 0.1 s and 0.12 s.
   Running is a toggle, not a run after steady walking: how far a jump
   carries depends on the pace (a walking jump about 2.8 m, a running one
   about 4.5 m), and walking slowly along a narrow ledge or round a trunk
   is exactly when half a second of steady walking happens, so a run that
   starts by itself would lengthen the next jump unasked. A tap of Shift
   (let go within 0.3 s, nothing else pressed) runs until you stand still
   for 0.4 s or tap again; holding Shift still runs only while held, so
   the old habit works. The numbers, and `toggle: false` for hold-only,
   are `KEYBOARD` in `config.js`. The gamepad is `src/gamepad.js`: polled
   once a frame from `input.consumeActions(dt)`, and only while a pad is
   connected. Left stick to move (analog: a half tilt walks slowly), right
   stick to look, A to jump, X to act, either trigger to run; at sea the
   left stick steers, the D-pad works the sail, A or X acts, RB and LB are
   the fireworks; Start, Back and Y are pause, chart and journal. The
   pause screen lists them once a pad is connected. Numbers in `PAD`.

---

## Delivery

One feature branch and PR per phase, matching how the repo already works
(`feature/...` → PR → merge):

| PR | Branch | Depends on |
| --- | --- | --- |
| P0 | `feature/foundations-v2` | — |
| P1 | `feature/character-creator` | P0 |
| P2a | `feature/quest-board` | P0 (can run in parallel with P1, but both touch the port sheet tabs; land P1 first or agree on the tab markup up front) |
| P2b | `feature/main-story` | P2a (story quests reuse the quest engine, tracker and map markers), plus the journal text written and approved |
| P3 | `feature/ashore-core` | P0, and P1's articulated explorer |
| P4 | Fourteen smaller PRs: see *Phase 4 in smaller PRs* | P2, P3 |
| P5 | (done: one PR, with the water work) | P4 |
| P6 | One refit per Phase 4 biome PR | P3, and that biome's Phase 4 work |
| P7 | `feature/living-sea` | P2a (report quests) |
| P8 | `feature/rival-captain` | P3, P7 (encounters come through the director), the epilogue letters, and the rival's text written and approved |
| P9 | Three smaller PRs: see *Phase 9 in smaller PRs* | — (builds on Phase 5's wave set and shore map) |
| P11 | Four smaller PRs: see *Phase 11 in smaller PRs* | — |
| P12 | Four smaller PRs: see *Phase 12 in smaller PRs* | — (12.2 uses Phase 9's zones; landmark themes ashore come with each landmark) |

Rows for the phases still to come are in [feature-plan.md](feature-plan.md).

---

## Risks that were settled

Risks and open questions from the plan that the work has since settled.
The ones still open are in [feature-plan.md](feature-plan.md).

- **Explorer refactor:** the helm IK, spyglass eye position and per-tier
  positioning all depend on today's rig. Phase 0 has to keep the helm pose
  pixel-identical before anything new is added.
- **Sea time while ashore (settled in 4.8):** the day/night clock and the
  weather keep running. Before refit 3 a storm drags the anchor: you have
  90 s to get back aboard, or she takes a fifth of her hull on the rocks and
  you row out after her. The tempered chain holds. If playtests find the
  timer stressful, lengthen it before taking it away.
- **Refit order (decided 2026-11-23):** refits follow the story (rocky →
  tropical → volcanic → cold), so each one unlocks the next journal. The
  cost is that rocky, with its sheer ledges, comes before the gentler
  tropical biome, so the early rocky levels need tuning down.
- **Rival name and look (decided 2026-11-25, open to change):** Sable keeps
  the working name and is "they". Dark tricorn with a plume, crimson coat,
  black ship with crimson sails. The grandmother is "the captain of the
  crimson sails" and is never named.
- **AI boats (done):** `Boat` now takes options, so the Redwing is a
  second boat with its own livery and no lights, sailed by `AutoHelm` in
  `race.js`.
- **Saltmarsh's skyline:** giving the island a mountain changes a port
  players already know. That is the price of the omen being honest. If it
  moves the dock or the houses badly, a lower peak (about 70u) still reads
  as a mountain.
  (Settled in 13.1: the peak is 95 m, and the check holds the shore, the
  dock and the houses where they were.)

---

## File plan

```
src/
  events.js            (P0) tiny emitter used by Game
  explorer.js          (P0/P1) articulated rig, poses, build-from-profile
  cosmetics.js         (P1) catalogue, palettes, sources, starter set
  creator.js           (P1) studio scene + creator/wardrobe UI controller
  quests.js            (P2) templates, board generation, tracking, hand-in
  story.js             (P2) main-story chapters, flags, wreck + camp placement
  story-text.js        (P2) journal entries and story-card text (kept apart from logic)
  ashore/
    ashore.js          (P3) mode orchestrator: enter/leave, update, pickups, HUD
    levelgen.js        (P3) seeded module-graph generator
    modules.js         (P3/P4) per-biome room modules (geometry + colliders)
    controller.js      (P3) kinematic capsule controller
    collide.js         (P3) capsule vs box/cylinder/heightfield
    camera.js          (P3) third-person follow camera
  save.js              (P0) v2 migration
  input.js             (P0) movement layer, schemes, touch joystick
  game.js              (all) new modes, event emits, wiring
  ui.js / index.html / style.css   (all) port tabs, creator, tracker, journal, ashore HUD
  sea-events.js        (P7) event director, event actors, sightings
  race.js              (P8) checkpoints, countdown, AI helmsman
  rival.js             (P8) rival chapters, conditions, the Redwing
  rival-text.js        (P8) Sable's dialogue and story cards
  tow.js               (P8) tow line between two boats
  kraken.js            (P8) finale set piece
  ashore/pacer.js      (P8) Sable on foot: summit race, relic scramble
```
