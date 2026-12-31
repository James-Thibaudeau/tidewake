// Console helpers for testing: `tidewake.debug.help()`.
//
// The game is `window.tidewake`; these sit on `tidewake.debug`. They exist so
// a feature can be reached and exercised in seconds instead of minutes of
// sailing, and so the game can be driven while its tab is hidden (a hidden
// tab gets no animation frames and the game pauses itself).
//
// Nothing here runs unless it is called. start() and anything that saves
// overwrite the save in localStorage, so start() backs the real one up first.
// Always finish with restoreSave(): it puts the save back and reloads, and
// without it the test voyage is saved over the real one when the tab closes.
import { UPGRADES, SAVE_KEY, REFITS, ASHORE_BIOMES, ROUGH } from './config.js';
import { SEA_ZONES, bandAt, seaAt, swellAt, roughWear } from './sea-zones.js';
import { SEAS } from './story-text.js';
import { bearingDeg } from './util.js';
import { foamSpeed } from './sea-foam.js';
import { crossing, openSides } from './debug-pilot.js';
import { jumpTo, standing, evacuate, oldSaltmarsh, refugees } from './debug-eruption.js';
import { lateGameIncome, measureFlotsam } from './debug-income.js';
import { CUES } from './music/themes.js';
import { cueFor } from './music-cues.js';
import { PAINTS, keyOf } from './paints.js';
import { KINDS, SPECIALS } from './fireworks/shells.js';
import { FIREWORKS } from './config.js';
import { revealed, openWater } from './sightings.js';
import { ASHORE, YETI } from './config.js';
import { buildMovesLevel } from './ashore/moves.js';
import { ladderFrame, ladderGrip } from './ashore/ladders.js';
import { swimFrame, swimAt } from './ashore/swim.js';
import { vineBase } from './ashore/vines.js';
import { buildGullyLevel } from './ashore/gully.js';
import { runPilot } from './ashore/run-check.js';
import { CREW, crewById } from './crew-rules.js';
import { honoursTable } from './debug-honours.js';
import { dive, diveSites } from './debug-dive.js';
import { town } from './debug-town.js';
import { farDebug, FAR_HELP } from './debug-far.js';
import { passes, views, pace } from './debug-render.js';
import { foot } from './debug-foot.js';

const BACKUP_KEY = SAVE_KEY + '.debug-backup';
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
const round = (n, p = 1) => Math.round(n * 10 ** p) / 10 ** p;

const HELP = `tidewake.debug
  state()                  one-line summary of where the game is
  start(profile?)          new voyage from the title, prologue skipped (backs up the save first)
  step(seconds, dt?)       advance the simulation without waiting for frames; returns state()
  frame()                  render a finished picture (do this before a screenshot when the tab is hidden)
  draw()                   render one frame as in play (on High a picture settles over several: frame() draws 16)
  teleport(where, off?)    where: island id, island name, or { x, z }; puts the boat in open water nearby.
                           A rough zone's id (reach | rip | swell) puts it in the worst of that zone, bow to the island
  zone()                   the sea where the boat is: band (home | coastal | open), zone, what it does to the waves,
                           and in rough water its name, severity, swell and what it costs the hull a kilometre and a second
  give({ gold, cargo, health, upgrades, paints, fireworks })   upgrades: 'max' or { sail: 3, hull: 2, … };
                           paints: 'all' or ['paint:harborBlue', 'figurehead:owl', …] for the paint yard;
                           fireworks: 'max' (a full hold) or { rocket, special, finale }
  fireworks(what?)         set one off now, free: peony | willow | crossette | ring | crackle | heart | star | owl | wing,
                           'finale' (a free grand finale), 'answer' (Sable's, if the Redwing is in sight);
                           no argument = what's in the hold, loaded and in the air
  journals(n, { anchor })  story: the first n journals found (0-7); anchor: true fits grandfather's anchor
  refit(tier, { open })    grandfather's anchor at refit tier 0-4 (fits the anchor too); open: biomes to
                           treat as having levels, e.g. ['rocky'], so their refit is offered (until reload)
  ship(what?)              grandfather's ship (restore.js, launch.js): 0-6 = the restoration open with that many stages
                           paid for and the boat off Port Haven's dock (at 6, docking plays the launch); 'launch' =
                           launched, Grandma aboard, at the dock at sunset; 'his' | 'own' = launched and sailed home,
                           sailing that ship; no argument = where it stands. Finish the story first: journals(7)
  crew(what?)              his old crew (crew.js): 'deal' = Grandma's cards given (the restoration opened too);
                           an id (hattie | bram | wren | chips | ingrid | pip) = the boat at their port's dock, ready to
                           dock; 'all' = all six helped, keepsakes and all; no argument = where each of them stands
  rival(chapter)           the rival captain: jump to a chapter (same as tidewake.rival.debug)
  eruption(what?)          the mountain behind Saltmarsh Harbor: 'omen' = Journal IV found and the boat at Saltmarsh's
                           dock, ready to dock and wait for a rumble; 'rumble' = one now (docked there); 'call' = it
                           wakes, with the boat at sea in sight of it; 1 | 2 | 3 = the run, at the start of that trip;
                           'done' = the run over (the beach, the moved port); 'jetty' = the boat at Saffron Reach's
                           jetty; 'none' = all of it undone; no argument = where it stands, the run, both docks
  refugees(what?)          New Saltmarsh's quests and looks, once the mountain is done (await eruption('done') and close
                           its cards): 0-5 = that many of the refugees' quests done (the town drawn at that look: 0-1 the
                           camp, 2 gardens and frames, 3-4 houses and the tower, 5 the bell; the next quest on the board
                           today); 'crate' = the boat beside the nearest crate still afloat; no argument = where it stands
  evacuate({ badly, seed })  the test pilot sails the whole run from the call (async) and says what each trip cost:
                           the share of the hull to fireballs, the great wave and the sea, hits, near misses, sinkings.
                           badly: straight lines under full sail and the wave from astern (else it dodges and reefs)
  rogue(from?, { severity })  send a rogue wave at the boat now, anywhere: from = degrees off the bow it comes
                           from (negative = port; none = picked), severity 1-3 = how big. rogue('state') =
                           the wave out there, the clock, what the last one cost, growlers in sight
  cross({ zone, from, badly, seed, waves })   a test pilot sails one crossing of a rough zone (reach | rip) and says
                           what it cost: the share of the hull, and how much of it was waves, battering, bow slams
                           and ice. badly: full sail and side-on to the waves (else reefed and bow-on); from: the
                           side to come in from, in degrees (cross({ zone, sides: true }) lists the open ones); waves: false = none
  income({ hours, seed, gear }) what a late-game captain earns an hour (debug-income.js; gear: 0-3, the diving gear): a test captain works the real quest
                           boards with everything charted and sails to the nearest stop; gold an hour by source, where the
                           time went, what each kind of job paid. Set up a late game first: give({ upgrades: 'max' }),
                           journals(7, { anchor: true }), refit(4). income('flotsam') = salvage adrift a kilometre
  sea(kind?, { at })       the living sea: bring on whale | dolphins | turtles | bottle | castaway | bloom | iceberg |
                           waterspout | ghostShip | aurora now (a castaway makes it a clear day first;
                           the bloom and the ghost ship make it night first;
                           the northern lights make it a clear night, and move the boat to the cold north if it is
                           not there: step(35) to see them at their brightest);
                           no argument = what's out there, the next roll, bounties, the log, the ghost's chain.
                           at: { ahead, side } puts it that many metres ahead and to the right instead
  music(cue?, intensity?)  the score: no argument = what's playing (cue, intensity, layers, key, bar); a cue's name
                           (music('?') lists them) plays it whatever the game wants, at intensity 0-3 if given;
                           music(null) = silence; music('game') hands it back. Changes come on the next bar line
  ashore(where?)           go ashore on an island (async); no argument = grandfather's wreck
  critters(what?, n?)      ashore on a generated island: no argument = its crabs and gulls and what each is doing;
                           'crab' = stand you in front of crab n's line, facing it; 'gull' = on gull n's patch, with
                           the gull about to dive
  flower(what?)            the pressed-flower book: no argument = this island's flower (ashore), and what's picked and pressed;
                           'by' = stand you a step from it, facing it (E picks it); 'pick' = and pick it
  ridge(what?)             the ridge walk (async): 'ruivo' = ashore on Spindle Highlands, a step short of Pico Ruivo's
                           top (walk on to start the report); 'nest' = by the chest at the Ninho da Manta; 'told' = the
                           report handed in (the chart's trail, the dome, the log); 'forget' = all of it taken back
  moves(at?)               the test level (async): every move of Phase 17 in a row. No argument = go ashore on it, or say
                           where you stand; a ladder's id (l1 to l7) = stand at its foot, facing it;
                           a boulder's id (b1 to b4) = put it back and stand behind it;
                           a vine's id (v1 to v5) = stand where you jump to it (v3, v4: hang on it);
                           on an island about them, a waterfall's (w0) = at its foot, a cave's (cave0) = before its mouth;
  tumbledown(at?)          Tumbledown Key (async): ashore on it; 'idol' = in the court beside the idol; a lantern's id
                           (t-l0 to t-l6) = beside it. There, moves() and run() work on its own ladders, boulder, vines and run
  frostspire(at?)          Frostspire (async): ashore on it; 'summit' = on the summit beside the tongue (E slides you off, and
                           the avalanche comes); 'slide' = at the fall's foot, the snow coming; a lantern's id (foot, low,
                           balcony, half, shoulder, toothFoot, tooth) = beside it. There, run() works on the avalanche
  yeti(at?)                the Yeti's island (async; Phase 20): ashore on it, at the rowboat ('beach');
                           'plateau' = by the plateau's lantern, him angry; { knots: n } = there with n knots untied
                           ({ knots: 5 }: untie the last yourself, and the freeing is kept on the save);
                           'freed' = there as the last knot comes off (the scene plays; nothing saved); 'home' = there
                           with him sat on his rim, as on a later landing; { stage } = the save's record set to
                           none | heard | freed | told (no landing). Says how the fight and the save's record stand
  oldSaltmarsh(at?)        Old Saltmarsh, the level (async): ashore on it, the mountain woken and the tempered chain fitted
                           if they weren't; seeds | charts | tools | bell = a step from that quest's spot; a lantern's id
                           (os-l0 to os-l5) = beside it. Says the spots and which quest items wait at them
  run(what?)               the test gully (async): a boulder run. No argument = go ashore on it, beside the idol, or say
                           how the run stands; 'ice' = the ice gully instead (a mouth, a plunge, an avalanche: Phase 19),
                           'stone' = back to the first; 'go' = take the idol (or go over the mouth) now; 'auto' = a test
                           runner plays it (step() to watch); 'coins' = one that goes for the coins; 'miss' = one that
                           gets every third obstacle wrong; 'reset' = everything put back
  town(port?, at?, look?)  a port's town on foot (async; Phase 22.2, drawn plainly): docks there if you aren't, then the port
                           screen's "Step ashore". at: 'pier' | 'top' (the bench's spot) | a place (shipwright | paint |
                           chandler | board | tailor | grandma). Walking it, no argument: where you are, the prompt, the places.
                           look: 0-3, for 'New Saltmarsh' (the mountain woken if it wasn't): the camp, the gardens, the houses, the bell
  dive(what?, opts?)       under the keel (async): no argument = the test tank, one of
                           everything (already down: how the dive stands); reef | kelp | wreck | ice = a made-up site of that
                           kind, { band: easy | medium | hard }; a real site's id (divesites() lists them) = that site;
                           line | bell | column | stalk | chain | current | crack | chest | edge = stand there on this site;
                           shoal | ray | octopus | seahorses | clam | turtleAsleep | seal | eye | jelly | moray = by what
                           lives there (23.5; on the moray's doorstep: stand still); { overhead: whale | dolphins | turtles };
                           { tier: 1-3 } = the gear worn, { air: seconds } = the dial. Out of air hauls you up to the helm
  divesites(where?, opts?) the dive sites at sea (Phase 23.6), by the game's own way in: no argument = all of them, what each is
                           called, the gear it needs, its record; an id or a kind = the boat stopped beside it (E dives);
                           'near' = the nearest; 'forget' = the gear and every record gone. { gear: 0-3 } = own that tier,
                           { off: metres } = how far from its middle (150 = just in sight of it)
  honours(what?)           Phase 21: no argument = the table (earned and when, how far along, what each rule reads);
                           'reset' = the record emptied: the next look is an old save's, told of in one banner at the helm
  honour(id)               earn one by its proof (the smallest change to the save that earns it), banner and all
${FAR_HELP}
  weather(type)            clear | breezy | cloudy | rain | storm | fog
  wind(to?, strength?)     the wind by hand: a compass bearing it blows towards (0 = north, 90 = east) and how hard
                           (0.55 a fog's, 1.45 a storm's); 'spin' keeps turning it (0.3 rad/s, or wind('spin', rate)), to
                           see that no foam races; 'free' lets it go; no argument says how it stands, and the foam's drift
  time(t)                  time of day, 0-1 (0.25 dawn, 0.5 noon, 0.75 dusk)
  profile()                draw one frame and count it: draw calls, triangles, lights, and what is in view by kind
  bench(frames?)           time drawing the current view: ms a frame, with the graphics card's work included
  passes(opts?)            what each part of the current view costs, in ms a frame, by drawing it with and without: shadow
                           maps, ink hulls, see-through things, the sea, each pass of the effects; and what 75% size saves
  views(opts?)             ten fixed views timed one after another at 2048×1536 (async, a minute, starts a test voyage of its
                           own): the renderer's budget (docs/rendering-plan.md). { only: ['port, day'], size: [w, h], parts: false }
  foot(opts?)              every town you can walk, a whole frame on foot at the board and at the pier, by night: draws and triangles by
                           part (town, trees, you, ship, other islands, the rest) and ms (async, 20 s, a test voyage of its own).
                           It counts the quality the page was loaded with. { only: ['Port Haven'], spots: ['pier'], frames: 0, detail: true }
  pace({ ms, seconds })    pretend frames take that long (a number, or a function of the seconds gone and the size drawn at): when High's drawn size changed, and to what
  backupSave()             copy the real save aside (start() does this for you)
  restoreSave()            put it back and reload to the title; always finish with this`;

export function installDebug(game) {
  const g = game;

  const island = (where) => {
    if (where && typeof where === 'object') return where;
    const list = g.world.islands;
    const I = typeof where === 'number' ? list[where] : list.find((x) => x.name?.toLowerCase() === String(where).toLowerCase());
    if (!I) throw new Error(`No island "${where}". Try an id 0-${list.length - 1} or a name such as "${list[1]?.name}".`);
    return I;
  };

  /** "Name (id), 340 m": the closest island to a point. */
  const nearest = (x, z) => {
    let best = null, bd = Infinity;
    for (const I of g.world.islands) {
      const d = Math.hypot(I.x - x, I.z - z) - (I.r || 0);
      if (d < bd) { bd = d; best = I; }
    }
    return best ? `${best.name} (${best.id}), ${Math.max(0, Math.round(bd))} m` : null;
  };

  const api = {
    help() { console.log(HELP); return HELP; },

    state() {
      const s = g.state, b = g.boat;
      return {
        mode: g.mode, paused: !!g.paused,
        x: round(b.pos.x), z: round(b.pos.z), heading: round(b.heading, 2), speed: round(b.speed || 0),
        banked: s.banked, cargo: s.cargo, health: round(s.health),
        upgrades: { ...s.upgrades },
        day: s.day, dayT: round(s.dayT, 2), weather: g.weather.type,
        story: s.story.chapter, journals: s.story.journals.length, anchor: s.story.flags.anchor || null,
        rival: s.rival.chapter, quests: s.quests.active.length,
        near: nearest(b.pos.x, b.pos.z),
      };
    },

    backupSave() {
      const raw = localStorage.getItem(SAVE_KEY);
      if (raw != null) localStorage.setItem(BACKUP_KEY, raw);
      return raw != null;
    },
    /**
     * Put the backed-up save back and reload to the title. The game saves the
     * voyage when the tab closes mid-sail, which would write the test state
     * over the save just restored, so this leaves 'sailing' first.
     */
    restoreSave({ reload = true } = {}) {
      const raw = localStorage.getItem(BACKUP_KEY);
      g.mode = 'title';
      if (raw != null) {
        localStorage.setItem(SAVE_KEY, raw);
        localStorage.removeItem(BACKUP_KEY);
      }
      if (reload) setTimeout(() => location.reload(), 0);
      return raw != null;
    },

    start(profile = null) {
      if (localStorage.getItem(BACKUP_KEY) == null) api.backupSave();
      g.startNew(profile);
      g.ui.storyStep?.(Infinity); // skip the prologue cards
      g.setPaused(false);
      return api.state();
    },

    step(seconds = 1, dt = 1 / 60) {
      if (g.paused) g.setPaused(false);
      for (let n = Math.max(1, Math.round(seconds / dt)); n > 0; n--) g.update(dt);
      return api.state();
    },

    /** Draw the view as it stands, for a picture: with TAA, as it looks once it has come to rest (a frame alone is `draw`, for timing). */
    frame() {
      g.fx.update(g, g.view);
      g.fx.settle(g.view, 1 / 60);
    },
    draw() {
      g.fx.update(g, g.view);
      g.fx.render(g.view, 1 / 60);
    },

    teleport(where, off = 120) {
      // a rough zone: the middle of its worst water, on the side nearest Port Haven
      const Z = typeof where === 'string' ? SEA_ZONES.find((r) => r.severity && r.id === where) : null;
      if (Z) {
        const mid = (Z.inner + Z.outer) / 2;
        const c = Z.edge ? { x: 300, z: Z.inner + 150 } : { x: Z.x - (Z.x / Math.hypot(Z.x, Z.z)) * mid, z: Z.z - (Z.z / Math.hypot(Z.x, Z.z)) * mid };
        api.teleport(c, 0);
        g.boat.heading = Z.edge ? 0 : Math.atan2(Z.x - c.x, Z.z - c.z);
        return api.state();
      }
      const at = island(where);
      const reach = (at.bound || at.r || 0) + off;
      const to = at.dock || null;
      // prefer the side the dock is on, then sweep round the island for open water
      const a0 = to ? Math.atan2(to.z - at.z, to.x - at.x) : 0;
      for (let k = 0; k < 32; k++) {
        const a = a0 + (k % 2 ? -1 : 1) * Math.ceil(k / 2) * 0.2;
        const x = at.x + Math.cos(a) * reach, z = at.z + Math.sin(a) * reach;
        if (g.world.heightAt(x, z) > -2 || g.world.rockHit(x, z, 8)) continue;
        g.boat.place(x, z, Math.atan2(at.x - x, at.z - z));
        g.boat.speed = 0;
        g.streamer.buildAll(x, z);
        if (g.mode === 'title') g.beginSailing();
        return api.state();
      }
      throw new Error('No open water found there; try a larger offset.');
    },

    /** The sea zones' reading at the boat (sea-zones.js), and the weather it has to work with. */
    honours(what) {
      if (what === 'reset') { g.honours.reset(); return 'emptied: the next look enters what the save proves, quietly'; }
      return honoursTable(g);
    },
    honour(id) { return g.honours.earn(id); },

    /** Past the edge of the chart (far.js, debug-far.js): his ship in the far sea, the crossing, or how it stands. */
    far(at, n) { return farDebug(g, at, n); },

    zone() {
      const b = g.boat.pos, s = seaAt(b.x, b.z);
      return {
        band: bandAt(b.x, b.z), zone: s.zone, fromPortHaven: Math.round(Math.hypot(b.x, b.z)),
        shallow: round(s.shallow, 2), open: round(s.open, 2),
        rough: round(s.rough, 2), severity: s.severity, roughZone: s.roughZone, name: s.roughZone ? SEAS[s.roughZone] : null,
        wave: round(s.wave, 2), swell: round(s.swell, 2), swellFloor: round(s.floor, 2),
        swellNow: round(swellAt(s, g.weather.p.swell), 2), // what the bow slams and the camera feel
        // what the sea takes here with this sail up: hull points a kilometre, and a second at this speed
        hullPerKm: round(roughWear(s, g.boat.sailLevel, g.upv.keel) * 1000 * g.boat.maxHealth, 1),
        hullPerSecond: round(roughWear(s, g.boat.sailLevel, g.upv.keel) * Math.max(Math.abs(g.boat.speed), ROUGH.drift) * g.boat.maxHealth, 3),
        weather: g.weather.type, weatherFor: Math.round(g.weather.timer),
      };
    },

    give({ gold, cargo, health, upgrades, paints, fireworks } = {}) {
      const s = g.state;
      if (fireworks) {
        const want = fireworks === 'max' ? { rocket: FIREWORKS.hold - 8, special: 8, finale: FIREWORKS.finales } : fireworks;
        for (const k of ['rocket', 'special', 'finale']) if (want[k] != null) s.fireworks[k] = Math.max(0, Math.floor(want[k]));
        g.fireworks.settle();
      }
      if (paints) for (const k of paints === 'all' ? PAINTS.map(keyOf) : paints) if (!s.paints.includes(k)) s.paints.push(k);
      if (gold != null) s.banked += gold;
      if (cargo != null) s.cargo += cargo;
      if (upgrades) {
        for (const U of UPGRADES) {
          const want = upgrades === 'max' ? U.tiers.length - 1 : upgrades[U.key];
          if (want != null) s.upgrades[U.key] = Math.max(0, Math.min(U.tiers.length - 1, want));
        }
        g.applyUpgrades();
      }
      s.health = health ?? (upgrades ? g.boat.maxHealth : s.health);
      return api.state();
    },

    journals(n = 0, { anchor = false } = {}) {
      const S = g.story.S;
      n = Math.max(0, Math.min(ROMAN.length, n));
      S.journals = ROMAN.slice(0, n);
      S.chapter = n + 1;
      if (n >= 1) { g.state.upgrades.spyglass = Math.max(1, g.state.upgrades.spyglass || 0); g.applyUpgrades(); }
      if (anchor) S.flags.anchor = 'fitted';
      g.syncAnchor();
      g.story.syncCamps();
      return api.state();
    },

    refit(tier = 0, { open = [] } = {}) {
      for (const b of open) ASHORE_BIOMES.add(b);
      g.story.S.flags.anchor = 'fitted';
      g.story.S.flags.refit = null;
      g.state.upgrades.anchor = Math.max(0, Math.min(REFITS.length - 1, tier));
      g.syncAnchor();
      g.quests.version++;
      return { tier: g.refits.tier, landable: [...ASHORE_BIOMES], next: g.refits.next?.label || null, blocker: g.refits.blocker() };
    },

    rival(chapter) { return g.rival.debug(chapter); },

    /** His old crew (crew.js): deal Grandma's cards, sail to one of them, or find them all. */
    crew(what) {
      const Cr = g.crew;
      if (what != null) {
        if (g.mode === 'title') g.beginSailing();
        if (g.mode === 'docked') g.setSail();
        g.restore.R.open = true;
        Cr.deal();
        if (what === 'all') for (const M of CREW) { Cr.C[M.id] = 'done'; g.unlockCosmetic(M.keepsake, 'crew'); }
        else if (what !== 'deal') {
          const M = crewById(what);
          if (!M) throw new Error(`crew(${what})? Try 'deal', 'all' or one of ${CREW.map((x) => x.id).join(', ')}.`);
          g.placeAtDock(Cr.port(M)); g.boat.speed = 0; g.dockCooldown = 0;
        }
        g.quests.version++;
      }
      return { crew: { ...Cr.C }, quests: g.quests.active.filter((q) => q.crew).map((q) => ({ id: q.id, type: q.type, state: q.state, target: g.quests.target(q)?.label })), aboard: Cr.aboard.map((M) => M.id) };
    },

    /** Grandfather's ship (restore.js, launch.js): jump to a stage of her restoring, her launch, or a ship to sail. */
    ship(what) {
      const R = g.restore.R, L = g.launch, home = g.world.home;
      if (what != null) {
        if (g.mode === 'title') g.beginSailing();
        if (g.mode === 'docked') g.setSail();
        R.open = true; R.have = false;
        if (Number.isInteger(what)) { R.stage = Math.max(0, Math.min(6, what)); R.sail = 0; L.setShip('own'); }
        else if (what === 'launch') { R.stage = 6; L.scene = { S: null }; g.mode = 'docked'; g.dockedIsland = home; L.finish(); }
        else if (what === 'his' || what === 'own') { R.stage = 7; R.sail = 2; L.setShip(what); }
        else throw new Error(`ship(${what})? Try 0-6, 'launch', 'his' or 'own'.`);
        if (what !== 'launch') { g.placeAtDock(home); g.boat.speed = 0; g.dockCooldown = 0; }
        g.quests.version++;
      }
      return { stage: R.stage, sail: R.sail, ship: R.ship, aboard: L.aboard, playing: L.playing, scale: g.boat.sizeScale, card: g.restore.card() };
    },

    /** The mountain behind Saltmarsh Harbor (eruption.js, debug-eruption.js): jump to a stage, or say where it stands. */
    eruption(what) {
      const E = g.eruption, A = E.from, B = E.to;
      if (what === 'rumble') {
        if (g.mode !== 'docked' || g.dockedIsland !== A) throw new Error(`Dock at ${A.name} first: eruption('omen'), then dock.`);
        E.rumble();
      } else if (what === 'jetty') { g.placeAtDock(B); g.boat.speed = 0; g.dockCooldown = 0; if (g.mode === 'title') g.beginSailing(); }
      else if (what != null) jumpTo(g, what, (n) => api.journals(Math.max(n, g.state.story.journals.length)));
      return standing(g);
    },

    /** Old Saltmarsh, the level (ashore/saltmarsh.js, debug-eruption.js): ashore on it, or a step from one of its spots. Async. */
    oldSaltmarsh(at) { return oldSaltmarsh(g, api, at); },

    /** The refugees' quests and the new town's looks (eruption-quests.js, debug-eruption.js). */
    refugees(what) { return refugees(g, what); },

    /** Under the keel (debug-dive.js): the test tank, a made-up site or a real one, a spot on it, the gear and the dial. Async. */
    dive(what, opts) { return dive(g, what, opts); },
    /** The dive sites at sea (debug-dive.js): the boat beside one, the gear owned, how each stands. */
    divesites(where, opts) { return diveSites(g, where, opts); },
    /** On foot in a port's town (debug-town.js); `await` it. */
    town(port, at, look) { return town(g, port, at, look); },

    /** The test pilot (debug-eruption.js): the whole run, and what each trip cost the hull. Async. */
    evacuate(opts = {}) { return evacuate(g, opts); },

    /** Fireworks (fireworks.js): set one off without spending a shell, or say what is aboard. */
    fireworks(what) {
      const F = g.fireworks;
      if (what === 'finale') { if (!F.finale({ free: true })) throw new Error('A grand finale is already going.'); }
      else if (what === 'answer') { if (!F.reply()) throw new Error("Sable can't answer: the Redwing isn't in sight, or Sable is busy."); }
      else if (what != null) {
        if (![...KINDS, ...SPECIALS].includes(what)) throw new Error(`No firework "${what}". Try: ${[...KINDS, ...SPECIALS].join(', ')}, finale, answer.`);
        F.launch(what);
      }
      return F.debugState();
    },

    /** A rogue wave now (rough-water.js). It needs open water all the way in. */
    rogue(from = null, { severity = 3 } = {}) {
      const R = g.rough;
      if (from === 'state') return R.debugState();
      R.clear();
      if (!R.launch(severity, from == null ? null : (from * Math.PI) / 180)) throw new Error('No room for a rogue wave here: land in the way.');
      api.step(1 / 60);
      return R.debugState();
    },

    /** The test pilot (debug-pilot.js): one crossing of a rough zone, and what it cost the hull. */
    cross(opts = {}) {
      if (opts === 'sides') opts = { sides: true };
      const Z = SEA_ZONES.find((r) => r.id === (opts.zone || 'reach'));
      if (opts.sides) return openSides(g, Z).map((a) => Math.round((a * 180) / Math.PI));
      return crossing(g, { ...opts, from: opts.from == null ? undefined : (opts.from * Math.PI) / 180, zone: Z?.id });
    },

    /** Late-game income (debug-income.js): gold an hour by source, for setting Phase 10's prices. */
    income(opts = {}) {
      if (opts === 'flotsam') return measureFlotsam(g);
      return lateGameIncome(g, opts);
    },

    sea(kind, { at = null } = {}) {
      const se = g.seaEvents;
      if (kind == null) return se.debugState();
      if ((kind === 'ghostShip' || kind === 'bloom' || kind === 'aurora') && g.env.night < 0.6) { api.time(0); api.step(0.1); }
      if (kind === 'castaway' && g.env.night > 0.2) { api.time(0.6); api.step(0.1); }
      if (kind === 'castaway') api.weather('clear');
      if (kind === 'aurora') {
        // the lights need the cold north and a clear sky, or they go out at once
        api.weather('clear');
        const W = g.seaWorld;
        if (se.region !== 'cold') {
          const spot = [0, 1, -1, 2, -2, 3, -3].flatMap((i) => [0.62, 0.7, 0.8].map((k) => ({ x: g.boat.pos.x * 0.5 + i * 500, z: -W.half * k }))).find((p) => openWater(W, p.x, p.z, 150));
          if (!spot) throw new Error('No open water found in the cold north: debug.teleport() to a northern island first.');
          api.teleport(spot, 0);
        }
      }
      if (!se.spawn(kind, { say: false })) throw new Error(`No "${kind}" here: unknown kind, one the far sea hasn't got, or no open water off the bow.`);
      if (at) {
        const b = g.boat, a = se.live.actor, f = at.ahead ?? 120, r = at.side ?? 0;
        const dx = b.pos.x + Math.sin(b.heading) * f - Math.cos(b.heading) * r - a.pos.x, dz = b.pos.z + Math.cos(b.heading) * f + Math.sin(b.heading) * r - a.pos.z;
        a.pos.x += dx; a.pos.z += dz;
        for (const t of a.line || []) { t.x += dx; t.z += dz; } // the turtles are placed one by one
      }
      return se.debugState();
    },

    /** Resolves once the level is in; it waits on a real fade, so `await` it. */
    async ashore(where) {
      if (where == null) { api.teleport(g.world.wreck, 60); await g.ashore.enterWreck(); }
      else { const I = island(where); g.story.S.flags.anchor = 'fitted'; api.teleport(I, 40); await g.ashore.enter(I); }
      return api.state();
    },

    /** Ashore: the island's crabs and gulls (ashore/critters.js); 'crab' or 'gull' puts you by the nth. */
    critters(what, n = 0) {
      const A = g.ashore, K = A.critters;
      if (!A.active || !K) return 'No crabs or gulls here: go ashore on a generated island first (debug.ashore).';
      const put = (x, z, yaw) => { A.ctl.teleport(x, g.ashore.level.groundAt(x, z) + 0.1, z, yaw); A.cam.snap(A.ctl, yaw); A.lastGroundY = A.ctl.pos.y; };
      const c = K.crabs[n], b = K.gulls[n];
      if (what === 'crab' && c) {
        const nx = (c.bz - c.az) / c.len, nz = -(c.bx - c.ax) / c.len;
        put((c.ax + c.bx) / 2 + nx * 2.4, (c.az + c.bz) / 2 + nz * 2.4, Math.atan2(-nx, -nz));
      } else if (what === 'gull' && b) {
        put(b.x + b.r * 0.4, b.z, 0);
        b.wait = 0.5;
      } else if (what) return `No ${what} ${n} here (${K.crabs.length} crabs, ${K.gulls.length} gulls).`;
      const p = A.ctl.pos;
      return {
        me: { x: round(p.x, 1), y: round(p.y, 1), z: round(p.z, 1), grounded: A.ctl.grounded },
        crabs: K.crabs.map((k) => ({ id: k.id, place: k.place, state: k.state, x: round(k.x, 1), z: round(k.z, 1), alert: round(k.alert, 2), away: round(Math.hypot(k.x - p.x, k.z - p.z), 1) })),
        gulls: K.gulls.map((k) => ({ id: k.id, place: k.place, state: k.state, asleep: k.asleep, r: round(k.r, 1), wait: round(k.wait, 1), away: round(Math.hypot(k.x - p.x, k.z - p.z), 1), up: round(k.py - k.y, 1) })),
      };
    },

    /** The pressed-flower book (ashore/flower-play.js): where this island's flower is; 'by' stands you beside it, 'pick' picks it too. */
    flower(what) {
      const A = g.ashore, P = A.picking, F = P?.F, book = g.state.home?.flowers || {};
      if (A.active && F && (what === 'by' || what === 'pick')) {
        const x = F.x + 0.9, yaw = Math.atan2(F.x - x, 0); // (facing it)
        A.ctl.teleport(x, F.y + 0.1, F.z, yaw); A.cam.snap(A.ctl, yaw); A.lastGroundY = A.ctl.pos.y;
        if (what === 'pick') P.pick();
      }
      const p = A.active ? A.ctl.pos : null;
      return {
        here: F ? { kind: F.kind, place: F.place, x: round(F.x, 1), y: round(F.y, 1), z: round(F.z, 1), away: p ? round(Math.hypot(F.x - p.x, F.z - p.z), 1) : null, busy: P.busy } : null,
        picked: { ...book.picked }, pressed: { ...book.pressed },
      };
    },

    /**
     * The test level (ashore/moves.js): every move of Phase 17 in a row, on an island of its own that nothing
     * in the game leads to. A ladder's id stands you at its foot, facing it; a boulder's id (b1 to b4) puts it back
     * where it started and stands you behind it. A vine's id (v1 to v5) stands you where you jump to it, facing it
     * (v3 and v4 are caught from the vine before: you are hung on them). Says where you are, what you hold and where
     * every boulder is.
     */
    async moves(at) {
      const A = g.ashore;
      if (!A.active || !(A.level?.moves || A.level?.ladders?.length || A.level?.vines?.length || A.level?.boulders?.length || A.level?.swims?.length || A.level?.layout?.caves?.length)) { // (on a level with moves of its own, Tumbledown Key or an island about them, it works there)
        if (A.active) await A.leave();
        const b = g.boat;
        await A.enter({ id: 'moves', name: 'The proving ground', biome: 'temperate', seed: 1, x: b.pos.x + 80, z: b.pos.z }, { build: buildMovesLevel });
      }
      const L = A.level, ctl = A.ctl, l = at == null ? null : L.ladders.find((k) => k.id === at), st = at == null ? null : A.boulders.get(at);
      const vn = at == null ? null : A.vines.get(at);
      // (a waterfall to swim up: at its foot, facing it; a cave: before its first mouth, facing in)
      const sw = at == null ? null : L.swims?.find((k) => k.id === at), cv = at == null ? null : L.layout?.caves?.find((k) => k.id === at);
      if (sw) { const f = swimFrame(sw), p = swimAt(sw, sw.y0, 0, ASHORE); ctl.teleport(p.x + f.nx * 0.4, sw.y0 + 0.1, p.z + f.nz * 0.4, f.yaw); A.swims.rest = 0.6; }
      if (cv) { const q = cv.pts[0]; ctl.teleport(q.x - q.tx * 1.6, L.groundAt(q.x - q.tx * 1.6, q.z - q.tz * 1.6, cv.y + 0.5) + 0.1, q.z - q.tz * 1.6, Math.atan2(q.tx, q.tz)); }
      if (sw || cv) { A.cam.snap(ctl, ctl.yaw); A.lastGroundY = ctl.pos.y; }
      if (at != null && !l && !st && !vn && !sw && !cv) return `moves(${JSON.stringify(at)}): try a ladder's id, ${L.ladders.map((k) => k.id).join(', ')}, a boulder's, ${L.boulders.map((k) => k.id).join(', ')}, or a vine's, ${L.vines.map((k) => k.id).join(', ')}.`;
      if (vn) {
        const v = vn.v, yaw = Math.atan2(v.dx, v.dz);
        A.vines.reset();
        if (v.from) { ctl.teleport(v.from.x, v.from.y + 0.1, v.from.z, yaw); A.lastGroundY = ctl.pos.y; }
        else { ctl.teleport(v.x, v.y - v.grip - ASHORE.vine.hang, v.z, yaw); A.vines.hang(ctl, vn, -vineBase(v, ASHORE), 0, 1); }
        A.cam.snap(ctl, yaw);
      }
      if (l) {
        const f = ladderFrame(l), p = ladderGrip(l, 0, ASHORE);
        ctl.teleport(p.x + f.nx * 0.6, l.y0 + 0.1, p.z + f.nz * 0.6, f.yaw); A.cam.snap(ctl, f.yaw); A.lastGroundY = ctl.pos.y;
      }
      if (st) {
        // put back where it started, and you behind it, facing the way it goes
        A.boulders.place(st, st.b.at);
        const t = A.boulders.heading(st, 1), d = st.b.r + ASHORE.radius + 0.25, yaw = Math.atan2(t.x, t.z);
        ctl.teleport(st.x - t.x * d, st.b.y + 0.1, st.z - t.z * d, yaw); A.cam.snap(ctl, yaw); A.lastGroundY = ctl.pos.y;
      }
      const p = ctl.pos, H = ctl.ladder;
      return {
        me: { x: round(p.x, 2), y: round(p.y, 2), z: round(p.z, 2), grounded: ctl.grounded, on: ctl.groundOn?.boulder || null },
        ladder: H ? { id: H.l.id, h: round(H.h, 2), v: round(H.v, 2), mode: H.mode, sliding: H.sliding } : null,
        swim: ctl.swim ? { id: ctl.swim.l.id, y: round(ctl.swim.y, 2), u: round(ctl.swim.u, 2), v: round(ctl.swim.v, 2), mode: ctl.swim.mode } : null,
        swims: (L.swims || []).map((k) => k.id), caves: (L.layout?.caves || []).map((k) => k.id),
        pushing: ctl.push?.b.id || null,
        vine: ctl.vine ? { id: ctl.vine.v.id, a: round(ctl.vine.a * 57.3, 1), w: round(ctl.vine.w, 2), dir: ctl.vine.dir } : null,
        vines: L.vines.map((k) => k.id),
        prompt: A.prompt, ladders: L.ladders.map((k) => k.id),
        boulders: A.boulders.list.map((k) => ({ id: k.b.id, kind: k.b.kind, s: round(k.s, 2), seat: round(k.G.len, 2), x: round(k.x, 2), y: round(k.y, 2), z: round(k.z, 2), home: k.home, sunk: k.sunk, sliding: k.sliding, falling: k.falling })),
      };
    },

    /**
     * The test gully (ashore/gully.js): a boulder run on an island of its own that nothing in the game leads to.
     * 'ice' is the ice gully (a mouth, a plunge and an avalanche), 'stone' the first again. 'go' lifts the idol (or
     * goes over the mouth); 'auto', 'coins' and 'miss' hand the run to a test runner (run.js, runPilot), which plays
     * through the game's own loop; 'reset' puts everything back. Says how the run stands.
     */
    async run(what) {
      const A = g.ashore, kinds = { stone: { id: 'gully', name: 'The test gully', biome: 'temperate' }, ice: { id: 'gully-ice', name: 'The ice gully', biome: 'cold' } };
      const kind = kinds[what] ? what : null;
      // (on a level with a run of its own, Tumbledown Key, it works there, unless a gully is asked for by name)
      if (!A.active || !A.level?.run || (kind && A.island?.id !== kinds[kind].id)) {
        if (A.active) await A.leave();
        const b = g.boat, k = kind || 'stone';
        await A.enter({ ...kinds[k], kind: k, seed: 2, x: b.pos.x + 80, z: b.pos.z }, { build: buildGullyLevel });
        A.running.restart();
      }
      const K = A.running, B = K.run, P = B.Q;
      const pilots = { auto: {}, coins: { coins: true }, miss: { miss: (row, i) => i % 3 === 2 } };
      if (what != null && !kind && what !== 'reset' && what !== 'go' && !pilots[what]) return `run(${JSON.stringify(what)}): try 'ice', 'stone', 'go', 'auto', 'coins', 'miss' or 'reset'.`;
      if (what != null && !kind) {
        if (B.state !== 'idle' || what === 'reset') K.restart();
        K.pilot = pilots[what] ? runPilot(B, pilots[what]) : null;
        if (what !== 'reset') K.begin();
      }
      const p = A.ctl.pos, H = A.ctl.run;
      return {
        gully: A.island?.name, chaser: B.held.chaser, state: B.state, time: round(B.time, 2), along: round(B.s - B.from, 1), of: round(B.R.gate - B.from, 1), u: round(B.u, 2), h: round(B.h, 2),
        speed: round(B.v, 2), lead: round((B.s - B.sb) / P.speed, 2), close: round(H?.close || 0, 2), duck: !!H?.duck, stumbling: B.stumble > 0, fell: !!B.fall,
        hits: B.hits, falls: B.falls, coins: B.tally, coinsOf: B.coins.length, smashed: B.list.filter((k) => k.gone).length,
        me: { x: round(p.x, 1), y: round(p.y, 2), z: round(p.z, 1), grounded: A.ctl.grounded }, prompt: A.prompt, pilot: !!K.pilot,
        record: { ...K.record() }, unpaid: K.unpaid(),
      };
    },

    /**
     * Tumbledown Key (ashore/tumbledown.js): ashore on it, at its rowboat. 'idol' stands you in the court beside
     * the idol; a lantern's id (t-l0 to t-l6) stands you by it. Once there, moves() and run() work on its own
     * ladders, boulder, vines and run. Says where you are and how the island's record stands.
     */
    async tumbledown(at) {
      const A = g.ashore, I = g.world.tumbledown;
      if (!A.active || A.island !== I) {
        if (A.active) await A.leave();
        await api.ashore(I.id);
      }
      const L = A.level, ctl = A.ctl, lamp = L.checkpoints.find((c) => c.id === at);
      if (at != null && at !== 'idol' && !lamp) return `tumbledown(${JSON.stringify(at)}): try 'idol' or a lantern, ${L.checkpoints.map((c) => c.id).join(', ')}.`;
      if (at === 'idol') A.running.restart();
      if (lamp) { ctl.teleport(lamp.x + 0.8, lamp.y + 0.1, lamp.z + 0.8, 0); A.cam.snap(ctl, 0); A.lastGroundY = ctl.pos.y; }
      const p = ctl.pos;
      return { island: `${I.name} (${I.id})`, me: { x: round(p.x, 1), y: round(p.y, 2), z: round(p.z, 1), grounded: ctl.grounded }, prompt: A.prompt, run: A.running.run?.state, record: { ...A.progress(I) }, idol: (g.state.wardrobe || []).includes(L.idol.cosmetic) };
    },

    /**
     * Frostspire (ashore/frostspire.js): ashore on it, at its rowboat. 'summit' stands you on the summit a step back
     * from the tongue, the avalanche waiting; 'slide' puts you at the fall's foot with it coming (the plunge done);
     * a lantern's id stands you by it. Once there, run() works on the avalanche. Says where you are and how the run
     * and the island's record stand.
     */
    async frostspire(at) {
      const A = g.ashore, I = g.world.islands.find((K) => K.landmark === 'frost');
      if (!A.active || A.island !== I) {
        if (A.active) await A.leave();
        await api.ashore(I.id);
      }
      const L = A.level, ctl = A.ctl, K = A.running, lamp = at === 'summit' || at === 'slide' ? null : L.checkpoints.find((c) => c.id === at);
      if (at != null && at !== 'summit' && at !== 'slide' && !lamp) return `frostspire(${JSON.stringify(at)}): try 'summit', 'slide' or a lantern, ${L.checkpoints.map((c) => c.id).join(', ')}.`;
      if (at === 'summit' || at === 'slide') {
        K.restart();
        const M = L.run.mouth, b = L.run.back, yaw = Math.atan2(M.x - b.x, M.z - b.z);
        ctl.teleport(M.x - Math.sin(yaw) * 0.7, M.y + 0.1, M.z - Math.cos(yaw) * 0.7, yaw); A.cam.snap(ctl, yaw); A.lastGroundY = ctl.pos.y;
      }
      if (at === 'slide') {
        // (over the top, and down the fall at once: the rules' own plunge, stepped here)
        K.begin();
        for (let n = 0; n < 1200 && K.run.state === 'plunge'; n++) K.run.update(1 / 60, ctl, {});
        A.cam.snap(ctl, ctl.yaw);
      }
      if (lamp) { K.restart(); ctl.teleport(lamp.x + 0.6, lamp.y + 0.1, lamp.z + 0.6, 0); A.cam.snap(ctl, 0); A.lastGroundY = ctl.pos.y; }
      api.step(1 / 60);   // (one frame, for the prompt)
      const p = ctl.pos, B = K.run;
      return {
        island: `${I.name} (${I.id})`, me: { x: round(p.x, 1), y: round(p.y, 2), z: round(p.z, 1), grounded: ctl.grounded }, prompt: A.prompt,
        run: B.state, lead: B.state === 'run' ? round((B.s - B.sb) / B.Q.speed, 2) : null, record: { ...(A.progress(I).run || {}) },
        parka: (g.state.wardrobe || []).includes(L.keepsake.cosmetic),
      };
    },

    /**
     * The Yeti's island (ashore/yeti.js): ashore on it, at its rowboat ('beach', or no argument). 'plateau' stands you
     * by the plateau's lantern with him angry; { knots: n } with n of his knots untied (untying the last there frees
     * him as in play, and that is saved); 'freed' with the last knot just off and the freeing playing (nothing saved);
     * 'home' with him sat on his rim. { stage } sets state.yeti.stage and nothing else. Says where you are and how the
     * fight stands.
     */
    async yeti(at) {
      const A = g.ashore, I = g.world.islands.find((K) => K.yeti);
      if (!I) return 'No Yeti\'s island in this world.';
      if (at && typeof at === 'object' && 'stage' in at) {
        if (!['none', 'heard', 'freed', 'told'].includes(at.stage)) return `yeti({ stage }): none, heard, freed or told; not ${JSON.stringify(at.stage)}.`;
        g.state.yeti.stage = at.stage;
        if (at.stage === 'none' || at.stage === 'heard') g.state.yeti.best = null;
        else g.state.yeti.best ??= 0;
        g.quests.version++;
        return { record: { ...g.state.yeti } };
      }
      const fresh = !A.active || A.island !== I;
      if (fresh) {
        if (A.active) await A.leave();
        await api.ashore(I.id);
      }
      const L = A.level, ctl = A.ctl, F = L.fight?.F, T = L.yeti;
      const n = typeof at === 'object' && at ? at.knots : null;
      if (at != null && at !== 'beach' && at !== 'plateau' && at !== 'freed' && at !== 'home' && !Number.isInteger(n)) return `yeti(${JSON.stringify(at)}): try 'beach', 'plateau', { knots: n } (0 to ${F.knots.length}), 'freed', 'home' or { stage }.`;
      const put = (x, y, z, yaw) => { ctl.teleport(x, y + 0.2, z, yaw); A.cam.snap(ctl, yaw); A.lastGroundY = ctl.pos.y; };
      if (at === 'beach' && !fresh) { F.reset(false); put(L.spawn.x, L.spawn.y, L.spawn.z, L.spawn.yaw ?? 0); }
      if (at === 'plateau' || at === 'freed' || at === 'home' || Number.isInteger(n)) {
        const free = at === 'freed' || at === 'home';
        L.fight.set({ knots: Math.max(0, Math.min(F.knots.length, n || 0)), freed: free, home: at === 'home', angry: !free });
        put(T.lantern.x, T.lantern.y, T.lantern.z, T.lantern.yaw);
      }
      const p = ctl.pos;
      return {
        island: `${I.name} (${I.id}), was ${YETI.was}`, me: { x: round(p.x, 1), y: round(p.y, 2), z: round(p.z, 1), grounded: ctl.grounded }, prompt: A.prompt,
        fight: { state: F.state, stage: F.stage, knots: F.knots.map((k) => (k.untied ? 'untied' : k.done > 0 ? round(k.done, 1) : 'tied')).join(' '), kneel: F.kneel, mittens: F.mittens, tries: F.tries, balls: F.balls.length, rollers: F.rollers.length },
        record: { ...g.state.yeti },
      };
    },

    /**
     * The ridge walk (ashore/ridge.js), an easter egg. Ashore on Spindle Highlands: 'ruivo' stands you just short of
     * Pico Ruivo's top (walk on a step to start the report), 'nest' by the chest at the Ninho da Manta. 'told' hands the
     * report in as if you had docked at Port Haven; 'forget' takes back the report, the log's entry, the barrete and
     * the chest. No argument: where it stands.
     */
    async ridge(what) {
      const A = g.ashore, R = g.quests.Q.reports, I = g.world.islands.find((K) => K.secret === 'ridge');
      if (what === 'ruivo' || what === 'nest') {
        if (!A.active || A.island !== I) await api.ashore(I.id);
        const L = A.level, t = what === 'ruivo' ? L.report : L.chests[0];
        const back = what === 'ruivo' ? t.from : { x: t.x + Math.sin(t.yaw) * 1.0, z: t.z + Math.cos(t.yaw) * 1.0 };   // (the chest faces the nest's middle)
        const yaw = Math.atan2(back.x - t.x, back.z - t.z) + Math.PI;
        A.ctl.teleport(back.x, L.groundAt(back.x, back.z) + 0.1, back.z, yaw); A.cam.snap(A.ctl, yaw); A.lastGroundY = A.ctl.pos.y;
      } else if (what === 'told') {
        if (!R.ridge) R.ridge = { state: 'active', port: g.world.home.id, day: g.state.day || 1 };
        await g.reports.handIn('ridge', g.world.islands[R.ridge.port]);
      } else if (what === 'forget') {
        delete R.ridge;
        delete g.seaEvents.S.seen.ridge;
        g.state.wardrobe = (g.state.wardrobe || []).filter((id) => id !== 'hat:barrete');
        if (g.state.ashore[I.id]) g.state.ashore[I.id].chest = false;
        g.quests.version++;
      } else if (what != null) return `ridge(${JSON.stringify(what)}): try 'ruivo', 'nest', 'told' or 'forget'.`;
      return { island: `${I.name} (${I.id})`, report: R.ridge || null, walked: g.seaEvents.S.seen.ridge || null, hat: (g.state.wardrobe || []).includes('hat:barrete'), shown: revealed(R, 'ridge') };
    },

    weather(type) { g.weather.set(type, true); g.ocean.settleFoam(); return g.weather.type; },
    /** The wind, by hand: where it blows (a compass bearing) and how hard; 'spin' keeps turning it; 'free' lets it go. */
    wind(to, strength) {
      const W = g.weather, deg = (a) => Math.round(bearingDeg(a));
      if (to === 'free') W.holdWind();
      else if (to === 'spin') W.holdWind({ spin: Number.isFinite(strength) ? strength : 0.3, strength: W.windHeld?.strength });
      else if (to != null) {
        if (!Number.isFinite(to)) return `wind(${JSON.stringify(to)}): a compass bearing it blows towards (0 = north, 90 = east), 'spin' or 'free'.`;
        W.holdWind({ angle: Math.PI - (to * Math.PI) / 180, strength: Number.isFinite(strength) ? strength : W.windHeld?.strength });
      }
      const F = g.ocean.foam, H = W.windHeld;
      return { blowsTowards: deg(W.windAngle), strength: round(W.windStrength, 2), held: H ? (H.spin ? `spinning ${H.spin} rad/s` : 'yes') : 'no',
        foam: { wind: round(F.wind, 2), drifts: round(foamSpeed(F.wind), 2), frameTowards: deg(Math.atan2(Math.cos(F.angle || 0), Math.sin(F.angle || 0))) } };
    },
    music(cue, intensity) {
      const A = g.audio;
      if (!A.ctx) return 'No sound yet: click or press a key in the game first.';
      if (cue === '?') return Object.keys(CUES);
      if (cue === 'game') A.forceMusic();
      else if (cue !== undefined) {
        if (cue !== null && !CUES[cue]) return `No cue called "${cue}". Choose from: ${Object.keys(CUES).join(', ')}, null (silence), 'game'.`;
        A.forceMusic(cue, intensity);
      }
      return { ...A.musicState(), wants: cueFor(g.musicNow()) };
    },
    time(t) { g.state.dayT = ((t % 1) + 1) % 1; return g.state.dayT; },

    /**
     * How long a frame takes to draw, in ms: draws `frames` of the current view
     * back to back, then waits for the graphics card to finish them (reading one
     * pixel back does that). Works in a hidden tab. Compare like with like: the
     * same view, window size and quality, before and after a change.
     */
    bench(frames = 40) {
      const gl = g.renderer.getContext(), px = new Uint8Array(4), back = g.fx.atWhole(); // (however slow the game has been)
      const wait = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      api.draw(); wait(); // shaders compiled and buffers sent before the clock starts
      const t0 = performance.now();
      for (let i = 0; i < frames; i++) api.draw();
      wait();
      const c = g.renderer.domElement, ms = (performance.now() - t0) / frames;
      back();
      return { ms: round(ms, 3), frames, size: `${c.width}×${c.height}`, quality: g.settings.quality, effects: g.fx.enabled !== false };
    },

    /** What each part of a frame costs, and ten fixed views to hold a change to (debug-render.js; views is async). */
    passes(opts) { return passes(g, api, opts); },
    views(opts) { return views(g, api, opts); },
    /** A whole frame on foot in every walked town, by part (debug-foot.js; async). */
    foot(opts) { return foot(g, api, opts); },
    pace(opts) { return pace(g, opts); },

    /**
     * Where a frame goes. Draws one frame of the current view (the sea, or the
     * island you are on) and counts it: draw calls and triangles as the
     * renderer reports them (every pass: shadows and effects too), what it
     * holds in memory, how many lights the scene's materials pay for, and what
     * is in the view by kind, biggest first. Ink outlines (the same mesh drawn
     * again, inside out) are counted apart from what they outline.
     */
    profile() {
      const info = g.renderer.info, auto = info.autoReset;
      if (g.fx.csm) g.fx.scan(g.view.scene); // new meshes cast shadows from here on (fx.js looks every 20 frames)
      info.autoReset = false;
      info.reset();
      api.draw();
      const out = { view: g.view.scene === g.scene ? 'sea' : 'ashore', calls: info.render.calls, triangles: info.render.triangles,
        geometries: info.memory.geometries, textures: info.memory.textures, programs: info.programs.length, lights: 0, kinds: {} };
      info.autoReset = auto;
      const named = (o) => { for (let p = o; p; p = p.parent) if (p.name) return p.name.split(':')[0]; return o.material?.type || o.type; };
      g.view.scene.traverseVisible((o) => {
        if (o.isPointLight || o.isSpotLight || o.isDirectionalLight) out.lights++;
        const geo = o.geometry;
        if (!geo || !(o.isMesh || o.isLine || o.isPoints)) return;
        const n = Math.min(geo.drawRange.count, geo.index ? geo.index.count : geo.attributes.position?.count || 0);
        const ink = o.material?.isMeshBasicMaterial && o.material.side === 1; // back faces only: an inverted-hull outline
        const k = (out.kinds[named(o) + (ink ? ' (ink)' : '')] ||= { draws: 0, triangles: 0 });
        k.draws++;
        k.triangles += Math.round((n / 3) * (o.isInstancedMesh ? o.count : 1));
      });
      out.kinds = Object.fromEntries(Object.entries(out.kinds).sort((a, b) => b[1].triangles - a[1].triangles));
      return out;
    },
  };

  g.debug = api;
  return api;
}
