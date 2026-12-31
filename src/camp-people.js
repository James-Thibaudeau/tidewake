// Who is in New Saltmarsh on foot (Phase 26.4, docs/feature-plan.md, "New Saltmarsh on foot"): Saltmarsh Harbor's own
// people, a mountain later, and the three who put quests on the board. Pure data: no three.js, no DOM. town-people.js
// takes it into PEOPLE and stands everybody up; what they say is town-text.js's.
//   campPeople(home)     PEOPLE['New Saltmarsh'], from PEOPLE['Saltmarsh Harbor']: whoever was there keeps their look
// The same people at each of the camp's four looks, so a place here may change with the look (`L.town.stage`: camp-layout.js):
//   looks: { 0: { at, face }, 2: { … } }    where they are from that look on, till the next one named
//   seat: [fire, n]      sitting on that fire's nth log (camp-near.js walkCamp's `seats`), all day
//   eve: { seat } | { at, face }            where they are after dark, by a fire
// Places are [s, d] as in town-people.js, `s` from the pier's line along the beach and `d` inland (camp-layout.js's frame).
// A walk keeps to the trodden paths (CAMP.paths), which are the same at every look, and none crosses `s` 72 to 79, where the
// path between the tents is too narrow to go round anybody.

const LOOKS = {
  quartermaster: { skin: '#c98e64', hair: 'short', hairCol: '#2a1d16', hat: 'brim', hatCol: '#5a4636', coat: '#6b7a4a', legs: '#4a4640', neck: '#d9a441', size: 1.05, hold: 'stick' },
  gardener: { skin: '#8d5a3a', hair: 'short', hairCol: '#1d1d24', hat: 'straw', hatCol: '#d8c48a', coat: '#c47a5a', legs: '#5e6470', apron: '#6f8f4a', size: 0.97, hold: 'shovel' },
  harbormaster: { skin: '#f0c9a4', hair: 'short', hairCol: '#c8ccd2', hat: 'cap', hatCol: '#1f2f44', coat: '#24344f', legs: '#3d3a46', beard: true, size: 1.0, hold: 'spyglass' },
  child: { skin: '#b97f55', hair: 'tail', hairCol: '#2a1d16', hat: 'none', coat: '#d9604a', legs: '#5a6670', size: 0.64 },
};

export function campPeople(home) {
  const was = (id) => ({ id, look: home.folk.find((F) => F.id === id).look });
  return {
    keepers: home.keepers,
    folk: [
      // ---- the three who asked for something
      { id: 'quartermaster', at: [44, 17.6], face: [40, 14], says: 'quartermaster', look: LOOKS.quartermaster, night: true, eve: { seat: [1, 0] } },
      { id: 'gardener', looks: { 0: { at: [75.4, 36], face: [70, 38] }, 1: { at: [77.4, 36], face: [73, 38] } }, says: 'gardener', look: LOOKS.gardener, night: true, eve: { seat: [2, 0] } },
      { id: 'harbormaster', looks: { 0: { at: [2.4, 8], face: 'sea' }, 3: { at: [-8.6, 21.5], face: [-3, 17] } }, says: 'harbormaster', look: LOOKS.harbormaster, night: true },
      // ---- the ones who had a line at Saltmarsh Harbor, and a child
      { ...was('panner'), at: [52.5, 17.4], face: 'sea', says: 'panner', night: true, eve: { seat: [2, 1] } },
      { ...was('ringer'), looks: { 0: { at: [-4.2, 25], face: [0, 26] }, 1: { at: [-9.2, 25.4], face: [0, 26] } }, says: 'ringer', night: true },
      { ...was('fisher'), at: [-5.5, 7.6], face: 'sea', says: 'fisher', night: true, eve: { seat: [0, 2] } },
      { ...was('boat'), at: [-12.6, 12], face: [-12.6, 10], says: 'boat' },
      { id: 'child', at: [58.8, 17.4], face: [60, 10], says: 'child', look: LOOKS.child, night: true, eve: { at: [62.6, 19.4], face: [65.5, 17.6] } },
      // ---- by the fires, with the harbor's talk
      { ...was('gossip'), at: [31.5, 14.3], face: [32.7, 14.5], says: 'talk', night: true, eve: { seat: [0, 0] } },
      { ...was('friend'), at: [32.7, 14.5], face: [31.5, 14.3], night: true, eve: { seat: [0, 1] } },
      { ...was('elder'), seat: [1, 1], says: 'talk', night: true },
      // ---- up and down the paths
      { ...was('watch'), walk: [[0, 12.6], [23.6, 14.2], [42.6, 19.4], [61.4, 21.2]], pace: 1.1, rest: 5, night: true },
      { ...was('basket'), walk: [[4, 18], [17.6, 20.6], [27.4, 16.4], [31.4, 16.4], [33.4, 23]], pace: 1.0, rest: 6 },
    ],
  };
}
