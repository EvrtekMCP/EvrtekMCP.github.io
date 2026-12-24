'use strict';
// World 8, Dead Letter Office. How this world looks. Drawn by design/art/w08.js.
sprAdd([
  { sheet: 'w08-tiles.png', clip: 'w08.flags',      w: 32, h: 32, frames: 8, row: 0 },
  { sheet: 'w08-tiles.png', clip: 'w08.vault',      w: 32, h: 32, frames: 8, row: 1 },
  { sheet: 'w08-tiles.png', clip: 'w08.vaultTop',   w: 32, h: 32, frames: 8, row: 2 },
  { sheet: 'w08-tiles.png', clip: 'w08.letters',    w: 32, h: 32, frames: 8, row: 3 },
  { sheet: 'w08-tiles.png', clip: 'w08.lettersIn',  w: 32, h: 32, frames: 8, row: 4 },
  { sheet: 'w08-tiles.png', clip: 'w08.lettersTop', w: 32, h: 32, frames: 8, row: 5 },
  { sheet: 'w08-tiles.png', clip: 'w08.boards',     w: 32, h: 32, frames: 8, row: 6 },
  { sheet: 'w08-tiles.png', clip: 'w08.boardsIn',   w: 32, h: 32, frames: 8, row: 7 },
  { sheet: 'w08-tiles.png', clip: 'w08.joists',     w: 32, h: 32, frames: 8, row: 8 },
  { sheet: 'w08-tiles.png', clip: 'w08.shelf',      w: 32, h: 32, frames: 4, x: 0,   y: 288 },
  { sheet: 'w08-tiles.png', clip: 'w08.iron',       w: 32, h: 32, frames: 4, x: 128, y: 288 },
  { sheet: 'w08-tiles.png', clip: 'w08.shelfEnds',  w: 32, h: 32, frames: 3, x: 0,   y: 320 },
  { sheet: 'w08-tiles.png', clip: 'w08.ironEnds',   w: 32, h: 32, frames: 3, x: 128, y: 320 },
  { sheet: 'w08-tiles.png', clip: 'w08.archivebox', w: 32, h: 32, frames: 4, row: 11 },
  { sheet: 'w08-edge.png',  clip: 'w08.flagsEdge',   w: 48, h: 48, frames: 8, row: 0 },
  { sheet: 'w08-edge.png',  clip: 'w08.lettersEdge', w: 48, h: 48, frames: 8, row: 1 },
  { sheet: 'w08-edge.png',  clip: 'w08.boardsEdge',  w: 48, h: 48, frames: 8, row: 2 },
  { sheet: 'w08-back-cellar.png', clip: 'w08.cVista',  w: 1024, h: 420, y: 0 },
  { sheet: 'w08-back-cellar.png', clip: 'w08.cArcade', w: 1024, h: 420, y: 420 },
  { sheet: 'w08-back-cellar.png', clip: 'w08.cPost',   w: 1024, h: 170, y: 840 },
  { sheet: 'w08-back-cellar.png', clip: 'w08.cVault',  w: 1024, h: 420, y: 1010 },
  { sheet: 'w08-back-cellar.png', clip: 'w08.cHeaps',  w: 1024, h: 62,  y: 1430 },
  { sheet: 'w08-back-shelves.png', clip: 'w08.sAisles', w: 1024, h: 420, y: 0 },
  { sheet: 'w08-back-shelves.png', clip: 'w08.sClerk',  w: 64, h: 48, frames: 4, fps: 5, y: 420 },
  { sheet: 'w08-back-shelves.png', clip: 'w08.sStand',  w: 1024, h: 420, y: 468 },
  { sheet: 'w08-back-shelves.png', clip: 'w08.sStair',  w: 1024, h: 420, y: 888 },
  { sheet: 'w08-back-shelves.png', clip: 'w08.sHeaps',  w: 1024, h: 62,  y: 1308 },
  { sheet: 'w08-back-archive.png', clip: 'w08.aRound',  w: 1024, h: 600, y: 0 },
  { sheet: 'w08-back-archive.png', clip: 'w08.aPlanes', w: 1024, h: 90,  y: 600 },
  { sheet: 'w08-back-archive.png', clip: 'w08.aHang',   w: 1024, h: 560, y: 690 },
  { sheet: 'w08-back-archive.png', clip: 'w08.aRail',   w: 1024, h: 470, y: 1250 }
]);

surfKind({ id: 'w08_flags', name: 'Cellar flagstones', clip: 'w08.flags', sub: 'w08.vaultTop', under: 'w08.vault', edge: 'w08.flagsEdge', plain: 25, underPlain: 40, cols: ['#b4ccb8', '#4f6b66', '#40262c'] });
surfKind({ id: 'w08_letters', name: 'Packed letters', clip: 'w08.letters', sub: 'w08.lettersTop', under: 'w08.lettersIn', edge: 'w08.lettersEdge', plain: 25, underPlain: 40, cols: ['#f8f0d8', '#a08c6c', '#4a3638'] });
surfKind({ id: 'w08_boards', name: 'Creaking boards', clip: 'w08.boards', sub: 'w08.joists', under: 'w08.boardsIn', edge: 'w08.boardsEdge', plain: 20, underPlain: 50, cols: ['#e0b484', '#946044', '#34202a'] });
platKind({ id: 'w08_shelf', name: 'Archive shelf', clip: 'w08.shelf', ends: 'w08.shelfEnds', cols: ['#e0b484', '#946044', '#281820'] });
platKind({ id: 'w08_iron', name: 'Iron gallery', clip: 'w08.iron', ends: 'w08.ironEnds', cols: ['#b4ccb8', '#4f6b66', '#141e28'] });
blockKind({ id: 'w08_archivebox', name: 'Tied archive box', clip: 'w08.archivebox', cols: ['#d4bc90', '#8a6e52', '#4c3a34'] });
var W08_LIGHT = { scene: '#a4a8c4', who: '#eceef6', glow: 1 };
// Down below. The high layers hardly sink as he climbs or falls, so a deep shaft still has its vaults round it.
bgKind({
  id: 'w08_cellar', name: 'The brick vaults', sky: ['#14141e', '#1b1c28'],
  layers: [
    { clip: 'w08.cVista',  depth: 0.05, y: 8,   rise: 0.03, fill: '#232636' },
    { clip: 'w08.cArcade', depth: 0.14, y: 0,   rise: 0.06, fill: '#1b1c28' },
    { clip: 'w08.cPost',   depth: 0.27, y: -4,  rise: 0.2, fill: '#1b1c28' },
    { clip: 'w08.cVault',  depth: 0.44, y: -14, rise: 0.12 },
    { clip: 'w08.cHeaps',  depth: 0.64, y: -30, rise: 0.4, fill: '#121620' }
  ],
  light: W08_LIGHT, weather: { kind: 'dust', n: 0.8, c: '#d8ccae', alpha: 0.5 }
});
// The long shelf. The night clerk crosses the cat walk on his own, about twice a minute.
bgKind({
  id: 'w08_shelves', name: 'Shelves without end', sky: ['#101a22', '#16232c'],
  layers: [
    { clip: 'w08.sAisles', depth: 0.05, y: 8,   rise: 0.03, fill: '#1e2f39' },
    { clip: 'w08.sClerk',  depth: 0.05, y: 179, rise: 0.03, drift: -24, gap: 760 },
    { clip: 'w08.sStand',  depth: 0.18, y: 0,   rise: 0.07 },
    { clip: 'w08.sStair',  depth: 0.42, y: -8,  rise: 0.14 },
    { clip: 'w08.sHeaps',  depth: 0.64, y: -28, rise: 0.4, fill: '#101a22' }
  ],
  light: W08_LIGHT, weather: { kind: 'dust', n: 1, c: '#d8ccae', alpha: 0.55 }
});
// The great round archive. No fill in front: in a pit he looks down into the well, ring under ring.
bgKind({
  id: 'w08_archive', name: 'The round archive', sky: ['#1f2838', '#2a3646'],
  layers: [
    { clip: 'w08.aRound',  depth: 0.05, y: -140, rise: 0.03, fill: '#1f2838' },
    { clip: 'w08.aPlanes', depth: 0.1,  y: 214,  rise: 0.05, drift: 13 },
    { clip: 'w08.aHang',   depth: 0.17, y: -140, rise: 0.07 },
    { clip: 'w08.aRail',   depth: 0.42, y: -150, rise: 0.16 }
  ],
  light: W08_LIGHT, weather: { kind: 'dust', n: 2, wind: 4, c: '#d8ccae', alpha: 0.55 }
});
