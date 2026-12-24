'use strict';
// ---------------------------------------------------------------------------
// THE PICTURE OF THE WHOLE ROUTE. Contract section 7.
//
// One long painting, ten worlds side by side, that the map walks along and the
// story cards fall back on. One pixel of it is one of the view (MAP_H rows).
// It is painted by design/art/map-land.js into art/map-land0..9.png; the ten
// landmarks are sheets of their own (js/map-marks.js), laid between the land
// and what stands before it (art/map-mid.png, art/map-over.png).
//
//   mapBuild()                     lays out the road. Called when a screen first needs it.
//   mapDraw(c, x, y, w, h, sx, sy, t)
//                                  the piece at (sx, sy), w by h, with everything that moves
//   mapOver(c, sx, x, w)           what stands nearer than the road, once more, over him
//   mapAt(s)                       a point on the road; s counts stops, 2.5 is
//                                  halfway from the third to the fourth
//   mapHim(c, x, y, face, f)       him, his feet at (x, y); f: 0 to 3 walking, 4 standing, 5 waving
// ---------------------------------------------------------------------------

var MAP_H = 496, MAP_W = 320, MAP_PAD = 40, MAP_G = 236;      // MAP_G: the line the landmarks stand on
var MapArt = { on: false, w: 0, path: [], stops: [], idx: [], at: { x: 0, y: 0 }, spr: {} };

//  sky top, sky low, ground, the road: for the moment before the painting is there, and for the other screens' skies and stamps
var MAP_PAL = [
  ['#2c8ade', '#c8ecf0', '#4a9a40', '#e6cf96'], ['#3f9ace', '#fcdf9c', '#b08a68', '#eadfc4'], ['#080d2c', '#325498', '#1e3c62', '#8d93a8'],
  ['#3a1a3e', '#f08242', '#6a4040', '#c9b08a'], ['#1a78cc', '#bee8f2', '#1e82b4', '#c79a62'], ['#4c86c8', '#dce8f6', '#c8dcf4', '#a9b9d6'],
  ['#181a2c', '#6c6a84', '#6e6450', '#a39a7c'], ['#24143e', '#c0608a', '#3e3456', '#9a8c9c'], ['#1c66c4', '#bee4f8', '#e0ecfc', '#e8b85c'],
  ['#121a4c', '#ffb25a', '#c89a78', '#f0dcae']
];

// The road, world by world: [x, y], measured from the world's left edge; a third number makes it a stop.
var MAP_WAY = [
  [[-60, 312], [-8, 306], [54, 326, 1], [94, 334], [126, 312], [150, 284, 1], [186, 268], [224, 288], [258, 306, 1]],
  [[-14, 300], [18, 278], [54, 268, 1], [98, 282], [124, 316], [160, 330, 1], [208, 326], [238, 302], [266, 278, 1]],
  [[-6, 284], [54, 300, 1], [108, 324], [160, 320, 1], [206, 290], [262, 276, 1]],
  [[-4, 290], [48, 322, 1], [98, 336], [148, 312, 1], [178, 280], [222, 266], [264, 282, 1]],
  [[-4, 306], [52, 322, 1], [112, 316], [156, 286, 1], [190, 268], [228, 288], [262, 322, 1]],
  [[-4, 334], [48, 308, 1], [84, 278], [128, 266], [166, 286, 1], [190, 316], [226, 336], [266, 318, 1]],
  [[-4, 288], [48, 272, 1], [102, 278], [136, 304], [160, 330, 1], [212, 334], [262, 316, 1]],
  [[-2, 312], [54, 326, 1], [106, 336], [158, 322, 1], [208, 312], [262, 326, 1]],
  [[-4, 312], [24, 286], [58, 268, 1], [104, 276], [134, 304], [162, 328, 1], [210, 332], [262, 304, 1]],
  [[-12, 282], [44, 272, 1], [82, 290], [114, 320], [162, 334, 1], [216, 330], [244, 306], [220, 280, 1], [170, 268], [152, 254], [150, 240]]
];
var MAP_STEP = 3;                                     // the points of the road lie this far apart

// The whole road as points, and at which of them the table's stops are.
function mapWay() {
  var A = [], stop = [], w, i, k, out = [], idx = [], d = 0, q = 0, px, py;
  for (w = 0; w < 10; w++) for (i = 0; i < MAP_WAY[w].length; i++) { var m = MAP_WAY[w][i]; if (m[2]) stop.push(A.length); A.push([MAP_PAD + w * MAP_W + m[0], m[1]]); }
  for (i = 0; i < A.length - 1; i++) {
    var a = A[Math.max(0, i - 1)], b = A[i], c = A[i + 1], e = A[Math.min(A.length - 1, i + 2)];
    if (stop.indexOf(i) >= 0) idx.push(d / MAP_STEP);
    for (k = 0; k < 64; k++) {
      var t = k / 64, t2 = t * t, t3 = t2 * t;
      var x = 0.5 * (2 * b[0] + (c[0] - a[0]) * t + (2 * a[0] - 5 * b[0] + 4 * c[0] - e[0]) * t2 + (3 * b[0] - a[0] - 3 * c[0] + e[0]) * t3);
      var y = 0.5 * (2 * b[1] + (c[1] - a[1]) * t + (2 * a[1] - 5 * b[1] + 4 * c[1] - e[1]) * t2 + (3 * b[1] - a[1] - 3 * c[1] + e[1]) * t3);
      if (px !== undefined) d += Math.sqrt((x - px) * (x - px) + (y - py) * (y - py));
      if (d >= q) { out.push(x, y); q += MAP_STEP; }
      px = x; py = y;
    }
  }
  return { path: out, idx: idx };
}

// --- small tools -------------------------------------------------------------------------

function mapRgb(h) { return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; }
function mapDk(h, k) { var a = mapRgb(h); return 'rgb(' + Math.round(a[0] * k) + ',' + Math.round(a[1] * k) + ',' + Math.round(a[2] * k) + ')'; }

// A little drawing with a dark line put round it afterwards, which is what makes
// a dozen rectangles read as one thing. fn gets the pen below.
// Only the people on a story card without a picture are still made this way.
function mapSprite(w, h, fn, line) {
  var cv = lfCanvas(w + 2, h + 2), x = cv.getContext('2d', { willReadFrequently: true }), g = mapPen(x);
  x.translate(1, 1); fn(g, w, h); x.setTransform(1, 0, 0, 1, 0, 0);
  if (line === false) return cv;
  var W = w + 2, H = h + 2, im = x.getImageData(0, 0, W, H), d = im.data, o = new Uint8Array(W * H), l = mapRgb(line || '#1c1420'), i, X, Y;
  for (Y = 0; Y < H; Y++) for (X = 0; X < W; X++) {
    i = Y * W + X;
    if (d[i * 4 + 3] > 127) continue;
    if ((X && d[i * 4 - 1] > 127) || (X < W - 1 && d[i * 4 + 7] > 127) || (Y && d[(i - W) * 4 + 3] > 127) || (Y < H - 1 && d[(i + W) * 4 + 3] > 127)) o[i] = 1;
  }
  for (i = 0; i < o.length; i++) if (o[i]) { d[i * 4] = l[0]; d[i * 4 + 1] = l[1]; d[i * 4 + 2] = l[2]; d[i * 4 + 3] = 255; }
  x.putImageData(im, 0, 0);
  return cv;
}
function mapPen(x) {
  var g = {
    r: function (X, Y, w, h, c) { x.fillStyle = c; x.fillRect(Math.round(X), Math.round(Y), Math.round(w), Math.round(h)); },
    box: function (X, Y, w, h, c) { g.r(X, Y, w, h, c); g.r(X + w - Math.max(2, w >> 2), Y, Math.max(2, w >> 2), h, mapDk(c, 0.78)); }
  };
  return g;
}

// Somebody 14 by 20 for the story cards: o = { skin, hair, top, legs, hat, tall, beard, ... }.
function mapPerson(o) {
  return mapSprite(20, 26, function (g) {
    var B = 26, h = o.small ? 7 : 11, y = B - h - (o.small ? 4 : 6), X = 6, w = o.wide ? 11 : 8;
    X = 10 - (w >> 1);
    g.r(X + 1, B - 7, 2, 6, o.legs); g.r(X + w - 3, B - 7, 2, 6, o.legs); g.r(X, B - 2, 4, 2, '#2a2024'); g.r(X + w - 4, B - 2, 4, 2, '#2a2024');
    g.box(X, y, w, h, o.top); if (o.skirt) g.r(X - 1, B - 7, w + 2, 3, o.top);
    if (o.apron) g.r(X + 2, y + 3, w - 4, h - 1, o.apron);
    g.r(X - 2, y + 1, 2, h - 3, o.top); g.r(X - 2, y + h - 3, 2, 2, o.skin); g.r(X + w, y + 1, 2, h - 5, o.top); g.r(X + w, y + h - 5, 2, 2, o.skin);
    var hy = y - 7; g.r(X + 1, hy, 7 + (o.wide ? 2 : 0), 7, o.skin); g.r(X, hy - 1, 8 + (o.wide ? 2 : 0), 3, o.hair); g.r(X + 6 + (o.wide ? 2 : 0), hy, 2, 5, o.hair);
    if (o.pig) { g.r(X + 8, hy + 1, 3, 3, o.hair); g.r(X + 9, hy + 4, 2, 3, o.hair); g.r(X + 7, hy + 1, 1, 2, '#e2563c'); }
    g.r(X + 2, hy + 3, 1, 2, '#1c1420'); g.r(X + 5, hy + 3, 1, 2, '#1c1420');
    if (o.beard) { g.r(X, hy + 5, 7 + (o.wide ? 2 : 0), 4, o.beard); }
    if (o.tash) g.r(X + 1, hy + 5, 6, 1, o.tash);
    if (o.hat) { g.r(X, hy - 4, 8 + (o.wide ? 2 : 0), 4, o.hat); g.r(X - 2, hy - 1, 6, 1, mapDk(o.hat, 0.6)); g.r(X + 1, hy - 2, 6, 1, '#e8b84e'); }
    if (o.gog) { g.r(X + 1, hy + 2, 3, 3, '#e8b84e'); g.r(X + 5, hy + 2, 3, 3, '#e8b84e'); g.r(X + 2, hy + 3, 1, 1, '#1c1420'); g.r(X + 6, hy + 3, 1, 1, '#1c1420'); }
    if (o.letter) { g.r(X - 6, y + h - 6, 6, 4, '#fbf4e2'); g.r(X - 4, y + h - 5, 2, 1, '#c5483a'); }
  });
}

// --- laying it out -------------------------------------------------------------------------

function mapBuild() {
  if (MapArt.on) return;
  MapArt.on = true;
  var R = campaignRoute(), way = mapWay(), i, w;
  MapArt.w = MAP_PAD * 2 + MAP_W * 10; MapArt.path = way.path; MapArt.stops = []; MapArt.idx = [];
  for (i = 0; i < R.length; i++) {
    // Three to a world; a world with fewer leaves the last ones out.
    var n = campaignLevels(R[i].w).length, k = n === 1 ? 1 : n === 2 ? R[i].n * 2 : Math.min(2, R[i].n), p = way.idx[R[i].w * 3 + k];
    MapArt.idx.push(p); mapPoint(p);
    MapArt.stops.push({ x: MapArt.at.x, y: MapArt.at.y, w: R[i].w, last: R[i].last && n > 1 });
  }
  for (w = 0; w < 10; w++) sprHas('map.land' + w);                          // on their way, if they are not here yet
  sprHas('map.mid'); sprHas('map.over'); sprHas('map.him');
}
// The point of the road at place f of its own points.
function mapPoint(f) {
  var P = MapArt.path, o = MapArt.at, n = P.length / 2 - 1, i, k;
  f = Math.max(0, Math.min(n, f)); i = Math.min(n - 1, Math.floor(f)); k = f - i;
  o.x = P[i * 2] + (P[i * 2 + 2] - P[i * 2]) * k; o.y = P[i * 2 + 1] + (P[i * 2 + 3] - P[i * 2 + 1]) * k;
  return o;
}
function mapFoot(s) {
  var I = MapArt.idx, n = I.length - 1, i = Math.max(0, Math.min(n, Math.floor(s))), k = Math.max(0, Math.min(1, s - i));
  return I[i] + ((i < n ? I[i + 1] : I[i]) - I[i]) * k;
}
function mapAt(s) { return mapPoint(mapFoot(s)); }

// --- what moves, and who walks --------------------------------------------------------------

if (typeof sprAdd === 'function') (function () {
  for (var i = 0; i < 10; i++) sprAdd({ sheet: 'map-land' + i + '.png', clip: 'map.land' + i, w: 328, h: 496, frames: 1 });
  sprAdd([
    { sheet: 'map-mid.png', clip: 'map.mid', w: 3280, h: 496, frames: 1 },
    { sheet: 'map-over.png', clip: 'map.over', w: 3280, h: 496, frames: 1 },
    { sheet: 'map-stamps.png', clip: 'map.stamp', w: 100, h: 62, frames: 10 },
    { sheet: 'map-him.png', clip: 'map.him', w: 48, h: 60, frames: 6, ox: 24, oy: 58 },
    { sheet: 'map-bits.png', clip: 'map.dog', w: 44, h: 32, frames: 4, ox: 22, oy: 30 },
    { sheet: 'map-bits.png', clip: 'map.bird', x: 180, y: 2, w: 14, h: 9, frames: 3 },
    { sheet: 'map-bits.png', clip: 'map.cloud0', y: 34, w: 104, h: 40, ox: 0, oy: 0 },
    { sheet: 'map-bits.png', clip: 'map.cloud1', x: 108, y: 34, w: 80, h: 32, ox: 0, oy: 0 },
    { sheet: 'map-bits.png', clip: 'map.wash', x: 190, y: 34, w: 56, h: 40, frames: 3, ox: 0, oy: 0 },
    { sheet: 'map-stops.png', clip: 'map.stop', w: 56, h: 36, frames: 10, ox: 28, oy: 20 }
  ]);
})();

function mapHim(c, x, y, face, f) {
  if (sprDraw(c, 'map.him', f, x, y, face < 0)) return;
  c.fillStyle = '#17121a'; c.fillRect(Math.round(x) - 8, Math.round(y) - 50, 16, 50);         // the sheet is not here yet
}

// A piece of one of the long sheets.
function mapStrip(c, clip, x, y, w, h, sx, sy) {
  if (!sprHas(clip)) return false;
  c.drawImage(SPR.sheets[SPR.clips[clip].file].img, sx, sy, w, h, x, y, w, h);
  return true;
}

function mapDraw(c, x, y, w, h, sx, sy, t) {
  sx = Math.round(sx);
  var ox = x - sx, oy = y - sy, i, k, w0, a;
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.imageSmoothingEnabled = false;
  for (i = Math.max(0, Math.floor(sx / 328)); i < 10 && i * 328 < sx + w; i++) {
    if (sprHas('map.land' + i)) { c.drawImage(SPR.sheets['map-land' + i + '.png'].img, ox + i * 328, oy); continue; }
    a = MAP_PAL[i]; for (k = 0; k < 12; k++) { c.fillStyle = k < 6 ? a[0] : a[1]; c.fillRect(ox + i * 328, oy + k * 20, 328, 20); }
    c.fillStyle = a[2]; c.fillRect(ox + i * 328, oy + MAP_G, 328, MAP_H - MAP_G);
  }
  for (i = 0; i < 10; i++) if (MAP_FAR[i] && seen(i, 0)) MAP_FAR[i](c, ox + w0, oy, t);
  if (typeof MAP_MARKS !== 'undefined') for (i = 0; i < 10; i++) if (seen(i, 60)) mapMarkDraw(c, i, ox + w0, oy + MAP_G, t);
  mapStrip(c, 'map.mid', x, y, w, h, sx, sy);
  mapStrip(c, 'map.over', x, y, w, h, sx, sy);
  for (i = 0; i < 10; i++) if (MAP_LIFE[i] && seen(i, 20)) MAP_LIFE[i](c, ox + w0, oy, t);
  c.restore();
  function seen(i, more) { w0 = MAP_PAD + i * MAP_W; return w0 + MAP_W + more > sx && w0 - more < sx + w; }
}
// What stands nearer than the road, once more, over him: x and w are of the view, sx is what of the painting lies at its left edge.
function mapOver(c, sx, x, w) { x = Math.round(x); mapStrip(c, 'map.over', x, 0, Math.round(w), MAP_H, Math.round(sx) + x, 0); }

// --- quiet life, world by world ---------------------------------------------------------------
// x and y are where the world's left edge and the painting's top edge lie; t counts steps of 1/60 s.

function mapDot(c, x, y, w, h, col) { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), w, h); }
function mapRnd(i, k) { var n = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return n - Math.floor(n); }
// Birds that cross from right to left, high up, n of them, once every so many steps.
function mapBirds(c, x, y, t, n, every, high) {
  var k = (t % every) * 0.62, i, X, Y;                      // in over the top edge, and out over it
  for (i = 0; i < n; i++) { X = 350 - k - i * 15 - mapRnd(i, 4) * 8; if (X < -40 || X > 340) continue; Y = y + high - (X > 210 ? (X - 210) * 1.1 : X < 90 ? (90 - X) * 1.1 : 0); sprDraw(c, 'map.bird', [0, 1, 2, 1][((t >> 3) + i * 2) & 3], x + X, Y + (i & 1 ? i * 5 : -i * 3) + Math.sin(t / 40 + i) * 4); }
}
// A cloud that takes its time, there and back again: it never reaches the edge of its sky.
function mapCloud(c, x, y, t, k, top, slow, at, way) { sprDraw(c, 'map.cloud' + k, 0, x + at + Math.sin(t / slow) * way, y + top); }
function mapStars(c, x, y, t, n, w, low, hi) {
  for (var i = 0; i < n; i++) { var k = (t + i * 53) % 260; if (k > 34) continue; var X = Math.round(x + 14 + mapRnd(i, 1) * (w - 28)), Y = Math.round(y + mapRnd(i, 2) * hi); mapDot(c, X, Y, 1, 1, '#ffffff'); if (k > 10 && k < 24) { mapDot(c, X - 1, Y, 3, 1, low); mapDot(c, X, Y - 1, 1, 3, low); mapDot(c, X, Y, 1, 1, '#ffffff'); } }
}

// Behind the landmarks.
var MAP_FAR = [
  function (c, x, y, t) { mapCloud(c, x, y, t, 0, 66, 1700, 118, 70); mapCloud(c, x, y, t, 1, 96, 2300, 30, 50); mapBirds(c, x, y, t, 5, 900, 92); },
  function (c, x, y, t) { mapBirds(c, x, y, t + 500, 4, 1100, 84); },
  function (c, x, y, t) { mapStars(c, x, y, t, 26, 300, '#7c94d8', 90); },
  null,
  function (c, x, y, t) { mapCloud(c, x, y, t, 1, 70, 1900, 110, 60); mapCloud(c, x, y, t, 0, 108, 2500, 140, 50); },
  null,
  function (c, x, y, t) {                                               // lightning, seldom, behind the mill
    var k = t % 520, i, X, Y; if (typeof Opt !== 'undefined' && !Opt.flash) return;
    if (k > 26 || (k > 5 && k < 11)) return;
    X = x + 92 + mapRnd(Math.floor(t / 520), 7) * 60; Y = y + 40;
    for (i = 0; i < 26; i++) { var d = mapRnd(i, Math.floor(t / 520)) * 11 - 5; mapDot(c, X - 1, Y, 4, 6, '#a8b0f0'); mapDot(c, X, Y, 2, 6, '#fffbe0'); if (i === 9 || i === 15) { for (var j = 0; j < 7; j++) mapDot(c, X + (i === 9 ? j * 3 : -j * 3), Y + j * 4, 2, 4, '#c8ccf8'); } X += d; mapDot(c, Math.min(X, X - d), Y + 5, Math.ceil(Math.abs(d)) + 2, 2, '#fffbe0'); Y += 6; }
  },
  function (c, x, y, t) { mapStars(c, x, y, t, 12, 320, '#a878c0', 70); },
  function (c, x, y, t) { mapBirds(c, x, y, t + 300, 7, 1000, 70); },
  function (c, x, y, t) { mapStars(c, x, y, t, 12, 330, '#8c80cc', 60); }
];

// Before them, and before the road.
var MAP_LIFE = [
  function (c, x, y, t) {                                               // washing, a dog along the hedge, butterflies
    var i, k = t % 1000, a, X;
    sprDraw(c, 'map.wash', [0, 1, 2, 1][(t >> 4) & 3], x + 12, y + 246);
    if (k < 300) { a = k < 150 ? k / 150 : 2 - k / 150; X = x + 196 + a * 92; sprDraw(c, 'map.dog', (t >> 2) & 3, X, y + 259 - Math.abs(Math.sin(k / 7)) * 3, k >= 150); }
    for (i = 0; i < 3; i++) { X = x + [92, 128, 292][i] + Math.sin(t / 37 + i * 2) * 13; a = y + [262, 352, 336][i] + Math.sin(t / 19 + i) * 6; if ((t >> 2) + i & 1) { mapDot(c, X - 2, a - 1, 2, 3, ['#fff4c0', '#ffb0a0', '#c8e4ff'][i]); mapDot(c, X + 1, a - 1, 2, 3, ['#ffe070', '#f07c74', '#8cc0f0'][i]); } mapDot(c, X, a, 1, 3, '#3c2430'); }
    mapGlints(c, x + 160, y + 330, 128, 12, t, 7, ['#eafcff', '#a8e4f0']);
  },
  function (c, x, y, t) {                                               // pigeons on the square that peck
    for (var i = 0; i < 6; i++) { var X = Math.round(x + [128, 139, 151, 84, 92, 236][i]), Y = y + [300, 306, 299, 344, 349, 312][i], d = (t + i * 41) % 150 < 40 && (t >> 3) & 1; mapDot(c, X - 1, Y - 5, 7, 5, '#3c3450'); mapDot(c, X, Y - 4, 5, 3, '#8c90b0'); mapDot(c, X, Y - 4, 3, 1, '#c0c4dc'); mapDot(c, X - 3, Y - 4, 2, 2, '#54587c'); mapDot(c, X + 5, Y - (d ? 2 : 7), 3, 3, '#3c3450'); mapDot(c, X + 5, Y - (d ? 1 : 6), 2, 1, '#6cac98'); mapDot(c, X + 8, Y - (d ? 0 : 5), 1, 1, '#f0a848'); mapDot(c, X + 1, Y, 1, 2, '#e07860'); mapDot(c, X + 3, Y, 1, 2, '#e07860'); }
  },
  function (c, x, y, t) {                                               // the river's glitter, fireflies
    mapGlints(c, x - 16, y + 246, 24, 120, t, 8, ['#f8f4d8', '#8cbcd0']);
    for (var i = 0; i < 9; i++) { var k = (t + i * 47) % 190; if (k > 80) continue; var X = Math.round(x + 60 + mapRnd(i, 3) * 230 + Math.sin(t / 50 + i) * 8), Y = Math.round(y + 262 + mapRnd(i, 5) * 100 + Math.cos(t / 41 + i * 2) * 5); mapDot(c, X, Y, 2, 2, '#f4ff9c'); if (k > 20 && k < 60) { mapDot(c, X - 1, Y, 1, 1, '#8cac54'); mapDot(c, X + 2, Y + 1, 1, 1, '#8cac54'); mapDot(c, X, Y - 1, 1, 1, '#8cac54'); mapDot(c, X + 1, Y + 2, 1, 1, '#8cac54'); } }
  },
  function (c, x, y, t) {                                               // sparks from the furnace
    for (var i = 0; i < 16; i++) { var k = ((t * (0.5 + mapRnd(i, 1) * 0.4) + i * 31) % 150) / 150, X = x + [165, 232, 100][i % 3] + Math.sin(k * 5 + i) * 8 + k * 34, Y = y + [232, 226, 290][i % 3] - k * 96; mapDot(c, X, Y, k < 0.5 ? 2 : 1, k < 0.5 ? 2 : 1, k < 0.35 ? '#fff0a0' : k < 0.7 ? '#ffa040' : '#c04830'); }
  },
  function (c, x, y, t) {                                               // glints on the sea, foam at the piles
    mapGlints(c, x + 20, y + 244, 286, 130, t, 52, ['#ffffff', '#a4e4ec'], x - MAP_PAD - 4 * MAP_W, y);
    for (var i = 0; i < 7; i++) { var k = (t / 3 + i * 47) % 330, Y = y + 248 + (i * 37) % 128, X = x - 6 + k; if (k > 12 && k < 292) { mapDot(c, X, Y, 9, 1, '#ccf2ee'); mapDot(c, X + 2, Y - 1, 5, 1, '#ffffff'); mapDot(c, X - 5, Y + 1, 16, 1, '#36a0ca'); } }
    var q = t % 330, n = Math.floor(t / 330) % 3, u = q / 46; X = x + [120, 236, 60][n]; Y = y + [354, 356, 262][n];      // a fish that has a look round
    if (q > 2 && q < 44) mapFish(c, X + u * 34, Y + 2 - Math.sin(u * Math.PI) * 30, Math.cos(u * Math.PI) * -0.8);
    if (q < 12 || (q > 42 && q < 58)) { k = q < 12 ? q : q - 42; var fx = q < 12 ? X : X + 34; for (i = -2; i < 3; i++) mapDot(c, fx + i * (2 + k / 4), Y - Math.max(0, 6 - Math.abs(i) * 2 - Math.abs(k - 5)), 1, 2, '#ffffff'); mapDot(c, fx - 6, Y + 1, 13, 1, '#ccf2ee'); }
  },
  function (c, x, y, t) {                                               // snow
    for (var i = 0; i < 62; i++) { var b = i % 5 === 0 ? 2 : 1, Y = (i * 47 + t * (0.3 + (i % 3) * 0.14) * b) % 388, X = ((i * 71 + Math.sin(t / 60 + i) * 9 + t * 0.12) % 316 + 316) % 316; mapDot(c, x + 4 + X, y + Y, b, b, Y > 236 && b < 2 ? '#8cacdc' : '#ffffff'); if (b > 1) mapDot(c, x + 5 + X, y + Y + 1, 1, 1, '#bcd4f0'); }
  },
  function (c, x, y, t) {                                               // rain, and where it falls
    var i, k, X, Y;
    c.fillStyle = '#8c94b4';
    for (i = 0; i < 74; i++) { k = (i * 53 + t * (6 + i % 3)) % 380; X = ((i * 41 - k * 0.32) % 312 + 312) % 312; X = Math.round(x + 4 + X); Y = Math.round(y + k); c.fillStyle = i % 4 ? '#7c84a4' : '#b8c0d8'; c.fillRect(X + 2, Y, 1, 3); c.fillRect(X + 1, Y + 3, 1, 3); c.fillRect(X, Y + 6, 1, 3); }
    for (i = 0; i < 16; i++) { k = (t + i * 7) % 24; if (k > 11) continue; X = Math.round(x + 12 + mapRnd(i, Math.floor((t + i * 7) / 24)) * 296); Y = Math.round(y + 246 + mapRnd(i + 9, Math.floor((t + i * 7) / 24)) * 126); k = k >> 2; mapDot(c, X - k - 1, Y - (k === 1 ? 2 : 1), 1, 1, '#c8d0e4'); mapDot(c, X + k + 1, Y - (k === 1 ? 2 : 1), 1, 1, '#c8d0e4'); mapDot(c, X - k, Y, 2 * k + 1, 1, '#9ca4c0'); }
  },
  function (c, x, y, t) {                                               // dust in the lamplight, a drop from the vault
    for (var i = 0; i < 18; i++) { var X = x + [40, 120, 200, 280][i & 3] + Math.sin(t / 70 + i * 1.7) * 20, Y = y + 292 - (t * 0.12 + i * 23) % 42; if ((t + i * 19) % 120 < 80) mapDot(c, X, Y, 1, 1, '#ffe8a8'); }
    var k = t % 210; if (k < 30) mapDot(c, x + 80, y + 256 + k * k * 0.075, 1, 3, '#a8c0e8'); else if (k < 42) { mapDot(c, x + 78 - ((k - 30) >> 2), y + 323, 2, 1, '#a8c0e8'); mapDot(c, x + 82 + ((k - 30) >> 2), y + 323, 2, 1, '#a8c0e8'); }
  },
  function (c, x, y, t) {                                               // shreds of cloud that pass before the road
    for (var i = 0; i < 4; i++) { var X = Math.round((t * (0.16 + i * 0.05) + i * 97) % 380 - 40), Y = Math.round(y + [262, 300, 344, 366][i]), w = [34, 26, 46, 30][i]; if (X < 6 || X > 312 - w) continue; X += x; mapDot(c, X + 4, Y - 3, w - 14, 1, '#ffffff'); mapDot(c, X + 1, Y - 2, w - 6, 1, '#ffffff'); mapDot(c, X, Y - 1, w, 2, '#f5f5ff'); mapDot(c, X + 3, Y + 1, w - 5, 1, '#c4caf0'); }
  },
  function (c, x, y, t) {                                               // gold dust in the evening, a gleam along the ropes
    for (var i = 0; i < 20; i++) { var k = (t + i * 37) % 200, X = x + 14 + mapRnd(i, 2) * 330 + Math.sin(t / 60 + i) * 6, Y = y + 360 - mapRnd(i, 6) * 120 - k * 0.14; if (k < 120) { mapDot(c, X, Y, 1, 1, '#fff0b0'); if (k > 40 && k < 60 && i % 3 === 0) { mapDot(c, X - 1, Y, 3, 1, '#ffe070'); mapDot(c, X, Y - 1, 1, 3, '#ffe070'); } } }
  }
];
// A fish in the air, nose to the right; lean tips it up (below nought) or down.
var MAP_FISH = ['o.....ooooo...', 'oo..oohhhhhoo.', 'orooHhhhhhohoo', '.orrlllllllllo', 'oroollllllloo.', 'oo..oowwwoo...', 'o.....ooo.....'];
var MAP_FISHC = { o: '#1c2440', h: '#f08848', H: '#fcc078', l: '#ffd89c', w: '#fff4dc', r: '#d8583c' };
function mapFish(c, x, y, lean) {
  for (var i = 0; i < 14; i++) for (var j = 0; j < 7; j++) { var k = MAP_FISHC[MAP_FISH[j].charAt(i)]; if (k) mapDot(c, x + i - 7, y + j - 6 + Math.round((i - 7) * lean), 1, 1, k); }
}
// The dust at his heels, in the colour of the road: d is how far along it he is.
var MAP_DUST = ['#f4e0ac', '#fbf4dc', '#7480a4', '#b89880', '#e4b474', '#ffffff', '#a08a68', '#a898b4', '#ffffff', '#ffe88c'];
function mapDust(c, x, y, face, d, w) {
  for (var i = 0; i < 4; i++) { var k = (d / 15 + i * 0.5) % 2; if (k > 1.3) continue; mapDot(c, x - face * (9 + k * 11 + i * 2), y - 1 - k * 6 - (i & 1) * 2, k < 0.6 ? 2 : 1, k < 0.6 ? 2 : 1, MAP_DUST[w]); }
}
// Is this place of the painting on the road, or on what holds it up? The rows are looked up once.
function mapOnRoad(x, y) {
  var i, r = MapArt.row; if (!r) { r = MapArt.row = {}; for (i = 0; i < MapArt.path.length; i += 2) r[Math.round(MapArt.path[i] / 4)] = MapArt.path[i + 1]; }
  i = r[Math.round(x / 4)]; if (i === undefined) i = r[Math.round(x / 4) + 1]; return i !== undefined && y > i - 21 && y < i + 34;
}
// Light on water. With ox, oy (where the painting begins) none falls on the road and its posts.
function mapGlints(c, x, y, w, h, t, n, col, ox, oy) {
  for (var i = 0; i < n; i++) { var k = (t + i * 29) % 140; if (k > 48) continue; var e = Math.floor((t + i * 29) / 140), X = Math.round(x + mapRnd(i, e) * w), Y = Math.round(y + mapRnd(i + 31, e) * h), l = k < 12 || k > 36 ? 1 : 3; if (ox !== undefined && mapOnRoad(X - ox, Y - oy)) continue; mapDot(c, X - l, Y, l * 2 + 1, 1, col[1]); if (l > 1) mapDot(c, X - 1, Y, 3, 1, col[0]); }
}
// The hem of the dark that lies over the closed worlds, 48 wide: lumps like a bank of cloud, and dots that thin out before them. Painted once.
function mapHem() {
  var cv = lfCanvas(48, MAP_H), x = cv.getContext('2d'), B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], i, j, e;
  x.fillStyle = '#0d0f22';
  for (j = 0; j < MAP_H; j++) {
    e = 30 - Math.pow(Math.abs(Math.sin(j / 21 + 0.4)), 0.6) * 9 - Math.pow(Math.abs(Math.sin(j / 47 + 2)), 0.6) * 8;
    for (i = 0; i < 48; i++) if (i >= e || (i - e + 13) / 13 * 16 > B[(j & 3) * 4 + (i & 3)] + 1) x.fillRect(i, j, 1, 1);
  }
  return cv;
}
// His shadow on the road: a chequer, so that no half-clear pixel is needed.
function mapShade(c, x, y, r) {
  c.fillStyle = '#1a1024';
  for (var j = -3; j < 4; j++) { var w = Math.round(r * Math.sqrt(1 - j * j / 14)); for (var i = -w; i < w; i++) if ((x + i + y + j) & 1) c.fillRect(x + i, y + j, 1, 1); }
}
