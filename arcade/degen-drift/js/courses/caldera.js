// DRIFTLINE region 6, Caldera (12-01, ruling 55): a volcanic island at night. Black rock and obsidian, lava for street
// lamps, steam, and the sea on every side. Drawn on a map (route.js buildPath): corners as metres east, metres north,
// the bend's radius and, where it matters, the road's height. k2 a lava tube, k3 a bridge over a lava river.
import { course } from './route.js?v=1.2.8';

export const CINDER = course({
  id: 'cinder-coast', name: 'CINDER COAST', region: 'caldera', difficulty: 98, scenery: 'caldera', startOffset: -90,
  blurb: 'Out along the black sand, over the lava river, home through the cinder cones. No stopping for photos.',
  path: 'w4.2 280,0,58,4 350,96,42 430,66,38 500,130,36 590,120,38 640,220,44,6 k3 640,370,30,8 k0 560,425,23 478,352,23,14 390,428,23 300,350,23,22 214,420,23 120,336,22,16 165,240,22 70,185,23,10 -20,250,24 -130,200,30 -150,60,44,4 -60,0,44',
  zones: { zoneHalf: 2.15, sweetHalf: 0.78 },
  stars: [29000, 67000, 121000], degenerate: 252000, cams: [153], // tools/starlines.mjs (the clean lap in a stock starter and in the level build); his play retunes them
  seaLevel: -6,
});

export const OBSIDIAN = course({
  id: 'obsidian-steps', name: 'OBSIDIAN STEPS', region: 'caldera', difficulty: 101, scenery: 'caldera', startOffset: -85,
  blurb: 'Four hairpins cut into black glass, one on top of the other. Then it drops you off the back of the mountain.',
  path: 'w4.15 320,0,28,2 180,0,24 150,-38,20 110,0,24 0,0,20.5,8 0,41,20.5 140,41,20.5,18 140,82,20.5 0,82,20.5,28 0,123,20.5 140,123,20.5,38 140,164,20.5 -110,164,30,48 -120,70,32,42 -70,0,28 -150,-70,28 -90,-140,28,22 -10,-90,28 60,-165,28,12 130,-195,40 320,-195,36,4',
  zones: { zoneHalf: 2.15, sweetHalf: 0.76 },
  stars: [22000, 52000, 96000], degenerate: 182000, cams: [135, 118], // tools/starlines.mjs (the clean lap in a stock starter and in the level build); his play retunes them
  seaLevel: -8,
});

export const FURNACE = course({
  id: 'the-furnace', name: 'THE FURNACE', region: 'caldera', difficulty: 104, scenery: 'caldera', startOffset: -85,
  blurb: 'Two lava tubes, one bridge, and a lake of the hot stuff under it. The walls sweat. So will you.',
  path: 'w4.15 250,0,30,8 k2 320,110,52 470,140,46,12 k0 520,225,21.5 460,268,21.5,16 k2 310,240,46 210,300,36,22 k0 135,240,24 70,315,22 5,250,22 -55,330,24,20 k3 -88,330,30 k0 -162,330,30 -190,330,24 -235,235,23 -160,175,22,14 -235,110,22 -180,35,24 -250,-30,26 -160,-60,34,8 -60,0,44',
  zones: { zoneHalf: 2.1, sweetHalf: 0.75 },
  stars: [27000, 61000, 111000], degenerate: 232000, cams: [149], // tools/starlines.mjs (the clean lap in a stock starter and in the level build); his play retunes them
  seaLevel: -8,
});

export const RIM = course({
  id: 'rim-of-fire', name: 'RIM OF FIRE', region: 'caldera', difficulty: 107, scenery: 'caldera', startOffset: -85,
  blurb: 'Right round the lip of the crater, with three dives down the inside. Larry has the dance floor. Take it.',
  path: 'w4.15 167,-131,90,30 200,-14,70 173,74,24,34 99,33,20,29 78,69,20,29 151,113,24,34 78,175,100,36 -30,186,24,34 -8,104,20,28 -48,92,20,28 -73,173,24,34 -153,119,100,35 -187,16,24,34 -103,17,20,30 -101,-24,20,30 -186,-29,24,34 -163,-142,90,30',
  zones: { zoneHalf: 2.1, sweetHalf: 0.74 },
  stars: [28000, 65000, 118000], degenerate: 225000, cams: [137], // tools/starlines.mjs (the clean lap in a stock starter and in the level build); his play retunes them
  seaLevel: -6, crater: [0, 0, 92], // the lava lake inside the rim: its middle (map metres) and how far out it reaches (js/scenery/caldera.js)
  duel: { grid: [[-9, -1.6], [-17, 1.6]] },
});
