'use strict';
// World 2, High Street. How this world looks: the ground and the backgrounds.
// Drawn by design/art/w02.js. Scenery and moving parts come through js/props.js.

sprAdd([
  { sheet: 'w02-tiles.png', clip: 'w02.cobble',   w: 32, h: 32, frames: 8, row: 0 },
  { sheet: 'w02-tiles.png', clip: 'w02.earth',    w: 32, h: 32, frames: 8, row: 1 },
  { sheet: 'w02-tiles.png', clip: 'w02.pipe',     w: 32, h: 32, frames: 8, row: 2 },
  { sheet: 'w02-tiles.png', clip: 'w02.cornice',  w: 32, h: 32, frames: 8, row: 3 },
  { sheet: 'w02-tiles.png', clip: 'w02.brick',    w: 32, h: 32, frames: 8, row: 4 },
  { sheet: 'w02-tiles.png', clip: 'w02.painted',  w: 32, h: 32, frames: 8, row: 5 },
  { sheet: 'w02-tiles.png', clip: 'w02.parquet',  w: 32, h: 32, frames: 8, row: 6 },
  { sheet: 'w02-tiles.png', clip: 'w02.below',    w: 32, h: 32, frames: 8, row: 7 },
  { sheet: 'w02-tiles.png', clip: 'w02.beam',     w: 32, h: 32, frames: 8, row: 8 },
  { sheet: 'w02-tiles.png', clip: 'w02.stallroof',    w: 32, h: 32, frames: 4, row: 9 },
  { sheet: 'w02-tiles.png', clip: 'w02.fruitbox', w: 32, h: 32, frames: 4, x: 128, row: 9 },
  { sheet: 'w02-tiles.png', clip: 'w02.stallEnds', w: 32, h: 32, frames: 3, row: 10 },
  { sheet: 'w02-tiles.png', clip: 'w02.shelf',    w: 32, h: 32, frames: 4, row: 11 },
  { sheet: 'w02-tiles.png', clip: 'w02.shelfEnds', w: 32, h: 32, frames: 3, row: 12 },
  { sheet: 'w02-edge.png',  clip: 'w02.cobbleEdge',  w: 48, h: 48, frames: 8, row: 0 },
  { sheet: 'w02-edge.png',  clip: 'w02.wallEdge',    w: 48, h: 48, frames: 8, row: 1 },
  { sheet: 'w02-edge.png',  clip: 'w02.parquetEdge', w: 48, h: 48, frames: 8, row: 2 },
  { sheet: 'w02-back-street.png', clip: 'w02.clouds',   w: 1024, h: 100, y: 0 },
  { sheet: 'w02-back-street.png', clip: 'w02.hills',    w: 1024, h: 250, y: 100 },
  { sheet: 'w02-back-street.png', clip: 'w02.roofs',    w: 1024, h: 170, y: 350 },
  { sheet: 'w02-back-street.png', clip: 'w02.street',   w: 1024, h: 230, y: 520 },
  { sheet: 'w02-back-street.png', clip: 'w02.market',   w: 1024, h: 74,  y: 750 },
  { sheet: 'w02-back-parade.png', clip: 'w02.balloons', w: 1024, h: 210, y: 0 },
  { sheet: 'w02-back-parade.png', clip: 'w02.dressed',  w: 1024, h: 230, y: 210 },
  { sheet: 'w02-back-parade.png', clip: 'w02.crowd',    w: 1024, h: 84,  y: 440 },
  { sheet: 'w02-back-shop.png',   clip: 'w02.gallery',  w: 1024, h: 176, y: 0 },
  { sheet: 'w02-back-shop.png',   clip: 'w02.hall',     w: 1024, h: 352, y: 176 },
  { sheet: 'w02-back-shop.png',   clip: 'w02.units',    w: 1024, h: 170, y: 528 },
  { sheet: 'w02-back-shop.png',   clip: 'w02.counter',  w: 1024, h: 76,  y: 698 }
]);

surfKind({ id: 'w02_cobble', name: 'Cobbled street', clip: 'w02.cobble', under: 'w02.earth', sub: 'w02.pipe', edge: 'w02.cobbleEdge',
           plain: 58, underPlain: 88, cols: ['#dcd2c8', '#807a88', '#33232c'] });
surfKind({ id: 'w02_shopwall', name: 'Shop roof and brick wall', clip: 'w02.cornice', under: 'w02.brick', sub: 'w02.painted', edge: 'w02.wallEdge',
           plain: 66, underPlain: 84, cols: ['#fcf0d0', '#8c4440', '#5a2c34'] });
surfKind({ id: 'w02_parquet', name: 'Shop floor with a runner', clip: 'w02.parquet', under: 'w02.below', sub: 'w02.beam', edge: 'w02.parquetEdge',
           plain: 66, underPlain: 90, cols: ['#f89878', '#90603c', '#3c2428'] });
platKind({ id: 'w02_stallroof', name: 'Market stall top', clip: 'w02.stallroof', ends: 'w02.stallEnds', posts: ['#fcf0d0', '#5a3b2a'], cols: ['#fcf0d0', '#d85040', '#6c1c2c'] });
platKind({ id: 'w02_shelf', name: 'Shop shelf', clip: 'w02.shelf', ends: 'w02.shelfEnds', cols: ['#c89458', '#90603c', '#3c2428'] });
blockKind({ id: 'w02_fruitbox', name: 'Fruit box', clip: 'w02.fruitbox', cols: ['#c89458', '#90603c', '#3c2428'] });

bgKind({
  id: 'w02_morning', name: 'High Street, market morning',
  sky: ['#78b4d8', '#a8d4dc', '#f0e8cc', '#fce0b0'],
  layers: [
    { clip: 'w02.clouds', depth: 0.05, y: 230, drift: 4 },
    { clip: 'w02.hills',  depth: 0.12, y: 44, fill: '#93bbb9' },
    { clip: 'w02.roofs',  depth: 0.25, y: 34, fill: '#a9b0ab' },
    { clip: 'w02.street', depth: 0.42, y: -4, fill: '#758184' },
    { clip: 'w02.market', depth: 0.62, y: -16, fill: '#386067' }
  ]
});
// Indoors. The two far layers repeat upwards, so the shop has as many floors as the level needs.
bgKind({
  id: 'w02_shop', name: 'Inside the department store',
  sky: ['#94b8b0', '#b4ccb8'], light: 'inside',
  layers: [
    { clip: 'w02.gallery', depth: 0.12, y: -20, tileY: true },
    { clip: 'w02.hall',    depth: 0.28, y: -120, tileY: true },
    { clip: 'w02.units',   depth: 0.44, y: -8 },
    { clip: 'w02.counter', depth: 0.62, y: -16, fill: '#2c5358' }
  ]
});
// Noon: the hills and roofs of the morning, a street dressed up, and paper in the air.
bgKind({
  id: 'w02_parade', name: 'High Street, the parade at noon',
  sky: ['#4c9cd8', '#84c4e4', '#b8e0e4', '#e8f0d8'],
  layers: [
    { clip: 'w02.hills',    depth: 0.12, y: 44, fill: '#93bbb9' },
    { clip: 'w02.balloons', depth: 0.18, y: 100, drift: 3 },
    { clip: 'w02.roofs',    depth: 0.25, y: 34, fill: '#a9b0ab' },
    { clip: 'w02.dressed',  depth: 0.42, y: -4, fill: '#718187' },
    { clip: 'w02.crowd',    depth: 0.62, y: -22, fill: '#3e6972' }
  ],
  weather: [
    { kind: 'snow', n: 0.22, wind: -26, c: '#f0b840', alpha: 0.8 },
    { kind: 'snow', n: 0.18, wind: 14, c: '#e87868', alpha: 0.8 },
    { kind: 'snow', n: 0.18, wind: -8, c: '#fcf0d0', alpha: 0.8 }
  ]
});
