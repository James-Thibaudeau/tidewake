# Tidewake: plans that have shipped

The original designs for work that is now built, kept for reference: the
reasoning behind the data model, the story and its writing rules, the ashore
level rules, the sea and the score. Phases 0 to 23 are here whole (with
Phase 13's follow-up, hiding Old Saltmarsh's chest), and so are the ridge
walk (an easter egg), the Sightings log as a list, the sea's foam, all seven
platforming improvements and the look-dev gallery. Phase 24 is
still being built: its design stays in [feature-plan.md](feature-plan.md)
until it ships. Many sections end with an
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
[Phase 10, things worth buying at the end](#phase-10-things-worth-buying-at-the-end) ·
[Phase 11, islands with shapes](#phase-11-islands-with-shapes) ·
[Phase 11.4, landmarks on the chart](#phase-114-landmarks-on-the-chart) ·
[Phase 12, music](#phase-12-music-that-knows-where-you-are) ·
[Phase 13.1 and 13.2, the eruption](#phase-131-and-132-the-mountain-wakes-the-eruption) ·
[Phase 13.3a, the refugees' quests and the new town](#phase-133a-the-refugees-quests-and-the-new-town-growing) ·
[Phase 13.3b, Old Saltmarsh](#phase-133b-old-saltmarsh-the-level) ·
[Old Saltmarsh's chest](#old-saltmarshs-chest-phase-13-follow-up) ·
[Phase 14, port towns](#phase-14-port-towns) ·
[Phase 14.1, port towns](#phase-141-port-towns-the-system-and-port-haven) ·
[Phase 14.3, the northern ports](#phase-143-the-northern-ports-and-the-two-home-ports-left) ·
[Phase 14.2, the southern ports](#phase-142-the-southern-ports) ·
[The ridge walk](#the-ridge-walk-an-easter-egg-madeiras-pr1) ·
[Phase 16, more of the living sea](#phase-16-more-of-the-living-sea) ·
[Phase 16.1, the northern lights](#phase-161-the-northern-lights) ·
[Phase 16.2, castaways](#phase-162-a-castaway-on-a-sandbar) ·
[Phase 16.3, the pen pal](#phase-163-the-pen-pal) ·
[Phase 15, coming home](#phase-15-coming-home) ·
[Phase 15.1, Grandma's porch](#phase-151-grandmas-porch) ·
[Phase 15.2, the pressed-flower book](#phase-152-the-pressed-flower-book) ·
[Phase 15.3, the old crew](#phase-153-the-old-crew) ·
[Phase 17, more ways to move ashore](#phase-17-more-ways-to-move-ashore) ·
[Phase 17.1, ladders](#phase-171-ladders) ·
[Phase 17.2, boulders](#phase-172-boulders-to-push) ·
[Phase 17.3, vines](#phase-173-vines) ·
[Phase 17.4, the boulder run](#phase-174-outrunning-the-boulder) ·
[Phase 17.5, Tumbledown Key](#phase-175-tumbledown-key) ·
[Platforming feel](#platforming-feel-what-has-shipped) ·
[The look-dev gallery](#tooling-the-look-dev-gallery) ·
[Platforming: ledges and controls](#platforming-feel-forgiveness-at-ledges-and-smaller-things) ·
[Delivery](#delivery) ·
[Risks that were settled](#risks-that-were-settled) ·
[File plan](#file-plan) ·
[Phase 18, a level of its own for every island](#phase-18-a-level-of-its-own-for-every-island-shipped) ·
[Phase 18.1, the seam](#phase-181-the-seam-shipped) ·
[Phase 18.2, the plans that follow a coast](#phase-182-the-plans-that-follow-a-coast-shipped) ·
[The Sightings log as a list](#the-sightings-log-as-a-list) ·
[Phase 19, the avalanche on Frostspire](#phase-19-the-avalanche-on-frostspire-shipped) ·
[Phase 19.1, the run's seam](#phase-191-the-runs-seam-shipped) ·
[Phase 19.2, the trough on paper](#phase-192-the-trough-on-paper-shipped) ·
[Phase 20, the wailing in the north](#phase-20-the-wailing-in-the-north-shipped) ·
[Phase 20.1, the Yeti's fight on paper](#phase-201-the-yetis-fight-on-paper-shipped) ·
[Phase 20.2, the Yeti's island](#phase-202-the-yetis-island-shipped) ·
[The sea's foam](#the-seas-foam-shipped) ·
[Phase 21, honours](#phase-21-honours-shipped) ·
[Phase 22, a walk round the harbour](#phase-22-a-walk-round-the-harbour-shipped) ·
[Phase 23, under the keel](#phase-23-under-the-keel-shipped)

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

All four parts have shipped: the paint yard in 10.1
([#65](https://github.com/James-Thibaudeau/tidewake/pull/65)), fireworks in
10.2 ([#69](https://github.com/James-Thibaudeau/tidewake/pull/69)), restoring
his ship in 10.3 and launching and sailing her in 10.4. What was built is
under Phase 10 in [STATUS.md](STATUS.md).

Rules for all three:
- **Nothing makes the ship stronger.** Upgrades stay the only stats, so the
  sea zones' damage targets (Phase 9) and the story's soft gates still
  hold.
- **What you see is what you paid for.** Every purchase shows on the ship,
  at Port Haven or in the sky.
- **Prices follow measured income.** Before tuning, log the gold earned per
  hour in late-game play. Set the restoration's total at about 5–8 hours of
  that. The numbers below are starting points.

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

### Phase 10.3: Restoring grandfather's ship

Grandfather's ship lies wrecked on the rock just past the point, where the
game begins. The epilogue ends with Grandma saying *"Just remember to come
home."* This project lets you bring *him* home: raise his ship and rebuild
her at Port Haven (the launch and sailing her are 10.4, below).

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

**As built:**
- **The pieces' vaults:** the root gate (the Elder Grove), the storm cave
  (Archway Isle), the tide shrine (the Sunken Temple), the old forge (Mount
  Cinderhorn, in place of the traders' cache) and the ice cave
  (Frostspire). Every landmark is walkable, so every stage but the first
  asks for its piece.
- **The cards' text** is in `restore-text.js`, not `story-text.js`, with
  the shipwright's words and the plaque's, as Grandma's are in
  `home-text.js`.
- **The slipway** is the town's reserved `slipway` lot (Phase 14), beside
  the pier. The bow points up the beach and the stern to the sea, as a ship
  is launched; `slipwayFrame` (`restore-rules.js`) says where the ways and
  every point of her stand, so 10.4's launch can slide her down the same
  line.
- **She grows a stage at a time:** broken in two on barrels, whole and
  patched (the new oak pale) but listing, upright on a new keel, masts and
  figurehead, furled sails and rigging, and the cabin lit at night.
  Scaffolding stands on her far side from the pier until she is finished.
- **The plaque** is read from the boat by the rock, as the wreck's walk
  aboard was offered: *"Here an old captain ran aground a few hours from
  home. His ship was raised by his grandchild and is home
  again."*

### Phase 10.4: Launching his ship and sailing her

As designed. What was built, and where it differs, is under 10.4 in
[STATUS.md](STATUS.md): the hull style is `boat/his-ship.js`, not
`boat/model.js`; each ship's livery is saved (`restore.livery` is hers); and
`restore.sail` remembers the sail with Grandma.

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

**Save:** `restore = { open, stage: 0–7, have, ship: 'own' | 'his' }` is
already saved (10.3, `restore-rules.js`): 10.4 sets stage 7 at the launch
and `ship` when you switch. `normalizeRestore` keeps `ship` at `'own'`
until stage 7.

### Phase 10 in smaller PRs

| PR | Branch | What it adds | Depends on |
| --- | --- | --- | --- |
| 10.1 | (done, #65) | The paint yard: paints, cloth, emblems, flags, figureheads, earned paints; the crimson dye moved in; gallery sheets | — |
| 10.2 | (done, #69) | Stores, rockets, specials and the finale; the sea flash; Sable's answer | — |
| 10.3 | (done) | The restoration quest and its six stages at the slipway; the wreck site retired; the stage cards | The epilogue and the five landmarks (all done) |
| 10.4 | (done) | His ship as a hull style (bigger and more ornate than any tier); the launch scene with the town's fireworks; the sail with Grandma; switching ships at Port Haven | 10.2 (done), 10.3 |

**Done when:** a late-game captain has something worth saving up for; the
paint yard's choices show on every hull tier and on his ship; fireworks
work at sea and at anchor, day and night, on Low; his ship is raised,
rebuilt stage by stage in sight of the harbor, launched and sailed; and no
purchase changes a stat.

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
  fits the largest hull, and grandfather's ship ([Phase 10](#phase-10-things-worth-buying-at-the-end),
  `sizeScale` 1.4).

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

## Phase 13.1 and 13.2: The mountain wakes (the eruption)

Saltmarsh's mountain (13.1) and the eruption itself (13.2): the call, the
three trips, the beach, and the port moved to a camp on Saffron Reach. 13.3
(the refugees' quests, the new town growing back, and Old Saltmarsh as a
level) is *Phase 13.3a* and *Phase 13.3b* below; the phase's saves, modules,
checks and PRs close this section. This is the design as it was written;
STATUS.md's Phase 13 entries say where the build differs. Its one follow-up,
hiding Old Saltmarsh's chest, has shipped too: [Old Saltmarsh's chest](#old-saltmarshs-chest-phase-13-follow-up).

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
eruption keeps its own state (see *Saves* in this phase, below).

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
  The first card gets a picture of its own (`STORY_ART`): the beach,
  the town on it, the mountain burning across the water.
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

- **The new town's growth** (a camp that becomes a town that is never
  finished, as the refugees' quests are done) is 13.3's:
  [Phase 13.3a](#phase-133a-the-refugees-quests-and-the-new-town-growing) below.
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

---

### Saves

`state.eruption = { stage, trip, you, sable, quests, day }`:
- `stage`: `none` → `omen` → `called` → `run` → `done`;
- `trip`: 1–3 during the run;
- `you`, `sable`: how many each carried;
- `quests`: how many of the refugees' quests are done (the town's look);
- `day`: the day the mountain was done (13.3a: the first quest opens the
  day after; 0 in a save from before, which opens it at once).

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
| 13.1 | (done, #75) | **Shipped.** Saltmarsh's mountain and its omens; both docks; `eruption-rules.js`, `ERUPTION` and the `eruption` check. Nothing erupts yet | — |
| 13.2 | `feature/eruption` | **Shipped.** The call, Sable, the three trips, fireballs, the `ashfall` zone, the great wave, the damage targets and the test pilot, the beach, the free repair, the port moved to a camp on Saffron Reach, the old island burning at sea (not yet landable), the music and sounds | 13.1, 4.9 (the volcano's sea art), the text (approved 2026-11-30, `docs/eruption-text.md`) |
| 13.3 | (done, #145 and #146) | **Shipped**, in two halves: 13.3a, the five refugees' quests and the new town growing; 13.3b, Old Saltmarsh as a level with its town pieces. One follow-up: hide its chest (above) | 13.2 |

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

## Phase 13.3a: The refugees' quests, and the new town growing

The half of 13.3 that is not the level: the five quests on New Saltmarsh's
board and the town's four looks. The other half, Old Saltmarsh as a level
(13.3b), is [Phase 13.3b](#phase-133b-old-saltmarsh-the-level) below. This is the design as it
was written, then how the build differs.

### The new town grows

**The new port works from the first day**: Quest Board, repairs,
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
- **Later, maybe (not built):** Sable is on the island for the bell and you bring it
  down together (`LandRace` with a new kind where finds are shared, not
  raced). Not needed for the phase to be done.

### As built

- **The chain.** `REFUGEE_QUESTS` and `refugeeOffer` in `eruption-rules.js`
  (pure); `eruption-quests.js` is the game's side. The quest under way is an
  ordinary quest in `state.quests.active` marked `refugee: <id>`, like the old
  crew's favours: it takes no slot on the board and can't be given up.
- **"Open the day after" needed a day**, so `state.eruption` gained `day`, the
  day the mountain was done. A save from before has 0, and the first quest is
  on the board at once.
- **What floats** is a new quest type, `gather`: five crates at fixed places
  in the channel (seeded, in water over 9 m deep, clear of rocks), each under
  a thin beam of light, fished out by sailing up slowly and pressing the
  prompt. They ride in the hold, are kept through a wreck (they float) and
  through a reload mid-trip.
- **Quests 2 to 5** name a `spot`; their item waits at
  `level.questSpots[spot]` on Old Saltmarsh's level, or at the vault of a
  level without one. They are offered only once the island can be landed on
  at all, and until the anchor holds there the card shows locked with the
  "still too hot" line.
- **Rewards:** 150, 180, 220, 260 gold and none for the bell; the charts put
  the nearest island not yet on your chart onto it (`quests.chartNearest`,
  the map fragment's own code); the tools give the paint cinder black; the
  bell is rung on its card, and at every docking after.
- **The town** is not a port town of Phase 14 (the plan there supposed the
  home kit). It is its own small layout, `camp-layout.js`, placed from
  Saffron Reach's coast: two rows of lots on two contours above the beach,
  the tower on the pier's line where the ground first reaches 7 m, garden
  beds further along, the crane on staging beside the pier. `sea-camp.js`
  draws it as one batch with its ink, plus the flames and one instanced mesh
  of panes and lanterns.

  | Look | Tents | Frames | Houses | Beds | Tower | Crane |
  | --- | --- | --- | --- | --- | --- | --- |
  | 0 (0–1 done) | 10 | 0 | 0 | 0 | four posts | no |
  | 1 (2) | 9 | 4 | 0 | 6 | first stage, scaffolded | no |
  | 2 (3–4) | 6 | 5 | 3 | 6 | full height, belfry empty | yes |
  | 3 (5) | 3 | 4 | 5 | 6 | the bell hung, scaffolding up | yes |

- 13.2's camp was laid out again: on this long, steep island it had found
  room for four tents and stood the bell posts behind the ridge.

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

**Built so far:** every town, and (14.4) each port's feature on the chart. 14.1, the system and Port Haven; 14.2, the
southern kit, Lanternfall, Brightwater and Windrest; 14.3, the northern
kit, Northwatch, Coralgate and Frostharbor, and the home ports Saltmarsh
Harbor and Driftwood Landing. How a town is laid out, lit and drawn, what
it costs and how it is checked are in [shipped-plans.md](shipped-plans.md)
(*Phase 14.1*, *Phase 14.2* and *Phase 14.3*); what they measured and where
they differ from this plan is in [STATUS.md](STATUS.md). 14.4 put each port's feature on the chart (`ui/port-pictures.js`), and
the phase is done; the life by day still to come is below.

### Building on 14.1

A port gets its town when `PORTS[name].ready` is true in `town-styles.js`
and its style has a kit in `KITS`. Until then it keeps today's huts.

- **A new style** (southern, northern) is a new entry in `KITS`: its
  `templates` (the eight, in the notation at the top of `town-styles.js`),
  `things`, `palettes`, `rows`, `square`, `lamp`, `windows` and `smoke`.
  `town-shapes.js` draws any kit; a template names colours by slot, and a
  palette has to hold every slot its kit names (the `towns` check says
  which is missing).
- **A new port in a style that exists** (Saltmarsh, Driftwood Landing) is a
  palette, its entry in `PORTS` (`quay`, `rows`, `ready`) and its feature.
- **A feature** is a template like any other (`clockTower` is the model),
  stood by `layoutTown` on the site `FEATURE_SITES` gives its kind (the
  `square`, `headland`, `pierFoot`, `hilltop`, `shallows`, `line` and
  `ridge`: *Phase 14.2* and *14.3* in shipped-plans.md). A template
  may also stand at the water's edge or on piles (`footing`), and a kit
  that draws its own lighthouse hands its lamp to `world.js` (`T.light`):
  *Phase 14.3* in shipped-plans.md says how.
- **What moves** (flags, fire baskets) belongs in `sea-town.js`, as the
  clock's hands and Windrest's sails are, or in the plan's
  `sea-town-features.js` once there is more than one.
- **The square squares up to the pier** and the rows follow the hill's
  contours. On an island whose hill is far steeper than Port Haven's
  (Saltmarsh, 95 m), check `LOT.maxStep` and the rows' `d` first: the
  `towns` check will say which lots have no ground.
- Take the `towns`, `town-places` and `town-far` sheets for every port you
  build, and run `node tools/check.mjs towns`: it holds every built town to
  the same rules and the same budget.

### The ports

North is −z. Positions are the game's own (`realWorld()`).

| Port | Position | Radius, peak | Biome | Style | Its feature |
| --- | --- | --- | --- | --- | --- |
| Port Haven | 0, 0 | 150u, 34u | Temperate | Home | **The clock tower** on the harbour square, its face lit at night |
| Saltmarsh Harbor | 3300, 1100 | 178u, 95u | Temperate | Home | **The bell tower**, and salt pans along the shore |
| Driftwood Landing | −4600, −1100 | 132u, 26u | Temperate | Home, in grey timber | **The upturned hull**: an old ship turned keel-up for a town hall, with houses on stilts and boardwalks over the shallows |
| Northwatch | 1300, −3300 | 158u, 38u | Temperate (was tropical: made so in 14.3) | Northern | **The fort and the great light**: a stone battery on the headland, and a banded lighthouse twice the height of any other |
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

### Life by day

Small, cheap and all for show. Built in 14.1: chimney smoke that leans
with the wind (a kit's `smoke` says how much: thick in Frostharbor, thin in
the south), fishing boats moored along the quay and pulled up the beach,
washing lines (still), and a clock that tells the game's hour. Still to
come:
- flags and washing that fly with the wind (a town's `update` already
  gets the wind; Windrest's mills turn with it, 14.2);
- gulls over the quay (4.12's: `ashore/critter-art.js` has the gull, in five colours).

Nobody walks the streets. Townsfolk are a later idea, and so are bells and
harbour sounds.

### What it touches

| What | Change |
| --- | --- |
| `buildPort` | Hands over to `sea-town.js`. The pier, the dock and the lighthouse's lamp and beam (`streamer.lamps`) stay as they are |
| The docked view | Check that the camera behind the port menu shows the town, not open sea |
| Fireworks | A port's cheer and the launch's finale now go up over a real town: check where they are fired from |
| **The eruption (Phase 13)** | Saltmarsh's town is the one that burns. 13.2 buries this town's roofs in ash and leaves the bell tower standing as a stump. New Saltmarsh's four looks (*The new town grows* in [Phase 13.3a](#phase-133a-the-refugees-quests-and-the-new-town-growing); as built they are a layout of their own, not the home kit) are built from the home kit with palms and awnings, plus a building set of its own: frames, scaffolding, ladders, a crane, tents. It is never finished: the bell is hung in a tower still in scaffolding, and that scaffolding is New Saltmarsh's feature, as the bell tower was the old town's. The town follows `I.port`, so `applyEruption()` moves it with everything else |
| **Grandfather's ship (Phase 10)** | The slipway's lot is reserved at Port Haven; the stages are seen against the town; "the harbor gathers" has a harbour to gather in |
| Islands with shapes (Phase 11) | Nothing: ports keep their round coast |
| The gallery's `eruption` subject | Its `town` and `dock` places show the new town; retake the `saltmarsh` sheet |
| The chart | Later (14.4): a port shows its feature as a small picture once discovered, as landmarks do (`ui/landmarks.js`) |

### Saves

Nothing is saved. A town comes from its island and the style table, so
old saves get the new towns at once.

### Checks and tools

The `towns` check, the gallery's `town` and `kit` subjects and the
`towns`, `town-places`, `town-far`, `town-kits` and `towns-low` sheets are
built (14.1–14.3), with every port in them.
- **The test for "unique":** the `towns` sheet with the labels covered.
  If two ports can be mixed up, one of them isn't done.

### Phase 14 in smaller PRs

| PR | Branch | What it adds | Depends on |
| --- | --- | --- | --- |
| 14.1 | (done, #86) | The system: `town-layout.js`, `town-styles.js`, `town-shapes.js`, `sea-town.js`; the home kit; windows and lamps at night; levels of detail; the `towns` check and the gallery's `town` subject. **Port Haven** complete, with its clock tower, Grandma's cottage and the slipway's lot. Other ports keep today's huts | — |
| 14.2 | (done) | The southern kit; Lanternfall and its lantern stair, Brightwater and its bull ring, Windrest and its windmills | 14.1 |
| 14.3 | (done) | The northern kit; Northwatch's fort and great light, Coralgate's gate, Frostharbor's longhall; and the two home ports left: Saltmarsh Harbor's bell tower and salt pans, Driftwood Landing's upturned hull and stilts | 14.1 |
| 14.4 | (done) | Each port's feature as its picture on the chart and the minimap; the lights' streaks on the water if they were held back | 14.2, 14.3 |

- 14.1 is to Port Haven what 11.1 is to Moon Island: one town, close to
  home, to judge the system by before eight more are built on it.
- **With Phase 13:** 14.3 shipped first, so the eruption buries a real
  town (Saltmarsh's 47 buildings and its bell tower: `layoutTown` on the
  island) and 13.3's New Saltmarsh grows from the home kit.

**Done when:** every port is a town with a quay, streets and a square;
you can name each one from the sea by its outline, by day and by night;
windows and lanterns come on at dusk and a port's glow shows on the
horizon; sailing into the largest town on Low costs no more than today's
port did, within a millisecond a frame; and no island, dock or treasure
has moved.

---

## Phase 14.1: Port towns, the system and Port Haven

Part of [Phase 14, port towns](#phase-14-port-towns), whose other PRs are
14.2 and 14.3 below: the goals, the table of ports, the three styles and
what a town touches are there. This is the part that is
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

## Phase 14.3: The northern ports, and the two home ports left

Built on 14.1 (above): five more towns from the same system, so this is only
what is new. Port Haven's clock tower was the one feature on the square; here
are features on the headland, at the foot of the pier, on the hilltop and in
the shallows, a second kit, and buildings that stand at the water's edge or
on piles. What was measured is under 14.3 in [STATUS.md](STATUS.md).

| Port | Kit, palette | Its feature, where | What else it alone has |
| --- | --- | --- | --- |
| Saltmarsh Harbor | Home, `saltmarsh` (salt-white walls, brown tile) | **The bell tower** (25 m: an open belfry, the bell, a lamp under it, a spire), on the square | **Salt pans**: eight shallow basins of brine on the beach flats past either end of the quay, a heap of salt raked up in each |
| Driftwood Landing | Home, `driftwood` (grey timber) | **The upturned hull** (a ship 22 m long, keel up, for a town hall: a porch and door in its side, windows along its strakes, a stove pipe), at the water's edge | **Houses on piles**: cottages and net lofts at the water's edge along the beach past either end of a short quay, a boardwalk before them over the surf, lanterns along it, and boats moored off it |
| Northwatch | Northern, `stone` | **The fort and the great light**: a stone battery on the headland past the quay's end, cannons in its embrasures, a keeper's house, and a lighthouse banded red and white whose lamp is 25.6 m up, twice any other | The great light is the port's lighthouse: it has no other |
| Coralgate | Northern, `coral` (pink coral stone) | **The gate**: two towers and a round arch 7 m wide astride the foot of the pier, white stone at its corners and round its arch, harbour walls off either side along the quay. The pier and the main street run through it | |
| Frostharbor | Northern, `snow` (tarred timber, white roofs) | **The longhall** on the hilltop above the town: carved gables, a ridge finial at each end, a fire basket burning at each end day and night, smoke from the ridge | Every roof 1.4 times as steep, chimneys lifted to match, thick smoke |

### The northern kit

`town-north.js`: the eight templates of the plan (a cottage, a house, a tall
house with a bay window, a row of three, a stone warehouse, the pub with its
hanging sign, a church with a square tower, battlements, pinnacles and a
clock, and the lighthouse: stone, with a black lantern room, 12.6 m to its
lamp), the three features, its small things (gas lamps on posts along the
quay, a crane before the first warehouses, an obelisk in place of the market
cross) and three palettes. What the kits share (a few fixed colours, a door's
lantern, the small things) moved to `town-bits.js`; the five new features are
in `town-features.js`. All three are pure.

- **Frostharbor's snow** is the kit itself, steepened (`steep` in `PORTS`):
  every gable 1.4 times as high, chimneys lifted so none is buried in the
  steeper roof, and the size of each template grown to match.
- **A port may set its own smoke** (`smoke`: Frostharbor's is thick,
  Driftwood's thin).
- **A fire basket** is a lantern whose box is in the slot `fire`: lit day and
  night, orange, with a larger glow.

### Where a feature stands

`FEATURE_SITES` gives each feature its site; `layoutTown` now knows five:

- **`square`** (the clock tower, the bell tower): at the head of the main
  street, as in 14.1.
- **`headland`** (the fort): on the shore past either end of the quay, the
  nearest ground that takes it.
- **`pierFoot`** (the gate): on the pier's own line at the back of the quay,
  facing the sea, the pier and the main street through it. It alone may stand
  on the pier.
- **`hilltop`** (the longhall): on the pier's line above the last row.
- **`shallows`** (the upturned hull): past the quay's end, at the water's edge.

`line` (Lanternfall's stair) and `ridge` (Windrest's mills) are 14.2's.

### Footings

A lot has a `footing`, from its template or its row:

- **`ground`**, as in 14.1: a doorstep above the ground at its front, its back
  sunk into the hill, on a plinth.
- **`shore`** (the fort, the gate, the northern lighthouse): at the water's
  edge. Its floor is never below the quay's top.
- **`stilts`** (Driftwood's row, the hull): a deck at 2.3 m on posts, its front
  just past the waterline. A boardwalk on piles runs over the surf before the
  row, from the quay's end.

**Nothing stands where a boat can sail.** A boat runs aground where the sea
bed is less than 0.7 m down (`AGROUND` in `config.js`, which `boat.js` reads),
and no building or boardwalk stands over water deeper than that, so a boat
stops short of all of them. (At first Driftwood's row stood over water 3.4 m
deep and boats sailed through it; Coralgate's gate went down to 1.1 m and has
moved 2 m up the quay.) Driftwood's quay is 32 m long, not 68, so its houses
on piles can line the beach either side of it.

### The camera and the buildings

The camera follows the boat 30 m out (more or less as you zoom) and only
lifted itself clear of the ground, so at Coralgate's dock it sat inside the
gate for 46° of the docked view's slow turn. Now `game.js` pulls it in front of
any building of a nearby town between it and the boat (`armClear` in
`town-layout.js`), at once, and lets it out again slowly once it is clear.

### Lighthouses

The home kit has no lighthouse: `world.js` stands its model as before. The
northern kit draws its own, so `layoutTown` places it (where the model would
have stood) and returns its lamp as `light`; where the feature is the
lighthouse (the fort), the feature's lamp is the port's. `buildPort` puts the
glow and the beam at `T.light` and draws no model of its own.

### Northwatch is temperate

Its island was tropical, which a British town with a fort doesn't suit. Its
biome is set to temperate in `World`, after every other port is placed, so no
draw from `rng()` moves (`tools/world-baseline.json` has the change). What
that changes: its trees (broadleaves and pines where there were palms), the
sea's music near it (which follows the nearest island's biome), and its green
on the chart. Nothing else reads a port's biome: a port is never landed on,
and the story and Sable choose only islands that can be.

### Checks and tools

- **`towns`** now also holds: every lot on ground its footing takes; a feature
  on the square, the headland or the hilltop over every other roof, and one by
  the water (the gate, the hull) the first thing you come to from the sea;
  the hilltop's above the rows, the headland's past the quay's end; one
  lighthouse a town, its lamp where `world.js` puts the glow, the great light
  at least twice the height of any other; the gate astride the pier with the
  main street through its arch; no building over water a boat can reach;
  Driftwood's row on piles at the water's edge, its boardwalk over the surf
  and no deeper than a boat runs aground, its boats in the water; the camera
  at every dock, turned all the way round at three distances and three
  heights, never inside a building; at least six salt pans on the
  beach flats; Frostharbor's roofs steepened and no chimney buried. The
  `eruption` group lays out Saltmarsh's real town where it used to imagine
  huts.
- **The gallery**: `town` takes `at=pans` and `at=stilts`, and `town-places`
  shows each port only its own places. The new subject `kit`
  (`show=kit&port=Coralgate&ship=5`) stands every template of a port's kit in
  its colours side by side, with a tier 1 ship and a bigger one in front.
  Sheets: `town-kits` (every built port's kit, at noon and at night) and
  `towns-low` (every town at night on Low, from the deck and the crow's nest).

---

## Phase 14.2: The southern ports

Built on 14.1 and 14.3 (above): three more towns from the same system, a third
kit, and the two feature sites 14.3 left, the ridge and the line from hilltop
to quay. What was measured is under 14.2 in [STATUS.md](STATUS.md). With it,
all nine ports have their towns.

| Port | Palette | Its feature, where | What else it alone has |
| --- | --- | --- | --- |
| Lanternfall | `lanterns` (whitewash and pastels: cream, ochre, coral, sky blue) | **The lantern stair**: a white chapel with a blue-tiled dome and a bell gable, on a terrace hung with lanterns, at the top of a stair that runs up the pier's line from the quay to its door. Strings of paper lanterns cross the stair every 2.6 m | The brightest port at night (224 paper lanterns); the main street is a stair, the square a plaza half way up it |
| Brightwater | `ochre` (ochre and terracotta walls) | **The bull ring**: a round arena 20 m across on the hilltop above the town, two tiers of arches round its white wall, a tiled rim, stands down to a barrier round an empty floor of sand, a tall gate to the sea, and ten flags round the rim. Nothing is staged in it | |
| Windrest | `whitewash` (white walls, blue doors and shutters) | **The windmills**: five white mills along one contour of the ridge above the town, 15.5 m apart, each a tapering tower under a wooden cap, its door and a lantern to the sea, and four canvas sails that turn with the wind | |

### The southern kit

`town-south.js` (pure): the eight templates of the plan, all in whitewash and
pastel stucco under low terracotta tile or flat roofs with parapets: a
cottage, a house with a flat roof and an iron balcony, a tall house under a
hipped roof with an awning and a long balcony, a row of three terraced houses
of three heights, a warehouse with an arcade, the cantina (an arcade before
it), a white mission church with a bell gable and two bells, and the
lighthouse: white and square, with a lamp room and a tiled dome, 11.4 m to its
lamp. Its small things: iron lamps on white posts, a fountain in place of the
market cross, palms in tubs (along the back of the quay and at the square's
corners), market stalls with awnings on the quay, and strings of paper
lanterns. Three palettes.

- **Flat roofs** have a face-up quad on top for the terrace (`'u'`, new in the
  notation), so a roof is one quad, not a box.
- **A paper lantern** is a box whose slot starts with `paper`: by day it is its
  own colour, after dusk it lights in that colour, warmed, with a glow 0.7 of
  the kit's lamp's. Only its front and back are panes (it hangs on a string
  across the way: its sides are left to the glow), so 4 triangles and a glow
  each.
- **Lanterns strung across the streets** (the plan's "at night"): in every
  other gap between houses along a lane, up to three a lane, at three
  quarters' size, both posts clear of the houses and the square. Brightwater
  has 9 strings, Windrest 7.

### The line and the ridge

`FEATURE_SITES` gains the two sites 14.3 left:

- **`line`** (the lantern stair): the chapel is placed as the hilltop's
  feature is, above the rows on the pier's line, and the main street from the
  quay up to it is a stair: two flights (`steps` on its paving), the quay to
  the plaza and the plaza to the chapel's terrace, the second rising off the
  ground to the terrace's floor. `meshTown` draws a stair's treads (1 m),
  risers and sides. The rows keep back from it. A string of lanterns crosses
  it every 2.6 m (`STAIR.every`) from the quay to the chapel, each at the
  height of the step under it.
- **`ridge`** (the windmills): the middle mill is the feature, on the pier's
  line above the rows; the others go out along the same contour, 3.5 m more
  than a mill's width apart, in the order 0, 1, −1, 2, −2, each tried up to
  3 m either way. If one can't stand, the whole line is taken back and tried
  again further up or down the hill.
- **A feature may say how it stands** where a house's rules don't suit it:
  `plinth` (how high its plinth may rise above the lowest ground under it: the
  chapel and the ring may have 6 m, a house 3.4), `sink` (how deep its back
  may go into the hill: the ring 4 m) and `level` (the ground within that far
  of its middle is levelled, so the ring's floor is flat). The hilltop's
  search also tries a little to either side of the pier's line for a feature
  with `level`, since Brightwater's hill falls away from it.

### What moves

The mills' sails are the first thing in a town that moves with the wind: one
set of sails, an `InstancedMesh` of five (and its ink), that `sea-town.js`
turns each frame at 0.2 + 0.75 × the wind's strength (up to 1.4) radians a
second, each mill from its own starting angle. From far off the sails are part
of each mill's block, standing still. The flags on the ring and the paper
lanterns are still.

### Checks and tools

- **`towns`** now also holds: the line's stair two flights from the quay to
  the chapel's door, at least 55 m from end to end, strung with lanterns all
  the way (a string every `STAIR.every`, each over the step it stands on, most
  of them seen from the way in); at least 200 paper lanterns at Lanternfall and
  24 in each other southern town, and Lanternfall the brightest port of all;
  the ridge's five mills on one contour, each with its sails, every one seen
  from the way in; the line's and the ridge's features over every roof and
  above the rows; a feature's own `plinth` (no more than 7 m) and `sink`, and
  a levelled floor where it says `level`; the sails' cost in every distance's
  budget.
- **The gallery**: `town` takes `at=stair` (Lanternfall's, from beside its
  foot) and `at=mills` (Windrest's), and `town-places` shows them. The kit
  subject and `town-kits` show the southern kit.

---

## The ridge walk (an easter egg: Madeira's PR1)

One island gets a level that isn't a platforming climb. It's a walk along
a real mountain path: the PR1, Vereda do Areeiro, on Madeira. It runs from
Pico do Areeiro (1,818 m) along a knife-edge ridge, through tunnels in the
rock and round Pico das Torres (1,851 m) to Pico Ruivo (1,862 m), the
island's highest point. It's about 6–7 km one way and takes about three
hours on foot. In Tidewake it should take three or four minutes, keep the
path's real shape and its ups and downs, and make anyone who has walked it
grin.

Goals:
- **The real shape.** The way the path bends, where it climbs and drops,
  and which side the drops are on all come from the real ground. They are
  not drawn by hand to look like it.
- **A walk, not a climb.** Stairs, ramps, railings, tunnels, viewpoints, and
  a couple of small, easy hops. You can fall off, but only where you go
  looking for it.
- **The famous moment.** You start in cloud on the beach, climb up through
  it, and come out at Pico do Areeiro above a sea of cloud. A trail sign
  welcomes you to the PR1, and the ridge runs away in front of you. That is
  what people remember about it.
- **The Stairway to Heaven.** The path's most famous stretch is a staircase
  running down the spine of the ridge, with nothing but cloud on either
  side. It's the photo everyone takes. In the game it has to be
  unmistakable: long, straight down the crest, and framed so you see the
  whole of it from the top.
- **A complete surprise.** Nothing in the game points to it. The Tailor,
  the log and the chart show nothing until you've found it.
- **No new mechanics.** It's built from pieces the landmark levels and the
  sighting reports already have: a pure layout checked in Node, lanterns,
  `fallBack`, "Climb down", `spots.looks`, a report quest.

### Where

**Spindle Highlands** (id 36: temperate, radius 230, peak 96, 1.8 km from
Port Haven). No other plan uses it. A green, high island fits Madeira
(heather and laurel, not black rock). "Highlands" suits a ridge. It's close
enough to home that people will land there without being sent. Whatever
form Phase 11.3 gave it stays. At sea, nothing about the island changes
until you've reported the walk (*After the walk*).

How it's hooked in: `ashore.js` picks the level by island **name**, next to
`LANDMARK_LEVELS`
(`const SECRET_LEVELS = { 'Spindle Highlands': buildRidgeLevel }`). The
island gets no `landmark`, so its music, its chart entry and how hard it
counts as stay those of an ordinary temperate island. It draws nothing from
the world's `rng()`, so nothing moves (the `forms` check holds the world to
its baseline).

### Getting the data

Two things are needed: **where the path goes** (a line on the map) and **how
high the ground is** round it (a grid of heights). Both are free to
download. A script fetches them once by hand and turns them into a plain
data file that is committed. The game and `tools/check.mjs` never touch the
network.

**The path: OpenStreetMap.** Walkers have mapped PR1 as a hiking route.
Relation **2235102** (`ref=PR 1`, `route=hiking`, "PR 1 - Vereda do
Areeiro") holds 67 ways. One query to the Overpass API returns every way
with its points and tags:

```
https://overpass-api.de/api/interpreter?data=[out:json];relation(2235102);out body;way(r);out tags geom;
```

- The bake checks that this is the right relation (its `ref` and name, and
  that the chained ways end on Pico Ruivo). Relation 4441702 is PR 1.3
  (Encumeada). (This plan first named relation 5562364, which doesn't
  exist.)
- The ways come back in no particular order and some point backwards. The
  script chains them end to end into one line, from Areeiro to Ruivo. If the
  relation holds two ways round a peak, keep the one marked as the main
  route and note the other (see *The route*).
- **Licence:** OpenStreetMap data is ODbL. The baked file carries
  "© OpenStreetMap contributors, ODbL" in its header, and the README gets a
  *Credits* line.
- Backup if OSM falls through: a GPX from Komoot or Gaia GPS, exported by
  hand. These have stricter terms and noisy GPS in the tunnels, so they're
  worse.

**The heights: AWS Terrain Tiles** (open data, no account). These are map
tiles where each pixel's colour encodes a height:
`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png`,
height = R × 256 + G + B / 256 − 32768 metres. At zoom 14 a tile is about
2 km across, so four to six tiles cover the route. The script works out
which ones from the route's bounding box, using standard web-map tile maths.
- Why these and not a GeoTIFF: a PNG can be decoded in Node with nothing
  but `zlib` (inflate, then undo the five row filters: about 60 lines). A
  GeoTIFF needs a TIFF reader. That fits "no dependencies".
- The underlying data round Madeira is about 30 m a sample, which works out
  at about 1.5 m in the level (below). That's fine for the mountains on
  either side. The path itself gets its exact ground from the layout, not
  the grid.
- If the ridge comes out too soft, Copernicus GLO-30 (the same 30 m, often
  sharper; tile `N32_00_W017_00` on AWS) is the next try, at the cost of a
  small TIFF reader in the script.
- **Licence:** Terrain Tiles asks that its sources be credited (SRTM and
  others; its README lists them). That goes on the same *Credits* line.

**The bake: `tools/bake-ridge.mjs`** (Node, no dependencies, run by hand):
1. Fetch the route and tiles into `tools/ridge-raw/` (gitignored), or reuse
   them if they're already there.
2. Chain the ways into one line and project it to metres: a flat projection
   about the route's middle (x east, z south), which is accurate to well
   under 0.1% over 3 km. Turn it so Areeiro is at the level's south end.
3. Scale it (*Scale*, below), resample it every 1 m along the path, and
   smooth the heights along it (GPS and the 30 m grid make the profile
   noisy). Named stretches can be drawn larger than the rest
   (*Stretches*, below): the Stairway to Heaven, and any tunnel that would
   come out too short.
4. Sample the heights onto a level grid of 1 m cells over the route's box
   plus a margin: about 170 × 110 cells.
5. Write `src/ashore/ridge-data.js`: a pure module, marked as generated,
   with the credits in its header. It holds the route
   (`[x, y, z, km, realHeight]` every metre), the grid (heights in
   centimetres as base64 Int16, about 50 KB), the path's real length, and
   the real points the script found (the two summits, the lowest point,
   each tunnel's ends if OSM tags them `tunnel=yes`).
6. Print the profile (height against distance) as a little text chart, so
   anyone can see at a glance that it's PR1.

### Scale

The real route is about 2.9 km in a straight line, 6–7 km along the path,
with about 370 m between its lowest and highest points.

- **Across: 1:20.** The path is about 330 m long in the level and the whole
  thing about 150 × 80 m (Frostspire is 120 m across). Walking that takes
  about 75 s. Add stairs, tunnels and stops to look, and it's about three
  to four minutes.
- **Up: 1:15**, so the ground is a third steeper than real life. That
  reads as the knife edge it is without making the path unwalkable.
  `y = (realHeight − 1,190) / 15`: Areeiro about 42 m, Pico das Torres
  about 44, the lowest point (about 1,490 m) about 20, Ruivo about 45.
- **The cloud deck** at about 14 m: a flat sheet of soft cloud filling the
  valleys. Real ground that falls below about 1,400 m disappears into it.
  That hides the level's edges (Madeira's valleys drop to a few hundred
  metres), and a fall into it is a fall: back to the last lantern.
- **The beach** is at 0, under the cloud, below Areeiro. The rowboat lands
  in grey mist. Before the walk there's a zigzag path up a gully (about
  100 m of path, 25 s) that comes out of the cloud just below the summit
  platform and the sign.
- If 1:20 makes the walk drag when played, the bake takes the scale as a
  parameter. Try 1:25 before cutting anything out.

**Stretches.** A few places matter more than their size. At 1:20 the
Stairway to Heaven (a couple of hundred metres in real life) would be about
10 m of path and a dozen steps: gone in three seconds, and nobody would
know it. So the bake takes a list of stretches, each between two real
points along the path, with its own scale across:
- **The Stairway to Heaven at 1:6:** about 30 m of path, steeper than the
  rest (*The route*).
- **Each tunnel** as long as it needs to read as a tunnel: at least 8 m.

How: inside a stretch, distance along the path counts more. The bake lays
the path out again from its real headings, so its bends stay where they
are. Everything after the stretch moves along with it. The ground within
about 25 m of the path is sampled along the path (how far along it, how
far to either side), so the ridge under a stretch is drawn larger too.
Further out the ground goes back to the plain 1:20 map, blended over the
next 15 m. The seam is low on the slopes, under the cloud deck, where
nobody sees it. A stretch makes the walk longer; the check reports the
total, so the four minutes can be kept to.

### The route

The real waypoints, in order, with their real names. The bake confirms
where each one is:

```
 Pico Ruivo (45 m) ── the summit: trig pillar, viewing platform, lantern, "Climb down"; first time: the report
     │  a last short climb
 Casa de Abrigo do Pico Ruivo (≈40 m) ── the rest hut: lantern, water tap, benches
     │  down to the saddle (≈20 m, the lowest), then up
 Pico das Torres (≈44 m) ── long stone stairs round its flank; the scramble to a gold cache
     │
 Pico do Gato: the tunnels (≈30 m) ── lantern before the first
     │  down steep stairs
 Pedra Rija ── viewpoint; the first hop, where the path has slipped
     │
 the Stairway to Heaven ── steps straight down the crest, cloud both sides
     │
 Ninho da Manta ── the viewpoint on a spur: the chest; the top of the stairway
     │  the ridge out: paved path and steps, railings, sheer both sides
 Pico do Areeiro (42 m) ── out of the cloud: the radar dome, trig pillar, the welcome sign, lantern
     │  the zigzag up the gully, through the cloud
 the beach + rowboat (0) ── spawn, in mist
```

- **The welcome sign.** At the top of the zigzag you step out of the cloud
  onto the summit platform. Ahead is a wooden trail sign in the style of
  the real ones: the PR waymark (a yellow stripe over a red one),
  **PR1 · Vereda do Areeiro**, and **Pico Ruivo** with the bake's
  distance. The first time you reach it, a line shows through the same UI
  as `spots.looks`: *"Welcome to the PR1. Pico to pico, above the
  clouds."* After that it's a sign you can read, like any other spot.
- **The Stairway to Heaven** is the showpiece, and it must be plainly what
  it is to anyone who knows it:
  - **Straight down the crest.** About 30 m of stone steps (a stretch, at
    1:6) running down the very spine of the ridge, in one line or with a
    single gentle bend, with the ground falling away sheer on both sides.
    The crest under it is only as wide as the steps, their low walls and
    the railings: no shoulder of ground to either side.
  - **Cloud on both sides.** The cloud deck sits close below there, so
    from the top the steps run down a narrow blade between two seas of
    white. That's the photo.
  - **Seen whole from the top.** The path comes to the head of the stairs
    with the stairway dead ahead and Pico do Gato and Pico das Torres
    beyond it. A spot at the top shows the line *"The Stairway to Heaven."*
    That's what everyone calls it, so the name is kept in English. The
    camera there looks along the steps and down them.
  - **No hop on it, no gap, no open stretch.** Railings both sides, top to
    bottom. It's for walking down slowly and looking.
  - **Which way it runs** comes from the data. From Areeiro it should go
    down. If the bake says up, it's built that way, and the spot moves to
    whichever end gives the view.
- **The path** is a strip about 1.8 m wide that follows the baked line. The
  grid is flattened under it (a bench cut into the slope), with the cut
  blended into the grid over 2 m either side.
- **Slopes and stairs.** Where the path rises at 25° or less, it's a ramp.
  Steeper than that, it's stairs: risers of 0.3 m (under `stepUp`, so you
  walk up them) and treads of about 0.5 m, built as boxes on the path's
  line. The real PR1 has thousands of steps, so this is true to life.
- **Railings** wherever the ground beside the path drops more than
  `safeDrop` (6 m) within 3 m. They're thin colliders, as on the real path,
  so being sheer on both sides is scary, not unfair. A few short stretches
  are left open on purpose where the drop is gentle.
- **A couple of small hops** on the way, and nothing hard: **two or three**
  in all. At Pedra Rija a short stretch of path has slipped away, leaving
  stepping stones. Near the tunnels a boulder has come down on the path,
  with a step up onto it and off the other side. Each hop is at most 1.2 m
  across and 0.5 m up, onto stone at least 1.5 m wide, with railings
  beside, so a miss puts you back on the path, not over the edge. Half of
  `ASHORE.design`'s limits; the check holds it to them.
- **Tunnels.** The grid is cut down to the path for the tunnel's length.
  The rock above is a mesh with wall and roof colliders. Inside it's dark,
  with a lamp at each end. At 1:20 a 100 m tunnel is 5 m long, so a tunnel
  shorter than 8 m gets its roof run out along the path at both ends until
  it reads as a tunnel.
- **Two ways round Pico das Torres?** If OSM holds both the tunnel route and
  the old stair route as current, the level keeps both: a fork, the only
  choice on the walk. If it holds one, there's one.
- **Lanterns** at Areeiro, before the tunnels, at the saddle, at the hut and
  on Ruivo: no more than about 70 m of path apart. Ruivo's lantern offers
  "Climb down to the beach", as the landmark summits' do.
- **Off the path** (optional, still easy): the spur out to Ninho da Manta,
  with the chest at its tip (just off the head of the Stairway, so you
  come back to the view), and a short scramble below Pico das Torres to a
  gold cache. Hops there are inside `ASHORE.design`, with nothing above a
  few metres of drop.
- **Coins** are few and along the path, as a trail, not a challenge. A gold
  cache waits at Ruivo.

### The hat: a barrete de orelhas

The chest at Ninho da Manta holds a cosmetic of the walk's own: the
**barrete de orelhas**, Madeira's traditional wool hat. It's a small cone
of knitted wool with ear flaps and a little tassel on top, in dark blue or
red with a band of pattern, as the island's people have worn it for
generations.
- `cosmetics.js`: `S('hat', 'barrete', 'Barrete de orelhas',
  'found:ridge', { secret: true, hint: 'Found above the clouds' })`.
- **`secret`** is new: a style with it isn't listed at the Tailor, and has
  no hint there, until you own it. Then it lists like any other hat. That
  keeps the surprise.
- It's modelled in `outfits.js` like the other hats, with ear flaps that
  follow the head. It wears any cloth colour; its pattern band takes the
  colour's dark partner.
- Gallery: it joins the `hats` sheet. Read the whole sheet, front and back.

### After the walk: tell someone

The first time you reach Pico Ruivo, it becomes a **report**, the quest
kind reports.js already has for things you've seen. It's carried the way
the arch crabs are: no side-quest slot, listed and marked on the chart
with the others, handed in by docking.

- **Who hears it:** the cartographer at the nearest port, which is Port
  Haven. `HEARS.ridge = 'chart'` in `sightings.js`.
- **It never goes stale**, like the crabs. `KINDS.ridge = { gold: 200 }`
  in `reports.js`: more than a sighting, because you walked it.
- **Wording** (`REPORTS.ridge` in `story-text.js`, short like the
  others):
  - added: *"A path along the roof of an island, above the clouds. The
    cartographer at {port} should hear about this."*
  - status: *"Tell the cartographer at {port}"*
  - handed in: *"'Pico to pico, above the clouds? That goes on every chart
    I sell.' Spindle Highlands now shows its trail on your chart."*
- **Then it's on the chart.** Once the report is handed in, Spindle
  Highlands gets a picture on the chart and the minimap, like a landmark's
  (`ui/landmarks.js`): two peaks with a dotted path between them along a
  ridge, and a small white dome on the left peak. It's keyed `ridge`, drawn
  only while `reports.ridge` is done, at `I.landmarkAt`. world.js sets that
  for this island by name, with no `rng()`.
- **The dome at sea** comes with it: a small white radar dome on the
  island's peak, built at sea once the report is in. People who know will
  spot it from the deck; to anyone else it's just something odd on a hill.
- **The log:** the ridge has no line in the ship's log until it's reported
  (`LOG` in sightings.js lists it last, hidden until then), so even the
  log doesn't give it away.
- **Nothing new is saved:** the report's state already lives in
  `state.quests.reports`, and the chart, the dome and the log read it from
  there.

### The look

- **Its own palette**, in `ridge-art.js`, not the temperate one: rock in
  red-brown and purple layers (the ridge is old volcanic ash), grey basalt
  dykes standing out of it like walls, green heather and broom in tufts,
  pale paving and stone steps, green-painted railings.
- **Before the fire.** A wildfire burned the ridge in 2024. The path was
  closed for two years and reopened in April 2026 (with a fee, and some
  stretches still limited). The level shows it green, as people remember
  it.
- **The landmarks people will spot:** the white radar dome on Pico do
  Areeiro, the trig pillars on both summits, the stone rest hut below
  Ruivo, the welcome sign, and the waymarks: PR paths in Portugal are
  marked with a yellow stripe over a red one, painted on rocks along the
  way.
- **The real names.** Pico do Areeiro, Ninho da Manta, Pedra Rija, Pico do
  Gato, Pico das Torres, Casa de Abrigo do Pico Ruivo and Pico Ruivo, in
  Portuguese, on the sign and in the `spots.looks` lines. Each line is
  short and says what you're looking at (*"Ninho da Manta. The buzzard's
  nest."*). The island itself keeps its name, Spindle Highlands.
- **Dawn** is when it's most itself. The level is lit by whatever time it
  is, but the gallery checks it at dawn.

### What it doesn't do

- **No story.** No journal, no note from grandfather. It's a place you
  find, and a thing you tell someone about.
- **No hint before you find it.** Nothing at the Tailor, in the log, on the
  chart or in a bottle.
- **No sea-view rebuild.** The dome is the only change at sea, and only
  after the report.

### How it plugs in

| Piece | Change |
| --- | --- |
| `tools/bake-ridge.mjs` (new) | The bake (*Getting the data*). Run by hand; never by the check |
| `tools/ridge-raw/` | The downloads. Gitignored |
| `src/ashore/ridge-data.js` (new, generated, pure) | The route, the grid, the path's length and the real points. Never edited by hand |
| `src/ashore/ridge-layout.js` (new, pure) | Everything placed on the data: the bench, ramps and stairs, the Stairway to Heaven, railings, the hops, tunnels, the zigzag, the cloud deck, the sign, lanterns, pickups, viewpoints, `groundAt` / `groundTag`. Checked in Node |
| `src/ashore/ridge.js` (new) | `buildRidgeLevel(I, opts)`, put together like `frostspire.js`; starts the report at Ruivo the first time |
| `src/ashore/ridge-art.js` (new) | The palette, the ground, paving and steps, railings, tunnel mouths, the dome, pillars, hut, sign and waymarks, the cloud deck |
| `src/ashore/ashore.js` | `SECRET_LEVELS` by name, beside `LANDMARK_LEVELS` |
| `src/cosmetics.js`, `src/outfits.js` | The barrete, and `secret` styles |
| `src/ui/` (the Tailor) | Leaves out a `secret` style you don't own |
| `src/reports.js`, `src/sightings.js`, `src/story-text.js` | The `ridge` report: its gold, who hears it, its words; hidden in the log until it's reported |
| `src/ui/landmarks.js` | The `ridge` picture, drawn once the report is in |
| `src/world.js` | `I.landmarkAt` for Spindle Highlands, by name; the dome on its peak once the report is in (a sea-view piece like the landmarks', shown or hidden by the report) |
| `src/gallery/` | Subject `ridge` (`at=beach|areeiro|sign|nest|stairway|rija|tunnel|torres|abrigo|ruivo`; in Ridge 1 it shows the bare grid with the route as a ribbon, `ridge-view.js`, and the sheet is `ridge-data`); sheets `ridge-places` and `ridge-dawn`; the barrete on `hats` |
| `tools/check.mjs` | A `ridge` group (below) |
| `README.md` | Project structure, and a *Credits* line for OpenStreetMap and Terrain Tiles |

### Saves

Nothing new is saved. The level's pickups and chest are saved by id in
`state.ashore[id]`, and their ids start with `r-` so they can't match a
generated level's ids from an older save that already landed on Spindle
Highlands (there the new level just looks unvisited). The hat is in the
wardrobe, and the report is in `state.quests.reports`.

### Checks and tools

The `ridge` group in `tools/check.mjs`:
- **The data:** the route runs one way from end to end with no gaps over
  1.5 m; its start and end heights are Areeiro's and Ruivo's to within
  15 m; its length and the grid's size are as baked; and the file stays
  under 80 KB.
- **The layout's limits:** the path is at least 1.6 m wide everywhere. No
  walked slope is over `slopeMax` and no riser over `stepUp`. There's a
  railing wherever the drop beside the path is more than `safeDrop`, except
  on the stretches listed as open. Tunnels have at least 2.4 m of headroom.
  Lanterns are no more than 70 m of path apart, and everything is inside
  `bounds`. The sign stands where you come out of the cloud.
- **The Stairway to Heaven:** at least 30 m long and 60 steps, every riser
  under `stepUp`, turning no more than 20° from end to end. The ground
  drops at least `safeDrop` on both sides along at least 80% of it, there
  are railings on both sides all the way, and no required jump is on it.
- **The stretches:** the path is continuous through each one, and the
  report gives the walk's total length and time at a walk.
- **The test climber** walks from the beach to Ruivo with **at most three
  jumps**, each no more than 1.2 m across and 0.5 m up. It also walks the
  fork both ways if there is one, and the optional spur and scramble with
  jumps inside `ASHORE.design`. From Ruivo, "Climb down" lands on the
  beach.
- **The secret holds:** a fresh save sees no barrete at the Tailor, no
  ridge in the log and no picture on the chart; after the report is handed
  in, all three are there.

Gallery: `gallery.show({ show: 'ridge', at: 'sign', light: 'dawn' })` and
`at: 'stairway'` (from its head, looking down it: the photo), and
the sheets above. By hand: `await tidewake.debug.ashore(36)`, walk it at
desktop and phone sizes and time it, then dock at Port Haven and check the
report, the gold, the chart and the dome.

Cost: the grid is about 19,000 vertices, one merged mesh. Railings and steps
are instanced, and the cloud deck is one sheet. Measure `debug.bench()` on
Low at Areeiro, where the whole ridge is in view.

### The ridge walk in smaller PRs

| PR | Branch | What it adds | Depends on |
| --- | --- | --- | --- |
| Ridge 1 | `feature/ridge-data` | The bake, `ridge-data.js`, the credits, the `ridge` check's data half, and the gallery's `ridge` subject at `at=data`: the real ground at game scale with the route on it, the Stairway to Heaven's stretch included. Nothing in the game changes yet | — |
| Ridge 2 | `feature/ridge-walk` | The level: layout, builder, art, cloud deck, the welcome sign, tunnels, railings, the hops, lanterns, viewpoints, the hook-up in `ashore.js`, the climber, the sheets. The chest holds gold until Ridge 3 | Ridge 1 |
| Ridge 2b | `feature/ridge-look` | What playing Ridge 2 showed (*After playing it: the look*, below): tunnels that are part of the mountain, fewer railings and in runs, the radar station, a cloud that is a sea and that you walk down into, the ground, plants and paving | Ridge 2 |
| Ridge 3 | (done) `feature/ridge-reward` | The barrete and `secret` styles; the report at Ruivo, the cartographer and the gold; the chart picture and the dome at sea; the log | Ridge 2b |
| Ridge 4 | (done) `feature/ridge-polish` | Dawn and night looks, footsteps on paving, and maybe a race with Sable along the path (`race.js`'s `summit`) | Ridge 3 |

**What Ridge 1 found** (the bake is `tools/bake-ridge.mjs`; its report and
`--ways` print all of this):
- **The numbers.** OSM's line is 5.3 km long (the sign says 6.1: hairpins
  nobody has drawn), so the walk is **307 m of path, 71 s at a walk** before
  stairs, stops and the beach. The route's box is 60 × 180 m, not 150 × 80,
  and the grid is 88 × 171 cells of 1.5 m (the data is 30 m a sample, which
  is 1.5 m here), 52 KB.
- **The 30 m heights can't see the knife edge.** Along the crest they read
  tens of metres low (27 m at Areeiro, 30 m at Ruivo) and get its short
  climbs backwards: they have the path falling to the Ninho da Manta, where
  mappers counted 204 steps up, and rising where the 164 steps go down. So
  the bake believes the mappers where they have counted a flight's steps
  and said which way it climbs (0.17 m a step), follows the heights between
  flights, and pins the two summits to their surveyed heights. The ground
  beside the path is lifted by the same amount, so the two still meet.
- **The Stairway to Heaven** is taken to be way 1309508646: 164 steps with
  handrails, straight down the crest towards Pedra Rija, 40 m long on the
  map. It is drawn at 1:1.1 along the path, 1:6 to the side and 1:3 up:
  **31 m of path dropping 7.4 m**, turning 8°. The crest before it and the
  climb up to the Ninho da Manta are drawn 1:6 and 1:3 too (the stretches
  `nest` and `crest`), so the steeper scale takes off coming down what it
  added going up, and Pico Ruivo (44.8 m) stays above Pico do Areeiro
  (42.0 m). A stretch now has three scales: `along`, `side` and `up`.
- **Left for the level (Ridge 2):** the ground is a rounded ridge, not a
  blade, so the Stairway's crest has to be cut sheer by the layout; the
  grid has under 2 m of rock over any tunnel, so their rock is built, not
  found; two of the five tunnels are 19 m and 12 m long in life (a metre or
  two here); the Ninho da Manta's viewpoint is 6.6 m off the path and, by
  the heights, 12 m below it; and the grid's edge shows above the cloud at
  both ends, where the ridge runs on.

**What Ridge 2 built** (`ridge-layout.js`, `ridge.js`, `ridge-art.js`), and
where it differs from the plan above:
- **The path is paving, not ground.** Slabs a metre long or less, each a
  step of at most 0.3 m from the last, laid no steeper than 0.58 (so the
  steepest of it is exactly the plan's stairs: 0.3 m risers on half-metre
  treads). You walk on the slabs; the ground is cut to just under them.
- **Hairpins get landings.** The real switchbacks are tighter here than
  the path is wide (ten of them), so each has a level round landing, as a
  corner of the zigzag does.
- **The ground is the baked grid with four cuts:** the level's edges fall
  away into the cloud; a south face and a beach stand in for the plateau
  behind Pico do Areeiro; the crest and the Stairway are cut to a blade
  (sheer on both sides along 87% of the Stairway); and a bench under the
  path.
- **Four tunnels, not five:** two that all but touch are one, and the
  12 m one is run out to 6 m. Their rock is built (the data has none).
- **The cloud:** fall or walk 2.5 m down into it anywhere on the ridge and
  you are back at your last lantern ("Lost in the cloud!"); under it on the
  beach and the zigzag you are not. The level's `waterY` is the sea there
  and the cloud on the ridge. Over the beach a tongue of mist lies up the
  face, so you come out of it just under the summit though the deck is at
  14 m.
- **Nine lanterns, not five:** five can't be 70 m apart over 420 m.
- **The Ninho da Manta is a pinnacle** 6 m off the path with one stepping
  stone out to it; the scramble below Pico das Torres is two ledges down
  the low side.
- **Two things ashore.js learned:** a look spot with `once` shows its line
  by itself the first time you pass (the sign, the head of the Stairway),
  and a level with `lost` says that instead of splashing.
- **Not built:** the fork round Pico das Torres (OSM has one way), the
  camera looking down the Stairway from its head, darkness in the tunnels.
- **Length:** 417 m from the beach (114 of zigzag), about 100 s at a walk;
  the test climber, who runs where it is wide, takes 73 s. Short of the
  three to four minutes hoped for.

**What Ridge 3 built** (the reward), and where it differs from the plan above:
- **The report starts on Pico Ruivo's top** (`level.report`, the summit's
  circle, run by `ashore.js` like a pickup), not at its lantern, with a
  banner ("The PR1, walked") the first time. `reports.js` `walked` also
  counts every walk in the log, which says "Walked n times", not "Seen".
- **The secret** is one rule in `sightings.js` (`SECRETS`, `revealed`,
  `logKinds`) that the log, the chart and the dome all ask; the Tailor asks
  `listed` in `cosmetics.js`. `world.js` gives Spindle Highlands
  `I.secret = 'ridge'` and `I.landmarkAt` on its highest point, by name
  (`SECRET_ISLANDS` in `config.js`).
- **The dome at sea** is only the ball on its tower (`sea-ridge.js`), half as
  large again as the level's, its foot run down into the island's pointed
  peak; the low building and the mast hung off the point. It is built with
  the island and shown through the streamer's `env.ridge`, so handing in
  the report needs no rebuild. The island's trees keep 16 m clear of it
  whether it shows or not, so nothing moves when it appears.
- **The chart's picture**: two peaks of red-brown rock and green slopes, the
  dotted path along the crest, the dome on the left peak and the trig
  pillar on the right, standing in cloud.
- **`debug.ridge()`** stands you a step short of Ruivo's top or by the
  chest, hands the report in, or takes all of it back.
- **Polish after playing it**: the hut's roof sits on its walls; the
  tunnels' mouths are arches of cut stone (voussoirs, keystone, quoins); the
  cloud is heaped and lit in toon bands by the real sun and sky; and the
  hole the cloud opened round you is gone (its edge drew an ink line).
  Instead, the cloud fades in a narrow cone between the eye and you.

**What Ridge 4 built** (the polish, after walking it):
- **Steps you no longer stick on.** Walking up a flight at an angle, the
  capsule met the riser's corner and step-up gave up until you turned.
  `tryStepUp` (`controller.js`) now reaches past the riser by as much more as
  the wall in the way is slanted (in a corner with a railing, the riser's
  slant). The `ridge` check walks into every step at 35° either side: 220 of
  984 stopped you before, none now.
- **No flicker on the path or at Pico do Areeiro.** It was faces drawn on
  top of each other: neighbouring slabs, the kerb and the flags, and the
  plaza and landings on the ground they cut. Every other slab now stands a
  few millimetres in from its neighbours (`treadParts`), every other railing
  bar is a little thinner, the plaza and landings sit just below their top,
  and the ground under paving is cut to the paving's floor (`floor` on each
  sample). The cloud's billows cast no shadow any more (`userData.noCast`,
  read by `fx.js`): they moved, so the shadows on the summit crawled.
- **The welcome sign stands beside the path**, on the downhill side, turned
  half towards you as you come up, with a collider. `ridge-validate.js`
  checks no part of it is on the paving. Its board is laid out again: the
  waymark and PR1, "Vereda do Areeiro", a rule, then "Pico Ruivo" and the
  distance.
- **The ground has texture** (`ridge-ground.js`, a patch on the toon
  material in world space): ripples in the sand; on the turf, clumps,
  darker drifts of heather, tufts and blades, yellow broom, lichen and bare
  red earth where it steepens; on rock, beds that follow the height with
  lines between them, cracks and scree. It costs about 0.07 ms a frame.
- **Night**: a red light on the mast that blinks once every two seconds,
  and the windows of the station's low building and of the hut lit (the
  hut's window moved to the end wall you walk up to: its back is against
  the hill). Gallery: `light=dawn` (new) and the sheets `ridge-dawn` and
  `ridge-night`.
- **Footsteps on paving**: a `paving` surface (`STEPS` in `audio/ashore.js`)
  with a toe scuff after the heel, level with stone. Nobody has listened.
- **The frame time**: at Pico do Areeiro on High, 3.2 to 3.8 ms on the
  development Mac; Pico Ruivo 3.6 to 4.4; the saddle in the cloud about 3.2;
  Low 0.6 to 1.0. Ridge 2b's 5 ms no longer reproduces, so nothing was cut.
- **Stuck by the Ninho da Manta**: past the nest the path turns back on
  itself and climbs, so two legs run 3 m apart and 3 m apart in height. The
  bench beside each left a slot at the foot of the bank, under the lower leg's
  edge: too steep to stand on, so no jump, and 0.9 m to step up. Where two legs
  run within `pinch` (2.8 m) of a point between them, the ground is graded
  straight from one's paving edge to the other's. The `ridge` check walks off
  the path from every other metre, both ways, either side, walking and jumping
  (1,680 walks), and asks that wherever you stop, pushing and jumping takes you
  somewhere. It raised the ground in nine places, 1.7 m at most (the zigzag's
  corners), and found this the only trap.
- **Not built:** the race with Sable along the path (it was a maybe).

Ridge 1 is the cheap way to find out whether this works. If the real
ground at 1:20 / 1:15 doesn't look like PR1 in the gallery, or the
Stairway to Heaven doesn't read as itself, change the scales and stretches
before any level work. Ridges 2 and 3 can ship together, since
nobody will find the walk by accident between them anyway.

**Done when:** you can land on Spindle Highlands, climb out of the cloud
to a sign welcoming you to the PR1, walk down the Stairway to Heaven
between two seas of cloud and know it at once, and walk on to Pico Ruivo in a few
minutes with only a couple of easy hops; the barrete is in the chest at
Ninho da Manta; telling the cartographer at Port Haven pays 200 gold and
puts the trail on your chart; nothing gives any of it away beforehand;
someone who has walked it recognises it; and `node tools/check.mjs ridge`
holds it to the data.

### After playing it: the look (Ridge 2b)

Ridge 2 was played on 2026-11-30 by someone who has walked the real path.
The walk works; the look doesn't yet. Five things, and each is specified
below: the tunnels, the railings, the radar station, the cloud, and where
the cloud lies. This comes before Ridge 3: there's no point rewarding a
walk that looks unfinished.

Goals:
- **Nothing reads as a box.** Whatever is built should look as if it
  belongs to the mountain or was put there by people, never like the
  collider under it.
- **The cloud is the star.** It's what people remember of the PR1, and it
  takes up half of every picture.
- **In and out of the cloud.** The peaks stand above it and the low parts
  of the path go down into it, as on the real walk.
- **The walk doesn't change.** The path, the hops, the lanterns' places and
  what the test climber does stay as Ridge 2 has them, except where a rule
  below says otherwise.

#### 1. Tunnels: through the mountain, not through a stack of blocks

Today a tunnel is three dark boxes a metre (two walls and a roof) standing
on the ridge, in colours the ground doesn't have. They look dropped there.

- **The mountain rises to meet the path.** At each tunnel the ground itself
  is raised into a rib of rock across the path: a new cut in
  `ridge-layout.js`'s `ground`, beside the bench and the blade. The rib is
  5 to 8 m higher than the path (by noise, so no two are alike), runs the
  tunnel's length plus 2 m at each end, and falls away to the real ground
  over 8 to 12 m on either side, no steeper than 65°. It is drawn by the
  terrain mesh, so it has the ground's own colours: ash layers where it's
  steep, heather on top.
- **The way through.** The ground can't have a hole in it (it's a grid of
  heights), so the grid is left out along a corridor 2.6 m wide under the
  rib, and a **liner** fills it: one mesh per tunnel, lofted along the
  path, with an arched inside (2.7 m high at the crown, 1.9 m at the
  shoulders) and an outside that follows the rib. Its outside is coloured
  by `groundColour`, the same function as the ground, so the seam doesn't
  show.
- **The mouths** are rough arches, not rectangles: 9 to 11 uneven stones
  round each, in the paving's pale stone, as the real ones are dressed.
- **Dark inside.** The liner's inside is coloured by how far in you are:
  the ground's colour at the mouth, a quarter as bright 3 m in. No new
  lights (a light that comes and goes rebuilds every shader). The lamp at
  each mouth stays.
- **Colliders** stay the per-metre walls and roof, now inside the rock and
  never drawn.
- **The two short ones** (6 m and 8 m) get the same rib; a rib shorter than
  it is tall reads as a rock gate, which is what the real short tunnels
  are.

Check (`ridge`): every tunnel still has 2.4 m of headroom; the rib is at
least 4 m over the path along the whole tunnel; no rib is within 6 m of a
lantern, the boulder or a hairpin's landing; the climber still walks
through all four.

#### 2. Railings: fewer, and in runs

Today there are 343 lengths of railing, each its own 0.8 m piece with its
own post, stepping up and down with the slabs. Along the path that is 226
pieces on 303 m. They are everywhere and they look like a row of staples.

- **Where.** A railing only where a slip would cost you:
  1. both sides of the crest and the Stairway to Heaven, all the way (as
     now);
  2. both sides at the three hops (as now);
  3. where the ground beside the path drops more than `safeDrop` (6 m)
     within 3 m. Today's rule is 3 m of drop, which is most of the ridge;
  4. round the outside of a hairpin's landing where rule 3 holds.
  The zigzag keeps a railing on its downhill side only.
- **In runs.** Pieces closer than 3 m apart are joined into one run, and a
  run shorter than 4 m is dropped unless it's at a hop. A landing's ring
  joins the runs that arrive at it.
- **Target:** no more than 120 m of railing on the path's 303 m (today:
  about 180 m), in no more than 20 runs.
- **Built as a run, not as pieces.** Posts every 1.6 m, upright, standing
  on the paving's edge. The top rail and the lower rail are each one strip
  from the run's first post to its last, following the path's line and its
  slope, so on stairs they run parallel to the pitch and never step. Each
  run ends in a post. Square section, 5 cm, painted green as now.
- **Colliders** follow the runs: thin, 0.8 m lengths as now (the camera
  ignores anything that short), at the rail's own height at that point.

Check: the Stairway and the hops are still railed both sides; nowhere does
the ground drop more than `safeDrop` within 3 m of unrailed paving, except
the places left open on purpose; every run is at least 4 m; a rail's
height changes by no more than 2 cm between one vertex and the next that
isn't along its slope; and the totals above.

#### 3. The radar station on Pico do Areeiro

Today it's a white ball on a white drum, 3 m across. The real one is the
first thing you see and the thing people look back at from the Stairway.

- **Bigger.** The ball 4.4 m across on a tower 3 m high, so it shows from
  the head of the Stairway (84 m of path away).
- **The ball** has its panels: the seams of a geodesic sphere, drawn as a
  second, slightly darker tone along the edges of an icosphere's faces.
- **The tower** is a white drum with a grey band under the ball, a door at
  the foot of four steps, and a railed walkway round the top.
- **Beside it:** a low flat-roofed building with three windows and a door,
  joined to the tower; a mast with two dishes and a lightning rod; a
  chain-link fence on three sides, open to the summit's paving.
- **The summit's paving** gets a low stone wall round its southern half,
  where people stand to look.
- **The trig pillar** stays, and gets its brass plate.
- At night (Ridge 4) one red light on the mast.

Its collider grows with it: the tower, the building and the fence. The
summit's paving goes from 5 m to 6.5 m in radius to hold it, and the
zigzag's top moves out with it. No more than 1,800 triangles.

Gallery: `at=dome` (close) and `at=lookback` (from the head of the
Stairway, looking back at it).

#### 4. The cloud

Today the cloud is one flat white sheet, 84 flattened balls standing in
it, and over the beach a stack of flat sheets of mist whose edges show.

- **A sea, not a sheet.** One mesh, about 1.4 km across and 96 by 96
  cells, finer near the ridge. Its surface rolls: two layers of noise,
  swells 40 to 60 m long and 1.2 m high and ripples 12 m long and 0.3 m
  high, drifting slowly north-east at different speeds. Moved in the
  vertex shader, so it costs nothing on the CPU. Toon-shaded in three
  tones (lit tops, the white, a blue-grey in the troughs), so the swells
  read at a distance.
- **No edge.** Its colour goes to the sky's haze over the last 300 m, so
  there is no line where it stops.
- **Where it meets the mountain.** No hard line there either: each vertex
  knows how far above the ground it is (baked from `groundH`), and within
  1.5 m of the ground the cloud thins to nothing. Along that line stand
  **billows**: clumps of three to six merged spheres, 3 to 8 m across,
  lapping a little way up the slope, in every valley head. About 60 of
  them (24 on Low), rising and falling half a metre.
- **Inside it** you are in fog, not behind a sheet. When the camera is
  under the cloud's top, the scene's fog becomes the cloud: pale grey,
  30 m of sight at the surface, 14 m of sight 3 m down, eased over half a
  second as you go in or come out. `ridge.js` keeps the game's own fog and
  puts it back on `dispose`. The stack of sheets over the beach goes.
- **From below** (the beach) the cloud is a grey ceiling with the same
  swells, and the face disappears up into it.
- **Low quality:** the mesh at 48 by 48 and still, 24 billows, the same
  fog.

Cost: one draw for the sea, one for the billows. Measure `debug.bench()`
on High and on Low at Pico do Areeiro and in the cloud at the saddle;
within half a millisecond of today.

#### 5. Where the cloud lies: peaks above, the low path below

Today the cloud is at 14 m, under the whole path (whose lowest point is
24.4 m), so you only ever look down on it.

- **The deck goes up to 29 m** (`CLOUD_DECK`). The path's heights, for
  reference: Pico do Areeiro 41.9, the head of the Stairway 38.8, its foot
  31.6, the tunnels 27.5 to 34.8, the boulder 26.2, the saddle 24.4, the
  hut 38.8, Pico Ruivo 44.4.
- **What that does:**
  - The three peaks stand clear: Areeiro by 13 m, Pico das Torres by
    11 m, Ruivo by 15 m.
  - The Stairway to Heaven comes down to within 3 m of the cloud: you walk
    down it towards the white.
  - Two stretches go under: from the far end of the first tunnel past the
    boulder to the second tunnel (152 to 171 m along), and from the last
    tunnel across the saddle (217 to 258 m). Together 60 m of the path's
    303, a fifth of it. At their deepest you are 3 m and 4.6 m down.
  - You climb out of the second one towards the hut and Ruivo, into the
    sun: the walk ends the way it begins.
  - The zigzag comes out of the cloud two thirds of the way up, 13 m below
    the summit, with no trick needed.
- **Finding your way in it.** With 14 m of sight:
  - a lantern at each end of both stretches and one in the middle of the
    saddle's (so no more than 25 m apart in the cloud). They burn by day
    in the cloud, lit or not, so there is always one in sight;
  - the coins there are 4 m apart, not 8: a trail to follow;
  - a waymark at each end.
- **Lost in the cloud** can no longer mean "below the deck", since the
  path goes below it. The new rule: you are lost when you are under the
  cloud's top and more than 8 m from any paving for 1.5 seconds. Then, as
  now, back to your last lantern with the same line. The beach and the
  zigzag are paving's neighbours all the way, so they need no exception.
  `ridge-layout.js` answers `lostAt(x, y, z)` and the level turns it into
  what `ashore.js` already understands. A long fall still sends you back
  as it does today.
- **The blade** under the Stairway is cut down to the new deck (its sheer
  drop is 24 m today; 12 m reaches the cloud now), which leaves less odd
  ground for the cloud to hide.
- **The level's edges** still have to end under the cloud. With the deck
  15 m higher that is easier, not harder.

The deck's height is one dial. If a fifth of the path in the cloud is too
much or too little when played, 28 m gives 51 m of path under and 30 m
gives 87 m.

Check: both summits, the sign, the nest and the head of the Stairway are
at least 5 m above the deck; at least 80% of the Stairway is above it;
between 10% and 30% of the path is under it, in no more than three
stretches, none deeper than 6 m; in every stretch under it the lanterns
are no more than 25 m apart; the climber walks the whole way without being
lost, and a test walker who leaves the path in the cloud is lost within
12 m.

#### 6. The rest of the look

The same pass takes in what else looks unfinished:
- **The ground.** The ash's layers are stripes on every slope today. They
  should show only on steep faces, as level bands that follow height, with
  heather mottled over the gentle ground and loose stones along the foot
  of each bank beside the path.
- **The plants.** The bushes are large bright discs. Heather is low, dark
  and in drifts; broom is taller with yellow flower. Smaller, darker, in
  clumps, none on bare rock.
- **The paving.** Slabs of two sizes with a darker joint between them;
  steps with a worn nosing; the kerb a different stone.
- **The hut**, the sign's posts, and the two summits' paving get the
  detail the radar station gets, to the same standard.

**Agree the shots first.** Before the work starts, pick the gallery views
that decide whether it's done, with a photo of the real place beside each
where there is one: `at=foot` (the Stairway), `at=stairway`, `at=tunnel`,
`at=dome`, `at=lookback`, `at=saddle` (in the cloud), `at=ruivo` and
`at=overview`. A sheet, `ridge-look`, holds those eight.

#### How Ridge 2b plugs in

| Piece | Change |
| --- | --- |
| `src/ashore/ridge-layout.js` | `CLOUD_DECK` 29; the tunnels' ribs in `ground` and the corridor left out of the grid; railings by the new rule, as runs; the bigger summit; the extra lanterns and coins in the cloud; `lostAt` |
| `src/ashore/ridge.js` | The cloud (its sea, billows and fog); the tunnels' liners; `lost` from `lostAt` |
| `src/ashore/ridge-art.js` | The liner and the mouths; a run of railing; the radar station; the ground's colours; plants, paving, the hut |
| `src/ashore/ridge-cloud.js` (new) | The cloud's mesh, shader and fog, if `ridge.js` passes about 450 lines with them in it |
| `src/ashore/ashore.js` | Nothing new, unless being lost needs its 1.5 s of grace there |
| `src/gallery/` | `at=dome`, `at=lookback`, `at=incloud`; the sheet `ridge-look` |
| `tools/check.mjs` | The checks listed under each item above, in `ridge` |

Saves: nothing changes. Pickups keep their ids; the new coins in the cloud
take new ones.

**Done when:** someone who has walked it looks at the eight shots and
doesn't wince; a tunnel looks like the mountain with a hole through it;
the railings can be counted in runs; the cloud has no edge, no flat sheet
and no visible seam with the ground; and you walk down the Stairway
towards the cloud, into it past the tunnels and at the saddle, and out of
it again to Pico Ruivo.

Still open: whether the cloud should sit at one height always, or a little
higher or lower by the hour (lower at noon, so the saddle clears); and
whether the tunnels should be properly dark, which needs the hand lantern
to light in them by day.

**What Ridge 2b built**, and where it differs from the spec above:
- **Tunnels** as specified: a rib in `ground`, a liner per tunnel
  (`tunnelLiner` in `ridge-art.js`), dressed stones round each mouth, the
  inside darkening to a quarter. The colliders are the same boxes, now
  inside the rock and never drawn.
- **Railings: 128 m in runs, not 120.** The crest and the Stairway alone
  are 94 m (both sides of 47 m), so 120 was never reachable; the budget in
  `ridge-validate.js` is 140 m and 20 runs. There were about 180 m. A
  landing's ring is its own run and does not join the path's.
- **The radar station** as specified, with the wall round the south of the
  summit and a wire fence to the west (not on three sides). 6.5 m paving.
- **The cloud** (`ridge-cloud.js`): the rolling sea is 1.5 km across and
  one density of mesh (not finer near the ridge); beyond it the same cloud
  lies flat out to the haze. It opens over you when you are down in it,
  because the camera is often above its top while you are below: the spec
  missed that. The fog is the scene's, lent a fog of this file's.
- **The deck at 29 m** as specified: 65 m of path under it in two
  stretches, 4.2 m at its deepest; five lanterns that burn by day
  (`beacon`, one line in `ashore.js`); coins every 4 m there.
- **The Ninho da Manta clears the cloud by 2.6 m**, not 5: it is a
  pinnacle that only just stands out of it. The check asks 2 m of it.
- **Lost in the cloud** needs one exception after all: the beach. It is
  under the cloud and most of it is more than 8 m from any paving.
- **Not built:** a worn nosing on the steps; the red light on the mast
  (Ridge 4).
- **Cost:** at Pico do Areeiro on High, about 5 ms a frame on the
  development Mac, from about 3: over the half millisecond the spec
  allowed. In the cloud at the saddle, about 3 ms. Low was not measured.

### Decisions (2026-11-30)

1. **Spindle Highlands.**
2. **The real Portuguese names**, on the sign and in the lines.
3. **A walk with two or three small, easy hops** on the way, and the
   harder hops only off the path.
4. **A cosmetic of its own:** the barrete de orelhas.
5. **No hint at all** before you find it.
6. **A welcome sign** where you come out of the cloud.
7. **The Stairway to Heaven is the showpiece**: drawn larger than the rest
   so it reads, framed from its head, and named by its English nickname.
8. **The first finish is a report** to the cartographer at Port Haven:
   gold, then the trail on the chart.

**Decided 2026-12-01:** the report pays 200 gold, and the barrete's colours
are free like the other hats (its pattern band takes the colour's dark
partner).

---

## Phase 16: More of the living sea

Three new things for the Phase 7 director to roll, all three shipped. Each fills a gap: the
cold north has little to see at night, the sea has no people in trouble to
help, and a note in a bottle has been asking for an answer since Phase 7.

As with every event: one thing at a time, rolled by the director with its
own dice, nothing about a live event is saved, and each one gets a card in
the Sightings log and a line on Grandma's porch (15.1).

The three are *Phase 16.1* to *Phase 16.3* below, each with how the build
differs.

### Phase 16 in smaller PRs

| PR | Branch | What it adds | Depends on |
| --- | --- | --- | --- |
| 16.1 | `feature/northern-lights` | **Shipped.** The aurora: the event, the sky, the sea's tint, the music layer, the report, the earned paint | — |
| 16.2 | `feature/castaways` | **Shipped.** The sandbar, the castaways and carrying them home, the fishing boat, the rewards | — |
| 16.3 | `feature/pen-pal` | **Shipped.** The note moved first, writing back, the answers, the meeting at Lanternfall, the earned flag | 15.1 (the news keys it offers to write about) |

- Grandma's lines for all three are written in 15.1's text. The lights' line
  went live with 16.1, the castaway's with 16.2 and the pen pal's with 16.3.

**Done when:** the cold north at night has something to see; there's
someone at sea to help, and nobody is ever left; the note in the bottle gets
an answer, and you meet who wrote it; each is in the Sightings log; and the
director still sends one thing at a time.

---

## Phase 16.1: The northern lights

The first of Phase 16's three new things for the Phase 7 director to roll
(the castaways are in [Phase 16.2](#phase-162-a-castaway-on-a-sandbar) below,
and the pen pal is [Phase 16.3](#phase-163-the-pen-pal) below).
The cold north had little to see at night. As with every event: one thing at
a time, rolled by the director with its own dice, nothing about a live event
saved, a card in the Sightings log and a line on Grandma's porch.


On a clear night in the cold north, the sky lights up: curtains of green
that fold and drift, violet at their tops, for a few minutes. Nothing to do
but look, and maybe stop the boat.

**When:** a new kind, `aurora`, in `EVENTS` (`sightings.js`). It can only
happen in the cold region, at night, in clear or breezy weather, never in
cloud, rain, fog or a storm. Weight 0.8 (an iceberg is 1.2). It isn't
`rare`: you should see it on most northern night crossings.

- It has no place on the sea (it's the sky). It is "seen" as soon as it is
  bright: nobody misses the northern lights.
- **It lasts** about three minutes of real time. It swells for half a
  minute, ripples, and fades. While it's live, the director rolls nothing
  else. Sailing south out of the cold region fades it early.

**How it looks:**
- **The sky:** a new uniform, `uAurora` (0–1), in the sky dome's shader
  (`sky.js`). Two or three bands of `fbm` stretched along an arc across the
  northern sky, green at the foot and violet at the top, with folds that
  drift slowly in time. It dims the stars behind it. On High, it is bright
  enough to feed the bloom pass, as the sun does (`uSunHDR`). On Low, fewer
  octaves.
- **The sea:** the water picks up a green tint where it reflects the sky,
  and the wake glows faintly, as it does in the bloom
  (`WAKE_GLOW` in `sea-events.js`). Gentler than the bloom.
- **Ashore:** if you are ashore on a cold island when it starts, the sky
  there shows it too, if the level shares the sky dome. Otherwise that's
  for later.

**Music:** a layer over the night sea's cue while it's out: a slow,
glassy arpeggio on a bell or celesta, over warm strings. Wonder, not sorrow:
the score stays upbeat. Measured in the jukebox like every cue.

**Reported** to a naturalist (`HEARS.aurora = 'report'`), 100 gold, stale
after 2 days. **Seen three times:** an earned paint for the paint yard,
*Northern lights* (green into violet), on the cloth list.

**Grandma:** *"He wrote me about those. He said it was the sky showing off,
and that it was very nearly as good as our kitchen."*

**Saves:** none beyond `sightings.seen.aurora`.

**As built** (16.1, `feature/northern-lights`). Where the build differs from
the design above:

- **Its own file.** The rules and the actor are `sea-aurora.js` (pure: no
  three.js), not `sea-wonders.js`, so the checks can run a whole display in
  Node and 16.2 has less to collide with. The numbers are `AURORA` in
  `config.js`. `sightings.js` only lists the kind (`EVENTS.aurora = { sky: true }`)
  and asks `auroraWeight()` for its weight.
- **A look at nightfall.** Weight 0.8 against the other northern kinds, with
  the director rolling every few minutes, showed the lights on fewer than half
  of northern nights. So when a clear night falls in the cold north the
  director looks within 20 to 50 seconds, and that look is the lights six
  times in ten (`AURORA.dusk`); otherwise it is an ordinary roll. On paper
  about two northern nights in three have them.
- **When it holds.** It begins once night is past 0.6 and goes on while night
  is over 0.4 (`AURORA.begins`, `AURORA.night`), so one that starts late isn't
  cut off at once. 165 to 195 s: 30 s to swell, 25 s to fade. Cloud, rain,
  fog, dawn or leaving the cold north fade it early, in those same 25 s.
- **Ashore.** Every ashore level borrows the sea's sky, so the lights stay up
  when you step ashore, and a display can begin while you're ashore on a cold
  island (the director keeps a sky kind across `ashore:enter`, and
  `updateAshore` rolls sky kinds only). Docking still clears it.
- **The sky.** Three curtains on High, two on Low (`BANDS`), four octaves of
  noise or three (`OCT`), set by `Environment.setDetail`. The folds are two
  smooth noises, not `fbm`: `fbm` drew a jagged foot. `uAuroraHDR` is 1.3 with
  the bloom pass and 1 without.
- **The sea.** `uAurora` in the ocean's shader: green where the water mirrors
  the northern sky (north is −z), patchy, most on the crests' faces. The wake
  glows green at 0.4 of the bloom's glow (`AURORA.wake`).
- **The music is a colour, not a cue.** Like rain and night
  (`compileCue(name, { rain, night, aurora })`): two layers from `SKY` in
  `music/score.js` laid over whatever cue the night has, in that cue's own
  chords, so it is always in key. `aurora` is a slow celesta arpeggio; `glow`
  is a pad of warm strings (left out on Low). They play through the rests
  between statements. So the lights sound over plain sea, over Frostspire
  from the sea, and over a cold island's theme ashore. The game asks for it
  when the lights are a quarter bright (`MUSIC.aurora`).
- **The paint** needed a new cloth pattern, `fade`: the sail runs from the
  cloth's colour at the foot into `color2` at the head. The third sighting's
  card ("Three nights of northern lights") gives the cloth; milestones can now
  give a paint (`MILESTONES[kind].paint`).
- **Not a bounty.** A naturalist pays for the report, but no board posts a
  bounty for the lights (`BOUNTY_KINDS`): you can't go and find them by day.
- **Checks:** `node tools/check.mjs aurora` runs 40 displays on paper (swell,
  ripple, fade, early endings), and reads the shaders and the director for
  the wiring; `sea` holds the weights and the look at nightfall; `music`
  plays every cue under the lights; `paints` and `home` hold the cloth and
  Grandma's line. Gallery: subject `aurora`, sheets `aurora` and
  `aurora-swell`. `tidewake.debug.sea('aurora')` makes it a clear night in
  the cold north and lights them.

---

## Phase 16.2: A castaway on a sandbar

The second of Phase 16's three new things for the Phase 7 director to roll
(the pen pal is 16.3, below). The sea had no
people in trouble to help. This is the design as it was written; *As built*
below says where the build differs.


Somebody is waving from a sandbar in the middle of the sea. You slow down,
take them aboard, and carry them home.

**When:** a new kind, `castaway`. Temperate or tropical water, by day, in
clear, breezy or cloudy weather. Not in rough water, and not before Journal
I. Weight 0.5. Placed like the bottle but further off (`min 170, max 300,
clear 60`), so the waving is what you notice first.

**The sandbar:** a low spit of sand 10–14u long, just clear of the swell,
with foam round its edge, a driftwood post with a shirt flapping on it, and
the castaway on it, waving both arms and jumping. In the afternoon, a thin
curl of smoke from a little fire.
- The sand is solid to the boat (`ctx.bump(x, z, r, 'sand')`), but a
  **soft** stop: the boat runs aground and stops, with no damage to the
  hull.
- **The prompt:** within about 16u and slow: *"Take them aboard."* They
  wade out and climb up, and stand on deck, forward of the helm, for the
  trip (a figure on the explorer rig).
- When the event leaves, the tide covers the sandbar: it sinks out of
  sight.

**Nobody is left behind.** If you sail on, or the event times out, a fishing
boat comes for them, and you get a toast: *"A fishing boat has picked up the
castaway."* The log still counts the sighting.

**Carrying them home:** a quest like a report: no side-quest slot, no
stale date, and never lost in a wreck (they row back with you, and they
wait aboard). It's marked on the chart at their home port. Dock there for a
card: their thanks, some gold, and sometimes something to wear.

**Who** (in this order, then round again with a plain fisherman who needs a
lift):

| Who | Why they're there | Home |
| --- | --- | --- |
| A birdwatcher | Rowed out to count terns. The tide took the boat. *"Twelve terns. Worth it."* | Windrest |
| A goat | She swims out every summer. Nobody knows why. She rides at the bow the whole way and eats a rope | Driftwood Landing |
| Two newlyweds | Their borrowed dinghy sank under them. They are still very happy | Lanternfall |
| A mapmaker | Measuring the sandbar. *"Thirty-one paces long. It was forty this morning."* | Northwatch |
| A fisherman | The skiff slipped its knot while he slept. He gives you his cap | Brightwater |
| A hermit | Doesn't want rescuing at all, thank you. Asks you to carry a letter instead: *"Tell my sister I'm fine, and I'm not coming to her wedding."* | Coralgate (the letter) |

**Rewards:** 80–150 gold a rescue. **Five rescued:** an earned emblem for
the paint yard, a cork lifebuoy.

**Grandma:** *"Off a sandbar! He spent a night on one once. He said he was
surveying it."*

**Saves:** with the sightings (`state.sightings`, already saved), so
`migrate()` only fills a default: `rescue: { next: 0, aboard: null }`, where
`aboard` is `{ who, port, day }` while you carry someone.

**Modules:** `castaway` in `EVENTS`, `LOG` and `eventWeights` in
`sightings.js`; the sandbar as an actor in `sea-wonders.js`; `castaways.js`
for who's aboard, where they're going, the quest, the fishing boat and the
roster, importing no three.js; the words as `CASTAWAYS` in `story-text.js`.

**Checks:** in `events`, the castaway never in rough water, in a storm or at
night, and every sandbar in open water in 3,000 placements in a toy sea;
`castaway`: every one on the roster has a real home port and text, a castaway
aboard survives a wreck and a reload, and one left behind is always picked
up. Gallery: the sandbar with its castaway, in the sea subjects.

### As built (16.2)

- **Where it lives:** the words are their own file, `castaway-text.js`
  (`story-text.js` was already over 600 lines); the sandbar is
  `sea-castaway.js`, not `sea-wonders.js` (near 500 lines); the game's side
  (the passenger and the hand-in) is `rescue.js`, so `castaways.js` stays
  pure and holds the rules and the sandbar's phases (`CastawayEvent`). The
  numbers are `CASTAWAY` in `config.js`.
- **When:** as designed, and also not while somebody is already aboard.
- **Nobody left behind:** sail on, time out (4 minutes) or the director
  clears the sea, and the fishing boat comes in from the far side; dropped
  mid-way (docking, a wreck, going ashore), the toast still comes
  (`rescue.ended`). The director's call for Sable waits while you are within
  220 m, so a meeting never takes them from under your bow.
- **The hermit's** line is his card; he gives you the letter for Coralgate
  and a fishing boat takes him off anyway. The **fisherman's cap** is a new
  hat (`hat:fisher`, a knitted watch cap).
- **Saves:** `state.sightings.rescue = { next, aboard, saved }`: a `saved`
  count beside `next` and `aboard`, for the lifebuoy.
- **Tools:** `tidewake.debug.sea('castaway')`; gallery
  `show=sealife&kind=sandbar`, `kind=fishing`, `kind=goat`, sheet
  `castaways`; `node tools/check.mjs castaway`, and the castaway's weights
  in `sea`.

---

## Phase 16.3: The pen pal

The last of Phase 16's three new things for the Phase 7 director to roll. A
note in a bottle had been asking for an answer since Phase 7. This is the
design as it was written; *As built* below says where the build differs.

One of the notes in a bottle already says: *"I am seven. I live at
Lanternfall. Please write back. I do not know how you would."* Now you
can. You write back, throw your bottle over the side, and bottles come
back. It's the only letter-writing in the game that arrives. After six
letters, you meet them.

**Who:** a child at Lanternfall who signs their letters *"Ollie (7)"*. Later
it's *"Ollie (8). I had a birthday."* (The name is a suggestion. The text
never needs a pronoun for them.)

**How it goes:**
1. **The first note.** Move the Lanternfall note to the front of
   `BOTTLES.notes`, so it's the first note you read (old saves that have
   read three notes or more have already seen it). Once read, a card on the
   Quest Board at any port: *"Write back to Lanternfall."*
2. **Writing back.** The card offers three things to tell, taken from your
   own newest news (the same news keys as Grandma's porch, 15.1): *"Tell
   them about the whale," "…about the arch," "…about Sable."* You pick
   one. The letter is written for you, in two lines. When you next set
   sail, the explorer throws a bottle over the side.
3. **The answer.** After two days or more, the director's next bottle is
   Ollie's, and while one is due, bottles are three times as likely (as the
   ghost ship's chain does with `boost`). Ollie answers what you told them:
   *"A WHALE. How big. Bigger than a house? Bigger than two houses? I have
   drawn it. I have run out of paper."* (One line per topic, for the common
   ones, and a line that fits anything.)
4. **Six letters,** each answer asking something new. Ollie is saving up for
   a boat (*"I have four coins and a button"*), learns to swim, and starts
   to ask what it's like to sail at night.
5. **The meeting.** The sixth letter: *"Mum says I can come to the harbor
   and see your ship if you come at night."* The next time you dock at
   Lanternfall after dusk, a card: a small figure at the top of the lantern
   stair waving a lantern, with every one of your bottles on a shelf in the
   window behind them. Ollie gives you a drawing of your ship.

**Reward:** Ollie's drawing becomes a **flag** in the paint yard (earned),
which shows at your masthead: a child's drawing of a boat, in crayon colours.
A card in the Sightings log, *Pen pal*.

**How bottles find you:** they always do. Nobody knows how. Ollie says it's
because they ask them nicely.

**Grandma:** *"You're writing letters? Sending them, I mean? Good. Somebody
in this family had to."*

### Saves (as designed)

Letters live with the sightings (`state.sightings`, already saved, where the
castaways' `rescue` lives too), so `migrate()` only fills a default:

```js
sightings: {
  // …seen, miss, chain as now
  penpal: { stage: 0, topic: null, due: 0 },  // stage 0–6, 7 = met; topic: the news key you wrote about;
                                              // due: the day the answer can wash up
}
```

### Modules (as designed)

```
src/
  sightings.js       the pen pal's boost
  pen-pal.js         the letters: writing back, the answer's due day, the meeting at Lanternfall
  story-text.js      PEN_PAL text, beside BOTTLES
```

`pen-pal.js` stays small and imports no three.js, so the checks can run it
in Node.

### Checks and tools (as designed)

- **`penpal`:** every topic Grandma's news can offer has an answer or falls
  back to the line for anything; the six letters come in order; old saves
  that have read the note get the card.

### As built (16.3)

- **Where it lives:** the rules and the save's record are
  `pen-pal-rules.js` (pure), the words `pen-pal-text.js` (not `story-text.js`,
  which is over 600 lines), the game's side `pen-pal.js` (`game.penPal`); the
  numbers are `PENPAL` in `config.js`. The card on the Quest Board is
  `penPalCard()` in `ui/port.js`, above the posted work: it takes no slot.
- **The save** has two more fields than designed: `read` (the note has been
  read; a save can have read it and not written yet) and `told` (the topics
  you have written about, so the card offers new ones):
  `state.sightings.penpal = { read, stage, topic, due, told }`. `stage`
  counts Ollie's answers (0-6), 7 once you have met. `due` is 0 while your
  letter is still aboard and is set when it goes over the side.
- **The note:** Lanternfall's is first in `BOTTLES.notes`. An old save that
  read three or more notes (the old order put it third) has read it and gets
  the card; one that read one or two gets it next, and its count moves on so
  no note comes twice before the rest (`fromOldSave`, `nextNote`). Once you
  are writing, the notes go round again without it.
- **Topics:** Grandma's news keys, grouped (`topicOf`: every journal is one
  topic, Sable's chapters one, the arch and its crabs one), newest first,
  never one you have told them before; three spare ones (the gulls, the stars,
  the rain) when there is little news. Every topic but Moon Island's has an
  answer of its own; the rest get the line for anything.
- **Letters:** yours is two lines, what you told and the answer to what they
  asked last; theirs is their answer, their own news and a new question,
  signed. The answer doesn't take a turn from the letter, chart and note
  rotation (`opened` doesn't count it).
- **Over the side:** a small bottle arcs off the beam and splashes, a few
  seconds after you set sail, with a toast. There is no throwing pose for the
  explorer at the helm.
- **The meeting:** docking at Lanternfall with the night past `PENPAL.dusk`;
  by day a toast says to come back after dark. The tracker carries a quest
  (*Ollie at Lanternfall*) once the sixth letter has come. Two story cards
  (`lanternStair` art), then the drawing.
- **The flag:** `flag:drawing`, *Ollie's drawing*, earned (rule `penpal`),
  drawn by `drawCrayonShip` in `boat/marks.js` on the flag and its tile.
- **The log:** each letter from Ollie (the note included) is a `penpal`
  sighting, so the card counts letters; it says when you are asked and when
  you have met.
- **Fixed on the way:** the castaway had no picture for its Sightings card,
  so the Sightings tab couldn't open; it has one now, and the `penpal` check
  holds every card in the log to having one.

---

## Phase 15: Coming home

The whole phase has shipped. This is its overview as it was written: the
rules for all three parts, saves, modules and checks. Each part has its own
section below, with *As built* notes, and its PRs close this overview.

The story is about coming home. Grandfather sailed past the edge of the
chart and wrecked a few hours from the harbor. His letter to Sable's
grandmother ends *"Go home sometimes. I should have."* Grandma's last line
is *"Just remember to come home and tell us about them."*

The game rewards going out: further islands, rougher water, rarer sightings.
Nothing yet rewards coming back. This phase gives Port Haven three reasons
to come home, all about Grandma:
- **Grandma's porch:** you tell her what you've seen, and she tells you
  about him.
- **The pressed-flower book:** he brought her a flower from every island he
  named. You carry that on, and she presses them.
- **The old crew:** the people who sailed with him are still out there, in
  the port towns. You find them, and they come home for his ship's launch.

Rules for all three:
- **Nothing makes the ship stronger, and nothing gates the story.** It is
  all something to see, read and wear.
- **The grandparents and his ship are never named**, as everywhere else.
- **Port Haven stays a menu.** Grandma is a tab and some cards. Nothing
  here is walkable.
- **Grandma never tells you off for being away.** She is warm and dry, she
  teases, and she is proud of you. Each of her lines is two or three short
  sentences at most.
- **Writing stays apart from logic:** her lines, the flowers' labels and
  the crew's stories go in `home-text.js`.

### Saves

One new field, `state.home`, added the usual three ways (`freshState()`,
`migrate()`, `continueGame()` / `savePortState()`):

```js
home: {
  lastDay: 0,                 // the day you last docked at Port Haven
  told: [],                   // news keys Grandma has heard
  gifts: [],                  // her gifts given, by told-count
  flowers: { picked: {}, pressed: {} },   // { [islandId]: day }: in your hat band, and in the book
  crew: {},                   // { [id]: 'lead' | 'asked' | 'done' }
}
```

`migrate()` marks everything that already happened as told except the
three newest (see *Old saves* in *Phase 15.1* below).

### Modules

```
src/
  home.js            the game's side: the porch tab and its badge, news as it comes in,
                     gifts, the lamp and the wave, flowers home, the crew's quests and leads
  home-news.js       pure: the news keys, what the save says has happened, what's left to tell
  home-text.js       every line Grandma says, the flowers' labels, the crew's stories
  ashore/flowers.js  pure: placeFlower(L, rng) and the flower list
  ashore/flower-art.js   the flowers ashore; the book's pictures go in ui/icons.js
```

### Checks and tools

A `home` group in `tools/check.mjs`:
- every news key has a line in `home-text.js`, and every line has a key;
- `home-news.js` gives the same news from a fresh save, an old save and a
  finished save as expected, and old saves are left with three to tell;
- 150 generated islands per landable biome each get exactly one flower, on
  ground the test climber reaches and `clearGround` calls safe, near the
  path on easy islands; and every island lays out exactly as it did without
  it (coins and caches keep their ids);
- every landmark has its flower, within its own limits;
- every crew member's port is a real port, their favour a real quest type,
  and their keepsake a real cosmetic.

The gallery gets a `flowers` subject (all eleven, by day and by night) and
the jukebox nothing: no new music.

### Phase 15 in smaller PRs

| PR | Branch | What it adds | Depends on |
| --- | --- | --- | --- |
| 15.1 | `feature/grandmas-porch` | **Shipped.** The Grandma tab, the news and its lines, the gifts, the lamp in the window, her wave from the pier, old saves | — |
| 15.2 | `feature/pressed-flowers` | **Shipped.** Flowers on every landable island and landmark, picking, pressing at home, the book's page, the chart's marks, the rewards | 15.1 (her cards about the book) |
| 15.3 | `feature/old-crew` | **Shipped.** Grandma's cards, the six crew and their favours, *The Crew* page, their keepsakes. The launch part waits for 10.4 | 15.1; the epilogue (done) |

- 15.2 and 15.3 can be built at once, each after 15.1.
- 15.1 is mostly writing: about 45 lines, the voice to settle first.

**Done when:** coming home to Port Haven always has something waiting;
Grandma has a line for everything the game lets you do; every landable
island grows a flower that the test climber can reach; the book fills one
page at a time; the six crew are found, helped and heard, and stand on his
ship's deck; and nothing in the phase changes a stat.

---

## Phase 15.1: Grandma's porch

The first of Phase 15's three parts (the phase's rules for all three, the
pressed-flower book, and the phase's saves, modules and checks are in
[Phase 15](#phase-15-coming-home) and [Phase 15.2](#phase-152-the-pressed-flower-book); the old crew is [Phase 15.3](#phase-153-the-old-crew) below). This is the
design as it was written; STATUS.md's 15.1 entry says where the build
differs (30 kinds of news, her gifts at 5, 15 and 24 told and when
you've told her everything).


**What it is:** a **Grandma** tab in the port sheet, at Port Haven only.
When you've done something she hasn't heard about, the tab carries a badge,
like the Quest Board's. Opening it shows a card (`art: 'home'`) for each
piece of news, oldest first, **three at most a visit**; the rest wait for
the next time you dock. Each card is one line on what you did and her
answer, which is often a memory of him.

- **When it opens:** the first time you dock at Port Haven after finding
  Journal I. The first time there's news, the tab opens by itself once, to
  teach it. After that it only shows a badge: a card that pops up at every
  dock would get old fast.
- **She waits for the rest.** On a dock that plays a scene (the epilogue,
  Sable's letter, a restoration stage), the tab waits until the scene is
  over, as Sable's dock dialogs do (`afterDockDialogs`).
- **Being away counts.** If you've been away three days or more, the visit
  opens with a line about that, before the news (*"There you are. I've been
  saving the good biscuits. Not his kind."*).

**News** is anything worth telling, each told once. A piece of news is a
key, and most are worked out from the save rather than from events, so
nothing is missed when it happened somewhere she couldn't hear:

| Kind of news | Keys | How it's known |
| --- | --- | --- |
| A journal found | `journal:I` … `journal:VII` | `story.journals` |
| A landmark walked to the top | `walk:grove`, `walk:arch`, `walk:temple`, `walk:cinderhorn`, `walk:frostspire`, `walk:moon` | each level's summit find |
| Something seen at sea | `seen:whale` … `seen:ghostShip`, `seen:aurora`, `seen:castaway` | `sightings.seen` |
| Sable | `sable:met`, `sable:house`, `sable:letter`, `sable:kraken` | `rival.chapter` and its flags |
| Firsts | `first:wreck`, `first:rogue`, `first:finale`, `first:hull5` | `stats`, the rough water's flag, the fireworks, `upgrades` |
| The eruption | `eruption:done` | `eruption` |
| Flowers and crew (below) | `flowers:10`, `flowers:25`, `crew:<id>` | `home` |

About 45 keys in all, so about 45 lines to write. Some examples of the
voice:
- `journal:II` (naming islands): *"He named a rock after me once. The
  ugliest rock in the sea. He said it was the only one that would stand up
  to me."*
- `seen:whale`: *"A whale! He saw one his first week out, and wrote me six
  pages about it. Five of them were about the whale."*
- `first:wreck`: *"Everybody's first. His was in the harbor, in front of
  the whole town. Don't tell anyone I told you."*
- `sable:met`: *"The crimson sails. Oh, I know that ship. Well, her
  grandmother's. Forty years of him coming home sulking, or coming home
  insufferable."*
- `walk:arch`: *"He made me promise to write it down somewhere official that
  he sailed through. Consider it written."*

**Gifts.** Every so often she has something for you, knitted while you were
away. It goes in the Tailor's wardrobe like any other piece:

| Told | Gift (suggested) |
| --- | --- |
| 5 | A knitted bobble hat, in your sail's colour |
| 15 | Fingerless mittens, *"for the ropes"* |
| 30 | A thick fisherman's jumper |
| Everything she can be told | Her own shawl, *"he bought it at Brightwater and I never told him it itched"* |

**From the sea**, it costs almost nothing and says everything:
- While you are away, a lamp burns in the window of Grandma's cottage
  (`cottage: true` in Port Haven's town, 14.1) every night. It goes out the
  night you dock.
- When you sail in after two days or more away, she is at the end of the
  pier, waving (a figure on the explorer rig, like Sable's crew). 10.4's
  *"Grandma waves from the dock when you sail in on her"* is the same
  figure.

**Old saves:** everything that has already happened counts as told, except
the three newest pieces of news, so an old captain gets one full visit and
not forty cards.

---

## Phase 15.2: The pressed-flower book


At the bottom of his chest was *"a little book of pressed flowers, one from
every island he ever named,"* with the note *"For her, so she can see where
I've been."* Yours is the next book. It's a collection to fill, one island
at a time, and it gives you a reason to land on islands the story never
sends you to.

**On the island.** Every island you can land on has one flower growing
somewhere on its level. Ports don't (they are menus). Walk up to it and the
prompt is *"Pick the sea thrift"*: the explorer kneels and picks it, and
you carry it until you are home.
- On an **easy island**, near Port Haven, it grows beside the main path.
  Further out, it's on a side branch. On the hardest islands it is at the
  summit. So it never asks for a jump the island didn't already ask for.
- It glows faintly at night, like the moonflowers, so you can find it with
  your lantern.

**At home.** Flowers ride with you until you dock at Port Haven, and they
are **never lost**, wreck or no wreck. At Port Haven, Grandma presses them:
each is a page in the book the next time you open it. Her news cards say so
(*"Three more for the book. I've run out of heavy dictionaries. I'm using
the cookbook."*).

**What grows where.** One flower for each biome, and one of its own on each
landmark:

| Where | Flower (suggested) |
| --- | --- |
| Temperate islands | Sea thrift, pink |
| Rocky islands | Sea campion, white |
| Tropical islands | Hibiscus, red |
| Volcanic islands | Fireweed, magenta (it is the first thing to grow on new lava) |
| Cold islands | Arctic poppy, yellow |
| The Elder Grove | Forget-me-nots, at the foot of the tree with the carving |
| Archway Isle | Rock samphire, in a crack beside the keystone |
| Sunken Temple Isle | A water lily, in the temple's pool |
| Mount Cinderhorn | Mountain heather, on the shoulder he wrote about |
| Frostspire | Purple saxifrage, at the summit |
| Moon Island | A moonflower, from the bowl |

The ridge walk has no flower: nothing in the game may point to it.

**The book** is a page in the journal's Grandfather's Journals tab, after
the letters: *Your Book of Pressed Flowers*. It has one page per island
pressed, each with the flower's picture (eleven SVG drawings, in the style of
`STORY_ART`), the island's name, and the day, all labelled in Grandma's
neat hand, against his crooked one. A line at the top counts the pages
against his book: *"27 islands. He had 60. Keep going."* About 95 islands
can be landed on, so his count can be passed, and that is the last reward.

**The chart.** A pressed island gets a small flower by its name, so you can
see what's left.

**Rewards:**

| Pages | Reward (suggested) |
| --- | --- |
| 10 | A flower for your buttonhole, at the Tailor |
| 25 | An emblem for the paint yard: a pressed flower (your book's, not his: his is the one his ship carries in 10.4) |
| Every biome and every landmark | Grandma puts your book on the shelf next to his. A card, and the title *Keeper of the Book* |
| 60, more than his | A garland for the bow, at the paint yard (a figurehead), and Grandma: *"Well. Don't tell him."* |

**How it's placed.** `placeFlower(L, rng)` in a new pure module
`ashore/flowers.js` picks the spot. Like `placeCritters`, it's called last
by `layoutLevel`, with dice of its own from the island's seed, so every
island is laid out as it was and coins and caches keep their ids. It only
uses ground the test climber reaches and that `clearGround` calls safe. The
hand-built landmarks place theirs by hand, in their layout files
(`grove-layout.js` and the rest), at the spots in the table.

### As built (15.2)

- **Files:** the rules are `ashore/flowers.js` (pure: the eleven kinds and their colours, `flowerOf(I)`, the
  book's counts and rewards, `placeFlower(L, seed)`); the flower ashore `ashore/flower-art.js` (lit plant,
  unlit blooms brightened after dark, an additive glow over them; a fine ink line of its own, as the props'
  is wider than a floret); picking `ashore/flower-play.js` (`Picking`, run by `ashore.js`) with the pose
  `explorer-pick.js`; pressing `home.js` (`pressFlowers` on every dock at Port Haven); the book's page, the
  porch card and the chart's mark `ui/book.js`; the pictures `ui/flower-pictures.js` (not `icons.js`: eleven
  drawings and the chart's small flower are a file of their own). Her words are `FLOWER_TEXT` and four
  `NEWS_LINES` in `home-text.js`.
- **Placement:** `layoutLevel` calls `placeFlower` after `placeCritters`, with dice of its own, so islands
  lay out as before (`tools/level-baseline.mjs` leaves the flower out of its prints, as it does the plan).
  Easy islands: 1.3–1.6 m beside a walk; medium: a side branch 4–8 m off it and more than 3.4 m from every
  walk, reached by a plain walk (steps of 0.28 m at most); hard: a level spot by the summit. Each falls back
  to the next. Never on a crab's line, a gull's patch, a coin, a cache, the landing or the way off.
- **Landmarks** give theirs in their layouts (`flower: { x, y, z, after, way }`: the route node you leave
  from and the way to it): forget-me-nots under the carving at the foot of the Elder Tree, samphire in the
  crack below the keystone, the water lily floating at the far end of the temple's broken west walk
  (`lift` puts it on the water over the floor you wade on), heather on the shoulder below the Horn,
  saxifrage at Frostspire's summit. **Moon Island** has no landmark level: it is a generated crescent, and
  `I.moonflowers` makes its flower a moonflower.
- **Where none grows:** ports, reefs, the wreck, Old Saltmarsh once it burns, the ridge walk, and
  **Tumbledown Key** (it was built after this design and isn't in its table: a follow-up).
- **The save:** `state.home.flowers = { picked, pressed }` as planned, made good by `normalizeFlowers`. A
  picked flower is in `home`, which `saveVoyage()` writes at once, so it survives a wreck and a reload. A
  page keeps the day it was **picked**, not the day it was pressed.
- **Rewards:** the buttonhole is the Tailor's (`extra:buttonhole`, source `flowers`), given as the tenth page
  is pressed; the emblem (`emblem:pressed`) and the garland (`figurehead:garland`) are paint-yard items earned
  by their own rules (`book`, `bookPassed`). The garland comes at **61 pages**, more than his 60
  (`HIS_BOOK + 1`), with the news `flowers:his`. Every kind pressed is noted (`flowers:all`); there is no
  title system, so *Keeper of the Book* is the book page's eyebrow from then on.
- **Grandma's news about the book** (`book: true`) is not part of "everything she can be told": her shawl
  never waits on the book. Ollie has a `flowers` topic for it.
- **Checks and tools:** `check.mjs flowers` (see `CLAUDE.md`); `debug.flower()` (`'by'`, `'pick'`); the
  gallery's `show=flower&kind=<kind>|all&explorer=1`, the `pick` pose, and the `flowers` sheet.

---

## Phase 15.3: The old crew


He didn't sail alone. Journal II's cook, the crew who *"laughed"* at the
carving and the ones who sang on deck in Journal V were real people. Six of
them are still alive, retired to the port towns that Phase 14 built. You
find each one, do them a favour, and they tell you a story about him that
the journals left out. Then they come home for his ship's launch.

**When it opens:** after the epilogue, at the same time as the restoration
(10.3). On your next visit to the porch, Grandma brings it up: *"He had a
crew, you know. Six of them at the end. They still send me a card every
midwinter. Here, take the cards. They'll be glad to see a face like his."*
Each card is a lead: a small mark on the chart at a port, until you meet
that crew member.

**The crew** (names, ports and favours are suggestions):

| Who | Where | The favour (an existing quest type) | Their story | Keepsake |
| --- | --- | --- | --- | --- |
| **Hattie, the cook** | Brightwater, a soup stall by the bull ring | *Retrieve:* peppers from a tropical island's vault | *"Apologies made of flour, he called my biscuits. He ate eleven a day."* (The bottle note says *"The soup at Brightwater is not as good as they say. Go anyway."* That was him.) | A cook's apron |
| **Bram, the bosun** | Northwatch, keeper of the great light | *Sighting:* an iceberg, in a circle off Northwatch | The squall, from the deck: *"He'll have written that he steered us through. I steered. He held on to the mast and sang."* | A bosun's whistle on a lanyard |
| **Wren, the lookout** | Windrest, minding one of the mills | *Sighting:* a whale | The first sight of a new shore at dawn: *"He always made me call it, then pretended he'd seen it first."* | A lookout's knitted cap |
| **Chips, the carpenter** | Driftwood Landing, living in the upturned hull | *Salvage:* timber hauled up from a salvage site | Patching the mast after the squall. Chips is the one who says his ship can be mended, and turns up at the slipway for 10.3's stages | A carpenter's pencil behind the ear |
| **Ingrid, the navigator** | Frostharbor, by the longhall's fire | *Chart:* an island in the far north | Journal VII from below decks: *"He came down from the summit and said one word. Home. We never sailed so fast."* | A brass pair of dividers on a cord |
| **Pip, the cabin hand** | Coralgate, now its harbormaster | *Deliver:* a parcel to Port Haven, for Grandma | *"He let me steer once, in a flat calm, and told everyone I'd brought us through a gale."* Pip has meant to visit her for forty years. The parcel is news on the porch | A cabin hand's neckerchief |

- **Each favour is an ordinary quest** of a type that exists (`quests.js`),
  marked `crew`. It takes no side-quest slot (like a report), never goes
  stale, and isn't lost in a wreck.
- **The card on the Quest Board** at their port is in their name, under its
  own heading. They can be found in any order.
- **Their stories** go on a page of their own in the journal's
  Grandfather's Journals tab, *The Crew*, one entry each.
- **At the launch** (10.4): every crew member you've found stands on the
  slipway, and afterwards they stand on his ship's deck when you sail her
  (figures on the explorer rig, with outfits of their own; they don't
  change a stat). With all six there, Grandma: *"Look at that. He'd have
  cried. He cried at everything."* Crew you find after the launch join her
  then.
- **If 15.3 ships before 10.4**, the launch part waits for 10.4 and is built
  there. Chips's part at the slipway can stand on 10.3's slipway
  (`sea-slipway.js`; 10.3 is done).

### As built (15.3)

- **Files:** the rules are `crew-rules.js` (pure: the six, where they live,
  where each favour sends you, the save's record), the words `crew-text.js`
  (not `home-text.js`: the crew's lines are their own file, a first draft),
  the game's side `crew.js`, the board's cards, *The Crew* page and the
  chart's marks `ui/crew.js`, and the keepsakes' art `outfit-crew.js` (called
  from `outfits.js`). Grandma gives you the cards on the porch (`home.js`
  asks `crew.cardsDue` and deals them as you hear her).
- **The save:** `state.home.crew` as planned (`normalizeCrew` cleans it in
  `normalizeHome`); a favour is a quest `crew:<id>` in `state.quests.active`.
  Anyone `asked` whose quest is gone becomes a lead again (`mendCrew`).
- **The favours** are found in the game's own world (`favourPlace`), the same
  every time: Hattie's peppers on the nearest tropical island to Brightwater;
  Bram's iceberg and Wren's sighting in a circle off their ports where that
  sea event turns up all across it; Chips's timber from open water off the
  Landing; Ingrid's island the northernmost one you haven't charted (if
  you've charted them all, the northernmost, and her favour is ready at
  once); Pip's parcel to Port Haven. Everything but Pip's is handed back to
  them at their port. `quests.js` runs them as ordinary quests with a `crew`
  mark: no slot (`side` is the slots), no gold, no abandoning, nothing lost
  or undone in a wreck.
- **Wren watches for dolphins, not a whale:** Windrest is in the tropics,
  where whales never come.
- **Their stories** are story cards when the favour is done (Pip's is a
  note in the parcel, read at Port Haven), then the keepsake. Two news keys
  are Grandma's: `crew:parcel` (Pip's parcel) and `crew:all` (all six, once
  her launched: *"Look at that. He'd have cried..."*). Ollie has a `crew`
  topic for them.
- **Keepsakes** (source `crew`): a cook's apron and brass dividers (the
  extra slot), a bosun's whistle and a spotted neckerchief (neck), a
  lookout's stocking cap and a carpenter's pencil behind the ear (hat; the
  pencil keeps your hair as it is).
- **On his deck:** each stands at a place of their own (`deck` in `CREW`);
  at the launch, those found stand in a row by the ways behind Grandma.
- **Not built:** Chips at the slipway during 10.3's stages (his second card
  only tells the shipwright to use oak pegs).
- **Checks and tools:** `check.mjs crew`; `debug.crew()`; the gallery's
  `profile=<id>`, `aboard=all` on a ship, and the `crew` and
  `his-ship-crew` sheets.

---

## Phase 17: More ways to move ashore

The whole phase has shipped. This is its overview as it was written: the
rules for all four moves, what they touch, saves and checks. Each part has
its own section below, with *As built* notes, and *How it was split* is
its PRs.

On foot today you walk, run and jump, and the island does things to you:
a steam vent throws you up, basalt crumbles, ice slides, a gust carries
you, a crab bumps you back. The vents worked because they were something
new to *do*, not only something new to avoid. This phase adds four more:
- **Ladders:** walk up to one and push up to climb it, the camera behind
  you; push down to slide down.
- **Boulders to push:** roll one along its groove into place, and it's
  the step up a wall too tall to jump, or a stepping stone in a gap.
- **Vines:** jump at one, swing, and let go at the right moment to fly
  across.
- **Outrunning a boulder:** the big one. Lift an idol, and a boulder
  chases you down a gully to the sea. Forward is automatic; you steer,
  jump and duck, and pick up coins on the way.

All four are built for any level. The run needs a place made for it, so
the phase ends with a new hand-built level that uses all four:
**Tumbledown Key** (a working name), a jungle ruin you climb by ladder,
boulder and vine, then run down. Putting ladders, boulders and vines on
the ordinary islands is Phase 18's job: it gives every island a level of
its own, so the islands change once, not twice.

Rules for all four:
- **Built for any level**, the way vents, crumbling basalt and gusts
  were: a level lists them (`level.ladders`, `level.boulders`,
  `level.vines`, `level.run`), and the rules live in a pure module that
  the game and the test climber share. A hand-built level only has to
  list them.
- **Nothing hurts.** A slip lands you on the tier below or in water, as
  now. The worst the run does is start you over.
- **No new buttons outside the run.** Ladders take the stick, boulders
  are walked into, vines are jumped at. Ducking exists only in the run,
  where forward is automatic and down on the stick is free.
- **Every one has design limits** in `ASHORE.design`, the checks hold
  every level to them, and the test climber uses every one on its way up.
- **Gentle near home.** Wherever they go (Phase 18), easy islands get a
  ladder or a boulder only as a shortcut beside the stairs, never as the
  only way. Vines are medium and hard only.
- **Seen before Phase 18** at Tumbledown Key, and on a test level that
  `tidewake.debug` lands you on, which has every move in a row.

### The five parts

- [Phase 17.1: Ladders](#phase-171-ladders). A level lists `level.ladders`,
  the rules are `ashore/ladders.js`, and the test level
  (`tidewake.debug.moves()`) has seven of them. Boulders and vines followed
  its pattern: a held state on the controller, a camera mode, a pose and a
  stretch of the test level.
- [Phase 17.2: Boulders to push](#phase-172-boulders-to-push). A level lists
  `level.boulders`, the rules are `ashore/boulders.js`, a boulder is a moving
  collider (`level.movers`), and the test level (`tidewake.debug.moves('b1')`
  to `'b4'`) has a step, two bridges and a block of ice.
- [Phase 17.3: Vines](#phase-173-vines). A level lists `level.vines`, the
  rules are `ashore/vines.js`, the camera comes round side-on while you hang,
  and the test level (`tidewake.debug.moves('v1')` to `'v5'`) has one over a
  creek, one over a short drop and three in a row over a mere.
- [Phase 17.4: Outrunning the boulder](#phase-174-outrunning-the-boulder). A
  level lists `level.run` (a path, the idol, the gate, obstacles and coins
  placed along and across the path), and `ashore/run.js` rides you down it
  with the boulder behind. Tuning and limits are `ASHORE.chase`. The test
  gully (`tidewake.debug.run()`) has one of everything.
- [Phase 17.5: Tumbledown Key](#phase-175-tumbledown-key). The island the
  world's dice called Shell Islet, 800 m from Windrest, with a hand-built
  level (`ashore/tumbledown-layout.js`) that lists one boulder, five ladders,
  one vine and a run of 327 m; the idol is a pendant for the Tailor.

### What it touches

- `ashore/controller.js`: the held states (`ladder`, `vine`, the run's
  ride) beside `ride`, ducking (a shorter capsule), and pushing.
- `ashore/collide.js`: moving colliders, for boulders.
- `ashore/camera.js`: behind you on a ladder, side-on on a vine, behind
  and above in the run, pulled back while pushing.
- `explorer.js`: the poses above.
- `input.js` and `gamepad.js`: ducking in the run only (S/Down, the run
  button as a duck button, B).
- `ashore/critters.js`: `clearGround` keeps crabs and gulls off grooves,
  away from a ladder's foot and from under vines.
- `ashore/pacer.js`: Sable climbs ladders and swings on vines with set
  moves. Sable can't push a boulder, so no race is set on an island whose
  way up needs one (`rival.js`).
- `ashore/ashore.js`: runs it all, the idol's prompt, the run's start and
  end.
- `music-cues.js` and `music/themes.js`: the `run` cue.
- The sounds above, in `audio/`.

### Saves

Ladders, boulders and vines save nothing. The run keeps one thing on the
island's own record: `state.ashore[id].run = { done: false, best: 0 }`,
filled for old saves in `migrate()`.

### Checks and tools

New groups in `tools/check.mjs`:
- `ladders`: every ladder on every level that has one within its limits; the climber climbs it, slides down it, and catches
  it from a hop that misses beside it.
- `boulders`: every step is a real puzzle (the climber can't get up
  without the boulder) and easy with it; from every point of a groove
  but its seat there's room to push it back; nothing stands in a groove;
  a boulder doesn't block the way round it.
- `vines`: every vine lets go into a window of at least 0.3 s with a
  standing jump and no pumping; a missed catch lands in water or on the
  tier below; no chain longer than three.
- `run`: spacing, sight lines and sizes; a test runner that reacts 0.35
  s after an obstacle comes into sight finishes without a stumble; one
  that misses every third obstacle is caught.
- `tumbledown`: its limits, the climber from the beach to the idol, and
  the test runner down the gully.
- The test climber learns `ladder`, `push` and `vine` steps and walks
  the test level; every island and landmark lays out exactly as before.
- `music`: the `run` cue, like every other cue.

`tidewake.debug` gets the test level (every move in a row) and a way to
start the run straight away. The gallery gets a `moves` subject (a ladder
of each kind, the boulders, vines, the run's obstacles) and, with 17.5,
the level. The jukebox gets the `run` cue: measure it, and say in the PR
that nobody has listened.

### How it was split

The PRs, 17.1 to 17.5:

| PR | Branch | What it adds | Depends on |
| --- | --- | --- | --- |
| 17.1 | `feature/ladders` | **Shipped.** Ladders for any level, the camera behind you, the poses, the climber's `ladder` step, the test level | — |
| 17.2 | `feature/boulders` | **Shipped.** Boulders for any level: moving colliders, grooves and seats, steps and bridges, basalt into lava, ice blocks; on the test level | 17.1 (the test level) |
| 17.3 | `feature/vines` | **Shipped.** Vines for any level, the side-on camera; on the test level | 17.1 (the test level) |
| 17.4 | `feature/boulder-run` | **Shipped.** The run for any level: the ride, ducking, obstacles, the boulder, its camera, the `run` cue, a test gully reachable from `tidewake.debug` | — |
| 17.5 | `feature/tumbledown` | **Shipped.** Tumbledown Key: the level, its sea view, the idol | 17.1 to 17.4 |

- 17.1 first: it's the smallest, and it sets the pattern (a held state,
  a camera mode, a pose, the test level) that 17.2 and 17.3 follow.
- After it, 17.2, 17.3 and 17.4 can be built at once. Each keeps its
  rules in its own file (`ashore/ladders.js`, `boulders.js`, `vines.js`,
  `run.js`, each with its art beside it), but all of them touch the
  controller, the camera and the explorer, so expect small merges.
- Try 17.4 on a phone early: it decides how wide the gully has to be.

**Done when:** you can climb a ladder and slide down it, push a boulder
into place and climb on it, swing across on a vine, and outrun the
boulder at Tumbledown Key; the test climber uses every one; every level
that was there before is laid out as it was; and nobody can get stuck, or
hurt, doing any of it. Phase 18 takes them to the ordinary islands.

---

## Phase 17.1: Ladders

The first of Phase 17's four moves (the phase's rules for all four are
[Phase 17](#phase-17-more-ways-to-move-ashore) above). This is the design as it was written;
*As built* below says where the build differs.

**What it is:** a ladder up a wall. Walk into its foot and you take hold.
Up on the stick climbs, hand over hand; down slides you to the bottom.
Jump kicks you off backwards. At the top you climb over onto the ledge by
yourself.

- **Taking hold:** walk into the foot with the stick pointing at the
  ladder (within 45° of straight at it). In the air, a jump or a fall
  into a ladder catches it (within 0.5 m), so a hop that misses beside a
  ladder isn't a fall.
- **From the top:** stand at its head and a prompt offers *Climb down*
  (the action button). Walking to the edge never grabs it, so you can't
  step onto a ladder you meant to jump past.
- **On it:** up climbs at about 2.4 m/s, a rung at a time. Let go of the
  stick and you hang still. Down slides at up to 7 m/s, hands and boots
  on the rails, and you land on your feet with a squash (`feel.js`).
- **Up is up:** with the camera behind you, W/Up and the stick's up
  always climb, and S/Down always slides, whichever way the camera faced
  before you took hold.
- **Jumping off:** a hop of about 1.5 m straight back from the ladder. A
  hand-built level can use that to reach a ledge behind you. Two ladders
  side by side, less than 1.2 m apart: a jump with the stick to one side
  reaches the other.
- **The camera:** behind you and a little above, looking square at the
  wall, pulled back far enough to see the top. It works like the cliff
  faces' camera (`level.faces`), turned square-on. A drag is kept as an
  offset while you hold on, and it ducks under an overhang as it does now.
- **The controller:** `ctl.ladder`, held to the ladder's line the way an
  ice slide holds you to its path (`ctl.ride`). The usual physics takes
  over when you let go.
- **The explorer:** a `ladder` pose (hands and feet on the rungs, cycled
  by the height climbed) and a `ladderSlide` pose.
- **Sound:** a creak per rung on wood, a clink on iron, a hiss sliding
  down.

Each biome's ladders are its own:

| Biome | Ladder |
| --- | --- |
| Temperate | Wooden, on the scaffold and up the cliffs |
| Rocky | Iron rungs bolted into the sheer face, a fisherman's way down to the water |
| Tropical | Rope ladders that sway a little (only the look: the climb is the same), up a giant palm to its chest |
| Volcanic | None: wood burns, and the vents already throw you up the walls |
| Cold | Iron rungs, frosted. A gust sways you, but you hold on; let go in a gust and it carries you, as in any jump |

A ladder climbs a wall 3 to 8 m tall, or two climb a taller one with a
rest ledge between them. Ladders let a level go straight up, which
nothing does today: the Temple's *climb down to the beach* and
Frostspire's walls are candidates, though not in this phase.

**Data:** `level.ladders [{ id, x, z, y0, y1, rot, w, kind, top }]`: the
foot at (x, y0, z), facing `rot`; its head at `y1`; `top` the place you
step onto at the head; `kind` is `'wood'`, `'rope'` or `'iron'`.

**Limits:** no single ladder taller than 8 m (`design.ladder`); a flat
place at least 1.2 m deep at the head; the foot reached by a walk;
nothing over the ladder within the explorer's width.

### As built (17.1)

- **Where it lives:** the rules are `ashore/ladders.js` (`Ladders`: `take`,
  `update`, `headAt`, `mount`; `validateLadders`), the look
  `ashore/ladder-art.js`, the pose `explorer-ladder.js`, the camera's mode in
  `ashore/camera.js`, the tuning `ASHORE.ladder` and the limits
  `ASHORE.design` (`ladder`, `ladderMin`, `ladderHead`, `ladderPair`).
  `ashore.js` draws any level's `ladders` itself, so a level only lists them.
- **The controller rests while you hold on**, as it does on an ice slide:
  `Ladders.update` runs before it each frame and carries it along the
  ladder's line, leaving `ctl.ladder` for the camera and the pose. A ladder
  has no collider of its own: the wall behind it is the level's.
- **Up is up, and so is the way you walked up to it.** The stick as it was
  when you took hold goes on meaning *up* until you move it or let it go,
  so walking into a ladder with the camera to one side doesn't stop you at
  its foot while the camera comes round.
- **At the foot** down on the stick, or a step to either side, lets go.
  Without that you could stand holding the foot and wonder why left and
  right did nothing.
- **In the air** a ladder catches you only if you are going into it, or
  pushing the stick at it: falling past one with the stick let go doesn't.
  A jump from one ladder of a pair is caught by the other whichever way you
  are going.
- **From the head** you step down onto the ladder 0.6 m below it, facing
  the wall; nothing happens until you push down (slide) or up (back over).
- **The head** is climbed over when your feet reach its height: the rails
  (wood) or a hoop (iron) stand on above it. `top` defaults to 0.7 m in
  from the head.
- **Limits added:** a ladder is at least 2 m tall and 0.5 to 1.2 m wide.
- **Frost** is `frost: true` on an iron ladder (the look only).
- **Not built yet:** Sable on a ladder (`pacer.js`: no raced island has one
  until Phase 18), the gallery's `moves` subject, and nobody has heard the
  three sounds (`rung` for wood and iron, `ladderSlide`).
- **The test level** (`ashore/moves-layout.js`, `moves.js`): a wooden
  ladder up a block and an iron one down its far side; a tower climbed by
  two with a ledge between them; a perch 1.5 m behind the second, to kick
  off backwards onto; a pair side by side down the far side; a rope ladder
  from the ledge below them. Boulders and vines go on to the east of it.
- **The check** (`node tools/check.mjs ladders`) holds every ladder to its
  limits and tries each one: up at 30, 60 and 144 frames a second, the way
  down offered at the head and nowhere else, the slide, hanging still,
  letting go at the foot, the jump off (1.48 m back), a catch from a hop
  beside it and from a fall into it, no hold from walking off the head,
  falling past or walking along the wall, a bump, and the pair. Then the
  test climber goes through the level by its new `ladder` step.

---

## Phase 17.2: Boulders to push

The second of Phase 17's four moves (the phase's rules for all four are
[Phase 17](#phase-17-more-ways-to-move-ashore) above). This is the design as it was written;
*As built* below says where the build differs.

**What it is:** a boulder sits in a groove worn in the ground. Walk into
it and keep pushing, and it rolls slowly ahead of you along the groove.
Roll it under a ledge too high to jump and it's a step; roll it off the
groove's end into a gap and it's a stepping stone.

- **Pushing:** lean into it for a quarter of a second (so brushing past
  doesn't move it), with the stick within 40° of along the groove. It
  rolls at about 1.6 m/s while you push. Let go and it stops: no rolling
  on, no running away. You can't pull it.
- **It only goes along its groove:** a straight line, or two with one
  bend. The groove is cut into the ground, so you can see where the
  boulder will go before you touch it, and its end, the **seat**, is
  marked (a notch under the ledge it serves, a gap it fits).
- **It can't get stuck.** Anywhere but its seat there is room to stand on
  both sides of it, so it can always be pushed back the other way; at its
  seat it's where it's needed. Leaving the island puts every boulder
  back, so nothing about them is saved.
- **Standing on it:** it's solid, with a flattish top, and it doesn't
  move while you stand on it.
- **The puzzles:**
  - *A step:* a wall 1.7 to 2.2 m tall, too high to jump; with the
    boulder at its foot, two easy hops.
  - *A bridge:* the groove runs off the edge of a gap (a channel across
    the moat, a ditch). Pushed off, the boulder drops in and sits level
    with the ground as a stepping stone, at its seat for good (until you
    leave).
  - *Into lava* (volcanic): a block of basalt pushed into a lava channel
    hisses, settles and is a stepping stone at once, its glow fading over
    a few seconds.
  - *On ice* (cold): a block of ice on an icy groove slides on to the end
    by itself once pushed. Still one line, still one seat.
  - Not in this phase: plates that open a cache's door when a boulder
    sits on them.
- **The camera** pulls back a little while you push, so you can see the
  seat.
- **The explorer:** a `push` pose, leaning in with short steps.
- **Sound:** a grinding roll, a thud at the seat, a splash or a hiss.
- **Moving colliders:** `collide.js` builds its grid once per level. A
  boulder's collider lives in a short list of moving colliders checked
  beside the grid.
- **Crabs:** a groove and a seat aren't plain ground, so `clearGround`
  keeps crabs and gulls off them.

**Data:** `level.boulders [{ id, track: [[x, z], …], y, r, top, at,
seat, kind }]`: `at` where it starts and `seat` where it's needed, both
in metres along the track.

**Limits:** a step's wall is more than a jump (the climber must fail
without the boulder) and no more than a hop from its top; nothing stands
in the groove; the boulder at its start doesn't block the way round it.

### As built (17.2)

- **Where it lives:** the rules are `ashore/boulders.js` (`Boulders`:
  `leaning`, `move`, `update`, `place`, `heading`; `validateBoulders`,
  `reaches`), the look `ashore/boulder-art.js`, the pose `explorer-push.js`,
  the camera's pull back two lines in `ashore/camera.js`, the tuning
  `ASHORE.boulder` and the limits `ASHORE.design` (`stepWall`, `boulderR`,
  `groove`, `grooveBend`).
- **Data:** as designed, plus `serves` { x, y, z } (the place the boulder at
  its seat lets you reach: the limits need it), and for a bridge `edge`
  (metres along the track where the ground ends) and `sink` (how much lower
  it sits at its seat; by default `top`, level with the ground). The seat is
  always the track's end.
- **Moving colliders:** `level.movers`, set by `Boulders`; `collide.js`'s
  `query` adds them to what the grid gives, so standing on one, walking into
  one and rays all work without rebuilding the grid.
- **Held to the groove:** while you lean and while you push, `update` hands
  back the stick to give the controller (`ev.input`): along the groove, onto
  its line, at the boulder's pace. Without it the capsule slides off round
  the boulder. The controller itself gained only the `push` field.
- **A bridge's stone goes on by itself.** A running jump crosses 5.0 m (with
  a late jump off the lip), so a gap has to be wider than a boulder dropped
  at the bank would close. Pushed to the edge, it rolls on down to a seat
  out in the gap (the test level's gaps are 5.6 m, the stone 2 m across in
  the middle). You stop at the lip until you let go of the stick: holding it
  would walk you in after the boulder.
- **A step's wall** is 1.7 to 2.2 m as designed: a jump climbs 1.55 m at
  most, measured with the real controller.
- **It never moves into anyone, or from under them:** `move` refuses. That
  is also what stops a block of ice short of whoever stands in its way.
- **Room to push:** "room on both sides" can't hold in the last stretch
  before a wall or an edge, so the limit is room behind it everywhere short
  of its seat (it can always be pushed on) and room ahead everywhere but
  the last stretch (it can be pushed back).
- **A block of ice** has a cap of frost: its top is tagged `snow`, so
  standing on it doesn't slide.
- **It rocks, it doesn't turn:** a boulder has a flat top to stand on, so it
  is drawn rocking from side to side as it grinds along.
- **Races:** no land race on a level with any boulder, not only where the
  way up needs one (`ashore.js`).
- **Not built:** the gallery's `moves` subject.
- **The check** (`boulders`): the limits and the puzzle (`reaches`: not
  without the boulder, two hops with it); brushing past, a stick 50° off the
  groove, the pace, letting go, no pulling; to the seat at 30, 60 and 144
  frames a second with nobody ever inside anything; back the other way;
  standing on it; ice sliding, stopped by standing on it or in its way; a
  held stick at a bridge's lip; sunk for good. The test climber's `push`
  step takes it through all four.

---

## Phase 17.3: Vines

The third of Phase 17's four moves (the phase's rules for all four are
[Phase 17](#phase-17-more-ways-to-move-ashore) above). This is the design as it was written;
*As built* below says where the build differs.

**What it is:** vines hang from a bough over water or a drop. Jump at
one and you catch it. It swings; jump again to let go, and you fly off
with the swing.

- **Catching:** touch the lower two thirds of a vine in the air (within
  0.6 m) and you take hold at its grip, a knot near the end. You always
  hang at the same place, so every swing on a vine is the same swing.
  Vines hang out of reach from the bank: you have to jump to them.
- **Swinging:** a vine swings in one plane, set by the level, from the
  near side to the far one. You keep the speed you arrive with along that
  plane, so a running jump swings higher. Push the stick along the swing
  to pump it a little higher each time, up to 65° out. Stop pumping and
  it slowly dies down.
- **Letting go:** jump. You leave with the swing's speed and a small lift
  (about 2 m/s up). Let go near the top of the forward swing and you fly
  furthest.
- **Chains:** up to three vines in a row (`design.vineChain`): catch the
  next one in flight.
- **Underneath:** water (a splash puts you back on the near side, as
  everywhere) or a short drop onto the tier below. Never a long fall.
- **Fair:** with a standing jump and no pumping, there is a window of at
  least 0.3 s in every swing in which letting go lands you on the far
  side (or on the next vine). Pumping and a running start make it wider:
  they help, but they're never needed.
- **The camera:** side-on, like the cliff faces, so the swing goes across
  the screen and you can judge the far side. Pumping is then left and
  right on the stick, whichever way the camera faced before.
- **The controller:** `ctl.vine`, held to the pendulum while you hang.
- **The explorer:** a `hang` pose, both hands up, legs trailing the
  swing.
- **Sound:** a creak at each end of the swing, a whoosh at the bottom, a
  rustle as you catch it.

A vine hangs from something that reaches out over the gap: a palm
leaning over a lagoon, an oak's bough, a stone beam. The Elder Grove's
hanging roots could become vines on an optional way round, later.

**Data:** `level.vines [{ id, x, y, z, len, dx, dz, grip, sway }]`: hung
from (x, y, z), `len` long, swinging along (dx, dz); `sway` how much it
moves on its own in the wind.

### As built

- **Files:** the rules are `src/ashore/vines.js` (pure: `Vines`, and what
  the checks ask of it, `vineFlight`, `vineWindows`, `vineApproach`,
  `validateVines`), the look `src/ashore/vine-art.js`, the pose
  `src/explorer-vine.js`; tuning in `ASHORE.vine`, limits in
  `ASHORE.design` (`vine`, `vineChain`, `vineWindow`, `vineClear`).
  `Vines.update` runs before the ladders and the controller each frame.
- **Data:** as designed, plus `from` and `to` (where you jump from and
  where it takes you: the checks need them), `next` (the vine you catch
  from this one, in a chain) and `view` (the side the camera takes when
  you come straight at it).
- **A swing that never dies under you.** Catching a vine gives you the
  speed you came with along its plane, and never less than 5 m/s
  (`least`). That fair swing goes on for as long as you hang: only what
  you pumped on top of it dies away. So nobody is left hanging over the
  water on a still vine, and "a window in every swing" holds however long
  you wait.
- **A vine swings slower than you fall** (`gravity` 16 against the
  jump's 30), so a swing takes 3 to 4.1 s and there is time in it.
- **You hang straight down from the knot,** feet 1.78 m under it, not
  along the vine: the capsule stays upright. A level hangs a vine so the
  feet clear the banks by 0.2 m at the bottom of the swing.
- **"A standing jump" is a walking jump with the button held.** A vine
  2.5 to 3 m out from the bank is caught by a held jump at a walk or a
  run, and by a tapped one at a run. A tapped hop at a walk falls short
  (it reaches about 1.8 m): a splash, and back on the bank. Hanging
  vines that near would leave gaps hardly wider than a running jump.
- **Letting go** clears the jump's state: no hang at the top, and how
  long the button is held makes no difference, so the same moment always
  flies the same. The vine you left can't be caught again until you land
  or catch another.
- **The stick.** Along the swing, by where it points in the world. But
  the camera turns a quarter round as you catch on, so the stick as it
  was held when you caught the vine goes on meaning "the way I'm going"
  until you move it, on the vine and in the air after it (as "up" does
  on a ladder).
- **The camera** goes side-on when you catch a vine, not as you come up
  to it; it looks more at the middle of the swing than at you, holds the
  height of the bottom of the swing, and stays side-on after you let go
  until you land.
- **Underneath** is checked, not assumed: `validateVines` lets go at every
  moment of the fair swing and of the hardest pumped one, and misses the
  catch altogether, and each must end across, on a vine, in the water or
  on your feet no more than `safeDrop` below.
- **The test level:** v1 over a creek 6 m across; steps up to a deck and
  v5 across 5 m to the next, 3 m up; v2, v3 and v4 over a mere 15 m
  across, 4.5 m apart on longer vines (so only the top of the swing
  reaches the next: at 3.7 m, letting go half a second after catching
  on did). Each hangs from a timber frame that stands to one
  side.
- **Not built:** Sable on a vine (no raced island has one yet); crabs and
  gulls are kept from under vines by `clearGround`, though no generated
  island has a vine yet; the gallery's `moves` subject.

## Phase 17.4: Outrunning the boulder

The fourth of Phase 17's four moves (the phase's rules for all four are
[Phase 17](#phase-17-more-ways-to-move-ashore) above). This is the design as it was written;
*As built* below says where the build differs.

**What it is:** lift an idol off its plinth at the top of a ruin and a
huge boulder breaks loose behind you. You run down a winding gully to
the beach with it on your heels. Forward is automatic: you steer across
the gully, jump, duck, and pick up coins on the way.

- **The start:** taking the idol shakes the ground and dust falls. For
  two seconds the camera looks back up the gully as the boulder rolls out
  of the ruin's door, then it swings in behind you and you're off, up to
  speed over the first second.
- **Controls:** forward is automatic, at about 7.5 m/s (a little over
  your run).
  - The stick (or A/D) steers across the gully, at up to 4.5 m/s.
  - Jump is the usual jump, with the same arc as everywhere else.
  - Duck is down on the stick (S/Down): a running slide under things,
    about 0.7 s, the explorer half height. Hold it to slide up to 1.2 s.
    You can steer while sliding but not jump.
  - On a touch screen the run button becomes a duck button for the run,
    and a flick down on the stick ducks too. On a gamepad, B ducks.
- **On rails:** like an ice slide, the run is a ride along a path (a
  curve made the way `slidePath()` makes one). You are `s` metres along
  it and `u` across it, and the usual physics does the jumping. Bends are
  followed by themselves. Every obstacle is placed in (s, u), so the
  whole run can be checked in Node.
- **What's in the way:**
  - *logs* to jump, up to 0.8 m high: fallen trunks, broken columns;
  - *gaps* to jump, up to 3 m: a crack, a stream;
  - *bars* to duck under, 1.0 to 1.2 m up: a low branch, a fallen
    lintel, a mat of hanging roots;
  - *rocks* to steer round, leaving a lane at least 1.8 m wide;
  - *forks* where the gully splits round a pillar: both ways reach the
    bottom, and one of them has the coins;
  - *coins* in lines and arcs that show the way: an arc over a log says
    jump.
- **A mistake is a stumble, not the end.** Hitting something costs about
  0.6 s, a stagger at half speed. Falling into a gap, you scramble out
  the far side in about a second.
- **The boulder** starts about 2.4 s behind and rolls at your speed, so
  on a clean run it stays right there: its rumble, its shadow and a
  shake of the camera say how close it is. It only gains while you
  stumble, so two mistakes close together and it catches you. It smashes
  whatever you've already passed.
- **Caught:** flattened, cartoon style (squashed flat, a few stars), a
  fade, and you're back at the plinth with the idol on it. Nothing is
  lost.
- **The camera:** behind and above you, looking down the gully about 3 s
  ahead. When the boulder is close it fills the bottom of the screen, but
  the camera stays above it, so it never comes between the camera and
  you.
- **The end:** the gully runs out through a gate onto the beach. You dive
  through and the boulder jams in the gate with a boom and a cloud of
  dust. The idol is yours.
- **Again:** the idol is back on its plinth next visit, and the run can
  be run again. Its coins pay once each, as everywhere; on a run after
  you've picked one up it shows pale and still counts towards the run's
  tally. Your best tally is kept, and every coin in one run marks the
  island's card on the chart.
- **The score:** a `run` cue, fast and bright, drums under the main
  theme's tune in the strings. It ends on a sting at the gate, or a
  falling phrase if you're caught. Upbeat and adventurous, never
  frantic.
- **The explorer:** `duck` (the running slide), `stumble` and `flat`
  poses.

**Data:** `level.run { path, half, idol, gate, obstacles: [{ s, kind,
u0, u1, h }], coins, boulder: { r, lag } }`: `half` the gully's half
width; `lag` how far behind the boulder starts, in seconds.

**Limits** (`ASHORE.run`): obstacles at least 1 s apart, and a jump and
a duck at least 1.2 s apart; every obstacle in sight 2 s before you
reach it (no blind bends); gaps no wider than 3 m, bars 1.0 to 1.2 m up,
lanes at least 1.8 m; the run 35 to 60 s long.

### As built

- **Files:** the rules are `ashore/run.js` (pure: `BoulderRun`, the test
  runner `runPilot`, `validateRun`), the look `ashore/run-art.js`, the
  game's side `ashore/run-play.js` (`Running`: sounds, dust, coins, the
  record, the fade when caught), the pose `explorer-run.js`. The test
  gully is `ashore/gully-layout.js` (pure) and `ashore/gully.js`, reached
  only by `tidewake.debug.run()`.
- **`ASHORE.chase`, not `ASHORE.run`:** `ASHORE.run` was already the
  running speed on foot.
- **The boulder's lead.** The design says the boulder rolls at your speed
  and only gains while you stumble. Built like that, the 2.4 s it starts
  with could never be lost by one mistake (0.6 s) or even three, so
  nothing was at stake. As built it starts 2.4 s behind (`lag`), closes
  to 1.4 s (`close`) over the first seconds and stays there on a clean
  run; a mistake costs about 0.6 s (a stumble) or more (a gap), and it
  gives the ground back slowly (`forgive`, 0.05 s a second). One mistake
  never ends a run (the check holds the boulder at least half a second
  off after any single one); two close together do.
- **The jump** is always the full arc (a tap is not a short hop), so one
  press clears a 3 m gap or a 0.8 m log every time.
- **Ducking** is a state of the run, not a shorter capsule in the
  controller: the run is on rails, so nothing else needs to know.
  `controller.js` only gained the field `ctl.run`.
- **Idle and gate:** before the idol is taken, sinking posts across the
  gully keep you in the court (`fence`); they drop as the run starts. The
  gate's posts are 2.6 m apart and the boulder 4.4 m wide.
- **The save** is filled lazily (`Running.record()`), not in `migrate()`:
  an island with no run has no `run` on its record, and `save.js` was
  left alone.
- **The camera** looks less far ahead on a phone held upright
  (`cam.tall`), or the explorer sits under the thumbs.
- **Music:** the `run` cue is the main theme at 136, strings an octave
  down, a fiddle and a whistle joining as the boulder closes, drums all
  through; cues can now be `eager` (start on the tune, never rest).
  Stings `run-gate` and `run-caught`.
- **Sounds** are ones the game already had (the pushed boulder's grind,
  crumbling, the rumble, a thud), not new ones.
- **Left for 17.5** (and done there): the mark for every coin in one run,
  and what the idol is. **Not done:** the gallery's `moves` subject.
- **The check** (`node tools/check.mjs run`): limits, sight lines, a
  runner reacting 0.35 s late finishes clean at 30, 60 and 144 frames a
  second and can take every coin in one run; missing every third
  obstacle, any two in a row, or doing nothing is caught; any single
  mistake is survived; 40 runners mashing buttons don't get through.

## Phase 17.5: Tumbledown Key

The design as it was written, then where the build differs.

**What it is:** a new hand-built level, a ruined temple-mountain in the
jungle, on a tropical island (so it needs the coral flukes, refit 2).
It uses all four: you climb it by boulder, ladder and vine, and run down
it with the boulder behind you.

It isn't a story landmark: no journal and no chapter. Like the ridge
walk, it's an island already in the world, picked by name in `ashore.js`,
so the world doesn't move (`tools/world-baseline.json`). Unlike the
ridge, it's on the chart and meant to be found.

A sketch, to become `docs/tumbledown-level.md` before it's built, as the
landmarks were:
- **The beach:** you land beside the gate where the run will end, shut
  by a fallen stone. A hint of what's coming.
- **The way up:** a boulder to push for the first terrace; old wooden
  ladders lashed with rope up the ruin's terraces; two vines across a
  gorge with a river in it; a ladder up the shrine.
- **The top:** the idol on its plinth, and a view down the gully to the
  sea.
- **The way down:** the run, about 350 m and 45 s, from the shrine down
  the gully to the gate.
- **At sea:** a stepped ruin over the jungle with a great round boulder
  perched on top, readable from far off. When it has come down, it sits
  in the gate on the beach.
- **The reward:** the idol, and the coins. What the idol is (a cosmetic,
  something on the ship) is an open question.

Also thought about: the run as the way back down Mount Cinderhorn
(reworks a landmark that has shipped), or at Old Saltmarsh in Phase 13
(that level is generated, and the phase is about fairness under fire).
A level of its own keeps the run from bending either.

### As built

- **The island** is the one the world's dice called Shell Islet (tropical,
  plain, 52 m across its middle, 800 m from Windrest). `world.js` gives it
  its name by that name, with no dice, so nothing else in the world moves;
  the `forms` check reads the baseline's old name (`TUMBLEDOWN.was`).
  `ashore.js` picks the level by name (`SECRET_ISLANDS.tumbledown`), which
  also keeps it out of Phase 18's plans.
- **No `docs/tumbledown-level.md`:** the level was laid out in
  `ashore/tumbledown-layout.js` directly, and this section is its record.
- **The level** (`tumbledown-layout.js` pure, `tumbledown.js` the builder,
  `tumbledown-art.js` the look): a sandy key with a jungle hill and the ruin
  on its east side. From the rowboat you pass the shut gate, push a boulder
  along a groove with a corner in it to make a step onto the first court,
  climb two wooden ladders up the terraces, pump one long vine (two in a chain at first; changed after the first
  play, see below) over a gorge with the river's fall at its head, climb a third ladder and
  walk the upper terrace to a fourth, up to the court where the idol
  stands. A fifth ladder, of rope, goes down into the gorge to the chest's
  ledge. The climb takes the test climber 68 s.
- **The look** (`tumbledown-ground.js`): detail is painted in shaders
  over the vertex colours, as on the ridge walk. The sand has ripples, a
  damp band and a tide line, shells and specks; the jungle floor leaf
  litter; the gully flagstones; the ruin dressed blocks in courses, slabs
  on its tops, rain streaks and moss in ragged patches. The river leaves a
  stone spout and falls in an arc of moving water with foam and spray.
  Shells, starfish, driftwood and stones lie on the beach, ferns and rubble
  at the parapets' feet and along the gully (none with a collider). The
  ground is drawn no higher than just under the blocks beside it: on a
  coarse grid it otherwise sloped across the gap between the shrine and
  the walkway, over the last ladder.
- **One vine to pump, not two in a row:** played, the chain was a hop
  from one vine to the next and across. Now one vine of 8 m hangs 3 m out
  over a gorge 10.5 m wide: a plain swing falls short into the water, and
  leaning on the stick for two swings gets you across. This is new to the
  rules: a vine with `pump: true` is held to the opposite of 17.3's
  window (left alone it must not get you across; pumped it must, within
  `ASHORE.design.vinePump` swings, and in every swing after). A line on
  screen says how, once a visit.
- **The run** is 327 m and about 44 s on a clean run: out of the court
  north, round a wide bend and back south down the island's west side to
  the gate on the beach, with 21 rows of obstacles and 92 coins. The
  gate's stone falls as the idol is lifted, so the way out is open when you
  get there.
- **A way back down:** the vines only go one way, and not everyone wants
  the run. The lanterns past the gorge offer "Climb back down to the
  beach" (`level.fallBack`).
- **The idol is a pendant** (`neck:idol`, "Stone idol"), unlocked the first
  time you bring it out through the gate, with a card. It is a keepsake:
  no stat, nothing on the ship.
- **Every coin in one run** is kept as `state.ashore[id].run.all`, beside
  `done` and `best` from 17.4. Like them it is filled when first needed, so
  `migrate()` has nothing to do.
- **On the chart** the island has a picture once discovered (`I.mark`): a
  stepped ruin with the boulder on top; the boulder at its foot once the
  idol is out; a star over it for every coin in one run. This is on the
  chart's picture, not on a card.
- **At sea** (`sea-tumbledown.js`): the stepped ruin on the hilltop with
  the great stone in its doorway, and a gate on the beach shut by a slab
  with a face. Once the idol is out (`env.tumbled`, from the run's record)
  the doorway is empty, the slab lies on the sand and the stone is jammed
  in the gate. The ruin at sea is drawn much larger for the island than
  the level's is, so it reads from the deck.
- **The level starts fresh every visit:** the boulder is back in its
  groove, the idol on its plinth, the gate shut. Only the record, the
  coins and the chest are kept.
- **Music:** a cue of its own, `tumbledown` (the tropical tune at 100, a
  layer more on the way up and at the top), asked for by the level
  (`level.cue`; `ashoreCue` in `music-cues.js` now takes a level's cue
  before its biome's). The run keeps 17.4's `run` cue.
- **Old saves:** a save that had walked Shell Islet keeps it visited and
  its chest found, as any island whose level changes does; its coins start
  fresh because the ids differ.
- **The check** (`node tools/check.mjs tumbledown`): the level's limits,
  the test climber from the beach to the idol by every move, the test
  runner down the run with every coin, the island in the game's own world
  with its mark, dry ground under the ruin and the gate, the pendant in the
  Tailor's list and the cue at the beach and the top. The level is also in
  the `ladders`, `boulders`, `vines` and `run` checks' lists.
- **For testing:** `tidewake.debug.tumbledown()` lands you on it
  (`'idol'`: beside the idol), and `moves()` and `run()` then work on its
  own ladders, boulder, vines and run. The gallery has a `tumbledown`
  subject and the sheets `tumbledown-places` and `tumbledown-sea`.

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
| P10 | 10.1–10.4: see *Phase 10 in smaller PRs* | P2b's epilogue and the five landmarks |
| P13 | 13.1 to 13.3: see *Phase 13 in smaller PRs* | P8 (Sable), P9 (zones and rogue waves), 4.8 and 4.9 |
| P14 | 14.1 to 14.3: see *Phase 14 in smaller PRs* | — |
| P15 | 15.1 to 15.3: see *Phase 15 in smaller PRs* | — (15.3's launch part waited for 10.4) |
| P16 | 16.1 to 16.3: see *Phase 16 in smaller PRs* | P7 (the director); 16.3 needed 15.1 |
| P17 | 17.1 to 17.5: see *How it was split* under *Phase 17* | — (17.5 needed 17.1 to 17.4) |
| Ridge | Ridge 1 to 4: see *The ridge walk in smaller PRs* | — |
| P18 | 18.1 to 18.5c: see *Phase 18 in smaller PRs* | 17.1 to 17.3 |
| P19 | 19.1 to 19.5: see *Phase 19 in smaller PRs* | 17.4 (the run) and Frostspire (4.11) |
| P20 | 20.1 to 20.5: see *Phase 20 in smaller PRs* | — (20.5 needed the words approved) |
| P21 | 21.1 to 21.5: see *Phase 21 in smaller PRs* | nothing: it reads what is already saved |
| P22 | 22.1 to 22.6: see *Phase 22 in smaller PRs* | Phase 14 (the towns); its honours needed 21.1 |
| P23 | 23.1 to 23.8: see *Phase 23 in smaller PRs* | the plans' kit (18.1); the lip of the Deep needed Sable's story; its honours needed 21.1 |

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
- **Styles against biomes (settled in 14.3):** style follows latitude, but
  Northwatch, a northern port, was dealt a tropical island: palms round a
  British town. It was made temperate after the world's `rng()` calls, as
  Saltmarsh's peak is raised; what else reads a port's biome is under
  *Phase 14.3*.
- **A port that moves:** the eruption (Phase 13) is the first change to the
  world that a save has to carry. Anything that remembers a port by its
  island can be left pointing at a volcano. Find them all before building
  the run, and test with a save that has a parcel for Saltmarsh, a wreck
  whose last port was Saltmarsh, and Sable refitting there.
  (Settled in 13.2: `movePort()` carries a save's port-keyed state
  across, and the `eruption` check loads saves from after it.)
- **Names:** Old Saltmarsh, New Saltmarsh and the `ashfall` zone are
  working names.
  (Settled: they shipped with these names.)
- **Towns that cost frames:** a port is the one place every player sails
  into slowly, again and again, so a stutter there is felt more than
  anywhere. Set the budget from a measurement of today's port before
  drawing a single house, and cut small things (stalls, fences, mullions)
  before cutting houses.
  (Settled in 14.1: the budget was set from today's port, and the `towns`
  check counts every town's draws and triangles against it.)
- **Nine towns is a lot of art:** three kits carry most of it, but nine
  features are nine hand-built models. If it runs long, ship 14.2 a port
  at a time; a port with a town and no feature yet is still better than
  five huts. (14.2 shipped its three ports together.)
  (Settled: all nine towns shipped, in 14.1 to 14.3.)
- **Retiring the walkable wreck:** it is the first ashore level. Raising her
  removes it, so make sure nothing after the epilogue still points there
  (quests, hints, the chart's markers).
  (Settled in 10.3: the wreck site is retired once she is raised, and
  keeps only its rocks and the plaque.)
- **Port islands and a town nobody can walk in** (settled by Phase 22):
  the plan kept ports as menus and said a full town that invites landing
  would be the argument for explorable ports later. Phase 22 is that: the
  menu stays first, and *"Step ashore"* walks the town (Port Haven so far).
- **One world, everywhere** (settled in 24.1): `WORLD_HALF`, the zones and
  the chart's grid were constants read all over the code, and the shaders
  had the zones baked in; the fallback was a walled-off corner of a bigger
  first sea. 24.1 found a second `World` could be had (`World(seed, sea)`,
  a zone table per sea), and 24.2 switches the live sea with the home sea
  and both baselines exactly as they were.
- **Working names for the Yeti** (settled 2026-12-07): the island is
  Whaler's Fell, the hunters the Haugen brothers, and the flag the
  footprint, approved with `docs/yeti-text.md`.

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

---

## Phase 18: A level of its own for every island (shipped)

Built in seven PRs: 18.1 the seam ([#107](https://github.com/James-Thibaudeau/tidewake/pull/107)), 18.2 the plans that follow a
coast ([#130](https://github.com/James-Thibaudeau/tidewake/pull/130)), 18.3 the plans for round islands ([#153](https://github.com/James-Thibaudeau/tidewake/pull/153)), 18.5a every
island's move and vines over water ([#159](https://github.com/James-Thibaudeau/tidewake/pull/159)), 18.5b boulders ([#161](https://github.com/James-Thibaudeau/tidewake/pull/161)),
18.4 set pieces ([#191](https://github.com/James-Thibaudeau/tidewake/pull/191)) and 18.5c up to three moves an island
([#194](https://github.com/James-Thibaudeau/tidewake/pull/194)). The design as it was written follows, then where the build
differs. 18.1 and 18.2 have notes of their own below; what was built, step
by step, is in [STATUS.md](STATUS.md).

**As built.** The rules held: every ordinary island in both seas has a plan
that follows its coast (or, for a round one, an inland plan), a set piece
and up to three moves, its own first; the test climber reaches the top of
every one; old saves keep visited and their chests (`lv`, `RELEVELED`). Where it differs:
- **Plans:** all twelve are built. Three small volcanoes keep Climb exactly
  as it was (Pumice Islet, Saltire Skerry, Tern Cay). No big island chains
  two plans.
- **Set pieces:** eight kits of the twenty at first (a windmill, a ruined
  lighthouse, standing stones, a whale's bones, a bell in a frame, a hot
  spring, a basalt organ, a giant clam), then six more (a watchtower, a
  balloon, a hermit's hut, a fort, a stone face, a rowboat in a tree), which
  took `APART` from 1.5 km to the 3 the plan wanted, then the last six (a
  waterfall shrine, a smugglers' cave, a frozen ship's figurehead, a
  lighthouse keeper's cottage, a turtle nesting beach, a shipwright's
  half-built hull). The turtles are on the sand by the landing. On five low
  islands the piece stands beside the path; at sea the model stands on the island's flattest high ground (`seaSpot`), which
  needn't be where the level has it. The organ doesn't hum.
- **Moves:** `assignMoves` in `ashore/island-moves.js` (not `planFor`) hands
  them out with no dice: an own move on a third of a biome's islands at
  most, up to two more away from home, no move on more than half of a
  biome's islands in all. Built of the plans' own: floes, vines over water,
  boulder bridges and steps, a Horn's broken arm, the Sinkhole's pool, a
  Tower's crumbling floors, ladders down a Spine's notches, a boulder
  bridge between Twin peaks' hilltops, a cave through a Sinkhole's ring,
  swimming up the Falls and a cave behind one. Not built: boulders to dam a
  channel, big islands chaining two plans.
- **Ports** no longer stay menus for good: Phase 22 walks them.


Every ordinary island is laid out the same way: the beach, a moat, a
meadow, a cliff, a terrace, a mesa and the summit, in rings round the
middle (`ashore/modules.js`). The biome changes what you climb on and
the tier changes how hard it is, but the walk is always the same: cross
the moat, go round, go up, go round, go up. After a dozen islands you
know the next one before you land. And it pays no attention to the
island's shape: since Phase 11, about three quarters of the islands have
one (crescents, atolls, twins, clusters, long bars), and ashore every
one of them is still a round layer cake.

This phase gives every ordinary island a level of its own: its own
**plan** (the shape of the walk), its own **set piece** (the one thing
you'll remember it by) and its own **moves** (which of the platforming
features it is about). It uses Phase 17's ladders, boulders and vines,
and the vents, crumbling basalt, ice and gusts that are already built.

It doesn't touch the landmark levels (the Elder Grove, Archway Isle, the
Sunken Temple, Mount Cinderhorn, Frostspire), the ridge walk, Tumbledown
Key or the wreck. Ports stay menus.

Rules:
- **Built from parts, not by hand.** There are about 95 ordinary
  islands, too many to build one at a time. A plan is a generator with
  dials. With a set piece and a mix of moves on top, and the island's own
  seed, shape and size underneath, no two islands come out alike.
- **The shape you sail past is the shape you walk.** An atoll is walked
  round its reef, twins are two hills, a cluster is islets to hop
  between. The level is built from the island's coast (`formSdf`), not
  from rings.
- **Neighbours differ.** No two islands within 1.5 km share a plan, and
  none within 3 km share a set piece. That's the same spread rule that
  `assignForms` uses for the coast.
- **Difficulty stays where it is.** Easy, medium and hard still come from
  the distance to Port Haven (`difficultyFor`), and the limits
  (`LIMITS`, `ASHORE.design`) don't change. A plan says how it gets
  gentler near home.
- **The same promises on every island:** you land by the rowboat facing
  your ship, there's a way from the beach to the top, lanterns are your
  checkpoints, there's a vault for quest items, a cosmetic chest off the
  main way, 25 to 50 coins, crabs and gulls on safe ground, falls are
  never fatal, and nowhere is a dead end.
- **Nothing gets harder to find.** The chest and the vault are always
  where a plan says they are, and the chart's coin count keeps working.

### The plans

Twelve to start with, today's layer cake among them (all twelve are built). Each one says which
coasts and sizes it suits, and which moves it is good for.

| Plan | The walk | Coasts | Moves it suits |
| --- | --- | --- | --- |
| **Climb** | Today's layer cake: moat, cliff, terrace, mesa. Kept, but now one plan of twelve | Round, kidney, lobed | Any |
| **Gorge** | The island is split by a ravine with a stream at the bottom: down one side, across, up the other | Any but the smallest | Ladders, vines, boulder bridges |
| **Tower** | One tall ruin in the middle (a lighthouse, a watchtower, a windmill), climbed inside and out, floor by floor | Small and round | Ladders, crumbling floors |
| **Falls** | Up beside a stream in steps: pools, falls, a spring at the top | Any with height | Vines over the pools, boulders to dam a channel, ice |
| **Sinkhole** | Down into a hole in the middle, through a cave, out up a ladder or a vent, then up to a rim above it | Round, lobed | Ladders, vents, ice |
| **Terraces** | Old farm terraces up the hill, each a small puzzle, with boulders to push into the steps | Round, kidney, teardrop | Boulders, ladders |

Ring, Twin peaks, Islets, Spine, Horn and Cove, the six that follow a
coast, are built (18.2): their design is
[Phase 18.2](#phase-182-the-plans-that-follow-a-coast-shipped) below. Their moves come with 18.5:
vines over water and ladders are built (18.5a), boulders (18.5b), and
up to three moves an island with the plans' own (18.5c).

- **Biome by biome:** every plan works in every landable biome, but each
  biome leans towards some of them:
  - temperate: Climb, Terraces, Gorge, Falls, Tower;
  - rocky: Spine, Horn, Cove, Gorge;
  - tropical: Ring, Islets, Falls, Twin peaks;
  - volcanic: Sinkhole, Islets (over lava, on basalt), Spine;
  - cold: Gorge, Falls (frozen), Spine, Tower.
- **Size:** small islands (radius under 60 m) take only Tower, Islets,
  Spine or Climb, all short, about 25 s at a walk. Big ones may chain two
  plans: a Gorge whose far side is a Tower, or Twin peaks with Falls up
  the higher hill.
- **Near home:** every plan has an easy version, mostly walking (wide
  steps, rails, bridges instead of gaps), as Climb does today.

### Set pieces

The one thing you remember an island by. It stands where the plan puts
its top (or halfway, on a Gorge or a Sinkhole), and you can see it from
the sea, as a small model on the island's sea view, so you can tell
islands apart before you land.

About twenty to start, each a small kit in the props style, and each
saying which biomes and plans it fits:
- a ruined lighthouse;
- a watchtower;
- a windmill;
- a ring of standing stones;
- a whale's bones;
- a beached balloon;
- a hermit's hut with a garden;
- a bell in a wooden frame;
- an old fort's wall and cannon;
- a giant clam;
- a stone face;
- a waterfall shrine;
- a smugglers' cave;
- a sunken rowboat in a tree;
- a frozen ship's figurehead;
- a basalt organ (columns that hum in the wind);
- a hot spring;
- a lighthouse keeper's cottage;
- a turtle nesting beach;
- a shipwright's half-built hull.

The set piece is the chest's spot or the summit's, and the chart card
gets a line about it once you've been: *"Fern Cay: a windmill on the
terraces."*

### Moves

Each island is about one or two moves, so it has a character of its
own:
- **On easy islands, one move**, met where it can't hurt, the way ice
  and wind are now.
- **On medium and hard islands, up to three.** Of those, one is the
  island's own: met first on the way up and used most.
- **The biome's own move:** an island keeps its biome's hazards (a vent
  on a volcano, ice on a cold island). Which of Phase 17's moves join
  them is up to the plan and the seed.
- **Across the sea, every move turns up often.** No move is on more
  than a third of a biome's islands, and every move on a biome's list is
  on at least two of them.

### How it's built

- **A plan is a pure module** in `ashore/plans/`, and what plans share is
  in `ashore/kit.js` (and, for plans that follow a coast,
  `plans/coast*.js`): built in 18.1 and 18.2, see
  [Phase 18.1](#phase-181-the-seam-shipped) below.
- **Terrain from the coast:** a plan shapes its ground from the island's
  coast (`formSdf`, `islandHeight`) plus shapes of its own (a ravine, a
  hole, a saddle), rather than from rings. `levelgen.js` already builds
  any height field.
- **Which island gets what:** `ashore/plans.js` holds `planFor(I)`,
  which returns `{ plan, piece, moves }`. Like `assignForms`, it goes
  island by island in id order, each taking a choice from its seed and
  skipping any that a neighbour within range already has. It draws
  nothing from the world's `rng()`. A few islands can pick by name, as
  `SHAPED` does (an *Atoll* is a Ring, a *Spire* a Tower).
- **Set pieces:** their rules (`ashore/set-pieces.js`, pure) and their
  art (`ashore/set-piece-art.js`), and a small model at sea, drawn with
  the island (`props.js`).
- **The music** follows how far along the route you are, not only how
  high you are (`climb` in `music-cues.js`), since a Sinkhole goes down
  first and Islets stay low.
- **Sable:** every plan's route can be walked by the pacer, and a
  plan's relics go along it as they do now. As in Phase 17, no race is
  set on an island whose way up needs a boulder.
- **Old Saltmarsh** (13.3b) is a level built by hand and picked by name,
  like Tumbledown Key: it stays out of `planFor`, `PLANS` and the level
  baseline.
- **Flowers** (15.2): `placeFlower` goes by a layout's route and ground,
  so it works on any plan, and the `flowers` check already runs over
  every plan.

### Saves

Built in 18.1 ([Phase 18.1](#phase-181-the-seam-shipped) below):
each island's record has `lv`, the version of its level. An island whose
level changes keeps visited and its chest, and its coins and caches start
fresh. Every island that changes in a PR gets the next `lv` not yet used
(`RELEVELED` in `plans.js`).

### Checks and tools

A `plans` group in `tools/check.mjs`:
- every ordinary island's plan, set piece and moves, as a table;
  neighbours differ by the spread's rules; every plan, set piece and
  move turns up as often as the rules above say; small islands only
  take small plans;
- for every plan, 150 generated layouts per biome it suits, in each
  tier: the validator's limits, 25 to 50 coins, a vault, a chest off
  the main way, lanterns, crabs and gulls on clear ground, and the test
  climber from the beach to the top (and to the chest);
- every island in the real world (not only the 150 test layouts) is laid
  out and climbed once;
- nowhere in any plan is a dead end: the ridge walk's "walk off the path
  and get out" test, over every plan;
- the landmarks, the ridge walk, Tumbledown Key and the wreck lay out
  exactly as before;
- old saves: a record with no `lv` keeps visited and the chest, and
  drops its coins.

The `layout`, `climb` and `critters` groups take every plan, not just
the layer cake. The gallery gets a `plans` subject (one island per plan,
from above and from the beach) and a `pieces` subject (every set piece,
ashore and at sea). `tidewake.debug` gets a way to land on any plan with
any set piece and moves.

### Phase 18 in smaller PRs

| PR | Branch | What it adds | Depends on |
| --- | --- | --- | --- |
| 18.1 | `chore/level-plans` | **Shipped** ([#107](https://github.com/James-Thibaudeau/tidewake/pull/107)). The seam: today's layout moved into `plans/climb.js`, `kit.js`, `planFor(I)` (Climb for every island), `lv` in the save, the checks over any plan. Nothing in the game changes | — |
| 18.2 | `feature/plans-coasts` | **Shipped** ([#130](https://github.com/James-Thibaudeau/tidewake/pull/130)). The plans that follow a coast: Ring, Twin peaks, Islets, Spine, Horn, Cove. Islands with those shapes get them | 18.1; 17.1 to 17.3 |
| 18.3 | `feature/plans-inland` | **Shipped** ([#153](https://github.com/James-Thibaudeau/tidewake/pull/153)). The plans for round islands: Gorge, Tower, Falls, Sinkhole, Terraces | 18.1; 17.1 to 17.3 |
| 18.4 | `feature/set-pieces` | **Shipped** ([#191](https://github.com/James-Thibaudeau/tidewake/pull/191)). The set pieces, ashore and at sea, and the chart card's line | 18.1 |
| 18.5a | `feature/island-moves` | **Shipped** ([#159](https://github.com/James-Thibaudeau/tidewake/pull/159)). Each island's move (`island-moves.js`: one each, a third of a biome's islands at most, two at least where two can take it); vines over water from jetties (`plans/coast-vines.js`) on Ring, Islets, Gorge and Falls islands about vines; ladders only on islands about ladders | 18.2, 18.3 |
| 18.5b | `feature/island-boulders` | **Shipped** ([#161](https://github.com/James-Thibaudeau/tidewake/pull/161)). Boulders on the islands about them (`plans/coast-boulders.js`): a boulder bridge between two quays over a Ring's lagoon or a Gorge's stream, a boulder pushed to a step at the crown (Twin peaks, Cove, Islets) or a terrace's face (Terraces, Falls), held by `boulders.js`'s puzzle rules as they are laid. Volcanic islands left out (18.5c) | 18.5a |
| 18.5c | `feature/island-moves-more` | **Shipped** ([#194](https://github.com/James-Thibaudeau/tidewake/pull/194)). Up to three moves on medium and hard islands (one the island's own, met first; the others laid where they fit); the Tower's crumbling floors, Horn's vines over a break in its arm, vines or a boulder over the Sinkhole's pool (which gives volcanic islands both), a ladder after a Gorge's vines; floes and the Falls' pools as water were already built. 39 islands at level 7, 11 in the far sea | 18.4, 18.5b |

- 18.3 and 18.4 can be built at once: each plan is a file of its own,
  and Phase 17's ladders, boulders and vines are all there.
- If a plan PR runs long, split it by plan: each one is playable on its
  own, and `planFor` only hands it out once it's there.

**Done when:** every ordinary island is a level of its own, with a walk,
a set piece and moves that fit its shape and its biome; no two islands
in sight of each other are alike; the test climber reaches the top of
every island in the real world; nobody can get stuck; old saves keep
their chests; and the landmarks are untouched.

---

## Phase 18.1: the seam (shipped)

The first step of Phase 18, in which nothing in the game changes. The rest of
Phase 18 (its rules, the plans for round islands, set pieces, moves) is
[Phase 18](#phase-18-a-level-of-its-own-for-every-island-shipped) above; the plans that follow a coast are
[Phase 18.2](#phase-182-the-plans-that-follow-a-coast-shipped) below. This is
the design as it was written; STATUS.md's 18.1 entry says where the build
differs (forty tries at a layout, Sprat Islet at `lv` 1, Climb held to
`tools/level-baseline.json`).

### How a plan is built

- **A plan is a pure module** in `ashore/plans/`, one file per plan,
  each under about 600 lines: `climb.js` (today's layout, moved out of
  `modules.js`), `ring.js`, `twin.js`, and so on. A plan's
  `layout(I, ctx)` returns the same layout as today (terrain, pieces,
  route, branches, coins, checkpoints, the vault, the chest). So
  `levelgen.js`, the validator, the test climber, critters and Sable's
  pacer all work on any plan without knowing which it is.
- **What plans share** goes in `ashore/kit.js`: terrain from the coast,
  staircases (`stairs.js`), lanterns, coin lines, the vault, the chest
  branch, the approach to a climb.

### Saves

New levels move coins, so an island's saved record can't simply carry
over. `state.ashore[id]` gains `lv`, the version of the island's level.
When the level an island now has isn't the one its record was made on
(`migrate()` fills `lv: 0` for every old record):
- the island stays **visited**;
- its **chest stays found**, because you own its cosmetic, and the new
  chest spot holds coins instead;
- its **coins and caches start fresh**. The chart's count for it starts
  again, and the gold you already had stays yours.

Every island that changes in a PR gets a new `lv`, so a save that has
been to an island in 18.2 isn't reset again in 18.3 unless that
island's level changed again.

---

## Phase 18.2: the plans that follow a coast (shipped)

The rest of Phase 18 (its rules, the plans for round islands, set pieces,
moves) is [Phase 18](#phase-18-a-level-of-its-own-for-every-island-shipped) above. These six plans are
built; each is a generator with dials, laid out from the island's coast.

| Plan | The walk | Coasts | Moves it suits |
| --- | --- | --- | --- |
| **Ring** | Round the reef of an atoll, to a stack in the lagoon reached across stepping stones or vines | Ring | Vines, boulder bridges, ice floes |
| **Twin peaks** | Up the lower hill, across the saddle (a rope bridge, vines or a boulder to push into the gap), up the higher. The chest is on the first, the top is the second | Twin | Vines, boulders, gusts on the saddle |
| **Islets** | Hop from islet to islet across the shallows, the highest last | Cluster | Vines, boulder bridges, crumbling basalt, floes |
| **Spine** | End to end along a long ridge: knolls, notches to cross, a tower at the far end | Bar, long, point | Ladders down and up the notches, gusts |
| **Horn** | Out along the arm of a crescent or a hook, climbing as it narrows, to a lookout at its tip over the bay | Crescent, hook, teardrop | Ladders, gusts, vines across breaks in the arm |
| **Cove** | Down to a sheltered harbour and up the cliffs round it on ladders: a smugglers' way. Not Archway Isle's traverse: you go down first, then up the back | Cove | Ladders, boulders |

As built:

- **The ground** (`ashore/plans/coast-ground.js`): the level is the
  island's own outline, scaled so its widest ground is a set depth across.
  How far inland a place is comes from `formSdf`; the low ground is a beach
  and a plain; hills are flat-topped, with a rock face all round, and never
  nearer the shore than 6.5 m. Walks are found over it cell by cell, clear
  of the faces and the water.
- **The kit** (`plans/coast.js`): landing, walking, lanterns, a climb up a
  hill by Climb's own staircases, a crown on a hilltop, the summit and its
  vault, the chest's tree, a second cache, the coins, where crabs and gulls
  may go. `plans/coast-links.js`: over water (`cross`), from hilltop to
  hilltop (`span`: a railed bridge near home, tree tops, stacks, palms or
  pines further out, one plank over a narrow notch) and up a rock face by
  a ladder (`ladderUp`).
- **Near home** every plan is mostly walking: bridges for gaps, steps
  for ladders, both knolls level.
- **Which island gets what** (`planFor` in `plans.js`): by its coast. Where
  a neighbour within 1.5 km has the same plan, a point or a long island
  takes Horn instead of Spine; five islands that still clash stay on Climb
  until 18.3 brings plans for any coast. Round, kidney and lobed islands
  are Climb's, and so is every volcanic island (all craters).
- **No room.** A plan that can't fit an island from one landing tries
  again, then puts the rowboat in a little along the shore, and after
  forty tries hands the island to Climb. No island in the game's world
  needs that from the landings checked.
- **Saves:** the six plans are at `lv` 2, so 68 islands' coins and caches
  start fresh; visited and the chest are kept.
- **Sable** races on these islands by their routes, with relics along
  the way; not on a Cove with a ladder.
- **Drawing** (`ashore/coast-art.js`): one grid for the low ground and a
  patch per hill, with the biome's trees, rocks and tufts scattered by the
  ground they suit.
- **Not built here:** vines, boulder bridges and floes on these plans
  (18.5), set pieces (18.4), chaining two plans on a big island.

---

## Phase 13.3b: Old Saltmarsh, the level

The design as it was written, then where the build differs.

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

**Where the build differs: it is pinned, not generated.** The plan above
was written before Phase 18. By the time it was built, a generated
island's level came from a plan (`planFor`, `PLANS`, `RELEVELED`,
`tools/level-baseline.json`), and a level whose whole point is five fixed
places in a fixed order (the dock, the roofs, the square split by lava,
the yard, the bell tower's stump) and four named spots for the refugees'
quests, each further up than the last, is not something a plan's dice can
promise. So, as decided before the build, Old Saltmarsh is a level of its
own, picked by the island's name in `ashore.js` once
`world.applyEruption()` has run, the way Tumbledown Key is: a pure layout
(`ashore/saltmarsh-layout.js`), a builder (`saltmarsh.js`) and its art
(`saltmarsh-art.js`). It stays out of `planFor`, `PLANS`, `RELEVELED` and
the level baseline, so no other island's level moves, and its record
keeps `lv: 0`.

What it is, as built: four terraces of the old town cut into the hill, a
stream of lava down the west side of all of them to the sea.

- **The strand and the old dock.** The rowboat lies west of the dock.
  Ash has drifted against the dock's outer stretch: up it, along the
  planks, a hop over the gap to its inner end and onto the quay.
- **The roofs.** The lowest row of houses is buried to the eaves; four
  roofs, each a hop higher than the last, lead to the first street. A
  fifth, a running jump away, has the chest.
- **The first street** (`seeds`): a cold frame in a garden before the
  first houses.
- **The broken stair** to the market square, and the square: its well,
  its stalls fallen in. Three stones cross the lava, the middle one a
  crust that crumbles, to the harbour office (`charts`).
- **The columns.** New basalt stands in the lava before its fall, every
  other one a cap that crumbles, up to the shipwright's yard (`tools`: his
  bench, by the shed; the hull that was on the stocks is still there).
- **The bell tower's stump** (`bell`): a steam vent at its foot throws
  you onto it, where the bell lies.

The lava is `level.pools` with straight sides (`hazards.js` learned a
box-shaped pool with a floor for it). Nothing lives there: no crabs, no
gulls, no pressed flower (`flowerOf` already gave an ashen island none),
and no race with Sable (her rematch on the board skips it). Its music is
the volcanic cue, by biome, rising with the climb; no theme was written.
Ordinary retrieve quests and a refit's fitting never pick it. Before the
tempered chain it says *"Still too hot to land. The shipwright may know a
way."*


## Old Saltmarsh's chest (Phase 13 follow-up)

Phase 13 has shipped whole: the mountain, the eruption, the refugees' quests,
the new town and Old Saltmarsh as a level (*Phase 13.1 and 13.2* to *Phase
13.3b* in [shipped-plans.md](shipped-plans.md#phase-131-and-132-the-mountain-wakes-the-eruption)).
This was the one thing left.

From the first playtest (2026-12-05): **the chest is not very hidden.** It
stands on a fifth buried roof beside the four you climb in the first
minute (`roofs[4]`, `os-chest` at about (27.6, 6.8, 35.2) in
`ashore/saltmarsh-layout.js`), in plain sight from the quay and one running
jump off the way up. It should be a secret: something most players walk
past the first time and find on a later visit, when a quest brings them
back.

- **Out of sight of the way up.** Nowhere on the route from the strand to
  the bell should the chest be in view. Places that would do, each for a
  look in the gallery before one is picked:
  - inside what is left of a house, behind a wall that still stands, with
    the way in round the back or down through the broken roof from the
    terrace above;
  - under the overhang of a terrace, on a ledge reached by dropping off
    the street above it (a blind drop onto ground you can't see from
    above, with a coin on the lip as the only hint);
  - behind the bell tower's stump or the harbour office, where the hill's
    cut face hides it from below and the camera has to be turned to see it;
  - across the lava on the far bank, by a second crossing that isn't on
    the route (a stone that only shows from higher up).
- **One small hint, no sign.** A coin or two leading off the route, or a
  glint seen once from the bell looking back down. No lantern beside it,
  no prompt.
- **Fair to reach.** Its way stays inside `SALT_LIMITS.chest` (up 1.1 m,
  gap 2.6 m, down 2.5 m), and a miss lands you on ground or in the lava
  with a lantern to go back to, as everywhere on the level. A blind drop
  must land on ground the validator has stood on.
- **What changes:** the chest's place and `chestWay` in
  `saltmarsh-layout.js` (the fifth roof can stay as a roof, with a cache on
  it or nothing), whatever the art needs to hide it (`saltmarsh-art.js`),
  the gallery's `chest` place (`src/gallery/subjects.js`), and the
  `saltmarsh` check: besides reaching the chest, it should hold that the
  chest can't be seen from the route (no clear line from any route node's
  eye height to the chest, against the level's colliders).
- **Saves:** keep the id `os-chest`. A save that already opened it keeps it
  open; the level is pinned (`lv: 0`), so nothing else in its record
  moves. Coins and caches that move need new ids, or old saves count them
  twice.
- **Done when:** a player who climbs to the bell without leaving the route
  never sees the chest; one who looks for it finds a way that feels
  meant; the check and the gallery cover the new place.

*As built* (2026-12-06): **the far bank.** West of the stream, on the
first street's level under the square's wall, was a pocket of ash nobody
stood on (`firstW`): lava on one side, the hill's cut face on another, a
drop to the quay on the third, and the square's wall over it. What is left
of the net loft stands there now (`houses` id `loft`): its back is the
square's wall, its wall to the stream stands to its full height (`tall`),
and four steps (`lofts`) go down inside it, along its back, from a breach
at the west end of the wall along the square's edge (`officeWall` is two
blocks now, with `breach` between them), by the harbour office and its
lantern. The chest (`os-chest`, still) is on the loft's floor by the
stair's foot, against the wall to the stream. The hint is one coin in the breach (`os-h0`) and
one on the top step (`os-h1`), seen once you stand in it. No lantern, no
prompt. The four steps are 0.9 m each, so the way back is the way down;
nothing on it is a gap, and a miss can only be the floor.

Why there and not the others, after a look at each in the gallery:
behind the office was a strip two metres deep, open to the columns up the
stream unless something new was piled at its end; behind the bell tower's
stump the camera has no room (the hill is right behind it) and the gold
by the hull is a step away; under a terrace's overhang meant a ledge over
the open square, seen from all of it. The far bank was already hidden on
three sides by the square's edge, so it needed one wall, and the breach
beside a quest spot (the charts) is the "later visit, when a quest brings
them back".

The fifth roof keeps its coin and has 10 gold (`os-g5`) for the jump
(`roofWay`, held to the chest's limits). `chestSight(L)` in
`saltmarsh-layout.js` is the line-of-sight test: every half metre of the
way up (the vent's throw up its column and then over), from eye height, to
nine points on the chest, against the colliders and the ground. It finds
the old chest from 244 of 440 places; the new one from none, and from none
at 4.4 m over the way up. The `saltmarsh` check runs it, sends the test
climber down to the chest and back up, and keeps the old coins' ids.

## The Sightings log as a list

The Sightings tab (`J`, then *Sightings*) is a grid of big cards, one for
each kind in `LOG` (`sightings.js`): thirteen today, more to come (Phase
20's Yeti adds one). Each card is a 320×170 picture with the name, what it
is, when you first saw it, the count, a milestone and up to three lines of
news under it. At desktop size that is three cards a row and a long scroll;
on a phone it is one card a screen, thirteen screens of it. Finding the one
you want, or seeing at a glance what is still unseen, is hard.

The tab becomes a **list**: a small picture on the left, a few words on the
right, one short row for each kind. A click on a row opens its card at
full size, bigger than today's, over the list.

### The list

- **One row a kind**, in `LOG`'s order as now, so a row never moves when
  something is seen. A secret (the ridge walk) still has no row until it's
  reported (`logKinds`).
- **On the left, the picture**: the same `SIGHTING_ART` drawing, whole and
  scaled down (the 320×170 view box, about 112×60 at desktop size and
  84×45 on a phone), with the card's rounded border.
- **On the right, the words**, at most three lines:
  - the name (`T.name`);
  - the count (`Seen 3 times`, or the kind's own words, as the card has
    them now) and, if the kind has a milestone, how far along it is as a
    small chip (`3 of 5 towards the whale-tail pendant`, today's
    `toGo` words; gold once earned);
  - one line of news, if there is any, cut short with an ellipsis: a port
    that wants to hear about it, the ghost ship's chain, the pen pal's
    step. A gold dot at the row's right edge says there is something to do,
    so it isn't missed when the line is cut.
- **Not yet seen** looks as it does today: the dark shape in place of the
  picture, a dashed grey border, *Not yet seen* (`SIGHTINGS.unseen`) in
  place of the name, dimmed, and the hint under it (two lines at most).
- **A heading** over the list: the intro as now, and how many you have seen
  (`8 of 13 seen`, counting only the rows there are).
- At desktop size the list is two columns (each row about 330 px wide), so
  thirteen rows are seven deep and fit the journal without much scrolling;
  below about 600 px it is one column.
- Rows are buttons: they take focus, Enter opens them, and a hover or focus
  lifts the border as the journal's page list does (`.jList`).

### The full card

- A click on a row (seen or not) opens its card over the list, inside the
  journal sheet: the picture as large as the sheet allows (up to about
  560 px wide at desktop size; the sheet's width less its margins on a
  phone), and under it everything today's card has: the name, what it is,
  when and where you first saw it, the count, the milestone, the news. The
  ghost ship's button to read her captain's log (`GHOST_LOG.read`) lives
  here and only here.
- An unseen card opens too: the big dark shape, *Not yet seen* and the hint.
- **Moving on**: arrows either side (and ← and → on a keyboard; a gamepad
  needs its d-pad's left and right, 14 and 15, added to `gamepad.js`) step to the previous and next card in the
  list's order, unseen ones included, without closing.
- **Closing**: the ✕ in its corner, a click outside the card, or Escape (or
  the gamepad's pause), which closes the card and leaves the journal open;
  a second Escape closes the journal as today. `J` closes the journal, card
  and all.
- Closed, you are back on the list where you were: the list keeps its
  scroll, and the row you opened has focus. Switching tabs or closing the
  journal forgets the open card; the journal opens on the list.

### How it's built

- A new part file, `src/ui/sightings.js`, mixed into `UI` like the rest of
  `src/ui/`, takes `renderSightings` out of `ui/port.js` and splits it in
  three: `sightingInfo(kind)` gathers what a card says (the text, the
  count, the milestone, the news; the code that is in `renderSightings`
  now), `sightingRow(kind)` and `sightingCard(kind)` draw it two ways. The
  row and the card can't disagree because they read the same info.
- The open card is `this.sightingOpen` (a kind, or null), like
  `journalPage`: `renderSightings` draws the list and, if it's set, the
  card over it in the same `journalBody`, so there are no new element ids.
  `journalBody`'s click handler in `ui.js` gets `button[data-sighting]`
  (open), `[data-snext]` (step) and the ✕ and the backdrop (close), as it
  has `data-page` for the story's pages.
- Escape: `game.js` asks `ui.isSightingOpen` before `isJournalOpen`, as it
  does for the story cards and the found card, and the arrow keys are
  taken while the card is open, as the story cards take them.
- The card is `role="dialog"` with a label; focus goes to it on opening
  and back to its row on closing.
- New words in `SIGHTINGS` (`story-text.js`): the heading's count
  (`seenOf`), and labels for the arrows and the ✕. Nothing else in the text
  changes.
- CSS in `style.css` beside today's `.sCard` lines: `.sList`, `.sRow`
  (with `.unseen` as today) and `.sBig`. `.sGrid` goes.
- Nothing is saved; no save changes.

### Checks and tools

- `node tools/check.mjs`: the text keys and element ids as always. A
  line in the Sightings checks that every kind in `LOG` has a name, a hint,
  `about` and a picture (today a missing picture stops the tab opening, as
  the castaway's did).
- In the browser (the `browser-test` skill), with a save that has seen some
  kinds and not others, a milestone part way and one earned, a port's news,
  the ghost ship part way through her chain and the pen pal under way: the
  list and the full card at desktop and phone sizes; every way in and out
  of the card; the ghost log's button from the card; the arrows from the
  first card and the last. Screenshots of the list and a card on the PR.

### In one PR

| PR | Branch | What it adds | Depends on | Model, effort |
| --- | --- | --- | --- | --- |
| S.1 | `feature/sightings-list` | The list, the full card, the keys, the check's line | — | Sonnet 5.5, medium |

Phase 20's Sightings card (20.5, piece 5) needs nothing from this; whichever
lands second adds its kind the other's way.

**Done when:** the Sightings tab is a list a row a kind; seen and unseen
rows look as the cards do today; a click opens the full card larger than
today's; the arrows, Escape, the ✕ and a click outside all do what they
should; the ghost log can be read from her card; it reads well on a phone;
and the console is clean.

*As built:* as designed. The arrows sit on the picture's edges, with
`n / 13` under it, and step round from the last card to the first. The
d-pad's left and right are the actions `prev` and `next` (`input.js`,
`gamepad.js`). The backdrop covers the screen (`position: fixed`) and fades
in only when the card opens, not at every step. The picture check stays in
the `penpal` group; the `sea` group checks the new words.

---

## Phase 19: The avalanche on Frostspire (shipped)

Shipped in five steps (19.1 to 19.5; the first two have sections of their
own below). What was built, and what changed from this design, is in
STATUS.md's Phase 19 entry.

Frostspire's ice slide is the quick way down: five seconds on rails, a few
coins, nothing to do but watch. Phase 17.4's boulder run is the opposite:
45 seconds of steering, jumping and ducking with something on your heels.
This phase makes the way down Frostspire a run of that kind. You still go
off the summit down the frozen fall, but the snow on the summit's rim
breaks away behind you, and from the foot of the fall you **slide** down a
trough of ice with **an avalanche** behind: steer, jump, duck, pick up
coins, all the way to the beach.

It is the same game as the boulder run with different clothes on, and it is
built that way: the same rules (`ashore/run.js`), the same test runner, the
same record. What is new is that you slide where you ran, snow chases you
where a stone did, and it begins with a plunge.

Decisions (open to change):
- **The frozen fall stays where it is.** Its bearing is the one place a
  chute clears all three turns of the climb (*Why one fall and not a
  spiral* in [frostspire-level.md](frostspire-level.md)). It becomes the
  run's opening, not the whole ride.
- **The run goes round the mountain on the ground**, not round the spire in
  the air: once round on the snow bench, then down the lower glacier to the
  beach. A trough in the ground hides nothing from the camera and catches
  no missed jump, which is what ruled a spiral out the first time.
- **Nothing starts it but going off the top.** No idol. Journal VII is
  never part of it.
- **Nobody has to do it.** The summit's lantern still offers "Climb down to
  the beach", and the journal, the chest and the story need none of it.
- **Nothing hurts**, as everywhere ashore: caught, you are dug out at the
  summit and nothing is lost.

### What it is

1. **Setting off.** The tongue of packed snow on the summit's south side,
   and its prompt, as now: *"Slide down"*. Stepping off its end does the
   same.
2. **The plunge** (about 3 s, no steering). Over the lip and down the fall
   as today, 30 m of ice at up to 71° and 18 m/s, its coins where they are.
   As you go over, a crack runs across the summit's rim behind you and the
   cornice lets go. The camera does what it does now: behind you over the
   lip, out to the side for the drop. This is the boulder run's two seconds
   of looking back, done with a fall.
3. **The slide** (about 23 s). At the foot of the fall you land sitting, the
   camera comes round behind and above, and the avalanche pours down the
   fall after you. Forward is automatic at about **10 m/s** (the boulder run
   is 7.5): you are sliding, and it should feel quicker than running. The
   trough goes east off the pool's bank, once round the mountain on the
   bench, widening as it goes, back to the south side below the frozen
   pool, and down the lower glacier in one last bend.
4. **The end.** Two horns of rock stand either side of the glacier's foot,
   above grandfather's camp. You shoot out between them onto the snow above
   the shingle; the avalanche piles up against the horns and stops, and a
   cloud of powder rolls over you and settles. You sit up white from hat to
   boots and shake it off.

**Controls** are the run's, unchanged, on every device: the stick or A/D
steers across the trough, jump is the full jump, down on the stick (S/Down,
the run button on a touch screen, B on a gamepad) ducks.

**What's in the way** is the run's four kinds, in ice:

| The run's kind | Here | You |
| --- | --- | --- |
| `log` | A drift of wind-packed snow; a fallen column of ice | Jump |
| `gap` | A crevasse; a meltwater stream | Jump |
| `bar` | An arch of ice; a fringe of icicles under a snow bridge | Duck |
| `rock` | A serac (a block of ice standing in the trough) | Steer round |
| a fork | The trough splits round a great serac; one side has the coins | Choose |

- **Coins** in lines and arcs that show the way, as in the run: an arc over
  a drift says jump, a line low under an arch says duck.
- **A mistake is a tumble**, not the end: hit something and you spin in a
  spray of snow at half speed for about 0.6 s; fall in a crevasse and you
  scramble out the far side in about a second.
- **The avalanche** plays the boulder's part by the boulder's rules: it
  starts 2.4 s behind, closes to 1.4 s and holds there on a clean run,
  gains while you tumble, and gives ground back slowly. One mistake never
  ends a run; two close together do. It buries whatever you have passed.
  You know how close it is by its roar, by powder blowing past you from
  behind, by the shake of the camera, and by chunks of ice bouncing past.
- **Caught:** buried, cartoon style. The snow rolls over you, a mitten
  comes up out of it and waves, the screen fades to white, and you are
  standing at the summit's lantern with the cornice back on the rim.
- **Again:** the cornice is back next time you stand on the summit, on the
  same visit or the next. Coins pay once each and show pale afterwards;
  your best tally is kept; every coin in one run puts a star on
  Frostspire's picture on the chart, as at Tumbledown Key.
- **The first time through the horns** you get a keepsake: a **parka**
  (`top:parka`), to go with the fur hood from the Tooth. Thick and quilted,
  with a fur trim at the collar and cuffs that matches the hood's, so the
  two worn together look like one coat with its hood up. It comes with a
  card. No stat, as ever.
- **Getting on lower down.** The fall still can't be stood on, and touching
  it below the top still carries you off. That is a plain ride to its foot,
  as now, and no avalanche: it leaves you standing on the pool's bank. Only
  going off the top brings the snow down.

### Where it goes

Spire space, from `frostspire-layout.js`: the summit is at 38 m, the snow
apron round the spire's foot at 6 m out to 16 m from the middle, the bench
at 3.6 m from 21 m to 31 m out, the beach beyond 36 m, the sea at about
52 m. The frozen pool is on the bench, due south.

```
            N
        . - ~ - .          the bench: once round, anticlockwise from
     ,'    3     `.        above (the way the climb goes)
    /   .-----.    \
   |   /  the  \   2|      1  the fall lands on the pool's bank
   |  |  spire  |   |      2  east side: drifts and the first arches
   | 4 \  (T)  /    |      3  north side: the crevasse field, the fork
    \   `--+--'    /       4  west side: past the Tooth's foot, seracs
     `.   pool 1 ,'        5  below the pool, across the foot of the
       ` 5 ~ ~ '              way up, and down the lower glacier
          \  6             6  the horns, and out onto the beach
        the beach
```

- **Length:** the fall is about 40 m, the bench about 180 m (a circle that
  opens from 24 m out to 34 m), the lower glacier about 40 m: **about
  260 m, about 26 s** on a clean run. Shorter than Tumbledown's 44 s
  because it opens with a plunge and is a third faster.
- **Width:** the trough is 6 m across (`half: 3`), as the test gully is,
  for the same reason: lanes a thumb's nudge apart on a phone.
- **It falls all the way**, but only just: about 4 m from the pool's bank
  to the horns. The plunge gives the speed, and ice keeps it. The floor is
  cut to tilt downhill and bank into its bends so that it looks it (see
  *Risks*).
- **The ground changes a little.** The bench gets a shallow trough with
  banks of ploughed snow about a metre high, and the lower glacier a last
  bend and the two horns. The level stays the size it is (the terrain grid
  already reaches the sea). The apron, the spire, the Tooth, the way up
  and the ice cave are not touched.
- **It is still ground.** (Changed since: until you stand on the summit it is
  snowed in, *Snowed in until the summit* in
  [frostspire-level.md](frostspire-level.md).) When no avalanche is running you can walk the
  trough. So: seracs and arches are solid and can be walked round; drifts
  are low enough to step or hop; crevasses are cut about a metre deep with
  a ramp out at each end, and none lies within 4 m of the way up the
  glacier. The way up crosses the trough once, below the pool, on a
  stretch with nothing in it.
- **Seen from the climb**, the whole run is laid out below you, round the
  foot of the mountain. That is the level's promise turned to use: on the
  way up you can read the way down.

### How it's built

The run's rules don't change for Tumbledown Key or the test gully. They
gain four things a level can ask for, each off by default. **All four are
built (19.1)**; Frostspire is the first level to use them:

- **`run.tune`**: numbers of its own over `ASHORE.chase` (here
  `ASHORE.avalanche`: the speed, the steering, the lengths). The limits
  that are times (obstacles a second apart, in sight two seconds ahead, a
  runner reacting 0.35 s late) stay as they are and the distances follow
  from the speed: at 10 m/s a crevasse may be up to 4 m and rows are at
  least 10 m apart. The run's length limit becomes 22 to 40 s for a run
  that opens with a plunge.
- **`run.mouth`** in place of `run.idol`: where the prompt shows. No
  plinth, no posts across the trough (`keep`): nothing needs shutting, as
  the trough is plain ground until the snow comes.
- **`run.plunge`**: a stretch of the path ridden by `SlideRide`
  (`slide.js`, `ASHORE.slide`) before the rules take over. The chaser's
  lead is counted from the plunge's foot.
- **`run.chaser: 'avalanche'`**: what `ctl.run.boulder` is drawn as. The
  rules still move one point down the path; the art draws a front of snow
  across the trough at that point and a cloud behind it.

So `level.slide` stays (the fall, the touch rule, the see-through ice) but
ends at the fall's foot, and Frostspire gains `level.run` over the same
path.

| File | What changes |
| --- | --- |
| `ashore/run.js` | Built in 19.1: `tune`, `mouth`, `plunge`, `chaser`; `validateRun` and `runPilot` read them |
| `ashore/slide.js` | Built in 19.1: a ride can end where a level's `slide` says (`end`); Frostspire's says so in 19.2 |
| `ashore/frostspire-layout.js` | The trough's path and ground, the horns, obstacles, the run's coins (ids `av-…`, so no saved coin moves), `validateFrostspire` |
| `ashore/gully-layout.js`, `gully.js` | Built in 19.1: the ice gully, `tidewake.debug.run('ice')`; its tune `ICE_TUNE` moves to `ASHORE.avalanche` in 19.2 |
| `ashore/run-art.js`, new `ashore/avalanche-art.js` | The ice kit for the four kinds; the avalanche, its powder and its heap at the horns |
| `ashore/frostspire.js`, `frostspire-art.js` | The trough, the cornice and its crack, the horns |
| `ashore/run-play.js` | The mouth's prompt, the hand-over from the plunge, buried and dug out, the keepsake, snow in place of dust |
| `explorer-run.js` | Sliding seated, lying flat to duck, the tumble, the mitten |
| `ashore/camera.js` | From the slide's camera to the run's at the fall's foot |
| `music/themes.js`, `music-cues.js` | The `avalanche` cue; a run can name its cue (`run.cue`) |
| `audio/` | The crack, the roar (if what the game has won't do) |
| `cosmetics.js`, `ui/landmarks.js`, `story-text.js` | The parka (its art is in `outfits.js`); the star on the chart's picture; the lines |
| `config.js` | `ASHORE.avalanche` |
| `tools/check.mjs` | See *Checks and tools* |

**The explorer:** seated and leaning back for the slide (the lean the ice
slide has now), flat on their back to duck, a pop up off the snow to jump,
a spin for the tumble. **The camera** is the run's: behind and above,
looking about 3 s ahead, less on a phone held upright.

**The avalanche's look:** a rolling front of white billows the width of
the trough and twice your height, lumps of blue ice turning over in it,
powder streaming off its top and blowing forward past you when it is
close. Built like the ridge walk's cloud: a few soft shapes that cast no
shadow (`userData.noCast`), no lights added, pooled. Judged in the gallery,
by day, at night and in falling snow.

**The score:** a cue of its own, `avalanche`: Frostspire's tune taken at
the run's pace, drums all through, a layer more as the snow closes, and
the run's two stings (through the horns; buried). Quick and bright, a
dash, never doom: this is a toboggan ride with a reason to hurry.

**Saves:** nothing new. The record is the run's own
(`state.ashore[id].run = { done, best, all }`), filled when first needed.
The coins on the fall keep their ids. Journal VII, the chest and the
lanterns are untouched.

**Sable:** a level with a run gets no race. Frostspire has none today;
19.5 checks that `rival.js` never sets one there.

### Checks and tools

In the `frostspire` group, beside what is there:
- the run within its limits (`validateRun` with `ASHORE.avalanche`): rows a
  second apart, every one in sight two seconds ahead round the bench's
  curve, lanes, crevasses and arches within their sizes, 22 to 40 s;
- the test runner, reacting 0.35 s late, from the tongue to the beach
  without a tumble at 30, 60 and 144 frames a second, and with every coin
  in one run; any single mistake is survived; two in a row, every third
  obstacle missed, or doing nothing, is buried; forty runners mashing
  buttons don't get through;
- the hand-over: off the tongue brings the avalanche, the plunge ends
  where the slide begins with no jump in place or speed, and the lead is
  what the rules say at the fall's foot;
- touching the fall lower down is a ride to its foot and no avalanche;
- **the climb is as it was:** the test climber's time, jumps and retries
  from the beach to the summit and up the Tooth don't change, nothing of
  the run stands within 2 m of the way up, and the fall still stands clear
  of every ledge;
- the trough on foot: every crevasse can be walked out of, no serac or
  arch shuts the trough to a walker, and the ride ends on the beach near
  the rowboat with the camp clear of the heap;
- the parka is in the Tailor's list, and the `avalanche` cue is asked for
  from the tongue to the horns.

Frostspire joins the `run` check's list, and the ice gully is run there as
the test gully is. `music` covers the new cue like any other. Tumbledown
Key and the test gully must come out exactly as before: their checks are
the proof that the seam moved nothing.

`tidewake.debug` gets `frostspire(at?)`, as Tumbledown Key has
`tumbledown(at?)`: ashore on it, `'summit'` beside the tongue, `'slide'` at
the fall's foot with the snow coming, or a lantern's id. The gallery
gets an `avalanche` subject (the front at three distances, each obstacle,
the horns before and after) and a sheet of it under each light.

### Phase 19 in smaller PRs

Five PRs, all shipped. The first two, the seam and Frostspire's trough on
paper, have sections of their own below (*Phase 19.1* and *Phase 19.2*: the
trough goes round the other way, west first, because the ice cave and the
Tooth stand on the bench east of the pool; *Where it goes* above is the plan
as it was); the next two were built at once, tried in the ice gully from
19.1 before Frostspire's own trough existed; the last put them together on
the mountain.

| PR | Branch | What it adds | Depends on | Model, effort |
| --- | --- | --- | --- | --- |
| 19.1 | `chore/run-kinds` | **Shipped** ([#142](https://github.com/James-Thibaudeau/tidewake/pull/142)). The seam in `run.js` and `slide.js`; the ice gully; the checks. Nothing in the game changes | — | Opus 5.5, high |
| 19.2 | `feature/avalanche-layout` | **Shipped** ([#157](https://github.com/James-Thibaudeau/tidewake/pull/157)). Frostspire's trough on paper: path, ground, obstacles, coins, horns, all checked in Node | 19.1 | Fable 5.2, high |
| 19.3 | `feature/avalanche-art` | **Shipped** ([#165](https://github.com/James-Thibaudeau/tidewake/pull/165)). The avalanche (`avalanche-art.js`), the ice kit (`ice-kit.js`), the poses, the gallery's `avalanche` subject and sheets; seen in the ice gully. Left for 19.5: the white fade, Frostspire's own horns, the look of you white with powder at the end | 19.1 | Fable 5.2, high |
| 19.4 | `feature/avalanche-score` | **Shipped** ([#166](https://github.com/James-Thibaudeau/tidewake/pull/166)). The `avalanche` cue (a run names its cue: `run.cue`), its two stings, the crack, the roar and the snow's thumps; measured in the jukebox and heard by nobody; played in the ice gully. Left for 19.5: snow in place of the run's dust, the cue on Frostspire itself | 19.1 | Fable 5.2, high |
| 19.5 | `feature/avalanche` | **Shipped** ([#183](https://github.com/James-Thibaudeau/tidewake/pull/183)). Together on Frostspire: the game's side, the camera, the keepsake, the chart, tuning by hand, the docs | 19.2, 19.3, 19.4 | Fable 5.2, high |

The pieces of each, in the order to do them. The model is the one to give
the piece to if it is handed out by itself; a PR done in one session uses
the model in the table above.

**19.3, the look** (gallery work; reads every cell of its sheet)

| # | Piece | Model, effort |
| --- | --- | --- |
| 1 | The avalanche: front, lumps, powder, how it grows as it closes; its heap at rest | Fable 5.2, high |
| 2 | The ice kit for `log`, `gap`, `bar`, `rock` and the fork, and how each looks buried | Fable 5.2, high |
| 3 | The poses in `explorer-run.js`: seated, flat, the pop, the tumble, the mitten | Fable 5.2, high |
| 4 | Spray from the heels, snow thrown on a tumble, the powder that settles at the end | Fable 5.2, medium |
| 5 | The gallery's `avalanche` subject and sheet | Sonnet 5.5, medium |

**19.4, the score** (small; nobody will have heard it)

| # | Piece | Model, effort |
| --- | --- | --- |
| 1 | The `avalanche` cue in `music/themes.js`, and `run.cue` in `music-cues.js` | Fable 5.2, high |
| 2 | The crack and the roar, if the gust, the rumble and the ice's creak won't do | Fable 5.2, medium |
| 3 | `jukebox.measure()`, the `music` check, the note in the PR that nobody has listened | Sonnet 5.5, medium |

**19.5, together on the mountain** (the one a person has to play)

| # | Piece | Model, effort |
| --- | --- | --- |
| 1 | `run-play.js`: the mouth's prompt, the cornice, buried and back at the summit, the heap for the rest of the visit | Opus 5.5, high |
| 2 | `camera.js`: the slide's camera into the run's at the fall's foot, with no cut | Fable 5.2, high |
| 3 | `frostspire.js` and `frostspire-art.js`: the trough, the cornice, the horns, drawn | Fable 5.2, high |
| 4 | The parka: a new top in `outfits.js`, its fur matched to the hood's and meeting it at the collar, looked at in the gallery's outfits with the hood on and off and in every pose of the slide | Fable 5.2, high |
| 5 | The parka's entry and card (`cosmetics.js`, `story-text.js`), the star on the chart (`ui/landmarks.js`), the lines; its two honours switched on, if 21.1 is in (*Waiting* in Phase 21) | Sonnet 5.5, medium |
| 6 | Feel, in the browser at desktop and phone sizes: the speed, the steering, how close the snow sits, the first five seconds | Fable 5.2, high |
| 7 | `debug.frostspire(at?)`; the `browser-test` skill's recipe | Sonnet 5.5, medium |
| 8 | Docs: *The ice slide* in `frostspire-level.md` rewritten, `STATUS.md`, `CLAUDE.md`'s lines on the run and the slide, this section moved to `shipped-plans.md` | Sonnet 5.5, medium |

- 19.3 and 19.4 touch different files, except `tools/check.mjs` (each
  adds to its own group). `ASHORE.avalanche` is 19.2's, in `config.js`.

**Done when:** going off Frostspire's summit brings the snow down behind
you; you slide round the mountain steering, jumping and ducking, and come
out between the horns onto the beach; one mistake is a tumble and two are a
mitten; the test runner finishes clean and with every coin; the climb is
exactly what it was; Tumbledown Key is exactly what it was; and a person
has played it on a phone.

---

## Phase 19.1: the run's seam (shipped)

The first step of Phase 19, in which nothing in the game changes. The rest
of the phase (Frostspire's trough, the avalanche, its score, putting it
together on the mountain) is in *Phase 19* above, and so
is the design of the four things this step added to the run (*How it's
built* there). STATUS.md's 19.1 entry has what was built and the numbers:
the ice gully (`tidewake.debug.run('ice')`), Tumbledown Key and the test
gully held to the digit, and what 19.2 has to mind about the snow's lead
after the plunge.

The pieces, as planned:

| # | Piece | Model, effort |
| --- | --- | --- |
| 1 | `run.tune`: every `P.chase` read in `run.js` goes through one merged object; limits that are times stay times | Opus 5.5, high |
| 2 | `run.mouth` in place of `idol`, and no `keep` posts when a run has none | Opus 5.5, medium |
| 3 | `run.plunge`: `SlideRide` first, then the rules, with place, speed and the chaser's lead carried over; `slide.js` ends a ride at the fall's foot | Opus 5.5, high |
| 4 | `run.chaser` on `ctl.run`, for the art to read | Sonnet 5.5, medium |
| 5 | The ice gully: `gully-layout.js` takes a kind; `debug.run('ice')` | Sonnet 5.5, medium |
| 6 | Checks: the ice gully in `run`; Tumbledown Key's and the gully's notes unchanged to the digit | Opus 5.5, high |

---

## Phase 19.2: the trough on paper (shipped)

The second step of Phase 19: Frostspire's trough, laid out and checked in
Node, with nothing of it drawn and nothing in the game changed but the
snow it is cut into. The design is *Phase 19* above
(*Where it goes*, as it was planned); STATUS.md's 19.2 entry has what was
built and the numbers. Built in one session by Opus 5.5 rather than the
plan's Fable 5.2, judged by the validators and the test runner only.

What it settled, against the plan:
- **It goes round the other way, west first.** The ice cave stands on the
  bench 7 m east of where the fall lands, and the Tooth stands 30 m on
  (south-east, not west as the plan's sketch had it). East would be a
  hook of 120° into the cave. West follows the fall's own swing: a hook
  across the pool's ice, west, north and east round the bench, outside the
  Tooth, and down the lower glacier in one left-hand bend with the cave
  inside it. The sides' contents moved with it: the west has the first
  arch and seracs, the north the crevasses and the fork, the east (under
  the Tooth) a stream and icicles, and the breather is past the Tooth.
- **The way up crosses it on the pool**, where nothing is cut: the pool's
  ice is the trough there, so the climb walks exactly as before (held to
  three decimals).
- **Crevasses shelve up at their ends inside the trough**, not into the
  banks: a metre deep in the middle, back to the floor at each side.
- **23.6 s, not 26:** the round is as wide as the bench allows (28.5 to
  32.5 m out, 35 m past the Tooth). See *Phase 19* above.
- **What stands in the trough is solid on foot** (`troughSolids`), but kept
  out of the level's colliders until 19.5 draws it.

The pieces, as planned:

| # | Piece | Model, effort |
| --- | --- | --- |
| 1 | The path: off the pool's bank, round the bench, down the lower glacier; the bends' radius against two seconds of sight | Fable 5.2, high |
| 2 | The ground: the trough and its banks in `frostGround`, the horns, the heap's place clear of the camp; the climb's ground untouched | Fable 5.2, high |
| 3 | Obstacles and coins by the second of a clean run, as Tumbledown's are (`Ts(t)`): a gentle first five seconds, the crevasse field and the fork on the north side, a breather before the last bend | Fable 5.2, high |
| 4 | `validateFrostspire`: the walker's rules (crevasses with a way out, 4 m from the way up, nothing shutting the trough) | Opus 5.5, high |
| 5 | The `frostspire` check's new lines; the climber's numbers held | Opus 5.5, high |
| 6 | `ASHORE.avalanche` in `config.js`, first values | Sonnet 5.5, medium |

---

## Phase 20: The wailing in the north (shipped)

Shipped in five steps (20.1 to 20.5; the first two have sections of their
own below). What was built, and what changed from this design, is in
STATUS.md's Phase 20 entry.

Sailors coming into Frostharbor talk about a wailing out on the ice at night,
and a pair of seal hunters swear they saw something big and white on a hill:
a Yeti. They're right. Up on a plateau of one of the northern islands a Yeti
is caught in the rigging of a whaler's wreck: a cargo net and a tangle of
rope, pegged down round him by its stakes. The wailing is him calling for
help. He's frightened and furious, and anyone who comes near gets snowballs.
You run round him, untying the ropes one at a time while he throws, and when
the last one comes off he's free.

It's a short climb and then an arena, the first in the game: a fight with
nobody to hit. You never hurt him; you dodge, and you untie.

Decisions (open to change):
- **One island, built by hand**, like Tumbledown Key: a cold island near
  Frostharbor that the world's dice already placed, renamed with no dice
  (`YETI.was`), so nothing else in the world moves.
- **Nothing gates it but the ice spikes** (refit 4, the cold biome). The
  rumour on the board is how you hear of it, not a key: land there first and
  the Yeti is there anyway, and the news still goes to Frostharbor.
- **Three hits and you're out**, as asked. Being knocked out costs nothing
  but the try: you come round at the plateau's lantern and the ropes are as
  tangled as before (he thrashed while you were dazed).
- **Nothing hurts**, as everywhere ashore. A hit is a knock-back
  (`ctl.knock`), a splat of snow on the screen and one of three mittens gone
  from the corner of the screen. No gold, no cosmetics, nothing in the hold.
- **No combat.** You can't throw back. The only way to win is to untie him.
- **He stays.** Once freed, he lives on the island: friendly, seen from the
  sea on his plateau, and the wailing stops.

### The rumour

- **Who:** the Old Salt on Frostharbor's board, with a line of their own:
  *"Wailing out past the point, three nights running. The Haugen brothers
  say they saw it on the hill. Big as a door, white as the ice. Nobody's
  going to look. You've got the spikes for it."*
- **When:** offered once the ice spikes are fitted. It takes no side-quest
  slot, never goes stale and isn't lost in a wreck, like a report (it is
  listed and marked on the chart with them).
- **On the chart:** a search circle round the island, as a sighting quest
  has, about 600 m across. Not the island itself: hearing it is part of
  finding it.
- **At sea:** within about 900 m of the island, at night or in fog, you
  hear the wail, faint and from its bearing. The nearer, the clearer.
  It plays whether or not you have the quest: the first omen, as Saltmarsh's
  mountain had (13.1). It stops once he's free.
- **Handing in:** dock at Frostharbor after freeing him. The Old Salt pays
  **250 gold**, and the hunters give you the keepsake (see *The reward*).
  Freeing him without the quest offers the quest at Frostharbor already
  *ready*, the way the map-fragment variant does.

### The island

**Built in 20.2** (*Phase 20.2* in
[below](#phase-202-the-yetis-island-shipped), with
the level as designed and what it settled): Lark Rest, renamed for now
Whaler's Fell, 1.3 km from Frostharbor; the beach with the wreck, the climb
by ledges, a ladder, ice and a gust, the plateau, and the flower on its rim.

**Seen from the sea:** before, nothing on the island but the wreck. After,
a big white figure on the plateau's rim, sometimes waving, now and then
throwing a snowball at nothing.

### Untying him

- **A knot** is at the foot of each stake. Stand by it and the prompt is
  *"Untie"*. Press it once (no holding: easier on a phone) and you kneel and
  work the knot for **1.8 s** (20.1: at 1.2 s a knot fits between two throws,
  and one who never looks got through 8 times in 10). Move, jump or get hit and it stops; the knot
  keeps what you'd done, so going back finishes it.
- **Untied,** the rope whips back across the snow to him and lies slack.
  Slack ropes are nothing to hop over.
- **The ropes are the platforming.** Running round inside the stakes you
  cross every taut rope at about half a metre: a hop each time, the
  rhythm of the arena. Running round outside the stakes there's nothing to
  hop, but it's longer and in the open. The fewer ropes left, the clearer the
  inner ring.
- **Order:** any. Each knot untied makes him angrier (*How he throws*).

### How he throws

He throws only at you, from where he sits, and he always shows you first.

- **Wind-up:** he scoops snow and lifts his arm, about **0.7 s**. A shadow
  ring appears on the snow where it will land, as the jump shadow does
  (`ground-shadow.js`), and grows as it falls.
- **Flight:** a high lob of **about 1 s**. The splash is **1.2 m** across.
  At 7 m/s, reacting 0.35 s late, you can be over 4 m away by then.
- **Cover:** the three rocks stop a snowball. Hide behind one for more than
  about 3 s and his next is a high lob over it.
- **Getting angrier,** by knots left:

| Knots left | He throws | About |
| --- | --- | --- |
| 6–5 | One snowball at where you are | Every 2.2 s |
| 4–3 | At where you'll be, if you keep running that way; now and then two | Every 1.8 s |
| 2–1 | A fan of three; and a great snowball rolled along the ground at you, which you jump or step aside from | Every 1.5 s; a roller every 6 s |

- **Kneeling is the risk.** He doesn't save throws for a kneeling explorer,
  but 1.8 s is longer than his gap at the end. The way to do it is to read
  his rhythm: untie just after a throw lands.
- **Always a way out** (the eruption's volleys, 13.1, set the pattern): no
  two snowballs land within 0.5 s of each other in the same place, a fan
  always leaves a gap a runner can reach, and nothing he throws can be
  dodged only by a jump off the plateau.
- **A hit:** a cartoon splat, a knock-back (`ctl.knock`, with `reel`) that
  never sends you over the rim, into a stake or down onto the path:
  the bank round the rim and `clearGround` see to that, as for crabs. One
  mitten goes from the three in the corner. Hits don't come back within a
  try.
- **Knocked out:** the third hit sits you down with stars round your head,
  he roars, the screen fades, and you come round by the lantern with three
  mittens and six knots. He's still angry: he throws as soon as you're back
  in the ring (about 3 m in from the lantern), not before.
- **A gentler second go:** after two knock-outs in one visit his wind-up
  and flight are 15% slower, quietly. After four, the knots you've untied
  stay untied. Nobody should be stuck here.

### Freed

The last rope whips back and the net slides off. He stands: three metres of
him, the camera pulling back to fit him in. He looks at you, picks up one
more snowball, and drops it gently on your head (no mitten). He laughs, a
great huff, shakes the snow off like a dog, and lopes to the rim of the
plateau. He wails once more, long and loud, and from somewhere far across
the ice another answers. Then he sits down on the rim and watches the sea.

- On later landings he's there, friendly: he waves, and a snowball now and
  then sails past you and splashes, nowhere near (*Later, maybe* below).
- The music at sea round the island loses its wail.

### The reward

- **250 gold** from the Old Salt at Frostharbor.
- **A keepsake** from the hunters, with a card: the **Yeti flag**
  (`flag:footprint`), a great white footprint on blue. No stat, as ever.
- **A Sightings card** with a picture: him on the plateau's rim.
- **Grandma's line** (15.1), on the next visit home: the news key `yeti`.
- **On the chart:** a small footprint on the island once he's free.

### The camera and controls

- **The arena camera:** once you're on the plateau the camera keeps you and
  him both in shot: behind and above you, turned a little towards him, so
  you always see the wind-up. On a phone held upright it pulls further
  back. It is the platform camera with a second subject, not a lock-on:
  the stick still moves you as it does everywhere.
- **Controls** are the same as everywhere ashore: move, run, jump, and the
  action button for *"Untie"*. Nothing new to learn.
- **The mittens** (three, top left) only show on the plateau.

### Saves

`state.yeti = { stage, tries, best }`:
- `stage`: `none` → `heard` (the quest taken) → `freed` → `told` (handed
  in at Frostharbor);
- `tries`: knock-outs this visit (for the gentler second go; reset on
  leaving the island, so not saved);
- `best`: the fewest hits taken in a try that freed him (for the card).

Added in `freshState()`, defaulted in `migrate()` (old saves: `none`),
copied in `continueGame()` and written at ports, as usual. The quest
entry itself lives with the reports.

**Built in 20.2** (`blankYeti`, `normalizeYeti` in `ashore/yeti-rules.js`):
`tries` is in the state but never written (a save always loads with 0), and
`best` is kept only once he is freed. Nothing reads it yet.

### Modules

```
src/
  yeti.js                 the game's side at sea: the rumour, the wail at sea,
                          the hand-in, the card, Grandma's news key
  yeti-text.js            every line: the board, the hunters, the card, the
                          prompts, the knock-out, the freeing (pure)
  sea-yeti.js             the wail's bearing and fade, him on the rim at sea
  ashore/yeti-layout.js   the level: beach, wreck, climb, plateau, stakes,
                          ropes, rocks, lantern, flower (pure)
  ashore/yeti-rules.js    the fight: knots, aim, throws by stage, the gap in a
                          fan, hits, knock-out, the gentler go (pure)
  ashore/yeti-pilot.js    yetiPilot, the test runner (pure; 20.1)
  ashore/yeti.js          builds the level
  ashore/yeti-art.js      the Yeti, the net and ropes, stakes, snowballs, the
                          splash, the wreck
  ashore/yeti-play.js     the prompt, untying, the mittens, the knock-out fade,
                          the freeing, the record
  explorer-yeti.js        kneeling at a knot, the splat, dazed with stars
  config.js               YETI (the island, the numbers above)
```

`yeti-text.js`, `ashore/yeti-layout.js`, `ashore/yeti-rules.js` and
`ashore/yeti-pilot.js` join the list of pure modules. The level is picked by name in `ashore.js`, beside
Tumbledown Key's (`SECRET_LEVELS`, though it is no secret: that map is
for any level picked by name). It goes in the `ladders` check's list, and
gets no race.

### Checks and tools

A `yeti` group in `tools/check.mjs`:
- **the island in the game's own world:** cold, the size and distance this
  plan says, renamed with no dice, nothing else in the world moved
  (`tools/world-baseline.json`), not a port, a landmark, a refit fitting's
  island or a flower that clashes;
- **the climb:** the level within `ASHORE.design`, and the test climber from
  the beach to the plateau's lantern and to the flower;
- **every throw has a way out:** from every spot on the plateau, a runner
  reacting 0.35 s late can leave a splash in time; every fan leaves a gap
  reachable in time; every roller can be jumped or stepped round; none needs
  leaving the plateau;
- **a hit is safe:** a knock from any throw, anywhere on the plateau, never
  lands you over the rim, on a stake, in a rock or on the path;
- **the test runner** (`yetiPilot`, reacting 0.35 s late, untying just after
  a throw lands) frees him with at most two hits, at 30, 60 and 144 frames a
  second; one standing still is knocked out; one untying knots as fast as
  it can without looking is knocked out at least nine times in ten;
- **the ropes:** every taut rope can be hopped where the inner ring crosses
  it (over `stepUp`, under `design.jumpUp`), and the outer ring has nothing
  to hop;
- **saves:** an old save loads with `stage: 'none'`; `freed` survives a wreck
  and a reload; the quest is never stale;
- every line in `yeti-text.js` is used and every key it asks for exists; the
  flag is in the Tailor's list; the card has a picture; Grandma has a line.

`music` covers the new cue like any other.

**Debug:** `tidewake.debug.yeti(at?)`: ashore on the island, at `'beach'`,
`'plateau'` (by the lantern, him angry) or with `knots: n` already untied;
`debug.yeti('freed')` skips to after. **Gallery:** a `yeti` subject (him
sitting tangled, winding up, throwing, standing, waving; the net and ropes
taut and slack; a snowball, its shadow and its splash) and a sheet of it
under each light.

### Phase 20 in smaller PRs

Five PRs, all shipped. The first two, the fight on paper and the island, have
sections of their own below (*Phase 20.1* and *Phase 20.2*, with their pieces
and what they settled); the next two were built at once, each tried on the
debug island before the real one was wired up; the last put them together.

| PR | Branch | What it adds | Depends on | Model, effort |
| --- | --- | --- | --- | --- |
| 20.1 | `feature/yeti-rules` | **Shipped** ([#148](https://github.com/James-Thibaudeau/tidewake/pull/148)). The fight's rules, the plateau's layout, the test runner and the `yeti` check. Nothing in the game changes | — | Opus 5.5, high |
| 20.2 | `feature/yeti-level` | **Shipped** ([#158](https://github.com/James-Thibaudeau/tidewake/pull/158)). The island: its place in the world, the climb, the plateau built and drawn plainly; playable from `debug.yeti()` with plain boxes for him and the snowballs | 20.1 | Fable 5.2, high |
| 20.3 | `feature/yeti-art` | **Shipped** ([#184](https://github.com/James-Thibaudeau/tidewake/pull/184)). The Yeti, the net and ropes, snowballs and splashes, the explorer's poses, the gallery subject | 20.1 | Fable 5.2, high |
| 20.4 | `feature/yeti-sound` | **Shipped** ([#182](https://github.com/James-Thibaudeau/tidewake/pull/182)). The `yeti` cue and its two stings, the wail (near and far), snowball sounds; measured in the jukebox | — | Fable 5.2, high |
| 20.5 | `feature/yeti` | **Shipped** ([#188](https://github.com/James-Thibaudeau/tidewake/pull/188)). Together: the rumour, the wail at sea, the arena camera, the mittens, the freeing, the reward, the save, feel on a phone, the docs | 20.2, 20.3, 20.4; the text approved | Fable 5.2, high |

The pieces of each, in the order to do them. The model is the one to give
the piece to if it is handed out by itself; a PR done in one session uses
the model in the table above.

**Before any of it: the words** (to approve first, as the eruption's were)

| # | Piece | Model, effort |
| --- | --- | --- |
| 1 | `docs/yeti-text.md`: the Old Salt's rumour, the hunters, the prompts, the knock-out, the freeing, the card, the keepsake's card, Grandma's line. About 25 lines | Fable 5.2, high |

**20.2, the island:** shipped (*Phase 20.2* in
[below](#phase-202-the-yetis-island-shipped)).

**20.3, the look** (gallery work; read every cell of its sheet)

| # | Piece | Model, effort |
| --- | --- | --- |
| 1 | The Yeti in the props style: shaggy, white, a blue-grey face, big hands and feet; sitting tangled, scooping, throwing, rolling, standing, waving, loping. Funny, never scary | Fable 5.2, high |
| 2 | The net and the six ropes: taut with a little sag, whipping back slack; the stakes and knots | Fable 5.2, high |
| 3 | Snowballs, their shadow ring, the splash, the great roller, snow on the screen after a hit | Fable 5.2, medium |
| 4 | The explorer's poses in `explorer-yeti.js`: kneeling at a knot, the splat, dazed with stars, the snowball on the head | Fable 5.2, high |
| 5 | The gallery's `yeti` subject and sheet | Sonnet 5.5, medium |

**20.4, the sound** (small; nobody will have heard it)

| # | Piece | Model, effort |
| --- | --- | --- |
| 1 | The wail: one voice, mournful far off, raw near, and the happy call at the end with its answer | Fable 5.2, high |
| 2 | The `yeti` cue in `music/themes.js`: a scampering cold tune, a layer more as knots come off; the stings (freed; knocked out) | Fable 5.2, high |
| 3 | The whoosh, the splat, the rope's whip, his roar and huff | Fable 5.2, medium |
| 4 | `jukebox.measure()`, the `music` check, the note in the PR that nobody has listened | Sonnet 5.5, medium |

**20.5, together** (the one a person has to play)

| # | Piece | Model, effort |
| --- | --- | --- |
| 1 | **Done in 20.2.** `state.yeti`: `freshState`, `migrate`, `continueGame`, ports; the save lines of the check (`normalizeYeti` in `yeti-rules.js`; nothing reads it yet) | Sonnet 5.5, medium |
| 2 | `yeti.js` and `sea-yeti.js`: the rumour on Frostharbor's board, the search circle, the wail at sea, the hand-in, the figure on the rim | Opus 5.5, high |
| 3 | `ashore/yeti-play.js`: the prompt, untying, the mittens, the knock-out fade, the gentler go, the freeing scene, the record | Opus 5.5, high |
| 4 | `camera.js`: the arena camera, with no cut on reaching the plateau, and at phone sizes | Fable 5.2, high |
| 5 | The flag, its card, the Sightings card, Grandma's line, the chart's footprint (`cosmetics.js`, `ui/landmarks.js`, `home-text.js`); his two honours switched on, if 21.1 is in (*Waiting* in Phase 21) | Sonnet 5.5, medium |
| 6 | Feel, in the browser at desktop and phone sizes: how fair the throws feel, the hop over the ropes, how long a try takes | Fable 5.2, high |
| 7 | The `browser-test` skill's recipe for the island | Sonnet 5.5, medium |
| 8 | Docs: `STATUS.md`, `CLAUDE.md`'s lines, `README.md`'s file list, this section moved to `shipped-plans.md` | Sonnet 5.5, medium |

- 20.2, 20.3 and 20.4 touch different files, except `tools/check.mjs` (each
  adds to its own lines) and `config.js` (`YETI`: 20.1 owns it).
- 20.4 needs nothing from 20.1 and can start at once.

**Later, maybe:** once he's free, a snowball fight for fun on later
landings (you throw too, he laughs when hit; first to five), and a card for
winning. Not needed for the phase to be done.

**Done when:** Frostharbor's board has the rumour once the ice spikes are
fitted; the wail can be heard and followed at sea; the climb is walked to
the plateau by the test climber; every throw has a way out and every hit is
safe; three hits is a knock-out that costs nothing but the try; the test
runner frees him at every frame rate; he's free, stays free and waves from
the rim; the flag and the gold are paid at Frostharbor; old saves load; and
a person has played it on a phone.

**As built (20.5):** the arena camera keeps him as a second subject rather than
locking on (`level.arena`, eased in over a second; on a phone held upright from
higher up and leaning further towards him, so he stays clear of the cards at the
top); he waves and throws from anywhere on the plateau, not within a set distance;
Ollie hears of him too (a pen pal topic, not in the approved words). Nobody has
played it as a person, nor on a real phone.

---

## Phase 20.1: the Yeti's fight on paper (shipped)

The first step of Phase 20, in which nothing in the game changes. The rest
of the phase (the island and its climb, the Yeti's look, the wail and the
score, putting it together) is [Phase 20](#phase-20-the-wailing-in-the-north-shipped) above, with
the fight's design (*Untying him*, *How he throws*). STATUS.md's 20.1 entry
has what was built and what it showed.

What it settled, against the plan:
- **Untying takes 1.8 s, not 1.2.** At 1.2 a knot fitted between two
  throws, and a runner who never looked was knocked out only 2 times in 10.
- **The plateau stayed 32 m and the fan three:** a fan's snowballs land
  2.6 m apart, leaving 0.9 m between splashes for a runner's middle, so
  neither had to change.
- **The lantern is a safe place to stand:** he throws only at someone more
  than 3 m from it.
- **Rollers** take every fourth throw at 2–1 knots, only at someone 7 m off
  or more, roll over the ropes and break on a rock, a stake or the bank.
- **A knock-back** goes away from the splash, turned until it lands on flat
  snow and crosses no taut rope; taut ropes are thin walls in
  `level.movers`, never less than 0.12 m over a step.

The pieces, as planned:

| # | Piece | Model, effort |
| --- | --- | --- |
| 1 | `YETI` in `config.js`: the numbers in this section, first values | Sonnet 5.5, medium |
| 2 | `yeti-layout.js`: the plateau (rim bank, stakes, ropes as lines with heights, rocks, lantern); the climb left as a stub | Opus 5.5, high |
| 3 | `yeti-rules.js`: knots and untying, the stages, aiming (where you are, where you'll be, over cover), fans with a gap, rollers, hits and the knock-out, the gentler go | Opus 5.5, high |
| 4 | `yetiPilot`: the test runner on the real controller, reacting late, hopping ropes, reading the rhythm | Opus 5.5, high |
| 5 | The `yeti` check: a way out of every throw, safe knocks, the pilot at three frame rates, the stander and the masher, the ropes' heights | Opus 5.5, high |

---

## Phase 20.2: the Yeti's island (shipped)

Built as one PR, `feature/yeti-level`, with piece 1 of 20.5 (the save's
record). STATUS.md's 20.2 entry has what was built and what the checks
showed. The island has no rumour, wail, art, sound or story yet: it is
reached only by `tidewake.debug.yeti()`.

What it settled, against the plan:
- **The island is Lark Rest**, 69 m round, 1.3 km from Frostharbor and
  2.6 km from any other level of its own. Of the cold islands within
  2.5 km of Frostharbor, Saltire Cay is too small (58 m, a bar) and the rest
  too far or by Archway Isle. It is renamed Whaler's Fell (`SECRET_ISLANDS.yeti`)
  until the phase's words are approved, with no dice: nothing else in the
  world moves.
- **The level is the island turned half round** (`YETI.at`: the plateau at
  the head of its teardrop, 24 m in, the beach at its tail), so the
  plateau and every number of 20.1 stay exactly as they were.
- **The climb takes about 21 s for the test climber** (who runs the long
  stretches; about 30 s at a walk): four snow ledges from the beach to a
  lower shelf at 12 m, a 7.5 m iron ladder up a rock face to a shelf at
  19.5 m with a lantern at its head, a patch of ice, and three rocks up to
  the rim at 24 m across a gust. Seven hops, 0.9 m up and 0.8 m across at
  most.
- **Banks of snow line the path onto the plateau**, as colliders: without
  them a jumping runner could creep up its steep sides.
- **Nowhere up but the way:** a run-and-jump at each of the three cliffs
  from 64 bearings (174 runs) gets nobody up a shelf except by the ledges,
  the ladder and the rocks.
- **Lark Rest leaves `RELEVELED`**: a level of its own is at 0, so an old
  record keeps visited and its chest, and its coins start fresh.

### The level as designed

A small cold island (radius 60–90 m), within about 1.5 km of Frostharbor and
2 km of nothing that already has a level of its own. Its level, built by
hand in `ashore/yeti-layout.js`:

1. **The beach**, with the whaler's wreck on its side in the shallows (the
   ropes' source, so the story reads from the landing), and grandfather's
   rowboat beside it.
2. **The climb** (about 35 s at a walk, easy tier). Up from the beach in
   three short goes: a path of snow-covered ledges; a ladder (17.1) up a
   rock face with a lantern at its top; a patch of ice to cross and a gust
   or two at the rim. On the way up you find what came loose: a torn net on
   a rock, a crate, the whaler's bell. The wail is louder with every turn.
   The climb is held to the same limits (`ASHORE.design`) as any level.
3. **The plateau**, about 32 m across, nearly flat, with a low bank of snow
   all round its rim. A lantern where the path comes up is the checkpoint.
   In the middle the Yeti sits in the net, six ropes running out from his
   harness to six stakes round the plateau.

```
            stake
       .  -  o  -  .          o  stakes, 11 m from the middle, 60° apart
    o'      /|       'o       ─  taut ropes: from his shoulders (1.4 m up)
   /  ▲   /  |   \    ▲ \        down to the knot (0.3 m up); at 9 m out
  |    \ /   |    \  /   |       they're about 0.5 m off the snow: a hop
  |  -- (Y) -------      |    ▲  three rocks for cover, 2 m tall
  |    / \   |    / \    |    L  the lantern where the path comes up
   \  /   \  |   /   \  /
    o'  ▲   \|  /     'o
       ' -  o  - L
```

**A flower:** the cold biome's, on the bank at the plateau's rim, off the
way up (`flower` in the layout, as landmarks do).

### Pieces

| # | Piece | Model, effort |
| --- | --- | --- |
| 1 | Choosing the island in the real world (a cold one near Frostharbor, by this plan's rules), `YETI.was` and the rename in `world.js` | Opus 5.5, medium |
| 2 | The climb in `yeti-layout.js`: the ledges, the ladder, the ice and gusts, the wreck on the beach, what came loose on the way up, the flower | Fable 5.2, high |
| 3 | `ashore/yeti.js`: building it, the ground and rocks in the cold kit, picked by name in `ashore.js`; plain shapes for him and the snowballs | Fable 5.2, medium |
| 4 | The climber's lines in the `yeti` check; the island in the `ladders` and `flowers` lists | Sonnet 5.5, medium |
| 5 | `debug.yeti(at?)` | Sonnet 5.5, medium |

---

## The sea's foam (shipped)

Built as one PR, `fix/sea-foam`. STATUS.md's entry has what was built and
what the game and the gallery showed. The design as it was written follows;
what it settled, against that plan:

- **A cap's lot is drawn by the wave, not by a clock.** The plan had each
  cell draw lots on a clock of its own and break if a crest happened to be
  passing. Built that way a cap could start on the back of a wave. Instead
  the cells lie along the two longest waves (`CAP_WAVES`), and a cell draws
  its lot each time a crest of its wave passes the spot where its cap is
  born, so every cap starts on a crest. The count of crests comes from the
  waves' own phase and a count of whole turns (`uWaveTurn`, wrapping every
  1,024 crests, where no lot changes), so there is no `uFoamClock`. A cap is
  born only if the whole sea stood high there at that moment (`waveAgo`: the
  waves as they were), and one that only just made it breaks small.
- **Cells are 26 m along the wave and 13 m across**, rows staggered, and a
  cap is 3 to 7 m across in a light wind, 1.6 times that in a gale (the
  plan: 1.5 to 4 m). Smaller ones were specks from the helm, and still
  looked small against the waves when it was first played. The lace a cap
  leaves fades in 1.5 to 3 s.
- **Crests break along their length in a strong wind**, which the plan
  didn't have. Played, caps alone looked little on a wave that crosses the
  whole screen: "in the storm it should be cresting on the whole wave kind
  of like the rogue wave". From a sea state of 0.4 up (`foamBreak`), where
  the sea stands higher than a share of its height (1.7 falling to 0.6 in
  a gale) and a crest of the long waves (55 m and longer, `crestFall`) is
  passing, a ragged white band lies astride the crest, wider where the sea
  is higher, and leaves lace on the wave's back. A height threshold alone
  gave white slabs on the tops; following every wave's rise and fall gave a
  hair-thin line in a breeze, because the short waves set the pace. The
  long waves alone give a band a few metres wide in any sea.
- **The frame is an axis, not a direction.** Lace stretched along the wind
  looks the same with the wind reversed, so the frame follows the wind's
  line (half a turn is no turn), with a lag of 30 s and never faster than
  0.004 rad/s: 2.6 m/s at 640 m from the camera.
- **Three offsets, not one.** The lace's drift and the gusts' (four times
  as fast) are kept in the frame; the caps' cells slip with the wind along
  the world's axes (`uFoamSlip`), because they lie along the waves and never
  turn. `uFoamWind` carries the wind and its strength eased over 8 s, so the
  amount of foam doesn't step when the weather does.
- **The lace is patchy.** Lace all over the shallows read as scratches.
  It now lies in patches (more of them in more wind), reaching a twelfth of
  the way out over the shelf in a calm and all of it from a fresh breeze
  up. The open sea has lace only from near a gale up.
- **Home waters** have 0.4 of the caps and less of the shelf's lace, so the
  sand still shows. Rain flattens a breeze's caps and not a gale's: a
  storm's rain had left it hardly more caps than a fresh breeze.
- **The surf** is 2.2 times as wide as the old band; its white line stands
  while the wave at that point of the coast is rising (the waves now and
  0.9 s ago), and its width follows the same eased wind.
- **Low quality** draws one layer of caps and skips the test of the sea's
  height when the cap was born.
- **`debug.weather` settles the foam at once** (a test tool: the foam's
  frame may jump on that frame). `debug.wind` never does.

The numbers are `SEA_FOAM` in `config.js`. By the weather, as built: caps
on about 7% of the crests that pass a cell in clear weather, 23% in rain,
47% in a fresh breeze, 90% in a storm, none in fog; crests breaking along
their length from rain and a fresh breeze up. The foam drifts at
0.7 m/s in fog, 1.0 in clear weather, 1.4 in a fresh breeze and 1.7 in a
storm.

From a playtest (2026-12-06): **the foam still doesn't look right.** Three
things:
- **It is always there.** The same lace covers the open ocean as covers the
  water by a beach, in any weather. Foam is something waves do when they
  break, so there should be a lot where they break (on a shore, in the
  shallows) and little in deep water.
- **Deep water has no whitecaps.** Out at sea a fresh wind should put small
  white caps on the crests of the waves, which come and go. Today the lace
  only thickens a little on the highest crests.
- **It moves at odd speeds.** Sometimes it races across the sea, and it
  doesn't seem to go with the wind.

### Why it looks like that

What the foam block of the ocean shader (`ocean.js`, from `// ---- foam`)
does today:

- **Lace everywhere.** The foam is a noise pattern laid over the whole sea
  (`vein`, `body`, `rag`), shown wherever it passes a threshold that only
  wind, wave height and rough water move (`A`, never below 0.05). How far
  the water is from a shore (`off`, from the shore map) changes its colour
  but not its foam.
- **Caps are an afterthought.** `cap` adds a fifth to the lace's field on
  the highest crests (`cap * 0.2`): it thickens lace already there, and
  makes no cap where there is none.
- **The racing is the wind turning.** The pattern is drawn in wind space:
  `ws = (dot(p, wd), dot(p, wp))`, with `p` the world position, up to 7 km
  from the middle of the world. When the wind turns, the whole pattern
  turns round the world's middle, not round you: a point `r` metres out
  moves at `r` times the wind's turn. After a change of weather
  (`weather.js`, `windDrift`) the wind turns at up to about 0.04 radians a
  second, so 3 km out the foam sweeps sideways at over 100 m/s, and near
  the middle of the world it barely moves. That is the "sometimes". The
  gust bands (`gq`) and the caps' noise (`wd * uTime * 0.12`) do the same.
- **The drift ignores the wind.** `ws.x -= uTime * 0.8`: 0.8 m/s
  downwind in a calm and in a storm alike.
- **A jump once an hour.** The waves' clock wraps at 3600 s (`waves.js`),
  and the foam reads the same clock for its drift, so once an hour the whole
  pattern jumps almost 3 km.
- **The surf keeps its own time.** The foam round an island (`foamFrag` in
  `world.js`) wobbles and pulses on fixed sines of time (`uTime * 1.7`,
  `uTime * 0.3`), not with the waves that reach it.

### What it should be

Foam is where water breaks, and it stays in the water once it is made.
So there are three places for it, and what moves it is the wind:

1. **The surf** (the shore band, `off` near 0): the most foam on the sea.
   A white line breaks along the coast as each crest arrives, runs up,
   and drains back as lace. Wider and whiter in a storm, a thin lacy edge
   on a calm day. It never goes away.
2. **The shallows** (out to the shelf's edge): patches of lace left by
   the surf, drifting downwind and thinning with distance from the shore,
   gone by the shelf's edge. More in wind, little in a calm.
3. **Open water:** blue, no lace. What white there is comes from
   **whitecaps** (below), and the short streaks they leave. Only in a
   gale, or in rough water, do the old streaks build into long lines of
   foam lying along the wind.

Rough water (the Reach) keeps its character: it breaks under any sky, and
its whitecaps still show from outside it as a pale broken line.
Home waters keep their clear turquoise over the sand, with surf on the
beaches and little else. The rogue wave's breaking top, the rain dimples
and the boat's wake don't change.

**By the weather** (first values, to be judged in the gallery):

| Weather (wind) | Surf | Shallows | Open sea |
| --- | --- | --- | --- |
| Fog (0.55) | A thin lacy edge | A few wisps by the shore | Nothing |
| Clear (0.85) | A line on each crest | Lace near the shore | A cap here and there: one crest in 30 or so |
| Overcast, rain (about 1.0) | As clear | As clear | A few more; rain flattens them |
| Fresh breeze (1.2) | A wider line | Lace out to the shelf | Caps on many crests, each with a short streak |
| Storm (1.45) | Wide, churning | Lace all over the shelf | Caps on most crests; streaks join into lines along the wind |
| Rough water, any sky | As a storm | As a storm | As a storm |

**Far off**, unresolved foam lightens the water by how much there is:
a calm sea stays plain blue to the horizon, a storm goes a streaky grey.
Today it lightens every sea a little.

### Whitecaps

A whitecap is a small breaking crest, and it is the open sea's whole
foam in fair weather, so it has to look right:
- **Where:** on a crest (`hn` high), on its downwind side, as a short
  white crescent lying across the wind, 1.5 to 4 m across. Cel-edged and
  off-white, like the rest of the foam (`foamCol`).
- **When:** the sea is cut into cells a few metres across, and each cell
  draws lots on its own clock. A cell that wins while a crest is passing
  breaks. How often a cell wins is the cap cover in the table above (wind,
  wave height, rough water); below a light wind, never.
- **A life:** bursts white in about 0.3 s, holds about a second, then
  thins to lace and fades over 2 to 4 s. A cap rides its crest while it
  is white (it moves with the wave, as real ones do); the lace it leaves
  stays in the water and drifts with the wind, falling behind as the crest
  goes on. That is what keeps them from looking like a pattern sliding
  over the sea.
- **No grid:** the cells and the crests are read in the bent coordinates
  the colour already uses (`pw`), so caps never line up along the wave
  sines.
- **No flicker:** caps fade out by the size of a pixel (`px`), not just by
  distance, and hand over to the far lightening.

### How it moves

- **With the wind, at the wind's pace.** The foam's drift is an offset the
  game keeps and moves each frame: `drift += windDir * speed(windStrength) * dt`.
  Turning the wind changes which way the foam goes from now on, and never
  moves the foam that is already there. First value: about 1.2 m/s at a
  wind of 1, so a storm's foam drifts about twice a calm's. The gust bands
  use the same kind of offset, at four times the foam's speed.
- **Stretched along the wind, turned slowly.** The lace is stretched along
  the wind, so its frame has to turn. It turns round the camera (rebased
  as the camera moves, so that nothing near you swings) and it follows the
  wind with a lag of about half a minute, at no more than a fraction of a
  degree a second. At the edge of the detailed sea (700 m) that is under
  3 m/s, and near the boat nothing you can see.
- **Its own clock.** Nothing in the foam reads the waves' wrapped clock:
  the drift is the game's own offset, and the caps' lots use a clock
  that wraps only where no cell would change (a whole number of periods).
- **Draped, not sloshing.** The lace still bends over each wave, but the
  slope's push (`n.xz * 5.0` today) is cut to what reads as draped without
  sliding back and forth on every swell.
- **The surf goes with the waves.** The shore band breaks when the wave
  height at that point of the coast rises (the band's shader has the waves,
  `waveUniforms`), and its ragged edge is fixed to the coast, not to a sine
  of time.

### How it's built

| File | What changes |
| --- | --- |
| new `src/sea-foam.js` | Pure: the numbers' rules (how much foam by distance from shore, cap cover by wind, waves and rough water, the drift's speed, the frame's lag) and `FOAM_GLSL`, the foam block written from the same numbers, as `sea-zones.js` writes `SEA_ZONE_GLSL` |
| `src/ocean.js` | The foam block replaced by `FOAM_GLSL`; `uFoamDrift`, `uFoamFrame`, `uFoamClock` and `uGustDrift`; `setWind` takes `dt` and moves them (it keeps `ocean.js` under 600 lines, too) |
| `src/world.js` | The shore band's foam (`foamFrag`) breaking with the waves; how wide by the weather |
| `src/game.js`, `src/gallery/main.js` | Pass `dt` (the gallery: a still frame, its drift fixed) |
| `src/config.js` | `SEA_FOAM`: the drift's speed, the lag, cap size and life, cover by wind |
| `src/debug.js` | `wind(angle, strength)`: set the wind by hand, and `wind('spin')` to turn it fast, to see that nothing races |
| `tools/check.mjs` | A `foam` group (below) |
| `src/gallery/sheets.js` | A `foam` sheet |

`sea-foam.js` joins the list of pure modules.

### Checks and tools

A `foam` group in `tools/check.mjs`, run on `sea-foam.js`'s own functions:
- **nothing races:** with the wind turned 90° in ten seconds, and with it
  wandering as `weather.js` makes it for an hour, no foam within 700 m of
  the camera moves faster than the drift plus 3 m/s, anywhere in the world
  (the middle and 6 km out alike);
- **the drift follows the wind:** faster in a stronger wind, always
  downwind, slower than the gusts;
- **no jumps:** the foam's place doesn't change across the waves' clock
  wrapping, nor when the caps' clock wraps;
- **foam where it breaks:** the shallows' lace is none past the shelf's
  edge; there are no caps below a light wind; caps grow with the wind;
  rough water has a storm's caps under a clear sky;
- the GLSL's numbers are the JS's (as `seazones` checks the zones).

**Gallery:** a `foam` sheet: the surf, the shallows, the shelf's edge
and the open sea, in fog, clear, breezy and storm, from the helm and from
above; and rough water from inside and outside. The `sea` and
`sea-features` sheets taken before and after. Motion can't be judged from
a still: in the game, `debug.wind('spin')` far out (4 km or more from the
middle) and close in, at desktop and phone sizes, watching the foam.

### Pieces

One PR, `fix/sea-foam`.

| # | Piece | Model, effort |
| --- | --- | --- |
| 1 | The drift and the frame: the game's offsets, `setWind(…, dt)`, nothing on the wrapped clock; `debug.wind`; the check's "nothing races" and "no jumps" lines. Fixes the racing on its own, with today's look | Opus 5.5, high |
| 2 | Foam by depth: the lace by distance from shore, the far lightening by cover | Fable 5.2, high |
| 3 | Whitecaps: the cells, the crescent, the life, the streak left behind | Fable 5.2, high |
| 4 | The surf breaking with the waves | Fable 5.2, medium |
| 5 | `SEA_FOAM` and the weather table tuned in the gallery; the sheet | Fable 5.2, high |
| 6 | Docs: `STATUS.md`, this section moved to `shipped-plans.md` | Sonnet 5.5, medium |

- Piece 1 is a fix by itself and can ship first if the rest runs long.
- Nothing saved changes.

**Done when:** sailing out from a beach, the foam thins from surf to lace
to plain blue water; on a breezy day the open sea has small whitecaps
that come and go on the crests; a storm's sea is streaked white; the
foam drifts the way the wind blows, faster in a stronger wind, and
nothing on the sea races when the wind turns, anywhere in the world;
and the gallery's `foam` sheet has been read cell by cell.

---

## Phase 21: Honours (shipped)

Built as five PRs, 21.1 to 21.5 (`feature/honours-rules`, `feature/honours-play`,
`feature/honours-page`, `feature/honours`, `feature/honours-stamps`). STATUS.md's
entries have what each settled. The four honours that waited for Phases 19 and
20 came with 19.5 and 20.5; the ideas for later are under *Left over from
shipped phases* in [feature-plan.md](feature-plan.md). The design as it
was written follows; where the build differs:

- **The tab's dot** is on the Honours tab and on the journal button, from
  `state.honours.fresh`. Opening the page empties `fresh`; one earned while
  the page is open redraws it where you were. Opening the journal looks the
  record over first (`game.honours.check()`).
- **The world's facts** are made once by the game (`game.honours.facts`, kept
  as `W`); the page reads those.
- **In port** an honour is a toast, since the banner sits under the port's
  screen.


The game keeps a great many records and shows them in a great many places:
the chart, the journal, the Sightings log, the pressed-flower book, Grandma's
porch, the Tailor's list. Nothing puts them side by side, and nothing says
"you did that" for the things that have no card of their own: charting the
whole sea, opening every chest, bringing five castaways home. This phase adds
**Honours**, the game's achievements: about fifty things worth doing, each
with a name, a line and a stamp, on a page of their own in the journal.

It is a small phase and almost all of it is rules, a save record and a page
of interface, so it is planned to be built by Opus and Sonnet. Fable is asked
for once (the stamps' art, 21.5), and the phase is done without it.

Decisions (open to change):
- **Called Honours**, not achievements: the game already has one (Sable's
  *"Title: Lifeline"* is `honour` in `rival-text.js`), and it is the word a
  harbour would use.
- **Worked out from the save, not counted by a new system**, the way
  Grandma's news is (`NEWS` in `home-news.js`: a key and a `when(d)`). An
  honour is a rule over `game.state`. So an old save has every honour it has
  already earned the day this ships, nothing is missed when it happened
  somewhere the code wasn't listening, and no game system has to learn about
  honours. Only what the save doesn't keep is written down as it happens
  (`noted`, as `home.noted` does for a rogue wave).
- **No stat, as ever.** An honour gates nothing and changes nothing. Three
  rewards at 10, 25 and 40 honours are paints for the ship, and nothing else
  in the game may read the record.
- **Never in the way.** Earning one is a banner (the one a discovery uses)
  and a chime the game already has. No card to dismiss, nothing that stops
  the boat, and none while something is going on (a race, a run, a fight,
  the eruption): it waits.
- **No spoilers.** A story honour shows as a blank stamp until it is earned.
  The ridge walk's is not on the page at all until it is earned, and never
  counts towards a total: nothing in the game may point to it.
- **Once earned, kept.** Spending the gold or losing the ship doesn't take
  one back. They are not lost in a wreck and are saved the moment they are
  earned.
- **No new art for the game, no new music, no new sounds.** Stamps are small
  pictures on the page, one for each group, not one for each honour.
- **A feature brings its honours with it.** After this phase, a PR that adds
  something worth an honour adds the honour (a line in a list, a line of
  text, a line in the check).

### The honours

Fifty-five at first, in six groups, and one that is secret. Four more wait
for Phases 19 and 20. *Reads* is where the answer comes from: a field of the
save that is there today, or **noted** (written down when it happens).
*(hidden)*: a blank stamp until earned. The names and lines here are the
words that ship (`honours-text.js`): change them here before 21.1 starts.

**At sea** (16)

| Id | Name | Earned by | Reads |
| --- | --- | --- | --- |
| `sea:landfall` | Landfall | Chart an island beyond Port Haven | `discovered` |
| `sea:chart25` | Mapmaker | Chart 25 islands | `discovered`, counted |
| `sea:chartAll` | The whole sea | Chart every island there is | `discovered`, the world |
| `sea:ports` | A berth in every port | Tie up at every port | `quests.boards`, and **noted** on `dock` |
| `sea:km100` | Sea legs | Sail 100 km | `stats.distance`, counted |
| `sea:km250` | A fair wind | Sail 250 km | `stats.distance`, counted |
| `sea:km500` | Blue water | Sail 500 km | `stats.distance`, counted |
| `sea:km1000` | Old salt | Sail 1,000 km | `stats.distance`, counted |
| `sea:km2500` | Shellback | Sail 2,500 km | `stats.distance`, counted |
| `sea:km5000` | Salt in the blood | Sail 5,000 km | `stats.distance`, counted |
| `sea:treasures` | X marks them all | Haul up every treasure on the chart | `treasures`, the world |
| `sea:wreck` | Learned the hard way | Lose a ship | `stats.wrecks` |
| `sea:rogue` | Over the top | Meet a rogue wave | `home.noted['first:rogue']` |
| `sea:shipshape` | Shipshape | Every part of the ship at its best | `upgrades` |
| `sea:anchor` | Fit for any shore | The anchor's last refit | `upgrades.anchor` |
| `sea:storm` | Any port in a storm | Tie up while a storm is blowing | **noted** on `dock` |

**The story** (9, all hidden)

| Id | Name | Earned by | Reads |
| --- | --- | --- | --- |
| `story:anchor` | His anchor | Fit grandfather's anchor | `story.flags.anchor` |
| `story:journals` | Seven journals | Find all seven | `story.journals` |
| `story:letters` | The letters | Open the chest in his cabin | `story.flags.letters` |
| `story:eruption` | Everybody off | Bring the last boat out of Saltmarsh | `eruption.stage` |
| `story:town` | A bell for New Saltmarsh | Do all five of the refugees' jobs | `eruption.quests` |
| `story:raised` | Off the rock | Raise his ship | `restore.stage` |
| `story:launched` | Down the ways | Launch her | `restore.stage` |
| `story:crew` | All hands | Find all six of his old crew | `home.crew` |
| `story:porch` | Told her everything | Grandma has heard it all | `wardrobe` (her shawl) |

**Captain Sable** (4)

| Id | Name | Earned by | Reads |
| --- | --- | --- | --- |
| `sable:met` | A red sail | Meet the Redwing | `rival.flags.met` |
| `sable:win` | Pipped | Beat Sable once | `rival.wins` |
| `sable:wins` | Five to the good | Beat Sable five times | `rival.wins`, counted |
| `sable:lifeline` | Lifeline *(hidden)* | Go into the Deep after a rival | `rival.flags.title` |

**Ashore** (10, and the secret one)

| Id | Name | Earned by | Reads |
| --- | --- | --- | --- |
| `ashore:first` | Boots on the sand | Go ashore on an island | `ashore[id].visited` |
| `ashore:chests10` | Ten lids lifted | Open ten islands' chests | `ashore[id].chest`, counted |
| `ashore:chestsAll` | Every last chest | Open the chest on every island that has one | `ashore[id].chest`, the world |
| `ashore:biomes` | All weathers underfoot | A chest from each kind of island | `ashore[id].chest`, the world |
| `ashore:landmarks` | Five summits | The top of all five landmarks | `wardrobe` (their five hats) |
| `ashore:flowers10` | Pressed | Ten pages in the book | `home.flowers.pressed`, counted |
| `ashore:flowersAll` | The whole book | A page from every kind of island | `home.noted['flowers:all']` |
| `ashore:night` | By lantern light | Open an island's chest at night | **noted** when a chest opens |
| `ashore:idol` | Tumbledown's idol *(hidden)* | Out of the gate ahead of the stone | `ashore[id].run.done` |
| `ashore:idolAll` | And every coin *(hidden)* | The idol and every coin in one run | `ashore[id].run.all` |
| `ridge` | Above the clouds *(secret)* | Tell of the walk | `quests.reports.ridge` |

**The living sea** (8)

| Id | Name | Earned by | Reads |
| --- | --- | --- | --- |
| `life:first` | Something out there | Your first sighting | `sightings.seen` |
| `life:log` | The full log | See every kind in the log | `sightings.seen`, `LOG` |
| `life:whales` | Friend of whales | Five whales | `sightings.seen.whale.n`, counted |
| `life:ghost` | Third time, no fright | The ghost ship three times | `sightings.seen.ghostShip.n`, counted |
| `life:aurora` | Lights in the north | The northern lights | `sightings.seen.aurora` |
| `life:rescue` | Five brought home | Carry five castaways to their ports | `sightings.rescue.saved`, counted |
| `life:penpal` | Pen and paper *(hidden)* | Meet the one who wrote back | `sightings.penpal.stage` |
| `life:reports` | Word gets round | Tell eight ports what you saw | `quests.reports`, counted |

**In port** (8)

| Id | Name | Earned by | Reads |
| --- | --- | --- | --- |
| `port:jobs10` | Odd jobs | Hand in ten jobs from the boards | `stats.quests`, counted |
| `port:jobs50` | Dependable | Hand in fifty | `stats.quests`, counted |
| `port:purse` | A full purse | 10,000 gold banked at once | `banked` |
| `port:wardrobe` | Dressed for it | Own twenty things to wear | `wardrobe`, counted |
| `port:paint` | A fresh coat | Buy something at the paint yard | `paints` |
| `port:cheer` | A cheer from the quay | Fire a rocket a port can see | `fireworks.cheered` |
| `port:cheerAll` | Every harbour lit | A cheer from every port | `fireworks.cheered`, the world |
| `port:finale` | The grand finale | Set one off | `home.noted['first:finale']` |

**Waiting** (written in 21.1 with `waits`, so they are not shown, counted or
checked for a way to earn them until their phase is in):

| Id | Name | Earned by | Waits for |
| --- | --- | --- | --- |
| `frost:avalanche` | Out between the horns | Outrun the avalanche | 19.5 (`ashore[id].run.done`) |
| `frost:all` | Powder and gold | Every coin in one run | 19.5 (`run.all`) |
| `yeti:freed` | Six knots | Free the Yeti *(hidden)* | 20.5 (`yeti.stage`) |
| `yeti:clean` | Not a snowflake on you | Free him without being hit *(hidden)* | 20.5 (`yeti.best`) |

- **Counted** honours show how far along you are (*"17 of 25"*). The numbers
  are `HONOURS` in `config.js`.
- **Six distances, a ladder:** 100, 250, 500, 1,000, 2,500 and 5,000 km
  (`HONOURS.km`; `stats.distance` is in metres). The one measure there is:
  a long game on day 69 has sailed about 1,000 km, about 15 km a day (a
  day is 12 minutes, and the boat makes about 15 m/s before her sails are
  bettered). So *Sea legs* comes in the first week, *Old salt* is where a
  long game stands today, and the last two are for whoever keeps sailing
  (day 170 or so, and day 350). Each rung's bar runs from the rung before
  it, so the next one never looks nearly done the moment the last is
  earned. *Settled in 21.1:* there was no real save on this machine to read
  (the preview's origins held only a fresh test one), so the rungs rest on
  the figure above, checked against the boat's own numbers: her speed is
  15 m/s × the sails' value (1.3 at first, 2.9 at her best) × the wind,
  so 11 to 21 km in a 12-minute day spent sailing, and about 15 a day once
  port and shore are counted. The rungs stand.
- **"The world"** means a total taken from the game's own world, not a number
  typed in: how many islands, ports, treasures and chests there are, and
  which biome an island is. When Phase 18 or anything else changes the
  world, the honours follow.
- **Chests, not coins:** an island's level can change (`lv`, Phase 18), and
  then its coins start fresh while its chest stays opened. So honours count
  chests and never coins.
- **Ports that move:** *A berth in every port* and *Every harbour lit* count
  ports as first laid out (`world.firstPorts`), so the camp on Saffron Reach
  counts as Saltmarsh and nobody has to have docked there before the
  mountain woke.
- **An old save gets what it can prove.** Two honours are noted from the
  day this ships and start from nothing on an old save: *Any port in a
  storm* and *By lantern light* (an island's record keeps only that its
  chest is open, not when). *Settled in 21.1:* the other three had a record
  already. A port's quest board is drawn the first time you tie up there
  (`ui/port.js` `openPort`), so `quests.boards` says where you have been;
  the game still notes `port:<id>` on `dock` from now on, and a camp's board
  counts as Saltmarsh's. And `stats.quests` counts board jobs handed in
  (`quests.js` `complete`; never an offer turned down, an old shipmate's
  favour or the town's), so the two tallies read it and the record has no
  `tally`.
- **What "every chest" is** (21.1): 99 islands, the landable ones and Old
  Saltmarsh (its chest is there once the mountain has woken), but not
  Saffron Reach (a port by then), the Yeti's island (its level has no chest)
  or the ridge walk (nothing may point to it). The check lays out every
  island's level and holds the list to the chests they really have.

### Earning one

- **When it's looked at:** the game's side listens to the events the game
  already announces (`dock`, `setSail`, `discover`, `haul`, `wreck`,
  `upgrade`, `cosmetic`, `paint`, `outfit`, `pickup`, `sighting`, `rogue`,
  `finale`, `restore`, `flower`, `crew`), and on any of them marks the
  record to be looked over. The look itself (every rule, once) happens at
  most once a frame, and also on stepping back aboard and on opening the
  journal. Fifty rules over a save is nothing; none runs every frame.
- **The banner:** *"Honour: Mapmaker"* with its line under it, by
  `ui.banner`, which already queues. One at a time, and a chime the game
  has.
- **Not now:** nothing shows while the ship is going down, a story card is
  up, or a race with Sable, a boulder run, the Yeti's fight or the
  eruption's trips are on. It is earned and saved at once and the banner
  waits (`canShow`, pure).
- **The journal's tab** gets a dot until the page has been opened.
- **Rewards**, when the count reaches them, by the paint yard's own rule for
  things earned by playing (`earn` in `paints.js`, a new rule that reads the
  count). All three are data, in patterns the yard already draws:

| At | Reward |
| --- | --- |
| 10 | `flag:honours`, a swallow-tailed pennant in blue with a gold band |
| 25 | `cloth:honours`, sail cloth that fades from deep blue at the foot to gold at the head |
| 40 | `paint:gilt`, gold leaf for the hull, the trim or the deck |

  Nothing for all of them but a line on the page (*"Every honour there is.
  For now."*): the last few are long, and no reward should hang on them.
- **An old save** (and any save that loads with honours it has earned but
  not been given, as when a later phase adds some): they are entered
  quietly, with no banners, and the first time you are at the helm one
  banner says how many: *"Honours: 23 already yours"*. Their day is left
  blank (*"before the page was kept"*). Rewards due are given with it.

### The page

A tab in the journal (`J`), after Sightings: **Honours**.

- **The head:** *"23 of 55"*, and what the next reward is and how far off.
- **The list,** group by group, as the Sightings tab is a list: a stamp, the
  name, the line, and on the right the day it was earned, or how far along a
  counted one is (a thin bar and *"17 of 25"*). One column on a phone held
  upright.
- **Earned** is in full colour; **not yet** is pale, with its name and line
  showing, so the page says what there is to do.
- **Hidden** and not yet earned: a blank stamp, *"Not yet"*, no line.
- **Secret** and not yet earned: not there, and not in *"of 55"*.
- **Waiting:** not there.
- **Stamps:** one for each group (an anchor, a book, a red sail, a boot, a
  whale's tail, a lantern), inked like a rubber stamp, a little crooked.
  21.3 ships them plain (the group's first letter in a ring); 21.5 draws
  them.

### How it's built

```
src/
  honours-rules.js   the list (id, group, when, count, hidden, secret, waits,
                     proof), earned and progress, the rewards, what an old
                     save has, when a banner may show (pure)
  honours-text.js    every name and line, the groups, the banner, the page's
                     words (pure)
  honours.js         the game's side (game.honours): the events, what is
                     noted, the look, the queue and the banner, the rewards
  ui/honours.js      the journal's Honours tab (mixed into UI)
  ui/icons.js        HONOUR_ART: the stamps
  config.js          HONOURS (the numbers above)
```

- **An honour** is `{ id, group, when(d, W), count?(d, W), hidden?, secret?,
  waits?, proof(d, W) }`. `d` is a save or `game.state`; `W` is the few
  facts about the world an honour needs (`honourFacts(world)`: counts of
  islands, ports, treasures and chests, each island's biome), made once by
  the game and, in the check, from `realWorld()`. `count` returns `{ n, of }`
  for the bar. `proof` is the smallest change to a fresh save that earns it:
  the check's proof that it can be earned, and what `debug.honour(id)` does.
- **What 21.1 settled for 21.2 to build on.** `look(d, W, day, quiet)`
  enters what is newly earned: loud as you play (the day, and `fresh` for
  the dot; the ids come back for their banners), quiet on the first look
  after a load (day 0, counted in `caught`, no banners), which is how both
  an old save and a new honour are entered. `listed(d, W)` is the page's
  rows; `score(rec)` the count the head and the rewards use (never the
  secret); `nextReward(rec)` the head's next reward. `canShow(ctx)` takes
  `{ mode, card, race, run, fight, trip }`. `honours-rules.js` reads
  `paints.js` (to tell a paint bought from one earned), so the paint yard's
  rule should be handed the count in `ctx`, as `charted` is, rather than
  import the rules back.
- **`honours-rules.js` and `honours-text.js` are pure** and join the list in
  `CLAUDE.md`. `home-news.js` already has the helpers this needs (`seen`,
  `journal`, `walk`, `noted`); share them, don't copy them.
- **`paints.js`** gets the three rewards and one rule in `RULES`.
- **`world.movePort()`** needs nothing: what is noted about ports is keyed
  by `firstPorts`.
- **Nothing else changes.** No game system calls into honours; honours
  listen.

### Saves

`state.honours = { got, noted, fresh, caught }`:
- `got`: `{ [id]: day }`, what has been earned and when (0: before the page
  was kept);
- `noted`: `{ [key]: day }`, what happened that the save keeps nowhere else
  (`storm`, `night`, `port:<n>`, `<n>` the port as first laid out);
- `fresh`: ids earned since the page was last opened (the tab's dot);
- `caught`: how many were entered quietly and not yet told of.

Added in `freshState()`, defaulted in `migrate()` (old saves: empty, and the
first look fills `got`), copied in `continueGame()` and written in
`knowledge()`, with the things that persist the moment they happen.
`blankHonours` and `normalizeHonours` are in `honours-rules.js`.

### Checks and tools

An `honours` group in `tools/check.mjs`:
- every honour has an id of its own, a group, a name and a line, and its
  group a stamp; every line in `honours-text.js` is used;
- **a fresh save has none**; each honour's `proof` earns it; a save with
  everything done in the game's own world earns every one that isn't
  waiting, so no number asks for more than the world holds (25 islands, ten
  chests, a chest from every landable biome, every port);
- counted honours never show more than their total, and one that is earned
  stays earned when its rule stops holding (the gold spent);
- **an old save:** no record gives everything it can prove, no banners, one
  count; a record from before a new honour existed gains it quietly;
- **the secret stays one:** not in the list, the count or the total until
  earned, and no other line of text names it; hidden ones give no name or
  line until earned; waiting ones appear nowhere;
- **the rewards** are real entries in the paint yard's catalogue, each given
  once, at counts the honours can reach;
- **nothing else reads it:** `state.honours` is named only in the honours
  files, the save and `paints.js`'s one rule;
- **ids are for good:** `tools/honours-ids.json` lists every id that has
  shipped, and none may go missing or change;
- saves: an old save loads with an empty record; `got` survives a wreck and
  a reload; `canShow` is false through a wreck, a card, a race, a run, the
  fight and the eruption's trips.

**Debug:** `tidewake.debug.honours()` prints the table (earned, how far
along, what it reads); `debug.honour(id)` earns one by its proof, banner
and all; `debug.honours('reset')` empties the record. **No gallery subject**
(it is a page, not a model): the `browser-test` skill gets a recipe that
opens the tab at desktop and phone sizes, earns one of each kind, and loads
an old save.

### Phase 21 in smaller PRs

Five PRs, all shipped, four of them without Fable. The first was the rules
on paper; the next two were built at once, because one is the game's side and
the other is the page and both only read 21.1; the fourth put them together;
the fifth was the art.

| PR | Branch | What it adds | Depends on | Model, effort |
| --- | --- | --- | --- | --- |
| 21.1 | `feature/honours-rules` | **Shipped** ([#167](https://github.com/James-Thibaudeau/tidewake/pull/167)). The list, the rules, the words, the save's record, the `honours` check. Nothing in the game changes | — | Opus 5.5, high |
| 21.2 | `feature/honours-play` | **Shipped** ([#172](https://github.com/James-Thibaudeau/tidewake/pull/172)). The game's side: earned as you play, the banner, the rewards, an old save's count, `debug.honours` | 21.1 | Opus 5.5, high |
| 21.3 | `feature/honours-page` | **Shipped** ([#171](https://github.com/James-Thibaudeau/tidewake/pull/171)). The journal's tab, with plain stamps, at desktop and phone sizes | 21.1 | Opus 5.5, medium |
| 21.4 | `feature/honours` | **Shipped** ([#174](https://github.com/James-Thibaudeau/tidewake/pull/174)). Together: the tab's dot, a pass in the browser, the recipe, the docs | 21.2, 21.3 | Sonnet 5.5, medium |
| 21.5 | `feature/honours-stamps` | **Shipped** ([#179](https://github.com/James-Thibaudeau/tidewake/pull/179)). The six stamps drawn, and the stamp on the banner | 21.3 | Fable 5.2, medium |

The pieces of each, in the order to do them. The model is the one to give
the piece to if it is handed out by itself; a PR done in one session uses
the model in the table above.

**21.1, the rules on paper** (all in Node; nothing to look at)

| # | Piece | Model, effort |
| --- | --- | --- |
| 1 | Every field in *Reads* above confirmed against the code, and a stand-in found (or not) for each **noted** one; the six distances set against a real save's `stats.distance` and day; what changed, written back into this plan | Opus 5.5, high |
| 2 | `honours-rules.js`: the list with `when`, `count` and `proof`; `honourFacts`'s shape; `earned`, `progress`, `rewardsDue`, `canShow` | Opus 5.5, high |
| 3 | `honours-text.js` from the tables above; `HONOURS` in `config.js` | Sonnet 5.5, medium |
| 4 | `state.honours`: `blankHonours`, `normalizeHonours`, `freshState`, `migrate`, `continueGame`, `knowledge` | Sonnet 5.5, medium |
| 5 | The `honours` check and `tools/honours-ids.json`; the finished save built from `realWorld()` | Opus 5.5, high |

**21.2, the game's side** (driven from the console; no page yet)

| # | Piece | Model, effort |
| --- | --- | --- |
| 1 | `honours.js`: the events, the look once a frame, entering what is earned, saving at once | Opus 5.5, high |
| 2 | What is noted and tallied: ports docked at, a dock in a storm, a chest at night, jobs handed in | Opus 5.5, medium |
| 3 | The queue and the banner, held back by `canShow`; the chime | Opus 5.5, medium |
| 4 | The three rewards in `paints.js` and their rule; given once, with a line | Sonnet 5.5, medium |
| 5 | An old save: entered quietly, one banner with the count | Opus 5.5, medium |
| 6 | `debug.honours()`, `debug.honour(id)`, `debug.honours('reset')` | Sonnet 5.5, medium |

**21.3, the page** (interface; looked at in the browser, not the gallery)

| # | Piece | Model, effort |
| --- | --- | --- |
| 1 | `ui/honours.js` on the pattern of `ui/sightings.js`: the head, the groups, the rows, the bar, the day; hidden, secret and waiting ones as *The page* says | Opus 5.5, medium |
| 2 | The tab in the journal and its styles (`index.html`, `ui/port.js`); one column on a phone held upright; keys and a gamepad move through it as they do the other tabs | Opus 5.5, medium |
| 3 | Plain stamps in `ui/icons.js` (`HONOUR_ART`: a ring and a letter), earned and pale | Sonnet 5.5, medium |
| 4 | Screenshots at desktop and phone sizes from made-up records (none, some, all), read and left on the PR | Sonnet 5.5, medium |

**21.4, together** (short)

| # | Piece | Model, effort |
| --- | --- | --- |
| 1 | The tab's dot from `fresh`, cleared when the page opens; the page redrawn when one is earned while it is open | Sonnet 5.5, medium |
| 2 | In the browser at desktop and phone sizes: earn one at sea, one ashore and one in port; a banner that waits out a race; an old save's count; nothing in the console | Sonnet 5.5, medium |
| 3 | The `browser-test` skill's recipe | Sonnet 5.5, medium |
| 4 | Docs: `STATUS.md`, `CLAUDE.md`'s lines (`game.honours`, the pure modules, "a feature brings its honours"), `README.md`'s file list, this section moved to `shipped-plans.md` | Sonnet 5.5, medium |

**21.5, the stamps** (the only piece for Fable; not needed for the phase to
be done)

| # | Piece | Model, effort |
| --- | --- | --- |
| 1 | Six stamps in the chart's style in `ui/icons.js`, inked and a little crooked, earned and pale, read at the size of a row on a phone; the same stamp on the banner | Fable 5.2, medium |

- 21.2 and 21.3 touch different files: 21.2 has `honours.js`, `game.js`,
  `main.js`, `debug.js` and `paints.js`; 21.3 has `ui/honours.js`, `ui.js`,
  `ui/port.js`, `ui/icons.js` and `index.html`. `honours-rules.js`,
  `honours-text.js`, `config.js`, `save.js` and the check are 21.1's.
- Phases 19 and 20: whichever lands second switches on the four waiting
  honours (drop `waits`, add the id to `tools/honours-ids.json`). It is one
  of the pieces of 19.5 and 20.5.
- If usage is short, 21.1 to 21.4 are the whole feature. 21.5 changes six
  small pictures.

**Later, maybe:** a figurehead for every honour (art, so Fable); Grandma
saying something about the page; Sable having a tally of their own to tease
you with. Not needed for the phase to be done.

**Done when:** the journal has an Honours page; an old save opens it to find
what it has already done, with one banner and no flood; playing earns the
rest, each with a banner that never gets in the way; the three paints turn
up at the paint yard at 10, 25 and 40; the story's are blank until earned
and the ridge walk's can't be seen at all; nothing in the game is easier,
harder or locked because of any of it; and the check proves every one can be
earned in the game's own world.

---

## Phase 22: A walk round the harbour (shipped)

**Shipped** in six PRs (22.1 to 22.6; the detail of each is in
[STATUS.md](STATUS.md)). What was built differently from the plan below is
under *As built: the benches, the keepsakes and the score* at the end, and in
the *settled* and *as built* notes on the way.

Phase 14 gave every port a town: a quay, a main street, a square, rows of
houses up the hill and one thing nobody else has. You see all of it from
the deck and can't set foot in any of it. Docking opens a menu. The plan
has said twice that a full town invites landing and that a menu in front
of it would start to feel like a locked door. This phase opens the door:
at a port with a town you can step off your ship and walk round it.

Nothing moves out of the menu. The town is somewhere to be, not a longer
way to the shipwright.

Decisions (open to change):
- **The menu stays, and stays first.** Docking opens the port screen as it
  does today, and everything it sells is still sold there. *"Step ashore"*
  is a button on it, beside *"Set sail"*. Nobody ever has to walk to buy
  a sail.
- **The town you sailed up to is the town you walk in.** The level is laid
  from the same `layoutTown(I)` the sea view is drawn from: the same quay,
  streets, square, lots and feature, in the same places. Nothing is laid
  out a second time by hand.
- **Outsides only.** No building has an inside. A door, a stall or a sign
  is a place to stand and press the action button, and what opens is the
  port screen's own pane (the shipwright's, the Tailor's, the board).
- **Safe.** A town has no platforming to fail: no gaps you must jump, no
  crabs, no gusts. Fall off the quay and you are back on the pier, wet.
  Each town has one optional way up (see *The way up*), and that is a
  walk with a view, not a climb.
- **People are the reason to walk.** What is only on foot is who is
  there: the keepers at their doors, townsfolk with a line each, his old
  crew where they live, the castaways you brought home, Sable when the
  Redwing is in, and at Port Haven, Grandma on her porch.
- **No gold lying about.** Coins in a street would be somebody's. A town
  gives one keepsake, at the top of its way up, and nothing else to pick
  up.
- **Port Haven first**, then the other eight, as Phase 14 went.
- **New Saltmarsh is not in this phase.** The camp on Saffron Reach is not
  a Phase 14 town (`camp-layout.js`); it keeps its menu. Saltmarsh Harbor
  can be walked until the mountain wakes; after that the old island has
  its own level (13.3b).

### Stepping ashore

- **From the port screen:** *"Step ashore"*. The screen closes, the camera
  comes down from the docked view to behind your explorer, standing on the
  pier beside your ship. No rowboat: she is tied up.
- **Back aboard:** walk to your ship on the pier (*"Go aboard"*), or pause
  and choose *"Back to the ship"*. Either opens the port screen again, as
  if you had just docked. Nothing is banked twice.
- **Your ship is there,** moored and riding the swell, in her own paint,
  with whoever is aboard (a castaway being carried, his crew on his deck).
- **Time, weather and night are the sea's own:** rain falls in the square,
  the windows light one by one after dusk as they do from the deck, and
  the clock tower tells the hour.

### Places

A place is a spot in front of a door or a stall, with a sign that reads at
a glance. Standing on it shows a prompt; pressing it opens that pane over
the paused town.

| Place | Where the layout puts it | Opens |
| --- | --- | --- |
| The shipwright's yard | On the quay, the side the boat lies (Port Haven: by the slipway) | Shipwright |
| The paint yard | Beside the shipwright's, hulls' worth of paint pots outside | Paint Yard |
| The chandler's | On the quay, a stall with rockets in a rack | Stores |
| The board | On the square, under the feature where there is one | Quest Board |
| The Tailor's | The first lot on the main street with a door to the street | Tailor |
| Grandma's porch | Her cottage at Port Haven (`cottage: true`) | Grandma |

- A place is chosen from the layout by rule, in `ashore/town-level.js`
  (pure), so every town has all five and the check can prove each can be
  walked to.
- A badge on a tab today (a quest ready to hand in, Grandma's news) shows
  over the place's sign too.
- The first time you step ashore the Old Salt, by the board, says one
  line about the town, and that is the only teaching there is.

### People

- **The keepers** stand at their places: the shipwright, the painter, the
  chandler, the Old Salt, the Tailor. Each has a look of their own in the
  port's style and two or three lines they say when you walk up, before
  the pane opens (never after the first press: nobody is made to listen).
- **Townsfolk** are the figures the eruption already has (`FolkArt`:
  instanced, a crowd in a couple of dozen draws). A town has about a dozen
  by day: some on set walks (quay to square, up the main street), some
  standing. Three or four in each town can be spoken to and have a line.
  At night most are indoors and the ones left carry lanterns.
- **Harbour talk moves into mouths.** The board's talk (where the crimson
  sails were last seen, the news of the sea) is said by townsfolk as well
  as written on the board. The same lines; nothing new to keep in step.
- **His old crew** (15.3) are found where their card says: Hattie in
  Brightwater, Bram in Northwatch, Wren in Windrest, Chips in Driftwood
  Landing, Ingrid in Frostharbor, Pip in Coralgate. Walking up to one
  opens the same card the board does now. The board keeps the card too.
- **Castaways** (16.2) you carried home are in their home port afterwards:
  one figure each, who waves when you pass and says a line of thanks once.
- **Sable,** when *"Captain Sable is in port"*: on the pier by the
  Redwing. Walking up is the rematch card.
- **Grandma** is on her porch by day and at her lit window at night. The
  porch pane opens from her. She is still never named, and neither is he.
- Nobody walks into you, follows you or stops you. People step round the
  player (the figures have no collider; the keepers stand behind theirs).

### The way up

Each town's feature is the thing you saw from the sea. On foot there is a
way up to it, and at the top a bench. Sit (the action button) and the
camera lifts to the view: the harbour, your ship at the pier, the sea you
came in by. That view is the town's reward; beside the bench is its
keepsake.

| Port | The way up | Keepsake (working names) |
| --- | --- | --- |
| Port Haven | A stair round the clock tower's shaft, four flights to a gallery 9 m up | A harbour scarf |
| Saltmarsh Harbor | The same round the bell tower (until the mountain wakes) | A salt-panner's hat |
| Driftwood Landing | The boardwalk out to the upturned hull, and a stair up her landward side to a lookout on her keel | A net-mender's smock |
| Northwatch | A stair up the back of the fort, through a gap in its parapet, to the wall walk | A watchman's cloak |
| Coralgate | A flight up the back of the gate, over the arch, to the top of a tower | A coral brooch |
| Frostharbor | The hill path to the longhall's door | Fur-lined mittens (built: a fur collar; the wardrobe has no hands) |
| Lanternfall | The lantern stair itself, to the chapel | A paper lantern for the mast |
| Brightwater | A flight up the side of its terrace, then a stair round the ring's wall to the rim | A red sash |
| Windrest | The ridge path past all five mills | A miller's cap |

- Every way up is stairs and paths the test climber walks: no jump is
  needed anywhere (`ASHORE.design` with every gap at zero).
- Saltmarsh's keepsake must not be lost with the town: if the mountain
  woke before you climbed, it is found in Old Saltmarsh's level instead
  (a spot in `saltmarsh-layout.js`, off the way up).

**What 22.1 settled** (the level, `ashore/town-ways.js`; what the drawing in
22.2 and 22.5 has to match):
- **The towers:** the stair is 1.5 m wide round the shaft, starting on the
  courses at its foot that stand out past it, with a short flight up to them
  at the back. The gallery is 2 m wide on three sides; its side over the last
  flight's landing is held back 0.6 m, for headroom.
- **Lanternfall:** `town-shapes.js` draws the lantern stair's last flight
  with treads rising 0.5 m. The level splits each into steps of 0.25 m; draw
  them that way in 22.5.
- **Coralgate:** the flight is 2 m wide, because the battlements along the
  tower's top stand over the inside of its last treads.
- **Brightwater:** the ring's front has its own door steps, so the flight
  runs up the terrace's side, into the hill. The terrace is railed round, and
  the stair round the wall has 0.6 m treads.
- **Driftwood Landing:** the boardwalk is drawn 0.5 m above the quay's end
  and 0.6 m off its corner. The level carries it back along the quay's front
  and lays a step up from the quay, which has to be drawn. The hull's stair is
  2 m wide on her landward side; her porch is on the other.
- **Northwatch:** the battery's whole top is railed round its outer edge,
  because its parapets can be hopped onto.
- **Rails:** a rail's collider is 3.2 m over its walk, and 1.9 m over
  anything within 1.2 m you could stand on, stopping under whatever is over
  it. It is drawn as an ordinary rail, so nobody hops it.
- **Roofs:** the 8 m of air over a pitched roof is a collider, so nobody
  stands on one. Rails are tagged `rail` and the air `air`: the camera (22.2)
  should see through both.
- **The places**, by rule:
  - the shipwright: the quay's lot nearest the slipway, else the first on
    the side the boat lies;
  - the paint yard: the next one along;
  - the chandler: the first on the other side;
  - the Tailor: the lowest street lot nearest the main street;
  - the board: before the feature's door where the feature stands on the
    square, else at the square's head;
  - each one 0.9 m out from its door's steps.

### The look, close up

The towns were drawn to be seen from a boat, inside a budget of 16 draws
and 30,000 triangles (`TOWN_BUDGET`). On foot you stand a metre from a
wall.

- **The same buildings**, from `town-shapes.js`'s batches, so nothing is
  modelled twice.
- **A near kit** on top (`town-near.js`): doors with frames and handles,
  shop signs, steps at thresholds, shutters, the paving of the quay and
  the square, kerbs, barrels, crates, nets, benches, a pump on the square,
  washing on lines across the lanes. Data per style, like the kits.
- **Ground with a texture:** paving, cobbles and packed earth, as
  Tumbledown Key's and the ridge walk's grounds are shaders over vertex
  colours.
- **A budget of its own** for a town on foot, counted by the check like
  the sea's, and a lower one for phones.
- **The camera** is the ashore camera. Lanes are narrow: it is pulled in
  as in any small room, and never goes inside a building (the check that
  holds the docked camera to that holds this one too).

### Saves

`state.towns = { [port]: { walked, top, met } }`, keyed by the port's name
as the world first laid it out (`world.firstPorts`), so the camp counts as
Saltmarsh:
- `walked`: you have stepped ashore there;
- `top`: you have sat on the bench (the keepsake is given then);
- `met`: who has said their once-only line (a castaway's thanks, the Old
  Salt's first word).

Added in `freshState()`, defaulted in `migrate()` (old saves: empty),
copied in `continueGame()` and written at ports, as usual. Where you were
standing is not saved: a reload in town is a reload docked.

### Modules

```
src/
  town-near.js            the near kit as data: doors, signs, street
                          furniture, by style (pure)
  town-people.js          who is in a town and where: keepers, folk and
                          their walks, the crew, castaways, Sable (pure)
  town-text.js            every line said in a town (pure)
  towns.js                the game's side (game.towns): stepping ashore and
                          back, opening a place's pane, the record
  ashore/town-level.js    the level from layoutTown: ground, colliders from
                          the lots, the places, the way up, the bench (pure)
  ashore/town-ways.js     each port's way up, and how anything walked on is
                          laid and railed (pure)
  ashore/town-walk.js     what makes a walkable town fair, and the test
                          walker (pure)
  ashore/town.js          builds it
  ashore/town-art.js      the near kit drawn, the ground's texture
  ashore/town-play.js     places and their prompts, people's lines, the
                          bench and its view, the keepsake
```

`town-near.js`, `town-people.js`, `town-text.js` and
`ashore/town-level.js` join the list of pure modules. The level is picked
in `ashore.js` for an island with `I.port` whose town is `ready`. The port
screen learns to open over the town (`ui.openPort(I, tab)` from
`game.mode === 'ashore'`), which is the one change to the menu.

### Checks and tools

A `townwalk` group in `tools/check.mjs`, over all nine towns in the game's
own world:
- **every place is there and can be walked to:** the five places (six at
  Port Haven) each on a real lot, on ground, clear of every collider, and
  the test climber from the pier to each and back without a jump;
- **the way up:** walked from the pier to the bench and back; no step over
  `stepUp`, no gap, no drop over `safeDrop` beside it without a rail;
- **nowhere to be stuck:** from every walkable spot there is a way back to
  the pier; a fall into the harbour from anywhere lands you on the pier;
- **the colliders are the buildings:** every lot's boxes match what
  `town-shapes.js` draws, and no door opens into a neighbour;
- **people stand on ground:** every keeper, every walk, each of his crew
  at their own port before and after the eruption, every castaway's home;
- **the budget:** draws and triangles on foot, full and low;
- **the camera:** from every place and along the main street, never
  inside a building;
- **saves:** an old save loads with no towns walked; Saltmarsh's record
  and keepsake survive the eruption;
- every line in `town-text.js` is used and every key it asks for exists.

`towns` (Phase 14's check) still holds: nothing here may move a building.

22.1 checks the first three, plus that nothing you can reach lets you fall
more than `safeDrop` onto anything but water. The rest arrive with the PR
that adds what they check.

**Debug:** `tidewake.debug.town(port?, at?)`: on foot in a town, at
`'pier'`, a place or `'top'`. **Gallery:** the `town` subject gains
`at=street` views (the quay, the square, the main street, the bench's
view) and a sheet of them for each town, by day and at night.

### Phase 22 in smaller PRs

Six PRs. The first is the town on paper. The next two can be built at
once (one is walking, the other is looking). The people need the words
approved. The other eight towns follow Port Haven, and the last puts it
together.

| PR | Branch | What it adds | Depends on | Model, effort |
| --- | --- | --- | --- | --- |
| 22.1 | `feature/town-walk-rules` | **Shipped** ([#169](https://github.com/James-Thibaudeau/tidewake/pull/169)). The walkable town on paper: `ashore/town-level.js` from `layoutTown`, the places, the ways up, the `townwalk` check over all nine. Nothing in the game changes | — | Opus 5.5, high |
| 22.2 | `feature/haven-on-foot` | **Shipped** ([#189](https://github.com/James-Thibaudeau/tidewake/pull/189)). Port Haven walked, drawn as the sea draws it: *"Step ashore"*, the colliders, the places opening their panes, back aboard, `debug.town()` | 22.1 | Fable 5.2, high |
| 22.3 | `feature/town-near` | **Shipped** ([#190](https://github.com/James-Thibaudeau/tidewake/pull/190)). The near kit and the ground's texture for the home style; the gallery's street views and sheets; the budget on foot | 22.1 | Fable 5.2, high |
| 22.4 | `claude/townsfolk-627771` | **Built, waiting to be played** ([#202](https://github.com/James-Thibaudeau/tidewake/pull/202)). People at Port Haven: the keepers, the folk and their walks, harbour talk, Grandma on her porch, Sable on the pier | 22.2; the text approved | Fable 5.2, high |
| 22.5 | `feature/towns-on-foot` | **Built, waiting to be played** (the north [#205](https://github.com/James-Thibaudeau/tidewake/pull/205), the south [#204](https://github.com/James-Thibaudeau/tidewake/pull/204), the home style [#206](https://github.com/James-Thibaudeau/tidewake/pull/206)). The other eight: the northern and southern near kits, each way up, the crew and the castaways at home, each town's sheet | 22.2, 22.3, 22.4 | Fable 5.2, high |
| 22.6 | `claude/town-walk-20fc3f` | **Built, waiting to be played** ([#210](https://github.com/James-Thibaudeau/tidewake/pull/210)). Together: the benches' views, the keepsakes, the walking arrangement of `haven` and `harbour`, honours, a phone, the docs | all of them | Fable 5.2, high |

**As built, 22.1 to 22.5** (what each left for 22.6 is settled below):
- The near kit and the textured ground are drawn in the game when Port
  Haven is walked, on a level laid on the ground as it is drawn
  (`ashore/town.js`). Each style has a near kit (`NEAR_KITS`:
  a kit is told as its differences from the home one, `over`); the
  budget on foot is 18 draws and 72k triangles (Low 14 and 40k), and the
  three home towns take 14 and 52-54k.
- The camera keeps out of the houses and rises over your head with a wall
  behind you. It is still close at a shop's door and on the bench's spot
  (22.6: the benches' views).
- All nine towns can be walked (`WALKABLE` in `towns.js`): Saltmarsh Harbor
  until its mountain wakes.
- **The northern towns** differ from the plan in small ways: the fort's back
  parapet has a gap where the stair comes up, and its front one is low in the
  middle, to see out over from the bench; Frostharbor's bench
  stands left of the hall's path, looking down it between the roofs; and its snow
  lies almost down to the beach, from the sea too.
- **The south** (22.5) is built: `town-near-south.js` is its kit, told as
  what differs from the home one (`over` in `town-near.js`), with a look per
  palette. 22.6 has from it: a lantern beam that crosses a phone's picture
  at Lanternfall's board, the way up's 2 draws that no budget counts, and
  a goat and cart for Brightwater's boy.
- **The two home ports** (22.5) are built. A town may say where somebody come
  home stands (`spots` in `PEOPLE`), and may keep you off its market stalls
  (`shutStalls`). 22.6 has from them: Driftwood's bench on the hull looks up at
  the town, with its back to the sea.
- **People** (22.4) are data: a town needs its entry in `PEOPLE`
  (`town-people.js`: the keepers' looks, and its townsfolk with a place or a
  walk) and its words in `town-text.js` (`FIRST_WORD`, `KEEPERS`, `FOLK`).
  His crew and the castaways turn up at their own ports by themselves, and the
  castaways' lines are in, and the rescued goat has a figure (`look.goat`).
- The people take 3 draws and up to 17.4k triangles (Low 10.8k), so Port
  Haven on foot is at 17 of 18 draws and 71.8k of 72k (Low 14 of 14, 39.6k
  of 40k). **There is nothing left to spend** (nor at Coralgate and
  Frostharbor on Low): a near kit bigger than the home
  one needs fewer people (`FIGURE.most`) or a trim.
- `state.towns` (`town-record.js`) keeps, by port, how often you have walked
  it, who has said what they say once, and `top` for 22.6's bench (never
  set yet).
- The checks so far: `townwalk` (22.1), `townplay` (22.2), `townnear` (22.3),
  `townfolk` (22.4).

**The words** (`docs/town-text.md`, approved on 2026-12-22): the keepers' lines by port, about four
townsfolk a town, the castaways' thanks, the Old Salt's first word. About
120 short lines, most of them one sentence.

- 22.2 and 22.3 touch different files: 22.2 has `towns.js`,
  `ashore/town.js`, `ashore/town-play.js`, `ashore.js`, `ui/port.js` and
  `debug.js`; 22.3 has `town-near.js`, `ashore/town-art.js` and the
  gallery. `ashore/town-level.js` and the check are 22.1's.
- 22.5 was built in three pieces: the northern towns, the southern towns,
  and the two home ports left.
- **Honours** (Phase 21's rule: a feature brings its own), switched on in
  22.6: *Shore leave* (step ashore in a town), *Knows every street* (all
  nine), *The best seat in town* (every bench).
- If usage is short, 22.1 to 22.4 are Port Haven on foot with its people,
  and that is a feature by itself.

**As built: the benches, the keepsakes and the score** (22.6):
- **The view** is a line of data a town (`TOPS` in `town-tops.js`, pure): where
  the eye is from the bench's middle, how it is turned from your ship, how far
  down it looks. Under the two towers the shaft stands at the bench's back, so the
  eye is over your head. On a phone held upright it looks straight at the
  ship. `sitOut` says what is wrong with a view, and the check asks it for every town.
  A town with no line has a plain view and no keepsake: Phase 24's harbour needs
  a line in `TOPS`, one in `KEEPSAKES` and the keepsake itself, no code.
- **Sitting** is the bench's own (`ashore/town-bench.js`): a drag looks round a
  little; the stick, a jump or the action button gets you up. The camera's way
  there and back goes round whatever stands between.
- **The keepsakes:** eight wardrobe pieces come from a source of their own
  (`'town'`); Lanternfall's lantern is a new part of the ship, *Masthead*, at the
  paint yard. Each waits by its bench as a parcel in a cloth until it is yours.
  Saltmarsh's, if the mountain woke first, lies in the yard under Old
  Saltmarsh's bell.
- **Driftwood's bench** faces the sea now, from the keel; Frostharbor's looks over
  the terrace's edge from in front of the hall, not from inside it.
- **The way up is counted.** It was drawn outside the budget; it is part of the near
  kit now, and the towns were trimmed to fit it. No limit was raised.
- **The score:** `haven-walk` and `harbour-walk`, the ports' own tunes at a walk, with
  a layer more near the top of the way up (`climbOf`).
- **Not built:** Brightwater's boy still has no goat and no cart. There is no
  room for them in the budget on Low.

**Later, maybe** (kept in [feature-plan.md](feature-plan.md), *Left over from
shipped phases*): New Saltmarsh on foot, growing as its quests are done;
one inside (the longhall, with Ingrid by the fire); a festival night in
each town; handing a parcel to a person instead of a pier.

**Done when:** every port with a town has *"Step ashore"*; the port screen
is exactly as quick as it was; every place opens its pane and can be
walked to by the test climber; each town has people who say something, his
crew where they live and a bench with a view; no one can be stuck, hurt or
lost in a town; the budget holds on a phone; old saves load; and a person
has walked Port Haven at dusk on a phone.

---

## Phase 23: Under the keel (shipped)

**Shipped** in eight PRs (23.1 to 23.8; the detail of each is in
[STATUS.md](STATUS.md)). What was built differently from the plan below is
under *As built* at the end. Nobody had dived by hand when it shipped, so
whether the slow walk is fun was still open.

The sea has a top and nothing under it. Treasure comes up on a rope from a
beam of light, a reef is a pale patch to steer round, and the Sunken
Temple's drowned half is something you look down at from a beam. This
phase lets you go over the side: a copper helmet, an air hose up to the
ship, and a slow walk on the sea floor among weed, coral and wrecks.

It is a third way to move, after sailing and walking, built on the second:
a dive is a level, and the diver is the explorer with different numbers.

Decisions (open to change):
- **A walk, not a swim.** In a heavy helmet you walk on the bottom: slow,
  with long floating jumps and a slow fall. That is the on-foot controller
  with numbers of its own (`new Controller(level, DIVE)`), not a new one,
  so the test climber, the limits and every check carry over. No free
  swimming in three dimensions.
- **A dive is a level with its own scene,** as going ashore is
  (`game.view`). The sea you sail has no floor and is not given one: the
  sea floor exists only where you dive.
- **Nothing hurts, as everywhere.** Out of air, you are hauled up by the
  hose and keep what you picked up. Nothing down there takes gold or hull.
- **Hauling treasure stays as it is.** The golden beams, the rope and the
  early game don't change. Dive sites are new places, marked their own way.
- **The gear is bought,** at any shipwright, in three tiers. It is a real
  use for late-game gold, and the first thing since the anchor that opens
  somewhere new.
- **Sites are placed with no dice from the world's `rng()`,** so nothing
  else in the world moves (`tools/world-baseline.json`).

### The gear

A card in any shipwright's grid beside the anchor's, locked until the
Copper-Clad Hull is fitted:

| Tier | Name | Reaches | Air | Cost (tuned in 23.8) |
| --- | --- | --- | --- | --- |
| 1 | Copper helmet | 10 m | 90 s | 1,000 |
| 2 | Long hose | 20 m | 120 s | 3,000 |
| 3 | Deep lamp | 35 m | 150 s, and light in the dark | 5,000 |

- **The hose also reaches across:** 45, 60 and 75 m from the anchor line
  by tier, and a site keeps everything it needs 3 m inside that (23.1).

- 9,000 gold in all: about three and a half relaxed hours of late-game
  income (2,600 an hour, measured again in 23.8). The helmet was 1,500: it
  goes on sale with the Copper-Clad Hull, when a relaxed hour earns about
  2,000, so it is now half an hour's work then.
- **The helmet is worn only under water** and takes your own hat's place
  there; the Tailor has nothing to do with it.
- It is a stat of the diver, not of the ship: `applyUpgrades` and the two
  ships' stats are untouched.

### Going down

- **A site at sea:** a ring of pale water with something dark in it, seen
  from the deck like a reef. The first time you sail within sight of one
  it is charted, and from then on it has a marker buoy with a little flag,
  at sea and on the chart.
- **The prompt:** slow down by the buoy (under the speed a haul needs) and
  the action is *"Dive"*. Not in a storm, not in rough water at its worst
  and not at night without the Deep lamp: *"Too rough to dive"*, *"Too
  dark to dive"*.
- **Over the side:** the camera follows you down the anchor line. Above
  you is your own hull from below and the surface, lit by the hour and the
  weather; the hose runs from your helmet up to her.
- **Coming up:** walk back to the anchor line (*"Go up"*), or pause and
  choose it. Gold found goes in the hold, as gold found ashore does.

### Moving under water

The numbers are `DIVE` in `config.js`, over `ASHORE`'s. Starting points:

| | Ashore | Under water |
| --- | --- | --- |
| Walk, run | 4.3, 7.0 m/s | 2.4, 3.6 m/s (leaning in, pushing off) |
| Gravity | 30 | 8 |
| A jump | 1.15 m up, 3.4 m across | about 2.2 m up, 5 m across, and a second and a half long |
| Holding jump while falling | — | you sink at half speed |
| A drop that is safe | 6 m | any |

- Slow and floating suits a thumb on a stick better than anything ashore
  does: a jump gives time to steer.
- **The hose is the edge of the level.** It reaches so far from the
  anchor line and so deep. Past that it goes taut and you can't go
  further (the level's `bounds`, and a floor of depth), with a line the
  first time: *"The hose won't reach. A longer one would."*
- **Moves the game already has, under water:**

| Ashore | Under water | Rules it reuses |
| --- | --- | --- |
| A steam vent | A column of bubbles that lifts you | `ventUp`, a vent's throw |
| A gust of wind | A current through a gap | The gusts' box and hops |
| A ladder | An anchor chain, or a kelp stalk, to climb | `ashore/ladders.js` |
| Crumbling basalt | A shelf of dead coral that gives way | The crumbling floor |
| A lantern | An air bell (below) | Checkpoints |

  No vines, no boulders and no runs under water in this phase.

### Air

- **A dial of air** in the corner, only under water. It runs down as the
  table above says, the same at any depth.
- **An air bell** is a pocket of air under an overturned boat, a ledge or
  a bell somebody left: duck your helmet into it and the dial fills. It is
  also the checkpoint: fall into a crack too deep for the hose and you are
  set back at the last one.
- **Out of air:** the bubbles stop, the screen dims at the edges, and the
  hose hauls you up to the ship. You keep every coin and whatever you had
  picked up. The site is as you left it. It costs the walk back down.
- **Fair by sums:** every site can be walked from the anchor line to its
  chest and back to an air bell or the line on one fill, by a diver who
  stops for two seconds at every turn (the check proves it at tier 1's 90
  seconds for tier-1 sites, and so on).

### The sites

Sixteen: fourteen laid out by rule (4 reef gardens, 3 kelp forests, 5
wrecks, 2 under the ice: 23.1), two built by hand.

| Kind | Where | Depth | Tier | What it is |
| --- | --- | --- | --- | --- |
| Reef garden | Reefs the world already has, in home and warm water | 4–9 m | 1 | Bright and easy: coral heads to hop between, sand lanes, a bubble column or two |
| Kelp forest | Off cool and rocky coasts | 8–16 m | 1–2 | Tall stalks to climb, a current through the trunks, the light green and moving |
| Wreck | Deep water off a coast, and one by every rough zone | 12–20 m | 2 | A hull broken in two: across the deck, down a hatch, through the dark hold |
| Under the ice | The Frostspire Reach | 12–24 m | 2–3 | Floes overhead with the light coming through, an iceberg's foot, currents |
| The drowned court | Sunken Temple Isle, built by hand | 14–20 m | 2 | The half of the temple that went under: the statues with seaweed beards, the hall of carved fish |
| The lip of the Deep | The edge of Sable's trench, built by hand | 30–35 m | 3 | The sea floor stops at a cliff. Far below, something enormous turns over. Only after Sable's last chapter |

- **Easy near home, hard far off,** by the distance to Port Haven, as
  islands are (`difficultyFor`). The first reef garden is on the reef
  nearest Port Haven, in home waters (23.1: no reef lies within sight of
  the port; the nearest is 1.2 km out). The Reach is all far water, so
  both sites under the ice need the third tier; they lie 800 m apart, as
  the Reach has no room for 1,500. The court is 14 to 20 m, as tier 2's
  hose reaches 20. None lies within 90 m of a coast (an island's shelf).
- **Every site has** an anchor line where you arrive, a way to its chest,
  air bells on the way, 20 to 40 old coins, one cosmetic chest off the
  main way, a place for a quest's item, and its creatures.
- **Laid out on the plans' kit** (`ashore/kit.js`): a site's kind is a
  plan with dials, rolled again when a step finds no room, like any
  island's.
- **The lip of the Deep has nothing to do.** No chest, no coins. You walk
  to the edge, the lamp shows a little of the wall going down, and the
  thing that let Sable go looks up once. It is a card in the Sightings
  log and a line from Grandma.
- **The drowned court** is where Journal V's *"every room, every carving,
  every coin"* was written about. It has the phase's best chest.

### What lives there

Eight new Sightings cards, each with a picture, seen by walking close
(as a sighting at sea is made by sailing close):

- a shoal of silver fish that parts round you and closes behind;
- a ray lifting off the sand;
- an octopus that goes the colour of the rock, then isn't;
- seahorses in the weed;
- a giant clam, which shuts;
- a turtle asleep under a ledge (warm water);
- a seal that comes to look at you (under the ice);
- the eye at the lip of the Deep *(hidden until seen)*.

Two of them get in the way, by the crabs' and gulls' rules
(`ashore/critters.js`, a bump is `ctl.knock` and nothing more):

- **Jellyfish** drift on set paths across a lane. A bump pushes you back.
- **A moray** in a hole snaps at whoever stands still beside it, as a
  gull only catches whoever stands still. Keep walking and it never does.

The whales, dolphins and turtles of the living sea may pass overhead while
you are down, if one was near the ship when you went over.

### Quests and the rest of the game

- **The board:** a salvage job may name a dive site (*"The chest went down
  with her"*), offered only once the gear that reaches it is owned.
- **Grandma** has a line for the first dive and one for the Deep.
- **Chips** (15.3: salvage is his favour) has a line about helmets.
- **The chart:** a small helmet marks a site; a tick once its chest is
  open.
- **Sable can't race you down there.** No site gets a race.

### Saves

`state.dive = { tier, told, sites }`:
- `tier`: 0 to 3, the gear owned;
- `told`: what has been said once (the shipwright's word, the first tip);
- `sites[id]`: `{ seen, visited, chest, piece, coins }` (`piece`: the chest off the way), the record an island's
  level has in `state.ashore`, kept apart so no island's record moves.

Added in `freshState()`, defaulted in `migrate()` (old saves: tier 0,
nothing seen), copied in `continueGame()` and written at ports, as usual.
A dive is not saved part way: a reload during one is a reload at the helm
beside the buoy.

### Modules

```
src/
  dive-rules.js            the gear's tiers, where each kind of site may
                           be, placing them with no dice, air and what
                           running out costs, when you may dive (pure)
  dive-text.js             every line: the gear, the prompts, the cards
                           (pure)
  dive.js                  the game's side (game.dive): charting a site,
                           the buoy, the prompt, over the side and up
                           again, the gear at the shipwright, the record
  sea-dive.js              a site seen from the deck: the pale ring, the
                           dark shape, the buoy
  ashore/dive-layout.js    a site by kind, on the plans' kit (pure)
  ashore/dive-air.js       the dial, air bells, the hose's reach (pure)
  ashore/dive-pilot.js     the test diver (pure)
  ashore/dive.js           builds the level
  ashore/dive-art.js       the sea floor, weed, coral, a wreck, ice from
                           below, the surface and your hull from below,
                           shafts of light, the water's colour by depth
  ashore/dive-life.js      shoals, the ray, the octopus and the rest;
                           jellyfish and the moray (Critters)
  ashore/court-layout.js   the drowned court (pure), court.js, court-art.js
  ashore/deep-layout.js    the lip of the Deep (pure), deep.js
  explorer-dive.js         the helmet and the hose, the slow walk, the
                           float, ducking into an air bell
  config.js                DIVE
```

`dive-rules.js`, `dive-text.js`, `ashore/dive-layout.js`,
`ashore/dive-air.js`, `ashore/dive-pilot.js`, `ashore/court-layout.js` and
`ashore/deep-layout.js` join the list of pure modules. `ashore.js` runs a
dive as it runs any level (`level.dive`): `DiveAir.update` before the
controller each frame, as ladders and vines are.

### Checks and tools

A `dive` group in `tools/check.mjs`:
- **the sites in the game's own world:** how many of each kind, each
  where its kind may be (a reef garden at a real reef, a wreck in water
  deep enough, none in a pier's way or on an island's shelf), spread so
  neighbours differ, the first the reef garden nearest Port Haven, and nothing
  else in the world moved;
- **150 laid-out sites of each kind** within `DIVE.design`, and the test
  diver from the anchor line to the chest and back on 12 of each, at 30,
  60 and 144 frames a second;
- **air:** every site walked on its tier's air with the two-second
  stops; out of air from any spot ends at the helm with the coins kept;
- **the hose:** nothing a site needs lies past its reach or below its
  depth; a diver walking at the edge is stopped and never stuck;
- **every bump is safe:** a knock from a jellyfish or the moray never
  puts you down a crack or out of the hose's reach (`clearGround`);
- **the two built by hand:** within their limits, walked, and the lip of
  the Deep closed until Sable's last chapter is done;
- **saves:** an old save loads with no gear; a chest stays open through a
  wreck and a reload; an island's record is untouched;
- every line in `dive-text.js` is used, each card has a picture, and the
  helmet on the chart has an icon.

**Debug:** `tidewake.debug.dive(kind?, opts?)`: under water in a test tank
that has one of everything, or at a real site by id; `{ tier, air }` to
set the gear and the dial. **Gallery:** a `dive` subject (each kind of
site from the anchor line, the diver's poses, each creature, the surface
from below under each light and weather) and its sheets.

### Phase 23 in smaller PRs

Eight PRs. The first is the rules on paper. Then the tank, the look and
the sound can be built at once. The life and the sites at sea follow the
tank; the two built by hand follow the look; the last puts it together.

| PR | Branch | What it adds | Depends on | Model, effort |
| --- | --- | --- | --- | --- |
| 23.1 | `feature/dive-rules` | **Shipped** ([#168](https://github.com/James-Thibaudeau/tidewake/pull/168)). On paper: `DIVE`, air and the hose, a site's layout by kind, where sites go, the test diver, the `dive` check. Nothing in the game changes | — | Opus 5.5, high |
| 23.2 | `feature/dive-tank` | **Shipped** ([#177](https://github.com/James-Thibaudeau/tidewake/pull/177)). A test tank from `debug.dive()`: the controller under water, the dial, air bells, bubble columns and currents, hauled up; drawn as plain boxes in blue fog | 23.1 | Fable 5.2, high |
| 23.3 | `feature/dive-look` | **Shipped** ([#193](https://github.com/James-Thibaudeau/tidewake/pull/193)). The look: the sea floor, the four kinds' set dressing, the surface and the hull from below, light, the diver; the gallery subject | 23.1 | Fable 5.2, high |
| 23.4 | `feature/dive-sound` | **Shipped** ([#192](https://github.com/James-Thibaudeau/tidewake/pull/192)). The `under` cue (a layer more the deeper you are), the world muffled, bubbles, the hose, the haul up; measured in the jukebox | — | Fable 5.2, high |
| 23.5 (built) | `feature/dive-life` | What lives there: the eight creatures, jellyfish and the moray as critters, the cards and their pictures | 23.2 | Fable 5.2, high |
| 23.6 (built) | `feature/dive-sites` | At sea: the sites in the world, charting one, the buoy, *"Dive"* and back up, the gear at the shipwright, the chart's marks, the save, the board's jobs | 23.2 | Opus 5.5, high |
| 23.7 (built) | `claude/dive-places-9ca3a4` | The drowned court and the lip of the Deep | 23.3, 23.6 | Fable 5.2, high |
| 23.8 (built) | `claude/dive-together-9dcff2` | Together ([#227](https://github.com/James-Thibaudeau/tidewake/pull/227)): Chips's, Sable's and Grandma's lines, four honours, a phone's screen, prices against income, the docs | all of them | Opus 5.6 |

- 23.2, 23.3 and 23.4 touch different files, except `tools/check.mjs`
  (each adds to its own lines) and `config.js` (`DIVE`: 23.1 owns it).
- 23.2 is the PR that says whether this is fun. If the slow walk is dull
  in the tank, stop there and change the numbers, or the plan, before
  anything is drawn.
- **Honours** (23.8): *Over the side* (a first dive), *Every
  fathom* (every site's chest), *Good company* (all seven creatures that
  aren't hidden), *It looked back* (the lip of the Deep, *hidden*).
- **The words** (`docs/dive-text.md`, about 40 lines) are approved before
  23.6.

**As built** (23.1 to 23.8; the detail is in [STATUS.md](STATUS.md)).
All eight PRs are built. What is still open, and what to know:
- **Nobody has dived by hand** with a keyboard or a thumb, so
  whether the slow walk is fun is still open, and it is the user's call.
- 16 sites are placed with no dice (4 reef gardens, 3 kelp, 5 wrecks, 2
  under the ice, and the two made by hand); no reef is in sight of Port Haven, and both ice sites
  need the third tier.
- A site's chest is at least half the hose's reach from the line
  (`DIVE.design.chestOut`; the tank is let off; the drowned court's is 35 m out, the lip of the Deep has none).
- A dive counts for no honour of an island's: its record is `state.dive`, not
  `state.ashore`, and the eight cards are not in `LOG`. Its own four read
  `state.dive` and `state.sightings`.
- The gear's prices, a site's chest (120, 160 or 200 gold by the gear it needs)
  and what a job pays over a salvage job (`DIVE.job`: 140, 170, 200) were tuned
  in 23.8 with the test captain of `debug.income()`, who takes dive jobs now.
  How long a dive takes is the test diver's time with an allowance, not a person's.
- Under the ice the chest sits in the dark of the berg; inside an air bell
  the camera is pushed against the helmet; a kelp site's rock is still
  plain blocks; a reef site's `reef` ladder is drawn as kelp. Low saves
  only a fifth of the triangles (the sea floor's grid is most of them).
- The words are approved (2026-12-23); section 8 of `docs/dive-text.md` has the
  lines written since, still to be read.
- **What lives there (23.5):** the eight cards (`UNDER` in `sightings.js`) show in the
  log from the day the gear is owned. The eye has its card, picture and rule but lives only at a site of
  kind `deep`, the lip of the Deep, once a dive (*It looked back* reads
  `state.sightings.seen.eye`). *Every fathom* leaves out the lip, which has no chest. Not every site has room
  for everything (a wreck in three has a moray, a few ice sites no seal);
  the lines for the jellyfish, the moray and what passes overhead are not in
  the draft; the four new sounds have not been heard.

**Later, maybe** (kept in [feature-plan.md](feature-plan.md), *Left over from
shipped phases*): a dive off the stern of grandfather's wreck; pearls as a
second thing to find, and somewhere to sell them; a site that is only
there at night, lit by the glowing sea; hauling an island's treasure by
hand once you have the helmet.

**Done when:** the shipwright sells the gear in three tiers; a site can be
seen from the deck, charted and dived; the walk under water feels slow and
light rather than stuck; every site is walked on its air by the test
diver; out of air costs nothing but the walk; the cards fill in; the
drowned court and the lip of the Deep are there; hauling treasure is
exactly as it was; old saves load; and a person has dived on a phone.
