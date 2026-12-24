'use strict';
// World 10, Return to Sender. How this world looks: head office, marble and
// gold and red tape. Drawn by design/art/w10.js.

sprAdd([
  { sheet: 'w10-tiles.png', clip: 'w10.marble', w: 32, h: 32, frames: 8, row: 0 },
  { sheet: 'w10-tiles.png', clip: 'w10.panel', w: 32, h: 32, frames: 8, row: 1 },
  { sheet: 'w10-tiles.png', clip: 'w10.frieze', w: 32, h: 32, frames: 8, row: 2 },
  { sheet: 'w10-tiles.png', clip: 'w10.carpet', w: 32, h: 32, frames: 8, row: 3 },
  { sheet: 'w10-tiles.png', clip: 'w10.steps', w: 32, h: 32, frames: 8, row: 4 },
  { sheet: 'w10-tiles.png', clip: 'w10.rod', w: 32, h: 32, frames: 8, row: 5 },
  { sheet: 'w10-tiles.png', clip: 'w10.forms', w: 32, h: 32, frames: 8, row: 6 },
  { sheet: 'w10-tiles.png', clip: 'w10.bundles', w: 32, h: 32, frames: 8, row: 7 },
  { sheet: 'w10-tiles.png', clip: 'w10.taped', w: 32, h: 32, frames: 8, row: 8 },
  { sheet: 'w10-tiles.png', clip: 'w10.cornice', w: 32, h: 32, frames: 4, row: 9 },
  { sheet: 'w10-tiles.png', clip: 'w10.countertop', w: 32, h: 32, frames: 4, x: 128, row: 9 },
  { sheet: 'w10-tiles.png', clip: 'w10.corniceEnds', w: 32, h: 32, frames: 3, row: 10 },
  { sheet: 'w10-tiles.png', clip: 'w10.counterEnds', w: 32, h: 32, frames: 3, x: 128, row: 10 },
  { sheet: 'w10-tiles.png', clip: 'w10.formbox', w: 32, h: 32, frames: 4, row: 11 },
  { sheet: 'w10-edge.png', clip: 'w10.marbleEdge', w: 48, h: 48, frames: 8, row: 0 },
  { sheet: 'w10-edge.png', clip: 'w10.carpetEdge', w: 48, h: 48, frames: 8, row: 1 },
  { sheet: 'w10-edge.png', clip: 'w10.formsEdge', w: 48, h: 48, frames: 8, row: 2 }
]);

surfKind({ id: 'w10_marble',    name: 'Marble, gold line', clip: 'w10.marble', under: 'w10.panel', sub: 'w10.frieze', edge: 'w10.marbleEdge',
           plain: 52, underPlain: 78, cols: ['#d0ccc8', '#26346b', '#141c3c'] });
surfKind({ id: 'w10_carpet',    name: 'Red carpet, marble steps', clip: 'w10.carpet', under: 'w10.steps', sub: 'w10.rod', edge: 'w10.carpetEdge',
           plain: 60, underPlain: 40, cols: ['#c0352f', '#6c6c84', '#5c1424'] });
surfKind({ id: 'w10_paperwork', name: 'Stacked forms, red tape', clip: 'w10.forms', under: 'w10.bundles', sub: 'w10.taped', edge: 'w10.formsEdge',
           plain: 30, underPlain: 30, cols: ['#e8e2d2', '#a4a4b4', '#8c2028'] });
platKind({ id: 'w10_cornice',   name: 'Marble cornice', clip: 'w10.cornice', ends: 'w10.corniceEnds', cols: ['#e8e2d2', '#a4a4b4', '#6c6c84'] });
platKind({ id: 'w10_counter',   name: 'Mahogany counter', clip: 'w10.countertop', ends: 'w10.counterEnds', cols: ['#b87c58', '#8c5040', '#341c20'] });
blockKind({ id: 'w10_formbox',  name: 'Box of forms', clip: 'w10.formbox', cols: ['#b87c58', '#8c5040', '#341c20'] });

// The hall has as many floors as the level needs: all but the counter repeats upwards.
sprAdd([
  { sheet: 'w10-back-hall.png', clip: 'w10.corridors', w: 1024, h: 384, y: 0 },
  { sheet: 'w10-back-hall.png', clip: 'w10.galleries', w: 1024, h: 320, y: 384 },
  { sheet: 'w10-back-hall.png', clip: 'w10.columns',   w: 1024, h: 256, y: 704 },
  { sheet: 'w10-back-hall.png', clip: 'w10.desk',      w: 1024, h: 104, y: 960 },
  { sheet: 'w10-back-lift.png', clip: 'w10.lifts',     w: 128,  h: 320, frames: 16, fps: 8 }
]);
bgKind({
  id: 'w10_hall', name: 'The endless hall',
  sky: ['#a0adce', '#aab6d3'],
  layers: [
    { clip: 'w10.corridors', depth: 0.07, y: -10, tileY: true },
    { clip: 'w10.galleries', depth: 0.18, y: -40, tileY: true },
    { clip: 'w10.lifts',     depth: 0.3,  y: -50, x: 300, gap: 640, tileY: true },
    { clip: 'w10.columns',   depth: 0.44, y: -20, tileY: true },
    { clip: 'w10.desk',      depth: 0.62, y: -26, fill: '#465280' }
  ],
  weather: 'dust'
});
sprAdd([
  { sheet: 'w10-back-maze.png', clip: 'w10.cells',    w: 1024, h: 288, y: 0 },
  { sheet: 'w10-back-maze.png', clip: 'w10.offices',  w: 1024, h: 288, y: 288 },
  { sheet: 'w10-back-maze.png', clip: 'w10.towers',   w: 1024, h: 416, y: 576 },
  { sheet: 'w10-back-maze.png', clip: 'w10.cabinets', w: 1024, h: 96,  y: 992 }
]);
bgKind({
  id: 'w10_maze', name: 'Offices stacked like shelves',
  sky: ['#5a6796', '#65729f'], light: { scene: '#c4bcc8', who: '#f8f4f4', glow: 0.8 },
  layers: [
    { clip: 'w10.cells',    depth: 0.07, y: 0,   tileY: true },
    { clip: 'w10.offices',  depth: 0.2,  y: -30, tileY: true },
    { clip: 'w10.towers',   depth: 0.38, y: -30, tileY: true },
    { clip: 'w10.cabinets', depth: 0.62, y: -30, fill: '#38426e' }
  ],
  weather: 'dust'
});
// The night outside does not climb with him, only the wall of windows does.
sprAdd([
  { sheet: 'w10-back-top.png', clip: 'w10.stars',   w: 1024, h: 230, y: 0 },
  { sheet: 'w10-back-top.png', clip: 'w10.route',   w: 1024, h: 210, y: 230 },
  { sheet: 'w10-back-top.png', clip: 'w10.cloudsea', w: 1024, h: 150, y: 440 },
  { sheet: 'w10-back-top.png', clip: 'w10.windows', w: 1024, h: 400, y: 590 },
  { sheet: 'w10-back-top.png', clip: 'w10.rail',    w: 1024, h: 66,  y: 990 }
]);
bgKind({
  id: 'w10_top', name: 'The top floor, above the clouds',
  sky: ['#28346c', '#40529a', '#6c84c0', '#98acd8', '#98acd8'], light: { scene: '#949cc8', who: '#e6e8f6', glow: 1 },
  layers: [
    { clip: 'w10.stars',    depth: 0.02, y: 150, rise: 0 },
    { clip: 'w10.route',    depth: 0.06, y: 44,  rise: 0.01, fill: '#34427b' },
    { clip: 'w10.cloudsea', depth: 0.12, y: 26,  rise: 0.03, drift: 3, fill: '#54689f' },
    { clip: 'w10.windows',  depth: 0.3,  y: 8, tileY: true },
    { clip: 'w10.rail',     depth: 0.62, y: -14, fill: '#364074' }
  ]
});
