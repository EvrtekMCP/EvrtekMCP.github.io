'use strict';
// World 4, Sorting Works. How this world looks. The sheets are drawn by design/art/w04.js.
(function () {
  var add = [], T = 'w04-tiles.png', E = 'w04-edge.png';
  ['plate', 'plateUnder', 'plateSub', 'brick', 'brickUnder', 'brickSub', 'grate', 'grateUnder', 'grateSub'].forEach(function (n, i) { add.push({ sheet: T, clip: 'w04.' + n, w: 32, h: 32, frames: 4, row: i }); });
  add.push({ sheet: T, clip: 'w04.gantry', w: 32, h: 32, frames: 4, row: 9 }, { sheet: T, clip: 'w04.gantryEnds', w: 32, h: 32, frames: 3, row: 10 },
           { sheet: T, clip: 'w04.duct', w: 32, h: 32, frames: 4, row: 11 }, { sheet: T, clip: 'w04.ductEnds', w: 32, h: 32, frames: 3, row: 12 },
           { sheet: T, clip: 'w04.parcel', w: 32, h: 32, frames: 4, row: 13 });
  ['plateEdge', 'brickEdge', 'grateEdge'].forEach(function (n, i) { add.push({ sheet: E, clip: 'w04.' + n, w: 48, h: 48, frames: 8, row: i }); });
  function strips(sheet, list) { var y = 0; list.forEach(function (s) { add.push({ sheet: sheet, clip: 'w04.' + s[0], w: 1024, h: s[1], y: y }); y += s[1]; }); }
  strips('w04-back-hall.png', [['hallWall', 380], ['hallBeams', 380], ['hallBelts', 210], ['hallRail', 120], ['hallNear', 160]]);
  strips('w04-back-night.png', [['nightWall', 380], ['nightBelts', 210], ['nightLight', 272], ['nightLamps', 210], ['nightNear', 160]]);
  strips('w04-back-engine.png', [['engWall', 380], ['engPipes', 300], ['engSteam', 120], ['engNear', 140]]);
  add.push({ sheet: 'w04-back-wheels.png', clip: 'w04.engWheels', w: 512, h: 260, frames: 4, fps: 7 });
  sprAdd(add);
})();

surfKind({ id: 'w04_plate', name: 'Chequer plate', clip: 'w04.plate', under: 'w04.plateUnder', sub: 'w04.plateSub', edge: 'w04.plateEdge', plain: 66, underPlain: 84, cols: ['#e07b2c', '#3a4350', '#262c38'] });
surfKind({ id: 'w04_brickwork', name: 'Sooty brickwork', clip: 'w04.brick', under: 'w04.brickUnder', sub: 'w04.brickSub', edge: 'w04.brickEdge', plain: 64, underPlain: 86, cols: ['#a87454', '#5c3834', '#3c2428'] });
surfKind({ id: 'w04_grating', name: 'Iron grating', clip: 'w04.grate', under: 'w04.grateUnder', sub: 'w04.grateSub', edge: 'w04.grateEdge', plain: 60, underPlain: 80, cols: ['#98a8b4', '#3a4350', '#262c38'] });
platKind({ id: 'w04_gantry', name: 'Orange gantry', clip: 'w04.gantry', ends: 'w04.gantryEnds', hung: ['#98a8b4', '#262c38'], plain: 60, cols: ['#fcb868', '#e07b2c', '#6c2c18'] });
platKind({ id: 'w04_duct', name: 'Tin air duct', clip: 'w04.duct', ends: 'w04.ductEnds', hung: ['#98a8b4', '#262c38'], plain: 60, cols: ['#d0e4e0', '#98a8b4', '#3a4350'] });
blockKind({ id: 'w04_parcel', name: 'Paper parcel', clip: 'w04.parcel', cols: ['#f0d0a0', '#cda36a', '#6c4c30'] });

// The top of the sky is the colour of the roof, for when he climbs above the painted wall.
bgKind({ id: 'w04_hall', name: 'Sorting hall, by day', sky: ['#94827c', '#b09c88'],
  layers: [
    { clip: 'w04.hallWall', depth: 0.07, y: 10, fill: '#a29083' },
    { clip: 'w04.hallBelts', depth: 0.17, y: 14, fill: '#7e7581' },
    { clip: 'w04.hallBeams', depth: 0.07, y: 10, alpha: 0.3 },
    { clip: 'w04.hallRail', depth: 0.3, y: 212, drift: 12 },
    { clip: 'w04.hallNear', depth: 0.46, y: -20, fill: '#434453' }
  ],
  light: { scene: '#fbeedd', who: null, glow: 0.35 }, weather: 'dust' });
bgKind({ id: 'w04_engine', name: 'Machine room', sky: ['#5e4c52', '#7e6660'], beam: ['#16141c', '#3a4350', '#5f6f7d', '#262c38'],
  layers: [
    { clip: 'w04.engWall', depth: 0.07, y: 10, fill: '#6f5a5b' },
    { clip: 'w04.engWheels', depth: 0.17, y: 18, gap: 240 },
    { clip: 'w04.engPipes', depth: 0.3, y: 14 },
    { clip: 'w04.engSteam', depth: 0.36, y: 60, drift: 9, alpha: 0.22 },
    { clip: 'w04.engNear', depth: 0.48, y: -18, fill: '#38333f' }
  ],
  light: { scene: '#dcc4b0', who: '#fff6ec', glow: 0.7 }, weather: { kind: 'embers', n: 0.14, alpha: 0.6 } });
bgKind({ id: 'w04_night', name: 'Sorting hall, night shift', sky: ['#2a3150', '#3a4468'],
  layers: [
    { clip: 'w04.nightWall', depth: 0.07, y: 10, fill: '#343d5f' },
    { clip: 'w04.nightBelts', depth: 0.17, y: 14, fill: '#2f3759' },
    { clip: 'w04.nightLight', depth: 0.3, y: 48, alpha: 0.15 },
    { clip: 'w04.nightLamps', depth: 0.3, y: 110 },
    { clip: 'w04.nightNear', depth: 0.46, y: -20, fill: '#1c2138' }
  ],
  light: { scene: '#8c94c0', who: '#e6e8f4', glow: 1 }, weather: { kind: 'dust', n: 0.6, alpha: 0.5 } });
