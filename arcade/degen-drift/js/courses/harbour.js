// DRIFTLINE region 1, Harbour: closed industrial docks at sunset (EMBER BAY PASS lives in its own file).
// Each route is a turtle walk (see route.js): S straight, L/R bends (radius:degrees), w lane half width, o runoff,
// g grade %, k kind, C close. Difficulty rises with narrower lanes, less runoff, tighter and quicker corners.
import { course } from './route.js?v=1.2.8';

export const DRYDOCK = course({
  id: 'drydock-run', name: 'DRYDOCK RUN', region: 'harbour', difficulty: 10, scenery: 'harbour', startOffset: 75, // 11-25: start 51 m on, the first corner a first drift can make
  blurb: 'Wide lanes between the container stacks and room to run wide. Learn to link here, before anyone is watching.',
  route: 'w7.6 o6 S260* R50:90 S160* R70:50 L60:50 S90 R40:90 S140 R38:90 S60 L60:45 R50:45 S220 R60:?',
  zones: { zoneHalf: 3.4, sweetHalf: 1.4 },
  stars: [11000, 27000, 46000], degenerate: 82000, cams: [117, 108, 137], // 11-28 (ruling 42): tools/starlines.mjs (the clean lap in a stock starter and in the level build); his play retunes them
});

export const SALT_PIER = course({
  id: 'salt-pier', name: 'SALT PIER CIRCUIT', region: 'harbour', difficulty: 15, scenery: 'harbour',
  blurb: 'Out along the pier and back round two hairpins. Tighter than it looks, and the water is right there.',
  road: 2, startOffset: 55, // the first corner 80 m off the line (ruling 25: makeable flat out)
  // 11-29 (ruling 48): course 2, opened for a new player (hairpins 26-28 m to 36, every other bend 28-39 m to 36-46, the
  // quick right-left-right after them one open flick on the way home, the lane 6.3 to 7 m, the runoff 2 to 5), and real
  // straights between the corners, so the long chain is the two hairpins
  route: 'w7.0 o5 S280* L45:88 S84 R45:64 S8 L45:64 S86 L45:88 S86 R38:150 S38 L38:154 S100 L46:90 S100* o6 R60:32 S34 L60:32 o5 S120* L46:?',
  zones: { zoneHalf: 3.3, sweetHalf: 1.3, padIn: 7, padOut: 11 },
  pierX: 322, // the pier (the hairpins and the run back): no stacks past this x, the water in view (js/scenery/harbour.js)
  stars: [13500, 33000, 57000], degenerate: 102000, cams: [115, 132], // 11-28 (ruling 42): tools/starlines.mjs (the clean lap in a stock starter and in the level build); his play retunes them
});

// 12-01 (ruling 55): the harbour's last map, and MAMA TSUNAMI's. Drawn on a map (route.js buildPath): the market's fishbone,
// then one great horseshoe round the breakwater, the water on both sides of it
export const BLACKTIDE = course({
  id: 'blacktide-market', name: 'BLACKTIDE MARKET', region: 'harbour', difficulty: 24, scenery: 'harbour', startOffset: -105,
  blurb: 'Through the fish stalls, round the breakwater, back before the ice melts. Mama runs this place. Wipe your feet.',
  path: 'w6.4 o4 0,340,46 -120,340,50 -200,262,48 -285,345,48 -370,262,50 -610,262,66 -610,60,66 -370,60,46 -250,-40,48 0,-40,52',
  zones: { zoneHalf: 3.15, sweetHalf: 1.25, padIn: 8, padOut: 12 },
  pierX: 430, // the breakwater (the horseshoe): no stacks past this x, the water in view
  stars: [19000, 46000, 82000], degenerate: 147000, cams: [123, 123, 131], // tools/starlines.mjs (the clean lap in a stock starter and in the level build); his play retunes them
  duel: { grid: [[-9, -2.2], [-17, 2.2]] },
});
