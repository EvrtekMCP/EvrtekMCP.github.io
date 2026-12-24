'use strict';
// World 5, Harbour. How this world looks.
// Drawn by design/art/w05.js.

sprAdd([
  { sheet: 'w05-tiles.png', clip: 'w05.quay', w: 32, h: 32, frames: 8, row: 0 },
  { sheet: 'w05-tiles.png', clip: 'w05.quaySub', w: 32, h: 32, frames: 8, row: 1 },
  { sheet: 'w05-tiles.png', clip: 'w05.quayUnder', w: 32, h: 32, frames: 8, row: 2 },
  { sheet: 'w05-tiles.png', clip: 'w05.mud', w: 32, h: 32, frames: 8, row: 3 },
  { sheet: 'w05-tiles.png', clip: 'w05.mudSub', w: 32, h: 32, frames: 8, row: 4 },
  { sheet: 'w05-tiles.png', clip: 'w05.mudUnder', w: 32, h: 32, frames: 8, row: 5 },
  { sheet: 'w05-tiles.png', clip: 'w05.deck', w: 32, h: 32, frames: 8, row: 6 },
  { sheet: 'w05-tiles.png', clip: 'w05.deckSub', w: 32, h: 32, frames: 8, row: 7 },
  { sheet: 'w05-tiles.png', clip: 'w05.deckUnder', w: 32, h: 32, frames: 8, row: 8 },
  { sheet: 'w05-tiles.png', clip: 'w05.plank', w: 32, h: 32, frames: 8, row: 9 },
  { sheet: 'w05-tiles.png', clip: 'w05.plankEnds', w: 32, h: 32, frames: 3, row: 10 },
  { sheet: 'w05-tiles.png', clip: 'w05.tyre', w: 32, h: 32, frames: 8, row: 11 },
  { sheet: 'w05-tiles.png', clip: 'w05.tyreEnds', w: 32, h: 32, frames: 3, row: 12 },
  { sheet: 'w05-tiles.png', clip: 'w05.fishbox', w: 32, h: 32, frames: 4, row: 13 },
  { sheet: 'w05-edge.png', clip: 'w05.quayEdge', w: 48, h: 48, frames: 8, row: 0 },
  { sheet: 'w05-edge.png', clip: 'w05.mudEdge', w: 48, h: 48, frames: 8, row: 1 },
  { sheet: 'w05-edge.png', clip: 'w05.deckEdge', w: 48, h: 48, frames: 8, row: 2 }
]);

surfKind({ id: 'w05_quay', name: 'Quay stones', clip: 'w05.quay', sub: 'w05.quaySub', under: 'w05.quayUnder', edge: 'w05.quayEdge',
           plain: 36, underPlain: 40, cols: ['#a8aca8', '#505864', '#343844'] });
surfKind({ id: 'w05_mud', name: 'Harbour bed', clip: 'w05.mud', sub: 'w05.mudSub', under: 'w05.mudUnder', edge: 'w05.mudEdge',
           plain: 40, underPlain: 66, cols: ['#d9c08a', '#90694c', '#3c2c2c'] });
surfKind({ id: 'w05_deck', name: 'Pier deck', clip: 'w05.deck', sub: 'w05.deckSub', under: 'w05.deckUnder', edge: 'w05.deckEdge',
           plain: 26, underPlain: 40, cols: ['#bc9468', '#644838', '#3c2c2c'] });
platKind({ id: 'w05_plank', name: 'Gangplank', clip: 'w05.plank', ends: 'w05.plankEnds', plain: 25, cols: ['#bc9468', '#90694c', '#3c2c2c'] });
platKind({ id: 'w05_tyre', name: 'Tyres and a fender', clip: 'w05.tyre', ends: 'w05.tyreEnds', plain: 25, cols: ['#788088', '#343844', '#141826'] });
blockKind({ id: 'w05_fishbox', name: 'Fish box', clip: 'w05.fishbox', cols: ['#7cb0b8', '#386478', '#122434'] });

// Strips of different heights share a sheet; design/art/w05.js prints each one's y.
sprAdd([
  { sheet: 'w05-back-low.png',   clip: 'w05.lowClouds', w: 1024, h: 150, y: 0 },
  { sheet: 'w05-back-low.png',   clip: 'w05.lowCliffs', w: 1536, h: 190, y: 150 },
  { sheet: 'w05-back-low.png',   clip: 'w05.lowBoats',  w: 1536, h: 170, y: 340 },
  { sheet: 'w05-back-low.png',   clip: 'w05.lowBed',    w: 1536, h: 130, y: 510 },
  { sheet: 'w05-back-gulls.png', clip: 'w05.gulls',     w: 512,  h: 70, frames: 4, fps: 5 },
  { sheet: 'w05-back-hall.png',  clip: 'w05.hallOut',   w: 1024, h: 330, y: 0 },
  { sheet: 'w05-back-hall.png',  clip: 'w05.hallWall',  w: 1024, h: 600, y: 330 },
  { sheet: 'w05-back-hall.png',  clip: 'w05.hallIron',  w: 1024, h: 600, y: 930 },
  { sheet: 'w05-back-hall.png',  clip: 'w05.hallFloor', w: 1024, h: 90,  y: 1530 },
  { sheet: 'w05-back-high.png',  clip: 'w05.highClouds', w: 1024, h: 210, y: 0 },
  { sheet: 'w05-back-high.png',  clip: 'w05.highLight', w: 1536, h: 200, y: 210 },
  { sheet: 'w05-back-high.png',  clip: 'w05.highTown',  w: 1536, h: 200, y: 410 },
  { sheet: 'w05-back-beam.png',  clip: 'w05.beam',      w: 408,  h: 120, frames: 5, fps: 2.5 },
  { sheet: 'w05-back-sea.png',   clip: 'w05.sea',       w: 512,  h: 130, frames: 4, fps: 5 }
]);

// 5-1. Wide and empty: the sea has gone out as far as it goes.
bgKind({
  id: 'w05_low', name: 'Harbour, evening at low tide',
  sky: ['#6488b4', '#9cb0c0', '#e8ccb0', '#f8dca4', '#f8dca4'],
  layers: [
    { clip: 'w05.lowClouds', depth: 0.05, y: 190, drift: 3 },
    { clip: 'w05.lowCliffs', depth: 0.10, y: 76, fill: '#c4b8b0' },
    { clip: 'w05.gulls',     depth: 0.18, y: 205, drift: 16, gap: 420 },
    { clip: 'w05.lowBoats',  depth: 0.28, y: 0, fill: '#9c847e' },
    { clip: 'w05.lowBed',    depth: 0.55, y: -16, fill: '#544c5a' }
  ],
  light: { scene: '#f0dcd0', who: '#fff8f0', glow: 0.3 }
});

// 5-2. Inside, out of the wind. The wall and the view through its doors climb together.
bgKind({
  id: 'w05_hall', name: 'Fish hall',
  sky: ['#2c4752', '#2c4752'],
  layers: [
    { clip: 'w05.hallOut',   depth: 0.10, y: 0, rise: 0.3, fill: '#5c8088' },
    { clip: 'w05.hallWall',  depth: 0.30, y: 0, fill: '#5c8088' },
    { clip: 'w05.hallIron',  depth: 0.44, y: -10 },
    { clip: 'w05.hallFloor', depth: 0.62, y: -18, fill: '#2c4854' }
  ],
  light: { scene: '#c4d0d0', who: '#f6fbf8', glow: 0.6 }
});

// 5-3. The same harbour with all of it back again, and more. The beam lies on the lamp:
// same depth as the headland, its gap makes up the headland's width, x puts it there.
bgKind({
  id: 'w05_high', name: 'Harbour, night and high water',
  sky: ['#141d3a', '#1d3260', '#38588a', '#5478a0', '#5478a0'],
  layers: [
    { clip: 'w05.highClouds', depth: 0.05, y: 160, drift: 14 },
    { clip: 'w05.highLight',  depth: 0.09, y: 82, fill: '#23426a' },
    { clip: 'w05.beam',       depth: 0.09, y: 174, x: -116, gap: 1128, alpha: 0.45 },
    { clip: 'w05.highTown',   depth: 0.26, y: 26, fill: '#1c4058' },
    { clip: 'w05.sea',        depth: 0.58, y: -36, drift: 26, fill: '#102a3a' }
  ],
  light: { scene: '#8290c0', who: '#d8e0f2', glow: 1 },
  weather: { kind: 'rain', n: 0.5 }
});
