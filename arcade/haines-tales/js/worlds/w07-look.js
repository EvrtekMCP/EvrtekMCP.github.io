'use strict';
// World 7, Storm Moor. How this world looks. Drawn by design/art/w07.js. The wind blows to the right.
sprAdd([
  { sheet: 'w07-tiles.png', clip: 'w07.turf', w: 32, h: 32, frames: 16, row: 0 },
  { sheet: 'w07-tiles.png', clip: 'w07.turfFoot', w: 32, h: 32, frames: 16, row: 1 },
  { sheet: 'w07-tiles.png', clip: 'w07.peat', w: 32, h: 32, frames: 16, row: 2 },
  { sheet: 'w07-tiles.png', clip: 'w07.stone', w: 32, h: 32, frames: 16, row: 3 },
  { sheet: 'w07-tiles.png', clip: 'w07.stoneIn', w: 32, h: 32, frames: 16, row: 4 },
  { sheet: 'w07-tiles.png', clip: 'w07.boards', w: 32, h: 32, frames: 16, row: 5 },
  { sheet: 'w07-tiles.png', clip: 'w07.millstone', w: 32, h: 32, frames: 16, row: 6 },
  { sheet: 'w07-tiles.png', clip: 'w07.branch', w: 32, h: 32, frames: 4, row: 8 },
  { sheet: 'w07-tiles.png', clip: 'w07.branchEnds', w: 32, h: 32, frames: 3, x: 128, y: 256 },
  { sheet: 'w07-tiles.png', clip: 'w07.beam', w: 32, h: 32, frames: 4, x: 256, y: 256 },
  { sheet: 'w07-tiles.png', clip: 'w07.beamEnds', w: 32, h: 32, frames: 3, x: 384, y: 256 },
  { sheet: 'w07-tiles.png', clip: 'w07.hay', w: 32, h: 32, frames: 4, row: 9 },
  { sheet: 'w07-edge.png', clip: 'w07.turfEdge', w: 48, h: 48, frames: 8, row: 0 },
  { sheet: 'w07-edge.png', clip: 'w07.stoneEdge', w: 48, h: 48, frames: 8, row: 1 },
  { sheet: 'w07-edge.png', clip: 'w07.millEdge', w: 48, h: 48, frames: 8, row: 2 },
  { sheet: 'w07-back-breeze.png', clip: 'w07.bBank',   w: 1024, h: 300, y: 0 },
  { sheet: 'w07-back-breeze.png', clip: 'w07.bStorm',  w: 1024, h: 330, y: 300 },
  { sheet: 'w07-back-breeze.png', clip: 'w07.bStones', w: 1024, h: 170, y: 630 },
  { sheet: 'w07-back-breeze.png', clip: 'w07.bWalls',  w: 1024, h: 150, y: 800 },
  { sheet: 'w07-back-breeze.png', clip: 'w07.bHeath',  w: 1024, h: 72,  y: 950 },
  { sheet: 'w07-back-eye.png', clip: 'w07.eRing',   w: 1024, h: 300, y: 0 },
  { sheet: 'w07-back-eye.png', clip: 'w07.eLost',   w: 1024, h: 150, y: 300 },
  { sheet: 'w07-back-eye.png', clip: 'w07.eOver',   w: 1024, h: 230, y: 450 },
  { sheet: 'w07-back-eye.png', clip: 'w07.eStones', w: 1024, h: 200, y: 680 },
  { sheet: 'w07-back-eye.png', clip: 'w07.eHeath',  w: 1024, h: 72,  y: 880 },
  { sheet: 'w07-back-mill.png', clip: 'w07.mWall',  w: 1024, h: 768, y: 0 },
  { sheet: 'w07-back-mill.png', clip: 'w07.mWorks', w: 1024, h: 420, y: 768 },
  { sheet: 'w07-back-mill.png', clip: 'w07.mBeams', w: 1024, h: 420, y: 1188 },
  { sheet: 'w07-back-mill.png', clip: 'w07.mNear',  w: 1024, h: 92,  y: 1608 },
  { sheet: 'w07-back-wheels.png', clip: 'w07.mWheel', w: 240, h: 310, frames: 8, fps: 5 }
]);

surfKind({ id: 'w07_turf', name: 'Moor turf', clip: 'w07.turf', sub: 'w07.turfFoot', under: 'w07.peat', edge: 'w07.turfEdge', plain: 25, underPlain: 72, cols: ['#b8c080', '#33262f', '#211a28'] });
surfKind({ id: 'w07_drystone', name: 'Dry stone wall', clip: 'w07.stone', under: 'w07.stoneIn', edge: 'w07.stoneEdge', plain: 20, underPlain: 20, cols: ['#b7b3a4', '#5c5c60', '#34343c'] });
surfKind({ id: 'w07_millfloor', name: 'Mill floor', clip: 'w07.boards', under: 'w07.millstone', edge: 'w07.millEdge', plain: 25, underPlain: 60, cols: ['#d8b878', '#5d5862', '#34343c'] });
platKind({ id: 'w07_branch', name: 'Wind-bent branch', clip: 'w07.branch', ends: 'w07.branchEnds', plain: 40, cols: ['#d8b878', '#7c5c38', '#4c3828'] });
platKind({ id: 'w07_beam', name: 'Mill beam', clip: 'w07.beam', ends: 'w07.beamEnds', plain: 40, cols: ['#d8b878', '#7c5c38', '#4c3828'] });
blockKind({ id: 'w07_hay', name: 'Hay bale', clip: 'w07.hay', cols: ['#e8cc80', '#c8a050', '#6c4c2c'] });

// Dusk with a storm walking round it. The clouds go the way the wind goes, the near one faster.
bgKind({
  id: 'w07_breeze', name: 'Open moor, big sky',
  sky: ['#565478', '#74749c', '#a490ac', '#dcb0a4', '#f4d898', '#fbeab4'],
  layers: [
    { clip: 'w07.bBank',   depth: 0.04, y: 60,  drift: -4, fill: '#d8b4a4' },
    { clip: 'w07.bStorm',  depth: 0.09, y: 58,  drift: -13, rise: 0.03 },
    { clip: 'w07.bStones', depth: 0.17, y: 2,   fill: '#74698f' },
    { clip: 'w07.bWalls',  depth: 0.34, y: -26, fill: '#594d76' },
    { clip: 'w07.bHeath',  depth: 0.6,  y: -30, fill: '#2e2846' }
  ],
  light: { scene: '#efe0dc', who: '#ffffff', glow: 0.5, flash: true },
  weather: { kind: 'dust', n: 0.7, wind: 170, c: '#f0dca8', alpha: 0.7 }
});
// Up the mill: the wall goes on for as many storeys as the level has, and the works sink slowly.
bgKind({
  id: 'w07_mill', name: 'Inside the windmill',
  sky: ['#6d6474', '#8a7f8b'],
  layers: [
    { clip: 'w07.mWall',  depth: 0.08, y: 0, tileY: true },
    { clip: 'w07.mWorks', depth: 0.18, y: -10, rise: 0.08 },
    { clip: 'w07.mWheel', depth: 0.18, y: -4, rise: 0.08, gap: 784, x: -80 },
    { clip: 'w07.mBeams', depth: 0.12, y: -10, rise: 0.05, alpha: 0.14 },
    { clip: 'w07.mNear',  depth: 0.46, y: -34, fill: '#2f2a3a' }
  ],
  light: { scene: '#f0dcc4', who: '#fffaf0', glow: 0.6 },
  weather: { kind: 'dust', n: 1, wind: 6, c: '#fff0d0', alpha: 0.7 }
});
// The eye: the far side of the ring goes one way, the near side overhead the other, and nothing stirs in the middle.
bgKind({
  id: 'w07_eye', name: 'The eye of the storm',
  sky: ['#a4bcd8', '#bccce0', '#d8dce4', '#f0e8d4', '#f0e8d4'],
  layers: [
    { clip: 'w07.eRing',   depth: 0.04, y: -72,  drift: -22, rise: 0.03, fill: '#28273f' },
    { clip: 'w07.eLost',   depth: 0.07, y: 112, drift: -46, rise: 0.04 },
    { clip: 'w07.eOver',   depth: 0.05, y: 262, drift: 34, rise: 0.02 },
    { clip: 'w07.eStones', depth: 0.2,  y: -22, fill: '#5e5c86' },
    { clip: 'w07.eHeath',  depth: 0.6,  y: -30, fill: '#2a2843' }
  ],
  light: { scene: '#dcdff0', who: '#ffffff', glow: 0.5, flash: true }
});
