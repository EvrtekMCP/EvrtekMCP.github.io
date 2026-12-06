// DRIFTLINE region 4, Neon city: closed street circuits after dark. Square corners between walls, long boulevards.
import { course } from './route.js?v=1.2.8';

export const AFTERGLOW = course({
  id: 'afterglow-boulevard', name: 'AFTERGLOW BOULEVARD', region: 'neon', difficulty: 64, scenery: 'neon',
  blurb: 'Long boulevards, square corners and a quick flick by the plaza. Those walls are closer than they look.',
  route: 'w4.95 o1 S260* R28:90 S120* R30:90 S60 L25:90 S50 R22:90 S70 R30:60 L30:120 R30:60 S60 R26:90 S200 R35:? S60 L30:45 R30:45',
  zones: { zoneHalf: 2.7, sweetHalf: 1.0 },
  stars: [14500, 34000, 62000], degenerate: 116000, cams: [124, 127], // 11-28 (ruling 42): tools/starlines.mjs (the clean lap in a stock starter and in the level build); his play retunes them
});

export const CHROME = course({
  id: 'chrome-district', name: 'CHROME DISTRICT', region: 'neon', difficulty: 70, scenery: 'neon',
  blurb: 'Block after block of tight city corners, every one linked to the next if you have the nerve.',
  route: 'w4.75 o0.3 S220* R25:90 S60* L20:90 R20:90 S80 R60:90 S40 L28:50 R28:100 L28:50 S40 L30:60 R30:60 S40 R20:90 S40 L20:90 S60 R30:90 S90 L35:80 R35:80 S100 C30:50',
  zones: { zoneHalf: 2.6, sweetHalf: 0.95 },
  stars: [18500, 43000, 78000], degenerate: 155000, cams: [169, 135, 121], // 11-28 (ruling 42): tools/starlines.mjs (the clean lap in a stock starter and in the level build); his play retunes them
});

export const MIDNIGHT = course({
  id: 'midnight-interchange', name: 'MIDNIGHT INTERCHANGE', region: 'neon', difficulty: 76, scenery: 'neon',
  blurb: 'Up the ramp, round the interchange and down into the hairpins. Fastest street in town, and it knows it.',
  route: 'w4.6 o0.3 S240 R22:90 S60 L22:90 S40 R22:90 o0 S140 g4 R80:30 S80 g-4 R45:90 S50 L25:160 S50 R25:160 S60 o0.3 R35:90 g0 S160 L30:70 R30:70 C40',
  zones: { zoneHalf: 2.5, sweetHalf: 0.95 },
  stars: [22000, 52000, 94000], degenerate: 179000, cams: [124, 118, 132], // 11-28 (ruling 42): tools/starlines.mjs (the clean lap in a stock starter and in the level build); his play retunes them
});

// 12-01 (ruling 55): the city's last map, and GLITCH's: block corners into a keyhole round the plaza, and out the way you came
export const FEEDBACK = course({
  id: 'feedback-loop', name: 'FEEDBACK LOOP', region: 'neon', difficulty: 79, scenery: 'neon', startOffset: -92,
  blurb: 'Square corners, then all the way round the plaza and back out the same street. The DJ hits repeat. You do not get to.',
  path: 'w4.6 o0.3 250,-60,24 160,-60,22 160,-150,24 15,-150,24 15,-78,24 48,-36,30 48,46,46 -48,46,46 -48,-36,30 -15,-78,24 -15,-200,24 -130,-200,24 -130,-60,22 -215,-60,24 -215,-340,30 -60,-340,40 0,-295,40 60,-340,40 250,-340,26',
  zones: { zoneHalf: 2.45, sweetHalf: 0.92 },
  stars: [24000, 57000, 103000], degenerate: 204000, cams: [134, 125, 113], // tools/starlines.mjs (the clean lap in a stock starter and in the level build); his play retunes them
  duel: { grid: [[-9, -1.7], [-17, 1.7]] },
});
