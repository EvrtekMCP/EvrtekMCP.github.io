
import { course } from './route.js?v=1.4.2-smooth1';
export const RED_MESA = course({
id: 'red-mesa', name: 'RED MESA RUN', region: 'canyon', difficulty: 26, scenery: 'canyon',
blurb: 'Big fast sweepers under the mesas. Hang one long slide and let the speed cash in.',
road: 2, startOffset: 64,
route: 'w6.3 o3.5 S170 g3 L54:40 R54:40 S100 R62:90 S96 L48:60 R48:60 g-2 S100 R52:90 S98 g4 L48:66 R48:66 S60 g5 R32:170 S100 g-3 L52:80 g0 S100 C46',
zones: { zoneHalf: 3.1, sweetHalf: 1.2 },
stars: [11500, 35000, 67000], degenerate: 125000, cams: [148],
});
export const DUST_DEVIL = course({
id: 'dust-devil', name: 'DUST DEVIL CUTBACKS', region: 'canyon', difficulty: 32, scenery: 'canyon',
blurb: 'Two cutbacks up the canyon wall, then the long drop back down. Link the switchback and the chain gets stupid.',
road: 2, startOffset: 61,
route: 'w6.0 o3.2 S220* g2 R55:90 S80* g7 R27:178 S92 L27:178 S62 g2 R46:90 S120 g-4 L50:52 S8 R42:102 S72 g-6 L42:46 S14 R42:86 S60 R50:? g0 S100',
zones: { zoneHalf: 3.0, sweetHalf: 1.15 },
stars: [12000, 35000, 67000], degenerate: 126000, cams: [136, 114],
});
export const SCORPION = course({
id: 'scorpion-gulch', name: 'SCORPION GULCH', region: 'canyon', difficulty: 39, scenery: 'canyon',
blurb: 'A corner that never stops tightening, then quick esses and a long climb. Mistakes get expensive.',
road: 2,
route: 'w6.0 o3 S240 g4 L50:60 R42:84 L42:84 S60 g6 R60:38 R38:44 R27:92 S84 g-4 L32:116 S64 R46:86 S8 L46:50 S8 R32:96 g-5 S140 L65:30 R30:156 g0 S100 C42',
zones: { zoneHalf: 2.9, sweetHalf: 1.1 },
stars: [14500, 41000, 79000], degenerate: 148000, cams: [125, 122, 176],
});
export const SNAKEBITE = course({
id: 'snakebite-spine', name: 'SNAKEBITE SPINE', region: 'canyon', difficulty: 43, scenery: 'canyon', startOffset: -95,
blurb: 'It coils left, it coils right, and every coil is tighter than the last. Then it strikes: flat out, all the way home.',
path: 'w5.9 o2 0,120,50,0 90,205,44 0,290,42 90,375,40,12 0,455,36 85,530,34 35,640,30,22 130,690,30 225,540,60,14 225,70,46,4 110,-60,46 0,-60,46',
zones: { zoneHalf: 2.85, sweetHalf: 1.08 },
stars: [15000, 43000, 83000], degenerate: 158000, cams: [173, 118],
duel: { grid: [[-9, -2.0], [-17, 2.0]] },
});

