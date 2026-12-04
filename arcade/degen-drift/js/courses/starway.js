// DRIFTLINE region 7, Starway (12-01, ruling 55): the finale, a highway hung in the sky over a storm, the aurora overhead.
// Drawn on a map (route.js buildPath). The road may cross over itself here: the heights keep the levels at least 13 m
// apart (tools/courses.mjs says by how much). The whole of it is a bridge to the game (k3: the deck, the cameras' posts and the sound).
import { course } from './route.js?v=1.2.8';

export const AURORA = course({
  id: 'aurora-ramp', name: 'AURORA RAMP', region: 'starway', difficulty: 110, scenery: 'starway', startOffset: -85,
  blurb: 'One long ramp curling up over its own on-ramp, then the esses in the dark. Nothing below you but weather.',
  path: 'w4.1 k3 130,0,54,2 130,120,54,8 10,120,54,14 10,-130,32,20 -70,-185,28 -150,-115,27 -225,-190,27,24 -300,-115,27 -365,-180,27,18 -420,-90,26 -360,-25,24 -430,40,24 -370,115,28,8 -255,90,28 -255,0,32,0',
  zones: { zoneHalf: 2.05, sweetHalf: 0.74 },
  stars: [29000, 68000, 123000], degenerate: 235000, cams: [128, 152], // tools/starlines.mjs (the clean lap in a stock starter and in the level build); his play retunes them
});

export const THUNDERHEAD = course({
  id: 'thunderhead', name: 'THUNDERHEAD', region: 'starway', difficulty: 113, scenery: 'starway', startOffset: -85,
  blurb: 'Twice round the storm, climbing the whole way. Then out over the top of it and down a slalom with no ground under it.',
  path: 'w4.05 k3 84,84,62,4 -84,84,62,12 -84,-86,62,21 42,-86,42,28 42,42,42,34 -42,42,42,39 -42,-38,30,43 150,-38,28 185,20,24 225,-38,26,46 225,-130,24 292,-180,24,38 225,-235,24 292,-290,24,26 225,-345,24 292,-400,24,14 225,-455,24 260,-520,30,6 150,-545,36 84,-450,46,2',
  zones: { zoneHalf: 2.05, sweetHalf: 0.73 },
  stars: [37000, 86000, 157000], degenerate: 299000, cams: [122, 185], // tools/starlines.mjs (the clean lap in a stock starter and in the level build); his play retunes them
});

export const GRAVITY = course({
  id: 'gravity-optional', name: 'GRAVITY OPTIONAL', region: 'starway', difficulty: 116, scenery: 'starway', startOffset: -85,
  blurb: 'A figure eight in the clouds. Two dead straight blasts, and one of them goes over the other. Flat or sideways, pick one.',
  path: 'w4.05 k3 170,143,52,4 255,143,34 300,90,28 355,135,28 405,60,30,14 350,0,24 405,-60,30,16 355,-135,28 300,-90,28 255,-143,34 170,-143,52,20 -140,118,52,22 -220,150,34 -290,100,27 -350,140,27,20 -395,60,27 -325,5,22,14 -395,-50,24 -350,-130,28,8 -270,-90,30 -210,-140,34 -140,-118,60,0',
  zones: { zoneHalf: 2, sweetHalf: 0.72 },
  stars: [35000, 81000, 148000], degenerate: 282000, cams: [171, 172], // tools/starlines.mjs (the clean lap in a stock starter and in the level build); his play retunes them
});

export const LAST_EXIT = course({
  id: 'last-exit', name: 'LAST EXIT', region: 'starway', difficulty: 120, scenery: 'starway', startOffset: -85, music: 'boss',
  blurb: 'Every road you ever drove, stacked up and hung in the sky. Someone is waiting at the end of it.',
  path: 'w4.0 k3 210,-200,52,2 210,-70,34,6 140,-6,26 210,56,25 140,118,25 210,180,25,16 140,250,30 -64,250,50,22 -64,126,50,28 60,126,48,33 60,345,28,42 -110,345,27 -150,400,24 -200,345,27,48 -340,345,20.5,48 -340,304,20.5 -210,304,20.5 -210,263,20.5,42 -340,263,20.5 -340,222,20.5 -200,222,30,34 -140,120,28 -210,50,26,24 -130,-20,26 -210,-95,26,12 -300,-40,26 -350,-110,24 -420,-110,30 -420,-200,40,2',
  zones: { zoneHalf: 1.95, sweetHalf: 0.7 },
  stars: [43000, 100000, 182000], degenerate: 346000, cams: [126, 123, 206], // tools/starlines.mjs (the clean lap in a stock starter and in the level build); his play retunes them
  duel: { grid: [[-9, -1.55], [-17, 1.55]] },
});
