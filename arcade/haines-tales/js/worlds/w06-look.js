'use strict';
// World 6, Snow Pass. How this world looks. Drawn by design/art/w06.js.
sprAdd([
  { sheet: 'w06-tiles.png', clip: 'w06.snow', w: 32, h: 32, frames: 16, row: 0 },
  { sheet: 'w06-tiles.png', clip: 'w06.snowFoot', w: 32, h: 32, frames: 16, row: 1 },
  { sheet: 'w06-tiles.png', clip: 'w06.earth', w: 32, h: 32, frames: 16, row: 2 },
  { sheet: 'w06-tiles.png', clip: 'w06.ice', w: 32, h: 32, frames: 16, row: 3 },
  { sheet: 'w06-tiles.png', clip: 'w06.iceFoot', w: 32, h: 32, frames: 16, row: 4 },
  { sheet: 'w06-tiles.png', clip: 'w06.iceDeep', w: 32, h: 32, frames: 16, row: 5 },
  { sheet: 'w06-tiles.png', clip: 'w06.rock', w: 32, h: 32, frames: 16, row: 6 },
  { sheet: 'w06-tiles.png', clip: 'w06.rockIn', w: 32, h: 32, frames: 16, row: 7 },
  { sheet: 'w06-tiles.png', clip: 'w06.log', w: 32, h: 32, frames: 4, row: 8 },
  { sheet: 'w06-tiles.png', clip: 'w06.logEnds', w: 32, h: 32, frames: 3, x: 128, y: 256 },
  { sheet: 'w06-tiles.png', clip: 'w06.bridge', w: 32, h: 32, frames: 4, row: 9 },
  { sheet: 'w06-tiles.png', clip: 'w06.bridgeEnds', w: 32, h: 32, frames: 3, x: 128, y: 288 },
  { sheet: 'w06-tiles.png', clip: 'w06.snowblock', w: 32, h: 32, frames: 4, row: 10 },
  { sheet: 'w06-edge.png', clip: 'w06.snowEdge', w: 48, h: 48, frames: 8, row: 0 },
  { sheet: 'w06-edge.png', clip: 'w06.iceEdge', w: 48, h: 48, frames: 8, row: 1 },
  { sheet: 'w06-edge.png', clip: 'w06.rockEdge', w: 48, h: 48, frames: 8, row: 2 },
  { sheet: 'w06-back-morning.png', clip: 'w06.mPeaks', w: 1024, h: 250, y: 0 },
  { sheet: 'w06-back-morning.png', clip: 'w06.mSlopes', w: 1024, h: 190, y: 250 },
  { sheet: 'w06-back-morning.png', clip: 'w06.mVillage', w: 1024, h: 140, y: 440 },
  { sheet: 'w06-back-morning.png', clip: 'w06.mWood', w: 1024, h: 150, y: 580 },
  { sheet: 'w06-back-morning.png', clip: 'w06.mBank', w: 1024, h: 64, y: 730 },
  { sheet: 'w06-back-falls.png', clip: 'w06.fPeaks', w: 1024, h: 130, y: 0 },
  { sheet: 'w06-back-falls.png', clip: 'w06.fCliff', w: 1024, h: 330, y: 130 },
  { sheet: 'w06-back-falls.png', clip: 'w06.fFoot', w: 1024, h: 160, y: 460 },
  { sheet: 'w06-back-falls.png', clip: 'w06.fPool', w: 1024, h: 70, y: 620 },
  { sheet: 'w06-back-cave.png', clip: 'w06.hollow', w: 1024, h: 320, y: 0 },
  { sheet: 'w06-back-storm.png', clip: 'w06.sPeak', w: 1024, h: 320, y: 0 },
  { sheet: 'w06-back-storm.png', clip: 'w06.sFront', w: 1024, h: 190, y: 320 },
  { sheet: 'w06-back-storm.png', clip: 'w06.sDrift', w: 1024, h: 84, y: 510 },
  // What moves: two frames side by side.
  { sheet: 'w06-back-moving.png', clip: 'w06.glints', w: 1024, h: 240, frames: 2, fps: 1.6, y: 0 },
  { sheet: 'w06-back-moving.png', clip: 'w06.sTrees', w: 1024, h: 170, frames: 2, fps: 3, y: 240 }
]);

surfKind({ id: 'w06_snow', name: 'Deep snow', clip: 'w06.snow', sub: 'w06.snowFoot', under: 'w06.earth', edge: 'w06.snowEdge', plain: 40, underPlain: 35, deep: false, cols: ['#ffffff', '#cfe6f5', '#38384c'] });
surfKind({ id: 'w06_ice', name: 'Clear ice', clip: 'w06.ice', sub: 'w06.iceFoot', under: 'w06.iceDeep', edge: 'w06.iceEdge', plain: 70, underPlain: 78, deep: false, cols: ['#d8f8f8', '#8cd0e4', '#2c5c94'] });
surfKind({ id: 'w06_rock', name: 'Mountain rock', clip: 'w06.rock', under: 'w06.rockIn', edge: 'w06.rockEdge', plain: 35, underPlain: 35, cols: ['#ffffff', '#585c74', '#38384c'] });
platKind({ id: 'w06_log', name: 'Snowy log', clip: 'w06.log', ends: 'w06.logEnds', cols: ['#ffffff', '#9c7048', '#38242c'] });
platKind({ id: 'w06_bridge', name: 'Rope bridge', clip: 'w06.bridge', ends: 'w06.bridgeEnds', cols: ['#d0a070', '#9c7048', '#38242c'] });
blockKind({ id: 'w06_snowblock', name: 'Packed snow', clip: 'w06.snowblock', cols: ['#ffffff', '#cfe6f5', '#7fb2d9'] });

// First tracks: the sun is just on the peaks. The near bank lies in blue shade, so the white he runs on stands clear of it.
bgKind({
  id: 'w06_morning', name: 'Snow valley, morning',
  sky: ['#4c8cc8', '#78b0dc', '#a4cce8', '#ccdcf0', '#f0d8e0'],
  layers: [
    { clip: 'w06.mPeaks',   depth: 0.05, y: 56, fill: '#d8d4ea' },
    { clip: 'w06.mSlopes',  depth: 0.12, y: 24, fill: '#c4d8ee' },
    { clip: 'w06.mVillage', depth: 0.24, y: 14, fill: '#a4c0e2' },
    { clip: 'w06.mWood',    depth: 0.42, y: -4, fill: '#8cb2dc' },
    { clip: 'w06.mBank',    depth: 0.62, y: -22, fill: '#7cacdc' }
  ],
  weather: { kind: 'snow', n: 0.3, wind: -10 }
});
// The falls. The cliff hardly sinks as he climbs, so the rim comes slowly nearer all the way up.
bgKind({
  id: 'w06_falls', name: 'The frozen falls',
  sky: ['#5c98d0', '#94c0e4', '#c8dcf0', '#c8dcf0'],
  layers: [
    { clip: 'w06.fPeaks', depth: 0.03, y: 232, rise: 0.02, fill: '#b8cce8' },
    { clip: 'w06.fCliff', depth: 0.1,  y: -14, rise: 0.05, fill: '#7ca4d0' },
    { clip: 'w06.glints', depth: 0.1,  y: 70, rise: 0.05 },
    { clip: 'w06.fFoot',  depth: 0.28, y: 0, fill: '#5480b4' },
    { clip: 'w06.fPool',  depth: 0.55, y: -20, fill: '#335788' }
  ],
  weather: { kind: 'dust', n: 0.7, wind: -5, c: '#e8fcff', alpha: 0.8 }
});
// Under the snow: a hollow in the ice, for a room ("rooms" in the level file).
bgKind({
  id: 'w06_cave', name: 'Hollow in the ice', sky: ['#3c5c94', '#4c74ac'],
  layers: [{ clip: 'w06.hollow', depth: 0.3, tileY: true, world: true }],
  rim: ['#2c4a7c', '#a4d0ec', '#f4fcff']                // its open side is a lip of ice, not a door post
});
// The avalanche. The wind blows the way he runs.
bgKind({
  id: 'w06_storm', name: 'Avalanche white-out',
  sky: ['#7c94b0', '#90a8c2', '#a8bcd2', '#bccddd'],
  layers: [
    { clip: 'w06.sPeak',  depth: 0.04, y: 20, fill: '#c4d2e0' },
    { clip: 'w06.sFront', depth: 0.14, y: 0, drift: 16, fill: '#a8bcd2' },
    { clip: 'w06.sTrees', depth: 0.36, y: -8, fill: '#a0b8d2' },
    { clip: 'w06.sDrift', depth: 0.62, y: -28, fill: '#98b4d2' }
  ],
  light: { scene: '#e2eaf4', who: '#ffffff', glow: 0.35 },
  weather: [{ kind: 'mist', n: 0.8, wind: 120, c: '#e8f0f8', alpha: 0.3 }, { kind: 'snow', n: 1.5, wind: 230, alpha: 0.85 }]
});
