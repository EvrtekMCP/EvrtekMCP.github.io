'use strict';
// World 3, Night Mail Train. How this world looks. The paint is design/art/w03.js.

(function () {
  var T = 'w03-tiles.png', E = 'w03-edge.png', B = 'w03-back.png';
  sprAdd([
    { sheet: T, clip: 'w03.g_paving', w: 32, h: 32, frames: 4, row: 0 },
    { sheet: T, clip: 'w03.g_brick',  w: 32, h: 32, frames: 4, row: 1 },
    { sheet: T, clip: 'w03.g_course', w: 32, h: 32, frames: 4, row: 2 },
    { sheet: T, clip: 'w03.g_roof',   w: 32, h: 32, frames: 4, row: 3 },
    { sheet: T, clip: 'w03.g_window', w: 32, h: 32, frames: 5, row: 4 },
    { sheet: T, clip: 'w03.g_panel',  w: 32, h: 32, frames: 4, row: 5 },
    { sheet: T, clip: 'w03.g_carpet', w: 32, h: 32, frames: 4, row: 6 },
    { sheet: T, clip: 'w03.g_iron',   w: 32, h: 32, frames: 4, row: 7 },
    { sheet: T, clip: 'w03.g_beam',   w: 32, h: 32, frames: 4, row: 8 },
    { sheet: T, clip: 'w03.g_girder', w: 32, h: 32, frames: 4, row: 9 },
    { sheet: T, clip: 'w03.g_net',    w: 32, h: 32, frames: 4, row: 10 },
    { sheet: T, clip: 'w03.g_girderEnds', w: 32, h: 32, frames: 3, row: 11 },
    { sheet: T, clip: 'w03.g_netEnds',    w: 32, h: 32, frames: 3, row: 12 },
    { sheet: T, clip: 'w03.g_trunk',  w: 32, h: 32, frames: 4, row: 13 },
    { sheet: E, clip: 'w03.g_pavingEdge', w: 48, h: 48, frames: 8, row: 0 },
    { sheet: E, clip: 'w03.g_roofEdge',   w: 48, h: 48, frames: 8, row: 1 },
    { sheet: E, clip: 'w03.g_carpetEdge', w: 48, h: 48, frames: 8, row: 2 }
  ]);
})();

surfKind({ id: 'w03_platform', name: 'Station paving', clip: 'w03.g_paving', under: 'w03.g_brick', sub: 'w03.g_course', edge: 'w03.g_pavingEdge',
           plain: 70, underPlain: 90, cols: ['#f8f0e0', '#6c7488', '#38202c'] });
surfKind({ id: 'w03_roof', name: 'Carriage roof', clip: 'w03.g_roof', under: 'w03.g_panel', sub: 'w03.g_window', edge: 'w03.g_roofEdge',
           plain: 62, underPlain: 86, cols: ['#8fa3b8', '#7a2f2f', '#381828'] });
surfKind({ id: 'w03_carpet', name: 'Carriage carpet', clip: 'w03.g_carpet', under: 'w03.g_iron', sub: 'w03.g_beam', edge: 'w03.g_carpetEdge',
           plain: 72, underPlain: 86, cols: ['#b85848', '#444458', '#24242f'] });
platKind({ id: 'w03_girder', name: 'Footbridge girder', clip: 'w03.g_girder', ends: 'w03.g_girderEnds', cols: ['#8fa3b8', '#6c7488', '#24242f'] });
platKind({ id: 'w03_net', name: 'Luggage rack', clip: 'w03.g_net', ends: 'w03.g_netEnds', plain: 50, cols: ['#f0d080', '#c9973f', '#6c4418'] });
blockKind({ id: 'w03_trunk', name: 'Travel trunk', clip: 'w03.g_trunk', cols: ['#b88858', '#885040', '#38202c'] });
TILE_PLAIN['w03.g_window'] = 40;

TILE_PLAIN['w03.g_course'] = 84;

(function () {
  var B = 'w03-back.png', S = 'w03-back-station.png', C = 'w03-back-carriage.png', night = { scene: '#c4bcd4', who: '#f0eef8', glow: 1 };
  sprAdd([
    { sheet: 'w03-back-sky.png', clip: 'w03.b_moon', w: 1600, h: 330 },
    { sheet: B, clip: 'w03.b_hills',  w: 2048, h: 180, y: 0 },
    { sheet: B, clip: 'w03.b_fields', w: 2048, h: 170, y: 180 },
    { sheet: B, clip: 'w03.b_trees',  w: 1536, h: 130, y: 350 },
    { sheet: B, clip: 'w03.b_poles',  w: 1024, h: 280, y: 480 },
    { sheet: S, clip: 'w03.b_town',   w: 1536, h: 170, y: 0 },
    { sheet: S, clip: 'w03.b_train',  w: 1536, h: 150, y: 170 },
    { sheet: S, clip: 'w03.b_canopy', w: 1024, h: 520, y: 320 },
    { sheet: S, clip: 'w03.b_rail',   w: 1024, h: 64,  y: 840 },
    { sheet: C, clip: 'w03.b_wall',   w: 1024, h: 640, y: 0 },
    { sheet: C, clip: 'w03.b_seats',  w: 1024, h: 72,  y: 640 }
  ]);
  var SKY = ['#1a2750', '#24366a', '#345088', '#4c6aa4', '#7492c0'];
  bgKind({ id: 'w03_station', name: 'Night station', sky: SKY, light: night, layers: [
    { clip: 'w03.b_moon',   depth: 0.02, y: -30 },
    { clip: 'w03.b_town',   depth: 0.1,  y: 22, fill: '#5a78b0' },
    { clip: 'w03.b_train',  depth: 0.26, y: 8, fill: '#3a5288' },
    { clip: 'w03.b_canopy', depth: 0.42, y: -146 },
    { clip: 'w03.b_rail',   depth: 0.62, y: -26, fill: '#16224a' }
  ] });
  bgKind({ id: 'w03_country', name: 'The country racing past', sky: SKY, light: night, layers: [
    { clip: 'w03.b_moon',   depth: 0.02, y: 26 },
    { clip: 'w03.b_hills',  depth: 0.06, y: 44, drift: 14, fill: '#7492c0' },
    { clip: 'w03.b_fields', depth: 0.16, y: 6,  drift: 90, fill: '#38558e' },
    { clip: 'w03.b_trees',  depth: 0.42, y: -34, drift: 380, fill: '#1d2e5a' },
    { clip: 'w03.b_poles',  depth: 0.7,  y: -60, drift: 860, fill: '#121a38' }
  ] });
  // Behind the glass the same country goes by; the wall stays with the carriage.
  bgKind({ id: 'w03_carriage', name: 'Inside the night train', sky: SKY, light: { scene: '#e4d6cc', who: '#fffaf2', glow: 0.8 }, layers: [
    { clip: 'w03.b_moon',   depth: 0.02, y: -10 },
    { clip: 'w03.b_fields', depth: 0.1,  y: 76, drift: 90, fill: '#5a78ae' },
    { clip: 'w03.b_trees',  depth: 0.3,  y: 82, drift: 480, fill: '#1c2c58' },
    { clip: 'w03.b_wall',   depth: 0.5,  y: -20, fill: '#241a2c' },
    { clip: 'w03.b_seats',  depth: 0.66, y: -20, fill: '#181320' }
  ] });
  // Under a platform, or in the passage of a tower: dark brick, and nothing to see.
  bgKind({ id: 'w03_under', name: 'Under the platform', sky: ['#1a1424', '#221a2c', '#2a2032'], light: night, layers: [] });
})();
