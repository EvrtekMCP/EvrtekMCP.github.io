'use strict';
// World 1, Neighbourhood. How the back gardens and the depot look.
// Drawn by design/art/w01.js.

sprAdd([
  { sheet: 'w01-tiles.png', clip: 'w01.lawn', w: 32, h: 32, frames: 8, row: 0 },
  { sheet: 'w01-tiles.png', clip: 'w01.lawnSub', w: 32, h: 32, frames: 8, row: 1 },
  { sheet: 'w01-tiles.png', clip: 'w01.lawnUnder', w: 32, h: 32, frames: 8, row: 2 },
  { sheet: 'w01-tiles.png', clip: 'w01.shedRoof', w: 32, h: 32, frames: 8, row: 3 },
  { sheet: 'w01-tiles.png', clip: 'w01.shedSub', w: 32, h: 32, frames: 8, row: 4 },
  { sheet: 'w01-tiles.png', clip: 'w01.shedUnder', w: 32, h: 32, frames: 8, row: 5 },
  { sheet: 'w01-tiles.png', clip: 'w01.depot', w: 32, h: 32, frames: 8, row: 6 },
  { sheet: 'w01-tiles.png', clip: 'w01.depotSub', w: 32, h: 32, frames: 8, row: 7 },
  { sheet: 'w01-tiles.png', clip: 'w01.depotUnder', w: 32, h: 32, frames: 8, row: 8 },
  { sheet: 'w01-tiles.png', clip: 'w01.fence', w: 32, h: 32, frames: 8, row: 9 },
  { sheet: 'w01-tiles.png', clip: 'w01.fenceEnds', w: 32, h: 32, frames: 3, row: 10 },
  { sheet: 'w01-tiles.png', clip: 'w01.scaffoldTop', w: 32, h: 32, frames: 8, row: 11 },
  { sheet: 'w01-tiles.png', clip: 'w01.scaffoldEnds', w: 32, h: 32, frames: 3, row: 12 },
  { sheet: 'w01-tiles2.png', clip: 'w01.rackBeam', w: 32, h: 32, frames: 8, row: 0 },
  { sheet: 'w01-tiles2.png', clip: 'w01.rackEnds', w: 32, h: 32, frames: 3, row: 1 },
  { sheet: 'w01-tiles2.png', clip: 'w01.box', w: 32, h: 32, frames: 4, row: 2 },
  { sheet: 'w01-edge.png', clip: 'w01.lawnEdge', w: 48, h: 48, frames: 8, row: 0 },
  { sheet: 'w01-edge.png', clip: 'w01.shedEdge', w: 48, h: 48, frames: 8, row: 1 },
  { sheet: 'w01-edge.png', clip: 'w01.depotEdge', w: 48, h: 48, frames: 8, row: 2 }
]);

surfKind({ id: 'w01_lawn', name: 'Garden lawn', clip: 'w01.lawn', sub: 'w01.lawnSub', under: 'w01.lawnUnder', edge: 'w01.lawnEdge',
           plain: 34, underPlain: 80, cols: ['#a2d058', '#7c4c3c', '#3a2430'] });
surfKind({ id: 'w01_shed', name: 'Shed roof and planks', clip: 'w01.shedRoof', sub: 'w01.shedSub', under: 'w01.shedUnder', edge: 'w01.shedEdge',
           plain: 34, underPlain: 74, cols: ['#a0b0bc', '#7a4a34', '#4c2c2c'] });
surfKind({ id: 'w01_depot', name: 'Depot floor', clip: 'w01.depot', sub: 'w01.depotSub', under: 'w01.depotUnder', edge: 'w01.depotEdge',
           plain: 34, underPlain: 74, cols: ['#a0b0bc', '#8c4440', '#5a2c34'] });
platKind({ id: 'w01_fence', name: 'Fence rail', clip: 'w01.fence', ends: 'w01.fenceEnds', plain: 30, cols: ['#d8a464', '#a87044', '#4c2c2c'] });
platKind({ id: 'w01_scaffold', name: 'Scaffold boards', clip: 'w01.scaffoldTop', ends: 'w01.scaffoldEnds', plain: 30, cols: ['#d8a464', '#7a4a34', '#2c3444'] });
platKind({ id: 'w01_rack', name: 'Depot rack', clip: 'w01.rackBeam', ends: 'w01.rackEnds', plain: 40, cols: ['#a0b0bc', '#6c7c90', '#2c3444'] });
blockKind({ id: 'w01_box', name: 'Mail box, taped', clip: 'w01.box', cols: ['#d0a068', '#b07c4c', '#4c2c2c'] });

sprAdd([
  { sheet: 'w01-back-gardens.png', clip: 'w01.clouds',  w: 1024, h: 140, y: 0 },
  { sheet: 'w01-back-gardens.png', clip: 'w01.skyline', w: 1024, h: 190, y: 140 },
  { sheet: 'w01-back-gardens.png', clip: 'w01.houses',  w: 1536, h: 260, y: 330 },
  { sheet: 'w01-back-gardens.png', clip: 'w01.trees',   w: 1536, h: 170, y: 590 },
  { sheet: 'w01-back-gardens.png', clip: 'w01.dogs',    w: 1536, h: 90,  y: 760 }
]);

// 1-2. The same skyline as Haines Avenue, from the other side and two hours later.
bgKind({
  id: 'w01_gardens', name: 'Back gardens, late afternoon',
  sky: ['#6ca0c0', '#94c0cc', '#bcd4c8', '#ecdcb4', '#f8d4a0'],
  layers: [
    { clip: 'w01.clouds',  depth: 0.05, y: 190, drift: 3 },
    { clip: 'w01.skyline', depth: 0.12, y: 104, fill: '#97aeb4' },
    { clip: 'w01.houses',  depth: 0.26, y: 34, fill: '#74908c' },
    { clip: 'w01.trees',   depth: 0.42, y: 12, fill: '#4f7672' },
    { clip: 'w01.dogs',    depth: 0.62, y: -16, fill: '#24403f' }
  ],
  light: { scene: '#fbeadc', who: '#fffaf2', glow: 0.35 }
});
// Inside the house that is not finished: bare blocks, window holes with the afternoon in them, timber props and what the builders left.
sprAdd([
  { sheet: 'w01-back-newhouse.png', clip: 'w01.newWall',  w: 640, h: 288, y: 0 },
  { sheet: 'w01-back-newhouse.png', clip: 'w01.newProps', w: 768, h: 288, y: 288 },
  { sheet: 'w01-back-newhouse.png', clip: 'w01.newFloor', w: 768, h: 112, y: 576 }
]);
bgKind({
  id: 'w01_newhouse', name: 'Inside the half-built house',
  sky: ['#74858d', '#74858d'], light: { scene: '#f2e6da', who: '#fffaf2', glow: 0.4 },
  layers: [
    { clip: 'w01.newWall',  depth: 0.2,  tileY: true, y: 0 },
    { clip: 'w01.newProps', depth: 0.34, tileY: true, y: 0 },
    { clip: 'w01.newFloor', depth: 0.5,  y: -4, fill: '#46535c' }
  ]
});
sprAdd([
  { sheet: 'w01-back-depot.png', clip: 'w01.depotWall', w: 1024, h: 480, y: 0 },
  { sheet: 'w01-back-depot.png', clip: 'w01.racksFar',  w: 1024, h: 330, y: 480 },
  { sheet: 'w01-back-racks.png', clip: 'w01.racksNear', w: 1536, h: 660, y: 0 },
  { sheet: 'w01-back-racks.png', clip: 'w01.depotLow',  w: 1024, h: 100, y: 660 }
]);

// 1-3. After hours. Paler with distance even in the dark, so his black cap always has something to stand against.
bgKind({
  id: 'w01_depot_in', name: 'The depot at night',
  sky: ['#2e3c5e', '#2e3c5e'],
  layers: [
    { clip: 'w01.depotWall', depth: 0.07, y: 0, fill: '#2e3c5e' },
    { clip: 'w01.racksFar',  depth: 0.17, y: 0, fill: '#283654' },
    { clip: 'w01.racksNear', depth: 0.32, y: 0, fill: '#1f2a46' },
    { clip: 'w01.depotLow',  depth: 0.54, y: -14, fill: '#18213a' }
  ],
  light: { scene: '#a4acc8', who: '#eceefa', glow: 0.9 },
  weather: { kind: 'dust', n: 0.5 }
});

sprAdd([{ sheet: 'w01-stilts.png', clip: 'w01.stilts', w: 64, h: 96, frames: 1 }, { sheet: 'w01-pole.png', clip: 'w01.pole', w: 20, h: 640, frames: 1 }]);
// What holds up a shed that he, and the dogs, run through underneath: two timber posts and a brace, three tiles high, behind him.
sceneKind({ id: 'w01_stilts', name: 'Neighbourhood: posts under a shed', clip: 'w01.stilts', w: 64, h: 96, back: true, draw: function (x, w, h) {
  function r(c, a, b, e, f) { x.fillStyle = c; x.fillRect(a, b, e, f); }
  for (var i = 0; i < 42; i += 2) { r('#1c1626', 10 + i, 58 - i, 8, 8); r('#4c2c2c', 12 + i, 58 - i, 4, 6); }
  for (i = 0; i < 2; i++) {
    var a = i ? 48 : 4;
    r('#1c1626', a, 0, 12, h); r('#5e3a30', a + 2, 0, 8, h); r('#8a5a3c', a + 2, 0, 3, h); r('#4c2c2c', a + 8, 0, 2, h);
    r('#1c1626', a - 2, h - 8, 16, 8); r('#485468', a, h - 6, 12, 6); r('#6c7c90', a, h - 6, 12, 2);
  }
} });
// A tall post for what hangs higher than that: its top is on the tile it is put on, and its foot is lost in the lawn.
sceneKind({ id: 'w01_pole', name: 'Neighbourhood: a tall post', clip: 'w01.pole', w: 20, h: 640, anchor: 'hang', back: true, draw: function (x, w, h) {
  function r(c, a, b, e, f) { x.fillStyle = c; x.fillRect(a, b, e, f); }
  r('#1c1626', 0, 0, 20, h); r('#5e3a30', 2, 0, 16, h); r('#8a5a3c', 2, 0, 5, h); r('#4c2c2c', 14, 0, 4, h);
  for (var y = 22; y < h; y += 94) { r('#1c1626', 0, y, 20, 8); r('#6c7c90', 2, y + 2, 16, 2); r('#485468', 2, y + 4, 16, 2); }
} });
// What carries a wall of bricks over a way through: a pier of bricks, two tiles wide from its left edge, three high, behind him.
sceneKind({ id: 'w01_pier', name: 'Neighbourhood: a brick pier', w: 96, h: 96, back: true, draw: function (x, w, h) {
  function r(c, a, b, e, f) { x.fillStyle = c; x.fillRect(a, b, e, f); }
  r('#1c1626', 4, 0, 56, h); r('#5a2c34', 6, 0, 52, h);
  for (var i = 0; i < 11; i++) for (var k = -1; k < 4; k++) {
    var a = Math.max(6, 6 + k * 16 + (i & 1 ? 8 : 0)), b = Math.min(58, 6 + k * 16 + (i & 1 ? 8 : 0) + 14);
    if (b > a) { r((k * 5 + i * 3) % 7 ? '#8c4440' : '#7a3a3c', a, i * 8, b - a, 6); r('#a05048', a, i * 8, b - a, 1); }
  }
  r('#1c1626', 0, 0, 64, 10); r('#485468', 2, 0, 60, 8); r('#6c7c90', 2, 0, 60, 2);                       // the slab the wall stands on
  r('#1c1626', 0, h - 12, 64, 12); r('#6c7c90', 2, h - 10, 60, 10); r('#a0b0bc', 2, h - 10, 60, 2);
  r('rgba(28,22,38,0.28)', 40, 10, 18, h - 22);
} });
// A window hole in the outside of the new house, its pane taped.
sceneKind({ id: 'w01_window', name: 'Neighbourhood: a taped window', w: 96, h: 128, anchor: 'wall', draw: function (x, w, h) {
  function r(c, a, b, e, f) { x.fillStyle = c; x.fillRect(a, b, e, f); }
  r('#1c1626', 0, 0, w, 16); r('#8c8494', 2, 2, w - 4, 12); r('#c0b8b8', 2, 2, w - 4, 3);
  r('#1c1626', 6, 14, w - 12, h - 26); r('#6a7a82', 8, 16, w - 16, h - 30); r('#84959a', 8, 16, w - 16, 4);
  r('#4e5c66', 14, 24, w - 28, h - 42); r('#7898a4', 16, 26, w - 32, h - 46); r('#a4ccd0', 16, 26, w - 32, 34); r('#c0dcd4', 16, 60, w - 32, 10);
  for (var t = 0; t < 10; t++) { r('#dfe6da', 18 + t * 6, 30 + t * 7, 6, 4); r('#dfe6da', 72 - t * 6, 30 + t * 7, 6, 4); }
  r('#1c1626', 0, h - 14, w, 14); r('#8c8494', 2, h - 12, w - 4, 10); r('#c0b8b8', 2, h - 12, w - 4, 3);
} });
// The post at the free end of a washing line that is only a picture: five tiles high, like the ones the real lines get.
sprAdd([{ sheet: 'w01-linepostlong.png', clip: 'w01.linepostlong', w: 36, h: 170, ox: 16, oy: 170, frames: 1 }]);
sceneKind({ id: 'w01_linepost', name: 'Neighbourhood: a line post', clip: 'w01.linepostlong', w: 32, h: 170, draw: function (x, w, h) {
  function r(c, a, b, e, f) { x.fillStyle = c; x.fillRect(a, b, e, f); }
  r('#1c1626', 20, 0, 8, h); r('#8c98a8', 22, 2, 4, h - 2); r('#c4ced8', 22, 2, 1, h - 2);
  r('#1c1626', 16, 4, 16, 6); r('#566274', 18, 6, 12, 2); r('#1c1626', 17, h - 8, 14, 8); r('#566274', 19, h - 6, 10, 6);
} });
