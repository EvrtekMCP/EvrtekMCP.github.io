'use strict';
// World 1, level 1-3: how the depot looks at night, room by room. Drawn by design/art/w01-night.js. Guide: design/worlds/w01-pt13.md
(function () {
  // --- behind the rooms ---------------------------------------------------------------------------------------------------------------
  // rise 1: the wall stands on the floor he runs on, however high he climbs. Only the hall and the roofs have a distance in them.
  var LIGHT = { scene: '#a4acc8', who: '#eceefa', glow: 0.9 };
  function strip(sheet, clip, w, h, y) { sprAdd({ sheet: 'w01-' + sheet + '.png', clip: 'w01.' + clip, w: w, h: h, y: y }); }
  strip('nbay', 'bayWall', 1760, 760, 0); strip('nbay', 'bayNear', 1360, 130, 760);
  strip('nhall', 'hallFar', 1330, 560, 0); strip('nhall', 'hallMid', 1280, 560, 560); strip('nhall2', 'hallNear', 1408, 620, 0);
  strip('ncage', 'cageWall', 1280, 460, 0); strip('ncage', 'cageWire', 1280, 460, 460);
  strip('nstaff', 'staffWall', 1280, 420, 0); strip('nstaff', 'staffNear', 1200, 110, 420);
  strip('noffice', 'officeWall', 1536, 420, 0); strip('noffice', 'officeNear', 1180, 130, 420);
  strip('nroof', 'roofSky', 1280, 220, 0); strip('nroof', 'roofTown', 1280, 210, 220); strip('nroof', 'roofNear', 1390, 190, 430);
  function room(id, name, top, layers) { bgKind({ id: 'w01_' + id, name: 'Depot: ' + name, sky: [top, top], light: LIGHT, layers: layers }); }
  room('bay', 'loading bay', '#2e445a', [{ clip: 'w01.bayWall', depth: 0.34, rise: 1, y: 0, fill: '#22324a' }, { clip: 'w01.bayNear', depth: 0.56, rise: 1, y: 0, fill: '#1e2c44' }]);
  room('hall', 'parcel hall', '#2c3260', [{ clip: 'w01.hallFar', depth: 0.1, rise: 0.3, y: 0, fill: '#3a4274' }, { clip: 'w01.hallMid', depth: 0.24, rise: 0.6, y: 0, fill: '#242a52' }, { clip: 'w01.hallNear', depth: 0.44, rise: 1, y: 0, fill: '#22264a' }]);
  room('cage', 'lost property', '#2a4644', [{ clip: 'w01.cageWall', depth: 0.34, rise: 1, y: 0, fill: '#1e3436' }, { clip: 'w01.cageWire', depth: 0.52, rise: 1, y: 0, fill: '#1e3436' }]);
  room('staff', 'staff room', '#6c5648', [{ clip: 'w01.staffWall', depth: 0.4, rise: 1, y: 0, fill: '#4c3430' }, { clip: 'w01.staffNear', depth: 0.58, rise: 1, y: 0, fill: '#2c2830' }]);
  // x hangs the seven portraits so that all of them are on the wall of the corridor at columns 339 to 357 of w01-3; moved by n columns, it wants 11 less per column to the right
  room('office', 'corridor to the office', '#24383a', [{ clip: 'w01.officeWall', depth: 0.34, x: 1052, rise: 1, y: 0, fill: '#2c1c28' }, { clip: 'w01.officeNear', depth: 0.62, rise: 1, y: 0, fill: '#22181f' }]);
  // The Postmaster's hall, by design/art/w01-pmhall.js: one composed picture. The camera stands still in the fight; x hangs the middle of all five planes behind the middle of the arena (columns 434 to 465 of w01-3).
  strip('npm1', 'pmWall', 1700, 520, 0); strip('npm2', 'pmDesk', 1700, 520, 0); strip('npm3', 'pmBanners', 1700, 520, 0); strip('npm4', 'pmLost', 1700, 520, 0); strip('npm4', 'pmNear', 1700, 520, 520);
  function plane(clip, depth, fill) { return { clip: 'w01.' + clip, depth: depth, x: 170 - Math.round(13698 * depth), rise: 1, y: 0, fill: fill }; }
  room('pmhall', 'the Postmaster\'s hall', '#425a5a', [plane('pmWall', 0.4, '#42585c'), plane('pmDesk', 0.45, '#42585c'), plane('pmBanners', 0.51), plane('pmLost', 0.58), plane('pmNear', 0.66)]);
  bgKind({ id: 'w01_roofnight', name: 'Depot: over the roofs', sky: ['#141e42', '#1c2a58', '#2c4076', '#4a6498', '#7088b8'], light: LIGHT, layers: [
    { clip: 'w01.roofSky', depth: 0.02, y: 146 }, { clip: 'w01.roofTown', depth: 0.12, y: 58, fill: '#34487e' }, { clip: 'w01.roofNear', depth: 0.4, y: -34, fill: '#1e2a50' }] });

  // --- what he runs on ------------------------------------------------------------------------------------------------------------------
  function tiles(clip, row, n) { sprAdd({ sheet: 'w01-ntiles.png', clip: 'w01.' + clip, w: 32, h: 32, frames: n || 8, row: row }); }
  tiles('dwall', 0); tiles('dwallSub', 1); tiles('dwallIn', 2); tiles('parq', 3); tiles('parqSub', 4); tiles('roof13', 5); tiles('roof13Sub', 6);
  tiles('orange', 7); tiles('orangeEnds', 8, 3); tiles('pipe13', 9); tiles('pipe13Ends', 10, 3);
  // One house, one brick: the office floor and the roof stand on the same mass as the depot.
  sprAdd([{ sheet: 'w01-nedge.png', clip: 'w01.dwallEdge', w: 48, h: 48, frames: 8, row: 0 }, { sheet: 'w01-nedge.png', clip: 'w01.parqEdge', w: 48, h: 48, frames: 8, row: 1 }, { sheet: 'w01-nedge.png', clip: 'w01.roof13Edge', w: 48, h: 48, frames: 8, row: 2 }]);
  surfKind({ id: 'w01_depotwall', name: 'Depot wall and floor, at night', clip: 'w01.dwall', sub: 'w01.dwallSub', under: 'w01.dwallIn', edge: 'w01.dwallEdge', plain: 40, underPlain: 91, cols: ['#dce0dc', '#54404e', '#3a2c3e'] });
  surfKind({ id: 'w01_parquet13', name: 'Office floor with a runner', clip: 'w01.parq', sub: 'w01.parqSub', under: 'w01.dwallIn', edge: 'w01.parqEdge', plain: 50, cols: ['#ec9474', '#643c34', '#40262c'] });
  surfKind({ id: 'w01_roof13', name: 'Depot roof', clip: 'w01.roof13', sub: 'w01.roof13Sub', under: 'w01.dwallIn', edge: 'w01.roof13Edge', plain: 40, cols: ['#e0f0f4', '#3e4a6a', '#2c3450'] });
  TILE_PLAIN['w01.dwallSub'] = 50; TILE_PLAIN['w01.parqSub'] = 60; TILE_PLAIN['w01.roof13Sub'] = 40;
  platKind({ id: 'w01_rackbeam', name: 'Orange rack beam', clip: 'w01.orange', ends: 'w01.orangeEnds', plain: 12, posts: ['#a85c3c', '#5c3440'], cols: ['#ffd488', '#dc7830', '#5c2c28'] });
  platKind({ id: 'w01_pipe13', name: 'Heating pipe', clip: 'w01.pipe13', ends: 'w01.pipe13Ends', plain: 40, hung: ['#a08c7c', '#4c4454'], cols: ['#fcf8e8', '#ccb898', '#6c5c5c'] });

  // --- what stands about --------------------------------------------------------------------------------------------------------------
  // sheet, clip, w, h, frames, a second, y: written here by design/art/w01-night-props.js
  [/*PIECES*/
    ['w01-np1', 'lampwarm', 160, 224, 1, 0, 0],
    ['w01-np1', 'lampwarmLit', 160, 224, 1, 0, 224],
    ['w01-np1', 'forkbay', 112, 112, 2, 2, 448],
    ['w01-np1', 'forkbayLit', 112, 112, 1, 0, 560],
    ['w01-np1', 'sackpile', 112, 64, 1, 0, 672],
    ['w01-np1', 'parceltower', 80, 176, 1, 0, 736],
    ['w01-np1', 'scales', 72, 104, 1, 0, 912],
    ['w01-np1', 'vanback', 128, 136, 2, 0, 1016],
    ['w01-np1', 'vanbackLit', 128, 136, 2, 0, 1152],
    ['w01-np2', 'fishtank', 96, 104, 8, 6, 0],
    ['w01-np2', 'fishtankLit', 96, 104, 1, 0, 104],
    ['w01-np2', 'kettle', 64, 96, 6, 7, 208],
    ['w01-np2', 'kettleLit', 64, 96, 1, 0, 304],
    ['w01-np2', 'coats', 128, 96, 1, 0, 400],
    ['w01-np2', 'portrait_a', 64, 80, 1, 0, 496],
    ['w01-np2', 'portrait_b', 64, 80, 1, 0, 576],
    ['w01-np2', 'catasleep', 48, 24, 6, 3, 656],
    ['w01-np3', 'tuba', 80, 96, 1, 0, 0],
    ['w01-np3', 'giraffe', 96, 184, 1, 0, 96],
    ['w01-np3', 'armour', 56, 120, 2, 0, 280],
    ['w01-np3', 'armourLit', 56, 120, 2, 0, 400],
    ['w01-np3', 'rockinghorse', 96, 88, 1, 0, 520],
    ['w01-np3', 'skylight', 160, 56, 1, 0, 608],
    ['w01-np3', 'skylightLit', 160, 56, 1, 0, 664],
    ['w01-np3', 'chimney13', 64, 112, 6, 5, 720],
    ['w01-np3', 'pigeonasleep', 28, 24, 6, 3, 832],
    ['w01-np4', 'wallpipes', 96, 192, 1, 0, 0],
    ['w01-np4', 'fusebox', 96, 96, 2, 2, 192],
    ['w01-np4', 'fuseboxLit', 96, 96, 1, 0, 288],
    ['w01-np4', 'wallvent', 64, 64, 4, 8, 384],
    ['w01-np4', 'wallarch', 128, 144, 1, 0, 448]
  /*END*/].forEach(function (q) { sprAdd({ sheet: q[0] + '.png', clip: 'w01.n_' + q[1], w: q[2], h: q[3], frames: q[4], fps: q[5] || undefined, y: q[6] }); });
  function piece(id, name, more) {
    var c = SPR.clips['w01.n_' + id], d = { id: 'w01_' + id, name: 'Depot: ' + name, clip: 'w01.n_' + id, w: c.w, h: c.h };
    if (SPR.clips['w01.n_' + id + 'Lit']) d.lit = 'w01.n_' + id + 'Lit';
    if (c.fps) d.fps = c.fps;
    for (var k in more) d[k] = more[k];
    sceneKind(d);
  }
  piece('lampwarm', 'warm hanging lamp', { anchor: 'hang', glows: [{ x: 80, y: 60, r: 34, c: '#d89048' }, { x: 80, y: 84, r: 40, c: '#6c4824' }, { x: 80, y: 116, r: 56, c: '#583a1c' }, { x: 80, y: 158, r: 76, c: '#4c3218' }, { x: 80, y: 196, r: 96, c: '#3c2814' }] });
  piece('forkbay', 'charging station', { glows: [{ x: 35, y: 43, r: 26, c: '#2c6c40' }] });
  piece('sackpile', 'sack pile'); piece('parceltower', 'leaning parcels'); piece('scales', 'parcel scales, in use');
  piece('vanback', 'van, from behind', { glows: [{ x: 15, y: 101, r: 22, c: '#a83420' }, { x: 113, y: 101, r: 22, c: '#a83420' }] });
  piece('fishtank', 'fish tank', { glows: [{ x: 48, y: 32, r: 58, c: '#2c7074' }] });
  piece('kettle', 'kettle on its table', { glows: [{ x: 26, y: 44, r: 24, c: '#a84418' }] });
  piece('coats', 'coats on hooks', { anchor: 'wall', glows: [{ x: 64, y: 48, r: 84, c: '#4c3418' }] });
  piece('portrait_a', 'portrait, a fine moustache', { anchor: 'wall', glows: [{ x: 32, y: 30, r: 48, c: '#8c5c28' }] }); piece('portrait_b', 'portrait, a finer one', { anchor: 'wall', glows: [{ x: 32, y: 30, r: 48, c: '#8c5c28' }] });
  piece('catasleep', 'cat, asleep'); piece('pigeonasleep', 'pigeon, asleep');
  piece('tuba', 'tuba'); piece('giraffe', 'wrapped giraffe'); piece('armour', 'suit of armour'); piece('rockinghorse', 'rocking horse');
  piece('skylight', 'skylight, lit from below', { glows: [{ x: 80, y: 28, r: 72, c: '#80501f' }] }); piece('chimney13', 'chimney with a nest');
  piece('wallpipes', 'pipes on the wall', { anchor: 'wall' }); piece('fusebox', 'fuse box', { anchor: 'wall' }); piece('wallvent', 'fan in the wall', { anchor: 'wall' }); piece('wallarch', 'bricked-up window', { anchor: 'wall' });
})();
