'use strict';
// World 1, level 1-2: how the back gardens look (tree houses, sheds, the new house, what stands about).
// Drawn by design/art/w01-garden.js. How to use it: design/worlds/w01-pt12.md.

sprAdd([
  { sheet: 'w01-g-tiles.png', clip: 'w01.th', w: 32, h: 32, frames: 8, row: 0 },
  { sheet: 'w01-g-tiles.png', clip: 'w01.thSub', w: 32, h: 32, frames: 8, row: 1 },
  { sheet: 'w01-g-tiles.png', clip: 'w01.thUnder', w: 32, h: 32, frames: 8, row: 2 },
  { sheet: 'w01-g-tiles.png', clip: 'w01.nb', w: 32, h: 32, frames: 8, row: 3 },
  { sheet: 'w01-g-tiles.png', clip: 'w01.nbSub', w: 32, h: 32, frames: 8, row: 4 },
  { sheet: 'w01-g-tiles.png', clip: 'w01.nbUnder', w: 32, h: 32, frames: 8, row: 5 },
  { sheet: 'w01-g-tiles2.png', clip: 'w01.gar', w: 32, h: 32, frames: 8, row: 0 },
  { sheet: 'w01-g-tiles2.png', clip: 'w01.garSub', w: 32, h: 32, frames: 8, row: 1 },
  { sheet: 'w01-g-tiles2.png', clip: 'w01.garUnder', w: 32, h: 32, frames: 8, row: 2 },
  { sheet: 'w01-g-tiles2.png', clip: 'w01.hedge', w: 32, h: 32, frames: 8, row: 3 },
  { sheet: 'w01-g-tiles2.png', clip: 'w01.hedgeSub', w: 32, h: 32, frames: 8, row: 4 },
  { sheet: 'w01-g-tiles2.png', clip: 'w01.hedgeUnder', w: 32, h: 32, frames: 8, row: 5 },
  { sheet: 'w01-g-tiles2.png', clip: 'w01.rope', w: 32, h: 32, frames: 8, row: 6 },
  { sheet: 'w01-g-tiles2.png', clip: 'w01.ropeEnds', w: 32, h: 32, frames: 3, row: 7 },
  { sheet: 'w01-g-tiles2.png', clip: 'w01.gutter', w: 32, h: 32, frames: 8, row: 8 },
  { sheet: 'w01-g-tiles2.png', clip: 'w01.gutterEnds', w: 32, h: 32, frames: 3, row: 9 },
  { sheet: 'w01-g-edge.png', clip: 'w01.thEdge', w: 48, h: 48, frames: 8, row: 0 },
  { sheet: 'w01-g-edge.png', clip: 'w01.nbEdge', w: 48, h: 48, frames: 8, row: 1 },
  { sheet: 'w01-g-edge.png', clip: 'w01.garEdge', w: 48, h: 48, frames: 8, row: 2 },
  { sheet: 'w01-g-edge.png', clip: 'w01.hedgeEdge', w: 48, h: 48, frames: 8, row: 3 }
]);

surfKind({ id: 'w01_treehouse', name: 'Tree house: boards and shingles', clip: 'w01.th', sub: 'w01.thSub', under: 'w01.thUnder', edge: 'w01.thEdge',
           plain: 56, underPlain: 62, deep: false, legs: 'timber', cols: ['#f4d49c', '#b18050', '#6a442e'] });
surfKind({ id: 'w01_newbrick', name: 'The new house: fresh brick', clip: 'w01.nb', sub: 'w01.nbSub', under: 'w01.nbUnder', edge: 'w01.nbEdge',
           plain: 46, underPlain: 86, deep: false, cols: ['#f0e4cc', '#b8745a', '#8a5648'] });
surfKind({ id: 'w01_garage', name: 'Garage: white render and ivy', clip: 'w01.gar', sub: 'w01.garSub', under: 'w01.garUnder', edge: 'w01.garEdge',
           plain: 46, underPlain: 74, deep: false, cols: ['#f4c898', '#d0c4b6', '#a4958e'] });
surfKind({ id: 'w01_hedgetop', name: 'Clipped hedge', clip: 'w01.hedge', sub: 'w01.hedgeSub', under: 'w01.hedgeUnder', edge: 'w01.hedgeEdge',
           plain: 50, underPlain: 86, deep: false, legs: 'timber', cols: ['#c4dc6c', '#35683f', '#1f4238'] });
platKind({ id: 'w01_rope', name: 'Rope bridge', clip: 'w01.rope', ends: 'w01.ropeEnds', plain: 40, cols: ['#f0d098', '#ad7a4c', '#4c2f2c'] });
platKind({ id: 'w01_gutter', name: 'Gutter that holds', clip: 'w01.gutter', ends: 'w01.gutterEnds', plain: 34, cols: ['#dce8e4', '#8c9ca4', '#3c4854'] });

// What stands about. Sizes in pixels; o is what sceneKind should know besides (frames, fps, anchor, back, glows, lit).
(function () {
  function piece(id, name, w, h, o) {
    o = o || {}; var clip = 'w01g.' + id, k;
    sprAdd({ sheet: 'w01-g-' + id + '.png', clip: clip, w: w, h: h, frames: o.frames || 1 });
    var d = { id: 'w01_' + id, name: 'Gardens: ' + name, clip: clip, w: w, h: h };
    if (o.lit) { sprAdd({ sheet: 'w01-g-' + id + '-lit.png', clip: clip + 'Lit', w: w, h: h, frames: o.frames || 1 }); d.lit = clip + 'Lit'; }
    for (k in o) if (k !== 'frames' && k !== 'lit') d[k] = o[k];
    sceneKind(d);
  }
  piece('roof_a', 'roof for a tree house 8 wide', 304, 128, { back: true });
  piece('roof_b', 'roof for a big shed 12 wide', 432, 144, { back: true, lit: true, glows: [{ x: 216, y: 92, r: 40 }] });
  piece('trunk', 'the tree under a tree house, 3 high', 160, 104, { back: true });
  piece('crown', 'the tree over a tree house', 320, 208, { back: true });
  piece('ladderrope', 'rope ladder', 48, 104, { anchor: 'hang', back: true });
  piece('lantern', 'lantern', 28, 52, { anchor: 'hang', lit: true, glows: [{ x: 14, y: 36, r: 54 }] });
  piece('bunting', 'bunting', 192, 44, { anchor: 'hang' });
  piece('tyreswing', 'tyre on a rope', 72, 136, { anchor: 'hang', frames: 4, fps: 3 });
  piece('climbframe', 'climbing frame', 160, 104, { back: true });
  piece('bbq', 'barbecue', 72, 112, { frames: 4, fps: 5, glows: [{ x: 36, y: 66, r: 34, c: '#f08030', flick: 0.4 }] });
  piece('pondgnome', 'pond with an angler', 144, 64, { frames: 2, fps: 1.5 });
  piece('flowerbed', 'flower bed', 96, 44, { frames: 3 });
  piece('rhubarb', 'rhubarb', 104, 52);
  piece('goal', 'goal', 136, 92, { back: true });
  piece('bathtub', 'bathtub with a jungle in it', 112, 96);
  piece('wheelbarrow', 'wheelbarrow, taken', 96, 60);
  piece('pigeonloft', 'pigeon loft', 112, 144, { frames: 2, fps: 1.2 });
  piece('satdish', 'dish with lodgers', 56, 72);
  piece('kite', 'kite that got away', 64, 120, { anchor: 'hang' });
  piece('rocket', 'cardboard rocket', 80, 136);
  piece('thwin', 'tree house window', 64, 64, { anchor: 'wall', frames: 2, lit: true, glows: [{ x: 32, y: 30, r: 44 }] });
  piece('thdoor', 'tree house door', 56, 72, { lit: true, glows: [{ x: 28, y: 28, r: 26 }] });
  piece('ivy', 'ivy on a wall', 80, 112, { id: 'w01_wallivy', anchor: 'wall', frames: 2 });      // w01_ivy is the street's
  piece('pipe', 'drainpipe, six high', 28, 192, { anchor: 'hang' });
  piece('newwin', 'window hole in the new house', 96, 112, { anchor: 'wall', frames: 2 });
  piece('mixer', 'cement mixer', 88, 84);
  piece('sunflowers', 'sunflowers', 88, 116);
  piece('deckchair', 'deckchair', 72, 60);
  piece('swallows', 'swallows', 128, 56, { anchor: 'hang', back: true, frames: 4, fps: 7 });
})();
// Where the trunk already holds a tree house up, the engine puts no posts of its own.
if (typeof LEGS_HAVE !== 'undefined') LEGS_HAVE.w01_trunk = 1;

sprAdd([
  { sheet: 'w01-g-eve-far.png',  clip: 'w01g.clouds', w: 1536, h: 170, y: 0 },
  { sheet: 'w01-g-eve-far.png',  clip: 'w01g.town',   w: 1536, h: 400, y: 170 },
  { sheet: 'w01-g-eve-houses.png', clip: 'w01g.houses', w: 1536, h: 360 },
  { sheet: 'w01-g-eve-trees.png', clip: 'w01g.trees',  w: 1536, h: 230 },
  { sheet: 'w01-g-eve-fence.png', clip: 'w01g.fence',  w: 1536, h: 116 }
]);
// 1-2. The backs of the same houses, an hour before the lamps. Each layer goes on below its foot, so that from the top of a tree one sees gardens and not a band.
bgKind({
  id: 'w01_gardens_eve', name: 'Back gardens, golden hour',
  sky: ['#6c78a8', '#a890ac', '#dca0a0', '#f8c490', '#fcdc9c'],
  layers: [
    { clip: 'w01g.clouds', depth: 0.05, y: 178, drift: 3 },
    { clip: 'w01g.town',   depth: 0.12, y: -96, fill: '#8c7c94' },
    { clip: 'w01g.houses', depth: 0.26, y: -66, fill: '#7c8c6c' },
    { clip: 'w01g.trees',  depth: 0.42, y: 8, fill: '#4c5c68' },
    { clip: 'w01g.fence',  depth: 0.62, y: -16, fill: '#28363e' }
  ],
  light: { scene: '#ffe4c8', who: '#fff6e8', glow: 0.55 }
});
// Two rooms: L.room(x0, y0, x1, y1, id). The wall climbs with him; what stands on the floor stands on the floor of the room.
sprAdd([
  { sheet: 'w01-g-loft.png',   clip: 'w01g.loftWall', w: 768, h: 288, y: 0 },
  { sheet: 'w01-g-loft.png',   clip: 'w01g.loftFloor', w: 768, h: 288, y: 288 },
  { sheet: 'w01-g-shedin.png', clip: 'w01g.shedWall', w: 768, h: 288, y: 0 },
  { sheet: 'w01-g-shedin.png', clip: 'w01g.shedFloor', w: 768, h: 288, y: 288 }
]);
bgKind({ id: 'w01_loft', name: 'Inside a tree house', sky: ['#6c4a3c', '#6c4a3c'],
  layers: [{ clip: 'w01g.loftWall', depth: 0.8, y: 0, tileY: true }, { clip: 'w01g.loftFloor', depth: 0.8, y: 0, rise: 1 }],
  light: { scene: '#ffe4c8', who: '#fff6e8', glow: 0.55 } });
bgKind({ id: 'w01_shedin', name: 'Inside a shed', sky: ['#565a58', '#565a58'],
  layers: [{ clip: 'w01g.shedWall', depth: 0.8, y: 0, tileY: true }, { clip: 'w01g.shedFloor', depth: 0.8, y: 0, rise: 1 }],
  light: { scene: '#ffe4c8', who: '#fff6e8', glow: 0.55 } });
// The half-built house from the inside, with the evening in its window holes; w01_newhouse is the same in the afternoon.
sprAdd([
  { sheet: 'w01-g-newhouse.png', clip: 'w01g.newWall',  w: 640, h: 288, y: 0 },
  { sheet: 'w01-g-newhouse.png', clip: 'w01g.newProps', w: 768, h: 288, y: 288 },
  { sheet: 'w01-g-newhouse.png', clip: 'w01g.newFloor', w: 768, h: 112, y: 576 }
]);
bgKind({
  id: 'w01_newhouse_eve', name: 'Inside the half-built house, evening',
  sky: ['#7c706c', '#7c706c'], light: { scene: '#ffe4c8', who: '#fff6e8', glow: 0.55 },
  layers: [
    { clip: 'w01g.newWall',  depth: 0.2,  tileY: true, y: 0 },
    { clip: 'w01g.newProps', depth: 0.34, tileY: true, y: 0 },
    { clip: 'w01g.newFloor', depth: 0.5,  y: -4, fill: '#54484c' }
  ]
});
