// DRIFTLINE region 2, Canyon: desert-red cutbacks at dusk. Wider and kinder than the mountains, harder than the docks.
import { course } from './route.js?v=1.2.8';

export const RED_MESA = course({
  id: 'red-mesa', name: 'RED MESA RUN', region: 'canyon', difficulty: 26, scenery: 'canyon',
  blurb: 'Big fast sweepers under the mesas. Hang one long slide and let the speed cash in.',
  road: 2, startOffset: 64,
  // 11-29 (ruling 48): the step after EMBER BAY, not a spike: the hairpin 26 m to 31, the bends after it 28 m to 49, the
  // lane 5.85 to 6.3 m, the runoff 2 to 3.5, real straights between the sweepers (seven zones were one x10 chain); the
  // links left are the left-rights and the run into the hairpin
  route: 'w6.3 o3.5 S170 g3 L54:40 R54:40 S100 R62:90 S96 L48:60 R48:60 g-2 S100 R52:90 S98 g4 L48:66 R48:66 S60 g5 R32:170 S100 g-3 L52:80 g0 S100 C46',
  zones: { zoneHalf: 3.1, sweetHalf: 1.2 },
  stars: [17500, 42000, 75000], degenerate: 135000, cams: [148], // 11-28 (ruling 42): tools/starlines.mjs (the clean lap in a stock starter and in the level build); his play retunes them
});

export const DUST_DEVIL = course({
  id: 'dust-devil', name: 'DUST DEVIL CUTBACKS', region: 'canyon', difficulty: 32, scenery: 'canyon',
  blurb: 'Two cutbacks up the canyon wall, then the long drop back down. Link the switchback and the chain gets stupid.',
  road: 2, startOffset: 61, // the line 37 m on: the first bend 233 m off it, as before
  // 11-29 (ruling 48): with RED MESA eased its cutbacks were the next spike: 24 m to 26, the quick bends on the drop 33-37 m
  // to 37, the lane 5.7 to 6 m, the runoff 1.5 to 3.2
  route: 'w6.0 o3.2 S220* g2 R55:90 S80* g7 R27:178 S92 L27:178 S62 g2 R46:90 S120 g-4 L50:52 S8 R42:102 S72 g-6 L42:46 S14 R42:86 S60 R50:? g0 S100',
  zones: { zoneHalf: 3.0, sweetHalf: 1.15 },
  stars: [17500, 42000, 75000], degenerate: 135000, cams: [136, 114], // 11-28 (ruling 42): tools/starlines.mjs (the clean lap in a stock starter and in the level build); his play retunes them
});

export const SCORPION = course({
  id: 'scorpion-gulch', name: 'SCORPION GULCH', region: 'canyon', difficulty: 39, scenery: 'canyon',
  blurb: 'A corner that never stops tightening, then quick esses and a long climb. Mistakes get expensive.',
  road: 2,
  // 11-29 (ruling 48): the corner that tightens 22 m to 26 at its end, with a runoff there too; the rest 27-29 m to 28-31
  route: 'w6.0 o3 S240 g4 L50:60 R42:84 L42:84 S60 g6 R60:38 R38:44 R27:92 S84 g-4 L32:116 S64 R46:86 S8 L46:50 S8 R32:96 g-5 S140 L65:30 R30:156 g0 S100 C42',
  zones: { zoneHalf: 2.9, sweetHalf: 1.1 },
  stars: [20000, 48000, 87000], degenerate: 157000, cams: [125, 122, 176], // 11-28 (ruling 42): tools/starlines.mjs (the clean lap in a stock starter and in the level build); his play retunes them
});

// 12-01 (ruling 55): the canyon's last map, and SIDEWINDER's: six bends swinging up the wash, each tighter than the last, the
// head of the snake, then the long strike home
export const SNAKEBITE = course({
  id: 'snakebite-spine', name: 'SNAKEBITE SPINE', region: 'canyon', difficulty: 43, scenery: 'canyon', startOffset: -95,
  blurb: 'It coils left, it coils right, and every coil is tighter than the last. Then it strikes: flat out, all the way home.',
  path: 'w5.9 o2 0,120,50,0 90,205,44 0,290,42 90,375,40,12 0,455,36 85,530,34 35,640,30,22 130,690,30 225,540,60,14 225,70,46,4 110,-60,46 0,-60,46',
  zones: { zoneHalf: 2.85, sweetHalf: 1.08 },
  stars: [22000, 51000, 93000], degenerate: 169000, cams: [173, 118], // tools/starlines.mjs (the clean lap in a stock starter and in the level build); his play retunes them
  duel: { grid: [[-9, -2.0], [-17, 2.0]] },
});
