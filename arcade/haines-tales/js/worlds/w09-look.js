'use strict';
// World 9, Air Mail. How this world looks. Drawn by design/art/w09.js.
sprAdd([
  { sheet: 'w09-tiles.png', clip: 'w09.deck', w: 32, h: 32, frames: 16, row: 0 },
  { sheet: 'w09-tiles.png', clip: 'w09.deckSub', w: 32, h: 32, frames: 16, row: 1 },
  { sheet: 'w09-tiles.png', clip: 'w09.canvas', w: 32, h: 32, frames: 16, row: 2 },
  { sheet: 'w09-tiles.png', clip: 'w09.hull', w: 32, h: 32, frames: 16, row: 3 },
  { sheet: 'w09-tiles.png', clip: 'w09.hullIn', w: 32, h: 32, frames: 16, row: 4 },
  { sheet: 'w09-tiles.png', clip: 'w09.bag', w: 32, h: 32, frames: 16, row: 5 },
  { sheet: 'w09-tiles.png', clip: 'w09.bagIn', w: 32, h: 32, frames: 16, row: 6 },
  { sheet: 'w09-tiles.png', clip: 'w09.wing', w: 32, h: 32, frames: 4, row: 7 },
  { sheet: 'w09-tiles.png', clip: 'w09.wingEnds', w: 32, h: 32, frames: 3, x: 128, y: 224 },
  { sheet: 'w09-tiles.png', clip: 'w09.rope', w: 32, h: 32, frames: 4, row: 8 },
  { sheet: 'w09-tiles.png', clip: 'w09.ropeEnds', w: 32, h: 32, frames: 3, x: 128, y: 256 },
  { sheet: 'w09-tiles.png', clip: 'w09.aircrate', w: 32, h: 32, frames: 4, row: 9 },
  { sheet: 'w09-edge.png', clip: 'w09.deckEdge', w: 48, h: 48, frames: 8, row: 0 },
  { sheet: 'w09-edge.png', clip: 'w09.hullEdge', w: 48, h: 48, frames: 8, row: 1 },
  { sheet: 'w09-edge.png', clip: 'w09.bagEdge', w: 48, h: 48, frames: 8, row: 2 },
  { sheet: 'w09-back-sunset.png', clip: 'w09.sFar', w: 1024, h: 320, y: 0 },
  { sheet: 'w09-back-sunset.png', clip: 'w09.sShips', w: 1024, h: 150, y: 320 },
  { sheet: 'w09-back-sunset.png', clip: 'w09.sTowers', w: 1024, h: 270, y: 470 },
  { sheet: 'w09-back-sunset.png', clip: 'w09.sBank', w: 1024, h: 150, y: 740 },
  { sheet: 'w09-back-sunset.png', clip: 'w09.sNear', w: 1024, h: 100, y: 890 },
  { sheet: 'w09-back-race.png', clip: 'w09.rSun', w: 1024, h: 330, y: 0 },
  { sheet: 'w09-back-race.png', clip: 'w09.rWall', w: 1024, h: 330, y: 330 },
  { sheet: 'w09-back-race.png', clip: 'w09.rTorn', w: 1024, h: 96, y: 660 },
  { sheet: 'w09-back-race.png', clip: 'w09.rNear', w: 1024, h: 84, y: 756 },
  { sheet: 'w09-back-fleet.png', clip: 'w09.fFar', w: 1024, h: 340, y: 0 },
  { sheet: 'w09-back-fleet.png', clip: 'w09.fBeams', w: 1024, h: 330, y: 340 },
  { sheet: 'w09-back-fleet.png', clip: 'w09.fShips', w: 1024, h: 240, y: 670 },
  { sheet: 'w09-back-fleet.png', clip: 'w09.fFlag', w: 1024, h: 284, y: 910 },
  { sheet: 'w09-back-fleet.png', clip: 'w09.fNear', w: 1024, h: 120, y: 1194 },
  // The geese flap: two frames side by side.
  { sheet: 'w09-back-geese.png', clip: 'w09.rGeese', w: 1024, h: 170, frames: 2, fps: 4 }
]);

surfKind({ id: 'w09_deck', name: 'Airship deck', clip: 'w09.deck', sub: 'w09.deckSub', under: 'w09.canvas', edge: 'w09.deckEdge', plain: 52, underPlain: 50, cols: ['#fce0a8', '#74483c', '#4c2c48'] });
surfKind({ id: 'w09_hull', name: 'Silver hull', clip: 'w09.hull', under: 'w09.hullIn', edge: 'w09.hullEdge', plain: 35, underPlain: 35, cols: ['#f4f6f0', '#5c6884', '#3c4460'] });
surfKind({ id: 'w09_balloon', name: 'Top of a gas bag', clip: 'w09.bag', under: 'w09.bagIn', edge: 'w09.bagEdge', plain: 45, underPlain: 50, cols: ['#f0f8f0', '#3c5498', '#2c3c70'] });
platKind({ id: 'w09_wing', name: 'Biplane wing', clip: 'w09.wing', ends: 'w09.wingEnds', cols: ['#f89078', '#d2453f', '#6c1c2c'] });
platKind({ id: 'w09_rope', name: 'Rope walkway', clip: 'w09.rope', ends: 'w09.ropeEnds', cols: ['#fce8b8', '#a8744c', '#442c34'] });
blockKind({ id: 'w09_aircrate', name: 'Air crate, parachute folded', clip: 'w09.aircrate', cols: ['#f7ead0', '#a8744c', '#442c34'] });
// Clouds in four depths. The near two are in violet shade, so whoever runs in front of them is in the light.
bgKind({
  id: 'w09_sunset', name: 'Sunset above the clouds',
  sky: ['#3c5498', '#5c8ccc', '#98c4e0', '#ecd4c4', '#fcd0a0', '#f8b888', '#f2a477'],
  layers: [
    { clip: 'w09.sFar',    depth: 0.04, y: 4, drift: 1, fill: '#c8b4d4' },
    { clip: 'w09.sShips',  depth: 0.08, y: 168, drift: -5 },
    { clip: 'w09.sTowers', depth: 0.16, y: 10, drift: 2, fill: '#a48cbc' },
    { clip: 'w09.sBank',   depth: 0.32, y: -30, drift: 4, fill: '#6c5c9c' },
    { clip: 'w09.sNear',   depth: 0.55, y: -62, drift: 7, fill: '#4c4888', under: 4, step: 58, deep: '#26235c' }
  ],
  weather: { kind: 'dust', n: 0.4, wind: -8, c: '#fce898', alpha: 0.7 }
});
// Higher and faster. Everything streams past; only the sun and the geese keep up with him.
bgKind({
  id: 'w09_race', name: 'The race, low sun',
  sky: ['#4870b4', '#6cace0', '#a0d4e8', '#e0e0d4', '#fcdcac', '#fcc890', '#f4ac84'],
  layers: [
    { clip: 'w09.rSun',   depth: 0.012, y: 8, x: -330, gap: 640 },
    { clip: 'w09.rGeese', depth: 0.03, y: 140, drift: -9 },
    { clip: 'w09.rWall',  depth: 0.18, y: -20, drift: 40, fill: '#a08cbc' },
    { clip: 'w09.rTorn',  depth: 0.34, y: -34, drift: 130, fill: '#7464a4' },
    { clip: 'w09.rNear',  depth: 0.55, y: -58, drift: 300, fill: '#544e8c', under: 4, step: 58, deep: '#2a2660' }
  ],
  weather: { kind: 'dust', n: 0.6, wind: -190, c: '#fffaf0', alpha: 0.7 }
});
// The fleet. The flagship's keel stays above his head; at his own height there is only cloud.
bgKind({
  id: 'w09_fleet', name: 'The fleet at dusk',
  sky: ['#282c5c', '#3c4888', '#645c9c', '#98689c', '#d07c88', '#f0a080', '#f8bc88'],
  light: { scene: '#bcaccf', who: '#f0e4ee', glow: 0.75 },
  layers: [
    { clip: 'w09.fFar',   depth: 0.04, y: 20, drift: 1, fill: '#7c5c90' },
    { clip: 'w09.fBeams', depth: 0.07, y: 44, drift: 9, alpha: 0.22 },
    { clip: 'w09.fShips', depth: 0.12, y: 6, drift: -3, fill: '#5c5088' },
    { clip: 'w09.fFlag',  depth: 0.24, y: 62, drift: -4 },
    { clip: 'w09.fNear',  depth: 0.5, y: -60, drift: 5, fill: '#34305f' }
  ]
});
