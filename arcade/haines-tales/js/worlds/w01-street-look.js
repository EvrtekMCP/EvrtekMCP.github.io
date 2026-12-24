'use strict';
// World 1, level 1-1: how Haines Avenue looks (ground, houses, sky, what stands about). A bright morning in summer.
// Drawn by design/art/w01-street.js. How to use the parts: design/worlds/w01-pt11.md.

(function () {
  var t = [], T = 'w01-street-tiles.png', T2 = 'w01-street-tiles2.png', T3 = 'w01-street-tiles3.png';
  function row(sheet, r, clip, n) { t.push({ sheet: sheet, clip: 'w01s.' + clip, w: 32, h: 32, frames: n || 8, row: r }); }
  ['pave', 'paveSub', 'paveUnder', 'road', 'roadUnder', 'verge', 'vergeSub', 'vergeUnder'].forEach(function (c, i) { row(T, i, c); });
  row(T2, 0, 'wall'); row(T2, 1, 'wallUnder'); row(T2, 3, 'cellar'); row(T2, 4, 'cellarUnder');
  row(T3, 0, 'porch', 4); row(T3, 1, 'porchEnds', 3); row(T3, 2, 'branch', 4); row(T3, 3, 'branchEnds', 3); row(T3, 4, 'plank', 4); row(T3, 5, 'plankEnds', 3); row(T3, 6, 'crate', 4);
  ['paveEdge', 'roadEdge', 'vergeEdge', 'wallEdge', 'cellarEdge'].forEach(function (c, i) { t.push({ sheet: 'w01-street-edge.png', clip: 'w01s.' + c, w: 48, h: 48, frames: 8, row: i }); });
  sprAdd(t);
})();
surfKind({ id: 'w01_pavement', name: 'Street: pavement', clip: 'w01s.pave', sub: 'w01s.paveSub', under: 'w01s.paveUnder', edge: 'w01s.paveEdge', plain: 60, underPlain: 93, cols: ['#fff4d8', '#7a4e40', '#44282f'] });
surfKind({ id: 'w01_road', name: 'Street: road', clip: 'w01s.road', under: 'w01s.roadUnder', edge: 'w01s.roadEdge', plain: 60, underPlain: 93, cols: ['#b0b4b4', '#7a4e40', '#44282f'] });
surfKind({ id: 'w01_verge', name: 'Street: clipped grass', clip: 'w01s.verge', sub: 'w01s.vergeSub', under: 'w01s.vergeUnder', edge: 'w01s.vergeEdge', plain: 50, underPlain: 93, cols: ['#c4e478', '#7a4e40', '#44282f'] });
surfKind({ id: 'w01_frontwall', name: 'Street: house and garden wall', clip: 'w01s.wall', under: 'w01s.wallUnder', edge: 'w01s.wallEdge', deep: false, plain: 62, underPlain: 80, cols: ['#fff6dc', '#d8a07c', '#8c5a50'] });
surfKind({ id: 'w01_cellar', name: 'Street: old cellar brick', clip: 'w01s.cellar', under: 'w01s.cellarUnder', edge: 'w01s.cellarEdge', plain: 62, underPlain: 84, cols: ['#c8b4a4', '#603c42', '#33222e'] });
platKind({ id: 'w01_porch', name: 'Street: porch roof', clip: 'w01s.porch', ends: 'w01s.porchEnds', cols: ['#dc9068', '#8c4440', '#5a2c34'] });
platKind({ id: 'w01_branch', name: 'Street: strong branch', clip: 'w01s.branch', ends: 'w01s.branchEnds', cols: ['#e0b888', '#7a4a34', '#2a1c2c'] });
platKind({ id: 'w01_plank', name: 'Street: scaffold plank', clip: 'w01s.plank', ends: 'w01s.plankEnds', cols: ['#f4d090', '#a87044', '#4c2c2c'] });
blockKind({ id: 'w01_crate', name: 'Street: removal crate', clip: 'w01s.crate', cols: ['#f4d090', '#a87044', '#4c2c2c'] });

// What stands about: id, name, w, h, frames; with fps the frames move.
(function () {
  [['house_a', 'cream house', 288, 352, 1], ['house_b', 'brick house with a tuba', 320, 368, 1], ['house_c', 'tall blue house', 264, 400, 1],
   ['shop', 'corner shop', 320, 336, 1], ['car_a', 'small round car', 136, 76, 2], ['car_b', 'old estate', 200, 104, 1],
   ['tree_a', 'lime tree', 200, 250, 2], ['tree_b', 'tall tree', 176, 300, 1], ['picket', 'picket fence', 96, 48, 2],
   ['hedge', 'clipped hedge', 112, 88, 3], ['lamp', 'lamp', 48, 180, 1], ['hydrant', 'hydrant', 36, 48, 1],
   ['bench', 'bench', 104, 56, 1], ['bike', 'a child\'s bike', 80, 44, 1], ['hoop', 'basketball hoop', 64, 176, 1],
   ['lorry', 'removal lorry', 400, 208, 1], ['statue', 'stern statue', 96, 216, 1], ['pond', 'duck pond', 256, 56, 4, 3],
   ['bins', 'bins', 88, 72, 2], ['sprinkler', 'sprinkler', 160, 72, 6, 10],
   // the painters: each carries a w01_plank of its own width in its top row
   ['scaff_low', 'scaffold, 5 wide, 4 high', 160, 128, 1], ['scaff_mid', 'scaffold, 5 wide, 5 high', 160, 160, 1], ['scaff_long', 'scaffold, 6 wide, 4 high', 192, 128, 1], ['scaff_tall', 'scaffold, 5 wide, 9 high', 160, 288, 2],
   // on a big wall
   ['sash', 'window with shutters, on a wall', 112, 112, 4], ['ivy', 'ivy, hanging down a wall', 96, 128, 2],
   // under the street, laid over the soil
   ['dig_mole', 'under it, a mole at home', 128, 64, 1], ['dig_bones', 'under it, old bones', 160, 64, 1], ['dig_pipe', 'under it, a cracked main', 128, 64, 1], ['dig_chest', 'under it, a chest', 96, 64, 1]]
    .forEach(function (k) {
      var d = { id: 'w01_' + k[0], name: 'Street: ' + k[1], w: k[2], h: k[3] };
      if (/^dig|sash/.test(k[0])) d.anchor = 'wall'; else if (k[0] === 'ivy') d.anchor = 'hang';
      d.clip = 'w01s.' + k[0]; if (k[5]) d.fps = k[5];
      sprAdd([{ sheet: 'w01-st-' + k[0] + '.png', clip: d.clip, w: k[2], h: k[3], frames: k[4], fps: k[5] || 0, loop: !!k[5] }]);
      sceneKind(d);
    });
})();

sprAdd([
  { sheet: 'w01-back-avenue.png', clip: 'w01s.clouds',  w: 1024, h: 130, y: 0 },
  { sheet: 'w01-back-avenue.png', clip: 'w01s.skyline', w: 1024, h: 290, y: 130 },
  { sheet: 'w01-back-avenue.png', clip: 'w01s.houses',  w: 1536, h: 370, y: 420 },
  { sheet: 'w01-back-avenue.png', clip: 'w01s.trees',   w: 1536, h: 240, y: 790 },
  { sheet: 'w01-back-avenue.png', clip: 'w01s.fences',  w: 1536, h: 120, y: 1030 }
]);
// The row of houses of 1-2, from the front and at nine in the morning.
bgKind({
  id: 'w01_street', name: 'Haines Avenue, morning',
  sky: ['#58b0e8', '#84c8f0', '#b4e0f0', '#dcf0e4', '#fcf0cc'],
  layers: [
    { clip: 'w01s.clouds',  depth: 0.05, y: 210, drift: 4 },
    { clip: 'w01s.skyline', depth: 0.12, y: 24, fill: '#98c0ac' },
    { clip: 'w01s.houses',  depth: 0.26, y: -60, fill: '#84b48c' },
    { clip: 'w01s.trees',   depth: 0.42, y: -46, fill: '#4c8878' },
    { clip: 'w01s.fences',  depth: 0.62, y: -14, fill: '#2c5c5c' }
  ],
  light: { scene: '#fff6e8', who: '#ffffff', glow: 0.1 }
});
// The two rooms. The lowest four rows hold everything one should see; above that rafters and pipes, for higher ones.
sprAdd([{ sheet: 'w01-back-garage.png', clip: 'w01s.garage', w: 640, h: 288 }, { sheet: 'w01-back-cellar.png', clip: 'w01s.cellarwall', w: 640, h: 288 }]);
bgKind({ id: 'w01_garage', name: 'Inside a garage', sky: ['#a08c80', '#a08c80'], light: { scene: '#fff6e8', who: '#ffffff', glow: 0.2 },
         layers: [{ clip: 'w01s.garage', depth: 0.6, rise: 1, y: 0, tileY: true }] });
bgKind({ id: 'w01_cellarwall', name: 'Behind the cellars', sky: ['#503e4a', '#503e4a'], light: { scene: '#f4e8e8', who: '#ffffff', glow: 0.5 },
         layers: [{ clip: 'w01s.cellarwall', depth: 0.6, rise: 1, y: 0, tileY: true }] });
// A front door is two tiles wide, so the houses stand half a tile to the left: the porch and the door in the column of the house and the one before it.
['W01_HOUSE_A', 'W01_HOUSE_B', 'W01_HOUSE_C', 'W01_SHOP'].forEach(function (id) { var d = SC_DEF[looksG()['SC_' + id]]; if (d) d.shift = -16; });
// The trees stand behind their branches: what he climbs on is seen in front of the leaves.
['W01_TREE_A', 'W01_TREE_B'].forEach(function (id) { var d = SC_DEF[looksG()['SC_' + id]]; if (d) d.back = true; });
// The scaffolds stand behind their planks; the one six wide begins on a whole tile.
['W01_SCAFF_LOW', 'W01_SCAFF_MID', 'W01_SCAFF_LONG', 'W01_SCAFF_TALL'].forEach(function (id) { var d = SC_DEF[looksG()['SC_' + id]]; if (d) { d.back = true; if (id === 'W01_SCAFF_LONG') d.shift = 16; } });
