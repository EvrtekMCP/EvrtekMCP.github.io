// DRIFTLINE course 3: EMBER BAY PASS (fictional; course 2 until 11-29). An evening circuit: a lamp-lit harbour front, a
// climb through the pines on sweeping corners, a hairpin at the top, an S-bend on the way down and one long sweeper back to
// the water. k0 = harbour (concrete walls, LED lamps, containers), k1 = the pass (guard rails, sodium lamps, pines). The sea
// lies to the south (-z), the mountains to the north.
// 11-29 (ruling 48, no early difficulty spikes): laid again as a route (it was 32 hand-placed points), the same places in
// the same order. The hairpin opened from 24 m to 36, the S from 42-48 m to 50 with room between its three bends, the last
// corner from 47 m to 53, up to 5 m of runoff outside the bends (there was none), and real straights between the corners:
// its eight zones were two x10 chains (1,267 m of zones, most 2-35 m apart; a clean lap 253,000). Now only the S links.
import { course } from './route.js?v=1.2.8';

export const EMBER_BAY = course({
  id: 'ember-bay', name: 'EMBER BAY PASS', region: 'harbour', difficulty: 21,
  road: 2, // the road's shape, counted up when it changes: a ghost of an older road is not shown (js/ghost.js)
  blurb: 'Off the harbour front and up through the pines to one hairpin. Link the S on the way back down.',
  dressing: 'harbour-pass', // the scenery preset (js/scenery/harbour.js)
  at: { x: 230, z: 0, heading: -90, y: 0.6 }, // the harbour front runs west along the quay
  route: 'w6.6 o5 S440* L70:48 k1 L70:48 g4.5 S142 L62:84 S90 R54:96 S94 g2 L38:168 g-5 S86 R60:50 S22 L60:44 S22 R60:66 S92 L74:90 g-3 S110* k0 L60:90',
  startOffset: 381, // the first corner 104 m off the line (ruling 25: makeable flat out)
  zones: { padIn: 8, padOut: 12, minLen: 34, zoneHalf: 3.2, sweetHalf: 1.25 },
  stars: [16000, 39000, 68000], degenerate: 123000, cams: [124, 177], // tools/starlines.mjs (the clean lap in a stock starter and in the level build); his play retunes them
  // the sun sits low over the sea, a little west: the harbour straight drives into it
  sun: [-0.62, 0.105, -0.78],
  seaLevel: -1.6,
});
