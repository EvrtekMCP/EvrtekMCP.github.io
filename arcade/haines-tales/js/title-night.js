'use strict';
// THE TITLE'S PICTURE: they are all waiting for him. Handed to js/title.js by registerTitle (the list of what it brings stands there).
//
// Haines Avenue after dark. He stands under the one lamp and everybody he has ever met on his round stands in the dark and looks at him. What one
// sees of them is eyes, until some light comes by: a car, the night train, lightning, the lamp in somebody's bedroom.
//
// HOW IT IS LIT. The street is painted twice, once, onto canvases as wide as the view: in its night colours and in its own (nt.near, nt.day). A light
// is a mask: where it falls the second picture shows (ntShow). The crowd takes the same light by where each of them stands (ntLight).
// Everything runs on NT.t, the steps since the logo hit its line, round and round in NT_LOOP; nothing is random, so a test sees the same twice.
// Sheets of its own: design/art/title-night.js.

sprAdd([
  { sheet: 'title-night.png', clip: 'tnight.lamp', x: 0, y: 0, w: 120, h: 260, ox: 30, oy: 260 },
  { sheet: 'title-night.png', clip: 'tnight.lantern', x: 130, y: 0, w: 50, h: 64, frames: 2, ox: 23, oy: 0 },
  { sheet: 'title-night.png', clip: 'tnight.moth', x: 240, y: 0, w: 14, h: 10, frames: 4, ox: 6, oy: 5 },
  { sheet: 'title-night.png', clip: 'tnight.sandwich', x: 300, y: 0, w: 20, h: 14, ox: 10, oy: 7 },
  { sheet: 'title-night.png', clip: 'tnight.bush', x: 0, y: 266, w: 270, h: 134, frames: 2, ox: 0, oy: 134 },
  { sheet: 'title-night-ground.png', clip: 'tnight.ground', w: 256, h: 122 },
  { sheet: 'title-night-via.png', clip: 'tnight.via', w: 120, h: 128 },
  { sheet: 'title-night-lit.png', clip: 'tnight.lit', w: 629, h: 74 }
]);

// The lines things stand on: the far pavement, the road, the near pavement (where he is), the rails.
var NT_FAR = 380, NT_ROAD = 394, NT_NEAR = 402, NT_RAIL = 302;
var NT_LOOP = 2230;
// The steps of the round at which something begins.
var NT_AT = { bolt: 96, car: 262, sip1: 540, train: 690, look: 1030, bed: 1260, car2: 1500, dark: 1810 };

// The crowd, from him outward. s: which side of him, row 0 the far pavement, 1 the near one, w: how broad he is (they share the room by it, ntSeats),
// from: the narrowest view he comes to (a small one has room for fewer), y: lift;
// yb: the same when they have come nearer; two poses, one for each time they are caught; e: the eyes in the first of them [x, y, distance, size, colour], in pixels of the cell;
// o: the room each pose takes round his feet [left, right, top, bottom]; e2: the eyes in the second pose, where they are somewhere else.
var NT_WHO = [
  // left of him
  { s: -1, row: 0, w: 48, from: 1000, a: ['boxbot.idle', 0], b: ['boxbot.eat', 1], o: [[-25, 23, -71, 0], [-23, 25, -61, 0]], e: [36, 45, 11, 2, 'y'] },
  { s: -1, row: 0, w: 54, from: 800, a: ['w06.snowman', 0], b: ['w06.snowman', 0], o: [[-28, 26, -79, 0], [-28, 26, -79, 0]], e: [26, 26, 11, 1, 'g'] },
  { s: -1, row: 0, w: 66, a: ['foreman.move', 0], b: ['foreman.bell', 2], o: [[-32, 33, -82, 0], [-34, 35, -81, 0]], e: [26, 25, 11, 1, 'y'] },
  { s: -1, row: 1, w: 34, from: 1000, a: ['gnome.wake', 2], b: ['gnome.hop', 1], o: [[-15, 17, -51, 0], [-17, 19, -46, 0]], e: [26, 32, 8, 1, 'y'] },
  { s: -1, row: 1, w: 33, from: 860, a: ['gnome.walk', 1], b: ['gnome.statue', 0], o: [[-16, 17, -52, 0], [-12, 12, -51, 0]], e: [23, 32, 8, 1, 'y'] },
  { s: -1, row: 1, w: 34, from: 800, a: ['gnome.hop', 1], b: ['gnome.wake', 3], o: [[-17, 19, -46, 0], [-13, 15, -48, 0]], e: [23, 33, 8, 1, 'y'] },
  { s: -1, row: 1, w: 40, a: ['dog.idle', 0], b: ['dog.coil', 2], o: [[-17, 18, -45, 0], [-22, 29, -26, 0]], e2: [52, 40, 8], e: [44, 26, 8, 1, 'g'] },
  // right of him
  { s: 1, row: 0, w: 54, a: ['inspector.move', 0], b: ['inspector.punch', 2], o: [[-27, 27, -68, 0], [-26, 26, -69, 0]], e2: [24, 35, 12], e: [31, 23, 10, 1, 'y'] },
  { s: 1, row: 0, w: 56, from: 1040, a: ['boxbot.spit', 1], b: ['boxbot.idle', 0], o: [[-32, 32, -60, 0], [-25, 23, -71, 0]], e: [36, 45, 11, 2, 'y'] },
  { s: 1, row: 0, w: 37, a: ['signal.move', 0], b: ['signal.move', 2], o: [[-17, 18, -94, 0], [-18, 19, -94, 0]], e: [20, 22, 0, 2, 'g'] },
  { s: 1, row: 0, w: 76, a: ['umbrella.move', 0], b: ['umbrella.float', 1], o: [[-38, 38, -94, 0], [-38, 38, -94, 0]], e: [48, 29, 7, 1, 'y'] },
  { s: 1, row: 0, w: 48, from: 860, a: ['stack.move', 0], b: ['stack.move', 3], o: [[-24, 24, -92, 0], [-24, 24, -92, 0]], e: [20, 8, 10, 1, 'y'] },
  { s: 1, row: 0, w: 56, from: 1200, a: ['mirrorclerk.move', 0], b: ['mirrorclerk.write', 2], o: [[-28, 28, -75, 0], [-28, 28, -74, 0]], e2: [14, 23, 9], e: [16, 21, 9, 1, 'y'] },
  { s: 1, row: 0, w: 48, from: 1040, a: ['winder.move', 0], b: ['winder.wind', 2], o: [[-25, 26, -63, 0], [-22, 23, -65, 0]], e2: [14, 13, 10], e: [32, 14, 8, 1, 'r'] },
  { s: 1, row: 0, w: 60, a: ['cabinet.still', 0], b: ['cabinet.drawers', 3], o: [[-23, 24, -92, 0], [-36, 37, -92, 0]], e2: [16, 26, 14], e: [16, 16, 15, 1, 'y'] },
  { s: 1, row: 0, w: 64, a: ['paperghost.move', 0], b: ['paperghost.move', 0], o: [[-33, 34, -60, 2], [-33, 34, -60, 2]], e: [30, 22, 12, 2, 'g'], y: 14, yb: 54 },
  { s: 1, row: 1, w: 32, a: ['gnome.wake', 3], b: ['gnome.wake', 2], o: [[-13, 15, -48, 0], [-15, 17, -51, 0]], e: [26, 32, 8, 1, 'y'], falls: 1 },
  { s: 1, row: 1, w: 56, a: ['panda.walk', 0], b: ['panda.patrol', 0], o: [[-30, 25, -45, 0], [-23, 30, -49, 0]], e: [45, 41, 9, 1, 'y'], food: 1 },
  { s: 1, row: 1, w: 75, a: ['backdater.move', 0], b: ['backdater.rewind', 1], o: [[-38, 37, -54, -1], [-38, 37, -54, -1]], e2: [59, 37, 10], e: [56, 19, 10, 1, 'g'] },
  { s: 1, row: 1, w: 45, from: 1040, a: ['dog.hurt', 1], b: ['dog.idle', 2], o: [[-27, 21, -32, 0], [-16, 19, -43, 0]], e: [44, 26, 8, 1, 'y'] },
  { s: 1, row: 1, w: 58, from: 1200, a: ['trolley.move', 0], b: ['trolley.charge', 1], o: [[-26, 26, -48, 0], [-32, 33, -63, -1]], e2: [9, 27, 10], e: [13, 7, 10, 1, 'r'] },
  { s: 1, row: 1, w: 70, a: ['crab.move', 0], b: ['crab.snip', 2], o: [[-33, 32, -44, 0], [-37, 37, -43, 0]], e: [26, 17, 13, 2, 'r'] },
  { s: 1, row: 1, w: 64, from: 1200, a: ['snatcher.move', 0], b: ['snatcher.grab', 2], o: [[-31, 32, -41, 0], [-33, 35, -43, 0]], e2: [51, 31, 9], e: [51, 18, 8, 1, 'y'] },
  { s: 1, row: 1, w: 62, from: 860, a: ['hedge.move', 0], b: ['hedge.stop', 1], o: [[-31, 31, -65, -5], [-30, 31, -61, 0]], e: [27, 33, 9, 2, 'g'] },
  { s: 1, row: 1, w: 43, from: 1040, a: ['suitcase.bite', 2], b: ['suitcase.move', 0], o: [[-21, 22, -39, 0], [-21, 22, -39, 0]], e2: [20, 48, 11], e: [20, 24, 11, 1, 'r'] },
  { s: 1, row: 1, w: 68, a: ['sheep.move', 0], b: ['sheep.charge', 2], o: [[-29, 29, -52, -1], [-40, 41, -80, -1]], e2: [56, 41, 10], e: [38, 34, 10, 2, 'g'] }
];
// Eyes with nobody to them, ever: [from him, y, distance, size, colour]. Up in the trees, where nobody else can come before them.
var NT_LONE = [[150, 256, 9, 2, 'y'], [186, 240, 7, 1, 'g']];
var NT_EYE = { y: ['#ffd840', '#fff6b0'], g: ['#7ce860', '#d8ffb0'], r: ['#ff6048', '#ffc0a0'] };

var NT = { w: 0, h: 0, t: -1, f: 0 };

function ntHash(i, s) { var h = (i * 374761393 + (s | 0) * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function ntImg(clip) { var c = SPR.clips[clip], s = c && SPR.sheets[c.file]; return s && s.state === 1 ? s.img : null; }
function ntClip(c, clip, x, y, f) { var q = SPR.clips[clip], im = ntImg(clip); if (im) c.drawImage(im, q.x + (f || 0) * q.w, q.y + q.row * q.h, q.w, q.h, Math.round(x), Math.round(y), q.w, q.h); }
function ntEase(a) { a = Math.max(0, Math.min(1, a)); return a * a * (3 - 2 * a); }

// --- painted once -------------------------------------------------------------------------------------------------------------------------

// A pattern of steps: fn(x, y) 0 to 1 becomes a colour of that strength in n steps with a dithered seam between them.
function ntMask(w, h, n, col, fn) {
  var c = titleCanvas(w, h), x = c.getContext('2d'), im = x.createImageData(w, h), d = im.data, i, j, o = 0, v;
  for (j = 0; j < h; j++) for (i = 0; i < w; i++, o += 4) {
    v = fn(i, j) * n; if (v <= 0) continue;
    v = Math.min(n, Math.floor(v + LOOK_BAYER[(j >> 1 & 3) * 4 + (i >> 1 & 3)] / 16)) / n; if (v <= 0) continue;
    d[o] = col[0]; d[o + 1] = col[1]; d[o + 2] = col[2]; d[o + 3] = v * 255;
  }
  x.putImageData(im, 0, 0); return c;
}
// The colours of a canvas under another light: multiplied, then something added, its shape kept.
function ntGrade(src, mul, add) {
  var c = titleCanvas(src.width, src.height), x = c.getContext('2d');
  x.drawImage(src, 0, 0); x.globalCompositeOperation = 'multiply'; x.fillStyle = mul; x.fillRect(0, 0, c.width, c.height);
  if (add) { x.globalCompositeOperation = 'lighter'; x.fillStyle = add; x.fillRect(0, 0, c.width, c.height); }
  x.globalCompositeOperation = 'destination-in'; x.drawImage(src, 0, 0); x.globalCompositeOperation = 'source-over';
  return c;
}

// The house on the left with four rows of tiles fewer, so that the cat behind it has room for his hat. His chimney stands at the other end.
function ntLowRoof(c, x, y) {
  var im = ntImg('w01s.house_a'), q = SPR.clips['w01s.house_a']; if (!im) return;
  c.drawImage(im, q.x + 194, q.y + 8, 46, 36, x + 42, y + 33, 46, 36);
  c.drawImage(im, q.x, q.y + 77, q.w, q.h - 77, x, y + 77, q.w, q.h - 77);
  c.drawImage(im, q.x + 80, q.y + 43, 12, 12, x + 44, y + 67, 196, 12);
  c.drawImage(im, q.x + 57, q.y + 43, 12, 12, x + 34, y + 67, 12, 12); c.drawImage(im, q.x + 180, q.y + 43, 12, 12, x + 230, y + 67, 12, 12);
  c.fillStyle = '#2a1a30'; c.fillRect(x + 242, y + 67, 2, 12);
}
function ntBuild(W, H) {
  NT.w = W; NT.h = H;
  var cx = W >> 1, i, x, y, c, k;
  // the sky, the stars, the town, the viaduct
  var far = titleCanvas(W, H); c = far.getContext('2d');
  c.fillStyle = lookSkyPat(['#10123a', '#181a4e', '#242464', '#362e78', '#503c88', '#6e4c90', '#8a5c90', '#a06c8c'], null); c.fillRect(0, 0, W, H);
  for (i = 0; i < 150; i++) { x = ntHash(i, 1) * 1290 - 645 + cx | 0; y = ntHash(i, 2) * 250 | 0; k = ntHash(i, 3); c.fillStyle = k > 0.8 ? '#e8e4ff' : k > 0.4 ? '#8c8cd0' : '#5c5cac'; c.fillRect(x, y, k > 0.93 ? 2 : 1, k > 0.93 ? 2 : 1); }
  NT.sky = far;
  var town = titleCanvas(W, H); c = town.getContext('2d');
  for (x = (cx - 700) % 1280 - 1280; x < W; x += 1280) ntClip(c, 'w01.roofTown', x, 340 - 210);
  k = town; town = ntGrade(k, '#d8c0ec', '#1c1430'); titleFree(k); c = town.getContext('2d');
  c.fillStyle = '#34305e'; c.fillRect(0, 340, W, 60);
  for (i = 0; i < 90; i++) { x = ntHash(i, 31) * 1290 - 645 + cx | 0; y = 268 + (ntHash(i, 32) * 5 | 0) * 6; c.globalCompositeOperation = 'source-atop'; c.fillStyle = i % 4 ? '#d89450' : '#fcc870'; if (ntHash(i, 33) > 0.45) c.fillRect(x, y, 2, 3); c.globalCompositeOperation = 'source-over'; }     // who is still up, over there
  for (x = cx - 60 - 120 * 6; x < W; x += 120) ntClip(c, 'tnight.via', x, NT_RAIL - 12);
  NT.town = town;
  NT.all = titleCanvas(W, H); c = NT.all.getContext('2d'); c.drawImage(far, 0, 0); c.drawImage(town, 0, 0);                    // both, for the many moments without lightning
  // the street in its own colours
  var day = titleCanvas(W, H); c = day.getContext('2d');
  ntClip(c, 'w01s.tree_b', cx - 300, NT_FAR - 300 + 6); ntClip(c, 'w01s.tree_a', cx + 98, NT_FAR - 246, 0);
  ntClip(c, 'w01s.tree_a', cx - 560, NT_FAR - 244, 1); ntClip(c, 'w01s.tree_b', cx + 455, NT_FAR - 296);
  NT.houses = [['a', 'house_a', cx - 506, 352], ['b', 'house_b', cx + 192, 368], ['s', 'shop', cx - 838, 336], ['c', 'house_c', cx + 522, 400]];
  NT.houses.forEach(function (q) { if (q[0] === 'a') ntLowRoof(c, q[2], NT_FAR - q[3] + 1); else ntClip(c, 'w01s.' + q[1], q[2], NT_FAR - q[3] + 1); });
  // hedge and fence along the gap between the houses, and on
  ntClip(c, 'w01s.hedge', cx - 216, NT_FAR - 87, 0);
  for (x = cx - 108; x < cx + 180; x += 96) ntClip(c, 'w01s.picket', x, NT_FAR - 47, x > cx - 60 && x < cx + 40 ? 1 : 0);
  ntClip(c, 'w01s.bins', cx + 96, NT_FAR - 71, 1); ntClip(c, 'w01s.bins', cx - 520, NT_FAR - 71, 0); ntClip(c, 'w01s.hydrant', cx - 246, NT_FAR - 47);
  for (x = cx - 768; x < W; x += 256) ntClip(c, 'tnight.ground', x, NT_FAR);
  NT.near = ntGrade(day, '#5b57a8', '#120a2c');
  // it is darker where nobody walks: the foot of the picture and its two sides
  c = NT.near.getContext('2d'); c.globalCompositeOperation = 'source-atop';
  k = ntMask(W, H, 6, [18, 14, 48], function (a, b) { var q = Math.abs(a - cx) / 560; return Math.max(0, Math.min(0.62, q * q * 0.6 + Math.max(0, b - 396) / 150 * 0.6)); });
  c.drawImage(k, 0, 0); titleFree(k);
  c.globalCompositeOperation = 'source-over';
  NT.day = ntGrade(day, '#ffe0ac', null); titleFree(day);
  // the same with the lamp on: its light lies on the pavement and on everything round it
  NT.hx = cx - 178; NT.lx = NT.hx - 112; NT.ly = 268; ntSeats(W);
  var lx = NT.lx, ly = NT.ly, lit = titleCanvas(W, H); c = lit.getContext('2d');
  k = ntMask(W, H, 8, [255, 255, 255], function (a, b) {
    var dx = (a - lx) / (a > lx ? 1.5 : 1.15), dy = b - ly, r = Math.sqrt(dx * dx + dy * dy), v = 0.88 - r / 262, g = 0;
    if (b >= NT_FAR + 18) { dx = (a - lx - 110) / 340; dy = (b - 402) / 74; g = 1.12 - Math.sqrt(dx * dx + dy * dy); }
    return Math.max(v, g) * 0.86;
  });
  c.drawImage(k, 0, 0); titleFree(k);
  c.globalCompositeOperation = 'source-in'; c.drawImage(NT.day, 0, 0); c.globalCompositeOperation = 'source-over';
  NT.lamp = lit;
  NT.lamped = titleCanvas(W, H); c = NT.lamped.getContext('2d'); c.drawImage(NT.near, 0, 0); c.drawImage(lit, 0, 0);
  // when it comes back after the great dark it burns as never before, and reaches all of them
  NT.great = titleCanvas(W, H); c = NT.great.getContext('2d');
  k = ntMask(W, H, 8, [255, 255, 255], function (a, b) {
    var dx = (a - NT.hx - 90) / 620, dy = (b - 350) / 330, v = 1.9 - Math.sqrt(dx * dx + dy * dy) * 1.9; return Math.max(0, Math.min(0.9, v));
  });
  c.drawImage(k, 0, 0); titleFree(k);
  c.globalCompositeOperation = 'source-in'; c.drawImage(NT.day, 0, 0); c.globalCompositeOperation = 'source-over';
  // what the lamp does to the air
  NT.halo = ntMask(260, 260, 9, [255, 176, 80], function (a, b) { var r = Math.sqrt((a - 130) * (a - 130) + (b - 130) * (b - 130)) / 128; return r > 1 ? 0 : (1 - r) * (1 - r) * 0.62; });
  // the light of a car: out of its lamp at the left edge, wide and long
  NT.beam = ntMask(470, 260, 7, [255, 255, 255], function (a, b) { var e = (b - 196) / (22 + a * 0.62), u = 1 - a / 470; return b > 256 ? 0 : (1 - e * e) * Math.min(1, u * 1.7) * 0.98; });
  NT.beamR = titleCanvas(470, 260); c = NT.beamR.getContext('2d'); c.translate(470, 0); c.scale(-1, 1); c.drawImage(NT.beam, 0, 0);
  NT.air = ntMask(330, 100, 7, [255, 226, 150], function (a, b) { var e = (b - 40) / (5 + a * 0.16), u = 1 - a / 330; return Math.max(0, 1 - e * e) * u * u * 0.5; });
  NT.airR = titleCanvas(330, 100); c = NT.airR.getContext('2d'); c.translate(330, 0); c.scale(-1, 1); c.drawImage(NT.air, 0, 0);
  // the bedroom window lies on the ground and the hedge as a patch
  NT.patch = ntMask(220, 170, 6, [255, 255, 255], function (a, b) { var dx = (a - 110) / 104, dy = (b - 66) / 74, m = (b - 122) / 40, r = 0.86 - Math.sqrt(dx * dx + dy * dy) * 0.86; if (m >= 0 && m < 1 && a > 72 - m * 44 && a < 148 + m * 44) r = Math.max(r, 0.8 - m * 0.2); return Math.max(0, r); });
  NT.tmp = titleCanvas(470, 260);
}

// The street in its own colours, where the mask at mx, my lets it be seen.
function ntShow(c, mask, mx, my, a) {
  mx = Math.round(mx); my = Math.round(my);
  var w = mask.width, h = mask.height, t = NT.tmp.getContext('2d');
  t.globalCompositeOperation = 'copy'; t.drawImage(mask, 0, 0);
  t.globalCompositeOperation = 'source-in'; t.drawImage(NT.day, -mx, -my);
  c.globalAlpha = a === undefined ? 1 : a; c.drawImage(NT.tmp, 0, 0, w, h, mx, my, w, h); c.globalAlpha = 1;
}

// --- the round ----------------------------------------------------------------------------------------------------------------------------

function ntBegin() {
  NT.t = -1; NT.f = 0; NT.wide = 0; NT.wideT = 0; NT.sway = 0; NT.swayV = 0; NT.jolt = 0; NT.dust = -1; NT.hat = -999; NT.rise = 38; NT.mt = 0; NT.cast = [];
}
function ntStep(armed) {
  NT.f++;
  if (NT.t < 0 && armed) { NT.t = 60; if (Title.menu) NT.mt = 400; }                                  // he came back from a game: no logo falls, everybody is there at once
  if (NT.t >= 0) NT.t++;
  NT.swayV += -NT.sway * 0.012 - NT.swayV * 0.012; NT.sway += NT.swayV;
  if (NT.jolt > 0) NT.jolt--;
  if (NT.dust >= 0 && ++NT.dust > 50) NT.dust = -1;
  if (NT.wide > 0) NT.wide--;
  if (Title.menu && ++NT.mt === 1) NT.mFrom = Math.max(0, ntNow());
}
function ntLand(n) {
  if (n === 1) { NT.t = 0; NT.swayV = 1.1; NT.jolt = 16; NT.dust = 0; } else { NT.swayV += 0.45; NT.jolt = 7; }
}
function ntPress() { NT.wide = 110; NT.hat = NT.f; NT.swayV += 0.5; }

// Where in the round we are, and how many rounds there have been.
function ntNow() { return NT.t < 0 ? -1 : NT.t % NT_LOOP; }
// The lamp: on, but for a stutter when the logo lands and the great dark near the end. 0 to 1.
function ntLamp(t) {
  if (NT.jolt > 0) return (NT.jolt >> 1) % 3 === 0 ? 0.35 : 0.9;
  var d = t - NT_AT.dark;
  if (d < 0 || d >= 340) return 1;
  if (d < 24) return (d >> 2) % 3 === 1 ? 0.2 : 0.9;
  if (d < 90) return 0;                                              // nothing but eyes, and they are coming
  if (d < 102) return (d >> 2) % 2 ? 0.8 : 0;
  if (d < 262) return 1;                                             // and there they are, all of them, round him
  if (d < 274) return (d >> 2) % 2 ? 0 : 0.8;
  return d < 332 ? 0 : (d >> 1) % 2 ? 0.6 : 0;
}
// --- where they stand ---------------------------------------------------------------------------------------------------------------------
//
// Three pictures of the whole crowd, worked out once for each width (ntSeats): a) at the start, b) nearer, c) close round him. In every one of them
// each pair of eyes has free room round it and nobody stands before a face. Between them they HOP, where one can see it (NT_MOVE); with the menu
// open there is a fourth, m): whoever was behind the panel looks over its upper edge or has come round to its left.
var NT_ROOM = [12, 8];                                               // free room round a pair of eyes, across and up
var NT_MOVE = [                                                      // at, from, to, how far apart they set off, how long the longest may take
  { at: NT_AT.sip1 + 12, a: 'a', b: 'b', apart: 60, most: 66 },      // he drinks: now!
  { at: NT_AT.dark + 26, a: 'b', b: 'c', apart: 12, most: 50 },
  { at: NT_AT.dark + 276, a: 'c', b: 'a', apart: 8, most: 46 }       // and quickly back, it was nothing
];
function ntPoseOf(k) { return k === 'a' || k === 'm' ? 0 : 1; }
function ntFeet(w, p) { return (w.row ? NT_NEAR : NT_FAR + 2) - (p && w.yb || w.y || 0); }
// The room he takes with his feet at x, y, and the room of his eyes, in pose p.
function ntBox(w, p, x, y) { var b = w.o[p]; return w.s > 0 ? [x - b[1], y + b[2], x - b[0], y + b[3]] : [x + b[0], y + b[2], x + b[1], y + b[3]]; }
function ntEyeAt(w, p, x, y) {
  var E = p && w.e2, A = SPR.clips[E ? w.b[0] : w.a[0]], big = w.e[3] > 1, ew = big ? 7 : 5, eh = big ? 10 : 7, gap, ex, ey; E = E || w.e;
  gap = E[2] ? Math.max(E[2], ew + 2) : 0; ex = Math.round(w.s > 0 ? x + A.ox - E[0] - E[2] : x - A.ox + E[0]); ey = Math.round(y - A.oy + E[1]);
  return { x: ex, y: ey, gap: gap, box: [ex - (ew >> 1) - 1, ey - (eh >> 1) - 1, ex + gap + (ew >> 1) + 2, ey + (eh >> 1) + 2] };
}
function ntHit(a, b, mx, my) { return a[0] - mx < b[2] && b[0] - mx < a[2] && a[1] - my < b[3] && b[1] - my < a[3]; }
function ntOver(a, b) { var x = Math.min(a[2], b[2]) - Math.max(a[0], b[0]), y = Math.min(a[3], b[3]) - Math.max(a[1], b[1]); return x > 0 && y > 0 ? x * y : 0; }

// l: who, in the order they are drawn; tgt: where each would like to stand; lo, hi: the ends of the free room; win: something nobody tall may cover;
// post: something that stands before them. Each in turn takes the best place he can find, until nobody wants to move.
function ntSolve(l, p, tgt, lo, hi, win, post) {
  var x = tgt.slice(), n = l.length, i, j, k, pass, best, bc, q, v, moved, B = [], E = [];
  function set(i, at) { x[i] = at; B[i] = ntBox(l[i], p, at, ntFeet(l[i], p)); E[i] = ntEyeAt(l[i], p, at, ntFeet(l[i], p)).box; }
  function cost(i) {
    var b = B[i], e = E[i], w = l[i], c = Math.abs(x[i] - tgt[i]) * 0.35, j, over, area = (b[2] - b[0]) * (b[3] - b[1]), wj, tall = b[3] - b[1] > 80 && w.s > 0 ? 12 : 0;
    if (b[0] < lo + tall) c += 400 + (lo + tall - b[0]) * 40; if (b[2] > hi) c += 400 + (b[2] - hi) * 40;
    if (w.falls && p && x[i] < NT.hx + 126) c += 1400 + (NT.hx + 126 - x[i]) * 20;                 // he needs the room to fall over
    if (win && b[1] < win[3] - 12) c += ntOver(b, win) * 0.42;
    if (post) for (j = 0; j < post.length; j++) if (ntHit(e, post[j], 3, 2)) c += 1500;
    for (j = 0; j < n; j++) if (j !== i) {
      wj = l[j]; if (ntHit(e, E[j], NT_ROOM[0], NT_ROOM[1])) c += 1500;
      over = ntOver(b, B[j]);
      if (j > i) { if (ntHit(e, B[j], 3, 3)) c += 1200; c += 420 * over / area; } else { if (ntHit(E[j], b, 3, 3)) c += 1200; c += 420 * over / ((B[j][2] - B[j][0]) * (B[j][3] - B[j][1])); }
      if (wj.row === w.row && (w.s > 0 ? (x[j] - x[i]) * (j - i) : (x[i] - x[j]) * (j - i)) < 14) c += 1500;       // nobody jumps the queue
    }
    return c;
  }
  for (i = 0; i < n; i++) set(i, Math.round(tgt[i]));
  for (pass = 0; pass < 14; pass++) {
    moved = 0;
    for (i = 0; i < n; i++) { best = x[i]; bc = cost(i) - 0.01; q = x[i]; for (k = -96; k <= 96; k += 2) { set(i, q + k); v = cost(i); if (v < bc) { bc = v; best = q + k; } } set(i, best); if (best !== q) moved = 1; }
    if (!moved) break;
  }
  return x;
}
function ntSeats(W) {
  var p = ntPaneAt(3), bx = p.x + 32, win = [bx - 34, p.y, bx + 34, p.y + p.h], px = NT.lx - 62, post = [[px - 6, 60, px + 6, 402], [px - 14, 366, px + 14, 402]];
  [-1, 1].forEach(function (s) {
    var l = NT_WHO.filter(function (w) { return w.s === s && W >= (w.from || 0); }), hx = NT.hx, lo = s < 0 ? 3 : hx + 64, hi = s < 0 ? hx - 62 : W - 3, span = hi - lo;
    function go(k, room) {
      var t = l.map(function (w) {
        var g = l.filter(function (v) { return v.row === w.row; }), sum = 0, at = 0, i; for (i = 0; i < g.length; i++) sum += g[i].w;
        for (i = 0; g[i] !== w; i++) at += g[i].w; at = (at + w.w / 2) / sum * room; return s < 0 ? hi - at : lo + at;
      });
      ntSolve(l, ntPoseOf(k), t, s < 0 ? hi - Math.max(room, 40) : lo, s < 0 ? hi : lo + room, k === 'b' && s > 0 ? win : null, s < 0 ? post : null).forEach(function (x, i) { l[i]['x' + k] = x; });
    }
    var need = [0, 0]; l.forEach(function (w) { need[w.row] += w.w; }); need = Math.max(need[0], need[1]);
    go('a', span); go('b', Math.min(span, Math.max(need * 1.24, span * 0.9))); go('c', Math.min(span, Math.max(need * 1.12, span * (s < 0 ? 0.94 : 0.72))));
  });
  NT.menuN = -1; NT.bx = bx; NT.post = post;
}
// The place of the menu (Screens.menu.draw says it too) and who goes where when it opens.
function ntMenuSeats(W) {
  var n = Screens.menu.list ? Screens.menu.list.items.length : 3; if (NT.menuN === n) return; NT.menuN = n;
  var lh = Math.max(scrRow() + 6, n > 3 ? 52 : 0), w = Math.min(330, Math.round(W * 0.5 - 98)), h = n * lh + 16, x = Math.round(W * 0.5 + 92 + (W * 0.5 - 92 - w) * 0.35), y = Math.round(236 + (226 - h) / 2);
  NT.panel = [x, y, x + w, y + h]; var up = [], out = [];
  NT_WHO.forEach(function (q) {
    q.go = q.row; q.xm = q.xa; q.ym = ntFeet(q); if (W < (q.from || 0) || q.s < 0) return;
    var b = ntBox(q, 0, q.xa, q.ym); if (b[2] < x - 2 || b[0] > x + w + 4) return;
    (q.row ? out : up).push(q);
  });
  function line(l, a, b, f) { var sum = 0, at = a, gap; l.forEach(function (q) { sum += q.w; }); gap = (b - a - sum) / l.length; l.forEach(function (q) { at += gap / 2; q.xm = Math.round(at + q.w / 2); at += q.w + gap / 2; f(q); }); }
  line(up, x + 6, x + w - 6, function (q) { q.go = 3; q.ym = y - 17 - (q.e[1] - SPR.clips[q.a[0]].oy); });
  line(out, Math.max(132, NT.hx - 150), x - 6, function (q) { q.go = 2; q.ym = 469; });
}
// Where he is at step t of the round, on his way or there: x, y, his pose (0, 1), and whether he is in the air.
function ntHop(x0, y0, x1, y1, p0, p1, d, most, high) {
  var n = Math.max(1, Math.round(Math.abs(x1 - x0) / 34)), each = Math.min(15, most / n), k = d / each, h = k - Math.floor(k), u;
  if (d < 0 || (x0 === x1 && y0 === y1 && p0 === p1)) return { x: x0, y: y0, p: d < 0 ? p0 : p1, go: 0 };
  if (k >= n) return { x: x1, y: y1, p: p1, go: 0 };
  u = (Math.floor(k) + ntEase(h)) / n; return { x: x0 + (x1 - x0) * u, y: y0 + (y1 - y0) * u - 4 * h * (1 - h) * high, p: k > 0.5 ? p1 : p0, go: 1 };
}
function ntSpot(w, i, t) {
  var k = 'a', j, m, p, q;
  for (j = 0; j < NT_MOVE.length; j++) { m = NT_MOVE[j]; if (t < m.at) break; k = m.b; p = ntPoseOf(m.a); q = ntPoseOf(m.b); if (t < m.at + m.apart + m.most) return ntHop(w['x' + m.a], ntFeet(w, p), w['x' + m.b], ntFeet(w, q), p, q, t - m.at - Math.floor(Math.abs((m.b === 'a' ? NT.w : 0) - Math.abs(w.xa - NT.hx)) / NT.w * m.apart), m.most, 13); }     // the nearest set off first, and the farthest when they go back
  p = ntPoseOf(k); return { x: w['x' + k], y: ntFeet(w, p), p: p, go: 0 };
}
function ntMenuSpot(w, i) {
  var f = ntSpot(w, i, NT.mFrom || 0), d = NT.mt - 8 - ntHash(i, 8) * 22, r, k, s;
  if (w.go < 3) return ntHop(f.x, f.y, w.xm, w.ym, f.p, 0, d, 84, 15);
  // behind the panel, and then up: a peep over its edge, and now and then down again
  r = ntHop(f.x, f.y, w.xm, ntFeet(w), f.p, 0, d, 40, 13); d = NT.mt - 76 - ntHash(i, 12) * 40; if (d < 0) return r;
  k = d < 16 ? Math.sin(d / 16 * 2.1) / Math.sin(2.1) : 1; s = (NT.mt + i * 131) % 560; if (NT.mt > 200 && s < 50) k = s < 10 ? 1 - s / 10 : s < 36 ? 0 : (s - 36) / 14;
  s = Math.min(1, (Screens.menu.in || 0) / 8); r.go = k === 1 ? 0 : 1; r.x = w.xm; r.y = w.ym + (1 - k) * (ntFeet(w) - w.ym) + (1 - s) * (1 - s) * 60; return r;
}
// Everybody of this step, once: place, light, eyes. Whoever hops shuts his eyes where they would run into somebody else's or go behind somebody.
function ntCast(t, W, L) {
  var l = NT.cast = [], i, j, w, q, a, b, sip = t >= NT_AT.sip1 && t < NT_AT.sip1 + 120 ? Math.sin((t - NT_AT.sip1) / 120 * Math.PI) : 0, menu = NT.mt > 0, mill = menu ? NT.mt < 150 : NT_MOVE.some(function (m) { return t >= m.at && t < m.at + m.apart + m.most; });
  if (menu) ntMenuSeats(W);
  for (i = 0; i < NT_WHO.length; i++) {
    w = NT_WHO[i]; if (W < (w.from || 0)) continue;
    q = menu ? ntMenuSpot(w, i) : ntSpot(w, i, t); q.w = w; q.i = i; q.layer = menu ? w.go : w.row; q.air = q.y;
    if (w.y && q.layer < 2) q.y -= Math.round(Math.sin(NT.f / 26 + i) * 3);
    if (!menu) q.x += Math.round(sip * 5) * (w.s > 0 ? -1 : 1);
    q.x = Math.round(q.x); q.y = Math.round(q.y);
    q.li = ntLight(q.x, w.row, t, L.lamp, L.car, L.bolt, L.train); if (q.layer > 1) q.li = Math.max(q.li, 0.5);
    if (w.falls && !menu && q.li < 0.84 && t > NT_AT.look && t < NT_AT.look + 220) q.li = 0.84;
    if (L.great && L.lamp > 0) q.li = L.lamp;
    q.box = ntBox(w, q.p, q.x, q.y); q.eye = ntEyeAt(w, q.p, q.x, q.y); q.see = q.li < 0.75; l.push(q);
  }
  var ord = [0, 1, 3, 2]; function rank(q) { return ord.indexOf(q.layer) * 100 + q.i; }
  for (i = 0; i < l.length; i++) for (j = 0; j < l.length; j++) if (i !== j) {
    a = l[i]; b = l[j]; if (!a.see) break; if (a.layer < 2 && (ntHit(a.eye.box, NT.post[0], 1, 1) || ntHit(a.eye.box, NT.post[1], 1, 1))) { a.see = false; break; }
    if ((mill || a.go || b.go) && ((b.see && rank(b) < rank(a) && ntHit(a.eye.box, b.eye.box, NT_ROOM[0], NT_ROOM[1])) || (rank(b) > rank(a) && ntHit(a.eye.box, b.box, 2, 2)))) a.see = false;
  }
}
// Whether the eyes in the tree have nobody before them.
function ntFree(k, cx) { var b = [cx + k[0] - 5, k[1] - 7, cx + k[0] + k[2] + 6, k[1] + 7], i; if (NT.mt && NT.panel && ntHit(b, NT.panel, 5, 5)) return false; for (i = 0; i < NT.cast.length; i++) if (ntHit(b, NT.cast[i].box, 3, 3)) return false; return true; }
function ntCar(t) {
  var d = t - NT_AT.car; if (d >= 0 && d < 330) return { x: -420 + d * (NT.w + 700) / 330, dir: 1, clip: 'w01s.car_b', hx: 192, hy: 40 };
  d = t - NT_AT.car2; if (d >= 0 && d < 330) return { x: NT.w + 420 - d * (NT.w + 700) / 330, dir: -1, clip: 'w01s.car_a', hx: 126, hy: 42 };
  return null;
}
// The bolt far away: two short ones and a slow going, never a stutter.
function ntBolt(t) { var d = t - NT_AT.bolt; if (d < 0 || d > 70) return 0; return d < 5 ? 0.8 : d < 12 ? 0.15 : d < 34 ? 1 : 1 - (d - 34) / 36; }
function ntTrain(t) { var d = t - NT_AT.train; return d < 0 || d > 340 ? null : -1010 + d * (NT.w + 1080) / 340; }
function ntBed(t) { var d = t - NT_AT.bed; return d < 0 || d > 260 ? 0 : d < 6 || d > 254 ? 0.5 : 1; }

// How much light falls on somebody who stands at x: 0 none, 1 full.
function ntLight(x, row, t, lamp, car, bolt, train) {
  var v = 0, d;
  d = Math.abs(x - NT.hx + 30) / 300; v = Math.max(0, Math.min(1, 1.2 - d)) * lamp;       // the nearest are never without their colours
  if (bolt > v) v = bolt;
  if (car) { d = (x - (car.x + (car.dir > 0 ? car.hx - 30 : -(car.hx - 30)))) * car.dir; if (d > 0 && d < 450) v = Math.max(v, Math.min(1, (450 - d) / 130)); }
  if (train !== null) { d = (x - train) % 52; if (x > train && x < train + 740 && d < 24) v = Math.max(v, 0.72); }
  if (ntBed(t)) { d = Math.abs(x - NT.bx); if (d < 120) v = Math.max(v, Math.min(0.85, (120 - d) / 50)); }
  return Math.round(Math.max(v, 0.17) * 6) / 6;
}

// A pair of eyes. o: how far open, 0 to 1; they look at him, or at the menu once it is open.
function ntEyes(c, x, y, gap, size, col, o, wide) {
  if (o <= 0) return;
  var q = NT_EYE[col], w = size > 1 ? 7 : 5, h = size > 1 ? 10 : 7, i, px, hh; if (gap && gap < w + 2) gap = w + 2; if (wide) { w += 2; h += 3; y -= 1; }
  hh = Math.max(1, Math.round(h * o)); var dir = x < (Title.menu ? (NT.w >> 1) + 165 : NT.hx) ? 1 : 0;
  for (i = 0; i < (gap ? 2 : 1); i++) {
    px = Math.round(x) + i * gap - (w >> 1); var top = Math.round(y) + ((h - hh) >> 1) - (h >> 1);
    c.fillStyle = '#0d0828'; c.fillRect(px - 1, top, w + 2, hh); c.fillRect(px, top - 1, w, hh + 2);
    c.fillStyle = q[0]; c.fillRect(px, top + (hh > 3 ? 1 : 0), w, hh - (hh > 3 ? 2 : 0)); if (hh > 3) c.fillRect(px + 1, top, w - 2, hh);
    if (hh > 3) { c.fillStyle = q[1]; c.fillRect(px + 1, top + 1, 2, 1); c.fillStyle = '#140c28'; c.fillRect(wide ? px + (w >> 1) : px + (dir ? w - 3 : 1), top + 1 + (wide ? 2 : 0), 2, hh - 2 - (wide ? 3 : 0)); }
  }
}
// Open, or a blink: each has a beat of his own. When the logo has just landed they open one after the other, him nearest last.
function ntOpen(n, far, t, still) {
  var born = 14 + far * 0 + ntHash(n, 9) * 78; if (NT.t < born) return 0; if (NT.t < born + 6) return 0.4;
  if (still) return 1;
  var p = 150 + (ntHash(n, 5) * 190 | 0), a = (NT.t + (ntHash(n, 6) * p | 0)) % p;
  return a < 3 || (a > 8 && a < 11) ? 0.45 : a < 9 ? 0 : 1;
}

// A clip's two copies, made when they are first wanted: for the night blue all through, its ink too, so that they melt into the street and do not
// lie on it like holes; for the light a little warmer. Only the clip and not its sheet: the head of a boss needs no copy of all his poses.
function ntCopy(c, lit, clip, f, x, y, flip) {
  var q = SPR.clips[clip], s = q && SPR.sheets[q.file]; if (!s || s.state !== 1) return;
  if (!NT.copies) NT.copies = [{}, {}];
  var M = NT.copies[lit], n = M[clip];
  if (!n) {
    var im = titleCanvas(q.w * q.frames, q.h); im.getContext('2d').drawImage(s.img, q.x, q.y + q.row * q.h, im.width, im.height, 0, 0, im.width, im.height);
    n = M[clip] = lit ? ntGrade(im, '#fff0d8') : ntMoon(im); titleFree(im);
  }
  x = Math.round(x - (flip ? q.w - q.ox : q.ox)); y = Math.round(y - q.oy); f = (f % q.frames) * q.w;
  if (flip) { c.save(); c.translate(x + q.w, y); c.scale(-1, 1); c.drawImage(n, f, 0, q.w, q.h, 0, 0, q.w, q.h); c.restore(); }
  else c.drawImage(n, f, 0, q.w, q.h, x, y, q.w, q.h);
}
// ... and the moon on every upper edge, so that one can tell who stands before whom.
function ntMoon(im) {
  var n = ntGrade(im, '#3f3b86', '#0e0b2c'), e = titleCanvas(im.width, im.height), x = e.getContext('2d');
  x.drawImage(im, 0, 0); x.globalCompositeOperation = 'destination-out'; x.drawImage(im, 0, 1); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#8f92ea'; x.fillRect(0, 0, e.width, e.height);
  x = n.getContext('2d'); x.globalAlpha = 1 / 6; x.drawImage(im, 0, 0); x.globalAlpha = 1; x.drawImage(e, 0, 0); titleFree(e); return n;        // a sixth of their own colours they never lose
}
function ntSprite(c, clip, f, x, y, flip, light, a) {
  // in the dark a shape, a shade deeper than the street; as much of his colours on it as there is light
  if (light < 1) ntCopy(c, 0, clip, f, x, y, flip);
  light = (light - 1 / 6) * 1.2;                                     // that sixth is in the night copy
  if (light > 0.01) { c.globalAlpha = light; ntCopy(c, 1, clip, f, x, y, flip); c.globalAlpha = 1; }
}

function ntCrowd(c, layer, t) {
  var still = t >= NT_AT.look && t < NT_AT.look + 210, n, q, w, p, cl, fl;
  for (n = 0; n < NT.cast.length; n++) {
    q = NT.cast[n]; if (q.layer !== layer) continue;
    w = q.w; fl = w.s > 0; p = q.p ? w.b : w.a; cl = SPR.clips[p[0]]; if (!cl) continue;
    if (w.falls && !NT.mt && t >= NT_AT.look + 70 && t < NT_AT.look + 276) { ntTopple(c, p, q.x, q.y, t - NT_AT.look - 70, q.li); continue; }
    if (layer < 3) { c.globalAlpha = 0.35; c.fillStyle = '#0c0a24'; c.fillRect(q.x - cl.w * 0.36 | 0, (layer === 2 ? Math.round(q.y) : w.row ? NT_NEAR : NT_FAR + 2) - 1, cl.w * 0.72 | 0, 3); c.globalAlpha = 1; }
    ntSprite(c, p[0], p[1], q.x, q.y, fl, q.li);
    if (w.food) ntSprite(c, 'tnight.sandwich', 0, q.x + (fl ? -27 : 27), q.y - 7, fl, Math.max(q.li, 0.3));
    if (q.see) ntEyes(c, q.eye.x, q.eye.y, q.eye.gap, w.e[3], w.e[4], ntOpen(q.i, 0, t, still), NT.wide > 0);
  }
}
// He looked round, and one of them could not hold it.
function ntTopple(c, p, x, y, d, li) {
  var a = d < 34 ? Math.sin(d * 0.35) * 0.05 * (d / 34) : Math.min(1, (d - 34) * (d - 34) / 420) * Math.PI / 2; if (d >= 55 && d < 62) a -= 0.12 * Math.sin((d - 55) / 7 * Math.PI);
  if (d > 190) a = Math.max(0, 1 - (d - 190) / 16) * Math.PI / 2;
  c.save(); c.translate(Math.round(x - 12), Math.round(y - 5 * Math.sin(Math.max(0, a)))); c.rotate(-a); c.translate(12, 0); ntSprite(c, p[0], p[1], 0, 0, true, li); c.restore();
  if (d >= 54 && d < 80) sprDraw(c, 'fx.dust', (d - 54) / 5 | 0, x - 44, y, false);
}

// --- drawing ------------------------------------------------------------------------------------------------------------------------------

function ntBack(c, W, H) {
  if (NT.w !== W || NT.h !== H) ntBuild(W, H);
  var t = ntNow(), T = Math.max(0, t), cx = W >> 1, i, x, y, k;
  var L = NT.L = { lamp: ntLamp(T), car: ntCar(t), bolt: ntBolt(t), train: ntTrain(t), great: T >= NT_AT.dark + 80 && T < NT_AT.dark + 280 };
  c.drawImage(L.bolt ? NT.sky : NT.all, 0, 0, W, NT_FAR + 6, 0, 0, W, NT_FAR + 6);                                  // below that the pavement covers it
  for (i = 0; i < 9; i++) { k = (NT.f + i * 37) % 210; if (k < 12) { x = ntHash(i, 11) * 1100 - 550 + cx | 0; y = 6 + ntHash(i, 12) * 116 | 0; c.fillStyle = '#ffffff'; c.fillRect(x, y, 2, 2); c.fillStyle = '#a8a8f0'; c.fillRect(x - 2, y, 6, 1); c.fillRect(x, y - 2, 1, 6); } }
  // thin clouds, out of the sky of the night train
  var im = ntImg('w03.b_moon');
  if (im) for (i = 0; i < 4; i++) { k = [[62, 172, 244, 34], [424, 46, 124, 22], [1010, 96, 184, 24], [1148, 190, 290, 34]][i]; q = SPR.clips['w03.b_moon']; x = ((i * 410 + NT.f * (0.05 + i * 0.012)) % (W + 320)) - 300 | 0; c.globalAlpha = 0.5; c.drawImage(im, q.x + k[0], q.y + k[1], k[2], k[3], x, [18, 92, 48, 118][i], k[2], k[3]); }
  var q; c.globalAlpha = 1;
  if (L.bolt) { c.globalAlpha = L.bolt * 0.62; c.fillStyle = '#b4b4ff'; c.fillRect(0, 0, W, 400); c.globalAlpha = 1; }
  if (L.bolt >= 0.8) { ntStroke(c, cx + 96, 120, 7); ntStroke(c, cx - 96, 190, 3); }
  if (L.bolt) c.drawImage(NT.town, 0, 0);
  // the night train, on its viaduct
  if (L.train !== null) {
    im = ntImg('w03.b_train'); q = SPR.clips['w03.b_train']; x = Math.round(L.train);
    if (im) c.drawImage(im, q.x + 56, q.y, 1010, 134, x, NT_RAIL - 132, 1010, 134);
    // steam, going out behind it
    for (i = 0; i < 14; i++) { k = (NT.f + i * 6) % 84; y = NT_RAIL - 132 + 4 - k * 0.3; c.globalAlpha = 0.5 * (1 - k / 84); c.fillStyle = '#a8b0e0'; k = 5 + (k >> 3); c.fillRect(x + 950 - (NT.f + i * 6) % 84 * 5 | 0, y | 0, k * 2, k); } c.globalAlpha = 1;
  }
  ntCast(T, W, L);
  ntGiants(c, W, L, T);
  c.drawImage(L.lamp === 1 && !L.great ? NT.lamped : NT.near, 0, 0);
  if (L.great && L.lamp > 0) { c.globalAlpha = L.lamp; c.drawImage(NT.great, 0, 0); c.globalAlpha = 1; } else  if (L.lamp > 0 && L.lamp < 1) { c.globalAlpha = L.lamp; c.drawImage(NT.lamp, 0, 0); c.globalAlpha = 1; }
  if (L.bolt) { c.globalAlpha = L.bolt * 0.9; c.drawImage(NT.day, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
  if (ntBed(T)) ntShow(c, NT.patch, NT.bx - 110, 260, ntBed(T));
  ntWindows(c, W, T);
  for (i = 0; i < NT_LONE.length; i++) { k = NT_LONE[i]; if (L.bolt < 0.3 && !(L.great && L.lamp > 0.5) && ntFree(k, cx)) ntEyes(c, cx + k[0], k[1], k[2], k[3], k[4], ntOpen(60 + i, 0, T, false), NT.wide > 0); }
  if (L.train !== null) for (i = 0; i < 14; i++) { x = L.train + i * 52; if (x > -30 && x < W) { c.globalAlpha = 0.16; c.fillStyle = '#ffc870'; c.beginPath(); c.moveTo(x, 310); c.lineTo(x + 22, 310); c.lineTo(x + 6, NT_NEAR + 10); c.lineTo(x - 20, NT_NEAR + 10); c.fill(); c.globalAlpha = 1; } }
  if (L.car) ntShow(c, L.car.dir > 0 ? NT.beam : NT.beamR, L.car.x + (L.car.dir > 0 ? L.car.hx : -L.car.hx - 470), 158);
  ntCrowd(c, 0, T);
  if (L.car) {
    k = L.car; q = SPR.clips[k.clip]; y = NT_ROAD - q.h + ((NT.f >> 3) & 1); x = Math.round(k.x);
    SPR.tint = '#8088c8'; sprDraw(c, k.clip, 0, x + k.dir * (q.w >> 1), NT_ROAD + ((NT.f >> 3) & 1), k.dir < 0); SPR.tint = null;
    c.globalCompositeOperation = 'lighter'; im = k.dir > 0 ? NT.air : NT.airR; c.drawImage(im, Math.round(x + (k.dir > 0 ? k.hx : -k.hx - 330)), y + q.h - (k.clip === 'w01s.car_b' ? 38 : 34) - 40); c.globalCompositeOperation = 'source-over';
  }
  ntCrowd(c, 1, T);
  if (L.bolt) { c.globalCompositeOperation = 'multiply'; c.globalAlpha = Math.min(1, L.bolt * 1.4); c.fillStyle = '#a4b2f4'; c.fillRect(0, 0, W, H); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }   // cold light
  // the lamp, its lantern on its hook, the air round it
  ntClip(c, 'tnight.lamp', NT.lx - 92, NT_NEAR - 2 - 260);
  var s = Math.round(NT.sway); NT.lsx = NT.lx + s;
  sprDraw(c, 'tnight.lantern', L.lamp > 0.4 ? 0 : 1, NT.lx + s, NT_NEAR - 262 + 84, false);
  if (L.lamp > 0) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = L.lamp * (0.94 + 0.06 * Math.sin(NT.f / 9)); c.drawImage(NT.halo, NT.lx + s - 130, NT.ly - 6 - 130); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
  if (NT.dust >= 0) for (i = 0; i < 26; i++) { k = NT.dust; x = cx - 390 + i * 31 + ntHash(i, 21) * 14; y = 218 + k * k * 0.035 * (0.5 + ntHash(i, 22)); c.globalAlpha = 1 - k / 52; c.fillStyle = i % 3 ? '#8c84b8' : '#d8b890'; c.fillRect(x | 0, y | 0, 2, 2); c.globalAlpha = 1; }
}

// A bolt from under the logo down behind the hills: a bright core, a violet edge, two arms.
var NT_ZIG = [[0, 0], [-14, 30], [2, 38], [-20, 82], [0, 90], [-12, 118], [4, 126], [-10, 176]];
function ntStroke(c, x, y, w) {
  function go(l, a, col) { var i, k, n, p, q; c.fillStyle = col; for (i = 1; i < l.length; i++) { p = l[i - 1]; q = l[i]; n = Math.max(Math.abs(q[0] - p[0]), Math.abs(q[1] - p[1])); for (k = 0; k <= n; k++) c.fillRect(Math.round(x + p[0] + (q[0] - p[0]) * k / n - a / 2), Math.round(y + p[1] + (q[1] - p[1]) * k / n), a, 2); } }
  var arm = [[-1, 91], [22, 112], [18, 122], [44, 150]], two = [[-11, 118], [-34, 136], [-30, 144], [-46, 164]];
  if (w > 4) { go(arm, 4, '#a098ff'); go(two, 4, '#a098ff'); } go(NT_ZIG, w + 3, '#a098ff'); if (w > 4) { go(arm, 2, '#ffffff'); go(two, 2, '#ffffff'); } go(NT_ZIG, w - 2, '#ffffff');
}

// Two of them are too large for any hedge: they look over the roofs.
function ntGiants(c, W, L, t) {
  var cx = W >> 1, gx = Math.max(66, cx - 352), up = Math.round(Math.sin(NT.f / 70) * 2), li = Math.max(0.17, L.bolt, L.great ? L.lamp * 0.6 : 0);
  NT.rise += ((t < 24 || t > NT_AT.dark + 280 ? 38 : t < NT_AT.sip1 ? 12 : t < NT_AT.dark ? 7 : 0) - NT.rise) * 0.04; var gy = 224 + Math.round(NT.rise) + up;                  // the cat comes up from behind the roof, a little more each time
  c.save(); c.beginPath(); c.rect(gx - 73, 0, 161, 220); c.clip(); ntSprite(c, 'opening.float', 0, gx, gy, false, li); c.restore();
  var wx = Math.min(cx + 392, W - 58) + 73, wy = 244 - up; ntSprite(c, 'weathercock.perch', 0, wx, wy, true, li);
  if (li < 0.5) {
    var o = ntOpen(41, 0, t, false), w = ntOpen(42, 0, t, false), x = gx, y = gy - 152, k = NT.wide > 0 ? 2 : 0;
    c.fillStyle = '#ffd840'; if (o > 0) { c.fillRect(x - 13 - k, y - 6 * o - k, 12 + 2 * k, 12 * o + 2 * k); c.fillRect(x + 34 - k, y - 6 * o - k, 12 + 2 * k, 12 * o + 2 * k); if (o === 1) { c.fillStyle = '#140c28'; c.fillRect(x - 6, y - 4, 3, 8); c.fillRect(x + 41, y - 4, 3, 8); } }
    x = wx - 73; y = wy - 245 + 62; c.fillStyle = '#ff6048'; if (w > 0) { c.fillRect(x - 6 - k, y - 9 * w - k, 12 + 2 * k, 18 * w + 2 * k); if (w === 1) { c.fillStyle = '#140c28'; c.fillRect(x - 5, y - 7, 4, 14); } }
  }
}

// Who is at home. One of the bedrooms has its light on now and then, and the Postmaster, in his cap, does not sleep either.
var NT_PANE = [['a', 45, 156, 46, 53, 0], ['a', 38, 260, 56, 60, 48], ['a', 198, 260, 49, 60, 106], ['b', 30, 276, 63, 61, 157], ['b', 38, 166, 38, 53, 222], ['b', 238, 162, 62, 57, 262], ['c', 46, 306, 40, 61, 326], ['c', 178, 306, 40, 61, 368], ['c', 108, 96, 49, 52, 410], ['s', 28, 223, 82, 72, 461], ['s', 211, 223, 82, 72, 545]];
function ntPaneAt(n) { var p = NT_PANE[n], i, h; for (i = 0; i < 4; i++) if (NT.houses[i][0] === p[0]) h = NT.houses[i]; return { x: h[2] + p[1], y: NT_FAR + 1 - h[3] + p[2], w: p[3], h: p[4], sx: p[5] }; }
function ntPane(c, n, a) { var p = ntPaneAt(n), im = ntImg('tnight.lit'); if (!im) return p; c.globalAlpha = a; c.drawImage(im, p.sx, 0, p.w, p.h, p.x, p.y, p.w, p.h); c.globalAlpha = 1; return p; }
function ntWindows(c, W, t) {
  ntPane(c, 1, 0.82); ntPane(c, 7, 0.82); ntPane(c, 9, 0.6);
  if (NT.f % 1700 > 900) ntPane(c, 0, 0.7);
  var p = ntPaneAt(3); NT.bx = p.x + 32;
  if (ntBed(t)) {
    ntPane(c, 3, ntBed(t));
    // his shadow on the curtain: in from the right, a look, and off again
    var d = t - NT_AT.bed, x = d < 70 ? 60 - d * 0.6 : d < 200 ? 18 : 18 + (d - 200) * 0.9, q = SPR.clips['boss.idle'], s = SPR.sheets[q.file];
    if (s && s.state === 1) { c.save(); c.beginPath(); c.rect(p.x + 3, p.y + 3, p.w - 6, p.h - 5); c.clip(); c.globalAlpha = 0.86; c.translate(Math.round(p.x + x + 44), p.y - 13); c.scale(-1, 1); c.drawImage(sprSolid(s, '#4c2430'), q.x, q.y + q.row * q.h, q.w, q.h, -20, 0, q.w, q.h); c.restore(); c.globalAlpha = 1; }
  }
}

function ntFront(c, W, H) {
  var t = Math.max(0, ntNow()), cx = W >> 1, hx = NT.hx, L = NT.L, d, big = SPR.clips['title.haines'] && ntImg('title.haines'), y = Math.round(H * TL.ground);
  // his shadow: away from the lamp
  c.globalAlpha = 0.4 * L.lamp; c.fillStyle = '#1a1038'; c.fillRect(hx - 50, y - 1, 130, 3); c.fillRect(hx - 24, y + 2, 136, 2); c.fillRect(hx + 4, y + 4, 90, 2); c.globalAlpha = 1;
  // what he does
  var act = 'idle'; d = t - NT_AT.sip1; if (d >= 0 && d < 120) act = 'sip'; if (act === 'idle') { d = t - NT_AT.look; if (d >= 0 && d < 200) act = 'look'; } if (act === 'idle') { d = t - NT_AT.dark - 130; if (d >= 0 && d < 120) act = 'sip'; } if (act === 'idle') { d = t - NT_AT.car2 - 60; if (d >= 0 && d < 120) act = 'sip'; }
  SPR.tint = L.lamp < 0.4 ? '#5a60a8' : null;
  if (NT.f - NT.hat < 80) { act = 'wave'; d = NT.f - NT.hat; }
  if (big) ntBig(c, act, d, hx, y); else ntSmall(c, act, d, hx, y);
  SPR.tint = null;
  ntCrowd(c, 3, t); ntCrowd(c, 2, t);                               // those the menu has sent over
  // moths
  if (L.lamp > 0.3) for (var i = 0; i < 5; i++) { d = NT.f * (0.021 + i * 0.004) + i * 1.9; sprDraw(c, 'tnight.moth', (NT.f >> 2) + i, NT.lx + Math.cos(d * 1.7) * (30 + i * 6) + Math.sin(d * 3.1) * 9, NT.ly + 2 + Math.sin(d * 2.3) * (24 + i * 3), false); }
  // the bushes in front, somebody in them too
  c.save(); c.beginPath(); c.rect(0, 0, 212, H); c.rect(W - 212, 0, 212, H); c.clip();
  ntClip(c, 'tnight.bush', -34, H - 134 + 18, 0);
  c.translate(W + 34, 0); c.scale(-1, 1); ntClip(c, 'tnight.bush', 0, H - 134 + 18, 1); c.restore();
  if (L.bolt < 0.3) { ntEyes(c, 46, 440, 10, 2, 'y', ntOpen(80, 0, t, false), NT.wide > 0); ntEyes(c, 104, 452, 8, 1, 'g', ntOpen(81, 0, t, false), NT.wide > 0); ntEyes(c, W - 60, 442, 10, 2, 'r', ntOpen(82, 0, t, false), NT.wide > 0); }
}
function ntSmall(c, act, d, x, y) {
  var clip = 'carrier.idle', f = (NT.f / 10) | 0, fl = false;
  if (act === 'sip') { clip = 'carrier.drink'; f = Math.min(5, d / 20 | 0); } else if (act === 'look') fl = d > 30 && d < 170;
  var q = SPR.clips[clip], s = SPR.sheets[q.file]; if (!s || s.state !== 1) return;
  f = ((f % q.frames) + q.frames) % q.frames; var im = SPR.tint ? sprTinted(s, SPR.tint) : s.img;
  c.save(); c.translate(x, y - q.oy * 2); if (fl) c.scale(-1, 1); c.drawImage(im, q.x + f * q.w, q.y + q.row * q.h, q.w, q.h, -q.ox * 2, 0, q.w * 2, q.h * 2); c.restore();
}
function ntBig(c, act, d, x, y) {
  var clip = 'title.haines', f = NT.f / 12 | 0, n;
  if (act !== 'idle') { clip += '.' + act; n = act === 'sip' ? [0, 1, 2, 3, 4, 5, 5, 6, 6, 5, 6, 7, 8, 9] : act === 'look' ? [0, 1, 2, 3, 4, 4, 4, 5, 5, 5, 5, 6, 6, 6, 5, 5, 6, 7, 8, 9] : [0, 1, 2, 3, 4, 5, 6, 5, 6, 7, 8, 9]; f = n[Math.min(n.length - 1, d / (act === 'sip' ? 120 : act === 'look' ? 200 : 80) * n.length | 0)]; }
  else if ((f >> 3) % 4 === 1) clip += '.glint';                    // a glint runs over his glasses
  sprDraw(c, clip, f, x, y, false);
}

// The title is left: the street is built again when somebody comes back (NT.w).
function ntEnd() { titleFree(NT); if (NT.copies) NT.copies.forEach(titleFree); NT.copies = null; NT.w = 0; }

registerTitle({ begin: ntBegin, end: ntEnd, step: ntStep, land: ntLand, press: ntPress, back: ntBack, front: ntFront });
