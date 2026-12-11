// Every line the far sea shows a player (Phase 24.2 and 24.3: far.js, ui/stores.js, ui/far-chart.js): the
// edge's card, the shipwright on why the current turned you, the crossing out and home, provisions at the
// Stores and at sea, running out, the far islands' numbers, the chart's far page, naming and the title block,
// and the pressed-flower book's far page (24.4: ui/book.js).
//
// PLACEHOLDERS. None of this is the far sea's writing: that is docs/far-sea-text.md, to be approved
// before 24.5 and 24.6. Swap each line for the approved one, key for key; the code asks only for keys.
// The edge card's title is the plan's own (docs/feature-plan.md, "Crossing"); the chart's and naming's are
// the draft's (docs/far-sea-text.md, section 5), unapproved.
//
// Pure: no three.js and no DOM.

export const FAR_TEXT = {
  // the edge's card (showFound: eyebrow, title, one item, main and later)
  edge: {
    out: { eyebrow: "The chart's edge", title: 'Past here the chart is blank.', name: 'Off the edge of the chart', text: 'Two days of open water, and then whatever is out there.', main: 'Sail on', later: 'Not today' },
    home: { eyebrow: 'The way you came in', title: 'Home lies back across the swell.', name: 'Turn for home', text: 'Port Haven by dusk. What you have charted out here is kept.', main: 'Sail for home', later: 'Not yet' },
  },
  // the shipwright at Port Haven, the first time the current turned a ship for each reason (mayCross's keys)
  shipwright: {
    own: 'Shipwright: "Your own boat is no good past the edge. No lockers for a long trip, and nobody to stand a watch. His ship has both."',
    stores: 'Shipwright: "She\'ll want provisions before the edge: two days to cross and some to spare. The Stores sell them by the day."',
  },
  // the crossing's scene: what is said as it goes (at: seconds in), out and home
  crossing: {
    out: [
      { at: 4, text: 'The chart ends here. The current lets her go.' },
      { at: 18, text: 'Day one. Nothing but swell, all the way round.' },
      { at: 34, text: 'Day two. The crew stand their watches.' },
    ],
    home: [
      { at: 4, text: 'She turns for home.' },
      { at: 22, text: 'The swell runs long and easy behind her.' },
    ],
    land: 'Land! A smudge on the horizon.',
    landWren: 'Wren: "Land! Two points to port."',
    arrived: 'Uncharted water',
    arrivedSub: 'Past the edge of the chart',
  },
  // the provisions shelf at the Stores (Port Haven, once his ship is launched and sailed with Grandma)
  stores: {
    name: 'Provisions',
    about: 'Food and water for his crew, by the day. Her lockers hold {n} days. The crossing out takes two.',
    stat: '{price} gold a day',
    aboard: 'His lockers: {n} of {most} days.',
    full: 'Lockers full',
    hisOnly: 'For his ship only',
    one: 'Buy a day',
    fill: 'Fill her lockers ({n} days)',
    bought: 'Provisions aboard: {n} days.',
  },
  // at sea out there
  sea: {
    days: '{n} days of provisions left.',
    day: 'One day of provisions left.',
    low: 'Provisions low: turn for home soon',
    out: 'The provisions are gone. The crew turn her for home.',
    grandma: 'Grandma: "You look half starved. Sit down, I\'ll put the kettle on."',
    island: 'Island {n}',
    unnamed: 'Unnamed island',
    turnHome: 'Turn for home',
    edge: 'The far edge: the current turns you back',
  },
  // the chart's far page (24.3: ui/far-chart.js), drawn as you go; the page-turn button names the other page
  chart: {
    title: 'Past the edge',
    home: 'Sea Chart',
    toFar: 'Past the edge',
    toHome: 'Home waters',
    blank: 'Nothing here yet but you.',
    wayIn: 'Where you came in',
    unnamed: 'Unnamed island',
    named: 'Islands named',
    seen: 'Seen',
    day: 'Day',
    change: 'Change a name: tap an island',
    notHere: 'Names can be changed in port.',
  },
  // naming a far island (24.3: far.js, ui/far-chart.js): the card the first time on its beach, and in port to change it
  name: {
    eyebrow: 'Past the edge of the chart',
    title: 'Nobody has named this island.',
    rename: 'A new name for {island}',
    text: "It's yours to name. Pick one of these, or write your own.",
    own: 'Write my own',
    later: 'Later',
    ok: 'Name it',
    bad: 'Letters, spaces, hyphens and apostrophes only, up to {n} letters.',
    taken: "There's an island called that already.",
    done: "{island}. It's on your chart now, in your own hand.",
  },
  // the pressed-flower book's far page (24.4: ui/book.js), the draft's line 95
  book: {
    title: 'Past the Edge',
    line: 'A flower from every island you named, as he brought her one from every island he named.',
  },
  // the title block (every island you name named)
  map: {
    title: 'Past the edge',
    by: 'Charted and named by {captain}',
    day: 'Finished on day {day}',
    banner: 'A finished map',
    bannerSub: 'Every island past the edge has a name',
  },
};

/** A line with {key}s filled in from `vars`. */
export const fillFar = (s, vars = {}) => String(s).replace(/\{(\w+)\}/g, (m, k) => (vars[k] ?? m));
